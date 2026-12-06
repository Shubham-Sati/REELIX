#!/usr/bin/env python3
"""Voiceover for a whole script.  tools/voice.py <video_dir>
Reads script.json (lines: speaker, emotion, delivery, text; voices map; voiceDesign per speaker) and brief.json "voiceEngine"
(config/voices.json: classic | chatterbox | qwen; default classic), makes one clean WAV per line, joins them with natural pauses into
assets/voice.wav and writes assets/lines.json (start/end per line).
  classic     Kokoro-82M: one tone per voice; "emotion" only nudges the speed (as before 22 Nov 2026)
  chatterbox  Chatterbox multilingual v3 (MIT): copies a Kokoro sample of the speaker's voice and sets the emotion strength per line
  qwen        Qwen3-TTS 1.7B VoiceDesign (Apache-2.0): designs the voice from script.json voiceDesign and follows the line's emotion + delivery
An expressive line that fails is made with classic instead, so the voice step never stops a video (docs/experiments/2026-11-22-emotional-voice)."""
import json, os, re, sys, shutil, tempfile
from common import CFG, ROOT, path, run, dur
vd = os.path.abspath(sys.argv[1]); S = json.load(open(os.path.join(vd, "script.json")))   # a full path: relative ones break the concat list
B = json.load(open(os.path.join(vd, "brief.json"))) if os.path.exists(os.path.join(vd, "brief.json")) else {}
VC = json.load(open(os.path.join(ROOT, "config", "voices.json")))
ENGINE = B.get("voiceEngine") or VC.get("default", "classic")
if ENGINE not in VC["engines"]: ENGINE = "classic"
V = CFG["voice"]; X = V.get("expressive", {}); out_dir = os.path.join(vd, "assets", "voice"); os.makedirs(out_dir, exist_ok=True)
# P7 pace (30 Nov 2026, config/voices.json "pace" + "speedByEmotion"): every line's speed follows its emotion (not only beat lines),
# times a base per format (Shorts faster), kept between min and max; gaps per format; "pauseAfter" on a line adds a pause.
PC = VC.get("pace", {}); FMT = PC.get("short" if B.get("format", "short") == "short" else "video", {"base": 1.0, "gapSame": 0.35, "gapChange": 0.55})
SPEED = VC.get("speedByEmotion", {"neutral": 1.0})
def speed_for(emotion): return round(min(PC.get("max", 1.3), max(PC.get("min", 0.85), FMT.get("base", 1.0) * SPEED.get(emotion, SPEED.get("neutral", 1.0)))), 3)
EXAG = {"neutral": 0.4, "calm": 0.35, "whisper": 0.3, "warm": 0.5, "curious": 0.55, "sad": 0.5, "sarcastic": 0.6, "happy": 0.65, "playful": 0.75, "dramatic": 0.8, "excited": 0.85}
ROLE_DESIGN = {   # qwen: a voice for each role when script.json has no voiceDesign for that speaker (synthetic voices only)
    "narrator-male": "A warm, clear male storyteller in his thirties, neutral accent, friendly and confident.",
    "narrator-female": "A warm, clear female storyteller in her thirties, neutral accent, friendly and confident.",
    "man-1": "A man in his thirties, neutral accent, natural and relaxed.", "man-2": "A man in his forties, deeper voice, calm.",
    "man-3": "A young man in his twenties, light and quick.", "woman-1": "A woman in her thirties, bright and kind.",
    "woman-2": "A woman in her twenties, soft and lively.", "girl": "A young girl about eight years old, bright, high and eager.",
    "boy": "A young boy about nine years old, cheerful and quick.", "old-man": "An old man in his seventies, slow, warm and a little gravelly.",
    "old-woman": "An old woman in her seventies, gentle, warm and slightly shaky."}
PACE = "Natural, lively pace with short pauses, as in a YouTube video."
POLISH = "highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-16:TP=-1.5:LRA=7"

def tts(args):
    tmp = tempfile.mkdtemp(); run([path(V["bin"]), *args, "--output_path", tmp, "--file_prefix", "l", "--join_audio"])
    return tmp, os.path.join(tmp, [f for f in os.listdir(tmp) if f.endswith(".wav")][0])
def kokoro(text, voice, speed=1.0): return tts(["--model", V["model"], "--text", text, "--voice", voice, "--lang_code", voice[0], "--speed", str(speed)])
REF_LINE = "Every story starts somewhere small, and this one starts on a sunny farm."
refs = {}
def ref_for(voice):   # chatterbox copies a few seconds of the Kokoro voice (Apache-2.0), made once per video and voice
    if voice not in refs:
        f = os.path.join(out_dir, f"ref_{voice}.wav")
        if not os.path.exists(f):
            tmp, raw = kokoro(REF_LINE, voice); run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-ar", "24000", "-ac", "1", f]); shutil.rmtree(tmp)
        refs[voice] = f
    return refs[voice]

# BEATS (the user, 22 Nov 2026: not a feeling on every line): only a few "beat" lines keep their emotion and delivery; every other line is read
# in the speaker's base tone (voiceDesign). Older scripts without "beat": the lines with a non-neutral emotion are the candidates.
# Cap: about 1 in 4 lines (a Short at most 4), never two beats in a row; when there are too many, the first, the last and evenly spaced ones stay.
LINES = S["lines"]; n = len(LINES)
marked = any("beat" in ln for ln in LINES)
cand = [i for i, ln in enumerate(LINES) if (ln.get("beat") is True if marked else ln.get("emotion", "neutral") not in ("neutral", "", None))]
cap = max(2, round(n * 0.25)); cap = min(cap, 4) if B.get("format") == "short" else cap
spaced = []
for i in cand:
    if not spaced or i - spaced[-1] > 1: spaced.append(i)   # never two in a row
if len(spaced) > cap:
    keep = {spaced[0], spaced[-1]} if cap >= 2 else {spaced[0]}
    rest = [x for x in spaced if x not in keep]; need = cap - len(keep)
    keep |= {rest[round(k * (len(rest) - 1) / max(1, need - 1))] for k in range(need)} if need > 0 and rest else set()
    spaced = sorted(keep)
BEATS = set(spaced)
print(f"beats: {len(BEATS)} of {n} lines (cap {cap}; candidates {len(cand)}): {[i + 1 for i in sorted(BEATS)]}", flush=True)

files, meta, t, fell = [], [], 0.0, 0
for i, ln in enumerate(S["lines"]):
    role = S["voices"].get(ln["speaker"], "narrator-male")
    voice = V["voices"].get(role, role)
    text = re.sub(r"\[[^\]]*\]", "", ln["text"]).strip()
    beat = i in BEATS
    emo = ln.get("emotion", "neutral") if beat else "neutral"; deliv = ln.get("delivery", "") if beat else ""; used = ENGINE
    spd = speed_for(ln.get("emotion", "neutral"))   # speed from the line's own emotion, even when it is not a beat
    try:
        if ENGINE == "chatterbox":   # it can stop at a colon or semicolon (22 Nov test dropped half a line): read them as commas
            tmp, raw = tts(["--model", X["chatterbox"], "--text", re.sub(r"\s*[:;]\s*", ", ", text), "--ref_audio", ref_for(voice), "--ref_text", REF_LINE, "--exaggeration", str(EXAG.get(emo, 0.5))])
        elif ENGINE == "qwen":
            design = (S.get("voiceDesign") or {}).get(ln["speaker"]) or ROLE_DESIGN.get(role, ROLE_DESIGN["narrator-male"])
            how = f"Emotion: {emo}. {deliv}" if beat else "Read this line in your base tone: natural and conversational, no special emotion."
            tmp, raw = tts(["--model", X["qwen"], "--text", text, "--instruct", f"{design} {how} {PACE}".strip()])
        else:
            raise LookupError("classic")
    except (Exception, SystemExit) as e:   # common.run raises SystemExit on a failed command; a missing output wav is an IndexError
        if ENGINE != "classic": print(f"line {i+1}: {ENGINE} failed ({e}); using classic for this line", flush=True); fell += 1
        used = "classic"; tmp, raw = kokoro(text, voice, spd)
    wav = os.path.join(out_dir, f"line{i+1:02d}.wav")
    run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af",
         "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
         + (f"atempo={spd}," if used != "classic" and spd != 1.0 else "") + POLISH,
         "-ar", "48000", "-ac", "1", wav])
    shutil.rmtree(tmp)
    d = dur(wav)
    nxt = S["lines"][i + 1] if i + 1 < len(S["lines"]) else None
    gap = 0.0 if nxt is None else (FMT.get("gapChange", 0.55) if nxt["speaker"] != ln["speaker"] else FMT.get("gapSame", 0.35)) + min(0.6, float(ln.get("pauseAfter") or 0))
    meta.append({"i": i, "speaker": ln["speaker"], "voice": voice, "engine": used, "emotion": emo, "speed": spd, "beat": beat, "text": text, "start": round(t, 3), "end": round(t + d, 3), "scene": ln.get("scene")})
    files.append((wav, gap)); t += d + gap
    print(f"line {i+1}/{len(S['lines'])} {used} {voice} {emo}{' (beat)' if beat else ''} x{spd} {d:.1f}s", flush=True)
lead = 0.3   # breath before the first word
lst = os.path.join(out_dir, "concat.txt")
sil = os.path.join(out_dir, "sil.wav")
with open(lst, "w") as f:
    run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(lead), sil])
    f.write(f"file '{sil}'\n")
    for wav, gap in files:
        f.write(f"file '{wav}'\n")
        if gap:
            g = wav.replace(".wav", "_gap.wav")
            run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(gap), g]); f.write(f"file '{g}'\n")
run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-ar", "48000", "-ac", "1", os.path.join(vd, "assets", "voice.wav")])
for m in meta: m["start"] += lead; m["end"] += lead
json.dump({"durationSec": round(dur(os.path.join(vd, "assets", "voice.wav")), 3), "engine": ENGINE, "fallbackLines": fell, "beats": sorted(i + 1 for i in BEATS), "lines": meta}, open(os.path.join(vd, "assets", "lines.json"), "w"), indent=1)
print("voice.wav", round(t + lead, 2), "s", f"({ENGINE}{f', {fell} line(s) fell back to classic' if fell else ''})")
