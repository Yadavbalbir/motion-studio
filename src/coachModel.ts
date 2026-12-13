import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";
import { segments } from "./skillsModel";

// Scene keys and sound cues for the Interview Coach Short (visual coach-demo). Keys are "beat.captionIndex";
// CoachDemoFrame draws them and coachSfx times sounds with the same fractions.
export const IC_KEYS = ["hook.0", "hook.1", "hook.2", "plan.0", "plan.1", "plan.2", "plan.3", "mock.0", "mock.1", "mock.2", "mock.3",
  "skill.0", "skill.1", "skill.2", "teach.0", "teach.1", "teach.2", "cta.0", "cta.1", "cta.2", "cta.3"];

export function icKeyTimes(timeline: Timeline) {
  const segs = segments(timeline);
  const A: Record<string, number> = {}, N: Record<string, number> = {};
  for (const key of IC_KEYS) { const [beat, k] = key.split("."); const s = segs.find((x) => x.beat === beat && x.k === Number(k)); A[key] = s ? s.start : Infinity; }
  const live = IC_KEYS.filter((k) => A[k] !== Infinity);
  live.forEach((k, i) => { N[k] = i + 1 < live.length ? A[live[i + 1]] : timeline.totalFrames / timeline.fps; });
  return { segs, A, N, live };
}

/** Sound cues: a whoosh per caption line, key ticks while messages type, pops for cards, chimes for ticks and the match. */
export function coachSfx(timeline: Timeline): SfxCue[] {
  const { A, N, segs } = icKeyTimes(timeline);
  const T = (k: string, f: number) => A[k] + Math.max(.4, N[k] - A[k]) * f;
  const cues: SfxCue[] = segs.map((s, i) => ({ at: Math.max(.02, s.start), kind: i ? "whoosh" : "thud" }));
  const add = (at: number, kind: SfxCue["kind"]) => { if (Number.isFinite(at)) cues.push({ at, kind }); };
  add(T("hook.0", .25), "pop"); add(T("hook.0", .4), "pop"); add(T("hook.0", .62), "chime");
  add(T("hook.1", .2), "thud");
  add(T("hook.2", .3), "buzz");
  for (let f = .05; f < .6; f += .07) add(T("plan.0", f), "key");
  for (const f of [.05, .2, .35, .5]) add(T("plan.1", f), "pop");
  for (const f of [.15, .4, .65]) add(T("plan.2", f), "tap");
  for (const f of [.05, .3, .55]) add(T("plan.3", f), "pop");
  for (const f of [.2, .45, .7]) add(T("mock.0", f), "tap");
  for (let f = .05; f < .45; f += .07) add(T("mock.1", f), "key");
  add(T("mock.1", .6), "riser");
  add(T("mock.2", .45), "chime"); add(T("mock.2", .5), "thud");
  add(T("mock.3", .55), "chime");
  add(T("skill.0", .1), "riser"); add(T("skill.0", .55), "shimmer");
  for (const f of [.1, .38, .66]) add(T("skill.1", f), "pop");
  for (const f of [.1, .3, .5, .7]) add(T("skill.2", f), "tap");
  add(T("teach.0", .25), "tap"); add(T("teach.0", .45), "buzz"); add(T("teach.0", .62), "tap"); add(T("teach.0", .85), "chime");
  for (const f of [.1, .2, .3, .4, .5]) add(T("teach.1", f), "tap");
  add(T("teach.2", .2), "shimmer");
  for (let f = .05; f < .5; f += .05) add(T("cta.0", f), "key"); add(T("cta.0", .62), "chime");
  add(T("cta.1", .2), "pop");
  add(A["cta.2"] + .12, "thud");
  return cues.filter((c) => Number.isFinite(c.at) && c.at >= 0).sort((a, b) => a.at - b.at);
}
