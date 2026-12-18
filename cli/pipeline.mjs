// The REELIX pipeline: brief.json -> final.mp4 + thumbnail.png + youtube.md.
//   node cli/pipeline.mjs <video-folder>
// Each stage writes one file; a stage whose file already exists is skipped, so a re-run continues where it stopped.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import pc from "picocolors";
import { ROOT, J, readJson, findClaude, fmtDur, slug, agentModels, hindiBudget, LIMIT_RE, limitReset, NET_RE, NET_WAITS_MIN } from "./common.mjs";
import { panel, draw } from "./ui.mjs";
import { sparseTags } from "./tags.mjs";
import { tidyMemory } from "./memory.mjs";
import { openDb } from "./db.mjs";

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
// The REELIX database (cli/db.mjs, library/reelix.db; major improvement 1, 15 Dec 2026): a copy of this video's files for FE-Reelix,
// plus the run, its steps, every agent call and Claude usage. The files stay the source and nothing here can fail or change a video:
// every call goes through dbDo, which swallows any error. Off with REELIX_DB=0. Only for videos inside videos/ (not test copies elsewhere).
const VID = path.dirname(VD) === J("videos") ? path.basename(VD) : null;
let DB = null, RUN = null;
try { if (VID) DB = openDb(ROOT); } catch { /* no database: the video is made as before */ }
const dbDo = (f, fallback = null) => { try { return DB ? f(DB) : fallback; } catch { return fallback; } };
// Reuse of an identical agent run (same agent, same instructions, same task, same files in the video folder) is OFF unless
// REELIX_REUSE_AGENTS=1: deleting a file to have a step made again must give a new result, and timing tests must do the work.
const REUSE = process.env.REELIX_REUSE_AGENTS === "1" && !B.experiment;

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
  let key = null, before = null; const started = new Date().toISOString(), at = Date.now();
  dbDo((d) => { key = d.agentKey(name, task, VID); before = d.snapshot(VID); });
  if (key && REUSE) {
    const got = dbDo((d) => d.agentReuse(key, VID, RUN, name, task));
    if (got) { fs.appendFileSync(path.join(LOG, logName), `\n### ${name}: reused an identical earlier run from the database (${got.join(", ")})\n`); return; }
  }
  let ok = false;
  try { await agentRun(name, task, logName); ok = true; }
  finally { if (key) dbDo((d) => d.agentDone({ videoId: VID, run: RUN, agent: name, task, key, started, seconds: (Date.now() - at) / 1000, ok, before })); }
}
async function agentRun(name, task, logName) {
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
      // Network error (Claude could not reach Anthropic): wait and run the same model again, up to 5 times (1+2+5+10+15 min),
      // instead of failing the video (roadmap #11; a run died this way at 03:02 on 23 Nov right after a limit wait).
      for (let tries = 0; ; tries++) {
        const at = fs.existsSync(lp) ? fs.statSync(lp).size : 0;
        err = null;
        try { await sh(CLAUDE, ["-p", task, "--agent", name, "--model", m.id, "--allowedTools", ...tools.split(" "), "--permission-mode", "acceptEdits", "--output-format", "text"], logName, null, "/dev/null"); }
        catch (e) { err = e; }
        let text = ""; try { text = fs.readFileSync(lp, "utf8").slice(at); } catch { /* no log to read */ }
        if (!err || LIMIT_RE.test(text) || !NET_RE.test(text) || tries >= NET_WAITS_MIN.length) break;
        const min = NET_WAITS_MIN[tries];
        const ms = process.env.REELIX_TEST_NET_WAIT_MS ? Number(process.env.REELIX_TEST_NET_WAIT_MS) : min * 60000;   // only for testing
        const running = items.find((i) => i.state === "running");
        const was = running?.detail;
        if (running) { running.detail = `network error, trying again in ${min} min (try ${tries + 2} of ${NET_WAITS_MIN.length + 1})`; running.paused = true; running.waitUntil = Date.now() + ms; }
        note = pc.yellow(`${name}: could not reach Anthropic (network). Trying again in ${min} min (try ${tries + 2} of ${NET_WAITS_MIN.length + 1}).`);
        fs.appendFileSync(lp, `\n### network error (could not reach Anthropic): ${name} on ${m.key} again in ${min} min (try ${tries + 2} of ${NET_WAITS_MIN.length + 1})\n`);
        tick(true);
        await new Promise((r) => setTimeout(r, ms));
        if (running) { running.detail = was; running.paused = false; running.waitUntil = 0; }
        fs.appendFileSync(lp, `\n### ${name} on ${m.key} (${m.id}), again after the network error\n`);
      }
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
  // a character with uploaded photos (5 Dec 2026, lyrebird test: the Builder shots kept the storyboard's orange vest): its look
  // comes from its hero picture only, so no storyboard colour or clothes words are added for it.
  const S = sb(); const chars = Object.entries(S.characters || {}).filter(([n]) => (s.cast ? s.cast.includes(n) : s.imagePrompt.includes(n)))
    .map(([n, d]) => (WAN() && uploaded(n) && fs.existsSync(heroFile(n)) ? `${n}: exactly as in their reference image (same colours, markings, face and clothes)` : `${n}: ${d}`)).join("; ");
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
/** P1 (todos/2_pipeline_upgrade.md, 30 Nov 2026): real open-licence photos of an animal (tools/ref_photo.py, iNaturalist) in
 *  characters/<name>-photo-N.jpg. The hero is drawn FROM the photo, so the body is the real animal's and klein only changes the look. */
const photoFiles = (who) => [1, 2, 3, 4, 5, 6].map((n) => V("characters", `${slug(who)}-photo-${n}.jpg`)).filter((f) => fs.existsSync(f));
async function animalPhotos(who) {
  const k = kindOf(who); if (!k || k.kind === "object") return [];
  const pick = V("characters", `${slug(who)}-photo-pick.json`);
  if (!fs.existsSync(pick)) {
    // 6 candidates, then a Claude photo check keeps only clear photos of this animal, best first (30 Nov 2026: iNaturalist's
    // most-voted goldfish photo was a heron eating a fish). The kept ones become <name>-photo-1..3.jpg, the rest are deleted.
    if (!fs.existsSync(V("characters", `${slug(who)}-photo.json`)))
      await sh(PY, [T("ref_photo.py"), k.latin || k.species || who, V("characters"), slug(who), "6"], "3-heroes.log").catch(() => {});
    for (const source of ["first", "commons"]) {
    if (source === "commons") {   // nothing usable from iNaturalist (wild goldfish photos were all dead or caught): try Wikimedia Commons
      if (photoFiles(who).length || readJson(V("characters", `${slug(who)}-photo.json`))?.source === "Wikimedia Commons") break;
      fs.rmSync(pick, { force: true });
      await sh(PY, [T("ref_photo.py"), k.species || who, V("characters"), slug(who), "6", "--commons"], "3-heroes.log").catch(() => {});
    }
    const cands = [1, 2, 3, 4, 5, 6].map((n) => `${slug(who)}-photo-${n}.jpg`).filter((f) => fs.existsSync(V("characters", f)));
    if (cands.length) {
      await agent("visual-artist", `Video folder: ${rel(VD)}. PHOTO JOB for ${who} (${k.species || ""}): photos ${cands.join(", ")} in characters/. Write characters/${slug(who)}-photo-pick.json.`, "3-heroes.log").catch(() => {});
      const keep = (readJson(pick)?.keep || []).filter((f) => cands.includes(f)).slice(0, 3);
      const tmp = keep.map((f, i) => { const t = V("characters", `_keep${i}.jpg`); fs.renameSync(V("characters", f), t); return t; });
      for (const f of cands) fs.rmSync(V("characters", f), { force: true });
      tmp.forEach((t, i) => fs.renameSync(t, V("characters", `${slug(who)}-photo-${i + 1}.jpg`)));
      if (!fs.existsSync(pick)) fs.writeFileSync(pick, JSON.stringify({ keep: [], note: "photo check did not run" }));
    }
    }
  }
  return photoFiles(who);
}
/** Photos the user uploaded for this character (photos step): these always win over the storyboard's words. */
const uploaded = (who) => readJson(V("characters", `${slug(who)}-photo.json`))?.source === "uploaded by the user" && photoFiles(who).length > 0;
/** One hero picture. Animals with a photo: klein edit mode with the photo as reference (body from the photo, Pixar look).
 *  photoOnly (4 Dec 2026, lyrebird test): the user uploaded photos, or the same hero failed twice: the prompt drops every colour,
 *  face and clothes word from the storyboard (klein followed those words over the photo: orange "robin" lyrebirds, a different
 *  builder) and says "exactly as in the reference photo"; only the pose, the body rules and where each part sits stay. */
async function drawHero(who, desc, seed, photo, fix = "", photoOnly = false) {
  const k = kindOf(who), out = heroFile(who);
  const body = !k ? "Full body, standing straight facing the camera, arms relaxed at the sides, exactly two hands, friendly natural expression."
    : k.kind === "object" ? `The whole ${k.species || "object"}, ${k.pose || "resting naturally"}. Its real shape, parts and materials, not a person: no human body, arms or hands it does not really have.`
    : `Full body, ${k.pose || `the natural pose of a real ${k.species || "animal"}`}. A real animal body and posture, not a person: no human arms, hands, legs or clothes, not standing upright like a person. Friendly natural expression.`;
  const only = photo && photoOnly;
  const parts = k?.anatomy?.parts?.length ? ` Its body, each part in its real place: ${k.anatomy.parts.join("; ")}.` : "";
  fs.rmSync(out, { force: true });
  // From a photo (tested 30 Nov, docs/experiments/2026-11-30-real-photo-animals; the user picked this one): the photo as klein
  // reference, the tall 768x1024 character picture, the anatomy parts and the colour of EACH part (without the part colours the
  // shrimp came out mostly green). A person with an uploaded photo: the same face, hair and clothes, only the style changes.
  const lead = photo && !k ? "Re-draw the exact person in the reference photo as a Pixar-style 3D character: the same face shape, hair, skin tone, age and clothes. Only the style changes: smooth stylised 3D surfaces, friendly expression. "
    : photo ? `Re-draw the exact animal in the reference photo as a cute Pixar-style 3D character: ${k.species || who}. Keep its real body from the photo: the same body shape and proportions, the same number and shape of legs and other parts, the same colour pattern. Only the style changes: smooth stylised 3D surfaces, slightly bigger friendly eyes. ` : "";
  const colours = !only && k?.anatomy?.colours?.length ? ` The colour of each part, as on the real animal: ${k.anatomy.colours.join(", ")}.${k.anatomy.colours.length > 2 ? " Many colours, not one main colour." : ""}` : "";
  const what = only ? `${who}${k ? `, a ${k.species || "animal"}` : ""}. Colours, markings${k ? "" : ", face, skin, hair, beard and clothes"} exactly as in the reference photo, even where anything else differs.` : `${who}: ${desc}.`;
  await sh(PY, [T("image.py"), `3D animated feature film character, Pixar style, high detail CG render. ${lead}${what}${only && !k ? "" : parts}${colours} ${body}${fix ? ` ${fix}` : ""} Exactly one character and nothing else: no second animal or person, no scenery, no props. Plain light grey studio background, soft even studio light, sharp focus, clean character design reference.`,
    out, "768", "1024", String(seed), "klein", ...(photo ? [photo] : [])], "3-heroes.log");
}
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
const refPrompt = (s) => {
  if (!heroRefs(s).length) return prompt(s);
  // characters with uploaded photos (4 Dec 2026): the reference picture wins over any colour or clothes word in the prompt below
  const up = (s.cast || []).filter((n) => fs.existsSync(heroFile(n)) && uploaded(n));
  const win = up.length ? ` ${up.join(" and ")} must look exactly like ${up.length > 1 ? "their" : "its"} reference image (colours, markings, face, clothes), even where the text below says otherwise.` : "";
  return `The same characters${objRefs(s).length ? " and objects" : ""} as the reference images: ${sameLine(s)}${objRefs(s).length ? "; objects keep their exact shape, parts and colours" : ""}.${win} ${prompt(s)}`;
};
const imageArgs = (s, seed) => [T("image.py"), refPrompt(s), shotFile(s), String(B.imageW), String(B.imageH), String(seed), B.imageModel || "schnell", heroRefs(s).join(",")];
const drawShot = (s, i) => (fs.existsSync(shotFile(s)) ? Promise.resolve() : sh(PY, imageArgs(s, s.seed ?? 7 + i), "3-images.log"));
/** At most MAX_REDRAWS redraws per picture across every check (anchor check, picture check rounds, fix step);
 *  counted in assets/redraws.json (user, 30 Nov 2026: "only 2 tries, not more"). A picture at the limit is left as it is. */
const MAX_REDRAWS = 2;
/** A redo item as { scene, shot } numbers. Agents sometimes write "shot": "s2_3" or leave one out (4 Dec 2026: a count was saved
 *  as "sundefined_undefined"); those are parsed, or dropped and logged, before anything is counted or drawn. */
function normRedo(r, log) {
  const m = /^s?(\d+)_(\d+)$/.exec(String(r?.name ?? r?.shot ?? ""));
  const num = (v) => (v == null || v === "" ? NaN : +v), scene = m ? +m[1] : num(r?.scene), shot = m ? +m[2] : num(r?.shot);
  if (Number.isInteger(scene) && Number.isInteger(shot)) return { ...r, scene, shot };
  if (log) fs.appendFileSync(path.join(LOG, log), `\n### skipped a redo item without scene/shot: ${JSON.stringify(r).slice(0, 200)}\n`);
  return null;
}
const underCap = (r) => (readJson(V("assets", "redraws.json"), {})?.[`s${r.scene}_${r.shot}`] || 0) < MAX_REDRAWS;
async function redraw(list, it, log) {
  const S = sb(), cf = V("assets", "redraws.json"), count = readJson(cf, {}) || {};
  list = list.map((r) => normRedo(r, log)).filter(Boolean).filter((r) => (count[`s${r.scene}_${r.shot}`] || 0) < MAX_REDRAWS);
  for (const [i, r] of list.entries()) {
    count[`s${r.scene}_${r.shot}`] = (count[`s${r.scene}_${r.shot}`] || 0) + 1; fs.writeFileSync(cf, JSON.stringify(count, null, 1));
    it.detail = `redrawing ${i + 1} of ${list.length}: ${r.reason || ""}`.slice(0, 70);
    const shot = S.scenes.find((x) => x.id === r.scene)?.shots[r.shot]; if (!shot) continue;
    // best of 3 (1 Dec 2026): keep the replaced picture as <shot>-try<N>.png with its fault count; pickBestShots() puts the best one back
    const name = `s${r.scene}_${r.shot}`, f = shotFile({ scene: r.scene, k: r.shot }), tf = V("assets", "shot-tries.json"), tries = readJson(tf, {}) || {};
    if (fs.existsSync(f)) { tries[name] = tries[name] || []; const n = tries[name].length + 1;
      fs.copyFileSync(f, f.replace(".png", `-try${n}.png`)); tries[name].push({ try: n, faults: r.faults ?? 1, imagePrompt: shot.imagePrompt, seed: shot.seed }); fs.writeFileSync(tf, JSON.stringify(tries, null, 1)); }
    shot.imagePrompt = r.imagePrompt || shot.imagePrompt; shot.seed = r.seed ?? (shot.seed || 7) + 100;
    fs.writeFileSync(V("storyboard.json"), JSON.stringify(S, null, 1));
    fs.rmSync(f.replace(".png", "_fg.png"), { force: true });   // its 2.5D layer is redone too
    await sh(PY, imageArgs({ scene: r.scene, k: r.shot, ...shot }, shot.seed), log);
  }
}
/** Best of 3 (user, 1 Dec 2026): after the last picture check every redrawn shot gets its try with the fewest faults back
 *  (the current picture counts 0 faults when the last review that saw it did not send it back; ties keep the later try). */
function pickBestShots(lastReview) {
  const tf = V("assets", "shot-tries.json"), tries = readJson(tf, {}) || {}, S = sb(), left = new Map((lastReview?.redo || []).map((r) => [`s${r.scene}_${r.shot}`, r.faults ?? 1]));
  for (const [name, ts] of Object.entries(tries)) {
    const [, sc, k] = name.match(/^s(\d+)_(\d+)$/) || []; const shot = S.scenes.find((x) => String(x.id) === sc)?.shots[+k]; if (!shot) continue;
    const all = [...ts.filter((t) => !t.current), { try: ts.filter((t) => !t.current).length + 1, faults: left.get(name) ?? 0, current: true }];
    const best = all.reduce((a, b) => (b.faults <= a.faults ? b : a)), f = shotFile({ scene: +sc, k: +k });
    if (!best.current && fs.existsSync(f.replace(".png", `-try${best.try}.png`))) {
      fs.copyFileSync(f, f.replace(".png", `-try${all.length}.png`)); fs.copyFileSync(f.replace(".png", `-try${best.try}.png`), f);
      shot.imagePrompt = best.imagePrompt; shot.seed = best.seed; fs.rmSync(f.replace(".png", "_fg.png"), { force: true });
    }
    all.forEach((t) => (t.kept = t === best)); tries[name] = all;
  }
  fs.writeFileSync(tf, JSON.stringify(tries, null, 1)); fs.writeFileSync(V("storyboard.json"), JSON.stringify(S, null, 1));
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
/** One picture per character for the CHECK JOB (4 Dec 2026, lyrebird test: WildMale was brown in some shots and black-headed in
 *  others; no step compared shots with each other): characters/_sheets/<name>.jpg = the hero first, then every shot it is in,
 *  labelled, so the checker sees the odd one out at a glance. Written only into characters/_sheets/. */
async function charSheets() {
  const dir = V("characters", "_sheets"); fs.mkdirSync(dir, { recursive: true });
  for (const who of Object.keys(sb()?.characters || {})) {
    const files = [heroFile(who), ...shots().filter((x) => (x.cast || []).includes(who)).map(shotFile)].filter((f) => fs.existsSync(f)).slice(0, 24);
    if (files.length < 3) continue;
    const cols = Math.min(8, files.length), W = 200, H = 356, out = path.join(dir, `${slug(who)}.jpg`);
    const label = (f) => path.basename(f, ".png").replace(/[^a-z0-9_-]/gi, "");
    const fc = files.map((f, i) => `[${i}:v]scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,setsar=1,drawtext=text='${label(f)}':fontsize=18:fontcolor=yellow:borderw=2:x=4:y=4[v${i}]`).join(";");
    const layout = files.map((_, i) => `${(i % cols) * W}_${Math.floor(i / cols) * H}`).join("|");
    await sh("ffmpeg", ["-v", "error", "-y", ...files.flatMap((f) => ["-i", f]), "-filter_complex", `${fc};${files.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${files.length}:layout=${layout}:fill=black`, "-frames:v", "1", out], "4-image-check.log").catch(() => {});
  }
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
  // Hindi script (the user, 15 Dec 2026; optimizations/2026-12-15-hindi-script): written from the MEANING of the English script by the
  // hindi-script-writer agent (config/voice.hi.md), with its own emotions and pauses, inside a word budget per scene. The "dub" step
  // speaks it. Optional: it can never fail a video (without it the dub step falls back to the line-by-line translation).
  { id: "hindi", when: () => B.hindiAudio === true, step: 0, label: "Hindi script (written for Hindi)", est: 150, out: "script.hi.json", optional: true,
    run: async () => {
      // word budget per scene AND per English line ("slots": the suspense way the user picked on 17 Dec 2026; optimizations/2026-12-17-hindi-script-suspense)
      fs.writeFileSync(V("script.hi.budget.json"), JSON.stringify(hindiBudget(readJson(V("script.json")), readJson(J("config", "voices.json"))?.dub?.hi?.script || {}), null, 1));
      await agent("hindi-script-writer", `Video folder: ${rel(VD)}. Hindi script job: write ${rel(VD)}/script.hi.json from script.json, in the suspense way, within the word budget of ${rel(VD)}/script.hi.budget.json (scenes and slots).`, "1b-hindi-script.log");
      if (!(readJson(V("script.hi.json"))?.lines || []).length) throw new Error("the Hindi script was not written (see logs/1b-hindi-script.log)");
    } },
  { id: "board", step: 1, label: "Storyboard (scenes, shots)", est: 120, out: "storyboard.json",
    run: () => agent("storyboard-artist", `Video folder: ${rel(VD)}. Write storyboard.json from brief.json and script.json.`, "2-storyboard.log") },
  { id: "board-check", step: 1, label: "Check storyboard (visual types, pacing)", est: 240, out: "board-check-done.json",
    // P9 (30 Nov 2026): a fresh-eyes review of the plan BEFORE any picture is drawn (off-topic shots, missing number cards or maps,
    // slow pacing), then the storyboard artist applies the fixes once. Pictures and Wan clips are the expensive part, so fix the plan first.
    run: async (it) => {
      if (!fs.existsSync(V("board-review.json"))) { it.detail = "reviewing the plan"; await agent("reviewer", `Video folder: ${rel(VD)}. STORYBOARD JOB: review script.json and storyboard.json and write board-review.json.`, "2b-board-check.log"); }
      const fixes = readJson(V("board-review.json"))?.fixes || [];
      if (fixes.length) { it.detail = `applying ${fixes.length} fix(es)`; await agent("storyboard-artist", `Video folder: ${rel(VD)}. FIX JOB: apply every fix in board-review.json to storyboard.json (keep everything else as it is; keep anchors valid; keep valid JSON).`, "2b-board-check.log"); }
      fs.writeFileSync(V("board-check-done.json"), JSON.stringify({ done: new Date().toISOString(), fixes: fixes.length }, null, 1));
    } },
  { id: "photos", when: WAN, step: 1, label: "Character photos (your uploads)", est: 30, out: "photos-done.json",
    // 1 Dec 2026 (the user): before any hero is drawn, a run started from FE-Reelix (env REELIX_ASK_PHOTOS=1) waits for the user to
    // upload up to 6 real photos per character. It writes characters/photo-request.json (who, kind, species, shots, until); FE-Reelix
    // saves the uploads as characters/upload/<name>-1..6.<ext> and writes characters/photo-answer.json on Continue / Skip.
    // 5 minutes with no change (REELIX_PHOTO_WAIT_MIN) = carry on: uploads are used, the photo search fills in the rest. Terminal runs never wait,
    // but photos placed in characters/upload/ by hand are used the same way. Uploads beat the search: they become
    // <name>-photo-1..N.jpg with a photo-pick.json, so animalPhotos() does not search and the hero is drawn from photo 1.
    run: async (it) => {
      const S = sb() || {}, names = Object.keys(S.characters || {}), up = V("characters", "upload");
      const req = V("characters", "photo-request.json"), ans = V("characters", "photo-answer.json");
      fs.mkdirSync(up, { recursive: true });
      if (process.env.REELIX_ASK_PHOTOS === "1" && names.length && !fs.existsSync(ans)) {
        // 5 minutes with no change from the user = carry on (the user, 1 Dec 2026). Every upload, removal or reorder in
        // characters/upload/ starts the 5 minutes again; `until` in photo-request.json follows it so FE-Reelix shows the right time.
        const idle = Number(process.env.REELIX_PHOTO_WAIT_MIN || 5) * 60000;
        const last = () => Math.max(0, ...[up, ...fs.readdirSync(up).map((f) => path.join(up, f))].map((f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } }));
        const ask = (until) => fs.writeFileSync(req, JSON.stringify({ asked: new Date(t0).toISOString(), until, idleMin: idle / 60000, max: 6, characters: names.map((w) => {
          const k = (S.kinds || {})[w] || {};
          return { who: w, slug: slug(w), kind: k.kind || "human", species: k.species || "", shots: shots().filter((x) => (x.cast || []).includes(w)).length }; }) }, null, 1));
        const t0 = Date.now(); let until = t0 + idle; ask(until); it.paused = true;
        while (!fs.existsSync(ans) && Date.now() < until) {
          const next = Math.max(t0, last()) + idle;
          if (next > until) { until = next; ask(until); }
          const at = new Date(until).toTimeString().slice(0, 5);
          if (!it.detail?.endsWith(at)) { it.detail = `waiting for your photos, carries on by itself at ${at}`; it.waitUntil = until; tick(true); }
          await new Promise((r) => setTimeout(r, 2000));
        }
        it.paused = false; it.waitUntil = 0; it.t0 = Date.now(); it.detail = "";
      }
      let used = 0;
      for (const w of names) {
        const s = slug(w), num = (f) => Number(f.match(/-(\d+)\.[a-z]+$/i)[1]);
        const files = fs.readdirSync(up).filter((f) => new RegExp(`^${s}-\\d+\\.(jpe?g|png|webp|heic)$`, "i").test(f)).sort((a, b) => num(a) - num(b)).slice(0, 6);
        if (!files.length) continue;
        for (const f of fs.readdirSync(V("characters"))) if (new RegExp(`^${s}-photo-\\d+\\.jpg$`).test(f)) fs.rmSync(V("characters", f));
        const keep = [];
        for (const [i, f] of files.entries()) {
          const out = `${s}-photo-${i + 1}.jpg`; it.detail = `${w}: your photo ${i + 1} of ${files.length}`;
          await sh("sips", ["-s", "format", "jpeg", "-Z", "1600", path.join(up, f), "--out", V("characters", out)], "3-heroes.log"); keep.push(out);
        }
        fs.writeFileSync(V("characters", `${s}-photo-pick.json`), JSON.stringify({ keep, source: "uploaded by the user" }, null, 1));
        fs.writeFileSync(V("characters", `${s}-photo.json`), JSON.stringify({ source: "uploaded by the user", photos: [] }, null, 1));
        used++;
      }
      fs.writeFileSync(V("photos-done.json"), JSON.stringify({ done: new Date().toISOString(), uploaded: used, characters: names.length,
        answer: readJson(ans)?.answer || (fs.existsSync(ans) ? "continue" : "no answer") }, null, 1));
    } },
  { id: "heroes", when: WAN, step: 1, label: "Draw each character's hero picture (+ object references)", est: 120, out: null,
    run: async (it) => {
      // AI motion V3: one clean full-body picture per character; every shot is then drawn with it as reference (same face and clothes)
      const S = sb() || {}; const cs = Object.entries(S.characters || {}); fs.mkdirSync(V("characters"), { recursive: true });
      it.est = Math.max(30, cs.length * 60);
      for (const [i, [who, desc]] of cs.entries()) {
        const out = heroFile(who); if (fs.existsSync(out)) continue;
        it.detail = `${who} (${i + 1} of ${cs.length})`; it.frac = i / cs.length;
        const photos = kindOf(who) ? await animalPhotos(who) : photoFiles(who);   // people: only photos the user uploaded
        if (photos.length) { it.detail = `${who}: from ${uploaded(who) ? "your" : "a real"} photo (${i + 1} of ${cs.length})`; await drawHero(who, desc, 11 + i, photos[0], "", uploaded(who)); continue; }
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
  { id: "hero-check", when: WAN, step: 1,   // fix 30 Nov 2026: `when` runs before the storyboard exists, so the animal test is inside run
    label: "Check heroes (body parts vs real photo)", est: 150, out: "hero-check-done.json",
    // P2 (30 Nov 2026): every animal hero is checked part by part against its anatomy list and the real photo; best of 3 tries kept; at most
    // MAX_REDRAWS redraws each (the next photo, a new seed), then it is kept as it is.
    run: async (it) => {
      const S = sb() || {}, cf = V("assets", "redraws.json"); fs.mkdirSync(V("assets"), { recursive: true });
      // who is checked: animals and creatures, plus people the user uploaded photos for (4 Dec 2026: the builder was never checked)
      const checked = (w) => fs.existsSync(heroFile(w)) && ((kindOf(w) && kindOf(w).kind !== "object") || (!kindOf(w) && uploaded(w)));
      if (!Object.keys(S.characters || {}).some(checked))
        return fs.writeFileSync(V("hero-check-done.json"), JSON.stringify({ done: new Date().toISOString(), skipped: "no animal heroes and no uploaded people" }, null, 1));
      const people = Object.keys(S.characters || {}).filter((w) => checked(w) && !kindOf(w));
      // Best try wins (1 Dec 2026): every try is saved as characters/<name>-hero-try<N>.png with its fault count (failed part,
      // colour, forbidden and photo checks); after the last check the try with the fewest faults becomes the hero (ties: the later one).
      const tf = V("assets", "hero-tries.json"), tries = readJson(tf, {}) || {};
      const faults = (rv, who) => { const c = rv?.checks?.[who] || {}, bad = (o, w) => Object.values(o || {}).filter((v) => String(v).trim().toLowerCase().startsWith(w)).length;
        const n = bad(c.parts, "no") + bad(c.colours, "no") + bad(c.person, "no") + bad(c.forbidden, "yes") + (String(c.photo || "").toLowerCase().startsWith("different") ? 1 : 0)
          + (String(c.clean || "").toLowerCase().startsWith("no") ? 1 : 0);
        const r = (rv?.redo || []).find((x) => x.who === who); return r ? Math.max(1, n, +r.faults || 0) : n; };   // the checker's own count wins when higher
      const tryFile = (who, n) => heroFile(who).replace(/\.png$/, `-try${n}.png`);
      for (let round = 1; round <= MAX_REDRAWS + 1; round++) {
        const file = round === 1 ? "hero-review.json" : `hero-review-${round}.json`;
        if (!fs.existsSync(V(file))) { it.detail = round === 1 ? "checking the animal heroes" : `re-checking redrawn heroes, round ${round}`;
          await agent("visual-artist", `Video folder: ${rel(VD)}. HERO JOB: check the animal hero pictures${people.length ? ` and the people with uploaded photos (${people.join(", ")})` : ""} and write ${file}.${round > 1 ? " Check only the heroes redrawn since the last review." : ""}${round > MAX_REDRAWS ? " This is the last check: check it as strictly as before; it will not be redrawn again, the best try is kept." : ""}`, "3b-hero-check.log"); }
        const rv = readJson(V(file)) || {}, count = readJson(cf, {}) || {};
        const looked = round === 1 ? Object.keys(S.characters || {}).filter(checked)
          : Object.keys(tries).filter((w) => (tries[w].length) === (count[`hero:${w}`] || 0));   // heroes redrawn in the last round
        for (const w of looked) { tries[w] = tries[w] || []; if (tries[w].length > (count[`hero:${w}`] || 0)) continue;
          const n = tries[w].length + 1; fs.copyFileSync(heroFile(w), tryFile(w, n)); tries[w].push({ try: n, faults: faults(rv, w), review: file }); }
        fs.writeFileSync(tf, JSON.stringify(tries, null, 1));
        const redo = (rv.redo || []).filter((r) => S.characters?.[r.who]);
        if (!redo.length || round > MAX_REDRAWS) break;
        for (const r of redo) {
          const key = `hero:${r.who}`; if ((count[key] || 0) >= MAX_REDRAWS) continue;
          count[key] = (count[key] || 0) + 1; fs.writeFileSync(cf, JSON.stringify(count, null, 1));
          const photos = photoFiles(r.who), photo = photos.length ? photos[(count[key] - 1) % photos.length] : null;   // 1st redraw: same photo + the fix sentence; 2nd: the next photo
          it.detail = `redrawing ${r.who}: ${r.reason || ""}`.slice(0, 70);
          // the last redraw (or any redraw of an uploaded character) drops the storyboard's colour words: a fault that came back
          // twice comes from the prompt, not the seed (4 Dec 2026: the Female lyrebird stayed orange in all 3 tries)
          await drawHero(r.who, S.characters[r.who], r.seed ?? 11 + 100 * count[key], photo, r.fix || "", Boolean(photo) && (uploaded(r.who) || count[key] >= MAX_REDRAWS));
        }
      }
      for (const [w, ts] of Object.entries(tries)) {
        const best = ts.reduce((a, b) => (b.faults <= a.faults ? b : a));
        if (fs.existsSync(tryFile(w, best.try))) fs.copyFileSync(tryFile(w, best.try), heroFile(w));
        ts.forEach((t) => (t.kept = t === best));
      }
      fs.writeFileSync(tf, JSON.stringify(tries, null, 1));
      fs.writeFileSync(V("hero-check-done.json"), JSON.stringify({ done: new Date().toISOString() }, null, 1));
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
      const ar = readJson(V("anchor-review.json")) || {}, redo = [...(ar.redo || [])];
      // a flaw that comes from the hero (4 Dec 2026: WildMale's eye-spot fans were copied into ~12 shots): fix the hero FIRST, before
      // any other shot is drawn from it, then redraw that hero's anchor shots. Only while the hero has redraws left (MAX_REDRAWS).
      const cf = V("assets", "redraws.json"), count = readJson(cf, {}) || {}, S = sb() || {};
      // 5 Dec 2026 (user OK): when the anchor shots prove the flaw is in the hero itself, the hero gets ONE extra redraw even at the
      // cap ("heroExtra:<who>"; the WildMale's second head in the tail came back in 3 shots because the hero had no redraws left).
      const may = (w) => (count[`hero:${w}`] || 0) < MAX_REDRAWS || !count[`heroExtra:${w}`];
      for (const h of (ar.heroes || []).filter((h) => S.characters?.[h.who] && may(h.who))) {
        if ((count[`hero:${h.who}`] || 0) >= MAX_REDRAWS) count[`heroExtra:${h.who}`] = 1; else count[`hero:${h.who}`] = (count[`hero:${h.who}`] || 0) + 1;
        fs.writeFileSync(cf, JSON.stringify(count, null, 1));
        const photo = photoFiles(h.who)[0] || null; it.detail = `redrawing hero ${h.who}: ${h.reason || ""}`.slice(0, 70);
        await drawHero(h.who, S.characters[h.who], (h.seed ?? 11) + 300, photo, h.fix || "", Boolean(photo));
        for (const a of anchorShots().filter((a) => a.who.includes(h.who))) if (!redo.some((r) => normRedo(r)?.scene === a.scene && normRedo(r)?.shot === a.k))
          redo.push({ scene: a.scene, shot: a.k, reason: `hero ${h.who} redrawn: ${h.reason || ""}`, faults: 1 });
      }
      await redraw(redo, it, "4a-anchors.log");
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
      it.detail = "face check"; faceCheck(); it.detail = "character sheets"; await charSheets();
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
      // fix 4 Dec 2026: the checker lists every bad picture (also at the cap); the pipeline keeps the capped ones as unresolved
      const unresolved = [], split = (list) => { const ok = list.map((r) => normRedo(r, "4-image-check.log")).filter(Boolean);
        unresolved.push(...ok.filter((r) => !underCap(r))); return ok.filter(underCap); };
      let prev = "image-review.json", redo = split(forceBeats(readJson(V(prev))));
      // every redraw is checked again (a redraw can fail the same way); up to 2 redraw rounds (MAX_REDRAWS), then whatever is left goes to the reviewer.
      // Each round keeps its file, so a stopped or failed run continues from the round it was in (a redraw newer than the review that
      // asked for it is kept, not drawn again).
      for (let round = 2; redo.length && round <= 3; round++) {
        const file = `image-review-${round}.json`;
        if (!fs.existsSync(V(file))) {
          const asked = fs.statSync(V(prev)).mtimeMs, made = (r) => { const f = shotFile({ scene: r.scene, k: r.shot }); return fs.existsSync(f) && fs.statSync(f).mtimeMs > asked; };
          await redraw(redo.filter((r) => !made(r)), it, "4-image-check.log");
          it.detail = `re-checking ${redo.length} redrawn frame(s), round ${round}`; faceCheck();
          const names = redo.map((r) => `s${r.scene}_${r.shot}`), list = names.join(", ");
          const twice = BT && round >= 2 ? names.filter(keyBeat) : [];   // a key beat already redrawn once: the last redraw is a close-up of the action
          const close = twice.length ? ` Key beat shot(s) ${twice.join(", ")} were redrawn once already: if a key beat is still missing, write a close-up imagePrompt that frames only the action.` : "";
          await agent("visual-artist", `Video folder: ${rel(VD)}. CHECK JOB, re-check only these redrawn frames: ${list}. Write ${file}.${BT}${close}${round === 3 ? " This is the last round: check as strictly as before (give every redo its faults count); nothing is redrawn after it, the best of the 3 tries is kept." : ""}`, "4-image-check.log");
        }
        redo = round < 3 ? split(forceBeats(readJson(V(file)))) : [];
        if (round === 3) unresolved.push(...(readJson(V(file))?.redo || []).map((r) => normRedo(r)).filter(Boolean));
        prev = file;
      }
      if (unresolved.length) fs.writeFileSync(V("image-unresolved.json"), JSON.stringify(unresolved, null, 1));
      pickBestShots(readJson(V(prev)));
      // bars still there after the last redraw (10 Dec 2026, docs/experiments/2026-12-10-fill-bars): cut them off and fill the frame;
      // only for pictures the checker named for bars (the tool alone would also cut flat night skies). Original kept in assets/bar-crops/.
      for (const u of unresolved.filter((r) => /\b(bars?|bands?|borders?|letterbox\w*)\b/i.test(r.reason || ""))) {
        const f = shotFile({ scene: u.scene, k: u.shot }); if (!fs.existsSync(f)) continue;
        it.detail = `cutting bars off s${u.scene}_${u.shot}`;
        const r = spawnSync("python3", [J(ROOT, "tools", "fill_bars.py"), f], { encoding: "utf8" });
        fs.appendFileSync(V("logs", "4-image-check.log"), `fill_bars s${u.scene}_${u.shot}: ${(r.stdout || r.stderr || "").trim()}\n`);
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
    guess: () => Math.max(900, (Math.max(0, Math.ceil(shots().length * MOVE_RATIO) - shots().filter((s) => s.engine === "kinetic" || s.engine === "custom").length) || 8) * 820 + 120),
    run: async (it) => {
      buildTimeline();   // shot lengths come from the voice timing
      const tl = readJson(V("project", "timeline.json")); const all = shots();
      const cfg = readJson(J("config", "models.json")); const loc = readJson(J("config", "models.local.json"), {}) || {};
      const W = { ...cfg.videoWan, ...(loc.videoWan || {}) }; const home = (x) => x.replace("{models}", (loc.models || cfg.models).replace(/^~/, process.env.HOME)).replace(/^~/, process.env.HOME);
      const portrait = B.height > B.width, ww = portrait ? W.width : W.height, wh = portrait ? W.height : W.width;
      // Shorts: every shot moves. Long videos: only shots the storyboard marks "move": true (the key moments).
      // Shorts and long videos: ~75% of shots move (user 29 Nov 2026): "move"/key shots first, then the longest; the rest stay stills with camera moves.
      // P3 (30 Nov 2026): code-drawn shots (custom: map, diagram, comparison; kinetic: number cards) already move and count
      // toward the 75%; Wan picks the rest from the picture shots.
      const coded = all.filter((s) => s.engine === "kinetic" || s.engine === "custom").length;
      const cand = all.map((s, i) => ({ ...s, dur: tl.scenes[i]?.duration || 3 })).filter((s) => s.engine !== "kinetic" && s.engine !== "custom");
      const want = Math.max(0, Math.ceil(all.length * MOVE_RATIO) - coded);
      // v3 fix (1 Dec 2026): a clip that fails both tries (P5) becomes a still, so the next best picture shot is animated in its
      // place (up to 2 refill passes) and the share of moving shots stays at MOVE_RATIO (v3 fell to 68% with 3 failed clips).
      const failed = (s) => fs.existsSync(V("assets", "clips", "raw", `s${s.scene}_${s.k}.failed.mp4`));
      let moving = [];
      for (let pass = 0; pass < 3; pass++) {
      const pick = new Set(cand.filter((s) => !failed(s)).sort((a, b) => (b.move === true || b.key === true) - (a.move === true || a.key === true) || b.dur - a.dur).slice(0, want));
      moving = cand.filter((s) => pick.has(s));
      if (pass) it.detail = `refilling: ${moving.filter((s) => !fs.existsSync(V("assets", "clips", "raw", `s${s.scene}_${s.k}.mp4`))).length} more clip(s) for failed ones`;
      fs.mkdirSync(V("assets", "clips", "raw"), { recursive: true }); fs.mkdirSync(V("assets", "clips", "in"), { recursive: true });
      const jobs = [];
      for (const s of moving) {
        const name = `s${s.scene}_${s.k}`, raw = V("assets", "clips", "raw", `${name}.mp4`);
        if (fs.existsSync(raw) || fs.existsSync(raw.replace(".mp4", ".failed.mp4")) || !fs.existsSync(shotFile(s))) continue;   // .failed = both tries failed the clip check (P5): stays a still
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
        const keep = beasts.map((n) => { const k = kindOf(n); return `the same ${k.species || "animal"} as in the image from the first frame to the last${k.keep ? `: ${k.keep}` : ""}${k.kind === "object" ? "" : `, a real ${k.species || "animal"} body and posture${k.pose ? ` (${k.pose})` : ""}, never standing upright like a person, its colours never change`}`; }).join("; ");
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
        it.est = Math.round(jobs.length * 820 * 1.25) + 120;   // ~1 in 4 clips needs a 2nd try (P5) it.detail = `reading ${jobs.length} motion prompt(s)`;
        fs.writeFileSync(V("assets", "clips", "jobs.json"), JSON.stringify({ model_dir: home(W.model), w: ww, h: wh, jobs }, null, 1));
        const t0 = Date.now(), lp = path.join(LOG, "8a-motion.log"), made = () => jobs.filter((j) => fs.existsSync(j.out) || fs.existsSync(j.out.replace(".mp4", ".failed.mp4"))).length;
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
      if (!jobs.length) break;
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
      // v3 fix (1 Dec 2026): names alone let the animator swap the map and the eye diagram; each file now gets its own brief + words
      const said = (s) => { const L = readJson(V("assets", "lines.json"), {}) || {}; return (L.lines || []).filter((l) => l.scene === s.scene).map((l) => l.text).join(" ").slice(0, 300); };
      await agent("animator", `Video folder: ${rel(VD)}. Build job: write the custom scenes for these shots. Each file draws ONLY its own shot (never swap them); start each file with a comment naming its visualType and cue word:\n${cs.map((s) => `- project/custom/S${s.scene}_${s.k}.tsx = storyboard scene ${s.scene}, shot index ${s.k}: visualType ${s.visualType || "custom"}, cue word "${s.cue || ""}", shows: ${(s.beat || s.imagePrompt || "").slice(0, 260)} | scene words: ${said(s)}`).join("\n")}`, "8b-build3d.log");
    } },
  { id: "timeline", step: 3, label: "Build timeline", est: 5, out: "project/timeline.json", run: () => buildTimeline() },
  { id: "render", step: 3, label: "Render video (Remotion)", est: 150, out: "final.mp4",
    run: async (it) => {
      // Lego look (Lego V5): smooth every shape the set-builder wrote (rounded boxes, round shapes, no flat shading)
      if (!PICS()) await sh(PY, [T("smooth3d.py"), V("project", "custom")], "9-render.log");
      if (!PICS()) saveNewProps();   // objects built for this video (_prop_<name>.tsx) go into the model library for next time
      const render = () => sh("bash", [T("render.sh"), VD], "9-render.log", (l) => { const m = /(\d+)\/(\d+)/.exec(l); if (m) it.frac = m[1] / m[2]; });
      try { await render(); }
      catch (e) {
        // 6 Dec 2026 (deer Lego video): a too-heavy 3D shot makes Remotion time out on its frames, at any concurrency. Find the shots
        // of the timed-out frames, let the animator make them cheaper without changing the look, then render once more.
        const log = fs.readFileSync(path.join(LOG, "9-render.log"), "utf8"), tl = readJson(V("project", "timeline.json")) || {};
        const frames = [...new Set([...log.matchAll(/at frame (\d+)/g)].map((m) => +m[1]))];
        const slow = [...new Set(frames.map((f) => (tl.scenes || []).find((s) => f / tl.fps >= s.start && f / tl.fps < s.start + s.duration)).filter((s) => s?.component).map((s) => s.component))];
        if (PICS() && !slow.length) throw e;
        if (!slow.length) throw e;
        it.detail = `frames too slow in ${slow.join(", ")}: making them cheaper`;
        await agent("animator", `Video folder: ${rel(VD)}. SPEED JOB: the render timed out on frames ${frames.join(", ")} (shots ${slow.join(", ")}). Each of those frames takes far too long to draw. Make these shots and the kit parts they use cheaper WITHOUT changing how they look (follow the SPEED rule in .claude/agents/set-builder.md: one tube instead of ball chains, shared geometry and materials, InstancedMesh for many copies, fewer castShadow). Check with tools/still.sh: each must print a render time under 20 s, and compare each still with the one before your change. Do not re-render the video.`, "9-render.log");
        it.detail = "rendering again"; await render();
      }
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
  // Thumbnail choices (the user, 15 Dec 2026: major improvement 8 moved into the pipeline): tools/upload_kit.py, offline, ~10 s.
  // 3 more thumbnails to choose from (the thumbnail-designer's one stays in use) + hashtags and chapters in youtube.md. Optional.
  { id: "kit", step: 4, label: "Thumbnail choices, hashtags, chapters", est: 15, out: "thumbnails/options.json", optional: true,
    run: () => sh(PY, [T("upload_kit.py"), VD], "11a-upload-kit.log") },
  // Subtitles (user, 6 Dec 2026): subtitles.en.srt from the script words + their times (code, seconds), then the translator agent
  // writes subtitles.hi.srt (same cues and times) and youtube.hi.md (Hindi title, description, tags). All three go into YouTube Studio.
  { id: "subtitles", step: 4, label: "Subtitles (English + Hindi)", est: 90, out: "subtitles.hi.srt",
    run: async () => {
      await sh(PY, [T("subtitles.py"), VD], "11b-subtitles.log");
      await agent("translator", `Video folder: ${rel(VD)}. Write subtitles.hi.srt and youtube.hi.md.`, "11b-subtitles.log");
    } },
  // Hindi audio version (the user, 15 Dec 2026: major improvement 9 moved into the pipeline): cli/dub.mjs -> final.hi.mp4, the same
  // picture with the approved Hindi voice. Only for videos created since then (brief.json hindiAudio; reelix --no-hindi = off).
  // Optional: it can never fail a video. Chatterbox is heavy, so the music server is closed first.
  // Since the Hindi script step (15 Dec 2026) it speaks script.hi.json, timed by scene; no Hindi script = the older line-by-line translation.
  { id: "dub", when: () => B.hindiAudio === true, step: 4, label: "Hindi audio version", est: 400, out: "final.hi.mp4", optional: true,
    run: async () => { await freeMusic(); await sh(process.execPath, [J("cli", "dub.mjs"), VD], "13a-dub-run.log"); } },
  // Clips (the user, 15 Dec 2026): videos only, never Shorts; OFF unless the video was created with clips switched on (brief.json clips = how many; like captions).
  // Runs the on-demand cli/clips.mjs on the finished video; optional, so it can never fail a video. Clips go to clips/<job>/.
  { id: "clips", when: () => B.format === "video" && Number(B.clips) > 0, step: 4, label: "Cut clips from the video", est: 150, out: "clips-done.json", optional: true,
    run: async () => {
      const C = readJson(J("config", "clips.json")), sec = readJson(V("project", "timeline.json"))?.durationSec || 0;
      const max = sec >= C.minSourceSec ? Math.min(C.maxClips, Math.floor(sec / C.secPerClip)) : 0, n = Math.min(Number(B.clips), max);
      if (!n) throw new Error(`this video is ${Math.round(sec)} s long: too short to cut clips from (needs ${C.minSourceSec} s)`);
      await sh(process.execPath, [J("cli", "clips.mjs"), "cut", "--video", path.basename(VD), "--count", String(n)], "14-clips.log");
      fs.writeFileSync(V("clips-done.json"), JSON.stringify({ asked: Number(B.clips), cut: n, at: new Date().toISOString() }));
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

/** Scene timing comes from the voice: a scene starts with its first line; each shot starts on its cue word (even split if missing). */
function buildTimeline() {
  const L = readJson(V("assets", "lines.json")), S = sb(), cap = readJson(V("assets", "captions.json"), []);
  const total = L.durationSec + 1.2;
  const starts = S.scenes.map((sc, i) => { const ls = L.lines.filter((l) => l.scene === sc.id); return i === 0 ? 0 : ls.length ? ls[0].start - 0.15 : null; });
  for (let i = 1; i < starts.length; i++) if (starts[i] == null) starts[i] = starts[i - 1] + 2;
  const scenes = [];
  S.scenes.forEach((sc, i) => {
    const a = starts[i], b = i + 1 < starts.length ? starts[i + 1] : total, d = (b - a) / sc.shots.length;
    // v3 fix (1 Dec 2026): each shot starts on its storyboard "cue" word (captions.json word times), not an even split, so a
    // picture never shows 1-3 s before its words. Falls back to the even split when a cue is missing or out of order.
    const norm = (w) => String(w || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const words = (cap || []).filter((w) => w.start >= a - 0.05 && w.start < b);
    let at = [a], wi = 0;
    for (let k = 1; k < sc.shots.length && at; k++) {
      const c = norm(String(sc.shots[k].cue || "").split(/\s+/)[0]); let j = c ? words.findIndex((w, x) => x >= wi && norm(w.text) === c) : -1;
      const t = j >= 0 ? words[j].start - 0.1 : -1;
      if (t - at[k - 1] < 0.6 || b - t < 0.6) at = null; else { at.push(t); wi = j + 1; }
    }
    const st = (k) => (at ? at[k] : a + k * d), du = (k) => (at ? (k + 1 < at.length ? at[k + 1] : b) - at[k] : d);
    sc.shots.forEach((sh, k) => {
      const fg = `images/s${sc.id}_${k}_fg.png`, eng = sh.engine || "image";
      const custom = eng === "custom" && fs.existsSync(V("project", "custom", `S${sc.id}_${k}.tsx`));
      const engine = !PICS() ? (eng === "kinetic" ? "kinetic" : "custom")
        : WAN() && eng !== "kinetic" && eng !== "custom" && fs.existsSync(V("assets", "clips", `s${sc.id}_${k}.mp4`)) ? "clip"
        : eng === "parallax" ? (fs.existsSync(V("assets", fg)) ? "parallax" : "image") : eng === "custom" ? (custom ? "custom" : "image") : eng;
      scenes.push({ image: PICS() ? `images/s${sc.id}_${k}.png` : "", start: +st(k).toFixed(3), duration: +du(k).toFixed(3), motion: sh.motion || "zoom-in", engine,
        ...(engine === "parallax" ? { fg } : {}), ...(engine === "kinetic" ? { text: sh.text || sc.label || "", sub: sh.sub || "" } : {}),
        ...(engine === "custom" ? { component: `S${sc.id}_${k}`, ...(sh.speed != null && speedPlan(sh).some((x) => x[1] !== 1) ? { speed: speedPlan(sh) } : {}) } : {}), ...(engine === "clip" ? { clip: `clips/s${sc.id}_${k}.mp4` } : {}), ...(k === 0 && sc.label ? { label: sc.label } : {}), ...(sh.label ? { note: sh.label } : {}) });
    });
  });
  // busy code-drawn shots (5 Dec 2026, lyrebird: four bird-sound cards were on screen for 1.6 s, too fast to read): a custom or
  // kinetic shot gets at least MIN_BUSY seconds, borrowed from the next shot, then the one before (each keeps at least MIN_KEEP).
  const MIN_BUSY = 3, MIN_KEEP = 1.5;
  scenes.forEach((c, i) => {
    if (c.engine !== "custom" && c.engine !== "kinetic") return;
    const n = scenes[i + 1], p = scenes[i - 1];
    let need = MIN_BUSY - c.duration;
    if (need > 0 && n) { const t = Math.min(need, Math.max(0, n.duration - MIN_KEEP)); n.start = +(n.start + t).toFixed(3); n.duration = +(n.duration - t).toFixed(3); c.duration = +(c.duration + t).toFixed(3); need -= t; }
    if (need > 0 && p) { const t = Math.min(need, Math.max(0, p.duration - MIN_KEEP)); p.duration = +(p.duration - t).toFixed(3); c.start = +(c.start - t).toFixed(3); c.duration = +(c.duration + t).toFixed(3); }
  });
  const lib = readJson(J("library", "sfx", "index.json"), []); fs.mkdirSync(V("assets", "sfx"), { recursive: true });
  const sfx = (readJson(V("assets", "sfx.json"), []) || []).map((x) => { const e = lib.find((l) => l.id === x.id); if (!e) return null;
    fs.mkdirSync(path.dirname(V("assets", e.file)), { recursive: true }); fs.copyFileSync(J("library", e.file), V("assets", e.file)); return { file: e.file, start: Math.max(0, +x.start), volume: x.volume ?? 0.4 }; }).filter(Boolean);
  // top-band tags only on the hook and special moments (cli/tags.mjs; the user, 22 Nov 2026: not on most of the video)
  const tagged = sparseTags(scenes, S.scenes.flatMap((sc) => sc.shots), B.format === "video");
  scenes.splice(0, scenes.length, ...tagged);
  const tl = { font: S.font || "Montserrat", sfx, lines: (L.lines || []).map((l) => ({ speaker: l.speaker, start: l.start, end: l.end })), width: B.width, height: B.height, fps: B.fps, title: B.title, accent: S.accent || "#FFB703", scenes, voice: "voice.wav",
    music: fs.existsSync(V("assets", "music.wav")) ? "music.wav" : null, musicVolume: 0.18, musicDuck: true, captions: cap, showCaptions: B.captions === true, durationSec: +total.toFixed(2) };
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
// database: this run, each step as it starts and ends, and the video's files copied in after every step
RUN = dbDo((d) => { d.syncVideo(VID); return d.runStart(VID, process.env.REELIX_ASK_PHOTOS === "1" ? "app" : "terminal"); });
const dbStep = (it, from) => dbDo((d) => { if (RUN == null) return; if (from == null) return d.stepStart(RUN, it.id, it.label); d.stepEnd(RUN, it.id, it.label, it.state, (Date.now() - from) / 1000, it.detail); d.syncVideo(VID); });
const runBg = async (it) => {
  it.state = "running"; it.t0 = Date.now(); tick(true); const from = Date.now(); dbStep(it);
  try { await it.run(it); it.state = "done"; it.frac = 1; }
  catch (e) { it.state = "skipped"; note = pc.yellow(`${it.label} skipped: ${e.message}`); }   // music and sfx are optional
  dbStep(it, from); tick(true);
};
for (const it of items) {
  // PAR: the 3D build wrote an early timeline (shot times) before music.wav and sfx.json existed: wait for them, then write it again
  if (PAR && it.id === "timeline" && background.length) { await Promise.all(background); background.length = 0; buildTimeline(); }
  if (it.out && fs.existsSync(V(it.out))) { it.state = "done"; continue; }
  if (it.when && !it.when()) { it.state = "skipped"; continue; }
  if (it.id === "music" && B.music === false) { it.state = "skipped"; continue; }   // music switched off (brief.json "music": false; reelix --no-music; FE-Reelix Music Off)
  if (PAR && (it.id === "sfx" || (it.id === "music" && roomForMusic()))) { background.push(runBg(it)); continue; }
  if (PAR && it.id === "music") note = pc.yellow(`only ${freeGB()?.toFixed(1)} GB RAM free: music runs first, before the 3D build`);
  it.state = "running"; it.t0 = Date.now(); tick(true); const from = Date.now(); dbStep(it);
  try { await it.run(it); it.state = "done"; it.frac = 1; }
  catch (e) {
    if (it.optional) { it.state = "skipped"; note = pc.yellow(`${it.label} skipped: ${e.message}`); }
    else { it.state = "failed"; note = pc.red(`${it.label} failed: ${e.message}`); dbStep(it, from); dbDo((d) => { d.runEnd(RUN, "failed", (Date.now() - t0) / 1000, e.message); d.importUsage(VID, t0 - 60000); }); tick(true); clearInterval(timer); console.log(process.stdout.isTTY ? "\n  Fix it and run the same command again: finished steps are kept.\n" : `\n  ${note}\n  Fix it and run the same command again: finished steps are kept.\n`); process.exit(1); }
  }
  dbStep(it, from); tick(true);
}
clearInterval(timer); tick(true);
const CC = WAN() ? clipCount() : null;
// CC-BY / CC-BY-SA reference photos (P1): credit them in the upload text once
try {
  const credits = fs.readdirSync(V("characters")).filter((f) => f.endsWith("-photo.json")).flatMap((f) => (readJson(V("characters", f))?.photos || []).map((p) => `${p.credit} ${p.source}`));
  const yt = V("youtube.md");
  if (credits.length && fs.existsSync(yt) && !fs.readFileSync(yt, "utf8").includes("Reference photos")) fs.appendFileSync(yt, `\n\nReference photos (iNaturalist): ${credits.join("; ")}\n`);
} catch { /* no characters folder */ }
// database: the run is over; read Claude's usage of this run from its session logs, copy the last files in
const CACHE = dbDo((d) => { d.runEnd(RUN, "done", (Date.now() - t0) / 1000); d.importUsage(VID, t0 - 60000); d.syncVideo(VID); return d.cacheStats(VID, new Date(t0).toISOString()); }, {}) || {};
const BC = readJson(V("assets", "beat-check.json"), null);   // story beats (picture check), when the storyboard had any
console.log(`\n  ${pc.green("✔ Done")} in ${fmtDur((Date.now() - t0) / 1000)}\n  ${pc.bold("Video:")}     ${rel(V("final.mp4"))}\n${BC?.key ? `  ${pc.bold("Key beats:")} ${BC.shown} of ${BC.key} shown in the pictures\n` : ""}${CC?.made ? `  ${pc.bold("Wan clips:")} ${CC.kept} of ${CC.made} kept\n` : ""}  ${pc.bold("Thumbnail:")} ${rel(V("thumbnail.png"))}\n  ${pc.bold("Upload text:")} ${rel(V("youtube.md"))}\n`);
if (CACHE.voice?.hits || CACHE.agent?.hits) console.log(`  ${pc.bold("From cache:")} ${[CACHE.voice?.hits ? `${CACHE.voice.hits} voice line(s)` : "", CACHE.agent?.hits ? `${CACHE.agent.hits} agent run(s)` : ""].filter(Boolean).join(", ")}\n`);
