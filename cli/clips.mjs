// Cut short vertical clips from a video (major improvement 10, 15 Dec 2026). The source is one of our own videos or a YouTube link.
//   node cli/clips.mjs check (--video <video-id> | --url <youtube-link>)             -> one JSON line: title, length, how many clips it can give
//   node cli/clips.mjs cut   (--video <video-id> | --url <youtube-link>) --count N [--frame fill|fit]
// cut: 1. the source (our final.mp4, or yt-dlp downloads the link), 2. the words with times (our assets/lines.json, or whisper listens),
// 3. the clipper agent picks N moments (clips/<job>/picks.json), 4. FFmpeg cuts each as 1080x1920 with a .srt and a poster.
// Everything goes to clips/<job>/ (job.json lists the clips). The count is checked first: a number the video cannot give starts nothing.
// Other people's videos: cutting is for study or with the owner's permission; uploading them as your own is reused content.
import fs from "node:fs"; import path from "node:path";
import { ROOT, J, slug, today, readJson, fmtDur } from "./common.mjs";
import { runAgent, sh } from "./agent-run.mjs";

const CFG = readJson(J("config", "clips.json")); const MODELS = readJson(J("config", "models.json"));
const a = process.argv.slice(2); const mode = a[0]; const get = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
const die = (m) => { if (mode === "check") console.log(JSON.stringify({ ok: false, message: m })); else console.log(`  ${m}`); process.exit(1); };
const home = (p) => p.replace(/^~/, process.env.HOME);

/** The 11-letter video id of a YouTube link (watch, youtu.be, shorts, live, embed), or null. Only the id is ever used. */
export const youtubeId = (url) => { const m = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$/.exec(String(url || "").trim()); return m ? m[1] : null; };
/** How many clips a video of this length can give (0 = too short). */
export const maxClips = (sec) => (sec >= CFG.minSourceSec ? Math.min(CFG.maxClips, Math.floor(sec / CFG.secPerClip)) : 0);
const probe = async (file) => { const o = JSON.parse(await sh("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", file])); return { durationSec: Number(o.format.duration), width: o.streams[0].width, height: o.streams[0].height }; };

async function source() {
  const vid = get("--video"), url = get("--url");
  if (vid) {
    const dir = J("videos", path.basename(vid)); const B = readJson(path.join(dir, "brief.json"));
    if (!B || !fs.existsSync(path.join(dir, "final.mp4"))) die(`"${vid}" is not a finished video in videos/.`);
    if (fs.existsSync(path.join(dir, "deleted.json"))) die("This video was deleted.");
    if (B.format === "short") die("Clips are cut from videos only: this is a Short.");   // the user, 15 Dec 2026
    const title = ((fs.readFileSync(path.join(dir, "youtube.md"), "utf8").match(/^#\s*Title\s*\n+(.+)/im) || [])[1] || B.about || vid).replace(/\s*\(\d+ chars?\)\s*$/, "");
    return { type: "local", videoId: path.basename(vid), title, file: path.join(dir, "final.mp4"), dir, ...(await probe(path.join(dir, "final.mp4"))) };
  }
  const id = youtubeId(url); if (!id) die("That is not a YouTube video link (use a watch, youtu.be or Shorts link).");
  let info; try { info = JSON.parse(await sh("yt-dlp", ["--dump-single-json", "--no-playlist", "--no-warnings", `https://www.youtube.com/watch?v=${id}`])); } catch (e) { die(`YouTube did not give this video: ${e.message.slice(0, 200)}`); }
  if (info.is_live) die("This is a live stream that is still running.");
  return { type: "youtube", youtubeId: id, url: `https://www.youtube.com/watch?v=${id}`, title: info.title, channel: info.channel || info.uploader || "", durationSec: Number(info.duration || 0), width: info.width, height: info.height };
}
const verdict = (S) => { const max = maxClips(S.durationSec);
  if (S.type === "youtube" && S.durationSec > CFG.maxSourceMin * 60) return { ok: false, max: 0, message: `This video is ${fmtDur(S.durationSec)} long. Links up to ${CFG.maxSourceMin} minutes can be cut.` };
  return max ? { ok: true, max, message: `${fmtDur(S.durationSec)} long: it can give 1 to ${max} clip${max > 1 ? "s" : ""}.` } : { ok: false, max: 0, message: `This video is ${fmtDur(S.durationSec)} long. A video needs at least ${CFG.minSourceSec} seconds to be cut into clips.` }; };

if (mode === "check") { const S = await source(); const { file, dir, ...pub } = S; console.log(JSON.stringify({ ...pub, ...verdict(S) })); process.exit(0); }
if (mode !== "cut") die("usage: node cli/clips.mjs check|cut (--video <id> | --url <link>) [--count N] [--frame fill|fit]");

const N = Number(get("--count")), frame = get("--frame") || "fill";
if (!CFG.frames[frame]) die(`--frame must be ${Object.keys(CFG.frames).join(" or ")}.`);
const S = await source(); const ok = verdict(S);
if (!ok.ok) die(ok.message);
if (!Number.isInteger(N) || N < 1 || N > ok.max) die(`${N || "That"} is not a number of clips this video can give. It is ${ok.message}`);

const base = `${today()}-${slug(S.title).slice(0, 48).replace(/-+$/, "") || S.youtubeId}`; let job = base, k = 2;
while (fs.existsSync(J("clips", job))) job = `${base}-${k++}`;
const JD = J("clips", job), P = (...p) => path.join(JD, ...p), rel = path.relative(ROOT, JD); fs.mkdirSync(JD, { recursive: true });
const log = P("clips.log"), t0 = Date.now();
const { file: _f, dir: _d, ...src } = S;
const JOB = { id: job, state: "running", startedAt: new Date().toISOString(), source: src, asked: N, frame, clips: [] };
const save = () => fs.writeFileSync(P("job.json"), JSON.stringify(JOB, null, 1));
const say = (step, pct) => { JOB.step = step; JOB.pct = pct; save(); console.log(`  ${step}  ${pct}%`); };
const stamp = (t) => { const ms = Math.round(t * 1000); const p2 = (n, w = 2) => String(n).padStart(w, "0"); return `${p2(Math.floor(ms / 3600000))}:${p2(Math.floor(ms / 60000) % 60)}:${p2(Math.floor(ms / 1000) % 60)},${p2(ms % 1000, 3)}`; };
console.log(`  Clips job: ${rel}`);
try {
  /* 1. the source file */
  let file = S.file;
  if (S.type === "youtube") {
    say("Downloading the video from YouTube", 3); file = P("source.mp4");
    await sh("yt-dlp", ["--no-playlist", "--no-warnings", "-f", "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4]/b[height<=1080]/b", "--merge-output-format", "mp4", "-o", file, S.url], log);
    if (!fs.existsSync(file)) throw new Error("The download did not give a video file.");
    Object.assign(JOB.source, await probe(file)); save();
  }
  /* 2. the words with times */
  let segments;
  if (S.type === "local") {
    const L = readJson(path.join(S.dir, "assets", "lines.json"))?.lines || [];
    // one segment per sentence, timed by share of letters inside its line (lines are short, so this is close enough to cut on)
    segments = L.flatMap((l) => { const parts = l.text.match(/[^.!?…]+[.!?…]+["')\]]*|\S[^.!?…]*$/g)?.map((s) => s.trim()).filter(Boolean) || [l.text]; const tot = parts.reduce((s, x) => s + x.length, 0); let t = l.start;
      return parts.map((text) => { const d = (l.end - l.start) * text.length / tot; const seg = { start: +t.toFixed(2), end: +(t + d).toFixed(2), text }; t += d; return seg; }); });
    if (!segments.length) throw new Error("This video has no spoken lines (assets/lines.json).");
  } else {
    say("Listening to the video (whisper)", 15);
    await sh("ffmpeg", ["-y", "-v", "error", "-i", file, "-vn", "-ar", "16000", "-ac", "1", P("audio16.wav")], log);
    await sh(MODELS.captions.bin, ["-m", home(MODELS.captions.model), "-f", P("audio16.wav"), "-l", "auto", "-ojf", "-of", P("whisper")], log,
      (l) => { const m = /-->\s*(\d+):(\d+):(\d+)/.exec(l); if (m) say("Listening to the video (whisper)", 15 + Math.round(Math.min(1, (m[1] * 3600 + m[2] * 60 + +m[3]) / S.durationSec) * 30)); });
    const W = readJson(P("whisper.json")); fs.rmSync(P("audio16.wav"), { force: true });
    segments = (W?.transcription || []).map((s) => ({ start: s.offsets.from / 1000, end: s.offsets.to / 1000, text: s.text.trim() })).filter((s) => /\p{L}/u.test(s.text) && s.end > s.start);
    JOB.source.language = W?.result?.language || "";
    if (segments.length < 4) throw new Error("Almost no speech was heard in this video, so there is nothing to pick clips from.");
  }
  segments.forEach((s, i) => { s.n = i + 1; });
  fs.writeFileSync(P("transcript.json"), JSON.stringify({ title: S.title, durationSec: JOB.source.durationSec, segments }, null, 1));
  /* 3. the clipper agent picks the moments */
  say(`Picking the ${N} best moment${N > 1 ? "s" : ""} (clipper agent)`, 50);
  const [lo, hi] = CFG.clipSec;
  await runAgent("clipper", `Clips job folder: ${rel}. N = ${N}. A clip is ${lo} to ${hi} seconds long. Read ${rel}/transcript.json and write ${rel}/picks.json.`, log);
  const picks = readJson(P("picks.json"))?.clips || [];
  // keep only picks that are real: whole segments, inside the length range (2 s of slack), no overlap with a better one
  const good = [];
  for (const c of picks) { const A = segments[c.from - 1], B = segments[c.to - 1]; if (!A || !B || c.to < c.from) continue;
    // a little air before and after, but never into the sentence before or after
    const start = Math.max(0, A.start - 0.15, segments[c.from - 2]?.end ?? 0), end = Math.min(JOB.source.durationSec, B.end + 0.25, segments[c.to]?.start ?? Infinity);
    if (end - start < lo - 2 || end - start > hi + 2 || good.some((g) => c.from <= g.to && c.to >= g.from)) continue;
    good.push({ ...c, start: +start.toFixed(2), end: +end.toFixed(2) }); if (good.length === N) break; }
  if (!good.length) throw new Error(`The clipper picked no usable moment (see ${rel}/picks.json).`);
  /* 4. cut */
  const wide = JOB.source.width / JOB.source.height > 0.6;   // anything wider than 9:16 has to be reframed
  const vf = !wide ? "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920"
    : frame === "fill" ? "crop=ih*9/16:ih,scale=1080:1920:flags=lanczos"
    : "split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=24:6,eq=brightness=-0.08[bg];[b]scale=1080:-2:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2";
  for (const [i, c] of good.entries()) {
    const n = i + 1, len = c.end - c.start; say(`Cutting clip ${n} of ${good.length}`, 60 + Math.round((i / good.length) * 38));
    await sh("ffmpeg", ["-y", "-v", "error", "-ss", String(c.start), "-t", String(len), "-i", file, "-filter_complex", `[0:v]${vf},fps=30,format=yuv420p[v];[0:a]afade=t=in:d=0.12,afade=t=out:st=${(len - 0.2).toFixed(2)}:d=0.2[a]`,
      "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", P(`clip-${n}.mp4`)], log);
    await sh("ffmpeg", ["-y", "-v", "error", "-ss", String(Math.min(1, len / 2)), "-i", P(`clip-${n}.mp4`), "-frames:v", "1", "-q:v", "3", P(`clip-${n}.jpg`)], log);
    const cues = segments.filter((s) => s.n >= c.from && s.n <= c.to);
    fs.writeFileSync(P(`clip-${n}.srt`), cues.map((s, j) => `${j + 1}\n${stamp(Math.max(0, s.start - c.start))} --> ${stamp(Math.min(len, s.end - c.start))}\n${s.text}\n`).join("\n"));
    JOB.clips.push({ n, file: `clip-${n}.mp4`, poster: `clip-${n}.jpg`, subtitles: `clip-${n}.srt`, start: c.start, end: c.end, seconds: +len.toFixed(1), title: c.title || `Clip ${n}`, hook: c.hook || "", why: c.why || "", score: c.score ?? null,
      description: c.description || "", tags: c.tags || "", text: cues.map((s) => s.text).join(" ") }); save();
  }
  if (S.type === "youtube") fs.rmSync(P("source.mp4"), { force: true });   // the clips are kept, the big download is not
  JOB.state = "finished"; JOB.finishedAt = new Date().toISOString(); JOB.seconds = Math.round((Date.now() - t0) / 1000);
  if (good.length < N) JOB.note = `Asked for ${N}, cut ${good.length}: the other pick${N - good.length > 1 ? "s were" : " was"} not a clean stand-alone moment.`;
  JOB.step = "Done"; JOB.pct = 100; save();
  console.log(`  Done in ${fmtDur(JOB.seconds)}  100%`); console.log(`  ${good.length} clip(s): ${rel}/`);
} catch (e) { JOB.state = "failed"; JOB.message = e.message; save(); console.log(`  ${e.message}`); process.exit(1); }
