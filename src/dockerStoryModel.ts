import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/** Phrase-locked cue times (s) for the Day 6 Docker origin story. */
export interface DockerCues {
  lap: number; deploy: number; line: number; truck: number; year: number;
  tag: number; topic: number; port: number;
  d37: number; bales: number; wait: number; workers: number; shapes: number;
  idea: number; april: number; ship: number; fifty: number; cost: number;
  soft: number; lib: number; same: number; need: number;
  march: number; talk: number; title: number; open: number; name: number;
  pack: number; run: number; vm: number; kernel: number; fast: number;
  rename: number; whale: number; next: number; follow: number; end: number;
}

/** Absolute start (s) of the aligned caption text `words`; falls back to its position in a silent storyboard. */
function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`Docker reel needs beat ${id}.`);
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

export function dockerCues(timeline: Timeline): DockerCues {
  const at = (id: string, words: string) => cueAt(timeline, id, words);
  return {
    lap: at("hook", "Aapke laptop pe app"), deploy: at("hook", "Server pe deploy"), line: at("hook", "Wahi famous"),
    truck: at("hook", "Iska solution"), year: at("hook", "1937 mein"),
    tag: at("day", "Welcome to Day"), topic: at("day", "Aaj ka topic"), port: at("day", "Aur kahani"),
    d37: at("dock", "1937. Malcom"), bales: at("dock", "cotton ke bales"), wait: at("dock", "Ghanton wait"),
    workers: at("dock", "Workers ek ek"), shapes: at("dock", "Har saaman"),
    idea: at("box", "Use idea aaya"), april: at("box", "April 1956"), ship: at("box", "Ideal X naam"),
    fifty: at("box", "58 containers"), cost: at("box", "Ek ton load"),
    soft: at("software", "Ab software dekho"), lib: at("software", "Library alag"), same: at("software", "Code wahi"), need: at("software", "Software ko bhi"),
    march: at("talk", "March 2013"), talk: at("talk", "PyCon mein"), title: at("talk", "The future of Linux"),
    open: at("talk", "Kuch hi dinon"), name: at("talk", "Naam: Docker"),
    pack: at("how", "Idea wahi dabba"), run: at("how", "Us image se"), vm: at("how", "Virtual machine"),
    kernel: at("how", "Container host ka"), fast: at("how", "aur seconds"),
    rename: at("cta", "Aur October 2013"), whale: at("cta", "Isliye logo"), next: at("cta", "Kal Day 7"), follow: at("cta", "Subscribe karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

/** Which 3D set is on screen: 0 desk, 1 dock (1937 / 1956), 2 software mismatch, 3 PyCon stage, 4 image → containers, 5 VM vs containers, 6 sea + whale. */
export function dockerSet(c: DockerCues, t: number): number {
  const plan: [number, number][] = [[c.truck, 1], [c.soft, 2], [c.march, 3], [c.pack, 4], [c.vm, 5], [c.rename, 6], [c.next, 0]];
  let set = 0;
  for (const [at, index] of plan) if (t >= at) set = index;
  return set;
}

/** How many of the 58 containers are aboard at time t (fills during "58 containers…"). */
export function boxesAboard(c: DockerCues, t: number): number {
  if (t < c.ship) return 0;
  const span = Math.max(1, c.cost - c.ship);
  return Math.min(58, Math.round(58 * Math.min(1, (t - c.ship) / span)));
}

export function dockerSfx(c: DockerCues): SfxCue[] {
  return [
    { at: .02, kind: "whoosh" },
    { at: c.deploy + .1, kind: "whoosh" },
    { at: c.deploy + .9, kind: "buzz" },
    { at: c.truck, kind: "riser" },
    { at: c.tag, kind: "whoosh" },
    { at: c.tag + .35, kind: "thud" },
    { at: c.port, kind: "whoosh" },
    { at: c.wait + .1, kind: "tap" },
    ...[0, 1, 2].map((i) => ({ at: c.workers + .2 + i * .45, kind: "thud" as const })),
    { at: c.idea, kind: "chime" },
    { at: c.april + .2, kind: "whoosh" },
    { at: c.fifty + .2, kind: "pop" },
    { at: c.cost + .4, kind: "chime" },
    { at: c.soft, kind: "whoosh" },
    { at: c.lib + .2, kind: "buzz" },
    { at: c.need + .3, kind: "shimmer" },
    { at: c.march, kind: "whoosh" },
    { at: c.talk + .2, kind: "tap" },
    { at: c.open + .3, kind: "riser" },
    { at: c.name + .2, kind: "chime" },
    { at: c.pack, kind: "whoosh" },
    ...[0, 1, 2].map((i) => ({ at: c.pack + .5 + i * .3, kind: "pop" as const })),
    { at: c.run + .3, kind: "chime" },
    { at: c.vm, kind: "thud" },
    { at: c.kernel + .2, kind: "shimmer" },
    { at: c.fast + .1, kind: "pop" },
    { at: c.rename, kind: "whoosh" },
    { at: c.whale + .2, kind: "shimmer" },
    { at: c.next, kind: "whoosh" },
    { at: c.next + .5, kind: "pop" },
    { at: c.follow + .2, kind: "tap" },
    { at: c.follow + .45, kind: "chime" },
  ];
}
