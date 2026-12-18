// A spoken second-language version of a finished video (major improvement 9, 15 Dec 2026).
//   node cli/dub.mjs <video-name-or-folder> [--lang hi]
// Since 15 Dec 2026: a video with script.hi.json (the pipeline's Hindi script step) is spoken from THAT script, timed by scene.
// Without it (older videos): 1. the translator agent writes <video>/dub/<lang>/lines.json (one spoken line per original line), 2. tools/dub.py speaks them with
// the approved voice in the original time slots and mixes voice + music + sound effects under the SAME picture -> <video>/final.<lang>.mp4.
// Nothing is rendered again and nothing of the original video is changed. Kokoro is a heavy model: do not run this next to a video.
import fs from "node:fs"; import path from "node:path";
import { ROOT, J, readJson, findVideo, fmtDur } from "./common.mjs";
import { runAgent, sh } from "./agent-run.mjs";

const a = process.argv.slice(2); const lang = a.includes("--lang") ? a[a.indexOf("--lang") + 1] : "hi";
const name = a.find((x, i) => !x.startsWith("--") && a[i - 1] !== "--lang");
const fail = (m) => { console.log(`  ${m}`); process.exit(1); };
if (!name) fail("usage: node cli/dub.mjs <video> [--lang hi]");
const VOICES = readJson(J("config", "voices.json"), {}).dub || {};
if (!VOICES[lang]) fail(`No dub voices for "${lang}" (config/voices.json dub has: ${Object.keys(VOICES).filter((k) => !k.startsWith("_")).join(", ")}).`);
const vd = [name, J("videos", name)].find((d) => fs.existsSync(path.join(d, "brief.json"))) || findVideo(name); // a folder, a full id, or a name
if (!vd) fail(`No video called "${name}".`);
const V = (...p) => path.join(path.resolve(vd), ...p), rel = path.relative(ROOT, path.resolve(vd));
if (!fs.existsSync(V("final.mp4")) || !fs.existsSync(V("assets", "lines.json"))) fail("This video is not finished yet (final.mp4 and assets/lines.json are needed).");
const TL = readJson(V("project", "timeline.json"), {});
const t0 = Date.now(); const say = (step, pct) => console.log(`  ${step}  ${pct}%`);
fs.mkdirSync(V("dub", lang), { recursive: true }); fs.mkdirSync(V("logs"), { recursive: true });
const log = V("logs", `13-dub-${lang}.log`);
try {
  if (TL.showCaptions) console.log("  Note: this video has English captions drawn on the picture; they stay in the dubbed version.");
  const L = readJson(V("assets", "lines.json")).lines || [], n = L.length, C = VOICES[lang];
  // budget.json: how long each line may be. The slot runs to the start of the next line; the voice is played at C.pace.
  const budget = L.map((l, k) => { const slot = (k + 1 < n ? L[k + 1].start - 0.1 : TL.durationSec - 0.25) - l.start; const sec = +Math.min(slot, l.end - l.start + 0.6).toFixed(2);   // the line's own length + a little of the pause after it
    const max = Math.max(3, Math.floor(sec * C.wordsPerSec)); return { i: l.i, english: l.text, seconds: sec, minWords: Math.max(2, Math.floor(max * 0.8)), maxWords: max }; });
  fs.writeFileSync(V("dub", lang, "budget.json"), JSON.stringify({ about: "Write each line with minWords to maxWords Hindi words: fewer sounds clipped and leaves a silence, more does not fit", lines: budget }, null, 1));
  const voice = (round, extra = []) => sh("python3", [J("tools", "dub.py"), vd, lang, ...extra], log, (l) => { const m = /^(?:line|spoken) (\d+)\/(\d+)/.exec(l); if (m && (!extra.length || l.startsWith("spoken"))) say(`Speaking line ${m[1]} of ${m[2]}${round ? ` (after shortening, round ${round})` : ""}`, Math.min(98, 20 + round * 25 + Math.round((m[1] / m[2]) * (round ? 20 : 45)))); });
  // The Hindi script way (the user, 15 Dec 2026; optimizations/2026-12-15-hindi-script): when the video has script.hi.json (written by
  // the pipeline's Hindi script step from the meaning, with its own emotions), speak THAT, timed by scene. A scene that runs past its
  // picture goes back to the hindi-script-writer to be said shorter. If the script does not match the video, the older way below runs.
  let scripted = false;
  const HS = lang === "hi" ? readJson(V("script.hi.json")) : null;
  if (HS?.lines?.length) {
    try {
      say(`Speaking the Hindi script (${HS.lines.length} lines)`, 20);
      await voice(0, ["--script"]);
      for (let round = 1; round <= (C.fixRounds || 0); round++) {
        const R = readJson(V("dub", lang, "dub.json"), {}); const long = (R.scenes || []).filter((x) => (R.tooLongScenes || []).includes(x.scene));
        if (!long.length) break;
        say(`Shortening ${long.length} scene${long.length > 1 ? "s" : ""} that ran long (Hindi script writer)`, 20 + round * 25);
        const now = readJson(V("script.hi.json")).lines;
        fs.writeFileSync(V("dub", lang, "too-long.json"), JSON.stringify({ scenes: long.map((x) => ({ scene: x.scene, wordsNow: x.words, maxWords: x.fitWords, tooLongBySeconds: x.over,
          lines: now.filter((l) => l.scene === x.scene).map((l) => l.text), english: L.filter((l) => l.scene === x.scene).map((l) => l.text) })) }, null, 1));
        await runAgent("hindi-script-writer", `Video folder: ${rel}. Hindi script fit job: the scenes in ${rel}/dub/${lang}/too-long.json ran too long when spoken. Rewrite ONLY the lines of those scenes in ${rel}/script.hi.json, each scene within its maxWords.`, log);
        await voice(round, ["--script"]);
      }
      // Fill the quiet holes (17 Dec 2026; optimizations/2026-12-17-hindi-script-suspense): the script is written before the voice exists, so a
      // line can end well before the next one may start. Now the real times are known: the writer adds a few words to the line before each
      // hole (never more than fit in it). One round; if it made anything worse the script from before is put back.
      const R0 = readJson(V("dub", lang, "dub.json"), {}), holes = (R0.quietHoles || []), F = C.script || {};
      const quiet = (R) => (R.quietHoles || []).reduce((t, h) => t + h.seconds, 0);
      if (holes.length && F.fillHoles !== false) {
        say(`Filling ${holes.length} quiet hole${holes.length > 1 ? "s" : ""} (Hindi script writer)`, 80);
        const before = fs.readFileSync(V("script.hi.json"), "utf8"), now = JSON.parse(before).lines;
        fs.writeFileSync(V("dub", lang, "holes.json"), JSON.stringify({ holes: holes.map((h) => ({ line: h.afterLine, scene: now[h.afterLine]?.scene, text: now[h.afterLine]?.text, quietSecondsAfterIt: h.seconds,
          addWords: [2, Math.max(2, Math.round((h.seconds - 0.3) * (F.fillWordsPerSec || 2.7)))], nextLine: now[h.afterLine + 1]?.text })) }, null, 1));
        try {
          await runAgent("hindi-script-writer", `Video folder: ${rel}. Hindi script fill job: the lines in ${rel}/dub/${lang}/holes.json are followed by a quiet hole. Make ONLY those lines of ${rel}/script.hi.json longer, each by its addWords.`, log);
          await voice(3, ["--script"]);
          const R1 = readJson(V("dub", lang, "dub.json"), {});
          if ((R1.tooLongScenes || []).length || quiet(R1) >= quiet(R0) || readJson(V("script.hi.json"))?.lines?.length !== now.length) throw new Error("the fill did not help");
          console.log(`  Quiet holes: ${holes.length} before (${quiet(R0).toFixed(1)} s), ${(R1.quietHoles || []).length} now (${quiet(R1).toFixed(1)} s)`);
        } catch (e) { console.log(`  Filling the quiet holes was undone (${e.message}).`); fs.writeFileSync(V("script.hi.json"), before); await voice(3, ["--script"]); }
      }
      scripted = true;
    } catch (e) { console.log(`  The Hindi script could not be used (${e.message}): translating line by line instead.`); }
  }
  if (!scripted) {
  const have = readJson(V("dub", lang, "lines.json"));
  if (have?.lines?.length === n) say("Translation is already there", 20);
  else { say(`Translating ${n} lines (translator agent)`, 2);
    await runAgent("translator", `Video folder: ${rel}. Dub job: write ${rel}/dub/${lang}/lines.json (the spoken ${C.label} lines, one per line of assets/lines.json). The word budget of every line is in ${rel}/dub/${lang}/budget.json.`, log);
    if (readJson(V("dub", lang, "lines.json"))?.lines?.length !== n) throw new Error(`The translator did not write ${n} lines (see ${path.relative(ROOT, log)}).`); }
  say(`Speaking ${n} lines in ${C.label}`, 20);
  await voice(0);
  // lines still too long for their slot go back to the translator to be SAID shorter (never played faster than the approved pace allows)
  for (let round = 1; round <= (C.fixRounds || 0); round++) {
    const R = readJson(V("dub", lang, "dub.json"), {}); const long = (R.lines || []).filter((x) => (R.tooLong || []).includes(x.i));
    if (!long.length) break;
    say(`Shortening ${long.length} line${long.length > 1 ? "s" : ""} that ran long (translator agent)`, 20 + round * 25);
    fs.writeFileSync(V("dub", lang, "too-long.json"), JSON.stringify({ lines: long.map((x) => ({ i: x.i, hindiNow: x.text, wordsNow: x.words, tooLongBySeconds: x.over, maxWords: Math.max(2, x.fitWords - 1), english: L.find((l) => l.i === x.i)?.text })) }, null, 1));
    await runAgent("translator", `Video folder: ${rel}. Dub fix job: the lines in ${rel}/dub/${lang}/too-long.json ran too long when spoken. Rewrite ONLY those lines in ${rel}/dub/${lang}/lines.json, each within its maxWords.`, log);
    await voice(round);
  }
  }
  const R = readJson(V("dub", lang, "dub.json"), {});
  console.log(`  Done in ${fmtDur((Date.now() - t0) / 1000)}  100%`);
  const nl = (R.lines || []).length;
  console.log(`  ${C.label} version: ${rel}/final.${lang}.mp4 (${scripted ? "from the Hindi script" : "line-by-line translation"}; ${nl - R.fasterLines} of ${nl} lines at the approved pace, ${R.fasterLines} a little faster, ${R.overLines} still too long)`);
} catch (e) { fail(e.message); }
