import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

export interface OutlookCues {
  open: number; office: number; inbox: number;
  hack: number; july: number; question: number;
  fix: number; pass: number; weak: number; prod: number;
  three: number; teams: number; off: number; wake: number;
  fall: number; next: number; eighty: number; cascade: number;
  restart: number; again: number; rollback: number; fixfix: number;
  rule: number; shed: number; slow: number; test: number;
  cta: number; follow: number; end: number;
}

/** Absolute start (s) of the aligned caption containing `words`; falls back to its position in a silent storyboard. */
function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`Outlook motion reel needs beat ${id}.`);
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

export function outlookCues(timeline: Timeline): OutlookCues {
  const at = (id: string, words: string) => cueAt(timeline, id, words);
  return {
    open: at("setting", "12 November"), office: at("setting", "Lakhon log"), inbox: at("setting", "aur inbox"),
    hack: at("twist", "Hack nahi"), july: at("twist", "Ek bug tha"), question: at("twist", "Sawaal yeh hai"),
    fix: at("tests", "Microsoft ne July"), pass: at("tests", "Load test pass"), weak: at("tests", "Lekin test machines"), prod: at("tests", "Production ki nayi"),
    three: at("trigger", "teen cheezein"), teams: at("trigger", "Teams ka traffic"), off: at("trigger", "Pehle se 14%"), wake: at("trigger", "Load badha"),
    fall: at("cascade", "Ek server gira"), next: at("cascade", "Woh bhi gira"), eighty: at("cascade", "Do ghante"), cascade: at("cascade", "Isse kehte hain"),
    restart: at("restart", "Servers wapas on"), again: at("restart", "aur woh phir gir"), rollback: at("restart", "Rollback bhi nahi"), fixfix: at("restart", "Fix ka fix"),
    rule: at("rule", "Rule: failover"), shed: at("rule", "Load shedding karo"), slow: at("rule", "aur servers dheere"), test: at("rule", "Aur test wahi"),
    cta: at("cta", "Us din aapka"), follow: at("cta", "aur follow karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

/** Moment each of the 12 gateway servers topples in the cascade (indices 2 and 9 are already dark). */
export function dominoTimes(c: OutlookCues): number[] {
  const span = (c.eighty + .6) - (c.fall + .3);
  return Array.from({ length: 12 }, (_, i) => c.fall + .3 + i / 11 * span);
}

export function outlookSfx(c: OutlookCues): SfxCue[] {
  return [
    { at: .02, kind: "whoosh" },
    { at: c.inbox + .2, kind: "buzz" },
    { at: c.hack, kind: "thud" },
    { at: c.july + .3, kind: "pop" },
    { at: c.question, kind: "riser" },
    { at: c.fix, kind: "whoosh" },
    { at: c.pass + .1, kind: "chime" },
    { at: c.prod + .4, kind: "buzz" },
    { at: c.three, kind: "whoosh" },
    { at: c.teams + .2, kind: "shimmer" },
    { at: c.off + .2, kind: "thud" },
    { at: c.wake + .3, kind: "riser" },
    ...dominoTimes(c).filter((_, i) => i % 2 === 0).map((at) => ({ at, kind: "thud" as const })),
    { at: c.cascade, kind: "buzz" },
    { at: c.restart, kind: "whoosh" },
    { at: c.restart + .9, kind: "chime" },
    { at: c.again, kind: "thud" },
    { at: c.fixfix + .2, kind: "pop" },
    { at: c.rule, kind: "whoosh" },
    ...[0, 1, 2].map((i) => ({ at: c.shed + .4 + i * .4, kind: "tap" as const })),
    ...[0, 1, 2].map((i) => ({ at: c.slow + .2 + i * .35, kind: "pop" as const })),
    { at: c.test + .3, kind: "chime" },
    { at: c.cta, kind: "whoosh" },
    { at: c.cta + .5, kind: "pop" },
    { at: c.follow + .2, kind: "tap" },
    { at: c.follow + .45, kind: "chime" },
  ];
}
