import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

export interface DistributedCues {
  hook: number; record: number; tag: number;
  pov: number; rush: number; crash: number;
  lb: number; up: number; pressure: number;
  replicas: number; failover: number; tooBig: number;
  shard: number; split: number; congrats: number;
  boss: number; lost: number;
  partition: number; choice: number; allow: number; cap: number;
  rule: number; loop: number; cta: number; follow: number; end: number;
}

/** Absolute start (s) of the aligned caption containing `words`; falls back to its position in a silent storyboard. */
function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`Distributed motion reel needs beat ${id}.`);
  if (timed.captions) {
    const cue = timed.captions.find((entry) => entry.text.includes(words));
    if (!cue) throw new Error(`Missing motion cue "${words}" in ${id}.`);
    // Words mid-caption (one aligned group can hold two sentences) start proportionally later.
    const inside = cue.text.indexOf(words) / cue.text.length * (cue.endFrame - cue.startFrame);
    return (timed.startFrame + cue.startFrame + inside) / timeline.fps;
  }
  const caption = timeline.reel.beats[index].caption;
  const at = caption.indexOf(words);
  if (at < 0) throw new Error(`Missing motion cue "${words}" in ${id}.`);
  return (timed.startFrame + at / caption.length * timed.durationFrames * .9) / timeline.fps;
}

/** Shot times come from the aligned captions, so scene, kinetic type and SFX share one clock. */
export function distributedCues(timeline: Timeline): DistributedCues {
  const choice = cueAt(timeline, "cap-call", "Booking roko");
  const cap = cueAt(timeline, "cap-call", "Yahi hai CAP");
  return {
    hook: cueAt(timeline, "one-minute-record", "Ek minute mein"),
    record: cueAt(timeline, "one-minute-record", "Ye IRCTC"),
    tag: cueAt(timeline, "one-minute-record", "Welcome to Day"),
    pov: cueAt(timeline, "pov-one-server", "Chalo, aap"),
    rush: cueAt(timeline, "pov-one-server", "10 AM, Tatkal"),
    crash: cueAt(timeline, "pov-one-server", "10:01"),
    lb: cueAt(timeline, "fix-load-balancer", "Fix one"),
    up: cueAt(timeline, "fix-load-balancer", "Site wapas"),
    pressure: cueAt(timeline, "fix-load-balancer", "Par ab database"),
    replicas: cueAt(timeline, "fix-replicas", "Fix two"),
    failover: cueAt(timeline, "fix-replicas", "Ek down"),
    tooBig: cueAt(timeline, "fix-replicas", "Par data ab"),
    shard: cueAt(timeline, "fix-sharding", "Fix three"),
    split: cueAt(timeline, "fix-sharding", "Data ko trains"),
    congrats: cueAt(timeline, "fix-sharding", "Congrats"),
    boss: cueAt(timeline, "network-boss", "Par ab aata"),
    lost: cueAt(timeline, "network-boss", "Ek message lost"),
    partition: cueAt(timeline, "cap-call", "Network toota"),
    // "Ya chalne do" shares one aligned caption with "Booking roko", so it sits halfway to the CAP line.
    choice, allow: choice + (cap - choice) * .5, cap,
    rule: cueAt(timeline, "your-call", "Rule: ek"),
    loop: cueAt(timeline, "your-call", "Ab aap jaante"),
    cta: cueAt(timeline, "your-call", "Aap hote"),
    follow: cueAt(timeline, "your-call", "aur follow karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

export function distributedSfx(c: DistributedCues): SfxCue[] {
  const ticks = Array.from({ length: 6 }, (_, i) => ({ at: c.hook + .2 + i * .15, kind: "key" as const }));
  return [
    { at: .02, kind: "whoosh" },
    ...ticks,
    { at: c.record + .2, kind: "pop" },
    { at: c.tag, kind: "whoosh" },
    { at: c.tag + .35, kind: "thud" },
    { at: c.pov, kind: "whoosh" },
    { at: c.pov + .4, kind: "pop" },
    { at: c.rush - .5, kind: "riser" },
    { at: c.rush + .2, kind: "key" },
    { at: c.crash, kind: "thud" },
    { at: c.crash + .15, kind: "buzz" },
    { at: c.lb, kind: "whoosh" },
    ...[0, 1, 2, 3].map((i) => ({ at: c.lb + .45 + i * .16, kind: "pop" as const })),
    { at: c.up + .1, kind: "chime" },
    { at: c.pressure + .3, kind: "buzz" },
    { at: c.replicas, kind: "whoosh" },
    { at: c.replicas + .5, kind: "pop" },
    { at: c.replicas + .7, kind: "pop" },
    { at: c.failover + .1, kind: "thud" },
    { at: c.failover + .55, kind: "chime" },
    { at: c.tooBig, kind: "riser" },
    { at: c.shard, kind: "whoosh" },
    { at: c.shard + .4, kind: "thud" },
    ...[0, 1, 2].map((i) => ({ at: c.split + .3 + i * .22, kind: "pop" as const })),
    { at: c.congrats, kind: "whoosh" },
    { at: c.congrats + .3, kind: "shimmer" },
    { at: c.boss - .6, kind: "riser" },
    { at: c.boss + .1, kind: "thud" },
    { at: c.lost + .6, kind: "buzz" },
    { at: c.partition, kind: "thud" },
    { at: c.partition + .2, kind: "whoosh" },
    { at: c.choice + .2, kind: "tap" },
    { at: c.allow + .3, kind: "tap" },
    { at: c.allow + .9, kind: "buzz" },
    { at: c.cap, kind: "thud" },
    { at: c.cap + .4, kind: "chime" },
    { at: c.rule, kind: "whoosh" },
    { at: c.loop + .3, kind: "pop" },
    { at: c.cta, kind: "whoosh" },
    { at: c.cta + .5, kind: "pop" },
    { at: c.follow + .2, kind: "tap" },
    { at: c.follow + .45, kind: "chime" },
  ];
}
