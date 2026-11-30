// The REELIX pipeline: brief.json -> final.mp4 + thumbnail.png + youtube.md.
//   node cli/pipeline.mjs <video-folder>
// Each stage writes one file; a stage whose file already exists is skipped, so a re-run continues where it stopped.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import pc from "picocolors";
import { ROOT, J, readJson, findClaude, fmtDur, slug, agentModels, LIMIT_RE, limitReset } from "./common.mjs";
import { panel, draw } from "./ui.mjs";
import { sparseTags } from "./tags.mjs";
import { tidyMemory } from "./memory.mjs";

const VD = path.resolve(process.argv[2] || "");
if (!fs.existsSync(path.join(VD, "brief.json"))) { console.error("usage: node cli/pipeline.mjs <video-folder with brief.json>"); process.exit(1); }
const B = readJson(path.join(VD, "brief.json"));
// Phase 2 switch (todos/4_optimise_time_and_usage.md Phase 2, docs/experiments/2026-11-22-parallel-phase2): only when the video's
// brief.json says "parallel": true. Then: music and sound effects run during the 3D build (2.3; music only with 5 GB RAM free) and the
// log shows shots built and when each shot appeared (2.5). Tested and reverted on 22 Nov: parallel 3D parts (2.1) and one file per
// place (2.2) were slower and used 30% more tokens (code kept in the experiment's code-parallel/). Normal videos run exactly as before.
const PAR = B.parallel === true;
// Keep the Mac awake until this run ends, however it was started (terminal, the ideas list, the FE-Reelix app).
// caffeinate -w <our pid> stops by itself the moment this pipeline exits, also after a crash or Ctrl-C. A closed lid still sleeps.
if (process.platform === "darwin" && fs.existsSync("/usr/bin/caffeinate")) {
  try { spawn("/usr/bin/caffeinate", ["-dims", "-w", String(process.pid)], { stdio: "ignore", detached: true }).unref(); } catch { /* the video is still made, the Mac may sleep */ }
}
const V = (...p) => path.join(VD, ...p);
const LOG = V("logs"); fs.mkdirSync(LOG, { recursive: true });
fs.mkdirSync(V("assets", "images"), { recursive: true }); fs.mkdirSync(V("project"), { recursive: true });
const PY = "python3", T = (f) => J("tools", f);
const CLAUDE = findClaude();
let note = "";   // one-line message under the progress panel
const rel = (p) => path.relative(ROOT, p);

/* ---------------------------------------------------------------- running things */
function sh(cmd, args, logName, onLine, stdinFile) {
  return new Promise((res, rej) => {
    const log = fs.createWriteStream(path.join(LOG, logName), { flags: "a" });
    const p = spawn(cmd, args, { cwd: ROOT, stdio: [stdinFile ? fs.openSync(stdinFile, "r") : "pipe", "pipe", "pipe"], env: { ...process.env, PYTHONUNBUFFERED: "1", REELIX_IMAGE_MODEL: B.imageModel || "schnell" } });
    const feed = (d) => { log.write(d); if (onLine) String(d).split("\n").filter(Boolean).forEach(onLine); };
    p.stdout.on("data", feed); p.stderr.on("data", feed);
    p.on("close", (c) => { log.end(); c === 0 ? res() : rej(new Error(`${path.basename(cmd)} exited ${c} (see ${rel(path.join(LOG, logName))})`)); });
  });
}
/** Run one Claude Code agent headless in the REELIX folder. Tries the agent's models in order (.claude/models.json):
 *  on a usage/rate limit or overload it re-runs the same job on the next model. */
async function agent(name, task, logName) {
  if (!CLAUDE) throw new Error("Claude Code CLI not found. Install it or open the Claude desktop app once.");
  // Experiment copies (brief.json "experiment"): the same story was made before in another videos/ folder; the test measures making it again.
  if (B.experiment) task += ` EXPERIMENT (a timing test, ${B.experiment}): never open, read or copy files from any other folder in videos/ (an earlier video with the same topic exists; make everything yourself), and do not write to .claude/agent-memory (lessons from tests must not go into memory).`;
  const tools = "Read Write Edit Glob Grep Bash WebSearch WebFetch";
  const lp = path.join(LOG, logName);
  const models = agentModels(name);
  // When EVERY model is limited and the limit says when it ends, wait for that time and try again (up to 4 times),
  // so a long video carries on by itself overnight instead of failing. The Mac stays awake (caffeinate above).
  for (let waits = 0; ; waits++) {
    const from = fs.existsSync(lp) ? fs.statSync(lp).size : 0;
    for (const [n, m] of models.entries()) {
      const before = fs.existsSync(lp) ? fs.statSync(lp).size : 0;
      fs.appendFileSync(lp, `\n### ${name} on ${m.key} (${m.id})\n`);
      const hit = () => { try { return LIMIT_RE.test(fs.readFileSync(lp, "utf8").slice(before)); } catch { return false; } };
      let err = null;
      try { await sh(CLAUDE, ["-p", task, "--agent", name, "--model", m.id, "--allowedTools", ...tools.split(" "), "--permission-mode", "acceptEdits", "--output-format", "text"], logName, null, "/dev/null"); }
      catch (e) { err = e; }
      if (!hit()) { if (err) throw err; return; }
      if (n < models.length - 1) note = pc.yellow(`${name}: ${m.key} is limited or busy, trying ${models[n + 1].key}`);
    }
    let reset = null;
    try { reset = limitReset(fs.readFileSync(lp, "utf8").slice(from)); } catch { /* no log to read */ }
    if (!reset || waits >= 4) throw new Error("Claude usage limit reached on every model; run the same command again after it resets (finished steps are kept)");
    const running = items.find((i) => i.state === "running");
    const was = running?.detail;
    if (running) { running.detail = `waiting for the Claude usage limit to reset at ${reset.at}, then it carries on by itself`; running.paused = true; running.waitUntil = Date.now() + reset.ms + 120000; }
    note = pc.yellow(`Claude usage limit reached on every model. Waiting until ${reset.at}; this step then carries on by itself.`);
    fs.appendFileSync(lp, `\n### usage limit on every model: waiting until ${reset.at} (${Math.round(reset.ms / 60000)} min), then trying again\n`);
    tick(true);
    await new Promise((r) => setTimeout(r, reset.ms + 120000));   // 2 minutes after the reset, to be safe
    if (running) { running.detail = was; running.paused = false; running.waitUntil = 0; running.t0 = Date.now(); }   // the step's own clock starts again
  }
}

/* ---------------------------------------------------------------- Phase 2 switch (PAR): 2.3 + 2.5 */
/** Free RAM in GB the Mac can hand out now (vm_stat: free + inactive + speculative + purgeable pages). null if it cannot be read. */
function freeGB() {
  if (process.env.REELIX_TEST_FREE_GB) return Number(process.env.REELIX_TEST_FREE_GB);   // only for testing the guard (pretend this much is free)
  try {
    const out = spawnSync("vm_stat", { encoding: "utf8" }).stdout || ""; const page = Number(/page size of (\d+)/.exec(out)?.[1] || 16384);
    const pg = (k) => Number(new RegExp(`Pages ${k}:\\s+(\\d+)`).exec(out)?.[1] || 0);
    return ((pg("free") + pg("inactive") + pg("speculative") + pg("purgeable")) * page) / 1e9;
  } catch { return null; }
}
// RAM guard for 2.3 (the user, 22 Nov: "our pipeline should not force only parallel as it will make laptop hang"). Measured 22 Nov 2026:
// the set-builder's picture checks need ~1.5 GB at their peak (+ Claude ~0.15 GB) -> 2 GB, and 3 GB always stay free for macOS and the
// user's apps. Music runs next to the 3D build only when at least 5 GB are free; otherwise it runs first, as in a normal video.
const NEXT_TO_3D_GB = 3 + 2;
const roomForMusic = () => { const f = freeGB(); return f != null && f >= NEXT_TO_3D_GB; };

/** 2.5: when each shot file first appeared (logs/shot-times.json) and "shots built" for the progress line. */
const shotSeen = {};
function watchShots(it) {
  const dir = V("project", "custom"); if (!fs.existsSync(dir)) return;
  const total = shots().filter((s) => s.engine !== "kinetic").length;
  for (const f of fs.readdirSync(dir)) if (/^S\d+_\d+\.tsx$/.test(f) && !shotSeen[f]) shotSeen[f] = new Date().toISOString();
  const n = Object.keys(shotSeen).length;
  if (n) { fs.writeFileSync(V("logs", "shot-times.json"), JSON.stringify({ about: "when each 3D shot file first appeared (Phase 2 experiment, 2.5)", total, shots: shotSeen }, null, 1));
    it.count = `${n}/${total} shots built`; it.frac = Math.max(it.frac || 0, Math.min(0.95, n / total)); }
}

/* ---------------------------------------------------------------- stages */
const shots = () => (readJson(V("storyboard.json"))?.scenes || []).flatMap((s) => s.shots.map((sh, k) => ({ scene: s.id, k, ...sh })));
/** AI motion: finished Wan clips (assets/clips/<name>.mp4) vs the shots the final timeline still plays as clips. */
const clipCount = () => ({ made: shots().filter((s) => fs.existsSync(V("assets", "clips", `s${s.scene}_${s.k}.mp4`))).length,
  kept: (readJson(V("project", "timeline.json"), {})?.scenes || []).filter((x) => x.engine === "clip").length });
const shotFile = (s) => V("assets", "images", `s${s.scene}_${s.k}.png`);
const sb = () => readJson(V("storyboard.json"));
const prompt = (s) => {
  // each character in the shot gets its LOCKED look, word for word (cast list; older storyboards: name found in the prompt)
  const S = sb(); const chars = Object.entries(S.characters || {}).filter(([n]) => (s.cast ? s.cast.includes(n) : s.imagePrompt.includes(n))).map(([n, d]) => `${n}: ${d}`).join("; ");
  return `${s.imagePrompt}${chars ? `. ${chars}` : ""}. ${S.styleLine}`;
};

/** Anchor shots from storyboard.json "anchors" (one per character; a shared shot is listed once). */
function anchorShots() {
  // "shot" should be the 0-based index (as in file names s<scene>_<shot>), but agents sometimes count from 1:
  // use the given shot only if that character is in its cast; else the 1-based reading; else their first shot with a clear cast.
  const S = sb() || {}; const m = new Map();
  for (const [who, a] of Object.entries(S.anchors || {})) {
    const sc = (S.scenes || []).find((x) => x.id === a.scene) || {}; const has = (i) => (sc.shots?.[i]?.cast || []).includes(who);
    let scene = a.scene, k = has(a.shot) ? a.shot : has(a.shot - 1) ? a.shot - 1 : null;
    if (k == null) for (const x of S.scenes || []) { const i = (x.shots || []).findIndex((h) => (h.cast || []).includes(who)); if (i >= 0) { scene = x.id; k = i; break; } }
    const sh = (S.scenes || []).find((x) => x.id === scene)?.shots?.[k]; if (!sh) continue;
    const key = `${scene}_${k}`; if (!m.has(key)) m.set(key, { scene, k, ...sh, who: [] }); m.get(key).who.push(who);
    if (a.scene !== scene || a.shot !== k) { S.anchors[who] = { ...a, scene, shot: k }; fs.writeFileSync(V("storyboard.json"), JSON.stringify(S, null, 1)); }
  }
  return [...m.values()];
}
/** AI motion V3/V4: each character's hero picture (drawn first) is the reference for every shot they are in. */
const heroFile = (who) => V("characters", `${slug(who)}-hero.png`);
/** AI motion: a model-library object named in a shot's "objects" (storyboard) is rendered once and given to klein as a reference too,
    so the same car or house keeps its shape in every shot (docs/experiments/2026-11-21-kit-ai-references). */
const objFile = (file) => V("characters", `obj-${slug(path.basename(file).replace(/\.[a-z]+$/, ""))}.png`);
const objRefs = (s) => (WAN() ? (s.objects || []).map(objFile).filter((f) => fs.existsSync(f)).slice(0, 2) : []);
const heroRefs = (s) => [...(WAN() ? (s.cast || []).map(heroFile).filter((f) => fs.existsSync(f)).slice(0, 3) : []), ...objRefs(s)].slice(0, 4);
/** What a character is (storyboard "kinds", 26 Nov 2026): null for older storyboards, which keep the person wording. */
const kindOf = (who) => { const k = (sb() || {}).kinds?.[who]; return k && k.kind && k.kind !== "human" ? k : null; };
const sameLine = (s) => {
  const cast = (s.cast || []).filter((n) => fs.existsSync(heroFile(n))), animals = cast.filter(kindOf), people = cast.length - animals.length;
  const a = "same animal species, body shape and natural animal posture, same fur, skin or shell colours and markings";
  return !animals.length ? "same faces, hair, clothes and colours" : !people ? a : `people keep the same faces, hair, clothes and colours; animals keep the ${a}`;
};
const refPrompt = (s) => (heroRefs(s).length ? `The same characters${objRefs(s).length ? " and objects" : ""} as the reference images: ${sameLine(s)}${objRefs(s).length ? "; objects keep their exact shape, parts and colours" : ""}. ${prompt(s)}` : prompt(s));
const imageArgs = (s, seed) => [T("image.py"), refPrompt(s), shotFile(s), String(B.imageW), String(B.imageH), String(seed), B.imageModel || "schnell", heroRefs(s).join(",")];
const drawShot = (s, i) => (fs.existsSync(shotFile(s)) ? Promise.resolve() : sh(PY, imageArgs(s, s.seed ?? 7 + i), "3-images.log"));
async function redraw(list, it, log) {
  const S = sb();
  for (const [i, r] of list.entries()) {
    it.detail = `redrawing ${i + 1} of ${list.length}: ${r.reason || ""}`.slice(0, 70);
    const shot = S.scenes.find((x) => x.id === r.scene)?.shots[r.shot]; if (!shot) continue;
    shot.imagePrompt = r.imagePrompt || shot.imagePrompt; shot.seed = r.seed ?? (shot.seed || 7) + 100;
    fs.writeFileSync(V("storyboard.json"), JSON.stringify(S, null, 1));
    fs.rmSync(shotFile({ scene: r.scene, k: r.shot }).replace(".png", "_fg.png"), { force: true });   // its 2.5D layer is redone too
    await sh(PY, imageArgs({ scene: r.scene, k: r.shot, ...shot }, shot.seed), log);
  }
}
/** Story beats (docs/experiments/2026-11-28-story-beats): AI motion shots with a storyboard "beat" (what the picture must show);
 *  "key" ones must show it before Wan runs, because Wan only animates what the picture already holds. */
const BEATS = () => WAN() && shots().some((s) => s.beat);
const keyBeat = (n) => shots().find((s) => `s${s.scene}_${s.k}` === n && s.key && s.beat);
/** The checker's redo list, plus any key-beat shot it marked missing but did not send back (its rule: a missing key beat is always a redo). */
function forceBeats(r) {
  const redo = [...(r?.redo || [])], has = new Set(redo.map((x) => `s${x.scene}_${x.shot}`));
  for (const [n, v] of Object.entries(r?.beats || {})) {
    const s = keyBeat(n); if (s && !/^shown/i.test(String(v)) && !has.has(n)) redo.push({ scene: s.scene, shot: s.k, reason: `key beat ${v}`, seed: (s.seed || 7) + 211 });
  }
  return redo;
}
/** Key beats shown after the picture check (latest verdict per shot wins) -> assets/beat-check.json. */
function beatCount() {
  const beats = {}; for (const f of ["image-review.json", "image-review-2.json", "image-review-3.json", "image-review-4.json"]) Object.assign(beats, readJson(V(f), {})?.beats || {});
  const key = shots().filter((s) => s.key && s.beat).map((s) => `s${s.scene}_${s.k}`), shown = key.filter((n) => /^shown/i.test(String(beats[n] || "")));
  const out = { key: key.length, shown: shown.length, missing: key.filter((n) => !shown.includes(n)).map((n) => ({ shot: n, note: beats[n] || "not checked" })), beats };
  fs.writeFileSync(V("assets", "beat-check.json"), JSON.stringify(out, null, 1)); return out;
}
/** Apple Vision face distance from every shot to its cast's references -> assets/face-check.json (advice for the checkers). */
function faceCheck() {
  const cast = readJson(V("characters", "cast.json"), {}) || {}; const res = {};
  for (const [who, c] of Object.entries(cast)) {
    if (!c?.ref || !fs.existsSync(V(c.ref))) continue;
    const frames = shots().filter((s) => (s.cast || []).includes(who) && fs.existsSync(shotFile(s)));
    if (!frames.length) continue;
    const r = spawnSync("bash", [T("facematch.sh"), V(c.ref), ...frames.map(shotFile)], { encoding: "utf8" });
    for (const l of (r.stdout || "").split("\n").filter((x) => x.startsWith("{"))) {
      try { const d = JSON.parse(l); const f = path.basename(d.frame, ".png"); (res[f] ||= {})[who] = d.best ?? "no face found"; } catch {}
    }
  }
  fs.writeFileSync(V("assets", "face-check.json"), JSON.stringify({ about: "Apple Vision face distance to each character's reference (smaller = more alike; <0.75 usually same, >0.95 usually different; confirm by eye)", frames: res }, null, 1));
}

/** The music server (ACE-Step on :8001) holds ~7-18 GB. No step after "music" needs it, so it is always closed once music is done
 *  (even if it was already running before this video), and again before any heavy step (Wan) in case music was skipped. */
function freeMusic() {
  if (spawnSync("sh", ["-c", "lsof -ti tcp:8001"], { encoding: "utf8" }).stdout.trim()) spawnSync("sh", ["-c", "lsof -ti tcp:8001 | xargs kill; sleep 3"]);
}
const PICS = () => B.pictures !== false;   // looks that draw AI pictures (2D looks and the 3D AI motion look)
const MOVE_RATIO = 0.75;                  // AI motion (Shorts and long videos): share of shots Wan animates (user asked 70-80%, 29 Nov 2026)
const WAN = () => !!B.wan;                 // 3D AI motion: each shot's picture is animated by Wan 2.2
/** AI motion V4 speed plan of a shot: [[seconds into the shot, speed], ...] (speed 1 = real time, 1.6 = hurry, 0.5 = slow-mo).
 *  From the storyboard ("speed" keys, or a word: "hurry" | "normal" | "slow"). Approved 26 Nov 2026
 *  (docs/experiments/2026-11-25-animal-characters/speed): Wan's own 1.0x is normal speed; fast shots 1.25x; slow stays 0.6x. */
const SPEED_WORDS = { hurry: [[0, 1.25]], fast: [[0, 1.25]], normal: [[0, 1.0]], calm: [[0, 1.0]], slow: [[0, 0.6]] };
function speedPlan(s) {
  const v = s.speed; if (Array.isArray(v) && v.length && v.every((k) => Array.isArray(k) && k.length === 2)) return v;
  if (typeof v === "number") return [[0, v]]; return SPEED_WORDS[v] || [[0, 1.0]];
}
/** Seconds of source motion needed to play `dur` seconds at this speed plan (same smooth ramps as tools/speed_ramp.py). */
function speedSource(keys, dur) {
  const at = (t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; if (t <= t1) { let u = (t - t0) / Math.max(1e-6, t1 - t0); u = u * u * (3 - 2 * u); return v0 + (v1 - v0) * u; } } return keys[keys.length - 1][1]; };
  let src = 0; for (let t = 0; t < dur; t += 1 / 30) src += at(t) / 30; return src;
}
const STEPS = ["Research & script", PICS() ? "Storyboard & pictures" : "Storyboard", "Voice, captions & music", "Animate, render & review", "Thumbnail, upload text & memory"];
const items = [
  { id: "script", step: 0, label: "Research facts + write script", est: 240, out: "script.json",
    run: () => agent("script-writer", `Video folder: ${rel(VD)}. Read brief.json there and write research.md and script.json as your instructions say.`, "1-script.log") },
  { id: "board", step: 1, label: "Storyboard (scenes, shots)", est: 120, out: "storyboard.json",
    run: () => agent("storyboard-artist", `Video folder: ${rel(VD)}. Write storyboard.json from brief.json and script.json.`, "2-storyboard.log") },
  { id: "heroes", when: WAN, step: 1, label: "Draw each character's hero picture (+ object references)", est: 120, out: null,
    run: async (it) => {
      // AI motion V3: one clean full-body picture per character; every shot is then drawn with it as reference (same face and clothes)
      const S = sb() || {}; const cs = Object.entries(S.characters || {}); fs.mkdirSync(V("characters"), { recursive: true });
      it.est = Math.max(30, cs.length * 60);
      for (const [i, [who, desc]] of cs.entries()) {
        const out = heroFile(who); if (fs.existsSync(out)) continue;
        it.detail = `${who} (${i + 1} of ${cs.length})`; it.frac = i / cs.length;
        // per kind (approved 26 Nov 2026, docs/experiments/2026-11-25-animal-characters): an animal is drawn in its own natural pose,
        // never "standing straight, arms at the sides, two hands" (that made every fish, crab and dormouse stand like a person)
        const k = kindOf(who), body = !k ? "Full body, standing straight facing the camera, arms relaxed at the sides, exactly two hands, friendly natural expression."
          : k.kind === "object" ? `The whole ${k.species || "object"}, ${k.pose || "resting naturally"}. Its real shape, parts and materials, not a person: no human body, arms or hands it does not really have.`
          : `Full body, ${k.pose || `the natural pose of a real ${k.species || "animal"}`}. A real animal body and posture, not a person: no human arms, hands, legs or clothes, not standing upright like a person. Friendly natural expression.`;
        await sh(PY, [T("image.py"), `3D animated feature film character, Pixar style, high detail CG render. ${who}: ${desc}. ${body} Plain light grey studio background, soft even studio light, sharp focus, clean character design reference.`,
          out, "768", "1024", String(11 + i), "klein"], "3-heroes.log");
      }
      // objects the storyboard names from the model library (shot "objects"): one reference picture each
      const objs = [...new Set((S.scenes || []).flatMap((x) => (x.shots || []).flatMap((h) => h.objects || [])))].filter((f) => !fs.existsSync(objFile(f)));
      for (const [i, f] of objs.entries()) { it.detail = `object ${path.basename(f)} (${i + 1} of ${objs.length})`; await sh("bash", [T("object_ref.sh"), VD, f, objFile(f)], "3-heroes.log"); }
    } },
  { id: "anchors", when: PICS, step: 1, label: "Draw anchor frames first", est: 240, out: null,
    run: async (it) => {
      const as = anchorShots(); it.est = Math.max(30, as.length * 75);
      for (const [i, s] of as.entries()) { it.detail = `${s.who.join(", ")} (frame s${s.scene}_${s.k})`; it.frac = i / as.length; await drawShot(s, i); }
    } },
  { id: "anchor-check", when: PICS, step: 1, label: "Check anchor frames", est: 120, out: "anchor-review.json",
    run: async (it) => {
      if (!anchorShots().length) return fs.writeFileSync(V("anchor-review.json"), JSON.stringify({ redo: [], notes: "no characters" }));
      await agent("visual-artist", `Video folder: ${rel(VD)}. ANCHOR JOB: check the anchor frames and write anchor-review.json.`, "4a-anchors.log");
      await redraw(readJson(V("anchor-review.json"))?.redo || [], it, "4a-anchors.log");
    } },
  { id: "cast", when: PICS, step: 1, label: "Cut out characters (references)", est: 90, out: "characters/cast.json",
    run: async (it) => {
      const as = anchorShots(); fs.mkdirSync(V("characters"), { recursive: true });
      if (!as.length) return fs.writeFileSync(V("characters", "cast.json"), "{}");
      for (const s of as) {
        const dir = V("characters", "_cuts", `s${s.scene}_${s.k}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
        let out = ""; await sh("bash", [T("cutout.sh"), shotFile(s), "--each", dir], "4c-cast.log", (l) => { if (l.startsWith("{")) out = l; });
        fs.writeFileSync(path.join(dir, "cuts.json"), out || "{}");
      }
      await agent("visual-artist", `Video folder: ${rel(VD)}. CAST JOB: pick each character's cut-out and write characters/cast.json.`, "4c-cast.log");
      const cast = readJson(V("characters", "cast.json"), {}) || {};
      for (const [who, c] of Object.entries(cast)) {
        if (!c?.ref || !fs.existsSync(V(c.ref))) continue;
        const dst = `characters/${slug(who)}.png`;
        if (c.ref !== dst) { fs.copyFileSync(V(c.ref), V(dst)); c.ref = dst; }
      }
      fs.writeFileSync(V("characters", "cast.json"), JSON.stringify(cast, null, 1));
    } },
  { id: "images", when: PICS, step: 1, label: "Draw the other pictures (FLUX)", est: 300, out: null,
    run: async (it) => {
      const all = shots().filter((s) => !fs.existsSync(shotFile(s))); it.est = Math.max(30, all.length * 75);
      for (const [i, s] of all.entries()) { it.detail = `picture ${i + 1} of ${all.length}`; it.frac = i / all.length; await drawShot(s, i); }
    } },
  { id: "check", when: PICS, step: 1, label: "Check vs characters, redraw", est: 240, out: "image-check-done.json",   // written last: a stopped check continues (28 Nov)
    run: async (it) => {
      it.detail = "face check"; faceCheck();
      const BT = BEATS() ? " Also do the BEAT TEST." : "";
      const frames = shots().filter((s) => fs.existsSync(shotFile(s))).map((s) => `s${s.scene}_${s.k}`);
      if (fs.existsSync(V("image-review.json"))) { /* first round already done (a resumed run): continue with the re-checks */ }
      else if (frames.length <= 36) await agent("visual-artist", `Video folder: ${rel(VD)}. CHECK JOB: check all frames (use characters/ and assets/face-check.json) and write image-review.json.${BT}`, "4-image-check.log");
      else {   // a long video: check 30 frames per agent run (each part is kept, so a re-run continues), then join the parts
        const all = [], notes = [], beats = {};
        for (let i = 0, n = 1; i < frames.length; i += 30, n++) {
          const file = `image-review-part${n}.json`;
          if (!fs.existsSync(V(file))) {
            it.detail = `checking frames ${i + 1}-${Math.min(frames.length, i + 30)} of ${frames.length}`;
            await agent("visual-artist", `Video folder: ${rel(VD)}. CHECK JOB, a long video checked in parts: check only these frames: ${frames.slice(i, i + 30).join(", ")} (use characters/ and assets/face-check.json). Write ${file}.${BT}`, "4-image-check.log");
          }
          const r = readJson(V(file)) || {}; all.push(...(r.redo || [])); Object.assign(beats, r.beats || {}); if (r.notes) notes.push(r.notes);
        }
        fs.writeFileSync(V("image-review.json"), JSON.stringify({ redo: all, beats, notes: notes.join(" | ") }, null, 1));
      }
      let prev = "image-review.json", redo = forceBeats(readJson(V(prev)));
      // every redraw is checked again (a redraw can fail the same way); up to 3 rounds, then whatever is left goes to the reviewer.
      // Each round keeps its file, so a stopped or failed run continues from the round it was in (a redraw newer than the review that
      // asked for it is kept, not drawn again).
      for (let round = 2; redo.length && round <= 4; round++) {
        const file = `image-review-${round}.json`;
        if (!fs.existsSync(V(file))) {
          const asked = fs.statSync(V(prev)).mtimeMs, made = (r) => { const f = shotFile({ scene: r.scene, k: r.shot }); return fs.existsSync(f) && fs.statSync(f).mtimeMs > asked; };
          await redraw(redo.filter((r) => !made(r)), it, "4-image-check.log");
          it.detail = `re-checking ${redo.length} redrawn frame(s), round ${round}`; faceCheck();
          const names = redo.map((r) => `s${r.scene}_${r.shot}`), list = names.join(", ");
          const twice = BT && round >= 3 ? names.filter(keyBeat) : [];   // a key beat redrawn twice: the next redraw is a close-up of the action
          const close = twice.length ? ` Key beat shot(s) ${twice.join(", ")} were redrawn twice already: if a key beat is still missing, write a close-up imagePrompt that frames only the action.` : "";
          await agent("visual-artist", `Video folder: ${rel(VD)}. CHECK JOB, re-check only these redrawn frames: ${list}. Write ${file}.${BT}${close}${round === 4 ? " This is the last round: only list a frame if it is clearly broken." : ""}`, "4-image-check.log");
        }
        redo = round < 4 ? forceBeats(readJson(V(file))) : [];
        if (round === 4) { const left = readJson(V(file))?.redo || []; if (left.length) fs.writeFileSync(V("image-unresolved.json"), JSON.stringify(left, null, 1)); }
        prev = file;
      }
      const b = BT ? beatCount() : null; if (b) it.detail = `Key beats shown: ${b.shown} of ${b.key}`;
      fs.writeFileSync(V("image-check-done.json"), JSON.stringify({ done: new Date().toISOString(), ...(b ? { keyBeats: b.key, shown: b.shown } : {}) }, null, 1));
    } },
  { id: "layers", when: PICS, step: 1, label: "Cut out 2.5D layers (Apple Vision)", est: 15, out: null,
    run: async (it) => {
      const par = shots().filter((s) => s.engine === "parallax");
      for (const [i, s] of par.entries()) {
        it.detail = `layer ${i + 1} of ${par.length}`; const fg = shotFile(s).replace(".png", "_fg.png");
        try { await sh("bash", [T("cutout.sh"), shotFile(s), fg], "4b-layers.log"); } catch { /* no subject found: scene falls back to a plain picture */ }
      }
    } },
  { id: "voice", step: 2, label: `Voiceover (${{ chatterbox: "Chatterbox", qwen: "Qwen3-TTS" }[B.voiceEngine] || "Kokoro"})`, est: 90, out: "assets/voice.wav",   // the chosen voice (config/voices.json)
    run: (it) => {   // the chosen voice (config/voices.json, brief.json voiceEngine) sets the time guess: seconds per line x lines
      const VC = readJson(J("config", "voices.json"), {}) || {}, eng = VC.engines?.[B.voiceEngine || VC.default] || {};
      const n = (readJson(V("script.json"))?.lines || []).length; if (n && eng.secPerLine) it.est = Math.max(30, n * eng.secPerLine);
      if (eng.short) it.detail = eng.short;
      return sh(PY, [T("voice.py"), VD], "5-voice.log", (l) => { const m = /^line (\d+)\/(\d+)/.exec(l); if (m) { it.frac = m[1] / m[2]; it.detail = l; } }); } },
  { id: "captions", step: 2, label: "Word-by-word captions (whisper)", est: 30, out: "assets/captions.json",
    run: () => sh(PY, [T("captions.py"), VD], "6-captions.log") },
  { id: "music", step: 2, label: "Background music (ACE-Step)", est: 180, out: "assets/music.wav", optional: true,
    run: () => sh(PY, [T("music.py"), VD, sb().musicPrompt, String(Math.ceil(readJson(V("assets", "lines.json")).durationSec + 1.5))], "7-music.log").finally(freeMusic) },
  { id: "sfx", step: 2, label: "Sound effects on the hits", est: 90, out: "assets/sfx.json", optional: true,
    run: () => agent("sound-designer", `Video folder: ${rel(VD)}. Write assets/sfx.json.`, "7b-sfx.log") },
  { id: "motion", when: WAN, step: 3, label: "Animate shots (Wan AI motion)", est: 1800, out: null,
    // first guess before the step runs: ~14 min per moving shot (measured on a 16 GB Mac), so the panel is honest from the start
    guess: () => Math.max(900, (Math.ceil(shots().filter((s) => s.engine !== "kinetic").length * MOVE_RATIO) || 8) * 820 + 120),
    run: async (it) => {
      buildTimeline();   // shot lengths come from the voice timing
      const tl = readJson(V("project", "timeline.json")); const all = shots();
      const cfg = readJson(J("config", "models.json")); const loc = readJson(J("config", "models.local.json"), {}) || {};
      const W = { ...cfg.videoWan, ...(loc.videoWan || {}) }; const home = (x) => x.replace("{models}", (loc.models || cfg.models).replace(/^~/, process.env.HOME)).replace(/^~/, process.env.HOME);
      const portrait = B.height > B.width, ww = portrait ? W.width : W.height, wh = portrait ? W.height : W.width;
      // Shorts: every shot moves. Long videos: only shots the storyboard marks "move": true (the key moments).
      // Shorts and long videos: ~75% of shots move (user 29 Nov 2026): "move"/key shots first, then the longest; the rest stay stills with camera moves.
      const cand = all.map((s, i) => ({ ...s, dur: tl.scenes[i]?.duration || 3 })).filter((s) => s.engine !== "kinetic");
      const want = Math.ceil(cand.length * MOVE_RATIO);
      const pick = new Set([...cand].sort((a, b) => (b.move === true || b.key === true) - (a.move === true || a.key === true) || b.dur - a.dur).slice(0, want));
      const moving = cand.filter((s) => pick.has(s));
      fs.mkdirSync(V("assets", "clips", "raw"), { recursive: true }); fs.mkdirSync(V("assets", "clips", "in"), { recursive: true });
      const jobs = [];
      for (const s of moving) {
        const name = `s${s.scene}_${s.k}`, raw = V("assets", "clips", "raw", `${name}.mp4`);
        if (fs.existsSync(raw) || !fs.existsSync(shotFile(s))) continue;
        const inp = V("assets", "clips", "in", `${name}.png`);
        spawnSync("magick", [shotFile(s), "-resize", `${ww}x${wh}^`, "-gravity", "center", "-extent", `${ww}x${wh}`, inp]);
        // AI motion V4: Wan makes enough source to play the shot at its speed plan (default 1.0x = normal speed)
        const secs = Math.min(5, Math.max(1.7, speedSource(speedPlan(s), s.dur + 0.45)));
        const frames = Math.min(121, 4 * Math.ceil((secs * 24 - 1) / 4) + 1);
        const what = s.motionPrompt || `${s.action || s.imagePrompt}. Natural character motion, gentle camera move`;
        // Wan 5B only locks frame 0 to the picture and then follows the text, so a name alone ("Hazel") let it drift into a cat.
        // Animals/creatures/objects: their locked look goes FIRST, plus this shot's props (or Wan drops them), then a keep line.
        // People keep the old wording. Approved 26 Nov 2026 (docs/experiments/2026-11-25-animal-characters: 4 of 4 clips kept the dormouse).
        const SB = sb() || {}, beasts = (s.cast || []).filter(kindOf), people = (s.cast || []).length - beasts.length;
        const looks = beasts.map((n) => (SB.characters?.[n] || n).replace(s.props ? /,?\s*(wearing )?no clothes/gi : /$^/, "")).join("; ");
        const keep = beasts.map((n) => { const k = kindOf(n); return `the same ${k.species || "animal"} as in the image from the first frame to the last${k.keep ? `: ${k.keep}` : ""}${k.kind === "object" ? "" : `, a real ${k.species || "animal"} body and posture`}`; }).join("; ");
        const head = beasts.length ? `${looks}${s.props ? `. In this shot: ${s.props}` : ""}. ` : "";
        const tail = beasts.length ? ` ${keep[0].toUpperCase()}${keep.slice(1)}${s.props ? `, still with ${s.props}` : ""}.` : "";
        // A shot with nobody in it (cast []) must not ask for faces: "Consistent faces and clothes ... expressive faces" made Wan
        // put a boy into an empty seagrass shot (docs/experiments/2026-11-26-aimotion-short-test, clip s3_1, 27 Nov 2026).
        const empty = !(s.cast || []).length;
        const guard = people ? "Consistent faces and clothes, " : empty ? "Only what is already in the picture moves: no new people, animals or faces appear. " : "";
        const look = (B.lookStyle || "warm cinematic light").replace(empty ? /,?\s*expressive faces/gi : /$^/, "");
        jobs.push({ image: inp, out: raw, frames, seed: s.seed ?? 42, prompt: `3D animated feature film shot, modern CG animation. ${head}${what.replace(/\.+$/, "")}.${tail} ${guard}${look}.` });
      }
      if (jobs.length) {
        // Wan needs ~22 GB with swap: a music server left running (ACE-Step on :8001, ~7-18 GB) gets it killed by macOS. Free it first.
        it.detail = "freeing memory (closing the music server if open)"; freeMusic();
        it.est = jobs.length * 820 + 120; it.detail = `reading ${jobs.length} motion prompt(s)`;
        fs.writeFileSync(V("assets", "clips", "jobs.json"), JSON.stringify({ model_dir: home(W.model), w: ww, h: wh, jobs }, null, 1));
        const t0 = Date.now(), lp = path.join(LOG, "8a-motion.log"), made = () => jobs.filter((j) => fs.existsSync(j.out)).length;
        // macOS sometimes stops a long GPU job mid-decode ("[METAL] Command buffer execution failed: Impacting Interactivity").
        // Clips made so far are kept and the read prompts are saved (prompts.safetensors), so Wan simply starts again on the
        // rest. Gives up after 3 such stops in a row with no new clip, or at once on any other error.
        for (let stops = 0; ; ) {
          const had = made(); let gpu = false;
          try {
            await sh(home(W.python), [T("wan_i2v.py"), "--jobs", V("assets", "clips", "jobs.json")], "8a-motion.log", (l) => {
              // a re-run only lists the clips still to make, so count the finished files instead of python's own "clip i/n"
              if (/^clip \d+\/\d+/.test(l)) { it.frac = made() / jobs.length; it.detail = `clip ${made() + 1} of ${jobs.length} (~${fmtDur((Date.now() - t0) / 1000)} so far)`; }
              const d = /Diffusion:\s+(\d+)%/.exec(l); if (d && it.detail) it.detail = it.detail.replace(/ · .*$/, "") + (d[1] === "100" ? " · turning into frames" : ` · motion ${d[1]}%`);
              if (/\[METAL\]/.test(l)) gpu = true;
            });
            break;
          } catch (e) {
            stops = made() > had ? 1 : stops + 1;
            if (!gpu || stops >= 3) throw e;
            fs.appendFileSync(lp, `\n### GPU stop (${made()} of ${jobs.length} clips made): starting Wan again (${stops} in a row)\n`);
            it.detail = `GPU stop, starting again (${made()} of ${jobs.length} clips made)`;
          }
        }
      }
      it.detail = "matching colours + balanced grade";
      fs.writeFileSync(V("assets", "clips", "grade.json"), JSON.stringify({ width: B.width, height: B.height, fps: B.fps || 30,
        clips: moving.map((s) => ({ name: `s${s.scene}_${s.k}`, scene: s.scene, duration: s.dur, keepLight: !!s.keepLight, speed: speedPlan(s) })) }, null, 1));
      await sh(PY, [T("grade.py"), VD], "8a-motion.log");
      fs.rmSync(V("project", "timeline.json"), { force: true });   // the early timeline above had no clips yet: the timeline step must rebuild it
    } },
  { id: "build3d", step: 3, label: PICS() ? "Build 3D / motion scenes" : "Build 3D world + every shot", est: 300, out: null,
    run: async (it) => {
      if (!PICS()) {
        it.est = 900; it.detail = "set-builder: 3D world, characters, every shot";
        buildTimeline();   // shot times are needed to sync movement and mouths
        const missing = () => shots().filter((s) => s.engine !== "kinetic" && !fs.existsSync(V("project", "custom", `S${s.scene}_${s.k}.tsx`)));
        let need = missing();
        const names = (list) => list.map((s) => `S${s.scene}_${s.k}`).join(", ");
        if (need.length <= 14) {   // a short (and any small rest): everything in one agent run
          if (need.length || !fs.existsSync(V("characters", "cast.json")))
            await agent("set-builder", `Video folder: ${rel(VD)}. Build the 3D toy world: characters/cast.json, project/custom/_kit.tsx and these shots: ${names(need)}. Check them with tools/still.sh.`, "8b-build3d.log");
          return;
        }
        // a long video: 12 shots per agent run, so no single run is too big. Finished shots are kept, so a re-run continues.
        const total = need.length; it.est = Math.max(900, total * 85);
        while (need.length) {
          const part = need.slice(0, 12), from = total - need.length;
          const ready = fs.existsSync(V("characters", "cast.json")) && fs.existsSync(V("project", "custom", "_kit.tsx"));
          it.detail = `set-builder: shots ${from + 1}-${from + part.length} of ${total}`; it.frac = Math.max(it.frac || 0, from / total);
          await agent("set-builder", `Video folder: ${rel(VD)}. A long video, built in batches (see BATCHES in your instructions). ${ready
            ? "The 3D world already exists from an earlier batch: reuse characters/cast.json, project/custom/_kit.tsx and the sets of the finished shots; do not rewrite finished shots."
            : "This is the first batch: build the 3D toy world first, characters/cast.json (every character in the storyboard) and project/custom/_kit.tsx."} Build these shots: ${names(part)}. Check them with tools/still.sh.`, "8b-build3d.log");
          const left = missing();
          if (left.length >= need.length) throw new Error(`set-builder wrote none of these shots: ${names(part)}`);   // never loop forever
          need = left;
        }
        return;
      }
      const cs = shots().filter((s) => s.engine === "custom" && !fs.existsSync(V("project", "custom", `S${s.scene}_${s.k}.tsx`)));
      if (!cs.length) return;
      it.detail = `${cs.length} scene(s)`;
      await agent("animator", `Video folder: ${rel(VD)}. Build job: write the custom scenes for these shots: ${cs.map((s) => `S${s.scene}_${s.k}`).join(", ")}.`, "8b-build3d.log");
    } },
  { id: "timeline", step: 3, label: "Build timeline", est: 5, out: "project/timeline.json", run: () => buildTimeline() },
  { id: "render", step: 3, label: "Render video (Remotion)", est: 150, out: "final.mp4",
    run: async (it) => {
      // Lego look (Lego V5): smooth every shape the set-builder wrote (rounded boxes, round shapes, no flat shading)
      if (!PICS()) await sh(PY, [T("smooth3d.py"), V("project", "custom")], "9-render.log");
      if (!PICS()) saveNewProps();   // objects built for this video (_prop_<name>.tsx) go into the model library for next time
      await sh("bash", [T("render.sh"), VD], "9-render.log", (l) => { const m = /(\d+)\/(\d+)/.exec(l); if (m) it.frac = m[1] / m[2]; });
    } },
  { id: "review", step: 3, label: "Fresh-eyes review (P0/P1/P2)", est: 240, out: "review.json",
    run: () => agent("reviewer", `Video folder: ${rel(VD)}. Review final.mp4 and write review.json.`, "10-review.log") },
  { id: "fix", step: 3, label: "Fix P0/P1 and re-render", est: 300, out: "review.md",
    run: async (it) => {
      const fx = (readJson(V("review.json"))?.fixes || []).filter((f) => f.rank === "P0" || f.rank === "P1");
      it.detail = `${fx.length} fix(es)`;
      await agent("animator", `Video folder: ${rel(VD)}. ${fx.length ? "Fix job: fix the P0 and P1 items in review.json, re-render, then do your self-check" : "Self-check job only (reviewer found no P0/P1)"}, and write review.md.`, "10b-fix.log");
      // AI motion: the fixer may turn at most ~30% of the Wan clips into stills (the user, 26 Nov 2026: the Hazel video kept 0 of 30,
      // the Short 5 of 12, and the dive, the best action shot, became a still). Over the limit: one more fixer pass to put clips back.
      if (WAN()) {
        let c = clipCount(); const min = Math.ceil(c.made * 0.7);
        if (c.made && c.kept < min) {
          it.detail = `only ${c.kept} of ${c.made} clips kept, putting clips back`;
          await agent("animator", `Video folder: ${rel(VD)}. Clip check job: only ${c.kept} of ${c.made} finished Wan clips are still engine "clip" in project/timeline.json; at least ${min} must stay clips (at most 30% may become stills). Put dropped clips back (engine "clip" + clip path clips/<name>.mp4) unless their frames show a named fault you can point to (a different species, a stranger or new face, a melting face, extra limbs). A short bad end is fixed by playing only the good part, not by dropping the clip. Re-render, look at the frames of every clip you put back, and update review.md.`, "10b-fix.log");
          c = clipCount();
        }
        it.detail = `Wan clips: ${c.kept} of ${c.made} kept`;
        fs.appendFileSync(V("review.md"), `\n\nWan clips: ${c.kept} of ${c.made} kept in the final (pipeline count).\n`);
      }
    } },
  { id: "thumb", step: 4, label: "Thumbnail + YouTube text", est: 150, out: "thumbnail.png",
    run: async () => {
      if (!fs.existsSync(V("thumbnail.json"))) await agent("thumbnail-designer", `Video folder: ${rel(VD)}. Write thumbnail.json and youtube.md.`, "11-thumbnail.log");
      await sh(PY, [T("thumbnail.py"), VD], "11-thumbnail.log");
    } },
  { id: "memory", step: 4, label: "Agents save lessons to memory", est: 120, out: "lessons.md", optional: true,
    run: () => agent("producer", `Video folder: ${rel(VD)}. Memory job: read image-review.json, review.json, review.md and the logs, then add 1-3 specific new lessons to each relevant .claude/agent-memory/<agent>/MEMORY.md (no duplicates; follow the 'Memory growth' rule in CLAUDE.md: if a MEMORY.md nears 60 lines or one topic has 5+ lessons, move them into a topic file in that folder and leave a one-line pointer in MEMORY.md), and write lessons.md listing what you added.`, "12-memory.log").then(() => { const lines = []; tidyMemory((l) => lines.push(l)); fs.appendFileSync(path.join(LOG, "12-memory.log"), "\n" + lines.join("\n") + "\n"); }) },
].filter((x) => !x.when || x.when())   // only the steps this look actually runs (3D looks have no picture steps)
 .map((x) => ({ ...x, state: "waiting", frac: 0 }));
// A longer video has more of everything, so stretch the time guesses and the panel stays honest. A short is x1: nothing changes.
// GROW = how much of the extra length each step feels (1 = fully, e.g. one picture per shot; 0.25 = a little, e.g. research).
const LONG = Math.max(1, (B.targetSec || 30) / 30);
const GROW = { script: 0.25, board: 0.5, anchors: 0.2, images: 0.6, check: 0.6, layers: 0.6, voice: 1, captions: 1, music: 0.5, sfx: 0.4, build3d: 0.6, render: 1, review: 0.3, fix: 0.5 };
for (const it of items) if (GROW[it.id]) it.est = Math.round(it.est * (1 + (LONG - 1) * GROW[it.id]));

/** Model library: a video that had to BUILD an object (not in library/models/index.json) writes it as project/custom/_prop_<name>.tsx.
 *  Copy each new one to library/props/<name>.tsx and rebuild the catalog, so the next video finds it instead of building it again.
 *  An existing library prop is never overwritten. */
function saveNewProps() {
  const dir = V("project", "custom"), lib = J("library", "props"); fs.mkdirSync(lib, { recursive: true }); let added = 0;
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const m = /^_prop_([a-z0-9-]+)\.tsx$/.exec(f); if (!m) continue;
    const out = path.join(lib, m[1] + ".tsx"); if (fs.existsSync(out)) continue;
    fs.copyFileSync(path.join(dir, f), out); added++;
  }
  if (added) spawnSync(PY, [T("model_library.py"), "index"], { stdio: "ignore" });
  return added;
}

/** Scene timing comes from the voice: a scene starts with its first line; shots split the scene evenly. */
function buildTimeline() {
  const L = readJson(V("assets", "lines.json")), S = sb(), cap = readJson(V("assets", "captions.json"), []);
  const total = L.durationSec + 1.2;
  const starts = S.scenes.map((sc, i) => { const ls = L.lines.filter((l) => l.scene === sc.id); return i === 0 ? 0 : ls.length ? ls[0].start - 0.15 : null; });
  for (let i = 1; i < starts.length; i++) if (starts[i] == null) starts[i] = starts[i - 1] + 2;
  const scenes = [];
  S.scenes.forEach((sc, i) => {
    const a = starts[i], b = i + 1 < starts.length ? starts[i + 1] : total, d = (b - a) / sc.shots.length;
    sc.shots.forEach((sh, k) => {
      const fg = `images/s${sc.id}_${k}_fg.png`, eng = sh.engine || "image";
      const custom = eng === "custom" && fs.existsSync(V("project", "custom", `S${sc.id}_${k}.tsx`));
      const engine = !PICS() ? (eng === "kinetic" ? "kinetic" : "custom")
        : WAN() && eng !== "kinetic" && fs.existsSync(V("assets", "clips", `s${sc.id}_${k}.mp4`)) ? "clip"
        : eng === "parallax" ? (fs.existsSync(V("assets", fg)) ? "parallax" : "image") : eng === "custom" ? (custom ? "custom" : "image") : eng;
      scenes.push({ image: PICS() ? `images/s${sc.id}_${k}.png` : "", start: +(a + k * d).toFixed(3), duration: +d.toFixed(3), motion: sh.motion || "zoom-in", engine,
        ...(engine === "parallax" ? { fg } : {}), ...(engine === "kinetic" ? { text: sh.text || sc.label || "", sub: sh.sub || "" } : {}),
        ...(engine === "custom" ? { component: `S${sc.id}_${k}` } : {}), ...(engine === "clip" ? { clip: `clips/s${sc.id}_${k}.mp4` } : {}), ...(k === 0 && sc.label ? { label: sc.label } : {}), ...(sh.label ? { note: sh.label } : {}) });
    });
  });
  const lib = readJson(J("library", "sfx", "index.json"), []); fs.mkdirSync(V("assets", "sfx"), { recursive: true });
  const sfx = (readJson(V("assets", "sfx.json"), []) || []).map((x) => { const e = lib.find((l) => l.id === x.id); if (!e) return null;
    fs.mkdirSync(path.dirname(V("assets", e.file)), { recursive: true }); fs.copyFileSync(J("library", e.file), V("assets", e.file)); return { file: e.file, start: Math.max(0, +x.start), volume: x.volume ?? 0.4 }; }).filter(Boolean);
  // top-band tags only on the hook and special moments (cli/tags.mjs; the user, 22 Nov 2026: not on most of the video)
  const tagged = sparseTags(scenes, S.scenes.flatMap((sc) => sc.shots), B.format === "video");
  scenes.splice(0, scenes.length, ...tagged);
  const tl = { font: S.font || "Montserrat", sfx, lines: (L.lines || []).map((l) => ({ speaker: l.speaker, start: l.start, end: l.end })), width: B.width, height: B.height, fps: B.fps, title: B.title, accent: S.accent || "#FFB703", scenes, voice: "voice.wav",
    music: fs.existsSync(V("assets", "music.wav")) ? "music.wav" : null, musicVolume: 0.18, captions: cap, showCaptions: B.captions === true, durationSec: +total.toFixed(2) };
  fs.writeFileSync(V("project", "timeline.json"), JSON.stringify(tl, null, 1));
}

/* ---------------------------------------------------------------- drive + draw */
const head = { name: B.name, summary: `${B.format === "short" ? "Short 9:16" : "Video 16:9"} · ${B.styleLabel}${B.lookLabel ? ` · ${B.lookLabel}` : ""}` };
let lastLog = 0;
const estOf = (i) => { if (i.state !== "waiting" || !i.guess) return i.est; try { return i.guess(); } catch { return i.est; } };
const remaining = () => items.reduce((s, i) => s + (i.state === "waiting" ? estOf(i) : i.state === "running" ? (i.paused ? i.est * (1 - (i.frac || 0)) + Math.max(0, (i.waitUntil - Date.now()) / 1000) : Math.max(0, i.est - (Date.now() - i.t0) / 1000)) : 0), 0);   // a paused step: its work is still to do, plus the wait
const pct = () => { const tot = items.reduce((s, i) => s + i.est, 0); return Math.round((items.reduce((s, i) => s + (["done", "skipped"].includes(i.state) ? i.est : i.state === "running" ? (i.paused ? i.frac || 0 : Math.min(0.95, Math.max(i.frac || 0, (Date.now() - i.t0) / 1000 / i.est))) * i.est : 0), 0) / tot) * 100); };   // a paused step does not move
function tick(force = false) {
  for (const i of items) if (i.state === "running" && !i.paused) { i.left = Math.max(0, i.est - (Date.now() - i.t0) / 1000); if (PAR && i.id === "build3d") { watchShots(i); continue; } if (!i.frac || i.id !== "voice") i.frac = Math.max(i.frac || 0, Math.min(0.95, (Date.now() - i.t0) / 1000 / i.est)); }
  if (process.stdout.isTTY) draw(panel(head, STEPS, items, remaining(), note));
  else if (force || Date.now() - lastLog > 60000) { lastLog = Date.now();
    // PAR: every running step, the main one (last started) first, joined with " ‖ " (FE-Reelix shows them all as running); a count "(n/m ...)" last
    const rs = items.filter((i) => i.state === "running"); const r = PAR ? rs[rs.length - 1] : rs[0];
    const lab = (i) => i.label + (i.detail || i.count ? ` (${[i.detail, i.count].filter(Boolean).join(" · ")})` : "");
    const others = PAR ? rs.filter((i) => i !== r).map(lab) : [];
    console.log(`[${new Date().toTimeString().slice(0, 8)}] ${pct()}% · ~${fmtDur(remaining())} left · ${r ? [lab(r), ...others].join(" ‖ ") : "—"}`); }
}
const timer = setInterval(tick, 1000);
const t0 = Date.now();
const background = [];   // PAR (2.3): music and sound effects run next to the 3D build
const runBg = async (it) => {
  it.state = "running"; it.t0 = Date.now(); tick(true);
  try { await it.run(it); it.state = "done"; it.frac = 1; }
  catch (e) { it.state = "skipped"; note = pc.yellow(`${it.label} skipped: ${e.message}`); }   // music and sfx are optional
  tick(true);
};
for (const it of items) {
  // PAR: the 3D build wrote an early timeline (shot times) before music.wav and sfx.json existed: wait for them, then write it again
  if (PAR && it.id === "timeline" && background.length) { await Promise.all(background); background.length = 0; buildTimeline(); }
  if (it.out && fs.existsSync(V(it.out))) { it.state = "done"; continue; }
  if (it.when && !it.when()) { it.state = "skipped"; continue; }
  if (it.id === "music" && B.music === false) { it.state = "skipped"; continue; }   // music switched off (brief.json "music": false; reelix --no-music; FE-Reelix Music Off)
  if (PAR && (it.id === "sfx" || (it.id === "music" && roomForMusic()))) { background.push(runBg(it)); continue; }
  if (PAR && it.id === "music") note = pc.yellow(`only ${freeGB()?.toFixed(1)} GB RAM free: music runs first, before the 3D build`);
  it.state = "running"; it.t0 = Date.now(); tick(true);
  try { await it.run(it); it.state = "done"; it.frac = 1; }
  catch (e) {
    if (it.optional) { it.state = "skipped"; note = pc.yellow(`${it.label} skipped: ${e.message}`); }
    else { it.state = "failed"; note = pc.red(`${it.label} failed: ${e.message}`); tick(true); clearInterval(timer); console.log(process.stdout.isTTY ? "\n  Fix it and run the same command again: finished steps are kept.\n" : `\n  ${note}\n  Fix it and run the same command again: finished steps are kept.\n`); process.exit(1); }
  }
  tick(true);
}
clearInterval(timer); tick(true);
const CC = WAN() ? clipCount() : null;
const BC = readJson(V("assets", "beat-check.json"), null);   // story beats (picture check), when the storyboard had any
console.log(`\n  ${pc.green("✔ Done")} in ${fmtDur((Date.now() - t0) / 1000)}\n  ${pc.bold("Video:")}     ${rel(V("final.mp4"))}\n${BC?.key ? `  ${pc.bold("Key beats:")} ${BC.shown} of ${BC.key} shown in the pictures\n` : ""}${CC?.made ? `  ${pc.bold("Wan clips:")} ${CC.kept} of ${CC.made} kept\n` : ""}  ${pc.bold("Thumbnail:")} ${rel(V("thumbnail.png"))}\n  ${pc.bold("Upload text:")} ${rel(V("youtube.md"))}\n`);
