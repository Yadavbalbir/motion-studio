import { useMemo, type ReactNode } from "react";
import { Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { EndCard, silentSegment } from "./motion/Story";
import { clamp, inOut, out, seeded } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type BmsCues, bmsCues, bmsScene } from "./bmsHldModel";
import { Box, Chip, Edge, Token, lerp, vis, type Node } from "./BlinkitHldFrame";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import "./uberGeo.css";
import "./blinkitHld.css";

// "Design BookMyShow": one HLD diagram that grows, plus a seat-map scene for the race and the Redis hold.
const Y = "#ffd23f", G = "#3ee08a", BLUE = "#4f9dff", PINK = "#ff6b8b", PURPLE = "#a78bfa", RED = "#ff5a5f", AMBER = "#f0a23c", INK = "#eef2f6", MUTED = "#8a97a6";

const N: Record<string, Node> = {
  app: { x: 170, y: 680, w: 200, label: "App", icon: "📱", color: INK },
  wr: { x: 465, y: 680, w: 250, label: "Waiting Room", icon: "⏳", color: Y },
  gw: { x: 800, y: 680, w: 236, label: "API Gateway", icon: "🚪", color: INK },
  cdn: { x: 150, y: 860, w: 180, label: "CDN", icon: "🌐", color: BLUE },
  show: { x: 400, y: 860, w: 200, label: "Shows", icon: "🎬", color: BLUE },
  book: { x: 660, y: 860, w: 210, label: "Booking", icon: "🎟️", color: G },
  pay: { x: 912, y: 860, w: 190, label: "Payment", icon: "💳", color: PINK },
  cache: { x: 400, y: 1020, w: 140, label: "Redis", icon: "", color: BLUE, kind: "cache" },
  holds: { x: 590, y: 1020, w: 150, label: "Seat holds", icon: "", color: Y, kind: "cache" },
  db: { x: 780, y: 1020, w: 150, label: "Bookings", icon: "", color: G, kind: "db" },
  qr: { x: 440, y: 1330, w: 200, label: "Ticket QR", icon: "🎫", color: G },
  sms: { x: 665, y: 1330, w: 190, label: "SMS", icon: "💬", color: G },
  mail: { x: 890, y: 1330, w: 190, label: "Email", icon: "📧", color: G },
};
const KAFKA = { x0: 330, x1: 1000, y: 1170 };
type K = keyof typeof N;

function Diagram({ c, t, mode }: { c: BmsCues; t: number; mode: "build" | "recap" }) {
  const recap = mode === "recap";
  const at: Record<string, number> = {
    app: c.reads, gw: c.reads + .2, show: c.reads + .5, cdn: c["reads.1"], cache: c["reads.1"] + .2, wr: c["queue.1"],
    book: c.pay - .3, holds: c.pay - .2, db: c.pay, pay: c.pay + .3, qr: c.events + .5, sms: c.events + .65, mail: c.events + .8,
  };
  const order = Object.keys(N) as K[];
  const s = (k: K) => recap ? 1 : out((t - at[k]) / .35);
  const focus: K[] = recap ? order
    : t >= c.events ? ["pay", "qr", "sms", "mail"]
    : t >= c.pay ? ["book", "db", "pay", "holds"]
    : t >= c.queue ? ["app", "wr", "gw"]
    : ["app", "gw", "show", "cdn", "cache"];
  const dim = (k: K) => focus.includes(k) ? 1 : .4;
  const glow = (k: K) => !recap && focus.includes(k) ? 1 : 0;
  const e = (a: number) => recap ? 1 : out((t - a) / .4);
  const kafkaS = recap ? 1 : out((t - c.events) / .4);
  const fan = clamp((t - c.events - .9) / .9);
  const placed = clamp((t - c.events - .1) / .8);
  // waiting room: a crowd queues, tokens pass at a steady rate
  const qOn = !recap && t >= c["queue.1"] && t < c.race;
  const badges: [number, number, string][] = [[N.cache.x + 70, N.cache.y - 40, "①"], [N.wr.x + 125, N.wr.y - 42, "②"], [N.holds.x + 76, N.holds.y - 40, "③"], [N.db.x + 76, N.db.y - 40, "④"], [KAFKA.x1 - 30, KAFKA.y - 34, "⑤"]];

  return <g>
    <Edge d={`M ${N.app.x + 100} ${N.app.y} H ${N.gw.x - 126}`} s={e(c.reads + .1)} />
    <Edge d={`M ${N.app.x} ${N.app.y + 42} V ${N.cdn.y - 46}`} s={e(c["reads.1"])} color={BLUE} />
    <Edge d={`M ${N.gw.x} ${N.gw.y + 42} C ${N.gw.x} 780, ${N.show.x} 770, ${N.show.x} ${N.show.y - 46}`} s={e(c.reads + .4)} />
    <Edge d={`M ${N.show.x} ${N.show.y + 42} V ${N.cache.y - 54}`} s={e(c["reads.1"] + .2)} color={BLUE} />
    <Edge d={`M ${N.gw.x} ${N.gw.y + 42} C ${N.gw.x} 780, ${N.book.x} 770, ${N.book.x} ${N.book.y - 46}`} s={e(c.pay - .3)} />
    <Edge d={`M ${N.book.x - 40} ${N.book.y + 42} L ${N.holds.x} ${N.holds.y - 54}`} s={e(c.pay - .2)} color={Y} />
    <Edge d={`M ${N.book.x + 40} ${N.book.y + 42} L ${N.db.x} ${N.db.y - 54}`} s={e(c.pay)} color={G} />
    <Edge d={`M ${N.book.x + 105} ${N.book.y} H ${N.pay.x - 99}`} s={e(c.pay + .3)} color={PINK} />
    <Edge d={`M ${N.pay.x} ${N.pay.y + 42} V ${KAFKA.y - 36}`} s={e(c.events)} />
    {(["qr", "sms", "mail"] as const).map((k, i) => <Edge key={k} d={`M ${N[k].x} ${KAFKA.y + 34} V ${N[k].y - 46}`} s={e(c.events + .5 + i * .15)} />)}

    {kafkaS > 0 && <g opacity={clamp(kafkaS * 2)}>
      {!recap && t < c.scale && <rect x={KAFKA.x0 - 10} y={KAFKA.y - 44} width={KAFKA.x1 - KAFKA.x0 + 20} height={88} rx={24} fill={Y} opacity={.22} />}
      <rect x={KAFKA.x0} y={KAFKA.y - 34} width={(KAFKA.x1 - KAFKA.x0) * kafkaS} height={68} rx={18} fill="#141c25" stroke={Y} strokeWidth={4} />
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={KAFKA.x0 + 200 + k * 62} y={KAFKA.y - 18} width={46} height={36} rx={6} fill={Y} opacity={(.2 + .12 * k) * kafkaS} />)}
      <text x={KAFKA.x0 + 28} y={KAFKA.y + 10} className="ub-svgtxt" fontSize={28} fill={INK}>Kafka</text>
    </g>}

    {order.map((k) => <Box key={k} n={N[k]} s={s(k)} dim={dim(k)} glow={glow(k)} />)}

    {mode === "build" && <>
      {/* reads */}
      <Chip x={N.show.x} y={N.cache.y + 92} size={22} text="read-heavy · cached ✓" color={BLUE} opacity={vis(t, c["reads.1"] + .5, c.queue)} />
      <Chip x={N.cdn.x} y={N.cdn.y + 80} size={22} text="posters, seat map" color={BLUE} opacity={vis(t, c["reads.1"] + .3, c.queue)} />
      {/* waiting room */}
      {qOn && Array.from({ length: 14 }, (_, k) => {
        const row = Math.floor(k / 7), col = k % 7;
        const x = 300 + col * 26 + Math.sin(t * 3 + k) * 3, y = 588 + row * 28;
        return <circle key={k} cx={x} cy={y} r={10} fill={INK} opacity={.75 * vis(t, c["queue.1"], c.race)} />;
      })}
      {qOn && [0, 1, 2].map((k) => {
        const p = ((t - c["queue.2"]) * .9 + k / 3) % 1;
        return t > c["queue.2"] && <Token key={k} x={lerp(N.wr.x + 130, N.gw.x - 126, p)} y={N.wr.y - 44} text={`#${4821 + k}`} color={Y} />;
      })}
      <Chip x={N.wr.x} y={612} size={22} text="token → steady rate ⏱" color={Y} opacity={vis(t, c["queue.2"] + .3, c.race)} />
      {/* confirm + pay */}
      <Chip x={N.db.x} y={N.db.y + 92} size={20} text="UNIQUE(show_id, seat_id)" color={G} opacity={vis(t, c["pay.1"] + .2, c.events)} />
      <Chip x={930} y={952} size={21} text="🔑 idempotency key" color={PINK} opacity={vis(t, c["pay.2"] + .2, c.events)} />
      {t > c["pay.2"] + .4 && t < c.events && [0, 1].map((k) => {
        const p = clamp((t - c["pay.2"] - .4 - k * .9) / .6);
        return p > 0 && p < 1 && <Token key={k} x={lerp(N.book.x + 110, N.pay.x - 100, p)} y={N.book.y - 70} text={k ? "retry" : "pay"} color={PINK} />;
      })}
      <Chip x={930} y={790} size={21} text="₹ charged once ✓" color={G} opacity={vis(t, c["pay.2"] + 2.1, c.events)} />
      {/* events */}
      {placed > 0 && placed < 1 && <Token x={N.pay.x} y={lerp(N.pay.y + 50, KAFKA.y, inOut(placed))} text="BOOKED" color={G} />}
      {fan > 0 && fan < 1 && (["qr", "sms", "mail"] as const).map((k) => <Token key={k} x={N[k].x} y={lerp(KAFKA.y, N[k].y - 50, inOut(fan))} text="EVENT" color={Y} />)}
      <Chip x={N.sms.x} y={N.sms.y + 80} size={22} text="⚡ parallel" color={G} opacity={vis(t, c.events + 1.6, c.scale)} />
    </>}
    {recap && badges.map(([x, y, b], k) => <g key={k} style={pop(t, c["rule.0"] + .4 + k * .45)}>
      <circle cx={x} cy={y} r={24} fill={Y} /><text x={x} y={y + 9} textAnchor="middle" className="ub-svgtxt" fontSize={26} fill="#0b1016">{b}</text>
    </g>)}
  </g>;
}

// Seat map: 12 x 5, rows A-E. A12 is the contested seat.
const COLS = 12, ROWS = 5, SEAT = 52, GAP = 12, GX = 168, GY = 846;
const seatXY = (r: number, col: number) => [GX + col * (SEAT + GAP), GY + r * (SEAT + GAP)] as const;
const rnd = seeded(41);
const BOOKED = new Set(Array.from({ length: 60 }, (_, i) => i).filter((i) => i !== 11 && rnd() < .42));
const A12 = seatXY(0, 11);
const A12C = [A12[0] + SEAT / 2, A12[1] + SEAT / 2] as const;

function SeatMap({ t, color, label, crowd = 0 }: { t: number; color: string; label: string; crowd?: number }) {
  return <g>
    <path d={`M ${GX - 10} ${GY - 54} Q 540 ${GY - 84} ${GX + COLS * (SEAT + GAP) - 2} ${GY - 54}`} fill="none" stroke={MUTED} strokeWidth={6} strokeLinecap="round" />
    <text x={540} y={GY - 26} textAnchor="middle" className="ub-svgtxt" fontSize={18} letterSpacing={6} fill={MUTED}>SCREEN</text>
    {Array.from({ length: ROWS }, (_, r) => <text key={r} x={GX - 34} y={GY + r * (SEAT + GAP) + 34} textAnchor="middle" className="ub-svgtxt" fontSize={22} fill={MUTED}>{"ABCDE"[r]}</text>)}
    {Array.from({ length: ROWS * COLS }, (_, i) => {
      const r = Math.floor(i / COLS), col = i % COLS, [x, y] = seatXY(r, col);
      const hot = i === 11;
      return <rect key={i} x={x} y={y} width={SEAT} height={SEAT} rx={10} fill={hot ? color : BOOKED.has(i) ? "#3a4654" : "#141c25"}
        stroke={hot ? "#fff" : BOOKED.has(i) ? "#3a4654" : "#4a5869"} strokeWidth={hot ? 4 : 2.5} opacity={hot ? 1 : .9} />;
    })}
    <text x={A12C[0]} y={A12C[1] + 8} textAnchor="middle" className="ub-svgtxt" fontSize={20} fill="#0b1016">{label}</text>
    {crowd > 0 && Array.from({ length: 40 }, (_, k) => {
      const a = k * 2.399, p = ((t * .45 + k * .061) % 1);
      const sx = 540 + Math.cos(a) * 620, sy = 1000 + Math.sin(a) * 620;
      return <circle key={k} cx={lerp(sx, A12C[0], p)} cy={lerp(sy, A12C[1], p)} r={7} fill={Y} opacity={crowd * (1 - p) * .9} />;
    })}
  </g>;
}

function Phone({ x, y, label, state }: { x: number; y: number; label: string; state: "" | "ok" | "bad" | "held" | "taken" }) {
  const col = state === "ok" || state === "held" ? G : state === "bad" ? RED : state === "taken" ? AMBER : INK;
  const text = { ok: "✓ A12 BOOKED", bad: "✗ CLASH", held: "✓ A12 HELD", taken: "SEAT TAKEN", "": "" }[state];
  return <g transform={`translate(${x} ${y})`}>
    <rect x={-80} y={-120} width={160} height={240} rx={26} fill="#eef2f6" />
    <rect x={-68} y={-102} width={136} height={190} rx={14} fill="#0b1016" />
    <text y={-36} textAnchor="middle" fontSize={44}>🎟️</text>
    <text y={14} textAnchor="middle" className="ub-svgtxt" fontSize={22} fill={MUTED}>{label}</text>
    {state && <g><rect x={-62} y={34} width={124} height={40} rx={10} fill={col} />
      <text y={61} textAnchor="middle" className="ub-svgtxt" fontSize={17} fill="#0b1016">{text}</text></g>}
  </g>;
}

/** Race on seat A12, then the Redis SET NX EX hold with a TTL. */
function SeatScene({ c, t }: { c: BmsCues; t: number }) {
  const o = vis(t, c.race, c.pay, .35);
  if (o <= 0) return null;
  const fix = t >= c.hold;
  const A: [number, number] = [210, 1326], B: [number, number] = [870, 1326];
  const tap = clamp((t - c.race - 1.1) / .6);
  const both = !fix && t > c["race.1"] + .2, clash = !fix && t > c["race.2"] + .2;
  const fixTap = clamp((t - c["hold.2"] + .1) / .5);
  const held = fix && t > c["hold.2"] + .3, taken = fix && t > c["hold.2"] + .8;
  const ff = clamp((t - c["hold.3"] - .4) / 1.6), freed = fix && ff >= 1;
  const secs = held ? Math.max(0, Math.round(600 * (1 - ff) - (ff > 0 ? 0 : (t - c["hold.2"] - .3)))) : 600;
  const mmss = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  const seatCol = !fix ? (clash ? RED : Y) : freed ? G : held ? AMBER : Y;
  const label = !fix ? (clash ? "×2" : "A12") : freed ? "free" : held ? mmss : "A12";
  const code = vis(t, c.hold + .2, c.pay);
  return <g opacity={o}>
    {code > 0 && <g opacity={code}>
      <rect x={70} y={630} width={940} height={110} rx={24} fill="#0f151c" stroke={Y} strokeWidth={4} />
      <text x={110} y={698} className="ub-svgtxt ub-mono" fontSize={33} fill={INK}>SET show42:A12 userA <tspan fill={t > c["hold.1"] ? Y : INK}>NX</tspan> <tspan fill={t > c["hold.3"] ? Y : INK}>EX 600</tspan></text>
    </g>}
    <SeatMap t={t} color={seatCol} label={label} />
    {[A, B].map(([px, py], k) => <line key={k} x1={px} y1={py - 125} x2={A12C[0] + (k ? 0 : -14)} y2={A12C[1] + 26} stroke="#2a3644" strokeWidth={4} strokeDasharray="8 10" />)}
    {(fix ? [[A, fixTap], [B, fixTap]] as const : [[A, tap], [B, tap]] as const).map(([[px, py], p], k) =>
      p > 0 && p < 1 && <circle key={k} cx={lerp(px, A12C[0], p)} cy={lerp(py - 125, A12C[1] + 26, p)} r={13} fill={k ? AMBER : G} />)}
    <Phone x={A[0]} y={A[1]} label="User A" state={fix ? (held && !freed ? "held" : "") : both ? "ok" : ""} />
    <Phone x={B[0]} y={B[1]} label="User B" state={fix ? (taken && !freed ? "taken" : "") : clash ? "bad" : both ? "ok" : ""} />
    <Chip x={540} y={1326} size={26} text="same second ⚡" color={Y} opacity={vis(t, c.race + .9, c["race.2"])} />
    <Chip x={540} y={1326} size={26} text="1 seat · 2 tickets ✗" color={RED} opacity={vis(t, c["race.2"] + .2, c.hold)} />
    <Chip x={540} y={1326} size={26} text="sirf pehla jeeta ✓" color={G} opacity={vis(t, c["hold.2"] + .4, c["hold.3"])} />
    <Chip x={540} y={1326} size={24} text={freed ? "TTL khatam → seat free ↺" : "10 min hold ⏱"} color={freed ? G : AMBER} opacity={vis(t, c["hold.3"] + .2, c.pay)} />
  </g>;
}

/** Hook: 12:00, a crowd rushes one seat. */
function RushScene({ c, t }: { c: BmsCues; t: number }) {
  const o = vis(t, -1, c.req, .35);
  if (o <= 0) return null;
  const tick = clamp((t - .5) / .4);
  return <g opacity={o}>
    <SeatMap t={t} color={Y} label="A12" crowd={clamp((t - .7) / .4)} />
    <g transform="translate(540 1300)">
      <rect x={-150} y={-62} width={300} height={124} rx={28} fill="#141c25" stroke={tick >= 1 ? RED : INK} strokeWidth={5} />
      <text y={26} textAnchor="middle" className="ub-svgtxt ub-mono" fontSize={72} fill={tick >= 1 ? RED : INK}>{tick >= 1 ? "12:00" : "11:59"}</text>
    </g>
  </g>;
}

function ReqScene({ c, t }: { c: BmsCues; t: number }) {
  const o = vis(t, c.req, c.reads, .35);
  if (o <= 0) return null;
  const rows: [string, string, number][] = [["🎟️", "Seat chuno", c["req.0"]], ["💳", "Pay karo", c["req.0"] + .8], ["🚫", "No double booking", c.noDouble]];
  return <g opacity={o}>
    {rows.map(([icon, text, at], k) => {
      const s = out((t - at - .1) / .35), tick = clamp((t - at - .5) / .25), y = 800 + k * 190;
      return s > 0 && <g key={k} opacity={s} transform={`translate(${(1 - s) * 60} 0)`}>
        <rect x={110} y={y - 70} width={860} height={140} rx={30} fill="#141c25" stroke={k === 2 ? Y : "#2a3644"} strokeWidth={4} />
        <text x={170} y={y + 18} fontSize={54}>{icon}</text>
        <text x={260} y={y + 16} className="ub-svgtxt" fontSize={44} fill={INK}>{text}</text>
        <circle cx={900} cy={y} r={34} fill={G} opacity={tick} /><text x={900} y={y + 13} textAnchor="middle" className="ub-svgtxt" fontSize={38} fill="#0b1016" opacity={tick}>✓</text>
      </g>;
    })}
  </g>;
}

/** Scale: route by show_id; the big show gets a hot shard. */
function ScaleScene({ c, t }: { c: BmsCues; t: number }) {
  const o = vis(t, c.scale, c.rule, .3);
  if (o <= 0) return null;
  const shards = ["Show 1", "Show 2", "Coldplay 🔥", "Show 4"];
  return <g opacity={o}>
    <rect x={390} y={660} width={300} height={84} rx={20} fill="#141c25" stroke={INK} strokeWidth={3.5} />
    <text x={540} y={712} textAnchor="middle" className="ub-svgtxt" fontSize={28} fill={INK}>route by show_id</text>
    {shards.map((label, k) => {
      const x = 165 + k * 250, hot = k === 2 ? clamp((t - c.scale - .6) / .4) : 0, s = out((t - c.scale - .15 - k * .1) / .3);
      const col = hot > .5 ? RED : [Y, BLUE, G, PURPLE][k];
      return s > 0 && <g key={k} opacity={s}>
        <path d={`M 540 744 C 540 820, ${x} 820, ${x} 900`} fill="none" stroke={hot > .5 ? RED : "#3a4654"} strokeWidth={hot > .5 ? 7 : 4} markerEnd="url(#bk-arrow)" />
        {hot > 0 && <ellipse cx={x} cy={1010} rx={120} ry={130} fill={RED} opacity={.2 * hot} />}
        <path d={`M ${x - 95} 930 V 1090 A 95 22 0 0 0 ${x + 95} 1090 V 930`} fill="#141c25" stroke={col} strokeWidth={5} />
        <ellipse cx={x} cy={930} rx={95} ry={22} fill="#1d2833" stroke={col} strokeWidth={5} />
        <text x={x} y={1022} textAnchor="middle" className="ub-svgtxt" fontSize={label.length > 8 ? 20 : 24} fill={INK}>{label}</text>
      </g>;
    })}
  </g>;
}

export function BmsHldFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => bmsCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c["rule.2"] - .05;
  const scene = bmsScene(c, t).name;
  const flash = [c.req, c.reads, c.race, c.pay, c.scale, c.rule].reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const buildO = vis(t, c.reads, c.race, .35) + vis(t, c.pay, c.scale, .3);
  const recapO = clamp((t - c.rule) / .35);
  const line = (at: number, until: number, children: ReactNode, className = "") => <Shot t={t} at={at} until={until} className={className}>{children}</Shot>;

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark ub bk">
    <svg className="ub-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="2D motion graphic: a high-level design for a BookMyShow-style ticketing app. At 12:00 a crowd rushes one seat; requirements tick in; App, API Gateway, a shows service with a Redis cache and a CDN appear; a waiting room is inserted between the app and the gateway and lets tokens through at a steady rate; two users click seat A12 in the same second and both get a ticket; a Redis SET NX EX hold lets only the first win and frees the seat when the 10-minute TTL ends; the booking service confirms with a unique constraint and an idempotent payment; a Kafka event fans out to ticket QR, SMS and email; data is sharded by show ID with one hot shard; the full diagram is recapped.">
      <defs>
        <marker id="bk-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8a97a6" /></marker>
      </defs>
      <RushScene c={c} t={t} />
      <ReqScene c={c} t={t} />
      {buildO > 0 && <g opacity={Math.min(1, buildO)}><Diagram c={c} t={t} mode="build" /></g>}
      <SeatScene c={c} t={t} />
      <ScaleScene c={c} t={t} />
      {recapO > 0 && t < ends + .4 && <g opacity={recapO * (1 - clamp((t - ends) / .4))}><Diagram c={c} t={t} mode="recap" /></g>}
    </svg>
    <div className="motion-vignette" />

    {/* 1 · hook */}
    <NewsHook t={t} at={-.4} until={c["hook.1"] - .05} title="Design BookMyShow" emoji="🎟️" kicker="HLD · TICKET RUSH" y={300} />
    {line(c["hook.1"] + .05, c.req - .05, <><small>INTERVIEW</small><strong>Design <em>karo</em> 👇</strong></>)}

    {/* 2 · requirements */}
    {line(c.req + .05, c.reads - .05, <><small>STEP 1</small><strong><em>Requirements</em></strong></>)}

    {/* 3 · reads */}
    {line(c.reads + .05, c["reads.1"] - .05, <><small>PEHLE READS</small><strong>Padha <em>zyada</em>, badla kam</strong></>, "oc-flow")}
    {line(c["reads.1"] + .05, c.queue - .05, <><small>SERVE FROM</small><strong>CDN + <em>Redis</em></strong></>)}

    {/* 4 · waiting room */}
    {line(c.queue + .05, c["queue.1"] - .05, <><small>12:00 SPIKE</small><strong>Seedha andar <em>✗</em></strong></>)}
    {line(c["queue.1"] + .05, c["queue.2"] - .05, <><small>VIRTUAL</small><strong><em>Waiting room</em></strong></>)}
    {line(c["queue.2"] + .05, c.race - .05, <><small>HAR SECOND</small><strong>Utne log <em>andar</em></strong></>, "oc-flow")}

    {/* 5 · race */}
    {line(c.race + .05, c["race.1"] - .05, <><small>AB TWIST</small><strong>Same second, <em>A12</em></strong></>, "oc-flow")}
    {line(c["race.1"] + .05, c["race.2"] - .05, <><small>DONO KO</small><strong>Seat <em>free</em> dikhi</strong></>)}
    {line(c["race.2"] + .05, c.hold - .05, <><small>RESULT</small><strong>1 seat, <em>2 tickets</em></strong></>)}

    {/* 6 · hold */}
    {line(c.hold + .05, c["hold.1"] - .05, <><small>FIX</small><strong>Redis <em>seat hold</em></strong></>)}
    {line(c["hold.1"] + .05, c["hold.2"] - .05, <><small>SET NX</small><strong>Key <em>pehle se</em>? ✗</strong></>)}
    {line(c["hold.2"] + .05, c["hold.3"] - .05, <><small>PEHLA JEETA</small><strong>Doosra: <em>seat taken</em></strong></>, "oc-flow")}
    {line(c["hold.3"] + .05, c.pay - .05, <><small>TTL 10 MIN</small><strong>Pay nahi? <em>Free</em></strong></>)}

    {/* 7 · confirm */}
    {line(c.pay + .05, c["pay.1"] - .05, <><small>PAYMENT SUCCESS</small><strong>Booking <em>confirm</em></strong></>)}
    {line(c["pay.1"] + .05, c["pay.2"] - .05, <><small>DATABASE</small><strong><em>Unique</em> constraint</strong></>, "oc-flow")}
    {line(c["pay.2"] + .05, c.events - .05, <><small>RETRY?</small><strong><em>Idempotency</em> key</strong></>, "oc-flow")}

    {/* 8 · events + scale */}
    {line(c.events + .05, c.scale - .05, <><small>KAFKA EVENT</small><strong>QR · SMS · <em>email</em></strong></>, "oc-flow")}
    {line(c.scale + .05, c.rule - .05, <><small>SCALE</small><strong>Shard by <em>show ID</em></strong></>, "oc-flow")}

    {/* 9 · recap */}
    {line(c.rule + .05, ends - .05, <><small>RECAP</small><strong>Yahi <em>HLD</em> banao</strong></>)}

    <EndCard t={t} at={ends} follow={c.sub} kicker="COMMENT KARO" question={<>Agla <em>system</em> kaunsa?</>} ask="💬 Comment karo" footer="SYSTEM DESIGN · SUDOENGINEER" platform="youtube" />

    {t < ends && t > c.req && <div className="ub-src">HLD · DESIGN EXERCISE</div>}
    {scene !== "rush" && scene !== "req" && t < ends && <div className="ub-note">SIMPLIFIED · ILLUSTRATIVE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
