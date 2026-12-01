// Voice Studio: a local page to record narration takes per beat. Takes are saved straight into the reel's voice-takes folder.
// Usage: node tools/voice-studio/server.mjs <slug> <takes-folder> [port]
// Example: node tools/voice-studio/server.mjs rate-limiter ../Short-rate-limiter/voice-takes 4321
import { createServer } from "node:http";
import { readFile, writeFile, readdir, mkdir, rename, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const [slug = "rate-limiter", folderArg = "../Short-rate-limiter/voice-takes", portArg = "4321"] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(slug)) throw new Error("Bad slug.");
const studio = path.resolve(here, "../..");
const takes = path.resolve(studio, folderArg);
const trash = path.join(takes, "deleted");
const reelFile = path.join(studio, "public/reels", `${slug}.json`);
const favFile = path.join(takes, "favorites.json");
const port = Number(portArg);
await mkdir(trash, { recursive: true });

const TYPES = { webm: "audio/webm", ogg: "audio/ogg", m4a: "audio/mp4", mp4: "audio/mp4", wav: "audio/wav", mp3: "audio/mpeg" };
const safeName = (n) => /^[a-z0-9-]+-\d+\.(webm|ogg|m4a|mp4|wav|mp3)$/.test(n) ? n : null;
const json = (res, code, body) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
const body = (req, limit = 80e6) => new Promise((resolve, reject) => {
  const parts = []; let size = 0;
  req.on("data", (d) => { size += d.length; if (size > limit) { reject(new Error("too big")); req.destroy(); } else parts.push(d); });
  req.on("end", () => resolve(Buffer.concat(parts))); req.on("error", reject);
});
async function favorites() { try { return JSON.parse(await readFile(favFile, "utf8")); } catch { return {}; } }
async function list() {
  const files = (await readdir(takes)).filter((f) => safeName(f));
  const out = [];
  for (const f of files) { const s = await stat(path.join(takes, f)); out.push({ file: f, beat: f.replace(/-\d+\.\w+$/, ""), n: Number(f.match(/-(\d+)\./)[1]), size: s.size, at: s.mtimeMs }); }
  return out.sort((a, b) => a.beat.localeCompare(b.beat) || a.n - b.n);
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(await readFile(path.join(here, "index.html"))); return;
    }
    if (req.method === "GET" && url.pathname === "/api/reel") {
      const reel = JSON.parse(await readFile(reelFile, "utf8"));
      json(res, 200, { slug, title: reel.title, folder: takes, beats: reel.beats.map((b) => ({ id: b.id, chapter: b.chapter, lines: b.captionSegments.map((s) => s.caption) })) });
      return;
    }
    if (req.method === "GET" && url.pathname === "/api/takes") { json(res, 200, { takes: await list(), favorites: await favorites() }); return; }
    if (req.method === "POST" && url.pathname === "/api/take") {
      const beat = url.searchParams.get("beat") ?? "", ext = (url.searchParams.get("ext") ?? "webm").replace(/[^a-z0-9]/g, "");
      if (!/^[a-z0-9-]+$/.test(beat) || !TYPES[ext]) { json(res, 400, { error: "bad beat or type" }); return; }
      const data = await body(req);
      if (data.length < 1000) { json(res, 400, { error: "empty recording" }); return; }
      const all = [...await list(), ...(await readdir(trash)).filter(safeName).map((f) => ({ beat: f.replace(/-\d+\.\w+$/, ""), n: Number(f.match(/-(\d+)\./)[1]) }))];
      const n = Math.max(0, ...all.filter((t) => t.beat === beat).map((t) => t.n)) + 1;
      const file = `${beat}-${n}.${ext}`;
      await writeFile(path.join(takes, file), data);
      console.log(`saved ${file} (${(data.length / 1024).toFixed(0)} KB)`);
      json(res, 200, { file }); return;
    }
    if (req.method === "POST" && url.pathname === "/api/favorite") {
      const { beat, file } = JSON.parse((await body(req, 1e5)).toString());
      if (!/^[a-z0-9-]+$/.test(beat) || (file !== null && !safeName(file))) { json(res, 400, { error: "bad" }); return; }
      const fav = await favorites(); if (file) fav[beat] = file; else delete fav[beat];
      await writeFile(favFile, JSON.stringify(fav, null, 2)); json(res, 200, fav); return;
    }
    if (req.method === "POST" && url.pathname === "/api/delete") {
      const { file } = JSON.parse((await body(req, 1e5)).toString());
      if (!safeName(file)) { json(res, 400, { error: "bad" }); return; }
      await rename(path.join(takes, file), path.join(trash, file)); // moved, not destroyed
      const fav = await favorites(); for (const k of Object.keys(fav)) if (fav[k] === file) delete fav[k];
      await writeFile(favFile, JSON.stringify(fav, null, 2)); json(res, 200, { ok: true }); return;
    }
    if (req.method === "POST" && url.pathname === "/api/done") {
      await writeFile(path.join(takes, "DONE.json"), JSON.stringify({ at: new Date().toISOString(), favorites: await favorites() }, null, 2));
      console.log("DONE: all takes submitted"); json(res, 200, { ok: true }); return;
    }
    if (req.method === "GET" && url.pathname.startsWith("/takes/")) {
      const f = safeName(decodeURIComponent(url.pathname.slice(7)));
      if (!f) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { "content-type": TYPES[f.split(".").pop()] }); res.end(await readFile(path.join(takes, f))); return;
    }
    res.writeHead(404); res.end("not found");
  } catch (error) { json(res, 500, { error: String(error.message ?? error) }); }
}).listen(port, "127.0.0.1", () => console.log(`Voice Studio for ${slug}: http://localhost:${port}  →  saving to ${takes}`));
