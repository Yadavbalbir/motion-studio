import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/** Phrase-locked cue times (s) for Day 7 · caching (Steam Christmas 2015). */
export interface CacheCues {
  date: number; other: number; details: number;
  hack: number; tag: number; topic: number;
  what: number; slow: number; copy: number; yahi: number;
  req: number; hit: number; miss: number; db: number; again: number;
  fb: number; billions: number; without: number;
  back: number; attack: number; rules: number; wrong: number;
  page: number; userB: number; gotYour: number; count: number;
  rule: number; key: number; ask: number; sub: number; end: number;
}

function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`Caching reel needs beat ${id}.`);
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

export function cacheCues(timeline: Timeline): CacheCues {
  const at = (id: string, words: string) => cueAt(timeline, id, words);
  return {
    date: at("hook", "25 December"), other: at("hook", "Aur kisi ko dikhta"), details: at("hook", "Kisi aur ka email"),
    hack: at("twist", "Hacker ne"), tag: at("twist", "Welcome to Day"), topic: at("twist", "Aaj ka topic"),
    what: at("what", "Pehle samjho"), slow: at("what", "Har request pe"), copy: at("what", "Toh jo data"), yahi: at("what", "Yahi hai cache"),
    req: at("hitmiss", "Request aayi"), hit: at("hitmiss", "Cache hit"), miss: at("hitmiss", "Cache miss"), db: at("hitmiss", "Database se lao"), again: at("hitmiss", "Agli baar"),
    fb: at("scale", "Facebook ka cache"), billions: at("scale", "billions requests"), without: at("scale", "Bina cache"),
    back: at("steam", "Ab wapas Steam"), attack: at("steam", "Christmas pe attack"), rules: at("steam", "Load kam karne"), wrong: at("steam", "Par ek galat"),
    page: at("leak", "Ab aapka personal"), userB: at("leak", "Agla user aaya"), gotYour: at("leak", "aur use mil gaya"), count: at("leak", "Lagbhag dedh"),
    rule: at("rule", "Rule: public"), key: at("rule", "Personal cache karna"), ask: at("rule", "Aapne kabhi"), sub: at("rule", "aur subscribe karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

/** 3D set on screen: 0 Christmas room, 1 cache road (what / hit-miss), 2 cache wall (scale), 3 store + shared cache (Steam / leak / rule). */
export function cacheSet(c: CacheCues, t: number): number {
  const plan: [number, number][] = [[c.what, 1], [c.fb, 2], [c.back, 3]];
  let set = 0;
  for (const [at, index] of plan) if (t >= at) set = index;
  return set;
}

export function cacheSfx(c: CacheCues): SfxCue[] {
  return [
    { at: .02, kind: "chime" },
    { at: c.other + .2, kind: "buzz" },
    { at: c.details + .1, kind: "pop" },
    { at: c.hack, kind: "whoosh" },
    { at: c.tag, kind: "whoosh" },
    { at: c.tag + .35, kind: "thud" },
    { at: c.what, kind: "whoosh" },
    { at: c.slow + .3, kind: "tap" },
    { at: c.copy + .4, kind: "pop" },
    { at: c.hit + .1, kind: "chime" },
    { at: c.miss + .1, kind: "buzz" },
    { at: c.db + .4, kind: "pop" },
    { at: c.again + .2, kind: "chime" },
    { at: c.fb, kind: "whoosh" },
    { at: c.billions + .2, kind: "riser" },
    { at: c.back, kind: "whoosh" },
    { at: c.attack + .3, kind: "thud" },
    { at: c.rules + .2, kind: "pop" },
    { at: c.wrong + .3, kind: "buzz" },
    { at: c.gotYour + .1, kind: "thud" },
    { at: c.count + .3, kind: "riser" },
    { at: c.rule, kind: "whoosh" },
    { at: c.key + .3, kind: "chime" },
    { at: c.ask, kind: "pop" },
    { at: c.sub + .2, kind: "tap" },
    { at: c.sub + .45, kind: "chime" },
  ];
}
