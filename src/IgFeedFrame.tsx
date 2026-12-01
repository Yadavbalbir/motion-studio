import { useMemo, type ReactNode } from "react";
import { Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { EndCard, silentSegment } from "./motion/Story";
import { clamp, inOut, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type IgCues, igCues, igScene } from "./igFeedModel";
import { Box, Chip, Edge, Token, lerp, vis, type Node } from "./BlinkitHldFrame";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import "./uberGeo.css";
import "./blinkitHld.css";

// "Design Instagram Feed": one HLD diagram that grows (post path, pull, fan-out on write), plus scenes for the
// celebrity storm, the hybrid fix, ranking and shards. No real logos; a generic phone feed.
const Y = "#ffd23f", G = "#3ee08a", BLUE = "#4f9dff", PINK = "#ff6b8b", PURPLE = "#a78bfa", RED = "#ff5a5f", INK = "#eef2f6", MUTED = "#8a97a6";

const N: Record<string, Node> = {
  cdn: { x: 210, y: 680, w: 180, label: "CDN", icon: "🌐", color: BLUE },
  app: { x: 540, y: 680, w: 190, label: "App", icon: "📱", color: INK },
  obj: { x: 210, y: 860, w: 240, label: "Object store", icon: "🖼️", color: BLUE },
  post: { x: 540, y: 860, w: 240, label: "Post service", icon: "📝", color: PINK },
  feed: { x: 870, y: 860, w: 240, label: "Feed service", icon: "📰", color: G },
  queue: { x: 210, y: 1040, w: 180, label: "Queue", icon: "📬", color: Y },
  pdb: { x: 540, y: 1040, w: 170, label: "Posts DB", icon: "", color: PINK, kind: "db" },
  cache: { x: 870, y: 1040, w: 200, label: "Feed cache", icon: "", color: G, kind: "cache" },
  worker: { x: 210, y: 1220, w: 220, label: "Fan-out", icon: "⚙️", color: Y },
};
type K = keyof typeof N;

/** Point on a cubic Bezier. */
const bez = (p: number, a: number[], b: number[], c: number[], d: number[]) => {
  const q = 1 - p;
  return [0, 1].map((i) => q * q * q * a[i] + 3 * q * q * p * b[i] + 3 * q * p * p * c[i] + p * p * p * d[i]) as [number, number];
};
const W2C = [[320, 1220], [700, 1220], [870, 1190], [870, 1092]];

function Diagram({ c, t, mode }: { c: IgCues; t: number; mode: "build" | "recap" }) {
  const recap = mode === "recap";
  const at: Record<string, number> = {
    app: c.post, post: c.post + .3, obj: c.post + .8, cdn: c.cdn, pdb: c["post.1"], feed: c.pull + .2,
    queue: c["push.1"], worker: c["push.1"] + .4, cache: c["push.1"] + .8,
  };
  const order = Object.keys(N) as K[];
  const s = (k: K) => recap ? 1 : out((t - at[k]) / .35);
  const focus: K[] = recap ? order
    : t >= c.push ? ["post", "queue", "worker", "cache", "feed", "app"]
    : t >= c.pull ? ["app", "feed", "pdb"]
    : ["app", "cdn", "post", "obj", "pdb"];
  const dim = (k: K) => focus.includes(k) ? 1 : .4;
  const glow = (k: K) => !recap && focus.includes(k) ? 1 : 0;
  const e = (a: number) => recap ? 1 : out((t - a) / .4);
  const pullOn = !recap && t > c["pull.1"] && t < c.push;
  const badges: [number, number, string][] = [[N.obj.x + 118, N.obj.y - 42, "①"], [N.worker.x + 108, N.worker.y - 42, "②"], [N.feed.x + 118, N.feed.y - 42, "③"], [N.cache.x + 96, N.cache.y - 40, "④"]];

  return <g>
    <Edge d={`M ${N.app.x - 96} ${N.app.y} H ${N.cdn.x + 96}`} s={e(c.cdn)} color={BLUE} />
    <Edge d={`M ${N.app.x} ${N.app.y + 42} V ${N.post.y - 48}`} s={e(c.post + .2)} color={PINK} />
    <Edge d={`M ${N.post.x - 120} ${N.post.y} H ${N.obj.x + 126}`} s={e(c.post + .7)} color={BLUE} />
    <Edge d={`M ${N.obj.x} ${N.obj.y - 42} V ${N.cdn.y + 48}`} s={e(c.cdn + .2)} color={BLUE} />
    <Edge d={`M ${N.post.x} ${N.post.y + 42} V ${N.pdb.y - 54}`} s={e(c["post.1"])} color={PINK} />
    <Edge d={`M ${N.app.x + 96} ${N.app.y} C 870 680, 870 720, ${N.feed.x} ${N.feed.y - 48}`} s={e(c.pull + .1)} color={G} />
    {pullOn && [0, 1, 2, 3].map((k) => <path key={k} d={`M ${790 - k * 18} 902 C ${740 - k * 20} ${950 + k * 6}, ${660 - k * 10} ${990 - k * 4}, ${620 - k * 14} ${1018 + k * 4}`}
      fill="none" stroke={RED} strokeWidth={3} strokeDasharray="8 9" opacity={.8} />)}
    {pullOn && Array.from({ length: 6 }, (_, k) => {
      const p = ((t - c["pull.1"]) * 1.4 + k / 6) % 1, [x, y] = bez(p, [790 - (k % 4) * 18, 902], [740, 950], [660, 990], [620 - (k % 4) * 14, 1020]);
      return <circle key={k} cx={x} cy={y} r={8} fill={RED} />;
    })}
    <Edge d={`M ${N.post.x - 120} ${N.post.y + 30} C 330 940, 230 960, ${N.queue.x} ${N.queue.y - 48}`} s={e(c["push.1"])} color={Y} />
    <Edge d={`M ${N.queue.x} ${N.queue.y + 42} V ${N.worker.y - 48}`} s={e(c["push.1"] + .3)} color={Y} />
    <Edge d={`M ${W2C[0][0]} ${W2C[0][1]} C ${W2C[1].join(" ")}, ${W2C[2].join(" ")}, ${W2C[3].join(" ")}`} s={e(c["push.1"] + .6)} color={G} />
    <Edge d={`M ${N.feed.x} ${N.feed.y + 42} V ${N.cache.y - 54}`} s={e(c["push.2"])} color={G} />

    {order.map((k) => <Box key={k} n={N[k]} s={s(k)} dim={dim(k)} glow={glow(k)} />)}

    {mode === "build" && <>
      {/* post */}
      <Chip x={N.obj.x} y={N.obj.y + 80} size={21} text="photos" color={BLUE} opacity={vis(t, c.post + 1, c.pull)} />
      <Chip x={N.pdb.x} y={N.pdb.y + 90} size={20} text="user_id · caption · photo_url" color={PINK} opacity={vis(t, c["post.1"] + .4, c.pull)} />
      {/* pull */}
      <Chip x={N.pdb.x} y={N.pdb.y + 90} size={22} text="500 lookups / open ✗" color={RED} opacity={vis(t, c["pull.2"] + .2, c.push)} />
      <Chip x={800} y={596} size={22} text="⏳ slow…" color={RED} opacity={vis(t, c["pull.2"] + .6, c.push)} />
      <Chip x={N.feed.x} y={N.feed.y + 82} size={20} text="merge + sort" color={G} opacity={vis(t, c["pull.1"] + .5, c["pull.2"])} />
      {/* push */}
      {t > c["push.1"] && t < c.celeb && (() => {
        const p = clamp((t - c["push.1"] - .2) / .7);
        return p > 0 && p < 1 && <Token x={lerp(N.post.x - 130, N.queue.x + 40, inOut(p))} y={lerp(N.post.y + 34, N.queue.y - 60, inOut(p))} text="NEW POST" color={Y} />;
      })()}
      {t > c["push.1"] + 1 && t < c.celeb && [0, 1, 2].map((k) => {
        const p = ((t - c["push.1"] - 1) * .7 + k / 3) % 1, [x, y] = bez(inOut(p), W2C[0], W2C[1], W2C[2], W2C[3]);
        return <g key={k} opacity={1 - clamp((p - .8) / .15)}><Token x={x} y={y - 26} text={`ID 9${k + 1}`} color={G} /></g>;
      })}
      <Chip x={N.cache.x} y={N.cache.y + 90} size={20} text="feed:user42 → [91, 88, 75]" color={G} opacity={vis(t, c["push.1"] + 1.6, c.celeb)} />
      <Chip x={800} y={596} size={22} text="⚡ 1 read, fast" color={G} opacity={vis(t, c["push.2"] + .5, c.celeb)} />
    </>}
    {recap && <Chip x={N.feed.x} y={764} size={20} text="⭐ celebs: pull" color={Y} opacity={clamp((t - c["rule.0"] - 1.4) / .3)} />}
    {recap && badges.map(([x, y, b], k) => <g key={k} style={pop(t, c["rule.0"] + .4 + k * .45)}>
      <circle cx={x} cy={y} r={24} fill={Y} /><text x={x} y={y + 9} textAnchor="middle" className="ub-svgtxt" fontSize={26} fill="#0b1016">{b}</text>
    </g>)}
  </g>;
}

interface Card { label: string; color: string; slot: number; o?: number; dx?: number }

/** A generic phone with a scrolling feed of post cards (no real app UI). */
function FeedPhone({ x, y, w, h, cards, title = "Home" }: { x: number; y: number; w: number; h: number; cards: Card[]; title?: string }) {
  const top = y - h / 2, cw = w - 56, ch = 112;
  return <g>
    <rect x={x - w / 2} y={top} width={w} height={h} rx={44} fill="#eef2f6" />
    <rect x={x - w / 2 + 14} y={top + 14} width={w - 28} height={h - 28} rx={32} fill="#0b1016" />
    <text x={x - w / 2 + 40} y={top + 62} className="ub-svgtxt" fontSize={26} fill={INK}>{title}</text>
    <circle cx={x + w / 2 - 50} cy={top + 53} r={10} fill={MUTED} />
    <clipPath id={`clip-${x}-${y}`}><rect x={x - w / 2 + 14} y={top + 84} width={w - 28} height={h - 112} /></clipPath>
    <g clipPath={`url(#clip-${x}-${y})`}>
      {cards.map((card) => {
        const cy = top + 92 + card.slot * (ch + 14), cx = x - cw / 2 + (card.dx ?? 0);
        return <g key={card.label} opacity={card.o ?? 1}>
          <rect x={cx} y={cy} width={cw} height={ch} rx={16} fill="#141c25" stroke={card.color} strokeWidth={3} />
          <circle cx={cx + 36} cy={cy + 36} r={18} fill={card.color} />
          <text x={cx + 64} y={cy + 43} className="ub-svgtxt" fontSize={20} fill={INK}>{card.label}</text>
          <rect x={cx + 24} y={cy + 72} width={cw * .5} height={12} rx={6} fill="#2a3644" />
          <rect x={cx + cw - 78} y={cy + 24} width={60} height={64} rx={10} fill={card.color} opacity={.55} />
        </g>;
      })}
    </g>
  </g>;
}

/** Hook: the feed is already there when the app opens. */
function HookScene({ c, t }: { c: IgCues; t: number }) {
  const o = vis(t, -1, c.req, .35);
  if (o <= 0) return null;
  const cards: Card[] = [["Friend · 10m", PINK], ["Travel page · 1h", BLUE], ["Cousin · 3h", G], ["Food page · 5h", Y]]
    .map(([label, color], k) => ({ label, color, slot: k + (1 - out((t + .4 - k * .08) / .5)) * .6 }));
  const q = .5 + .5 * Math.sin(t * 5);
  return <g opacity={o}>
    <FeedPhone x={540} y={1020} w={420} h={640} cards={cards} />
    <g opacity={vis(t, .6, c.req)} transform={`translate(880 760) scale(${1 + .06 * q})`}>
      <circle r={62} fill={Y} /><text y={26} textAnchor="middle" className="ub-svgtxt" fontSize={78} fill="#0b1016">?</text>
    </g>
    <Chip x={880} y={880} size={22} text="kisne? kab?" color={Y} opacity={vis(t, c["hook.0"] + 1.4, c.req)} />
    <Chip x={200} y={1240} size={22} text="ready ✓" color={G} opacity={vis(t, .9, c.req)} />
  </g>;
}

function ReqScene({ c, t }: { c: IgCues; t: number }) {
  const o = vis(t, c.req, c.post, .35);
  if (o <= 0) return null;
  const rows: [string, string, number][] = [["📸", "Post karo", c["req.0"]], ["➕", "Follow karo", c["req.0"] + .9], ["⚡", "Feed fast khule", c.fast]];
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

/** Celebrity posts once: crores of feed-cache writes jam the queue. */
function StormScene({ c, t }: { c: IgCues; t: number }) {
  const o = vis(t, c.celeb, c.hybrid, .3);
  if (o <= 0) return null;
  const jam = clamp((t - c["celeb.2"]) / .4);
  const fill = clamp((t - c["celeb.0"] - 1.2) / (c["celeb.2"] - c["celeb.0"] - .6));
  const shake = jam > 0 ? Math.sin(t * 40) * 4 * jam : 0;
  const lit = clamp((t - c["celeb.1"]) / 2.2) * .22;
  const COLS = 14, ROWS = 6;
  const sendP = clamp((t - c["celeb.0"] - .9) / .5);
  return <g opacity={o}>
    <g style={pop(t, c.celeb + .1)}>
      <circle cx={540} cy={690} r={66} fill={Y} />
      <text x={540} y={714} textAnchor="middle" fontSize={64}>⭐</text>
    </g>
    <Chip x={540} y={800} size={24} text="Celebrity · crores followers" color={Y} opacity={vis(t, c.celeb + .4, c.hybrid)} />
    {sendP > 0 && sendP < 1 && <Token x={540} y={lerp(760, 900, inOut(sendP))} text="1 POST" color={Y} />}
    <g transform={`translate(${shake} 0)`}>
      <rect x={170} y={880} width={740} height={70} rx={18} fill="#141c25" stroke={jam > .5 ? RED : Y} strokeWidth={4} />
      <rect x={176} y={886} width={728 * fill} height={58} rx={14} fill={jam > .5 ? RED : Y} opacity={.35} />
      {Array.from({ length: Math.floor(fill * 22) }, (_, k) => <rect key={k} x={186 + k * 32} y={896} width={24} height={38} rx={5} fill={jam > .5 ? RED : Y} opacity={.75} />)}
      <text x={892} y={928} textAnchor="end" className="ub-svgtxt" fontSize={24} fill={INK}>Queue</text>
    </g>
    {Array.from({ length: COLS * ROWS }, (_, i) => {
      const r = Math.floor(i / COLS), col = i % COLS, x = 176 + col * 52, y = 1010 + r * 54;
      const on = (i * 37 % (COLS * ROWS)) / (COLS * ROWS) < lit;
      return <rect key={i} x={x} y={y} width={40} height={40} rx={8} fill={on ? G : "#141c25"} stroke={on ? G : "#3a4654"} strokeWidth={2} opacity={on ? .9 : .8} />;
    })}
    {t > c["celeb.1"] && t < c.hybrid && Array.from({ length: 10 }, (_, k) => {
      const p = ((t - c["celeb.1"]) * 1.6 + k / 10) % 1, tx = 196 + (k * 5 % COLS) * 52, ty = 1030 + (k % ROWS) * 54;
      return <circle key={k} cx={lerp(540, tx, p)} cy={lerp(950, ty, p)} r={6} fill={Y} opacity={1 - p} />;
    })}
    <Chip x={540} y={1372} size={24} text="1 post = crores writes" color={Y} opacity={vis(t, c["celeb.1"] + .2, c["celeb.2"] + .1)} />
    <Chip x={540} y={1372} size={24} text="queue jam ✗ · post late ⏳" color={RED} opacity={vis(t, c["celeb.2"] + .3, c.hybrid)} />
  </g>;
}

/** Hybrid: normal posts are pushed into the feed cache; celebrity posts are pulled and merged at read time. */
function HybridScene({ c, t }: { c: IgCues; t: number }) {
  const o = vis(t, c.hybrid, c.rank, .3);
  if (o <= 0) return null;
  const normal: Node = { x: 270, y: 690, w: 250, label: "Normal user", icon: "🙂", color: G };
  const star: Node = { x: 810, y: 690, w: 230, label: "Celebrity", icon: "⭐", color: Y };
  const sdb: Node = { x: 810, y: 870, w: 190, label: "Celeb posts", icon: "", color: Y, kind: "db" };
  const pushP = clamp((t - c["hybrid.0"] - .6) / .7), pullP = clamp((t - c["hybrid.1"] - .9) / .8);
  const cards: Card[] = [
    { label: "⭐ Celeb · 2m", color: Y, slot: 0, o: pullP, dx: (1 - out(pullP)) * 260 },
    { label: "Friend · 10m", color: G, slot: pullP, o: clamp(pushP * 2) },
    { label: "Cousin · 3h", color: G, slot: 1 + pullP, o: clamp(pushP * 2 - .5) },
  ];
  const e = (a: number) => out((t - a) / .4);
  return <g opacity={o}>
    <Box n={normal} s={out((t - c.hybrid - .1) / .35)} dim={1} glow={t < c["hybrid.1"] ? 1 : 0} />
    <Box n={star} s={out((t - c.hybrid - .3) / .35)} dim={1} glow={t >= c["hybrid.1"] ? 1 : 0} />
    <Box n={sdb} s={out((t - c.hybrid - .5) / .35)} dim={1} />
    <Edge d={`M ${star.x} ${star.y + 42} V ${sdb.y - 54}`} s={e(c.hybrid + .5)} color={Y} />
    <Edge d={`M ${normal.x} ${normal.y + 42} C 270 860, 380 900, 400 950`} s={e(c["hybrid.0"] + .3)} color={G} />
    <Edge d={`M ${sdb.x} ${sdb.y + 50} C 810 960, 720 960, 690 990`} s={e(c["hybrid.1"] + .4)} color={Y} dash="10 10" />
    <Chip x={230} y={880} size={24} text="push ✓" color={G} opacity={vis(t, c["hybrid.0"] + .5, c.rank)} />
    <Chip x={810} y={1000} size={22} text="pull at read" color={Y} opacity={vis(t, c["hybrid.1"] + .6, c.rank)} />
    <Chip x={810} y={790} size={20} text="no fan-out" color={Y} opacity={vis(t, c["hybrid.1"] + .2, c.rank)} />
    <FeedPhone x={540} y={1160} w={360} h={400} cards={cards} title="Your feed" />
    <Chip x={540} y={1410} size={24} text="push + pull = hybrid ✓" color={G} opacity={vis(t, c["hybrid.2"] + .2, c.rank)} />
  </g>;
}

/** Ranking: the merged feed is reordered by interaction and recency. */
function RankScene({ c, t }: { c: IgCues; t: number }) {
  const o = vis(t, c.rank, c.scale, .3);
  if (o <= 0) return null;
  const p = inOut(clamp((t - c.rank - 1.2) / .9)), q = inOut(clamp((t - c.recent - .2) / .8));
  // slots: before → after interaction → after recency
  const plan: [string, string, number, number, number][] = [
    ["Brand · 2d", PURPLE, 0, 2, 3], ["Friend · 3h", G, 1, 1, 1], ["Page · 1d", BLUE, 2, 3, 2], ["Best friend · 10m", PINK, 3, 0, 0],
  ];
  const cards: Card[] = plan.map(([label, color, a, b, d]) => ({ label, color, slot: lerp(lerp(a, b, p), d, q) }));
  const rank: Node = { x: 540, y: 680, w: 230, label: "Ranking", icon: "🏆", color: PURPLE };
  return <g opacity={o}>
    <Box n={rank} s={out((t - c.rank - .1) / .35)} dim={1} glow={1} />
    <Edge d="M 540 722 V 774" s={out((t - c.rank - .4) / .3)} color={PURPLE} />
    <FeedPhone x={540} y={1080} w={400} h={600} cards={cards} title="Ranked feed" />
    <Chip x={190} y={900} size={22} text="🤝 interaction" color={PINK} opacity={vis(t, c.rank + .9, c.scale)} />
    <Chip x={890} y={900} size={22} text="🕒 recency" color={BLUE} opacity={vis(t, c.recent, c.scale)} />
  </g>;
}

/** Scale: the feed cache is sharded by user ID. */
function ScaleScene({ c, t }: { c: IgCues; t: number }) {
  const o = vis(t, c.scale, c.rule, .3);
  if (o <= 0) return null;
  const hit = clamp((t - c.scale - .9) / .7);
  return <g opacity={o}>
    <rect x={370} y={660} width={340} height={84} rx={20} fill="#141c25" stroke={INK} strokeWidth={3.5} />
    <text x={540} y={712} textAnchor="middle" className="ub-svgtxt" fontSize={28} fill={INK}>route by user_id</text>
    {[0, 1, 2, 3].map((k) => {
      const x = 165 + k * 250, s = out((t - c.scale - .15 - k * .1) / .3), hot = k === 2 && hit >= 1;
      return s > 0 && <g key={k} opacity={s}>
        <path d={`M 540 744 C 540 820, ${x} 820, ${x} 900`} fill="none" stroke={hot ? G : "#3a4654"} strokeWidth={hot ? 7 : 4} markerEnd="url(#bk-arrow)" />
        <Box n={{ x, y: 980, w: 190, label: `Shard ${k + 1}`, icon: "", color: [Y, BLUE, G, PURPLE][k], kind: "cache" }} s={1} dim={1} glow={hot ? 1 : 0} />
        {[0, 1, 2].map((u) => <text key={u} x={x - 44 + u * 44} y={1110} textAnchor="middle" fontSize={30} opacity={.8}>👤</text>)}
      </g>;
    })}
    {hit > 0 && hit < 1 && <Token x={lerp(540, 665, inOut(hit))} y={lerp(780, 900, inOut(hit))} text="user42" color={G} />}
    <Chip x={540} y={1210} size={24} text="har user ki feed, ek shard pe" color={G} opacity={vis(t, c.scale + 1.6, c.rule)} />
  </g>;
}

export function IgFeedFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => igCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c["rule.3"] - .05;
  const scene = igScene(c, t).name;
  const flash = [c.req, c.post, c.celeb, c.hybrid, c.rank, c.scale, c.rule].reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const buildO = vis(t, c.post, c.celeb, .35);
  const recapO = clamp((t - c.rule) / .35);
  const line = (at: number, until: number, children: ReactNode, className = "") => <Shot t={t} at={at} until={until} className={className}>{children}</Shot>;

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark ub bk">
    <svg className="ub-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="2D motion graphic: a high-level design for an Instagram-style home feed. A phone opens with the feed already there; requirements tick in; App, a CDN, object storage, a post service and a posts database appear; a feed service first pulls posts from everyone you follow and is slow; then fan-out on write pushes each new post ID through a queue and worker into every follower's Redis feed cache; a celebrity post floods the queue with crores of writes and jams it; the hybrid fix pushes normal posts and pulls celebrity posts at read time; a ranking step reorders the feed by interaction and recency; the feed cache is sharded by user ID; the full diagram is recapped.">
      <defs>
        <marker id="bk-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8a97a6" /></marker>
      </defs>
      <HookScene c={c} t={t} />
      <ReqScene c={c} t={t} />
      {buildO > 0 && <g opacity={buildO}><Diagram c={c} t={t} mode="build" /></g>}
      <StormScene c={c} t={t} />
      <HybridScene c={c} t={t} />
      <RankScene c={c} t={t} />
      <ScaleScene c={c} t={t} />
      {recapO > 0 && t < ends + .4 && <g opacity={recapO * (1 - clamp((t - ends) / .4))}><Diagram c={c} t={t} mode="recap" /></g>}
    </svg>
    <div className="motion-vignette" />

    {/* 1 · hook */}
    <NewsHook t={t} at={-.4} until={c["hook.1"] - .05} title="Design Instagram Feed" emoji="📱" kicker="HLD · HOME FEED" y={300} />
    {line(c["hook.1"] + .05, c.req - .05, <><small>INTERVIEW</small><strong>Design <em>karo</em> 👇</strong></>)}

    {/* 2 · requirements */}
    {line(c.req + .05, c.post - .05, <><small>STEP 1</small><strong><em>Requirements</em></strong></>)}

    {/* 3 · post */}
    {line(c.post + .05, c["post.1"] - .05, <><small>SABSE PEHLE</small><strong>Photo → <em>CDN</em></strong></>)}
    {line(c["post.1"] + .05, c.pull - .05, <><small>DETAILS</small><strong>Posts <em>DB</em></strong></>)}

    {/* 4 · pull */}
    {line(c.pull + .05, c["pull.1"] - .05, <><small>FEED KAISE BANE?</small><strong>Simple <em>pull</em></strong></>)}
    {line(c["pull.1"] + .05, c["pull.2"] - .05, <><small>FAN-OUT ON</small><strong><em>Read</em></strong></>)}
    {line(c["pull.2"] + .05, c.push - .05, <><small>500 FOLLOWS</small><strong>500 <em>lookups</em> ✗</strong></>)}

    {/* 5 · push */}
    {line(c.push + .05, c["push.1"] - .05, <><small>BETTER</small><strong>Fan-out on <em>write</em></strong></>, "oc-flow")}
    {line(c["push.1"] + .05, c["push.2"] - .05, <><small>POST HOTE HI</small><strong>Har <em>follower</em> ki cache</strong></>, "oc-flow")}
    {line(c["push.2"] + .05, c.celeb - .05, <><small>REDIS LIST</small><strong>Bas <em>cache</em> padho</strong></>)}

    {/* 6 · celebrity */}
    {line(c.celeb + .05, c["celeb.1"] - .05, <><small>AB TWIST</small><strong><em>Celebrity</em> post</strong></>)}
    {line(c["celeb.1"] + .05, c["celeb.2"] - .05, <><small>EK POST</small><strong><em>Crores</em> writes</strong></>)}
    {line(c["celeb.2"] + .05, c.hybrid - .05, <><small>RESULT</small><strong>Queue <em>jam</em> ✗</strong></>)}

    {/* 7 · hybrid */}
    {line(c.hybrid + .05, c["hybrid.1"] - .05, <><small>FIX: HYBRID</small><strong>Normal → <em>push</em></strong></>)}
    {line(c["hybrid.1"] + .05, c["hybrid.2"] - .05, <><small>CELEBRITY</small><strong>Read pe <em>pull</em></strong></>)}
    {line(c["hybrid.2"] + .05, c.rank - .05, <><small>HYBRID</small><strong>Writes <em>bach gaye</em> ✓</strong></>, "oc-flow")}

    {/* 8 · rank + scale */}
    {line(c.rank + .05, c.scale - .05, <><small>RANKING</small><strong>Interaction + <em>recency</em></strong></>, "oc-flow")}
    {line(c.scale + .05, c.rule - .05, <><small>SCALE</small><strong>Shard by <em>user ID</em></strong></>, "oc-flow")}

    {/* 9 · recap */}
    {line(c.rule + .05, ends - .05, <><small>RECAP</small><strong>Yahi <em>HLD</em> banao</strong></>)}

    <EndCard t={t} at={ends} follow={c.sub} kicker="COMMENT KARO" question={<>Agla <em>system</em> kaunsa?</>} ask="💬 Comment karo" footer="SYSTEM DESIGN · SUDOENGINEER" platform="youtube" />

    {t < ends && t > c.req && <div className="ub-src">HLD · DESIGN EXERCISE</div>}
    {scene !== "feed" && scene !== "req" && t < ends && <div className="ub-note">SIMPLIFIED · ILLUSTRATIVE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
