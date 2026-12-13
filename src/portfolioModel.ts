import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";
import { segments } from "./skillsModel";

// Scene keys and sound cues for the AI Portfolio workflow Short (visual portfolio-demo). Keys are "beat.captionIndex";
// PortfolioDemoFrame draws them and portfolioSfx times sounds with the same fractions.
export const PF_KEYS = ["hook.0", "hook.1", "hook.2", "hook.3", "ide.0", "ide.1", "ide.2", "plan.0", "plan.1", "plan.2",
  "build.0", "build.1", "build.2", "fix.0", "fix.1", "fix.2", "deploy.0", "deploy.1", "deploy.2", "live.0", "live.1", "live.2",
  "cta.0", "cta.1", "cta.2"];

export function pfKeyTimes(timeline: Timeline) {
  const segs = segments(timeline);
  const A: Record<string, number> = {}, N: Record<string, number> = {};
  for (const key of PF_KEYS) { const [beat, k] = key.split("."); const s = segs.find((x) => x.beat === beat && x.k === Number(k)); A[key] = s ? s.start : Infinity; }
  const live = PF_KEYS.filter((k) => A[k] !== Infinity);
  live.forEach((k, i) => { N[k] = i + 1 < live.length ? A[live[i + 1]] : timeline.totalFrames / timeline.fps; });
  return { segs, A, N, live };
}

/** Sound cues: a whoosh per caption line, pops on cards, key ticks while typing, chimes on wins, a riser into the 3D reveal. */
export function portfolioSfx(timeline: Timeline): SfxCue[] {
  const { A, N, segs } = pfKeyTimes(timeline);
  const T = (k: string, f: number) => A[k] + Math.max(.4, N[k] - A[k]) * f;
  const cues: SfxCue[] = segs.map((s, i) => ({ at: Math.max(.02, s.start), kind: i ? "whoosh" : "shimmer" }));
  const add = (at: number, kind: SfxCue["kind"]) => { if (Number.isFinite(at)) cues.push({ at, kind }); };
  for (const f of [.15, .4, .65]) add(T("hook.0", f), "pop"); add(T("hook.1", .3), "thud");
  for (let i = 0; i < 5; i++) add(T("hook.3", .05 + i * .08), "pop"); add(T("hook.3", .6), "shimmer");
  add(T("ide.0", .3), "riser"); add(T("ide.0", .85), "chime");
  for (let i = 0; i < 4; i++) add(T("ide.1", .05 + i * .12), "pop");
  for (const f of [.15, .45, .75]) add(T("ide.2", f), "tap");
  add(T("plan.0", .55), "thud");
  for (let f = .05; f < .85; f += .05) add(T("plan.1", f), "key");
  for (let i = 0; i < 5; i++) add(T("plan.2", .1 + i * .08), "pop"); add(T("plan.2", .82), "chime");
  for (let i = 0; i < 5; i++) add(T("build.0", .05 + i * .07), "pop");
  for (let f = .45; f < .8; f += .05) add(T("build.0", f), "key"); add(T("build.0", .88), "chime");
  add(A["build.1"] - .55, "riser"); add(T("build.1", .02), "thud"); add(T("build.1", .1), "shimmer");
  add(T("build.2", .1), "whoosh"); add(T("build.2", .5), "whoosh");
  add(T("fix.0", .3), "thud"); add(T("fix.1", .1), "tap"); add(T("fix.1", .35), "whoosh");
  for (let f = .05; f < .4; f += .06) add(T("fix.2", f), "key"); add(T("fix.2", .42), "chime");
  add(T("fix.2", .62), "riser");
  add(T("deploy.0", .04), "thud"); add(T("deploy.0", .55), "thud");
  for (let f = .35; f < .9; f += .05) add(T("deploy.1", f), "key");
  add(T("deploy.2", .12), "tap"); for (const f of [.3, .45, .6, .72]) add(T("deploy.2", f), "pop"); add(T("deploy.2", .86), "chime");
  for (let f = .05; f < .5; f += .05) add(T("live.0", f), "key"); add(T("live.0", .55), "thud"); add(T("live.0", .58), "shimmer");
  add(T("live.1", .2), "pop"); for (const f of [.15, .45, .75]) add(T("live.2", f), "pop");
  for (let i = 0; i < 5; i++) add(T("cta.0", .45 + i * .08), "pop");
  add(A["cta.1"] + .12, "thud"); add(T("cta.2", .2), "chime");
  return cues.filter((c) => Number.isFinite(c.at) && c.at >= 0).sort((a, b) => a.at - b.at);
}
