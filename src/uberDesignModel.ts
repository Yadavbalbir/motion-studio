import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for the long-form "Design Uber" video. Every beat gets its start (c.req1), and every caption
 * segment gets its own cue: c["req1.2"] is the start of the third segment of beat req1. No hand-kept phrase list.
 */
export type UberCues = Record<string, number> & { end: number };

export const BEATS = [
  "open1", "open2", "req1", "req2", "req3", "req4", "est1", "est2", "est3", "api1", "api2", "api3",
  "hld1", "hld2", "hld3", "hld4", "hld5", "geo1", "geo2", "geo3", "geo4", "match1", "match2", "match3", "match4", "match5",
  "track1", "track2", "surge1", "surge2", "data1", "data2", "data3", "scale1", "scale2", "scale3", "recap1", "recap2", "cta",
] as const;
export type BeatId = (typeof BEATS)[number];

export const STEPS: [BeatId, string][] = [
  ["req1", "Requirements"], ["est1", "Estimate"], ["api1", "APIs"], ["hld1", "High-level design"],
  ["geo1", "Deep dives"], ["data1", "Data"], ["scale1", "Scale"], ["recap1", "Recap"],
];

export const CHAPTERS: [BeatId, string, string][] = [
  ["req1", "STEP 1", "Requirements"], ["est1", "STEP 2", "Back-of-the-envelope estimate"], ["api1", "STEP 3", "APIs"],
  ["hld1", "STEP 4", "High-level design"], ["geo1", "DEEP DIVE 1", "Finding nearby drivers"], ["match1", "DEEP DIVE 2", "Matching a driver"],
  ["track1", "DEEP DIVE 3", "Live tracking"], ["surge1", "DEEP DIVE 4", "Surge pricing"], ["data1", "STEP 6", "Data storage"],
  ["scale1", "STEP 7", "Scale and reliability"], ["recap1", "RECAP", "Two hot paths"],
];

export const SCENES: [BeatId, string][] = [
  ["open1", "title"], ["open2", "roadmap"], ["req1", "req"], ["req4", "insight"], ["est1", "numbers"], ["api1", "api"],
  ["hld1", "hld"], ["geo1", "geo"], ["match1", "match"], ["track1", "track"], ["surge1", "surge"], ["data1", "data"],
  ["scale1", "scale"], ["recap1", "hld"], ["cta", "end"],
];

/** Start time of caption segment k of beat `id`. */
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

export function uberDesignCues(timeline: Timeline): UberCues {
  const c: Record<string, number> = {};
  for (const id of BEATS) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`Uber video needs beat ${id}.`);
    c[id] = timeline.beats[index].startFrame / timeline.fps;
    timeline.reel.beats[index].captionSegments.forEach((_, k) => { c[`${id}.${k}`] = segAt(timeline, index, k); });
  }
  c.end = timeline.totalFrames / timeline.fps;
  return c as UberCues;
}

export function beatIndexAt(c: UberCues, t: number): number {
  let i = 0;
  BEATS.forEach((id, k) => { if (t >= c[id]) i = k; });
  return i;
}

export function sceneAt(c: UberCues, t: number): { name: string; from: number; to: number; index: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end, index: k };
}

export function uberDesignSfx(c: UberCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "chime" }];
  for (const [id] of CHAPTERS) cues.push({ at: c[id], kind: "whoosh" });
  for (const name of ["req1.1", "req1.2", "req3.1", "est1.2", "est2.3", "api1.1", "api3.1", "hld2.0", "hld3.0", "hld4.0",
    "geo2.1", "geo3.1", "geo4.1", "match1.2", "match2.1", "match3.0", "match4.2", "track1.3", "surge1.2", "data1.1", "data2.1", "scale1.2", "scale3.2", "cta.0"]) {
    cues.push({ at: c[name] + .15, kind: "pop" });
  }
  cues.push({ at: c["geo1.1"] + .4, kind: "buzz" }, { at: c["match4.1"] + .5, kind: "buzz" }, { at: c["match3.1"] + .3, kind: "buzz" }, { at: c["cta.0"] + 1.5, kind: "chime" });
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
