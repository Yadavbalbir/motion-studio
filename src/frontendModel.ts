import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";
import { segments } from "./skillsModel";

// Scene keys and sound cues for the Frontend Skills Short (visual frontend-demo). Keys are "beat.captionIndex";
// FrontendDemoFrame draws them and frontendSfx times sounds with the same fractions.
export const FE_KEYS = ["hook.0", "hook.1", "list.0", "list.1", "list.2", "fd.0", "fd.1", "fd.2", "fd.3", "fd.4", "fd.5",
  "promax.0", "promax.1", "promax.2", "vercel.0", "vercel.1", "vercel.2", "install.0", "install.1", "install.2",
  "demo.0", "demo.1", "demo.2", "cta.0", "cta.1", "cta.2", "cta.3", "cta.4"];

export function feKeyTimes(timeline: Timeline) {
  const segs = segments(timeline);
  const A: Record<string, number> = {}, N: Record<string, number> = {};
  for (const key of FE_KEYS) { const [beat, k] = key.split("."); const s = segs.find((x) => x.beat === beat && x.k === Number(k)); A[key] = s ? s.start : Infinity; }
  const live = FE_KEYS.filter((k) => A[k] !== Infinity);
  live.forEach((k, i) => { N[k] = i + 1 < live.length ? A[live[i + 1]] : timeline.totalFrames / timeline.fps; });
  return { segs, A, N, live };
}

/** Sound cues: a whoosh per caption line, thuds on stamps, ticks while typing, chimes on wins, a riser into the reveal. */
export function frontendSfx(timeline: Timeline): SfxCue[] {
  const { A, N, segs } = feKeyTimes(timeline);
  const T = (k: string, f: number) => A[k] + Math.max(.4, N[k] - A[k]) * f;
  const cues: SfxCue[] = segs.map((s, i) => ({ at: Math.max(.02, s.start), kind: i ? "whoosh" : "thud" }));
  const add = (at: number, kind: SfxCue["kind"]) => { if (Number.isFinite(at)) cues.push({ at, kind }); };
  add(.38, "whoosh"); add(.75, "whoosh");
  add(T("hook.0", .86), "thud");
  add(T("list.1", .08), "pop"); add(T("list.1", .5), "pop"); add(T("list.2", .05), "pop"); add(T("list.2", .5), "pop");
  for (const f of [.15, .55]) add(T("fd.1", f), "pop"); add(T("fd.2", .2), "pop");
  for (let f = .5; f < .95; f += .06) add(T("fd.4", f), "key");
  add(T("fd.5", .42), "thud"); add(T("fd.5", .74), "chime");
  add(T("promax.0", .1), "riser"); add(T("promax.0", .75), "shimmer");
  for (const f of [.1, .4, .7]) add(T("promax.1", f), "pop");
  for (let f = .05; f < .5; f += .07) add(T("promax.2", f), "key");
  for (let f = .1; f < .9; f += .05) add(T("vercel.1", f), "key");
  for (const f of [.05, .38, .7]) add(T("vercel.2", f), "tap");
  for (let f = .1; f < .5; f += .05) add(T("install.1", f), "key"); add(T("install.1", .6), "chime");
  for (let f = .02; f < .8; f += .05) add(T("install.2", f), "key"); add(T("install.2", .86), "chime");
  for (let f = .1; f < .55; f += .05) add(T("demo.0", f), "key");
  add(A["demo.2"] - .5, "riser"); add(T("demo.2", .06), "whoosh"); add(T("demo.2", .22), "thud"); add(T("demo.2", .4), "shimmer"); add(T("demo.2", .66), "whoosh");
  for (const f of [.2, .45, .7]) add(T("cta.0", f), "chime");
  add(A["cta.3"] + .12, "thud");
  return cues.filter((c) => Number.isFinite(c.at) && c.at >= 0).sort((a, b) => a.at - b.at);
}
