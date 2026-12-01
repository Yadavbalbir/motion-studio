import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for the long-form "Introduction to High-Level System Design". Every beat gets its start (c.lb1) and
 * every caption segment its own cue (c["lb1.2"] = third segment of beat lb1).
 */
export type HldCues = Record<string, number> & { end: number };

export const BEATS = [
  "open1", "open2", "what1", "what2", "frame1", "req1", "req2", "req3", "est1", "est2", "est3", "api1",
  "one1", "dns1", "scale1", "scale2", "lb1", "lb2", "db1", "db2", "idx1", "rep1", "rep2", "cache1", "cache2", "cache3",
  "cdn1", "cdn2", "shard1", "shard2", "ch1", "cap1", "cap2", "mq1", "mq2", "mq3", "ms1", "ms2", "gw1", "rl1", "rt1", "rt2",
  "search1", "ha1", "ha2", "fail1", "fail2", "fail3", "obs1", "sec1", "recap1", "recap2", "tips1", "next1", "cta",
] as const;
export type BeatId = (typeof BEATS)[number];

/** Top-bar steps (the interview framework, then the build). */
export const STEPS: [BeatId, string][] = [
  ["what1", "Basics"], ["req1", "Requirements"], ["est1", "Estimates"], ["api1", "APIs"], ["one1", "Build & scale"], ["ha1", "Reliability"], ["recap1", "Recap"],
];

/** Full-screen chapter cards. */
export const CHAPTERS: [BeatId, string, string][] = [
  ["what1", "BASICS", "What is high-level design?"], ["req1", "STEP 1", "Requirements"], ["est1", "STEP 2", "Estimates"],
  ["api1", "STEP 3", "APIs"], ["one1", "STEP 4", "Build it: 1 server → millions"], ["ha1", "RELIABILITY", "Keep it running"], ["recap1", "RECAP", "The full picture"],
];

/** The topic map on the right edge during the build. */
export const TOPICS: [BeatId, string][] = [
  ["one1", "Client–server"], ["dns1", "DNS"], ["scale1", "Vertical vs horizontal"], ["lb1", "Load balancer"], ["lb2", "Stateless servers"],
  ["db1", "SQL vs NoSQL"], ["idx1", "Indexing"], ["rep1", "Replication"], ["cache1", "Caching"], ["cdn1", "Object storage"], ["cdn2", "CDN"],
  ["shard1", "Sharding"], ["ch1", "Consistent hashing"], ["cap1", "CAP & consistency"], ["mq1", "Message queues"], ["mq3", "Pub/sub"],
  ["ms1", "Microservices"], ["gw1", "API gateway"], ["rl1", "Rate limiting"], ["rt1", "Real-time"], ["search1", "Search"],
  ["ha1", "Availability"], ["fail1", "Handling failures"], ["obs1", "Observability"], ["sec1", "Security"],
];

export const SCENES: [BeatId, string][] = [
  ["open1", "title"], ["open2", "roadmap"], ["what1", "hldlld"], ["frame1", "framework"], ["req1", "req"], ["est1", "numbers"], ["api1", "api"],
  ["one1", "arch"], ["db1", "sqlnosql"], ["idx1", "index"], ["rep1", "arch"], ["cache2", "cacheaside"], ["cdn1", "arch"], ["ch1", "ring"],
  ["cap1", "cap"], ["mq1", "arch"], ["ms1", "monolith"], ["gw1", "arch"], ["rl1", "bucket"], ["rt1", "realtime"], ["search1", "search"],
  ["ha1", "nines"], ["ha2", "arch"], ["fail1", "failures"], ["obs1", "obs"], ["sec1", "security"], ["recap1", "arch"], ["tips1", "tips"],
  ["next1", "next"], ["cta", "end"],
];

/** Start time of caption segment k of beat `index`. */
function segAt(timeline: Timeline, index: number, k: number): number {
  const timed = timeline.beats[index];
  const segs = timeline.reel.beats[index].captionSegments;
  const words = segs[k].caption.slice(0, 18);
  if (timed.captions) {
    const cue = timed.captions.find((entry) => entry.text.includes(words));
    if (!cue) throw new Error(`Missing caption cue "${words}" in ${timed.id}.`);
    const inside = cue.text.indexOf(words) / cue.text.length * (cue.endFrame - cue.startFrame);
    return (timed.startFrame + cue.startFrame + inside) / timeline.fps;
  }
  const total = segs.reduce((s, x) => s + x.caption.length + 1, 0);
  const before = segs.slice(0, k).reduce((s, x) => s + x.caption.length + 1, 0);
  return (timed.startFrame + before / total * timed.durationFrames * .9) / timeline.fps;
}

export function hldIntroCues(timeline: Timeline): HldCues {
  const c: Record<string, number> = {};
  for (const id of BEATS) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`HLD intro video needs beat ${id}.`);
    c[id] = timeline.beats[index].startFrame / timeline.fps;
    timeline.reel.beats[index].captionSegments.forEach((_, k) => { c[`${id}.${k}`] = segAt(timeline, index, k); });
  }
  c.end = timeline.totalFrames / timeline.fps;
  return c as HldCues;
}

export function beatIndexAt(c: HldCues, t: number): number {
  let i = 0;
  BEATS.forEach((id, k) => { if (t >= c[id]) i = k; });
  return i;
}

export function sceneAt(c: HldCues, t: number): { name: string; from: number; to: number; index: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end, index: k };
}

export function hldIntroSfx(c: HldCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "chime" }];
  for (const [id] of CHAPTERS) cues.push({ at: c[id], kind: "whoosh" });
  for (const [id] of TOPICS) cues.push({ at: c[id] + .15, kind: "pop" });
  for (const name of ["scale2.1", "lb1.1", "lb2.2", "rep1.1", "cache1.1", "cdn1.1", "cdn2.1", "shard1.1", "ch1.2", "mq2.0", "mq3.2",
    "ms1.2", "gw1.1", "rt2.0", "search1.3", "ha2.1", "fail1.1", "fail3.1", "obs1.1", "sec1.1"]) {
    cues.push({ at: c[name] + .15, kind: "tap" });
  }
  cues.push(
    { at: c["scale1.3"] + .3, kind: "buzz" }, { at: c["idx1.1"] + .5, kind: "buzz" }, { at: c["rep1.0"] + .5, kind: "buzz" },
    { at: c["ch1.1"] + .5, kind: "buzz" }, { at: c["cap1.1"] + .8, kind: "buzz" }, { at: c["rl1.3"] + .3, kind: "buzz" },
    { at: c["fail3.0"] + .4, kind: "buzz" }, { at: c["cta.0"] + 1.5, kind: "chime" },
  );
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
