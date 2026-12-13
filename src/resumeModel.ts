import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";
import { segments } from "./skillsModel";

// Scene keys and sound cues for the Resume ATS Short (visual resume-demo). Keys are "beat.captionIndex";
// ResumeDemoFrame draws them and resumeSfx times sounds with the same fractions.
export const RS_KEYS = ["hook.0", "hook.1", "hook.2", "ats.0", "ats.1", "ats.2", "ats.3", "twist.0", "twist.1", "twist.2", "twist.3",
  "galti.0", "galti.1", "galti.2", "galti.3", "fix.0", "fix.1", "fix.2", "fix.3", "skill.0", "skill.1", "skill.2", "skill.3",
  "cta.0", "cta.1", "cta.2", "cta.3", "cta.4"];

export function rsKeyTimes(timeline: Timeline) {
  const segs = segments(timeline);
  const A: Record<string, number> = {}, N: Record<string, number> = {};
  for (const key of RS_KEYS) { const [beat, k] = key.split("."); const s = segs.find((x) => x.beat === beat && x.k === Number(k)); A[key] = s ? s.start : Infinity; }
  const live = RS_KEYS.filter((k) => A[k] !== Infinity);
  live.forEach((k, i) => { N[k] = i + 1 < live.length ? A[live[i + 1]] : timeline.totalFrames / timeline.fps; });
  return { segs, A, N, live };
}

/** Sound cues: a whoosh per caption line, buzzes on rejections, scanner riser, key ticks while typing, chimes on wins. */
export function resumeSfx(timeline: Timeline): SfxCue[] {
  const { A, N, segs } = rsKeyTimes(timeline);
  const T = (k: string, f: number) => A[k] + Math.max(.4, N[k] - A[k]) * f;
  const cues: SfxCue[] = segs.map((s, i) => ({ at: Math.max(.02, s.start), kind: i ? "whoosh" : "thud" }));
  const add = (at: number, kind: SfxCue["kind"]) => { if (Number.isFinite(at)) cues.push({ at, kind }); };
  for (const f of [.3, .48, .64, .8]) add(T("hook.0", f), "buzz");
  add(T("hook.1", .5), "pop");
  add(T("hook.2", .1), "riser"); add(T("hook.2", .5), "thud");
  add(T("ats.0", .1), "riser"); add(T("ats.0", .7), "shimmer");
  for (const f of [.2, .45, .7]) add(T("ats.2", f), "pop");
  for (let f = .05; f < .4; f += .06) add(T("ats.3", f), "key");
  add(T("twist.0", .2), "thud");
  add(T("twist.2", .55), "buzz");
  for (const f of [.15, .45, .75]) add(T("galti.1", f), "pop");
  add(T("galti.2", .3), "buzz");
  for (const f of [.15, .35, .55, .75]) add(T("galti.3", f), "tap");
  add(T("fix.0", .1), "riser"); add(T("fix.0", .7), "shimmer");
  for (let f = .02; f < .7; f += .06) add(T("fix.1", f), "key"); add(T("fix.1", .8), "chime");
  for (let f = .05; f < .75; f += .06) add(T("fix.3", f), "key");
  add(T("skill.0", .2), "pop");
  for (const f of [.1, .35, .6]) add(T("skill.1", f), "pop");
  for (const f of [.1, .4, .7]) add(T("skill.2", f), "tap");
  add(T("skill.3", .5), "riser"); add(T("skill.3", .85), "chime");
  add(T("cta.0", .55), "buzz");
  add(A["cta.3"] + .12, "thud");
  return cues.filter((c) => Number.isFinite(c.at) && c.at >= 0).sort((a, b) => a.at - b.at);
}
