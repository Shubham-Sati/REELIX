"""Voice cache (major improvement 1.1, 15 Dec 2026): a spoken line made once is not made again.
The key is everything that decides how a line sounds: engine, model, the spoken text, voice, speed, emotion strength, the
reference clip the expressive engines copy, and the clean-up filter. The finished line (after clean-up) is kept in
library/cache/voice/<key>.wav and listed in library/reelix.db (table voice_cache; hits and misses in cache_events).
Off with REELIX_VOICE_CACHE=0 or REELIX_DB=0, and for timing tests (brief.json "experiment"). Nothing here can stop the voice:
every error means "not in the cache"."""
import hashlib, json, os, shutil, sqlite3, time
from common import ROOT

DIR = os.path.join(ROOT, "library", "cache", "voice")
DBF = os.path.join(ROOT, "library", "reelix.db")
ON = os.environ.get("REELIX_VOICE_CACHE") != "0" and os.environ.get("REELIX_DB") != "0"
now = lambda: time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())

def _db():
    c = sqlite3.connect(DBF, timeout=5)
    c.execute("CREATE TABLE IF NOT EXISTS voice_cache (key TEXT PRIMARY KEY, engine TEXT, voice TEXT, speed REAL, text TEXT, file TEXT NOT NULL, bytes INTEGER, seconds REAL, video_id TEXT, created TEXT, hits INTEGER NOT NULL DEFAULT 0, last_used TEXT)")
    c.execute("CREATE TABLE IF NOT EXISTS cache_events (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, video_id TEXT, kind TEXT NOT NULL, hit INTEGER NOT NULL, key TEXT, what TEXT, saved_seconds REAL)")
    return c

def file_hash(f):
    return hashlib.sha256(open(f, "rb").read()).hexdigest() if f and os.path.exists(f) else ""

def key_of(**parts):
    return hashlib.sha256(json.dumps(parts, sort_keys=True, ensure_ascii=False).encode()).hexdigest()

def get(key, out, video):
    """Copy the cached line to `out`. Returns its saved facts ({"speed": ...}) or None."""
    if not ON: return None
    try:
        c = _db(); row = c.execute("SELECT file, speed, seconds FROM voice_cache WHERE key = ?", (key,)).fetchone()
        f = os.path.join(ROOT, row[0]) if row else None
        hit = bool(f and os.path.exists(f) and os.path.getsize(f) > 1000)
        if hit:
            shutil.copyfile(f, out); c.execute("UPDATE voice_cache SET hits = hits + 1, last_used = ? WHERE key = ?", (now(), key))
        c.execute("INSERT INTO cache_events (at, video_id, kind, hit, key, what, saved_seconds) VALUES (?, ?, 'voice', ?, ?, ?, ?)",
                  (now(), video, 1 if hit else 0, key, os.path.basename(out), row[2] if hit else None))
        c.commit(); c.close()
        return {"speed": row[1]} if hit else None
    except Exception:
        return None

def put(key, wav, video, engine, voice, speed, text, seconds):
    if not ON: return
    try:
        os.makedirs(DIR, exist_ok=True); f = os.path.join(DIR, key + ".wav"); shutil.copyfile(wav, f)
        c = _db()
        c.execute("INSERT OR REPLACE INTO voice_cache (key, engine, voice, speed, text, file, bytes, seconds, video_id, created, hits) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)",
                  (key, engine, voice, speed, text, os.path.relpath(f, ROOT), os.path.getsize(f), round(seconds, 2), video, now()))
        c.commit(); c.close()
    except Exception:
        pass
