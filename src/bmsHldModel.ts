import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for the "Design BookMyShow" Short. Every logical section gets its start (c.hold) and every caption
 * segment its own cue (c["hold.1"]). Sections map onto the 8 voiced beats (Shorts cap). c.sub is the word "subscribe".
 */
export type BmsCues = Record<string, number> & { end: number; sub: number };

/** Logical sections of the script, in order. */
export const BEATS = ["hook", "req", "reads", "queue", "race", "hold", "pay", "events", "scale", "rule"] as const;
export type BeatId = (typeof BEATS)[number];
/** Voiced beats, in order. */
export const VOICED = ["hook", "reads", "queue", "race", "hold", "pay", "events", "rule"] as const;
/** Logical section → [voiced beat, first segment, segment count]. */
export const SECTIONS: Record<BeatId, [string, number, number]> = {
  hook: ["hook", 0, 2], req: ["hook", 2, 1], reads: ["reads", 0, 2], queue: ["queue", 0, 3], race: ["race", 0, 3],
  hold: ["hold", 0, 4], pay: ["pay", 0, 3], events: ["events", 0, 1], scale: ["events", 1, 1], rule: ["rule", 0, 3],
};

export const SCENES: [BeatId, string][] = [
  ["hook", "rush"], ["req", "req"], ["reads", "hld"], ["race", "seats"], ["pay", "hld"], ["scale", "scale"], ["rule", "recap"],
];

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

export function bmsCues(timeline: Timeline): BmsCues {
  const c: Record<string, number> = {};
  const seg: Record<string, number[]> = {};
  for (const id of VOICED) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`BookMyShow Short needs beat ${id}.`);
    const start = timeline.beats[index].startFrame / timeline.fps;
    seg[id] = timeline.reel.beats[index].captionSegments.map((s, k) => k === 0 ? start : phraseAt(timeline, index, s.caption.slice(0, 18)));
    if (id === "rule") c.sub = phraseAt(timeline, index, "aur subscribe");
    if (id === "hook") c.noDouble = phraseAt(timeline, index, "aur ek seat kabhi");
  }
  for (const id of BEATS) {
    const [beat, first, count] = SECTIONS[id];
    if (!seg[beat] || seg[beat].length < first + count) throw new Error(`BookMyShow section ${id} needs ${count} segments in ${beat}.`);
    for (let k = 0; k < count; k++) c[`${id}.${k}`] = seg[beat][first + k];
    c[id] = c[`${id}.0`];
  }
  c.end = timeline.totalFrames / timeline.fps;
  return c as BmsCues;
}

export function bmsScene(c: BmsCues, t: number): { name: string; from: number; to: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end };
}

export function bmsSfx(c: BmsCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "chime" }, { at: .3, kind: "riser" }, { at: .9, kind: "thud" }];
  for (const id of ["req", "reads", "race", "pay", "scale", "rule"]) cues.push({ at: c[id], kind: "whoosh" });
  for (const name of ["req.0", "noDouble", "reads.0", "reads.1", "queue.1", "queue.2", "hold.0", "hold.1", "pay.0", "pay.1", "pay.2",
    "events.0", "scale.0", "rule.0"]) {
    cues.push({ at: c[name] + .15, kind: "pop" });
  }
  cues.push(
    { at: c["queue.0"] + .3, kind: "riser" },
    { at: c["race.0"] + 1.2, kind: "tap" }, { at: c["race.2"] + .3, kind: "buzz" },
    { at: c["hold.2"] + .2, kind: "chime" }, { at: c["hold.2"] + .7, kind: "buzz" }, { at: c["hold.3"] + .8, kind: "shimmer" },
    { at: c.sub + .2, kind: "tap" }, { at: c.sub + .45, kind: "chime" },
  );
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
