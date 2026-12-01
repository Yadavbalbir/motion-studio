import { useMemo, type ReactNode } from "react";
import { clamp, inOut } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import {
  Arrow, BLUE, Box, CARD, Chip, Cloud, Code, Cyl, GREEN, H, INK, L, MUTED, OK, ORANGE, Panel, Q, Queue, RED, SVC, SVC_S, Txt, V, WHITE, e, pop, type P,
} from "./NetflixFrame";
import { BEATS, CHAPTERS, STEPS, TOPICS, beatIndexAt, hldIntroCues, sceneAt, type HldCues } from "./hldIntroModel";
import "./netflix.css";
import "./hldIntro.css";

// "Introduction to High-Level System Design": one photo app grows from one server to a full architecture (arch scene),
// with concept scenes in between (SQL vs NoSQL, index, cache-aside, ring, CAP, ...). Clean 2D whiteboard, 1920x1080.
type C = HldCues;
type S = { t: number; c: C };
const PURPLE = SVC_S, CACHE_F = "#ffe9c4", STORE_F = "#e3f1ff";
const on = (t: number, at: number) => t >= at;

/* =============================== the growing architecture =============================== */
function Pain({ t, c, items }: S & { items: [number, number, string][] }) {
  const cur = items.find(([a, b]) => t >= a && t < b);
  if (!cur) return null;
  const k = Math.min(e(t, cur[0], .3), 1 - e(t, cur[1] - .3, .3));
  return <g opacity={k}><Chip x={700} y={250} text={cur[2]} size={26} bg="#ffe5e5" color={RED} border={RED} /></g>;
}

function Arch({ t, c, recap = false }: S & { recap?: boolean }) {
  const R = recap ? -1 : Infinity;
  const at = (k: string) => recap ? R : c[k];
  const vis = (k: string) => recap || on(t, c[k]);
  const p = (k: string, len = .5) => recap ? 1 : e(t, c[k], len);
  const st = (k: string) => recap ? undefined : pop(t, c[k]);
  const single = !recap && t < c["scale2.1"];
  const bigger = !recap && t >= c["scale1.1"] && t < c["scale2.1"] ? e(t, c["scale1.1"], .6) : 0;
  const lb = vis("lb1.1"), gw = vis("gw1.1"), ms = vis("ms1.2");
  const sharded = vis("shard1.1"), replicas = vis("rep1.1") && !sharded;
  const hot = !recap && t >= c["shard2.1"] && t < c.ch1;
  const pubsub = vis("mq3.0");
  const front = gw ? 710 : lb ? 490 : 240;
  const sx = 770, sw = 220, sh = 80, sy = [300, 420, 540];
  const names = ms ? ["Users svc", "Photos svc", "Feed svc"] : ["App server", "App server", "App server"];
  const dbx = 1170, dby = 430;
  const twice = recap ? 1 : t >= c["ha2.1"] && t < c.fail1 ? e(t, c["ha2.1"]) : 0;
  const X2 = ({ x, y }: { x: number; y: number }) => twice > 0 ? <g opacity={twice}><circle cx={x} cy={y} r={20} fill={OK} /><Txt x={x} y={y + 1} size={17} color={WHITE}>×2</Txt></g> : null;
  const live = (k: string) => recap ? 2 : on(t, c[k] + .6) ? 2 : 0;

  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    {!recap && <Pain t={t} c={c} items={[
      [c["scale1.0"], c["scale1.1"], "😓 Users grow, server slows down"], [c["scale1.2"], c.scale2, "💀 Still one machine"],
      [c["lb1.0"], c["lb1.1"], "❓ Which server gets the request?"], [c["rep1.0"], c["rep1.1"], "💀 DB dies = everything lost"],
      [c["cache1.0"], c["cache1.1"], "🔁 Same DB work again and again"], [c["cdn1.0"], c["cdn1.1"], "🐘 Big files in the database"],
      [c["cdn2.0"], c["cdn2.1"], "🌍 Users far from our servers"], [c["shard1.0"], c["shard1.1"], "📦 Too much data for one DB"],
      [c["mq1.1"], c.mq2, "⏳ User waits for all the extra work"], [c["gw1.0"], c["gw1.1"], "🕸️ Clients calling every service"],
    ]} />}
    {recap && <g><rect x={320} y={100} width={1170} height={40} rx={20} fill="#eef0ff" /><Txt x={905} y={121} size={21} color={PURPLE}>📊 Monitoring: logs · metrics · traces · alerts</Txt></g>}

    {/* users, DNS, CDN */}
    <Box x={70} y={420} w={170} h={100} label="📱 Users" size={30} style={st("one1.2")} />
    {vis("dns1.0") && <g style={st("dns1.0")}>
      <Box x={70} y={190} w={170} h={80} label="📖 DNS" size={28} fill="#f1f2f6" stroke={MUTED} />
      <Arrow t={t} c={V([130, 418], [130, 274])} p={p("dns1.1")} w={3} color={MUTED} />
      <Arrow t={t} c={V([180, 274], [180, 418])} p={recap ? 1 : e(t, c["dns1.1"] + 1.4)} w={3} color={OK} />
      {!recap && <Chip x={250} y={330} text="IP of photoapp.com?" size={20} style={{ opacity: Math.min(e(t, c["dns1.1"]), 1 - e(t, c.scale1)) }} anchor="start" />}
      {!recap && <Chip x={250} y={378} text="→ 203.0.113.7" size={20} color={OK} style={{ opacity: Math.min(e(t, c["dns1.1"] + 1.4), 1 - e(t, c.scale1)) }} anchor="start" />}
    </g>}
    {vis("cdn2.1") && <g style={st("cdn2.1")}>
      <Cloud cx={420} cy={225} s={.8} label="CDN" size={28} />
      <Arrow t={t} c={L([200, 418], [330, 268])} p={p("cdn2.1")} color={ORANGE} dots={live("cdn2.1")} />
      <Arrow t={t} c={Q([520, 200], [930, 70], [1300, 190])} p={p("cdn2.2")} w={2.5} color={MUTED} dash />
      {!recap && <Chip x={900} y={140} text="copies from object storage" size={19} color={MUTED} style={{ opacity: Math.min(e(t, c["cdn2.2"] + .4), 1 - e(t, c.shard1)) }} />}
      {!recap && <Chip x={420} y={330} text="📍 Mumbai edge" size={20} style={{ opacity: Math.min(e(t, c["cdn2.2"]), 1 - e(t, c.shard1)) }} />}
    </g>}

    {/* load balancer + gateway */}
    {lb && <g style={st("lb1.1")}>
      <Box x={320} y={425} w={170} h={90} label={"⚖️ Load\nbalancer"} size={24} fill="#fff4dc" stroke={ORANGE} />
      <Arrow t={t} c={H([240, 470], [320, 470])} p={p("lb1.1")} dots={live("lb1.1")} />
      <X2 x={490} y={425} />
    </g>}
    {gw && <g style={st("gw1.1")}>
      <Box x={540} y={425} w={170} h={90} label={"🚪 API\ngateway"} size={24} fill="#efe6ff" stroke={PURPLE} />
      <Arrow t={t} c={H([490, 470], [540, 470])} p={p("gw1.1")} />
      {vis("rl1.0") && <Chip x={625} y={545} text="rate limit" size={18} style={st("rl1.0")} />}
      <X2 x={710} y={425} />
    </g>}
    {vis("rt2.0") && <g style={st("rt2.0")}>
      <path d="M 240 500 L 320 500" stroke={PURPLE} strokeWidth={7} strokeDasharray="2 9" strokeLinecap="round" />
      <Chip x={285} y={570} text="⇄ WebSocket" size={18} color={PURPLE} />
    </g>}
    {recap && <Chip x={280} y={392} text="🔒 HTTPS" size={17} />}

    {/* servers */}
    {single
      ? <g style={pop(t, c.one1)}>
          <Box x={760 - bigger * 30} y={340 - bigger * 30} w={260 + bigger * 60} h={200 + bigger * 60} label="🖥️ Server" sub="app + database + photos" size={34} glow={t >= c["scale1.0"] && t < c.scale2 ? .9 : 0}
            stroke={t >= c["scale1.2"] ? RED : SVC_S} />
          {bigger > 0 && <Chip x={890} y={590 + bigger * 40} text="+ CPU  + RAM" size={22} bg={OK} color={WHITE} style={{ opacity: bigger }} />}
          <Arrow t={t} c={H([240, 470], [760 - bigger * 30, 440])} p={e(t, c["one1.2"])} dots={on(t, c["one1.2"] + .5) ? 3 : 0} speed={t >= c["scale1.0"] ? .25 : .6} />
          {on(t, c["one1.2"]) && <Chip x={500} y={410} text="HTTP" size={20} />}
        </g>
      : sy.map((y, k) => <g key={k} style={recap ? undefined : pop(t, c["scale2.1"] + k * .15)}>
          <Box x={sx} y={y} w={sw} h={sh} label={`🖥️ ${names[k]}`} size={24} fill={ms ? "#e5e7ff" : SVC} />
          <Arrow t={t} c={H([front, 470], [sx, y + sh / 2])} p={recap ? 1 : e(t, (lb ? c["lb1.2"] : c["scale2.1"]) + k * .1)} w={3} color={INK} dots={lb ? live("lb1.2") : 0} />
        </g>)}
    {!single && <X2 x={990} y={300} />}
    {vis("lb2.2") && <g style={st("lb2.2")}>
      <Box x={540} y={650} w={190} h={70} label="🗝️ Sessions" sub="Redis" size={22} fill={CACHE_F} stroke={ORANGE} rx={14} />
      <Arrow t={t} c={Q([sx, 580], [735, 640], [732, 662])} p={p("lb2.2")} w={2.5} color={ORANGE} />
      {!recap && <Chip x={880} y={655} text="any server, any request ✓" size={20} color={OK} style={{ opacity: Math.min(e(t, c["lb2.3"]), 1 - e(t, c.db1)) }} />}
    </g>}

    {/* data: one DB → leader + followers → shards */}
    {!single && vis("scale2.2") && !sharded && <g style={st("scale2.2")}>
      <Cyl cx={dbx} cy={dby} w={150} h={120} label={replicas ? "Leader" : "Database"} size={24} />
      {sy.map((y, k) => <Arrow key={k} t={t} c={L([sx + sw, y + sh / 2], [dbx - 80, dby])} p={p("scale2.2")} w={2} color={MUTED} head={k === 1} />)}
      {vis("idx1.2") && <Chip x={dbx} y={dby + 100} text="⚡ indexed" size={18} />}
    </g>}
    {replicas && [0, 1].map((k) => <g key={k} style={st("rep1.2")}>
      <Cyl cx={1380} cy={330 + k * 200} w={120} h={90} label="Follower" size={20} color="#7db8ff" />
      <Arrow t={t} c={L([dbx + 78, dby - 10 + k * 20], [1316, 330 + k * 200])} p={p("rep1.2")} w={2.5} color={BLUE} dots={live("rep1.2")} />
      {!recap && k === 0 && <Chip x={1380} y={250} text={on(t, c["rep2.1"]) ? "⏱️ a little behind" : "reads"} size={18} color={on(t, c["rep2.1"]) ? ORANGE : OK} style={{ opacity: Math.min(e(t, c["rep1.3"]), 1 - e(t, c.cache1)) }} />}
    </g>)}
    {sharded && ["A–H", "I–Q", "R–Z"].map((r, k) => <g key={k} style={recap ? undefined : pop(t, c["shard1.2"] + k * .2)}>
      <Cyl cx={1100 + k * 150} cy={dby} w={120} h={110} label={`Shard ${"ABC"[k]}`} size={20} glow={hot && k === 1 ? 1 : 0} color={hot && k === 1 ? RED : BLUE} />
      <Txt x={1100 + k * 150} y={dby + 92} size={18} weight={600} color={MUTED}>{`users ${r}`}</Txt>
      {k === 1 && sy.map((y, j) => <Arrow key={j} t={t} c={L([sx + sw, y + sh / 2], [1040, dby])} p={1} w={2} color={MUTED} head={j === 1} />)}
      {hot && k === 1 && <Chip x={1250} y={dby - 110} text="🔥 hot spot" size={20} color={RED} bg="#ffe5e5" />}
      <X2 x={1150 + k * 150} y={dby - 60} />
    </g>)}
    {vis("cache1.1") && <g style={st("cache1.1")}>
      <Box x={1060} y={165} w={220} h={78} label="⚡ Cache" sub="Redis · in memory" size={26} fill={CACHE_F} stroke={ORANGE} />
      <Arrow t={t} c={Q([sx + sw, 330], [1030, 260], [1058, 214])} p={p("cache1.1")} color={ORANGE} dots={live("cache1.1")} />
    </g>}
    {vis("cdn1.1") && <g style={st("cdn1.1")}>
      <Box x={1300} y={165} w={190} h={78} label="🪣 Object" sub="storage (S3)" size={26} fill={STORE_F} stroke={BLUE} />
      <Arrow t={t} c={Q([880, 300], [1150, 100], [1340, 165])} p={p("cdn1.1")} w={2.5} color={BLUE} />
      {!recap && <Chip x={1395} y={290} text="DB keeps the URL" size={18} style={{ opacity: Math.min(e(t, c["cdn1.2"]), 1 - e(t, c.cdn2)) }} />}
    </g>}

    {/* async: queue + workers / subscribers */}
    {vis("mq2.0") && <g style={st("mq2.0")}>
      <Queue x={770} y={740} w={220} h={62} fill={recap ? 4 : Math.min(5, Math.max(0, (t - c["mq2.1"]) * 1.5))} />
      <Arrow t={t} c={V([880, 620], [880, 738])} p={p("mq2.1")} color={GREEN} w={3} />
      {!recap && <Chip x={640} y={770} text="📨 message" size={18} style={{ opacity: Math.min(e(t, c["mq2.1"]), 1 - e(t, c.mq3)) }} />}
      {!pubsub && <g style={st("mq2.2")}>
        <Box x={1060} y={732} w={200} h={78} label="⚙️ Workers" size={26} fill="#e8f7e1" stroke={OK} />
        <Arrow t={t} c={H([990, 771], [1060, 771])} p={p("mq2.2")} color={OK} dots={live("mq2.2")} />
      </g>}
      {pubsub && ["Feed", "Notify", "Search"].map((s, k) => <g key={s} style={recap ? undefined : pop(t, c["mq3.2"] + k * .25)}>
        <Box x={1060 + k * 145} y={738} w={130} h={64} label={s} size={22} fill="#e8f7e1" stroke={OK} rx={14} />
        <Arrow t={t} c={Q([990, 771], [1040, 700 + k * 0], [1060 + k * 145 + 65, 738])} p={recap ? 1 : e(t, c["mq3.2"] + k * .25)} w={2.5} color={OK} />
      </g>)}
      {pubsub && !recap && <Chip x={1270} y={690} text={on(t, c["mq3.3"]) ? "Kafka topic: photo-uploaded" : "📣 photo uploaded"} size={19} color={OK} style={{ opacity: Math.min(e(t, c["mq3.1"]), 1 - e(t, c.ms1)) }} />}
    </g>}
    {vis("search1.2") && <g style={st("search1.2")}>
      <Box x={1320} y={560} w={170} h={70} label="🔎 Search" size={24} fill="#fff" stroke={PURPLE} rx={14} />
    </g>}
    {twice > 0 && <Chip x={430} y={790} text="🌍 Region 1 ⇄ Region 2" size={22} color={OK} style={{ opacity: twice }} />}
  </svg>;
}

/* =============================== title / intro scenes =============================== */
function ServerStack({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <g>{[0, 1, 2].map((k) => <g key={k}>
    <rect x={x - 70 * s} y={y - 60 * s + k * 44 * s} width={140 * s} height={36 * s} rx={8 * s} fill={k === 1 ? PURPLE : INK} />
    <circle cx={x - 46 * s} cy={y - 42 * s + k * 44 * s} r={6 * s} fill={GREEN} />
  </g>)}</g>;
}
function TitleScene({ t, c }: S) {
  const k = e(t, c.open1 + .1, .7);
  return <>
    <svg className="nx-svg" viewBox="0 0 1920 1080"><g style={pop(t, c.open1, .6)}><ServerStack x={960} y={300} s={1.3} /></g></svg>
    <div className="nx-title" style={{ opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
      <strong style={{ fontSize: 120 }}>High-Level System Design</strong>
      <span style={{ opacity: e(t, c["open1.1"]) }}>Every core concept, in one video</span>
    </div>
  </>;
}
const ALL = ["DNS", "Load balancer", "Stateless", "SQL vs NoSQL", "Indexing", "Replication", "Caching", "Object storage", "CDN", "Sharding",
  "Consistent hashing", "CAP", "Queues", "Pub/sub", "Microservices", "API gateway", "Rate limiting", "WebSockets", "Search", "Availability",
  "Retries", "Idempotency", "Circuit breaker", "Observability", "Security"];
function RoadmapScene({ t, c }: S) {
  const grow = e(t, c["open2.0"] + 1.2, .8);
  return <>
    <svg className="nx-svg" viewBox="0 0 1920 1080">
      <g style={pop(t, c["open2.0"] + .2)}><ServerStack x={560} y={270} /><Txt x={560} y={370} size={30}>1 server</Txt></g>
      <Arrow t={t} c={H([700, 250], [1180, 250])} p={grow} w={5} color={PURPLE} />
      {grow > .95 && Array.from({ length: 9 }, (_, k) => <g key={k} style={pop(t, c["open2.0"] + 2 + k * .08)}>
        <ServerStack x={1250 + (k % 3) * 110} y={170 + Math.floor(k / 3) * 70} s={.45} />
      </g>)}
      {grow > .95 && <Txt x={1360} y={400} size={30} color={PURPLE} >millions of users</Txt>}
      <g style={pop(t, c["open2.1"])}>
        <Chip x={800} y={470} text="💥 something breaks" size={28} color={RED} bg="#ffe5e5" />
        <Txt x={1000} y={471} size={34} color={MUTED}>→</Txt>
        <Chip x={1200} y={470} text="🧩 add the fix" size={28} color={OK} bg="#e3f6eb" />
      </g>
    </svg>
    <div className="hi-chips" style={{ position: "absolute", left: 0, right: 0, top: 550 }}>
      {ALL.map((s, i) => <span key={s} style={{ opacity: e(t, c["open2.2"] + i * .09, .3) }}>{s}</span>)}
    </div>
  </>;
}
function HldLldScene({ t, c }: S) {
  const cross = e(t, c["what2.1"], .3);
  return <div className="hi-pair full" style={{ top: 140 }}>
    <div className="hi-panel" style={{ opacity: e(t, c.what1), height: 560 }}>
      <h3>HIGH-LEVEL DESIGN · the big picture</h3>
      <svg width="760" height="420" viewBox="0 0 760 420">
        <Box x={10} y={170} w={150} h={80} label="📱 App" size={24} style={pop(t, c["what1.1"])} />
        <Box x={260} y={60} w={190} h={80} label="Photo svc" size={24} style={pop(t, c["what1.1"] + .3)} />
        <Box x={260} y={280} w={190} h={80} label="Feed svc" size={24} style={pop(t, c["what1.1"] + .5)} />
        <Cyl cx={620} cy={100} w={120} h={90} label="DB" size={22} style={pop(t, c["what1.2"])} />
        <Box x={550} y={270} w={150} h={70} label="⚡ Cache" size={22} fill={CACHE_F} stroke={ORANGE} style={pop(t, c["what1.2"] + .3)} />
        <Arrow t={t} c={H([160, 200], [260, 100])} p={e(t, c["what1.2"] + .4)} dots={2} />
        <Arrow t={t} c={H([160, 220], [260, 320])} p={e(t, c["what1.2"] + .5)} dots={2} />
        <Arrow t={t} c={H([450, 100], [558, 100])} p={e(t, c["what1.2"] + .7)} color={BLUE} />
        <Arrow t={t} c={H([450, 320], [550, 305])} p={e(t, c["what1.2"] + .8)} color={ORANGE} />
      </svg>
      <span className="tag" style={{ opacity: e(t, c["what1.3"]) }}>boxes + arrows</span>
    </div>
    <div className="hi-panel" style={{ opacity: e(t, c.what2), height: 560 }}>
      <h3>LOW-LEVEL DESIGN · inside one box</h3>
      <pre style={{ margin: "10px 0 0", padding: 26, borderRadius: 18, background: INK, color: "#cdd6ea", font: "600 26px/1.5 'Space Grotesk', monospace" }}>{`class PhotoService {
  upload(file, caption)
  getFeed(userId, cursor)
}
table photos(id, user_id, url)`}</pre>
      <p style={{ opacity: e(t, c["what2.2"]) }}><b>HLD round:</b> design at scale + explain trade-offs</p>
      {cross > 0 && <svg width="700" height="260" style={{ position: "absolute", left: 40, top: 90 }}><line x1={40} y1={30} x2={660} y2={230} stroke={RED} strokeWidth={10} strokeLinecap="round" opacity={cross} /><text x={520} y={60} fontSize={30} fontWeight={700} fill={RED} opacity={cross}>not in HLD</text></svg>}
    </div>
  </div>;
}
const FW = ["Requirements", "Estimates", "High-level design", "Deep dives"];
function FrameworkScene({ t, c }: S) {
  const at = [c["frame1.0"] + 1.3, c["frame1.1"], c["frame1.1"] + 1.2, c["frame1.2"]];
  return <div className="nx-road" style={{ top: 250 }}>
    <h2 style={{ opacity: e(t, c.frame1) }}>Every HLD answer: 4 steps</h2>
    <div className="nx-road-row">{FW.map((s, i) => <div key={s} className="nx-road-step" style={{ opacity: e(t, at[i]), transform: `translateY(${(1 - e(t, at[i])) * 26}px)` }}>
      <b>{i + 1}</b><span>{s}</span>{i < FW.length - 1 && <i>→</i>}
    </div>)}</div>
    <p style={{ opacity: e(t, c["frame1.3"]) }}>📷 Our example: a photo-sharing app</p>
  </div>;
}
function Card({ icon, title, sub, at, t, tone = "" }: { icon: string; title: string; sub?: string; at: number; t: number; tone?: string }) {
  const k = e(t, at);
  return <div className={`nx-card ${tone}`} style={{ opacity: k, transform: `translateX(${(1 - k) * -30}px)` }}>
    <em>{icon}</em><div><b>{title}</b>{sub && <small>{sub}</small>}</div>
  </div>;
}
function ReqScene({ t, c }: S) {
  const hl = t >= c.req3;
  return <div className="nx-req">
    <section>
      <h3 style={{ opacity: e(t, c["req1.1"]) }}>FUNCTIONAL <span>what it does</span></h3>
      <Card t={t} at={c["req1.2"]} icon="📤" title="Upload photos" />
      <Card t={t} at={c["req1.2"] + .9} icon="➕" title="Follow people" />
      <Card t={t} at={c["req1.2"] + 1.6} icon="📰" title="See a feed" sub="photos from people you follow" />
    </section>
    <section style={{ opacity: e(t, c.req2) }}>
      <h3>NON-FUNCTIONAL <span>how well</span></h3>
      <Card t={t} at={c["req2.1"]} icon="⚡" title="Feed loads fast" tone="nf" />
      <Card t={t} at={c["req2.1"] + 1.2} icon="✅" title="Almost never down" tone="nf" />
      <Card t={t} at={c["req2.2"]} icon="🌍" title="Millions of users" tone="nf" />
      <div style={{ borderRadius: 22, boxShadow: hl ? `0 0 0 4px ${PURPLE}` : "none" }}>
        <Card t={t} at={c["req2.3"]} icon="⏱️" title="A few seconds of delay is OK" sub={hl ? "→ no strong consistency needed everywhere" : undefined} tone="nf" />
      </div>
    </section>
  </div>;
}
function NumbersScene({ t, c }: S) {
  const r = (at: number) => ({ opacity: e(t, at), transform: `translateY(${(1 - e(t, at)) * 20}px)` });
  return <div className="hi-calc">
    <div className="hi-row" style={r(c["est1.1"])}><span>10M<small>daily users <em className="hi-assume">ASSUME</em></small></span><i>×</i><span>10<small>feed opens each</small></span><i>=</i>
      <span style={r(c["est1.2"])}>100M<small>feed loads / day</small></span></div>
    <div className="hi-row" style={r(c["est1.2"] + 1)}><span>100M ÷ 86,400 s</span><i>≈</i><span className="res">~1,200 / s<small>average</small></span>
      <i style={r(c.est2)}>→</i><span className="res" style={r(c.est2)}>~3,600 / s<small>peak, 3× <em className="hi-assume">ASSUME</em></small></span></div>
    <div className="hi-row" style={r(c["est2.1"])}><span>1M<small>new photos / day</small></span><i>×</i><span>2 MB<small>each</small></span><i>=</i>
      <span className="store" style={r(c["est2.2"])}>2 TB / day<small>new photo storage</small></span></div>
    <div className="hi-badges">
      <b style={{ ...r(c["est3.0"] + 1.2), background: PURPLE }}>📖 READ-HEAVY</b>
      <b style={{ ...r(c["est3.1"]), background: INK }}>🐘 BIG FILES</b>
      <b style={{ ...r(c["est3.2"]), background: "#fff", color: INK, boxShadow: "inset 0 0 0 2.5px #dde2ec" }}>order of magnitude, not exact</b>
    </div>
  </div>;
}
function ApiScene({ t, c }: S) {
  return <div className="hi-apis">
    <Code k={e(t, c["api1.0"] + .8)} method="POST" path="/photos"><div className="nx-code-h" style={{ paddingTop: 0 }}><em>upload a photo + caption</em></div></Code>
    <Code k={e(t, c["api1.1"])} method="POST" path="/follow/{userId}"><div className="nx-code-h" style={{ paddingTop: 0 }}><em>follow a user</em></div></Code>
    <Code k={e(t, c["api1.2"])} method="GET" path="/feed?cursor=…"><div className="nx-code-h" style={{ paddingTop: 0 }}><em>latest photos, one page at a time</em></div></Code>
    <span className="hi-note" style={{ opacity: e(t, c["api1.3"]) }}>Simple, clear endpoints are enough ✓</span>
  </div>;
}

/* =============================== concept scenes =============================== */
function SqlNoSqlScene({ t, c }: S) {
  return <div className="hi-pair">
    <div className={`hi-panel ${t < c.db2 ? "hot" : ""}`} style={{ opacity: e(t, c["db1.1"]) }}>
      <h3>SQL · PostgreSQL, MySQL</h3>
      <svg width="600" height="250" viewBox="0 0 600 250">
        {["users", "photos"].map((n, k) => <g key={n} style={pop(t, c["db1.1"] + .4 + k * .3)}>
          <rect x={20 + k * 330} y={20} width={240} height={190} rx={14} fill="#fff" stroke={SVC_S} strokeWidth={3} />
          <rect x={20 + k * 330} y={20} width={240} height={44} rx={14} fill={SVC} />
          <Txt x={140 + k * 330} y={43} size={22}>{n}</Txt>
          {[0, 1, 2].map((r) => <line key={r} x1={34 + k * 330} x2={246 + k * 330} y1={100 + r * 40} y2={100 + r * 40} stroke="#dde2ec" strokeWidth={3} />)}
        </g>)}
        <Arrow t={t} c={H([262, 110], [348, 110])} p={e(t, c["db1.1"] + 1.2)} color={PURPLE} />
        <Txt x={305} y={150} size={18} color={PURPLE}>join</Txt>
      </svg>
      <span className="tag">tables</span><span className="tag">joins</span><span className="tag">transactions</span>
      <p style={{ opacity: e(t, c["db1.2"]) }}>✓ related data that <b>must be correct</b></p>
    </div>
    <div className={`hi-panel ${t >= c.db2 && t < c["db2.2"] ? "hot" : ""}`} style={{ opacity: e(t, c.db2) }}>
      <h3>NoSQL · Cassandra, DynamoDB</h3>
      <svg width="600" height="250" viewBox="0 0 600 250">
        {Array.from({ length: 6 }, (_, k) => <g key={k} style={pop(t, c.db2 + .4 + k * .12)}>
          <Cyl cx={70 + (k % 3) * 200} cy={70 + Math.floor(k / 3) * 120} w={100} h={60} label={`node ${k + 1}`} size={16} />
        </g>)}
      </svg>
      <span className="tag">scale out</span><span className="tag">flexible models</span>
      <p style={{ opacity: e(t, c["db2.1"]) }}>✓ huge volume, <b>simple access patterns</b></p>
    </div>
    <div style={{ gridColumn: "1 / span 2", textAlign: "center", opacity: e(t, c["db2.2"]) }}><span className="hi-note">Pick by your data and queries, not hype</span></div>
  </div>;
}
function IndexScene({ t, c }: S) {
  const scan = clamp((t - c["idx1.1"]) / 2.6), jump = e(t, c["idx1.3"] + .4, .5);
  const rows = 11, target = 8;
  return <div className="hi-pair">
    <div className="hi-panel" style={{ opacity: e(t, c.idx1) }}>
      <h3 className="bad">FULL SCAN · check every row</h3>
      <svg width="600" height="470" viewBox="0 0 600 470">
        {Array.from({ length: rows }, (_, r) => { const cur = Math.floor(scan * rows) === r && scan < 1, hit = r === target && scan >= 1;
          return <g key={r}><rect x={20} y={10 + r * 41} width={560} height={34} rx={8} fill={hit ? "#e3f6eb" : cur ? "#ffe5e5" : r < scan * rows ? "#f4f5f9" : "#fff"} stroke="#dde2ec" strokeWidth={2} />
            <Txt x={40} y={27 + r * 41} size={18} weight={600} color={MUTED} anchor="start">{`photo ${1000 + r * 37} · user ${r === target ? 42 : (r * 13) % 90}`}</Txt></g>; })}
      </svg>
      <span className="tag bad" style={{ opacity: e(t, c["idx1.1"] + 1) }}>slow · reads every row</span>
    </div>
    <div className="hi-panel" style={{ opacity: e(t, c["idx1.2"]) }}>
      <h3 className="good">INDEX · jump straight there</h3>
      <svg width="600" height="470" viewBox="0 0 600 470">
        <rect x={20} y={20} width={200} height={300} rx={14} fill={SVC} stroke={SVC_S} strokeWidth={3} />
        <Txt x={120} y={50} size={20}>index: user_id</Txt>
        {["user 7", "user 19", "user 42", "user 63"].map((s, k) => <g key={s}><rect x={40} y={80 + k * 56} width={160} height={42} rx={8} fill={k === 2 && jump > 0 ? "#fff4dc" : WHITE} stroke={k === 2 && jump > 0 ? ORANGE : "#cfd5e2"} strokeWidth={2.5} /><Txt x={120} y={101 + k * 56} size={20}>{s}</Txt></g>)}
        <Arrow t={t} c={H([200, 213], [330, 330])} p={jump} color={ORANGE} w={4} />
        <rect x={330} y={300} width={250} height={60} rx={10} fill={jump > .9 ? "#e3f6eb" : "#fff"} stroke={jump > .9 ? OK : "#dde2ec"} strokeWidth={2.5} />
        <Txt x={455} y={331} size={20}>user 42's photos ✓</Txt>
        <Txt x={300} y={430} size={22} weight={600} color={MUTED}>📖 like the index of a book</Txt>
      </svg>
      <span className="tag good" style={{ opacity: jump }}>fast reads</span><span className="tag bad" style={{ opacity: e(t, c["idx1.4"]) }}>writes a little slower</span>
    </div>
  </div>;
}
function CacheAsideScene({ t, c }: S) {
  const hit = t >= c["cache2.1"] && t < c["cache2.2"], miss = t >= c["cache2.2"] && t < c.cache3;
  const lru = ["feed:42", "feed:7", "feed:19", "feed:88"];
  const drop = e(t, c["cache3.2"] + .3, .6);
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={140} w={1400} h={350} title="CACHE-ASIDE" style={pop(t, c.cache2)}>
      <Box x={140} y={260} w={220} h={100} label="🖥️ App" size={30} />
      <Box x={640} y={210} w={240} h={100} label="⚡ Cache" size={30} fill={CACHE_F} stroke={ORANGE} glow={hit ? 1 : 0} />
      <Cyl cx={1250} cy={330} w={150} h={110} label="DB" size={26} glow={miss ? 1 : 0} />
      <Arrow t={t} c={H([360, 290], [640, 255])} p={e(t, c["cache2.0"] + 1)} color={ORANGE} />
      <Txt x={500} y={240} size={22} color={ORANGE}>① check cache</Txt>
      {hit && <><Arrow t={t} c={H([640, 285], [360, 320])} p={e(t, c["cache2.1"])} color={OK} /><Txt x={500} y={340} size={22} color={OK}>② hit → return ✓</Txt></>}
      {t >= c["cache2.2"] && <>
        <Txt x={500} y={340} size={22} color={RED}>② miss</Txt>
        <Arrow t={t} c={Q([360, 345], [800, 450], [1170, 345])} p={e(t, c["cache2.2"] + .2)} color={BLUE} />
        <Txt x={800} y={440} size={22} color={BLUE}>③ read DB</Txt>
        <Arrow t={t} c={Q([1175, 300], [1000, 220], [882, 250])} p={e(t, c["cache2.2"] + 1.2)} color={ORANGE} />
        <Txt x={1030} y={225} size={22} color={ORANGE}>④ store in cache</Txt>
      </>}
    </Panel>
    <Panel x={80} y={520} w={680} h={300} title="WHEN DOES IT EXPIRE?" style={pop(t, c.cache3)}>
      <circle cx={230} cy={680} r={70} fill="none" stroke="#dde2ec" strokeWidth={14} />
      <circle cx={230} cy={680} r={70} fill="none" stroke={ORANGE} strokeWidth={14} strokeDasharray={`${440 * (1 - clamp((t - c.cache3) / 6))} 440`} transform="rotate(-90 230 680)" />
      <Txt x={230} y={682} size={26}>TTL</Txt>
      <Txt x={500} y={650} size={26} weight={600}>time to live</Txt>
      <Txt x={500} y={700} size={22} weight={600} color={MUTED}>e.g. expire after 5 min</Txt>
    </Panel>
    <Panel x={800} y={520} w={680} h={300} title="CACHE FULL? EVICT LRU" style={pop(t, c["cache3.1"] + 1)}>
      {lru.map((s, k) => { const last = k === lru.length - 1; return <g key={s} opacity={last ? 1 - drop : 1} transform={last ? `translate(${drop * 120} 0)` : undefined}>
        <rect x={840 + k * 150} y={630} width={135} height={60} rx={12} fill={last && drop > 0 ? "#ffe5e5" : WHITE} stroke={last && drop > 0 ? RED : "#cfd5e2"} strokeWidth={2.5} />
        <Txt x={907 + k * 150} y={661} size={19}>{s}</Txt></g>; })}
      <Txt x={880} y={725} size={18} weight={600} color={MUTED} anchor="start">recently used</Txt>
      <Txt x={1450} y={725} size={18} weight={600} color={RED} anchor="end">least recently used ✗</Txt>
      <Txt x={1140} y={780} size={21} color={ORANGE} >{t >= c["cache3.3"] ? "⚠️ hard part: keep it fresh when data changes" : ""}</Txt>
    </Panel>
  </svg>;
}
function RingScene({ t, c }: S) {
  const added = e(t, c["ch1.3"] + .3, .6), modAdd = e(t, c["ch1.1"], .5);
  const keys = Array.from({ length: 12 }, (_, i) => i * 30 + 12);
  const servers = [0, 120, 240], newS = 60;
  const owner = (a: number, list: number[]) => list.slice().sort((x, y) => x - y).find((s) => s >= a) ?? Math.min(...list);
  const pt = (deg: number, r: number): P => [1130 + r * Math.cos((deg - 90) * Math.PI / 180), 470 + r * Math.sin((deg - 90) * Math.PI / 180)];
  const COL: Record<number, string> = { 0: BLUE, 120: ORANGE, 240: GREEN, 60: PURPLE };
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={140} w={600} h={680} title="key mod N" style={pop(t, c["ch1.0"] + 1.6)}>
      {Array.from({ length: 8 }, (_, k) => { const a = k % 3, b = k % 4, moved = a !== b;
        return <g key={k}><Txt x={140} y={250 + k * 62} size={24} anchor="start">{`key ${k}`}</Txt>
          <Txt x={330} y={250 + k * 62} size={24} color={MUTED}>{`→ S${a}`}</Txt>
          {modAdd > 0 && <Txt x={470} y={250 + k * 62} size={24} color={moved ? RED : OK} >{`→ S${b} ${moved ? "✗ moved" : "✓"}`}</Txt>}</g>; })}
      <Txt x={380} y={770} size={22} color={RED}>{modAdd > 0 ? "add 1 server → most keys move" : ""}</Txt>
    </Panel>
    <Panel x={720} y={140} w={760} h={680} title="CONSISTENT HASHING RING" style={pop(t, c["ch1.2"])}>
      <circle cx={1130} cy={470} r={230} fill="none" stroke="#dde2ec" strokeWidth={10} />
      {keys.map((a) => { const before = owner(a, servers), after = added > .5 ? owner(a, [...servers, newS]) : before, moved = before !== after;
        const [x, y] = pt(a, 230); return <circle key={a} cx={x} cy={y} r={moved ? 13 : 10} fill={COL[after]} stroke={moved ? INK : "none"} strokeWidth={3} />; })}
      {servers.map((a) => { const [x, y] = pt(a, 290); const [x0, y0] = pt(a, 230); return <g key={a}><circle cx={x0} cy={y0} r={20} fill={COL[a]} /><Txt x={x} y={y} size={22}>{`S${servers.indexOf(a)}`}</Txt></g>; })}
      {added > 0 && (() => { const [x, y] = pt(newS, 290); const [x0, y0] = pt(newS, 230); return <g opacity={added}><circle cx={x0} cy={y0} r={22} fill={PURPLE} /><Txt x={x} y={y} size={22} color={PURPLE}>S3 new</Txt></g>; })()}
      <Txt x={1130} y={475} size={24} weight={600} color={MUTED}>{added > .5 ? "only the keys in one arc move ✓" : "each key → next server clockwise"}</Txt>
    </Panel>
  </svg>;
}
function CapScene({ t, c }: S) {
  const split = e(t, c["cap1.1"] + .8, .3), cOpt = e(t, c["cap1.2"]), aOpt = e(t, c["cap1.3"]);
  const sync = clamp((t - c["cap2.1"] - .4) / 1.6);
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    {t < c.cap2 ? <>
      <Panel x={80} y={140} w={1400} h={300} title="NETWORK SPLIT" style={pop(t, c["cap1.1"])}>
        <Cyl cx={400} cy={300} w={150} h={110} label={"Copy A\nlikes 10"} size={22} />
        <Cyl cx={1160} cy={300} w={150} h={110} label={"Copy B\nlikes 9"} size={22} color="#7db8ff" />
        <line x1={480} y1={300} x2={1080} y2={300} stroke={split > 0 ? RED : MUTED} strokeWidth={5} strokeDasharray={split > 0 ? "14 12" : undefined} />
        {split > 0 && <Txt x={780} y={300} size={60} color={RED}>✂</Txt>}
      </Panel>
      <Panel x={80} y={470} w={680} h={350} title="CHOOSE CONSISTENCY (C)" style={{ opacity: cOpt }}>
        <Txt x={420} y={600} size={30}>B: “sorry, try later” ✗</Txt>
        <Txt x={420} y={670} size={24} weight={600} color={MUTED}>never returns wrong data</Txt>
        <Txt x={420} y={720} size={24} weight={600} color={MUTED}>but rejects some requests</Txt>
      </Panel>
      <Panel x={800} y={470} w={680} h={350} title="CHOOSE AVAILABILITY (A)" style={{ opacity: aOpt }}>
        <Txt x={1140} y={600} size={30}>B: “likes 9” ✓ (old)</Txt>
        <Txt x={1140} y={670} size={24} weight={600} color={MUTED}>always answers</Txt>
        <Txt x={1140} y={720} size={24} weight={600} color={MUTED}>but may return old data</Txt>
      </Panel>
    </> : <>
      <Panel x={80} y={140} w={1400} h={300} title="STRONG CONSISTENCY · every read sees the latest write" style={pop(t, c.cap2)}>
        <Box x={180} y={250} w={260} h={90} label="write: 10" size={28} />
        <Box x={1040} y={250} w={300} h={90} label="read → 10 ✓" size={28} fill="#e3f6eb" stroke={OK} />
        <Arrow t={t} c={H([440, 295], [1040, 295])} p={e(t, c.cap2 + .5)} color={OK} />
        <Chip x={740} y={390} text="🏦 bank balances" size={24} style={{ opacity: e(t, c["cap2.2"]) }} />
      </Panel>
      <Panel x={80} y={470} w={1400} h={350} title="EVENTUAL CONSISTENCY · copies catch up" style={pop(t, c["cap2.1"])}>
        {[0, 1, 2].map((k) => { const done = sync > k / 3 + .2; return <g key={k}>
          <Cyl cx={400 + k * 380} cy={640} w={140} h={100} label={done ? "10 ✓" : "9"} size={26} color={done ? BLUE : "#9cb6d8"} />
          {k > 0 && <Arrow t={t} c={H([470 + (k - 1) * 380, 640], [330 + k * 380, 640])} p={clamp(sync * 3 - (k - 1))} color={BLUE} />}
        </g>; })}
        <Chip x={780} y={780} text="❤️ likes, feeds: fine" size={24} style={{ opacity: e(t, c["cap2.3"]) }} />
      </Panel>
    </>}
  </svg>;
}
function MonolithScene({ t, c }: S) {
  const split = e(t, c["ms1.2"], .7);
  const svcs = ["Users", "Photos", "Feed", "Notify"];
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={140} w={600} h={680} title="MONOLITH" style={pop(t, c.ms1)}>
      <rect x={140} y={230} width={480} height={420} rx={26} fill={SVC} stroke={SVC_S} strokeWidth={4} />
      {svcs.map((s, k) => <Txt key={s} x={380} y={300 + k * 80} size={30} weight={600} color={MUTED}>{s}</Txt>)}
      <Txt x={380} y={710} size={24} weight={600} color={RED} >{on(t, c["ms1.0"] + 1.5) ? "one codebase, hard to change" : ""}</Txt>
    </Panel>
    <Panel x={720} y={140} w={760} h={680} title="MICROSERVICES" style={{ opacity: split }}>
      {svcs.map((s, k) => <Box key={s} x={780 + (k % 2) * 340} y={240 + Math.floor(k / 2) * 190} w={300} h={110} label={s} size={30} fill="#e5e7ff" style={pop(t, c["ms1.2"] + k * .2)} />)}
      {on(t, c["ms1.3"]) && svcs.map((_, k) => <Chip key={k} x={930 + (k % 2) * 340} y={372 + Math.floor(k / 2) * 190} text="deploy · scale alone" size={16} color={OK} />)}
      {on(t, c.ms2) && <g>
        <Arrow t={t} c={H([1080, 295], [1120, 295])} p={1} color={RED} dots={2} />
        <Arrow t={t} c={V([930, 350], [930, 430])} p={1} color={RED} dots={2} />
        <Txt x={1100} y={690} size={24} color={RED}>+ network calls · failures · ops</Txt>
      </g>}
      {on(t, c["ms2.1"]) && <Chip x={1100} y={760} text="Start with a monolith → split when needed" size={24} bg={INK} color={WHITE} />}
    </Panel>
  </svg>;
}
function BucketScene({ t, c }: S) {
  const fill = t < c["rl1.3"] ? Math.max(0, 5 - Math.floor((t - c["rl1.2"]) * 1.5) * (t > c["rl1.2"] ? 1 : 0)) : 0;
  const full = t < c["rl1.2"] ? 5 : fill;
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={140} w={1400} h={680} title="TOKEN BUCKET" style={pop(t, c["rl1.1"])}>
      <path d="M 560 330 L 600 700 L 900 700 L 940 330" fill="#f4f5f9" stroke={INK} strokeWidth={6} />
      {Array.from({ length: full }, (_, k) => <circle key={k} cx={620 + (k % 3) * 120 + 30} cy={660 - Math.floor(k / 3) * 80} r={32} fill={ORANGE} />)}
      <Txt x={750} y={270} size={26} weight={600} color={MUTED}>🪙 refills at a fixed rate</Txt>
      <Arrow t={t} c={L([750, 290], [750, 340])} p={e(t, c["rl1.2"])} color={ORANGE} />
      {Array.from({ length: 4 }, (_, k) => { const x = 1150 + k * 0; const y = 380 + k * 80; const ok = !on(t, c["rl1.3"]) || k < 2;
        return <g key={k} style={pop(t, c["rl1.2"] + .5 + k * .3)}><Chip x={x} y={y} text={ok ? `request ${k + 1} ✓ -1 token` : `request ${k + 1} ✗ 429`} size={24} color={ok ? OK : RED} bg={ok ? "#e3f6eb" : "#ffe5e5"} /></g>; })}
      {on(t, c["rl1.3"]) && <Txt x={750} y={760} size={28} color={RED}>No tokens left → 429 Too Many Requests</Txt>}
    </Panel>
  </svg>;
}
function RealtimeScene({ t, c }: S) {
  const lane = (y: number, label: string, at: number, kind: "poll" | "long" | "ws") => {
    const k = e(t, at);
    return <g opacity={k}>
      <Txt x={130} y={y} size={28} anchor="start">{label}</Txt>
      <line x1={480} y1={y} x2={1440} y2={y} stroke="#dde2ec" strokeWidth={4} />
      {kind === "poll" && Array.from({ length: 8 }, (_, i) => <g key={i}><circle cx={520 + i * 120} cy={y} r={14} fill={i === 6 ? OK : MUTED} /><Txt x={520 + i * 120} y={y - 34} size={16} color={i === 6 ? OK : MUTED}>{i === 6 ? "news!" : "any?"}</Txt></g>)}
      {kind === "long" && <><rect x={520} y={y - 14} width={720} height={28} rx={14} fill="#eef0ff" stroke={PURPLE} strokeWidth={2} /><circle cx={1240} cy={y} r={16} fill={OK} /><Txt x={880} y={y - 36} size={18} color={PURPLE}>request held open… until news</Txt></>}
      {kind === "ws" && <><rect x={520} y={y - 10} width={900} height={20} rx={10} fill={PURPLE} opacity={.3} />{[0, 1, 2, 3].map((i) => { const f = ((t - at) * .4 + i / 4) % 1; return <circle key={i} cx={520 + f * 900} cy={y} r={12} fill={i % 2 ? OK : PURPLE} />; })}<Txt x={970} y={y - 36} size={18} color={PURPLE}>one open connection, both directions</Txt></>}
    </g>;
  };
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={140} w={1400} h={680} title="HOW DOES THE SERVER PUSH NEW MESSAGES?" style={pop(t, c.rt1)}>
      {lane(300, "Polling", c["rt1.1"], "poll")}
      {on(t, c["rt1.1"] + 1) && <Txt x={960} y={360} size={20} color={RED} >wasted requests ✗</Txt>}
      {lane(470, "Long polling", c["rt1.2"], "long")}
      {lane(640, "WebSocket", c.rt2, "ws")}
      {on(t, c["rt2.1"]) && <Txt x={960} y={720} size={24} color={OK}>💬 chat · 🏏 live scores · 📍 live tracking</Txt>}
    </Panel>
  </svg>;
}
function SearchScene({ t, c }: S) {
  const rows: [string, string][] = [["beach", "📷 12, 57, 91"], ["sunset", "📷 12, 33"], ["chai", "📷 8, 57"], ["mumbai", "📷 33, 91, 104"]];
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={140} w={620} h={680} title="SLOW: LIKE '%beach%'" style={pop(t, c["search1.1"])}>
      {Array.from({ length: 9 }, (_, k) => <rect key={k} x={130} y={230 + k * 56} width={520} height={42} rx={8} fill={k === Math.floor(((t - c["search1.1"]) * 4) % 9) ? "#ffe5e5" : "#f4f5f9"} />)}
      <Txt x={390} y={760} size={24} color={RED}>scans every caption ✗</Txt>
    </Panel>
    <Panel x={740} y={140} w={740} h={680} title="INVERTED INDEX (Elasticsearch)" style={pop(t, c["search1.2"])}>
      {rows.map(([w, ids], k) => <g key={w} style={pop(t, c["search1.3"] + k * .3)}>
        <rect x={800} y={240 + k * 110} width={220} height={70} rx={14} fill={k === 0 ? "#fff4dc" : SVC} stroke={k === 0 ? ORANGE : SVC_S} strokeWidth={3} />
        <Txt x={910} y={276 + k * 110} size={28}>{w}</Txt>
        <Arrow t={t} c={H([1020, 275 + k * 110], [1110, 275 + k * 110])} p={1} w={3} color={MUTED} />
        <Txt x={1260} y={276 + k * 110} size={26} weight={600}>{ids}</Txt>
      </g>)}
      <Txt x={1110} y={760} size={24} color={OK}>word → photos, instantly ✓</Txt>
    </Panel>
  </svg>;
}
function NinesScene({ t, c }: S) {
  const rows: [string, string, number][] = [["99%", "~3.65 days / year", 0], ["99.9%", "~8 h 45 min / year", c["ha1.1"]], ["99.99%", "~52 min / year", c["ha1.2"]]];
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={230} y={150} w={1100} h={640} title="AVAILABILITY IN NINES · allowed downtime" style={pop(t, c.ha1)}>
      {rows.map(([n, d, at], k) => <g key={n} style={pop(t, at || c.ha1 + .6)}>
        <rect x={290} y={250 + k * 160} width={980} height={120} rx={22} fill={k === 0 ? "#f4f5f9" : k === 1 ? "#fff4dc" : "#e3f6eb"} />
        <Txt x={480} y={311 + k * 160} size={58} font="SG">{n}</Txt>
        <Txt x={950} y={311 + k * 160} size={38} weight={600} color={k === 0 ? MUTED : INK}>{d}</Txt>
      </g>)}
    </Panel>
  </svg>;
}
function FailuresScene({ t, c }: S) {
  const gaps = [0, 60, 180, 420];
  const open = t >= c["fail3.1"] && t < c["fail3.3"] + 1.5;
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={140} w={1400} h={220} title="TIMEOUT + RETRY WITH EXPONENTIAL BACKOFF" style={pop(t, c.fail1)}>
      <Chip x={250} y={270} text="⏱️ timeout: give up after 2 s" size={22} style={{ opacity: e(t, c["fail1.1"]) }} />
      {gaps.map((g, k) => <g key={k} style={pop(t, c["fail1.2"] + k * .35)}>
        <circle cx={560 + g * 1.6 + k * 20} cy={280} r={18} fill={k === 3 ? OK : RED} />
        <Txt x={560 + g * 1.6 + k * 20} y={318} size={16} color={MUTED}>{k === 0 ? "try" : `wait ${[1, 2, 4][k - 1]}s`}</Txt>
      </g>)}
    </Panel>
    <Panel x={80} y={390} w={680} h={430} title="IDEMPOTENCY KEY" style={pop(t, c.fail2)}>
      <Box x={130} y={470} w={250} h={80} label="charge ₹500" sub="key: a1b2" size={24} />
      <Box x={130} y={600} w={250} h={80} label="retry ₹500" sub="key: a1b2" size={24} style={pop(t, c["fail2.2"])} />
      <Box x={520} y={530} w={200} h={90} label="💳 Server" size={26} />
      <Arrow t={t} c={H([380, 510], [520, 560])} p={e(t, c["fail2.1"])} color={OK} />
      <Arrow t={t} c={H([380, 640], [520, 590])} p={e(t, c["fail2.2"] + .3)} color={ORANGE} />
      <Txt x={420} y={760} size={22} color={OK}>{on(t, c["fail2.3"]) ? "seen a1b2 → return old result ✓ charged once" : ""}</Txt>
    </Panel>
    <Panel x={800} y={390} w={680} h={430} title="CIRCUIT BREAKER" style={pop(t, c.fail3)}>
      <Box x={850} y={560} w={200} h={90} label="Service A" size={26} />
      <Box x={1230} y={560} w={200} h={90} label="Service B" size={26} stroke={RED} fill="#ffe5e5" />
      <line x1={1050} y1={605} x2={1100} y2={605} stroke={INK} strokeWidth={6} />
      <line x1={1180} y1={605} x2={1230} y2={605} stroke={INK} strokeWidth={6} />
      <line x1={1100} y1={605} x2={1180} y2={open ? 560 : 605} stroke={open ? RED : INK} strokeWidth={6} strokeLinecap="round" />
      <Txt x={1140} y={500} size={26} color={open ? RED : OK}>{open ? "OPEN · fail fast" : "CLOSED · calls flow"}</Txt>
      <Txt x={1140} y={720} size={22} weight={600} color={MUTED}>{on(t, c["fail3.2"]) ? "B gets time to recover" : ""}</Txt>
    </Panel>
  </svg>;
}
function ObsScene({ t, c }: S) {
  const spark = Array.from({ length: 16 }, (_, k) => [890 + k * 34, 560 - (Math.sin(k * .9) * 30 + (k > 11 ? 70 : 0))] as P);
  return <svg className="nx-svg" viewBox="0 0 1920 1080">
    <Panel x={80} y={140} w={440} h={600} title="LOGS · what happened" style={pop(t, c["obs1.1"])}>
      {["12:01 upload ok", "12:01 feed 120ms", "12:02 ERROR db timeout", "12:02 retry ok"].map((s, k) => <Txt key={s} x={110} y={250 + k * 60} size={20} weight={600} color={s.includes("ERROR") ? RED : MUTED} anchor="start" font="SG">{s}</Txt>)}
    </Panel>
    <Panel x={540} y={140} w={460} h={600} title="METRICS · numbers" style={pop(t, c["obs1.1"] + 1.4)}>
      <polyline points={spark.map((q) => q.join(",")).join(" ")} transform="translate(-300 0)" fill="none" stroke={PURPLE} strokeWidth={5} />
      <Txt x={770} y={640} size={22} weight={600} color={MUTED}>latency · error rate</Txt>
      {on(t, c["obs1.3"]) && <Chip x={770} y={290} text="🔔 alert: errors > 1%" size={22} color={RED} bg="#ffe5e5" />}
    </Panel>
    <Panel x={1020} y={140} w={460} h={600} title="TRACES · one request" style={pop(t, c["obs1.2"])}>
      {[["gateway", 0, 300], ["feed svc", 30, 230], ["cache", 50, 40], ["db", 100, 140]].map(([n, x0, w], k) => <g key={String(n)}>
        <rect x={1060 + Number(x0)} y={250 + k * 70} width={Number(w)} height={40} rx={8} fill={[PURPLE, BLUE, ORANGE, OK][k]} opacity={.85} />
        <Txt x={1070 + Number(x0)} y={271 + k * 70} size={18} color={WHITE} anchor="start">{String(n)}</Txt></g>)}
    </Panel>
  </svg>;
}
function SecurityScene({ t, c }: S) {
  return <div className="hi-pair" style={{ gridTemplateColumns: "1fr 1fr 1fr", width: 1380 }}>
    <div className="hi-panel" style={{ opacity: e(t, c["sec1.1"]), height: 420 }}>
      <h3>AUTHENTICATION</h3><p style={{ fontSize: 64, margin: "20px 0" }}>🪪</p><p><b>Who are you?</b></p><p>login → token</p>
    </div>
    <div className="hi-panel" style={{ opacity: e(t, c["sec1.2"]), height: 420 }}>
      <h3>AUTHORIZATION</h3><p style={{ fontSize: 64, margin: "20px 0" }}>🔑</p><p><b>What can you do?</b></p><p>delete only your photos</p>
    </div>
    <div className="hi-panel" style={{ opacity: e(t, c["sec1.3"]), height: 420 }}>
      <h3>EVERYWHERE</h3><p style={{ fontSize: 64, margin: "20px 0" }}>🔒</p><p><b>HTTPS</b> on every call</p><p>never trust client input</p>
    </div>
  </div>;
}
function TipsScene({ t, c }: S) {
  return <div className="hi-tips">
    <div className="nx-road-row">{FW.map((s, i) => <div key={s} className="nx-road-step" style={{ opacity: e(t, c["tips1.0"] + i * .5) }}><b>{i + 1}</b><span>{s}</span>{i < 3 && <i>→</i>}</div>)}</div>
    <span className="hi-banner" style={{ opacity: e(t, c["tips1.1"]) }}>Start <em>simple</em>, then scale</span>
    <span className="hi-banner" style={{ opacity: e(t, c["tips1.2"]) }}>Say the <em>trade-off</em> out loud</span>
  </div>;
}
function NextScene({ t, c }: S) {
  return <div className="hi-next">
    <h2 style={{ opacity: e(t, c.next1) }}>Next: design real systems</h2>
    <div className="row">{[["🚕", "Uber"], ["🎬", "Netflix"], ["₹", "UPI"]].map(([i, s], k) => <div key={s} style={{ opacity: e(t, c["next1.1"] + k * .4) }}><b>{i}</b><span>{s}</span></div>)}</div>
  </div>;
}
function EndScene({ t, c }: S) {
  return <div className="nx-end" style={{ opacity: e(t, c.cta, .5) }}>
    <img src="/brand/avatar.png" alt="sudoengineer channel avatar" />
    <strong>@sudoengineer</strong><span>System design, explained step by step</span>
    <button style={{ transform: `scale(${t > c["cta.0"] + 1.2 && t < c["cta.0"] + 1.5 ? .94 : 1})` }}>Subscribe</button>
  </div>;
}

const SCENE: Record<string, (p: S) => ReactNode> = {
  title: TitleScene, roadmap: RoadmapScene, hldlld: HldLldScene, framework: FrameworkScene, req: ReqScene, numbers: NumbersScene, api: ApiScene,
  arch: (p) => <Arch {...p} recap={p.t >= p.c.recap1} />, sqlnosql: SqlNoSqlScene, index: IndexScene, cacheaside: CacheAsideScene, ring: RingScene,
  cap: CapScene, monolith: MonolithScene, bucket: BucketScene, realtime: RealtimeScene, search: SearchScene, nines: NinesScene,
  failures: FailuresScene, obs: ObsScene, security: SecurityScene, tips: TipsScene, next: NextScene, end: EndScene,
};

export function HldIntroFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => hldIntroCues(timeline), [timeline]);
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
  const showMap = t >= c.one1 && t < c.recap1;
  const topic = [...TOPICS].reverse().find(([id]) => t >= c[id]);

  return <article id="reel-frame" className="lf nx hi">
    <div className="nx-grid" />
    <div className="nx-stage" style={{ opacity: fadeIn }} key={sc.name + sc.index}>{SceneC({ t, c })}</div>

    {showMap && <div className="hi-map" style={{ opacity: e(t, c.one1 + CARD, .4) }}>
      <small>TOPICS</small>
      {TOPICS.map(([id, label]) => <p key={id} className={topic?.[0] === id ? "on" : t >= c[id] ? "done" : ""}><i>{t >= c[id] && topic?.[0] !== id ? "✓" : ""}</i>{label}</p>)}
    </div>}

    {!ending && beat !== "open1" && <div className="nx-top">
      <span className="hi-brand">SYSTEM DESIGN · HLD</span>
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
