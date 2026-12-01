import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

export interface OpenclawCues {
  open: number; hire: number; hour: number;
  stars: number; linux: number; question: number;
  peter: number; years: number; vanish: number;
  hack: number; msg: number; ai: number; back: number;
  marrakesh: number; problem: number; reply: number;
  reveal: number; answered: number; nobody: number;
  viral: number; email: number; rename: number; altman: number;
  lesson: number; formula: number;
  p1: number; p2: number; p3: number; p4: number; p5: number;
  warn: number; perms: number; rule: number; cta: number; follow: number; end: number;
}

/** Absolute start (s) of the aligned caption containing `words`; falls back to its position in a silent storyboard. */
function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`OpenClaw motion reel needs beat ${id}.`);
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

/** Shot times come from the aligned captions, so scene, overlays and SFX share one clock. */
export function openclawCues(timeline: Timeline): OpenclawCues {
  const at = (id: string, words: string) => cueAt(timeline, id, words);
  return {
    open: at("cold-open", "Sam Altman ne"), hire: at("cold-open", "aur seedha OpenAI"), hour: at("cold-open", "Aur uska project"),
    stars: at("cold-open", "Aaj us project"), linux: at("cold-open", "Linux se bhi"), question: at("cold-open", "Sawaal yeh hai"),
    peter: at("peter", "Dekho, yeh hai"), years: at("peter", "Apni company"), vanish: at("peter", "aur 3 saal"),
    hack: at("hack", "November 2025"), msg: at("hack", "WhatsApp pe message"), ai: at("hack", "yaani ek AI"), back: at("hack", "Aur jawab, wapas"),
    marrakesh: at("voice-note", "Phir Marrakesh"), problem: at("voice-note", "Problem? Bot"), reply: at("voice-note", "Lekin reply"),
    reveal: at("voice-note", "Bot ne khud"), answered: at("voice-note", "aur jawab de diya"), nobody: at("voice-note", "Yeh code kisi"),
    viral: at("viral", "Bas, project viral"), email: at("viral", "January mein"), rename: at("viral", "Clawdbot se"), altman: at("viral", "Aur 15 February"),
    lesson: at("lesson", "Farak kya tha"), formula: at("lesson", "Toh 2026"),
    p1: at("projects", "1. WhatsApp"), p2: at("projects", "2. Voice"), p3: at("projects", "3. Job"), p4: at("projects", "4. Scam"), p5: at("projects", "5. Airplane"),
    warn: at("your-pick", "Bas ek warning"), perms: at("your-pick", "toh permissions"), rule: at("your-pick", "Pehla version ek"),
    cta: at("your-pick", "Kaunsa banaoge"), follow: at("your-pick", "aur follow karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

/** The four steps the bot took on its own with the voice note (beat 6), each lighting at its own moment. */
export function revealSteps(c: OpenclawCues): number[] {
  const gap = (c.answered - c.reveal) / 3.4;
  return [0, 1, 2, 3].map((i) => c.reveal + .25 + i * gap);
}

export function openclawSfx(c: OpenclawCues): SfxCue[] {
  const steps = revealSteps(c);
  return [
    { at: .02, kind: "thud" },
    { at: c.hire + .2, kind: "pop" },
    { at: c.hour, kind: "riser" },
    { at: c.hour + .9, kind: "tap" },
    { at: c.stars, kind: "whoosh" },
    ...[0, 1, 2, 3, 4].map((i) => ({ at: c.stars + .3 + i * .22, kind: "key" as const })),
    { at: c.linux + .15, kind: "chime" },
    { at: c.question, kind: "riser" },
    { at: c.peter, kind: "whoosh" },
    { at: c.years + .3, kind: "pop" },
    { at: c.vanish + .2, kind: "shimmer" },
    { at: c.hack, kind: "whoosh" },
    { at: c.msg + .3, kind: "pop" },
    ...[0, 1, 2, 3].map((i) => ({ at: c.ai + .1 + i * .16, kind: "key" as const })),
    { at: c.back + .2, kind: "chime" },
    { at: c.marrakesh, kind: "whoosh" },
    { at: c.marrakesh + .9, kind: "tap" },
    { at: c.problem + .3, kind: "buzz" },
    { at: c.reply - .4, kind: "riser" },
    { at: c.reply + .5, kind: "pop" },
    ...steps.map((at) => ({ at, kind: "pop" as const })),
    { at: c.answered + .3, kind: "chime" },
    { at: c.nobody, kind: "thud" },
    { at: c.viral, kind: "whoosh" },
    { at: c.viral + .3, kind: "shimmer" },
    { at: c.email + .2, kind: "pop" },
    { at: c.rename + .1, kind: "tap" },
    { at: c.rename + .8, kind: "tap" },
    { at: c.altman - .3, kind: "riser" },
    { at: c.altman + .2, kind: "thud" },
    { at: c.lesson, kind: "whoosh" },
    { at: c.lesson + 1.2, kind: "buzz" },
    { at: c.lesson + 2.2, kind: "chime" },
    ...[c.p1, c.p2, c.p3, c.p4, c.p5].flatMap((at) => [{ at, kind: "whoosh" as const }, { at: at + .25, kind: "pop" as const }]),
    { at: c.warn, kind: "thud" },
    { at: c.perms + .2, kind: "pop" },
    { at: c.rule, kind: "tap" },
    { at: c.cta, kind: "whoosh" },
    { at: c.cta + .5, kind: "pop" },
    { at: c.follow + .2, kind: "tap" },
    { at: c.follow + .45, kind: "chime" },
  ];
}
