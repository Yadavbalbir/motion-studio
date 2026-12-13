import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for "BFS + Rotting Oranges" (DSA graph series, part 2). Every voiced beat gets its start (c.queue)
 * and every caption segment its own cue (c["queue.2"]). c.follow is the words "Follow karo".
 */
export type BfsCues = Record<string, number> & { end: number; follow: number };

export const VOICED = ["hook", "series", "idea", "queue", "levels", "question", "approach", "setup", "loop", "neighbours", "dryrun", "result", "cta"] as const;
export type BeatId = (typeof VOICED)[number];
export const SEGMENTS: Record<BeatId, number> = {
  hook: 3, series: 2, idea: 3, queue: 3, levels: 3, question: 4, approach: 3, setup: 4, loop: 3, neighbours: 3, dryrun: 5, result: 3, cta: 3,
};
export const SCENES: [BeatId, string][] = VOICED.map((id) => [id, id === "cta" ? "next" : id]);
/** Beats that show the code panel. */
export const CODE_BEATS: BeatId[] = ["setup", "loop", "neighbours", "dryrun", "result"];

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

export function bfsCues(timeline: Timeline): BfsCues {
  const c: Record<string, number> = {};
  for (const id of VOICED) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`BFS Short needs beat ${id}.`);
    const segs = timeline.reel.beats[index].captionSegments;
    if (segs.length !== SEGMENTS[id]) throw new Error(`BFS beat ${id} needs ${SEGMENTS[id]} segments.`);
    const start = timeline.beats[index].startFrame / timeline.fps;
    segs.forEach((s, k) => { c[`${id}.${k}`] = k === 0 ? start : phraseAt(timeline, index, s.caption.slice(0, 18)); });
    c[id] = start;
    if (id === "neighbours") c["neighbours.2"] = phraseAt(timeline, index, "Use rotten karo");
    if (id === "cta") c.follow = phraseAt(timeline, index, "Follow karo");
  }
  c.end = timeline.totalFrames / timeline.fps;
  return c as BfsCues;
}

export function bfsScene(c: BfsCues, t: number): { name: string; from: number; to: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end };
}

export function bfsSfx(c: BfsCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "thud" }];
  const add = (at: number, kind: SfxCue["kind"]) => cues.push({ at, kind });
  for (const id of VOICED.slice(1)) add(c[id], "whoosh");
  // hook: rings ripple out, the counter run to 3.57, the paper, BFS
  for (let k = 0; k < 3; k++) add(.25 + k * .45, "pop");
  for (let k = 0; k < 12; k++) add(c["hook.1"] + .2 + k * .07, "key");
  add(c["hook.1"] + 1.1, "chime"); add(c["hook.2"] + .1, "shimmer");
  // series: question cards
  for (let k = 0; k < 3; k++) add(c.series + .3 + k * .2, "pop");
  add(c["series.1"] + .2, "chime");
  // idea: stone, ripples, levels
  add(c["idea.1"] + .2, "thud");
  for (let k = 0; k < 4; k++) add(c["idea.2"] + .2 + k * .5, "pop");
  // queue: in/out clicks, the "already visited" bounce
  add(c.queue + .4, "tap");
  for (let k = 0; k < 4; k++) add(c["queue.1"] + .1 + k * .45, "tap");
  add(c["queue.2"] + .9, "buzz");
  for (let k = 0; k < 2; k++) add(c["queue.2"] + 1.6 + k * .45, "tap");
  // levels (re-hook): badges, shortest path
  add(c.levels - .5, "riser");
  for (let k = 0; k < 5; k++) add(c.levels + .4 + k * .2, "pop");
  add(c["levels.2"] + .1, "chime"); add(c["levels.2"] + .15, "shimmer");
  // question: card, grid, arrows, the "?"
  add(c.question + .3, "pop"); add(c["question.1"] + .1, "shimmer");
  for (let k = 0; k < 4; k++) add(c["question.2"] + .3 + k * .15, "tap");
  add(c["question.3"] + .1, "pop");
  // approach: rotten into the queue, the clock
  add(c.approach + .5, "tap"); add(c["approach.2"] + .1, "chime");
  // code: line highlights type in, the queue and counters tick
  add(c.setup + .2, "shimmer");
  for (let k = 0; k < 7; k++) add(c.setup + .6 + k * .2, "key");
  add(c["setup.1"] + .2, "tap"); add(c["setup.2"] + .2, "tap"); add(c["setup.3"] + .2, "chime");
  add(c.loop + .2, "key"); add(c["loop.1"] + .1, "key"); add(c["loop.2"] + .3, "pop");
  for (let k = 0; k < 4; k++) add(c.neighbours + .3 + k * .2, "tap");
  add(c["neighbours.1"] + .3, "buzz"); add(c["neighbours.2"] + .2, "pop"); add(c["neighbours.2"] + .6, "pop");
  // dry run: one soft tick + pops per minute
  for (let k = 1; k <= 4; k++) { add(c[`dryrun.${k}`] + .05, "tap"); add(c[`dryrun.${k}`] + .25, "pop"); }
  add(c["dryrun.4"] + 1.1, "chime");
  // result: answer stamp, the -1
  add(c.result + .4, "thud"); add(c.result + .5, "shimmer"); add(c["result.2"] + .1, "buzz");
  // next: complexity, the series row, follow
  add(c.cta + .3, "pop"); add(c["cta.1"] + .2, "shimmer");
  add(c.follow + .2, "tap"); add(c.follow + .45, "chime");
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
