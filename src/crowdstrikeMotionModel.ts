import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

export interface CrowdstrikeCues {
  open: number; wajah: number; lakh: number; tag: number;
  cs: number; hands: number; kernel: number;
  update: number; sends: number; file: number; config: number;
  says21: number; only20: number; search: number; blue: number;
  real: number; all: number; revert: number;
  never: number; one: number; ten: number; hundred: number; broke: number;
  pir: number; stagger: number; delta: number;
  rule: number; interview: number; next: number; follow: number; end: number;
}

/** Absolute start (s) of the aligned caption containing `words`; falls back to its position in a silent storyboard. */
function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`CrowdStrike motion reel needs beat ${id}.`);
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

export function crowdstrikeCues(timeline: Timeline): CrowdstrikeCues {
  const at = (id: string, words: string) => cueAt(timeline, id, words);
  return {
    open: at("cold-open", "19 July"), wajah: at("cold-open", "Aur wajah"), lakh: at("cold-open", "Microsoft ke hisaab"), tag: at("cold-open", "Welcome to Day"),
    cs: at("company", "Dekho, yeh hai"), hands: at("company", "Badi companies"), kernel: at("company", "Inka software"),
    update: at("update", "Subah 4:09"), sends: at("update", "CrowdStrike ek chhoti"), file: at("update", "Channel File 291"), config: at("update", "Code bhi nahi"),
    says21: at("bug", "File kehti hai"), only20: at("bug", "Lekin code ke paas"), search: at("bug", "Code ne 21st"), blue: at("bug", "Aur Windows ne"),
    real: at("mistake", "Lekin asli galti"), all: at("mistake", "Asli galti yeh"), revert: at("mistake", "78 minute"),
    never: at("canary", "Isiliye badi"), one: at("canary", "Pehle 1%"), ten: at("canary", "Phir 10%"), hundred: at("canary", "Phir sab"), broke: at("canary", "Kuch toota"),
    pir: at("proof", "Baad mein CrowdStrike"), stagger: at("proof", "ab staggered"), delta: at("proof", "Aur sirf Delta"),
    rule: at("rule", "Rule simple hai"), interview: at("rule", "Interview mein"), next: at("rule", "Day 5 kal"), follow: at("rule", "Follow karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

export function crowdstrikeSfx(c: CrowdstrikeCues): SfxCue[] {
  return [
    { at: .02, kind: "thud" },
    ...[0, 1, 2, 3].map((i) => ({ at: .4 + i * .45, kind: "key" as const })),
    { at: c.wajah + .4, kind: "pop" },
    { at: c.lakh, kind: "buzz" },
    { at: c.tag, kind: "whoosh" },
    { at: c.tag + .35, kind: "thud" },
    { at: c.cs, kind: "whoosh" },
    { at: c.kernel + .3, kind: "shimmer" },
    { at: c.update, kind: "whoosh" },
    { at: c.sends + .3, kind: "pop" },
    { at: c.file, kind: "tap" },
    { at: c.says21, kind: "whoosh" },
    ...Array.from({ length: 6 }, (_, i) => ({ at: c.only20 + .2 + i * .14, kind: "key" as const })),
    { at: c.search + .5, kind: "riser" },
    { at: c.blue, kind: "thud" },
    { at: c.blue + .1, kind: "buzz" },
    { at: c.real - .3, kind: "riser" },
    { at: c.real, kind: "whoosh" },
    { at: c.all + .4, kind: "buzz" },
    { at: c.revert, kind: "tap" },
    { at: c.never, kind: "whoosh" },
    { at: c.one + .2, kind: "pop" },
    { at: c.ten + .1, kind: "pop" },
    { at: c.hundred + .1, kind: "shimmer" },
    { at: c.broke + .1, kind: "buzz" },
    { at: c.broke + .9, kind: "chime" },
    { at: c.pir, kind: "whoosh" },
    { at: c.stagger + .3, kind: "pop" },
    { at: c.delta + .3, kind: "thud" },
    { at: c.rule, kind: "whoosh" },
    { at: c.rule + .4, kind: "pop" },
    { at: c.next, kind: "chime" },
    { at: c.follow, kind: "whoosh" },
    { at: c.follow + .5, kind: "pop" },
    { at: c.follow + 1.1, kind: "tap" },
  ];
}
