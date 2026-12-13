import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

// Scene keys and sound cues for the Claude Skills Short (visual skills-demo). Scenes are keyed by caption segment
// ("beat.index"); SkillsDemoFrame draws them and skillsSfx times sounds with the same fractions.
export const KEYS = ["hook.0", "hook.1", "stars.0", "stars.1", "roadmap.0", "roadmap.1", "roadmap.2", "story.0", "story.1", "story.2",
  "what.0", "what.1", "what.2", "what.3", "load.0", "load.1", "load.2", "install-app.0", "install-app.1", "install-app.2", "install-app.3",
  "install-code.0", "install-code.1", "install-code.2", "ask.0", "ask.1", "search.0", "search.1", "search.2", "tailor.0", "tailor.1",
  "apply.0", "apply.1", "apply.2", "tracker.0", "tracker.1", "cta.0", "cta.1", "cta.2"];

export interface Seg { start: number; end: number; text: string; beat: string; k: number }
export function segments(timeline: Timeline): Seg[] {
  return timeline.beats.flatMap((b) => (b.captions ?? []).map((c, k) => ({
    start: (b.startFrame + c.startFrame) / timeline.fps, end: (b.startFrame + c.endFrame) / timeline.fps, text: c.text, beat: b.id, k,
  })));
}
/** Start time of every scene key, and the start of the key after it (its "end"). */
export function keyTimes(timeline: Timeline) {
  const segs = segments(timeline);
  const A: Record<string, number> = {}, N: Record<string, number> = {};
  for (const key of KEYS) { const [beat, k] = key.split("."); const s = segs.find((x) => x.beat === beat && x.k === Number(k)); A[key] = s ? s.start : Infinity; }
  const live = KEYS.filter((k) => A[k] !== Infinity);
  live.forEach((k, i) => { N[k] = i + 1 < live.length ? A[live[i + 1]] : timeline.totalFrames / timeline.fps; });
  return { segs, A, N, live };
}


/** Sound cues: a whoosh per caption line, clicks on the UI taps, key ticks while typing, chimes on wins. */
export function skillsSfx(timeline: Timeline): SfxCue[] {
  const { A, N, live, segs } = keyTimes(timeline);
  const T = (k: string, f: number) => A[k] + Math.max(.4, N[k] - A[k]) * f;
  const cues: SfxCue[] = segs.map((s, i) => ({ at: Math.max(.02, s.start), kind: i ? "whoosh" : "thud" }));
  const add = (at: number, kind: SfxCue["kind"]) => { if (Number.isFinite(at)) cues.push({ at, kind }); };
  if (live.includes("hook.1")) { add(T("hook.1", .25), "chime"); }
  add(T("stars.1", .05), "riser"); add(T("stars.1", .75), "shimmer");
  for (const f of [.08, .28, .48, .68]) add(T("story.2", f), "pop");
  add(T("install-app.1", .35), "tap"); add(T("install-app.1", .62), "tap");
  for (const f of [.05, .18, .45, .75]) add(T("install-app.2", f), "tap");
  add(T("install-app.3", .58), "tap"); add(T("install-app.3", .78), "chime");
  for (let f = .5; f < .7; f += .05) add(T("install-code.1", f), "key");
  for (let f = 0; f < .3; f += .04) add(T("install-code.2", f), "key");
  for (let f = .4; f < .66; f += .04) add(T("install-code.2", f), "key");
  add(T("install-code.2", .7), "chime");
  add(A["ask.0"] - .6, "riser");
  for (let f = .05; f < .68; f += .05) add(T("ask.1", f), "key");
  add(T("ask.1", .72), "pop");
  add(T("apply.2", .12), "tap"); add(T("apply.2", .38), "chime");
  add(A["cta.1"] + .15, "thud");
  return cues.filter((c) => Number.isFinite(c.at) && c.at >= 0).sort((a, b) => a.at - b.at);
}
