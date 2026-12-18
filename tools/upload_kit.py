#!/usr/bin/env python3
"""Upload kit (major improvement 8, 15 Dec 2026): thumbnail choices from the best frames + hashtags and chapters. Offline, no Claude.
   python3 tools/upload_kit.py <video_dir>            make thumbnails/option-1..3.png + options.json, add Hashtags / Chapters to youtube.md
   python3 tools/upload_kit.py <video_dir> --use 2    make option 2 the thumbnail.png (the first one is kept as thumbnails/original.png)
   python3 tools/upload_kit.py <video_dir> --use 0    put the original thumbnail back
Frames come from final.mp4 (one per shot). A frame scores high when it is sharp, colourful, has contrast and is neither dark nor
washed out. The headline is the one the thumbnail-designer wrote (thumbnail.json); the look of the text is tools/thumbnail.py's."""
import json, os, re, shutil, subprocess, sys, textwrap
import numpy as np

vd = sys.argv[1].rstrip("/"); P = lambda *a: os.path.join(vd, *a)
J = lambda p, d=None: json.load(open(p)) if os.path.exists(p) else d
TD = P("thumbnails"); OPT = os.path.join(TD, "options.json")

def use(n):
    o = J(OPT) or sys.exit("No thumbnail choices yet: run this tool without --use first.")
    orig = os.path.join(TD, "original.png")
    if n == 0:
        if not os.path.exists(orig): sys.exit("The original thumbnail is already in use.")
        shutil.copyfile(orig, P("thumbnail.png")); o["used"] = 0
    else:
        hit = next((x for x in o["options"] if x["n"] == n), None) or sys.exit(f"There is no option {n}.")
        if not os.path.exists(orig) and os.path.exists(P("thumbnail.png")): shutil.copyfile(P("thumbnail.png"), orig)
        shutil.copyfile(os.path.join(TD, hit["file"]), P("thumbnail.png")); o["used"] = n
    json.dump(o, open(OPT, "w"), indent=1); print(f"thumbnail.png = {'the original' if n == 0 else f'option {n}'}")

def frame(t, w=160):
    """One small RGB frame of final.mp4 at t seconds, as numbers."""
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", P("final.mp4"), "-frames:v", "1", "-vf", f"scale={w}:{w}:force_original_aspect_ratio=decrease,pad={w}:{w}:(ow-iw)/2:(oh-ih)/2",
                        "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True)
    return np.frombuffer(r.stdout, np.uint8).reshape(w, w, 3).astype(np.float32) if len(r.stdout) == w * w * 3 else None

def score(a):
    luma = a @ np.array([0.299, 0.587, 0.114], np.float32); live = luma[luma > 2]   # the padding is black: leave it out
    if live.size < 500: return None
    sharp = float(np.abs(np.diff(luma, axis=0)).mean() + np.abs(np.diff(luma, axis=1)).mean())
    rg, yb = a[..., 0] - a[..., 1], 0.5 * (a[..., 0] + a[..., 1]) - a[..., 2]
    colour = float(np.hypot(rg.std(), yb.std()) + 0.3 * np.hypot(rg.mean(), yb.mean()))
    mean, contrast = float(live.mean()), float(live.std())
    light = 1.0 if 70 <= mean <= 190 else max(0.2, 1 - abs(mean - 130) / 130)
    return {"sharp": round(sharp, 2), "colour": round(colour, 1), "contrast": round(contrast, 1), "light": round(mean, 1),
            "score": round((min(sharp, 14) / 14 * 0.4 + min(colour, 90) / 90 * 0.35 + min(contrast, 70) / 70 * 0.25) * light, 3)}

def options(n=3):
    if not os.path.exists(P("final.mp4")): sys.exit("No final.mp4 in this folder yet.")
    B, T, TL = J(P("brief.json"), {}), J(P("thumbnail.json"), {}), J(P("project", "timeline.json"), {})
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", P("final.mp4")]).decode().strip())
    shots = [s["start"] + s["duration"] / 2 for s in TL.get("scenes", []) if s.get("duration", 0) >= 0.8] or [dur * (i + 0.5) / 24 for i in range(24)]
    shots = [t for t in shots if 0.4 <= t <= dur - 1.5]
    if len(shots) > 60: shots = shots[:: len(shots) // 60 + 1]
    cand = []
    for t in shots:
        a = frame(t); s = score(a) if a is not None else None
        if s: cand.append({"at": round(t, 2), **s})
    cand.sort(key=lambda c: -c["score"]); gap = max(4.0, dur * 0.08); pick = []
    for c in cand:
        if all(abs(c["at"] - p["at"]) >= gap for p in pick): pick.append(c)
        if len(pick) == n: break
    os.makedirs(TD, exist_ok=True)
    short = B.get("format") == "short"; W, H = (1080, 1920) if short else (1280, 720)
    head = str(T.get("headline") or "").upper(); lines = textwrap.wrap(head, 12 if short else 16); size = 150 if short else 110
    font = "/System/Library/Fonts/Supplemental/Impact.ttf"; y0 = int(H * (0.62 if short else 0.08))
    dt = "".join(f",drawtext=fontfile='{font}':text='{l.replace(chr(39), '')}':fontsize={size}:fontcolor=#FFD60A:borderw=10:bordercolor=black:x=(w-text_w)/2:y={y0 + i*int(size*1.1)}" for i, l in enumerate(lines))
    for i, c in enumerate(pick, 1):
        c["n"], c["file"] = i, f"option-{i}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{c['at']:.2f}", "-i", P("final.mp4"), "-frames:v", "1",
                        "-vf", f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},eq=contrast=1.08:saturation=1.15{dt}", os.path.join(TD, c["file"])], check=True)
    old = J(OPT, {}) or {}
    json.dump({"headline": head, "framesLooked": len(cand), "used": old.get("used", 0) if old.get("headline") == head else 0, "options": pick}, open(OPT, "w"), indent=1)
    print(f"{len(pick)} thumbnail choice(s) from {len(cand)} frames: " + ", ".join(f"{c['at']} s (score {c['score']})" for c in pick))
    return TL, B, dur

def extras(TL, B, dur):
    """Hashtags (from the tags) and chapters (from the scene labels of a long video) in youtube.md, when they are not there yet."""
    f = P("youtube.md")
    if not os.path.exists(f): return
    md = open(f, encoding="utf8").read(); add = []
    if not re.search(r"^#{1,3}\s*hashtags\b", md, re.I | re.M) and len(re.findall(r"(?<!\S)#[^\W\d]\w+", md)) < 2:   # a Short's description often has them already
        m = re.search(r"^#{1,3}\s*tags\b[^\n]*\n(.*?)(?=^#{1,3}\s|\Z)", md, re.I | re.M | re.S)
        tags = [t.strip() for t in (m.group(1) if m else "").replace("\n", ",").split(",") if t.strip()]
        tag = lambda t: "#" + "".join(w[:1].upper() + w[1:] for w in re.findall(r"[^\W_]+", t))
        hs = []
        for t in tags:
            if len(t.split()) <= 2 and len(tag(t)) <= 22 and tag(t).lower() not in [h.lower() for h in hs]: hs.append(tag(t))
            if len(hs) == 3: break
        if B.get("format") == "short" and "#shorts" not in [h.lower() for h in hs]: hs.append("#Shorts")
        if hs: add.append("# Hashtags\n" + " ".join(hs))
    if B.get("format") != "short" and dur >= 120 and not re.search(r"^#{1,3}\s*chapters\b", md, re.I | re.M):
        ch = []
        for s in TL.get("scenes", []):
            lab = (s.get("label") or "").strip()
            if lab and (not ch or (lab != ch[-1][1] and s["start"] - ch[-1][0] >= 10)): ch.append((0.0 if not ch else s["start"], lab))
        stamp = lambda t: f"{int(t // 60)}:{int(t % 60):02d}"
        if len(ch) >= 3: add.append("# Chapters\n" + "\n".join(f"{stamp(t)} {l.title().replace(' · ', ': ')}" for t, l in ch))
    if add:
        open(f, "w", encoding="utf8").write(md.rstrip("\n") + "\n\n" + "\n\n".join(add) + "\n"); print("youtube.md: added " + " and ".join(a.split("\n")[0][2:] for a in add))

if "--use" in sys.argv: use(int(sys.argv[sys.argv.index("--use") + 1]))
else: extras(*options())
