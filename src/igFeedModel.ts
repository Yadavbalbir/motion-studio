import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/**
 * Cue times (s) for the "Design Instagram Feed" Short. Every logical section gets its start (c.push) and every caption
 * segment its own cue (c["push.1"]). Sections map onto the 8 voiced beats (Shorts cap). c.sub is the word "subscribe".
 */
export type IgCues = Record<string, number> & { end: number; sub: number };

/** Logical sections of the script, in order. */
export const BEATS = ["hook", "req", "post", "pull", "push", "celeb", "hybrid", "rank", "scale", "rule"] as const;
export type BeatId = (typeof BEATS)[number];
/** Voiced beats, in order. */
export const VOICED = ["hook", "post", "pull", "push", "celeb", "hybrid", "rank", "rule"] as const;
/** Logical section → [voiced beat, first segment, segment count]. */
export const SECTIONS: Record<BeatId, [string, number, number]> = {
  hook: ["hook", 0, 2], req: ["hook", 2, 1], post: ["post", 0, 2], pull: ["pull", 0, 3], push: ["push", 0, 3],
  celeb: ["celeb", 0, 3], hybrid: ["hybrid", 0, 3], rank: ["rank", 0, 2], scale: ["rank", 2, 1], rule: ["rule", 0, 4],
};

export const SCENES: [BeatId, string][] = [
  ["hook", "feed"], ["req", "req"], ["post", "hld"], ["celeb", "storm"], ["hybrid", "hybrid"], ["rank", "rank"], ["scale", "scale"], ["rule", "recap"],
];

/** Start of `words` inside voiced beat `index` (aligned captions when voiced, character share when silent). */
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

export function igCues(timeline: Timeline): IgCues {
  const c: Record<string, number> = {};
  const seg: Record<string, number[]> = {};
  for (const id of VOICED) {
    const index = timeline.beats.findIndex((beat) => beat.id === id);
    if (index < 0) throw new Error(`Instagram feed Short needs beat ${id}.`);
    const start = timeline.beats[index].startFrame / timeline.fps;
    seg[id] = timeline.reel.beats[index].captionSegments.map((s, k) => k === 0 ? start : phraseAt(timeline, index, s.caption.slice(0, 18)));
    if (id === "hook") c.fast = phraseAt(timeline, index, "aur feed fast");
    if (id === "post") c.cdn = phraseAt(timeline, index, "aur CDN");
    if (id === "rank") c.recent = phraseAt(timeline, index, "post kitna naya");
    if (id === "rule") c.sub = phraseAt(timeline, index, "aur subscribe");
  }
  for (const id of BEATS) {
    const [beat, first, count] = SECTIONS[id];
    if (!seg[beat] || seg[beat].length < first + count) throw new Error(`Instagram section ${id} needs ${count} segments in ${beat}.`);
    for (let k = 0; k < count; k++) c[`${id}.${k}`] = seg[beat][first + k];
    c[id] = c[`${id}.0`];
  }
  c.end = timeline.totalFrames / timeline.fps;
  return c as IgCues;
}

export function igScene(c: IgCues, t: number): { name: string; from: number; to: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end };
}

export function igSfx(c: IgCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "chime" }, { at: .3, kind: "riser" }, { at: .9, kind: "thud" }];
  for (const id of ["req", "post", "celeb", "hybrid", "rank", "scale", "rule"]) cues.push({ at: c[id], kind: "whoosh" });
  for (const name of ["req.0", "fast", "post.0", "cdn", "post.1", "pull.1", "push.0", "push.1", "push.2", "hybrid.0", "hybrid.1",
    "rank.0", "recent", "scale.0", "rule.0"]) {
    cues.push({ at: c[name] + .15, kind: "pop" });
  }
  cues.push(
    { at: c["pull.2"] + .3, kind: "buzz" },
    { at: c["celeb.0"] + .9, kind: "tap" }, { at: c["celeb.1"] + .2, kind: "riser" }, { at: c["celeb.2"] + .3, kind: "buzz" },
    { at: c["hybrid.2"] + .3, kind: "shimmer" }, { at: c["push.2"] + .6, kind: "chime" },
    { at: c.sub + .2, kind: "tap" }, { at: c.sub + .45, kind: "chime" },
  );
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
