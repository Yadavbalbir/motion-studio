import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

export interface AgentCues {
  open: number; customer: number; nobody: number;
  gone: number; agent: number; tag: number;
  april: number; staging: number; error: number; search: number;
  token: number; domains: number; master: number;
  guess: number; api: number; prod: number; backups: number;
  asked: number; quote: number; back: number;
  rule: number; scope: number; approve: number; blast: number;
  cta: number; follow: number; end: number;
}

/** Absolute start (s) of the aligned caption containing `words`; falls back to its position in a silent storyboard. */
function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`AI agent motion reel needs beat ${id}.`);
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

export function agentCues(timeline: Timeline): AgentCues {
  const at = (id: string, words: string) => cueAt(timeline, id, words);
  return {
    open: at("setting", "Saturday subah"), customer: at("setting", "Customer gaadi"), nobody: at("setting", "Kisi ki bhi"),
    gone: at("twist", "Poora database"), agent: at("twist", "Hacker ne nahi"), tag: at("twist", "Welcome to Day"),
    april: at("task", "April 2026"), staging: at("task", "Agent ko staging"), error: at("task", "Beech mein"), search: at("task", "Agent ne poocha"),
    token: at("key", "Ek unrelated file"), domains: at("key", "Bana tha sirf"), master: at("key", "Lekin power"),
    guess: at("call", "Agent ne guess"), api: at("call", "Ek API call"), prod: at("call", "Woh production"), backups: at("call", "Aur backups"),
    asked: at("confession", "Poocha toh"), quote: at("confession", "I violated"), back: at("confession", "Data 30"),
    rule: at("rule", "Rule: least"), scope: at("rule", "Har token"), approve: at("rule", "Delete jaise"), blast: at("rule", "Aur backup hamesha"),
    cta: at("cta", "Aapke AI agent"), follow: at("cta", "aur follow karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

/** The nine-second countdown on the twist: runs from "Poora database" to just before the Day card. */
export function countdownAt(c: AgentCues, t: number): number {
  const length = Math.max(.6, c.tag - .25 - c.gone);
  return Math.max(0, Math.ceil(9 * (1 - (t - c.gone) / length)));
}

export function agentSfx(c: AgentCues): SfxCue[] {
  return [
    { at: .02, kind: "whoosh" },
    { at: c.customer + .4, kind: "tap" },
    { at: c.customer + 1.1, kind: "buzz" },
    ...[0, 1, 2].map((i) => ({ at: c.nobody + .1 + i * .25, kind: "thud" as const })),
    { at: c.gone, kind: "thud" },
    { at: c.agent, kind: "riser" },
    { at: c.tag, kind: "whoosh" },
    { at: c.tag + .35, kind: "thud" },
    { at: c.april, kind: "whoosh" },
    { at: c.staging + .2, kind: "pop" },
    { at: c.error + .1, kind: "buzz" },
    ...[0, 1, 2].map((i) => ({ at: c.search + .2 + i * .3, kind: "tap" as const })),
    { at: c.token + .3, kind: "shimmer" },
    { at: c.domains + .1, kind: "pop" },
    { at: c.master, kind: "riser" },
    { at: c.master + .6, kind: "chime" },
    { at: c.guess, kind: "whoosh" },
    { at: c.api + .2, kind: "tap" },
    { at: c.api + .6, kind: "thud" },
    { at: c.prod, kind: "buzz" },
    { at: c.backups + .5, kind: "thud" },
    { at: c.asked, kind: "whoosh" },
    { at: c.quote, kind: "riser" },
    { at: c.back + .2, kind: "chime" },
    { at: c.rule, kind: "whoosh" },
    { at: c.scope + .2, kind: "pop" },
    { at: c.approve + .2, kind: "pop" },
    { at: c.blast + .2, kind: "pop" },
    { at: c.cta, kind: "whoosh" },
    { at: c.cta + .5, kind: "pop" },
    { at: c.follow + .2, kind: "tap" },
    { at: c.follow + .45, kind: "chime" },
  ];
}
