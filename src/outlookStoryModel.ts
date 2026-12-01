import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/** Phrase-locked cue times (s) for the long Outlook outage story. */
export interface OutlookStoryCues {
  open: number; nothing: number; refresh: number; calendar: number; world: number; day: number;
  hack: number; look: number; date: number; requests: number; gate: number; maint: number; off: number;
  night: number; teams: number; normal: number; morning: number; peak: number; wake: number;
  july: number; hidden: number; load: number; fight: number; cpu: number; why: number; old: number; newer: number;
  asli: number; stop: number; split: number; more: number; region: number; same: number; world2: number;
  name: number; restart: number; on: number; flood: number; health: number; tik: number; rollback: number;
  found: number; revert: number; five: number; s1: number; s2: number; s3: number; s4: number; s5: number; groups: number; offices: number;
  plan: number; ramp: number; local: number; testing: number; cta: number; follow: number; end: number;
}

/** Absolute start (s) of the aligned caption text `words`; falls back to its position in a silent storyboard. */
function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`Outlook story reel needs beat ${id}.`);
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

export function outlookStoryCues(timeline: Timeline): OutlookStoryCues {
  const at = (id: string, words: string) => cueAt(timeline, id, words);
  return {
    open: at("setting", "Office pahunch"), nothing: at("setting", "aur kuch bhi"), refresh: at("setting", "Refresh. Phir"),
    calendar: at("setting", "Na mail"), world: at("setting", "Aur yeh kisi"), day: at("setting", "Lagbhag ek poora"),
    hack: at("gate", "Hack nahi"), look: at("gate", "Is wale outage"), date: at("gate", "12 November"),
    requests: at("gate", "Outlook ki requests"), gate: at("gate", "jaise building"), maint: at("gate", "Us din routine"), off: at("gate", "lagbhag 14%"),
    night: at("trigger", "Pichhli raat"), teams: at("trigger", "Teams ka traffic"), normal: at("trigger", "Aisa failover"),
    morning: at("trigger", "Par subah"), peak: at("trigger", "traffic peak"), wake: at("trigger", "aur ek bug"),
    july: at("bug", "July mein in"), hidden: at("bug", "Usme chhupi"), load: at("bug", "load badhe"), fight: at("bug", "sab ek hi lock"),
    cpu: at("bug", "aur CPU"), why: at("bug", "Test mein kyun"), old: at("bug", "Test purani"), newer: at("bug", "Bug nayi"),
    asli: at("cascade", "Ab asli"), stop: at("cascade", "Kuch servers ruke"), split: at("cascade", "unka traffic"), more: at("cascade", "Har server pe"),
    region: at("cascade", "Region bhar"), same: at("cascade", "wahan bhi"), world2: at("cascade", "Do ghante"),
    name: at("attempts", "Isse kehte"), restart: at("attempts", "Engineers ne"), on: at("attempts", "Server on hota"), flood: at("attempts", "kyunki line"),
    health: at("attempts", "Health checks"), tik: at("attempts", "par recovery"), rollback: at("attempts", "Rollback bhi"),
    found: at("fix", "Ghanton baad"), revert: at("fix", "Fix: July"), five: at("fix", "Har server pe paanch"),
    s1: at("fix", "traffic se bahar"), s2: at("fix", "restart, patch"), s3: at("fix", "patch, phir"), s4: at("fix", "phir restart, phir"), s5: at("fix", "phir wapas"),
    groups: at("fix", "Yeh servers ke"), offices: at("fix", "pehle wahan"),
    plan: at("cta", "Aage ke liye"), ramp: at("cta", "server wapas aaye"), local: at("cta", "failover sirf"), testing: at("cta", "aur testing"),
    cta: at("cta", "Us din aapka"), follow: at("cta", "aur follow karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

/** Which 3D set is on screen: 0 office, 1 globe, 2 gate campus, 3 chip + lab, 4 data centre. */
export function storySet(c: OutlookStoryCues, t: number): number {
  const plan: [number, number][] = [
    [c.world, 1], [c.hack, 2], [c.july, 3], [c.asli, 4], [c.region, 1], [c.name, 4], [c.found, 3], [c.five, 4],
    [c.offices, 1], [c.plan, 4], [c.local, 1], [c.testing, 3], [c.cta, 0],
  ];
  let set = 0;
  for (const [at, index] of plan) if (t >= at) set = index;
  return set;
}

/** Data-centre servers (24 = 4 capacity units × 6): the time each one stops during the cascade, seeded and spreading. */
export const DC_UNITS = 4, DC_PER = 6;
export function failTimes(c: OutlookStoryCues): number[] {
  const n = DC_UNITS * DC_PER;
  const first = new Set([3, 14]);
  const start = c.split + .3, window = Math.max(.6, c.region - .25 - start);
  return Array.from({ length: n }, (_, i) => {
    if (first.has(i)) return c.stop + .25;
    if (i === 20 || i === 9) return Infinity; // a few still standing when the region overflows
    const order = (i * 7 + 3) % n / n;
    return start + order * window;
  });
}

export function outlookStorySfx(c: OutlookStoryCues): SfxCue[] {
  return [
    { at: .02, kind: "whoosh" },
    { at: c.nothing + .2, kind: "buzz" },
    ...[0, 1].map((i) => ({ at: c.refresh + .1 + i * .55, kind: "tap" as const })),
    { at: c.world, kind: "whoosh" },
    { at: c.day + .2, kind: "riser" },
    { at: c.hack, kind: "thud" },
    { at: c.look, kind: "whoosh" },
    { at: c.gate + .2, kind: "pop" },
    { at: c.off + .2, kind: "thud" },
    { at: c.night, kind: "whoosh" },
    { at: c.teams + .3, kind: "shimmer" },
    { at: c.morning, kind: "chime" },
    { at: c.peak + .2, kind: "riser" },
    { at: c.wake + .3, kind: "buzz" },
    { at: c.july, kind: "whoosh" },
    { at: c.fight + .2, kind: "buzz" },
    { at: c.cpu + .3, kind: "thud" },
    { at: c.old + .2, kind: "chime" },
    { at: c.newer + .4, kind: "buzz" },
    { at: c.asli, kind: "riser" },
    { at: c.stop + .25, kind: "thud" },
    { at: c.split + .2, kind: "whoosh" },
    { at: c.more + .3, kind: "thud" },
    { at: c.region, kind: "whoosh" },
    { at: c.world2 + .3, kind: "thud" },
    { at: c.name, kind: "riser" },
    { at: c.on + .1, kind: "chime" },
    { at: c.flood + .2, kind: "thud" },
    { at: c.health + .2, kind: "pop" },
    { at: c.rollback + .2, kind: "buzz" },
    { at: c.found, kind: "whoosh" },
    { at: c.revert + .3, kind: "chime" },
    ...[c.s1, c.s2, c.s3, c.s4, c.s5].map((at) => ({ at: at + .05, kind: "pop" as const })),
    { at: c.groups + .2, kind: "whoosh" },
    { at: c.offices + .3, kind: "chime" },
    { at: c.plan, kind: "whoosh" },
    { at: c.ramp + .2, kind: "pop" },
    { at: c.local + .2, kind: "pop" },
    { at: c.testing + .2, kind: "pop" },
    { at: c.cta, kind: "whoosh" },
    { at: c.cta + .5, kind: "pop" },
    { at: c.follow + .2, kind: "tap" },
    { at: c.follow + .45, kind: "chime" },
  ];
}
