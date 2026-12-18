// One Claude agent run for the small command-line jobs (dub, clips): the agent's models in order, the next one on a usage limit.
// The video pipeline has its own, bigger version (waits for limits, network retries); this one fails with a clear message instead.
import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process";
import { ROOT, findClaude, agentModels, LIMIT_RE } from "./common.mjs";

export const sh = (cmd, args, logFile, onLine) => new Promise((res, rej) => {
  const log = logFile ? fs.createWriteStream(logFile, { flags: "a" }) : null; let out = "";
  const c = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, PYTHONUNBUFFERED: "1", PATH: [process.env.PATH, "/opt/homebrew/bin", "/usr/local/bin"].join(path.delimiter) } });
  const feed = (d) => { log?.write(d); out += d; String(d).split("\n").filter(Boolean).forEach((l) => onLine && onLine(l)); };
  c.stdout.on("data", feed); c.stderr.on("data", feed);
  c.on("error", (e) => rej(new Error(`${path.basename(cmd)} could not start: ${e.message}`)));
  c.on("close", (code) => { log?.end(); code === 0 ? res(out) : rej(new Error(`${path.basename(cmd)} failed: ${out.trim().split("\n").slice(-2).join(" ").slice(0, 300) || `exit ${code}`}`)); });
});

export async function runAgent(agent, task, logFile) {
  const claude = findClaude(); if (!claude) throw new Error("Claude Code not found: install it or open the Claude desktop app once.");
  // The limit text is looked for in the error message too: the log file may not be fully written yet when it is read (17 Dec 2026).
  for (const m of agentModels(agent)) {
    const before = fs.existsSync(logFile) ? fs.statSync(logFile).size : 0; let err = null;
    try { await sh(claude, ["-p", task, "--agent", agent, "--model", m.id, "--allowedTools", "Read", "Write", "Glob", "Bash", "--permission-mode", "acceptEdits", "--output-format", "text"], logFile); } catch (e) { err = e; }
    if (!LIMIT_RE.test(fs.readFileSync(logFile, "utf8").slice(before) + " " + (err?.message || ""))) { if (err) throw err; return m.key; }
    console.log(`  ${m.key} is limited or busy, trying the next model`);
  }
  throw new Error("Claude usage limit reached on every model; try again after it resets.");
}
