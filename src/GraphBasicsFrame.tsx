import { useMemo, type ReactNode } from "react";
import { Shot, back } from "./motion/Kinetic";
import { EndCard, ProofCard, silentSegment } from "./motion/Story";
import { clamp, inOut, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type GbCues, gbCues, gbScene } from "./gbModel";
import { Chip, lerp, vis } from "./BlinkitHldFrame";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import "./uberGeo.css";
import "./blinkitHld.css";

// "Graph Basics" (DSA graph series, part 1): a DSA-restart hook, then one running 5-node graph that changes role per
// beat: dots → Facebook-style objects (TAO paper proof) → follow arrows → city roads with distances → a path and a
// cycle → Course Schedule → adjacency list and matrix → a BFS teaser. The follow, map and course examples are illustrative.
export const Y = "#ffd23f", G = "#3ee08a", BLUE = "#4f9dff", PURPLE = "#a78bfa", RED = "#ff5a5f", ORANGE = "#ff9f43";
export const INK = "#eef2f6", MUTED = "#8a97a6", LINE = "#5d7a96", PANEL = "#111a24";
const PROOF = "/proof/graph-basics/";
type P = { c: GbCues; t: number };
export type K = "A" | "B" | "C" | "D" | "E";
export type Pt = { x: number; y: number };

export const KEYS: K[] = ["A", "B", "C", "D", "E"];
export const AT: Record<K, Pt> = { A: { x: 230, y: 870 }, B: { x: 650, y: 870 }, C: { x: 230, y: 1240 }, D: { x: 650, y: 1240 }, E: { x: 890, y: 1055 } };
export const HUE: Record<K, string> = { A: Y, B: BLUE, C: G, D: PURPLE, E: ORANGE };
export const EDGES: [K, K][] = [["A", "B"], ["A", "C"], ["B", "C"], ["B", "D"], ["C", "D"], ["D", "E"]];
const KM = [12, 7, 9, 6, 4, 5];
const NEIGHBOURS: Record<K, K[]> = { A: ["B", "C"], B: ["A", "C", "D"], C: ["A", "B", "D"], D: ["B", "C", "E"], E: ["D"] };
export const R = 50;
const has = (k: K, e: [K, K]) => e[0] === k || e[1] === k;
export const mid = (a: Pt, b: Pt, p = .5): Pt => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) });

/** Scale-pop around a point (SVG transforms scale around the origin, so translate first). */
export function popAt(t: number, at: number, p: Pt) {
  const s = .55 + .45 * back((t - at) / .4);
  return { opacity: clamp((t - at) / .15), transform: `translate(${p.x} ${p.y}) scale(${s}) translate(${-p.x} ${-p.y})` };
}

/** A straight graph edge between two node centres, trimmed to the circles; arrow = 0 none, 1 at b, 2 both ends. */
export function Link({ a, b, s = 1, color = LINE, w = 5, arrow = 0, dash, opacity = 1 }: { a: Pt; b: Pt; s?: number; color?: string; w?: number; arrow?: 0 | 1 | 2; dash?: string; opacity?: number }) {
  if (s <= 0 || opacity <= 0) return null;
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const tip0 = { x: a.x + ux * (R + 6), y: a.y + uy * (R + 6) }, tip1 = { x: b.x - ux * (R + 6), y: b.y - uy * (R + 6) };
  const p = out(s);
  const x0 = arrow === 2 ? tip0.x + ux * 18 : tip0.x, y0 = arrow === 2 ? tip0.y + uy * 18 : tip0.y;
  const end = mid(tip0, tip1, p), x1 = arrow >= 1 && p > .98 ? tip1.x - ux * 18 : end.x, y1 = arrow >= 1 && p > .98 ? tip1.y - uy * 18 : end.y;
  const head = (tip: Pt, sx: number, sy: number) => <polygon points={`${tip.x},${tip.y} ${tip.x - sx * 30 - sy * 16},${tip.y - sy * 30 + sx * 16} ${tip.x - sx * 30 + sy * 16},${tip.y - sy * 30 - sx * 16}`} fill={color} />;
  return <g opacity={opacity}>
    <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} />
    {arrow >= 1 && p > .9 && <g opacity={clamp((p - .9) * 10)}>{head(tip1, ux, uy)}</g>}
    {arrow === 2 && p > .9 && <g opacity={clamp((p - .9) * 10)}>{head(tip0, -ux, -uy)}</g>}
  </g>;
}

/** Light pulses running along an edge. */
export function Pulses({ a, b, t, color = INK, n = 2, speed = .55, seed = 0 }: { a: Pt; b: Pt; t: number; color?: string; n?: number; speed?: number; seed?: number }) {
  return <>{Array.from({ length: n }, (_, k) => {
    const p = ((t * speed + seed * .37 + k / n) % 1 + 1) % 1;
    const q = mid(a, b, .12 + .76 * p);
    return <circle key={k} cx={q.x} cy={q.y} r={7} fill={color} opacity={Math.sin(p * Math.PI) * .9} />;
  })}</>;
}

export function GNode({ p, t, at, color, text, sub, glow = 0, size = 44 }: { p: Pt; t: number; at: number; color: string; text: string; sub?: string; glow?: number; size?: number }) {
  if (t < at) return null;
  return <g {...popAt(t, at, p)}>
    {glow > 0 && <circle cx={p.x} cy={p.y} r={R + 22} fill={color} opacity={.55 * glow} filter="url(#gb-glow)" />}
    <circle cx={p.x} cy={p.y} r={R} fill={PANEL} stroke={color} strokeWidth={5} />
    <text x={p.x} y={p.y + size * .36} textAnchor="middle" className="ub-svgtxt" fontSize={size} fill={INK}>{text}</text>
    {sub && <text x={p.x} y={p.y + R + 38} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill={color}>{sub}</text>}
  </g>;
}

function WordStrip({ c, t, ends }: P & { ends: number }) {
  if (t < c["series.2"] || t > ends + .3) return null;
  const words = ["Node", "Edge", "Direction", "Weight", "Cycle", "List"];
  const on = [c["series.2"], c.edges, c.direction, c.weight, c.cycle, c.code];
  return <g opacity={clamp((t - c["series.2"]) / .3) * (1 - clamp((t - ends) / .3))}>
    {words.map((word, k) => {
      const x = 190 + k * 140, active = t >= on[k] && (k + 1 >= on.length || t < on[k + 1]) && t < c.cta, done = t >= on[k] && !active;
      const color = active ? Y : done ? G : MUTED;
      return <g key={word}>
        {active && <rect x={x - 70} y={606} width={140} height={68} rx={34} fill={Y} opacity={.22} />}
        <rect x={x - 64} y={612} width={128} height={56} rx={28} fill="#141c25" stroke={color} strokeWidth={active ? 4 : 2.5} />
        <text x={x} y={648} textAnchor="middle" className="ub-svgtxt" fontSize={k === 2 ? 19 : 22} fill={done || active ? INK : MUTED}>{word}</text>
        {done && <g {...popAt(t, on[k + 1] ?? c.cta, { x: x + 56, y: 614 })}><circle cx={x + 56} cy={614} r={15} fill={G} /><text x={x + 56} y={621} textAnchor="middle" className="ub-svgtxt" fontSize={18} fill="#0b1016">✓</text></g>}
      </g>;
    })}
  </g>;
}

/** Hook: a DSA prep card; Arrays ✓ Strings ✓ Graphs ✗; the progress glitches back to 0; "Is baar nahi" slams GRAPHS in. */
function HookScene({ c, t }: P) {
  const o = vis(t, -1, c.series, .35);
  if (o <= 0) return null;
  const g = c.quit + .5, slam = clamp((t - c["hook.2"]) / .25);
  const glitch = t >= g && t < g + .45;
  const prog = t < g ? .66 * out((t - .2) / .8) : .66 * (1 - clamp((t - g - .3) / .15));
  const rows: [string, boolean][] = [["Arrays", true], ["Strings", true], ["Graphs", false]];
  const jitter = glitch ? Math.sin(t * 95) * 12 : 0;
  return <g opacity={o}>
    <g opacity={1 - .75 * slam} transform={`translate(${jitter} ${slam * 40})`}>
      <rect x={150} y={720} width={780} height={620} rx={40} fill="#141c25" stroke={glitch ? RED : "#2a3644"} strokeWidth={4} />
      <text x={200} y={795} className="ub-svgtxt" fontSize={34} fill={INK}>📚 My DSA prep</text>
      {t >= g && <Chip x={760} y={782} size={24} text="restart #3 🔁" color={RED} bg="#2a1416" opacity={clamp((t - g) / .2)} />}
      {rows.map(([label, ok], k) => {
        const y = 870 + k * 110, at = .2 + k * .2;
        const hi = [c.arrays, c["hook.1"], c.quit][k], lit = vis(t, hi, [c["hook.1"], c.quit, c["hook.2"]][k], .12);
        return <g key={label} {...popAt(t, at, { x: 540, y })}>
          <rect x={190} y={y - 42} width={700} height={84} rx={22} fill={lit > 0 ? "#1d2a38" : PANEL} stroke={lit > 0 ? (ok ? G : RED) : "#24303d"} strokeWidth={3} />
          <text x={230} y={y + 13} className="ub-svgtxt" fontSize={38} fill={INK}>{label}</text>
          <circle cx={840} cy={y} r={26} fill={ok ? G : RED} />
          <text x={840} y={y + 11} textAnchor="middle" className="ub-svgtxt" fontSize={30} fill={ok ? "#0b1016" : "#fff"}>{ok ? "✓" : "✗"}</text>
        </g>;
      })}
      <text x={190} y={1225} className="ub-svgtxt" fontSize={24} fill={MUTED}>progress</text>
      <text x={890} y={1225} textAnchor="end" className="ub-svgtxt ub-mono" fontSize={26} fill={glitch || t > g ? RED : Y}>{Math.round(prog * 100)}%</text>
      <rect x={190} y={1245} width={700} height={30} rx={15} fill="#24303d" />
      <rect x={190} y={1245} width={Math.max(30, 700 * prog)} height={30} rx={15} fill={glitch ? RED : Y} opacity={prog > 0 ? 1 : .3} />
      {glitch && <rect x={190 + 700 * prog * .4} y={1238} width={120} height={8} fill={BLUE} opacity={.8} />}
    </g>
    {slam > 0 && <g opacity={slam} transform={`translate(540 1020) scale(${1.8 - .8 * out(slam)}) translate(-540 -1020)`}>
      <rect x={170} y={920} width={740} height={200} rx={44} fill={Y} opacity={.35} filter="url(#gb-glow)" />
      <rect x={190} y={930} width={700} height={180} rx={40} fill="#141c25" stroke={Y} strokeWidth={6} />
      <text x={540} y={1050} textAnchor="middle" className="ub-svgtxt" fontSize={92} fill={Y}>GRAPHS 🕸️</text>
    </g>}
    <Chip x={540} y={1220} size={28} text="is baar: poora ✓" color={G} opacity={clamp((t - c["hook.2"] - .35) / .3)} />
  </g>;
}

/** Series promise: question cards slide past, then "graph = ? + ?". */
function SeriesScene({ c, t }: P) {
  const o = vis(t, c.series, c["series.2"] + .1, .3);
  if (o <= 0) return null;
  const cards = [["Q1", "Basics"], ["Q2", "BFS"], ["Q3", "🔒"], ["Q4", "🔒"], ["Q5", "🔒"]];
  const lift = clamp((t - c["series.2"] + .4) / .4);
  return <g opacity={o}>
    <g {...popAt(t, c.series + .1, { x: 540, y: 790 })}>
      <rect x={300} y={755} width={480} height={70} rx={35} fill={Y} />
      <text x={540} y={801} textAnchor="middle" className="ub-svgtxt" fontSize={32} fill="#0b1016">DSA · GRAPH SERIES</text>
    </g>
    <g transform={`translate(0 ${-lift * 80})`} opacity={1 - lift}>
      {cards.map(([q, label], k) => {
        const x = 180 + k * 180, at = c.series + .3 + k * .25, slide = out((t - at) / .45);
        const first = k === 0 && t >= c["series.1"];
        return t >= at && <g key={q} transform={`translate(${(1 - slide) * 600} 0)`} opacity={slide}>
          {first && <rect x={x - 92} y={872} width={184} height={226} rx={30} fill={Y} opacity={.4} filter="url(#gb-glow)" />}
          <rect x={x - 80} y={880} width={160} height={210} rx={26} fill="#141c25" stroke={first ? Y : k < 2 ? BLUE : "#2a3644"} strokeWidth={first ? 5 : 3} />
          <text x={x} y={950} textAnchor="middle" className="ub-svgtxt" fontSize={40} fill={k < 2 ? INK : MUTED}>{q}</text>
          <text x={x} y={1030} textAnchor="middle" className="ub-svgtxt" fontSize={label.length > 3 ? 28 : 38} fill={k < 2 ? Y : MUTED}>{label}</text>
        </g>;
      })}
      <Chip x={180} y={1150} size={22} text="start ▶" color={Y} opacity={clamp((t - c["series.1"] - .2) / .3)} />
      <Chip x={540} y={1290} size={34} text="Graph = ? + ?" color={INK} opacity={clamp((t - c["series.1"] - .9) / .3)} />
      <Chip x={540} y={1400} size={22} text="real interview questions, one by one" color={MUTED} opacity={vis(t, c.series + 1.6, c["series.1"] + .2)} />
    </g>
  </g>;
}

/** Edge style per scene. */
type EdgeLook = { color: string; w: number; arrow: 0 | 1 | 2; from: K; to: K; opacity: number; dash?: string; s: number };

/** The running graph: same five nodes, a new role each beat. */
function GraphScene({ c, t, ends }: P & { ends: number }) {
  const o = clamp((t - c["series.2"]) / .2) * (1 - clamp((t - ends) / .4));
  if (o <= 0) return null;
  const sc = gbScene(c, t).name;
  const side = inOut((t - c.code) / .6) * (1 - inOut((t - c.cta) / .6));
  const k = lerp(1, .52, side), tx = lerp(560, 255, side), ty = lerp(1055, 1060, side);
  const cam = 1 + .025 * clamp((t - gbScene(c, t).from) / 8) * (1 - side);
  const dim = 1 - .8 * vis(t, c["proof.1"], c.direction, .3) - .85 * vis(t, c["cycle.2"], c.code, .3);
  const role = (key: K, i: number) => {
    if (sc === "proof") { const m = clamp((t - c.proof - .2) / .3); return m < .5 ? { text: key } : { text: ["👤", "📝", "📷", "👥", "💬"][i], sub: ["user", "post", "photo", "friend", "comment"][i] }; }
    if (sc === "direction") return { text: ["🙋", "⭐", "🙂", "🙂", "🙂"][i], sub: ["you", "creator", "dost", "dost", ""][i] };
    if (sc === "weight") return { text: key, sub: "city" };
    return { text: key };
  };
  // edges: per scene look
  const looks: EdgeLook[] = EDGES.map(([a, b], i) => {
    const base: EdgeLook = { color: LINE, w: 5, arrow: 0, from: a, to: b, opacity: 1, s: 1 };
    if (sc === "series") return { ...base, s: clamp((t - c.edges - .1 - i * .14) / .3) };
    if (sc === "proof") { const dir: [K, K][] = [["A", "B"], ["A", "C"], ["B", "C"], ["D", "B"], ["D", "C"], ["D", "E"]]; return { ...base, from: dir[i][0], to: dir[i][1], arrow: t > c.proof + .3 ? 1 : 0, color: "#7b93ad" }; }
    if (sc === "direction") return { ...base, opacity: .22 };
    if (sc === "weight") return { ...base, color: "#33404e", w: 16 };
    if (sc === "code") { const lit = codeRow(c, t); return { ...base, color: lit && has(lit, EDGES[i]) ? Y : LINE, w: lit && has(lit, EDGES[i]) ? 7 : 5 }; }
    if (sc === "next") { const lvl = [1, 1, -1, 2, -1, 3][i]; const on = lvl > 0 && t >= c.cta + .2 + lvl * .4; return { ...base, color: on ? Y : LINE, w: on ? 7 : 5, opacity: lvl > 0 ? 1 : .5 }; }
    return base;
  });
  const glowOf = (key: K, i: number) => {
    if (sc === "series") return .7 * (1 - clamp((t - c["series.2"] - .5 - i * .15) / .6)) + .25;
    if (sc === "code") { const lit = codeRow(c, t); return lit === key ? 1 : lit && NEIGHBOURS[lit].includes(key) ? .45 : 0; }
    if (sc === "next") { const lvl = { A: 0, B: 1, C: 1, D: 2, E: 3 }[key]; return t >= c.cta + .2 + lvl * .4 ? 1 : 0; }
    if (sc === "cycle" && t < c["cycle.1"]) { const order = ["A", "B", "D"].indexOf(key); return order >= 0 && t >= c["cycle.0"] + .3 + order * .35 ? 1 : 0; }
    if (sc === "direction" && key === "B" && t >= c["direction.3"]) return clamp((t - c["direction.3"] - .3) / 1);
    return 0;
  };
  const colorOf = (key: K) => {
    if (sc === "cycle" && t < c["cycle.1"] && ["A", "B", "D"].includes(key) && glowOf(key, 0) > 0) return G;
    if (sc === "cycle" && t >= c["cycle.1"] && ["B", "C", "D"].includes(key)) return ORANGE;
    if (sc === "weight" && t >= c["weight.3"] + 1.7 && ["A", "C", "D"].includes(key)) return Y;
    return HUE[key];
  };
  return <g opacity={o * Math.max(.1, dim)} transform={`translate(${tx} ${ty}) scale(${k * cam}) translate(-560 -1055)`}>
    {sc === "weight" && <MapBack t={t} at={c.weight} />}
    {looks.map((l, i) => <g key={i}>
      <Link a={AT[l.from]} b={AT[l.to]} s={l.s} color={l.color} w={l.w} arrow={l.arrow} opacity={l.opacity} />
      {sc === "weight" && <Link a={AT[l.from]} b={AT[l.to]} color="#ffffff30" w={2} dash="14 14" />}
      {(sc === "series" && l.s >= 1 || sc === "code" || sc === "next") && <Pulses a={AT[l.from]} b={AT[l.to]} t={t} seed={i} color={l.color === Y ? Y : "#bcd3ea"} />}
      {sc === "proof" && l.arrow === 1 && <Pulses a={AT[l.from]} b={AT[l.to]} t={t} seed={i} n={1} speed={.8} color={BLUE} />}
    </g>)}
    {sc === "proof" && <>
      <EdgeLabel p={mid(AT.A, AT.B)} text="posted" t={t} at={c.proof + .5} />
      <EdgeLabel p={mid(AT.D, AT.B)} text="liked" t={t} at={c.proof + .7} dx={56} />
      <EdgeLabel p={mid(AT.D, AT.E)} text="wrote" t={t} at={c.proof + .9} dy={60} />
    </>}
    {sc === "direction" && <DirectionLayer c={c} t={t} />}
    {sc === "weight" && <WeightLayer c={c} t={t} />}
    {sc === "cycle" && <CycleLayer c={c} t={t} />}
    {sc === "next" && [0, 1, 2].map((r) => {
      const p = ((t - c.cta - .2) * .7 + r / 3) % 1;
      return t > c.cta + .2 && <circle key={r} cx={AT.A.x} cy={AT.A.y} r={R + p * 520} fill="none" stroke={Y} strokeWidth={4} opacity={(1 - p) * .55} />;
    })}
    {KEYS.map((key, i) => {
      const r = role(key, i);
      return <GNode key={key} p={AT[key]} t={t} at={c["series.2"] + .1 + i * .15} color={colorOf(key)} text={r.text} sub={r.sub} glow={glowOf(key, i)} size={r.text.length > 1 ? 46 : 44} />;
    })}
    {sc === "direction" && t >= c["direction.3"] && <g {...popAt(t, c["direction.3"] + 1.2, { x: AT.B.x + 52, y: AT.B.y - 52 })}>
      <circle cx={AT.B.x + 52} cy={AT.B.y - 52} r={30} fill={Y} />
      <text x={AT.B.x + 52} y={AT.B.y - 40} textAnchor="middle" className="ub-svgtxt" fontSize={34} fill="#0b1016">4</text>
    </g>}
    {sc === "weight" && t >= c.weight + .2 && KEYS.map((key, i) => <text key={key} x={AT[key].x} y={AT[key].y - R - 14} textAnchor="middle" fontSize={40} {...popAt(t, c.weight + .3 + i * .1, { x: AT[key].x, y: AT[key].y - R - 30 })}>📍</text>)}
  </g>;
}

function EdgeLabel({ p, text, t, at, dx = 0, dy = -22, color = MUTED }: { p: Pt; text: string; t: number; at: number; dx?: number; dy?: number; color?: string }) {
  if (t < at) return null;
  return <text x={p.x + dx} y={p.y + dy} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={24} fill={color} opacity={clamp((t - at) / .25)}>{text}</text>;
}

/** The node being read in the adjacency list right now (rows type in one by one, then "A" stays lit). */
function codeRow(c: GbCues, t: number): K | null {
  if (t < c["code.1"] || t >= c["code.2"]) return null;
  if (t >= c.likeA) return "A";
  const k = Math.floor((t - c["code.1"]) / .45);
  return k < 5 ? KEYS[k] : null;
}

function MapBack({ t, at }: { t: number; at: number }) {
  const o = clamp((t - at) / .5) * .9;
  return <g opacity={o}>
    <rect x={80} y={740} width={950} height={640} rx={36} fill="#16212c" />
    <path d="M 80 1120 C 300 1060, 420 1180, 620 1120 S 900 1000, 1030 1060 L 1030 1110 C 900 1060, 720 1180, 620 1170 S 300 1110, 80 1170 Z" fill="#1d3550" opacity={.7} />
    {[[140, 780, 120, 60], [820, 780, 150, 70], [140, 1300, 160, 50], [780, 1310, 200, 50], [420, 990, 110, 50]].map(([x, y, w, h], i) =>
      <rect key={i} x={x} y={y} width={w} height={h} rx={10} fill="#1f2c38" />)}
  </g>;
}

function DirectionLayer({ c, t }: P) {
  const back3 = 1 - clamp((t - c["direction.3"]) / .3);
  const into: K[] = ["A", "C", "D", "E"];
  return <g>
    {t < c["direction.3"] && <Link a={AT.A} b={AT.B} s={clamp((t - c.direction - .3) / .5)} color={G} w={7} arrow={1} />}
    {t < c["direction.3"] && <Pulses a={AT.A} b={AT.B} t={t} color={G} n={2} speed={.8} />}
    <EdgeLabel p={mid(AT.A, AT.B)} text="follows ✓" color={G} t={t} at={c.direction + .8} dy={-26} />
    {t >= c["direction.1"] + 1.2 && back3 > 0 && <g opacity={clamp((t - c["direction.1"] - 1.2) / .3) * back3}>
      <path d={`M ${AT.B.x - 30} ${AT.B.y - 48} Q ${(AT.A.x + AT.B.x) / 2} ${AT.A.y - 190} ${AT.A.x + 30} ${AT.A.y - 48}`} fill="none" stroke={RED} strokeWidth={5} strokeDasharray="12 12" />
      <circle cx={(AT.A.x + AT.B.x) / 2} cy={AT.A.y - 120} r={26} fill={RED} />
      <text x={(AT.A.x + AT.B.x) / 2} y={AT.A.y - 109} textAnchor="middle" className="ub-svgtxt" fontSize={30} fill="#fff">✗</text>
    </g>}
    {t >= c["direction.2"] && <g opacity={back3}>
      <Link a={AT.C} b={AT.D} s={clamp((t - c["direction.2"] - .3) / .4)} color={BLUE} w={7} arrow={2} />
      <EdgeLabel p={mid(AT.C, AT.D)} text="dost ↔ dost" color={BLUE} t={t} at={c["direction.2"] + .6} dy={-24} />
    </g>}
    {t >= c["direction.3"] && into.map((key, i) => {
      const s = clamp((t - c["direction.3"] - .3 - i * .2) / .35);
      return <g key={key}><Link a={AT[key]} b={AT.B} s={s} color={Y} w={7} arrow={1} />{s >= 1 && <Pulses a={AT[key]} b={AT.B} t={t} color={Y} n={1} speed={1} seed={i} />}</g>;
    })}
  </g>;
}

function WeightLayer({ c, t }: P) {
  const race = t - c["weight.3"] - .2, total = 1.5; // 18 km in 1.5 s
  const won = t >= c["weight.3"] + 1.7;
  const along = (path: K[], kms: number[], km: number): Pt => {
    let left = km;
    for (let i = 0; i < kms.length; i++) { if (left <= kms[i]) return mid(AT[path[i]], AT[path[i + 1]], left / kms[i]); left -= kms[i]; }
    return AT[path[path.length - 1]];
  };
  const km = Math.max(0, race) / total * 18;
  return <g>
    {won && <><Link a={AT.A} b={AT.C} color={Y} w={12} /><Link a={AT.C} b={AT.D} color={Y} w={12} />
      <Link a={AT.A} b={AT.C} color={Y} w={30} opacity={.25} /><Link a={AT.C} b={AT.D} color={Y} w={30} opacity={.25} /></>}
    {EDGES.map(([a, b], i) => {
      const p = mid(AT[a], AT[b]), at = c["weight.1"] + .2 + i * .14, pulse = vis(t, c["weight.2"] + .1 + i * .08, c["weight.2"] + .5 + i * .08, .15);
      const lit = won && (i === 1 || i === 4);
      return t >= at && <g key={i} {...popAt(t, at, p)}>
        <rect x={p.x - 60} y={p.y - 26} width={120} height={52} rx={26} fill={lit ? Y : "#0f151c"} stroke={pulse > 0 ? Y : INK} strokeWidth={3 + pulse * 3} />
        <text x={p.x} y={p.y + 10} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={26} fill={lit ? "#0b1016" : INK}>{KM[i]} km</text>
      </g>;
    })}
    {race > 0 && <>
      <circle {...ptc(along(["A", "B", "D"], [12, 6], Math.min(18, km)))} r={20} fill={PURPLE} stroke="#fff" strokeWidth={4} />
      <circle {...ptc(along(["A", "C", "D"], [7, 4], Math.min(11, km)))} r={20} fill={Y} stroke="#fff" strokeWidth={4} />
    </>}
  </g>;
}
const ptc = (p: Pt) => ({ cx: p.x, cy: p.y });

function CycleLayer({ c, t }: P) {
  const loop: K[] = ["B", "C", "D", "B"];
  const lp = ((t - c["cycle.1"] - .3) * .55 % 1 + 1) % 1, seg = Math.floor(lp * 3), q = mid(AT[loop[seg]], AT[loop[seg + 1]], lp * 3 - seg);
  return <g>
    {[["A", "B"], ["B", "D"]].map(([a, b], i) => <Link key={i} a={AT[a as K]} b={AT[b as K]} s={clamp((t - c["cycle.0"] - .3 - i * .35) / .35)} color={G} w={8} arrow={1}
      opacity={t < c["cycle.1"] ? 1 : .3} />)}
    {t >= c["cycle.1"] && <>
      {[0, 1, 2].map((i) => <Link key={i} a={AT[loop[i]]} b={AT[loop[i + 1]]} s={clamp((t - c["cycle.1"] - .1 - i * .3) / .3)} color={ORANGE} w={8} arrow={1} />)}
      {t > c["cycle.1"] + 1 && <circle cx={q.x} cy={q.y} r={14} fill="#fff" stroke={ORANGE} strokeWidth={5} />}
    </>}
  </g>;
}

/** Path and cycle chips, then the course example and Course Schedule (outside the graph group). */
function CourseScene({ c, t }: P) {
  const o = vis(t, c.cycle, c.code, .3);
  if (o <= 0) return null;
  const courses = t >= c["cycle.2"];
  const ca = { x: 300, y: 1010 }, cb = { x: 780, y: 1010 };
  const lock = clamp((t - c["cycle.3"] - .3) / .25);
  const lp = ((t - c.needB - .4) * .6 % 1 + 1) % 1;
  const dot = lp < .5 ? { x: lerp(ca.x + 140, cb.x - 140, lp * 2), y: 905 - Math.sin(lp * 2 * Math.PI) * 30 } : { x: lerp(cb.x - 140, ca.x + 140, lp * 2 - 1), y: 1115 + Math.sin((lp * 2 - 1) * Math.PI) * 30 };
  return <g opacity={o}>
    <Chip x={540} y={1400} size={26} text="path: A → B → D" color={G} opacity={vis(t, c["cycle.0"] + 1.1, c["cycle.1"])} />
    <Chip x={540} y={1400} size={26} text="cycle: B → C → D → B 🔁" color={ORANGE} opacity={vis(t, c["cycle.1"] + 1.1, c["cycle.2"])} />
    {courses && <g opacity={clamp((t - c["cycle.2"]) / .3)}>
      {[[ca, "Course A"], [cb, "Course B"]].map(([p, label], i) => <g key={i} {...popAt(t, c["cycle.2"] + .2 + i * .15, p as Pt)}>
        <rect x={(p as Pt).x - 140} y={(p as Pt).y - 70} width={280} height={140} rx={30} fill="#141c25" stroke={lock > 0 ? RED : i ? BLUE : Y} strokeWidth={5} />
        <text x={(p as Pt).x} y={(p as Pt).y + 14} textAnchor="middle" className="ub-svgtxt" fontSize={40} fill={INK}>{label as string}</text>
        {lock > 0 && <text x={(p as Pt).x + 120} y={(p as Pt).y - 50} textAnchor="middle" fontSize={56} opacity={lock}>🔒</text>}
      </g>)}
      {t >= c.needA && <g opacity={clamp((t - c.needA) / .3)}>
        <path d={`M ${ca.x + 60} ${ca.y - 72} Q 540 790 ${cb.x - 60} ${cb.y - 76}`} fill="none" stroke={Y} strokeWidth={6} />
        <polygon points={`${cb.x - 60},${cb.y - 74} ${cb.x - 92},${cb.y - 96} ${cb.x - 72},${cb.y - 110}`} fill={Y} />
        <text x={540} y={845} textAnchor="middle" className="ub-svgtxt" fontSize={28} fill={Y}>A needs B</text>
      </g>}
      {t >= c.needB && <g opacity={clamp((t - c.needB) / .3)}>
        <path d={`M ${cb.x - 60} ${cb.y + 72} Q 540 1230 ${ca.x + 60} ${ca.y + 76}`} fill="none" stroke={BLUE} strokeWidth={6} />
        <polygon points={`${ca.x + 60},${ca.y + 74} ${ca.x + 92},${ca.y + 96} ${ca.x + 72},${ca.y + 110}`} fill={BLUE} />
        <text x={540} y={1200} textAnchor="middle" className="ub-svgtxt" fontSize={28} fill={BLUE}>B needs A</text>
      </g>}
      {t > c.needB + .4 && <circle cx={dot.x} cy={dot.y} r={13} fill="#fff" stroke={ORANGE} strokeWidth={5} />}
      <Chip x={540} y={1300} size={30} text="can't start either ✗" color={RED} bg="#2a1416" opacity={vis(t, c["cycle.3"] + .4, c["cycle.4"] + .1)} />
      {t >= c["cycle.4"] && <g {...popAt(t, c["cycle.4"] + .2, { x: 540, y: 1330 })}>
        <rect x={170} y={1255} width={740} height={150} rx={28} fill="#141c25" stroke={ORANGE} strokeWidth={4} />
        <text x={210} y={1312} className="ub-svgtxt" fontSize={36} fill={INK}>207 · Course Schedule</text>
        <rect x={730} y={1280} width={150} height={44} rx={22} fill="#3a2a0f" /><text x={805} y={1311} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill={ORANGE}>Medium</text>
        <text x={210} y={1370} className="ub-svgtxt ub-mono" fontSize={24} fill={MUTED}>[[1,0],[0,1]] → false (cycle)</text>
      </g>}
    </g>}
  </g>;
}

/** Adjacency list rows, then a 5×5 matrix (right panel; the graph sits on the left). */
function CodeScene({ c, t }: P) {
  const o = vis(t, c.code + .2, c.cta, .3);
  if (o <= 0) return null;
  const listO = 1 - clamp((t - c["code.2"]) / .3), lit = codeRow(c, t);
  const ones = (a: K, b: K) => EDGES.some((e) => has(a, e) && has(b, e) && a !== b);
  return <g opacity={o}>
    <g {...popAt(t, c.code + .3, { x: 760, y: 790 })}>
      <rect x={510} y={720} width={520} height={680} rx={34} fill="#141c25" stroke={listO > .5 ? Y : PURPLE} strokeWidth={4} />
      <text x={550} y={786} className="ub-svgtxt" fontSize={32} fill={listO > .5 ? Y : PURPLE}>{listO > .5 ? "Adjacency list" : "Adjacency matrix"}</text>
    </g>
    <g opacity={listO}>
      {KEYS.map((key, i) => {
        const at = c["code.1"] + i * .45, typed = clamp((t - at) / .35), row = `${key} → ${NEIGHBOURS[key].join(", ")}`;
        const shown = row.slice(0, Math.round(row.length * typed)), y = 870 + i * 96;
        return t >= at && <g key={key}>
          {lit === key && <rect x={530} y={y - 46} width={480} height={72} rx={18} fill={Y} opacity={.2} />}
          <text x={556} y={y + 6} className="ub-svgtxt ub-mono" fontSize={38} fill={lit === key ? Y : INK}>{shown}</text>
        </g>;
      })}
    </g>
    {t >= c["code.2"] && <g opacity={clamp((t - c["code.2"] - .1) / .3)}>
      {KEYS.map((key, i) => <g key={key}>
        <text x={640 + i * 72} y={852} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={26} fill={MUTED}>{key}</text>
        <text x={578} y={912 + i * 72} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={26} fill={MUTED}>{key}</text>
        {KEYS.map((col, j) => {
          const one = ones(key, col), at = c["code.2"] + .2 + (i * 5 + j) * .025;
          return t >= at && <g key={col}>
            <rect x={608 + j * 72} y={872 + i * 72} width={64} height={64} rx={10} fill={one ? "#2b2450" : "#18212b"} stroke={one ? PURPLE : "#2a3644"} strokeWidth={2} />
            <text x={640 + j * 72} y={914 + i * 72} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={28} fill={one ? INK : "#4b5866"}>{one ? 1 : 0}</text>
          </g>;
        })}
      </g>)}
      <Chip x={770} y={1300} size={28} text="n nodes → n² cells" color={t > c["code.2"] + 1.4 ? RED : PURPLE} bg={t > c["code.2"] + 1.4 ? "#2a1416" : "#141c25"} />
    </g>}
  </g>;
}

/** Overlay chips for series/proof/direction/weight and the BFS teaser (outside the graph group). */
function Notes({ c, t }: P) {
  return <g>
    <Chip x={230} y={760} size={22} text="node = point" color={Y} opacity={vis(t, c["series.2"] + .5, c.proof, .3)} />
    <Chip x={540} y={1400} size={24} text="edge = connection" color={INK} opacity={vis(t, c.edges + .6, c.proof, .3)} />
    <Chip x={540} y={1400} size={22} text="Facebook-style objects · example" color={MUTED} opacity={vis(t, c.proof + .4, c["proof.1"], .25)} />
    <Chip x={540} y={1400} size={24} text="follow back? not needed" color={RED} bg="#2a1416" opacity={vis(t, c["direction.1"] + 1.4, c["direction.2"], .25)} />
    <Chip x={540} y={1400} size={24} text="undirected = both ways" color={BLUE} opacity={vis(t, c["direction.2"] + .7, c["direction.3"], .25)} />
    <Chip x={540} y={1400} size={26} text="in-degree = 4 = followers" color={Y} opacity={vis(t, c["direction.3"] + 1.4, c.weight, .25)} />
    <Chip x={540} y={1400} size={22} text="map + distances · example" color={MUTED} opacity={vis(t, c["weight.1"] + .4, c["weight.2"], .25)} />
    <Chip x={540} y={1400} size={26} text="numbers on edges = weighted graph" color={Y} opacity={vis(t, c["weight.2"] + .3, c["weight.3"], .25)} />
    <Chip x={540} y={1400} size={26} text="shortest: A → C → D = 11 km ✓" color={Y} opacity={vis(t, c["weight.3"] + 1.75, c.cycle, .25)} />
    {t >= c.cta && <g opacity={1 - clamp((t - c["cta.1"] + .1) / .3)}>
      {[["Q1 · Basics ✓", G], ["Q2 · BFS ▶", Y]].map(([label, color], i) => <g key={i} {...popAt(t, c.cta + .5 + i * .3, { x: 360 + i * 360, y: 1400 })}>
        <rect x={360 + i * 360 - 160} y={1362} width={320} height={76} rx={38} fill="#141c25" stroke={color} strokeWidth={i ? 5 : 3} />
        <text x={360 + i * 360} y={1411} textAnchor="middle" className="ub-svgtxt" fontSize={30} fill={color}>{label}</text>
      </g>)}
    </g>}
  </g>;
}

export function GraphBasicsFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => gbCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c["cta.1"] - .05;
  const scene = gbScene(c, t).name;
  const flash = [c.series, c.proof, c.direction, c.weight, c.cycle, c.code, c.cta, c["hook.2"]].reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const line = (at: number, until: number, children: ReactNode, className = "") => <Shot t={t} at={at} until={until} className={className}>{children}</Shot>;
  const reads = Math.round(1e9 * out(clamp((t - c["proof.2"] - .2) / 1.1))).toLocaleString("en-US");

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark ub bk">
    <svg className="ub-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="2D motion graphic: graph basics for DSA interviews. A DSA prep card shows Arrays and Strings ticked and Graphs crossed; the progress bar glitches back to zero, then a glowing GRAPHS card slams in. Question cards for a graph series slide past. Five glowing nodes pop in and edges connect them. The nodes become Facebook-style objects with directed edges, with credited excerpts from Facebook's 2013 TAO paper: typed nodes and directed edges, and a billion reads per second. A follow arrow shows a directed edge, two friends show an undirected edge, and four arrows into one node show in-degree. The graph becomes a map with distances on roads and the shorter route wins. A path and a cycle are traced, two courses that need each other lock up, and LeetCode 207 Course Schedule appears. The graph moves left as an adjacency list and then a 5 by 5 matrix fill in. BFS rings ripple from one node as a teaser for the next video.">
      <defs>
        <filter id="gb-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter>
        <pattern id="gb-grid" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="30" cy="30" r="2.2" fill="#ffffff14" /></pattern>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#gb-grid)" />
      <HookScene c={c} t={t} />
      <SeriesScene c={c} t={t} />
      <GraphScene c={c} t={t} ends={ends} />
      <CourseScene c={c} t={t} />
      <CodeScene c={c} t={t} />
      <Notes c={c} t={t} />
      <WordStrip c={c} t={t} ends={ends} />
    </svg>
    <div className="motion-vignette" />
    {t >= c["proof.2"] + .1 && t < c.direction && <svg className="ub-svg" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Chip x={540} y={1395} size={38} text={`${reads} reads / sec`} color={Y} opacity={clamp((t - c["proof.2"] - .1) / .2) * clamp((c.direction - t) / .2)} />
    </svg>}
    <ProofCard t={t} at={c["proof.1"] + .1} until={c["proof.2"] - .05} src={PROOF + "tao-model.png"} credit="Facebook · TAO paper · USENIX ATC 2013" mark={[0, 33, 100, 84]} y={800} />
    <ProofCard t={t} at={c["proof.2"] + .1} until={c.direction - .05} src={PROOF + "tao-reads.png"} credit="Facebook · TAO paper · USENIX ATC 2013" mark={[0, 82, 100, 99]} y={740} width={800} x={140} tilt={1.2} />

    {/* 1 · hook */}
    {line(-.4, c.arrays - .05, <><small>DSA · ROUND 3?</small><strong>Phir se <em>shuru</em>? 🔁</strong></>)}
    {line(c.arrays + .05, c["hook.2"] - .05, <><small>ARRAYS ✓ STRINGS ✓</small><strong>Graphs? <em>Quit</em> ✗</strong></>)}
    {line(c["hook.2"] + .05, c.series - .05, <><small>THIS TIME</small><strong>Is baar <em>nahi</em> 💪</strong></>)}

    {/* 2 · series */}
    {line(c.series + .05, c["series.1"] - .05, <><small>DSA · GRAPH SERIES</small><strong>Via <em>interview</em> Qs</strong></>)}
    {line(c["series.1"] + .05, c["series.2"] - .05, <><small>START WITH BASICS</small><strong>Graph = <em>2</em> things</strong></>)}
    {line(c["series.2"] + .05, c.proof - .05, <><small>POINTS + CONNECTIONS</small><strong><em>Nodes</em> + edges</strong></>)}

    {/* 3 · proof */}
    {line(c.proof + .05, c["proof.1"] - .05, <><small>NOT JUST THEORY</small><strong>Real <em>systems</em></strong></>)}
    {line(c["proof.1"] + .05, c["proof.2"] - .05, <><small>FACEBOOK · 2013 PAPER</small><strong><em>Directed</em> edges</strong></>)}
    {line(c["proof.2"] + .05, c.direction - .05, <><small>TAO · EVERY SECOND</small><strong>1 <em>billion</em> reads</strong></>)}

    {/* 4 · direction */}
    {line(c.direction + .05, c["direction.1"] - .05, <><small>DIRECTED</small><strong>Arrow, <em>one way</em> →</strong></>)}
    {line(c["direction.1"] + .05, c["direction.2"] - .05, <><small>INSTAGRAM FOLLOW</small><strong>Back? <em>Not needed</em></strong></>)}
    {line(c["direction.2"] + .05, c["direction.3"] - .05, <><small>UNDIRECTED</small><strong><em>Both</em> ways ↔</strong></>)}
    {line(c["direction.3"] + .05, c.weight - .05, <><small>ARROWS COMING IN</small><strong><em>In-degree</em></strong></>)}

    {/* 5 · weight (re-hook) */}
    {line(c.weight + .05, c["weight.1"] - .05, <><small>ONE MORE LAYER</small><strong>Cities + <em>roads</em> 🗺️</strong></>, "oc-flow")}
    {line(c["weight.1"] + .05, c["weight.2"] - .05, <><small>EVERY ROAD</small><strong>Has a <em>distance</em></strong></>)}
    {line(c["weight.2"] + .05, c["weight.3"] - .05, <><small>NUMBER ON EDGE</small><strong><em>Weighted</em> graph</strong></>)}
    {line(c["weight.3"] + .05, c.cycle - .05, <><small>THE REAL GAME</small><strong><em>Shortest</em> path 🏁</strong></>)}

    {/* 6 · path, cycle, Course Schedule */}
    {line(c.cycle + .05, c["cycle.1"] - .05, <><small>NODE TO NODE</small><strong>That's a <em>path</em></strong></>)}
    {line(c["cycle.1"] + .05, c["cycle.2"] - .05, <><small>BACK TO START</small><strong>That's a <em>cycle</em> 🔁</strong></>)}
    {line(c["cycle.2"] + .05, c["cycle.3"] - .05, <><small>PREREQUISITES</small><strong>A ⇄ B <em>needs</em></strong></>)}
    {line(c["cycle.3"] + .05, c["cycle.4"] - .05, <><small>CYCLE FOUND</small><strong>Can't <em>start</em> 🔒</strong></>)}
    {line(c["cycle.4"] + .05, c.code - .05, <><small>LEETCODE 207</small><strong><em>Course</em> Schedule</strong></>)}

    {/* 7 · code */}
    {line(c.code + .05, c["code.1"] - .05, <><small>IN CODE</small><strong><em>Adjacency</em> list</strong></>)}
    {line(c["code.1"] + .05, c["code.2"] - .05, <><small>NODE → NEIGHBOURS</small><strong>A → <em>B, C</em></strong></>)}
    {line(c["code.2"] + .05, c.cta - .05, <><small>OR A MATRIX</small><strong><em>n²</em> space</strong></>)}

    {/* 8 · next + CTA */}
    {line(c.cta + .05, ends - .05, <><small>NEXT VIDEO</small><strong><em>BFS</em> + 1st question</strong></>)}

    <EndCard t={t} at={ends} follow={c.follow} kicker="DSA GRAPH SERIES" question={<>Graph poora <em>samajhna</em> hai?</>} ask="👉 Follow karo · series se judo" footer="NEXT: BFS · PART 2" platform="youtube" />

    {t < ends && t > c.series && <div className="ub-src">DSA · GRAPHS · PART 1</div>}
    {["direction", "weight", "cycle"].includes(scene) && t < ends && <div className="ub-note">ILLUSTRATIVE EXAMPLE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
