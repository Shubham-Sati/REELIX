#!/usr/bin/env python3
"""Animate pictures into short clips with Wan 2.2 TI2V-5B (FastWan, DMD 3-step, Apache-2.0) on Apple Silicon.

  One clip:   <video env python> tools/wan_i2v.py <model_dir> <image.png> "<motion prompt>" <out.mp4> [frames=81] [seed=42] [w=480 h=832]
  Many clips: <video env python> tools/wan_i2v.py --jobs jobs.json
              jobs.json = {"model_dir": "...", "w": 480, "h": 832, "jobs": [{"image", "prompt", "out", "frames", "seed"}, ...]}

Speed-up for many clips: the 11 GB text model is loaded ONCE, reads every prompt, and is freed before any video is made
(the same prompt always gives the same numbers, so the clips are identical to one-by-one runs).
Uses mlx-video's Wan generator unchanged, with the 3-step DMD sampler the FastWan model was trained for
(sigmas from config.json "fastwan_dmd": x0 = x - s*v, then renoise to the next sigma), and a tiled decode so 16 GB is enough.
Clips that already exist are skipped (re-runs continue). Prints "clip i/n" for progress.
Heavy (~10-12 GB): run it alone, never next to FLUX, Kokoro, ACE-Step or a render.
"""
import gc, hashlib, json, os, sys, time
os.environ.setdefault("HF_HUB_OFFLINE", "1"); os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")   # all models are local: never wait on the internet (an IPv6 check once hung a run)
import mlx.core as mx
import mlx_video.models.wan_2.scheduler as S

if sys.argv[1] == "--jobs":
    spec = json.load(open(sys.argv[2]))
else:
    a = sys.argv[1:]
    spec = {"model_dir": a[0], "w": int(a[6]) if len(a) > 7 else 480, "h": int(a[7]) if len(a) > 7 else 832,
            "jobs": [{"image": a[1], "prompt": a[2], "out": a[3], "frames": int(a[4]) if len(a) > 4 else 81, "seed": int(a[5]) if len(a) > 5 else 42}]}
model_dir = spec["model_dir"]
jobs = [j for j in spec["jobs"] if not os.path.exists(j["out"]) and not os.path.exists(j["out"].replace(".mp4", ".failed.mp4"))]
if not jobs:
    print("all clips exist"); sys.exit(0)
dmd = json.load(open(os.path.join(model_dir, "config.json"))).get("fastwan_dmd")


class DMDScheduler:
    """FastWan DMD sampler: predict the clean latent, then add fresh noise for the next (lower) sigma."""
    def __init__(self, num_train_timesteps: int = 1000):
        self.n = num_train_timesteps

    def set_timesteps(self, num_steps: int, shift: float = 1.0):
        self._s = list(dmd["sigmas"])
        self.sigmas = mx.array(self._s)
        self.timesteps = mx.array([s * self.n for s in self._s[:-1]])
        self._i = 0

    def step(self, model_output, timestep, sample):
        s, s_next = self._s[self._i], self._s[self._i + 1]
        x0 = sample - s * model_output
        self._i += 1
        if s_next <= 0:
            return x0
        noise = mx.random.normal(sample.shape) if dmd.get("renoise", True) else (sample - (1 - s) * x0) / s
        return (1 - s_next) * x0 + s_next * noise

    def reset(self):
        self._i = 0


if dmd:
    S.FlowMatchEulerScheduler = DMDScheduler   # generate.py imports it from this module at call time
from mlx_video.models.wan_2 import generate as G
from mlx_video.models.wan_2.config import WanModelConfig

# ---- 1. read every prompt once (text model loaded a single time)
t0 = time.time()
print(f"reading {len(jobs)} prompt(s) with the text model", flush=True)
from pathlib import Path
from transformers import AutoTokenizer
cfg_json = json.load(open(os.path.join(model_dir, "config.json")))
cfg_json.pop("quantization", None)
for k in ("patch_size", "vae_stride", "window_size", "sample_guide_scale"):
    if isinstance(cfg_json.get(k), list): cfg_json[k] = tuple(cfg_json[k])
real_load, real_encode = G.load_t5_encoder, G.encode_text
# Read prompts are saved next to jobs.json (prompts.safetensors), so a re-run (after a stop or a GPU error) skips the
# ~40 min of reading and never loads the 11 GB text model again. Same prompt + text_len = same numbers.
key = lambda p: hashlib.sha1(f"{cfg_json['text_len']}|{p}".encode()).hexdigest()
store = os.path.join(os.path.dirname(os.path.abspath(sys.argv[2])), "prompts.safetensors") if sys.argv[1] == "--jobs" else None
saved = mx.load(store) if store and os.path.exists(store) else {}
cache = {j["prompt"]: saved[key(j["prompt"])] for j in jobs if key(j["prompt"]) in saved}
todo = [p for p in dict.fromkeys(j["prompt"] for j in jobs) if p not in cache]
if todo:
    config = WanModelConfig(**{k: v for k, v in cfg_json.items() if k in WanModelConfig.__dataclass_fields__})   # same as generate.py
    # P6 (1 Dec 2026, docs/experiments/2026-12-01-wan-text-8bit): the stock loader turns the 11 GB text model into float32 (~22 GB)
    # and the 16 GB Mac swaps (~100 s per prompt, 36 min in mantis v3). An 8-bit copy (6.5 GB, made once in REELIX_MODELS) reads a
    # prompt in ~2.6 s at 7.4 GB peak, same prompt numbers (cosine 0.998-0.9997). WAN_T5=full keeps the old way.
    import mlx.nn as nn
    from mlx_video.models.wan_2.text_encoder import T5Encoder
    q8f = os.path.join(os.environ.get("REELIX_MODELS", os.path.expanduser("~/.reelix")), "wan-t5-q8.safetensors")
    quant = lambda m: nn.quantize(m, group_size=64, bits=8, class_predicate=lambda _p, l: isinstance(l, nn.Linear) and l.weight.shape[-1] % 64 == 0)
    if os.environ.get("WAN_T5", "q8") == "full": enc = real_load(Path(model_dir) / "t5_encoder.safetensors", config)
    else:
        enc = T5Encoder(vocab_size=config.t5_vocab_size, dim=config.t5_dim, dim_attn=config.t5_dim_attn, dim_ffn=config.t5_dim_ffn,
                        num_heads=config.t5_num_heads, num_layers=config.t5_num_layers, num_buckets=config.t5_num_buckets, shared_pos=False)
        if os.path.exists(q8f): quant(enc); enc.load_weights(list(mx.load(q8f).items()))
        else:   # first time: bf16 weights (11 GB, no float32), quantize, save
            from mlx.utils import tree_flatten
            enc.load_weights(list(mx.load(str(Path(model_dir) / "t5_encoder.safetensors")).items())); quant(enc); mx.eval(enc.parameters())
            os.makedirs(os.path.dirname(q8f), exist_ok=True); mx.save_safetensors(q8f, dict(tree_flatten(enc.parameters())))
        mx.eval(enc.parameters())
    tok = AutoTokenizer.from_pretrained("google/umt5-xxl")
    for p in todo:
        cache[p] = real_encode(enc, tok, p, cfg_json["text_len"]); mx.eval(cache[p])
        if store:   # save after each prompt, so a stop while reading keeps what was read
            saved[key(p)] = cache[p]; mx.save_safetensors(store, saved)
    del enc; gc.collect(); mx.clear_cache()
print(f"prompts read in {time.time() - t0:.0f}s ({len(cache) - len(todo)} saved, {len(todo)} new)", flush=True)

# ---- 2. make each clip, reusing the saved prompt numbers
G.load_t5_encoder = lambda path, config: None
G.encode_text = lambda encoder, tokenizer, prompt, text_len: cache[prompt]
tiling = os.environ.get("WAN_TILING", "s512t32")
# P6 (30 Nov 2026, docs/experiments/2026-11-30-wan-speed): 512 px / 32 frame tiles decode the same clip 44% faster than the
# "aggressive" 256 px tiles (534 s vs 953 s, SSIM 0.994 = same picture); bigger presets ("default", 512/64) ran out of memory.
if tiling == "s512t32":
    from mlx_video.models.ltx_2.video_vae.tiling import TilingConfig, SpatialTilingConfig, TemporalTilingConfig
    TilingConfig.aggressive = classmethod(lambda cls: TilingConfig(spatial_config=SpatialTilingConfig(512, 64), temporal_config=TemporalTilingConfig(32, 8)))
    tiling = "aggressive"
# P5 (30 Nov 2026, docs/experiments/2026-11-30-wan-speed): every clip is checked right after it is made (tools/clipcheck.py: the
# subject must stay the same as frame 0, and it must really move). A failed clip gets ONE more try with another seed; the better
# one is kept. When both fail, the clip is moved aside (<name>.failed.mp4), so the shot stays a still picture.
TRIES = int(os.environ.get("WAN_TRIES", 2))
CHECK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "clipcheck.py")
log_path = os.path.join(os.path.dirname(os.path.abspath(jobs[0]["out"])), "clip-checks.json")
checks = json.load(open(log_path)) if os.path.exists(log_path) else {}
def make(j, seed, out):
    G.generate_video(model_dir=model_dir, prompt=j["prompt"], image=j["image"], width=spec.get("w", 480), height=spec.get("h", 832),
                     num_frames=j.get("frames", 81), seed=seed, output_path=out, tiling=tiling,
                     **({"steps": len(dmd["sigmas"]) - 1, "scheduler": "euler", "guide_scale": 1.0} if dmd else {}))
    gc.collect(); mx.clear_cache()
def check(out):
    import subprocess
    try: return json.loads(subprocess.run(["python3", CHECK, out], capture_output=True, text=True, timeout=300).stdout)
    except Exception as e: return {"pass": True, "why": f"check failed to run: {e}", "drift": None}   # never lose a clip to a broken check
for i, j in enumerate(jobs, 1):
    print(f"clip {i}/{len(jobs)} {os.path.basename(j['out'])}", flush=True)
    os.makedirs(os.path.dirname(os.path.abspath(j["out"])), exist_ok=True)
    seed, tries = j.get("seed", 42), []
    for k in range(TRIES):
        out = j["out"] if k == 0 else j["out"].replace(".mp4", f".try{k + 1}.mp4")
        make(j, seed + 1000 * k, out); r = check(out); r.update(seed=seed + 1000 * k, file=os.path.basename(out)); tries.append((r, out))
        print(f"  check try {k + 1}: {'pass' if r.get('pass') else 'FAIL ' + r.get('why', '')} (drift {r.get('drift')}, motion {r.get('motion')})", flush=True)
        if r.get("pass"): break
    ok = [t for t in tries if t[0].get("pass")]
    best = min(ok or tries, key=lambda t: t[0].get("drift") if t[0].get("drift") is not None else 0)
    for r, out in tries:   # delete the losing tries FIRST (one of them may sit at j["out"], where the winner goes)
        if out != best[1] and os.path.exists(out): os.remove(out)
    if best[1] != j["out"]: os.replace(best[1], j["out"])
    if not ok: os.replace(j["out"], j["out"].replace(".mp4", ".failed.mp4")); print("  both tries failed: this shot stays a still picture", flush=True)
    checks[os.path.basename(j["out"])] = {"kept": bool(ok), "tries": [t[0] for t in tries]}
    json.dump(checks, open(log_path, "w"), indent=1)
print(f"done {len(jobs)} clip(s) in {time.time() - t0:.0f}s", flush=True)
