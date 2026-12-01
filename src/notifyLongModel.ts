import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/** Beat starts (s) for the long-form notification-system video, plus phrase cues inside beats. */
export type NotifyCues = Record<string, number> & { end: number };

export const BEATS = [
  "hbo1", "hbo2", "intro", "req1", "req2", "req3", "req4", "prov1", "prov2", "prov3", "prov4", "prov5",
  "naive1", "naive2", "api", "auth", "enrich", "rules", "queue", "decouple", "workers", "log",
  "retry", "backoff", "dlq", "dupes", "idem", "stale", "rights", "caps", "safety", "track", "partition", "dc",
  "recap1", "recap2", "cta",
] as const;
export type BeatId = (typeof BEATS)[number];

/** Chapter cards (index, beat that opens the chapter, title). */
export const CHAPTERS: [number, BeatId, string][] = [
  [1, "req1", "Requirements"], [2, "prov1", "How delivery really works"], [3, "naive1", "A naive design"],
  [4, "api", "A better design"], [5, "retry", "Reliability"], [6, "rights", "Respect the user"],
  [7, "track", "Tracking and scale"], [8, "recap1", "Recap"],
];

const PHRASES: [string, BeatId, string][] = [
  ["subject", "hbo1", "The subject line"], ["inside", "hbo1", "Inside, there"],
  ["intern", "hbo2", "HBO Max later"], ["reach", "hbo2", "A notification system can"], ["careless", "hbo2", "If it's careless"], ["weak", "hbo2", "If it's weak"],
  ["teams", "req2", "Many teams"], ["scheduled", "req2", "Others are scheduled"],
  ["scale", "req4", "Let's assume"], ["realtime", "req4", "Delivery should feel"], ["lose", "req4", "We should never"],
  ["apns", "prov1", "For iPhones"], ["fcm", "prov1", "For Android"],
  ["token", "prov2", "When a user installs"], ["backend", "prov2", "The app sends"], ["notify", "prov2", "To notify the user"],
  ["kb", "prov3", "Both APNs and FCM"], ["priority", "prov3", "FCM also lets"], ["high", "prov3", "High priority"],
  ["month", "prov4", "FCM considers"], ["unreg", "prov4", "When FCM replies"],
  ["ourjob", "prov5", "So our real job"],
  ["crash", "naive2", "If that one server"], ["slow", "naive2", "If the email provider"], ["campaign", "naive2", "And one server"],
  ["ratelimit", "auth", "rate limits"], ["linkedin1", "auth", "LinkedIn's notification"],
  ["cache", "enrich", "Hot data"], ["optout", "rules", "Has the user"], ["night", "rules", "Is it the middle"], ["render", "rules", "Finally, it renders"],
  ["onequeue", "queue", "one queue per channel"], ["emailslow", "decouple", "If the email provider"], ["netflix", "decouple", "Netflix's notification"],
  ["spike", "workers", "Workers are stateless"],
  ["loop", "retry", "But retrying instantly"], ["jitter", "backoff", "And add jitter"], ["aws", "backoff", "In an AWS simulation"],
  ["replay", "dlq", "The message moves"], ["twice", "dupes", "Queues like Amazon"], ["skip", "idem", "If that ID"],
  ["otp", "stale", "A one-time password"], ["netflix2", "stale", "Netflix's system"],
  ["atc", "rights", "LinkedIn's platform"], ["five", "rights", "the right message"],
  ["digest", "caps", "merge many"], ["half", "caps", "LinkedIn reported"],
  ["fence", "safety", "Keep test and production"], ["approval", "safety", "and very large sends"],
  ["opens", "track", "the app reports"], ["invalid", "track", "Invalid tokens"],
  ["member", "partition", "LinkedIn routes"], ["local", "partition", "A local read"],
  ["fail", "dc", "so if one goes down"],
  ["auth2", "recap1", "It is authenticated"], ["queue2", "recap1", "placed on a channel queue"],
  ["deliver2", "recap2", "Workers deliver"], ["logged", "recap2", "And every step"],
  ["subscribe", "cta", "If this helped"],
];

function phraseAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`Notification video needs beat ${id}.`);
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

export function notifyCues(timeline: Timeline): NotifyCues {
  const c: Record<string, number> = {};
  for (const id of BEATS) {
    const timed = timeline.beats.find((beat) => beat.id === id);
    if (!timed) throw new Error(`Notification video needs beat ${id}.`);
    c[id] = timed.startFrame / timeline.fps;
  }
  for (const [name, id, words] of PHRASES) c[name] = phraseAt(timeline, id, words);
  c.end = timeline.totalFrames / timeline.fps;
  return c as NotifyCues;
}

/** 3D set: 0 inbox (cold open), 1 channels studio (requirements), 2 architecture world, 3 control tower, 4 partitions + data centres. */
export function notifySet(c: NotifyCues, t: number): number {
  const plan: [number, number][] = [[c.intro, 1], [c.prov1, 2], [c.rights, 3], [c.track, 2], [c.partition, 4], [c.recap1, 2]];
  let set = 0;
  for (const [at, index] of plan) if (t >= at) set = index;
  return set;
}

/** Index of the beat playing at time t. */
export function beatIndexAt(c: NotifyCues, t: number): number {
  let i = 0;
  BEATS.forEach((id, k) => { if (t >= c[id]) i = k; });
  return i;
}

export function notifySfx(c: NotifyCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "chime" }, { at: c.subject + .1, kind: "pop" }, { at: c.intern, kind: "thud" }];
  for (const [, id] of CHAPTERS) cues.push({ at: c[id], kind: "whoosh" }, { at: c[id] + .35, kind: "thud" });
  for (const name of ["token", "kb", "unreg", "crash", "ratelimit", "onequeue", "spike", "jitter", "replay", "skip", "otp", "five", "half", "fence", "invalid", "local", "fail", "subscribe"]) {
    cues.push({ at: c[name] + .15, kind: "pop" });
  }
  cues.push({ at: c.slow + .2, kind: "buzz" }, { at: c.loop + .2, kind: "buzz" }, { at: c.twice + .3, kind: "buzz" }, { at: c.netflix + .2, kind: "shimmer" }, { at: c.subscribe + .5, kind: "chime" });
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
