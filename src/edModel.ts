import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for the "Event-Driven Architecture" Short. Every voiced beat gets its start (c.event) and every
 * caption segment its own cue (c["event.1"]). c.sub is the word "subscribe".
 */
export type EdCues = Record<string, number> & { end: number; sub: number; fix: number };

/** Voiced beats (= logical sections), in order, with their caption segment counts. */
export const VOICED = ["hook", "problem", "event", "broker", "tradeoff", "failure", "twist", "rule"] as const;
export type BeatId = (typeof VOICED)[number];
export const SEGMENTS: Record<BeatId, number> = { hook: 3, problem: 3, event: 3, broker: 3, tradeoff: 3, failure: 3, twist: 3, rule: 3 };
/** The five interview points plus the twist, in checklist order. */
export const POINTS = ["problem", "event", "broker", "tradeoff", "failure", "twist"] as const;

export const SCENES: [BeatId, string][] = [["hook", "hook"], ["problem", "direct"], ["event", "event"], ["broker", "broker"],
  ["tradeoff", "delay"], ["failure", "failure"], ["twist", "dupes"], ["rule", "recap"]];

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

export function edCues(timeline: Timeline): EdCues {
  const c: Record<string, number> = {};
  for (const id of VOICED) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`Event-driven Short needs beat ${id}.`);
    const segs = timeline.reel.beats[index].captionSegments;
    if (segs.length !== SEGMENTS[id]) throw new Error(`Event-driven beat ${id} needs ${SEGMENTS[id]} segments.`);
    const start = timeline.beats[index].startFrame / timeline.fps;
    segs.forEach((s, k) => { c[`${id}.${k}`] = k === 0 ? start : phraseAt(timeline, index, s.caption.slice(0, 18)); });
    c[id] = start;
    if (id === "twist") c.fix = phraseAt(timeline, index, "Fix: idempotency");
    if (id === "rule") c.sub = phraseAt(timeline, index, "aur subscribe");
  }
  c.end = timeline.totalFrames / timeline.fps;
  return c as EdCues;
}

export function edScene(c: EdCues, t: number): { name: string; from: number; to: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end };
}

export function edSfx(c: EdCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "chime" }, { at: .3, kind: "riser" }, { at: .9, kind: "thud" }];
  for (const id of VOICED.slice(1)) cues.push({ at: c[id], kind: "whoosh" });
  for (const name of ["hook.2", "problem.1", "event.1", "event.2", "broker.1", "broker.2", "tradeoff.1", "tradeoff.2", "failure.1", "failure.2", "twist.2"]) {
    cues.push({ at: c[name] + .15, kind: "pop" });
  }
  cues.push(
    { at: c["hook.1"] + 1.2, kind: "buzz" }, { at: c["problem.2"] + .3, kind: "buzz" }, { at: c["event.0"] + .4, kind: "thud" },
    { at: c["broker.0"] + .6, kind: "shimmer" }, { at: c["tradeoff.0"] + .5, kind: "shimmer" }, { at: c["failure.0"] + 1, kind: "buzz" },
    { at: c["twist.1"] + .3, kind: "buzz" }, { at: c.fix + 2.6, kind: "chime" },
    { at: c.sub + .2, kind: "tap" }, { at: c.sub + .45, kind: "chime" },
  );
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
