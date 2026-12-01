import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for the "Design Blinkit in 60 seconds" Short. Every beat gets its start (c.geo) and every caption
 * segment its own cue: c["geo.1"] is the start of the second segment of beat geo. c.sub is the word "subscribe".
 */
export type BlinkitCues = Record<string, number> & { end: number; sub: number };

/** Logical sections of the script, in order. Shorts are capped at 8 voice requests, so some share one voiced beat. */
export const BEATS = ["hook", "req", "stores", "geo", "catalog", "race", "atomic", "events", "track", "scale", "rule"] as const;
export type BeatId = (typeof BEATS)[number];
/** Voiced beats, in order. */
export const VOICED = ["hook", "stores", "geo", "race", "atomic", "events", "track", "rule"] as const;
/** Logical section → [voiced beat, first segment, segment count]. */
export const SECTIONS: Record<BeatId, [string, number, number]> = {
  hook: ["hook", 0, 2], req: ["hook", 2, 3], stores: ["stores", 0, 3], geo: ["geo", 0, 3], catalog: ["geo", 3, 3],
  race: ["race", 0, 3], atomic: ["atomic", 0, 4], events: ["events", 0, 3], track: ["track", 0, 3], scale: ["track", 3, 2],
  rule: ["rule", 0, 3],
};

export const SCENES: [BeatId, string][] = [
  ["hook", "hook"], ["req", "req"], ["stores", "city"], ["geo", "hld"], ["race", "race"], ["events", "hld"],
  ["scale", "scale"], ["rule", "recap"],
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

export function blinkitCues(timeline: Timeline): BlinkitCues {
  const c: Record<string, number> = {};
  const seg: Record<string, number[]> = {};
  for (const id of VOICED) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`Blinkit Short needs beat ${id}.`);
    const start = timeline.beats[index].startFrame / timeline.fps;
    seg[id] = timeline.reel.beats[index].captionSegments.map((s, k) => k === 0 ? start : phraseAt(timeline, index, s.caption.slice(0, 18)));
    if (id === "rule") c.sub = phraseAt(timeline, index, "aur subscribe");
  }
  for (const id of BEATS) {
    const [beat, first, count] = SECTIONS[id];
    if (!seg[beat] || seg[beat].length < first + count) throw new Error(`Blinkit section ${id} needs ${count} segments in ${beat}.`);
    for (let k = 0; k < count; k++) c[`${id}.${k}`] = seg[beat][first + k];
    c[id] = c[`${id}.0`];
  }
  c.end = timeline.totalFrames / timeline.fps;
  return c as BlinkitCues;
}

export function blinkitScene(c: BlinkitCues, t: number): { name: string; from: number; to: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end };
}

export function blinkitSfx(c: BlinkitCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "chime" }, { at: .3, kind: "riser" }];
  for (const id of ["req", "stores", "geo", "race", "events", "scale", "rule"]) cues.push({ at: c[id], kind: "whoosh" });
  for (const name of ["req.0", "req.1", "req.2", "stores.1", "stores.2", "geo.0", "geo.1", "geo.2", "catalog.0", "catalog.2",
    "atomic.0", "atomic.1", "events.0", "events.1", "track.0", "track.1", "scale.0", "rule.0"]) {
    cues.push({ at: c[name] + .15, kind: "pop" });
  }
  cues.push(
    { at: c["race.1"] + .5, kind: "tap" }, { at: c["race.2"] + .4, kind: "buzz" },
    { at: c["atomic.2"] + .2, kind: "chime" }, { at: c["atomic.2"] + .7, kind: "buzz" },
    { at: c["scale.1"] + .5, kind: "thud" }, { at: c.sub + .2, kind: "tap" }, { at: c.sub + .45, kind: "chime" },
  );
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
