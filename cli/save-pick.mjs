// node cli/save-pick.mjs <idea-name>
// Remembers a saved idea as picked, for idea-scout (.claude/agent-memory/idea-scout/picks.md), the same line the terminal pick
// (reelix viral-ideas / list-ideas) writes. FE-Reelix runs this when a video is started from an idea card (roadmap #29).
import fs from "node:fs"; import path from "node:path";
import { J, readJson } from "./common.mjs";
import { savePick } from "./ideas-common.mjs";

const name = process.argv[2] || "";
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) { console.error("usage: node cli/save-pick.mjs <idea-name>"); process.exit(1); }
const D = J("ideas");
const files = fs.existsSync(D) ? fs.readdirSync(D).filter((f) => f.endsWith(".json") && !f.endsWith(".evidence.json"))
  .map((f) => ({ f, t: fs.statSync(path.join(D, f)).mtimeMs })).sort((x, y) => y.t - x.t) : [];   // newest list first
for (const { f } of files) {
  const R = readJson(path.join(D, f));
  const d = (R?.ideas || []).find((x) => x?.name === name);
  if (!d) continue;
  savePick(d, R.topic && !/^none/i.test(R.topic) ? R.topic : "channel niche");
  console.log(`Saved pick: ${d.title}`);
  process.exit(0);
}
console.error(`No saved idea named ${name}`);
process.exit(1);
