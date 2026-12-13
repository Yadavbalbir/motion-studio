import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";
import { segments } from "./skillsModel";

// Scene keys and sound cues for the RAG explainer Short (visual rag-demo). Keys are "beat.captionIndex";
// RagDemoFrame draws them and ragSfx times sounds with the same fractions.
export const RAG_KEYS = ["hook.0", "hook.1", "answer.0", "answer.1", "problem.0", "problem.1", "problem.2",
  "index.0", "index.1", "index.2", "index.3", "query.0", "query.1", "query.2", "query.3", "gen.0", "gen.1",
  "payoff.0", "payoff.1", "cta.0", "cta.1", "cta.2"];

export function ragKeyTimes(timeline: Timeline) {
  const segs = segments(timeline);
  const A: Record<string, number> = {}, N: Record<string, number> = {};
  for (const key of RAG_KEYS) { const [beat, k] = key.split("."); const s = segs.find((x) => x.beat === beat && x.k === Number(k)); A[key] = s ? s.start : Infinity; }
  const live = RAG_KEYS.filter((k) => A[k] !== Infinity);
  live.forEach((k, i) => { N[k] = i + 1 < live.length ? A[live[i + 1]] : timeline.totalFrames / timeline.fps; });
  return { segs, A, N, live };
}

/** Sound cues: a whoosh per caption line, thuds for stamps, taps for slices and slots, chimes for matches. */
export function ragSfx(timeline: Timeline): SfxCue[] {
  const { A, N, segs } = ragKeyTimes(timeline);
  const T = (k: string, f: number) => A[k] + Math.max(.4, N[k] - A[k]) * f;
  const cues: SfxCue[] = segs.map((s, i) => ({ at: Math.max(.02, s.start), kind: i ? "whoosh" : "thud" }));
  const add = (at: number, kind: SfxCue["kind"]) => { if (Number.isFinite(at)) cues.push({ at, kind }); };
  add(T("hook.0", .45), "pop"); add(T("hook.1", .1), "thud");
  add(T("answer.0", .35), "buzz"); add(T("answer.0", .6), "chime");
  for (const f of [.1, .35, .6]) add(T("answer.1", f), "pop");
  add(T("problem.0", .5), "buzz"); add(T("problem.1", .1), "thud");
  add(T("problem.2", .2), "tap"); add(T("problem.2", .5), "tap");
  for (let f = .15; f < .75; f += .1) add(T("index.0", f), "tap");
  add(T("index.1", .45), "shimmer");
  for (const f of [.1, .25, .4]) add(T("index.2", f), "pop");
  add(T("index.3", .3), "whoosh"); add(T("index.3", .7), "thud");
  for (let f = .1; f < .55; f += .08) add(T("query.0", f), "key");
  add(T("query.1", .5), "pop");
  for (const f of [.3, .45, .6]) add(T("query.2", f), "chime");
  add(T("query.3", .1), "tap");
  for (const f of [.15, .3, .45]) add(T("gen.0", f), "tap"); add(T("gen.0", .6), "thud");
  for (let f = .1; f < .55; f += .07) add(T("gen.1", f), "key"); add(T("gen.1", .65), "chime");
  for (const f of [.05, .25, .45]) add(T("payoff.0", f), "pop"); add(T("payoff.0", .7), "shimmer");
  add(T("payoff.1", .3), "thud"); add(T("payoff.1", .6), "chime");
  for (const f of [.1, .2, .3]) add(T("cta.0", f), "buzz");
  add(A["cta.1"] + .12, "thud");
  return cues.filter((c) => Number.isFinite(c.at) && c.at >= 0).sort((a, b) => a.at - b.at);
}
