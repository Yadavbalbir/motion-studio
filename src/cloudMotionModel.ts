import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

export interface CloudCues {
  hook: number; reveal: number; cab: number; chipsToo: number;
  ban: number; noShip: number;
  why: number; dc: number; remote: number;
  cloud: number; login: number; still: number;
  location: number; who: number;
  rule: number; license: number;
  hard: number; kyc: number; verify: number;
  ask: number; cta: number; follow: number; end: number;
}

/** Absolute start (s) of `words` in the aligned captions, offset proportionally inside a merged caption. */
function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`Cloud motion reel needs beat ${id}.`);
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

export function cloudCues(timeline: Timeline): CloudCues {
  return {
    hook: cueAt(timeline, "cab-hook", "Nvidia ke CEO"),
    reveal: cueAt(timeline, "cab-hook", "ki dekho"),
    cab: cueAt(timeline, "cab-hook", "Gaadi khareed"),
    chipsToo: cueAt(timeline, "cab-hook", "AI chips ke saath"),
    ban: cueAt(timeline, "export-license", "October 2022"),
    noShip: cueAt(timeline, "export-license", "Matlab chip"),
    why: cueAt(timeline, "third-country", "Par chip ko"),
    dc: cueAt(timeline, "third-country", "Reports ke"),
    remote: cueAt(timeline, "third-country", "aur Chinese companies"),
    cloud: cueAt(timeline, "cloud-rent", "Yahi hai cloud"),
    login: cueAt(timeline, "cloud-rent", "Internet pe login"),
    still: cueAt(timeline, "cloud-rent", "Chip ek inch"),
    location: cueAt(timeline, "location-vs-user", "Export rules"),
    who: cueAt(timeline, "location-vs-user", "Par cloud mein"),
    rule: cueAt(timeline, "new-rule", "16 November"),
    license: cueAt(timeline, "new-rule", "ab Singapore"),
    hard: cueAt(timeline, "know-customer", "Par cloud ko lock"),
    kyc: cueAt(timeline, "know-customer", "Isliye asli fix"),
    verify: cueAt(timeline, "know-customer", "data center ko pata"),
    ask: cueAt(timeline, "your-take", "Cloud ko export"),
    cta: cueAt(timeline, "your-take", "Haan ya na"),
    follow: cueAt(timeline, "your-take", "aur follow karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

export function cloudSfx(c: CloudCues): SfxCue[] {
  return [
    { at: .02, kind: "whoosh" },
    { at: c.hook + .3, kind: "pop" },
    { at: c.reveal, kind: "riser" },
    { at: c.reveal + .6, kind: "thud" },
    { at: c.cab, kind: "whoosh" },
    { at: c.cab + .5, kind: "buzz" },
    { at: c.cab + 1.3, kind: "chime" },
    { at: c.chipsToo, kind: "whoosh" },
    { at: c.ban, kind: "whoosh" },
    { at: c.ban + .5, kind: "key" },
    { at: c.noShip + .6, kind: "thud" },
    { at: c.noShip + .7, kind: "buzz" },
    { at: c.why, kind: "whoosh" },
    { at: c.dc + .6, kind: "thud" },
    { at: c.dc + 1.1, kind: "chime" },
    { at: c.remote + .3, kind: "pop" },
    { at: c.cloud, kind: "whoosh" },
    ...[0, 1, 2, 3].map((i) => ({ at: c.cloud + .6 + i * .18, kind: "key" as const })),
    { at: c.login + .2, kind: "tap" },
    { at: c.still + .2, kind: "shimmer" },
    { at: c.location, kind: "whoosh" },
    { at: c.location + .4, kind: "pop" },
    { at: c.who + .3, kind: "riser" },
    { at: c.who + .9, kind: "pop" },
    { at: c.rule, kind: "whoosh" },
    { at: c.license, kind: "thud" },
    { at: c.license + .25, kind: "chime" },
    { at: c.hard, kind: "whoosh" },
    ...[0, 1, 2].map((i) => ({ at: c.hard + .5 + i * .3, kind: "pop" as const })),
    { at: c.kyc, kind: "riser" },
    { at: c.kyc + .6, kind: "shimmer" },
    { at: c.verify + .4, kind: "buzz" },
    { at: c.verify + 1.0, kind: "chime" },
    { at: c.ask, kind: "whoosh" },
    { at: c.ask + .4, kind: "pop" },
    { at: c.follow + .2, kind: "tap" },
    { at: c.follow + .45, kind: "chime" },
  ];
}
