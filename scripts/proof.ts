// Captures a "proof" cutout from a public source page for a reel: a tight, high-DPI screenshot of the block that
// contains a quoted phrase (or a CSS selector, or the top of the page), saved to public/proof/<slug>/<name>.png.
// Every capture is logged with its URL and time in public/proof/<slug>/sources.json so the video can credit it.
//
// Usage:
//   npm run proof -- <slug> <name> <url> [--text "exact phrase"] [--selector "css"] [--pad 12] [--width 1280]
// Examples:
//   npm run proof -- crowdstrike-canary pir-time https://www.crowdstrike.com/... --text "04:09 UTC"
//   npm run proof -- outlook-outage headline https://www.bleepingcomputer.com/... --selector "h1"
//
// Screenshots of third-party pages stay local: public/proof/ is git-ignored. Show them as short, credited
// excerpts (ProofCard / NewsHook), never as the whole article.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { slugSchema } from "../src/model";
import { ROOT } from "./lib";

interface Options { slug: string; name: string; url: string; text?: string; selector?: string; pad: number; width: number }

export function parseProofArgs(argv: string[]): Options {
  const positional: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) throw new Error(`Missing value for ${arg}.`);
      flags[arg.slice(2)] = value;
      i++;
    } else positional.push(arg);
  }
  const [slug, name, url] = positional;
  if (!slug || !name || !url) throw new Error("Usage: npm run proof -- <slug> <name> <url> [--text \"phrase\"] [--selector css] [--pad 12] [--width 1280]");
  for (const key of Object.keys(flags)) if (!["text", "selector", "pad", "width"].includes(key)) throw new Error(`Unknown flag --${key}.`);
  if (flags.text && flags.selector) throw new Error("Use --text or --selector, not both.");
  const parsed = new URL(url);
  if (!["https:", "http:", "file:"].includes(parsed.protocol)) throw new Error("Only http(s) and file URLs can be captured.");
  const pad = Number(flags.pad ?? 12), width = Number(flags.width ?? 1280);
  if (!Number.isFinite(pad) || pad < 0 || pad > 200) throw new Error("--pad must be 0-200.");
  if (!Number.isInteger(width) || width < 360 || width > 2560) throw new Error("--width must be 360-2560.");
  return { slug: slugSchema.parse(slug), name: slugSchema.parse(name), url: parsed.href, text: flags.text, selector: flags.selector, pad, width };
}

async function main() {
  const options = parseProofArgs(process.argv.slice(2));
  const directory = path.join(ROOT, "public/proof", options.slug);
  await mkdir(directory, { recursive: true });
  const file = path.join(directory, `${options.name}.png`);
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: options.width, height: 900 }, deviceScaleFactor: 2 });
    await page.goto(options.url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => undefined);
    let target = null;
    if (options.selector) target = page.locator(options.selector).first();
    if (options.text) {
      // The smallest readable block that holds the phrase: a paragraph, heading, list item, quote or table cell.
      target = page.getByText(options.text, { exact: false }).first()
        .locator("xpath=ancestor-or-self::*[self::p or self::h1 or self::h2 or self::h3 or self::li or self::blockquote or self::td or self::figcaption][1]");
    }
    if (target) {
      await target.scrollIntoViewIfNeeded({ timeout: 15000 });
      const box = await target.boundingBox();
      if (!box) throw new Error("The phrase or selector was found but is not visible.");
      const size = page.viewportSize()!;
      const x = Math.max(0, box.x - options.pad), y = Math.max(0, box.y - options.pad);
      await page.screenshot({ path: file, clip: {
        x, y, width: Math.min(size.width - x, box.width + options.pad * 2), height: Math.min(size.height - y, box.height + options.pad * 2),
      } });
    } else {
      await page.screenshot({ path: file });
    }
    const log = path.join(directory, "sources.json");
    const entries = await readFile(log, "utf8").then((text) => JSON.parse(text) as unknown[]).catch(() => [] as unknown[]);
    entries.push({ name: options.name, file: `/proof/${options.slug}/${options.name}.png`, url: options.url, title: await page.title(),
      text: options.text ?? null, selector: options.selector ?? null, capturedAt: new Date().toISOString() });
    await writeFile(log, `${JSON.stringify(entries, null, 2)}\n`);
    console.log(`Saved ${path.relative(ROOT, file)} (logged in ${path.relative(ROOT, log)}).`);
  } finally {
    await browser.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
