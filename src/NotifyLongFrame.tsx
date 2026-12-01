import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { type MotionScene, clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createNotifyScene } from "./NotifyLongScene";
import { BEATS, CHAPTERS, type BeatId, beatIndexAt, notifyCues } from "./notifyLongModel";
import "./longform.css";

const ease = (t: number, at: number, len: number) => out(clamp((t - at) / len));
const CARD = 1.8;

type Panel = { kicker: string; title: string; items: ReactNode[]; source?: string; side?: "left" };
const PANELS: Partial<Record<BeatId, Panel>> = {
  req1: { kicker: "FUNCTIONAL", title: "Three channels", items: ["Push · iPhone and Android", "SMS text messages", "Email"] },
  req2: { kicker: "WHO SENDS", title: "Many teams", items: ["Payments · receipts", "Security · one-time passwords", "Marketing · offers", <>Instant <em>or</em> scheduled</>] },
  req3: { kicker: "USER CONTROL", title: "Opt-outs", items: ["Per channel", "Per category", "Respected every time"] },
  req4: { kicker: "NON-FUNCTIONAL", title: "How well", items: [<>Tens of millions a day <em>(our assumption)</em></>, "Near real time", "Never silently lose a message", "Never show a duplicate"] },
  prov1: { kicker: "PUSH GOES THROUGH", title: "Providers", items: ["APNs · Apple Push Notification service", "FCM · Firebase Cloud Messaging"], side: "left" },
  prov2: { kicker: "DEVICE TOKEN", title: "How push finds a phone", items: ["1 · Phone registers, gets a token", "2 · App sends token to our backend", "3 · We send message + token to APNs / FCM"], side: "left" },
  prov3: { kicker: "PROVIDER RULES", title: "Limits", items: [<>Payload <em>≤ 4 KB</em> (APNs and FCM)</>, <>FCM <em>high</em>: delivered immediately</>, <>FCM <em>normal</em>: may wait, saves battery</>], source: "Apple Developer docs · Firebase docs", side: "left" },
  prov4: { kicker: "TOKENS EXPIRE", title: "Stale tokens", items: [<>No connection for <em>a month</em> → stale</>, <>Android: <em>270 days</em> inactive → expired</>, <>Reply <em>UNREGISTERED</em> → delete it</>], source: "Firebase docs · Manage registration tokens", side: "left" },
  prov5: { kicker: "OUR REAL JOB", title: "Decide and hand off", items: ["What to send", "To whom", "Through which channel", "Hand it over reliably"], side: "left" },
  naive1: { kicker: "VERSION 1", title: "One server", items: ["Every team calls it", "It calls every provider directly", "One request at a time"] },
  naive2: { kicker: "WHY IT BREAKS", title: "Problems", items: ["Single point of failure", "A slow provider blocks everyone", "Can't absorb a big campaign"] },
  api: { kicker: "STEP 1 · API", title: "POST /v1/notifications", items: [<code key="c">{"{ userId, template, data, requestId }"}</code>, "requestId is unique per message"] },
  auth: { kicker: "STEP 2 · GATEKEEPER", title: "Auth + rate limits", items: ["Who is calling?", "Rate limit per calling team", "One buggy service can't spam everyone"], source: "LinkedIn Engineering · Air Traffic Controller (2018)" },
  enrich: { kicker: "STEP 3 · ENRICH", title: "Who is this user?", items: ["Preferences and opt-outs", "Device tokens, phone, email", "Cache in front of the database"] },
  rules: { kicker: "STEP 4 · RULES", title: "Should we send?", items: ["Opted out of this category?", "Middle of the night for them?", "Render the template per channel"] },
  queue: { kicker: "STEP 5 · QUEUES", title: "One queue per channel", items: ["Push queue", "SMS queue", "Email queue"] },
  decouple: { kicker: "WHY QUEUES", title: "Isolation", items: ["Slow email → only the email queue grows", "Push and SMS keep flowing", <>Netflix: queues split by <em>priority</em></>], source: "InfoQ on Netflix's RENO (2022)" },
  workers: { kicker: "STEP 6 · WORKERS", title: "Stateless workers", items: ["Pull from the queue", "Call the provider", "Spike? Add more workers"] },
  log: { kicker: "STEP 7 · LOG", title: "Notification log", items: ["queued → sent → delivered / failed", "Debug, history, metrics"] },
  retry: { kicker: "FAILURES HAPPEN", title: "Retries", items: ["Providers fail, networks time out", "Instant tight-loop retries make it worse"] },
  dlq: { kicker: "GIVE UP SAFELY", title: "Dead letter queue", items: ["Stop after max attempts", "Park the message", "Inspect and replay later"], source: "AWS docs · SQS dead-letter queues" },
  dupes: { kicker: "AT-LEAST-ONCE", title: "Duplicates", items: ["Queues may deliver a message twice", "Retries add more copies"], source: "AWS docs · SQS at-least-once delivery" },
  idem: { kicker: "IDEMPOTENCY", title: "Send once", items: ["Every message carries its ID", "Seen this ID? → skip", "New ID → send and record"] },
  stale: { kicker: "EXPIRY", title: "Drop stale messages", items: ["An OTP is useless after minutes", "Older than the threshold → drop"], source: "InfoQ on Netflix's RENO (2022)" },
  rights: { kicker: "LINKEDIN · AIR TRAFFIC CONTROLLER", title: "The 5 rights", items: ["Right message", "Right member", "Right channel", "Right time", "Right frequency"], source: "LinkedIn Engineering (2018)", side: "left" },
  caps: { kicker: "LESS IS MORE", title: "Send smarter", items: ["Frequency cap per user", "Merge updates into a digest", "Pick a sensible time", <>LinkedIn: complaints <em>cut in half</em></>], source: "LinkedIn Engineering (2018)", side: "left" },
  safety: { kicker: "THE HBO MAX LESSON", title: "Guardrails", items: ["Test and real audiences kept apart", "Test templates can't reach users", "Big sends need a 2nd approval"], side: "left" },
  track: { kicker: "CLOSE THE LOOP", title: "Tracking", items: ["Providers: delivered / failed", "App: opened, clicked", "Remove invalid tokens"] },
  partition: { kicker: "SCALE", title: "Partition by user ID", items: ["All of a user's messages → one task", <>Local state read: <em>a couple of ms</em></>, <>Remote call: <em>10–100 ms</em></>], source: "LinkedIn Engineering (2018)" },
  dc: { kicker: "AVAILABILITY", title: "Multiple data centers", items: ["Same pipeline in each", "One fails → traffic moves"] },
};
const RECAP = ["Notification service", "Auth + rate limit", "Preferences + contacts", "Rules + template", "Channel queue", "Workers → APNs · FCM · SMS · Email", "Retries · dedup · DLQ", "Logged"];

export function NotifyLongFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => notifyCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createNotifyScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const segs = timeline.reel.beats[index].captionSegments;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : (() => { const p = local / timed.durationFrames / .9; const total = segs.reduce((s, x) => s + x.caption.length + 1, 0); let e = 0; for (const x of segs) { e += (x.caption.length + 1) / total; if (p < e) return x.caption; } return segs.at(-1)!.caption; })());
  const bi = beatIndexAt(c, t);
  const beat = BEATS[bi];
  const chapter = [...CHAPTERS].reverse().find(([, id]) => t >= c[id]);
  const card = CHAPTERS.find(([, id]) => t >= c[id] && t < c[id] + CARD);
  const panel = PANELS[beat];
  const pAt = c[beat] + (card ? CARD : .15);
  const fade = (at: number) => ({ opacity: ease(t, at, .35), transform: `translateY(${(1 - ease(t, at, .45)) * 30}px)` });
  const ending = t >= c.cta;

  return <article id="reel-frame" className="lf">
    <canvas ref={canvas} className="motion-canvas" width={1920} height={1080} role="img"
      aria-label="Animated 3D system design diagram of a notification system: providers APNs and FCM, a naive single server, then a notification service with auth and rate limiting, cache and database, rules and templates, per-channel queues, workers, retries with backoff, a dead letter queue, a deduplication store, tracking, partitions and multiple data centers." />
    <div className="lf-vignette" />

    {chapter && !ending && <div className="lf-crumb"><b>{chapter[0]}</b>{chapter[2].toUpperCase()}</div>}
    <div className="lf-brand">DECODING SYSTEM DESIGN</div>

    {beat === "hbo2" && t >= c.intern && t < c.reach && <div className="lf-quote" style={fade(c.intern)}>
      <p>“…yes, it was the intern.”</p>
      <small>HBO Max Help on Twitter, 18 June 2021 · reported by CBS News, The Week</small>
    </div>}
    {(beat === "hbo1") && <div className="lf-source" style={fade(c.hbo1 + .4)}>Thu <b>17 June 2021</b> · a real email, shown as a recreation</div>}
    {beat === "intro" && <div className="lf-title" style={fade(c.intro + .2)}>
      <small>SYSTEM DESIGN · STEP BY STEP</small><strong>Designing a Notification System</strong><span>Push · SMS · Email</span>
    </div>}

    {panel && !card && t >= pAt - .05 && <div className={`lf-panel ${panel.side ?? ""}`} data-settled={t > pAt + 1 || undefined} style={fade(pAt)}>
      <small>{panel.kicker}</small><h3>{panel.title}</h3>
      <ul>{panel.items.map((it, i) => <li key={i} style={{ opacity: ease(t, pAt + .25 + i * .35, .3) }}>{it}</li>)}</ul>
    </div>}
    {panel?.source && !card && t >= pAt && <div className="lf-source" style={fade(pAt + .6)}>Source: <b>{panel.source}</b></div>}

    {beat === "backoff" && <div className="lf-backoff" style={fade(c.backoff + .1)}>
      <small>RETRY SCHEDULE · EXPONENTIAL BACKOFF</small>
      <div className="lf-lane"><span>no jitter</span>{[1, 2, 4, 8].map((s, i) => <i key={i} style={{ left: `${12 + s * 10}%`, background: "#ff6b5c", opacity: ease(t, c.backoff + .5 + i * .4, .2) }} />)}{[1, 2, 4, 8].map((s, i) => <b key={`b${i}`} style={{ left: `${12 + s * 10}%`, opacity: ease(t, c.backoff + .5 + i * .4, .2) }}>{s}s</b>)}</div>
      {[0, 1, 2].map((w) => <div key={w} className="lf-lane" style={{ height: 44, marginTop: 10 }}><span style={{ top: 8 }}>worker {w + 1}</span>{[1, 2, 4, 8].map((s, i) => <i key={i} style={{ top: 6, height: 32, left: `${12 + s * 10 + (t >= c.jitter ? ((w * 37 + i * 53) % 9) - 4 : 0)}%`, background: t >= c.jitter ? "#22c07a" : "#ff6b5c", transition: "none", opacity: ease(t, c.backoff + .5 + i * .4, .2) }} />)}</div>)}
      <div style={{ marginTop: 18, font: "600 28px/1.3 Inter, sans-serif", color: "#d7e0ec", opacity: ease(t, c.aws, .3) }}>AWS simulation: adding jitter cut the number of calls by <b style={{ color: "#ffcf5c" }}>more than half</b>. <span style={{ color: "#8aa0bd" }}>· AWS Architecture Blog</span></div>
    </div>}

    {(beat === "recap1" || beat === "recap2") && <div className="lf-panel left" style={fade(c.recap1 + .2)}>
      <small>THE FULL PATH</small><h3>One notification</h3>
      <ul>{RECAP.map((s, i) => <li key={s} style={{ opacity: .25 + .75 * ease(t, c.recap1 + .6 + i * ((c.cta - c.recap1 - 1) / RECAP.length), .3) }}>{s}</li>)}</ul>
    </div>}

    {card && <div className="lf-chapter" style={{ opacity: 1 - ease(t, c[card[1]] + CARD - .3, .3) }}>
      <small style={{ opacity: ease(t, c[card[1]], .3) }}>CHAPTER {card[0]}</small>
      <strong style={{ opacity: ease(t, c[card[1]] + .15, .35) }}>{card[2]}</strong><i />
    </div>}

    {ending && <div className="lf-end" style={{ opacity: ease(t, c.cta, .5) }}>
      <img src="/brand/avatar.png" alt="sudoengineer channel avatar" />
      <strong>@sudoengineer</strong><span>System design, explained step by step</span>
      <button style={{ transform: `scale(${t > c.subscribe + .2 && t < c.subscribe + .5 ? .94 : 1})` }}>Subscribe</button>
    </div>}

    <div className={`lf-caption ${caption ? "" : "gap"}`}>{caption}</div>
    <div className="lf-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="lf-watermark">STORYBOARD · NO VOICE</div>}
    {guides && <div className="safe-guide"><span>SAFE AREA</span></div>}
  </article>;
}
