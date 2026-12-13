import { useMemo, type ReactNode } from "react";
import { clamp, inOut, out } from "./motion/core";
import { ProofCard, silentSegment } from "./motion/Story";
import { beatAt, type Timeline } from "./model";
import { Chip, lerp, vis } from "./BlinkitHldFrame";
import { BLUE, EDGES, G, GNode, INK, KEYS, LINE, Link, MUTED, ORANGE, PANEL, PURPLE, Pulses, RED, Y, popAt, type K, type Pt } from "./GraphBasicsFrame";
import { Orange } from "./GraphBfsFrame";
import { STEPS, beatNow, bfsLongCues, sceneAt, type BfsLongCues } from "./bfsLongModel";
import "./longform.css";
import "./uberGeo.css";
import "./openclawMotion.css";

// "BFS for Beginners + Rotting Oranges" (DSA graph series, part 2, long-form 16:9). Slow and beginner-first: the part-1
// graph on the left, the matching panel on the right (queue, visited, code). Code types in one line at a time as the voice
// explains it; every grid and queue state is the real state of the tested Python solution. Ripples and the ticket line
// are illustrations.
type C = BfsLongCues;
type P = { c: C; t: number };
const PROOF = "/proof/graph-bfs/";
const SOFT = "#7b93ad", CARD = "#0f151c", EDGE_C = "#2a3644";
const LEVEL: Record<K, number> = { A: 0, B: 1, C: 1, D: 2, E: 3 };
const LV = [Y, BLUE, PURPLE, ORANGE, G];
const GP: Record<K, Pt> = { A: { x: 240, y: 290 }, B: { x: 560, y: 290 }, C: { x: 240, y: 590 }, D: { x: 560, y: 590 }, E: { x: 790, y: 440 } };
const NB: Record<K, K[]> = { A: ["B", "C"], B: ["A", "C", "D"], C: ["A", "B", "D"], D: ["B", "C", "E"], E: ["D"] };

// ---------------------------------------------------------------- small pieces
function Txt({ x, y, size = 30, fill = INK, anchor = "start", mono = false, children, opacity = 1, weight }: { x: number; y: number; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; mono?: boolean; children: ReactNode; opacity?: number; weight?: number }) {
  if (opacity <= 0) return null;
  return <text x={x} y={y} fontSize={size} fill={fill} textAnchor={anchor} opacity={opacity} fontWeight={weight} className={mono ? "ub-svgtxt ub-mono" : "ub-svgtxt"} xmlSpace="preserve" style={{ whiteSpace: "pre" }}>{children}</text>;
}
function Card({ x, y, w, h, stroke = EDGE_C, fill = CARD, opacity = 1, sw = 2.5 }: { x: number; y: number; w: number; h: number; stroke?: string; fill?: string; opacity?: number; sw?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={24} fill={fill} stroke={stroke} strokeWidth={sw} opacity={opacity} />;
}
/** A queue as a row of boxes: front on the left, back on the right. */
function QStrip({ x, y, t, items, w = 96, label, font = 34, bracket = 0, bracketN = 0, bracketColor = Y, min = 5 }: {
  x: number; y: number; t: number; items: { text: string; at: number; color?: string; fade?: number }[]; w?: number; label?: string; font?: number; bracket?: number; bracketN?: number; bracketColor?: string; min?: number;
}) {
  const step = w + 12, h = Math.max(64, font * 1.9);
  return <g>
    {label && <Txt x={x} y={y - h / 2 - 22} size={24} fill={MUTED}>{label}</Txt>}
    <rect x={x - 12} y={y - h / 2 - 10} width={Math.max(min, items.length) * step + 14} height={h + 20} rx={18} fill="#0b1118" stroke={EDGE_C} strokeWidth={2} />
    {bracket > 0 && bracketN > 0 && <rect x={x - 8} y={y - h / 2 - 6} width={bracketN * step + 6} height={h + 12} rx={16} fill="none" stroke={bracketColor} strokeWidth={4} strokeDasharray="12 8" opacity={bracket} />}
    {items.map((it, k) => <g key={it.text + k} opacity={1 - (it.fade ?? 0)}><g {...(it.at > 0 ? popAt(t, it.at, { x: x + k * step + w / 2, y }) : {})}>
      <rect x={x + k * step} y={y - h / 2} width={w} height={h} rx={12} fill="#1d2a38" stroke={it.color ?? BLUE} strokeWidth={3} />
      <Txt x={x + k * step + w / 2} y={y + font * .36} size={font} anchor="middle" mono>{it.text}</Txt>
    </g></g>)}
    {items.length === 0 && <Txt x={x + 10} y={y + 10} size={26} fill={MUTED}>empty</Txt>}
  </g>;
}

// ---------------------------------------------------------------- code
const TOKEN = /("[^"]*"?)|(#.*$)|(\b(?:def|for|in|if|elif|while|return|and|else|from|import|not)\b)|(-?\b\d+\b)|(\b(?:len|range|deque|print|popleft|append|add|bfs|orangesRotting)\b)|(==|<=|-=|\+=|=|<)/g;
const TOK_COLOR = ["#c3e88d", "#637777", "#c792ea", "#f78c6c", "#82aaff", "#89ddff"];
function CodeText({ text, x, y, size }: { text: string; x: number; y: number; size: number }) {
  const parts: ReactNode[] = [];
  let last = 0, m: RegExpExecArray | null, k = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(text))) {
    if (m[0] === "") { TOKEN.lastIndex++; continue; }
    if (m.index > last) parts.push(<tspan key={k++}>{text.slice(last, m.index)}</tspan>);
    const g = m.slice(1).findIndex((s) => s !== undefined);
    parts.push(<tspan key={k++} fill={TOK_COLOR[g]}>{m[0]}</tspan>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(<tspan key={k++}>{text.slice(last)}</tspan>);
  return <text x={x} y={y} className="ub-svgtxt ub-mono" fontSize={size} fill={INK} xmlSpace="preserve" style={{ whiteSpace: "pre" }}>{parts}</text>;
}
type Line = { text: string; at: number };
/** Code panel: each line types in at its own cue; `active` lines are highlighted, other shown lines dim. */
function CodePanel({ t, x, y, w, h, title, badge, lines, active, size, lh, strike }: {
  t: number; x: number; y: number; w: number; h: number; title: string; badge?: string; lines: Line[]; active: number[]; size: number; lh: number;
  strike?: { line: number; from: number; to: number; o: number };
}) {
  const cw = size * .6, top = y + 64 + lh * .8, gut = x + 62;
  return <g>
    <Card x={x} y={y} w={w} h={h} fill="#0b1118" />
    <rect x={x} y={y} width={w} height={48} rx={24} fill="#141c25" /><rect x={x} y={y + 24} width={w} height={24} fill="#141c25" />
    {[RED, Y, G].map((col, k) => <circle key={k} cx={x + 30 + k * 26} cy={y + 24} r={8} fill={col} opacity={.8} />)}
    <Txt x={x + 120} y={y + 33} size={21} fill={MUTED} mono>{title}</Txt>
    {badge && <g><rect x={x + w - 30 - badge.length * 12 - 30} y={y + 8} width={badge.length * 12 + 30} height={32} rx={16} fill={Y} />
      <Txt x={x + w - 30 - (badge.length * 12 + 30) / 2} y={y + 31} size={19} fill="#0b1016" anchor="middle">{badge}</Txt></g>}
    {lines.map((line, i) => {
      if (t < line.at || !line.text) return null;
      const n = Math.min(line.text.length, Math.floor((t - line.at) / Math.min(.7, line.text.length * .022 + .05) * line.text.length + 1));
      const shown = line.text.slice(0, n), on = active.includes(i), ly = top + i * lh;
      return <g key={i}>
        {on && <><rect x={x + 10} y={ly - lh * .74} width={w - 20} height={lh} rx={6} fill={Y} opacity={.15} /><rect x={x + 10} y={ly - lh * .74} width={6} height={lh} fill={Y} /></>}
        <Txt x={x + 48} y={ly} size={size * .72} fill={on ? Y : "#4b5866"} anchor="end" mono>{String(i + 1)}</Txt>
        <g opacity={active.length && !on ? .5 : 1}><CodeText text={shown} x={gut} y={ly} size={size} /></g>
        {n < line.text.length && <rect x={gut + n * cw} y={ly - size * .8} width={cw * .9} height={size} fill={Y} opacity={.8} />}
        {strike && strike.line === i && strike.o > 0 && <g opacity={strike.o}>
          <line x1={gut + strike.from * cw} y1={ly - size * .32} x2={gut + strike.to * cw} y2={ly - size * .32} stroke={RED} strokeWidth={5} />
        </g>}
      </g>;
    })}
  </g>;
}
/** The line(s) to highlight: the newest revealed line, unless `pairs` says otherwise from a given time. */
function activeFrom(t: number, lines: Line[], pairs: [number, number[]][]): number[] {
  let at = -Infinity, cur: number[] = [];
  lines.forEach((line, i) => { if (line.text && t >= line.at && line.at >= at) { if (line.at > at) cur = []; at = line.at; cur.push(i); } });
  for (const [from, set] of pairs) if (t >= from && from >= at) { cur = set; at = from; }
  return cur;
}

// ---------------------------------------------------------------- the graph (left side, recap → levels)
type HandEv = [number, "in" | "out", K];
function handEvents(c: C): HandEv[] {
  return [[c.h1in + .2, "in", "A"], [c.h1out + .2, "out", "A"], [c.h1add + .3, "in", "B"], [c.h1add + .75, "in", "C"], [c.h2out + .2, "out", "B"],
    [c.h3new + .9, "in", "D"], [c.h4c + .2, "out", "C"], [c.h4d + .2, "out", "D"], [c.h4e + .2, "in", "E"], [c.h4eout + .2, "out", "E"]];
}
function handState(c: C, t: number) {
  const q: { k: K; at: number }[] = [], seen = new Map<K, number>(), order: { k: K; at: number }[] = [];
  let current: K | null = null;
  for (const [at, op, k] of handEvents(c)) {
    if (t < at) break;
    if (op === "in") { q.push({ k, at }); seen.set(k, at); } else { q.shift(); current = k; order.push({ k, at }); }
  }
  return { q, seen, order, current };
}
function codeTrace(c: C, t: number) {
  const visited: { k: K; at: number }[] = [], q: { k: K; at: number }[] = [];
  let current: K | null = null;
  if (t >= c.c2vis + .3) visited.push({ k: "A", at: c.c2vis + .3 });
  if (t >= c["code2.1"] + .3 && t < c.c3pop + .3) q.push({ k: "A", at: c["code2.1"] + .3 });
  if (t >= c.c3pop + .3) current = "A";
  if (t >= c.c4add + .2) visited.push({ k: "B", at: c.c4add + .2 });
  if (t >= c.c4add + .5) visited.push({ k: "C", at: c.c4add + .5 });
  if (t >= c.c4app + .2) q.push({ k: "B", at: c.c4app + .2 });
  if (t >= c.c4app + .5) q.push({ k: "C", at: c.c4app + .5 });
  return { visited, q, current };
}

function GraphLayer({ c, t }: P) {
  const sc = sceneAt(c, t).name, beat = beatNow(c, t);
  const shown = ["graph", "hand", "code", "dist"].includes(sc) || (sc === "queue" && t < c.queue + .4);
  const o = sc === "queue" ? 1 - clamp((t - c.queue) / .4) : sc === "graph" && t < c.recap + .3 ? clamp((t - c.recap) / .3) : 1;
  if (!shown || o <= 0) return null;
  const hs = sc === "hand" ? handState(c, t) : null;
  const ct = sc === "code" ? codeTrace(c, t) : null;
  const lvAt = (k: K) => beat === "idea2" ? [c.lvl0, c.lvl1, c.lvl1, c.lvl2, c["idea2.1"]][KEYS.indexOf(k)] + .15 : sc === "dist" ? c["dist.1"] + .3 + LEVEL[k] * .35 : Infinity;
  const path: [K, K][] = [["A", "B"], ["B", "D"], ["D", "E"]];
  const gold = sc === "dist" && t >= c["dist.2"] + .2 && beat === "dist";
  const edgeLit = (a: K, b: K): boolean => {
    if (hs) return hs.seen.has(a) && hs.seen.has(b);
    if (beat === "recap") return (t >= c["recap.1"] && t < c.recapA && ((a === "A" && b === "B"))) || (t >= c.recapA && t < c.recapE && a === "A") || (t >= c.recapE && b === "E");
    if (beat === "idea2" || sc === "dist") return t >= Math.max(lvAt(a), lvAt(b));
    return false;
  };
  const look = (k: K): { color: string; glow: number } => {
    if (hs) {
      if (hs.current === k && !(beat === "loop")) return { color: Y, glow: 1 };
      if (hs.order.some((o) => o.k === k)) return { color: G, glow: 0 };
      if (hs.q.some((o) => o.k === k)) return { color: BLUE, glow: 0 };
      return { color: SOFT, glow: 0 };
    }
    if (ct) {
      if (t >= c.c4eleven) return { color: G, glow: 0 };
      if (beat === "code5" && k === "C" && t >= c["code5.2"]) return { color: RED, glow: 1 };
      if (ct.current === k) return { color: Y, glow: 1 };
      if (ct.visited.some((v) => v.k === k)) return { color: BLUE, glow: 0 };
      return { color: SOFT, glow: 0 };
    }
    if (beat === "recap") {
      if (t >= c.recapA && t < c.recapE) return k === "A" ? { color: Y, glow: 1 } : k === "B" || k === "C" ? { color: BLUE, glow: .5 } : { color: SOFT, glow: 0 };
      if (t >= c.recapE) return k === "E" ? { color: Y, glow: 1 } : k === "D" ? { color: BLUE, glow: .5 } : { color: SOFT, glow: 0 };
      if (t >= c["recap.1"]) return k === "A" || k === "B" ? { color: BLUE, glow: .4 } : { color: SOFT, glow: 0 };
      return { color: SOFT, glow: 0 };
    }
    if (beat === "idea1") return k === "A" && t >= c["idea1.1"] ? { color: Y, glow: 1 } : { color: SOFT, glow: 0 };
    if (beat === "idea2" || sc === "dist") {
      const on = t >= lvAt(k);
      const lvlGlow = beat === "level" ? ((k === "B" || k === "C") && t >= c["level.1"] && t < c["level.3"] ? 1 : k === "D" && t >= c["level.3"] ? 1 : 0) : on ? 1 - clamp((t - lvAt(k) - .5) / .6) : 0;
      return { color: on ? LV[LEVEL[k]] : SOFT, glow: gold && k !== "C" ? .8 : lvlGlow };
    }
    return { color: SOFT, glow: 0 };
  };
  const nodeAt = (i: number) => c.recap + .3 + i * .12;
  const arrows = beat === "hand2" || beat === "hand3";
  return <g opacity={o}>
    {beat === "idea1" && t >= c["idea1.1"] && [0, 1, 2].map((k) => {
      const p = ((t - c["idea1.1"]) * .45 + k / 3) % 1;
      return <circle key={k} cx={GP.A.x} cy={GP.A.y} r={60 + p * 640} fill="none" stroke={Y} strokeWidth={4} opacity={(1 - p) * .45} />;
    })}
    {EDGES.map(([a, b], i) => {
      const onPath = gold && path.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
      const lit = edgeLit(a, b);
      return <g key={i}>
        <Link a={GP[a]} b={GP[b]} s={clamp((t - c.recap - .9 - i * .1) / .4)} color={onPath ? Y : lit ? "#9fb6cf" : LINE} w={onPath ? 10 : 5} />
        {onPath && <Link a={GP[a]} b={GP[b]} color={Y} w={28} opacity={.22} />}
        {(lit || onPath) && <Pulses a={GP[a]} b={GP[b]} t={t} seed={i} color={onPath ? Y : "#bcd3ea"} />}
      </g>;
    })}
    {arrows && t >= c.h2nb && (["A", "C", "D"] as K[]).map((k, i) => {
      const at = c.h2nb + .2 + i * .3;
      const bad = (k === "A" && t >= c["hand2.1"]) || (k === "C" && t >= c.h2wait);
      const fresh = k === "D" && t >= c.h3new;
      const col = fresh ? G : bad ? RED : BLUE;
      const m = { x: lerp(GP.B.x, GP[k].x, .55), y: lerp(GP.B.y, GP[k].y, .55) };
      return <g key={k}>
        <Link a={GP.B} b={GP[k]} s={clamp((t - at) / .3)} color={col} w={7} arrow={1} dash={bad ? "12 9" : undefined} />
        {beat === "hand3" && t >= c.h3new && <Chip x={m.x + (k === "D" ? 70 : k === "A" ? 0 : -40)} y={m.y + (k === "A" ? -38 : 0)} size={20} text={fresh ? "new → add" : "visited → skip"} color={fresh ? G : RED} />}
      </g>;
    })}
    {beat === "hand2" && t >= c["hand2.2"] && <g opacity={clamp((t - c["hand2.2"]) / .3)}>
      <path d={`M ${GP.A.x + 40} ${GP.A.y - 60} Q ${(GP.A.x + GP.B.x) / 2} ${GP.A.y - 170} ${GP.B.x - 40} ${GP.B.y - 60}`} fill="none" stroke={RED} strokeWidth={6} strokeDasharray="14 10" strokeDashoffset={-t * 60} />
      <path d={`M ${GP.B.x - 40} ${GP.B.y + 62} Q ${(GP.A.x + GP.B.x) / 2} ${GP.A.y + 150} ${GP.A.x + 40} ${GP.A.y + 62}`} fill="none" stroke={RED} strokeWidth={6} strokeDasharray="14 10" strokeDashoffset={-t * 60} />
      <Chip x={(GP.A.x + GP.B.x) / 2} y={GP.A.y - 150} size={26} text="A → B → A → B … ∞" color={RED} bg="#2a1416" />
    </g>}
    {ct && t >= c["code3.1"] && t < c.c4eleven && (["B", "C"] as K[]).map((k, i) => <Link key={k} a={GP.A} b={GP[k]} s={clamp((t - c["code3.1"] - .2 - i * .3) / .3)} color={G} w={7} arrow={1} />)}
    {KEYS.map((k, i) => {
      const lk = look(k);
      return <g key={k}>
        <GNode p={GP[k]} t={t} at={nodeAt(i)} color={lk.color} text={k} glow={lk.glow} />
        {(hs && t >= c.hand3 && hs.seen.has(k)) && <g {...popAt(t, Math.max(c.hand3 + .3 + Math.min(2, KEYS.indexOf(k)) * .25, hs.seen.get(k)!), { x: GP[k].x + 42, y: GP[k].y - 42 })}>
          <circle cx={GP[k].x + 42} cy={GP[k].y - 42} r={17} fill={G} /><Txt x={GP[k].x + 42} y={GP[k].y - 35} size={20} fill="#0b1016" anchor="middle">✓</Txt>
        </g>}
        {(beat === "idea2" || (sc === "dist" && beat === "dist")) && t >= lvAt(k) && <g {...popAt(t, lvAt(k), { x: GP[k].x, y: GP[k].y + 84 })}>
          <rect x={GP[k].x - 62} y={GP[k].y + 62} width={124} height={44} rx={22} fill={LV[LEVEL[k]]} />
          <Txt x={GP[k].x} y={GP[k].y + 92} size={23} fill="#0b1016" anchor="middle">{sc === "dist" ? `dist ${LEVEL[k]}` : `level ${LEVEL[k]}`}</Txt>
        </g>}
      </g>;
    })}
    {beat === "recap" && <>
      <Chip x={GP.A.x} y={GP.A.y - 92} size={24} text="node" color={INK} opacity={vis(t, c.recap + .9, c["recap.1"], .3)} />
      <Chip x={(GP.A.x + GP.B.x) / 2} y={GP.A.y - 48} size={24} text="edge" color={SOFT} opacity={vis(t, c.recap + 1.4, c["recap.1"], .3)} />
      <Chip x={(GP.A.x + GP.B.x) / 2} y={GP.A.y - 48} size={24} text="neighbours" color={BLUE} opacity={vis(t, c["recap.1"] + .1, c.recapA, .3)} />
    </>}
  </g>;
}

// ---------------------------------------------------------------- 1 · hook
const HC = { x: 470, y: 470 };
const RING1 = Array.from({ length: 6 }, (_, k) => ({ x: HC.x + 165 * Math.cos(k * Math.PI / 3 - Math.PI / 2), y: HC.y + 165 * Math.sin(k * Math.PI / 3 - Math.PI / 2) }));
const RING2 = Array.from({ length: 12 }, (_, k) => ({ x: HC.x + 320 * Math.cos(k * Math.PI / 6 - Math.PI / 2 + .26), y: HC.y + 290 * Math.sin(k * Math.PI / 6 - Math.PI / 2 + .26) }));
function HookScene({ c, t }: P) {
  const lv = (k: number) => t >= .15 + k * .5;
  const deg = (3.57 * out(clamp((t - .9) / 1.2))).toFixed(2);
  return <g>
    {[0, 1, 2].map((k) => { const p = (t * .5 + k / 3) % 1; return <circle key={k} cx={HC.x} cy={HC.y} r={60 + p * 420} fill="none" stroke={Y} strokeWidth={4} opacity={(1 - p) * .4} />; })}
    {RING1.map((p, k) => <Link key={`a${k}`} a={HC} b={p} s={lv(1) ? 1 : 0} color={BLUE} w={4} />)}
    {RING2.map((p, k) => <Link key={`b${k}`} a={RING1[Math.floor(k / 2)]} b={p} s={lv(2) ? 1 : 0} color={PURPLE} w={3} />)}
    {RING2.map((p, k) => lv(2) && <g key={k} {...popAt(t, 1.15 + k * .02, p)}><circle cx={p.x} cy={p.y} r={28} fill={PANEL} stroke={PURPLE} strokeWidth={4} /><text x={p.x} y={p.y + 10} textAnchor="middle" fontSize={28}>🙂</text></g>)}
    {RING1.map((p, k) => lv(1) && <g key={k} {...popAt(t, .65 + k * .03, p)}><circle cx={p.x} cy={p.y} r={34} fill={PANEL} stroke={BLUE} strokeWidth={5} /><text x={p.x} y={p.y + 12} textAnchor="middle" fontSize={32}>🙂</text></g>)}
    <g {...popAt(t, .1, HC)}>
      <circle cx={HC.x} cy={HC.y} r={66} fill={Y} opacity={.4} filter="url(#bl-glow)" />
      <circle cx={HC.x} cy={HC.y} r={50} fill={PANEL} stroke={Y} strokeWidth={6} />
      <text x={HC.x} y={HC.y + 17} textAnchor="middle" fontSize={48}>🙋</text>
    </g>
    <Chip x={HC.x} y={HC.y + 92} size={22} text="you" color={Y} opacity={clamp((t - .4) / .3)} />
    <Chip x={HC.x} y={830} size={28} text={`${deg} people apart, on average`} color={Y} opacity={clamp((t - .9) / .3)} />
    <g opacity={vis(t, c["hook.1"] + .1, c.promise, .3)}>
      <Txt x={1400} y={420} size={76} anchor="middle">How many <tspan fill={Y}>steps</tspan> away?</Txt>
      <g opacity={clamp((t - c.hookBfs) / .3)}>
        <Txt x={1400} y={580} size={150} anchor="middle" fill={Y}>BFS</Txt>
        <Txt x={1400} y={650} size={34} anchor="middle" fill={MUTED}>Breadth First Search</Txt>
      </g>
    </g>
  </g>;
}

// ---------------------------------------------------------------- 2 · title
function TitleScene({ c, t }: P) {
  const cards: [string, string][] = [["①", "Understand BFS"], ["②", "Write the code yourself"], ["③", "Solve Rotting Oranges"]];
  return <g>
    <g {...popAt(t, c.promise + .1, { x: 960, y: 220 })}>
      <rect x={640} y={186} width={640} height={68} rx={34} fill={Y} />
      <Txt x={960} y={231} size={30} anchor="middle" fill="#0b1016">DSA · GRAPH SERIES · PART 2</Txt>
    </g>
    <Txt x={960} y={390} size={118} anchor="middle" opacity={clamp((t - c.promise - .3) / .4)}>BFS, <tspan fill={Y}>step by step</tspan></Txt>
    <Chip x={960} y={480} size={30} text="🐢 we go slow · beginners welcome" color={G} opacity={clamp((t - c.slow) / .3)} />
    {cards.map(([n, label], k) => {
      const at = c["promise.1"] + .2 + k * .3, x = 380 + k * 580;
      return t >= at && <g key={k} {...popAt(t, at, { x, y: 660 })}>
        <Card x={x - 260} y={590} w={520} h={140} stroke={k === 2 ? ORANGE : BLUE} sw={4} />
        <Txt x={x - 220} y={680} size={50} fill={k === 2 ? ORANGE : BLUE}>{n}</Txt>
        <Txt x={x - 160} y={675} size={label.length > 20 ? 32 : 36}>{label}</Txt>
      </g>;
    })}
  </g>;
}

// ---------------------------------------------------------------- 3 · graph recap + BFS idea (right panel)
function IdeaPanel({ c, t }: P) {
  const beat = beatNow(c, t);
  if (beat === "recap") {
    const rows: [number, string, string][] = [[c.recap + .9, "● node", "a dot (A, B, C…)"], [c.recap + 1.4, "— edge", "a line joining two nodes"], [c["recap.1"], "↔ neighbours", "two nodes joined by an edge"]];
    return <g>
      <Txt x={1000} y={200} size={26} fill={MUTED}>QUICK RECAP</Txt>
      {rows.map(([at, a, b], k) => t >= at && <g key={k} {...popAt(t, at, { x: 1400, y: 290 + k * 130 })}>
        <Card x={1000} y={235 + k * 130} w={820} h={110} />
        <Txt x={1040} y={302 + k * 130} size={38} fill={k === 2 ? BLUE : INK}>{a}</Txt>
        <Txt x={1340} y={300 + k * 130} size={30} fill={MUTED}>{b}</Txt>
      </g>)}
      <Txt x={1000} y={700} size={34} opacity={clamp((t - c.recapA) / .3)}>A → <tspan fill={BLUE}>B, C</tspan></Txt>
      <Txt x={1300} y={700} size={34} opacity={clamp((t - c.recapE) / .3)}>E → <tspan fill={BLUE}>D</tspan> only</Txt>
    </g>;
  }
  if (beat === "idea1") {
    const stoneAt = c["idea1.1"];
    return <g>
      <Txt x={1000} y={210} size={70} opacity={clamp((t - c.idea1) / .3)}><tspan fill={Y}>B</tspan>readth <tspan fill={Y}>F</tspan>irst <tspan fill={Y}>S</tspan>earch</Txt>
      <Chip x={1180} y={280} size={28} text="breadth = width → wide first" color={Y} opacity={clamp((t - c.idea1 - .8) / .3)} />
      {t >= stoneAt && <g>
        <Card x={1000} y={340} w={820} h={250} />
        <circle cx={1410} cy={lerp(360, 470, out((t - stoneAt) / .35))} r={18} fill="#8a97a6" opacity={1 - clamp((t - stoneAt - .35) / .2)} />
        {[0, 1, 2, 3].map((k) => { const p = ((t - stoneAt - .3) * .4 + k / 4) % 1; return t > stoneAt + .3 && <ellipse key={k} cx={1410} cy={470} rx={30 + p * 380} ry={(30 + p * 380) * .26} fill="none" stroke={BLUE} strokeWidth={4} opacity={(1 - p) * .8} />; })}
        <Txt x={1030} y={575} size={22} fill={MUTED}>ILLUSTRATIVE</Txt>
      </g>}
      {["1 step away", "then 2 steps", "then 3 steps"].map((s, k) => <Chip key={k} x={1140 + k * 270} y={680} size={26} text={s} color={LV[k + 1]} opacity={clamp((t - c["idea1.2"] - k * .5) / .3)} />)}
    </g>;
  }
  // idea2: the level list builds
  const rows: [number, string, string, string][] = [[c.lvl0, "level 0", "A", Y], [c.lvl1, "level 1", "B, C", BLUE], [c.lvl2, "level 2", "D", PURPLE], [c["idea2.1"], "level 3", "E", ORANGE]];
  return <g>
    <Txt x={1000} y={210} size={26} fill={MUTED}>START FROM A · RING BY RING</Txt>
    {rows.map(([at, l, n, col], k) => t >= at && <g key={k} {...popAt(t, at + .15, { x: 1400, y: 300 + k * 110 })}>
      <Card x={1000} y={250 + k * 110} w={820} h={92} stroke={col} />
      <Txt x={1040} y={308 + k * 110} size={36} fill={col}>{l}</Txt>
      <Txt x={1300} y={308 + k * 110} size={40} mono>{n}</Txt>
    </g>)}
    <Chip x={1410} y={740} size={26} text="never a far node before the near ones" color={G} opacity={clamp((t - c["idea2.1"] - .8) / .3)} />
  </g>;
}

// ---------------------------------------------------------------- 4 · the queue (ticket line)
function QueueScene({ c, t }: P) {
  const back = c.qBack + .1, front = c.qFront + .1;
  const shift = out((t - front - .5) / .5);
  const people = [0, 1, 2, 3].map((k) => ({ x: 640 + k * 170 - shift * 170, k }));
  const joinX = lerp(1800, 640 + 4 * 170, out((t - back) / .6)) - shift * 170;
  const leave = clamp((t - front) / .6);
  return <g>
    <Txt x={960} y={180} size={30} anchor="middle" fill={MUTED} opacity={clamp((t - c.queue) / .3)}>A QUEUE = A LINE AT A TICKET COUNTER</Txt>
    <g {...popAt(t, c.queue + .2, { x: 330, y: 470 })}>
      <Card x={220} y={330} w={220} h={260} stroke={Y} sw={4} />
      <text x={330} y={450} textAnchor="middle" fontSize={84}>🎟️</text>
      <Txt x={330} y={545} size={26} anchor="middle" fill={Y}>COUNTER</Txt>
    </g>
    {people.map(({ x, k }) => {
      const isFront = k === 0, lx = isFront ? lerp(x, 330, leave) : x, ly = isFront ? 470 - leave * 260 : 470;
      const o = isFront ? 1 - clamp((t - front - .4) / .3) : 1;
      return t >= c.queue + .4 + k * .12 && <g key={k} opacity={o}><g {...popAt(t, c.queue + .4 + k * .12, { x: lx, y: ly })}>
        <circle cx={lx} cy={ly} r={56} fill={PANEL} stroke={isFront ? Y : BLUE} strokeWidth={5} />
        <text x={lx} y={ly + 20} textAnchor="middle" fontSize={56}>{["🧑", "👩", "🧔", "👧"][k]}</text>
      </g></g>;
    })}
    {t >= back && <g><circle cx={joinX} cy={470} r={56} fill={PANEL} stroke={G} strokeWidth={5} /><text x={joinX} y={490} textAnchor="middle" fontSize={56}>🧑‍🦱</text></g>}
    <Txt x={590} y={620} size={26} fill={MUTED} opacity={clamp((t - c.queue - .8) / .3)}>FRONT</Txt>
    <Txt x={1360} y={620} size={26} fill={MUTED} opacity={clamp((t - c.queue - .8) / .3)}>BACK</Txt>
    <Chip x={1450} y={300} size={28} text="join at the BACK · append()" color={G} opacity={clamp((t - back) / .3)} />
    <Chip x={620} y={300} size={28} text="leave from the FRONT · popleft()" color={Y} opacity={clamp((t - front) / .3)} />
    <g opacity={clamp((t - c["queue.2"]) / .3)}>
      <Txt x={960} y={770} size={72} anchor="middle"><tspan fill={Y}>F</tspan>irst <tspan fill={Y}>I</tspan>n, <tspan fill={Y}>F</tspan>irst <tspan fill={Y}>O</tspan>ut</Txt>
    </g>
  </g>;
}

// ---------------------------------------------------------------- 5 · BFS by hand (right panel)
function HandPanel({ c, t }: P) {
  const beat = beatNow(c, t);
  const hs = handState(c, t);
  if (beat === "loop") {
    const steps: [number, string, string][] = [[c.lp1, "① Take a node from the FRONT", Y], [c["loop.1"], "② Look at its NEIGHBOURS", BLUE], [c["loop.2"], "③ New ones: mark visited ✓, add to the BACK", G]];
    return <g>
      <Txt x={1000} y={200} size={26} fill={MUTED}>THE WHOLE ALGORITHM</Txt>
      {steps.map(([at, s, col], k) => t >= at && <g key={k} {...popAt(t, at, { x: 1400, y: 290 + k * 130 })}>
        <Card x={1000} y={235 + k * 130} w={840} h={110} stroke={col} sw={3} />
        <Txt x={1040} y={302 + k * 130} size={s.length > 34 ? 31 : 35}>{s}</Txt>
      </g>)}
      <g opacity={clamp((t - c["loop.2"] - .6) / .3)}>
        <path d="M 1830 650 Q 1880 470 1830 300" fill="none" stroke={MUTED} strokeWidth={4} strokeDasharray="10 8" />
        <Chip x={1420} y={700} size={26} text="↻ repeat until the queue is empty" color={MUTED} />
      </g>
    </g>;
  }
  const warn = beat === "hand2";
  return <g>
    <Txt x={1000} y={190} size={26} fill={MUTED}>BFS BY HAND · START = A</Txt>
    <QStrip x={1010} y={290} t={t} label="queue   (front → back)" items={hs.q.map(({ k, at }, i) => ({ text: k, at, color: warn && k === "C" && t >= c.h2wait ? RED : i === 0 ? Y : BLUE }))} />
    <g opacity={clamp((t - c.h1out) / .3)}>
      <Txt x={1010} y={440} size={30} fill={MUTED}>taking out:</Txt>
      {hs.current && <g key={hs.current} {...popAt(t, handEvents(c).filter(([, op, k]) => op === "out" && k === hs.current)[0][0], { x: 1260, y: 428 })}>
        <circle cx={1260} cy={428} r={38} fill={PANEL} stroke={Y} strokeWidth={5} /><Txt x={1260} y={442} size={38} anchor="middle">{hs.current}</Txt>
      </g>}
    </g>
    {t >= c.hand3 && <g {...popAt(t, c.hand3 + .1, { x: 1400, y: 540 })}>
      <Card x={1000} y={495} w={840} h={84} stroke={G} />
      <Txt x={1030} y={550} size={32} mono>visited = {"{"} <tspan fill={G}>{[...hs.seen.keys()].sort().join(", ")}</tspan> {"}"}</Txt>
    </g>}
    <g opacity={clamp((t - c.h1out) / .3)}>
      <Txt x={1010} y={640} size={30} fill={MUTED}>order:</Txt>
      {hs.order.map(({ k, at }, i) => <g key={k} {...popAt(t, at, { x: 1140 + i * 76, y: 628 })}>
        <circle cx={1140 + i * 76} cy={628} r={30} fill={LV[LEVEL[k]]} /><Txt x={1140 + i * 76} y={640} size={30} fill="#0b1016" anchor="middle">{k}</Txt>
      </g>)}
    </g>
    <Chip x={1420} y={740} size={26} text="A is done ✗" color={RED} bg="#2a1416" opacity={vis(t, c["hand2.1"] + .1, c.h2wait, .25)} />
    <Chip x={1420} y={740} size={26} text="C is already waiting ✗" color={RED} bg="#2a1416" opacity={vis(t, c.h2wait, c["hand2.2"], .25)} />
    <Chip x={1420} y={740} size={26} text="add them again → repeated work, or an endless loop" color={RED} bg="#2a1416" opacity={vis(t, c["hand2.2"] + .1, c.hand3, .25)} />
    <Chip x={1420} y={740} size={26} text="✓ mark when it JOINS the queue · skip if visited" color={G} opacity={vis(t, c["hand3.1"], c.hand4, .25)} />
    <Chip x={1420} y={740} size={26} text="nothing new to add" color={MUTED} opacity={vis(t, c.h4none, c.h4d, .25)} />
    <Chip x={1420} y={740} size={26} text="queue empty → stop ✓" color={G} opacity={vis(t, c.h4empty, c.h4order, .25)} />
    <Chip x={1420} y={740} size={26} text="level by level, like the ripples" color={Y} opacity={vis(t, c.h4order + .8, c.loop, .25)} />
  </g>;
}

// ---------------------------------------------------------------- 6 · the BFS code (right) + mini trace (left)
function bfsLines(c: C): Line[] {
  return [
    { text: "from collections import deque", at: c["code1.2"] + .05 },
    { text: "", at: 0 },
    { text: 'graph = {"A": ["B", "C"], "B": ["A", "C", "D"],', at: c["code1.1"] + .05 },
    { text: '         "C": ["A", "B", "D"], "D": ["B", "C", "E"],', at: c["code1.1"] + .8 },
    { text: '         "E": ["D"]}', at: c["code1.1"] + 1.5 },
    { text: "", at: 0 },
    { text: "def bfs(graph, start):", at: c.code2 + .05 },
    { text: "    visited = {start}", at: c.c2vis + .05 },
    { text: "    q = deque([start])", at: c["code2.1"] + .05 },
    { text: "    while q:", at: c.code3 + .05 },
    { text: "        node = q.popleft()", at: c.c3pop },
    { text: "        print(node)            # visit", at: c.c3visit },
    { text: "        for nb in graph[node]:", at: c["code3.1"] + .05 },
    { text: "            if nb not in visited:", at: c.code4 + .05 },
    { text: "                visited.add(nb)", at: c.c4add },
    { text: "                q.append(nb)", at: c.c4app },
  ];
}
function CodeScene({ c, t }: P) {
  const lines = bfsLines(c), ct = codeTrace(c, t);
  const active = activeFrom(t, lines, [[c.c4eleven, [0, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]], [c.code5, []], [c["code5.1"], [14, 15]]]);
  const badge = t >= c.c4eleven && t < c.code5 ? "11 LINES ✓" : t >= c.code5 ? "COMMON MISTAKE" : "PYTHON";
  return <g>
    <g opacity={clamp((t - c.code1) / .4)}><CodePanel t={t} x={950} y={112} w={920} h={700} title="bfs.py" badge={badge} lines={lines} active={active} size={26} lh={38} /></g>
    {t < c.c4eleven + .3 && <g opacity={clamp((t - c["code2.1"]) / .3) * (1 - clamp((t - c.c4eleven) / .3))}>
      <QStrip x={110} y={745} t={t} w={80} font={32} min={4} label="q" items={ct.q.map(({ k, at }) => ({ text: k, at }))} />
      <Txt x={560} y={700} size={24} fill={MUTED}>visited</Txt>
      <Txt x={560} y={760} size={34} mono>{"{"} <tspan fill={BLUE}>{ct.visited.map((v) => v.k).join(", ")}</tspan> {"}"}</Txt>
    </g>}
    <Chip x={470} y={740} size={30} text="prints A B C D E ✓ same as by hand" color={G} bg="#0f1c16" opacity={vis(t, c.c4eleven + .2, c.code5, .3)} />
    {t >= c["code5.1"] && <g opacity={clamp((t - c["code5.1"]) / .3)}>
      <Txt x={80} y={715} size={24} fill={G}>✓ mark when it joins:</Txt>
      <Txt x={420} y={715} size={30} mono>q = [C, D]</Txt>
      <g opacity={clamp((t - c["code5.2"]) / .3)}>
        <Txt x={80} y={775} size={24} fill={RED}>✗ mark when it leaves:</Txt>
        <Txt x={420} y={775} size={30} mono>q = [C, <tspan fill={RED}>C</tspan>, D]</Txt>
        <Txt x={700} y={775} size={24} fill={RED}>C twice!</Txt>
      </g>
    </g>}
  </g>;
}

// ---------------------------------------------------------------- 7 · levels = distance, the level loop
function DistPanel({ c, t }: P) {
  const beat = beatNow(c, t);
  if (beat === "dist") return <g>
    <Txt x={1000} y={200} size={26} fill={Y} opacity={clamp((t - c.dist) / .3)}>THE REAL POWER</Txt>
    <g opacity={clamp((t - c["dist.1"]) / .3)}><Txt x={1000} y={300} size={64}>level = <tspan fill={Y}>distance</tspan></Txt>
      <Txt x={1000} y={350} size={28} fill={MUTED}>fewest edges from the start</Txt></g>
    {t >= c["dist.2"] && <g {...popAt(t, c["dist.2"] + .1, { x: 1400, y: 470 })}>
      <Card x={1000} y={410} w={840} h={140} stroke={Y} />
      <Txt x={1035} y={465} size={30} fill={MUTED}>every edge counts the same →</Txt>
      <Txt x={1035} y={520} size={38}>BFS = <tspan fill={Y}>shortest path</tspan> · A → E = 3</Txt>
    </g>}
    <Chip x={1420} y={660} size={36} text="Minimum steps? → think BFS" color={G} opacity={clamp((t - c["dist.3"]) / .3)} />
  </g>;
  const lines: Line[] = [
    { text: "while q:", at: c.level + .2 },
    { text: "    for _ in range(len(q)):   # one level", at: c["level.1"] + .05 },
    { text: "        node = q.popleft()", at: c["level.2"] + .05 },
    { text: "        ...", at: c["level.2"] + .5 },
  ];
  return <g>
    <Txt x={1000} y={200} size={26} fill={MUTED}>ONE MORE LINE TO REMEMBER</Txt>
    <CodePanel t={t} x={990} y={240} w={860} h={290} title="one level at a time" lines={lines} active={activeFrom(t, lines, [[c["level.2"] + .6, [1]]])} size={28} lh={46} />
    <Chip x={1420} y={600} size={28} text="len(q) = how many nodes are in this level" color={Y} opacity={clamp((t - c["level.1"] - .3) / .3)} />
    <Chip x={1420} y={690} size={28} text="added during the loop → next level" color={PURPLE} opacity={clamp((t - c["level.3"]) / .3)} />
  </g>;
}
function LevelDemo({ c, t }: P) {
  if (beatNow(c, t) !== "level") return null;
  const popB = c["level.2"] + .2, popC = c["level.2"] + 1;
  const items: { text: string; at: number; color?: string; fade?: number }[] = [
    { text: "B", at: 0, color: BLUE, fade: clamp((t - popB) / .3) * .75 }, { text: "C", at: 0, color: BLUE, fade: clamp((t - popC) / .3) * .75 },
  ];
  if (t >= popB + .2) items.push({ text: "D", at: popB + .2, color: PURPLE });
  return <g opacity={clamp((t - c.level) / .3)}>
    <QStrip x={110} y={745} t={t} w={90} min={4} label="q at the start of a round" items={items} bracket={clamp((t - c["level.1"]) / .3)} bracketN={2} />
    <Txt x={560} y={757} size={30} fill={Y} opacity={clamp((t - c["level.1"]) / .3)}>len(q) = 2 → level 1</Txt>
    <Txt x={560} y={708} size={26} fill={PURPLE} opacity={clamp((t - c["level.3"]) / .3)}>D waits for the next round</Txt>
  </g>;
}

// ---------------------------------------------------------------- 8 · Rotting Oranges grids
const EX1 = [[2, 1, 1], [1, 1, 0], [0, 1, 1]];
const EX2 = [[2, 1, 1], [0, 1, 1], [1, 0, 1]];
const ROT: (number | null)[][] = [[0, 1, 2], [1, 2, null], [null, 3, 4]];
type Box = { size: number; x0: number; y0: number };
const BIG: Box = { size: 170, x0: 150, y0: 175 };
function Grid({ t, data, box, rotAt, mark, values = 0 }: { t: number; data: number[][]; box: Box; rotAt: (r: number, cc: number) => number; mark?: (r: number, cc: number) => string | null; values?: number }) {
  return <g>
    {data.map((row, r) => row.map((v, cc) => {
      const x = box.x0 + cc * box.size, y = box.y0 + r * box.size, at = rotAt(r, cc), m = mark?.(r, cc);
      const rotten = v === 2 || t >= at;
      return <g key={`${r}${cc}`}>
        <rect x={x + 5} y={y + 5} width={box.size - 10} height={box.size - 10} rx={box.size * .16} fill={v === 0 ? "#10161d" : "#18212b"} stroke={m ?? EDGE_C} strokeWidth={m ? 6 : 2} />
        {v !== 0 && <Orange x={x + box.size / 2} y={y + box.size / 2 + 4} size={box.size} rot={rotten ? 1 : 0} t={t} at={at} />}
        {values > 0 && <Txt x={x + box.size - 22} y={y + 36} size={24} anchor="middle" mono fill={v === 2 || rotten ? "#c49a6c" : v === 1 ? ORANGE : MUTED} opacity={values}>{String(rotten && v === 1 ? 2 : v)}</Txt>}
      </g>;
    }))}
  </g>;
}
const center = (box: Box, r: number, cc: number): Pt => ({ x: box.x0 + cc * box.size + box.size / 2, y: box.y0 + r * box.size + box.size / 2 });

function QuestionScene({ c, t }: P) {
  const legend: [number, string, string, string][] = [[c.q1zero, "0", "empty cell", MUTED], [c.q1one, "1", "fresh orange 🍊", ORANGE], [c.q1two, "2", "rotten orange 🟤", "#c49a6c"]];
  const a = center(BIG, 0, 0);
  return <g>
    <g opacity={clamp((t - c.q1) / .4)}><Grid t={t} data={EX1} box={BIG} rotAt={() => Infinity} values={clamp((t - c["q1.1"]) / .3)} mark={(r, cc) => t >= c.q2 && r === 0 && cc === 0 ? Y : null} /></g>
    {t >= c.q2dirs && [[0, 1], [1, 0]].map(([dr, dc], k) => <Link key={k} a={a} b={center(BIG, dr, dc)} s={clamp((t - c.q2dirs - k * .3) / .3)} color={G} w={8} arrow={1} />)}
    <g {...popAt(t, c.q1 + .3, { x: 1400, y: 215 })}>
      <Card x={990} y={160} w={860} h={110} stroke={ORANGE} sw={4} />
      <Txt x={1030} y={230} size={42}>994 · Rotting Oranges</Txt>
      <rect x={1660} y={192} width={160} height={46} rx={23} fill="#3a2a0f" /><Txt x={1740} y={224} size={24} anchor="middle" fill={ORANGE}>Medium</Txt>
    </g>
    {legend.map(([at, n, s, col], k) => t >= at && <g key={k} {...popAt(t, at, { x: 1400, y: 340 + k * 70 })}>
      <Txt x={1010} y={352 + k * 70} size={40} mono fill={col}>{n}</Txt>
      <Txt x={1060} y={350 + k * 70} size={32}>= {s}</Txt>
    </g>)}
    {t >= c.q2 && <g {...popAt(t, c.q2 + .1, { x: 1400, y: 590 })}>
      <Card x={990} y={530} w={860} h={120} stroke={G} />
      <Txt x={1030} y={583} size={30}>every minute: rotten → rots its fresh neighbours</Txt>
      <Txt x={1030} y={627} size={30} fill={G} opacity={clamp((t - c.q2dirs) / .3)}>↑ ↓ ← → only <tspan fill={RED}>· diagonals ✗</tspan></Txt>
    </g>}
    <Chip x={1200} y={720} size={30} text="⏱ minutes until no fresh?" color={Y} opacity={clamp((t - c["q2.1"]) / .3)} />
    <Chip x={1640} y={720} size={30} text="never? → −1" color={RED} bg="#2a1416" opacity={clamp((t - c["q2.2"]) / .3)} />
  </g>;
}

function simRotAt(c: C, r: number, cc: number): number {
  const m = ROT[r][cc];
  if (m === null) return Infinity;
  if (m === 0) return -Infinity;
  return [0, c.s1rot + .2 + (r === 1 ? .3 : 0), c.s2rot + .2 + (r === 1 ? .35 : 0), c.s2m3 + .5, c["sim2.2"] + .5][m];
}
function SimScene({ c, t }: P) {
  const ex2 = t >= c.sim3;
  const minute = t >= c["sim2.2"] ? 4 : t >= c.s2m3 ? 3 : t >= c.sim2 ? 2 : t >= c["sim1.1"] ? 1 : 0;
  let fresh = 6;
  for (let r = 0; r < 3; r++) for (let cc = 0; cc < 3; cc++) if (EX1[r][cc] === 1 && t >= simRotAt(c, r, cc)) fresh--;
  const log: [number, string][] = [[c["sim1.2"], "minute 1 · 2 rot · fresh 4"], [c["sim2.1"], "minute 2 · 2 rot · fresh 2"], [c.s2m3 + .6, "minute 3 · 1 rots · fresh 1"], [c["sim2.2"] + .6, "minute 4 · 1 rots · fresh 0"]];
  const stamp = !ex2 ? clamp((t - c.s2ans) / .25) : 0;
  return <g>
    <Txt x={BIG.x0} y={BIG.y0 - 20} size={26} fill={MUTED}>{ex2 ? "EXAMPLE 2" : "EXAMPLE 1"}</Txt>
    {!ex2 && <Grid t={t} data={EX1} box={BIG} rotAt={(r, cc) => simRotAt(c, r, cc)} mark={(r, cc) => { const m = ROT[r][cc]; return m && m === minute && t < simRotAt(c, r, cc) + 1.2 && t >= simRotAt(c, r, cc) ? G : null; }} />}
    {ex2 && <g opacity={clamp((t - c.sim3) / .3)}>
      <Grid t={t} data={EX2} box={BIG} rotAt={(r, cc) => (r === 2 && cc === 0 ? Infinity : -Infinity)} mark={(r, cc) => (r === 2 && cc === 0 ? RED : null)} />
      {[[1, 0], [2, 1]].map(([r, cc], k) => { const p = center(BIG, r, cc); return <Txt key={k} x={p.x} y={p.y + 22} size={60} anchor="middle" fill={RED} opacity={clamp((t - c.sim3 - .6 - k * .3) / .3)}>✗</Txt>; })}
    </g>}
    {stamp > 0 && <g opacity={stamp} transform={`translate(${BIG.x0 + BIG.size * 1.5} ${BIG.y0 + BIG.size * 1.5}) scale(${1.5 - .5 * stamp})`}>
      <circle r={96} fill={G} opacity={.25} /><circle r={78} fill={G} /><Txt x={0} y={28} size={80} anchor="middle" fill="#0b1016">4</Txt>
    </g>}
    {!ex2 && <g>
      <Card x={990} y={160} w={860} h={150} />
      <Txt x={1030} y={225} size={30} fill={MUTED}>⏱ minute</Txt>
      <Txt x={1030} y={285} size={56} mono fill={Y}>{minute}</Txt>
      <Txt x={1400} y={225} size={30} fill={MUTED}>fresh left</Txt>
      <Txt x={1400} y={285} size={56} mono fill={fresh === 0 ? G : ORANGE}>{fresh}</Txt>
      {log.map(([at, s], k) => <Txt key={k} x={1010} y={385 + k * 62} size={32} mono opacity={clamp((t - at) / .3)}>{s}</Txt>)}
      <Chip x={1420} y={680} size={34} text="answer = 4 minutes ✓" color={G} bg="#0f1c16" opacity={clamp((t - c.s2ans) / .3)} />
    </g>}
    {ex2 && <g opacity={clamp((t - c.sim3 - .2) / .3)}>
      <Card x={990} y={200} w={860} h={250} stroke={RED} fill="#1d1214" />
      <Txt x={1030} y={270} size={34}>bottom-left orange:</Txt>
      <Txt x={1030} y={320} size={34}>empty cells all around it</Txt>
      <Txt x={1030} y={400} size={34} fill={MUTED}>the rot can never reach it</Txt>
      <Chip x={1420} y={560} size={44} text="answer = −1" color={RED} bg="#2a1416" opacity={clamp((t - c.s3ans) / .3)} />
    </g>}
  </g>;
}

// ---------------------------------------------------------------- 9 · it's a graph · multi-source
function LinkScene({ c, t }: P) {
  const row = t >= c["link.1"];
  const box: Box = { size: 150, x0: 90, y0: 340 };
  const ROW = [[2, 1, 1, 1, 2]];
  const rowRot = (cc: number) => cc === 0 || cc === 4 ? -Infinity : cc === 2 ? c["link.3"] + .2 : c["link.2"] + .5;
  const nodes: [number, number][] = [];
  EX1.forEach((rw, r) => rw.forEach((v, cc) => { if (v) nodes.push([r, cc]); }));
  return <g>
    {!row && <g opacity={clamp((t - c.link) / .3)}>
      <Grid t={t} data={EX1} box={BIG} rotAt={() => Infinity} />
      <g opacity={clamp((t - c.link - .4) / .4)}>
        {nodes.flatMap(([r, cc]) => [[r + 1, cc], [r, cc + 1]].filter(([r2, c2]) => r2 < 3 && c2 < 3 && EX1[r2][c2]).map(([r2, c2]) =>
          <line key={`${r}${cc}${r2}${c2}`} x1={center(BIG, r, cc).x} y1={center(BIG, r, cc).y} x2={center(BIG, r2, c2).x} y2={center(BIG, r2, c2).y} stroke={INK} strokeWidth={6} opacity={.7} />))}
        {nodes.map(([r, cc]) => { const p = center(BIG, r, cc), m = ROT[r][cc]!; return <g key={`${r}${cc}`}>
          <circle cx={p.x} cy={p.y} r={34} fill={PANEL} stroke={LV[m]} strokeWidth={5} />
          <Txt x={p.x} y={p.y + 11} size={30} anchor="middle" fill={LV[m]}>{String(m)}</Txt>
        </g>; })}
      </g>
    </g>}
    {!row && <g>
      {([["cell = node", INK, c.link + .3], ["up · down · left · right = edges", SOFT, c.link + 1], ["1 minute = 1 BFS level", Y, c.link + 1.8]] as [string, string, number][]).map(([s, col, at], k) =>
        <Chip key={k} x={1420} y={280 + k * 120} size={36} text={s} color={col} opacity={clamp((t - at) / .3)} />)}
      <Txt x={1420} y={680} size={26} anchor="middle" fill={MUTED} opacity={clamp((t - c.link - 2) / .3)}>numbers = the minute each orange rots</Txt>
    </g>}
    {row && <g opacity={clamp((t - c["link.1"]) / .3)}>
      <Txt x={box.x0} y={box.y0 - 30} size={28} fill={MUTED}>TWO ROTTEN AT THE START</Txt>
      <Grid t={t} data={ROW} box={box} rotAt={(_, cc) => rowRot(cc)} mark={(_, cc) => (cc === 0 || cc === 4) && t >= c["link.2"] ? Y : null} />
      {[0, 4].map((cc) => t >= c["link.1"] + .3 && [0, 1, 2].map((k) => { const p = ((t - c["link.1"] - .3) * .5 + k / 3) % 1, q = center(box, 0, cc);
        return <circle key={`${cc}${k}`} cx={q.x} cy={q.y} r={50 + p * 260} fill="none" stroke={Y} strokeWidth={4} opacity={(1 - p) * .45} />; }))}
      <QStrip x={110} y={690} t={t} w={130} font={28} label="queue at the start" items={t >= c["link.2"] + .2 ? [{ text: "(0,0)", at: c["link.2"] + .2, color: Y }, { text: "(0,4)", at: c["link.2"] + .45, color: Y }] : []} />
      <Chip x={1420} y={300} size={30} text="both spread at the same time" color={INK} opacity={clamp((t - c["link.1"] - .4) / .3)} />
      <Chip x={1420} y={420} size={30} text="ALL rotten oranges → queue first" color={Y} opacity={clamp((t - c["link.2"]) / .3)} />
      <Chip x={1420} y={540} size={30} text="done in 2 minutes (from one end: 3)" color={G} opacity={clamp((t - c["link.3"] - .4) / .3)} />
      <g opacity={clamp((t - c["link.3"]) / .3)}><Txt x={1420} y={700} size={64} anchor="middle" fill={Y}>Multi-source BFS</Txt></g>
    </g>}
  </g>;
}

// ---------------------------------------------------------------- 10 · the solution, line by line, then the dry run
const SB: Box = { size: 122, x0: 100, y0: 175 };
function solLines(c: C): Line[] {
  return [
    { text: "from collections import deque", at: c.oc1 + .05 },
    { text: "def orangesRotting(grid):", at: c.oc1 + .5 },
    { text: "  m, n = len(grid), len(grid[0])", at: c.ocmn },
    { text: "  q, fresh = deque(), 0", at: c["oc1.1"] + .05 },
    { text: "  for r in range(m):", at: c.oc2 + .05 },
    { text: "    for c in range(n):", at: c.oc2 + .5 },
    { text: "      if grid[r][c] == 2: q.append((r, c))", at: c.ocRot },
    { text: "      elif grid[r][c] == 1: fresh += 1", at: c["oc2.1"] + .05 },
    { text: "  minutes = 0", at: c.oc3 + .05 },
    { text: "  while q and fresh:", at: c["oc3.1"] + .05 },
    { text: "    for _ in range(len(q)):", at: c["oc3.2"] + .05 },
    { text: "      r, c = q.popleft()", at: c.oc4 + .05 },
    { text: "      for dr, dc in ((1,0), (-1,0), (0,1), (0,-1)):", at: c["oc4.1"] + .05 },
    { text: "        nr, nc = r + dr, c + dc", at: c["oc4.2"] + .05 },
    { text: "        if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == 1:", at: c.oc5 + .05 },
    { text: "          grid[nr][nc] = 2", at: c.ocSet },
    { text: "          fresh -= 1", at: c.ocSub },
    { text: "          q.append((nr, nc))", at: c.ocApp },
    { text: "    minutes += 1", at: c["oc6.1"] + .05 },
    { text: "  return minutes if fresh == 0 else -1", at: c["oc6.2"] + .05 },
  ];
}
const ROUNDS: [number, number][][] = [[], [[1, 0], [0, 1]], [[1, 1], [0, 2]], [[2, 1]], [[2, 2]]];
function solState(c: C, t: number) {
  const r = ["d1r1", "d1r2", "d1r3", "d1r4"].map((k) => c[k]);
  const ex2 = t >= c.dry3;
  if (ex2) return { ex2, q: [] as string[], fresh: 1, minutes: null as number | null, round: 0 };
  let round = 0;
  r.forEach((at, k) => { if (t >= at + .3) round = k + 1; });
  let q: string[] = [], fresh: number | null = null;
  const scanP = clamp((t - c.oc2 - .3) / Math.max(.5, c["oc2.2"] - c.oc2 - .3));
  if (t >= c.oc2 + .3) {
    q = ["(0,0)"];
    let seen = 0;
    for (let k = 0; k < Math.min(9, Math.floor(scanP * 9) + 1); k++) if (EX1[Math.floor(k / 3)][k % 3] === 1) seen++;
    fresh = t >= c["oc2.2"] ? 6 : seen;
  }
  if (round > 0) { q = ROUNDS[round].map(([a, b]) => `(${a},${b})`); fresh = [6, 4, 2, 1, 0][round]; }
  let minutes: number | null = t >= c.oc3 ? 0 : null;
  r.forEach((at, k) => { if (t >= at + 1) minutes = k + 1; });
  return { ex2, q, fresh, minutes, round, scanP };
}
function SolutionScene({ c, t }: P) {
  const lines = solLines(c), st = solState(c, t), beat = beatNow(c, t);
  const r = ["d1r1", "d1r2", "d1r3", "d1r4"].map((k) => c[k]);
  const active = activeFrom(t, lines, [
    [c["oc2.2"], [4, 5, 6, 7]], [c["oc3.3"], [10]], [c.oc6, [15]],
    ...r.flatMap((at): [number, number[]][] => [[at, [10, 11, 12, 13, 14, 15, 16, 17]], [at + .9, [18]]]),
    [c.dry2, [9]], [c["dry2.2"], [19]], [c.dry3, [9]], [c.dry3 + 2.2, [19]],
  ]);
  const scanCell = st.scanP !== undefined && t >= c.oc2 + .3 && t < c["oc2.2"] ? Math.min(8, Math.floor(st.scanP * 9)) : -1;
  const cur = (beat === "oc4" || beat === "oc5") && t >= c.oc4 + .3;
  const targets = beat === "oc5" && t >= c.oc5 + .5;
  const rotAt = (rr: number, cc: number) => { const m = ROT[rr][cc]; return m === null ? Infinity : m === 0 ? -Infinity : r[m - 1] + .3; };
  const mark = (rr: number, cc: number): string | null => {
    if (rr * 3 + cc === scanCell) return BLUE;
    if (cur && rr === 0 && cc === 0) return Y;
    if (targets && ((rr === 1 && cc === 0) || (rr === 0 && cc === 1))) return G;
    if (beat === "dry1") { const m = ROT[rr][cc]; if (m && t >= r[m - 1] + .3 && t < r[m - 1] + 1.4) return G; }
    if (beat === "dry2" && rr === 2 && cc === 2) return Y;
    return null;
  };
  const stepText: Record<string, string> = { oc1: "setup", oc2: "step 1 · scan the grid", oc3: "step 2 · one round = one minute", oc4: "step 3 · the four neighbours",
    oc5: "step 4 · rot the fresh ones", oc6: "step 5 · count and return", dry1: "dry run · example 1", dry2: "why “and fresh”?", dry3: "dry run · example 2" };
  const a = center(SB, 0, 0);
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  return <g>
    <g opacity={clamp((t - c.oc1) / .4)}>
      <CodePanel t={t} x={880} y={104} w={990} h={712} title="rotting_oranges.py" badge={beat.startsWith("dry") ? "DRY RUN" : "LINE BY LINE"} lines={lines} active={active} size={22.5} lh={31}
        strike={{ line: 9, from: 10, to: 19, o: beat === "dry2" ? vis(t, c["dry2.1"], c["dry2.2"], .25) : 0 }} />
    </g>
    <Txt x={SB.x0} y={SB.y0 - 18} size={24} fill={MUTED}>{st.ex2 ? "EXAMPLE 2" : "EXAMPLE 1"}</Txt>
    {!st.ex2 && <Grid t={t} data={EX1} box={SB} rotAt={rotAt} mark={mark} />}
    {st.ex2 && <Grid t={t} data={EX2} box={SB} rotAt={(rr, cc) => (rr === 2 && cc === 0 ? Infinity : -Infinity)} mark={(rr, cc) => (rr === 2 && cc === 0 ? RED : null)} />}
    {cur && dirs.map(([dr, dc], k) => {
      const inside = dr >= 0 && dc >= 0, s = clamp((t - c["oc4.1"] - .2 - k * .3) / .25);
      const b = { x: a.x + dc * SB.size * .8, y: a.y + dr * SB.size * .8 };
      return s > 0 && <g key={k}>
        <line x1={a.x} y1={a.y} x2={lerp(a.x, b.x, s)} y2={lerp(a.y, b.y, s)} stroke={inside ? G : RED} strokeWidth={7} strokeLinecap="round" />
        {!inside && t >= c.oc5 + .3 && <Txt x={b.x + dc * 10} y={b.y + 12 + dr * 10} size={36} anchor="middle" fill={RED}>✗</Txt>}
      </g>;
    })}
    <Chip x={360} y={728} size={22} text="outside the grid ✗ · fresh inside ✓" color={G} opacity={vis(t, c.oc5 + .3, c.oc6, .25)} />
    <Chip x={360} y={728} size={22} text="2 = rotten = our visited mark" color={Y} opacity={vis(t, c.oc6 + .2, c["oc6.1"], .25)} />
    {/* variables */}
    <g opacity={clamp((t - c["oc1.1"]) / .3)}>
      <Card x={520} y={175} w={330} h={200} />
      <Txt x={545} y={245} size={32} mono opacity={st.minutes === null && !st.ex2 ? .35 : 1}>minutes = <tspan fill={Y}>{st.ex2 ? "–" : st.minutes ?? "–"}</tspan></Txt>
      <Txt x={545} y={320} size={32} mono>fresh = <tspan fill={st.fresh === 0 ? G : st.ex2 ? RED : ORANGE}>{st.fresh ?? 0}</tspan></Txt>
    </g>
    <g opacity={clamp((t - c["oc1.1"]) / .3)}>
      <QStrip x={110} y={640} t={t} w={128} font={28} min={4} label={st.ex2 ? "queue (ran out)" : "queue"} items={st.q.map((s) => ({ text: s, at: 0, color: beat === "dry2" ? Y : BLUE }))}
        bracket={beat === "oc3" && t >= c["oc3.2"] ? 1 : 0} bracketN={st.q.length} />
    </g>
    {beat === "oc3" && <Txt x={110} y={735} size={24} fill={Y} opacity={clamp((t - c["oc3.2"] - .3) / .3)}>len(q) = this minute's oranges</Txt>}
    {beat === "dry2" && <g>
      <Chip x={470} y={790} size={26} text="q not empty ✓ · fresh = 0 → stop" color={G} opacity={vis(t, c.dry2 + .4, c["dry2.1"], .25)} />
      <Chip x={470} y={790} size={26} text="without “and fresh” → one more round → 5 ✗" color={RED} bg="#2a1416" opacity={vis(t, c["dry2.1"] + .2, c["dry2.2"], .25)} />
      <Chip x={470} y={790} size={28} text="with it → return 4 ✓" color={G} bg="#0f1c16" opacity={clamp((t - c.d2with) / .3)} />
    </g>}
    {st.ex2 && <Chip x={470} y={790} size={28} text="queue empty, fresh = 1 → return −1" color={RED} bg="#2a1416" opacity={clamp((t - c.dry3 - .6) / .3)} />}
    {!st.ex2 && beat !== "dry2" && stepText[beat] && <Chip x={470} y={790} size={24} text={stepText[beat]} color={MUTED} />}
  </g>;
}

// ---------------------------------------------------------------- 11 · complexity + template, practice, next
function WrapScene({ c, t }: P) {
  const changes: [string, string][] = [["what a node is", BLUE], ["who its neighbours are", G], ["what you count", Y]];
  const tl: Line[] = [
    { text: "q = deque(starts); visited = set(starts)", at: c.tpl + .2 },
    { text: "while q:", at: c.tpl + .6 },
    { text: "    node = q.popleft()", at: c["tpl.1"] },
    { text: "    for nb in neighbours(node):", at: c["tpl.1"] + .5 },
    { text: "        if nb not in visited:", at: c["tpl.1"] + 1 },
    { text: "            visited.add(nb); q.append(nb)", at: c["tpl.1"] + 1.6 },
  ];
  return <g>
    {[["⏱ time · O(m × n)", Y], ["📦 space · O(m × n)", BLUE]].map(([s, col], k) => t >= c.cx + .3 + k * .3 && <g key={k} {...popAt(t, c.cx + .3 + k * .3, { x: 620 + k * 680, y: 210 })}>
      <rect x={620 + k * 680 - 300} y={165} width={600} height={90} rx={45} fill="#141c25" stroke={col} strokeWidth={4} />
      <Txt x={620 + k * 680} y={224} size={38} anchor="middle" mono fill={col}>{s}</Txt>
    </g>)}
    <Txt x={960} y={305} size={28} anchor="middle" fill={G} opacity={clamp((t - c.cx - 1.2) / .3)}>each cell joins the queue at most once</Txt>
    {t >= c.tpl && <g opacity={clamp((t - c.tpl) / .3)}>
      <CodePanel t={t} x={170} y={350} w={1000} h={330} title="the BFS template" lines={tl} active={[]} size={27} lh={42} />
      <Txt x={1240} y={395} size={26} fill={MUTED} opacity={clamp((t - c["tpl.2"]) / .3)}>ONLY 3 THINGS CHANGE</Txt>
      {changes.map(([s, col], k) => t >= c["tpl.2"] + .4 + k * .6 && <g key={k} {...popAt(t, c["tpl.2"] + .4 + k * .6, { x: 1480, y: 470 + k * 90 })}>
        <Card x={1240} y={425 + k * 90} w={500} h={72} stroke={col} />
        <Txt x={1270} y={472 + k * 90} size={32} fill={col}>{`${k + 1}. ${s}`}</Txt>
      </g>)}
    </g>}
  </g>;
}
function PracScene({ c, t }: P) {
  const cards: [string, string, string, string][] = [["542", "01 Matrix", "start from every 0 at once", BLUE], ["1091", "Shortest Path in Binary Matrix", "8 directions, count the steps", PURPLE], ["200", "Number of Islands", "BFS from each unvisited land cell", G]];
  return <g>
    <Txt x={960} y={200} size={30} anchor="middle" fill={MUTED} opacity={clamp((t - c.prac) / .3)}>PRACTICE · SAME TEMPLATE</Txt>
    {cards.map(([n, title, hint, col], k) => {
      const at = c[`prac.${k}`] + (k === 0 ? .4 : .1), x = 360 + k * 600;
      return t >= at && <g key={k} {...popAt(t, at, { x, y: 470 })}>
        <Card x={x - 270} y={270} w={540} h={400} stroke={col} sw={4} />
        <Txt x={x} y={360} size={30} anchor="middle" fill={MUTED}>LeetCode</Txt>
        <Txt x={x} y={450} size={84} anchor="middle" mono fill={col}>{n}</Txt>
        <Txt x={x} y={535} size={title.length > 20 ? 29 : 36} anchor="middle">{title}</Txt>
        <Txt x={x} y={600} size={24} anchor="middle" fill={MUTED}>{hint}</Txt>
      </g>;
    })}
  </g>;
}
function EndScene({ c, t }: P) {
  const parts: [string, string][] = [["Part 1 · Basics ✓", G], ["Part 2 · BFS ✓", G], ["Part 3 · DFS ▶", Y]];
  return <g opacity={1 - clamp((t - c["cta.1"]) / .3) * .85}>
    <Txt x={960} y={250} size={30} anchor="middle" fill={MUTED}>NEXT IN THE DSA GRAPH SERIES</Txt>
    <Txt x={960} y={420} size={160} anchor="middle" fill={Y} opacity={clamp((t - c.cta - .2) / .3)}>DFS</Txt>
    <Txt x={960} y={490} size={36} anchor="middle" opacity={clamp((t - c.cta - .5) / .3)}>Depth First Search · goes deep, not wide</Txt>
    {parts.map(([s, col], k) => t >= c.cta + .8 + k * .2 && <g key={k} {...popAt(t, c.cta + .8 + k * .2, { x: 560 + k * 400, y: 640 })}>
      <rect x={560 + k * 400 - 180} y={600} width={360} height={80} rx={40} fill="#141c25" stroke={col} strokeWidth={k === 2 ? 5 : 3} />
      <Txt x={560 + k * 400} y={652} size={30} anchor="middle" fill={col}>{s}</Txt>
    </g>)}
  </g>;
}

// ---------------------------------------------------------------- frame
export function GraphBfsLongFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => bfsLongCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const sc = sceneAt(c, t);
  const fade = sc.name === "hook" ? 1 : inOut(clamp((t - sc.from) / .45));
  const steps = !["hook", "title", "end"].includes(sc.name);
  const step = [...STEPS].reverse().find(([id]) => t >= c[id]);
  const stepW = (s: string) => s.length * 12.5 + 34;
  let sx = 1860 - STEPS.reduce((s, [, l]) => s + stepW(l) + 10, -10);
  const scenes: Record<string, (p: P) => ReactNode> = {
    hook: HookScene, title: TitleScene, graph: IdeaPanel, queue: QueueScene, hand: HandPanel, code: CodeScene, dist: DistPanel,
    question: QuestionScene, sim: SimScene, link: LinkScene, solution: SolutionScene, wrap: WrapScene, prac: PracScene, end: EndScene,
  };
  const Scene = scenes[sc.name];
  const ending = t >= c["cta.1"];

  return <article id="reel-frame" className="lf ub bfl">
    <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: "absolute", inset: 0 }} role="img"
      aria-label="16:9 motion graphic teaching BFS to beginners. A 'you' node lights up friends ring by ring next to Meta Research's 3.57 degrees result. The five-node graph from part 1 (A to E) shows nodes, edges and neighbours, then BFS levels like ripples. A ticket-counter line explains the queue. BFS is run by hand with the queue, the visited set and the visiting order, including the repeated-visit problem. Python BFS code types in one line at a time next to a mini trace. Levels become distances and the shortest path. Rotting Oranges, LeetCode 994, is simulated minute by minute, shown as a graph, then multi-source BFS. Its Python solution types in line by line and is dry-run with the grid, queue, minutes and fresh counters. The video ends with complexity, the reusable BFS template, three practice problems and a teaser for DFS.">
      <defs>
        <filter id="gb-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter>
        <filter id="bl-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter>
        <pattern id="bl-dots" width="48" height="48" patternUnits="userSpaceOnUse"><circle cx="24" cy="24" r="2" fill="#ffffff12" /></pattern>
      </defs>
      <rect width={1920} height={1080} fill="#0b1016" />
      <rect width={1920} height={1080} fill="url(#bl-dots)" />
      <GraphLayer c={c} t={t} />
      <LevelDemo c={c} t={t} />
      <g opacity={fade} key={sc.name}>{Scene({ c, t })}</g>
      {steps && <g opacity={clamp((t - c.recap) / .4)}>
        <Txt x={60} y={72} size={24} fill={MUTED}>DSA · GRAPHS · PART 2</Txt>
        {STEPS.map(([id, label]) => {
          const x = sx, w = stepW(label), on = step?.[0] === id, done = t >= c[id] && !on;
          sx += w + 10;
          return <g key={id}>
            <rect x={x} y={44} width={w} height={40} rx={20} fill={on ? Y : done ? "#1d2a38" : "#121a23"} />
            <Txt x={x + w / 2} y={71} size={20} anchor="middle" fill={on ? "#0b1016" : done ? INK : "#5b6878"}>{label}</Txt>
          </g>;
        })}
      </g>}
      {(sc.name === "graph" && beatNow(c, t) === "idea1") || sc.name === "queue" ? <Txt x={60} y={1050} size={18} fill="#5b6878">ILLUSTRATIVE</Txt> : null}
    </svg>
    <ProofCard t={t} at={c["hook.0"] + .5} until={c["hook.1"] - .05} src={PROOF + "degrees.png"} credit="Meta Research · Feb 2016" mark={[0, 30, 100, 70]} y={260} x={1000} width={840} tilt={-1} />
    {ending && <div className="lf-end" style={{ opacity: clamp((t - c["cta.1"]) / .35), background: "radial-gradient(ellipse at center, #141c25 0%, #0b1016 75%)" }}>
      <strong>Next: <span style={{ display: "inline", color: Y, fontSize: "inherit", margin: 0 }}>DFS</span></strong>
      <span>DSA Graph Series · Part 3</span>
      <button>Subscribe</button>
    </div>}
    <div className={`lf-caption ${caption && !ending ? "" : "gap"}`}>{caption}</div>
    <div className="lf-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%`, background: Y }} /></div>
    {timeline.silent && <div className="lf-watermark">STORYBOARD · NO VOICE</div>}
    {guides && <div className="safe-guide"><span>SAFE AREA</span></div>}
  </article>;
}
