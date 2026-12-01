import { useMemo, type CSSProperties, type ReactNode } from "react";
import { clamp, out, inOut } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { BEATS, CHAPTERS, STEPS, beatIndexAt, netflixCues, sceneAt, type NetflixCues } from "./netflixModel";
import "./netflix.css";

/* ---------- timing helpers ---------- */
export const e = (t: number, at: number, len = .45) => out(clamp((t - at) / len));
export const CARD = 1.5;
type C = NetflixCues;

/* ---------- palette ---------- */
export const INK = "#1d2433", MUTED = "#6b7489", SVC = "#dcdfff", SVC_S = "#6c73e0", BLUE = "#3d9bff", ORANGE = "#f3b23a",
  GREEN = "#7fd858", RED = "#e5484d", OK = "#1f9d55", WHITE = "#ffffff";

/* ---------- geometry ---------- */
export type P = [number, number];
export type Curve = [P, P, P, P];
export const bz = ([a, b, c, d]: Curve, s: number): P => {
  const u = 1 - s;
  return [u ** 3 * a[0] + 3 * u * u * s * b[0] + 3 * u * s * s * c[0] + s ** 3 * d[0], u ** 3 * a[1] + 3 * u * u * s * b[1] + 3 * u * s * s * c[1] + s ** 3 * d[1]];
};
/** Horizontal S-curve, vertical S-curve or straight line between two points. */
export const H = (a: P, b: P): Curve => [a, [a[0] + (b[0] - a[0]) * .5, a[1]], [a[0] + (b[0] - a[0]) * .5, b[1]], b];
export const V = (a: P, b: P): Curve => [a, [a[0], a[1] + (b[1] - a[1]) * .5], [b[0], a[1] + (b[1] - a[1]) * .5], b];
export const L = (a: P, b: P): Curve => [a, [a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3], [a[0] + (b[0] - a[0]) * 2 / 3, a[1] + (b[1] - a[1]) * 2 / 3], b];
export const Q = (a: P, ctl: P, b: P): Curve => [a, [a[0] + (ctl[0] - a[0]) * .66, a[1] + (ctl[1] - a[1]) * .66], [b[0] + (ctl[0] - b[0]) * .66, b[1] + (ctl[1] - b[1]) * .66], b];

export function Arrow({ c, p, t, color = INK, w = 3.5, dots = 0, speed = .55, dash = false, head = true, dotColor, dotR = 7 }:
  { c: Curve; p: number; t: number; color?: string; w?: number; dots?: number; speed?: number; dash?: boolean; head?: boolean; dotColor?: string; dotR?: number }) {
  if (p <= 0) return null;
  const n = 48, pts: P[] = [];
  for (let i = 0; i <= n * p; i++) pts.push(bz(c, i / n));
  pts.push(bz(c, p));
  const d = pts.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ");
  const tip = pts[pts.length - 1], prev = bz(c, Math.max(0, p - .03));
  const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
  const hs = 9 + w * 1.6;
  const headPts = [[tip[0], tip[1]], [tip[0] - hs * Math.cos(ang - .45), tip[1] - hs * Math.sin(ang - .45)], [tip[0] - hs * Math.cos(ang + .45), tip[1] - hs * Math.sin(ang + .45)]];
  return <g>
    <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash ? "10 10" : undefined} />
    {head && p > .97 && <polygon points={headPts.map((q) => q.join(",")).join(" ")} fill={color} />}
    {dots > 0 && p >= 1 && Array.from({ length: dots }, (_, k) => {
      const f = ((t * speed + k / dots) % 1 + 1) % 1;
      const q = bz(c, f);
      return <circle key={k} cx={q[0]} cy={q[1]} r={dotR} fill={dotColor ?? color} opacity={Math.sin(f * Math.PI) * .9 + .1} />;
    })}
  </g>;
}

/* ---------- shapes ---------- */
export const pop = (t: number, at: number, len = .45): CSSProperties => {
  const k = e(t, at, len);
  return { opacity: k, transform: `scale(${.86 + .14 * k})`, transformBox: "fill-box", transformOrigin: "center" };
};
export function Txt({ x, y, size = 30, weight = 700, color = INK, anchor = "middle", children, font = "Inter", italic = false }:
  { x: number; y: number; size?: number; weight?: number; color?: string; anchor?: "start" | "middle" | "end"; children: ReactNode; font?: string; italic?: boolean }) {
  return <text x={x} y={y} fontSize={size} fontWeight={weight} fill={color} textAnchor={anchor} dominantBaseline="middle"
    fontFamily={font === "SG" ? "Space Grotesk, Inter, sans-serif" : "Inter, sans-serif"} fontStyle={italic ? "italic" : undefined}>{children}</text>;
}
export function Box({ x, y, w, h, label, sub, fill = SVC, stroke = SVC_S, size = 30, style, glow = 0, dim = 0, rx = 18 }:
  { x: number; y: number; w: number; h: number; label: ReactNode; sub?: ReactNode; fill?: string; stroke?: string; size?: number; style?: CSSProperties; glow?: number; dim?: number; rx?: number }) {
  const lines = typeof label === "string" ? label.split("\n") : [label];
  const lh = size * 1.15, top = y + h / 2 - (lines.length - 1) * lh / 2 - (sub ? size * .42 : 0);
  return <g style={style} opacity={1 - dim * .7}>
    {glow > 0 && <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={rx + 8} fill="none" stroke={ORANGE} strokeWidth={6} opacity={glow} />}
    <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={stroke} strokeWidth={3} />
    {lines.map((s, i) => <Txt key={i} x={x + w / 2} y={top + i * lh} size={size}>{s}</Txt>)}
    {sub && <Txt x={x + w / 2} y={top + (lines.length - 1) * lh + size * 1.05} size={size * .62} weight={600} color={MUTED}>{sub}</Txt>}
  </g>;
}
export function Cyl({ cx, cy, w = 130, h = 150, color = BLUE, label, size = 26, style, glow = 0, labelColor = WHITE, dim = 0 }:
  { cx: number; cy: number; w?: number; h?: number; color?: string; label: string; size?: number; style?: CSSProperties; glow?: number; labelColor?: string; dim?: number }) {
  const rx = w / 2, ry = w * .17, top = cy - h / 2, bot = cy + h / 2;
  const lines = label.split("\n");
  return <g style={style} opacity={1 - dim * .7}>
    {glow > 0 && <rect x={cx - rx - 12} y={top - ry - 12} width={w + 24} height={h + 2 * ry + 24} rx={30} fill="none" stroke={ORANGE} strokeWidth={6} opacity={glow} />}
    <path d={`M${cx - rx} ${top} L${cx - rx} ${bot} A${rx} ${ry} 0 0 0 ${cx + rx} ${bot} L${cx + rx} ${top}`} fill={color} />
    <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill={color} stroke="#ffffff88" strokeWidth={3} />
    {lines.map((s, i) => <Txt key={i} x={cx} y={cy + ry * .6 + (i - (lines.length - 1) / 2) * size * 1.15} size={size} color={labelColor}>{s}</Txt>)}
  </g>;
}
export function Cloud({ cx, cy, s = 1, label, color = ORANGE, size = 30, style, glow = 0, textColor = INK }:
  { cx: number; cy: number; s?: number; label: ReactNode; color?: string; size?: number; style?: CSSProperties; glow?: number; textColor?: string }) {
  const c = (dx: number, dy: number, r: number) => <circle cx={cx + dx * s} cy={cy + dy * s} r={r * s} fill={color} />;
  return <g style={style}>
    {glow > 0 && <ellipse cx={cx} cy={cy} rx={150 * s} ry={95 * s} fill="none" stroke={ORANGE} strokeWidth={6} opacity={glow} />}
    {c(-70, 18, 46)}{c(-20, -18, 60)}{c(45, -2, 52)}{c(85, 25, 40)}
    <rect x={cx - 110 * s} y={cy + 10 * s} width={210 * s} height={56 * s} rx={28 * s} fill={color} />
    <Txt x={cx} y={cy + 22 * s} size={size} color={textColor}>{label}</Txt>
  </g>;
}
export function Queue({ x, y, w = 260, h = 70, style, label, fill = 0 }: { x: number; y: number; w?: number; h?: number; style?: CSSProperties; label?: string; fill?: number }) {
  const n = Math.round(fill);
  return <g style={style}>
    <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={GREEN} />
    <ellipse cx={x + h / 2} cy={y + h / 2} rx={h * .32} ry={h / 2 - 2} fill="#a8ea8a" stroke={WHITE} strokeWidth={3} />
    {Array.from({ length: n }, (_, i) => <rect key={i} x={x + w - 34 - i * 26} y={y + h * .25} width={18} height={h * .5} rx={4} fill={WHITE} opacity={.9} />)}
    {label && <Txt x={x + w / 2} y={y + h + 26} size={24} weight={600} color={MUTED}>{label}</Txt>}
  </g>;
}
function Screen({ x, y, s = 1, style, on = 1, color = INK }: { x: number; y: number; s?: number; style?: CSSProperties; on?: number; color?: string }) {
  return <g style={style}>
    <rect x={x - 46 * s} y={y - 32 * s} width={92 * s} height={60 * s} rx={7 * s} fill={color} />
    <rect x={x - 39 * s} y={y - 25 * s} width={78 * s} height={46 * s} rx={3 * s} fill={on > 0 ? `rgba(229,9,20,${.25 + .6 * on})` : "#3a4256"} />
    {on > 0 && <polygon points={`${x - 7 * s},${y - 11 * s} ${x - 7 * s},${y + 7 * s} ${x + 9 * s},${y - 2 * s}`} fill={WHITE} opacity={on} />}
    <rect x={x - 6 * s} y={y + 28 * s} width={12 * s} height={10 * s} fill={color} />
    <rect x={x - 24 * s} y={y + 37 * s} width={48 * s} height={6 * s} rx={3 * s} fill={color} />
  </g>;
}
function Camera({ x, y, s = 1, style }: { x: number; y: number; s?: number; style?: CSSProperties }) {
  return <g style={style}>
    <circle cx={x - 22 * s} cy={y - 40 * s} r={17 * s} fill={INK} /><circle cx={x + 14 * s} cy={y - 40 * s} r={17 * s} fill={INK} />
    <rect x={x - 42 * s} y={y - 24 * s} width={70 * s} height={42 * s} rx={6 * s} fill={INK} />
    <polygon points={`${x + 28 * s},${y - 10 * s} ${x + 50 * s},${y - 22 * s} ${x + 50 * s},${y + 10 * s} ${x + 28 * s},${y + 2 * s}`} fill={INK} />
    <line x1={x - 8 * s} y1={y + 18 * s} x2={x - 30 * s} y2={y + 64 * s} stroke={INK} strokeWidth={5 * s} />
    <line x1={x - 8 * s} y1={y + 18 * s} x2={x + 14 * s} y2={y + 64 * s} stroke={INK} strokeWidth={5 * s} />
    <line x1={x - 8 * s} y1={y + 18 * s} x2={x - 8 * s} y2={y + 64 * s} stroke={INK} strokeWidth={5 * s} />
  </g>;
}
export function Chip({ x, y, text, color = INK, bg = WHITE, size = 24, style, anchor = "middle", border }: { x: number; y: number; text: string; color?: string; bg?: string; size?: number; style?: CSSProperties; anchor?: "start" | "middle"; border?: string }) {
  const w = text.length * size * .56 + size * 1.3, h = size * 1.75;
  const x0 = anchor === "middle" ? x - w / 2 : x;
  return <g style={style}>
    <rect x={x0} y={y - h / 2} width={w} height={h} rx={h / 2} fill={bg} stroke={border ?? (bg === WHITE ? "#d6dbe7" : "none")} strokeWidth={2} />
    <Txt x={x0 + w / 2} y={y + 1} size={size} weight={700} color={color}>{text}</Txt>
  </g>;
}
function Oca({ x, y, w = 150, h = 62, label = "OCA", style, state = "on", rank }: { x: number; y: number; w?: number; h?: number; label?: string; style?: CSSProperties; state?: "on" | "bad" | "best" | "dim"; rank?: number }) {
  const fill = state === "bad" ? "#ffd9d9" : state === "best" ? "#ffe2a6" : "#fff1d4";
  const stroke = state === "bad" ? RED : state === "best" ? "#d98b00" : ORANGE;
  return <g style={style} opacity={state === "dim" ? .35 : 1}>
    <rect x={x} y={y} width={w} height={h} rx={12} fill={fill} stroke={stroke} strokeWidth={3} />
    {[0, 1, 2].map((i) => <circle key={i} cx={x + 20} cy={y + 16 + i * 15} r={4} fill={state === "bad" ? RED : OK} />)}
    <Txt x={x + w / 2 + 12} y={y + h / 2} size={24}>{label}</Txt>
    {rank !== undefined && <g><circle cx={x + w} cy={y} r={20} fill={INK} /><Txt x={x + w} y={y + 1} size={22} color={WHITE}>{rank}</Txt></g>}
    {state === "bad" && <Txt x={x + w / 2} y={y - 24} size={34} color={RED}>✗</Txt>}
  </g>;
}
function Moon({ x, y, s = 1, style }: { x: number; y: number; s?: number; style?: CSSProperties }) {
  return <g style={style}><circle cx={x} cy={y} r={34 * s} fill="#ffd36b" /><circle cx={x + 16 * s} cy={y - 10 * s} r={30 * s} fill="#2a3350" /></g>;
}
export const Panel = ({ x, y, w, h, title, children, style }: { x: number; y: number; w: number; h: number; title?: string; children?: ReactNode; style?: CSSProperties }) =>
  <g style={style}>
    <rect x={x} y={y} width={w} height={h} rx={26} fill={WHITE} stroke="#dde2ec" strokeWidth={2.5} />
    {title && <Txt x={x + 32} y={y + 42} size={24} weight={700} color={SVC_S} anchor="start">{title}</Txt>}
    {children}
  </g>;

/* =================================================================================== */
/*  Scenes                                                                               */
/* =================================================================================== */
type S = { t: number; c: C };

function TitleScene({ t, c }: S) {
  const k = e(t, c.open1 + .1, .7);
  return <>
    <svg className="nx-svg" viewBox="0 0 1920 1080">
      <g style={pop(t, c.open1, .6)}><circle cx={960} cy={300} r={92} fill="#e50914" /><polygon points="935,250 935,350 1020,300" fill={WHITE} /></g>
    </svg>
    <div className="nx-title" style={{ opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
      <strong>Design Netflix</strong>
      <span style={{ opacity: e(t, c.interview) }}>The system design interview question, step by step</span>
    </div>
  </>;
}

const ROAD = ["Requirements", "Estimate", "APIs", "High-level design", "Deep dives"];
function RoadmapScene({ t, c }: S) {
  const at = [c.open2, c.roadEst, c.roadApi, c.roadHld, c.roadDeep];
  return <div className="nx-road">
    <h2 style={{ opacity: e(t, c.open2) }}>How we'll answer it</h2>
    <div className="nx-road-row">{ROAD.map((s, i) => <div key={s} className="nx-road-step" style={{ opacity: e(t, at[i]), transform: `translateY(${(1 - e(t, at[i])) * 26}px)` }}>
      <b>{i + 1}</b><span>{s}</span>{i < ROAD.length - 1 && <i>→</i>}
    </div>)}</div>
    <p style={{ opacity: e(t, c.roadDeep + .8) }}>then data, scale, and a recap</p>
  </div>;
}

function Card({ icon, title, sub, at, t, tone = "" }: { icon: string; title: string; sub?: string; at: number; t: number; tone?: string }) {
  const k = e(t, at);
  return <div className={`nx-card ${tone}`} style={{ opacity: k, transform: `translateX(${(1 - k) * -30}px)` }}>
    <em>{icon}</em><div><b>{title}</b>{sub && <small>{sub}</small>}</div>
  </div>;
}
function ReqScene({ t, c }: S) {
  return <div className="nx-req">
    <section>
      <h3 style={{ opacity: e(t, c.req1) }}>FUNCTIONAL <span>what it does</span></h3>
      <Card t={t} at={c.studios} icon="🎬" title="Studios upload videos" sub="movies and shows" />
      <Card t={t} at={c.browse} icon="🔎" title="Browse and search" sub="the catalog" />
      <Card t={t} at={c.watch} icon="📺" title="Watch on any device" sub="TV, phone, laptop" />
      <Card t={t} at={c.resume} icon="⏯️" title="Resume where you left off" />
      <Card t={t} at={c.adaptive} icon="📶" title="Quality adapts to the network" />
      <div className="nx-scope" style={{ opacity: e(t, c.scope) }}>Out of scope: <s>Payments</s> <s>Recommendations</s></div>
    </section>
    <section style={{ opacity: e(t, c.req3) }}>
      <h3>NON-FUNCTIONAL <span>how well</span></h3>
      <Card t={t} at={c.avail} icon="✅" title="Highly available" tone="nf" />
      <Card t={t} at={c.fast} icon="⚡" title="Fast start, no buffering" tone="nf" />
      <Card t={t} at={c.global} icon="🌍" title="Global scale" sub="hundreds of millions of users" tone="nf" />
    </section>
  </div>;
}

function ReadHeavyScene({ t, c }: S) {
  const cols = 10, rows = 5;
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <g style={pop(t, c.req4)}>
      <rect x={170} y={330} width={300} height={200} rx={24} fill={WHITE} stroke="#dde2ec" strokeWidth={3} />
      <Txt x={320} y={400} size={64}>🎬</Txt>
      <Txt x={320} y={480} size={30}>1 movie</Txt>
      <Txt x={320} y={590} size={30} color={MUTED} weight={600}>uploaded once</Txt>
    </g>
    <Arrow t={t} c={H([480, 430], [700, 430])} p={e(t, c.once, .5)} w={5} dots={3} />
    {Array.from({ length: cols * rows }, (_, i) => {
      const cx = 790 + (i % cols) * 100, cy = 230 + Math.floor(i / cols) * 108;
      const at = c.once + .3 + ((i * 7) % (cols * rows)) * .045;
      return <Screen key={i} x={cx} y={cy} s={.78} on={e(t, at, .3)} style={{ opacity: .25 + .75 * e(t, at, .3) }} />;
    })}
    <Txt x={1240} y={790} size={32} color={MUTED} weight={600}>watched millions of times</Txt>
    <g style={pop(t, c.drives)}>
      <rect x={560} y={160} width={800} height={0} />
      <Chip x={960} y={140} text="READ-HEAVY → optimise the watch path" size={34} bg={INK} color={WHITE} />
    </g>
  </svg>;
}

function NumbersScene({ t, c }: S) {
  const k = (at: number) => ({ opacity: e(t, at), transform: `translateY(${(1 - e(t, at)) * 24}px)` });
  return <div className="nx-num">
    <div className="nx-num-row">
      <div className="nx-stat" style={k(c.members)}><b>300M+</b><span>paid memberships, end of 2024</span><cite>Netflix Q4 2024 shareholder letter</cite></div>
      <div className="nx-stat" style={k(c.daily)}><b>100M</b><span>people watch every day</span><cite className="assume">assumption</cite></div>
    </div>
    <div className="nx-eq" style={{ opacity: e(t, c.est2) }}>
      <div className="nx-stat sm" style={k(c.peak)}><b>10M</b><span>streams at peak</span><cite className="assume">assumption</cite></div>
      <i style={{ opacity: e(t, c.peak) }}>×</i>
      <div className="nx-stat sm" style={k(c.mbps)}><b>5 Mbps</b><span>per Full HD stream</span><cite>Netflix Help Center</cite></div>
      <i style={{ opacity: e(t, c.tbps) }}>=</i>
      <div className="nx-stat sm hot" style={k(c.tbps)}><b>50 Tbps</b><span>of video at peak</span></div>
    </div>
  </div>;
}

function EdgeScene({ t, c }: S) {
  const over = e(t, c.est3 + .3, 1.2);
  const cities: P[] = [[1160, 300], [1520, 260], [1300, 520], [1660, 520], [1460, 730]];
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <g style={{ opacity: 1 - .55 * e(t, c.close) }}>
      <rect x={240} y={330} width={300} height={260} rx={22} fill={WHITE} stroke={over > .6 ? RED : INK} strokeWidth={4} />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={270} y={360 + i * 52} width={240} height={38} rx={8} fill="#e8ebf3" />)}
      <Txt x={390} y={630} size={30}>One data center</Txt>
      <rect x={240} y={680} width={300} height={22} rx={11} fill="#e8ebf3" />
      <rect x={240} y={680} width={300 * over} height={22} rx={11} fill={over > .6 ? RED : ORANGE} />
      <Txt x={390} y={735} size={26} color={over > .6 ? RED : MUTED} weight={700}>{over > .6 ? "✗ can't push 50 Tbps" : "load"}</Txt>
      {Array.from({ length: 10 }, (_, i) => <Arrow key={i} t={t} c={H([545, 460], [760, 250 + i * 46])} p={e(t, c.est3, .6)} w={2.5} color={over > .6 ? RED : MUTED} head={false} />)}
    </g>
    <g style={{ opacity: e(t, c.close) }}>
      <rect x={1000} y={170} width={840} height={680} rx={30} fill="#eef2fb" />
      {cities.map(([x, y], i) => <g key={i} style={pop(t, c.close + .2 + i * .18)}>
        {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={x - 60 + (k % 3) * 22} cy={y - 18 + Math.floor(k / 3) * 22} r={8} fill={INK} opacity={.75} />)}
        <rect x={x + 20} y={y - 30} width={86} height={58} rx={10} fill="#fff1d4" stroke={ORANGE} strokeWidth={3} />
        <Txt x={x + 63} y={y} size={20}>edge</Txt>
        <Arrow t={t} c={L([x + 18, y], [x - 10, y])} p={e(t, c.close + .5 + i * .18)} w={3} color={ORANGE} dots={2} dotR={5} head={false} />
      </g>)}
      <g style={pop(t, c.cdnName)}><Chip x={1420} y={810} text="CDN = servers close to users" size={30} bg={INK} color={WHITE} /></g>
    </g>
  </svg>;
}

const RES = ["240p", "480p", "720p", "1080p", "4K"], CODECS = ["H.264", "HEVC", "AV1"];
function VersionsScene({ t, c }: S) {
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <g style={pop(t, c.est4)}>
      <rect x={180} y={380} width={380} height={130} rx={16} fill={INK} />
      {Array.from({ length: 8 }, (_, i) => <g key={i}><rect x={196 + i * 46} y={392} width={30} height={16} rx={3} fill={WHITE} opacity={.7} /><rect x={196 + i * 46} y={482} width={30} height={16} rx={3} fill={WHITE} opacity={.7} /></g>)}
      <Txt x={370} y={447} size={30} color={WHITE}>1 hour of video</Txt>
    </g>
    <Arrow t={t} c={H([570, 445], [760, 445])} p={e(t, c.versions, .5)} w={5} />
    {CODECS.map((cd, j) => <Txt key={cd} x={900 + j * 300 + 110} y={205} size={28} color={SVC_S} weight={700}>{e(t, c.versions + .2) > 0 ? cd : ""}</Txt>)}
    {RES.map((r, i) => CODECS.map((cd, j) => {
      const at = c.versions + .3 + (i * 3 + j) * .11;
      return <g key={r + cd} style={pop(t, at, .3)}>
        <rect x={900 + j * 300} y={240 + i * 112} width={220} height={84} rx={12} fill={WHITE} stroke="#cfd5e3" strokeWidth={2.5} />
        <path d={`M${1092 + j * 300} ${240 + i * 112} l28 28 h-28z`} fill="#cfd5e3" />
        <Txt x={1000 + j * 300} y={282 + i * 112} size={28}>{r}</Txt>
      </g>;
    }))}
    <g style={pop(t, c.files)}><Chip x={1350} y={830} text="1 title → many files to store" size={30} bg={INK} color={WHITE} /></g>
  </svg>;
}

export function Code({ k, method, path, children, tone }: { k: number; method: string; path: string; children?: ReactNode; tone?: string }) {
  return <div className={`nx-code ${tone ?? ""}`} style={{ opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
    <div className="nx-code-h"><b className={method.toLowerCase()}>{method}</b><span>{path}</span></div>
    {children}
  </div>;
}
function ApiScene({ t, c }: S) {
  const parts = 6, partAt = (i: number) => c.parts + .3 + i * .35;
  return <div className="nx-api">
    <section>
      <h3 style={{ opacity: e(t, c.api1) }}>🎬 STUDIOS</h3>
      <Code k={e(t, c.upload)} method="POST" path="/v1/videos"><pre>{`{ title, description,\n  cast, file }`}</pre></Code>
      <div className="nx-parts" style={{ opacity: e(t, c.parts) }}>
        <small>uploaded in parts</small>
        <div>{Array.from({ length: parts }, (_, i) => {
          const failed = i === 3 && t < partAt(i) + 1.1;
          const done = t >= partAt(i) && !failed;
          return <i key={i} className={done ? "ok" : failed && t >= partAt(i) ? "bad" : ""}>{done ? "✓" : failed && t >= partAt(i) ? "↻" : ""}</i>;
        })}</div>
      </div>
    </section>
    <section>
      <h3 style={{ opacity: e(t, c.home) }}>📺 VIEWERS</h3>
      <Code k={e(t, c.home)} method="GET" path="/v1/home" />
      <Code k={e(t, c.home + .4)} method="GET" path="/v1/search?q=…" />
      <Code k={e(t, c.play)} method="POST" path="/v1/play/{videoId}" tone="hot" />
      <div className="nx-manifest" style={{ opacity: e(t, c.manifest), transform: `translateY(${(1 - e(t, c.manifest)) * 20}px)` }}>
        <small>returns a manifest, not the video</small>
        <pre>{`{ "qualities": ["480p","1080p","4K"],\n  "urls": ["https://cdn-1/…",\n           "https://cdn-2/…"] }`}</pre>
      </div>
    </section>
    <section>
      <h3 style={{ opacity: e(t, c.progress) }}>⏯️ PROGRESS</h3>
      <Code k={e(t, c.progress)} method="POST" path="/v1/progress"><pre>{`{ videoId,\n  position: "42:10" }`}</pre></Code>
      <div className="nx-resume" style={{ opacity: e(t, c.device) }}>
        <div><span>📱</span><b>paused 42:10</b></div><i>→</i><div><span>📺</span><b>▶ 42:10</b></div>
      </div>
    </section>
  </div>;
}

/* ---------- high-level design (also used by the recap) ---------- */
const N = {
  viewer: [175, 285] as P, studio: [175, 700] as P,
  lbW: { x: 320, y: 190, w: 150, h: 190 }, lbU: { x: 320, y: 600, w: 150, h: 190 },
  play: { x: 600, y: 150, w: 360, h: 86 }, up: { x: 600, y: 600, w: 360, h: 86 },
  cache: [700, 345] as P, meta: [890, 345] as P, cdn: [640, 520] as P, obj: [680, 790] as P,
  queue: { x: 1080, y: 755 }, trans: { x: 1420, y: 745, w: 250, h: 86 }, pack: { x: 1420, y: 600, w: 250, h: 86 },
};
function HldScene({ t, c, recap }: S & { recap?: boolean }) {
  const A = (at: number) => recap ? 1 : e(t, at, .5);
  const show = (at: number) => recap ? { opacity: 1 } : pop(t, at);
  const upGlow = recap ? Math.max(0, Math.sin((t - c.recap1) * 3) * .4 + .5) * (t < c.recap2 ? 1 : 0) : 0;
  const wGlow = recap && t >= c.recap2 ? Math.max(0, Math.sin((t - c.recap2) * 3) * .4 + .5) : 0;
  const dimApp = !recap && t >= c.never ? e(t, c.never) : 0;
  const streaming = recap ? t >= c.recap2 : t >= c.flow;
  const upSteps: [number, string][] = [[c.s3, "Store raw file (object storage)"], [c.metaSave, "Save details (metadata DB)"], [c.queue, "Queue a processing job"], [c.transcode, "Transcode into versions"], [c.push, "Push files to the CDN"]];
  const wSteps: [number, string][] = [[c.opens, "Open app → playback service"], [c.cacheRead, "Title details from cache"], [c.press, "Press play → CDN addresses"], [c.flow, "Video streams from the CDN"]];
  const panel = recap ? (t < c.recap2 ? ["UPLOAD PATH · heavy, offline", upSteps] as const : ["WATCH PATH · must be fast", wSteps] as const)
    : t >= c.hld4 ? ["WATCH PATH", wSteps] as const : t >= c.hld2 ? ["UPLOAD PATH", upSteps] as const : null;
  return <svg className="nx-svg" viewBox="0 0 1920 1080"><g transform="translate(0,-50)">
    <rect x={1080} y={560} width={650} height={290} rx={22} fill="none" stroke={MUTED} strokeWidth={2.5} strokeDasharray="10 9" style={{ opacity: A(c.queue) }} />
    <Txt x={1405} y={872} size={24} weight={600} color={MUTED}><tspan style={{ opacity: A(c.queue) }}>Video processing pipeline</tspan></Txt>

    {/* actors and gateways */}
    <g style={show(c.hld1)}><Screen x={N.viewer[0]} y={N.viewer[1] - 20} s={1.1} on={streaming ? 1 : 0} /><Txt x={N.viewer[0]} y={N.viewer[1] + 60} size={28} weight={600} color={MUTED}>Viewer</Txt></g>
    <g style={show(c.hld1 + .4)}><Camera x={N.studio[0]} y={N.studio[1] - 10} s={1.05} /><Txt x={N.studio[0]} y={N.studio[1] + 90} size={28} weight={600} color={MUTED}>Studios</Txt></g>
    <Box {...N.lbW} label={"Load\nBalancer\n+ API\nGateway"} fill={WHITE} stroke={INK} size={25} style={show(c.gateway)} glow={wGlow} />
    <Box {...N.lbU} label={"Load\nBalancer\n+ API\nGateway"} fill={WHITE} stroke={INK} size={25} style={show(c.gateway + .2)} glow={upGlow} />
    <Arrow t={t} c={H([240, 285], [318, 285])} p={A(c.gateway)} />
    <Arrow t={t} c={H([240, 700], [318, 700])} p={A(c.gateway + .2)} />
    <g style={{ opacity: recap ? 0 : e(t, c.paths) * (1 - e(t, c.hld2)) }}>
      <Chip x={395} y={160} text="WATCH PATH" bg={BLUE} color={WHITE} /><Chip x={395} y={570} text="UPLOAD PATH" bg={GREEN} color={INK} />
    </g>

    {/* upload path */}
    <Box {...N.up} label="Video Upload Service" style={show(c.hld2)} dim={dimApp} glow={upGlow} />
    <Arrow t={t} c={H([472, 690], [598, 643])} p={A(c.hld2)} />
    <Cyl cx={N.obj[0]} cy={N.obj[1]} h={110} label={"Object\nStorage"} size={24} style={show(c.s3)} glow={upGlow} />
    <Arrow t={t} c={L([680, 688], [680, 712])} p={A(c.s3)} />
    {!recap && t >= c.s3 && t < c.s3 + 1.4 && (() => { const q = bz(L([560, 640], [680, 770]), clamp((t - c.s3) / 1.1)); return <text x={q[0] - 18} y={q[1]} fontSize={36}>🎞️</text>; })()}
    <Cyl cx={N.meta[0]} cy={N.meta[1]} h={110} label={"Metadata\nDB"} size={24} style={show(c.metaSave)} glow={0} />
    <Arrow t={t} c={L([890, 598], [890, 425])} p={A(c.metaSave)} />
    <Arrow t={t} c={H([748, 790], [1078, 790])} p={A(c.queue)} />
    <Queue x={N.queue.x} y={N.queue.y} fill={recap || t >= c.queue + .4 ? 3 : 0} style={show(c.queue)} />
    <Arrow t={t} c={H([1342, 790], [1418, 790])} p={A(c.transcode)} dots={recap ? 2 : 0} />
    <Box {...N.trans} label="Transcoding" size={28} style={show(c.transcode)} glow={upGlow} />
    <Arrow t={t} c={L([1545, 742], [1545, 690])} p={A(c.transcode + .5)} />
    <Box {...N.pack} label={"Package + DRM"} size={26} style={show(c.transcode + .5)} />
    <Arrow t={t} c={Q([1418, 630], [1100, 470], [745, 525])} p={A(c.push)} color={ORANGE} w={4} dots={recap ? 3 : 2} />
    <Arrow t={t} c={Q([1545, 598], [1450, 345], [957, 345])} p={A(c.push + .4)} />
    <Cloud cx={N.cdn[0]} cy={N.cdn[1]} s={.85} label="CDN" style={show(c.push)} glow={wGlow} />

    {/* watch path */}
    <Box {...N.play} label="Video Playback Service" style={show(c.hld4)} dim={dimApp} glow={wGlow} />
    <Arrow t={t} c={H([472, 240], [598, 193])} p={A(c.hld4)} />
    <Cyl cx={N.cache[0]} cy={N.cache[1]} h={110} label={"Metadata\nCache"} color={ORANGE} labelColor={INK} size={22} style={show(c.cacheRead)} glow={wGlow} />
    <Arrow t={t} c={L([700, 238], [700, 266])} p={A(c.cacheRead)} />
    <Arrow t={t} c={L([822, 350], [768, 350])} p={A(c.backed)} />
    <Arrow t={t} c={Q([472, 340], [500, 500], [548, 525])} p={A(c.press)} color={BLUE} />
    {!recap && t >= c.press && t < c.flow && <Chip x={470} y={455} text="CDN URLs" bg={BLUE} color={WHITE} size={22} style={pop(t, c.press + .3)} />}
    {streaming && <Arrow t={t} c={Q([548, 548], [330, 560], [215, 345])} p={recap ? 1 : e(t, c.flow, .6)} color="#e50914" w={9} dots={5} dotColor={WHITE} dotR={5} speed={.9} />}
    {!recap && t >= c.never && <g style={pop(t, c.never)}><Chip x={780} y={152} text="no video bytes through our servers" size={22} bg="#fff1f1" color={RED} border={RED} /></g>}

    </g>
    {panel && <g>
      <rect x={1120} y={150} width={640} height={60 + panel[1].length * 56} rx={22} fill={WHITE} stroke="#dde2ec" strokeWidth={2.5} />
      <Txt x={1150} y={190} size={24} color={panel[0].startsWith("UPLOAD") ? OK : BLUE} anchor="start">{panel[0]}</Txt>
      {panel[1].map(([at, s], i) => <g key={s} style={{ opacity: recap ? .35 + .65 * e(t, (t < c.recap2 ? c.recap1 + .4 : c.recap2 + .4) + i * 1.2) : .25 + .75 * e(t, at) }}>
        <circle cx={1166} cy={246 + i * 56} r={16} fill={panel[0].startsWith("UPLOAD") ? GREEN : BLUE} />
        <Txt x={1166} y={247 + i * 56} size={18} color={panel[0].startsWith("UPLOAD") ? INK : WHITE}>{i + 1}</Txt>
        <Txt x={1196} y={247 + i * 56} size={26} weight={600} anchor="start">{s}</Txt>
      </g>)}
    </g>}
  </svg>;
}

function PipeScene({ t, c }: S) {
  const split = e(t, c.chunks, .8), fly = e(t, c.parallel, 1), join = e(t, c.parallel + 4.2, 1);
  const n = 8, w = 1100 / n;
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Txt x={960} y={170} size={30} color={MUTED} weight={600}>{t < c.chunks ? "One machine, one huge file" : "Split → encode in parallel → join"}</Txt>
    {Array.from({ length: n }, (_, i) => {
      const x0 = 260 + i * w + (split - join) * (i - (n - 1) / 2) * 16;
      const y0 = 260 + (fly - join) * 260;
      const x1 = 200 + i * 195 + 20;
      const x = x0 + (x1 - x0) * (fly - join) * (1 - join), y = y0;
      return <g key={i}>
        <rect x={x} y={y} width={w - 6} height={110} rx={8} fill={INK} />
        {[0, 1, 2].map((k) => <g key={k}><rect x={x + 10 + k * 40} y={y + 10} width={24} height={14} rx={3} fill={WHITE} opacity={.65} /><rect x={x + 10 + k * 40} y={y + 86} width={24} height={14} rx={3} fill={WHITE} opacity={.65} /></g>)}
        {split > .5 && <Txt x={x + (w - 6) / 2} y={y + 56} size={22} color={WHITE}>{`chunk ${i + 1}`}</Txt>}
        {fly > .2 && join < .5 && <g style={{ opacity: fly * (1 - join * 2) }}>
          <rect x={x - 5} y={y + 140} width={w + 4} height={90} rx={12} fill={SVC} stroke={SVC_S} strokeWidth={2.5} />
          <Txt x={x + w / 2 - 3} y={y + 172} size={20}>encoder</Txt>
          <rect x={x + 10} y={y + 196} width={w - 26} height={14} rx={7} fill="#c3c8f0" />
          <rect x={x + 10} y={y + 196} width={(w - 26) * clamp((t - c.parallel - .8 - i * .12) / 2.6)} height={14} rx={7} fill={OK} />
        </g>}
      </g>;
    })}
    {t < c.chunks + .4 && <g style={{ opacity: 1 - split }}>
      <Txt x={810} y={225} size={28} color={INK}>2-hour movie</Txt>
      <rect x={1450} y={240} width={300} height={150} rx={18} fill={SVC} stroke={SVC_S} strokeWidth={3} />
      <Txt x={1600} y={285} size={28}>one encoder</Txt>
      <rect x={1480} y={320} width={240} height={20} rx={10} fill="#c3c8f0" />
      <rect x={1480} y={320} width={240 * .08 * e(t, c.pipe1, 6)} height={20} rx={10} fill={RED} />
      <g style={pop(t, c.slow)}><Txt x={1600} y={440} size={30} color={RED}>⏳ far too slow</Txt></g>
    </g>}
    <g style={pop(t, c.netflixChunks)}><Chip x={960} y={480 - (fly - join) * 50} text="Netflix: chunks ≈ 30 s to a couple of minutes" size={26} style={{ opacity: 1 - join }} /></g>
    {join > .3 && <g style={pop(t, c.parallel + 4.6)}><Chip x={960} y={470} text="✓ joined back into one encoded video" size={28} bg="#e6f6ec" color={OK} border={OK} /></g>}
  </svg>;
}

function Ladder({ x, y, bars, label, at, t, color = SVC_S, maxW = 520, h = 62, gap = 18, tag }: { x: number; y: number; bars: number[]; label: string; at: number; t: number; color?: string; maxW?: number; h?: number; gap?: number; tag?: string }) {
  return <g>
    <Txt x={x} y={y - 40} size={30} anchor="start">{label}</Txt>
    {RES.map((r, i) => {
      const k = e(t, at + i * .22, .5);
      const yy = y + (RES.length - 1 - i) * (h + gap);
      return <g key={r} style={{ opacity: k }}>
        <Txt x={x} y={yy + h / 2} size={26} anchor="start" color={MUTED}>{r}</Txt>
        <rect x={x + 100} y={yy} width={maxW * bars[i] * k} height={h} rx={10} fill={color} opacity={.25 + i * .17} />
      </g>;
    })}
    {tag && <Txt x={x + 100} y={y + RES.length * (h + gap) + 20} size={24} weight={600} color={MUTED} anchor="start">{tag}</Txt>}
  </g>;
}
function LadderScene({ t, c }: S) {
  const two = t >= c.pipe4;
  const fade = e(t, c.pipe4, .5);
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    {!two || fade < 1 ? <g style={{ opacity: 1 - fade }}>
      <Ladder x={260} y={250} bars={[.12, .24, .42, .62, 1]} label="Bitrate ladder (more bits ↑ quality)" at={c.low} t={t} />
      <g style={{ opacity: e(t, c.codecs) }}>
        <Txt x={1300} y={210} size={30}>× codecs for different devices</Txt>
        {CODECS.map((cd, i) => <Chip key={cd} x={1300} y={300 + i * 110} text={cd} size={34} style={pop(t, c.codecs + .3 + i * .3)} />)}
      </g>
    </g> : null}
    {two && <g style={{ opacity: fade }}>
      <Txt x={960} y={170} size={32} color={MUTED} weight={600}>Netflix: a ladder per title (per-title encoding)</Txt>
      <Ladder x={170} y={300} bars={[.06, .12, .2, .3, .5]} label="🧸 Simple cartoon" at={c.cartoon} t={t} color={OK} maxW={560} h={56} tag="same quality, far fewer bits" />
      <Ladder x={1010} y={300} bars={[.12, .24, .42, .62, 1]} label="💥 Fast action movie" at={c.cartoon + .6} t={t} color={RED} maxW={560} h={56} tag="needs more bits to look as good" />
      <g style={pop(t, c.saves)}><Chip x={960} y={800} text="Less bandwidth, same quality" size={32} bg={INK} color={WHITE} /></g>
    </g>}
  </svg>;
}

function PackageScene({ t, c }: S) {
  const cut = e(t, c.segments, .8);
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Txt x={960} y={170} size={30} color={MUTED} weight={600}>Package for streaming</Txt>
    {Array.from({ length: 12 }, (_, i) => <g key={i} style={pop(t, c.segments + i * .07, .3)}>
      <rect x={180 + i * (82 + cut * 14)} y={270} width={82} height={100} rx={10} fill={[BLUE, SVC_S, OK][i % 3]} opacity={.85} />
      <Txt x={180 + i * (82 + cut * 14) + 41} y={320} size={18} color={WHITE}>{`seg ${i + 1}`}</Txt>
    </g>)}
    <g style={pop(t, c.segments + 1.4)}><Chip x={420} y={430} text="small segments, a few seconds each" size={24} /><Chip x={1060} y={430} text="🔒 protected with DRM" size={24} /></g>
    <g style={pop(t, c.manifestFile)}>
      <rect x={300} y={500} width={560} height={300} rx={18} fill={WHITE} stroke="#cfd5e3" strokeWidth={3} />
      <Txt x={330} y={545} size={28} anchor="start">📄 manifest</Txt>
      {["480p → seg 1, seg 2, …", "720p → seg 1, seg 2, …", "1080p → seg 1, seg 2, …", "4K → seg 1, seg 2, …"].map((s, i) =>
        <Txt key={s} x={330} y={605 + i * 50} size={26} weight={600} color={MUTED} anchor="start" font="SG">{s}</Txt>)}
    </g>
    <Arrow t={t} c={H([870, 600], [1200, 560])} p={e(t, c.stored)} w={4} dots={2} />
    <Arrow t={t} c={H([870, 720], [1200, 760])} p={e(t, c.stored + .4)} w={4} />
    <Cyl cx={1330} cy={560} w={170} h={140} label={"Object\nStorage"} style={pop(t, c.stored)} />
    <Cyl cx={1330} cy={770} w={170} h={110} label={"Metadata DB"} size={22} style={pop(t, c.stored + .4)} />
    <g style={pop(t, c.stored + 1)}><Chip x={1610} y={770} text="status: ready ✓" size={26} bg="#e6f6ec" color={OK} border={OK} /></g>
  </svg>;
}

/* ---------- adaptive bitrate ---------- */
function netAt(c: C, t: number) {
  const drop = e(t, c.slowNet - .2, .6), back = e(t, c.soft + 1.6, .8);
  return 1 - .78 * drop * (1 - back);
}
const QUAL = (n: number) => n > .7 ? "1080p" : n > .45 ? "720p" : "480p";
function AbrScene({ t, c }: S) {
  const start = c.reads + .8, segLen = .75;
  const count = Math.max(0, Math.floor((t - start) / segLen) + 1);
  const qual = (i: number) => netAt(c, start + i * segLen - .6);
  const curQ = count > 0 ? qual(count - 1) : 1;
  const blur = curQ > .7 ? 0 : curQ > .45 ? 2.5 : 6;
  const graph = Array.from({ length: 60 }, (_, i) => { const tt = t - 6 + i * .1; return [1180 + i * 10, 520 - 150 * (t < c.abr2 ? 1 : netAt(c, tt))] as P; });
  const buffer = .55 + .25 * Math.sin(t * .7) * .3;
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <defs>
      <filter id="nxblur"><feGaussianBlur stdDeviation={blur} /></filter>
      <linearGradient id="nxsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffb36b" /><stop offset="1" stopColor="#ffdca8" /></linearGradient>
    </defs>
    <g style={pop(t, c.abr1)}>
      <rect x={130} y={160} width={940} height={560} rx={22} fill={INK} />
      <g filter="url(#nxblur)">
        <rect x={150} y={180} width={900} height={470} fill="url(#nxsky)" />
        <circle cx={820} cy={330} r={60} fill="#fff3c4" />
        <path d="M150 650 L350 420 L520 560 L700 380 L900 590 L1050 470 L1050 650 Z" fill="#5b4b8a" />
        <path d="M150 650 L300 560 L480 620 L640 540 L860 640 L1050 580 L1050 650 Z" fill="#3a3166" />
      </g>
      <rect x={150} y={670} width={900} height={12} rx={6} fill="#3a4256" />
      <rect x={150} y={670} width={900 * clamp((t - c.abr1) / 40)} height={12} rx={6} fill="#e50914" />
      <rect x={150 + 900 * clamp((t - c.abr1) / 40)} y={670} width={900 * .12} height={12} rx={6} fill="#9aa3b5" />
      <Chip x={960} y={215} text={QUAL(curQ)} size={26} bg={curQ > .7 ? OK : curQ > .45 ? ORANGE : RED} color={WHITE} />
      <Txt x={600} y={705} size={20} color="#9aa3b5" weight={600}>buffer</Txt>
    </g>
    <g style={{ opacity: e(t, c.abrName) }}><Txt x={600} y={120} size={34}>Adaptive Bitrate Streaming (ABR)</Txt></g>
    <g style={{ opacity: e(t, c.reads) }}>
      <Chip x={290} y={790} text="📄 manifest read" size={24} />
      {Array.from({ length: Math.min(count, 14) }, (_, k) => {
        const i = Math.max(0, count - 14) + k, q = qual(i);
        return <g key={i}><rect x={440 + k * 62} y={765} width={54} height={50} rx={8} fill={q > .7 ? OK : q > .45 ? ORANGE : RED} />
          <Txt x={467 + k * 62} y={791} size={14} color={WHITE}>{QUAL(q).replace("p", "")}</Txt></g>;
      })}
    </g>
    <g style={{ opacity: e(t, c.checks) }}>
      <rect x={1160} y={330} width={640} height={230} rx={18} fill={WHITE} stroke="#dde2ec" strokeWidth={2.5} />
      <Txt x={1185} y={360} size={24} anchor="start" color={MUTED}>① network speed</Txt>
      <path d={graph.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1] + 20}`).join(" ")} fill="none" stroke={BLUE} strokeWidth={5} />
      <rect x={1160} y={590} width={640} height={120} rx={18} fill={WHITE} stroke="#dde2ec" strokeWidth={2.5} />
      <Txt x={1185} y={622} size={24} anchor="start" color={MUTED}>② video already buffered</Txt>
      <rect x={1185} y={650} width={590} height={30} rx={15} fill="#e8ebf3" />
      <rect x={1185} y={650} width={590 * buffer} height={30} rx={15} fill={OK} />
    </g>
    {t >= c.slowNet && t < c.soft + 3 && <g style={pop(t, c.slowNet)}><Chip x={1480} y={290} text="network slowed → lower quality, no pause" size={24} bg="#fff1f1" color={RED} border={RED} /></g>}
    {t >= c.fastNet && t < c.slowNet && <g style={pop(t, c.fastNet)}><Chip x={1480} y={290} text="fast network → higher quality" size={24} bg="#e6f6ec" color={OK} border={OK} /></g>}
    {t >= c.soft + 2.4 && <g style={pop(t, c.soft + 2.4)}><Chip x={1480} y={290} text="✓ kept playing, never buffered" size={24} bg="#e6f6ec" color={OK} border={OK} /></g>}
  </svg>;
}

/* ---------- Open Connect ---------- */
function OcScene({ t, c }: S) {
  const map = e(t, c.cdn2, .6);
  const isps: P[] = [[480, 640], [960, 640], [1440, 640]];
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <g style={{ opacity: 1 - map }}>
      <Cloud cx={960} cy={390} s={1.9} label="Open Connect" size={44} style={pop(t, c.cdn1)} />
      <Txt x={960} y={600} size={32} color={MUTED} weight={600}>Netflix's own CDN</Txt>
      <g style={pop(t, c.hundred)}><Chip x={960} y={700} text="delivers 100% of Netflix video traffic · Netflix" size={30} bg={INK} color={WHITE} /></g>
    </g>
    <g style={{ opacity: map }}>
      <g style={pop(t, c.cdn2 + .2)}>
        <Txt x={960} y={150} size={30}>Open Connect Appliances (OCAs)</Txt>
      </g>
      <g style={pop(t, c.ixp)}>
        <rect x={760} y={210} width={400} height={170} rx={22} fill="#eef2fb" stroke="#c9d3ea" strokeWidth={3} />
        <Txt x={960} y={245} size={26}>Internet exchange point</Txt>
        <Oca x={790} y={290} w={160} /><Oca x={970} y={290} w={160} />
      </g>
      {isps.map(([x, y], i) => <g key={i} style={pop(t, c.ixp + .9 + i * .3)}>
        <Arrow t={t} c={V([960, 382], [x, y - 92])} p={e(t, c.ixp + 1 + i * .3)} color="#c9d3ea" w={3} head={false} />
        <rect x={x - 190} y={y - 90} width={380} height={170} rx={22} fill={WHITE} stroke={INK} strokeWidth={3} />
        <Txt x={x - 170} y={y - 60} size={24} anchor="start">{`Internet provider ${"ABC"[i]}`}</Txt>
        <Oca x={x - 165} y={y - 25} w={170} label="OCA" />
        <Txt x={x + 105} y={y + 5} size={22} color={MUTED} weight={600}>inside</Txt>
        {[0, 1, 2, 3].map((k) => <g key={k}><polygon points={`${x - 150 + k * 100},${y + 150} ${x - 120 + k * 100},${y + 124} ${x - 90 + k * 100},${y + 150}`} fill={INK} /><rect x={x - 144 + k * 100} y={y + 150} width={48} height={34} fill={INK} /></g>)}
        <Arrow t={t} c={L([x, y + 82], [x, y + 118])} p={e(t, c.ixp + 1.5)} color={ORANGE} w={3} head={false} />
      </g>)}
      <g style={pop(t, c.free)}><Chip x={1610} y={300} text="free for qualifying providers" size={26} bg="#e6f6ec" color={OK} border={OK} /></g>
    </g>
  </svg>;
}

function FillScene({ t, c }: S) {
  const night = e(t, c.night, .6);
  const loop = (t - c.normal) % 4;
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <g style={pop(t, c.normal)}>
      <Panel x={110} y={150} w={820} h={700} title="TYPICAL CDN · cache on demand" />
      <Screen x={230} y={470} s={1} />
      <Oca x={440} y={440} w={170} label="edge" state={loop > .6 && loop < 2.4 ? "bad" : "on"} />
      <rect x={720} y={420} width={150} height={110} rx={14} fill={SVC} stroke={SVC_S} strokeWidth={3} /><Txt x={795} y={475} size={24}>origin</Txt>
      <Arrow t={t} c={H([290, 470], [438, 470])} p={e(t, c.normal + .3)} />
      <Arrow t={t} c={H([612, 470], [718, 470])} p={loop > 1 ? 1 : 0} color={RED} dash />
      <Txt x={520} y={600} size={26} color={RED}>{loop > .6 && loop < 2.4 ? "miss → fetch from origin" : ""}</Txt>
      <Txt x={520} y={700} size={26} weight={600} color={MUTED}>the first viewer waits,</Txt>
      <Txt x={520} y={740} size={26} weight={600} color={MUTED}>and it fills at peak time</Txt>
    </g>
    <g style={pop(t, c.advance)}>
      <rect x={990} y={150} width={820} height={700} rx={26} fill="#2a3350" />
      <Txt x={1022} y={192} size={24} color="#ffd36b" anchor="start">OPEN CONNECT · fill in advance</Txt>
      <Moon x={1710} y={230} style={{ opacity: night }} />
      <rect x={1040} y={270} width={300} height={260} rx={16} fill="#38426a" />
      <Txt x={1190} y={300} size={22} color="#c9d3ea">predicted popular</Txt>
      {["Title A", "Title B", "Title C", "Title D"].map((s, i) => <g key={s} style={pop(t, c.advance + .5 + i * .25)}><rect x={1060} y={330 + i * 48} width={260} height={38} rx={8} fill="#4b5784" /><Txt x={1190} y={349 + i * 48} size={22} color={WHITE}>{s}</Txt></g>)}
      {[0, 1, 2].map((i) => <g key={i}>
        <Oca x={1560} y={330 + i * 110} w={190} label="OCA" />
        {night > 0 && Array.from({ length: 3 }, (_, k) => { const f = ((t - c.night) * .6 + k / 3 + i * .2) % 1; const q = bz(H([1345, 420], [1556, 360 + i * 110]), f); return <text key={k} x={q[0] - 14} y={q[1] + 10} fontSize={28} opacity={night}>🎞️</text>; })}
      </g>)}
      <g style={{ opacity: night }}><Txt x={1400} y={720} size={28} color={WHITE}>copied off-peak, at night</Txt><Txt x={1400} y={765} size={24} weight={600} color="#c9d3ea">ready before anyone presses play</Txt></g>
    </g>
  </svg>;
}

function PlayScene({ t, c }: S) {
  const urls = c.rank + 2.2;
  const streaming = t >= c.stream;
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <g style={pop(t, c.play1)}>
      <rect x={560} y={140} width={820} height={330} rx={30} fill="#eef2fb" stroke="#c9d3ea" strokeWidth={3} />
      <Txt x={600} y={180} size={26} anchor="start" color={SVC_S}>AWS · control plane</Txt>
      <Box x={600} y={220} w={240} h={110} label={"Playback\nservice"} size={26} glow={t >= c.licence && t < c.steer ? .8 : 0} />
      <Box x={860} y={220} w={240} h={110} label={"Steering\nservice"} size={26} glow={t >= c.steer && t < c.stream ? .8 : 0} />
      <Box x={1120} y={220} w={230} h={110} label={"Cache\ncontrol"} size={26} glow={t >= c.report && t < c.play2 ? .8 : 0} />
    </g>
    <g style={pop(t, c.play1 + .3)}>
      <Screen x={250} y={640} s={1.5} on={streaming ? 1 : .4} />
      <Txt x={250} y={760} size={28} weight={600} color={MUTED}>Your device</Txt>
    </g>
    <g style={pop(t, c.report - .3)}>
      <rect x={1320} y={560} width={480} height={300} rx={26} fill="none" stroke={MUTED} strokeDasharray="10 9" strokeWidth={2.5} />
      <Txt x={1560} y={540} size={24} weight={600} color={MUTED}>near you · inside your provider</Txt>
      {[0, 1, 2].map((i) => <Oca key={i} x={1400 + (i % 2) * 40} y={590 + i * 88} w={300} label={`OCA ${i + 1}`} rank={t >= c.rank + i * .4 ? i + 1 : undefined} state={t >= c.rank && i === 0 ? "best" : "on"} />)}
    </g>
    {[0, 1, 2].map((i) => <Arrow key={i} t={t} c={Q([1400 + (i % 2) * 40, 620 + i * 88], [1300, 450], [1235, 334])} p={e(t, c.report + i * .2)} color={MUTED} w={2.5} dash dots={t < c.play2 ? 1 : 0} dotColor={OK} dotR={6} />)}
    <g style={{ opacity: e(t, c.report + .6) * (t < c.play2 + 1 ? 1 : .3) * (1 - e(t, c.after - .3, .3)) }}><Chip x={1560} y={495} text="health · routes · files on disk" size={22} /></g>
    <Arrow t={t} c={Q([330, 600], [420, 300], [598, 275])} p={e(t, c.licence)} color={BLUE} w={4} />
    <g style={pop(t, c.licence + .6)}><Chip x={380} y={360} text="✓ allowed in your region" size={22} bg="#e6f6ec" color={OK} border={OK} /></g>
    <g style={pop(t, c.pick)}><Chip x={720} y={520} text="files for this device + network" size={22} /></g>
    <Arrow t={t} c={L([842, 275], [858, 275])} p={e(t, c.steer)} w={4} />
    <Arrow t={t} c={L([1118, 300], [1102, 300])} p={e(t, c.steer + .3)} w={4} color={MUTED} />
    <g style={pop(t, c.rank)}><Chip x={980} y={420} text="availability · health · network distance" size={22} bg={INK} color={WHITE} /></g>
    <Arrow t={t} c={Q([600, 300], [470, 480], [340, 600])} p={e(t, urls)} color={ORANGE} w={4} dash />
    <g style={pop(t, urls + .3)}><Chip x={420} y={500} text="OCA addresses" size={22} bg="#fff1d4" color={INK} border={ORANGE} /></g>
    {streaming && <Arrow t={t} c={Q([1398, 620], [900, 760], [345, 650])} p={e(t, c.stream, .7)} color="#e50914" w={10} dots={6} dotColor={WHITE} dotR={5} speed={.9} />}
    <g style={pop(t, c.before)}><Chip x={970} y={100} text="BEFORE you hit play → AWS" size={30} bg={BLUE} color={WHITE} /></g>
    <g style={pop(t, c.after)}><Chip x={1560} y={495} text="AFTER you hit play → Open Connect" size={30} bg={ORANGE} color={INK} /></g>
  </svg>;
}

/* ---------- data ---------- */
function DataScene({ t, c }: S) {
  const ring = (i: number): P => [1420 + Math.cos(i / 6 * Math.PI * 2) * 95, 330 + Math.sin(i / 6 * Math.PI * 2) * 95];
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={90} y={140} w={840} h={390} title="METADATA · read-heavy" style={pop(t, c.data1)}>
      <Cyl cx={690} cy={350} w={150} h={140} label={"Metadata\nDB"} size={22} />
      <Cyl cx={460} cy={350} w={130} h={120} label="Cache" color={ORANGE} labelColor={INK} />
      {Array.from({ length: 6 }, (_, i) => <Arrow key={i} t={t} c={H([170, 250 + i * 40], [390, 330 + (i - 2.5) * 12])} p={e(t, c.meta + i * .1)} w={2.5} color={BLUE} dots={1} dotR={5} head={false} />)}
      <Arrow t={t} c={L([768, 470], [700, 434])} p={e(t, c.meta + .8)} w={2.5} color={MUTED} />
      <Txt x={260} y={490} size={24} weight={600} color={BLUE}>many reads</Txt><Txt x={820} y={490} size={24} weight={600} color={MUTED}>few writes</Txt>
    </Panel>
    <Panel x={990} y={140} w={840} h={390} title="VIEWING HISTORY · write-heavy" style={pop(t, c.history)}>
      {Array.from({ length: 4 }, (_, i) => <Screen key={i} x={1080} y={230 + i * 78} s={.6} on={1} />)}
      {Array.from({ length: 4 }, (_, i) => <Arrow key={i} t={t} c={H([1120, 230 + i * 78], [t >= c.evcache ? 1170 : 1310, 330])} p={e(t, c.history + .4)} w={2.5} color={OK} dots={3} dotR={5} speed={1.1} head={false} />)}
      <g style={pop(t, c.cassandra)}>
        <circle cx={1420} cy={330} r={95} fill="none" stroke="#c9d3ea" strokeWidth={4} />
        {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={ring(i)[0]} cy={ring(i)[1]} r={24} fill={BLUE} />)}
        <Txt x={1420} y={330} size={22}>Cassandra</Txt>
        <Txt x={1420} y={460} size={20} weight={600} color={MUTED}>wide-column, built for writes</Txt>
      </g>
      <g style={pop(t, c.evcache)}><rect x={1170} y={290} width={110} height={80} rx={12} fill={ORANGE} /><Txt x={1225} y={330} size={20}>EVCache</Txt></g>
      <g style={pop(t, c.ratio)}><Chip x={1680} y={250} text="writes : reads ≈ 9 : 1" size={24} bg={INK} color={WHITE} /><Txt x={1680} y={292} size={18} weight={600} color={MUTED}>Netflix TechBlog</Txt></g>
    </Panel>
    <Panel x={90} y={560} w={840} h={300} title="SEARCH" style={pop(t, c.search)}>
      <rect x={140} y={650} width={420} height={70} rx={35} fill="#f1f3f8" stroke="#d6dbe7" strokeWidth={2} /><Txt x={170} y={686} size={26} anchor="start" color={MUTED}>🔎 thriller in space…</Txt>
      <Arrow t={t} c={H([565, 686], [640, 686])} p={e(t, c.search + .4)} w={3} />
      <Box x={645} y={640} w={240} h={95} label={"Search\nindex"} size={24} />
    </Panel>
    <Panel x={990} y={560} w={840} h={300} title="RECOMMENDATIONS · computed offline" style={pop(t, c.recs)}>
      <Moon x={1080} y={690} s={.8} />
      <Txt x={1080} y={760} size={20} weight={600} color={MUTED}>nightly job</Txt>
      <Arrow t={t} c={H([1135, 690], [1230, 690])} p={e(t, c.recs + .4)} w={3} />
      <rect x={1235} y={630} width={260} height={130} rx={14} fill={SVC} stroke={SVC_S} strokeWidth={3} />
      <Txt x={1365} y={660} size={20}>stored per user</Txt>
      {[0, 1].map((r) => <g key={r}>{[0, 1, 2, 3].map((k) => <rect key={k} x={1255 + k * 58} y={685 + r * 34} width={50} height={26} rx={5} fill={[RED, BLUE, OK, ORANGE][(k + r) % 4]} opacity={.8} />)}</g>)}
      <Arrow t={t} c={H([1500, 695], [1580, 695])} p={e(t, c.homeRead)} w={3} />
      <g style={pop(t, c.homeRead)}><rect x={1585} y={630} width={210} height={130} rx={14} fill={INK} /><Txt x={1690} y={665} size={20} color={WHITE}>Home page</Txt>
        {[0, 1].map((r) => <g key={r}>{[0, 1, 2].map((k) => <rect key={k} x={1600 + k * 62} y={688 + r * 32} width={54} height={24} rx={4} fill={[RED, BLUE, OK][(k + r) % 3]} />)}</g>)}</g>
    </Panel>
  </svg>;
}

/* ---------- scale ---------- */
function ScaleScene({ t, c }: S) {
  const inst = 1 + Math.floor(3 * e(t, c.more, 1.2));
  const aDown = t >= c.region + .8;
  const ocaBad = t >= c.switch;
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={90} y={140} w={860} h={360} title="STATELESS SERVICES → add more" style={pop(t, c.scale1)}>
      <Box x={140} y={260} w={150} h={170} label={"Load\nBalancer"} fill={WHITE} stroke={INK} size={24} />
      {Array.from({ length: 4 }, (_, i) => <g key={i} style={{ opacity: i < inst ? 1 : 0 }}>
        <Arrow t={t} c={H([292, 345], [538, 220 + i * 66])} p={i < inst ? 1 : 0} w={2.5} color={MUTED} head={false} dots={1} dotR={5} />
        <Box x={540} y={190 + i * 66} w={340} h={56} label="Playback service" size={22} rx={12} />
      </g>)}
    </Panel>
    <Panel x={990} y={140} w={840} h={360} title="QUEUE ABSORBS UPLOAD SPIKES" style={pop(t, c.spike - .5)}>
      {Array.from({ length: 10 }, (_, i) => { const f = clamp((t - c.spike - i * .12) / 1.2); return <rect key={i} x={1040 + f * 220} y={300 + (i % 4) * 22 - 30} width={30} height={18} rx={4} fill={SVC_S} opacity={f < 1 ? 1 : 0} />; })}
      <Queue x={1270} y={290} w={330} h={76} fill={Math.max(0, 8 - Math.max(0, (t - c.spike - 1.4) * 1.5))} label="jobs wait safely" />
      <Box x={1640} y={290} w={150} h={76} label="encoders" size={22} />
    </Panel>
    <Panel x={90} y={530} w={860} h={330} title="MULTI-REGION" style={pop(t, c.region)}>
      {[0, 1].map((r) => { const bad = r === 0 && aDown; return <g key={r}>
        <rect x={300 + r * 330} y={610} width={280} height={190} rx={18} fill={bad ? "#ffe3e3" : "#eef2fb"} stroke={bad ? RED : "#c9d3ea"} strokeWidth={3} />
        <Txt x={440 + r * 330} y={642} size={24} color={bad ? RED : INK}>{`Region ${"AB"[r]}${bad ? " ✗" : ""}`}</Txt>
        {[0, 1, 2].map((k) => <rect key={k} x={325 + r * 330} y={668 + k * 40} width={230} height={28} rx={8} fill={bad ? "#f3b0b0" : SVC} />)}
      </g>; })}
      <Screen x={175} y={705} s={.75} on={1} />
      <Arrow t={t} c={aDown ? Q([222, 720], [470, 900], [628, 720]) : H([222, 705], [298, 705])} p={1} color={BLUE} w={4} dots={2} />
    </Panel>
    <Panel x={990} y={530} w={840} h={330} title="PLAYER HAS BACKUP SERVERS" style={pop(t, c.oca2)}>
      <Screen x={1100} y={700} s={1.1} on={1} />
      <Oca x={1480} y={610} w={240} label="OCA 1" state={ocaBad ? "bad" : "best"} />
      <Oca x={1480} y={740} w={240} label="OCA 2" state={ocaBad ? "best" : "on"} />
      <Arrow t={t} c={H([1478, ocaBad ? 771 : 641], [1160, 700])} p={1} color="#e50914" w={6} dots={3} dotColor={WHITE} dotR={4} speed={.9} />
    </Panel>
  </svg>;
}

function EndScene({ t, c }: S) {
  return <div className="nx-end" style={{ opacity: e(t, c.cta, .5) }}>
    <img src="/brand/avatar.png" alt="sudoengineer channel avatar" />
    <strong>@sudoengineer</strong><span>System design, explained step by step</span>
    <button style={{ transform: `scale(${t > c.subscribe + .2 && t < c.subscribe + .5 ? .94 : 1})` }}>Subscribe</button>
  </div>;
}

const SCENE: Record<string, (p: S) => ReactNode> = {
  title: TitleScene, roadmap: RoadmapScene, req: ReqScene, readheavy: ReadHeavyScene, numbers: NumbersScene, edge: EdgeScene,
  versions: VersionsScene, api: ApiScene, hld: (p) => <HldScene {...p} recap={p.t >= p.c.recap1} />, pipe: PipeScene, ladder: LadderScene,
  package: PackageScene, abr: AbrScene, oc: OcScene, fill: FillScene, play: PlayScene, data: DataScene, scale: ScaleScene, end: EndScene,
};

export function NetflixFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => netflixCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const segs = timeline.reel.beats[index].captionSegments;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : (() => { const p = local / timed.durationFrames / .9; const total = segs.reduce((s, x) => s + x.caption.length + 1, 0); let acc = 0; for (const x of segs) { acc += (x.caption.length + 1) / total; if (p < acc) return x.caption; } return segs.at(-1)!.caption; })());
  const sc = sceneAt(c, t);
  const fadeIn = sc.index === 0 ? 1 : inOut(clamp((t - sc.from) / .5));
  const SceneC = SCENE[sc.name];
  const beat = BEATS[beatIndexAt(c, t)];
  const step = [...STEPS].reverse().find(([id]) => t >= c[id]);
  const card = CHAPTERS.find(([id]) => t >= c[id] && t < c[id] + CARD);
  const ending = t >= c.cta;

  return <article id="reel-frame" className="lf nx">
    <div className="nx-grid" />
    <div className="nx-stage" style={{ opacity: fadeIn }} key={sc.name + sc.index}>{SceneC({ t, c })}</div>

    {!ending && beat !== "open1" && <div className="nx-top">
      <span className="nx-brand">DESIGN NETFLIX</span>
      <div className="nx-steps">{STEPS.map(([id, label]) => <b key={id} className={step?.[0] === id ? "on" : t >= c[id] ? "done" : ""}>{label}</b>)}</div>
    </div>}

    {card && <div className="nx-chapter" style={{ opacity: Math.min(e(t, c[card[0]], .25), 1 - e(t, c[card[0]] + CARD - .3, .3)) }}>
      <small>{card[1]}</small><strong>{card[2]}</strong><i />
    </div>}

    <div className={`lf-caption ${caption ? "" : "gap"}`}>{caption}</div>
    <div className="lf-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="lf-watermark nx-wm">STORYBOARD · NO VOICE</div>}
    {guides && <div className="safe-guide"><span>SAFE AREA</span></div>}
  </article>;
}
