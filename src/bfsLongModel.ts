import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for the long-form "BFS for Beginners + Rotting Oranges" (DSA graph series, part 2, 16:9).
 * Every beat gets its start (c.hand2), every caption segment its own cue (c["hand2.1"]), and the named phrases below
 * a cue at the moment the voice reaches those words (c.h2out = "Take B out").
 */
export type BfsLongCues = Record<string, number> & { end: number };

export const BEATS = [
  "hook", "promise", "recap", "idea1", "idea2", "queue", "hand1", "hand2", "hand3", "hand4", "loop",
  "code1", "code2", "code3", "code4", "code5", "dist", "level", "q1", "q2", "sim1", "sim2", "sim3", "link",
  "oc1", "oc2", "oc3", "oc4", "oc5", "oc6", "dry1", "dry2", "dry3", "cx", "tpl", "prac", "cta",
] as const;
export type BeatId = (typeof BEATS)[number];

/** [cue name, beat, words the cue lands on] */
export const PHRASES: [string, BeatId, string][] = [
  ["hookBfs", "hook", "That's exactly"], ["slow", "promise", "We'll go slow"],
  ["recapA", "recap", "A's neighbours"], ["recapE", "recap", "E's only"],
  ["lvl0", "idea2", "A is level zero"], ["lvl1", "idea2", "B and C are level one"], ["lvl2", "idea2", "D is level two"],
  ["qBack", "queue", "join at the back"], ["qFront", "queue", "leave from the front"],
  ["h1in", "hand1", "Put A in"], ["h1out", "hand1", "Take A out"], ["h1add", "hand1", "add its neighbours"],
  ["h2out", "hand2", "Take B out"], ["h2nb", "hand2", "Its neighbours"], ["h2wait", "hand2", "C is already waiting"],
  ["h3new", "hand3", "From B, only D"], ["h3q", "hand3", "The queue is now C, D"],
  ["h4c", "hand4", "Take C out"], ["h4none", "hand4", "Nothing new"], ["h4d", "hand4", "Take D out"], ["h4e", "hand4", "E is new"],
  ["h4eout", "hand4", "Take E out"], ["h4empty", "hand4", "The queue is empty"], ["h4order", "hand4", "The order"],
  ["lp1", "loop", "Take a node"],
  ["c2vis", "code2", "the visited set"], ["c3pop", "code3", "pop left"], ["c3visit", "code3", "and we visit it"],
  ["c4add", "code4", "add it to visited"], ["c4app", "code4", "append it"], ["c4eleven", "code4", "Eleven lines"],
  ["q1zero", "q1", "zero is empty"], ["q1one", "q1", "one is a fresh"], ["q1two", "q1", "two is a rotten"], ["q2dirs", "q2", "up, down"],
  ["s1six", "sim1", "One rotten orange"], ["s1rot", "sim1", "it rots"],
  ["s2rot", "sim2", "rot the top right"], ["s2m3", "sim2", "In minute three"], ["s2ans", "sim2", "The answer is four"],
  ["s3ans", "sim3", "so the answer"],
  ["ocmn", "oc1", "m and n"], ["ocRot", "oc2", "Rotten?"], ["ocSet", "oc5", "Set it to two"], ["ocSub", "oc5", "subtract one"], ["ocApp", "oc5", "and append it"],
  ["d1r1", "dry1", "Round one"], ["d1r2", "dry1", "Round two"], ["d1r3", "dry1", "Round three"], ["d1r4", "dry1", "Round four"], ["d1min", "dry1", "And now, minutes"],
  ["d2with", "dry2", "With it"],
];

/** Scene per stretch of beats. */
export const SCENES: [BeatId, string][] = [
  ["hook", "hook"], ["promise", "title"], ["recap", "graph"], ["queue", "queue"], ["hand1", "hand"], ["code1", "code"], ["dist", "dist"],
  ["q1", "question"], ["sim1", "sim"], ["link", "link"], ["oc1", "solution"], ["cx", "wrap"], ["prac", "prac"], ["cta", "end"],
];

/** Top-bar chapters. */
export const STEPS: [BeatId, string][] = [
  ["recap", "Graphs"], ["idea1", "BFS idea"], ["hand1", "By hand"], ["code1", "BFS code"], ["dist", "Levels"],
  ["q1", "Rotting Oranges"], ["oc1", "Solution"], ["dry1", "Dry run"], ["cx", "Template"],
];

/** Start of `words` inside beat `index` (aligned captions when voiced, character share when silent). */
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

export function bfsLongCues(timeline: Timeline): BfsLongCues {
  const c: Record<string, number> = {};
  for (const id of BEATS) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`BFS long-form needs beat ${id}.`);
    c[id] = timeline.beats[index].startFrame / timeline.fps;
    timeline.reel.beats[index].captionSegments.forEach((s, k) => { c[`${id}.${k}`] = k === 0 ? c[id] : phraseAt(timeline, index, s.caption.slice(0, 18)); });
  }
  for (const [name, id, words] of PHRASES) c[name] = phraseAt(timeline, timeline.beats.findIndex((beat) => beat.id === id), words);
  c.end = timeline.totalFrames / timeline.fps;
  return c as BfsLongCues;
}

export function sceneAt(c: BfsLongCues, t: number): { name: string; from: number; to: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end };
}

export function beatNow(c: BfsLongCues, t: number): BeatId {
  let b: BeatId = BEATS[0];
  for (const id of BEATS) if (t >= c[id]) b = id;
  return b;
}

export function bfsLongSfx(c: BfsLongCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "thud" }];
  const add = (at: number, kind: SfxCue["kind"]) => cues.push({ at, kind });
  for (const [id] of SCENES.slice(1)) add(c[id], "whoosh");
  // hook: rings, the counter, BFS
  for (let k = 0; k < 3; k++) add(.25 + k * .5, "pop");
  add(c["hook.0"] + 1, "shimmer"); add(c.hookBfs + .1, "chime");
  add(c["promise.1"] + .2, "pop"); add(c["promise.1"] + .5, "pop"); add(c["promise.1"] + .8, "pop");
  // graph recap and levels
  for (let k = 0; k < 5; k++) add(c.recap + .3 + k * .12, "pop");
  add(c.recapA, "tap"); add(c.recapE, "tap");
  add(c["idea1.1"] + .1, "thud");
  for (const k of ["lvl0", "lvl1", "lvl2", "idea2.1"]) add(c[k] + .1, "pop");
  add(c.qBack, "tap"); add(c.qFront, "tap"); add(c["queue.2"] + .1, "chime");
  // by hand: queue in/out, the warning, visited ticks
  for (const k of ["h1in", "h1out", "h1add", "h2out", "h3new", "h4c", "h4d", "h4e", "h4eout"]) add(c[k] + .3, "tap");
  add(c.h1add + .75, "tap"); add(c["hand2.1"] + .1, "buzz"); add(c["hand2.2"] + .3, "buzz");
  for (let k = 0; k < 3; k++) add(c.hand3 + .3 + k * .25, "pop");
  add(c.h4empty + .2, "chime"); add(c.h4order + .3, "shimmer");
  add(c.lp1, "pop"); add(c["loop.1"], "pop"); add(c["loop.2"], "pop");
  // code lines typing in
  for (const k of ["code1.1", "code1.2", "code2", "c2vis", "code2.1", "code3", "c3pop", "c3visit", "code3.1", "code4", "c4add", "c4app"]) add(c[k] + .05, "key");
  add(c.c4eleven + .2, "chime"); add(c["code5.2"] + .2, "buzz");
  // levels
  add(c.dist - .4, "riser");
  for (let k = 0; k < 4; k++) add(c["dist.1"] + .3 + k * .35, "pop");
  add(c["dist.2"] + .4, "shimmer"); add(c["level.1"] + .2, "tap"); add(c["level.2"] + .2, "tap"); add(c["level.3"] + .2, "pop");
  // question and simulation
  add(c.q1 + .3, "pop"); for (const k of ["q1zero", "q1one", "q1two"]) add(c[k], "tap");
  add(c.q2dirs, "pop"); add(c["q2.2"] + .2, "buzz");
  for (const k of ["s1rot", "s2rot", "s2m3", "sim2.2"]) add(c[k] + .4, "pop");
  add(c.s2ans + .1, "chime"); add(c.s3ans + .1, "buzz");
  add(c["link.1"] + .2, "thud"); add(c["link.2"] + .3, "pop"); add(c["link.3"] + .2, "pop"); add(c["link.3"] + .4, "shimmer");
  // solution code
  for (const k of ["oc1", "ocmn", "oc1.1", "oc2", "ocRot", "oc2.1", "oc3", "oc3.1", "oc3.2", "oc4", "oc4.1", "oc4.2", "oc5", "ocSet", "ocSub", "ocApp", "oc6.1", "oc6.2"]) add(c[k] + .05, "key");
  for (const k of ["d1r1", "d1r2", "d1r3", "d1r4"]) { add(c[k] + .3, "tap"); add(c[k] + .5, "pop"); }
  add(c.d1min + .1, "chime"); add(c["dry2.1"] + .4, "buzz"); add(c.d2with + .1, "chime"); add(c.dry3 + .8, "buzz");
  add(c.cx + .3, "pop"); add(c.cx + .6, "pop"); add(c.tpl + .2, "shimmer");
  for (let k = 0; k < 3; k++) add(c[`tpl.2`] + .4 + k * .6, "pop");
  for (let k = 0; k < 3; k++) add(c[`prac.${k}`] + .1, "pop");
  add(c.cta + .3, "chime"); add(c["cta.1"] + .1, "tap");
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
