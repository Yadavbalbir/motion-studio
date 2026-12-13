import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";
import { segments } from "./skillsModel";

// Scene keys and sound cues for the GSAP skills Short (visual gsap-demo). Keys are "beat.captionIndex";
// GsapDemoFrame draws them and gsapSfx times sounds with the same fractions.
export const GSAP_KEYS = ["hook.0", "hook.1", "wow.0", "wow.1", "wow.2", "gsap.0", "gsap.1", "free.0", "free.1",
  "official.0", "official.1", "why.0", "why.1", "why.2", "why.3", "rules.0", "rules.1", "rules.2", "rules.3",
  "eight.0", "eight.1", "install.0", "install.1", "install.2", "plugin.0", "plugin.1", "magic.0", "magic.1", "magic.2",
  "how.0", "how.1", "result.0", "result.1", "cta.0", "cta.1", "cta.2", "cta.3", "cta.4"];

/** Caption segments with times. A silent storyboard has no aligned captions, so it splits each beat's
 * speaking time (minus its pause) across the caption segments by text length. */
function timedSegments(timeline: Timeline) {
  const real = segments(timeline);
  if (real.length) return real;
  return timeline.beats.flatMap((b, bi) => {
    const parts = timeline.reel.beats[bi].captionSegments, pause = timeline.reel.beats[bi].pauseAfter ?? 0;
    const start = b.startFrame / timeline.fps, speak = Math.max(1, b.durationFrames / timeline.fps - pause);
    const total = parts.reduce((s, p) => s + p.caption.length, 0);
    let acc = 0;
    return parts.map((p, k) => {
      const s = start + speak * acc / total; acc += p.caption.length;
      return { start: s, end: start + speak * acc / total, text: p.caption, beat: b.id, k };
    });
  });
}

export function gsapKeyTimes(timeline: Timeline) {
  const segs = timedSegments(timeline);
  const A: Record<string, number> = {}, N: Record<string, number> = {};
  for (const key of GSAP_KEYS) { const [beat, k] = key.split("."); const s = segs.find((x) => x.beat === beat && x.k === Number(k)); A[key] = s ? s.start : Infinity; }
  const live = GSAP_KEYS.filter((k) => A[k] !== Infinity);
  live.forEach((k, i) => { N[k] = i + 1 < live.length ? A[live[i + 1]] : timeline.totalFrames / timeline.fps; });
  return { segs, A, N, live };
}

/** Sound cues: a whoosh per caption line, keys while typing, pops for chips, thuds for stamps, chimes for wins. */
export function gsapSfx(timeline: Timeline): SfxCue[] {
  const { A, N, segs } = gsapKeyTimes(timeline);
  const T = (k: string, f: number) => A[k] + Math.max(.4, N[k] - A[k]) * f;
  const cues: SfxCue[] = segs.map((s, i) => ({ at: Math.max(.02, s.start), kind: i ? "whoosh" : "thud" }));
  const add = (at: number, kind: SfxCue["kind"]) => { if (Number.isFinite(at)) cues.push({ at, kind }); };
  for (const f of [.2, .5, .8]) add(T("wow.0", f) , "tap");
  add(T("gsap.1", .7), "chime"); add(T("free.0", .5), "thud"); add(T("free.1", .55), "thud"); add(T("free.1", .7), "chime");
  add(T("official.1", .5), "chime"); add(T("why.2", .5), "buzz"); add(T("why.2", .65), "thud"); add(T("why.3", .6), "thud");
  for (const k of ["rules.1", "rules.2", "rules.3"]) add(T(k, .2), "pop");
  for (let f = .05; f < .8; f += .1) add(T("eight.0", f), "pop");
  for (let f = .05; f < .6; f += .06) add(T("install.1", f), "key");
  add(T("install.1", .85), "chime");
  for (let f = .1; f < .5; f += .08) add(T("plugin.1", f), "key");
  add(T("magic.0", .2), "shimmer");
  for (let f = .05; f < .55; f += .06) add(T("magic.2", f), "key");
  add(T("magic.2", .7), "pop"); add(T("magic.2", .85), "pop");
  add(A["result.0"] + .05, "thud"); add(T("cta.2", .2), "thud");
  for (let f = .1; f < .6; f += .08) add(T("cta.4", f), "key");
  return cues.filter((c) => Number.isFinite(c.at) && c.at >= 0).sort((a, b) => a.at - b.at);
}
