import { useMemo, type ReactNode } from "react";
import { Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { EndCard, silentSegment } from "./motion/Story";
import { clamp, inOut, out, seeded } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type UberCues, uberCues, uberScene } from "./uberGeoModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import "./uberGeo.css";

// Clean 2D map: pointy-top hex grid, 4 owner servers, drivers, rider. All SVG in a 1080x1920 frame.
const R = 60, W = Math.sqrt(3) * R, COLS = 9, ROWS = 8, X0 = 540 - (COLS - .5) * W / 2, Y0 = 990 - (ROWS - 1) * 1.5 * R / 2;
const OWNER = ["#2bb3a3", "#f0a23c", "#8b7cf6", "#4f9dff"];
const SEEDS: [number, number][] = [[1.5, 1.5], [6.5, 1], [1.5, 6], [6.5, 5.5]];
const RIDER: [number, number] = [X0 + 4 * W, Y0 + 4 * 1.5 * R];
const SERVER_Y = 1408;
const serverX = (k: number) => 540 + (k - 1.5) * 232;

/** Fade in at a, out at b. */
const vis = (t: number, a: number, b: number, f = .3) => clamp((t - a) / f) * clamp((b - t) / f);

interface Hex { x: number; y: number; owner: number; d: number; i: number }
const HEXES: Hex[] = [];
for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
  const x = X0 + q * W + (r % 2) * W / 2, y = Y0 + r * 1.5 * R;
  let owner = 0, best = 1e9;
  SEEDS.forEach(([sq, sr], k) => { const dd = (q - sq) ** 2 + ((r - sr) * 1.1) ** 2; if (dd < best) { best = dd; owner = k; } });
  HEXES.push({ x, y, owner, d: Math.hypot(x - RIDER[0], y - RIDER[1]), i: HEXES.length });
}
const hexPath = (x: number, y: number, s = R) => Array.from({ length: 6 }, (_, k) => {
  const a = Math.PI / 180 * (60 * k - 30); return `${(x + s * Math.cos(a)).toFixed(1)},${(y + s * Math.sin(a)).toFixed(1)}`;
}).join(" ");
const LABELED = [11, 42, 60];
const cellId = (i: number) => `8a2a10${(0x7b5 + i * 37).toString(16)}ffff`;

const rnd = seeded(17);
const DRIVERS = Array.from({ length: 24 }, () => ({ x: 130 + rnd() * 820, y: 690 + rnd() * 600, ph: rnd() * 6.28, sp: .4 + rnd() * .5 }));
// Three drivers inside the rider's circle, spaced so their ETA chips never touch; everyone else stays outside it.
[[-145, -55], [125, 95], [35, -150]].forEach(([dx, dy], k) => { DRIVERS[k].x = RIDER[0] + dx; DRIVERS[k].y = RIDER[1] + dy; });
DRIVERS.slice(3).forEach((d) => {
  const dx = d.x - RIDER[0], dy = d.y - RIDER[1], dist = Math.hypot(dx, dy);
  if (dist < 215) { const k = 215 / Math.max(dist, 1); d.x = RIDER[0] + dx * k; d.y = RIDER[1] + dy * k; }
});
const HOOK_DOTS = Array.from({ length: 70 }, (_, i) => ({ x: 90 + rnd() * 900, y: 640 + rnd() * 760, at: i * .055 }));
const STREETS = Array.from({ length: 9 }, (_, i) => i < 5
  ? `M 60 ${640 + i * 170 + rnd() * 40} C 360 ${600 + i * 170 + rnd() * 120}, 700 ${700 + i * 160 - rnd() * 120}, 1020 ${650 + i * 170 + rnd() * 40}`
  : `M ${150 + (i - 5) * 250 + rnd() * 40} 600 C ${120 + (i - 5) * 250 + rnd() * 90} 900, ${190 + (i - 5) * 250 - rnd() * 90} 1150, ${150 + (i - 5) * 250} 1460`);

function driverAt(k: number, t: number) {
  const d = DRIVERS[k];
  return [d.x + Math.sin(t * d.sp + d.ph) * 14, d.y + Math.cos(t * d.sp * .8 + d.ph) * 10] as const;
}

function Car({ x, y, color = "#f4f6f8", scale = 1, opacity = 1 }: { x: number; y: number; color?: string; scale?: number; opacity?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
    <rect x={-15} y={-9} width={30} height={18} rx={7} fill={color} />
    <rect x={-7} y={-6} width={12} height={12} rx={3} fill="#0b1016" opacity={.55} />
  </g>;
}

function Pin({ x, y, s }: { x: number; y: number; s: number }) {
  return <g transform={`translate(${x} ${y - (1 - s) * 60}) scale(${.4 + .6 * s})`} opacity={clamp(s * 3)}>
    <ellipse cx={0} cy={6} rx={18} ry={6} fill="#000" opacity={.35} />
    <path d="M0 0 C -28 -36, -30 -80, 0 -82 C 30 -80, 28 -36, 0 0 Z" fill="#ffffff" />
    <circle cx={0} cy={-52} r={11} fill="#0b1016" />
  </g>;
}

function ServerChip({ x, y, color, label, glow = 0, dim = 1, dead = 0 }: { x: number; y: number; color: string; label: string; glow?: number; dim?: number; dead?: number }) {
  return <g transform={`translate(${x} ${y})`} opacity={dim}>
    {glow > 0 && <rect x={-104} y={-36} width={208} height={72} rx={22} fill={color} opacity={.35 * glow} />}
    <rect x={-96} y={-30} width={192} height={60} rx={18} fill="#141c25" stroke={color} strokeWidth={4} />
    {[0, 1, 2].map((k) => <circle key={k} cx={-66} cy={-12 + k * 12} r={3.5} fill={color} />)}
    <text x={10} y={10} textAnchor="middle" className="ub-svgtxt" fontSize={28} fill="#eef2f6">{label}</text>
    {dead > 0 && <g opacity={dead} stroke="#ff4d4d" strokeWidth={9} strokeLinecap="round"><line x1={-40} y1={-40} x2={40} y2={40} /><line x1={40} y1={-40} x2={-40} y2={40} /></g>}
  </g>;
}

function Chip({ x, y, text, color = "#eef2f6", bg = "#141c25", size = 26, opacity = 1 }: { x: number; y: number; text: string; color?: string; bg?: string; size?: number; opacity?: number }) {
  const w = text.length * size * .6 + 34;
  return <g transform={`translate(${x} ${y})`} opacity={opacity}>
    <rect x={-w / 2} y={-size * .95} width={w} height={size * 1.9} rx={size * .95} fill={bg} stroke={color} strokeWidth={2.5} />
    <text y={size * .36} textAnchor="middle" className="ub-svgtxt" fontSize={size} fill={color}>{text}</text>
  </g>;
}

/** Hook → match: the city map. */
function MapScene({ c, t }: { c: UberCues; t: number }) {
  const show = 1 - clamp((t - c.ring) / .35);
  const grid = (i: number) => out((t - c.cut - .02 * ((i * 7) % 72) * .5) / .4);
  const fill = (h: Hex) => clamp((t - c.key - .25 - h.owner * .18) / .35) * (1 - .78 * clamp((t - c.book) / .4));
  const near = (h: Hex) => h.d < 175;
  const radius = 175 * out((t - c.nearby - .1) / .6);
  const nearOwners = new Set(HEXES.filter(near).map((h) => h.owner));
  const loadA = vis(t, c.load - .1, c.cut), feed = vis(t, c.million - .2, c.cut);
  const crash = clamp((t - c.one - .4) / .25);
  const shake = crash > 0 && t < c.cut ? Math.sin(t * 70) * 6 * (1 - clamp((t - c.one - 1.4) / .5)) : 0;
  const zoom = 1 + .1 * inOut((t - c.book) / .8);
  const hookDots = 1 - clamp((t - c.load) / .4);
  // ETA ranking: the three drivers nearest the rider.
  const top3 = [0, 1, 2];
  const eta = clamp((t - c.eta - .2) / .3), offer = clamp((t - c.eta - 1.4) / .4);
  const best = driverAt(top3[0], t);
  const serverDim = (k: number) => t < c.nearby + .4 ? 1 : nearOwners.has(k) ? 1 : 1 - .7 * clamp((t - c.nearby - .4) / .4);
  if (show <= 0) return null;
  return <g opacity={show}>
    <g transform={`translate(${RIDER[0]} ${RIDER[1]}) scale(${zoom}) translate(${-RIDER[0]} ${-RIDER[1]})`}>
      {STREETS.map((d, i) => <path key={i} d={d} fill="none" stroke="#1f2a36" strokeWidth={i < 5 ? 16 : 12} strokeLinecap="round" />)}
      {/* hook: rides popping across the city */}
      {hookDots > 0 && HOOK_DOTS.map(({ x, y, at }, i) => {
        const s = out((t - at) / .3);
        return s > 0 && <circle key={i} cx={x} cy={y} r={7 + 6 * (1 - s)} fill="#ffc46b" opacity={hookDots * (.35 + .65 * s)} />;
      })}
      {/* cells */}
      {t > c.cut - .1 && HEXES.map((h) => {
        const g = grid(h.i); if (g <= 0) return null;
        const f = fill(h), hot = near(h) ? clamp((t - c.nearby - .3) / .4) : 0;
        const area = t > c.area && t < c.book + .3 && (h.owner === 0 || h.owner === 3) ? .35 * vis(t, c.area, c.book) : 0;
        return <polygon key={h.i} points={hexPath(h.x, h.y, R * (.6 + .4 * g) - 2)} fill={OWNER[h.owner]}
          fillOpacity={Math.max(f * .55 + area, hot * .6)} stroke={hot > 0 ? "#ffffff" : f > .2 || t > c.book ? OWNER[h.owner] : "#5d6b7a"}
          strokeOpacity={(.55 + .45 * hot) * g} strokeWidth={hot > .5 ? 4 : 2.5} />;
      })}
      {LABELED.map((i, k) => {
        const h = HEXES[i], o = vis(t, c.id + .15 * k, c.key + .6);
        return o > 0 && <g key={i} opacity={o}>
          <rect x={h.x - 100} y={h.y - 22} width={200} height={44} rx={10} fill="#0b1016" opacity={.85} />
          <text x={h.x} y={h.y + 9} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={24} fill="#ffc46b">{cellId(i)}</text>
        </g>;
      })}
      {/* drivers + pings */}
      {DRIVERS.map((_, k) => {
        const [x, y] = driverAt(k, t);
        const appear = out((t - c.load - k * .03) / .3);
        if (appear <= 0) return null;
        const ping = ((t * .9 + DRIVERS[k].ph) % 1);
        const rank = top3.indexOf(k);
        const inside = Math.hypot(x - RIDER[0], y - RIDER[1]) < radius;
        const dim = t > c.nearby + .4 && !inside ? .25 : 1;
        const color = rank === 0 && offer > 0 ? "#3ee08a" : "#f4f6f8";
        return <g key={k} opacity={appear * dim}>
          {t < c.cut + 1 && <circle cx={x} cy={y} r={10 + ping * 44} fill="none" stroke="#3ee08a" strokeWidth={3} opacity={(1 - ping) * loadA} />}
          <Car x={x} y={y} color={color} scale={rank === 0 && offer > 0 ? 1.4 : 1} />
        </g>;
      })}
      {/* rider + nearby circle */}
      {t > c.book && <>
        {radius > 0 && <circle cx={RIDER[0]} cy={RIDER[1]} r={radius} fill="#ffffff" fillOpacity={.06} stroke="#ffffff" strokeWidth={4} strokeDasharray="14 12" />}
        {offer > 0 && <line x1={best[0]} y1={best[1]} x2={RIDER[0]} y2={RIDER[1]} stroke="#3ee08a" strokeWidth={7} strokeLinecap="round" strokeDasharray="1 16" opacity={offer} />}
        <Pin x={RIDER[0]} y={RIDER[1]} s={out((t - c.book - .05) / .35)} />
      </>}
      {top3.map((k, rank) => {
        const [x, y] = driverAt(k, t);
        return eta > 0 && <Chip key={k} x={x} y={y - 42} size={22} text={["2 min", "4 min", "6 min"][rank]}
          color={rank === 0 && offer > 0 ? "#3ee08a" : "#eef2f6"} opacity={clamp((t - c.eta - .2 - rank * .25) / .3)} />;
      })}
    </g>
    {offer > 0 && <Chip x={540} y={640} text="OFFER → NEAREST ETA ✓" color="#3ee08a" size={30} opacity={offer} />}
    {/* load: everything into ONE server */}
    {loadA > 0 && <g opacity={loadA} transform={`translate(${shake} 0)`}>
      {DRIVERS.map((_, k) => {
        const [x, y] = driverAt(k, t), p = (t * .8 + k * .13) % 1;
        return feed > 0 && <g key={k} opacity={feed}>
          <line x1={x} y1={y} x2={540} y2={SERVER_Y} stroke="#3ee08a" strokeOpacity={.18} strokeWidth={2} />
          <circle cx={x + (540 - x) * p} cy={y + (SERVER_Y - y) * p} r={5} fill="#3ee08a" />
        </g>;
      })}
      <g transform={`translate(540 ${SERVER_Y})`}>
        <rect x={-130} y={-46} width={260} height={92} rx={22} fill={crash > 0 ? "#3a1214" : "#141c25"} stroke={crash > 0 ? "#ff4d4d" : "#3ee08a"} strokeWidth={5} />
        <text y={12} textAnchor="middle" className="ub-svgtxt" fontSize={34} fill="#eef2f6">{crash > 0 ? "💥 CRASH" : "1 SERVER"}</text>
        <rect x={-110} y={30} width={220 * clamp((t - c.million) / 2.2)} height={8} rx={4} fill={crash > 0 ? "#ff4d4d" : "#f0a23c"} />
      </g>
    </g>}
    {/* shard owners */}
    {t > c.owner - .1 && t < c.ring + .4 && [0, 1, 2, 3].map((k) =>
      <g key={k} style={pop(t, c.owner + k * .12)}>
        <ServerChip x={serverX(k)} y={SERVER_Y} color={OWNER[k]} label={`Server ${k + 1}`}
          glow={t > c.area && t < c.book && (k === 0 || k === 3) ? 1 : t > c.nearby + .4 && nearOwners.has(k) ? 1 : 0} dim={serverDim(k)} />
      </g>)}
    {t > c.h3 && t < c.key + .5 && <Chip x={540} y={640} text="H3 · UBER · OPEN SOURCE ⬡" color="#ffc46b" size={28} opacity={vis(t, c.h3 + .2, c.key + .4)} />}
  </g>;
}

/** Consistent hash ring: cells sit on the ring, each owned by the next server clockwise. */
function RingScene({ c, t }: { c: UberCues; t: number }) {
  const o = vis(t, c.ring + .1, c.dc, .35);
  if (o <= 0) return null;
  const cx = 540, cy = 1000, rad = 270;
  const added = clamp((t - c.add - .3) / .4), dead = clamp((t - c.gire - .3) / .35);
  const nodes = [
    { a: 0, color: OWNER[0], label: "S1", alive: 1 }, { a: 90, color: OWNER[1], label: "S2", alive: 1 },
    { a: 180, color: OWNER[2], label: "S3", alive: 1 - dead }, { a: 270, color: OWNER[3], label: "S4", alive: 1 },
    { a: 135, color: "#3ee08a", label: "S5", alive: added },
  ];
  const ownerOf = (deg: number) => {
    const live = nodes.filter((n) => n.alive > .5);
    return live.reduce((bestN, n) => { const d = (n.a - deg + 360) % 360, bd = (bestN.a - deg + 360) % 360; return d < bd ? n : bestN; }, live[0]);
  };
  const pt = (deg: number, r = rad) => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)];
  const shifted = (deg: number) => (deg > 90 && deg <= 135 && added > .5) || (deg > 135 && deg <= 180 && dead > .5);
  return <g opacity={o}>
    <circle cx={cx} cy={cy} r={rad} fill="none" stroke="#2a3644" strokeWidth={14} />
    {Array.from({ length: 24 }, (_, k) => {
      const deg = 7.5 + k * 15, n = ownerOf(deg), [x, y] = pt(deg), flash = shifted(deg) ? 1 : 0;
      return <g key={k} style={pop(t, c.ring + .3 + k * .03)}>
        {flash > 0 && <polygon points={hexPath(x, y, 27)} fill="none" stroke="#ffffff" strokeWidth={3} />}
        <polygon points={hexPath(x, y, 19)} fill={n.color} />
      </g>;
    })}
    {nodes.map((n) => {
      const [x, y] = pt(n.a, rad + (n.a % 90 ? 150 : 100));
      const [rx, ry] = pt(n.a);
      const isDead = n.label === "S3" && dead > 0;
      const op = n.label === "S5" ? added : 1;
      return op > 0 && <g key={n.label} opacity={isDead ? 1 - .55 * dead : op}>
        <line x1={rx} y1={ry} x2={x} y2={y} stroke={n.color} strokeWidth={4} opacity={.6} />
        <circle cx={rx} cy={ry} r={16} fill={n.color} stroke="#0b1016" strokeWidth={4} />
        <ServerChip x={x} y={y} color={n.color} label={n.label} dead={isDead ? dead : 0} />
      </g>;
    })}
    <text x={cx} y={cy - 8} textAnchor="middle" className="ub-svgtxt" fontSize={40} fill="#eef2f6">RINGPOP</text>
    <text x={cx} y={cy + 34} textAnchor="middle" className="ub-svgtxt" fontSize={24} fill="#8a97a6">consistent hash ring</text>
    {t > c.shift && <Chip x={cx} y={cy + 110} size={24} color="#3ee08a" text="Sirf uske cells move" opacity={clamp((t - c.shift - .2) / .3)} />}
  </g>;
}

function Rack({ x, y, color, dark, failed = false }: { x: number; y: number; color: string; dark: number; failed?: boolean }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect x={-150} y={-170} width={300} height={340} rx={28} fill="#141c25" stroke={failed && dark > .5 ? "#ff4d4d" : dark > .5 ? "#3a4451" : color} strokeWidth={5} />
    {[0, 1, 2, 3].map((k) => <g key={k}>
      <rect x={-118} y={-140 + k * 74} width={236} height={54} rx={12} fill="#1d2833" />
      {[0, 1, 2].map((j) => <circle key={j} cx={-92 + j * 22} cy={-113 + k * 74} r={6} fill={dark > .5 ? "#3a4451" : color} />)}
    </g>)}
    {dark > 0 && <rect x={-150} y={-170} width={300} height={340} rx={28} fill="#000" opacity={.55 * dark} />}
  </g>;
}

/** Data center down: the driver's phone carries an encrypted state digest. */
function DcScene({ c, t }: { c: UberCues; t: number }) {
  const o = vis(t, c.dc + .05, c.rule, .35);
  if (o <= 0) return null;
  const down = clamp((t - c.backup - .3) / .3), restore = clamp((t - c.backup - 1.4) / .4);
  const A = [270, 880], B = [810, 880], P = [540, 1250];
  const sending = t > c.digest + .2 && down < 1;
  return <g opacity={o}>
    <Rack x={A[0]} y={A[1]} color="#2bb3a3" dark={down} failed />
    <Rack x={B[0]} y={B[1]} color="#4f9dff" dark={1 - clamp((t - c.backup) / .4) * .9 - .1} />
    <text x={A[0]} y={A[1] - 200} textAnchor="middle" className="ub-svgtxt" fontSize={32} fill="#eef2f6">DATA CENTER A</text>
    <text x={B[0]} y={B[1] - 200} textAnchor="middle" className="ub-svgtxt" fontSize={32} fill="#8a97a6">BACKUP · B</text>
    {down > 0 && <g transform={`translate(${A[0]} ${A[1]})`} opacity={down} stroke="#ff4d4d" strokeWidth={14} strokeLinecap="round">
      <line x1={-80} y1={-80} x2={80} y2={80} /><line x1={80} y1={-80} x2={-80} y2={80} /></g>}
    {/* phone */}
    <g transform={`translate(${P[0]} ${P[1]})`}>
      <rect x={-78} y={-130} width={156} height={260} rx={28} fill="#eef2f6" />
      <rect x={-66} y={-110} width={132} height={210} rx={14} fill="#0b1016" />
      <Car x={0} y={-30} color="#3ee08a" scale={1.6} />
      <text y={50} textAnchor="middle" className="ub-svgtxt" fontSize={22} fill="#eef2f6">DRIVER</text>
      {t > c.digest + .4 && <g style={pop(t, c.digest + .4)}><Chip x={0} y={170} size={24} text="🔒 state digest" color="#ffc46b" /></g>}
    </g>
    {sending && [0, 1, 2].map((k) => {
      const p = ((t - c.digest) * .7 + k / 3) % 1;
      return <text key={k} x={A[0] + (P[0] - A[0]) * p} y={A[1] + 170 + (P[1] - 100 - A[1] - 170) * p} fontSize={40} textAnchor="middle">🔒</text>;
    })}
    {down > 0 && <path d={`M ${A[0] + 160} ${A[1] - 40} Q 540 ${A[1] - 160} ${B[0] - 160} ${B[1] - 40}`} fill="none" stroke="#ffc46b" strokeWidth={6} strokeDasharray="16 12" opacity={down} />}
    {down > .5 && t < c.rule && [0, 1].map((k) => {
      const p = clamp(((t - c.backup - .7) * .9 + k * .25) % 1.2);
      return <text key={k} x={P[0] + (B[0] - P[0]) * p} y={P[1] - 100 + (B[1] + 170 - P[1] + 100) * p} fontSize={40} textAnchor="middle">🔒</text>;
    })}
    {restore > 0 && <g style={pop(t, c.backup + 1.4)}><Chip x={B[0]} y={B[1] + 230} size={28} text="Trip restored ✓" color="#3ee08a" /></g>}
  </g>;
}

export function UberGeoFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => uberCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c.ask - .05;
  const scene = uberScene(c, t);
  const flash = [c.cut, c.ring, c.dc, c.rule].reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const src = t < c.load ? "UBER · Q3 2026 RESULTS" : t < c.cut ? "UBER · QCON 2015 TALK" : t < c.key ? "UBER ENGINEERING · H3"
    : t < c.ring ? "UBER · QCON 2015 TALK" : t < c.dc ? "UBER ENGINEERING · RINGPOP" : t < c.rule ? "UBER · QCON 2015 TALK" : "";
  const line = (at: number, until: number, children: ReactNode, className = "") => <Shot t={t} at={at} until={until} className={className}>{children}</Shot>;

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark ub">
    <svg className="ub-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="2D motion graphic: a city map fills with ride requests; driver phones ping their location into one server, which crashes; the map is cut into hexagon cells with IDs; cells are coloured by four owner servers; a rider's request checks only nearby cells and offers the ride to the driver with the best ETA; a consistent hash ring shows cells moving only from a server that is added or removed; data center A fails and a driver's phone sends an encrypted state digest to backup data center B, restoring the trip.">
      <MapScene c={c} t={t} />
      <RingScene c={c} t={t} />
      <DcScene c={c} t={t} />
    </svg>
    <div className="motion-vignette" />

    {/* 1 · hook */}
    <NewsHook t={t} at={-.4} until={c.q - .05} title="4 Billion Trips" emoji="🚕" y={230}
      proof={{ stat: "3", label: "months · Q3 2026", credit: "Uber results" }} />
    {line(c.q + .05, c.load - .05, <><small>FIR BHI</small><strong>Crash <em>kyun nahi</em>?</strong></>)}

    {/* 2 · load */}
    {line(c.load + .05, c.million - .05, <><small>HAR DRIVER KA PHONE</small><strong>Har <em>4 sec</em> 📍</strong></>)}
    {line(c.million + .05, c.one - .05, <><small>GEO INDEX · DESIGN GOAL</small><strong><em>1M</em> updates/sec</strong></>, "oc-flow")}
    {line(c.one + .05, c.cut - .05, <><small>EK SERVER PE SAB</small><strong>= <em>crash</em> 💥</strong></>)}

    {/* 3 · cells */}
    {line(c.cut + .05, c.id - .05, <><small>SOLUTION</small><strong>Map → <em>cells</em></strong></>)}
    {line(c.id + .05, c.h3 - .05, <><small>HAR CELL KA</small><strong>Apna <em>ID</em></strong></>)}
    {line(c.h3 + .05, c.key - .05, <><small>UBER KA GRID</small><strong><em>H3</em> hexagons</strong></>)}

    {/* 4 · shard */}
    {line(c.key + .05, c.owner - .05, <><small>CELL ID =</small><strong><em>Shard key</em></strong></>)}
    {line(c.owner + .05, c.area - .05, <><small>HAR SERVER</small><strong>Sirf <em>kuch cells</em></strong></>, "oc-flow")}
    {line(c.area + .05, c.book - .05, <><small>AAPKA AREA ≠ AGLA AREA</small><strong>Alag <em>server</em></strong></>, "oc-flow")}

    {/* 5 · match */}
    {line(c.book + .05, c.nearby - .05, <><small>AAP</small><strong>Ride <em>book</em> 📍</strong></>)}
    {line(c.nearby + .05, c.eta - .05, <><small>SIRF</small><strong><em>Aas paas</em> ke cells</strong></>, "oc-flow")}
    {line(c.eta + .05, c.ring - .05, <><small>ETA SORT</small><strong>Best driver = <em>offer</em></strong></>, "oc-flow")}

    {/* 6 · ring */}
    {line(c.ring + .05, c.add - .05, <><small>RINGPOP</small><strong><em>Consistent</em> hashing</strong></>, "oc-flow")}
    {line(c.add + .05, c.gire - .05, <><small>NAYA SERVER</small><strong><em>Add</em> ➕</strong></>)}
    {line(c.gire + .05, c.shift - .05, <><small>EK SERVER</small><strong><em>Down</em> ✗</strong></>)}
    {line(c.shift + .05, c.dc - .05, <><small>BAAKI SAB WAHI</small><strong>Sirf <em>uske</em> cells</strong></>, "oc-flow")}

    {/* 7 · twist */}
    {line(c.dc + .05, c.digest - .05, <><small>AB TWIST</small><strong>Data center <em>down</em>?</strong></>, "oc-flow")}
    {line(c.digest + .05, c.backup - .05, <><small>ENCRYPTED STATE DIGEST</small><strong>Phone = <em>backup</em> 📱</strong></>, "oc-flow")}
    {line(c.backup + .05, c.rule - .05, <><small>BACKUP DC</small><strong>Trip <em>wapas</em> ✓</strong></>)}

    {/* 8 · rule */}
    {line(c.rule + .05, ends - .05, <>
      <small>RULE</small>
      {[["① Load ko location se baanto", c.rule], ["② Consistent hash ring", c.rule + .7], ["③ Failure ka plan pehle", c.rule + 1.4]].map(([text, at]) =>
        <div key={text as string} className="ws-rule" style={pop(t, (at as number) + .1)}><span>{text}</span></div>)}
      {t > c.interview && <span className="motion-pill ub-pill" style={pop(t, c.interview + .1)}>INTERVIEW: GEO SHARDING</span>}
    </>, "ol-three ub-rule")}

    <EndCard t={t} at={ends} follow={c.sub} kicker="COMMENT KARO" question={<>Agla <em>system</em> kaunsa?</>} ask="💬 Comment karo" footer="DECODING SYSTEM DESIGN" platform="youtube" />

    {src && t < ends && <div className="ub-src">SOURCE · {src}</div>}
    {(scene === "map" && t > c.book || scene === "ring") && <div className="ub-note">SIMPLIFIED · ILLUSTRATIVE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
