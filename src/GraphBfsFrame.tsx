import { useMemo, type ReactNode } from "react";
import { Shot } from "./motion/Kinetic";
import { EndCard, ProofCard, silentSegment } from "./motion/Story";
import { clamp, inOut, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type BfsCues, CODE_BEATS, bfsCues, bfsScene } from "./bfsModel";
import { Chip, lerp, vis } from "./BlinkitHldFrame";
import { AT, BLUE, EDGES, G, GNode, INK, KEYS, LINE, Link, MUTED, ORANGE, PANEL, PURPLE, Pulses, R, RED, Y, mid, popAt, type K, type Pt } from "./GraphBasicsFrame";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import "./uberGeo.css";
import "./blinkitHld.css";

// "BFS + Rotting Oranges" (DSA graph series, part 2): Meta's 3.57-degrees number as the hook, BFS ring by ring on the
// part-1 graph with a queue and visited ticks, levels as distances, then LeetCode 994 on Example 1 with the Python
// solution highlighted line by line while the grid, queue and variables update in sync. Ripples and queue are illustrative.
const PROOF = "/proof/graph-bfs/";
type P = { c: BfsCues; t: number };
const LEVEL: Record<K, number> = { A: 0, B: 1, C: 1, D: 2, E: 3 };
const LV_COLOR = [Y, BLUE, PURPLE, ORANGE];

// ---------- Rotting Oranges, Example 1 ----------
const EX1 = [[2, 1, 1], [1, 1, 0], [0, 1, 1]];
const EX2 = [[2, 1, 1], [0, 1, 1], [1, 0, 1]];
/** Minute each cell rots in Example 1 (null = empty). */
const ROT: (number | null)[][] = [[0, 1, 2], [1, 2, null], [null, 3, 4]];
const cellName = (r: number, cc: number) => `(${r},${cc})`;

/** When a cell turns rotten on screen: minute-1 cells in the neighbours step, later ones on their dry-run minute. */
function rotAt(c: BfsCues, r: number, cc: number): number {
  const m = ROT[r][cc];
  if (m === null) return Infinity;
  if (m === 0) return -Infinity;
  if (m === 1) return c["neighbours.2"] + (r === 1 ? .3 : .7);
  return c[`dryrun.${m}`] + .25;
}

/** Grid placement: big and centred for the question, small on the left while the code runs. */
function gridBox(c: BfsCues, t: number) {
  const k = inOut((t - c.setup) / .6);
  return { size: lerp(150, 104, k), x0: lerp(315, 70, k), y0: lerp(770, 905, k) };
}

export function Orange({ x, y, size, rot, t, at }: { x: number; y: number; size: number; rot: number; t: number; at: number }) {
  const r = size * .33, puff = vis(t, at, at + .5, .12);
  const fill = rot >= 1 ? "#5b4a2e" : rot <= 0 ? "#ff9f1c" : lerp(0, 1, rot) > .5 ? "#5b4a2e" : "#ff9f1c";
  const s = 1 + .18 * Math.sin(clamp((t - at) / .35) * Math.PI);
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    {puff > 0 && <circle r={r * 1.9} fill="#9bbf4a" opacity={.35 * puff} />}
    <circle r={r} fill={fill} stroke={rot >= .5 ? "#3a2f1d" : "#ffbf5f"} strokeWidth={3} />
    {rot < .5 ? <>
      <ellipse cx={-r * .32} cy={-r * .35} rx={r * .28} ry={r * .16} fill="#ffd9a0" opacity={.8} />
      <ellipse cx={r * .25} cy={-r * 1.02} rx={r * .32} ry={r * .14} fill="#3ee08a" transform={`rotate(-25 ${r * .25} ${-r * 1.02})`} />
    </> : <>
      <circle cx={-r * .35} cy={-r * .2} r={r * .2} fill="#7a8b3a" />
      <circle cx={r * .3} cy={r * .25} r={r * .16} fill="#3a2f1d" />
      <circle cx={r * .1} cy={-r * .45} r={r * .11} fill="#7a8b3a" />
    </>}
  </g>;
}

function Grid({ c, t, data = EX1, box, rots, mark }: P & { data?: number[][]; box: { size: number; x0: number; y0: number }; rots: (r: number, cc: number) => number; mark?: (r: number, cc: number) => string | null }) {
  return <g>
    {data.map((row, r) => row.map((v, cc) => {
      const x = box.x0 + cc * box.size, y = box.y0 + r * box.size, at = rots(r, cc), m = mark?.(r, cc);
      return <g key={`${r}${cc}`}>
        <rect x={x + 5} y={y + 5} width={box.size - 10} height={box.size - 10} rx={box.size * .16} fill={v === 0 ? "#10161d" : "#18212b"} stroke={m ?? "#2a3644"} strokeWidth={m ? 5 : 2} />
        {v !== 0 && <Orange x={x + box.size / 2} y={y + box.size / 2 + 4} size={box.size} rot={v === 2 || t >= at ? 1 : 0} t={t} at={at} />}
      </g>;
    }))}
  </g>;
}

// ---------- shared pieces ----------
function QueueStrip({ x, y, items, t = 0, label = "queue", w = 104, color = Y, bracket = 0 }: { x: number; y: number; items: { text: string; at: number }[]; t?: number; label?: string; w?: number; color?: string; bracket?: number }) {
  return <g>
    <text x={x} y={y - 46} className="ub-svgtxt" fontSize={24} fill={MUTED}>{label}</text>
    <rect x={x - 10} y={y - 38} width={Math.max(4, items.length) * (w + 10) + 10} height={76} rx={18} fill="#0f151c" stroke="#2a3644" strokeWidth={2} />
    {bracket > 0 && items.length > 0 && <rect x={x - 6} y={y - 34} width={items.length * (w + 10) + 2} height={68} rx={16} fill="none" stroke={Y} strokeWidth={4} strokeDasharray="10 8" opacity={bracket} />}
    {items.map((it, k) => <g key={it.text + k} {...(it.at > 0 ? popAt(t, it.at, { x: x + k * (w + 10) + w / 2, y }) : {})}>
      <rect x={x + k * (w + 10)} y={y - 28} width={w} height={56} rx={12} fill="#1d2a38" stroke={color} strokeWidth={3} />
      <text x={x + k * (w + 10) + w / 2} y={y + 9} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={w > 80 ? 24 : 30} fill={INK}>{it.text}</text>
    </g>)}
  </g>;
}

function WordStrip({ c, t }: P) {
  const from = c["idea"], to = c.setup;
  if (t < from || t > to + .3) return null;
  const words = ["BFS", "Queue", "Visited", "Level", "Grid", "Multi-src"];
  const on = [c.idea, c.queue, c["queue.2"], c.levels, c.question, c.approach];
  return <g opacity={clamp((t - from) / .3) * (1 - clamp((t - to) / .3))}>
    {words.map((word, k) => {
      const x = 190 + k * 140, active = t >= on[k] && (k + 1 >= on.length || t < on[k + 1]), done = t >= on[k] && !active;
      const color = active ? Y : done ? G : MUTED;
      return <g key={word}>
        {active && <rect x={x - 70} y={606} width={140} height={68} rx={34} fill={Y} opacity={.22} />}
        <rect x={x - 64} y={612} width={128} height={56} rx={28} fill="#141c25" stroke={color} strokeWidth={active ? 4 : 2.5} />
        <text x={x} y={648} textAnchor="middle" className="ub-svgtxt" fontSize={k === 5 ? 19 : 22} fill={done || active ? INK : MUTED}>{word}</text>
        {done && <g {...popAt(t, on[k + 1], { x: x + 56, y: 614 })}><circle cx={x + 56} cy={614} r={15} fill={G} /><text x={x + 56} y={621} textAnchor="middle" className="ub-svgtxt" fontSize={18} fill="#0b1016">✓</text></g>}
      </g>;
    })}
  </g>;
}

// ---------- 1 · hook: You, friends, friends of friends ----------
const CENTER = { x: 540, y: 1040 };
const RING1 = Array.from({ length: 6 }, (_, k) => ({ x: CENTER.x + 210 * Math.cos(k * Math.PI / 3 - Math.PI / 2), y: CENTER.y + 210 * Math.sin(k * Math.PI / 3 - Math.PI / 2) }));
const RING2 = Array.from({ length: 12 }, (_, k) => ({ x: CENTER.x + 380 * Math.cos(k * Math.PI / 6 - Math.PI / 2 + .26), y: CENTER.y + 360 * Math.sin(k * Math.PI / 6 - Math.PI / 2 + .26) }));

function HookScene({ c, t }: P) {
  const o = vis(t, -1, c.series, .35);
  if (o <= 0) return null;
  const dim = 1 - .8 * vis(t, c["hook.1"] + .3, c["hook.2"], .3);
  const again = t >= c["hook.2"];
  const base = again ? c["hook.2"] + .1 : .1;
  const lv = (k: number) => t >= base + .15 + k * .45;
  return <g opacity={o * dim}>
    {[0, 1, 2].map((k) => {
      const p = ((t - base) * .5 + k / 3) % 1;
      return t > base && <circle key={k} cx={CENTER.x} cy={CENTER.y} r={60 + p * 440} fill="none" stroke={Y} strokeWidth={4} opacity={(1 - p) * .45} />;
    })}
    {RING1.map((p, k) => <Link key={`a${k}`} a={CENTER} b={p} s={lv(1) ? 1 : 0} color={lv(1) ? BLUE : LINE} w={4} />)}
    {RING2.map((p, k) => <Link key={`b${k}`} a={RING1[Math.floor(k / 2)]} b={p} s={lv(2) ? 1 : 0} color={PURPLE} w={3} />)}
    {RING2.map((p, k) => lv(2) && <g key={k} {...popAt(t, base + .15 + 2 * .45 + k * .02, p)}>
      <circle cx={p.x} cy={p.y} r={30} fill={PANEL} stroke={PURPLE} strokeWidth={4} /><text x={p.x} y={p.y + 11} textAnchor="middle" fontSize={30}>🙂</text>
    </g>)}
    {RING1.map((p, k) => lv(1) && <g key={k} {...popAt(t, base + .6 + k * .03, p)}>
      <circle cx={p.x} cy={p.y} r={36} fill={PANEL} stroke={BLUE} strokeWidth={5} /><text x={p.x} y={p.y + 13} textAnchor="middle" fontSize={34}>🙂</text>
    </g>)}
    <g {...popAt(t, base, CENTER)}>
      <circle cx={CENTER.x} cy={CENTER.y} r={70} fill={Y} opacity={.4} filter="url(#gb-glow)" />
      <circle cx={CENTER.x} cy={CENTER.y} r={52} fill={PANEL} stroke={Y} strokeWidth={6} />
      <text x={CENTER.x} y={CENTER.y + 18} textAnchor="middle" fontSize={50}>🙋</text>
    </g>
    <Chip x={CENTER.x} y={CENTER.y + 100} size={22} text="you" color={Y} opacity={clamp((t - base - .3) / .3)} />
    {again && <>
      <Chip x={CENTER.x} y={CENTER.y - 250} size={22} text="level 1 · friends" color={BLUE} opacity={clamp((t - base - .7) / .3)} />
      <Chip x={CENTER.x} y={CENTER.y + 395} size={22} text="level 2 · friends of friends" color={PURPLE} opacity={clamp((t - base - 1.2) / .3)} />
    </>}
  </g>;
}

// ---------- 2 · series ----------
function SeriesScene({ c, t }: P) {
  const o = vis(t, c.series, c.idea, .3);
  if (o <= 0) return null;
  const cards: [string, string, string][] = [["Q1", "Basics", G], ["Q2", "BFS", Y], ["Q3", "🔒", "#2a3644"], ["Q4", "🔒", "#2a3644"], ["Q5", "🔒", "#2a3644"]];
  return <g opacity={o}>
    <g {...popAt(t, c.series + .1, { x: 540, y: 790 })}>
      <rect x={250} y={755} width={580} height={70} rx={35} fill={Y} />
      <text x={540} y={801} textAnchor="middle" className="ub-svgtxt" fontSize={32} fill="#0b1016">DSA · GRAPH SERIES · PART 2</text>
    </g>
    {cards.map(([q, label, color], k) => {
      const x = 180 + k * 180, at = c.series + .3 + k * .2, now = k === 1 && t >= c["series.1"];
      return t >= at && <g key={q} {...popAt(t, at, { x, y: 985 })}>
        {now && <rect x={x - 92} y={872} width={184} height={226} rx={30} fill={Y} opacity={.4} filter="url(#gb-glow)" />}
        <rect x={x - 80} y={880} width={160} height={210} rx={26} fill="#141c25" stroke={color} strokeWidth={now ? 5 : 3} />
        <text x={x} y={950} textAnchor="middle" className="ub-svgtxt" fontSize={40} fill={k < 2 ? INK : MUTED}>{q}</text>
        <text x={x} y={1030} textAnchor="middle" className="ub-svgtxt" fontSize={label.length > 3 ? 28 : 38} fill={k === 0 ? G : k === 1 ? Y : MUTED}>{label}</text>
        {k === 0 && <text x={x + 58} y={902} textAnchor="middle" className="ub-svgtxt" fontSize={30} fill={G}>✓</text>}
      </g>;
    })}
    <Chip x={180} y={1150} size={22} text="done ✓" color={G} opacity={clamp((t - c.series - 1) / .3)} />
    <Chip x={360} y={1150} size={22} text="today ▶" color={Y} opacity={clamp((t - c["series.1"] - .1) / .3)} />
  </g>;
}

// ---------- 3–5 · BFS on the part-1 graph ----------
type QEvent = [number, "in" | "out" | "bounce", K];
function queueEvents(c: BfsCues): QEvent[] {
  return [[c.queue + .4, "in", "A"], [c["queue.1"] + .1, "out", "A"], [c["queue.1"] + .55, "in", "B"], [c["queue.1"] + 1, "in", "C"],
    [c["queue.1"] + 1.45, "out", "B"], [c["queue.1"] + 1.9, "in", "D"], [c["queue.2"] + .1, "out", "C"], [c["queue.2"] + .9, "bounce", "A"],
    [c["queue.2"] + 1.6, "out", "D"], [c["queue.2"] + 1.6, "in", "E"], [c["queue.2"] + 2.05, "out", "E"]];
}
function queueState(c: BfsCues, t: number) {
  const q: { text: string; at: number }[] = [], visited = new Map<K, number>();
  let current: K | null = null, bounce = -1;
  for (const [at, op, k] of queueEvents(c)) {
    if (t < at) break;
    if (op === "in") { q.push({ text: k, at }); visited.set(k, at); }
    if (op === "out") { q.shift(); current = k; }
    if (op === "bounce") bounce = at;
  }
  return { q, visited, current, bounce };
}

function GraphScene({ c, t }: P) {
  const o = vis(t, c.idea + .05, c.question, .3);
  if (o <= 0) return null;
  const sc = bfsScene(c, t).name;
  const stone = vis(t, c["idea.1"], c["idea.2"] + .1, .25);
  const showGraph = t >= c["idea.2"];
  const lvAt = (k: K) => sc === "idea" ? c["idea.2"] + .2 + LEVEL[k] * .5 : sc === "levels" ? c.levels + .4 + KEYS.indexOf(k) * .2 : -1;
  const qs = queueState(c, t);
  const path: [K, K][] = [["A", "B"], ["B", "D"], ["D", "E"]];
  const gold = sc === "levels" && t >= c["levels.2"];
  return <g opacity={o}>
    {stone > 0 && <g opacity={stone}>
      <circle cx={540} cy={lerp(700, 1040, out((t - c["idea.1"]) / .3))} r={26} fill="#8a97a6" />
      {[0, 1, 2, 3].map((k) => {
        const p = ((t - c["idea.1"] - .3) * .45 + k / 4) % 1;
        return t > c["idea.1"] + .3 && <ellipse key={k} cx={540} cy={1040} rx={40 + p * 420} ry={(40 + p * 420) * .45} fill="none" stroke={BLUE} strokeWidth={5} opacity={(1 - p) * .7} />;
      })}
    </g>}
    {showGraph && <g opacity={clamp((t - c["idea.2"]) / .3)}>
      {sc === "idea" && [0, 1, 2].map((k) => {
        const p = ((t - c["idea.2"] - .2) * .5 + k / 3) % 1;
        return <circle key={k} cx={AT.A.x} cy={AT.A.y} r={R + p * 700} fill="none" stroke={Y} strokeWidth={4} opacity={(1 - p) * .4} />;
      })}
      {EDGES.map(([a, b], i) => {
        const onPath = gold && path.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
        const lit = sc === "queue" ? qs.visited.has(a) && qs.visited.has(b) : sc === "idea" ? t >= Math.max(lvAt(a), lvAt(b)) : true;
        return <g key={i}>
          <Link a={AT[a]} b={AT[b]} color={onPath ? Y : lit ? "#7b93ad" : LINE} w={onPath ? 10 : 5} />
          {onPath && <Link a={AT[a]} b={AT[b]} color={Y} w={28} opacity={.22} />}
          {lit && <Pulses a={AT[a]} b={AT[b]} t={t} seed={i} color={onPath ? Y : "#bcd3ea"} />}
        </g>;
      })}
      {sc === "queue" && qs.bounce > 0 && t < qs.bounce + 1 && <g opacity={1 - clamp((t - qs.bounce - .6) / .4)}>
        <Link a={AT.C} b={AT.A} s={clamp((t - qs.bounce) / .25)} color={RED} w={6} arrow={1} dash="12 10" />
        <Chip x={AT.A.x + 120} y={(AT.A.y + AT.C.y) / 2} size={22} text="A already visited ✗" color={RED} bg="#2a1416" />
      </g>}
      {KEYS.map((k, i) => {
        const lvl = LEVEL[k];
        const on = sc === "queue" ? qs.visited.has(k) : t >= lvAt(k);
        const color = sc === "queue" ? (qs.current === k ? Y : on ? G : MUTED) : on ? LV_COLOR[lvl] : MUTED;
        const glow = sc === "queue" ? (qs.current === k ? 1 : 0) : sc === "idea" && on ? 1 - clamp((t - lvAt(k) - .5) / .6) : gold && k !== "C" ? .8 : 0;
        return <g key={k}>
          <GNode p={AT[k]} t={t} at={c["idea.2"] + i * .05} color={color} text={k} glow={glow} />
          {sc === "queue" && qs.visited.has(k) && <g {...popAt(t, qs.visited.get(k)!, { x: AT[k].x + 44, y: AT[k].y - 44 })}>
            <circle cx={AT[k].x + 44} cy={AT[k].y - 44} r={17} fill={G} /><text x={AT[k].x + 44} y={AT[k].y - 37} textAnchor="middle" className="ub-svgtxt" fontSize={20} fill="#0b1016">✓</text>
          </g>}
          {sc !== "queue" && on && <g {...popAt(t, lvAt(k), { x: AT[k].x, y: AT[k].y + R + 34 })}>
            <rect x={AT[k].x - 58} y={AT[k].y + R + 12} width={116} height={42} rx={21} fill={LV_COLOR[lvl]} />
            <text x={AT[k].x} y={AT[k].y + R + 41} textAnchor="middle" className="ub-svgtxt" fontSize={22} fill="#0b1016">{sc === "levels" ? `dist ${lvl}` : `level ${lvl}`}</text>
          </g>}
        </g>;
      })}
      {sc === "queue" && <QueueStrip x={290} y={1400} t={t} items={qs.q} w={84} label="queue (front → back)" />}
      {sc === "queue" && qs.current && <Chip x={150} y={1400} size={24} text={`out: ${qs.current}`} color={Y} />}
      {sc === "levels" && <Chip x={540} y={1400} size={26} text="shortest A → E = 3 steps ✓" color={Y} opacity={clamp((t - c["levels.2"] - .1) / .3)} />}
      {sc === "levels" && <Chip x={540} y={1400} size={24} text="unweighted = every edge costs 1" color={MUTED} opacity={vis(t, c["levels.1"] + .2, c["levels.2"], .25)} />}
    </g>}
  </g>;
}

// ---------- 6–7 · the question and the trick ----------
function OrangeScene({ c, t }: P) {
  const o = vis(t, c.question, c.setup + .7, .3);
  if (o <= 0) return null;
  const box = gridBox(c, t), big = t < c.setup;
  const at00 = { x: box.x0 + box.size / 2, y: box.y0 + box.size / 2 };
  return <g opacity={o}>
    {big && <g opacity={1 - clamp((t - c.setup) / .3)}>
      <g {...popAt(t, c.question + .3, { x: 540, y: 1360 })}>
        <rect x={150} y={1310} width={780} height={100} rx={26} fill="#141c25" stroke={ORANGE} strokeWidth={4} />
        <text x={190} y={1373} className="ub-svgtxt" fontSize={36} fill={INK}>994 · Rotting Oranges</text>
        <rect x={750} y={1338} width={150} height={44} rx={22} fill="#3a2a0f" /><text x={825} y={1369} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill={ORANGE}>Medium</text>
      </g>
      {[["🍊 1 = fresh", ORANGE], ["🟤 2 = rotten", "#b08a5a"], ["⬜ 0 = empty", MUTED]].map(([txt, col], k) =>
        <Chip key={k} x={230 + k * 310} y={720} size={22} text={txt} color={col} opacity={vis(t, c["question.1"] + .2 + k * .15, c["question.3"], .25)} />)}
      <Chip x={540} y={720} size={28} text="⏱ ? minutes" color={Y} opacity={vis(t, c["question.3"] + .1, c.approach, .25)} />
      {t >= c["question.2"] && t < c.approach && [[0, 1], [1, 0]].map(([dr, dc], k) => {
        const to = { x: at00.x + dc * box.size, y: at00.y + dr * box.size };
        return <g key={k} opacity={clamp((t - c["question.2"] - .3 - k * .15) / .2)}>
          <Link a={at00} b={to} color={G} w={7} arrow={1} />
        </g>;
      })}
      <Chip x={540} y={1250} size={22} text="4 directions: ↑ ↓ ← →" color={G} opacity={vis(t, c["question.2"] + .6, c["question.3"], .25)} />
      {t >= c.approach && <>
        {[0, 1, 2].map((k) => {
          const p = ((t - c.approach - .3) * .5 + k / 3) % 1;
          return <rect key={k} x={at00.x - 60 - p * 300} y={at00.y - 60 - p * 300} width={120 + p * 600} height={120 + p * 600} rx={30} fill="none" stroke={Y} strokeWidth={4} opacity={(1 - p) * .5 * clamp((t - c["approach.2"]) / .3)} />;
        })}
        <QueueStrip x={430} y={1300} t={t} items={t >= c.approach + .5 ? [{ text: "(0,0)", at: c.approach + .5 }] : []} label="queue: every rotten orange, together" />
        <Chip x={540} y={720} size={26} text="⏱ 1 level = 1 minute" color={Y} opacity={clamp((t - c["approach.2"] - .1) / .3)} />
      </>}
    </g>}
    {big && <Grid c={c} t={t} box={box} rots={() => Infinity} mark={(r, cc) => t >= c.approach && EX1[r][cc] === 2 ? Y : null} />}
  </g>;
}

// ---------- 8–12 · code, grid, queue and variables in sync ----------
const CODE = [
  "from collections import deque",
  "def orangesRotting(grid):",
  "  m, n = len(grid), len(grid[0])",
  "  q, fresh = deque(), 0",
  "  for r in range(m):",
  "    for c in range(n):",
  "      if grid[r][c] == 2: q.append((r, c))",
  "      elif grid[r][c] == 1: fresh += 1",
  "  minutes = 0",
  "  while q and fresh:",
  "    for _ in range(len(q)):",
  "      r, c = q.popleft()",
  "      for dr, dc in ((1,0), (-1,0), (0,1), (0,-1)):",
  "        nr, nc = r + dr, c + dc",
  "        if 0 <= nr < m and 0 <= nc < n and grid[nr][nc] == 1:",
  "          grid[nr][nc] = 2",
  "          fresh -= 1",
  "          q.append((nr, nc))",
  "    minutes += 1",
  "  return minutes if fresh == 0 else -1",
];
const TOKEN = /(\b(?:def|for|in|if|elif|while|return|and|else|from|import)\b)|(-?\b\d+\b)|(\b(?:len|range|deque|orangesRotting|popleft|append)\b)|(==|<=|-=|\+=|=)/g;
function CodeLine({ text, x, y }: { text: string; x: number; y: number }) {
  const parts: ReactNode[] = [];
  let last = 0, m: RegExpExecArray | null, k = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(text))) {
    if (m.index > last) parts.push(<tspan key={k++}>{text.slice(last, m.index)}</tspan>);
    const fill = m[1] ? "#c792ea" : m[2] ? "#f78c6c" : m[3] ? "#82aaff" : "#89ddff";
    parts.push(<tspan key={k++} fill={fill}>{m[0]}</tspan>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(<tspan key={k++}>{text.slice(last)}</tspan>);
  return <text x={x} y={y} className="ub-svgtxt ub-mono" fontSize={24} fill={INK} xmlSpace="preserve" style={{ whiteSpace: "pre" }}>{parts}</text>;
}

/** Highlighted code lines right now. */
function activeLines(c: BfsCues, t: number): number[] {
  const step = (pairs: [number, number[]][]) => { let cur: number[] = []; for (const [at, lines] of pairs) if (t >= at) cur = lines; return cur; };
  return step([
    [c.setup, [2, 3]], [c.setup + 1, [4, 5]], [c["setup.1"], [6]], [c["setup.2"], [7]], [c["setup.3"], [8]],
    [c.loop, [9]], [c["loop.1"], [10]],
    [c.neighbours, [11]], [c.neighbours + .5, [12]], [c.neighbours + .9, [13]], [c["neighbours.1"], [14]],
    [c["neighbours.2"] + .1, [15]], [c["neighbours.2"] + .5, [16]], [c["neighbours.2"] + .9, [17]],
    [c.dryrun, [9, 10]],
    ...[1, 2, 3, 4].flatMap((k): [number, number[]][] => [[c[`dryrun.${k}`], [18]], [c[`dryrun.${k}`] + .7, [11, 12, 13, 14, 15, 16, 17]]]),
    [c.result, [19]],
  ]);
}

function codeQueue(c: BfsCues, t: number): { text: string; at: number }[] {
  const scanHit = c.setup + .6;
  if (t < scanHit) return [];
  if (t < c.neighbours + .1) return [{ text: "(0,0)", at: scanHit }];
  const step = (k: number) => c[`dryrun.${k}`] + .25;
  const q: [number, number][][] = [[], [[1, 0], [0, 1]], [[1, 1], [0, 2]], [[2, 1]], [[2, 2]]];
  let level = 0;
  if (t >= c["neighbours.2"] + .3) level = 1;
  for (let k = 2; k <= 4; k++) if (t >= step(k)) level = k;
  let cells = q[level];
  if (level === 1 && t < c["neighbours.2"] + .7) cells = [[1, 0]];
  return cells.map(([r, cc]) => ({ text: cellName(r, cc), at: 0 }));
}

function freshCount(c: BfsCues, t: number): number {
  const scanEnd = c["setup.3"];
  if (t < scanEnd) return Math.min(6, Math.max(0, Math.floor((t - c.setup - .6) / Math.max(.3, (scanEnd - c.setup - .6) / 9) * 6 / 9 + .01)));
  let fresh = 6;
  for (let r = 0; r < 3; r++) for (let cc = 0; cc < 3; cc++) if (EX1[r][cc] === 1 && t >= rotAt(c, r, cc)) fresh--;
  return fresh;
}

function minutesNow(c: BfsCues, t: number): number | null {
  if (t < c["setup.3"]) return null;
  let m = 0;
  for (let k = 1; k <= 4; k++) if (t >= c[`dryrun.${k}`] + .1) m = k;
  return m;
}

function CodeScene({ c, t }: P) {
  const o = vis(t, c.setup, c.cta + .2, .35);
  if (o <= 0) return null;
  const lines = activeLines(c, t), box = gridBox(c, t), q = codeQueue(c, t), fresh = freshCount(c, t), mins = minutesNow(c, t);
  const sc = bfsScene(c, t).name;
  const x0 = 40, y0 = 176, lh = 27.5, top = y0 + 82;
  const stepText: Record<string, string> = {
    setup: "STEP 1 · SCAN", loop: "STEP 2 · ONE LEVEL", neighbours: "STEP 3 · 4 NEIGHBOURS", dryrun: "DRY RUN · EXAMPLE 1", result: "RETURN",
  };
  const scanP = clamp((t - c.setup - .6) / Math.max(.5, c["setup.3"] - c.setup - .6));
  const scanCell = Math.min(8, Math.floor(scanP * 9));
  const cur = sc === "neighbours" || (sc === "dryrun" && t < c["dryrun.1"]) ? [0, 0] : null;
  const ex2 = sc === "result" && t >= c["result.1"];
  const stamp = sc === "result" && !ex2 ? clamp((t - c.result - .4) / .25) : 0;
  const mark = (r: number, cc: number): string | null => {
    if (sc === "setup" && scanP > 0 && scanP < 1 && r * 3 + cc === scanCell) return BLUE;
    if (cur && r === cur[0] && cc === cur[1]) return Y;
    if (sc === "dryrun") for (let k = 1; k <= 4; k++) if (ROT[r][cc] === k && t >= c[`dryrun.${k}`] && t < c[`dryrun.${k}`] + 1.2) return G;
    return null;
  };
  return <g opacity={o}>
    {/* code panel */}
    <g {...popAt(t, c.setup + .05, { x: 540, y: 480 })}>
      <rect x={x0} y={y0} width={1000} height={624} rx={26} fill="#0b1118" stroke="#2a3644" strokeWidth={3} />
      <rect x={x0} y={y0} width={1000} height={56} rx={26} fill="#141c25" />
      <rect x={x0} y={y0 + 30} width={1000} height={26} fill="#141c25" />
      {[RED, Y, G].map((col, k) => <circle key={k} cx={x0 + 34 + k * 30} cy={y0 + 28} r={9} fill={col} opacity={.8} />)}
      <text x={x0 + 140} y={y0 + 37} className="ub-svgtxt ub-mono" fontSize={22} fill={MUTED}>rotting_oranges.py</text>
      <g>
        <rect x={x0 + 640} y={y0 + 10} width={340} height={38} rx={19} fill={Y} opacity={.95} />
        <text x={x0 + 810} y={y0 + 36} textAnchor="middle" className="ub-svgtxt" fontSize={20} fill="#0b1016">{stepText[sc] ?? "PYTHON"}</text>
      </g>
      {CODE.map((line, i) => {
        const y = top + i * lh, on = lines.includes(i);
        return <g key={i}>
          {on && <><rect x={x0 + 8} y={y - 21} width={984} height={lh} rx={6} fill={Y} opacity={.16} /><rect x={x0 + 8} y={y - 21} width={6} height={lh} fill={Y} /></>}
          <text x={x0 + 46} y={y} textAnchor="end" className="ub-svgtxt ub-mono" fontSize={18} fill={on ? Y : "#4b5866"}>{i + 1}</text>
          <g opacity={lines.length && !on ? .55 : 1}><CodeLine text={line} x={x0 + 62} y={y} /></g>
        </g>;
      })}
    </g>
    {/* grid */}
    <text x={box.x0} y={box.y0 - 18} className="ub-svgtxt" fontSize={24} fill={MUTED}>{ex2 ? "Example 2" : "Example 1"}</text>
    {!ex2 && <Grid c={c} t={t} box={box} rots={(r, cc) => rotAt(c, r, cc)} mark={mark} />}
    {ex2 && <Grid c={c} t={t} data={EX2} box={box} rots={(r, cc) => (r === 2 && cc === 0 ? Infinity : -Infinity)} mark={(r, cc) => (r === 2 && cc === 0 ? RED : null)} />}
    {sc === "neighbours" && [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dr, dc], k) => {
      const a = { x: box.x0 + box.size / 2, y: box.y0 + box.size / 2 }, b = { x: a.x + dc * box.size, y: a.y + dr * box.size };
      const inside = dr >= 0 && dc >= 0, s = clamp((t - c.neighbours - .3 - k * .2) / .25);
      return s > 0 && <g key={k}>
        <line x1={a.x} y1={a.y} x2={lerp(a.x, b.x, s * .75)} y2={lerp(a.y, b.y, s * .75)} stroke={inside ? G : RED} strokeWidth={6} strokeLinecap="round" />
        {!inside && t >= c["neighbours.1"] + .2 && <text x={lerp(a.x, b.x, .62)} y={lerp(a.y, b.y, .62) + 12} textAnchor="middle" className="ub-svgtxt" fontSize={34} fill={RED}>✗</text>}
      </g>;
    })}
    {stamp > 0 && <g opacity={stamp} transform={`translate(${box.x0 + box.size * 1.5} ${box.y0 + box.size * 1.5}) scale(${1.5 - .5 * stamp})`}>
      <circle r={78} fill={G} opacity={.25} /><circle r={62} fill={G} />
      <text y={22} textAnchor="middle" className="ub-svgtxt" fontSize={62} fill="#0b1016">4</text>
    </g>}
    {/* queue + variables */}
    {!ex2 && <QueueStrip x={450} y={952} t={t} items={q} label="queue" bracket={sc === "loop" && t >= c["loop.2"] ? 1 : 0} />}
    {!ex2 && <g>
      <rect x={440} y={1030} width={600} height={150} rx={22} fill="#0f151c" stroke="#2a3644" strokeWidth={2} />
      <text x={470} y={1090} className="ub-svgtxt ub-mono" fontSize={34} fill={INK}>minutes = <tspan fill={Y}>{mins === null ? "–" : mins}</tspan></text>
      <text x={470} y={1150} className="ub-svgtxt ub-mono" fontSize={34} fill={INK}>fresh = <tspan fill={fresh === 0 && t > c["dryrun.4"] ? G : ORANGE}>{t >= c.setup + .6 ? fresh : "–"}</tspan></text>
    </g>}
    {ex2 && <g {...popAt(t, c["result.1"] + .1, { x: 740, y: 1060 })}>
      <rect x={440} y={940} width={600} height={240} rx={22} fill="#2a1416" stroke={RED} strokeWidth={3} />
      <text x={470} y={1010} className="ub-svgtxt" fontSize={28} fill={INK}>bottom-left orange</text>
      <text x={470} y={1052} className="ub-svgtxt" fontSize={28} fill={INK}>never touches a rotten one</text>
      <text x={470} y={1130} className="ub-svgtxt ub-mono" fontSize={36} fill={RED}>fresh = 1 → −1</text>
    </g>}
    {/* step notes */}
    <Chip x={540} y={1300} size={24} text="rotten → queue · fresh → count" color={BLUE} opacity={vis(t, c["setup.1"], c.loop, .25)} />
    <Chip x={540} y={1300} size={24} text="len(q) = this minute's oranges" color={Y} opacity={vis(t, c["loop.2"], c.neighbours, .25)} />
    <Chip x={540} y={1300} size={24} text="outside grid ✗ · fresh → rot, fresh − 1, enqueue" color={G} opacity={vis(t, c["neighbours.1"], c.dryrun, .25)} />
    <Chip x={540} y={1300} size={26} text={`minute ${Math.max(1, mins ?? 1)} · fresh ${fresh}`} color={G} opacity={vis(t, c["dryrun.1"], c.result, .25)} />
    <Chip x={540} y={1300} size={26} text="fresh == 0 → return 4 ✓" color={G} opacity={vis(t, c.result + .4, c["result.1"], .25)} />
    <Chip x={540} y={1400} size={20} text="Python · tested on LeetCode's 3 examples" color={MUTED} opacity={vis(t, c.setup + 1, c.loop, .3)} />
  </g>;
}

// ---------- 13 · complexity + next ----------
function NextScene({ c, t, ends }: P & { ends: number }) {
  const o = clamp((t - c.cta - .1) / .3) * (1 - clamp((t - ends) / .4));
  if (o <= 0 || t > ends + .4) return null;
  return <g opacity={o}>
    {[["⏱ Time · O(m × n)", Y, 0], ["📦 Space · O(m × n)", BLUE, .25]].map(([txt, col, d], k) =>
      <g key={k} {...popAt(t, c.cta + .3 + (d as number), { x: 540, y: 820 + k * 120 })}>
        <rect x={200} y={772 + k * 120} width={680} height={96} rx={48} fill="#141c25" stroke={col as string} strokeWidth={4} />
        <text x={540} y={833 + k * 120} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={36} fill={col as string}>{txt as string}</text>
      </g>)}
    <Chip x={540} y={1060} size={24} text="each cell enters the queue once ✓" color={G} opacity={clamp((t - c.cta - .9) / .3)} />
    {t >= c["cta.1"] && [["Q1 · Basics ✓", G], ["Q2 · BFS ✓", G], ["Q3 · DFS ▶", Y]].map(([label, color], i) =>
      <g key={i} {...popAt(t, c["cta.1"] + .2 + i * .2, { x: 210 + i * 330, y: 1220 })}>
        <rect x={210 + i * 330 - 150} y={1182} width={300} height={76} rx={38} fill="#141c25" stroke={color} strokeWidth={i === 2 ? 5 : 3} />
        <text x={210 + i * 330} y={1231} textAnchor="middle" className="ub-svgtxt" fontSize={28} fill={color}>{label}</text>
      </g>)}
  </g>;
}

export function GraphBfsFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => bfsCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c["cta.2"] - .05;
  const scene = bfsScene(c, t).name;
  const coding = (CODE_BEATS as string[]).includes(scene);
  const flash = ["series", "idea", "queue", "levels", "question", "approach", "setup", "dryrun", "result", "cta"].reduce((m, id) => Math.max(m, t >= c[id] && t < c[id] + .12 ? 1 - (t - c[id]) / .12 : 0), 0);
  const line = (at: number, until: number, children: ReactNode, className = "") => <Shot t={t} at={at} until={until} className={className}>{children}</Shot>;
  const deg = (3.57 * out(clamp((t - c["hook.1"] - .2) / 1))).toFixed(2);

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark ub bk">
    <svg className="ub-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="2D motion graphic: BFS and the Rotting Oranges interview question. A 'you' node sends rings out that light up friends and friends of friends, with a credited excerpt from Meta Research saying Facebook users are 3.57 degrees apart. A stone drops into water and ripples spread; then a five-node graph lights up level by level from node A. A queue strip shows nodes going in and out with visited ticks, and a second visit to A bounces off. Each node gets its distance and the shortest path from A to E glows. A 3 by 3 grid of fresh and rotten oranges introduces LeetCode 994. A Python solution appears with the current line highlighted while the grid, the queue and the minutes and fresh counters update minute by minute until fresh is zero and the answer is 4; a second example leaves one orange fresh, so the answer is minus one. The video ends on O(m times n) time and space and a teaser for DFS.">
      <defs>
        <filter id="gb-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter>
        <pattern id="gb-grid" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="30" cy="30" r="2.2" fill="#ffffff14" /></pattern>
      </defs>
      <rect x={0} y={0} width={1080} height={1920} fill="url(#gb-grid)" />
      <HookScene c={c} t={t} />
      <SeriesScene c={c} t={t} />
      <GraphScene c={c} t={t} />
      <OrangeScene c={c} t={t} />
      <CodeScene c={c} t={t} />
      <NextScene c={c} t={t} ends={ends} />
      <WordStrip c={c} t={t} />
    </svg>
    <div className="motion-vignette" />
    <ProofCard t={t} at={c["hook.1"] + .3} until={c["hook.2"] - .05} src={PROOF + "degrees.png"} credit="Meta Research · Feb 2016" mark={[0, 30, 100, 70]} y={800} />

    {/* 1 · hook */}
    {line(-.4, c["hook.1"] - .05, <><small>FACEBOOK · 2016</small><strong>Kitne <em>door</em>?</strong></>)}
    {line(c["hook.1"] + .05, c["hook.2"] - .05, <><small>AVERAGE · 1.59B USERS</small><strong><em>{deg}</em> logon door</strong></>)}
    {line(c["hook.2"] + .05, c.series - .05, <><small>STEPS AWAY IN A GRAPH</small><strong>That's <em>BFS</em></strong></>)}
    {/* 2 · series */}
    {line(c.series + .05, c["series.1"] - .05, <><small>DSA · GRAPH SERIES</small><strong>Part <em>2</em></strong></>)}
    {line(c["series.1"] + .05, c.idea - .05, <><small>TODAY</small><strong><em>BFS</em> + 1st question</strong></>)}
    {/* 3 · idea */}
    {line(c.idea + .05, c["idea.1"] - .05, <><small>BREADTH FIRST SEARCH</small><strong><em>BFS</em></strong></>)}
    {line(c["idea.1"] + .05, c["idea.2"] - .05, <><small>STONE IN WATER</small><strong>Ring by <em>ring</em></strong></>)}
    {line(c["idea.2"] + .05, c.queue - .05, <><small>NEIGHBOURS FIRST</small><strong>Level by <em>level</em></strong></>)}
    {/* 4 · queue */}
    {line(c.queue + .05, c["queue.1"] - .05, <><small>THE TOOL</small><strong>A <em>queue</em></strong></>)}
    {line(c["queue.1"] + .05, c["queue.2"] - .05, <><small>TAKE ONE OUT</small><strong>Add its <em>neighbours</em></strong></>)}
    {line(c["queue.2"] + .05, c.levels - .05, <><small>NO NODE TWICE</small><strong>Mark <em>visited</em> ✓</strong></>)}
    {/* 5 · levels (re-hook) */}
    {line(c.levels + .05, c["levels.1"] - .05, <><small>THE REAL POWER</small><strong>Level = <em>distance</em></strong></>, "oc-flow")}
    {line(c["levels.1"] + .05, c["levels.2"] - .05, <><small>UNWEIGHTED GRAPH</small><strong><em>Shortest</em> path?</strong></>)}
    {line(c["levels.2"] + .05, c.question - .05, <><small>ANSWER</small><strong>Just <em>BFS</em> ✓</strong></>)}
    {/* 6 · question */}
    {line(c.question + .05, c["question.1"] - .05, <><small>LEETCODE 994 · MEDIUM</small><strong><em>Rotting</em> Oranges</strong></>)}
    {line(c["question.1"] + .05, c["question.2"] - .05, <><small>THE GRID</small><strong>Some are <em>rotten</em></strong></>)}
    {line(c["question.2"] + .05, c["question.3"] - .05, <><small>EVERY MINUTE</small><strong>Rot <em>spreads</em></strong></>)}
    {line(c["question.3"] + .05, c.approach - .05, <><small>THE QUESTION</small><strong>How many <em>minutes</em>?</strong></>)}
    {/* 7 · approach */}
    {line(c.approach + .05, c["approach.1"] - .05, <><small>THE TRICK</small><strong>All rotten → <em>queue</em></strong></>)}
    {line(c["approach.1"] + .05, c["approach.2"] - .05, <><small>NAME IT</small><strong><em>Multi-source</em> BFS</strong></>)}
    {line(c["approach.2"] + .05, c.setup - .05, <><small>ONE LEVEL</small><strong>= <em>1 minute</em> ⏱</strong></>)}
    {/* 13 · next */}
    {line(c.cta + .05, ends - .05, <><small>EACH CELL ONCE</small><strong><em>O(m×n)</em> · Next: DFS</strong></>)}

    <EndCard t={t} at={ends} follow={c.follow} kicker="DSA GRAPH SERIES · PART 2" question={<>Next: <em>DFS</em></>} ask="👉 Follow karo · series se judo" footer="NEXT: DFS · PART 3" platform="youtube" />

    {t < ends && t > c.series && !coding && <div className="ub-src">DSA · GRAPHS · PART 2</div>}
    {["idea", "queue"].includes(scene) && <div className="ub-note">ILLUSTRATIVE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
