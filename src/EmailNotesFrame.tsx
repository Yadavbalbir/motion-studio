import { useMemo, type ReactNode } from "react";
import { EndCard, silentSegment } from "./motion/Story";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type EmailCues, STEPS, emailCues } from "./emailModel";
import "./distributedMotion.css";
import "./emailNotes.css";

// "How a Reminder Email Gets Sent": notebook theme (cream grid paper, red margin, handwritten Kalam), hand-drawn boxes
// and arrows that draw themselves in. One scene per step, then the assembled final design. Illustrative only.
const INK = "#1d1b19", OR = "#ec6a37", YEL = "#ffd84a", RED = "#d93a2b", GRN = "#2f9e5a", PAPER = "#fffdf8", SOFT = "#fde3d2",
  MUTE = "#8b8378", MINT = "#dcf1e3", SKY = "#dceaf7", BRICK = "#b5342b";

// ---------- sketch primitives (deterministic jitter per key, so every frame draws the same wobble) ----------
const f = (n: number) => n.toFixed(1);
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const J = (r: () => number, a: number) => (r() * 2 - 1) * a;

function lineD(x1: number, y1: number, x2: number, y2: number, key: string) {
  const r = rng(hash(key)), len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len, ny = (x2 - x1) / len, b = J(r, Math.min(6, len * .014));
  return `M${f(x1 + J(r, 1.5))} ${f(y1 + J(r, 1.5))} Q${f((x1 + x2) / 2 + nx * b)} ${f((y1 + y2) / 2 + ny * b)} ${f(x2 + J(r, 1.5))} ${f(y2 + J(r, 1.5))}`;
}
function rectD(x: number, y: number, w: number, h: number, rad: number, key: string) {
  const r = rng(hash(key)), q = Math.min(rad, w / 2, h / 2), p = (a: number, b: number) => `${f(a + J(r, 1.6))} ${f(b + J(r, 1.6))}`, bw = () => J(r, 3.2);
  return `M${p(x + q + 4, y)} Q${f(x + w / 2)} ${f(y + bw())} ${p(x + w - q, y)} Q${f(x + w)} ${f(y)} ${p(x + w, y + q)}` +
    ` Q${f(x + w + bw())} ${f(y + h / 2)} ${p(x + w, y + h - q)} Q${f(x + w)} ${f(y + h)} ${p(x + w - q, y + h)}` +
    ` Q${f(x + w / 2)} ${f(y + h + bw())} ${p(x + q, y + h)} Q${f(x)} ${f(y + h)} ${p(x, y + h - q)}` +
    ` Q${f(x + bw())} ${f(y + h / 2)} ${p(x, y + q)} Q${f(x)} ${f(y)} ${p(x + q + 16, y - 1)}`;
}
function ellipseD(cx: number, cy: number, rx: number, ry: number, key: string) {
  const r = rng(hash(key)), n = 14, a0 = r() * Math.PI * 2, pts: [number, number][] = [];
  for (let i = 0; i <= n + 1; i++) { const a = a0 + i / n * Math.PI * 2 * 1.05, k = 1 + J(r, .03); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  let d = `M${f((pts[0][0] + pts[1][0]) / 2)} ${f((pts[0][1] + pts[1][1]) / 2)}`;
  for (let i = 1; i < pts.length - 1; i++) d += ` Q${f(pts[i][0])} ${f(pts[i][1])} ${f((pts[i][0] + pts[i + 1][0]) / 2)} ${f((pts[i][1] + pts[i + 1][1]) / 2)}`;
  return d;
}

/** A stroke drawn twice (main + faint second pass) that draws itself in as s goes 0 → 1. */
function Sk({ d, d2, s = 1, c = INK, w = 4, o = 1 }: { d: string; d2?: string; s?: number; c?: string; w?: number; o?: number }) {
  if (s <= 0 || o <= 0) return null;
  const off = 1 - clamp(s);
  return <g opacity={o} fill="none" stroke={c} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={off} strokeWidth={w} />
    {d2 && <path d={d2} pathLength={1} strokeDasharray="1 1" strokeDashoffset={off} strokeWidth={w * .5} opacity={.45} />}
  </g>;
}
const SkLine = ({ x1, y1, x2, y2, k, s = 1, c = INK, w = 4, o = 1 }: { x1: number; y1: number; x2: number; y2: number; k: string; s?: number; c?: string; w?: number; o?: number }) =>
  <Sk d={lineD(x1, y1, x2, y2, k)} d2={lineD(x1, y1, x2, y2, k + "~")} s={s} c={c} w={w} o={o} />;

function Box({ x, y, w, h, k, s = 1, fill = PAPER, r = 22, c = INK, sw = 4, o = 1, children }: {
  x: number; y: number; w: number; h: number; k: string; s?: number; fill?: string; r?: number; c?: string; sw?: number; o?: number; children?: ReactNode;
}) {
  if (s <= 0 || o <= 0) return null;
  return <g opacity={o}>
    {fill !== "none" && <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} opacity={clamp(s * 1.8 - .4)} />}
    <Sk d={rectD(x, y, w, h, r, k)} d2={rectD(x, y, w, h, r, k + "~")} s={s} c={c} w={sw} />
    {children && s > .45 && <g opacity={clamp((s - .45) / .4)}>{children}</g>}
  </g>;
}

function Ring({ cx, cy, rx, ry = rx, k, s = 1, fill = "none", c = INK, w = 4, o = 1 }: { cx: number; cy: number; rx: number; ry?: number; k: string; s?: number; fill?: string; c?: string; w?: number; o?: number }) {
  if (s <= 0 || o <= 0) return null;
  return <g opacity={o}>
    {fill !== "none" && <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} opacity={clamp(s * 1.8 - .4)} />}
    <Sk d={ellipseD(cx, cy, rx, ry, k)} s={s} c={c} w={w} />
  </g>;
}

const ctrl = (x1: number, y1: number, x2: number, y2: number, bend: number) => {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  return [(x1 + x2) / 2 - (y2 - y1) / len * bend, (y1 + y2) / 2 + (x2 - x1) / len * bend] as const;
};
const qPt = (x1: number, y1: number, x2: number, y2: number, bend: number, u: number) => {
  const [cx, cy] = ctrl(x1, y1, x2, y2, bend), v = 1 - u;
  return [v * v * x1 + 2 * v * u * cx + u * u * x2, v * v * y1 + 2 * v * u * cy + u * u * y2] as const;
};

function Arrow({ x1, y1, x2, y2, bend = 0, s = 1, c = INK, w = 4.5, dashed = false, o = 1 }: {
  x1: number; y1: number; x2: number; y2: number; bend?: number; s?: number; c?: string; w?: number; dashed?: boolean; o?: number;
}) {
  if (s <= 0 || o <= 0) return null;
  const [cx, cy] = ctrl(x1, y1, x2, y2, bend), d = `M${f(x1)} ${f(y1)} Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}`;
  const a = Math.atan2(y2 - cy, x2 - cx), hl = 24;
  const head = `M${f(x2 - hl * Math.cos(a - .45))} ${f(y2 - hl * Math.sin(a - .45))} L${f(x2)} ${f(y2)} L${f(x2 - hl * Math.cos(a + .45))} ${f(y2 - hl * Math.sin(a + .45))}`;
  return <g opacity={o} fill="none" stroke={c} strokeLinecap="round" strokeLinejoin="round">
    {dashed ? <path d={d} strokeWidth={w} strokeDasharray="14 12" opacity={clamp(s * 2)} />
      : <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(s)} strokeWidth={w} />}
    {s > .85 && <path d={head} strokeWidth={w} opacity={clamp((s - .85) / .15)} />}
  </g>;
}

function T({ x, y, size = 40, cls = "en-k", fill = INK, anchor = "middle", o = 1, bold = true, rot = 0, children }: {
  x: number; y: number; size?: number; cls?: string; fill?: string; anchor?: "start" | "middle" | "end"; o?: number; bold?: boolean; rot?: number; children: ReactNode;
}) {
  if (o <= 0) return null;
  const k = cls === "en-k" && bold;
  return <text x={x} y={y} fontSize={size} className={cls} fill={fill} textAnchor={anchor} opacity={o}
    stroke={k ? fill : undefined} strokeWidth={k ? Math.max(1, size * .03) : undefined} paintOrder="stroke"
    transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>{children}</text>;
}

/** Yellow marker swipe behind text, drawn left to right. */
const Mark = ({ x, y, w, h, s = 1, c = YEL }: { x: number; y: number; w: number; h: number; s?: number; c?: string }) =>
  s <= 0 ? null : <rect x={x} y={y} width={w * clamp(s)} height={h} rx={6} fill={c} transform={`rotate(-1.2 ${x} ${y + h / 2})`} />;

const backOut = (u: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
/** Pop-in scale around (x, y). */
function Pop({ x, y, t, at, d = .38, children }: { x: number; y: number; t: number; at: number; d?: number; children: ReactNode }) {
  const u = clamp((t - at) / d);
  if (u <= 0) return null;
  const sc = backOut(u);
  return <g opacity={clamp(u * 2.5)} transform={`translate(${x} ${y}) scale(${sc}) translate(${-x} ${-y})`}>{children}</g>;
}

const dr = (t: number, at: number, d = .55) => out((t - at) / d);
const win = (t: number, a: number, b: number, fd = .3) => Math.min(clamp((t - a) / fd), clamp((b - t) / fd));

function Tick({ x, y, sz = 1, s = 1, c = GRN, w = 7 }: { x: number; y: number; sz?: number; s?: number; c?: string; w?: number }) {
  if (s <= 0) return null;
  const d = `M${f(x - 18 * sz)} ${f(y)} L${f(x - 5 * sz)} ${f(y + 14 * sz)} L${f(x + 22 * sz)} ${f(y - 18 * sz)}`;
  return <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(s)} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
}
function Cross({ x, y, sz = 40, sy = sz * .7, s = 1, c = RED, w = 11, k }: { x: number; y: number; sz?: number; sy?: number; s?: number; c?: string; w?: number; k: string }) {
  return <g>
    <SkLine x1={x - sz} y1={y - sy} x2={x + sz} y2={y + sy} k={k + "a"} s={clamp(s * 2)} c={c} w={w} />
    <SkLine x1={x + sz} y1={y - sy} x2={x - sz} y2={y + sy} k={k + "b"} s={clamp(s * 2 - 1)} c={c} w={w} />
  </g>;
}

function Stamp({ x, y, text, t, at, c = RED, rot = -8, size = 50 }: { x: number; y: number; text: string; t: number; at: number; c?: string; rot?: number; size?: number }) {
  const u = clamp((t - at) / .22);
  if (u <= 0) return null;
  const w = text.length * size * .78 + 50, h = size * 1.5, sc = 1.7 - .7 * out(u);
  return <g opacity={u} transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={PAPER} opacity={.85} />
    <Sk d={rectD(-w / 2, -h / 2, w, h, 10, text + "st")} d2={rectD(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 8, text + "st2")} c={c} w={5} />
    <text y={size * .36} textAnchor="middle" className="en-m" fontSize={size} fill={c}>{text}</text>
  </g>;
}

function Sticker({ x, y, w, h, text, t, at, rot = -3, size = 60, fill = YEL, color = INK }: {
  x: number; y: number; w: number; h: number; text: string; t: number; at: number; rot?: number; size?: number; fill?: string; color?: string;
}) {
  return <Pop x={x} y={y} t={t} at={at}>
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <rect x={x - w / 2 + 8} y={y - h / 2 + 9} width={w} height={h} rx={14} fill={INK} opacity={.9} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={14} fill={fill} stroke={INK} strokeWidth={5} />
      <text x={x} y={y + size * .35} textAnchor="middle" className="en-m" fontSize={size} fill={color}>{text}</text>
    </g>
  </Pop>;
}

function Envelope({ x, y, w, h, k, s = 1, fill = PAPER, o = 1 }: { x: number; y: number; w: number; h: number; k: string; s?: number; fill?: string; o?: number }) {
  return <g opacity={o}>
    <Box x={x} y={y} w={w} h={h} k={k} s={s} fill={fill} r={10} />
    <Sk d={`M${f(x + 6)} ${f(y + 8)} Q${f(x + w * .3)} ${f(y + h * .35)} ${f(x + w / 2)} ${f(y + h * .58)} Q${f(x + w * .7)} ${f(y + h * .35)} ${f(x + w - 6)} ${f(y + 8)}`} s={clamp(s * 1.4 - .4)} w={4} />
  </g>;
}
/** Small envelope travelling along a quadratic arrow path. */
function Flyer({ x1, y1, x2, y2, bend = 0, u, w = 74, h = 50, k }: { x1: number; y1: number; x2: number; y2: number; bend?: number; u: number; w?: number; h?: number; k: string }) {
  if (u <= 0 || u >= 1) return null;
  const [x, y] = qPt(x1, y1, x2, y2, bend, u);
  return <g opacity={clamp(u * 8) * clamp((1 - u) * 8)}><Envelope x={x - w / 2} y={y - h / 2} w={w} h={h} k={k} fill="#fff4cf" /></g>;
}

function Server({ x, y, w, k, s = 1, n = 3, uh = 44 }: { x: number; y: number; w: number; k: string; s?: number; n?: number; uh?: number }) {
  return <g>{Array.from({ length: n }, (_, i) => {
    const yy = y + i * (uh + 10), si = clamp(s * 1.5 - i * .25);
    return <Box key={i} x={x} y={yy} w={w} h={uh} k={`${k}${i}`} s={si} r={10} fill={PAPER} sw={3.5}>
      <circle cx={x + 22} cy={yy + uh / 2} r={6} fill={GRN} />
      <circle cx={x + 42} cy={yy + uh / 2} r={6} fill={OR} />
      <SkLine x1={x + w * .45} y1={yy + uh / 2} x2={x + w - 18} y2={yy + uh / 2} k={`${k}${i}l`} w={3} />
    </Box>;
  })}</g>;
}

function Pill({ x, y, w, h = 56, text, size = 30, fill = OR, color = "#fff", t, at, rot = 0 }: { x: number; y: number; w: number; h?: number; text: string; size?: number; fill?: string; color?: string; t: number; at: number; rot?: number }) {
  return <Pop x={x + w / 2} y={y + h / 2} t={t} at={at}>
    <g transform={rot ? `rotate(${rot} ${x + w / 2} ${y + h / 2})` : undefined}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} stroke={INK} strokeWidth={3.5} />
      <text x={x + w / 2} y={y + h / 2 + size * .36} textAnchor="middle" className="en-m" fontSize={size} fill={color}>{text}</text>
    </g>
  </Pop>;
}

// ---------- shared chrome ----------
function Title({ t, from, to, step, text }: { t: number; from: number; to: number; step?: string; text: string }) {
  const o = win(t, from, to, .3);
  if (o <= 0) return null;
  const chars = (step ? step.length + 1 : 0) + text.length, w = Math.min(900, chars * 84 * .45), rise = (1 - out((t - from) / .4)) * 24;
  return <g opacity={o} transform={`translate(0 ${rise})`}>
    <T x={540} y={262} size={84}>{step && <tspan fill={OR} stroke={OR}>{step} </tspan>}{text}</T>
    <SkLine x1={540 - w / 2} y1={298} x2={540 + w / 2} y2={293} k={`ul${text}`} s={dr(t, from + .15, .6)} w={7} />
  </g>;
}

function Tracker({ c, t, until }: { c: EmailCues; t: number; until: number }) {
  const o = win(t, c.service, until, .3);
  if (o <= 0) return null;
  const xs = STEPS.map((_, k) => 540 + (k - 2) * 112), y = 372;
  return <g opacity={o}>
    <SkLine x1={xs[0]} y1={y} x2={xs[4]} y2={y} k="trk" w={3.5} c={MUTE} />
    {STEPS.map((id, k) => {
      const next = k + 1 < STEPS.length ? c[STEPS[k + 1]] : c.opens, done = t >= next, active = t >= c[id] && !done;
      return <g key={id}>
        <Ring cx={xs[k]} cy={y} rx={27} k={`trk${k}`} fill={done ? OR : active ? YEL : PAPER} w={3.5} />
        {done ? <Tick x={xs[k]} y={y} sz={.62} s={dr(t, next, .3)} c="#fff" w={6} />
          : <T x={xs[k]} y={y + 11} size={30} cls="en-m" fill={active ? INK : MUTE}>{k + 1}</T>}
      </g>;
    })}
  </g>;
}

// ---------- scenes ----------
function HookScene({ c, t }: { c: EmailCues; t: number }) {
  const o = clamp((c.service - t) / .3);
  if (o <= 0) return null;
  const h1 = c["hook.1"], h2 = c["hook.2"], code = "sendEmail(student)", typed = Math.round(clamp((t - h1 - .25) / .7) * code.length);
  const fan = [[170, 1318], [355, 1362], [540, 1378], [725, 1362], [910, 1318]] as const;
  const labels = ["Service", "Template", "DNS+SMTP", "SPF·DKIM", "Bounces"];
  return <g opacity={o}>
    <T x={540} y={300} size={62} o={clamp((t - .1) / .3)}>Interviewer puche:</T>
    <Pop x={540} y={405} t={t} at={.4}>
      <g transform="rotate(-2 540 405)">
        <rect x={140} y={340} width={800} height={130} rx={26} fill={OR} />
        <text x={540} y={436} textAnchor="middle" className="en-m" fontSize={86} fill="#fff">REMINDER EMAIL</text>
      </g>
    </Pop>
    <T x={540} y={582} size={94} cls="en-c" fill={BRICK} o={clamp((t - .85) / .3)}>kaise pahunchta hai?</T>
    <T x={190} y={636} size={36} anchor="start" fill={MUTE} bold={false} o={clamp((t - h1) / .3)}>tumhara answer:</T>
    <Box x={170} y={652} w={740} h={170} k="code" s={dr(t, h1)}>
      <text x={210} y={752} className="en-code" fontSize={54} fill={INK}>{code.slice(0, typed)}{t < h1 + 1.1 && Math.floor(t * 3) % 2 ? "|" : ""}</text>
    </Box>
    {t > h1 + 1.15 && <Cross x={540} y={737} sz={330} sy={62} s={dr(t, h1 + 1.15, .45)} k="hookx" w={12} />}
    <T x={820} y={892} size={66} cls="en-c" fill={RED} rot={-7} o={clamp((t - h1 - 1.5) / .25)}>not enough!</T>
    <Sticker x={540} y={990} w={380} h={112} text="5 STEPS" size={72} t={t} at={h2 + .05} />
    <Envelope x={468} y={1110 - 6 * Math.sin(t * 3) * clamp((h2 - t) / .3)} w={144} h={96} k="hookenv" s={dr(t, 1.2, .5)} fill="#fff4cf" />
    {(() => { const oo = clamp((t - 1.7) / .3) * clamp((h2 + .1 - t) / .25); return oo > 0 && <g opacity={oo}>
      <Arrow x1={540} y1={1222} x2={540} y2={1322} s={dr(t, 1.7, .4)} dashed />
      <T x={540} y={1405} size={62} cls="en-c" fill={BRICK}>student ka inbox?</T>
    </g>; })()}
    {fan.map(([x, y], k) => {
      const at = h2 + .25 + k * .1, len = Math.hypot(x - 540, y - 1212), ex = x - (x - 540) / len * 44, ey = y - (y - 1212) / len * 44;
      return <g key={k}>
        <Arrow x1={540} y1={1212} x2={ex} y2={ey} bend={k < 2 ? 18 : k > 2 ? -18 : 0} s={dr(t, at, .4)} c={OR} w={4} />
        <Pop x={x} y={y} t={t} at={at + .2}>
          <Ring cx={x} cy={y} rx={34} k={`fan${k}`} fill={SOFT} c={OR} w={4} />
          <text x={x} y={y + 12} textAnchor="middle" className="en-m" fontSize={34} fill={OR}>{k + 1}</text>
        </Pop>
        <T x={x} y={y + 76} size={32} o={clamp((t - at - .3) / .25)}>{labels[k]}</T>
      </g>;
    })}
  </g>;
}

function ServiceScene({ c, t }: { c: EmailCues; t: number }) {
  const o = win(t, c.service - .05, c.template);
  if (o <= 0) return null;
  const s0 = c.service, sv = c["service.2"], eg = c.svcEg, api = c["service.3"];
  const p = clamp((t - s0 - .7) / Math.max(.5, c.svcLimit + .2 - s0 - .7)), over = t > c.svcLimit + .2;
  const dim = 1 - .45 * clamp((t - sv) / .4);
  return <g opacity={o}>
    <g opacity={dim}>
      <Box x={150} y={450} w={780} h={300} k="gacct" s={dr(t, s0 + .1)}>
        <T x={195} y={520} size={46} anchor="start">you@gmail.com</T>
        <T x={195} y={592} size={36} anchor="start" fill={MUTE} bold={false}>emails sent today</T>
      </Box>
      <Envelope x={790} y={478} w={100} h={66} k="gaenv" s={dr(t, s0 + .3)} />
      {t > s0 + .5 && <>
        <Box x={195} y={618} w={560} h={54} k="gbar" s={dr(t, s0 + .5, .4)} fill="none" r={14} sw={3.5} />
        <rect x={199} y={622} width={552 * p} height={46} rx={11} fill={over ? RED : OR} opacity={.85} />
        <T x={775} y={660} size={42} cls="en-m" anchor="start" fill={over ? RED : INK}>{over ? "500+" : Math.round(500 * p)}</T>
        <T x={755} y={710} size={30} anchor="end" fill={MUTE} bold={false}>limit ~500/day</T>
      </>}
      <Stamp x={560} y={560} text="LIMIT!" t={t} at={c.svcLimit + .2} rot={-9} size={54} />
      <T x={905} y={738} size={28} anchor="end" fill={MUTE} bold={false} o={clamp((t - c.svcLimit - .6) / .3)}>— Gmail help page</T>
    </g>
    {/* app → email service */}
    <Box x={130} y={905} w={210} h={300} k="phone" r={38} s={dr(t, sv)}>
      <SkLine x1={205} y1={930} x2={265} y2={930} k="notch" w={4} />
      <SkLine x1={160} y1={990} x2={300} y2={990} k="pl1" w={3} c={MUTE} />
      <SkLine x1={160} y1={1030} x2={280} y2={1030} k="pl2" w={3} c={MUTE} />
      <rect x={160} y={1070} width={150} height={44} rx={12} fill={OR} />
      <T x={235} y={1102} size={26} fill="#fff" bold={false}>Remind</T>
    </Box>
    <T x={235} y={1252} size={38} o={clamp((t - sv - .3) / .3)}>Class app</T>
    <Box x={570} y={905} w={380} h={240} k="svc" fill={SOFT} s={dr(t, sv + .15)}>
      <T x={760} y={962} size={46}>Email service</T>
      <Server x={680} y={990} w={160} k="svcsrv" uh={38} />
    </Box>
    <Pill x={575} y={1172} w={190} text="Amazon SES" size={26} fill={PAPER} color={INK} t={t} at={eg + .1} rot={-2} />
    <Pill x={780} y={1172} w={170} text="SendGrid" size={26} fill={PAPER} color={INK} t={t} at={eg + .5} rot={2} />
    <T x={562} y={1213} size={40} cls="en-c" fill={MUTE} anchor="end" o={clamp((t - eg) / .3)}>e.g.</T>
    <Arrow x1={352} y1={1045} x2={560} y2={1035} bend={-14} s={dr(t, api, .45)} />
    {t > api && <Mark x={378} y={960} w={160} h={46} s={dr(t, api + .2, .35)} />}
    <T x={458} y={996} size={36} o={clamp((t - api - .2) / .3)}>API call</T>
    <Flyer x1={352} y1={1045} x2={560} y2={1035} bend={-14} u={clamp((t - api - .5) / .8)} k="apienv" w={64} h={44} />
    <Tick x={905} y={935} s={dr(t, api + 1.3, .35)} />
  </g>;
}

function TemplateScene({ c, t }: { c: EmailCues; t: number }) {
  const o = win(t, c.template - .05, c.deliver);
  if (o <= 0) return null;
  const t1 = c["template.1"], t2 = c["template.2"], t3 = c["template.3"];
  const kids = [["Riya", "Physics", 235, -4], ["Aman", "Maths", 540, 0], ["Sara", "Chemistry", 845, 4]] as const;
  return <g opacity={o}>
    <Box x={170} y={440} w={740} h={330} k="tpl" s={dr(t, c.template + .1)}>
      <T x={210} y={500} size={36} anchor="start" fill={MUTE} bold={false}>Subject: Class reminder ⏰</T>
      <SkLine x1={205} y1={524} x2={870} y2={524} k="tplh" w={3} c={MUTE} />
    </Box>
    <g opacity={clamp((t - t1) / .3)}>
      <T x={210} y={598} size={46} anchor="start">Hi</T>
      <Mark x={270} y={560} w={232} h={52} s={dr(t, t1 + .1, .3)} />
      <T x={280} y={598} size={36} cls="en-code" anchor="start" fill={OR}>{"{{name}},"}</T>
    </g>
    <g opacity={clamp((t - t1 - .35) / .3)}>
      <T x={210} y={668} size={46} anchor="start">tumhari</T>
      <Mark x={378} y={630} w={232} h={52} s={dr(t, t1 + .45, .3)} />
      <T x={388} y={668} size={36} cls="en-code" anchor="start" fill={OR}>{"{{class}}"}</T>
      <T x={628} y={668} size={46} anchor="start">class</T>
    </g>
    <T x={210} y={738} size={46} anchor="start" o={clamp((t - t1 - .7) / .3)}>8 baje start hogi.</T>
    {kids.map(([name, cls, x, rot], k) => {
      const at = t2 + .25 + k * .3;
      return <g key={name}>
        <Arrow x1={540 + (k - 1) * 120} y1={778} x2={x} y2={858} bend={0} s={dr(t, at - .2, .3)} c={OR} w={4} />
        <Pop x={x} y={965} t={t} at={at}>
          <g transform={`rotate(${rot} ${x} 965)`}>
            <Box x={x - 140} y={868} w={280} h={194} k={`kid${k}`} fill="#fff4cf" r={16}>
              <T x={x - 116} y={922} size={36} anchor="start">Hi {name},</T>
              <Mark x={x - 120} y={944} w={cls.length * 18 + 24} h={42} />
              <T x={x - 110} y={976} size={32} anchor="start" fill={OR}>{cls}</T>
              <T x={x - 116} y={1034} size={32} anchor="start" fill={MUTE} bold={false}>class 8 baje</T>
            </Box>
          </g>
        </Pop>
      </g>;
    })}
    {/* HTML + plain text versions */}
    <Box x={150} y={1150} w={370} h={260} k="html" s={dr(t, t3 + .1)}>
      <rect x={152} y={1152} width={366} height={52} rx={20} fill={OR} />
      <T x={335} y={1190} size={30} cls="en-m" fill="#fff">HTML</T>
      <SkLine x1={180} y1={1250} x2={420} y2={1250} k="h1" w={9} />
      <SkLine x1={180} y1={1292} x2={470} y2={1292} k="h2" w={3} c={MUTE} />
      <rect x={180} y={1322} width={180} height={52} rx={14} fill={OR} />
      <T x={270} y={1358} size={28} fill="#fff" bold={false}>Join class</T>
    </Box>
    <Box x={560} y={1150} w={370} h={260} k="plain" s={dr(t, c.tplPlain + .05)}>
      <rect x={562} y={1152} width={366} height={52} rx={20} fill="#e3dccf" />
      <T x={745} y={1190} size={30} cls="en-m">PLAIN TEXT</T>
      <T x={590} y={1262} size={28} cls="en-code" anchor="start" bold={false}>Hi Riya,</T>
      <T x={590} y={1306} size={28} cls="en-code" anchor="start" bold={false}>Physics class</T>
      <T x={590} y={1350} size={28} cls="en-code" anchor="start" bold={false}>8 baje start.</T>
    </Box>
  </g>;
}

function DeliverScene({ c, t }: { c: EmailCues; t: number }) {
  const o = win(t, c.deliver - .05, c.auth);
  if (o <= 0) return null;
  const d1 = c["deliver.1"], d2 = c["deliver.2"], d3 = c["deliver.3"], mx = c.dlvMx;
  return <g opacity={o}>
    <Box x={110} y={450} w={330} h={250} k="svc3" fill={SOFT} s={dr(t, c.deliver + .1)}>
      <T x={275} y={505} size={40}>Email service</T>
      <Server x={195} y={532} w={160} k="svc3s" uh={40} />
    </Box>
    <Box x={640} y={450} w={330} h={250} k="dns" fill={SKY} s={dr(t, d1 + .1)}>
      <SkLine x1={676} y1={462} x2={676} y2={688} k="spine" w={4} />
      <T x={815} y={585} size={70} cls="en-m">DNS</T>
      <T x={823} y={648} size={25} fill={MUTE} bold={false}>internet ki phone book</T>
    </Box>
    <Arrow x1={450} y1={545} x2={628} y2={545} bend={-22} s={dr(t, d1 + .6, .45)} />
    <Pop x={540} y={790} t={t} at={d2}>
      <Box x={215} y={742} w={650} h={96} k="ask" r={30}>
        <T x={540} y={804} size={42}>gmail.com ka mail server?</T>
      </Box>
      <path d="M 520 742 L 540 712 L 560 742" fill={PAPER} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </Pop>
    <Arrow x1={628} y1={640} x2={450} y2={640} bend={-22} s={dr(t, mx - .2, .45)} c={OR} />
    <Box x={300} y={870} w={640} h={150} k="mx" s={dr(t, mx)} o={1}>
      <rect x={322} y={890} width={196} height={54} rx={27} fill={YEL} stroke={INK} strokeWidth={3.5} />
      <T x={420} y={928} size={28} cls="en-m">MX record</T>
      <T x={540} y={928} size={28} cls="en-code" anchor="start" bold={false}>gmail.com →</T>
      <T x={325} y={992} size={30} cls="en-code" anchor="start" fill={OR} bold={false}>gmail-smtp-in.l.google.com</T>
    </Box>
    <Box x={330} y={1120} w={440} h={200} k="gsrv" fill={MINT} s={dr(t, d3 + .05)}>
      <T x={550} y={1182} size={46}>gmail.com</T>
      <T x={550} y={1228} size={32} fill={MUTE} bold={false}>mail server</T>
      <SkLine x1={400} y1={1272} x2={700} y2={1272} k="tray" w={4} />
    </Box>
    <Arrow x1={200} y1={712} x2={318} y2={1222} bend={62} s={dr(t, d3 + .2, .6)} dashed />
    {t > d3 + .3 && <Mark x={70} y={1060} w={150} h={52} s={dr(t, d3 + .35, .3)} />}
    <T x={145} y={1099} size={40} cls="en-m" o={clamp((t - d3 - .35) / .3)}>SMTP</T>
    <Flyer x1={200} y1={712} x2={318} y2={1222} bend={62} u={clamp((t - d3 - .7) / 1.3)} k="smtpenv" />
    <Pop x={700} y={1140} t={t} at={d3 + 2}><Ring cx={700} cy={1140} rx={30} k="dlok" fill={GRN} c={GRN} /><Tick x={700} y={1140} sz={.6} c="#fff" w={6} /></Pop>
  </g>;
}

function AuthScene({ c, t }: { c: EmailCues; t: number }) {
  const o = win(t, c.auth - .05, c.bounce);
  if (o <= 0) return null;
  const a1 = c["auth.1"];
  const rows = [
    { at: c["auth.2"], name: "SPF", line: "Ye server allowed hai?", sub: "domain ki allowed list", ok: true },
    { at: c["auth.3"], name: "DKIM", line: "Digital signature", sub: "mail raste mein badla nahi", ok: true },
    { at: c["auth.4"], name: "DMARC", line: "Fail hua, to?", sub: "rule: spam ya reject", ok: false },
  ];
  return <g opacity={o}>
    <Sticker x={540} y={470} w={640} h={92} text="YAHAN SE TUM ALAG ✦" size={44} t={t} at={c.auth + .2} rot={-2} />
    <Envelope x={400} y={548} w={280} h={170} k="authenv" s={dr(t, a1)} fill="#fff4cf" />
    <T x={540} y={760} size={34} bold={false} fill={MUTE} o={clamp((t - a1 - .3) / .3)}>from: reminder@yourapp.in</T>
    <T x={745} y={640} size={130} cls="en-c" fill={OR} o={clamp((t - a1 - .5) / .25) * (1 - clamp((t - c["auth.2"]) / .3))}>?</T>
    {rows.map((r, k) => {
      const y = 800 + k * 162;
      return <g key={r.name}>
        <Box x={120} y={y} w={840} h={142} k={`auth${k}`} s={dr(t, r.at, .45)}>
          {k === 0 && <><rect x={150} y={y + 34} width={86} height={74} rx={10} fill={PAPER} stroke={INK} strokeWidth={3.5} />
            {[0, 1, 2].map((i) => <line key={i} x1={164} y1={y + 54 + i * 18} x2={222} y2={y + 54 + i * 18} stroke={MUTE} strokeWidth={4} strokeLinecap="round" />)}</>}
          {k === 1 && <><circle cx={193} cy={y + 71} r={40} fill="#c8452f" /><circle cx={193} cy={y + 71} r={26} fill="none" stroke="#f3b6a6" strokeWidth={4} />
            <text x={193} y={y + 84} textAnchor="middle" className="en-m" fontSize={34} fill="#fff">✓</text></>}
          {k === 2 && <><rect x={156} y={y + 28} width={74} height={88} rx={8} fill={PAPER} stroke={INK} strokeWidth={3.5} />
            <rect x={176} y={y + 20} width={34} height={16} rx={4} fill={OR} stroke={INK} strokeWidth={3} />
            {[0, 1, 2].map((i) => <line key={i} x1={170} y1={y + 58 + i * 18} x2={216} y2={y + 58 + i * 18} stroke={MUTE} strokeWidth={4} strokeLinecap="round" />)}</>}
          <rect x={262} y={y + 26} width={r.name.length * 27 + 44} height={50} rx={25} fill={OR} stroke={INK} strokeWidth={3.5} />
          <T x={262 + (r.name.length * 27 + 44) / 2} y={y + 62} size={32} cls="en-m" fill="#fff">{r.name}</T>
          <T x={262 + r.name.length * 27 + 64} y={y + 64} size={40} anchor="start">{r.line}</T>
          <T x={262} y={y + 118} size={32} anchor="start" fill={MUTE} bold={false}>{r.sub}</T>
        </Box>
        {r.ok && <Tick x={905} y={y + 72} sz={1.1} s={dr(t, r.at + .8, .35)} />}
      </g>;
    })}
  </g>;
}

function BounceScene({ c, t }: { c: EmailCues; t: number }) {
  const o = win(t, c.bounce - .05, c.opens);
  if (o <= 0) return null;
  const b0 = c.bounce, b2 = c["bounce.2"], b3 = c["bounce.3"];
  const go = clamp((t - b0 - .5) / Math.max(.4, c.bncB - b0 - .5)), back = clamp((t - c.bncB - .1) / .7);
  const go2 = clamp((t - c["bounce.1"] - .1) / Math.max(.4, c.bncC - c["bounce.1"] - .1));
  return <g opacity={o}>
    <Box x={380} y={440} w={320} h={110} k="app5" s={dr(t, b0)}><T x={540} y={510} size={44}>Your app</T></Box>
    <Box x={350} y={650} w={380} h={110} k="svc5" fill={SOFT} s={dr(t, b0 + .15)}><T x={540} y={720} size={42}>Email service</T></Box>
    <Arrow x1={540} y1={556} x2={540} y2={640} s={dr(t, b0 + .3, .3)} />
    <Box x={100} y={900} w={400} h={170} k="wrong" s={dr(t, b0 + .35)}>
      <T x={300} y={975} size={30} cls="en-code" bold={false}>rioa@gmial.com</T>
      <T x={300} y={1032} size={32} fill={MUTE} bold={false}>no such user</T>
    </Box>
    <Arrow x1={430} y1={768} x2={310} y2={890} bend={12} s={dr(t, b0 + .4, .4)} />
    <Flyer x1={430} y1={768} x2={310} y2={890} bend={12} u={back > 0 ? 1 - back * .999 : go * .999} k="b1env" w={60} h={40} />
    <Stamp x={300} y={866} text="BOUNCE" t={t} at={c.bncB} rot={-8} size={46} />
    <Box x={580} y={900} w={400} h={170} k="spam" s={dr(t, c["bounce.1"])}>
      <T x={780} y={975} size={30} cls="en-code" bold={false}>aman@gmail.com</T>
      <T x={780} y={1032} size={32} fill={RED} bold={false}>⚑ Report spam</T>
    </Box>
    <Arrow x1={650} y1={768} x2={770} y2={890} bend={-12} s={dr(t, c["bounce.1"], .4)} />
    <Flyer x1={650} y1={768} x2={770} y2={890} bend={-12} u={go2 * .999} k="b2env" w={60} h={40} />
    <Stamp x={780} y={866} text="COMPLAINT" t={t} at={c.bncC + .1} rot={7} size={40} />
    {/* events back to the app */}
    <Arrow x1={740} y1={700} x2={705} y2={505} bend={-40} s={dr(t, b2 + .1, .45)} c={OR} w={5} />
    {[0, 1].map((k) => { const u = clamp((t - b2 - .3 - k * .35) / .9); if (u <= 0) return null; const [x, y] = qPt(740, 700, 705, 505, -40, u);
      return <g key={k} opacity={clamp((1 - u) * 6)}><rect x={x - 70 + k * 10} y={y - 22} width={140} height={44} rx={22} fill={k ? "#fbd0c4" : YEL} stroke={INK} strokeWidth={3} />
        <text x={x + k * 10} y={y + 9} textAnchor="middle" className="en-k" fontSize={26} fill={INK}>{k ? "complaint" : "bounce"}</text></g>; })}
    <T x={790} y={610} size={34} anchor="start" fill={OR} o={clamp((t - b2 - .4) / .3)}>events</T>
    <Box x={250} y={1130} w={580} h={290} k="list" s={dr(t, b3)}>
      <T x={540} y={1188} size={40}>Mailing list</T>
      <SkLine x1={420} y1={1204} x2={660} y2={1204} k="listul" w={3} />
      {["riya@gmail.com", "rioa@gmial.com", "aman@gmail.com"].map((m, k) => <T key={m} x={300} y={1262 + k * 58} size={32} cls="en-code" anchor="start" bold={false} fill={k ? INK : INK}>{m}</T>)}
    </Box>
    <SkLine x1={290} y1={1310} x2={620} y2={1306} k="strike1" s={dr(t, b3 + .5, .3)} c={RED} w={6} />
    <SkLine x1={290} y1={1368} x2={620} y2={1364} k="strike2" s={dr(t, b3 + .9, .3)} c={RED} w={6} />
    <Tick x={700} y={1250} sz={.9} s={dr(t, b3 + 1.2, .3)} />
  </g>;
}

function OpensScene({ c, t }: { c: EmailCues; t: number }) {
  const o = win(t, c.opens - .05, c.design);
  if (o <= 0) return null;
  const o1 = c["opens.1"], o2 = c["opens.2"], o3 = c["opens.3"], open = c.opOpen;
  const proxied = t > o2 + .9, zoom = dr(t, o1 + .2, .5);
  return <g opacity={o}>
    <Box x={120} y={440} w={360} h={660} k="ph7" r={46} s={dr(t, c.opens + .1)}>
      <SkLine x1={260} y1={468} x2={340} y2={468} k="ph7n" w={4} />
      <T x={150} y={548} size={34} anchor="start" fill={MUTE} bold={false}>Class reminder</T>
      <T x={150} y={612} size={40} anchor="start">Hi Riya,</T>
      <SkLine x1={150} y1={660} x2={430} y2={660} k="ol1" w={3} c={MUTE} />
      <SkLine x1={150} y1={700} x2={400} y2={700} k="ol2" w={3} c={MUTE} />
      <SkLine x1={150} y1={740} x2={420} y2={740} k="ol3" w={3} c={MUTE} />
      <rect x={150} y={790} width={200} height={54} rx={14} fill={OR} />
      <T x={250} y={827} size={30} fill="#fff" bold={false}>Join class</T>
      <rect x={292} y={1000} width={12} height={12} fill={INK} />
    </Box>
    {t > o1 && <Ring cx={298} cy={1006} rx={30} k="pxring" s={dr(t, o1, .4)} c={RED} w={5} />}
    {/* magnifier */}
    {zoom > 0 && <g opacity={zoom}>
      <SkLine x1={330} y1={990} x2={640} y2={820} k="lead" w={3} c={MUTE} />
      <circle cx={770} cy={690} r={170} fill={PAPER} />
      {Array.from({ length: 36 }, (_, i) => { const r = Math.floor(i / 6), q = i % 6; return (r + q) % 2 ? null : <rect key={i} x={680 + q * 30} y={570 + r * 30} width={30} height={30} fill="#e4ddd0" />; })}
      <rect x={680} y={570} width={180} height={180} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="8 6" />
      <Ring cx={770} cy={690} rx={170} k="mag" w={6} />
      <SkLine x1={892} y1={812} x2={985} y2={905} k="handle" w={16} />
      <T x={770} y={800} size={34}>1×1 px image</T>
    </g>}
    <Box x={590} y={950} w={380} h={170} k="track" fill={MINT} s={dr(t, open - .5)}>
      <T x={780} y={1008} size={36}>Tracking server</T>
    </Box>
    <Arrow x1={315} y1={1010} x2={580} y2={1040} bend={-10} s={dr(t, open - .4, .4)} />
    {t > open && <T x={780} y={1080} size={44} fill={proxied ? OR : GRN} o={clamp((t - open) / .25)}>{proxied ? "opened ? 🤔" : "opened ✓"}</T>}
    <Box x={120} y={1160} w={440} h={160} k="proxy" fill={SKY} s={dr(t, o2 + .05)}>
      <T x={340} y={1222} size={38}>Apple Mail privacy</T>
      <T x={340} y={1272} size={30} fill={MUTE} bold={false}>image pehle hi load</T>
    </Box>
    <Arrow x1={570} y1={1240} x2={760} y2={1128} bend={30} s={dr(t, o2 + .5, .45)} c={OR} />
    <T x={430} y={520} size={64} cls="en-c" fill={MUTE} rot={-10} o={clamp((t - o2 - .9) / .3)}>Zzz</T>
    <Sticker x={540} y={1398} w={620} h={88} text="OPENS ≠ 100% SURE" size={44} t={t} at={o3 + .1} rot={-2} fill="#fbd0c4" />
  </g>;
}

function DesignScene({ c, t, ends }: { c: EmailCues; t: number; ends: number }) {
  const o = win(t, c.design - .05, ends + .6);
  if (o <= 0) return null;
  const d = c.design, d1 = c["design.1"], d2 = c["design.2"];
  const badges = [["SPF", 616], ["DKIM", 719], ["DMARC", 841]] as const;
  return <g opacity={o}>
    <Box x={110} y={450} w={330} h={130} k="fA" s={dr(t, d + .2)}><T x={275} y={528} size={42}>Class app</T></Box>
    <Box x={620} y={450} w={350} h={130} k="fB" fill={SOFT} s={dr(t, d + .5)}>
      <T x={795} y={507} size={40}>Email service</T><T x={795} y={552} size={30} fill={MUTE} bold={false}>+ template</T>
    </Box>
    <Arrow x1={448} y1={496} x2={610} y2={496} s={dr(t, d + .8, .35)} />
    <T x={530} y={480} size={28} bold={false} o={clamp((t - d - .9) / .3)}>API</T>
    <Box x={660} y={690} w={270} h={110} k="fC" fill={SKY} s={dr(t, d + 1.1)}><T x={795} y={758} size={40}>DNS · MX</T></Box>
    <Arrow x1={795} y1={588} x2={795} y2={680} s={dr(t, d + 1.3, .3)} />
    <Box x={620} y={920} w={350} h={150} k="fD" fill={MINT} s={dr(t, d + 1.5)}>
      <T x={795} y={985} size={40}>Gmail server</T><T x={795} y={1032} size={28} fill={MUTE} bold={false}>checks the mail</T>
    </Box>
    <Arrow x1={638} y1={590} x2={640} y2={910} bend={70} s={dr(t, d + 1.7, .5)} dashed />
    {t > d + 1.9 && <Mark x={470} y={722} w={118} h={46} s={dr(t, d + 1.9, .3)} />}
    <T x={529} y={757} size={32} cls="en-m" o={clamp((t - d - 1.9) / .3)}>SMTP</T>
    <Box x={110} y={920} w={330} h={150} k="fE" s={dr(t, d + 2.1)}>
      <T x={275} y={990} size={40}>Student inbox</T><T x={275} y={1036} size={28} fill={MUTE} bold={false}>reminder ✓</T>
    </Box>
    <Arrow x1={612} y1={995} x2={450} y2={995} s={dr(t, d + 2.3, .35)} />
    {badges.map(([b, x], k) => <Pill key={b} x={x} y={1092} w={b.length * 19 + 34} h={46} text={b} size={24} t={t} at={d1 + .5 + k * .3} />)}
    <Arrow x1={612} y1={556} x2={448} y2={556} s={dr(t, d1 + 1.6, .45)} c={OR} dashed />
    <T x={530} y={606} size={28} fill={OR} o={clamp((t - d1 - 1.8) / .3)}>bounces</T>
    <Arrow x1={240} y1={912} x2={240} y2={590} s={dr(t, d1 + 2.1, .45)} c={GRN} dashed />
    <T x={258} y={760} size={28} anchor="start" fill={GRN} o={clamp((t - d1 - 2.3) / .3)}>open pixel</T>
    <T x={258} y={796} size={26} anchor="start" fill={MUTE} bold={false} o={clamp((t - d1 - 2.3) / .3)}>(approx)</T>
    {/* the five steps, all ticked */}
    {STEPS.map((_, k) => { const x = 540 + (k - 2) * 150, at = d2 + .1 + k * .18;
      return <Pop key={k} x={x} y={1250} t={t} at={at}><Ring cx={x} cy={1250} rx={40} k={`fin${k}`} fill={OR} c={INK} /><Tick x={x} y={1250} sz={.85} c="#fff" w={7} /></Pop>; })}
    <T x={540} y={1380} size={76} cls="en-c" fill={GRN} o={clamp((t - d2 - 1.1) / .3)}>answer complete ✓</T>
  </g>;
}

// ---------- caption keywords (orange on a yellow marker) ----------
const KEYS = ["sendEmail", "5 steps", "Gmail account", "500", "email service", "API call", "template", "Hi name", "naam aur class", "plain text",
  "DNS", "MX record", "SMTP", "alag", "SPF", "DKIM", "DMARC", "Bounce", "Complaint", "wapas", "list se", "1 pixel", "matlab open", "Apple Mail",
  "bharosa", "final design", "answer complete", "subscribe"];
const keyRe = new RegExp(`(${KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
const rich = (text: string) => text.split(keyRe).map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part);

export function EmailNotesFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => emailCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c.dsAgla - .1;
  const titles: [number, number, string | undefined, string][] = [
    [c.service, c.template, "Step 1:", "Email service"], [c.template, c.deliver, "Step 2:", "Template"], [c.deliver, c.auth, "Step 3:", "Delivery"],
    [c.auth, c.bounce, "Step 4:", "Is it really you?"], [c.bounce, c.opens, "Step 5:", "Feedback"], [c.opens, c.design, "Twist:", "Email khola?"],
    [c.design, ends + .6, undefined, "Final design"],
  ];
  return <article id="reel-frame" className="reel en">
    <div className="en-paper" />
    <div className="en-margin" />
    <svg className="en-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="Hand-drawn notebook-style motion graphic: how a class reminder email gets sent. The answer sendEmail(student) is crossed out and five steps fan out. Step 1: a Gmail account hits its daily limit, so the class app calls an email service such as Amazon SES or SendGrid with one API call. Step 2: a template with name and class blanks is filled for three students, in HTML and plain text. Step 3: the email service asks DNS for gmail.com's MX record and delivers over SMTP to Gmail's mail server. Step 4: SPF, DKIM and DMARC checks. Step 5: a bounce and a spam complaint come back as events and those addresses are struck off the mailing list. Twist: a 1x1 tracking pixel reports opens, but Apple Mail privacy preloads images. Finally the full design is assembled.">
      <HookScene c={c} t={t} />
      {titles.map(([from, to, step, text]) => <Title key={text} t={t} from={from} to={to} step={step} text={text} />)}
      <Tracker c={c} t={t} until={c.design} />
      <ServiceScene c={c} t={t} />
      <TemplateScene c={c} t={t} />
      <DeliverScene c={c} t={t} />
      <AuthScene c={c} t={t} />
      <BounceScene c={c} t={t} />
      <OpensScene c={c} t={t} />
      <DesignScene c={c} t={t} ends={ends} />
    </svg>
    <EndCard t={t} at={ends} follow={c.sub} kicker="COMMENT KARO" question={<>Agla <em>topic</em> kaunsa?</>} ask="💬 Comment karo" footer="SYSTEM DESIGN · SUDOENGINEER" platform="youtube" />
    {t > c.service && t < c.design && <div className="en-note">simplified · illustrative</div>}
    <div className={`en-cap ${caption && t < ends ? "" : "en-cap-gap"}`}><p>{rich(caption)}</p></div>
    <div className="en-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
