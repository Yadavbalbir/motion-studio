import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for the "How a Reminder Email Gets Sent" Short (notebook theme). Every beat gets its start (c.auth),
 * every caption segment its own cue (c["auth.2"]), and the named phrases below a cue where the voice reaches them.
 */
export type EmailCues = Record<string, number> & { end: number };

export const BEATS = ["hook", "service", "template", "deliver", "auth", "bounce", "opens", "design"] as const;
export type BeatId = (typeof BEATS)[number];
/** The five steps, in tracker order. */
export const STEPS: BeatId[] = ["service", "template", "deliver", "auth", "bounce"];

/** [cue name, beat, words the cue lands on] */
export const PHRASES: [string, BeatId, string][] = [
  ["svcLimit", "service", "limit lag"], ["svcEg", "service", "jaise Amazon"],
  ["tplPlain", "template", "plain text"],
  ["dlvMx", "deliver", "Isko MX"],
  ["bncB", "bounce", "Bounce."], ["bncC", "bounce", "Complaint"],
  ["opOpen", "opens", "matlab open"],
  ["dsAgla", "design", "Agla topic"], ["sub", "design", "aur subscribe"],
];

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

export function emailCues(timeline: Timeline): EmailCues {
  const c: Record<string, number> = {};
  for (const id of BEATS) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`Email Short needs beat ${id}.`);
    c[id] = timeline.beats[index].startFrame / timeline.fps;
    timeline.reel.beats[index].captionSegments.forEach((s, k) => { c[`${id}.${k}`] = k === 0 ? c[id] : phraseAt(timeline, index, s.caption.slice(0, 16)); });
  }
  for (const [name, id, words] of PHRASES) c[name] = phraseAt(timeline, timeline.beats.findIndex((beat) => beat.id === id), words);
  c.end = timeline.totalFrames / timeline.fps;
  return c as EmailCues;
}

export function beatNow(c: EmailCues, t: number): BeatId {
  let b: BeatId = BEATS[0];
  for (const id of BEATS) if (t >= c[id]) b = id;
  return b;
}

export function emailSfx(c: EmailCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "thud" }, { at: .25, kind: "riser" }];
  const add = (at: number, kind: SfxCue["kind"]) => cues.push({ at, kind });
  for (const id of BEATS.slice(1)) add(c[id], "whoosh");
  add(.6, "pop"); add(1.1, "pop");
  add(c["hook.1"] + .2, "key"); add(c["hook.1"] + 1.25, "buzz"); add(c["hook.2"] + .1, "pop");
  for (let k = 0; k < 5; k++) add(c["hook.2"] + .5 + k * .18, "tap");
  add(c.service + .5, "pop"); add(c.svcLimit + .3, "buzz"); add(c.svcEg + .1, "pop"); add(c.svcEg + .6, "tap"); add(c.svcEg + 1, "tap"); add(c["service.3"] + .2, "key"); add(c["service.3"] + .9, "chime");
  add(c.template + .4, "pop"); add(c["template.1"], "key"); for (let k = 0; k < 3; k++) add(c["template.2"] + .3 + k * .3, "pop");
  add(c["template.3"] + .2, "tap"); add(c.tplPlain + .1, "tap");
  add(c["deliver.1"] + .2, "pop"); add(c.dlvMx, "shimmer"); add(c["deliver.3"] + .2, "whoosh"); add(c["deliver.3"] + 1.6, "chime");
  add(c.auth + .3, "shimmer"); add(c["auth.1"] + .2, "pop");
  for (const k of ["auth.2", "auth.3", "auth.4"]) { add(c[k] + .1, "pop"); add(c[k] + .9, "chime"); }
  add(c.bncB, "buzz"); add(c.bncC, "buzz"); add(c["bounce.2"] + .2, "whoosh"); add(c["bounce.3"] + .3, "tap"); add(c["bounce.3"] + .8, "tap");
  add(c.opens + .3, "riser"); add(c["opens.1"] + .2, "pop"); add(c.opOpen + .1, "chime"); add(c["opens.2"] + .3, "pop"); add(c["opens.3"] + .1, "buzz");
  for (let k = 0; k < 6; k++) add(c.design + .3 + k * .35, "pop");
  add(c["design.1"] + .3, "shimmer"); add(c["design.2"] + .1, "chime");
  add(c.sub + .2, "tap"); add(c.sub + .45, "chime");
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
