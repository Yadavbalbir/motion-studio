import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for the "Rate Limiter" Short. Every voiced beat gets its start (c.where) and every caption
 * segment its own cue (c["where.1"]). c.sub is the word "subscribe".
 */
export type RlCues = Record<string, number> & { end: number; sub: number };

/** Voiced beats (= logical sections), in order, with their caption segment counts. */
export const VOICED = ["hook", "where", "key", "algo", "reject", "store", "twist", "rule"] as const;
export type BeatId = (typeof VOICED)[number];
export const SEGMENTS: Record<BeatId, number> = { hook: 3, where: 3, key: 3, algo: 3, reject: 3, store: 3, twist: 3, rule: 3 };
/** The five interview points plus the backup, in checklist order. */
export const POINTS = ["where", "key", "algo", "reject", "store", "twist"] as const;

export const SCENES: [BeatId, string][] = [["hook", "hook"], ["where", "gate"], ["algo", "bucket"], ["reject", "reject"], ["store", "store"], ["twist", "race"], ["rule", "recap"]];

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

export function rlCues(timeline: Timeline): RlCues {
  const c: Record<string, number> = {};
  for (const id of VOICED) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`Rate limiter Short needs beat ${id}.`);
    const segs = timeline.reel.beats[index].captionSegments;
    if (segs.length !== SEGMENTS[id]) throw new Error(`Rate limiter beat ${id} needs ${SEGMENTS[id]} segments.`);
    const start = timeline.beats[index].startFrame / timeline.fps;
    segs.forEach((s, k) => { c[`${id}.${k}`] = k === 0 ? start : phraseAt(timeline, index, s.caption.slice(0, 18)); });
    c[id] = start;
    if (id === "rule") c.sub = phraseAt(timeline, index, "aur subscribe");
  }
  c.end = timeline.totalFrames / timeline.fps;
  return c as RlCues;
}

export function rlScene(c: RlCues, t: number): { name: string; from: number; to: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end };
}

export function rlSfx(c: RlCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "chime" }, { at: .3, kind: "riser" }, { at: .9, kind: "thud" }];
  for (const id of VOICED.slice(1)) cues.push({ at: c[id], kind: "whoosh" });
  for (const name of ["hook.2", "where.1", "key.1", "key.2", "algo.1", "algo.2", "reject.1", "reject.2", "store.1", "store.2", "twist.2"]) {
    cues.push({ at: c[name] + .15, kind: "pop" });
  }
  cues.push(
    { at: c["hook.1"] + 1.2, kind: "buzz" }, { at: c["where.1"] + .6, kind: "thud" }, { at: c["algo.2"] + 2.2, kind: "buzz" },
    { at: c["reject.1"] + .3, kind: "buzz" }, { at: c["store.1"] + 1.6, kind: "buzz" }, { at: c["twist.1"] + 1, kind: "buzz" },
    { at: c["twist.2"] + 2, kind: "chime" }, { at: c["reject.0"] + .5, kind: "shimmer" },
    { at: c.sub + .2, kind: "tap" }, { at: c.sub + .45, kind: "chime" },
  );
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
