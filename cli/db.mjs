// The REELIX database: library/reelix.db (SQLite, built into Node; no install, offline). Major improvement 1 (15 Dec 2026).
// The files in each video folder stay the source: agents and the pipeline write them as before. This database is a copy of
// them (so FE-Reelix can read one place), plus the things that live only here: published marks, runs, the agent-call
// ledger, the voice cache list and Claude usage. Channels (19 Dec 2026) are files too (channels/<id>/channel.json, see
// cli/channels.mjs); the `channels` table is their copy, and a video's channel_id comes from its brief.json "channel".
//   node cli/db.mjs rebuild            read every video, idea list, experiment and optimization into the database
//   node cli/db.mjs sync <video-id>    one video
//   node cli/db.mjs stats              rows per table, cache hits
//   node cli/db.mjs fresh <sfx|model|prop> [n]   the least-used library assets (for picking unused ones first)
// Rules: nothing here may fail a video (every caller wraps it); delete library/reelix.db* and run rebuild to make it again
// (published marks are lost then: they live only here, so keep the file).
// No npm packages and no imports from this repo except ./channels.mjs (itself import-free): FE-Reelix loads this file too.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { listChannels } from "./channels.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = path.resolve(HERE, "..");
export const DB_FILE = (root = DEFAULT_ROOT) => path.join(root, "library", "reelix.db");
/** Off switch for everything here: REELIX_DB=0 (the pipeline and FE-Reelix then use only the files, as before 15 Dec 2026). */
export const dbOn = () => process.env.REELIX_DB !== "0";

function sqlite() {   // node:sqlite prints an "experimental" warning once: keep it out of the pipeline's panel and logs
  const emit = process.emitWarning;
  process.emitWarning = (w, ...a) => (/SQLite/i.test(String(w?.message || w)) ? undefined : emit.call(process, w, ...a));
  try { return process.getBuiltinModule("node:sqlite"); } finally { process.emitWarning = emit; }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS channels (id TEXT PRIMARY KEY, name TEXT NOT NULL, niche TEXT, language TEXT, settings TEXT NOT NULL DEFAULT '{}', created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS videos (
  id TEXT PRIMARY KEY, channel_id TEXT NOT NULL DEFAULT 'default', name TEXT, title TEXT, about TEXT, format TEXT, style TEXT, look TEXT,
  voice_engine TEXT, target_sec REAL, duration_sec REAL, score REAL, first_score REAL, created TEXT, updated TEXT,
  state TEXT NOT NULL DEFAULT 'in progress', deleted INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0, published_at TEXT, platforms TEXT NOT NULL DEFAULT '[]', link TEXT, note TEXT,
  brief TEXT, synced_at TEXT);
CREATE INDEX IF NOT EXISTS videos_channel ON videos (channel_id, published, format);
CREATE TABLE IF NOT EXISTS files (
  path TEXT PRIMARY KEY, scope TEXT NOT NULL, owner TEXT NOT NULL, rel TEXT NOT NULL, content TEXT, bytes INTEGER, mtime_ms REAL, hash TEXT, synced_at TEXT);
CREATE INDEX IF NOT EXISTS files_owner ON files (scope, owner);
CREATE VIEW IF NOT EXISTS video_files AS SELECT owner AS video_id, rel AS path, content, bytes, mtime_ms, hash, synced_at FROM files WHERE scope = 'videos';
CREATE TABLE IF NOT EXISTS video_media (video_id TEXT NOT NULL, path TEXT NOT NULL, kind TEXT, bytes INTEGER, mtime_ms REAL, PRIMARY KEY (video_id, path));
CREATE TABLE IF NOT EXISTS runs (id INTEGER PRIMARY KEY AUTOINCREMENT, video_id TEXT NOT NULL, source TEXT, started TEXT NOT NULL, ended TEXT, state TEXT NOT NULL DEFAULT 'running', seconds REAL, note TEXT);
CREATE TABLE IF NOT EXISTS run_steps (run_id INTEGER NOT NULL, step_id TEXT NOT NULL, label TEXT, state TEXT, started TEXT, ended TEXT, seconds REAL, detail TEXT, PRIMARY KEY (run_id, step_id));
CREATE TABLE IF NOT EXISTS ideas (id TEXT PRIMARY KEY, channel_id TEXT NOT NULL DEFAULT 'default', list TEXT, topic TEXT, source TEXT, name TEXT, title TEXT, format TEXT, score REAL, saved TEXT, data TEXT);
CREATE TABLE IF NOT EXISTS experiments (id TEXT PRIMARY KEY, channel_id TEXT NOT NULL DEFAULT 'default', date TEXT, title TEXT, has_notes INTEGER, folder TEXT);
CREATE TABLE IF NOT EXISTS optimizations (id TEXT PRIMARY KEY, title TEXT, status TEXT, area TEXT, created TEXT, finished TEXT, next TEXT, summary TEXT, meta TEXT);
CREATE TABLE IF NOT EXISTS agent_calls (
  id INTEGER PRIMARY KEY AUTOINCREMENT, video_id TEXT, run_id INTEGER, agent TEXT, model TEXT, task TEXT, key TEXT, started TEXT, seconds REAL,
  ok INTEGER, reused INTEGER NOT NULL DEFAULT 0, outputs TEXT);
CREATE INDEX IF NOT EXISTS agent_calls_key ON agent_calls (key);
CREATE TABLE IF NOT EXISTS prompt_cache (key TEXT PRIMARY KEY, agent TEXT, task TEXT, video_id TEXT, outputs TEXT NOT NULL, created TEXT, hits INTEGER NOT NULL DEFAULT 0, last_used TEXT);
CREATE TABLE IF NOT EXISTS voice_cache (key TEXT PRIMARY KEY, engine TEXT, voice TEXT, speed REAL, text TEXT, file TEXT NOT NULL, bytes INTEGER, seconds REAL, video_id TEXT, created TEXT, hits INTEGER NOT NULL DEFAULT 0, last_used TEXT);
CREATE TABLE IF NOT EXISTS asset_uses (video_id TEXT NOT NULL, kind TEXT NOT NULL, asset TEXT NOT NULL, uses INTEGER NOT NULL DEFAULT 1, PRIMARY KEY (video_id, kind, asset));
CREATE INDEX IF NOT EXISTS asset_uses_asset ON asset_uses (kind, asset);
CREATE TABLE IF NOT EXISTS usage (
  video_id TEXT NOT NULL, session TEXT NOT NULL, agent TEXT, model TEXT, started TEXT, ended TEXT, minutes REAL, turns INTEGER,
  input INTEGER, cache_write INTEGER, cache_read INTEGER, output INTEGER, max_context INTEGER, PRIMARY KEY (video_id, session));
CREATE TABLE IF NOT EXISTS cache_events (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, video_id TEXT, kind TEXT NOT NULL, hit INTEGER NOT NULL, key TEXT, what TEXT, saved_seconds REAL);
`;

const TEXT = /\.(json|md|srt|txt|tsx|ts)$/i;
const MEDIA = /\.(mp4|mov|webm|wav|mp3|png|jpe?g|webp)$/i;
const MAX_TEXT = 2 * 1024 * 1024;
const now = () => new Date().toISOString();
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const readJson = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const st = (f) => { try { return fs.statSync(f); } catch { return null; } };
const lsDirs = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((x) => x.isDirectory() && !x.name.startsWith(".")).map((x) => x.name).sort(); } catch { return []; } };

/** Which text files of a video are copied in: everything agents and tools write as text, but no logs (long, they change every second). */
function videoTextFiles(dir) {
  const out = [];
  const add = (rel, re = TEXT) => { try { for (const f of fs.readdirSync(path.join(dir, rel))) if (re.test(f) && !f.startsWith(".")) out.push(rel ? `${rel}/${f}` : f); } catch { /* no such folder */ } };
  add(""); add("assets", /\.json$/i); add("characters", /\.json$/i); add("project", /\.json$/i); add("project/custom", /\.(tsx|ts|json)$/i);
  for (const f of ["logs/usage.json", "logs/shot-times.json"]) if (fs.existsSync(path.join(dir, f))) out.push(f);
  return out;
}
function videoMediaFiles(dir) {
  const out = [];
  const add = (rel) => { try { for (const f of fs.readdirSync(path.join(dir, rel))) if (MEDIA.test(f) && !f.startsWith(".")) out.push(rel ? `${rel}/${f}` : f); } catch { /* no such folder */ } };
  add(""); add("assets"); add("assets/images"); add("assets/clips"); add("assets/voice"); add("characters");
  return out;
}
const mediaKind = (f) => (/\.(mp4|mov|webm)$/i.test(f) ? "video" : /\.(wav|mp3)$/i.test(f) ? "audio" : "image");

/** Open (and create) the database. Returns null when it is switched off or cannot be opened: callers then use the files. */
export function openDb(root = DEFAULT_ROOT) {
  if (!dbOn()) return null;
  let db;
  try {
    const { DatabaseSync } = sqlite();
    fs.mkdirSync(path.dirname(DB_FILE(root)), { recursive: true });
    db = new DatabaseSync(DB_FILE(root));
    db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;");
    db.exec(SCHEMA);
  } catch { return null; }
  const q = (sql) => db.prepare(sql);
  const videosDir = path.join(root, "videos");
  const relOf = (abs) => path.relative(root, abs).split(path.sep).join("/");
  /** videos/<id>/a/b.json -> { scope: "videos", owner: "<id>", rel: "a/b.json" }; docs/experiments/<id>/STATS.md -> experiments. */
  const place = (rel) => {
    const p = rel.split("/");
    if (p[0] === "videos" && p.length > 2) return { scope: "videos", owner: p[1], rel: p.slice(2).join("/") };
    if (p[0] === "ideas" && p.length === 2) return { scope: "ideas", owner: p[1].replace(/\.json$/i, ""), rel: p[1] };
    if (p[0] === "optimizations" && p.length > 2) return { scope: "optimizations", owner: p[1], rel: p.slice(2).join("/") };
    if (p[0] === "docs" && p[1] === "experiments" && p.length > 3) return { scope: "experiments", owner: p[2], rel: p.slice(3).join("/") };
    return null;
  };
  const getFile = q("SELECT content, bytes, mtime_ms FROM files WHERE path = ?");
  const putFile = q("INSERT INTO files (path, scope, owner, rel, content, bytes, mtime_ms, hash, synced_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(path) DO UPDATE SET content = excluded.content, bytes = excluded.bytes, mtime_ms = excluded.mtime_ms, hash = excluded.hash, synced_at = excluded.synced_at");
  const delFile = q("DELETE FROM files WHERE path = ?");

  const api = {
    file: DB_FILE(root), root, raw: db,
    /** Copy channels/<id>/channel.json into the `channels` table (all of them, deleted ones too: settings.deleted says so). */
    syncChannels() {
      const all = listChannels(root, { withDeleted: true });
      if (!all.length) return 0;
      db.exec("BEGIN");
      try {
        db.exec("DELETE FROM channels");
        const put = q("INSERT INTO channels (id, name, niche, language, settings, created) VALUES (?, ?, ?, ?, ?, ?)");
        for (const c of all) { const { id, name, niche, language, created, ...rest } = c; put.run(id, name || id, niche || "", language || "en", JSON.stringify(rest), created || now()); }
        db.exec("COMMIT");
      } catch (e) { try { db.exec("ROLLBACK"); } catch { /* nothing open */ } throw e; }
      return all.length;
    },
    close() { try { db.close(); } catch { /* already closed */ } },

    /** The text of a file, from the database when its copy is current (same size and change time), else from disk (and the copy
     *  is renewed). undefined = "not a file this database keeps": the caller reads the disk itself. null = the file is not there. */
    readText(abs) {
      const rel = relOf(abs);
      if (rel.startsWith("..") || !TEXT.test(rel) || /(^|\/)logs\//.test(rel) && !/logs\/(usage|shot-times)\.json$/.test(rel)) return undefined;
      const pl = place(rel); if (!pl) return undefined;
      const s = st(abs);
      if (!s || !s.isFile()) { try { delFile.run(rel); } catch { /* busy: next time */ } return null; }
      if (s.size > MAX_TEXT) return undefined;
      try {
        const row = getFile.get(rel);
        if (row && row.bytes === s.size && row.mtime_ms === s.mtimeMs) return row.content;
        const content = fs.readFileSync(abs, "utf8");
        putFile.run(rel, pl.scope, pl.owner, pl.rel, content, s.size, s.mtimeMs, sha(content), now());
        return content;
      } catch { return undefined; }
    },
    readJson(abs, fallback = null) { const t = api.readText(abs); if (t === undefined) return readJson(abs, fallback); try { return JSON.parse(t); } catch { return fallback; } },

    /** Copy one video folder in: its row in `videos`, every text file, the list of its media files, the library assets it used. */
    syncVideo(id) {
      const dir = path.join(videosDir, id);
      const brief = readJson(path.join(dir, "brief.json")); if (!brief) return false;
      db.exec("BEGIN");
      try {
        const keep = new Set();
        for (const f of videoTextFiles(dir)) { keep.add(`videos/${id}/${f}`); api.readText(path.join(dir, f)); }
        for (const r of q("SELECT path FROM files WHERE scope = 'videos' AND owner = ?").all(id)) if (!keep.has(r.path)) delFile.run(r.path);
        q("DELETE FROM video_media WHERE video_id = ?").run(id);
        const putMedia = q("INSERT INTO video_media (video_id, path, kind, bytes, mtime_ms) VALUES (?, ?, ?, ?, ?)");
        for (const f of videoMediaFiles(dir)) { const s = st(path.join(dir, f)); if (s) putMedia.run(id, f, mediaKind(f), s.size, s.mtimeMs); }
        const script = api.readJson(path.join(dir, "script.json")), review = api.readJson(path.join(dir, "review.json"));
        const timeline = api.readJson(path.join(dir, "project", "timeline.json")), lines = api.readJson(path.join(dir, "assets", "lines.json"));
        const fixed = /score:\s*\**\s*([\d.]+)/i.exec(api.readText(path.join(dir, "review.md")) || "");
        const final = st(path.join(dir, "final.mp4"));
        api.upsertVideo({
          id, channel: brief.channel || "default", name: brief.name || id, title: script?.title || brief.title || id, about: brief.about || "", format: brief.format || "short",
          style: brief.style || "animated", look: brief.look || "painted", voiceEngine: brief.voiceEngine || "classic", targetSec: brief.targetSec ?? null,
          durationSec: timeline?.durationSec ?? lines?.durationSec ?? null, score: fixed ? Number(fixed[1]) : review?.score ?? null, firstScore: review?.score ?? null,
          created: brief.created || null, updated: (final || st(dir))?.mtime?.toISOString() ?? null,
          state: final && fs.existsSync(path.join(dir, "lessons.md")) ? "finished" : "in progress",
          deleted: fs.existsSync(path.join(dir, "deleted.json")), brief,
        });
        api.syncAssets(id, dir);
        db.exec("COMMIT");
        return true;
      } catch (e) { try { db.exec("ROLLBACK"); } catch { /* nothing open */ } throw e; }
    },
    /** The `videos` row (what a list needs). The channel comes from brief.json "channel" (none = default); the published
     *  mark is never touched here: it lives only in the database. */
    upsertVideo(v) {
      q(`INSERT INTO videos (id, channel_id, name, title, about, format, style, look, voice_engine, target_sec, duration_sec, score, first_score, created, updated, state, deleted, brief, synced_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET channel_id = excluded.channel_id, name = excluded.name, title = excluded.title, about = excluded.about, format = excluded.format, style = excluded.style, look = excluded.look,
           voice_engine = excluded.voice_engine, target_sec = excluded.target_sec, duration_sec = excluded.duration_sec, score = excluded.score, first_score = excluded.first_score,
           created = COALESCE(excluded.created, videos.created), updated = excluded.updated, state = excluded.state, deleted = excluded.deleted,
           brief = COALESCE(excluded.brief, videos.brief), synced_at = excluded.synced_at`)
        .run(v.id, v.channel || "default", v.name ?? null, v.title ?? null, v.about ?? null, v.format ?? null, v.style ?? null, v.look ?? null, v.voiceEngine ?? null, v.targetSec ?? null,
          v.durationSec ?? null, v.score ?? null, v.firstScore ?? null, v.created ?? null, v.updated ?? null, v.state || "in progress", v.deleted ? 1 : 0,
          v.brief ? JSON.stringify(v.brief) : null, now());
    },
    /** Library assets a video used: sound effects (assets/sfx.json), models and props named in its 3D code or storyboard. */
    syncAssets(id, dir) {
      const uses = new Map(), add = (kind, a) => { const k = `${kind}\n${a}`; uses.set(k, (uses.get(k) || 0) + 1); };
      for (const x of api.readJson(path.join(dir, "assets", "sfx.json"), []) || []) if (x?.id) add("sfx", String(x.id));
      const board = api.readJson(path.join(dir, "storyboard.json"));
      for (const sc of board?.scenes || []) for (const sh of sc.shots || []) for (const o of sh.objects || []) add("model", String(o).replace(/^.*models\//, ""));
      for (const r of q("SELECT rel, content FROM files WHERE scope = 'videos' AND owner = ? AND rel LIKE 'project/custom/%'").all(id)) {
        for (const m of new Set(r.content?.match(/models\/[A-Za-z0-9_./-]+\.(?:glb|gltf|obj|fbx)/g) || [])) add("model", m.replace(/^models\//, ""));
        const p = /^project\/custom\/_prop_([a-z0-9-]+)\.tsx$/.exec(r.rel); if (p) add("prop", p[1]);
      }
      q("DELETE FROM asset_uses WHERE video_id = ?").run(id);
      const put = q("INSERT INTO asset_uses (video_id, kind, asset, uses) VALUES (?, ?, ?, ?)");
      for (const [k, n] of uses) { const [kind, a] = k.split("\n"); put.run(id, kind, a, n); }
    },

    /* ---- published marks (these live only in the database) and channels (a copy of channels/) ---- */
    videoMeta(id) {
      const r = q("SELECT channel_id, published, published_at, platforms, link, note FROM videos WHERE id = ?").get(id);
      if (!r) return { channel: "default", published: false, publishedAt: null, platforms: [], link: "", note: "" };
      let platforms = []; try { platforms = JSON.parse(r.platforms || "[]"); } catch { /* keep [] */ }
      return { channel: r.channel_id, published: !!r.published, publishedAt: r.published_at, platforms, link: r.link || "", note: r.note || "" };
    },
    setPublished(id, on, { platforms = [], link = "", note = "", at = null } = {}) {
      const r = q("SELECT id FROM videos WHERE id = ?").get(id); if (!r) return null;
      if (on) q("UPDATE videos SET published = 1, published_at = ?, platforms = ?, link = ?, note = ? WHERE id = ?").run(at || now(), JSON.stringify(platforms), link, note, id);
      else q("UPDATE videos SET published = 0, published_at = NULL, platforms = '[]', link = NULL, note = NULL WHERE id = ?").run(id);
      return api.videoMeta(id);
    },
    channels() { return q("SELECT c.id, c.name, c.niche, c.language, c.settings, c.created, (SELECT COUNT(*) FROM videos v WHERE v.channel_id = c.id AND v.deleted = 0) AS videos, (SELECT COUNT(*) FROM ideas i WHERE i.channel_id = c.id) AS ideas FROM channels c ORDER BY c.id = 'default' DESC, c.created").all().map((c) => ({ ...c, settings: JSON.parse(c.settings || "{}") })); },

    /* ---- runs: one row per pipeline run, one per step ---- */
    runStart(videoId, source) {
      // a run that was stopped or killed never wrote its end: close it now, so only one run of a video is ever "running"
      q("UPDATE run_steps SET state = 'stopped', ended = ? WHERE state = 'running' AND run_id IN (SELECT id FROM runs WHERE video_id = ? AND state = 'running')").run(now(), videoId);
      q("UPDATE runs SET state = 'stopped', ended = ? WHERE video_id = ? AND state = 'running'").run(now(), videoId);
      return Number(q("INSERT INTO runs (video_id, source, started) VALUES (?, ?, ?)").run(videoId, source || "terminal", now()).lastInsertRowid); 
    },
    stepStart(run, stepId, label) { q("INSERT INTO run_steps (run_id, step_id, label, state, started) VALUES (?, ?, ?, 'running', ?) ON CONFLICT(run_id, step_id) DO UPDATE SET state = 'running', started = excluded.started, ended = NULL").run(run, stepId, label || "", now()); },
    stepEnd(run, stepId, label, state, seconds, detail) {
      q("INSERT INTO run_steps (run_id, step_id, label, state, ended, seconds, detail) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(run_id, step_id) DO UPDATE SET state = excluded.state, ended = excluded.ended, seconds = excluded.seconds, detail = excluded.detail")
        .run(run, stepId, label || "", state, now(), seconds ?? null, detail ? String(detail).slice(0, 300) : null);
    },
    runEnd(run, state, seconds, note) { q("UPDATE runs SET ended = ?, state = ?, seconds = ?, note = ? WHERE id = ?").run(now(), state, seconds ?? null, note ? String(note).slice(0, 300) : null, run); },

    /* ---- agent calls: a ledger of every Claude agent run, and (only when asked) reuse of an identical one ---- */
    /** A fingerprint of "the same job on the same inputs": the agent, its instructions file, the task and every text file in the
     *  video folder as it is right now. Any change to any of them gives another key. */
    agentKey(agent, task, videoId) {
      const dir = path.join(videosDir, videoId), parts = [agent, task];
      const def = path.join(root, ".claude", "agents", `${agent}.md`); if (fs.existsSync(def)) parts.push(sha(fs.readFileSync(def)));
      for (const f of videoTextFiles(dir).sort()) { const s = st(path.join(dir, f)); if (s && s.size <= MAX_TEXT) parts.push(`${f}:${sha(fs.readFileSync(path.join(dir, f)))}`); }
      return sha(parts.join("\n"));
    },
    /** State of the video's text files, to see afterwards which ones the agent wrote. */
    snapshot(videoId) { const dir = path.join(videosDir, videoId), m = {}; for (const f of videoTextFiles(dir)) { const s = st(path.join(dir, f)); if (s) m[f] = `${s.size}:${s.mtimeMs}`; } return m; },
    agentDone({ videoId, run, agent, model, task, key, started, seconds, ok, before }) {
      const dir = path.join(videosDir, videoId), after = api.snapshot(videoId), outs = {};
      for (const [f, sig] of Object.entries(after)) if (before?.[f] !== sig) { const s = st(path.join(dir, f)); if (s && s.size <= MAX_TEXT) outs[f] = fs.readFileSync(path.join(dir, f), "utf8"); }
      q("INSERT INTO agent_calls (video_id, run_id, agent, model, task, key, started, seconds, ok, reused, outputs) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)")
        .run(videoId, run ?? null, agent, model || "", task, key, started, seconds, ok ? 1 : 0, JSON.stringify(Object.keys(outs)));
      // only jobs that wrote text files and nothing else can be given back later (pictures and clips are not kept here)
      if (ok && Object.keys(outs).length) q("INSERT OR REPLACE INTO prompt_cache (key, agent, task, video_id, outputs, created, hits) VALUES (?, ?, ?, ?, ?, ?, 0)").run(key, agent, task, videoId, JSON.stringify(outs), now());
    },
    /** Give back the files an identical agent run wrote. Only called when the reuse switch is on (see cli/pipeline.mjs). */
    agentReuse(key, videoId, run, agent, task) {
      const r = q("SELECT outputs FROM prompt_cache WHERE key = ?").get(key); if (!r) { api.cacheEvent(videoId, "agent", false, key, agent); return null; }
      const outs = JSON.parse(r.outputs), dir = path.join(videosDir, videoId);
      for (const [f, text] of Object.entries(outs)) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); }
      q("UPDATE prompt_cache SET hits = hits + 1, last_used = ? WHERE key = ?").run(now(), key);
      const secs = q("SELECT seconds FROM agent_calls WHERE key = ? AND ok = 1 AND reused = 0 ORDER BY id DESC LIMIT 1").get(key)?.seconds ?? null;
      q("INSERT INTO agent_calls (video_id, run_id, agent, model, task, key, started, seconds, ok, reused, outputs) VALUES (?, ?, ?, '', ?, ?, ?, 0, 1, 1, ?)").run(videoId, run ?? null, agent, task, key, now(), JSON.stringify(Object.keys(outs)));
      api.cacheEvent(videoId, "agent", true, key, agent, secs);
      return Object.keys(outs);
    },
    cacheEvent(videoId, kind, hit, key, what, savedSeconds = null) { q("INSERT INTO cache_events (at, video_id, kind, hit, key, what, saved_seconds) VALUES (?, ?, ?, ?, ?, ?, ?)").run(now(), videoId || null, kind, hit ? 1 : 0, key || null, what ? String(what).slice(0, 200) : null, savedSeconds); },
    /** Cache hits and misses of one video (or of everything): { voice: { hits, misses, savedSeconds }, agent: {...} }. */
    cacheStats(videoId = null, since = "") {
      const rows = videoId ? q("SELECT kind, hit, COUNT(*) n, COALESCE(SUM(saved_seconds), 0) s FROM cache_events WHERE video_id = ? AND at >= ? GROUP BY kind, hit").all(videoId, since)
        : q("SELECT kind, hit, COUNT(*) n, COALESCE(SUM(saved_seconds), 0) s FROM cache_events GROUP BY kind, hit").all();
      const out = {};
      for (const r of rows) { const o = (out[r.kind] ||= { hits: 0, misses: 0, savedSeconds: 0 }); if (r.hit) { o.hits += r.n; o.savedSeconds += r.s; } else o.misses += r.n; }
      return out;
    },

    /* ---- Claude usage per agent run, from Claude Code's own session logs (same counting as tools/usage_report.py) ---- */
    /** Reads only the session logs changed since `sinceMs` (all of them are 3+ GB), keeps those whose task names this video. */
    importUsage(videoId, sinceMs = 0) {
      const proj = path.join(os.homedir(), ".claude", "projects", root.replace(/[^A-Za-z0-9]/g, "-"));
      let files = []; try { files = fs.readdirSync(proj).filter((f) => f.endsWith(".jsonl")).map((f) => path.join(proj, f)).filter((f) => (st(f)?.mtimeMs || 0) >= sinceMs); } catch { return 0; }
      const put = q(`INSERT OR REPLACE INTO usage (video_id, session, agent, model, started, ended, minutes, turns, input, cache_write, cache_read, output, max_context) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      let n = 0;
      for (const f of files) {
        let text; try { text = fs.readFileSync(f, "utf8"); } catch { continue; }
        if (!text.includes(`videos/${videoId}`)) continue;
        const msgs = new Map(); let agent = null, prompt = null, model = null, t0 = null, t1 = null;
        for (const line of text.split("\n")) {
          let r; try { r = JSON.parse(line); } catch { continue; }
          if (r.timestamp) { if (!t0 || r.timestamp < t0) t0 = r.timestamp; if (!t1 || r.timestamp > t1) t1 = r.timestamp; }
          if (r.type === "agent-setting" && !agent) agent = r.agentSetting;
          const m = r.message && typeof r.message === "object" ? r.message : null; if (!m) continue;
          if (r.type === "user" && prompt === null && typeof m.content === "string") prompt = m.content;
          if (r.type === "assistant" && m.id && m.usage) { msgs.set(m.id, m.usage); model = m.model || model; }
        }
        if (msgs.size < 2 || !prompt || !new RegExp(`videos/${videoId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(prompt)) continue;
        const us = [...msgs.values()], sum = (k) => us.reduce((s, u) => s + (u[k] || 0), 0);
        const ctx = Math.max(...us.map((u) => (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0)));
        put.run(videoId, path.basename(f).slice(0, 8), agent || "-", model || "-", t0, t1, Math.round(((new Date(t1) - new Date(t0)) / 60000) * 10) / 10, msgs.size,
          sum("input_tokens"), sum("cache_creation_input_tokens"), sum("cache_read_input_tokens"), sum("output_tokens"), ctx);
        n++;
      }
      return n;
    },
    usageOf(videoId) {
      const rows = q("SELECT agent, model, started, minutes, turns, input, cache_write, cache_read, output, max_context FROM usage WHERE video_id = ? ORDER BY started").all(videoId);
      const total = rows.reduce((t, r) => ({ runs: t.runs + 1, turns: t.turns + r.turns, input: t.input + r.input, cacheWrite: t.cacheWrite + r.cache_write, cacheRead: t.cacheRead + r.cache_read, output: t.output + r.output, minutes: Math.round((t.minutes + r.minutes) * 10) / 10 }),
        { runs: 0, turns: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0, minutes: 0 });
      return { rows, total };
    },

    /* ---- the lists FE-Reelix shows besides videos ---- */
    syncIdeas() {
      const dir = path.join(root, "ideas"); let files = []; try { files = fs.readdirSync(dir).filter((f) => /\.json$/i.test(f) && !f.endsWith(".evidence.json")); } catch { /* no ideas yet */ }
      db.exec("BEGIN"); db.exec("DELETE FROM ideas");
      const put = q("INSERT OR REPLACE INTO ideas (id, channel_id, list, topic, source, name, title, format, score, saved, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
      let n = 0;
      for (const f of files) { const list = api.readJson(path.join(dir, f)); if (!Array.isArray(list?.ideas)) continue;
        for (const d of list.ideas) if (d?.name) { put.run(`${f}#${d.name}`, list.channel || "default", f, list.topic || "", list.source === "user" ? "user" : "scout", d.name, d.title || d.name, d.format === "video" ? "video" : "short", Number(d.score) || 0, list.made || f.slice(0, 10), JSON.stringify(d)); n++; } }
      db.exec("COMMIT"); return n;
    },
    syncExperiments() {
      const dir = path.join(root, "docs", "experiments");
      db.exec("BEGIN"); db.exec("DELETE FROM experiments");
      // channel_id: the channel a test was made for (meta.json "channel" in its folder, 19 Dec 2026), or "all" = common to every channel
      const put = q("INSERT INTO experiments (id, channel_id, date, title, has_notes, folder) VALUES (?, ?, ?, ?, ?, ?)");
      const ids = lsDirs(dir);
      for (const id of ids) {
        const notes = api.readText(path.join(dir, id, "STATS.md")) ?? api.readText(path.join(dir, id, "README.md"));
        const h = /^#\s+(.+)$/m.exec(notes || "");
        put.run(id, api.readJson(path.join(dir, id, "meta.json"))?.channel || "all", (/^\d{4}-\d{2}-\d{2}/.exec(id) || [null])[0], (h ? h[1] : id.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/-/g, " ")).replace(/^Stats:\s*/i, ""), notes ? 1 : 0, `docs/experiments/${id}`);
      }
      db.exec("COMMIT"); return ids.length;
    },
    syncOptimizations() {
      const dir = path.join(root, "optimizations");
      db.exec("BEGIN"); db.exec("DELETE FROM optimizations");
      const put = q("INSERT INTO optimizations (id, title, status, area, created, finished, next, summary, meta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
      let n = 0;
      for (const id of lsDirs(dir)) { const m = api.readJson(path.join(dir, id, "meta.json")); if (!m) continue;
        for (const f of ["1-baseline.md", "2-plan.md", "3-test.md", "4-conclusion.md"]) api.readText(path.join(dir, id, f));
        put.run(id, m.title || id, m.status || "idea", m.area || "", m.created || null, m.finished || null, m.next || "", m.summary || "", JSON.stringify(m)); n++; }
      db.exec("COMMIT"); return n;
    },
    /** Read everything on disk into the database again. Rows of videos whose folder is gone are removed (their published mark too). */
    rebuild(log = () => {}) {
      const ids = lsDirs(videosDir); let ok = 0;
      for (const id of ids) { try { if (api.syncVideo(id)) ok++; } catch (e) { log(`  ${id}: ${e.message}`); } }
      for (const r of q("SELECT id FROM videos").all()) if (!ids.includes(r.id)) { q("DELETE FROM videos WHERE id = ?").run(r.id); q("DELETE FROM files WHERE scope = 'videos' AND owner = ?").run(r.id); q("DELETE FROM video_media WHERE video_id = ?").run(r.id); q("DELETE FROM asset_uses WHERE video_id = ?").run(r.id); }
      return { channels: api.syncChannels(), videos: ok, ideas: api.syncIdeas(), experiments: api.syncExperiments(), optimizations: api.syncOptimizations() };
    },
    /** Library assets of one kind, least used first (never used = 0), for "pick an unused one first". */
    fresh(kind, limit = 20) {
      let all = [];
      if (kind === "sfx") all = (readJson(path.join(root, "library", "sfx", "index.json"), []) || []).map((x) => String(x.id));
      else if (kind === "model") all = (readJson(path.join(root, "library", "models", "index.json"), {})?.models || []).map((m) => String(m.file || "").replace(/^models\//, "")).filter(Boolean);
      else if (kind === "prop") { try { all = fs.readdirSync(path.join(root, "library", "props")).filter((f) => f.endsWith(".tsx")).map((f) => f.replace(/\.tsx$/, "")); } catch { /* none */ } }
      const used = new Map(q("SELECT asset, COUNT(DISTINCT video_id) n FROM asset_uses WHERE kind = ? GROUP BY asset").all(kind).map((r) => [r.asset, r.n]));
      return all.map((a) => ({ asset: a, videos: used.get(a) || 0 })).sort((a, b) => a.videos - b.videos || a.asset.localeCompare(b.asset)).slice(0, limit);
    },
    counts() { const o = {}; for (const t of ["channels", "videos", "files", "video_media", "runs", "run_steps", "ideas", "experiments", "optimizations", "agent_calls", "prompt_cache", "voice_cache", "asset_uses", "usage", "cache_events"]) o[t] = q(`SELECT COUNT(*) n FROM ${t}`).get().n; return o; },
  };
  try { api.syncChannels(); } catch { /* the files stay the source */ }
  return api;
}

/* ---------------------------------------------------------------- command line */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, a, b] = process.argv.slice(2);
  const db = openDb();
  if (!db) { console.error("The database is switched off (REELIX_DB=0) or could not be opened."); process.exit(1); }
  if (cmd === "rebuild") { const t = Date.now(); const r = db.rebuild((l) => console.log(l)); console.log(`Read into ${path.relative(process.cwd(), db.file)} in ${((Date.now() - t) / 1000).toFixed(1)} s:`, r); }
  else if (cmd === "sync" && a) console.log(db.syncVideo(path.basename(a)) ? `synced ${path.basename(a)}` : "no such video (no brief.json)");
  else if (cmd === "usage" && a) { const n = db.importUsage(path.basename(a), b ? Date.parse(b) : 0); console.log(`${n} agent run(s) read`, db.usageOf(path.basename(a)).total); }
  else if (cmd === "stats") { console.log(db.counts()); console.log("cache:", db.cacheStats()); const s = st(db.file); console.log(`file: ${(s.size / 1e6).toFixed(1)} MB`); }
  else if (cmd === "fresh" && a) console.table(db.fresh(a, Number(b) || 20));
  else { console.log("usage: node cli/db.mjs rebuild | sync <video-id> | usage <video-id> [since ISO time] | stats | fresh <sfx|model|prop> [n]"); process.exit(cmd ? 1 : 0); }
  db.close();
}
