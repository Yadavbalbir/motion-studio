import { useMemo, type ReactNode } from "react";
import { Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { EndCard, silentSegment } from "./motion/Story";
import { clamp, inOut, out, seeded } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type BlinkitCues, blinkitCues, blinkitScene } from "./blinkitHldModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import "./uberGeo.css";
import "./blinkitHld.css";

// One HLD diagram that grows box by box, plus three overlay scenes (city, race, shards). SVG in a 1080x1920 frame.
const Y = "#ffd23f", G = "#3ee08a", BLUE = "#4f9dff", PURPLE = "#a78bfa", RED = "#ff5a5f", INK = "#eef2f6", MUTED = "#8a97a6";

/** Fade in at a, out at b. */
export const vis = (t: number, a: number, b: number, f = .3) => clamp((t - a) / f) * clamp((b - t) / f);

export interface Node { x: number; y: number; w: number; label: string; icon: string; color: string; kind?: "box" | "db" | "cache" }
const N: Record<string, Node> = {
  app: { x: 200, y: 690, w: 220, label: "App", icon: "📱", color: INK },
  gw: { x: 540, y: 690, w: 236, label: "API Gateway", icon: "🚪", color: INK },
  svc: { x: 200, y: 860, w: 236, label: "Serviceability", icon: "📍", color: Y },
  cat: { x: 540, y: 860, w: 236, label: "Catalog", icon: "🛒", color: BLUE },
  ord: { x: 880, y: 860, w: 236, label: "Order", icon: "🧾", color: G },
  r1: { x: 200, y: 1020, w: 150, label: "Redis", icon: "", color: Y, kind: "cache" },
  r2: { x: 470, y: 1020, w: 130, label: "Redis", icon: "", color: BLUE, kind: "cache" },
  db: { x: 620, y: 1020, w: 130, label: "Stock DB", icon: "", color: BLUE, kind: "db" },
  trk: { x: 170, y: 1170, w: 170, label: "Tracking", icon: "🛰️", color: PURPLE },
  rider: { x: 385, y: 1330, w: 200, label: "Rider", icon: "🛵", color: G },
  pick: { x: 615, y: 1330, w: 200, label: "Picker", icon: "📦", color: G },
  note: { x: 860, y: 1330, w: 200, label: "Notify", icon: "🔔", color: G },
};
const KAFKA = { x0: 330, x1: 1000, y: 1170 };

export function Box({ n, s, dim, glow = 0 }: { n: Node; s: number; dim: number; glow?: number }) {
  if (s <= 0) return null;
  const h = 84, w = n.w;
  if (n.kind) {
    const rx = w / 2, ry = 16, top = n.y - 34, bot = n.y + 34;
    return <g opacity={dim * clamp(s * 2)} transform={`translate(${n.x} ${n.y}) scale(${.7 + .3 * out(s)}) translate(${-n.x} ${-n.y})`}>
      {glow > 0 && <ellipse cx={n.x} cy={n.y} rx={rx + 18} ry={62} fill={n.color} opacity={.25 * glow} />}
      <path d={`M ${n.x - rx} ${top} V ${bot} A ${rx} ${ry} 0 0 0 ${n.x + rx} ${bot} V ${top}`} fill="#141c25" stroke={n.color} strokeWidth={4} />
      <ellipse cx={n.x} cy={top} rx={rx} ry={ry} fill="#1d2833" stroke={n.color} strokeWidth={4} />
      <text x={n.x} y={n.y + 18} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill={INK}>{n.label}</text>
    </g>;
  }
  return <g opacity={dim * clamp(s * 2)} transform={`translate(${n.x} ${n.y}) scale(${.7 + .3 * out(s)}) translate(${-n.x} ${-n.y})`}>
    {glow > 0 && <rect x={n.x - w / 2 - 10} y={n.y - h / 2 - 10} width={w + 20} height={h + 20} rx={26} fill={n.color} opacity={.28 * glow} />}
    <rect x={n.x - w / 2} y={n.y - h / 2} width={w} height={h} rx={20} fill="#141c25" stroke={n.color} strokeWidth={glow > .5 ? 5 : 3.5} />
    <text x={n.x} y={n.y + 10} textAnchor="middle" className="ub-svgtxt" fontSize={n.label.length > 11 ? 25 : 28} fill={INK}>
      {n.icon && <tspan>{n.icon} </tspan>}{n.label}
    </text>
  </g>;
}

export function Edge({ d, s, dim = 1, color = "#5d6b7a", width = 4, dash }: { d: string; s: number; dim?: number; color?: string; width?: number; dash?: string }) {
  if (s <= 0) return null;
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash ?? "1400"}
    strokeDashoffset={dash ? 0 : 1400 * (1 - out(s))} opacity={dim * (dash ? clamp(s * 2) : 1)} markerEnd="url(#bk-arrow)" />;
}

export function Chip({ x, y, text, color = INK, bg = "#141c25", size = 24, opacity = 1 }: { x: number; y: number; text: string; color?: string; bg?: string; size?: number; opacity?: number }) {
  if (opacity <= 0) return null;
  const w = [...text].length * size * .58 + 34;
  return <g transform={`translate(${x} ${y})`} opacity={opacity}>
    <rect x={-w / 2} y={-size * .95} width={w} height={size * 1.9} rx={size * .95} fill={bg} stroke={color} strokeWidth={2.5} />
    <text y={size * .36} textAnchor="middle" className="ub-svgtxt" fontSize={size} fill={color}>{text}</text>
  </g>;
}

export function Token({ x, y, text, color }: { x: number; y: number; text: string; color: string }) {
  const w = text.length * 13 + 26;
  return <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-18} width={w} height={36} rx={10} fill={color} />
    <text y={7} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={20} fill="#0b1016">{text}</text>
  </g>;
}

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** The growing HLD diagram. `mode` picks what is lit: the build-up, a ghost preview, or the full recap. */
function Diagram({ c, t, mode }: { c: BlinkitCues; t: number; mode: "ghost" | "build" | "recap" }) {
  const ghost = mode === "ghost", recap = mode === "recap";
  const at = (name: keyof typeof N): number => ({
    app: c.geo, gw: c.geo + .25, svc: c["geo.0"] + .6, r1: c["geo.1"], cat: c.catalog, r2: c["catalog.2"], db: c["catalog.2"] + .3,
    ord: c.atomic, trk: c.track, rider: c["events.1"], pick: c["events.1"] + .15, note: c["events.1"] + .3,
  } as Record<string, number>)[name] ?? 0;
  const ghostS = (k: number) => out((t - .15 - k * .07) / .3);
  const order = Object.keys(N) as (keyof typeof N)[];
  const s = (name: keyof typeof N) => ghost ? ghostS(order.indexOf(name)) : recap ? 1 : out((t - at(name)) / .35);
  // focus: which boxes are lit in each beat (others dim)
  const focus: (keyof typeof N)[] = recap || ghost ? order
    : t >= c.track ? ["rider", "trk", "app"]
    : t >= c.events ? ["ord", "rider", "pick", "note"]
    : t >= c.catalog ? ["cat", "r2", "db"]
    : ["app", "gw", "svc", "r1"];
  const dim = (name: keyof typeof N) => ghost ? .5 : focus.includes(name) ? 1 : .4;
  const glow = (name: keyof typeof N) => !ghost && !recap && focus.includes(name) ? 1 : 0;
  const kafkaS = ghost ? ghostS(12) : recap ? 1 : out((t - c.events) / .4);
  const kafkaGlow = !ghost && !recap && t >= c.events && t < c.track;
  const e = (a: number) => ghost ? ghostS(13) : recap ? 1 : out((t - a) / .4);
  const edgeDim = ghost ? .5 : 1;

  // flows
  const placed = clamp((t - c["events.0"] - .3) / .9), fan = clamp((t - c["events.1"] - .3) / .9);
  const ping = ((t * 1.1) % 1);
  const ws = t >= c["track.1"] && !recap;
  const badges: [number, number, string][] = [[N.svc.x + 118, N.svc.y - 42, "①"], [N.db.x + 66, N.db.y - 40, "②"], [KAFKA.x1 - 30, KAFKA.y - 34, "③"], [N.db.x, N.db.y + 66, "④"]];

  return <g>
    {/* edges */}
    <Edge d={`M ${N.app.x + 110} ${N.app.y} H ${N.gw.x - 122}`} s={e(c.geo + .2)} dim={edgeDim} />
    <Edge d={`M ${N.gw.x} ${N.gw.y + 42} C ${N.gw.x} 780, ${N.svc.x} 760, ${N.svc.x} ${N.svc.y - 46}`} s={e(c["geo.0"] + .5)} dim={edgeDim} />
    <Edge d={`M ${N.gw.x} ${N.gw.y + 42} V ${N.cat.y - 46}`} s={e(c.catalog)} dim={edgeDim} />
    <Edge d={`M ${N.gw.x} ${N.gw.y + 42} C ${N.gw.x} 780, ${N.ord.x} 760, ${N.ord.x} ${N.ord.y - 46}`} s={e(c.atomic)} dim={edgeDim} />
    <Edge d={`M ${N.svc.x} ${N.svc.y + 42} V ${N.r1.y - 54}`} s={e(c["geo.1"])} dim={edgeDim} />
    <Edge d={`M ${N.cat.x - 40} ${N.cat.y + 42} L ${N.r2.x} ${N.r2.y - 54}`} s={e(c["catalog.2"])} dim={edgeDim} />
    <Edge d={`M ${N.cat.x + 40} ${N.cat.y + 42} L ${N.db.x} ${N.db.y - 54}`} s={e(c["catalog.2"] + .3)} dim={edgeDim} />
    <Edge d={`M ${N.ord.x - 60} ${N.ord.y + 42} C ${N.ord.x - 60} 1000, ${N.db.x + 120} 1020, ${N.db.x + 72} ${N.db.y}`} s={e(c.atomic)} dim={edgeDim} color={G} />
    <Edge d={`M ${N.ord.x + 40} ${N.ord.y + 42} V ${KAFKA.y - 36}`} s={e(c.events)} dim={edgeDim} />
    {(["rider", "pick", "note"] as const).map((k, i) =>
      <Edge key={k} d={`M ${N[k].x} ${KAFKA.y + 34} V ${N[k].y - 46}`} s={e(c["events.1"] + i * .15)} dim={edgeDim} />)}
    <Edge d={`M ${N.rider.x - 100} ${N.rider.y - 20} L ${N.trk.x + 50} ${N.trk.y + 46}`} s={e(c.track)} dim={edgeDim} color={PURPLE} />
    <Edge d={`M ${N.trk.x - 85} ${N.trk.y} H 48 V ${N.app.y} H ${N.app.x - 114}`} s={e(c["track.1"])} dim={edgeDim} color={PURPLE} dash="14 10" />

    {/* kafka bar */}
    {kafkaS > 0 && <g opacity={(ghost ? .5 : 1) * clamp(kafkaS * 2)}>
      {kafkaGlow && <rect x={KAFKA.x0 - 10} y={KAFKA.y - 44} width={KAFKA.x1 - KAFKA.x0 + 20} height={88} rx={24} fill={Y} opacity={.22} />}
      <rect x={KAFKA.x0} y={KAFKA.y - 34} width={(KAFKA.x1 - KAFKA.x0) * kafkaS} height={68} rx={18} fill="#141c25" stroke={Y} strokeWidth={4} />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={KAFKA.x0 + 200 + k * 62} y={KAFKA.y - 18} width={46} height={36} rx={6} fill={Y} opacity={(.2 + .12 * k) * kafkaS} />)}
      <text x={KAFKA.x0 + 28} y={KAFKA.y + 10} className="ub-svgtxt" fontSize={28} fill={INK}>Kafka</text>
    </g>}

    {order.map((k) => <Box key={k} n={N[k]} s={s(k)} dim={dim(k)} glow={glow(k)} />)}

    {/* geo: location → cell → store */}
    {mode === "build" && <>
      <Chip x={N.svc.x + 270} y={N.svc.y} size={22} text="📍 → geohash tdr1y" color={Y} opacity={vis(t, c["geo.0"] + .9, c.catalog)} />
      <Chip x={N.r1.x + 30} y={N.r1.y + 78} size={22} text="tdr1y → Store 12" color={Y} opacity={vis(t, c["geo.1"] + .4, c.catalog)} />
      <Chip x={N.app.x} y={N.app.y - 70} size={22} text="Store 12 ✓" color={G} opacity={vis(t, c["geo.2"] + .3, c.catalog)} />
      {/* catalog per store */}
      <g opacity={vis(t, c["catalog.1"], c.race)}>
        <Chip x={880} y={655} size={22} text="Store 12 · 🥛 🍞 🥚" color={BLUE} />
        <Chip x={880} y={725} size={22} text="Store 31 · 🍌 🧃 🥛" color={MUTED} />
      </g>
      <Chip x={N.r2.x - 10} y={N.r2.y + 80} size={21} text="store12:milk = 1" color={BLUE} opacity={vis(t, c["catalog.2"] + .5, c.race)} />
      <Chip x={N.db.x + 60} y={N.db.y + 140} size={20} text="source of truth" color={MUTED} opacity={vis(t, c["catalog.2"] + .8, c.race)} />
      {/* events: one event, three consumers in parallel */}
      {placed > 0 && placed < 1 && <Token x={N.ord.x + 40} y={lerp(N.ord.y + 50, KAFKA.y, inOut(placed))} text="ORDER_PLACED" color={G} />}
      {fan > 0 && fan < 1 && (["rider", "pick", "note"] as const).map((k) =>
        <Token key={k} x={N[k].x} y={lerp(KAFKA.y, N[k].y - 50, inOut(fan))} text="EVENT" color={Y} />)}
      <Chip x={N.pick.x} y={N.pick.y + 80} size={22} text="⚡ parallel" color={G} opacity={vis(t, c["events.1"] + 1.2, c.track)} />
      <Chip x={N.rider.x} y={N.rider.y + 80} size={22} text="assigned ✓" color={G} opacity={vis(t, c["events.2"] + .5, c.track)} />
      {/* tracking: GPS pings, WebSocket push */}
      {t > c.track && <circle cx={N.rider.x} cy={N.rider.y} r={60 + ping * 70} fill="none" stroke={PURPLE} strokeWidth={4} opacity={(1 - ping) * vis(t, c.track, c.scale)} />}
      {ws && [0, 1, 2, 3].map((k) => {
        const p = ((t - c["track.1"]) * .6 + k / 4) % 1;
        const path = [[N.trk.x - 85, N.trk.y], [48, N.trk.y], [48, N.app.y], [N.app.x - 110, N.app.y]];
        const seg = p * 3, i = Math.min(2, Math.floor(seg)), f = seg - i;
        return <circle key={k} cx={lerp(path[i][0], path[i + 1][0], f)} cy={lerp(path[i][1], path[i + 1][1], f)} r={9} fill={PURPLE} opacity={vis(t, c["track.1"], c.scale)} />;
      })}
      <Chip x={250} y={N.app.y - 70} size={22} text="WebSocket push ⚡" color={PURPLE} opacity={vis(t, c["track.1"] + .3, c.scale)} />
    </>}
    {recap && badges.map(([x, y, b], k) => <g key={k} style={pop(t, c["rule.0"] + .4 + k * .55)}>
      <circle cx={x} cy={y} r={24} fill={Y} /><text x={x} y={y + 9} textAnchor="middle" className="ub-svgtxt" fontSize={26} fill="#0b1016">{b}</text>
    </g>)}
  </g>;
}

const rnd = seeded(23);
const STORES: [number, number][] = [[230, 760], [520, 700], [820, 780], [330, 1010], [640, 960], [900, 1060], [210, 1270], [500, 1240], [780, 1300]];
const HOMES = Array.from({ length: 46 }, () => [90 + rnd() * 900, 640 + rnd() * 780] as const);
const HOME: [number, number] = [575, 1110];

/** Dark stores: one big warehouse is replaced by many small stores, each serving 2-3 km. */
function CityScene({ c, t }: { c: BlinkitCues; t: number }) {
  const o = vis(t, c.stores, c.geo, .35);
  if (o <= 0) return null;
  const big = vis(t, c.stores + .1, c["stores.1"] + .3), cross = clamp((t - c["stores.0"] - 1.1) / .3);
  const many = (k: number) => out((t - c["stores.1"] - .2 - k * .09) / .35);
  const link = clamp((t - c["stores.2"] - .4) / .5);
  const near = STORES[4];
  return <g opacity={o}>
    {Array.from({ length: 7 }, (_, i) => <path key={`h${i}`} d={`M 40 ${660 + i * 125} H 1040`} stroke="#1a232d" strokeWidth={10} />)}
    {Array.from({ length: 6 }, (_, i) => <path key={`v${i}`} d={`M ${110 + i * 175} 620 V 1430`} stroke="#1a232d" strokeWidth={10} />)}
    {HOMES.map(([x, y], i) => <rect key={i} x={x - 7} y={y - 7} width={14} height={14} rx={3} fill="#3a4654" />)}
    {big > 0 && <g opacity={big}>
      <rect x={340} y={900} width={400} height={200} rx={20} fill="#141c25" stroke={MUTED} strokeWidth={4} />
      <text x={540} y={1010} textAnchor="middle" className="ub-svgtxt" fontSize={34} fill={INK}>🏭 1 big warehouse</text>
      {cross > 0 && <g stroke={RED} strokeWidth={12} strokeLinecap="round" opacity={cross}><line x1={380} y1={880} x2={700} y2={1120} /><line x1={700} y1={880} x2={380} y2={1120} /></g>}
    </g>}
    {STORES.map(([x, y], k) => {
      const m = many(k); if (m <= 0) return null;
      return <g key={k} opacity={m}>
        <circle cx={x} cy={y} r={125 * m} fill={Y} fillOpacity={.06} stroke={Y} strokeOpacity={.5} strokeWidth={3} strokeDasharray="10 9" />
        <rect x={x - 26} y={y - 22} width={52} height={44} rx={10} fill={Y} />
        <text x={x} y={y + 10} textAnchor="middle" fontSize={26}>🏪</text>
      </g>;
    })}
    <Chip x={near[0] + 140} y={near[1] - 90} size={24} text="2–3 km" color={Y} opacity={vis(t, c["stores.1"] + 1.4, c.geo)} />
    {t > c["stores.2"] && <g style={pop(t, c["stores.2"] + .1)}>
      <circle cx={HOME[0]} cy={HOME[1]} r={20} fill={INK} /><text x={HOME[0]} y={HOME[1] + 8} textAnchor="middle" fontSize={22}>🏠</text>
    </g>}
    {link > 0 && <line x1={HOME[0]} y1={HOME[1]} x2={lerp(HOME[0], near[0], link)} y2={lerp(HOME[1], near[1], link)} stroke={G} strokeWidth={7} strokeDasharray="2 14" strokeLinecap="round" />}
    <Chip x={540} y={1400} size={26} text="user → sahi store ?" color={G} opacity={vis(t, c["stores.2"] + .6, c.geo)} />
  </g>;
}

/** Requirements as three cards that tick in. */
function ReqScene({ c, t }: { c: BlinkitCues; t: number }) {
  const o = vis(t, c.req, c.stores, .35);
  if (o <= 0) return null;
  const rows: [string, string, number][] = [["📍", "Nearby store ka saaman", c["req.0"]], ["⏱", "~10 min delivery", c["req.1"]], ["🚫", "Never oversell", c["req.2"]]];
  return <g opacity={o}>
    {rows.map(([icon, text, at], k) => {
      const s = out((t - at - .1) / .35), tick = clamp((t - at - .6) / .25), y = 800 + k * 190;
      return s > 0 && <g key={k} opacity={s} transform={`translate(${(1 - s) * 60} 0)`}>
        <rect x={110} y={y - 70} width={860} height={140} rx={30} fill="#141c25" stroke={k === 2 ? Y : "#2a3644"} strokeWidth={4} />
        <text x={170} y={y + 18} fontSize={54}>{icon}</text>
        <text x={260} y={y + 16} className="ub-svgtxt" fontSize={44} fill={INK}>{text}</text>
        <circle cx={900} cy={y} r={34} fill={G} opacity={tick} /><text x={900} y={y + 13} textAnchor="middle" className="ub-svgtxt" fontSize={38} fill="#0b1016" opacity={tick}>✓</text>
      </g>;
    })}
  </g>;
}

function Phone({ x, y, label, state }: { x: number; y: number; label: string; state: "" | "ok" | "bad" | "oos" }) {
  const col = state === "ok" ? G : state === "bad" ? RED : state === "oos" ? "#f0a23c" : INK;
  return <g transform={`translate(${x} ${y})`}>
    <rect x={-70} y={-120} width={140} height={240} rx={26} fill="#eef2f6" />
    <rect x={-58} y={-102} width={116} height={190} rx={14} fill="#0b1016" />
    <text y={-40} textAnchor="middle" fontSize={44}>🥛</text>
    <text y={16} textAnchor="middle" className="ub-svgtxt" fontSize={22} fill={MUTED}>{label}</text>
    {state && <g style={{ transformBox: "fill-box" }}>
      <rect x={-52} y={34} width={104} height={40} rx={10} fill={col} />
      <text y={62} textAnchor="middle" className="ub-svgtxt" fontSize={state === "oos" ? 16 : 22} fill="#0b1016">{state === "ok" ? "✓ PAID" : state === "bad" ? "✗ CANCEL" : "OUT OF STOCK"}</text>
    </g>}
  </g>;
}

/** Race: two checkouts on the last milk packet, then the atomic conditional update. */
function RaceScene({ c, t }: { c: BlinkitCues; t: number }) {
  const o = vis(t, c.race, c.events, .35);
  if (o <= 0) return null;
  const fix = t >= c.atomic;
  const A: [number, number] = [210, 1250], B: [number, number] = [870, 1250], S: [number, number] = [540, 960];
  const hit = clamp((t - c["race.1"] - .3) / .6);
  const bothOk = !fix && t > c["race.2"] - .2, cancel = !fix && t > c["race.2"] + 1.2;
  const win = fix && t > c["atomic.2"] + .1, lose = fix && t > c["atomic.2"] + .6, release = fix && t > c["atomic.3"] + .3;
  const stock = !fix ? (bothOk ? -1 : 1) : release ? 1 : win ? 0 : 1;
  const stockCol = stock < 0 ? RED : stock === 0 ? MUTED : G;
  const code = vis(t, c["atomic.0"] + .3, c.events);
  const fixHit = clamp((t - c["atomic.1"] - .2) / .6);
  return <g opacity={o}>
    {code > 0 && <g opacity={code}>
      <rect x={70} y={630} width={940} height={170} rx={24} fill="#0f151c" stroke={G} strokeWidth={4} />
      <text x={110} y={690} className="ub-svgtxt ub-mono" fontSize={30} fill={INK}>UPDATE stock SET qty = qty - 1</text>
      <text x={110} y={735} className="ub-svgtxt ub-mono" fontSize={30} fill={INK}>WHERE store = 12 AND item = 'milk'</text>
      <text x={110} y={780} className="ub-svgtxt ub-mono" fontSize={30} fill={G}>  AND qty {">"} 0</text>
    </g>}
    <g transform={`translate(${S[0]} ${S[1]})`}>
      <rect x={-200} y={-90} width={400} height={180} rx={28} fill="#141c25" stroke={stockCol} strokeWidth={5} />
      <text x={-150} y={-30} className="ub-svgtxt" fontSize={26} fill={MUTED}>STORE 12 · 🥛 MILK</text>
      <text x={0} y={62} textAnchor="middle" className="ub-svgtxt" fontSize={84} fill={stockCol}>{stock}</text>
      <text x={110} y={56} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill={MUTED}>in stock</text>
    </g>
    {(fix ? [[A, fixHit, G], [B, fixHit, "#f0a23c"]] as const : [[A, hit, INK], [B, hit, INK]] as const).map(([[px, py], p, col], k) =>
      p > 0 && p < 1 && <circle key={k} cx={lerp(px, S[0] + (k ? 120 : -120), p)} cy={lerp(py - 130, S[1] + 90, p)} r={14} fill={col} />)}
    {[A, B].map(([px, py], k) => <line key={k} x1={px} y1={py - 125} x2={S[0] + (k ? 120 : -120)} y2={S[1] + 92} stroke="#2a3644" strokeWidth={4} strokeDasharray="8 10" />)}
    <Phone x={A[0]} y={A[1]} label="User A" state={fix ? (win ? "ok" : "") : bothOk ? "ok" : ""} />
    <Phone x={B[0]} y={B[1]} label="User B" state={fix ? (lose ? "oos" : "") : cancel ? "bad" : bothOk ? "ok" : ""} />
    <Chip x={540} y={1250} size={26} text="same second ⚡" color={Y} opacity={vis(t, c["race.1"] + .2, c.atomic)} />
    <Chip x={540} y={1250} size={26} text="ek hi jeetega ✓" color={G} opacity={vis(t, c["atomic.2"] + .3, c["atomic.3"])} />
    <Chip x={540} y={1250} size={26} text="payment fail → +1 release ↺" color={BLUE} opacity={vis(t, c["atomic.3"] + .2, c.events)} />
  </g>;
}

/** Scale: shard by store ID; one area spikes, only its shard is busy. */
function ScaleScene({ c, t }: { c: BlinkitCues; t: number }) {
  const o = vis(t, c.scale, c.rule, .35);
  if (o <= 0) return null;
  const spike = clamp((t - c["scale.1"] - .4) / .4);
  const shards = ["Stores 1–700", "701–1400", "1401–2100", "2101–2800"];
  return <g opacity={o}>
    <rect x={390} y={660} width={300} height={84} rx={20} fill="#141c25" stroke={INK} strokeWidth={3.5} />
    <text x={540} y={712} textAnchor="middle" className="ub-svgtxt" fontSize={28} fill={INK}>route by store_id</text>
    {shards.map((label, k) => {
      const x = 165 + k * 250, hot = k === 2 ? spike : 0, s = out((t - c.scale - .3 - k * .12) / .35);
      const col = hot > .5 ? RED : [Y, BLUE, G, PURPLE][k];
      return s > 0 && <g key={k} opacity={s}>
        <path d={`M 540 744 C 540 820, ${x} 820, ${x} 900`} fill="none" stroke={hot > .5 ? RED : "#3a4654"} strokeWidth={hot > .5 ? 7 : 4} markerEnd="url(#bk-arrow)" />
        {hot > 0 && <ellipse cx={x} cy={1010} rx={120} ry={130} fill={RED} opacity={.2 * hot} />}
        <path d={`M ${x - 95} 930 V 1090 A 95 22 0 0 0 ${x + 95} 1090 V 930`} fill="#141c25" stroke={col} strokeWidth={5} />
        <ellipse cx={x} cy={930} rx={95} ry={22} fill="#1d2833" stroke={col} strokeWidth={5} />
        <text x={x} y={1020} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill={INK}>{`Shard ${k + 1}`}</text>
        <text x={x} y={1140} textAnchor="middle" className="ub-svgtxt" fontSize={20} fill={MUTED}>{label}</text>
        {Array.from({ length: 6 }, (_, j) => {
          const h = hot > 0 ? 30 + 110 * hot * (.5 + .5 * Math.abs(Math.sin(t * 6 + j))) : 18 + 10 * Math.abs(Math.sin(t * 2 + j + k));
          return <rect key={j} x={x - 66 + j * 23} y={1300 - h} width={16} height={h} rx={4} fill={col} opacity={.8} />;
        })}
      </g>;
    })}
    <Chip x={665} y={1360} size={26} text="🎉 party night spike" color={RED} opacity={vis(t, c["scale.1"] + .5, c.rule)} />
  </g>;
}

export function BlinkitHldFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => blinkitCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c["rule.2"] - .05;
  const scene = blinkitScene(c, t).name;
  const flash = [c.req, c.stores, c.geo, c.race, c.events, c.scale, c.rule].reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const ghostO = vis(t, -1, c.req, .3);
  const buildO = vis(t, c.geo, c.race, .35) + vis(t, c.events, c.scale, .35);
  const recapO = clamp((t - c.rule) / .35);
  const line = (at: number, until: number, children: ReactNode, className = "") => <Shot t={t} at={at} until={until} className={className}>{children}</Shot>;

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark ub bk">
    <svg className="ub-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="2D motion graphic: a high-level design for a Blinkit-style delivery app builds box by box. Requirements tick in; one big warehouse is replaced by many dark stores with small service circles; App, API Gateway, Serviceability with a Redis geohash-to-store cache, Catalog with Redis and a stock database appear; two users race for the last milk packet and the stock goes to minus one, then an atomic conditional update lets only one win; an order event goes to Kafka and fans out to rider, picker and notify in parallel; the rider's location reaches the app over a WebSocket; data is sharded by store ID and one shard spikes; the full diagram is recapped.">
      <defs>
        <marker id="bk-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8a97a6" /></marker>
      </defs>
      {ghostO > 0 && <g opacity={ghostO}><Diagram c={c} t={t} mode="ghost" /></g>}
      <ReqScene c={c} t={t} />
      <CityScene c={c} t={t} />
      {buildO > 0 && <g opacity={Math.min(1, buildO)}><Diagram c={c} t={t} mode="build" /></g>}
      <RaceScene c={c} t={t} />
      <ScaleScene c={c} t={t} />
      {recapO > 0 && t < ends + .4 && <g opacity={recapO * (1 - clamp((t - ends) / .4))}><Diagram c={c} t={t} mode="recap" /></g>}
    </svg>
    <div className="motion-vignette" />

    {/* 1 · hook */}
    <NewsHook t={t} at={-.4} until={c["hook.1"] - .05} title="Design Blinkit" emoji="🛵" kicker="HLD · 60 SECONDS" y={300} />
    {line(c["hook.1"] + .05, c.req - .05, <><small>60 SECOND MEIN</small><strong>Yeh <em>diagram</em> 👇</strong></>)}

    {/* 2 · requirements */}
    {line(c.req + .05, c.stores - .05, <><small>STEP 1</small><strong><em>Requirements</em></strong></>)}

    {/* 3 · dark stores */}
    {line(c.stores + .05, c["stores.1"] - .05, <><small>PEHLA DECISION</small><strong>1 bada warehouse <em>✗</em></strong></>, "oc-flow")}
    {line(c["stores.1"] + .05, c["stores.2"] - .05, <><small>HAR AREA MEIN</small><strong>Chhota <em>dark store</em></strong></>, "oc-flow")}
    {line(c["stores.2"] + .05, c.geo - .05, <><small>SYSTEM KA KAAM</small><strong>User → <em>sahi store</em></strong></>, "oc-flow")}

    {/* 4 · serviceability */}
    {line(c.geo + .05, c["geo.1"] - .05, <><small>SERVICEABILITY</small><strong>Location → <em>geohash</em></strong></>, "oc-flow")}
    {line(c["geo.1"] + .05, c["geo.2"] - .05, <><small>CACHE</small><strong>Cell → store in <em>Redis</em></strong></>, "oc-flow")}
    {line(c["geo.2"] + .05, c.catalog - .05, <><small>EK LOOKUP</small><strong>Store <em>mil gaya</em> ✓</strong></>)}

    {/* 5 · catalog */}
    {line(c.catalog + .05, c["catalog.1"] - .05, <><small>CATALOG SERVICE</small><strong><em>Per store</em></strong></>)}
    {line(c["catalog.1"] + .05, c["catalog.2"] - .05, <><small>SAME APP</small><strong>Alag <em>catalog</em></strong></>)}
    {line(c["catalog.2"] + .05, c.race - .05, <><small>STOCK</small><strong>Redis read · <em>DB</em> truth</strong></>, "oc-flow")}

    {/* 6 · race */}
    {line(c.race + .05, c["race.1"] - .05, <><small>AB TWIST</small><strong>Last <em>1</em> doodh 🥛</strong></>)}
    {line(c["race.1"] + .05, c["race.2"] - .05, <><small>DO LOG · SAME SECOND</small><strong><em>Checkout</em> ⚡</strong></>)}
    {line(c["race.2"] + .05, c.atomic - .05, <><small>DONO CONFIRM?</small><strong><em>Overselling</em> ✗</strong></>)}

    {/* 7 · atomic */}
    {line(c.atomic + .05, c["atomic.2"] - .05, <><small>FIX</small><strong><em>Atomic</em> reserve</strong></>)}
    {line(c["atomic.2"] + .05, c["atomic.3"] - .05, <><small>EK JEETEGA</small><strong>Doosra: <em>out of stock</em></strong></>, "oc-flow")}
    {line(c["atomic.3"] + .05, c.events - .05, <><small>PAYMENT FAIL</small><strong>Stock <em>release</em> ↺</strong></>)}

    {/* 8 · events */}
    {line(c.events + .05, c["events.1"] - .05, <><small>ORDER CONFIRM</small><strong><em>Kafka</em> event</strong></>)}
    {line(c["events.1"] + .05, c["events.2"] - .05, <><small>PICKER · RIDER · NOTIFY</small><strong>Teeno <em>parallel</em></strong></>, "oc-flow")}
    {line(c["events.2"] + .05, c.track - .05, <><small>PACKING KE SAATH</small><strong>Rider <em>assign</em> ✓</strong></>, "oc-flow")}

    {/* 9 · tracking */}
    {line(c.track + .05, c["track.1"] - .05, <><small>RIDER KA PHONE</small><strong>Location <em>ping</em> 📍</strong></>, "oc-flow")}
    {line(c["track.1"] + .05, c.scale - .05, <><small>LIVE MAP</small><strong><em>WebSocket</em> push</strong></>)}

    {/* 10 · scale */}
    {line(c.scale + .05, c["scale.1"] - .05, <><small>SCALE</small><strong>Shard by <em>store ID</em></strong></>, "oc-flow")}
    {line(c["scale.1"] + .05, c.rule - .05, <><small>EK AREA SPIKE</small><strong>Sirf <em>uska</em> shard</strong></>, "oc-flow")}

    {/* 11 · recap */}
    {line(c.rule + .05, ends - .05, <><small>RECAP</small><strong>Yahi <em>HLD</em> banao</strong></>)}

    <EndCard t={t} at={ends} follow={c.sub} kicker="COMMENT KARO" question={<>Agla <em>system</em> kaunsa?</>} ask="💬 Comment karo" footer="SYSTEM DESIGN · SUDOENGINEER" platform="youtube" />

    {t < ends && t > c.req && <div className="ub-src">HLD · DESIGN EXERCISE</div>}
    {(scene === "hld" || scene === "recap" || scene === "scale" || scene === "race") && t < ends && <div className="ub-note">SIMPLIFIED · ILLUSTRATIVE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
