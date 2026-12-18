#!/usr/bin/env python3
"""Voiceover for a whole script.  tools/voice.py <video_dir>
Reads script.json (lines: speaker, emotion, delivery, text; voices map; voiceDesign per speaker) and brief.json "voiceEngine"
(config/voices.json: classic | chatterbox | qwen; default classic), makes one clean WAV per line, joins them with natural pauses into
assets/voice.wav and writes assets/lines.json (start/end per line).
  classic     Kokoro-82M: one tone per voice; "emotion" only nudges the speed (as before 22 Nov 2026)
  chatterbox  Chatterbox multilingual v3 (MIT): copies a Kokoro sample of the speaker's voice and sets the emotion strength per line
  qwen        Qwen3-TTS 1.7B (Apache-2.0): VoiceDesign speaks one bright reference clip per speaker from script.json voiceDesign, then
              Qwen3-TTS Base copies it on every line of that speaker (one locked voice; 17a, 8 Dec 2026)
An expressive line that fails is made with classic instead, so the voice step never stops a video (docs/experiments/2026-11-22-emotional-voice)."""
import json, os, re, sys, shutil, tempfile, time
from common import CFG, ROOT, path, run, dur
import cache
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
    "narrator-male": "A bright, friendly male storyteller in his thirties, neutral accent, warm, clear and lively, full of energy, like a favourite YouTube narrator; never flat or sleepy.",
    "narrator-female": "A bright, friendly female storyteller in her thirties, neutral accent, warm, clear and lively, full of energy, like a favourite YouTube narrator; never flat or sleepy.",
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

# SAY (#22, 8 Dec 2026, the user: "Yes, add the fix"; docs/experiments/2026-12-08-say-names): script.json "say" maps a rare name to a
# sounds-like spelling ("Annonay": "Ah-no-nay"), lowercase syllables with hyphens: capitals inside a word were read as letters
# ("Dee-ELL" became "D.L."). Every engine speaks the spelling; the script text, lines.json and the captions keep the real name.
SAY = {k: v for k, v in (S.get("say") or {}).items() if k.strip() and v.strip()}
def say_it(text):
    for name in sorted(SAY, key=len, reverse=True):   # longest first, so "Garcia-Castellanos" wins over "Castellanos"
        text = re.sub(r"(?<![\w'])" + re.escape(name) + r"(?![\w'])", SAY[name], text)
    return text

# qwen (17a, 8 Dec 2026, the user picked version B: "perfect"; docs/experiments/2026-12-08-narrator-voice): VoiceDesign made a new
# voice on every line, so one narrator sounded like several people. Now VoiceDesign speaks ONE bright reference clip per speaker
# (its voiceDesign + an excited, warm invitation), and Qwen Base copies that clip on every line of that speaker. The feeling comes
# from the words and the lively reference, not from per-line notes; beats and the per-emotion speed are not used for qwen.
QWEN_REF_LINE = "Picture this: a quiet place, a tiny clue, and a group of people about to do something amazing. Want to know what happened next? Stay with me."
qrefs = {}
def qwen_ref(speaker, design):   # made once per video and speaker (assets/voice/ref_qwen_<speaker>.wav)
    if speaker not in qrefs:
        f = os.path.join(out_dir, "ref_qwen_" + re.sub(r"[^A-Za-z0-9]+", "_", speaker) + ".wav")
        if not os.path.exists(f):
            tmp, raw = tts(["--model", X["qwen"], "--text", QWEN_REF_LINE, "--instruct", f"{design} Emotion: excited and warm. Inviting the viewer into a great story. {PACE}"])
            run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-ar", "24000", "-ac", "1", f]); shutil.rmtree(tmp)
        qrefs[speaker] = f
    return qrefs[speaker]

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
# Voice cache (tools/cache.py, 15 Dec 2026): a line already spoken with exactly these settings is copied, not made again.
VID = os.path.basename(vd); CACHE = cache.ON and not B.get("experiment"); reused = 0
for i, ln in enumerate(S["lines"]):
    role = S["voices"].get(ln["speaker"], "narrator-male")
    voice = V["voices"].get(role, role)
    text = re.sub(r"\[[^\]]*\]", "", ln["text"]).strip()
    spoken = say_it(text)   # #22: rare names said as their sounds-like spelling; lines.json/captions keep the real spelling
    beat = i in BEATS
    emo = ln.get("emotion", "neutral") if beat else "neutral"; deliv = ln.get("delivery", "") if beat else ""; used = ENGINE
    spd = speed_for(ln.get("emotion", "neutral"))   # speed from the line's own emotion, even when it is not a beat
    wav = os.path.join(out_dir, f"line{i+1:02d}.wav"); key = None; t_line = time.time()
    if CACHE:
        try:   # the reference clips are made here when missing, exactly as the engines below would make them
            if ENGINE == "chatterbox": key = cache.key_of(engine=ENGINE, model=X["chatterbox"], text=re.sub(r"\s*[:;]\s*", ", ", spoken), ref=cache.file_hash(ref_for(voice)), exag=EXAG.get(emo, 0.5), speed=spd, polish=POLISH)
            elif ENGINE == "qwen": key = cache.key_of(engine=ENGINE, model=X["qwenBase"], text=spoken, speed=1.0, polish=POLISH,
                ref=cache.file_hash(qwen_ref(ln["speaker"], (S.get("voiceDesign") or {}).get(ln["speaker"]) or ROLE_DESIGN.get(role, ROLE_DESIGN["narrator-male"]))))
            else: key = cache.key_of(engine="classic", model=V["model"], text=spoken, voice=voice, speed=spd, polish=POLISH)
        except (Exception, SystemExit): key = None
    got = cache.get(key, wav, VID) if key else None
    try:
        if got: raise StopIteration
        if ENGINE == "chatterbox":   # it can stop at a colon or semicolon (22 Nov test dropped half a line): read them as commas
            tmp, raw = tts(["--model", X["chatterbox"], "--text", re.sub(r"\s*[:;]\s*", ", ", spoken), "--ref_audio", ref_for(voice), "--ref_text", REF_LINE, "--exaggeration", str(EXAG.get(emo, 0.5))])
        elif ENGINE == "qwen":   # 17a: Qwen Base copies the speaker's one bright reference clip, so every line is the same person
            design = (S.get("voiceDesign") or {}).get(ln["speaker"]) or ROLE_DESIGN.get(role, ROLE_DESIGN["narrator-male"])
            spd = 1.0   # no slow-down: the copied voice keeps its own lively pace (the per-emotion slow-down made a 150 s video 12% long)
            tmp, raw = tts(["--model", X["qwenBase"], "--text", spoken, "--ref_audio", qwen_ref(ln["speaker"], design), "--ref_text", QWEN_REF_LINE])
        else:
            raise LookupError("classic")
    except StopIteration:   # from the cache: the finished line is already in place
        spd = got["speed"] if got.get("speed") is not None else spd; tmp = None; reused += 1
    except (Exception, SystemExit) as e:   # common.run raises SystemExit on a failed command; a missing output wav is an IndexError
        if ENGINE != "classic": print(f"line {i+1}: {ENGINE} failed ({e}); using classic for this line", flush=True); fell += 1
        used = "classic"; spd = speed_for(ln.get("emotion", "neutral")); tmp, raw = kokoro(spoken, voice, spd)
    if tmp:
        run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af",
             "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
             + (f"atempo={spd}," if used != "classic" and spd != 1.0 else "") + POLISH,
             "-ar", "48000", "-ac", "1", wav])
        shutil.rmtree(tmp)
        if key and used == ENGINE: cache.put(key, wav, VID, used, voice, spd, spoken, time.time() - t_line)   # a line that fell back to classic is not kept under the expressive key
    d = dur(wav)
    nxt = S["lines"][i + 1] if i + 1 < len(S["lines"]) else None
    gap = 0.0 if nxt is None else (FMT.get("gapChange", 0.55) if nxt["speaker"] != ln["speaker"] else FMT.get("gapSame", 0.35)) + min(0.6, float(ln.get("pauseAfter") or 0))
    meta.append({"i": i, "speaker": ln["speaker"], "voice": voice, "engine": used, "emotion": emo, "speed": spd, "beat": beat, "text": text, "start": round(t, 3), "end": round(t + d, 3), "scene": ln.get("scene")})
    files.append((wav, gap)); t += d + gap
    print(f"line {i+1}/{len(S['lines'])} {used} {voice} {emo}{' (beat)' if beat else ''} x{spd} {d:.1f}s" + (f" said: {spoken}" if spoken != text else "") + (" (from cache)" if got else ""), flush=True)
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
print("voice.wav", round(t + lead, 2), "s", f"({ENGINE}{f', {fell} line(s) fell back to classic' if fell else ''}{f', {reused} line(s) from the cache' if reused else ''})")
