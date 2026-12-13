import { useMemo, type ReactNode } from "react";
import { Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { EndCard, ProofCard, silentSegment } from "./motion/Story";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type EdCues, POINTS, edCues, edScene } from "./edModel";
import { Box, Chip, Edge, lerp, vis, type Node } from "./BlinkitHldFrame";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import "./uberGeo.css";
import "./blinkitHld.css";

// "Event-Driven Architecture": a 5-point interview checklist on top; one diagram that grows from direct calls to one
// event on a Kafka topic with three subscribers; then eventual consistency, a consumer failure, and duplicate events
// fixed by idempotency. The UPI flow is a simplified, illustrative example; the scale facts are Uber's and PhonePe's.
const Y = "#ffd23f", G = "#3ee08a", BLUE = "#4f9dff", PURPLE = "#a78bfa", RED = "#ff5a5f", INK = "#eef2f6", MUTED = "#8a97a6";
const PROOF = "/proof/event-driven/";
type P = { c: EdCues; t: number };

const PHONE: Node = { x: 200, y: 780, w: 220, label: "UPI app", icon: "📱", color: INK };
const PAY: Node = { x: 650, y: 780, w: 320, label: "Payment", icon: "💳", color: Y };
const SVC: Node[] = [
  { x: 200, y: 1250, w: 230, label: "SMS", icon: "💬", color: BLUE },
  { x: 540, y: 1250, w: 250, label: "Cashback", icon: "🎁", color: G },
  { x: 880, y: 1250, w: 230, label: "History", icon: "📜", color: PURPLE },
];
const PIPE = { x0: 120, x1: 960, y: 1020, h: 84 };

function Envelope({ x, y, label, color = Y, sub, scale = 1, opacity = 1 }: { x: number; y: number; label: string; color?: string; sub?: string; scale?: number; opacity?: number }) {
  if (opacity <= 0) return null;
  const w = [...label].length * 15 + 74, h = sub ? 82 : 52;
  return <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill="#0f151c" stroke={color} strokeWidth={3} />
    <text x={-w / 2 + 16} y={sub ? -6 : 8} className="ub-svgtxt" fontSize={24} fill={color}>✉</text>
    <text x={-w / 2 + 48} y={sub ? -6 : 8} className="ub-svgtxt ub-mono" fontSize={22} fill={INK}>{label}</text>
    {sub && <text x={-w / 2 + 48} y={26} className="ub-svgtxt ub-mono" fontSize={18} fill={MUTED}>{sub}</text>}
  </g>;
}

function Checklist({ c, t, ends }: P & { ends: number }) {
  if (t < c["hook.2"] || t > ends + .3) return null;
  const labels = ["1 · Why", "2 · Event", "3 · Kafka", "4 · Delay", "5 · Fail", "★ Twice"];
  const recap = t >= c.rule;
  return <g opacity={1 - clamp((t - ends) / .3)}>
    {POINTS.map((id, k) => {
      const x = 190 + k * 140, next = k + 1 < POINTS.length ? c[POINTS[k + 1]] : c.rule;
      const active = !recap && t >= c[id] && t < next, done = t >= next;
      const pulse = recap ? clamp(1 - Math.abs(t - (c.rule + .3 + k * .45)) / .3) : 0;
      const color = active || pulse > 0 ? Y : done ? G : MUTED;
      return <g key={id} style={pop(t, c["hook.2"] + .15 + k * .08)}>
        {(active || pulse > 0) && <rect x={x - 70} y={606} width={140} height={68} rx={34} fill={Y} opacity={.22 + .2 * pulse} />}
        <rect x={x - 64} y={612} width={128} height={56} rx={28} fill="#141c25" stroke={color} strokeWidth={active ? 4 : 2.5} />
        <text x={x} y={648} textAnchor="middle" className="ub-svgtxt" fontSize={20} fill={done || active ? INK : MUTED}>{labels[k]}</text>
        {done && <g style={pop(t, next)}><circle cx={x + 56} cy={614} r={15} fill={G} /><text x={x + 56} y={621} textAnchor="middle" className="ub-svgtxt" fontSize={18} fill="#0b1016">✓</text></g>}
      </g>;
    })}
  </g>;
}

function HookScene({ c, t }: P) {
  const o = vis(t, -1, c.problem, .35);
  if (o <= 0) return null;
  const ans = out((t - c["hook.1"] - .1) / .4), stamp = clamp((t - c["hook.1"] - 1.2) / .2);
  return <g opacity={o}>
    <g style={pop(t, .5)}>
      <rect x={100} y={760} width={760} height={150} rx={36} fill="#141c25" stroke={BLUE} strokeWidth={3.5} />
      <text x={140} y={815} className="ub-svgtxt" fontSize={26} fill={BLUE}>👔 Interviewer</text>
      <text x={140} y={870} className="ub-svgtxt" fontSize={34} fill={INK}>Event-driven architecture kya hai?</text>
    </g>
    {ans > 0 && <g opacity={ans} transform={`translate(${(1 - ans) * 60} 0)`}>
      <rect x={260} y={960} width={700} height={150} rx={36} fill="#141c25" stroke={stamp > 0 ? RED : MUTED} strokeWidth={3.5} />
      <text x={300} y={1015} className="ub-svgtxt" fontSize={26} fill={MUTED}>🙋 You</text>
      <text x={300} y={1070} className="ub-svgtxt" fontSize={36} fill={INK}>"We use Kafka."</text>
    </g>}
    {stamp > 0 && <g transform={`translate(880 970) rotate(-12) scale(${1.4 - .4 * stamp})`} opacity={stamp}>
      <circle r={58} fill={RED} /><text y={22} textAnchor="middle" className="ub-svgtxt" fontSize={64} fill="#fff">✗</text>
    </g>}
    <Chip x={610} y={1180} size={24} text="too basic" color={RED} opacity={vis(t, c["hook.1"] + 1.5, c.problem)} />
    <Chip x={540} y={1300} size={30} text="5 points mein answer do 👇" color={Y} opacity={vis(t, c["hook.2"] + .3, c.problem)} />
  </g>;
}

/** The services row; `down` greys out Cashback, `glow` lights one service. */
function Services({ s, dim = 1, down = 0, back = 0, slow = 0 }: { s: number; dim?: number; down?: number; back?: number; slow?: number }) {
  return <>{SVC.map((n, k) => {
    const isCash = k === 1;
    const color = isCash && slow > 0 ? RED : isCash && down > 0 && back < 1 ? MUTED : n.color;
    return <g key={n.label} opacity={isCash && down > 0 && back < 1 ? 1 - .5 * down : 1}>
      <Box n={{ ...n, color }} s={clamp(s * 1.4 - k * .2)} dim={dim} glow={isCash ? Math.max(slow, back * (1 - back)) : 0} />
    </g>;
  })}</>;
}

/** Points 1–3 and the recap: direct calls → one event → Kafka topic with three subscribers. */
function FlowScene({ c, t, recap = false }: P & { recap?: boolean }) {
  const o = recap ? 1 : vis(t, c.problem, c.tradeoff, .3);
  if (o <= 0) return null;
  const s = (a: number) => recap ? 1 : out((t - a) / .35);
  const direct = !recap && t < c.event + .9;
  const cut = recap ? 1 : clamp((t - c.event - .1) / .6);
  const evt = recap || t >= c["event.1"];
  const pipeOn = recap || t >= c.broker;
  const proof = recap ? 0 : Math.max(vis(t, c["broker.1"] + .1, c["broker.2"] - .1, .3), vis(t, c["broker.2"] + .1, c.tradeoff, .3));
  const dim = 1 - .7 * proof;
  const slow = !recap && t >= c["problem.2"] && t < c.event ? clamp((t - c["problem.2"]) / .3) : 0;
  // the event's drop into the pipe, then fan-out copies to every subscriber
  const drop = recap ? 1 : clamp((t - c.broker - .5) / .6);
  const fan = recap ? (t - c.rule) * .6 : (t - c.broker - 1.2) * .7;
  return <g opacity={o}>
    <g opacity={dim}>
      {!recap && <><Box n={PHONE} s={s(c.problem + .2)} dim={1} />
        <Edge d={`M ${PHONE.x + 112} 780 H ${PAY.x - 166}`} s={s(c.problem + .5)} color={INK} /></>}
      <Box n={PAY} s={recap ? 1 : s(c.problem + .4)} dim={1} glow={evt && !pipeOn ? 1 : 0} />
      {direct && SVC.map((n, k) => {
        const d = `M ${PAY.x} 822 C ${PAY.x} 1000, ${n.x} 1040, ${n.x} 1204`;
        const draw = s(c["problem.1"] + .2 + k * .35);
        return <g key={k} opacity={1 - cut}>
          <Edge d={d} s={draw} color={slow > 0 && k === 1 ? RED : Y} />
          {cut > 0 && <text x={lerp(PAY.x, n.x, .5)} y={1010} textAnchor="middle" className="ub-svgtxt" fontSize={44} fill={RED} opacity={cut}>✂</text>}
        </g>;
      })}
      <Services s={recap ? 1 : s(c["problem.1"] + .1)} slow={slow} />
      {slow > 0 && <>
        <Chip x={540} y={1360} size={24} text="⏳ cashback slow" color={RED} opacity={slow} />
        <Chip x={PAY.x} y={880} size={24} text="payment stuck ⏳" color={RED} bg="#2a1416" opacity={clamp((t - c["problem.2"] - .8) / .3)} />
      </>}
      {/* point 2: one event, no idea who listens */}
      {evt && !pipeOn && <Envelope x={PAY.x} y={900} label="PaymentSucceeded" sub="{ id, amount, user }" opacity={out((t - c["event.1"]) / .35)} scale={.8 + .2 * out((t - c["event.1"]) / .35)} />}
      {!recap && t >= c["event.2"] && t < c.broker && SVC.map((n, k) => <text key={k} x={n.x} y={1170} textAnchor="middle" className="ub-svgtxt" fontSize={46} fill={MUTED} style={pop(t, c["event.2"] + k * .12)}>?</text>)}
      {!recap && <Chip x={540} y={1370} size={22} text="publisher doesn't know the listeners" color={MUTED} opacity={vis(t, c["event.2"] + .4, c.broker)} />}
      {/* point 3: Kafka topic + subscribers */}
      {pipeOn && <g style={recap ? undefined : pop(t, c.broker + .1)}>
        <rect x={PIPE.x0} y={PIPE.y - PIPE.h / 2} width={PIPE.x1 - PIPE.x0} height={PIPE.h} rx={PIPE.h / 2} fill="#141c25" stroke={Y} strokeWidth={4} />
        <text x={PIPE.x0 + 40} y={PIPE.y + 10} className="ub-svgtxt" fontSize={26} fill={Y}>Kafka · topic: payments</text>
        <Edge d={`M ${PAY.x} 822 V ${PIPE.y - PIPE.h / 2 - 4}`} s={recap ? 1 : s(c.broker + .2)} color={Y} />
        {SVC.map((n, k) => <Edge key={k} d={`M ${n.x} ${PIPE.y + PIPE.h / 2} V 1204`} s={recap ? 1 : s(c.broker + .9 + k * .15)} color={n.color} />)}
        {drop < 1 && <Envelope x={PAY.x} y={lerp(900, PIPE.y, drop)} label="PaymentSucceeded" scale={.8} />}
        {drop >= 1 && SVC.map((n, k) => {
          const p = ((fan + k * .23) % 1 + 1) % 1;
          return <g key={k} transform={`translate(${n.x} ${lerp(PIPE.y + 30, 1196, p)})`} opacity={p < .9 ? 1 : (1 - p) * 10}>
            <rect x={-20} y={-14} width={40} height={28} rx={6} fill={n.color} /><path d="M -20 -14 L 0 2 L 20 -14" fill="none" stroke="#0b1016" strokeWidth={2.5} />
          </g>;
        })}
        {!recap && Array.from({ length: 5 }, (_, k) => {
          const p = ((t - c.broker) * .35 + k / 5) % 1;
          return <rect key={k} x={lerp(PIPE.x0 + 420, PIPE.x1 - 60, p)} y={PIPE.y - 12} width={30} height={24} rx={5} fill={Y} opacity={.55} />;
        })}
      </g>}
      {!recap && <Chip x={540} y={1370} size={22} text="each service subscribes · own speed" color={G} opacity={vis(t, c.broker + 1.6, c["broker.1"])} />}
    </g>
  </g>;
}

/** Point 4: payment is instant; SMS and cashback arrive a moment later. */
function DelayScene({ c, t }: P) {
  const o = vis(t, c.tradeoff, c.failure, .3);
  if (o <= 0) return null;
  const paid = out((t - c["tradeoff.1"] - .05) / .3), sms = out((t - c["tradeoff.1"] - 1.4) / .4), cash = out((t - c["tradeoff.1"] - 2.4) / .4);
  return <g opacity={o}>
    <g style={pop(t, c.tradeoff + .2)}>
      <rect x={110} y={720} width={420} height={640} rx={48} fill="#141c25" stroke={INK} strokeWidth={4} />
      <rect x={260} y={740} width={120} height={14} rx={7} fill="#2a3644" />
      <text x={320} y={830} textAnchor="middle" className="ub-svgtxt" fontSize={26} fill={MUTED}>UPI app</text>
    </g>
    {paid > 0 && <g opacity={paid} transform={`translate(320 990) scale(${.7 + .3 * paid})`}>
      <circle r={90} fill={G} opacity={.18} /><circle r={66} fill={G} />
      <text y={22} textAnchor="middle" className="ub-svgtxt" fontSize={64} fill="#0b1016">✓</text>
      <text y={140} textAnchor="middle" className="ub-svgtxt" fontSize={34} fill={INK}>Paid</text>
    </g>}
    {[[sms, "💬 SMS · debited", BLUE, 860, "+ 2 s"], [cash, "🎁 Cashback won", G, 1060, "+ 5 s"]].map(([p, label, color, y, lag]) => (p as number) > 0 &&
      <g key={label as string} opacity={p as number} transform={`translate(${(1 - (p as number)) * 80} 0)`}>
        <rect x={570} y={(y as number) - 50} width={400} height={100} rx={24} fill="#141c25" stroke={color as string} strokeWidth={3} />
        <text x={600} y={(y as number) + 10} className="ub-svgtxt" fontSize={28} fill={INK}>{label as string}</text>
        <Chip x={900} y={(y as number) - 64} size={20} text={`⏱ ${lag as string}`} color={Y} />
      </g>)}
    <Chip x={770} y={1180} size={20} text="delays are an example" color={MUTED} opacity={cash} />
    <Chip x={540} y={1410} size={28} text="eventual consistency ✓" color={Y} opacity={clamp((t - c["tradeoff.2"]) / .3)} />
  </g>;
}

/** Point 5: Cashback goes down; events wait in Kafka; it comes back and reads on from its offset. */
function FailureScene({ c, t }: P) {
  const o = vis(t, c.failure, c.twist, .3);
  if (o <= 0) return null;
  const down = clamp((t - c.failure - .8) / .3), back = clamp((t - c["failure.2"] - .2) / .4);
  const queued = Math.min(6, Math.max(0, Math.floor((t - c.failure - 1) * 2.2)));
  const drained = back > 0 ? Math.min(queued, Math.floor((t - c["failure.2"] - .5) * 3)) : 0;
  const left = Math.max(0, queued - Math.max(0, drained));
  return <g opacity={o}>
    <Box n={PAY} s={1} dim={1} />
    <Edge d={`M ${PAY.x} 822 V ${PIPE.y - PIPE.h / 2 - 4}`} s={1} color={Y} />
    <rect x={PIPE.x0} y={PIPE.y - PIPE.h / 2} width={PIPE.x1 - PIPE.x0} height={PIPE.h} rx={PIPE.h / 2} fill="#141c25" stroke={Y} strokeWidth={4} />
    <text x={PIPE.x0 + 40} y={PIPE.y + 10} className="ub-svgtxt" fontSize={26} fill={Y}>Kafka</text>
    {Array.from({ length: left }, (_, k) => <g key={k} transform={`translate(${300 + k * 70} ${PIPE.y})`}>
      <rect x={-24} y={-17} width={48} height={34} rx={6} fill={G} /><path d="M -24 -17 L 0 3 L 24 -17" fill="none" stroke="#0b1016" strokeWidth={2.5} />
    </g>)}
    {back > 0 && left > 0 && <g transform={`translate(${300 + (queued - left) * 70 - 46} ${PIPE.y - 62})`}>
      <path d="M 0 0 H 34 V 44 L 17 32 L 0 44 Z" fill={Y} /><text x={44} y={-6} className="ub-svgtxt" fontSize={20} fill={Y}>offset</text>
    </g>}
    {SVC.map((n, k) => <Edge key={k} d={`M ${n.x} ${PIPE.y + PIPE.h / 2} V 1204`} s={1} color={k === 1 && down > 0 && back < 1 ? MUTED : n.color} dash={k === 1 && down > 0 && back < 1 ? "8 10" : undefined} />)}
    <Services s={1} down={down} back={back} />
    {down > 0 && back < 1 && <g opacity={down}><circle cx={680} cy={1210} r={24} fill={RED} /><text x={680} y={1219} textAnchor="middle" className="ub-svgtxt" fontSize={26} fill="#fff">✗</text></g>}
    <Chip x={540} y={1370} size={24} text={`${left} events waiting · safe in Kafka ✓`} color={G} opacity={vis(t, c["failure.1"] + .1, c["failure.2"] + .3)} />
    <Chip x={540} y={1370} size={24} text="back ✓ · reads on from its offset" color={Y} opacity={clamp((t - c["failure.2"] - .4) / .3)} />
  </g>;
}

/** Twist: the same event arrives twice; idempotency skips the repeat. */
function DupesScene({ c, t }: P) {
  const o = vis(t, c.twist, c.rule, .3);
  if (o <= 0) return null;
  const fix = t >= c.fix;
  const base = fix ? c.fix + .3 : c.twist + .4;
  const e1 = out((t - base) / .6), e2 = out((t - base - 1.1) / .6);
  const cash: Node = { x: 360, y: 1130, w: 280, label: "Cashback", icon: "🎁", color: G };
  return <g opacity={o}>
    <Envelope x={lerp(240, 360, e1)} y={lerp(760, 1010, e1)} label="id: A17" color={Y} opacity={e1 < 1 ? 1 : .35} />
    {t >= base + 1.1 && <Envelope x={lerp(480, 360, e2)} y={lerp(760, 1010, e2)} label="id: A17" color={Y} opacity={e2 < 1 ? 1 : .35} />}
    <Box n={cash} s={1} dim={1} />
    {e1 >= 1 && <Chip x={360} y={1250} size={24} text="₹ cashback ✓" color={G} />}
    {!fix && e2 >= 1 && <Chip x={360} y={1330} size={24} text="₹ cashback again ✗" color={RED} bg="#2a1416" />}
    {fix && <g style={pop(t, c.fix + .1)}>
      <rect x={620} y={900} width={340} height={300} rx={24} fill="#141c25" stroke={PURPLE} strokeWidth={3} />
      <text x={790} y={950} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill={PURPLE}>processed IDs</text>
      <text x={660} y={1010} className="ub-svgtxt ub-mono" fontSize={24} fill={MUTED}>A09 ✓</text>
      <text x={660} y={1055} className="ub-svgtxt ub-mono" fontSize={24} fill={MUTED}>A12 ✓</text>
      {e1 >= 1 && <text x={660} y={1100} className="ub-svgtxt ub-mono" fontSize={24} fill={Y}>A17 ✓</text>}
    </g>}
    {fix && e2 >= 1 && <>
      <Edge d="M 500 1130 C 560 1130, 590 1100, 640 1100" s={1} color={PURPLE} dash="6 8" />
      <Chip x={360} y={1330} size={24} text="A17 seen → skip ✓" color={G} />
    </>}
    <Chip x={540} y={1420} size={22} text="at-least-once delivery → duplicates happen" color={MUTED} opacity={vis(t, c["twist.1"] + .3, c.fix)} />
  </g>;
}

/** Recap: the full flow plus the trade-offs. */
function RecapScene({ c, t, ends }: P & { ends: number }) {
  const o = clamp((t - c.rule) / .35) * (1 - clamp((t - ends) / .4));
  if (o <= 0 || t > ends + .4) return null;
  return <g opacity={o}>
    <FlowScene c={c} t={t} recap />
    <rect x={130} y={1330} width={820} height={110} rx={24} fill="#141c25" stroke={PURPLE} strokeWidth={3} />
    <text x={540} y={1374} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill={INK}>⏱ eventual consistency · 🛟 events kept</text>
    <text x={540} y={1414} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill={G}>🔁 idempotent consumers</text>
  </g>;
}

export function EventDrivenFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => edCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c["rule.2"] - .05;
  const scene = edScene(c, t).name;
  const flash = [c.problem, c.event, c.broker, c.tradeoff, c.failure, c.twist, c.rule].reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const line = (at: number, until: number, children: ReactNode, className = "") => <Shot t={t} at={at} until={until} className={className}>{children}</Shot>;

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark ub bk">
    <svg className="ub-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="2D motion graphic: a structured interview answer on event-driven architecture. An interviewer asks what event-driven architecture is and the answer 'we use Kafka' gets a red cross; a five-point checklist appears. A UPI app calls a payment service that calls SMS, cashback and history directly, and one slow service blocks the payment. The direct calls are cut and the payment service publishes one PaymentSucceeded event. The event goes to a Kafka topic and three services subscribe, with credited excerpts from Uber's and PhonePe's engineering blogs about their Kafka scale. The payment shows as done at once while the SMS and cashback arrive a little later: eventual consistency. The cashback service goes down, events wait in Kafka, and it reads on from its offset when it is back. Finally the same event arrives twice and a list of processed IDs makes the consumer skip the repeat.">
      <defs>
        <marker id="bk-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8a97a6" /></marker>
      </defs>
      <HookScene c={c} t={t} />
      <FlowScene c={c} t={t} />
      <DelayScene c={c} t={t} />
      <FailureScene c={c} t={t} />
      <DupesScene c={c} t={t} />
      <RecapScene c={c} t={t} ends={ends} />
      <Checklist c={c} t={t} ends={ends} />
    </svg>
    <div className="motion-vignette" />
    <ProofCard t={t} at={c["broker.1"] + .1} until={c["broker.2"] - .05} src={PROOF + "uber-kafka.png"} credit="Uber Engineering Blog · Dec 2020" mark={[0, 34, 100, 56]} y={760} />
    <ProofCard t={t} at={c["broker.2"] + .1} until={c.tradeoff - .05} src={PROOF + "phonepe-kafka.png"} credit="PhonePe Tech Blog · Oct 2023" mark={[55, 8, 100, 40]} y={820} tilt={1.2} />

    {/* 1 · hook */}
    <NewsHook t={t} at={-.4} until={c["hook.1"] - .05} title="Event-Driven" emoji="📨" kicker="SYSTEM DESIGN · INTERVIEW" y={300} />
    {line(c["hook.1"] + .05, c["hook.2"] - .05, <><small>"WE USE KAFKA"?</small><strong>Not <em>enough</em> ✗</strong></>)}
    {line(c["hook.2"] + .05, c.problem - .05, <><small>INTERVIEW ANSWER</small><strong><em>5</em> points 👇</strong></>)}

    {/* 2 · problem */}
    {line(c.problem + .05, c["problem.1"] - .05, <><small>POINT 1 · PROBLEM</small><strong>You pay via <em>UPI</em></strong></>)}
    {line(c["problem.1"] + .05, c["problem.2"] - .05, <><small>SMS · CASHBACK · HISTORY</small><strong>3 direct <em>calls</em></strong></>)}
    {line(c["problem.2"] + .05, c.event - .05, <><small>ONE SLOW SERVICE</small><strong>Payment <em>stuck</em> ✗</strong></>)}

    {/* 3 · event */}
    {line(c.event + .05, c["event.1"] - .05, <><small>POINT 2 · EVENT</small><strong>Cut the <em>calls</em></strong></>)}
    {line(c["event.1"] + .05, c["event.2"] - .05, <><small>PUBLISH ONE FACT</small><strong>Payment <em>successful</em></strong></>)}
    {line(c["event.2"] + .05, c.broker - .05, <><small>WHO LISTENS?</small><strong>It <em>doesn't know</em></strong></>)}

    {/* 4 · broker */}
    {line(c.broker + .05, c["broker.1"] - .05, <><small>POINT 3 · BROKER</small><strong><em>Kafka</em> + subscribers</strong></>)}
    {line(c["broker.1"] + .05, c["broker.2"] - .05, <><small>RIDER + DRIVER APP EVENTS</small><strong>Same at <em>Uber</em></strong></>)}
    {line(c["broker.2"] + .05, c.tradeoff - .05, <><small>PHONEPE · PER DAY</small><strong>~<em>100 billion</em> events</strong></>)}

    {/* 5 · trade-off */}
    {line(c.tradeoff + .05, c["tradeoff.1"] - .05, <><small>YE TEEN SAB BOLTE HAIN</small><strong>Point 4: <em>trade-off</em></strong></>, "oc-flow")}
    {line(c["tradeoff.1"] + .05, c["tradeoff.2"] - .05, <><small>PAYMENT NOW</small><strong>SMS a bit <em>later</em></strong></>)}
    {line(c["tradeoff.2"] + .05, c.failure - .05, <><small>THE NAME</small><strong><em>Eventual</em> consistency</strong></>)}

    {/* 6 · failure */}
    {line(c.failure + .05, c["failure.1"] - .05, <><small>POINT 5 · FAILURE</small><strong>Cashback <em>down</em> ✗</strong></>)}
    {line(c["failure.1"] + .05, c["failure.2"] - .05, <><small>NO EVENT LOST</small><strong>Safe in <em>Kafka</em> ✓</strong></>)}
    {line(c["failure.2"] + .05, c.twist - .05, <><small>BACK UP</small><strong>Reads from <em>offset</em></strong></>)}

    {/* 7 · twist */}
    {line(c.twist + .05, c["twist.1"] - .05, <><small>INTERVIEWER KA TWIST</small><strong>Same event, <em>twice</em></strong></>, "oc-flow")}
    {line(c["twist.1"] + .05, c.fix - .05, <><small>DOUBLE CASHBACK?</small><strong>Paid <em>twice</em> ✗</strong></>)}
    {line(c.fix + .05, c["twist.2"] - .05, <><small>FIX</small><strong><em>Idempotency</em></strong></>)}
    {line(c["twist.2"] + .05, c.rule - .05, <><small>UNIQUE EVENT ID</small><strong>Seen? <em>Skip</em> ✓</strong></>)}

    {/* 8 · recap */}
    {line(c.rule + .05, ends - .05, <><small>RECAP</small><strong><em>5 points</em> + twist</strong></>)}

    <EndCard t={t} at={ends} follow={c.sub} kicker="COMMENT KARO" question={<>Agla <em>topic</em> kaunsa?</>} ask="💬 Comment karo" footer="SYSTEM DESIGN · SUDOENGINEER" platform="youtube" />

    {t < ends && t > c.problem && <div className="ub-src">INTERVIEW ANSWER</div>}
    {scene !== "hook" && t < ends && <div className="ub-note">SIMPLIFIED · ILLUSTRATIVE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
