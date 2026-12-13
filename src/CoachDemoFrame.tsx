import { useMemo, type ReactNode } from "react";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { Puppet, type PoseName } from "./motion/Puppet";
import { icKeyTimes } from "./coachModel";
import mouthData from "./data/interview-coach-mouth.json";
import { Big, Kicker, NEON, Pill, Pop, Stamp, fade } from "./AvatarDemoFrame";
import "./emailNotes.css";
import "./avatarDemo.css";
import "./skillsDemo.css";

// Interview Coach Short (slug interview-coach): the locked avatar at the bottom, one idea at a time on top.
// The Claude chat (plan cards, topic ticks, in-chat diagrams, mock) is a recreation tagged DEMO; the question in the
// mock/real split is redacted on purpose. Skill scenes mirror the real interview-coach repo (intake, roadmap, cache-miss
// visual, scorecard, dashboard); scorecard values are the README demo values, never spoken.
const INK = "#111", SOFT = "#77797e", RED = "#e23b2e", GREEN = "#2a9d4b", BLUE = "#3b6fe0";
const ORANGE = "#d97757", CREAM = "#faf9f5", LINE = "#e3dfd3", TXT = "#1f1e1d", MUTED = "#6f6b62";
const NAVY = "#0b1020", PANEL = "#121a2e", NODE = "#172140", VINK = "#e8edf7", VMUT = "#8b97b3", VAC = "#7c9cff";
const W = { x: 70, y: 232, w: 940, h: 748 };

const typed = (s: string, u: number) => s.slice(0, Math.round(s.length * clamp(u)));
const ease = (u: number) => u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;

function Spark({ x, y, r = 22, c = ORANGE, spin = 0 }: { x: number; y: number; r?: number; c?: string; spin?: number }) {
  const rays = [1, .72, .92, .66, 1, .78, .9, .64, .98, .74, .88, .7];
  return <g transform={`translate(${x} ${y}) rotate(${spin})`} stroke={c} strokeWidth={r * .26} strokeLinecap="round">
    {rays.map((l, i) => { const a = i / rays.length * Math.PI * 2; return <line key={i} x1={Math.cos(a) * r * .18} y1={Math.sin(a) * r * .18} x2={Math.cos(a) * r * l} y2={Math.sin(a) * r * l} />; })}
  </g>;
}
const Shadowed = ({ children }: { children: ReactNode }) => <g filter="url(#ic-shadow)">{children}</g>;
function Win({ x = W.x, y = W.y, w = W.w, h = W.h, title, dark = false, children, tag }: { x?: number; y?: number; w?: number; h?: number; title?: ReactNode; dark?: boolean; children?: ReactNode; tag?: string }) {
  return <g>
    <Shadowed><rect x={x} y={y} width={w} height={h} rx={26} fill={dark ? "#1b1a18" : CREAM} stroke={dark ? "#33312d" : LINE} strokeWidth={3} /></Shadowed>
    <path d={`M ${x} ${y + 26} Q ${x} ${y} ${x + 26} ${y} L ${x + w - 26} ${y} Q ${x + w} ${y} ${x + w} ${y + 26} L ${x + w} ${y + 58} L ${x} ${y + 58} Z`} fill={dark ? "#262421" : "#efece3"} />
    {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={x + 32 + i * 30} cy={y + 29} r={9} fill={c} />)}
    {title}
    {tag && <g><rect x={x + w - 156} y={y + 13} width={136} height={34} rx={17} fill={dark ? "#3a3733" : "#e4e0d4"} />
      <text x={x + w - 88} y={y + 37} textAnchor="middle" className="sd-b" fontSize={19} letterSpacing={2} fill={dark ? "#bdb8ad" : MUTED}>{tag}</text></g>}
    {children}
  </g>;
}
const claudeTitle = (label = "Claude", dark = false) => <g><Spark x={W.x + 150} y={W.y + 29} r={13} /><text x={W.x + 172} y={W.y + 39} className="sd-b" fontSize={26} fill={dark ? "#d8d3c8" : TXT}>{label}</text></g>;
function Check({ x, y, r = 20, c = GREEN }: { x: number; y: number; r?: number; c?: string }) {
  return <g><circle cx={x} cy={y} r={r} fill={c} /><path d={`M ${x - r * .45} ${y} L ${x - r * .1} ${y + r * .35} L ${x + r * .5} ${y - r * .35}`} stroke="#fff" strokeWidth={r * .26} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>;
}
/** A user chat bubble (right aligned, dark) with typed text. */
function UserMsg({ y, text, u, w = 560 }: { y: number; text: string; u: number; w?: number }) {
  if (u <= 0) return null;
  const x = W.x + W.w - 40 - w;
  return <g opacity={clamp(u * 4)}>
    <rect x={x} y={y} width={w} height={76} rx={26} fill="#2b2a27" />
    <text x={x + 28} y={y + 49} className="sd-ui" fontSize={30} fill="#f4f1ea">{typed(text, u)}</text>
  </g>;
}

// ---------- mini box-and-arrow diagrams (same look as the skill's viz engine) ----------
type DN = { id: string; x: number; y: number; w: number; h: number; label: string; c: string; tag?: string };
const VC = { client: "#60a5fa", lb: "#a78bfa", svc: VAC, db: "#3ddc97", cache: "#ffd166" };
function seg(a: DN, b: DN) {
  const dx0 = b.x - a.x, dy0 = b.y - a.y, len = Math.hypot(dx0, dy0) || 1, dx = dx0 / len, dy = dy0 / len;
  const cut = (n: DN, sx: number, sy: number) => { const t = Math.min(sx ? (n.w / 2 + 4) / Math.abs(sx) : Infinity, sy ? (n.h / 2 + 4) / Math.abs(sy) : Infinity); return [n.x + sx * t, n.y + sy * t]; };
  const [x1, y1] = cut(a, dx, dy), [x2, y2] = cut(b, -dx, -dy);
  return { x1, y1, x2, y2 };
}
/** Draws nodes + edges in local coordinates; `flows` play in order over u ∈ [0,1]; `badges` sit on node corners. */
function Diagram({ nodes, edges, flows = [], u = -1, badges = {}, lab = 1 }: { nodes: DN[]; edges: [string, string][]; flows?: [string, string, string?][]; u?: number; badges?: Record<string, [string, string]>; lab?: number }) {
  const by = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const n = flows.length, i = u < 0 ? -1 : Math.min(n - 1, Math.floor(u * n)), lu = u < 0 ? 0 : u * n - i;
  const hot = i >= 0 ? flows[i] : null;
  return <g>
    {edges.map(([a, b]) => { const s = seg(by[a], by[b]); const h = hot && ((hot[0] === a && hot[1] === b) || (hot[0] === b && hot[1] === a));
      return <line key={a + b} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={h ? VAC : "#56627f"} strokeWidth={h ? 4 * lab : 3 * lab} markerEnd={h ? "url(#ic-arrow-hot)" : "url(#ic-arrow)"} />; })}
    {nodes.map((d) => <g key={d.id}>
      <rect x={d.x - d.w / 2} y={d.y - d.h / 2} width={d.w} height={d.h} rx={10 * lab} fill={NODE} stroke={d.c} strokeWidth={3 * lab} />
      {d.tag && <text x={d.x} y={d.y - d.h / 2 + 15 * lab} textAnchor="middle" className="sd-b" fontSize={10 * lab} letterSpacing={1.5} fill={d.c}>{d.tag}</text>}
      <text x={d.x} y={d.y + (d.tag ? 11 : 6) * lab} textAnchor="middle" className="sd-b" fontSize={16 * lab} fill={VINK}>{d.label}</text>
    </g>)}
    {Object.entries(badges).map(([id, [text, c]]) => { const d = by[id]; const bw = (text.length * 8.6 + 20) * lab;
      return <g key={id}><rect x={d.x + d.w / 2 - bw + 10 * lab} y={d.y - d.h / 2 - 15 * lab} width={bw} height={26 * lab} rx={13 * lab} fill={c} />
        <text x={d.x + d.w / 2 - bw / 2 + 10 * lab} y={d.y - d.h / 2 + 3.5 * lab} textAnchor="middle" className="sd-b" fontSize={14 * lab} fill={NAVY}>{text}</text></g>; })}
    {hot && (() => { const s = seg(by[hot[0]], by[hot[1]]), e = ease(clamp(lu)), x = s.x1 + (s.x2 - s.x1) * e, y = s.y1 + (s.y2 - s.y1) * e;
      return <g opacity={lu > .92 ? (1 - lu) / .08 : 1}><circle cx={x} cy={y} r={9 * lab} fill={VAC} stroke={PANEL} strokeWidth={3} />
        {hot[2] && <text x={x} y={y - 16 * lab} textAnchor="middle" className="sd-b" fontSize={14 * lab} fill={VINK}>{hot[2]}</text>}</g>; })()}
  </g>;
}
const LB: [DN[], [string, string][], [string, string, string?][]] = [[
  { id: "u", x: 60, y: 110, w: 96, h: 46, label: "Users", c: VC.client }, { id: "lb", x: 200, y: 110, w: 92, h: 46, label: "LB", c: VC.lb },
  { id: "a", x: 340, y: 42, w: 96, h: 40, label: "Server 1", c: VC.svc }, { id: "b", x: 340, y: 110, w: 96, h: 40, label: "Server 2", c: VC.svc },
  { id: "c", x: 340, y: 178, w: 96, h: 40, label: "Server 3", c: VC.svc }],
  [["u", "lb"], ["lb", "a"], ["lb", "b"], ["lb", "c"]], [["u", "lb"], ["lb", "a"], ["u", "lb"], ["lb", "b"], ["u", "lb"], ["lb", "c"]]];
const CACHE: [DN[], [string, string][], [string, string, string?][]] = [[
  { id: "u", x: 60, y: 110, w: 92, h: 46, label: "User", c: VC.client }, { id: "app", x: 190, y: 110, w: 92, h: 46, label: "App", c: VC.svc },
  { id: "ca", x: 340, y: 50, w: 100, h: 46, label: "Cache", c: VC.cache }, { id: "db", x: 340, y: 172, w: 100, h: 50, label: "DB", c: VC.db }],
  [["u", "app"], ["app", "ca"], ["app", "db"]], [["u", "app"], ["app", "ca", "miss"], ["app", "db"], ["app", "ca", "fill"]]];
const SHARD: [DN[], [string, string][], [string, string, string?][]] = [[
  { id: "app", x: 60, y: 110, w: 92, h: 46, label: "App", c: VC.svc }, { id: "r", x: 200, y: 110, w: 100, h: 46, label: "Router", c: VC.lb },
  { id: "a", x: 345, y: 42, w: 96, h: 40, label: "Shard A", c: VC.db }, { id: "b", x: 345, y: 110, w: 96, h: 40, label: "Shard B", c: VC.db },
  { id: "c", x: 345, y: 178, w: 96, h: 40, label: "Shard C", c: VC.db }],
  [["app", "r"], ["r", "a"], ["r", "b"], ["r", "c"]], [["app", "r", "user 42"], ["r", "b"], ["app", "r", "user 7"], ["r", "a"]]];

/** The question card shown in the mock/real split: the question itself is redacted. */
function QCard({ x, y, dark }: { x: number; y: number; dark?: boolean }) {
  return <g>
    <rect x={x} y={y} width={360} height={150} rx={22} fill={dark ? "#26262b" : "#fff"} stroke={dark ? "#45454d" : LINE} strokeWidth={3} />
    <text x={x + 26} y={y + 50} className="sd-b" fontSize={26} fill={dark ? "#b9b9c2" : MUTED}>Q. System design</text>
    <text x={x + 26} y={y + 104} className="ad-m" fontSize={40} fill={dark ? "#fff" : TXT}>Design</text>
    <rect x={x + 170} y={y + 74} width={164} height={40} rx={10} fill={dark ? "#6b6b75" : "#c9c6bd"} />
  </g>;
}

export function CoachDemoFrame({ timeline, frame }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const { segs, A, N, live } = useMemo(() => icKeyTimes(timeline), [timeline]);
  const t = frame / timeline.fps;
  const timed = timeline.beats[beatAt(timeline, frame)];
  const env = (mouthData as Record<string, number[]>)[timed.id] ?? [];
  const lf = frame - timed.startFrame;
  const raw = (env[lf] ?? 0) * .6 + (env[lf - 1] ?? 0) * .25 + (env[lf + 1] ?? 0) * .15;
  const mouth = clamp((raw - .12) / .7);

  const at = (key: string) => A[key];
  const dur = (key: string) => Math.max(.4, N[key] - A[key]);
  const P = (key: string, a = 0, b = 1) => clamp(((t - A[key]) / dur(key) - a) / (b - a));
  const T = (key: string, f: number) => A[key] + dur(key) * f;
  const current = live.reduce((acc, k) => t >= A[k] - .05 ? k : acc, live[0]);
  const idx = (k: string) => live.indexOf(k);
  const O = (from: string, to = from) => {
    const i = idx(current);
    return idx(from) >= 0 && i >= idx(from) && i <= idx(to) ? (idx(from) === 0 ? 1 : fade(t, A[from] - .05, .25)) : 0;
  };
  const is = (k: string) => current === k;
  const past = (k: string) => idx(current) > idx(k);

  const cue = (key: string, dt: number, p: PoseName): [number, PoseName] | null => A[key] === Infinity ? null : [A[key] + dt, p];
  const cues = ([
    [0, "handsUp"], cue("hook.0", 1.6, "pointR"), cue("hook.1", 0, "explain"), cue("hook.1", 1.2, "four"), cue("hook.2", 0, "shrug"),
    cue("plan.0", 0, "explain"), cue("plan.1", 0, "thumb"), cue("plan.2", 0, "one"), cue("plan.3", 0, "pointR"),
    cue("mock.0", 0, "two"), cue("mock.1", 0, "explain"), cue("mock.1", 1.4, "pointR"), cue("mock.2", 0, "handsUp"), cue("mock.3", 0, "shrug"), cue("mock.3", 1.3, "thumb"),
    cue("skill.0", 0, "handsUp"), cue("skill.0", 1.5, "pointR"), cue("skill.1", 0, "three"), cue("skill.2", 0, "explain"),
    cue("teach.0", 0, "one"), cue("teach.0", 1.6, "pointR"), cue("teach.1", 0, "wag"), cue("teach.1", 1.6, "explain"), cue("teach.2", 0, "thumb"),
    cue("cta.0", 0, "explain"), cue("cta.1", 0, "one"), cue("cta.2", 0, "pointR"), cue("cta.3", 0, "wave"),
  ] as ([number, PoseName] | null)[]).filter((c): c is [number, PoseName] => !!c).sort((p, q) => p[0] - q[0]);

  // word-by-word caption: the 3-word group holding the current word
  const seg0 = segs.find((s) => t >= s.start && t < s.end + .25);
  let caption: ReactNode = null;
  if (seg0) {
    const words = seg0.text.split(" "), total = seg0.text.length, p = clamp((t - seg0.start) / Math.max(.3, seg0.end - seg0.start)) * total;
    let acc = 0, cur = 0;
    words.forEach((w, i) => { if (p >= acc) cur = i; acc += w.length + 1; });
    const g = Math.floor(cur / 3) * 3;
    caption = words.slice(g, g + 3).map((w, i) => <span key={g + i} className={g + i === cur ? "on" : g + i < cur ? "past" : ""}>{w}</span>);
  }

  // ---------- split: mock (Claude) vs real interview, same question ----------
  const split = (key: string, kick: string) => {
    const a0 = at(key), hk = key === "hook.0", pin = hk ? a0 - .45 : a0, m = T(key, hk ? .5 : .4), q1 = hk ? .06 : .22, q2 = hk ? .2 : .36;
    return <g>
      <Kicker text={kick} t={t} at={a0} />
      <Pop x={290} y={600} t={t} at={pin + .02}>
        <Shadowed><rect x={80} y={300} width={420} height={600} rx={30} fill={CREAM} stroke={LINE} strokeWidth={3} /></Shadowed>
        <Spark x={128} y={352} r={16} /><text x={154} y={362} className="sd-b" fontSize={30} fill={TXT}>Claude</text>
        <rect x={110} y={392} width={240} height={44} rx={22} fill="#f6e2d8" /><text x={230} y={422} textAnchor="middle" className="sd-b" fontSize={22} fill={ORANGE}>MOCK INTERVIEW</text>
      </Pop>
      <Pop x={790} y={600} t={t} at={pin + .16}>
        <Shadowed><rect x={580} y={300} width={420} height={600} rx={30} fill="#18181c" stroke="#2c2c33" strokeWidth={3} /></Shadowed>
        <circle cx={628} cy={350} r={10} fill={RED} opacity={.6 + .4 * Math.sin(t * 6)} /><text x={648} y={360} className="sd-b" fontSize={30} fill="#fff">Real interview</text>
        <g fill="#3a3a44"><circle cx={790} cy={455} r={36} /><path d="M 730 530 Q 730 485 790 485 Q 850 485 850 530 Z" /></g>
      </Pop>
      {t > T(key, q1) && <g opacity={fade(t, T(key, q1), .2)} transform={`translate(0 ${(1 - out(clamp((t - T(key, q1)) / .3))) * 40})`}><QCard x={110} y={560} /></g>}
      {t > T(key, q2) && <g opacity={fade(t, T(key, q2), .2)} transform={`translate(0 ${(1 - out(clamp((t - T(key, q2)) / .3))) * 40})`}><QCard x={610} y={560} dark /></g>}
      {t > m && <text x={540} y={650} textAnchor="middle" className="ad-m" fontSize={90} fill={GREEN} opacity={fade(t, m, .15)}>=</text>}
      {t > m && <Stamp x={540} y={830} text="SAME QUESTION" t={t} at={m} c={GREEN} size={62} rot={-5} />}
    </g>;
  };

  // ---------- hook ----------
  const hookScene = () => {
    if (is("hook.0")) return split("hook.0", "MOCK Q = REAL Q");
    if (is("hook.1")) {
      const h1 = at("hook.1");
      return <g>
        <Kicker text="HLD ROUND" t={t} at={h1} />
        <Pop x={540} y={560} t={t} at={h1 + .05}>
          <Shadowed><rect x={290} y={330} width={500} height={460} rx={40} fill="#fff" stroke={INK} strokeWidth={6} /></Shadowed>
          <rect x={290} y={330} width={500} height={110} rx={40} fill={RED} /><rect x={290} y={400} width={500} height={40} fill={RED} />
          <text x={540} y={408} textAnchor="middle" className="ad-m" fontSize={52} fill="#fff">INTERVIEW IN</text>
          <text x={540} y={660} textAnchor="middle" className="ad-m" fontSize={230} fill={INK}>{Math.max(4, 9 - Math.floor(out(P("hook.1", .1, .45)) * 5))}</text>
          <text x={540} y={745} textAnchor="middle" className="ad-m" fontSize={56} fill={SOFT}>days</text>
        </Pop>
        <Pill x={540} y={880} text="high-level system design" size={40} t={t} at={T("hook.1", .4)} />
      </g>;
    }
    const h2 = at("hook.2");
    return <g>
      <Kicker text="NO PRACTICE" t={t} at={h2} />
      <Pop x={540} y={560} t={t} at={h2 + .05}>
        <g opacity={.85}>
          <Shadowed><rect x={330} y={330} width={420} height={500} rx={24} fill="#e9e6dc" stroke={SOFT} strokeWidth={5} /></Shadowed>
          <rect x={330} y={330} width={46} height={500} rx={12} fill="#cfcabd" />
          <text x={560} y={430} textAnchor="middle" className="ad-m" fontSize={42} fill={SOFT}>System design</text>
          <text x={560} y={480} textAnchor="middle" className="ad-m" fontSize={42} fill={SOFT}>notes</text>
          {[0, 1, 2, 3].map((i) => <rect key={i} x={410} y={540 + i * 52} width={[290, 240, 270, 200][i]} height={14} rx={7} fill="#d3cec2" />)}
        </g>
        {[[350, 360], [720, 800], [680, 350], [400, 790]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7} fill="#bdb7a8" opacity={.7} />)}
      </Pop>
      {t > T("hook.2", .45) && <Stamp x={540} y={890} text="last opened: long ago" t={t} at={T("hook.2", .45)} c={SOFT} size={44} rot={-4} />}
    </g>;
  };

  // ---------- plan: one short message, a 4-day plan, topics ticked one by one, diagrams in chat ----------
  const DAYS: [string, string][] = [["Day 1", "Round + basics"], ["Day 2", "Core concepts"], ["Day 3", "Practice questions"], ["Day 4", "Mock interview"]];
  const TOPICS = ["Load balancer", "Caching", "Sharding"];
  const planScene = () => {
    const kick = is("plan.0") ? "ROUND + TIME. BAS." : is("plan.1") ? "CLAUDE'S 4-DAY PLAN" : is("plan.2") ? "EK EK KARKE" : "DIAGRAM IN CHAT";
    const cx = W.x + 40, cw = W.w - 80;
    const msgU = is("plan.0") ? P("plan.0", .02, .55) : 1;
    const compact = idx(current) >= idx("plan.2");
    // the 4 plan cards: a 2x2 grid in plan.1, a compact row from plan.2 on
    const card = (i: number) => {
      const st = T("plan.1", .02 + i * .14), u = is("plan.0") ? 0 : is("plan.1") ? out(clamp((t - st) / .3)) : 1;
      if (u <= 0) return null;
      const [d, name] = DAYS[i];
      if (!compact) {
        const x = cx + (i % 2) * (cw / 2 + 10), y = W.y + 300 + Math.floor(i / 2) * 200;
        return <g key={i} opacity={u} transform={`translate(0 ${(1 - u) * 30})`}>
          <rect x={x} y={y} width={cw / 2 - 10} height={180} rx={22} fill="#fff" stroke={LINE} strokeWidth={3} />
          <rect x={x + 22} y={y + 22} width={110} height={40} rx={20} fill={i === 3 ? "#fdecea" : "#e9efff"} />
          <text x={x + 77} y={y + 50} textAnchor="middle" className="sd-b" fontSize={24} fill={i === 3 ? RED : BLUE}>{d}</text>
          <text x={x + 24} y={y + 122} className="ad-m" fontSize={38} fill={TXT}>{name}</text>
        </g>;
      }
      const x = cx + i * (cw / 4), y = W.y + 90, done = i < 2 ? past("plan.3") || (i === 0 && idx(current) >= idx("plan.2")) : i === 2 ? idx(current) >= idx("mock.0") && P("mock.0", 0, 1) > .75 || past("mock.0") : false;
      const active = (i === 1 && (is("plan.2") || is("plan.3"))) || (i === 2 && is("mock.0")) || (i === 3 && idx(current) >= idx("mock.1"));
      return <g key={i}>
        <rect x={x + 4} y={y} width={cw / 4 - 8} height={96} rx={18} fill={active ? "#fff4ee" : "#fff"} stroke={active ? ORANGE : LINE} strokeWidth={active ? 4 : 3} />
        <text x={x + 22} y={y + 38} className="sd-b" fontSize={22} fill={i === 3 ? RED : BLUE}>{d}</text>
        <text x={x + 22} y={y + 74} className="sd-ui" fontSize={22} fill={TXT}>{name.length > 15 ? name.slice(0, 14) + "…" : name}</text>
        {done && <Check x={x + cw / 4 - 34} y={y + 28} r={15} />}
      </g>;
    };
    const showTopics = idx(current) >= idx("plan.2") && idx(current) <= idx("plan.3");
    return <g>
      <Kicker text={kick} t={t} at={at(current)} />
      <Win tag="DEMO" title={claudeTitle()}>
        {!compact && <UserMsg y={W.y + 90} text="HLD round. Interview in 4 days." u={msgU} />}
        {!compact && !is("plan.0") && <g opacity={fade(t, at("plan.1"))}><Spark x={cx + 16} y={W.y + 228} r={15} spin={t * 60} /><text x={cx + 44} y={W.y + 238} className="sd-ui" fontSize={28} fill={MUTED}>Here's your 4-day plan:</text></g>}
        {is("plan.0") && P("plan.0", 0, 1) > .62 && <g opacity={fade(t, T("plan.0", .62))}><Spark x={cx + 16} y={W.y + 228} r={15} spin={t * 90} /><text x={cx + 44} y={W.y + 238} className="sd-ui" fontSize={28} fill={MUTED}>Thinking…</text></g>}
        {DAYS.map((_, i) => card(i))}
        {showTopics && !is("plan.3") && TOPICS.map((tp, i) => {
          const st = T("plan.2", .08 + i * .26), u = out(clamp((t - st) / .25)), tick = t > st + .35;
          if (u <= 0) return null;
          const y = W.y + 230 + i * 120;
          return <g key={tp} opacity={u} transform={`translate(${(1 - u) * 40} 0)`}>
            <rect x={cx} y={y} width={cw} height={96} rx={20} fill={tick ? "#eef8f1" : "#fff"} stroke={tick ? GREEN : LINE} strokeWidth={3} />
            <text x={cx + 30} y={y + 61} className="ad-m" fontSize={40} fill={TXT}>{tp}</text>
            {tick ? <Check x={cx + cw - 50} y={y + 48} r={24} /> : <circle cx={cx + cw - 50} cy={y + 48} r={22} fill="none" stroke={LINE} strokeWidth={4} />}
          </g>;
        })}
        {is("plan.3") && [LB, CACHE, SHARD].map(([nodes, edges, flows], i) => {
          const st = T("plan.3", .02 + i * .2), u = out(clamp((t - st) / .3));
          if (u <= 0) return null;
          const y = W.y + 215 + i * 172, s = .72;
          return <g key={i} opacity={u} transform={`translate(${(1 - u) * 40} 0)`}>
            <Spark x={cx + 16} y={y + 30} r={13} />
            <rect x={cx + 44} y={y} width={cw - 44} height={160} rx={18} fill={NAVY} />
            <text x={cx + 70} y={y + 50} className="sd-b" fontSize={30} fill={VINK}>{TOPICS[i]}</text>
            <Check x={cx + 86} y={y + 100} r={16} />
            <text x={cx + 110} y={y + 108} className="sd-ui" fontSize={22} fill={VMUT}>learned</text>
            <g transform={`translate(${cx + cw - 310} ${y + 2}) scale(${s})`}><Diagram nodes={nodes} edges={edges} flows={flows} u={((t - st) * .55) % 1} lab={1.15} /></g>
          </g>;
        })}
      </Win>
    </g>;
  };

  // ---------- practice, mock, same question, luck ----------
  const mockScene = () => {
    if (is("mock.0") || is("mock.1")) {
      const cx = W.x + 40, cw = W.w - 80;
      return <g>
        <Kicker text={is("mock.0") ? "PRACTICE QUESTIONS" : "CLAUDE = INTERVIEWER"} t={t} at={at(current)} />
        <Win tag="DEMO" title={claudeTitle()}>
          {DAYS.map(([d, name], i) => {
            const x = cx + i * (cw / 4), y = W.y + 90, done = i < 2 || (i === 2 && (is("mock.1") || P("mock.0", 0, 1) > .78)), active = (i === 2 && is("mock.0")) || (i === 3 && is("mock.1"));
            return <g key={i}>
              <rect x={x + 4} y={y} width={cw / 4 - 8} height={96} rx={18} fill={active ? "#fff4ee" : "#fff"} stroke={active ? ORANGE : LINE} strokeWidth={active ? 4 : 3} />
              <text x={x + 22} y={y + 38} className="sd-b" fontSize={22} fill={i === 3 ? RED : BLUE}>{d}</text>
              <text x={x + 22} y={y + 74} className="sd-ui" fontSize={22} fill={TXT}>{name.length > 15 ? name.slice(0, 14) + "…" : name}</text>
              {done && <Check x={x + cw / 4 - 34} y={y + 28} r={15} />}
            </g>;
          })}
          {is("mock.0") && [0, 1, 2].map((i) => {
            const st = T("mock.0", .05 + i * .22), u = out(clamp((t - st) / .25)), tick = t > st + .3;
            if (u <= 0) return null;
            const y = W.y + 240 + i * 130;
            return <g key={i} opacity={u}>
              <rect x={cx} y={y} width={cw} height={106} rx={20} fill="#fff" stroke={tick ? GREEN : LINE} strokeWidth={3} />
              <text x={cx + 30} y={y + 46} className="sd-b" fontSize={24} fill={MUTED}>PRACTICE {i + 1}</text>
              <text x={cx + 30} y={y + 84} className="ad-m" fontSize={34} fill={TXT}>Design</text>
              <rect x={cx + 170} y={y + 58} width={[260, 200, 230][i]} height={34} rx={9} fill="#d9d5ca" />
              {tick && <Check x={cx + cw - 50} y={y + 53} r={24} />}
            </g>;
          })}
          {is("mock.1") && <g>
            <UserMsg y={W.y + 230} text="Ab tum interviewer bano." u={P("mock.1", .02, .3)} w={520} />
            <UserMsg y={W.y + 320} text="Mock interview lo." u={P("mock.1", .2, .42)} w={400} />
            {t > T("mock.1", .5) && <Pop x={540} y={W.y + 590} t={t} at={T("mock.1", .5)}>
              <rect x={cx + 60} y={W.y + 440} width={cw - 120} height={290} rx={28} fill="#18181c" />
              <circle cx={cx + 110} cy={W.y + 490} r={11} fill={RED} opacity={.6 + .4 * Math.sin(t * 6)} />
              <text x={cx + 134} y={W.y + 500} className="sd-b" fontSize={28} fill="#fff">Mock interview</text>
              <Spark x={540} y={W.y + 590} r={44} spin={t * 40} />
              <text x={540} y={W.y + 690} textAnchor="middle" className="ad-m" fontSize={42} fill="#fff">Interviewer: Claude</text>
            </Pop>}
          </g>}
        </Win>
      </g>;
    }
    if (is("mock.2")) return split("mock.2", "REAL INTERVIEW");
    const m3 = at("mock.3");
    return <g>
      <Kicker text="LUCK? THODA SA" t={t} at={m3} />
      <Big text="Luck?" t={t} at={m3 + .02} size={150} y={420} c={SOFT} />
      <Pill x={540} y={520} text="thoda sa" size={40} t={t} at={T("mock.3", .2)} />
      {t > T("mock.3", .42) && <Pop x={540} y={720} t={t} at={T("mock.3", .42)}>
        <rect x={150} y={630} width={780} height={180} rx={40} fill="#e8f6ec" stroke={GREEN} strokeWidth={6} />
        <text x={500} y={700} textAnchor="middle" className="ad-m" fontSize={48} fill={INK}>Already solved it</text>
        <text x={500} y={770} textAnchor="middle" className="ad-m" fontSize={48} fill={GREEN}>once, in the mock</text>
        <Check x={850} y={720} r={42} />
      </Pop>}
    </g>;
  };

  // ---------- the twist: the process becomes a skill; intake; roadmap ----------
  const skillScene = () => {
    if (is("skill.0")) {
      const s0 = at("skill.0"), sq = out(P("skill.0", .08, .4));
      return <g>
        <Kicker text="PROCESS → SKILL" t={t} at={s0} />
        {sq < 1 && ["Round + time", "Concepts", "Practice", "Mock"].map((l, i) => {
          const x0 = 200 + (i % 2) * 400, y0 = 380 + Math.floor(i / 2) * 140, x = x0 + (540 - x0 - 150) * sq, y = y0 + (480 - y0) * sq;
          return <g key={l} opacity={1 - sq}><rect x={x} y={y} width={300} height={90} rx={30} fill="#fff" stroke={LINE} strokeWidth={3} /><text x={x + 150} y={y + 58} textAnchor="middle" className="ad-m" fontSize={36} fill={TXT}>{l}</text></g>;
        })}
        {sq > .8 && <Pop x={540} y={560} t={t} at={T("skill.0", .36)}>
          <Shadowed><rect x={120} y={330} width={840} height={470} rx={34} fill="#0d1117" stroke="#30363d" strokeWidth={4} /></Shadowed>
          <g transform="translate(180 405)"><rect x={-18} y={-26} width={36} height={44} rx={5} fill="none" stroke="#9198a1" strokeWidth={4} /><line x1={-8} y1={-14} x2={8} y2={-14} stroke="#9198a1" strokeWidth={4} /></g>
          <text x={220} y={418} className="sd-ui" fontSize={38} fill="#4493f8">Yadavbalbir / <tspan className="sd-b">interview-coach</tspan></text>
          <text x={180} y={485} className="sd-ui" fontSize={29} fill="#9198a1">Interview prep coach skill for Claude</text>
          <Spark x={540} y={620} r={70} spin={t * 30} />
          <text x={540} y={760} textAnchor="middle" className="sd-m" fontSize={30} fill="#9198a1">Claude skill · MIT · free</text>
        </Pop>}
      </g>;
    }
    if (is("skill.1")) {
      const QS: [string, string][] = [["Which round?", "System design (HLD)"], ["Role + level?", "Backend · SDE-2"], ["Interview date?", "in 4 days"]];
      return <g>
        <Kicker text="IT ASKS FIRST" t={t} at={at("skill.1")} />
        <Win tag="DEMO" title={claudeTitle("interview-coach")}>
          {QS.map(([q, a], i) => {
            const st = T("skill.1", .04 + i * .28), u = out(clamp((t - st) / .25)), ans = t > st + .45;
            if (u <= 0) return null;
            const y = W.y + 110 + i * 205;
            return <g key={q} opacity={u}>
              <Spark x={W.x + 64} y={y + 30} r={14} />
              <text x={W.x + 94} y={y + 42} className="ad-m" fontSize={40} fill={TXT}>{q}</text>
              {ans && <g opacity={fade(t, st + .45, .2)}><rect x={W.x + W.w - 480} y={y + 70} width={440} height={80} rx={28} fill="#2b2a27" />
                <text x={W.x + W.w - 455} y={y + 122} className="sd-ui" fontSize={32} fill="#f4f1ea">{a}</text></g>}
            </g>;
          })}
        </Win>
      </g>;
    }
    // roadmap upfront
    const ROAD: [string, string[]][] = [["Day 1", ["Framework", "Estimation", "Load balancer"]], ["Day 2", ["Caching", "Databases", "Sharding"]],
      ["Day 3", ["Queues", "Practice", "Practice"]], ["Day 4", ["Mock", "Fix gaps", "Cheat sheet"]]];
    return <g>
      <Kicker text="ROADMAP FIRST" t={t} at={at("skill.2")} />
      <Win tag="DEMO" title={claudeTitle("interview-coach")}>
        {ROAD.map(([d, steps], i) => {
          const st = T("skill.2", .02 + i * .16), u = out(clamp((t - st) / .3));
          if (u <= 0) return null;
          const x = W.x + 36 + i * 222;
          return <g key={d} opacity={u} transform={`translate(0 ${(1 - u) * 40})`}>
            <rect x={x} y={W.y + 100} width={204} height={600} rx={22} fill="#fff" stroke={LINE} strokeWidth={3} />
            <text x={x + 102} y={W.y + 160} textAnchor="middle" className="ad-m" fontSize={40} fill={i === 3 ? RED : BLUE}>{d}</text>
            {steps.map((s, j) => <g key={j}>
              <rect x={x + 16} y={W.y + 200 + j * 160} width={172} height={136} rx={16} fill={i === 3 && j === 0 ? "#fdecea" : "#eef2ff"} />
              <text x={x + 102} y={W.y + 278 + j * 160} textAnchor="middle" className="sd-b" fontSize={s.length > 10 ? 22 : 26} fill={TXT}>{s}</text>
            </g>)}
          </g>;
        })}
      </Win>
    </g>;
  };

  // ---------- the skill: one step with animation, mock scorecard, live dashboard ----------
  const teachScene = () => {
    if (is("teach.0")) {
      const t0 = at("teach.0"), u = clamp((t - T("teach.0", .12)) / (dur("teach.0") * .8));
      const miss = u > .25 && u < .5, filled = u > .75;
      const nodes: DN[] = [
        { id: "u", x: 120, y: 220, w: 160, h: 70, label: "User", c: VC.client, tag: "CLIENT" }, { id: "app", x: 420, y: 220, w: 170, h: 70, label: "App server", c: VC.svc, tag: "SERVICE" },
        { id: "ca", x: 740, y: 90, w: 170, h: 70, label: "Redis", c: VC.cache, tag: "CACHE" }, { id: "db", x: 740, y: 350, w: 170, h: 76, label: "Database", c: VC.db, tag: "DATABASE" }];
      return <g>
        <Kicker text="1 STEP · ANIMATED" t={t} at={t0} />
        <Pop x={540} y={600} t={t} at={t0 + .02}>
          <Shadowed><rect x={W.x} y={W.y + 20} width={W.w} height={720} rx={28} fill={NAVY} /></Shadowed>
          <text x={W.x + 40} y={W.y + 82} className="sd-b" fontSize={34} fill={VINK}>Caching (cache-aside)</text>
          <rect x={W.x + 30} y={W.y + 110} width={W.w - 60} height={450} rx={20} fill={PANEL} stroke="#26324f" strokeWidth={2} />
          <g transform={`translate(${W.x + 50} ${W.y + 160})`}>
            <Diagram nodes={nodes} edges={[["u", "app"], ["app", "ca"], ["app", "db"]]} flows={[["u", "app", "GET"], ["app", "ca", "get"], ["app", "db", "query"], ["app", "ca", "set"]]} u={u >= 1 ? -1 : u}
              badges={miss ? { ca: ["MISS", "#ff6b6b"] } : filled ? { ca: ["FILLED", "#3ddc97"] } : {}} lab={1.4} />
          </g>
          <rect x={W.x + 30} y={W.y + 580} width={W.w - 60} height={130} rx={18} fill={PANEL} stroke="#26324f" strokeWidth={2} />
          <text x={W.x + 60} y={W.y + 625} className="sd-b" fontSize={22} letterSpacing={2} fill={VAC}>CACHE MISS</text>
          <text x={W.x + 60} y={W.y + 675} className="sd-ui" fontSize={30} fill={VINK}>Not in cache? Read the DB, then <tspan fill="#ffd166" className="sd-b">fill the cache</tspan>.</text>
        </Pop>
      </g>;
    }
    if (is("teach.1")) {
      const SC: [string, number][] = [["Requirements", 3], ["Estimation", 2], ["API + data model", 3], ["High-level design", 4], ["Deep dives", 3], ["Trade-offs", 2]];
      return <g>
        <Kicker text="STRICT MOCK + SCORECARD" t={t} at={at("teach.1")} />
        <Pop x={540} y={600} t={t} at={at("teach.1") + .02}>
          <Shadowed><rect x={W.x} y={W.y + 20} width={W.w} height={720} rx={28} fill={NAVY} /></Shadowed>
          <text x={W.x + 40} y={W.y + 85} className="sd-b" fontSize={34} fill={VINK}>Mock scorecard</text>
          <rect x={W.x + W.w - 200} y={W.y + 52} width={160} height={46} rx={23} fill="#26324f" /><text x={W.x + W.w - 120} y={W.y + 83} textAnchor="middle" className="sd-b" fontSize={22} fill={VMUT}>DEMO</text>
          {SC.map(([a, v], i) => {
            const u = out(clamp((t - T("teach.1", .08 + i * .09)) / .35)), y = W.y + 160 + i * 88, c = v >= 3 ? "#3ddc97" : "#ffb547";
            return <g key={a}>
              <text x={W.x + 40} y={y + 12} className="sd-ui" fontSize={30} fill={VINK}>{a}</text>
              <rect x={W.x + 380} y={y - 8} width={430} height={22} rx={11} fill="#1c2742" />
              <rect x={W.x + 380} y={y - 8} width={430 * v / 4 * u} height={22} rx={11} fill={c} />
              <text x={W.x + 840} y={y + 12} className="sd-b" fontSize={30} fill={VINK} opacity={u}>{v}/4</text>
            </g>;
          })}
        </Pop>
        {t > T("teach.1", .05) && <Pill x={300} y={W.y + 690} text="no hints" size={36} fill={RED} c="#fff" t={t} at={T("teach.1", .05)} />}
        {t > T("teach.1", .62) && <Pill x={720} y={W.y + 690} text="verdict: lean hire" size={36} t={t} at={T("teach.1", .62)} />}
      </g>;
    }
    // live dashboard (simplified recreation of the skill's dashboard)
    const d0 = at("teach.2"), steps = ["Framework", "Requirements", "Estimation", "Load balancer", "Caching", "Sharding", "CAP"];
    const doneN = 4 + (P("teach.2", .3, .7) > .5 ? 1 : 0);
    return <g>
      <Kicker text="LIVE DASHBOARD" t={t} at={d0} />
      <Pop x={540} y={600} t={t} at={d0 + .02}>
        <Shadowed><rect x={W.x} y={W.y + 20} width={W.w} height={720} rx={28} fill={NAVY} /></Shadowed>
        <rect x={W.x} y={W.y + 20} width={W.w} height={78} rx={28} fill={PANEL} /><rect x={W.x} y={W.y + 70} width={W.w} height={28} fill={PANEL} />
        <rect x={W.x + 28} y={W.y + 40} width={40} height={40} rx={11} fill={VAC} />
        <text x={W.x + 84} y={W.y + 70} className="sd-b" fontSize={28} fill={VINK}>interview-coach</text>
        <text x={W.x + W.w - 40} y={W.y + 72} textAnchor="end" className="ad-m" fontSize={34} fill="#ffd166">4 days</text>
        <text x={W.x + 40} y={W.y + 150} className="sd-ui" fontSize={22} fill={VMUT}>Roadmap progress</text>
        <rect x={W.x + 40} y={W.y + 168} width={330} height={14} rx={7} fill="#1c2742" />
        <rect x={W.x + 40} y={W.y + 168} width={330 * doneN / steps.length} height={14} rx={7} fill="#3ddc97" />
        {steps.map((s, i) => { const y = W.y + 230 + i * 70, done = i < doneN, cur = i === doneN;
          return <g key={s}>
            {done ? <Check x={W.x + 60} y={y} r={17} c="#3ddc97" /> : <circle cx={W.x + 60} cy={y} r={15} fill="none" stroke={cur ? VAC : "#2f3b5c"} strokeWidth={4} />}
            <text x={W.x + 92} y={y + 9} className="sd-ui" fontSize={26} fill={done ? VMUT : VINK}>{s}</text>
          </g>; })}
        <rect x={W.x + 400} y={W.y + 130} width={W.w - 430} height={580} rx={20} fill={PANEL} stroke="#26324f" strokeWidth={2} />
        <text x={W.x + 430} y={W.y + 185} className="sd-b" fontSize={30} fill={VINK}>{steps[doneN]}</text>
        <g transform={`translate(${W.x + 420} ${W.y + 240}) scale(1.05)`}><Diagram nodes={SHARD[0]} edges={SHARD[1]} flows={SHARD[2]} u={((t - d0) * .6) % 1} /></g>
        <rect x={W.x + 430} y={W.y + 520} width={W.w - 490} height={150} rx={14} fill="#18223b" />
        <text x={W.x + 455} y={W.y + 565} className="sd-b" fontSize={20} letterSpacing={2} fill="#3ddc97">SAY THIS IN THE INTERVIEW</text>
        {[0, 1].map((j) => <rect key={j} x={W.x + 455} y={W.y + 592 + j * 38} width={[400, 320][j]} height={14} rx={7} fill="#2f3b5c" />)}
      </Pop>
    </g>;
  };

  // ---------- install, the rule, CTA ----------
  const ctaScene = () => {
    if (is("cta.0")) {
      const c0 = at("cta.0"), x0 = W.x + 44, y0 = W.y + 230;
      const l1 = "$ npx skills add Yadavbalbir/interview-coach", l2 = "    -g -a claude-code -y";
      const u = P("cta.0", .02, .55), n1 = l1.length, all = n1 + l2.length, k = Math.round(all * u);
      return <g>
        <Kicker text="FREE · OPEN SOURCE" t={t} at={c0} />
        <Win dark title={<text x={W.x + 130} y={W.y + 39} className="sd-b" fontSize={26} fill="#d8d3c8">Terminal</text>} h={540}>
          <text x={x0} y={y0 - 70} className="sd-mono" fontSize={26} fill="#8d877b"># install the skill for Claude Code</text>
          <text x={x0} y={y0} className="sd-mono" fontSize={30} fill="#f2efe8">{l1.slice(0, Math.min(n1, k))}</text>
          <text x={x0} y={y0 + 50} className="sd-mono" fontSize={30} fill="#f2efe8">{l2.slice(0, Math.max(0, k - n1))}<tspan fill={u < 1 && t % .5 < .25 ? "#f2efe8" : "transparent"}>▌</tspan></text>
          {P("cta.0", 0, 1) > .62 && <text x={x0} y={y0 + 130} className="sd-mono" fontSize={30} fill="#5fd38d" opacity={fade(t, T("cta.0", .62), .15)}>✓ Installed interview-coach</text>}
        </Win>
        <Pill x={310} y={W.y + 650} text="FREE" size={40} t={t} at={T("cta.0", .1)} />
        <Pill x={680} y={W.y + 650} text="open source · MIT" size={40} t={t} at={T("cta.0", .22)} />
      </g>;
    }
    if (is("cta.1")) return <g>
      <Kicker text="INTERVIEW SE PEHLE" t={t} at={at("cta.1")} />
      <Big text="1 mock" t={t} at={at("cta.1") + .03} size={190} y={500} c={INK} />
      <Pop x={540} y={690} t={t} at={T("cta.1", .3)}>
        <rect x={250} y={630} width={580} height={120} rx={60} fill={NEON} stroke={INK} strokeWidth={5} />
        <text x={540} y={710} textAnchor="middle" className="ad-m" fontSize={64} fill={INK}>zaroor do</text>
      </Pop>
    </g>;
    const pulse = 1 + Math.sin(t * 6) * .03;
    return <g>
      <text x={540} y={330} textAnchor="middle" className="ad-m" fontSize={110} fill={INK} opacity={fade(t, at("cta.2"))}>Comment</text>
      <Pop x={540} y={500} t={t} at={at("cta.2") + .15}>
        <g transform={`translate(540 500) scale(${pulse}) translate(-540 -500)`}>
          <rect x={90} y={400} width={900} height={200} rx={100} fill={ORANGE} />
          <text x={540} y={540} textAnchor="middle" className="ad-m" fontSize={118} fill="#fff" letterSpacing={4}>INTERVIEW</text>
        </g>
      </Pop>
      <Pill x={540} y={710} text="skill link + full guide" size={38} t={t} at={T("cta.2", .35)} />
      <Pop x={540} y={850} t={t} at={is("cta.3") ? at("cta.3") : T("cta.2", .7)}>
        <g transform="translate(400 850)"><path d="M -40 0 L 44 -36 L 20 40 L 6 10 Z" fill={INK} /><path d="M 6 10 L 44 -36" stroke="#fff" strokeWidth={4} /></g>
        <text x={470} y={872} className="ad-m" fontSize={64} fill={INK}>in your DM</text>
      </Pop>
    </g>;
  };

  const sceneRanges: [string, string, () => ReactNode][] = [["hook.0", "hook.2", hookScene], ["plan.0", "plan.3", planScene], ["mock.0", "mock.3", mockScene],
    ["skill.0", "skill.2", skillScene], ["teach.0", "teach.2", teachScene], ["cta.0", "cta.3", ctaScene]];

  return <article id="reel-frame" className="reel ad sd">
    <svg className="en-svg" viewBox="0 0 1080 1920" role="img" aria-label="A cartoon developer with glasses, a beard and a blue sudoengineer.ai tee tells how a mock interview question from Claude came up in a real system design interview: Claude made a 4-day plan, taught concepts one by one with diagrams, ran practice and a mock. Then the process becomes the free interview-coach skill: intake questions, roadmap first, an animated cache-miss lesson, a mock scorecard and a live dashboard, installed with one command.">
      <defs>
        <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="ic-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity=".18" /></filter>
        <marker id="ic-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#56627f" /></marker>
        <marker id="ic-arrow-hot" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={6} markerHeight={6} orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={VAC} /></marker>
      </defs>
      {sceneRanges.map(([from, to, draw]) => { const o = O(from, to); return o > 0 ? <g key={from} opacity={o}>{draw()}</g> : null; })}
      <Puppet cues={cues} t={t} mouth={mouth} x={-65} y={-28} scale={1.12} />
    </svg>
    <div className="ad-cap"><p>{caption}</p></div>
    <div className="ad-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
  </article>;
}
