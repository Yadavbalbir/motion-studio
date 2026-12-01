import { useMemo, type CSSProperties, type ReactNode } from "react";
import { clamp, inOut } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import {
  Arrow, BLUE, Box, CARD, Chip, Code, Cyl, GREEN, H, INK, L, MUTED, OK, ORANGE, Panel, Q, Queue, RED, SVC, SVC_S, Txt, V, WHITE, e, pop, type P,
} from "./NetflixFrame";
import { BEATS, CHAPTERS, STEPS, beatIndexAt, sceneAt, uberDesignCues, type UberCues } from "./uberDesignModel";
import "./netflix.css";
import "./uberDesign.css";

type C = UberCues;
type S = { t: number; c: C };
const UB = "#000000", UBLUE = "#276ef1", UGREEN = "#06c167";
const OWN = ["#2bb3a3", "#f0a23c", "#8b7cf6", "#4f9dff"];

/* ---------- Uber-specific shapes ---------- */
/** Uber-style wordmark tile (text, not an image file). */
function UberMark({ x, y, s = 1, style }: { x: number; y: number; s?: number; style?: CSSProperties }) {
  return <g style={style}>
    <rect x={x - 110 * s} y={y - 110 * s} width={220 * s} height={220 * s} rx={50 * s} fill={UB} />
    <text x={x} y={y + 4 * s} fontSize={84 * s} fontWeight={600} fill={WHITE} textAnchor="middle" dominantBaseline="middle" fontFamily="Inter, sans-serif" letterSpacing={-2 * s}>Uber</text>
  </g>;
}
function Phone({ x, y, s = 1, style, children, color = INK }: { x: number; y: number; s?: number; style?: CSSProperties; children?: ReactNode; color?: string }) {
  return <g style={style}>
    <rect x={x - 42 * s} y={y - 74 * s} width={84 * s} height={148 * s} rx={16 * s} fill={color} />
    <rect x={x - 35 * s} y={y - 62 * s} width={70 * s} height={118 * s} rx={8 * s} fill="#eef2f8" />
    {children}
  </g>;
}
function Car({ x, y, s = 1, color = INK, style }: { x: number; y: number; s?: number; color?: string; style?: CSSProperties }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`} style={style}>
    <rect x={-22} y={-12} width={44} height={24} rx={9} fill={color} />
    <rect x={-10} y={-8} width={18} height={16} rx={4} fill={WHITE} opacity={.55} />
  </g>;
}
function Pin({ x, y, s = 1, color = UB, style }: { x: number; y: number; s?: number; color?: string; style?: CSSProperties }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`} style={style}>
    <path d="M0 0 C -26 -34, -28 -74, 0 -76 C 28 -74, 26 -34, 0 0Z" fill={color} />
    <circle cx={0} cy={-48} r={11} fill={WHITE} />
  </g>;
}
const hexPts = (x: number, y: number, r: number) => Array.from({ length: 6 }, (_, k) => {
  const a = Math.PI / 180 * (60 * k - 30); return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");
interface Cell { x: number; y: number; q: number; r: number; i: number }
function grid(x0: number, y0: number, cols: number, rows: number, R: number): Cell[] {
  const W = Math.sqrt(3) * R, out: Cell[] = [];
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) out.push({ x: x0 + q * W + (r % 2) * W / 2, y: y0 + r * 1.5 * R, q, r, i: out.length });
  return out;
}
const owner = (cell: Cell, cols: number, rows: number) => (cell.q < cols / 2 ? 0 : 1) + (cell.r < rows / 2 ? 0 : 2);
const Hex = ({ cell, R, fill = "#ffffff", stroke = "#c9d1e3", sw = 2.5, op = 1, fo = 1 }: { cell: Cell; R: number; fill?: string; stroke?: string; sw?: number; op?: number; fo?: number }) =>
  <polygon points={hexPts(cell.x, cell.y, R - 2)} fill={fill} fillOpacity={fo} stroke={stroke} strokeWidth={sw} opacity={op} />;

/* =================================================================================== */
function TitleScene({ t, c }: S) {
  const k = e(t, c.open1 + .1, .7);
  return <>
    <svg className="nx-svg" viewBox="0 0 1920 1080"><UberMark x={960} y={290} s={1} style={pop(t, c.open1, .6)} /></svg>
    <div className="nx-title" style={{ opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
      <strong>Design Uber</strong>
      <span style={{ opacity: e(t, c["open1.1"]) }}>The system design interview question, step by step</span>
    </div>
  </>;
}

const ROAD = ["Requirements", "Estimate", "APIs", "High-level design", "Deep dives"];
function RoadmapScene({ t, c }: S) {
  const at = [c["open2.0"], c["open2.0"] + .9, c["open2.0"] + 2, c["open2.1"], c["open2.1"] + 1.4];
  return <div className="nx-road">
    <h2 style={{ opacity: e(t, c.open2) }}>How we'll answer it</h2>
    <div className="nx-road-row">{ROAD.map((s, i) => <div key={s} className="nx-road-step" style={{ opacity: e(t, at[i]), transform: `translateY(${(1 - e(t, at[i])) * 26}px)` }}>
      <b>{i + 1}</b><span>{s}</span>{i < ROAD.length - 1 && <i>→</i>}
    </div>)}</div>
    <div className="ub-deep">{["📍 Nearby drivers", "🤝 Matching", "🛰️ Live tracking", "📈 Surge pricing"].map((s, i) =>
      <span key={s} style={{ opacity: e(t, c["open2.2"] + i * .55) }}>{s}</span>)}</div>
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
      <Card t={t} at={c["req1.0"] + .6} icon="📍" title="Pickup and drop" sub="see price and ETA" />
      <Card t={t} at={c["req1.1"]} icon="🚕" title="Request a ride" sub="match a nearby driver" />
      <Card t={t} at={c["req1.2"]} icon="🛰️" title="Live location" sub="rider and driver see each other" />
      <Card t={t} at={c["req1.3"]} icon="💳" title="Pay when the trip ends" />
      <div className="nx-scope" style={{ opacity: e(t, c.req2) }}>Out of scope: <s>Food delivery</s> <s>Driver signup</s> <s>Ratings</s></div>
    </section>
    <section style={{ opacity: e(t, c.req3) }}>
      <h3>NON-FUNCTIONAL <span>how well</span></h3>
      <Card t={t} at={c["req3.0"] + .5} icon="⚡" title="Fast matching" sub="within seconds" tone="nf" />
      <Card t={t} at={c["req3.1"]} icon="🔒" title="No double booking" sub="one driver, one ride" tone="nf" />
      <Card t={t} at={c["req3.2"]} icon="✅" title="Highly available" sub="people are waiting on the street" tone="nf" />
      <Card t={t} at={c["req3.3"]} icon="🌍" title="Millions of rides a day" tone="nf" />
    </section>
  </div>;
}

function InsightScene({ t, c }: S) {
  const cars: P[] = Array.from({ length: 14 }, (_, i) => [200 + (i % 7) * 95, 300 + Math.floor(i / 7) * 150 + (i % 2) * 30]);
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <g style={pop(t, c["req4.1"])}>
      {cars.map(([x, y], i) => <g key={i}>
        <Car x={x} y={y} s={1.2} />
        <Arrow t={t} c={L([x, y + 22], [520 + (x - 520) * .55, 636])} p={e(t, c["req4.1"] + .2 + i * .04, .6)} w={2} color={MUTED} head={false} dots={1} dotR={5} speed={1.3} />
      </g>)}
      <rect x={160} y={640} width={720} height={110} rx={22} fill={INK} />
      <Txt x={520} y={695} size={34} color={WHITE}>Location writes, nonstop</Txt>
      <Chip x={520} y={800} text="WRITE-HEAVY" size={30} bg={RED} color={WHITE} />
    </g>
    <g style={pop(t, c["req4.2"])}>
      <circle cx={1420} cy={470} r={210} fill="#eef3ff" stroke={UBLUE} strokeWidth={4} strokeDasharray="14 10" />
      <Pin x={1420} y={500} s={1.3} />
      {[[-140, -60], [120, -110], [90, 120], [-110, 130]].map(([dx, dy], i) => <Car key={i} x={1420 + dx} y={470 + dy} s={1.1} color={i === 2 ? UGREEN : INK} />)}
      <Txt x={1420} y={740} size={34}>Main read: drivers near this point?</Txt>
    </g>
  </svg>;
}

function NumbersScene({ t, c }: S) {
  const k = (at: number) => ({ opacity: e(t, at), transform: `translateY(${(1 - e(t, at)) * 24}px)` });
  return <div className="nx-num ub-num">
    <div className="nx-eq" style={{ marginTop: 0 }}>
      <div className="nx-stat sm" style={k(c["est1.1"])}><b>4.1B</b><span>trips in Q3 2026</span><cite>Uber Q3 2026 results</cite></div>
      <i style={{ opacity: e(t, c["est1.2"]) }}>→</i>
      <div className="nx-stat sm" style={k(c["est1.2"])}><b>~44M</b><span>trips a day</span></div>
      <i style={{ opacity: e(t, c["est1.2"] + 1.2) }}>≈</i>
      <div className="nx-stat sm" style={k(c["est1.2"] + 1.2)}><b>~500/s</b><span>on average</span></div>
    </div>
    <div className="nx-eq">
      <div className="nx-stat sm" style={k(c["est2.1"])}><b>2M</b><span>drivers online at peak</span><cite className="assume">assumption</cite></div>
      <i style={{ opacity: e(t, c["est2.2"]) }}>÷</i>
      <div className="nx-stat sm" style={k(c["est2.2"])}><b>4 s</b><span>between updates</span><cite>Uber, 2015 talk</cite></div>
      <i style={{ opacity: e(t, c["est2.3"]) }}>=</i>
      <div className="nx-stat sm hot" style={k(c["est2.3"])}><b>500K/s</b><span>location writes</span></div>
    </div>
    <div className="ub-mem" style={{ opacity: e(t, c.est3) }}>
      <span style={k(c["est3.0"])}><code>{"{ driverId, lat, lng, time }"}</code> tiny</span>
      <span style={k(c["est3.1"])}>latest only → <b>in memory</b></span>
      <span style={k(c["est3.2"])}>Uber geo index: designed for <b>1M writes/s</b></span>
    </div>
  </div>;
}

const STATUS = ["searching", "driver on the way", "in trip"];
function ApiScene({ t, c }: S) {
  const st = Math.floor(Math.max(0, t - c["api1.2"] - .8) / 1.1) % 3;
  const tick = (t * .9) % 1;
  return <div className="nx-api">
    <section>
      <h3 style={{ opacity: e(t, c["api1.1"]) }}>🙋 RIDER</h3>
      <Code k={e(t, c["api1.1"])} method="POST" path="/v1/rides"><pre>{`{ pickup, drop }`}</pre></Code>
      <div className="nx-manifest" style={{ opacity: e(t, c["api1.1"] + 1.6) }}><small>returns</small><pre>{`{ rideId, price, eta }`}</pre></div>
      <div style={{ height: 16 }} />
      <Code k={e(t, c["api1.2"])} method="GET" path="/v1/rides/{id}" />
      <div className="ub-status" style={{ opacity: e(t, c["api1.2"] + .6) }}>{STATUS.map((s, i) => <b key={s} className={i === st ? "on" : ""}>{s}</b>)}</div>
    </section>
    <section>
      <h3 style={{ opacity: e(t, c.api2) }}>🚕 DRIVER</h3>
      <Code k={e(t, c["api2.0"])} method="POST" path="/v1/drivers/location"><pre>{`{ lat, lng, time }`}</pre></Code>
      <div className="ub-tick" style={{ opacity: e(t, c["api2.0"] + .8) }}><i style={{ width: `${tick * 100}%` }} /><span>every 4 s</span></div>
      <Code k={e(t, c["api2.1"])} method="POST" path="/v1/rides/{id}/accept" tone="hot" />
    </section>
    <section>
      <h3 style={{ opacity: e(t, c.api3) }}>📡 UPDATES</h3>
      <div className="ub-vs" style={{ opacity: e(t, c["api3.0"]) }}><b className="bad">✗ Polling</b><span>"anything new?" every second</span></div>
      <div className="ub-vs" style={{ opacity: e(t, c["api3.1"]) }}><b className="good">✓ Push</b><span>one open connection, server sends updates</span></div>
      <div className="ub-note" style={{ opacity: e(t, c["api3.2"]) }}>Uber: polling → push platform → gRPC streams</div>
    </section>
  </div>;
}

/* ---------- high-level design (also the recap) ---------- */
const HN = {
  rider: [140, 300] as P, driver: [140, 600] as P,
  gw: { x: 270, y: 190, w: 170, h: 500 }, push: { x: 270, y: 760, w: 300, h: 80 },
  ride: { x: 640, y: 150, w: 320, h: 90 }, match: { x: 640, y: 360, w: 320, h: 90 }, loc: { x: 640, y: 570, w: 320, h: 90 },
  price: { x: 1060, y: 150, w: 300, h: 90 }, geo: { x: 1060, y: 440, w: 300, h: 170 }, kafka: { x: 1060, y: 760 },
};
function HldScene({ t, c, recap }: S & { recap?: boolean }) {
  const A = (at: number) => recap ? 1 : e(t, at, .5);
  const show = (at: number) => recap ? { opacity: 1 } : pop(t, at);
  const pulse = (from: number) => Math.max(0, Math.sin((t - from) * 3) * .4 + .5);
  const hot1 = recap ? (t < c.recap2 ? pulse(c.recap1) : 0) : t >= c.hld5 && t < c["hld5.1"] ? pulse(c.hld5) : 0;
  const hot2 = recap ? (t >= c.recap2 ? pulse(c.recap2) : 0) : t >= c.hld5 + 1.6 && t < c["hld5.1"] ? pulse(c.hld5 + 1.6) : 0;
  const asyncGlow = !recap && t >= c["hld5.1"] ? pulse(c["hld5.1"]) : 0;
  const locDots = recap ? (t < c.recap2 ? 3 : 0) : t >= c.hld2 ? 2 : 0;
  return <svg className="nx-svg" viewBox="0 0 1920 1080"><g transform="translate(0,-40)">
    <g style={show(c["hld1.1"])}><Phone x={HN.rider[0]} y={HN.rider[1]} s={.85}><Pin x={HN.rider[0]} y={HN.rider[1] + 16} s={.45} /></Phone><Txt x={HN.rider[0]} y={HN.rider[1] + 92} size={26} weight={600} color={MUTED}>Rider app</Txt></g>
    <g style={show(c["hld1.1"] + .5)}><Phone x={HN.driver[0]} y={HN.driver[1]} s={.85}><Car x={HN.driver[0]} y={HN.driver[1]} s={.8} /></Phone><Txt x={HN.driver[0]} y={HN.driver[1] + 92} size={26} weight={600} color={MUTED}>Driver app</Txt></g>
    <Box {...HN.gw} label={"Load\nBalancer\n+\nAPI\nGateway"} fill={WHITE} stroke={INK} size={26} style={show(c["hld1.2"])} glow={Math.max(hot1, hot2)} />
    <Arrow t={t} c={H([190, 300], [268, 300])} p={A(c["hld1.2"])} />
    <Arrow t={t} c={H([190, 600], [268, 600])} p={A(c["hld1.2"] + .2)} dots={locDots} dotColor={UGREEN} />

    {/* location path */}
    <Box {...HN.loc} label="Location Service" style={show(c["hld2.0"])} glow={hot1} />
    <Arrow t={t} c={H([442, 600], [638, 615])} p={A(c["hld2.0"])} dots={locDots} dotColor={UGREEN} />
    <g style={show(c["hld2.1"])}>
      {(hot1 > 0 || hot2 > 0) && <rect x={HN.geo.x - 8} y={HN.geo.y - 8} width={HN.geo.w + 16} height={HN.geo.h + 16} rx={26} fill="none" stroke={ORANGE} strokeWidth={6} opacity={Math.max(hot1, hot2)} />}
      <rect {...HN.geo} rx={18} fill="#fff4dc" stroke={ORANGE} strokeWidth={3} />
      {grid(HN.geo.x + 40, HN.geo.y + 40, 6, 2, 20).map((cell) => <Hex key={cell.i} cell={cell} R={20} fill={OWN[cell.i % 4]} fo={.5} stroke={OWN[cell.i % 4]} sw={1.5} />)}
      <Txt x={HN.geo.x + HN.geo.w / 2} y={HN.geo.y + 118} size={26}>Geo Index</Txt>
      <Txt x={HN.geo.x + HN.geo.w / 2} y={HN.geo.y + 148} size={20} weight={600} color={MUTED}>in memory · by cell</Txt>
    </g>
    <Arrow t={t} c={H([962, 615], [1058, 560])} p={A(c["hld2.1"])} dots={locDots} dotColor={UGREEN} />

    {/* ride path */}
    <Box {...HN.ride} label="Ride Service" style={show(c["hld3.0"])} glow={hot2} />
    <Arrow t={t} c={H([442, 300], [638, 195])} p={A(c["hld3.0"])} />
    <Cyl cx={1560} cy={195} h={110} label={"Trips\nDB"} size={24} style={show(c["hld3.0"] + .8)} />
    <Arrow t={t} c={Q([962, 170], [1250, 70], [1490, 172])} p={A(c["hld3.0"] + .8)} />
    <Box {...HN.price} label="Pricing Service" style={show(c["hld3.1"])} />
    <Arrow t={t} c={H([962, 195], [1058, 195])} p={A(c["hld3.1"])} />
    <Box {...HN.match} label="Matching Service" style={show(c["hld3.1"] + .9)} glow={hot2} />
    <Arrow t={t} c={V([800, 242], [800, 358])} p={A(c["hld3.1"] + .9)} />
    <Arrow t={t} c={H([962, 405], [1058, 480])} p={A(c["hld3.2"])} color={hot2 > 0 ? UBLUE : INK} dots={hot2 > 0 ? 2 : 0} />

    {/* push + async */}
    <Box {...HN.push} label="Push Gateway" fill="#e6efff" stroke={UBLUE} size={28} style={show(c["hld4.0"])} />
    <Arrow t={t} c={Q([640, 430], [560, 700], [574, 798])} p={A(c["hld4.0"])} color={UBLUE} />
    <Arrow t={t} c={Q([268, 800], [-70, 560], [96, 300])} p={A(c["hld4.0"] + .5)} color={UBLUE} dash dots={recap || t >= c["hld4.0"] + 1 ? 2 : 0} />
    <Arrow t={t} c={Q([268, 812], [110, 830], [96, 640])} p={A(c["hld4.0"] + .7)} color={UBLUE} dash />
    <g style={show(c["hld4.1"])}>
      {asyncGlow > 0 && <rect x={HN.kafka.x - 10} y={HN.kafka.y - 10} width={320} height={90} rx={45} fill="none" stroke={ORANGE} strokeWidth={6} opacity={asyncGlow} />}
      <Queue x={HN.kafka.x} y={HN.kafka.y} w={300} fill={recap || t > c["hld4.1"] + .6 ? 4 : 0} />
      <Txt x={HN.kafka.x + 150} y={HN.kafka.y + 100} size={26}>Kafka</Txt>
    </g>
    <Arrow t={t} c={Q([962, 230], [1010, 700], [1058, 795])} p={A(c["hld4.1"])} color={MUTED} />
    {["Payments", "Receipts", "Analytics"].map((s, i) => <g key={s}>
      <Box x={1480} y={650 + i * 90} w={230} h={64} label={s} size={24} rx={14} fill={WHITE} stroke="#cfd5e3" style={show(c["hld4.2"] + i * .3)} />
      <Arrow t={t} c={H([1362, 795], [1478, 682 + i * 90])} p={A(c["hld4.2"] + i * .3)} color={MUTED} w={2.5} />
    </g>)}

    {!recap && t >= c.hld5 && <g style={pop(t, c.hld5)}>
      <Chip x={1640} y={410} text="① location writes" size={26} bg={INK} color={WHITE} />
      <Chip x={1640} y={470} text="② ride matching" size={26} bg={UBLUE} color={WHITE} style={{ opacity: e(t, c.hld5 + 1.6) }} />
      <Chip x={1590} y={960} text="everything else: async" size={24} bg="#fff4dc" color={INK} border={ORANGE} style={{ opacity: e(t, c["hld5.1"]) }} />
    </g>}
    {recap && <g>
      <Chip x={1640} y={410} text="① location path" size={26} bg={t < c.recap2 ? INK : "#e8ebf3"} color={t < c.recap2 ? WHITE : MUTED} />
      <Chip x={1640} y={470} text="② ride path" size={26} bg={t >= c.recap2 ? UBLUE : "#e8ebf3"} color={t >= c.recap2 ? WHITE : MUTED} />
    </g>}
  </g></svg>;
}

/* ---------- deep dive 1: geo index ---------- */
const GR = 46, GCOLS = 8, GROWS = 6, GX = 210, GY = 250;
const GCELLS = grid(GX, GY, GCOLS, GROWS, GR);
const GDRIVERS: [number, number][] = [[3, 2], [5, 1], [1, 4], [6, 4], [2, 1], [4, 3], [7, 2], [0, 2], [5, 5], [3, 4]];
const cellAt = (q: number, r: number) => GCELLS[r * GCOLS + q];
function GeoScene({ t, c }: S) {
  const scan = t < c.geo2 + .3, hexOn = e(t, c.geo2, .6);
  const shard = e(t, c.geo4, .6);
  const move = e(t, c["geo3.1"] + .3, 1.2);
  const from = cellAt(4, 3), to = cellAt(5, 3);
  const qCell = cellAt(5, 2);
  const nearOwners = new Set([1, 3]);
  const queryOn = e(t, c["geo4.2"], .5);
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    {scan && <g style={{ opacity: 1 - hexOn }}>
      <Panel x={160} y={170} w={760} h={560} title="drivers table" style={pop(t, c.geo1)}>
        {Array.from({ length: 9 }, (_, i) => {
          const hl = Math.floor(((t - c.geo1) * 6) % 9) === i;
          return <g key={i}><rect x={190} y={240 + i * 52} width={700} height={42} rx={8} fill={hl ? "#ffe0e0" : "#f2f4f9"} />
            <Txt x={215} y={262 + i * 52} size={22} weight={600} anchor="start" font="SG">{`driver_${1000 + i * 37}   lat ${(12.9 + i * .011).toFixed(3)}   lng ${(77.5 + i * .013).toFixed(3)}`}</Txt></g>;
        })}
      </Panel>
      <g style={pop(t, c["geo1.0"] + 1)}>
        <rect x={1000} y={260} width={760} height={150} rx={18} fill={INK} />
        <Txt x={1030} y={310} size={24} color="#b8c4da" anchor="start" font="SG">WHERE lat BETWEEN a AND b</Txt>
        <Txt x={1030} y={355} size={24} color="#b8c4da" anchor="start" font="SG">  AND lng BETWEEN c AND d</Txt>
      </g>
      <g style={pop(t, c["geo1.1"] + .5)}><Chip x={1380} y={480} text="✗ scans too much" size={30} bg="#fff1f1" color={RED} border={RED} /></g>
      <g style={pop(t, c["geo1.2"])}><Chip x={1380} y={560} text="… and every row changes every 4 s" size={26} bg="#fff1f1" color={RED} border={RED} /></g>
    </g>}
    {t >= c.geo2 && <g style={{ opacity: hexOn }}>
      {GCELLS.map((cell) => {
        const k = e(t, c.geo2 + .1 + ((cell.i * 7) % 48) * .02, .3);
        const o = owner(cell, GCOLS, GROWS);
        const sh = shard * (queryOn > 0 && !nearOwners.has(o) ? .35 : 1);
        return <g key={cell.i} opacity={k}><Hex cell={cell} R={GR} fill={shard > 0 ? OWN[o] : WHITE} fo={shard > 0 ? .25 + .3 * sh : 1} stroke={shard > 0 ? OWN[o] : "#c9d1e3"} /></g>;
      })}
      {GDRIVERS.map(([q, r], i) => {
        const cell = i === 5 ? null : cellAt(q, r);
        const x = cell ? cell.x : from.x + (to.x - from.x) * move, y = cell ? cell.y : from.y;
        return <Car key={i} x={x} y={y} s={.75} color={i === 5 && move > 0 && move < 1 ? UGREEN : INK} style={{ opacity: e(t, c.geo2 + .8 + i * .05) }} />;
      })}
      {t >= c["geo2.2"] && t < c.geo4 && <g style={pop(t, c["geo2.2"])}>
        <polygon points={hexPts(qCell.x, qCell.y, GR + 4)} fill="none" stroke={UBLUE} strokeWidth={5} />
        <Chip x={qCell.x} y={qCell.y - 82} text="cell 8a2a1072b59ffff" size={22} bg={UBLUE} color={WHITE} />
      </g>}
      <g style={pop(t, c["geo2.1"])}><Chip x={560} y={190} text="H3 · Uber's open-source hexagon grid" size={26} bg={INK} color={WHITE} /></g>
      {move > 0 && move < 1.05 && t < c.geo4 && <>
        <polygon points={hexPts(from.x, from.y, GR - 3)} fill="none" stroke={RED} strokeWidth={4} />
        <polygon points={hexPts(to.x, to.y, GR - 3)} fill="none" stroke={UGREEN} strokeWidth={4} />
      </>}
      {queryOn > 0 && <circle cx={qCell.x + 40} cy={qCell.y + 30} r={150 * queryOn} fill={UBLUE} fillOpacity={.08} stroke={UBLUE} strokeWidth={4} strokeDasharray="12 9" />}
    </g>}
    {/* index table */}
    {t >= c.geo3 && t < c.geo4 + .5 && <g style={{ opacity: e(t, c.geo3) * (1 - shard) }}>
      <Panel x={1080} y={200} w={720} h={470} title="GEO INDEX · cell ID → drivers">
        {[["…59ffff", "{ d1, d7 }"], ["…5bffff", "{ d4 }"], ["…63ffff", move > .5 ? "{ d2 }" : "{ d2, d9 }"], ["…65ffff", move > .5 ? "{ d3, d9 }" : "{ d3 }"]].map(([k, v], i) =>
          <g key={k}>
            <rect x={1110} y={270 + i * 82} width={660} height={64} rx={12} fill={i === 2 && move > .1 ? "#ffe9e9" : i === 3 && move > .1 ? "#e7f8ee" : "#f2f4f9"} />
            <Txt x={1135} y={303 + i * 82} size={26} anchor="start" font="SG">{k}</Txt>
            <Txt x={1430} y={303 + i * 82} size={26} anchor="start" font="SG" color={i === 2 && move > .1 ? RED : i === 3 && move > .1 ? OK : INK}>{v}</Txt>
            <Txt x={1385} y={303 + i * 82} size={26} color={MUTED}>→</Txt>
          </g>)}
        <Txt x={1440} y={630} size={22} weight={600} color={MUTED}>{move > .1 ? "d9 moved: remove from old cell, add to new" : "a hash map, in memory"}</Txt>
      </Panel>
      <g style={pop(t, c["geo3.2"])}><Chip x={1440} y={730} text="✓ look up a few cells, no scan" size={28} bg="#e6f6ec" color={OK} border={OK} /></g>
    </g>}
    {shard > 0 && <g style={{ opacity: shard }}>
      {[0, 1, 2, 3].map((k) => <g key={k} opacity={queryOn > 0 && !nearOwners.has(k) ? .35 : 1}>
        <rect x={1180} y={230 + k * 105} width={300} height={78} rx={16} fill={WHITE} stroke={OWN[k]} strokeWidth={4} />
        {[0, 1, 2].map((j) => <circle key={j} cx={1210} cy={252 + k * 105 + j * 16} r={5} fill={OWN[k]} />)}
        <Txt x={1345} y={270 + k * 105} size={28}>{`Server ${k + 1}`}</Txt>
      </g>)}
      <g style={pop(t, c["geo4.1"])}><Chip x={1330} y={700} text="Ringpop: consistent hash ring" size={26} bg={INK} color={WHITE} /></g>
      <g style={pop(t, c["geo4.2"])}><Chip x={1330} y={770} text="query → only 2 of 4 servers" size={26} bg="#e6efff" color={UBLUE} border={UBLUE} /></g>
    </g>}
  </svg>;
}

/* ---------- deep dive 2: matching ---------- */
const MR = 50, MX = 190, MY = 230;
const MCELLS = grid(MX, MY, 7, 6, MR);
const mc = (q: number, r: number) => MCELLS[r * 7 + q];
function MatchScene({ t, c }: S) {
  const second = t >= c.match4 - .2;
  const k2 = e(t, c.match4, .5);
  const rider = mc(3, 2);
  const ring = [mc(3, 2), mc(2, 2), mc(4, 2), mc(2, 1), mc(3, 1), mc(2, 3), mc(3, 3)];
  const ringOn = e(t, c["match1.2"], .5);
  const A: P = [rider.x + 10, rider.y + 160], B: P = [rider.x - 120, rider.y - 70], Cc: P = [rider.x + 150, rider.y - 40];
  const roadOn = e(t, c["match2.1"], .8);
  const offer = t >= c.match3;
  const declined = t >= c["match3.1"] + .3;
  const target = declined ? Cc : B;
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    {(!second || k2 < 1) && <g style={{ opacity: 1 - k2 }}>
      {MCELLS.map((cell) => {
        const inRing = ring.includes(cell);
        return <Hex key={cell.i} cell={cell} R={MR} fill={inRing ? "#e6efff" : WHITE} fo={1} stroke={inRing && ringOn > 0 ? UBLUE : "#d3d9e6"} sw={inRing && ringOn > 0 ? 3.5 : 2} op={inRing ? 1 : .9 - .3 * ringOn} />;
      })}
      <path d={`M150 ${rider.y + 95} C 400 ${rider.y + 60}, 650 ${rider.y + 140}, 880 ${rider.y + 90}`} stroke="#9cc7ff" strokeWidth={30} fill="none" opacity={e(t, c.match2)} />
      {t >= c.match2 && <Txt x={760} y={rider.y + 135} size={20} weight={600} color={UBLUE}><tspan opacity={e(t, c.match2)}>river</tspan></Txt>}
      <rect x={720} y={rider.y + 60} width={60} height={60} rx={6} fill="#c7cede" opacity={e(t, c.match2)} />
      <Pin x={rider.x} y={rider.y + 14} s={1} style={pop(t, c["match1.1"])} />
      {[[A, "A"], [B, "B"], [Cc, "C"]].map(([p, n]) => {
        const pp = p as P;
        return <g key={n as string} style={pop(t, c["match1.2"] + .4)}>
          <Car x={pp[0]} y={pp[1]} s={1} color={offer && pp === target ? UGREEN : INK} />
          <Txt x={pp[0]} y={pp[1] - 30} size={22}>{n as string}</Txt>
        </g>;
      })}
      {[[mc(0, 0), 0], [mc(6, 5), 1], [mc(6, 0), 2], [mc(0, 5), 3]].map(([cell], i) => <Car key={i} x={(cell as typeof rider).x} y={(cell as typeof rider).y} s={.85} color="#b8c0d2" />)}
      {/* straight line vs road for A */}
      <Arrow t={t} c={L([A[0], A[1] - 14], [rider.x, rider.y + 10])} p={e(t, c["match2.0"] + .3)} color={RED} dash head={false} />
      <Arrow t={t} c={[[A[0], A[1]], [900, A[1] + 10], [800, rider.y - 40], [rider.x + 20, rider.y + 4]]} p={roadOn} color={ORANGE} w={4} />
      <Panel x={1080} y={180} w={720} h={560} title="CANDIDATES · sorted by ETA" style={pop(t, c["match1.2"] + .3)}>
        {(roadOn > 0 ? [["B", "3 min"], ["C", "5 min"], ["A", "9 min · across the river"]] : [["A", "0.3 km"], ["B", "0.7 km"], ["C", "0.8 km"]]).map(([n, v], i) => {
          const isOffer = offer && ((!declined && n === "B") || (declined && n === "C"));
          const isNo = declined && n === "B";
          return <g key={n}>
            <rect x={1110} y={250 + i * 90} width={660} height={70} rx={14} fill={isOffer ? "#e7f8ee" : isNo ? "#ffe9e9" : "#f2f4f9"} stroke={isOffer ? UGREEN : "none"} strokeWidth={3} />
            <Txt x={1150} y={286 + i * 90} size={30}>{n}</Txt>
            <Txt x={1190} y={286 + i * 90} size={26} weight={600} anchor="start" color={MUTED}>{v}</Txt>
            {isOffer && <Txt x={1700} y={286 + i * 90} size={24} color={OK}>OFFER</Txt>}
            {isNo && <Txt x={1700} y={286 + i * 90} size={24} color={RED}>✗ declined</Txt>}
          </g>;
        })}
        {offer && <g>
          <circle cx={1180} cy={580} r={44} fill="none" stroke="#e8ebf3" strokeWidth={10} />
          <circle cx={1180} cy={580} r={44} fill="none" stroke={UGREEN} strokeWidth={10} strokeDasharray={`${276 * (1 - ((t - (declined ? c["match3.1"] + .3 : c.match3)) / 3.5) % 1)} 276`} transform="rotate(-90 1180 580)" />
          <Txt x={1250} y={580} size={26} weight={600} anchor="start" color={MUTED}>short timeout, then next driver</Txt>
        </g>}
        {!offer && roadOn > 0 && <Txt x={1440} y={580} size={24} weight={600} color={MUTED}>ETA service: real road time</Txt>}
      </Panel>
    </g>}
    {second && <g style={{ opacity: k2 }}>
      <g style={pop(t, c["match4.1"])}>
        <Phone x={230} y={300} s={.9}><Pin x={230} y={316} s={.45} /></Phone><Txt x={230} y={400} size={26}>Rider 1</Txt>
        <Phone x={230} y={620} s={.9}><Pin x={230} y={636} s={.45} /></Phone><Txt x={230} y={720} size={26}>Rider 2</Txt>
        <Arrow t={t} c={H([280, 300], [560, 440])} p={e(t, c["match4.1"] + .3)} w={4} />
        <Arrow t={t} c={H([280, 620], [560, 480])} p={e(t, c["match4.1"] + .3)} w={4} />
      </g>
      <g style={pop(t, c["match4.1"] + .5)}>
        <rect x={580} y={380} width={300} height={160} rx={20} fill={WHITE} stroke={INK} strokeWidth={3} />
        <Car x={650} y={460} s={1.4} color={t >= c["match4.3"] ? UGREEN : INK} />
        <Txt x={790} y={440} size={28}>Driver C</Txt>
        <Txt x={790} y={485} size={22} weight={600} color={t >= c["match4.3"] ? OK : MUTED}>{t >= c["match4.3"] ? "busy" : "available"}</Txt>
      </g>
      <g style={pop(t, c["match4.2"])}>
        <rect x={960} y={250} width={860} height={200} rx={18} fill={INK} />
        <Txt x={990} y={300} size={26} color="#b8c4da" anchor="start" font="SG">UPDATE drivers SET status = 'busy'</Txt>
        <Txt x={990} y={345} size={26} color="#b8c4da" anchor="start" font="SG">WHERE id = 'C'</Txt>
        <Txt x={990} y={390} size={26} color="#ffd36b" anchor="start" font="SG">  AND status = 'available'</Txt>
        <Txt x={1390} y={480} size={24} weight={600} color={MUTED}>atomic: check and set in one step</Txt>
      </g>
      <g style={pop(t, c["match4.3"])}>
        <Chip x={1180} y={570} text="Rider 1 → 1 row updated ✓ wins" size={26} bg="#e7f8ee" color={OK} border={UGREEN} />
        <Chip x={1180} y={635} text="Rider 2 → 0 rows ✗ next driver" size={26} bg="#fff1f1" color={RED} border={RED} />
      </g>
      {t >= c.match5 && <g style={pop(t, c.match5)}>
        <rect x={580} y={700} width={1240} height={96} rx={18} fill="#fff4dc" stroke={ORANGE} strokeWidth={3} />
        <Txt x={620} y={748} size={26} anchor="start">🔑 POST /v1/rides · Idempotency-Key: 7f3a…</Txt>
        <Txt x={1480} y={748} size={26} anchor="start" color={OK}>retry → same ride ✓</Txt>
      </g>}
    </g>}
  </svg>;
}

/* ---------- deep dive 3: live tracking ---------- */
function TrackScene({ t, c }: S) {
  const prog = ((t - c["track1.1"]) / 6) % 1;
  const route: P[] = [[1560, 640], [1600, 560], [1650, 520], [1690, 440], [1700, 360]];
  const idx = prog * (route.length - 1), i0 = Math.floor(idx), f = idx - i0;
  const car: P = t < c["track1.1"] ? route[0] : [route[i0][0] + (route[Math.min(i0 + 1, 4)][0] - route[i0][0]) * f, route[i0][1] + (route[Math.min(i0 + 1, 4)][1] - route[i0][1]) * f];
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <g style={pop(t, c["track1.1"])}>
      <Phone x={200} y={430} s={1.3}><Car x={200} y={430} s={1} color={UGREEN} /></Phone>
      <Txt x={200} y={560} size={26} weight={600} color={MUTED}>Driver app</Txt>
    </g>
    <Arrow t={t} c={H([262, 430], [418, 430])} p={e(t, c["track1.1"] + .3)} dots={2} dotColor={UGREEN} />
    <Box x={420} y={385} w={260} h={90} label="Location Service" size={26} style={pop(t, c["track1.1"] + .3)} />
    <Arrow t={t} c={H([682, 430], [778, 430])} p={e(t, c["track1.2"])} dots={2} dotColor={UGREEN} />
    <g style={pop(t, c["track1.2"])}>
      <Box x={780} y={385} w={260} h={90} label="Ride Service" size={26} />
      <rect x={760} y={510} width={300} height={70} rx={14} fill={WHITE} stroke="#cfd5e3" strokeWidth={2} />
      <Txt x={910} y={545} size={22} font="SG">driver C → rider 1</Txt>
    </g>
    <Arrow t={t} c={H([1042, 430], [1138, 430])} p={e(t, c["track1.3"])} dots={2} dotColor={UBLUE} color={UBLUE} />
    <Box x={1140} y={385} w={260} h={90} label="Push Gateway" fill="#e6efff" stroke={UBLUE} size={26} style={pop(t, c["track1.3"])} />
    <Arrow t={t} c={H([1402, 430], [1478, 430])} p={e(t, c["track1.3"] + .4)} color={UBLUE} w={7} dots={3} dotColor={WHITE} dotR={4} speed={1} />
    <g style={pop(t, c["track1.0"] + .3)}>
      <rect x={1480} y={250} width={300} height={480} rx={36} fill={INK} />
      <rect x={1495} y={275} width={270} height={420} rx={18} fill="#eef2f8" />
      <path d={route.map((p, k) => `${k ? "L" : "M"}${p[0]} ${p[1]}`).join(" ")} stroke="#c9d1e3" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Pin x={1700} y={360} s={.7} />
      <Car x={car[0]} y={car[1]} s={.9} color={UGREEN} />
      <Txt x={1630} y={760} size={26} weight={600} color={MUTED}>Rider app</Txt>
    </g>
    <g style={pop(t, c.track2)}>
      <Chip x={560} y={760} text="✗ polling" size={28} bg="#fff1f1" color={RED} border={RED} />
      <Chip x={960} y={760} text="✓ open connection" size={28} bg="#e6efff" color={UBLUE} border={UBLUE} />
      <Chip x={1330} y={760} text="🔋 less battery" size={28} />
    </g>
  </svg>;
}

/* ---------- deep dive 4: surge ---------- */
const SR = 70, SCELLS = grid(190, 250, 7, 5, SR);
const DEMAND = (i: number) => [2, 3, 1, 4, 2, 1, 2, 3, 6, 9, 12, 5, 2, 1, 2, 5, 14, 18, 7, 3, 1, 1, 3, 6, 8, 4, 2, 2, 1, 2, 2, 3, 2, 1, 1][i] ?? 2;
const SUPPLY = (i: number) => [3, 3, 2, 3, 3, 2, 2, 3, 3, 4, 4, 3, 2, 2, 2, 3, 4, 4, 3, 2, 2, 2, 3, 3, 3, 2, 2, 2, 2, 2, 2, 3, 2, 2, 2][i] ?? 2;
function SurgeScene({ t, c }: S) {
  const bal = e(t, c.surge2, 2.5);
  const heat = (i: number) => {
    const d = DEMAND(i), s = SUPPLY(i) + (d > SUPPLY(i) ? (d - SUPPLY(i)) * .8 * bal : 0);
    return clamp((d / s - 1) / 3);
  };
  const hot = 17, cell = SCELLS[hot];
  const mult = (1 + heat(hot) * 1.2).toFixed(1);
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    {SCELLS.map((cl) => {
      const h = heat(cl.i) * e(t, c["surge1.1"], .8);
      return <Hex key={cl.i} cell={cl} R={SR} fill={h > .05 ? `rgb(${255},${Math.round(240 - 150 * h)},${Math.round(220 - 180 * h)})` : WHITE} stroke="#d3d9e6" op={e(t, c.surge1 + .2 + cl.i * .02, .3)} />;
    })}
    {[16, 17, 24].map((i) => <g key={i} style={pop(t, c["surge1.1"] + .6)}>
      <Txt x={SCELLS[i].x} y={SCELLS[i].y - 14} size={24} weight={700} color={INK}>{`🙋${DEMAND(i)}`}</Txt>
      <Txt x={SCELLS[i].x} y={SCELLS[i].y + 20} size={24} weight={700} color={INK}>{`🚕${Math.round(SUPPLY(i) + (DEMAND(i) > SUPPLY(i) ? (DEMAND(i) - SUPPLY(i)) * .8 * bal : 0))}`}</Txt>
    </g>)}
    {bal > 0 && bal < 1 && [0, 1, 2, 3, 4].map((k) => {
      const f = ((t - c.surge2) * .5 + k / 5) % 1, sx = 160 + k * 40, sy = 820 - k * 30;
      return <Car key={k} x={sx + (cell.x - sx) * f} y={sy + (cell.y - sy) * f} s={.7} color={UGREEN} />;
    })}
    <g style={pop(t, c["surge1.2"])}>
      <polygon points={hexPts(cell.x, cell.y, SR + 6)} fill="none" stroke={RED} strokeWidth={5} />
      <Chip x={cell.x} y={cell.y - 96} text={`${mult}× surge`} size={30} bg={RED} color={WHITE} />
    </g>
    <Panel x={1180} y={200} w={640} h={430} title="PER HEXAGON" style={pop(t, c["surge1.1"])}>
      <Txt x={1500} y={320} size={34} font="SG">demand ÷ supply</Txt>
      <Txt x={1500} y={385} size={26} weight={600} color={MUTED}>ride requests ÷ free drivers</Txt>
      <Txt x={1500} y={470} size={30} color={t >= c.surge2 ? OK : RED}>{t >= c.surge2 ? "more drivers come → price eases" : "high → multiplier goes up"}</Txt>
      <Txt x={1500} y={560} size={22} weight={600} color={MUTED}>Uber computes surge per H3 hexagon</Txt>
    </Panel>
    <g style={pop(t, c["surge2.1"])}><Chip x={1500} y={700} text="fare shown before the rider confirms" size={26} bg={INK} color={WHITE} /></g>
  </svg>;
}

/* ---------- data ---------- */
function DataScene({ t, c }: S) {
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={150} w={570} h={680} title="TRIPS · durable" style={pop(t, c["data1.1"])}>
      <Box x={200} y={230} w={330} h={80} label="hash(trip ID)" size={26} fill={WHITE} stroke={INK} />
      {[0, 1, 2].map((k) => <g key={k}>
        <Arrow t={t} c={V([365, 312], [180 + k * 185, 440])} p={e(t, c["data1.1"] + .4 + k * .2)} w={3} />
        <Cyl cx={180 + k * 185} cy={520} w={140} h={130} label={`shard ${k + 1}`} size={22} style={pop(t, c["data1.1"] + .5 + k * .2)} />
      </g>)}
      <g style={pop(t, c["data1.2"])}>
        <Chip x={365} y={700} text="Uber: Schemaless (MySQL)" size={24} bg={INK} color={WHITE} />
        <Chip x={365} y={760} text="→ later Docstore" size={24} />
      </g>
    </Panel>
    <Panel x={680} y={150} w={570} h={680} title="LOCATIONS · fast" style={pop(t, c.data2)}>
      <rect x={740} y={230} width={450} height={130} rx={18} fill="#fff4dc" stroke={ORANGE} strokeWidth={3} />
      <Txt x={965} y={280} size={28}>Geo index</Txt>
      <Txt x={965} y={322} size={22} weight={600} color={MUTED}>in memory · latest only</Txt>
      <Arrow t={t} c={V([965, 362], [965, 470])} p={e(t, c["data2.1"])} dots={2} />
      <Queue x={815} y={475} w={300} fill={t > c["data2.1"] + .5 ? 4 : 0} style={pop(t, c["data2.1"])} />
      <Txt x={965} y={580} size={26}>Kafka</Txt>
      <g style={pop(t, c["data2.1"] + .8)}><Chip x={965} y={640} text="ETAs · analytics · audits" size={22} /></g>
      <g style={pop(t, c["data2.2"])}><Chip x={965} y={730} text="trillions of messages / day · Uber" size={22} bg={INK} color={WHITE} /></g>
    </Panel>
    <Panel x={1280} y={150} w={570} h={680} title="PAYMENTS · exactly once" style={pop(t, c.data3)}>
      <Chip x={1565} y={250} text="trip ended event" size={24} />
      <Arrow t={t} c={V([1565, 275], [1565, 330])} p={e(t, c["data3.0"] + .4)} />
      <Queue x={1415} y={335} w={300} fill={3} style={pop(t, c["data3.0"] + .4)} />
      <Arrow t={t} c={V([1565, 410], [1565, 470])} p={e(t, c["data3.0"] + .8)} />
      <Box x={1405} y={475} w={320} h={84} label="Payment Service" size={26} style={pop(t, c["data3.0"] + .8)} />
      <g style={pop(t, c["data3.1"])}>
        <path d="M1730 520 C 1820 520, 1820 370, 1720 370" stroke={ORANGE} strokeWidth={4} fill="none" strokeDasharray="10 8" />
        <Txt x={1800} y={450} size={22} color={ORANGE}>retry</Txt>
        <Chip x={1565} y={640} text="🔑 idempotency key" size={24} bg="#fff4dc" border={ORANGE} />
        <Chip x={1565} y={720} text="✓ charged once" size={26} bg="#e6f6ec" color={OK} border={OK} />
      </g>
    </Panel>
  </svg>;
}

/* ---------- scale ---------- */
function ScaleScene({ t, c }: S) {
  const inst = 1 + Math.floor(3 * e(t, c["scale1.1"], 1.2));
  const dead = t >= c["scale1.2"] + 1.2;
  const fail = t >= c["scale3.0"] + 1.2, rebuilt = t >= c["scale3.2"] + .6;
  const ringAt = (deg: number, r: number): P => [1360 + r * Math.sin(deg * Math.PI / 180), 345 - r * Math.cos(deg * Math.PI / 180)];
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={140} w={830} h={360} title="STATELESS APIs → add servers" style={pop(t, c["scale1.1"])}>
      <Box x={120} y={250} w={150} h={170} label={"Load\nBalancer"} fill={WHITE} stroke={INK} size={24} />
      {Array.from({ length: 4 }, (_, i) => <g key={i} style={{ opacity: i < inst ? 1 : 0 }}>
        <Arrow t={t} c={H([272, 335], [518, 210 + i * 66])} p={i < inst ? 1 : 0} w={2.5} color={MUTED} head={false} dots={1} dotR={5} />
        <Box x={520} y={180 + i * 66} w={350} h={56} label="Ride service" size={22} rx={12} />
      </g>)}
    </Panel>
    <Panel x={940} y={140} w={900} h={360} title="SHARDED BY CELL · ring" style={pop(t, c["scale1.2"])}>
      <circle cx={1360} cy={345} r={95} fill="none" stroke="#dde2ec" strokeWidth={14} />
      {Array.from({ length: 16 }, (_, k) => {
        const deg = 11 + k * 22.5, own = Math.floor(((deg + 360) % 360) / 90);
        const col = dead && own === 2 ? OWN[3] : OWN[own];
        const [x, y] = ringAt(deg, 95);
        return <polygon key={k} points={hexPts(x, y, 13)} fill={col} stroke={dead && own === 2 ? INK : "none"} strokeWidth={2} />;
      })}
      {[0, 1, 2, 3].map((k) => { const [x, y] = ringAt(k * 90 + 45, 132); return <g key={k}>
        <circle cx={x} cy={y} r={20} fill={OWN[k]} opacity={dead && k === 2 ? .25 : 1} />
        {dead && k === 2 && <Txt x={x} y={y + 2} size={30} color={RED}>✗</Txt>}
      </g>; })}
      <Txt x={1660} y={330} size={26} weight={600} color={dead ? OK : MUTED}>{dead ? "only that server's" : "server dies?"}</Txt>
      <Txt x={1660} y={370} size={26} weight={600} color={dead ? OK : MUTED}>{dead ? "cells move ✓" : ""}</Txt>
    </Panel>
    <Panel x={80} y={530} w={830} h={330} title="HOT CELLS → read replicas" style={pop(t, c.scale2)}>
      <polygon points={hexPts(260, 710, 90)} fill="#ffe0cc" stroke={RED} strokeWidth={4} />
      <Txt x={260} y={700} size={48}>✈️</Txt>
      <Txt x={260} y={755} size={22} weight={700}>airport</Txt>
      {[0, 1, 2].map((k) => <g key={k} style={pop(t, c["scale2.1"] + k * .3)}>
        <Arrow t={t} c={H([352, 710], [528, 620 + k * 80])} p={e(t, c["scale2.1"] + k * .3)} w={2.5} color={MUTED} />
        <Box x={530} y={592 + k * 80} w={320} h={56} label={k === 0 ? "primary" : `read replica ${k}`} size={22} rx={12} />
      </g>)}
    </Panel>
    <Panel x={940} y={530} w={900} h={330} title="DATA CENTER DOWN" style={pop(t, c.scale3)}>
      {[0, 1].map((k) => { const bad = k === 0 && fail; return <g key={k}>
        <rect x={990 + k * 560} y={610} width={240} height={170} rx={18} fill={bad ? "#ffe3e3" : "#eef2fb"} stroke={bad ? RED : "#c9d3ea"} strokeWidth={3} />
        <Txt x={1110 + k * 560} y={645} size={24} color={bad ? RED : INK}>{k === 0 ? `DC A${bad ? " ✗" : ""}` : "DC B (backup)"}</Txt>
        {[0, 1, 2].map((j) => <rect key={j} x={1015 + k * 560} y={668 + j * 34} width={190} height={24} rx={6} fill={bad ? "#f3b0b0" : SVC} />)}
      </g>; })}
      <Phone x={1390} y={700} s={.8}><Car x={1390} y={700} s={.7} color={UGREEN} /></Phone>
      <Arrow t={t} c={Q([1232, 650], [1320, 600], [1352, 640])} p={e(t, c["scale3.1"])} color={ORANGE} dots={fail ? 0 : 2} />
      {t >= c["scale3.1"] && <Txt x={1300} y={600} size={20} color={ORANGE}>🔒 trip summary</Txt>}
      <Arrow t={t} c={Q([1430, 650], [1490, 600], [1548, 650])} p={e(t, c["scale3.2"])} color={OK} dots={2} />
      {rebuilt && <Txt x={1670} y={815} size={22} color={OK}>trip rebuilt ✓</Txt>}
    </Panel>
  </svg>;
}

function EndScene({ t, c }: S) {
  return <div className="nx-end" style={{ opacity: e(t, c.cta, .5) }}>
    <img src="/brand/avatar.png" alt="sudoengineer channel avatar" />
    <strong>@sudoengineer</strong><span>System design, explained step by step</span>
    <button style={{ transform: `scale(${t > c["cta.0"] + 1.2 && t < c["cta.0"] + 1.5 ? .94 : 1})` }}>Subscribe</button>
  </div>;
}

const SCENE: Record<string, (p: S) => ReactNode> = {
  title: TitleScene, roadmap: RoadmapScene, req: ReqScene, insight: InsightScene, numbers: NumbersScene, api: ApiScene,
  hld: (p) => <HldScene {...p} recap={p.t >= p.c.recap1} />, geo: GeoScene, match: MatchScene, track: TrackScene,
  surge: SurgeScene, data: DataScene, scale: ScaleScene, end: EndScene,
};

export function UberDesignFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => uberDesignCues(timeline), [timeline]);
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

  return <article id="reel-frame" className="lf nx ub2">
    <div className="nx-grid" />
    <div className="nx-stage" style={{ opacity: fadeIn }} key={sc.name + sc.index}>{SceneC({ t, c })}</div>

    {!ending && beat !== "open1" && <div className="nx-top">
      <span className="ub-brand"><b>Uber</b>SYSTEM DESIGN</span>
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
