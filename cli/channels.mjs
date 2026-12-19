// Channels (major improvement 2, 19 Dec 2026; optimizations/2026-12-19-channels). A channel keeps its own style and logo; a video
// made from it takes its settings. The files are the source: channels/<id>/channel.json and channels/<id>/logo.<png|jpg|webp>.
// The REELIX database keeps a copy (cli/db.mjs syncChannels). A video's channel is written in its own brief.json ("channel");
// no field = "default". Ideas: an idea list file may carry "channel".
// A channel keeps its identity and style only (name, logo, niche, audience, language, tone, hook, ending, style, look, voice,
// music mood). Every channel makes Shorts and videos; length, music on/off and captions are picked for each video (the user,
// 19 Dec 2026), so a channel never stores them (older fields of that kind are dropped on the next save).
// Music mood (the user, 19 Dec 2026): picked from config/music-moods.json (each has a sample to listen to); the channel keeps
// the mood's id, and a video's brief gets the mood's whole prompt (channelStyle.musicMood) for the storyboard-artist.
// No imports from this repo and no npm packages: FE-Reelix loads this file too (server/channels.js).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_ID = "default";
export const LANGUAGES = ["en", "hi"];
const STYLES_ALL = ["explainer", "animated"];
/** Fields an earlier version kept in a channel; dropped on save (picked per video now). */
const PER_VIDEO = ["formats", "lengths", "music", "captions"];
export const LOGO_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
/** Text fields and their longest length. */
const TEXT = { name: 60, niche: 200, nicheWords: 200, audience: 120, tone: 300, hookStyle: 300, endingStyle: 300 };
/** The REELIX folder this file belongs to (for briefFields, which gets no root). */
const OWN_ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const readJson = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const slug = (s) => String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const now = () => new Date().toISOString();
/** The music moods a channel can pick: [{ id, label, about, prompt, sample }] from config/music-moods.json. */
export const musicMoods = (root = OWN_ROOT) => (readJson(path.join(root, "config", "music-moods.json"), {})?.moods || [])
  .map((m) => ({ ...m, sample: path.join("library", "music", "samples", `${m.id}.mp3`) }));
export const channelsDir = (root) => path.join(root, "channels");
const chDir = (root, id) => path.join(channelsDir(root), id);
const validId = (id) => typeof id === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && id.length <= 40;
/** The logo file of a channel (its name inside the channel folder), or null. */
export const logoFile = (root, id) => { try { return fs.readdirSync(chDir(root, id)).find((f) => /^logo\.(png|jpg|webp)$/.test(f)) || null; } catch { return null; } };

/** channels/default/channel.json, made once from config/voice.md (its niche and niche search words). Everything else stays
 *  empty: an empty tone, hook or ending means "use config/voice.md", as before channels existed. */
export function ensureDefault(root) {
  const f = path.join(chDir(root, DEFAULT_ID), "channel.json");
  if (fs.existsSync(f)) return;
  let voice = ""; try { voice = fs.readFileSync(path.join(root, "config", "voice.md"), "utf8"); } catch { /* no voice file */ }
  const pick = (re) => (voice.match(re) || [])[1]?.trim() || "";
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify({
    id: DEFAULT_ID, name: "Default", isDefault: true,
    about: "Everything made before channels existed (19 Dec 2026), and tests. Nothing is filled in from it: any look and voice.",
    niche: pick(/Niche \(edit freely\):\s*(.+)/), nicheWords: pick(/Niche search words[^:]*:\s*(.+)/), language: "en", audience: "",
    tone: "", hookStyle: "", endingStyle: "", style: "", look: "", voice: "", musicMood: "",
    created: now(),
  }, null, 1));
}

/** Every channel, Default first, then oldest first. `withDeleted` also lists the ones deleted in the app. */
export function listChannels(root, { withDeleted = false } = {}) {
  try { ensureDefault(root); } catch { /* read-only folder: list what is there */ }
  let ids = []; try { ids = fs.readdirSync(channelsDir(root), { withFileTypes: true }).filter((d) => d.isDirectory() && validId(d.name)).map((d) => d.name); } catch { /* none */ }
  return ids.map((id) => { const c = readJson(path.join(chDir(root, id), "channel.json")); return c ? { ...c, id, isDefault: id === DEFAULT_ID, logoFile: logoFile(root, id) } : null; })
    .filter((c) => c && (withDeleted || !c.deleted))
    .sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0) || String(a.created).localeCompare(String(b.created)));
}
export function getChannel(root, id) { return listChannels(root).find((c) => c.id === (id || DEFAULT_ID)) || null; }

/** Check and clean what the user typed. Throws an Error with a plain message. `current` = the channel being edited. */
export function cleanChannel(root, input = {}, current = null) {
  const out = {};
  for (const [k, max] of Object.entries(TEXT)) {
    const v = String(input[k] ?? current?.[k] ?? "").replace(/\s+/g, " ").trim();
    if (v.length > max) throw new Error(`Keep ${k === "nicheWords" ? "the niche search words" : k === "hookStyle" ? "the hook style" : k === "endingStyle" ? "the ending style" : `the ${k}`} under ${max} characters.`);
    out[k] = v;
  }
  if (out.name.length < 2) throw new Error("Give the channel a name of at least 2 letters.");
  const taken = listChannels(root).find((c) => c.id !== current?.id && c.name.toLowerCase() === out.name.toLowerCase());
  if (taken) throw new Error(`A channel is already called "${taken.name}".`);
  out.language = LANGUAGES.includes(input.language) ? input.language : current?.language || "en";
  const F = readJson(path.join(root, "config", "formats.json"), {}) || {};
  const L = readJson(path.join(root, "config", "looks.json"), {}) || {};
  const V = readJson(path.join(root, "config", "voices.json"), {}) || {};
  const style = String(input.style ?? current?.style ?? "");
  if (style && !F.styles?.[style]) throw new Error("Pick Explainer or Animated as the style.");
  out.style = style;
  const look = String(input.look ?? current?.look ?? "");
  if (look) {
    const l = L[look];
    if (!l || look.startsWith("_")) throw new Error(`"${look}" is not a REELIX look.`);
    if (l.planned) throw new Error(`${l.label} is planned and cannot be used yet.`);
    if (style && !(l.styles || STYLES_ALL).includes(style)) throw new Error(`${l.label} cannot be used with the ${F.styles[style]?.label || style} style.`);
  }
  out.look = look;
  const voice = String(input.voice ?? current?.voice ?? "");
  if (voice && !V.engines?.[voice]) throw new Error(`"${voice}" is not a REELIX voice.`);
  out.voice = voice;
  // music mood: an id from config/music-moods.json, or "" = a mood that fits each story. An older free-text mood is dropped.
  const moods = musicMoods(root).map((m) => m.id);
  const mood = String(input.musicMood ?? (moods.includes(current?.musicMood) ? current.musicMood : ""));
  if (mood && !moods.includes(mood)) throw new Error("Pick a music mood from the list.");
  out.musicMood = mood;
  return out;
}

/** Turn a "data:image/png;base64,..." string into { ext, bytes }. Throws on anything else. */
function decodeLogo(data) {
  const m = /^data:([a-z/+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(String(data || ""));
  const ext = m && LOGO_TYPES[m[1].toLowerCase()];
  if (!ext) throw new Error("The logo must be a PNG, JPG or WebP picture.");
  const bytes = Buffer.from(m[2], "base64");
  if (!bytes.length) throw new Error("The logo file is empty.");
  if (bytes.length > MAX_LOGO_BYTES) throw new Error("The logo must be 2 MB or smaller.");
  return { ext, bytes };
}

/**
 * Create (no id) or update a channel. logo: undefined = keep it, null = remove it, "data:image/...;base64,..." = the new logo.
 * Writes only channels/<id>/channel.json and channels/<id>/logo.<ext>. Returns the saved channel.
 */
export function saveChannel(root, input = {}, { id = null, logo } = {}) {
  ensureDefault(root);
  const current = id ? getChannel(root, id) : null;
  if (id && !current) throw new Error("That channel was not found.");
  const clean = cleanChannel(root, input, current);
  const pic = logo ? decodeLogo(logo) : null;   // check the logo before anything is written
  let newId = current?.id;
  if (!newId) {
    const base = slug(clean.name) || "channel", ids = new Set(listChannels(root, { withDeleted: true }).map((c) => c.id));
    newId = base; for (let n = 2; ids.has(newId) || newId === DEFAULT_ID; n++) newId = `${base}-${n}`;
  }
  const dir = chDir(root, newId);
  fs.mkdirSync(dir, { recursive: true });
  const { logoFile: _l, isDefault: _d, ...keep } = current || {};
  for (const k of PER_VIDEO) delete keep[k];
  const saved = { ...keep, ...clean, id: newId, ...(newId === DEFAULT_ID ? { isDefault: true } : {}), created: current?.created || now(), updated: now() };
  fs.writeFileSync(path.join(dir, "channel.json"), JSON.stringify(saved, null, 1));
  if (logo !== undefined) {
    for (const f of fs.readdirSync(dir)) if (/^logo\.(png|jpg|webp)$/.test(f)) fs.rmSync(path.join(dir, f));
    if (pic) fs.writeFileSync(path.join(dir, `logo.${pic.ext}`), pic.bytes);
  }
  return getChannel(root, newId);
}

/** How many videos of every format are labelled with each channel (from each video's brief.json; no field = default). */
export function videoCounts(root) {
  const out = {}, dir = path.join(root, "videos");
  let ids = []; try { ids = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch { /* none */ }
  for (const id of ids) {
    if (fs.existsSync(path.join(dir, id, "deleted.json"))) continue;
    const b = readJson(path.join(dir, id, "brief.json")); if (!b) continue;
    const c = (out[b.channel || DEFAULT_ID] ||= { shorts: 0, videos: 0 });
    if (b.format === "video") c.videos++; else c.shorts++;
  }
  return out;
}

/** Delete a channel from the app: marks it "deleted" in its channel.json (the folder and logo stay). Default and a channel that
 *  holds videos cannot be deleted. */
export function deleteChannel(root, id) {
  if (id === DEFAULT_ID) throw new Error("The Default channel cannot be deleted.");
  const c = getChannel(root, id); if (!c) throw new Error("That channel was not found.");
  const n = videoCounts(root)[id]; if (n && n.shorts + n.videos) throw new Error(`${c.name} holds ${n.shorts + n.videos} video(s), so it cannot be deleted.`);
  const { logoFile: _l, isDefault: _d, ...keep } = c;
  fs.writeFileSync(path.join(chDir(root, id), "channel.json"), JSON.stringify({ ...keep, deleted: now() }, null, 1));
  return { ok: true, id };
}

/** What goes into a new video's brief.json: the channel id, and (not for Default) the style the script writer and storyboard use. */
export function briefFields(ch) {
  if (!ch || ch.isDefault) return { channel: DEFAULT_ID };
  const mood = musicMoods().find((m) => m.id === ch.musicMood);
  return { channel: ch.id, channelStyle: { name: ch.name, language: ch.language, audience: ch.audience, niche: ch.niche, tone: ch.tone, hookStyle: ch.hookStyle,
    endingStyle: ch.endingStyle, musicMood: mood ? mood.prompt : "", musicMoodId: mood ? mood.id : "" } };
}
