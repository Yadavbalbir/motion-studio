import { useMemo, type ReactNode } from "react";
import { Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { EndCard, silentSegment } from "./motion/Story";
import { clamp, inOut, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { type LbCues, POINTS, lbCues, lbScene } from "./lbModel";
import { Box, Chip, Edge, Token, lerp, vis, type Node } from "./BlinkitHldFrame";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import "./uberGeo.css";
import "./blinkitHld.css";

// "How a Load Balancer Works": a 5-point interview checklist on top, one diagram (users → load balancer → servers A, B, C)
// that changes per point, an L4 vs L7 scene, and the active/standby twist. Illustrative only.
const Y = "#ffd23f", G = "#3ee08a", BLUE = "#4f9dff", PINK = "#ff6b8b", PURPLE = "#a78bfa", RED = "#ff5a5f", INK = "#eef2f6", MUTED = "#8a97a6";
const SX = [220, 540, 860], SY = 1130, UY = 770, LY = 930, RY = 1320;
const S_COL = [BLUE, G, PURPLE];

/** The interview checklist strip: pills pop in on "5 points", glow while discussed, tick once done. */
function Checklist({ c, t, ends }: { c: LbCues; t: number; ends: number }) {
  if (t < c["hook.2"] || t > ends + .3) return null;
  const labels = ["1 · Why", "2 · Algo", "3 · Health", "4 · L4/L7", "5 · State", "★ Backup"];
  const recap = t >= c.rule;
  return <g opacity={1 - clamp((t - ends) / .3)}>
    {POINTS.map((id, k) => {
      const x = 190 + k * 140, next = k + 1 < POINTS.length ? c[POINTS[k + 1]] : c.rule;
      const active = !recap && t >= c[id] && t < next, done = t >= next;
      const pulse = recap ? clamp(1 - Math.abs(t - (c.rule + .3 + k * .45)) / .3) : 0;
      const color = active || pulse > 0 ? Y : done ? G : MUTED;
      return <g key={id} style={pop(t, c["hook.2"] + .15 + k * .08)}>
        {(active || pulse > 0) && <rect x={x - 70} y={606} width={140} height={68} rx={34} fill={Y} opacity={.22 + .2 * pulse} />}
        <rect x={x - 64} y={612} width={128} height={56} rx={28} fill="#141c25" stroke={color} strokeWidth={active ? 4 : 2.5} />
        <text x={x} y={648} textAnchor="middle" className="ub-svgtxt" fontSize={20} fill={done || active ? INK : MUTED}>{labels[k]}</text>
        {done && <g style={pop(t, next)}><circle cx={x + 56} cy={614} r={15} fill={G} /><text x={x + 56} y={621} textAnchor="middle" className="ub-svgtxt" fontSize={18} fill="#0b1016">✓</text></g>}
      </g>;
    })}
  </g>;
}

/** Hook: the interviewer's question and the basic answer that gets a red cross. */
function HookScene({ c, t }: { c: LbCues; t: number }) {
  const o = vis(t, -1, c.why, .35);
  if (o <= 0) return null;
  const ans = out((t - c["hook.1"] - .1) / .4), stamp = clamp((t - c["hook.1"] - 1.2) / .2);
  return <g opacity={o}>
    <g style={pop(t, .5)}>
      <rect x={120} y={760} width={700} height={150} rx={36} fill="#141c25" stroke={BLUE} strokeWidth={3.5} />
      <text x={160} y={815} className="ub-svgtxt" fontSize={26} fill={BLUE}>👔 Interviewer</text>
      <text x={160} y={870} className="ub-svgtxt" fontSize={36} fill={INK}>Load balancer explain karo.</text>
    </g>
    {ans > 0 && <g opacity={ans} transform={`translate(${(1 - ans) * 60} 0)`}>
      <rect x={260} y={960} width={700} height={150} rx={36} fill="#141c25" stroke={stamp > 0 ? RED : MUTED} strokeWidth={3.5} />
      <text x={300} y={1015} className="ub-svgtxt" fontSize={26} fill={MUTED}>🙋 You</text>
      <text x={300} y={1070} className="ub-svgtxt" fontSize={36} fill={INK}>"It distributes traffic."</text>
    </g>}
    {stamp > 0 && <g transform={`translate(880 970) rotate(-12) scale(${1.4 - .4 * stamp})`} opacity={stamp}>
      <circle r={58} fill={RED} /><text y={22} textAnchor="middle" className="ub-svgtxt" fontSize={64} fill="#fff">✗</text>
    </g>}
    <Chip x={610} y={1180} size={24} text="too basic" color={RED} opacity={vis(t, c["hook.1"] + 1.5, c.why)} />
    <Chip x={540} y={1300} size={30} text="5 points mein answer do 👇" color={Y} opacity={vis(t, c["hook.2"] + .3, c.why)} />
  </g>;
}

interface Route { to: number; color: string; label?: string }

/** Request dots: users → load balancer (at lbX) → server picked by `route(seq)`. */
function Flow({ t, start, lbX, route, n = 4, rate = 1.1 }: { t: number; start: number; lbX: number; route: (seq: number) => Route | null; n?: number; rate?: number }) {
  return <g>{Array.from({ length: n }, (_, k) => {
    const u = (t - start) * rate + k / n;
    if (u < 0) return null;
    const seq = Math.floor(u) * n + k, p = u % 1, r = route(seq);
    if (!r) return null;
    const sx = SX[r.to];
    let x: number, y: number;
    if (p < .42) { const q = inOut(p / .42); x = lerp(540, lbX, q); y = lerp(UY + 42, LY - 42, q); }
    else if (p < .55) { x = lbX; y = LY; }
    else { const q = inOut((p - .55) / .45); x = lerp(lbX, sx, q); y = lerp(LY + 42, SY - 42, q); }
    const fade = clamp(p / .08) * clamp((1 - p) / .08);
    return <g key={k} opacity={fade}>{r.label ? <Token x={x} y={y} text={r.label} color={r.color} /> : <circle cx={x} cy={y} r={11} fill={r.color} />}</g>;
  })}</g>;
}

function Diagram({ c, t, mode }: { c: LbCues; t: number; mode: "build" | "recap" }) {
  const recap = mode === "recap";
  const single = !recap && t < c["why.1"];
  const split = recap ? 1 : clamp((t - c["twist.1"] - .3) / .6);
  const lbX = lerp(540, 360, inOut(split));
  const twist = !recap && t >= c.twist;
  const lbDown = twist && t < c["twist.1"] + .3;
  const fail = twist ? clamp((t - c["twist.2"] - .3) / .3) : 0;
  const hold = twist ? inOut(clamp((t - c["twist.2"] - .6) / .6)) : 0;
  const ipX = lerp(lbX, 720, hold);
  const holder = hold > .5 ? 720 : lbX;
  const bDown = !recap && t >= c["health.2"] + .3 && t < c.layer;
  const redis = recap ? 1 : t >= c.better && t < c.twist ? out((t - c.better - .1) / .4) * (1 - clamp((t - c.twist) / .3)) : 0;
  const e = (a: number) => recap ? 1 : out((t - a) / .4);
  const lbS = recap ? 1 : out((t - c["why.1"] - .1) / .4);
  const lb: Node = { x: lbX, y: LY, w: lerp(290, 230, split), label: split > .5 ? "Active LB" : "Load balancer", icon: "⚖️", color: lbDown || fail > .5 ? RED : Y };
  const standby: Node = { x: 720, y: LY, w: 230, label: "Standby LB", icon: "⚖️", color: hold > .5 ? G : MUTED };
  const sbS = recap ? 1 : twist ? out((t - c["twist.1"] - .7) / .35) : 0;
  const servers: Node[] = SX.map((x, k) => ({ x, y: SY, w: 200, label: single && k === 1 ? "Server" : `Server ${"ABC"[k]}`, icon: "🖥️", color: k === 1 && bDown ? RED : S_COL[k] }));
  const srvS = (k: number) => recap ? 1 : k === 1 ? out((t - c.why - .2) / .4) : out((t - c["why.1"] - .5 - k * .1) / .35);

  // which requests flow, and where
  let route: ((seq: number) => Route | null) | null = null, start = 0;
  if (recap) { route = (s) => ({ to: s % 3, color: S_COL[s % 3] }); start = c.rule; }
  else if (t < c["why.1"] + .8) route = null;
  else if (t < c["algo.1"]) { route = (s) => ({ to: s % 3, color: Y }); start = c["why.1"] + .8; }
  else if (t < c["algo.2"]) { route = (s) => ({ to: s % 3, color: S_COL[s % 3] }); start = c["algo.1"]; }
  else if (t < c["algo.3"]) { route = () => ({ to: 1, color: G }); start = c["algo.2"]; }
  else if (t < c.health) { const map = [2, 0, 1], col = [PINK, BLUE, G]; route = (s) => ({ to: map[s % 3], color: col[s % 3] }); start = c["algo.3"]; }
  else if (t < c["health.2"] + .3) route = null;
  else if (t < c.layer) { route = (s) => ({ to: s % 2 ? 2 : 0, color: Y }); start = c["health.2"] + .3; }
  else if (t < c["session.1"]) { route = (s) => ({ to: s % 3, color: Y }); start = c.session + .2; }
  else if (t < c["session.2"]) route = null;
  else if (t < c.better) { route = (s) => s % 2 ? null : { to: 0, color: PINK, label: "🔑 user42" }; start = c["session.2"]; }
  else if (t < c.twist) { route = (s) => s % 3 === 0 ? { to: (s / 3) % 3, color: PINK, label: "🔑 user42" } : { to: s % 3, color: Y }; start = c.better + .5; }
  else if (t >= c["twist.2"] + 1.2) { route = (s) => ({ to: s % 3, color: G }); start = c["twist.2"] + 1.2; }

  // session story: user42 logs in on A, the next request lands on B
  const tok = (at: number, to: number) => {
    const p = clamp((t - at) / 1.1);
    if (p <= 0 || p >= 1) return null;
    const [x, y] = p < .5 ? [lerp(540, lbX, inOut(p * 2)), lerp(UY + 42, LY - 42, inOut(p * 2))] : [lerp(lbX, SX[to], inOut(p * 2 - 1)), lerp(LY + 42, SY - 42, inOut(p * 2 - 1))];
    return <Token x={x} y={y} text="🔑 user42" color={PINK} />;
  };
  const story = !recap && t >= c["session.1"] && t < c["session.2"];
  const pingOn = !recap && t >= c["health.0"] + .3 && t < c.layer;

  return <g>
    <Box n={{ x: 540, y: UY, w: 220, label: "Users", icon: "👥", color: INK }} s={recap ? 1 : out((t - c.why - .05) / .35)} dim={1} />
    <Chip x={830} y={UY} size={22} text="🌐 one address" color={Y} opacity={recap ? 0 : vis(t, c["why.2"] + .2, c.layer)} />
    {single && <Edge d={`M 540 ${UY + 42} V ${SY - 46}`} s={e(c.why + .4)} color={RED} />}
    {!single && <Edge d={`M 540 ${UY + 42} C 540 ${UY + 90}, ${holder} ${LY - 90}, ${holder} ${LY - 46}`} s={e(c["why.1"] + .2)} color={Y} />}
    {!single && SX.map((x, k) => <Edge key={k} d={`M ${holder} ${LY + 42} C ${holder} ${LY + 100}, ${x} ${SY - 110}, ${x} ${SY - 46}`}
      s={e(c["why.1"] + .5 + k * .1)} dim={k === 1 && bDown ? .25 : 1} color="#5d6b7a" />)}
    {redis > 0 && SX.map((x, k) => <path key={k} d={`M ${x} ${SY + 42} C ${x} ${SY + 110}, 540 ${RY - 110}, 540 ${RY - 40}`} fill="none" stroke={PURPLE} strokeWidth={3.5} strokeDasharray="10 9" opacity={redis} />)}

    {/* drawn under the boxes so dots never cover a label */}
    {route && <Flow t={t} start={start} lbX={holder} route={route} />}
    {lbS > 0 && <g transform={lbDown ? `translate(${Math.sin(t * 38) * 5} 0)` : undefined}><Box n={lb} s={lbS} dim={fail > .5 ? .55 : 1} glow={lbDown || fail > .5 ? 1 : 0} /></g>}
    {sbS > 0 && <Box n={standby} s={sbS} dim={hold > .5 || recap ? 1 : .7} glow={hold > .5 && !recap ? 1 : 0} />}
    {servers.map((n, k) => <Box key={k} n={n} s={srvS(k)} dim={k === 1 && bDown ? .45 : 1} />)}
    {redis > 0 && <Box n={{ x: 540, y: RY, w: 200, label: "Redis", icon: "", color: PURPLE, kind: "cache" }} s={redis} dim={1} />}
    {(sbS > 0) && <Chip x={ipX} y={850} size={20} text="IP 10.0.0.1" color={Y} />}

    {story && tok(c["session.1"] + .2, 0)}
    {story && tok(c["session.1"] + 1.6, 1)}

    {pingOn && SX.map((x, k) => {
      const p = ((t - c["health.0"] - .3) * .9 + k * .2) % 1, back = p > .5, q = inOut(back ? (1 - p) * 2 : p * 2);
      if (k === 1 && t >= c["health.2"]) return null;
      return <text key={k} x={lerp(540, x, q)} y={lerp(LY + 50, SY - 50, q) + 10} textAnchor="middle" fontSize={30} opacity={.9}>{back ? "✓" : "❤"}</text>;
    })}

    {!recap && <>
      {/* point 1: one server overloaded */}
      {single && Array.from({ length: 8 }, (_, k) => {
        const p = ((t - c.why - .5) * 1.8 + k / 8) % 1;
        return t > c.why + .5 && <circle key={k} cx={540 + Math.sin(k * 2.1) * 12} cy={lerp(UY + 46, SY - 46, p)} r={10} fill={RED} opacity={clamp(p / .1) * clamp((1 - p) / .1)} />;
      })}
      {single && t > c.why + .5 && <g>
        <rect x={440} y={SY + 58} width={200} height={20} rx={10} fill="#141c25" stroke="#3a4654" strokeWidth={2} />
        <rect x={442} y={SY + 60} width={196 * clamp((t - c.why - .6) / 1.2)} height={16} rx={8} fill={RED} />
      </g>}
      <Chip x={540} y={SY + 120} size={22} text="CPU full 🔥 · app slow ⏳" color={RED} opacity={vis(t, c.why + 1.4, c["why.1"] + .2)} />
      {/* point 2: algorithms */}
      <Chip x={540} y={1280} size={22} text="1 → A · 2 → B · 3 → C" color={Y} opacity={vis(t, c["algo.1"] + .3, c["algo.2"])} />
      {t >= c["algo.2"] && t < c["algo.3"] && [3, 1, 2].map((n, k) => <Chip key={k} x={SX[k]} y={SY + 76} size={20} text={"●".repeat(n)} color={k === 1 ? G : MUTED} opacity={clamp((t - c["algo.2"] - .1) / .3)} />)}
      <Chip x={540} y={1280} size={22} text="least busy → B" color={G} opacity={vis(t, c["algo.2"] + .5, c["algo.3"])} />
      <Chip x={540} y={1280} size={22} text="hash(user) → same server" color={PINK} opacity={vis(t, c["algo.3"] + .4, c.health)} />
      {/* point 3: health checks */}
      {pingOn && SX.map((x, k) => <Chip key={k} x={x} y={SY + 76} size={20} text={k === 1 && bDown ? "✗ down" : "✓ healthy"} color={k === 1 && bDown ? RED : G} opacity={clamp((t - c["health.1"]) / .3)} />)}
      <Chip x={540} y={1280} size={22} text="B ✗ · traffic → A, C" color={RED} opacity={vis(t, c["health.2"] + .8, c.layer)} />
      {/* point 5: sessions */}
      <Chip x={SX[0]} y={SY + 76} size={20} text="session ✓" color={G} opacity={vis(t, c["session.1"] + 1.2, c.better)} />
      <Chip x={SX[1]} y={SY + 76} size={20} text="logged out ✗" color={RED} opacity={vis(t, c["session.1"] + 2.7, c["session.2"] + .3)} />
      <Chip x={lbX + 250} y={LY} size={22} text="sticky → A" color={PINK} opacity={vis(t, c["session.2"] + .4, c.better)} />
      <Chip x={850} y={RY} size={20} text="session:user42" color={PURPLE} opacity={vis(t, c.better + .6, c.twist)} />
      <Chip x={540} y={1410} size={22} text="servers stateless ✓" color={G} opacity={vis(t, c.better + 1.2, c.twist)} />
      {/* twist */}
      <Chip x={840} y={LY} size={22} text="✗ LB down?" color={RED} opacity={vis(t, c.twist + .4, c["twist.1"] + .3)} />
      <Chip x={540} y={1280} size={22} text="sab requests ruk gayi ✗" color={RED} opacity={vis(t, c.twist + 1, c["twist.1"] + .3)} />
      <Chip x={540} y={1280} size={22} text="active ⇄ standby" color={Y} opacity={vis(t, c["twist.1"] + 1, c["twist.2"] + .3)} />
      {fail > 0 && <g opacity={fail * (1 - clamp((t - c.rule + .3) / .3))}><circle cx={lbX} cy={LY - 58} r={22} fill={RED} /><text x={lbX} y={LY - 49} textAnchor="middle" className="ub-svgtxt" fontSize={26} fill="#fff">✗</text></g>}
      <Chip x={540} y={1280} size={22} text="standby took the IP ✓" color={G} opacity={vis(t, c["twist.2"] + 1.3, c.rule)} />
    </>}
    {recap && <Chip x={540} y={1410} size={22} text="state → Redis · LB → active + standby" color={G} opacity={clamp((t - c["rule.1"]) / .3)} />}
  </g>;
}

/** Point 4: L4 reads only IP and port; L7 opens the request and routes by path. */
function LayerScene({ c, t }: { c: LbCues; t: number }) {
  const o = vis(t, c.layer, c.session, .3);
  if (o <= 0) return null;
  const l7 = t >= c["layer.2"], open = clamp((t - c["layer.2"] - .2) / .4), route = t >= c["layer.3"];
  const lb: Node = { x: 540, y: 1060, w: 220, label: l7 ? "L7 LB" : "L4 LB", icon: "⚖️", color: l7 ? BLUE : Y };
  const g1: Node = { x: 290, y: 1280, w: 250, label: "API servers", icon: "🖥️", color: PINK };
  const g2: Node = { x: 790, y: 1280, w: 270, label: "Image servers", icon: "🖼️", color: G };
  const one: Node = { x: 540, y: 1280, w: 220, label: "Servers", icon: "🖥️", color: INK };
  const fly = (at: number, x: number, text: string, color: string) => {
    const p = clamp(((t - at) * .8) % 1.4);
    return t > at && p < 1 && <Token x={lerp(540, x, inOut(p))} y={lerp(1110, 1230, inOut(p))} text={text} color={color} />;
  };
  return <g opacity={o}>
    <g style={pop(t, c.layer + .2)}>
      <rect x={190} y={710} width={700} height={250} rx={28} fill="#141c25" stroke="#3a4654" strokeWidth={3} />
      <text x={230} y={760} className="ub-svgtxt" fontSize={26} fill={MUTED}>📦 Request</text>
      <rect x={220} y={782} width={640} height={56} rx={14} fill={Y} opacity={t >= c["layer.1"] ? .22 : .08} />
      <text x={250} y={820} className="ub-svgtxt ub-mono" fontSize={28} fill={INK}>IP 10.0.0.7 : port 443</text>
      {[0, 1].map((k) => <g key={k}>
        <rect x={220} y={852 + k * 50} width={640} height={42} rx={12} fill={l7 ? BLUE : "#2a3644"} opacity={l7 ? .22 * open : .9} />
        <text x={250} y={882 + k * 50} className="ub-svgtxt ub-mono" fontSize={24} fill={INK} opacity={open}>{k ? "Headers · Cookie" : "GET /api/orders"}</text>
        {!l7 && <text x={540} y={882 + k * 50} textAnchor="middle" fontSize={22} fill={MUTED} opacity={clamp((t - c["layer.1"]) / .3)}>🔒 not read</text>}
      </g>)}
    </g>
    <Edge d="M 540 960 V 1012" s={out((t - c.layer - .5) / .3)} color={l7 ? BLUE : Y} />
    <Box n={lb} s={out((t - c.layer - .4) / .35)} dim={1} glow={1} />
    {!route && <><Edge d="M 540 1102 V 1232" s={out((t - c.layer - .7) / .3)} /><Box n={one} s={out((t - c.layer - .8) / .35)} dim={1} /></>}
    <Chip x={830} y={1060} size={24} text="⚡ fast" color={Y} opacity={vis(t, c["layer.1"] + .8, c["layer.2"])} />
    <Chip x={830} y={1060} size={22} text="reads URL" color={BLUE} opacity={vis(t, c["layer.2"] + .8, c["layer.3"])} />
    {route && <>
      <Edge d="M 480 1100 C 420 1160, 290 1180, 290 1232" s={out((t - c["layer.3"]) / .4)} color={PINK} />
      <Edge d="M 600 1100 C 660 1160, 790 1180, 790 1232" s={out((t - c["layer.3"] - .1) / .4)} color={G} />
      <Box n={g1} s={out((t - c["layer.3"] - .1) / .35)} dim={1} />
      <Box n={g2} s={out((t - c["layer.3"] - .2) / .35)} dim={1} />
      {fly(c["layer.3"] + .4, 290, "/api", PINK)}
      {fly(c["layer.3"] + 1.1, 790, "/images", G)}
    </>}
  </g>;
}

export function LoadBalancerFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const c = useMemo(() => lbCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const ends = c["rule.2"] - .05;
  const scene = lbScene(c, t).name;
  const flash = [c.why, c.algo, c.health, c.layer, c.session, c.twist, c.rule].reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const buildO = Math.max(vis(t, c.why, c.layer, .3), vis(t, c.session, c.rule, .3));
  const recapO = clamp((t - c.rule) / .35);
  const line = (at: number, until: number, children: ReactNode, className = "") => <Shot t={t} at={at} until={until} className={className}>{children}</Shot>;

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark ub bk">
    <svg className="ub-svg" viewBox="0 0 1080 1920" role="img"
      aria-label="2D motion graphic: a structured interview answer on how a load balancer works. An interviewer asks to explain a load balancer and the basic answer gets a red cross; a five-point checklist appears. One overloaded server becomes three servers behind a load balancer with one address; requests go round robin, to the least busy server, and by user hash; health checks find server B down and traffic moves to A and C; an L4 load balancer reads only IP and port while an L7 one reads the path and routes API and image requests to separate groups; a user's session is lost when the next request lands on another server, fixed with sticky sessions or a session in Redis; finally the load balancer itself fails and a standby takes over the same IP.">
      <defs>
        <marker id="bk-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8a97a6" /></marker>
      </defs>
      <HookScene c={c} t={t} />
      {buildO > 0 && <g opacity={buildO}><Diagram c={c} t={t} mode="build" /></g>}
      <LayerScene c={c} t={t} />
      {recapO > 0 && t < ends + .4 && <g opacity={recapO * (1 - clamp((t - ends) / .4))}><Diagram c={c} t={t} mode="recap" /></g>}
      <Checklist c={c} t={t} ends={ends} />
    </svg>
    <div className="motion-vignette" />

    {/* 1 · hook */}
    <NewsHook t={t} at={-.4} until={c["hook.1"] - .05} title="Load Balancer" emoji="⚖️" kicker="HOW IT WORKS · INTERVIEW" y={300} />
    {line(c["hook.1"] + .05, c["hook.2"] - .05, <><small>"DISTRIBUTES TRAFFIC"?</small><strong>Not <em>enough</em> ✗</strong></>)}
    {line(c["hook.2"] + .05, c.why - .05, <><small>INTERVIEW ANSWER</small><strong><em>5</em> points 👇</strong></>)}

    {/* 2 · why */}
    {line(c.why + .05, c["why.1"] - .05, <><small>POINT 1 · WHY</small><strong>Ek server <em>full</em> 🔥</strong></>)}
    {line(c["why.1"] + .05, c["why.2"] - .05, <><small>FIX</small><strong>Servers + <em>LB</em></strong></>)}
    {line(c["why.2"] + .05, c.algo - .05, <><small>USER KO</small><strong>Sirf <em>ek address</em></strong></>)}

    {/* 3 · algorithms */}
    {line(c.algo + .05, c["algo.1"] - .05, <><small>POINT 2 · ALGORITHM</small><strong>Kis <em>server</em> pe?</strong></>)}
    {line(c["algo.1"] + .05, c["algo.2"] - .05, <><small>ROUND ROBIN</small><strong>A → B → <em>C</em></strong></>)}
    {line(c["algo.2"] + .05, c["algo.3"] - .05, <><small>LEAST CONNECTIONS</small><strong>Sabse <em>kam kaam</em></strong></>)}
    {line(c["algo.3"] + .05, c.health - .05, <><small>HASHING</small><strong>Same user, <em>same server</em></strong></>, "oc-flow")}

    {/* 4 · health */}
    {line(c.health + .05, c["health.1"] - .05, <><small>POINT 3</small><strong><em>Health</em> checks</strong></>)}
    {line(c["health.1"] + .05, c["health.2"] - .05, <><small>HAR KUCH SECONDS</small><strong>Server <em>alive</em>?</strong></>)}
    {line(c["health.2"] + .05, c.layer - .05, <><small>SERVER B DOWN</small><strong>Traffic → <em>A, C</em></strong></>)}

    {/* 5 · L4 vs L7 */}
    {line(c.layer + .05, c["layer.1"] - .05, <><small>YE TEEN SAB BOLTE HAIN</small><strong>Point 4: <em>L4 vs L7</em></strong></>)}
    {line(c["layer.1"] + .05, c["layer.2"] - .05, <><small>L4</small><strong>Sirf <em>IP + port</em> ⚡</strong></>)}
    {line(c["layer.2"] + .05, c["layer.3"] - .05, <><small>L7</small><strong>Request <em>padhta</em> hai</strong></>)}
    {line(c["layer.3"] + .05, c.session - .05, <><small>L7 ROUTING</small><strong><em>Path</em> se route</strong></>)}

    {/* 6 · sessions */}
    {line(c.session + .05, c["session.1"] - .05, <><small>POINT 5</small><strong><em>Sessions</em></strong></>)}
    {line(c["session.1"] + .05, c["session.2"] - .05, <><small>REQUEST B PE GAYI</small><strong>User <em>logout</em> ✗</strong></>)}
    {line(c["session.2"] + .05, c.better - .05, <><small>FIX</small><strong><em>Sticky</em> sessions</strong></>)}
    {line(c.better + .05, c.twist - .05, <><small>BETTER</small><strong><em>Stateless</em> servers</strong></>)}

    {/* 7 · twist */}
    {line(c.twist + .05, c["twist.1"] - .05, <><small>INTERVIEWER KA TWIST</small><strong>LB hi <em>down</em>?</strong></>)}
    {line(c["twist.1"] + .05, c["twist.2"] - .05, <><small>SINGLE POINT OF FAILURE</small><strong>Active + <em>standby</em></strong></>, "oc-flow")}
    {line(c["twist.2"] + .05, c.rule - .05, <><small>FAILOVER</small><strong>Standby, <em>same IP</em></strong></>)}

    {/* 8 · recap */}
    {line(c.rule + .05, ends - .05, <><small>RECAP</small><strong><em>5 points</em> + backup</strong></>)}

    <EndCard t={t} at={ends} follow={c.sub} kicker="COMMENT KARO" question={<>Agla <em>topic</em> kaunsa?</>} ask="💬 Comment karo" footer="SYSTEM DESIGN · SUDOENGINEER" platform="youtube" />

    {t < ends && t > c.why && <div className="ub-src">INTERVIEW ANSWER</div>}
    {scene !== "hook" && t < ends && <div className="ub-note">SIMPLIFIED · ILLUSTRATIVE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
