import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/** Phrase-locked cue times (s) for the Uber geo-sharding Short. */
export const UBER_PHRASES = {
  q: ["hook", "Phir bhi"],
  load: ["load", "Har driver"], million: ["load", "Uber ne apna"], one: ["load", "Ek server"],
  cut: ["cells", "Solution"], id: ["cells", "Har cell ka"], h3: ["cells", "Uber ka open"],
  key: ["shard", "Yahi cell"], owner: ["shard", "Har server sirf"], area: ["shard", "Aapke area"],
  book: ["match", "Aap ride"], nearby: ["match", "System sirf"], eta: ["match", "Phir ETA"],
  ring: ["ring", "Kaunsa cell"], add: ["ring", "Naya server"], gire: ["ring", "ya ek server gire"], shift: ["ring", "sirf uske"],
  dc: ["twist", "Ab twist"], digest: ["twist", "Uber driver ke"], backup: ["twist", "Backup data"],
  rule: ["rule", "Rule simple"], interview: ["rule", "Interview mein"], ask: ["rule", "Agla kaunsa"], sub: ["rule", "aur subscribe"],
} as const;

export type UberCues = Record<keyof typeof UBER_PHRASES, number> & { end: number };
export const UBER_ORDER = Object.keys(UBER_PHRASES) as (keyof typeof UBER_PHRASES)[];

function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`Uber reel needs beat ${id}.`);
  if (timed.captions) {
    const cue = timed.captions.find((entry) => entry.text.includes(words));
    if (!cue) throw new Error(`Missing motion cue "${words}" in ${id}.`);
    const inside = cue.text.indexOf(words) / cue.text.length * (cue.endFrame - cue.startFrame);
    return (timed.startFrame + cue.startFrame + inside) / timeline.fps;
  }
  const caption = timeline.reel.beats[index].caption;
  const at = caption.indexOf(words);
  if (at < 0) throw new Error(`Missing motion cue "${words}" in ${id}.`);
  return (timed.startFrame + at / caption.length * timed.durationFrames * .9) / timeline.fps;
}

export function uberCues(timeline: Timeline): UberCues {
  const c = {} as Record<string, number>;
  for (const name of UBER_ORDER) { const [id, words] = UBER_PHRASES[name]; c[name] = cueAt(timeline, id, words); }
  c.end = timeline.totalFrames / timeline.fps;
  return c as UberCues;
}

/** Scene on screen: map (hook → match), ring, data centers, rule. */
export function uberScene(c: UberCues, t: number): "map" | "ring" | "dc" | "rule" {
  if (t >= c.rule) return "rule";
  if (t >= c.dc) return "dc";
  if (t >= c.ring) return "ring";
  return "map";
}

export function uberSfx(c: UberCues): SfxCue[] {
  const cues: SfxCue[] = [
    { at: .02, kind: "chime" }, { at: .3, kind: "riser" }, { at: c.q + .1, kind: "thud" },
    { at: c.load + .2, kind: "tap" }, { at: c.million + .3, kind: "riser" }, { at: c.one + .5, kind: "buzz" },
    { at: c.cut, kind: "whoosh" }, { at: c.id + .2, kind: "pop" }, { at: c.h3 + .3, kind: "chime" },
    { at: c.key + .1, kind: "pop" }, { at: c.owner + .2, kind: "tap" }, { at: c.area + .2, kind: "pop" },
    { at: c.book + .1, kind: "tap" }, { at: c.nearby + .4, kind: "pop" }, { at: c.eta + .6, kind: "chime" },
    { at: c.ring, kind: "whoosh" }, { at: c.add + .3, kind: "pop" }, { at: c.gire + .3, kind: "buzz" }, { at: c.shift + .2, kind: "chime" },
    { at: c.dc, kind: "whoosh" }, { at: c.dc + 1.1, kind: "thud" }, { at: c.digest + .4, kind: "pop" },
    { at: c.backup + .4, kind: "buzz" }, { at: c.backup + 1.6, kind: "chime" },
    { at: c.rule, kind: "whoosh" }, { at: c.interview + .2, kind: "pop" }, { at: c.ask, kind: "pop" },
    { at: c.sub + .2, kind: "tap" }, { at: c.sub + .45, kind: "chime" },
  ];
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
