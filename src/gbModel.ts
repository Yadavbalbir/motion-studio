import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for "Graph Basics" (DSA graph series, video 1). Every voiced beat gets its start (c.weight) and every
 * caption segment its own cue (c["weight.2"]). c.follow is the words "follow karo".
 */
export type GbCues = Record<string, number> & { end: number; follow: number };

/** Voiced beats (= logical sections), in order, with their caption segment counts. */
export const VOICED = ["hook", "series", "proof", "direction", "weight", "cycle", "code", "cta"] as const;
export type BeatId = (typeof VOICED)[number];
export const SEGMENTS: Record<BeatId, number> = { hook: 3, series: 3, proof: 3, direction: 4, weight: 4, cycle: 5, code: 3, cta: 3 };

export const SCENES: [BeatId, string][] = [["hook", "hook"], ["series", "series"], ["proof", "proof"], ["direction", "direction"],
  ["weight", "weight"], ["cycle", "cycle"], ["code", "code"], ["cta", "next"]];

/** Start of `words` inside voiced beat `index` (aligned captions when voiced, character share when silent). */
function phraseAt(timeline: Timeline, index: number, words: string): number {
  const timed = timeline.beats[index];
  if (timed.captions) {
    const cue = timed.captions.find((entry) => entry.text.includes(words));
    if (!cue) throw new Error(`Missing caption cue "${words}" in ${timed.id}.`);
    const inside = cue.text.indexOf(words) / cue.text.length * (cue.endFrame - cue.startFrame);
    return (timed.startFrame + cue.startFrame + inside) / timeline.fps;
  }
  const caption = timeline.reel.beats[index].captionSegments.map((s) => s.caption).join(" ");
  const at = caption.indexOf(words);
  if (at < 0) throw new Error(`Missing caption cue "${words}" in ${timed.id}.`);
  return (timed.startFrame + at / caption.length * timed.durationFrames * .9) / timeline.fps;
}

export function gbCues(timeline: Timeline): GbCues {
  const c: Record<string, number> = {};
  for (const id of VOICED) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`Graph basics Short needs beat ${id}.`);
    const segs = timeline.reel.beats[index].captionSegments;
    if (segs.length !== SEGMENTS[id]) throw new Error(`Graph basics beat ${id} needs ${SEGMENTS[id]} segments.`);
    const start = timeline.beats[index].startFrame / timeline.fps;
    segs.forEach((s, k) => { c[`${id}.${k}`] = k === 0 ? start : phraseAt(timeline, index, s.caption.slice(0, 18)); });
    c[id] = start;
    if (id === "hook") { c.arrays = phraseAt(timeline, index, "Arrays"); c.quit = phraseAt(timeline, index, "aur graph"); }
    if (id === "series") c.edges = phraseAt(timeline, index, "aur edges");
    if (id === "cycle") { c.needA = phraseAt(timeline, index, "A ke liye"); c.needB = phraseAt(timeline, index, "aur B ke liye"); }
    if (id === "code") c.likeA = phraseAt(timeline, index, "Jaise A");
    if (id === "cta") c.follow = phraseAt(timeline, index, "follow karo");
  }
  c.end = timeline.totalFrames / timeline.fps;
  return c as GbCues;
}

export function gbScene(c: GbCues, t: number): { name: string; from: number; to: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end };
}

export function gbSfx(c: GbCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "thud" }];
  const add = (at: number, kind: SfxCue["kind"]) => cues.push({ at, kind });
  for (const id of VOICED.slice(1)) add(c[id], "whoosh");
  // hook: checklist rows, the ✗, the glitch reset, the slam
  [.2, .4, .6].forEach((at) => add(at, "pop"));
  add(.8, "buzz");
  add(c.arrays + .1, "tap"); add(c["hook.1"] + .1, "tap"); add(c.quit + .5, "buzz"); add(c.quit + .65, "buzz");
  add(c["hook.2"] - .25, "riser"); add(c["hook.2"] + .05, "thud"); add(c["hook.2"] + .1, "shimmer");
  // series: question cards, nodes, edges, the word strip
  for (let k = 0; k < 4; k++) add(c.series + .3 + k * .25, "pop");
  for (let k = 0; k < 5; k++) add(c["series.2"] + .1 + k * .15, "pop");
  for (let k = 0; k < 6; k++) add(c.edges + .15 + k * .14, "key");
  add(c.edges + 1.1, "chime");
  // proof: objects, the paper, the counter run
  add(c["proof.1"] + .1, "shimmer");
  for (let k = 0; k < 14; k++) add(c["proof.2"] + .2 + k * .07, "key");
  add(c["proof.2"] + 1.3, "chime");
  // direction: one arrow, the follow, two arrows, four arrows in
  add(c["direction.0"] + .4, "pop"); add(c["direction.1"] + 1.4, "buzz");
  add(c["direction.2"] + .3, "pop"); add(c["direction.2"] + .45, "pop");
  for (let k = 0; k < 4; k++) add(c["direction.3"] + .3 + k * .2, "whoosh");
  add(c["direction.3"] + 1.4, "chime");
  // weight (re-hook): sweep in, distances pop, the route race, the win
  add(c.weight - .6, "riser");
  for (let k = 0; k < 6; k++) add(c["weight.1"] + .2 + k * .14, "pop");
  add(c["weight.2"] + .2, "tap");
  add(c["weight.3"] + .2, "whoosh"); add(c["weight.3"] + 1.75, "chime"); add(c["weight.3"] + 1.8, "shimmer");
  // cycle: the path, the loop, the courses, the lock, the question card
  for (let k = 0; k < 3; k++) add(c["cycle.0"] + .3 + k * .35, "tap");
  add(c["cycle.1"] + .3, "shimmer"); add(c["cycle.1"] + 1.2, "chime");
  add(c["cycle.2"] + .2, "pop"); add(c.needA + .1, "pop"); add(c.needB + .1, "pop");
  add(c["cycle.3"] + .3, "thud"); add(c["cycle.3"] + .35, "tap");
  add(c["cycle.4"] + .2, "pop"); add(c["cycle.4"] + .5, "chime");
  // code: list rows type in, the matrix flashes
  for (let k = 0; k < 5; k++) { add(c["code.1"] + k * .45, "key"); add(c["code.1"] + k * .45 + .08, "key"); }
  add(c.likeA + .1, "chime");
  add(c["code.2"] + .2, "pop"); add(c["code.2"] + 1.4, "buzz");
  // next: BFS ripples, the series row, follow
  for (let k = 0; k < 4; k++) add(c.cta + .2 + k * .4, "pop");
  add(c["cta.1"] + .2, "shimmer");
  add(c.follow + .2, "tap"); add(c.follow + .45, "chime");
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
