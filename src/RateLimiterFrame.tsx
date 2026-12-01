import { useMemo, type ReactNode } from "react";
import { Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { EndCard, silentSegment } from "./motion/Story";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type RlCues, POINTS, rlCues, rlScene } from "./rlModel";
import { Box, Chip, Edge, Token, lerp, vis, type Node } from "./BlinkitHldFrame";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import "./uberGeo.css";
import "./blinkitHld.css";

// "Rate Limiter": a 5-point interview checklist on top; scenes for the gateway and per-user keys, the token bucket,
// the 429 response, local vs shared counters, and the race condition fixed by an atomic INCR. Illustrative only.
const Y = "#ffd23f", G = "#3ee08a", BLUE = "#4f9dff", PINK = "#ff6b8b", PURPLE = "#a78bfa", RED = "#ff5a5f", INK = "#eef2f6", MUTED = "#8a97a6";
const SX = [220, 540, 860];
type P = { c: RlCues; t: number };

function Checklist({ c, t, ends }: P & { ends: number }) {
  if (t < c["hook.2"] || t > ends + .3) return null;
  const labels = ["1 · Where", "2 · Key", "3 · Algo", "4 · 429", "5 · Store", "★ Race"];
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
  const o = vis(t, -1, c.where, .35);
  if (o <= 0) return null;
  const ans = out((t - c["hook.1"] - .1) / .4), stamp = clamp((t - c["hook.1"] - 1.2) / .2);
  return <g opacity={o}>
    <g style={pop(t, .5)}>
      <rect x={120} y={760} width={700} height={150} rx={36} fill="#141c25" stroke={BLUE} strokeWidth={3.5} />
      <text x={160} y={815} className="ub-svgtxt" fontSize={26} fill={BLUE}>👔 Interviewer</text>
      <text x={160} y={870} className="ub-svgtxt" fontSize={36} fill={INK}>Rate limiter design karo.</text>
    </g>
    {ans > 0 && <g opacity={ans} transform={`translate(${(1 - ans) * 60} 0)`}>
      <rect x={260} y={960} width={700} height={150} rx={36} fill="#141c25" stroke={stamp > 0 ? RED : MUTED} strokeWidth={3.5} />
      <text x={300} y={1015} className="ub-svgtxt" fontSize={26} fill={MUTED}>🙋 You</text>
      <text x={300} y={1070} className="ub-svgtxt" fontSize={36} fill={INK}>"It limits requests."</text>
    </g>}
    {stamp > 0 && <g transform={`translate(880 970) rotate(-12) scale(${1.4 - .4 * stamp})`} opacity={stamp}>
      <circle r={58} fill={RED} /><text y={22} textAnchor="middle" className="ub-svgtxt" fontSize={64} fill="#fff">✗</text>
    </g>}
    <Chip x={610} y={1180} size={24} text="too basic" color={RED} opacity={vis(t, c["hook.1"] + 1.5, c.where)} />
    <Chip x={540} y={1300} size={30} text="5 points mein answer do 👇" color={Y} opacity={vis(t, c["hook.2"] + .3, c.where)} />
  </g>;
}

/** Points 1–2: users → gateway (rate limiter) → servers; a flood stops at the gateway; per-key counters. */
function GateScene({ c, t, recap = false }: P & { recap?: boolean }) {
  const o = recap ? 1 : vis(t, c.where, c.algo, .3);
  if (o <= 0) return null;
  const users: Node = { x: 540, y: 770, w: 220, label: "Users", icon: "👥", color: INK };
  const gw: Node = { x: 540, y: 960, w: 340, label: "API gateway", icon: "🚦", color: Y };
  const s = (a: number) => recap ? 1 : out((t - a) / .35);
  const flood = !recap && t >= c["where.1"] && t < c.key;
  const keyOn = recap || t >= c["key.1"];
  const rows: [string, string, number][] = [["user42", PINK, 37], ["user7", BLUE, 12], ["IP 1.2.3.4", PURPLE, 98]];
  return <g opacity={o}>
    <Box n={users} s={s(c.where + .1)} dim={1} />
    <Box n={gw} s={s(c.where + .4)} dim={1} glow={flood ? 1 : 0} />
    <Edge d="M 540 812 V 914" s={s(c.where + .3)} color={Y} />
    {SX.map((x, k) => <g key={k}>
      <Edge d={`M 540 1002 C 540 1060, ${x} 1080, ${x} 1134`} s={s(c.where + .6 + k * .1)} color="#5d6b7a" />
      <Box n={{ x, y: 1180, w: 200, label: `Server ${"ABC"[k]}`, icon: "🖥️", color: [BLUE, G, PURPLE][k] }} s={s(c.where + .7 + k * .1)} dim={1} />
    </g>)}
    {flood && Array.from({ length: 14 }, (_, k) => {
      const p = ((t - c["where.1"]) * 1.3 + k / 14) % 1, pass = k % 5 === 0;
      const x = 540 + Math.sin(k * 2.3) * 90;
      if (pass && p > .5) { const q = (p - .5) * 2; return <circle key={k} cx={lerp(540, SX[k % 3], q)} cy={lerp(1002, 1134, q)} r={9} fill={G} />; }
      const y = lerp(812, 914, Math.min(1, p * 2));
      return <circle key={k} cx={x * (1 - Math.min(1, p * 2) * .3) + 540 * Math.min(1, p * 2) * .3} cy={y} r={9} fill={pass ? G : RED} opacity={p > .5 && !pass ? 1 - (p - .5) * 2 : 1} />;
    })}
    {!recap && <Chip x={540} y={1300} size={24} text="✋ bots & spikes stop here" color={RED} opacity={vis(t, c["where.1"] + .6, c.key)} />}
    {keyOn && !recap && rows.map(([label, col, n], k) => {
      const grow = Math.round(n + Math.max(0, (t - c["key.1"] - k * .3)) * 2);
      return <g key={label} style={pop(t, c["key.1"] + k * .25)}>
        <rect x={130} y={1270 + k * 64} width={820} height={52} rx={14} fill="#141c25" stroke={col} strokeWidth={2.5} />
        <text x={160} y={1305 + k * 64} className="ub-svgtxt ub-mono" fontSize={24} fill={col}>{label}</text>
        <rect x={420} y={1286 + k * 64} width={400} height={20} rx={10} fill="#2a3644" />
        <rect x={420} y={1286 + k * 64} width={400 * Math.min(1, grow / 100)} height={20} rx={10} fill={grow >= 100 ? RED : col} />
        <text x={930} y={1305 + k * 64} textAnchor="end" className="ub-svgtxt" fontSize={22} fill={INK}>{`${Math.min(grow, 100)}/100`}</text>
      </g>;
    })}
    {!recap && <Chip x={790} y={860} size={20} text="100 / min per user · example" color={Y} opacity={vis(t, c["key.2"] + .2, c.algo)} />}
  </g>;
}

/** Point 3: token bucket refilling at a fixed rate; requests take tokens; empty bucket rejects. */
function BucketScene({ c, t }: P) {
  const o = vis(t, c.algo, c.reject, .3);
  if (o <= 0) return null;
  const fillT = clamp((t - c["algo.1"] - .3) / 2.2);
  const drain = t >= c["algo.2"] ? Math.floor((t - c["algo.2"] - .2) * 3) : 0;
  const tokens = Math.max(0, Math.min(6, Math.round(fillT * 6)) - Math.max(0, drain));
  const rejecting = t >= c["algo.2"] && drain >= 7;
  const drip = ((t - c.algo) * 1.2) % 1;
  return <g opacity={o}>
    <rect x={620} y={720} width={80} height={36} rx={8} fill={MUTED} />
    <rect x={650} y={756} width={20} height={30} fill={MUTED} />
    {t >= c["algo.1"] && <circle cx={660} cy={790 + drip * 120} r={14} fill={Y} opacity={1 - drip * .6} />}
    <text x={720} y={770} className="ub-svgtxt" fontSize={24} fill={Y} opacity={clamp((t - c["algo.1"]) / .3)}>+1 token / fixed rate</text>
    <path d="M 460 900 L 500 1240 L 820 1240 L 860 900" fill="#141c25" stroke={rejecting ? RED : INK} strokeWidth={6} />
    {Array.from({ length: tokens }, (_, k) => <circle key={k} cx={560 + (k % 3) * 100} cy={1190 - Math.floor(k / 3) * 90} r={36} fill={Y} />)}
    <text x={660} y={1300} textAnchor="middle" className="ub-svgtxt" fontSize={28} fill={rejecting ? RED : INK}>{`tokens: ${tokens}`}</text>
    {t >= c["algo.2"] && Array.from({ length: 8 }, (_, k) => {
      const at = c["algo.2"] + .2 + k / 3, p = clamp((t - at) / .5);
      if (p <= 0) return null;
      const ok = k < 6;
      return <g key={k} opacity={p >= 1 ? .55 : 1}>
        <Token x={lerp(60, 250, p)} y={820 + k * 52} text={`req ${k + 1}`} color={ok ? G : RED} />
        {p >= 1 && <text x={330} y={828 + k * 52} className="ub-svgtxt" fontSize={22} fill={ok ? G : RED}>{ok ? "✓ -1" : "✗"}</text>}
      </g>;
    })}
    <Chip x={540} y={1390} size={24} text="empty bucket → reject ✗" color={RED} opacity={rejecting ? clamp((t - c["algo.2"] - 2.5) / .3) : 0} />
  </g>;
}

/** Point 4: the 429 response with Retry-After. */
function RejectScene({ c, t }: P) {
  const o = vis(t, c.reject, c.store, .3);
  if (o <= 0) return null;
  const card = out((t - c["reject.1"]) / .4), retry = clamp((t - c["reject.2"]) / .4);
  const left = Math.max(0, 30 - Math.floor((t - c["reject.2"] - .6) * 6));
  return <g opacity={o}>
    <g style={pop(t, c.reject + .3)}>
      <rect x={130} y={740} width={260} height={120} rx={26} fill="#141c25" stroke={INK} strokeWidth={3} />
      <text x={260} y={812} textAnchor="middle" className="ub-svgtxt" fontSize={30} fill={INK}>📱 Client</text>
      <rect x={690} y={740} width={260} height={120} rx={26} fill="#141c25" stroke={Y} strokeWidth={3} />
      <text x={820} y={812} textAnchor="middle" className="ub-svgtxt" fontSize={30} fill={INK}>🚦 Gateway</text>
      <Edge d="M 392 780 H 688" s={out((t - c.reject - .6) / .4)} color={MUTED} />
      <Edge d="M 688 830 H 392" s={card} color={RED} />
    </g>
    {card > 0 && <g opacity={card} transform={`translate(0 ${(1 - card) * 40})`}>
      <rect x={130} y={930} width={820} height={300} rx={28} fill="#0f151c" stroke={RED} strokeWidth={4} />
      <text x={180} y={1010} className="ub-svgtxt ub-mono" fontSize={40} fill={RED}>HTTP 429</text>
      <text x={180} y={1070} className="ub-svgtxt" fontSize={34} fill={INK}>Too Many Requests</text>
      <rect x={160} y={1110} width={760} height={80} rx={16} fill={Y} opacity={.12 + .2 * retry} />
      <text x={190} y={1163} className="ub-svgtxt ub-mono" fontSize={34} fill={retry > 0 ? Y : MUTED}>Retry-After: 30</text>
    </g>}
    {retry > 0 && <g opacity={retry}>
      <circle cx={540} cy={1330} r={52} fill="none" stroke="#2a3644" strokeWidth={10} />
      <circle cx={540} cy={1330} r={52} fill="none" stroke={Y} strokeWidth={10} strokeDasharray={`${327 * left / 30} 327`} transform="rotate(-90 540 1330)" />
      <text x={540} y={1341} textAnchor="middle" className="ub-svgtxt" fontSize={30} fill={INK}>{`${left}s`}</text>
      <text x={630} y={1341} className="ub-svgtxt" fontSize={24} fill={Y}>then try again</text>
    </g>}
  </g>;
}

/** Point 5: each server counting alone multiplies the limit; one shared Redis count fixes it. */
function StoreScene({ c, t }: P) {
  const o = vis(t, c.store, c.twist, .3);
  if (o <= 0) return null;
  const shared = t >= c["store.2"], sh = out((t - c["store.2"]) / .5);
  return <g opacity={o}>
    {Array.from({ length: 10 }, (_, k) => {
      const x = 170 + (k % 5) * 185, y = 790 + Math.floor(k / 5) * 170;
      return <g key={k} style={pop(t, c["store.1"] + k * .06)}>
        <rect x={x - 75} y={y - 50} width={150} height={100} rx={18} fill="#141c25" stroke={shared ? G : RED} strokeWidth={3} />
        <text x={x} y={y - 8} textAnchor="middle" className="ub-svgtxt" fontSize={22} fill={INK}>{`🖥️ ${k + 1}`}</text>
        <text x={x} y={y + 28} textAnchor="middle" className="ub-svgtxt" fontSize={18} fill={shared ? MUTED : RED} opacity={shared ? .3 : 1}>count 100 ✓</text>
        {shared && <path d={`M ${x} ${y + 50} C ${x} ${y + 140}, 540 ${1150}, 540 1210`} fill="none" stroke={G} strokeWidth={2.5} opacity={sh * .8} strokeDasharray="8 8" />}
      </g>;
    })}
    <Chip x={540} y={1120} size={26} text="10 × 100 = 1,000 allowed ✗ limit ×10" color={RED} opacity={vis(t, c["store.1"] + 1.6, c["store.2"])} />
    {shared && <g style={pop(t, c["store.2"] + .2)}>
      <rect x={380} y={1210} width={320} height={110} rx={24} fill="#141c25" stroke={PURPLE} strokeWidth={4} />
      <text x={540} y={1258} textAnchor="middle" className="ub-svgtxt" fontSize={30} fill={INK}>🗄️ Redis</text>
      <text x={540} y={1296} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={22} fill={PURPLE}>user42 → 100</text>
    </g>}
    <Chip x={540} y={1390} size={24} text="one shared count ✓" color={G} opacity={clamp((t - c["store.2"] - 1) / .3)} />
    <Chip x={540} y={700} size={20} text="10 servers · example" color={MUTED} opacity={vis(t, c["store.1"] + .3, c.twist)} />
  </g>;
}

/** Twist: two requests read 99 at once and both pass; INCR makes read + update one step. */
function RaceScene({ c, t }: P) {
  const o = vis(t, c.twist, c.rule, .3);
  if (o <= 0) return null;
  const fix = t >= c["twist.2"];
  const read = out((t - c["twist.1"] - .1) / .5), pass = clamp((t - c["twist.1"] - 1) / .4);
  const inc = clamp((t - c["twist.2"] - 1.2) / .5), inc2 = clamp((t - c["twist.2"] - 2) / .5);
  return <g opacity={o}>
    <g style={pop(t, c.twist + .2)}>
      <Token x={260} y={760} text="request A" color={PINK} />
      <Token x={820} y={760} text="request B" color={BLUE} />
    </g>
    <rect x={380} y={940} width={320} height={130} rx={26} fill="#141c25" stroke={PURPLE} strokeWidth={4} />
    <text x={540} y={990} textAnchor="middle" className="ub-svgtxt" fontSize={28} fill={INK}>🗄️ Redis</text>
    <text x={540} y={1040} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={30} fill={PURPLE}>{fix ? `count = ${inc2 >= 1 ? 101 : inc >= 1 ? 100 : 99}` : "count = 99"}</text>
    {!fix && <>
      <Edge d="M 290 790 C 320 870, 380 920, 420 938" s={out((t - c["twist.0"] - .8) / .4)} color={PINK} />
      <Edge d="M 790 790 C 760 870, 700 920, 660 938" s={out((t - c["twist.0"] - .8) / .4)} color={BLUE} />
      {read > 0 && <><Chip x={230} y={880} size={22} text='reads "99"' color={PINK} opacity={read} /><Chip x={850} y={880} size={22} text='reads "99"' color={BLUE} opacity={read} /></>}
      {pass > 0 && <g opacity={pass}>
        <Chip x={260} y={1170} size={24} text="99 < 100 → allow ✓" color={PINK} />
        <Chip x={820} y={1170} size={24} text="99 < 100 → allow ✓" color={BLUE} />
        <Chip x={540} y={1290} size={28} text="101 requests passed ✗" color={RED} bg="#2a1416" />
      </g>}
    </>}
    {fix && <>
      <Chip x={540} y={870} size={26} text="INCR = read + update in one step" color={G} opacity={clamp((t - c["twist.2"] - .3) / .3)} />
      {inc > 0 && <g opacity={inc}><Edge d="M 420 1072 C 380 1120, 300 1150, 270 1170" s={inc} color={PINK} /><Chip x={260} y={1200} size={24} text="INCR → 100 ✓ allow" color={G} /></g>}
      {inc2 > 0 && <g opacity={inc2}><Edge d="M 660 1072 C 700 1120, 780 1150, 810 1170" s={inc2} color={BLUE} /><Chip x={820} y={1200} size={24} text="INCR → 101 ✗ 429" color={RED} /></g>}
      <Chip x={540} y={1320} size={22} text="or a Lua script: also atomic" color={PURPLE} opacity={clamp((t - c["twist.2"] - 2.8) / .3)} />
    </>}
  </g>;
}

/** Recap: the full picture. */
function RecapScene({ c, t, ends }: P & { ends: number }) {
  const o = clamp((t - c.rule) / .35) * (1 - clamp((t - ends) / .4));
  if (o <= 0 || t > ends + .4) return null;
  return <g opacity={o}>
    <GateScene c={c} t={t} recap />
    <rect x={130} y={1270} width={820} height={130} rx={24} fill="#141c25" stroke={PURPLE} strokeWidth={3} />
    <text x={540} y={1322} textAnchor="middle" className="ub-svgtxt" fontSize={26} fill={INK}>🪣 token bucket · 🗄️ shared Redis</text>
    <text x={540} y={1368} textAnchor="middle" className="ub-svgtxt" fontSize={26} fill={G}>atomic INCR · 429 + Retry-After</text>
  </g>;
}

export function RateLimiterFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => rlCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c["rule.2"] - .05;
  const scene = rlScene(c, t).name;
  const flash = [c.where, c.key, c.algo, c.reject, c.store, c.twist, c.rule].reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const line = (at: number, until: number, children: ReactNode, className = "") => <Shot t={t} at={at} until={until} className={className}>{children}</Shot>;

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark ub bk">
    <svg className="ub-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="2D motion graphic: a structured interview answer on designing a rate limiter. An interviewer asks to design a rate limiter and the basic answer gets a red cross; a five-point checklist appears. A rate limiter sits at the API gateway and stops a flood before the servers; requests are counted per user, API key or IP against an example limit of 100 a minute; a token bucket refills at a fixed rate and rejects when empty; rejected requests get HTTP 429 with a Retry-After header; ten servers counting alone would allow ten times the limit, so the count moves to shared Redis; finally two requests read the same count at once and both pass, fixed by an atomic Redis INCR.">
      <defs>
        <marker id="bk-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8a97a6" /></marker>
      </defs>
      <HookScene c={c} t={t} />
      <GateScene c={c} t={t} />
      <BucketScene c={c} t={t} />
      <RejectScene c={c} t={t} />
      <StoreScene c={c} t={t} />
      <RaceScene c={c} t={t} />
      <RecapScene c={c} t={t} ends={ends} />
      <Checklist c={c} t={t} ends={ends} />
    </svg>
    <div className="motion-vignette" />

    {/* 1 · hook */}
    <NewsHook t={t} at={-.4} until={c["hook.1"] - .05} title="Rate Limiter" emoji="🚦" kicker="SYSTEM DESIGN · INTERVIEW" y={300} />
    {line(c["hook.1"] + .05, c["hook.2"] - .05, <><small>"LIMITS REQUESTS"?</small><strong>Not <em>enough</em> ✗</strong></>)}
    {line(c["hook.2"] + .05, c.where - .05, <><small>INTERVIEW ANSWER</small><strong><em>5</em> points 👇</strong></>)}

    {/* 2 · where */}
    {line(c.where + .05, c["where.1"] - .05, <><small>POINT 1 · WHERE</small><strong>At the <em>gateway</em></strong></>)}
    {line(c["where.1"] + .05, c.key - .05, <><small>BOTS + SPIKES</small><strong>Stop them <em>early</em></strong></>)}

    {/* 3 · key */}
    {line(c.key + .05, c["key.1"] - .05, <><small>POINT 2 · KEY</small><strong>Limit by <em>what</em>?</strong></>)}
    {line(c["key.1"] + .05, c["key.2"] - .05, <><small>PER</small><strong>User · <em>API key</em> · IP</strong></>)}
    {line(c["key.2"] + .05, c.algo - .05, <><small>EXAMPLE</small><strong><em>100</em> / min / user</strong></>)}

    {/* 4 · algorithm */}
    {line(c.algo + .05, c["algo.1"] - .05, <><small>POINT 3 · ALGORITHM</small><strong><em>Token</em> bucket</strong></>)}
    {line(c["algo.1"] + .05, c["algo.2"] - .05, <><small>FIXED RATE</small><strong>Tokens <em>refill</em></strong></>)}
    {line(c["algo.2"] + .05, c.reject - .05, <><small>1 REQUEST = 1 TOKEN</small><strong>Empty? <em>Reject</em> ✗</strong></>)}

    {/* 5 · reject */}
    {line(c.reject + .05, c["reject.1"] - .05, <><small>YE TEEN SAB BOLTE HAIN</small><strong>Point 4: <em>reject</em> kaise?</strong></>, "oc-flow")}
    {line(c["reject.1"] + .05, c["reject.2"] - .05, <><small>HTTP</small><strong><em>429</em> Too Many</strong></>)}
    {line(c["reject.2"] + .05, c.store - .05, <><small>HEADER</small><strong><em>Retry-After</em></strong></>)}

    {/* 6 · store */}
    {line(c.store + .05, c["store.1"] - .05, <><small>POINT 5 · STORE</small><strong>Count <em>kahan</em>?</strong></>)}
    {line(c["store.1"] + .05, c["store.2"] - .05, <><small>LOCAL COUNTS</small><strong>Limit <em>×10</em> ✗</strong></>)}
    {line(c["store.2"] + .05, c.twist - .05, <><small>FIX</small><strong>Shared <em>Redis</em> ✓</strong></>)}

    {/* 7 · twist */}
    {line(c.twist + .05, c["twist.1"] - .05, <><small>INTERVIEWER KA TWIST</small><strong>Do requests, <em>ek saath</em></strong></>, "oc-flow")}
    {line(c["twist.1"] + .05, c["twist.2"] - .05, <><small>RACE CONDITION</small><strong>Dono <em>allow</em> ✗</strong></>)}
    {line(c["twist.2"] + .05, c.rule - .05, <><small>FIX</small><strong><em>Atomic</em> INCR</strong></>)}

    {/* 8 · recap */}
    {line(c.rule + .05, ends - .05, <><small>RECAP</small><strong><em>5 points</em> + race</strong></>)}

    <EndCard t={t} at={ends} follow={c.sub} kicker="COMMENT KARO" question={<>Agla <em>topic</em> kaunsa?</>} ask="💬 Comment karo" footer="SYSTEM DESIGN · SUDOENGINEER" platform="youtube" />

    {t < ends && t > c.where && <div className="ub-src">INTERVIEW ANSWER</div>}
    {scene !== "hook" && t < ends && <div className="ub-note">SIMPLIFIED · ILLUSTRATIVE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
