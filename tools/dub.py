#!/usr/bin/env python3
"""A spoken second-language version of a finished video (major improvement 9, 15 Dec 2026).
   python3 tools/dub.py <video_dir> hi          (needs <video>/dub/hi/lines.json from the translator's dub job)
   python3 tools/dub.py <video_dir> hi --script (speaks <video>/script.hi.json, the Hindi script, timed by scene: the way since 15 Dec 2026)
   python3 tools/dub.py <video_dir> en --check  (no new voice: mixes the ORIGINAL voice the same way, to compare with final.mp4)
The picture is not rendered again. Each translated line is spoken with Kokoro's own voice for that language and placed at the start
of the original line, in the voice and pace of config voices.json dub.<lang>; a line too long for its slot (up to the next line)
is listed in dub.json "tooLong" for the translator to shorten (never squeezed past maxPace). Then voice + music (same ducking as templates/remotion/src/Main.tsx DUCK) + sound effects are mixed and put
under the picture of final.mp4 -> final.<lang>.mp4. Everything it makes is in <video>/dub/<lang>/."""
import json, os, subprocess, sys, tempfile
import numpy as np
from common import CFG, ROOT, path

vd, lang = sys.argv[1].rstrip("/"), sys.argv[2]; CHECK = "--check" in sys.argv
P = lambda *a: os.path.join(vd, *a); J = lambda p, d=None: json.load(open(p, encoding="utf8")) if os.path.exists(p) else d
SR = 48000
D = P("dub", lang); os.makedirs(D, exist_ok=True)
TL, L = J(P("project", "timeline.json")), J(P("assets", "lines.json"))
if not (TL and L and os.path.exists(P("final.mp4"))): sys.exit("This video is not finished: final.mp4, project/timeline.json and assets/lines.json are needed.")
lines, total = L["lines"], float(TL["durationSec"])

def load(f):
    """Any sound file as 48 kHz stereo numbers."""
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True)
    if r.returncode: sys.exit(f"Could not read {f}: {r.stderr.decode()[-300:]}")
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()

def put(mix, a, at, vol=1.0):
    i = max(0, int(round(at * SR))); a = a[: max(0, len(mix) - i)]; mix[i:i + len(a)] += a * vol

mix = np.zeros((int(total * SR) + 1, 2), np.float32)
report = {"lang": lang, "lines": []}
if CHECK:
    put(mix, load(P("assets", "voice.wav")), 0); spoken = [(l["start"], l["end"]) for l in lines]
else:
    # The voice the user approved on 15 Dec 2026 (docs/experiments/2026-12-15-voice-audition): Chatterbox multilingual copying
    # the bright narrator clip, played at V["pace"] (0.93 = 7% slower). A line is never squeezed faster than V["maxPace"]:
    # a line that still does not fit its slot is listed in dub.json "tooLong", and cli/dub.mjs has the translator say it shorter.
    import hashlib, re, shutil
    V = (J(os.path.join(ROOT, "config", "voices.json")).get("dub") or {}).get(lang) or sys.exit(f"No dub voices for '{lang}' in config/voices.json.")
    SCRIPT = "--script" in sys.argv
    T = {} if SCRIPT else {x["i"]: x["text"].strip() for x in (J(os.path.join(D, "lines.json")) or sys.exit(f"dub/{lang}/lines.json is missing (the translator's dub job writes it)."))["lines"]}
    miss = [] if SCRIPT else [l["i"] for l in lines if not T.get(l["i"])]
    if miss: sys.exit(f"dub/{lang}/lines.json has no text for line(s) {miss}.")
    X = CFG["voice"]["expressive"]; VD = os.path.join(D, "voice"); os.makedirs(VD, exist_ok=True)
    EXAG = {"neutral": 0.5, "calm": 0.45, "warm": 0.55, "sad": 0.55, "curious": 0.6, "happy": 0.65, "playful": 0.7, "dramatic": 0.8, "excited": 0.85}
    CLEAN = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-16:TP=-1.5:LRA=7"
    def tts(args):
        tmp = tempfile.mkdtemp(); r = subprocess.run([path(CFG["voice"]["bin"]), *args, "--output_path", tmp, "--file_prefix", "l", "--join_audio"], capture_output=True, text=True, env=os.environ.copy())
        w = [f for f in os.listdir(tmp) if f.endswith(".wav")]
        if r.returncode or not w: sys.exit(f"The voice failed: {(r.stderr or r.stdout)[-400:]}")
        return tmp, os.path.join(tmp, w[0])
    def ref(g):   # the approved narrator clip; made again from its description only when the file is gone
        f = os.path.join(ROOT, V["refs"][g])
        if not os.path.exists(f):
            os.makedirs(os.path.dirname(f), exist_ok=True)
            tmp, raw = tts(["--model", X["qwen"], "--text", V["refText"], "--instruct", V["design"][g] + " Emotion: excited and warm. Inviting the viewer into a great story. Natural, lively pace with short pauses, as in a YouTube video."])
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-ar", "24000", "-ac", "1", f], check=True); shutil.rmtree(tmp)
        return f
    def length(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())
    g = "female" if lines[0].get("voice", "bf")[1:2] == "f" else "male"   # one narrator voice for the whole video (the user: one narrator, not many voices)
    spoken = []; SPILL = V.get("spill", 0.25)
    def speak(key, text, emo):   # one line at its natural pace, cleaned; kept, so a changed line is the only one made again
        raw = os.path.join(VD, f"{key}-{hashlib.sha1((text + g + str(EXAG.get(emo, 0.5))).encode()).hexdigest()[:10]}.wav")
        if not os.path.exists(raw):
            tmp, w = tts(["--model", X["chatterbox"], "--text", re.sub(r"\s*[:;]\s*", ", ", text), "--ref_audio", ref(g), "--ref_text", V["refText"], "--exaggeration", str(EXAG.get(emo, 0.5)), "--lang_code", V["lang"]])
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", w, "-af", CLEAN, "-ar", "48000", "-ac", "1", raw], check=True); shutil.rmtree(tmp)
        return raw, length(raw)
    def place(i, raw, text, start, limit, pace, extra=None):
        slot = limit - start
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", raw, "-af", f"atempo={pace:.4f}", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True)
        a = np.frombuffer(r.stdout, np.float32).reshape(-1, 2); dur = len(a) / SR; over = round(max(0.0, dur - slot), 2)
        put(mix, a, start); spoken.append((start, start + dur)); words = len(text.split())
        report["lines"].append({"i": i, "start": round(start, 3), "slot": round(slot, 2), "seconds": round(dur, 2), "pace": round(pace, 3), "over": over, "words": words,
                                "fitWords": int(words * slot / dur) if over > SPILL else words, "text": text, **(extra or {})})
        print(f"line {len(report['lines'])}/{N} x{pace:.2f} {dur:.1f}s of {slot:.1f}s" + (f"  (too long by {over}s)" if over > SPILL else ""), flush=True)
    if "--script" in sys.argv:
        # The Hindi script way (the user approved it on 15 Dec 2026; optimizations/2026-12-15-hindi-script): speak <video>/script.hi.json,
        # written from the meaning with its own emotions, and time it by SCENE: a scene's lines run one after another (a short breath
        # between them), never before the English line named in "at", inside the scene's window (its first English line to the next
        # scene's first line). A scene too full for its window is played only as fast as needed (never past maxPace) and, if it still
        # runs over, listed in dub.json "tooLongScenes" for the hindi-script-writer to say shorter.
        H = (J(P("script.hi.json")) or sys.exit("script.hi.json is missing (the pipeline's Hindi script step writes it)."))["lines"]; N = len(H)
        GAP = (V.get("script") or {}).get("gap", 0.25); first = {}
        for l in lines: first.setdefault(l["scene"], l["start"])
        scenes = sorted(first, key=lambda k: first[k])
        bad = [k for k, h in enumerate(H) if h.get("scene") not in first or not str(h.get("text", "")).strip() or ("at" in h and not (isinstance(h["at"], int) and 0 <= h["at"] < len(lines)))]
        if bad: sys.exit(f"script.hi.json does not match this video (line(s) {bad}: unknown scene, empty text or bad 'at').")
        win = {k: (first[k], (first[scenes[n + 1]] - 0.15) if n + 1 < len(scenes) else total - 0.3) for n, k in enumerate(scenes)}
        raws = []
        for k, h in enumerate(H):
            raws.append(speak(f"s{k:03d}", h["text"].strip(), h.get("emotion", "neutral"))); print(f"spoken {k + 1}/{N}", flush=True)
        starts, paces = [0.0] * N, [V["pace"]] * N; report["scenes"] = []
        for sc in scenes:
            idx = [k for k, h in enumerate(H) if h["scene"] == sc]; a, b = win[sc]
            if not idx: continue
            # Since 17 Dec 2026 (optimizations/2026-12-17-hindi-script-suspense): a scene that runs long speeds up only its TIGHT lines,
            # the ones packed back to back up to the scene's end. Lines that had room before them keep the approved pace.
            pc = {k: V["pace"] for k in idx}
            def lay():
                t = a; out = []; tight = []
                for k in idx:
                    at = lines[H[k]["at"]]["start"] if "at" in H[k] else a
                    if at >= t: tight = []
                    st = max(t, at); out.append(st); tight.append(k); t = st + raws[k][1] / pc[k] + GAP
                return out, t - GAP, tight
            out, end, tight = lay()
            while end > b and any(pc[k] < V["maxPace"] for k in tight):
                for k in tight: pc[k] = min(V["maxPace"], pc[k] + 0.01)
                out, end, tight = lay()
            for k, st in zip(idx, out): starts[k], paces[k] = st, pc[k]
            p = max(pc.values())
            words = sum(len(H[k]["text"].split()) for k in idx); over = round(max(0.0, end - b), 2); used = sum(raws[k][1] / pc[k] for k in idx)
            report["scenes"].append({"scene": sc, "window": [round(a, 2), round(b, 2)], "pace": round(p, 2), "endsAt": round(end, 2), "over": over, "words": words, "lines": len(idx),
                                     "fitWords": max(3, int(words * max(0.5, used - over) / used) - 1) if over > SPILL else words})
        for k, h in enumerate(H):
            limit = starts[k + 1] - 0.1 if k + 1 < N else total - 0.25
            late = round(starts[k] - lines[h["at"]]["start"], 2) if "at" in h else None
            place(k, raws[k][0], h["text"].strip(), starts[k], limit, paces[k], {"scene": h["scene"], "emotion": h.get("emotion", "neutral"), **({"late": late} if late is not None else {})})
        report["way"] = "hindi-script"; report["tooLongScenes"] = [x["scene"] for x in report["scenes"] if x["over"] > SPILL]
        report["worstLateSec"] = max([x.get("late", 0) for x in report["lines"]], default=0)
        R = report["lines"]; report["quietHoles"] = [{"afterLine": R[k]["i"], "seconds": g} for k in range(N - 1) for g in [round(R[k + 1]["start"] - R[k]["start"] - R[k]["seconds"], 2)] if g > 0.8]
    else:
        N = len(lines)
        for n, l in enumerate(lines):
            text = T[l["i"]]; emo = l.get("emotion", "neutral") if l.get("beat", True) else "neutral"
            raw, natural = speak(f"line{l['i']:03d}", text, emo)
            limit = lines[n + 1]["start"] - 0.1 if n + 1 < len(lines) else total - 0.25; slot = limit - l["start"]
            pace = V["pace"] if natural / V["pace"] <= slot else min(V["maxPace"], natural / slot * 1.01)   # the approved slow pace when it fits; else only as fast as needed, never past maxPace
            place(l["i"], raw, text, l["start"], limit, pace)
        report["way"] = "line-by-line"
    voice_only = mix.copy()
    report["voice"] = f"chatterbox copying {os.path.basename(V['refs'][g])}"; report["tooLong"] = [x["i"] for x in report["lines"] if x["over"] > SPILL]

# music: same level and ducking as the engine (Main.tsx DUCK); sound effects at their times
DUCK = {"under": 0.75, "open": 1.35, "minGap": 0.8, "down": 0.25, "up": 0.5}
if TL.get("music") and os.path.exists(P("assets", TL["music"])):
    m = load(P("assets", TL["music"]))[: len(mix)]; t = np.arange(len(m)) / SR; mv = TL.get("musicVolume", 0.16)
    env = np.interp(t, [0, 1, max(1.001, total - 2), total], [0, mv, mv, 0])
    if TL.get("musicDuck") and spoken:
        blocks = []
        for s, e in spoken:
            if blocks and s - blocks[-1][1] < DUCK["minGap"]: blocks[-1][1] = max(blocks[-1][1], e)
            else: blocks.append([s, e])
        w = np.zeros(len(m), np.float32)
        for s, e in blocks: w = np.maximum(w, np.interp(t, [s - DUCK["down"], s, e, e + DUCK["up"]], [0, 1, 1, 0], left=0, right=0))
        env = env * (DUCK["open"] + (DUCK["under"] - DUCK["open"]) * w)
    put(mix, m * env[:, None].astype(np.float32), 0)
for x in TL.get("sfx") or []:
    f = P("assets", x["file"])
    if os.path.exists(f): put(mix, load(f), max(0, x["start"]), x.get("volume", 0.5))
peak = float(np.abs(mix).max()); mix = np.clip(mix, -1, 1)

def wav(f, a):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", f], input=a.astype(np.float32).tobytes(), check=True)
if CHECK:
    wav(os.path.join(D, "mix-check.wav"), mix); print(f"mix-check.wav (peak {peak:.2f}): compare its loudness with final.mp4"); sys.exit(0)
wav(os.path.join(D, "voice.wav"), voice_only); wav(os.path.join(D, "mix.wav"), mix)
out = P(f"final.{lang}.mp4")
# loudness: the same two-pass loudnorm as tools/render.sh (-14 LUFS, true peak -1.5 dB); plain mix if the measuring fails
LN = "I=-14:TP=-1.5:LRA=11"; af = []
try:
    t = subprocess.run(["ffmpeg", "-hide_banner", "-i", os.path.join(D, "mix.wav"), "-af", f"loudnorm={LN}:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    d = json.loads(t[t.rindex("{"): t.rindex("}") + 1])
    af = ["-af", f"loudnorm={LN}:" + ":".join(f"measured_{k}={d['input_' + k]}" for k in ["i", "tp", "lra", "thresh"]) + f":offset={d['target_offset']}:linear=true"]
except Exception as e: print("loudness step skipped:", e)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", P("final.mp4"), "-i", os.path.join(D, "mix.wav"), "-map", "0:v", "-c:v", "copy", "-map", "1:a", *af, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out], check=True)
ov = [x for x in report["lines"] if x["over"] > 0.05]
report.update({"file": os.path.basename(out), "durationSec": total, "peak": round(peak, 2), "fasterLines": sum(1 for x in report["lines"] if x.get("pace", 1) > V["pace"] + 0.005), "overLines": len(report["tooLong"]), "worstOverSec": max([x["over"] for x in ov], default=0)})
json.dump(report, open(os.path.join(D, "dub.json"), "w", encoding="utf8"), indent=1, ensure_ascii=False)
nl = len(report["lines"])
print(f"{os.path.basename(out)}: {nl} lines, {nl - report['fasterLines']} at the approved pace, {report['fasterLines']} a little faster to fit, {len(report['tooLong'])} still too long (worst {report['worstOverSec']} s)")
