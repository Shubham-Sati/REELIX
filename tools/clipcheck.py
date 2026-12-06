#!/usr/bin/env python3
"""Check one Wan clip right after it is made (P5, todos/2_pipeline_upgrade.md, 30 Nov 2026).
  python3 tools/clipcheck.py <clip.mp4> [--json]
Two numbers:
  drift  = how far the subject (middle band) moves away from the first frame (Apple Vision feature prints, tools/clipcheck.swift);
           a dormouse turning into a cat or a shrimp melting gives a big jump. Max over 6 frames.
  motion = mean pixel change between frames 4 apart (0-255); a near-still clip has very little.
pass = drift <= DRIFT_MAX and motion >= MOTION_MIN (set from the mantis v2 clips, docs/experiments/2026-11-30-wan-speed)."""
import json, os, subprocess, sys, tempfile
DRIFT_MAX, MOTION_MIN = float(os.environ.get("CLIP_DRIFT_MAX", 0.68)), float(os.environ.get("CLIP_MOTION_MIN", 2.0))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def binary():
    b = os.path.join(os.environ.get("REELIX_MODELS", os.path.expanduser("~/.reelix")), "bin", "clipcheck")
    src = os.path.join(ROOT, "tools", "clipcheck.swift")
    if not os.path.exists(b) or os.path.getmtime(src) > os.path.getmtime(b):
        os.makedirs(os.path.dirname(b), exist_ok=True); subprocess.run(["swiftc", "-O", src, "-o", b], check=True, capture_output=True)
    return b

def check(clip):
    n = int(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", clip], capture_output=True, text=True).stdout.strip() or 0)
    if n < 8: return {"clip": clip, "pass": False, "why": "too few frames", "frames": n}
    d = tempfile.mkdtemp(); idx = [0] + [round(n * k / 6) for k in range(1, 6)] + [n - 1]
    sel = "+".join(f"eq(n\\,{i})" for i in idx)
    subprocess.run(["ffmpeg", "-v", "error", "-i", clip, "-vf", f"select={sel}", "-fps_mode", "passthrough", os.path.join(d, "f%02d.png")], check=True)
    fr = sorted(os.path.join(d, f) for f in os.listdir(d))
    vis = json.loads(subprocess.run([binary(), fr[0], *fr[1:]], capture_output=True, text=True).stdout)
    # motion: mean absolute difference of small grey frames, 4 frames apart
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", clip, "-vf", "scale=96:-2,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    w = 96; h = len(raw) // n // w if n else 0; fs = [raw[i * w * h:(i + 1) * w * h] for i in range(n)]
    diffs = [sum(abs(a - b) for a, b in zip(fs[i], fs[i + 4])) / (w * h) for i in range(0, n - 4, 4)] if h else [0]
    drift, motion = max(vis["middle"]), sum(diffs) / len(diffs)
    ok = drift <= DRIFT_MAX and motion >= MOTION_MIN
    for f in fr: os.remove(f)
    os.rmdir(d)
    return {"clip": os.path.basename(clip), "pass": ok, "drift": round(drift, 3), "motion": round(motion, 2),
            "why": "" if ok else ("subject changed" if drift > DRIFT_MAX else "too little motion"), "driftCurve": [round(x, 3) for x in vis["middle"]]}

if __name__ == "__main__":
    r = check(sys.argv[1]); print(json.dumps(r))
