import type { Timeline } from "./model";
import type { SfxCue } from "./motion/sfx";

/** Beat starts (s) for the long-form "Design Netflix" video, plus phrase cues inside beats. */
export type NetflixCues = Record<string, number> & { end: number };

export const BEATS = [
  "open1", "open2", "req1", "req2", "req3", "req4", "est1", "est2", "est3", "est4", "api1", "api2", "api3",
  "hld1", "hld2", "hld3", "hld4", "hld5", "pipe1", "pipe2", "pipe3", "pipe4", "pipe5", "abr1", "abr2", "abr3",
  "cdn1", "cdn2", "cdn3", "play1", "play2", "play3", "play4", "data1", "data2", "data3", "data4", "scale1", "scale2",
  "recap1", "recap2", "cta",
] as const;
export type BeatId = (typeof BEATS)[number];

/** Interview roadmap steps shown in the top bar; each opens at a beat. */
export const STEPS: [BeatId, string][] = [
  ["req1", "Requirements"], ["est1", "Estimate"], ["api1", "APIs"], ["hld1", "High-level design"],
  ["pipe1", "Deep dives"], ["data1", "Data"], ["scale1", "Scale"], ["recap1", "Recap"],
];

/** Chapter cards (beat that opens it, small label, title). */
export const CHAPTERS: [BeatId, string, string][] = [
  ["req1", "STEP 1", "Requirements"], ["est1", "STEP 2", "Back-of-the-envelope estimate"], ["api1", "STEP 3", "APIs"],
  ["hld1", "STEP 4", "High-level design"], ["pipe1", "DEEP DIVE 1", "Video processing pipeline"],
  ["abr1", "DEEP DIVE 2", "Adaptive bitrate streaming"], ["cdn1", "DEEP DIVE 3", "The CDN: Open Connect"],
  ["data1", "STEP 6", "Data storage"], ["scale1", "STEP 7", "Scale and reliability"], ["recap1", "RECAP", "Two paths"],
];

/** Scene shown for each run of beats. */
export const SCENES: [BeatId, string][] = [
  ["open1", "title"], ["open2", "roadmap"], ["req1", "req"], ["req4", "readheavy"], ["est1", "numbers"], ["est3", "edge"],
  ["est4", "versions"], ["api1", "api"], ["hld1", "hld"], ["pipe1", "pipe"], ["pipe3", "ladder"], ["pipe5", "package"],
  ["abr1", "abr"], ["cdn1", "oc"], ["cdn3", "fill"], ["play1", "play"], ["data1", "data"], ["scale1", "scale"],
  ["recap1", "hld"], ["cta", "end"],
];

const PHRASES: [string, BeatId, string][] = [
  ["interview", "open1", "It's one of"], ["stepwise", "open1", "Let's design"],
  ["roadEst", "open2", "a quick estimate"], ["roadApi", "open2", "the APIs"], ["roadHld", "open2", "the high-level"], ["roadDeep", "open2", "deep dives"],
  ["studios", "req1", "Studios upload"], ["browse", "req1", "Users browse"], ["watch", "req1", "And users watch"],
  ["resume", "req2", "Resume from"], ["adaptive", "req2", "And video quality"], ["scope", "req2", "Payments and"],
  ["avail", "req3", "The service must"], ["fast", "req3", "Video must start"], ["global", "req3", "And it must work"],
  ["once", "req4", "A movie is uploaded"], ["drives", "req4", "That one fact"],
  ["members", "est1", "Netflix reported"], ["daily", "est1", "Let's assume 100"],
  ["mbps", "est2", "Netflix recommends"], ["peak", "est2", "Let's assume 10"], ["tbps", "est2", "10 million times"],
  ["close", "est3", "So the video"], ["cdnName", "est3", "That's a CDN"],
  ["versions", "est4", "different resolutions"], ["files", "est4", "So one hour"],
  ["upload", "api1", "that sends the video"], ["parts", "api1", "Big files"],
  ["home", "api2", "For viewers"], ["play", "api2", "Then a play API"], ["manifest", "api2", "It returns a manifest"],
  ["progress", "api3", "And a progress"], ["device", "api3", "so you can resume"],
  ["paths", "hld1", "The upload path"], ["gateway", "hld1", "Both enter"],
  ["s3", "hld2", "On the upload path"], ["metaSave", "hld2", "and saves its details"],
  ["queue", "hld3", "Then it puts"], ["transcode", "hld3", "transcodes the video"], ["push", "hld3", "and pushes"],
  ["opens", "hld4", "On the watch path"], ["cacheRead", "hld4", "The playback service reads"], ["backed", "hld4", "backed by"],
  ["press", "hld5", "When the user presses"], ["flow", "hld5", "The video then flows"], ["never", "hld5", "Our own servers"],
  ["slow", "pipe1", "Encoding it"], ["chunks", "pipe2", "So we split"], ["netflixChunks", "pipe2", "Netflix describes"], ["parallel", "pipe2", "Each chunk is encoded"],
  ["low", "pipe3", "from a low"], ["codecs", "pipe3", "Different devices"],
  ["ownLadder", "pipe4", "A smart detail"], ["cartoon", "pipe4", "A simple cartoon"], ["saves", "pipe4", "This saves"],
  ["segments", "pipe5", "Finally, the video"], ["manifestFile", "pipe5", "and described by"], ["stored", "pipe5", "The files are stored"],
  ["abrName", "abr1", "This is called"], ["reads", "abr2", "The player first"], ["checks", "abr2", "Before each segment"], ["two", "abr2", "how fast the network"],
  ["fastNet", "abr3", "If the network is fast"], ["slowNet", "abr3", "If the network slows"], ["soft", "abr3", "That's why"],
  ["hundred", "cdn1", "Netflix says"], ["ixp", "cdn2", "at internet exchange"], ["free", "cdn2", "Qualifying providers"],
  ["normal", "cdn3", "Here's the clever"], ["advance", "cdn3", "Netflix fills"], ["night", "cdn3", "and copies those"],
  ["report", "play1", "First, the appliances"], ["aws", "play1", "to the control plane"],
  ["licence", "play2", "The playback service checks"], ["pick", "play2", "and picks the right"],
  ["steer", "play3", "A steering service"], ["rank", "play3", "by file availability"],
  ["stream", "play4", "Your device then"], ["before", "play4", "Netflix sums it up"], ["after", "play4", "Everything after"],
  ["meta", "data1", "is read far more"], ["history", "data2", "Viewing history"], ["ratio", "data2", "Netflix has said"],
  ["cassandra", "data3", "It stores them"], ["evcache", "data3", "with a cache called"],
  ["search", "data4", "Search uses"], ["recs", "data4", "And recommendations"], ["homeRead", "data4", "so the home page"],
  ["more", "scale1", "so we just add"], ["spike", "scale1", "The queue protects"],
  ["region", "scale2", "We run in"], ["oca2", "scale2", "And the player"], ["switch", "scale2", "so if one fails"],
  ["store2", "recap1", "store the raw file"], ["watch2", "recap2", "and video from"],
  ["subscribe", "cta", "If this helped"],
];

function phraseAt(timeline: Timeline, id: string, words: string): number {
  const index = timeline.beats.findIndex((beat) => beat.id === id);
  const timed = timeline.beats[index];
  if (!timed) throw new Error(`Netflix video needs beat ${id}.`);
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

export function netflixCues(timeline: Timeline): NetflixCues {
  const c: Record<string, number> = {};
  for (const id of BEATS) {
    const timed = timeline.beats.find((beat) => beat.id === id);
    if (!timed) throw new Error(`Netflix video needs beat ${id}.`);
    c[id] = timed.startFrame / timeline.fps;
  }
  for (const [name, id, words] of PHRASES) c[name] = phraseAt(timeline, id, words);
  c.end = timeline.totalFrames / timeline.fps;
  return c as NetflixCues;
}

/** Index of the beat playing at time t. */
export function beatIndexAt(c: NetflixCues, t: number): number {
  let i = 0;
  BEATS.forEach((id, k) => { if (t >= c[id]) i = k; });
  return i;
}

/** Scene name at time t, plus when it started and when the next scene starts. */
export function sceneAt(c: NetflixCues, t: number): { name: string; from: number; to: number; index: number } {
  let k = 0;
  SCENES.forEach(([id], i) => { if (t >= c[id]) k = i; });
  return { name: SCENES[k][1], from: c[SCENES[k][0]], to: k + 1 < SCENES.length ? c[SCENES[k + 1][0]] : c.end, index: k };
}

export function netflixSfx(c: NetflixCues): SfxCue[] {
  const cues: SfxCue[] = [{ at: .02, kind: "chime" }];
  for (const [id] of CHAPTERS) cues.push({ at: c[id], kind: "whoosh" });
  for (const name of ["studios", "browse", "watch", "resume", "adaptive", "tbps", "cdnName", "upload", "manifest", "s3", "queue", "push", "press",
    "chunks", "parallel", "ownLadder", "segments", "slowNet", "hundred", "advance", "licence", "steer", "stream", "ratio", "cassandra", "recs", "region", "switch", "subscribe"]) {
    cues.push({ at: c[name] + .1, kind: "pop" });
  }
  cues.push({ at: c.est3 + .5, kind: "buzz" }, { at: c.slowNet + .3, kind: "buzz" }, { at: c.subscribe + .5, kind: "chime" });
  return cues.filter((cue) => cue.at >= 0 && cue.at < c.end).sort((a, b) => a.at - b.at);
}
