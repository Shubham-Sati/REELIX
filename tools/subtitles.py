#!/usr/bin/env python3
"""English subtitle file for YouTube Studio (user, 6 Dec 2026).  tools/subtitles.py <video_dir>

Reads assets/captions.json (the script's own words with whisper times, made by tools/captions.py in every run) and writes
<video_dir>/subtitles.en.srt: one cue per short phrase, cut at a sentence end, a pause over 0.5 s, about 40 characters or
3.5 s; a 1-2 word sentence end ("it.", "testing.") is joined to the cue before it. Upload in YouTube Studio: Subtitles ->
Add language -> Upload file -> With timing. The Hindi file (subtitles.hi.srt) is translated from this one, cue by cue."""
import json, os, sys

vd = sys.argv[1]
words = json.load(open(os.path.join(vd, "assets", "captions.json")))
if isinstance(words, dict): words = words.get("words", [])
words = [w for w in words if str(w.get("text", "")).strip()]
if not words: sys.exit("no words in assets/captions.json")

def stamp(s):
    ms = int(round(max(0, s) * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); sec, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{sec:02},{ms:03}"

cues, cur = [], []
for i, w in enumerate(words):
    cur.append(w); text = " ".join(x["text"] for x in cur); nxt = words[i + 1] if i + 1 < len(words) else None
    if not nxt or w["text"][-1] in ".?!" or nxt["start"] - w["end"] > 0.5 or len(text) >= 38 or w["end"] - cur[0]["start"] >= 3.5:
        cues.append([cur[0]["start"], w["end"], text]); cur = []
out = []
for c in cues:
    if out and len(c[2].split()) <= 2 and out[-1][2][-1] not in ".?!" and c[0] - out[-1][1] < 0.3:
        out[-1][1] = c[1]; out[-1][2] += " " + c[2]
    else:
        out.append(c)
srt = "".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{t}\n\n" for i, (a, b, t) in enumerate(out, 1))
open(os.path.join(vd, "subtitles.en.srt"), "w", encoding="utf-8").write(srt)
print(f"subtitles.en.srt: {len(out)} cues")
