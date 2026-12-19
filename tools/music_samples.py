#!/usr/bin/env python3
"""Music mood samples (19 Dec 2026, Channels).  tools/music_samples.py [--force] [mood-id ...]
Plays each mood of config/music-moods.json once with ACE-Step (through tools/music.py, the pipeline's own music tool) and saves
library/music/samples/<id>.mp3, so FE-Reelix can play it in the channel form. Moods that already have a sample are skipped
(--force makes them again). The music server is started once for all of them and closed at the end (one heavy model at a time:
never run this next to a video run)."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from common import CFG, path, run
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = json.load(open(os.path.join(ROOT, "config", "music-moods.json")))
OUT = os.path.join(ROOT, "library", "music", "samples"); os.makedirs(OUT, exist_ok=True)
force = "--force" in sys.argv; only = [a for a in sys.argv[1:] if not a.startswith("--")]
todo = [m for m in M["moods"] if (not only or m["id"] in only) and (force or not os.path.exists(os.path.join(OUT, m["id"] + ".mp3")))]
if not todo: print("every mood has its sample"); sys.exit(0)
API = CFG["music"]["api"]; D = path(CFG["music"]["dir"])
def up():
    try: urllib.request.urlopen(API + "/health", timeout=3); return True
    except Exception: return False
started = False
if not up():   # same start as tools/music.py; music.py then leaves the server open because it did not start it
    env = dict(os.environ, ACESTEP_LM_BACKEND="mlx", TOKENIZERS_PARALLELISM="false", ACESTEP_INIT_LLM="auto")
    subprocess.Popen(["uv", "run", "acestep-api", "--host", "127.0.0.1", "--port", "8001"], cwd=D, env=env,
                     stdout=open(os.path.join(D, "server.log"), "w"), stderr=subprocess.STDOUT)
    started = True
    for _ in range(60):
        time.sleep(5)
        if up(): break
    else: raise SystemExit("music server did not start")
try:
    for m in todo:
        t0 = time.time(); tmp = tempfile.mkdtemp(); os.makedirs(os.path.join(tmp, "assets"))
        subprocess.run([sys.executable, os.path.join(ROOT, "tools", "music.py"), tmp, m["prompt"], str(M.get("sampleSeconds", 30))], check=True)
        run(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(tmp, "assets", "music.wav"), "-codec:a", "libmp3lame", "-b:a", "160k", os.path.join(OUT, m["id"] + ".mp3")])
        shutil.rmtree(tmp, ignore_errors=True)
        print(f"{m['id']}.mp3 in {time.time() - t0:.0f} s", flush=True)
finally:
    if started: subprocess.run("lsof -ti tcp:8001 | xargs kill", shell=True)
