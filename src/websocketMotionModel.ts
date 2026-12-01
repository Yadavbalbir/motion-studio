import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

export interface WebsocketCues {
  hook: number; refresh: number; tag: number;
  pov: number; watch: number;
  poll: number; flood: number; miss: number;
  ws: number; upgrade: number; accept: number; open: number;
  push: number; bytes: number; scale: number;
  twist: number; snap: number; retry: number; resub: number;
  buy: number; http: number; update: number;
  rule: number; sse: number; once: number; cta: number; follow: number; end: number;
}

/** Absolute start (s) of the aligned caption containing `words`; falls back to its position in a silent storyboard. */
function cueAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`WebSocket motion reel needs beat ${id}.`);
  if (timed.captions) {
    const cue = timed.captions.find((entry) => entry.text.includes(words));
    if (!cue) throw new Error(`Missing motion cue "${words}" in ${id}.`);
    // Words mid-caption (one aligned group can hold two sentences) start proportionally later.
    const inside = cue.text.indexOf(words) / cue.text.length * (cue.endFrame - cue.startFrame);
    return (timed.startFrame + cue.startFrame + inside) / timeline.fps;
  }
  const caption = timeline.reel.beats[index].caption;
  const at = caption.indexOf(words);
  if (at < 0) throw new Error(`Missing motion cue "${words}" in ${id}.`);
  return (timed.startFrame + at / caption.length * timed.durationFrames * .9) / timeline.fps;
}

/** Shot times come from the aligned captions, so scene, kinetic type and SFX share one clock. */
export function websocketCues(timeline: Timeline): WebsocketCues {
  return {
    hook: cueAt(timeline, "live-price", "PhysicsWallah ka share"),
    refresh: cueAt(timeline, "live-price", "aapne refresh"),
    tag: cueAt(timeline, "live-price", "Welcome to Day"),
    pov: cueAt(timeline, "pov-investor", "Chalo, aap"),
    watch: cueAt(timeline, "pov-investor", "Watchlist mein"),
    poll: cueAt(timeline, "polling", "Option one"),
    flood: cueAt(timeline, "polling", "Lakhon phones"),
    miss: cueAt(timeline, "polling", "Aur do requests"),
    ws: cueAt(timeline, "handshake", "Option two"),
    upgrade: cueAt(timeline, "handshake", "App ek baar"),
    accept: cueAt(timeline, "handshake", "Server bolta hai"),
    open: cueAt(timeline, "handshake", "Ab ek line"),
    push: cueAt(timeline, "push", "Price badla? Server"),
    bytes: cueAt(timeline, "push", "Ek price update"),
    scale: cueAt(timeline, "push", "Zerodha ka"),
    twist: cueAt(timeline, "metro-drop", "Ab twist"),
    snap: cueAt(timeline, "metro-drop", "Line toot"),
    retry: cueAt(timeline, "metro-drop", "Achha app"),
    resub: cueAt(timeline, "metro-drop", "aur stocks phir"),
    buy: cueAt(timeline, "buy-order", "Aur Buy"),
    http: cueAt(timeline, "buy-order", "Kite Connect API"),
    update: cueAt(timeline, "buy-order", "Order ka update"),
    rule: cueAt(timeline, "your-call", "Rule:"),
    sse: cueAt(timeline, "your-call", "Sirf server"),
    once: cueAt(timeline, "your-call", "Ek baar ka kaam"),
    cta: cueAt(timeline, "your-call", "Aapke phone"),
    follow: cueAt(timeline, "your-call", "aur follow karo"),
    end: timeline.totalFrames / timeline.fps,
  };
}

/** Moments when the illustrative price ticks: a short burst in the hook, a burst after the line opens, and the loop. */
export function priceTicks(c: WebsocketCues): number[] {
  const burst = (from: number, to: number, gap: number) => {
    const out: number[] = [];
    for (let at = from; at < to; at += gap) out.push(at);
    return out;
  };
  return [
    ...burst(.15, c.tag - .2, .62),
    ...burst(c.push + .2, Math.min(c.bytes + 1.2, c.scale - .2), .55),
    ...burst(c.cta + .3, c.end - .3, .8),
  ];
}

export function websocketSfx(c: WebsocketCues): SfxCue[] {
  const ticks = priceTicks(c);
  return [
    { at: .02, kind: "whoosh" },
    ...ticks.filter((at) => at < c.tag).map((at) => ({ at, kind: "key" as const })),
    { at: c.refresh + .25, kind: "pop" },
    { at: c.tag, kind: "whoosh" },
    { at: c.tag + .35, kind: "thud" },
    { at: c.pov, kind: "whoosh" },
    { at: c.pov + .9, kind: "pop" },
    { at: c.watch + .3, kind: "tap" },
    { at: c.watch + .7, kind: "chime" },
    { at: c.poll, kind: "whoosh" },
    ...[0, 1, 2, 3].map((i) => ({ at: c.poll + .5 + i * .5, kind: "key" as const })),
    { at: c.flood - .3, kind: "riser" },
    { at: c.flood + .4, kind: "buzz" },
    { at: c.miss + .7, kind: "thud" },
    { at: c.ws, kind: "whoosh" },
    { at: c.upgrade + .3, kind: "pop" },
    { at: c.accept + .3, kind: "thud" },
    { at: c.accept + .5, kind: "chime" },
    { at: c.open + .2, kind: "shimmer" },
    ...ticks.filter((at) => at > c.push && at < c.scale).map((at) => ({ at: at + .25, kind: "pop" as const })),
    { at: c.bytes + .3, kind: "pop" },
    { at: c.scale, kind: "whoosh" },
    { at: c.scale + .5, kind: "shimmer" },
    { at: c.twist - .5, kind: "riser" },
    { at: c.twist + .1, kind: "whoosh" },
    { at: c.snap, kind: "thud" },
    { at: c.snap + .1, kind: "buzz" },
    ...[0, 1, 2].map((i) => ({ at: c.retry + .3 + [0, .6, 1.5][i], kind: "key" as const })),
    { at: c.resub + .3, kind: "chime" },
    { at: c.buy, kind: "whoosh" },
    { at: c.buy + .45, kind: "tap" },
    { at: c.http + .4, kind: "whoosh" },
    { at: c.http + 1.6, kind: "pop" },
    { at: c.update + .6, kind: "chime" },
    { at: c.rule, kind: "whoosh" },
    { at: c.rule + .3, kind: "pop" },
    { at: c.sse + .2, kind: "pop" },
    { at: c.once + .2, kind: "pop" },
    { at: c.cta, kind: "whoosh" },
    { at: c.cta + .5, kind: "pop" },
    { at: c.follow + .2, kind: "tap" },
    { at: c.follow + .45, kind: "chime" },
  ];
}
