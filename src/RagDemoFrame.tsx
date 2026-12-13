import { useMemo, type ReactNode } from "react";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { Puppet, type PoseName } from "./motion/Puppet";
import { ragKeyTimes } from "./ragModel";
import mouthData from "./data/rag-explained-mouth.json";
import { CrossMark, Kicker, NEON, Pill, Pop, Stamp, fade } from "./AvatarDemoFrame";
import "./emailNotes.css";
import "./avatarDemo.css";
import "./skillsDemo.css";

// RAG explainer Short (slug rag-explained): the locked avatar at the bottom, one idea at a time on top.
// One running example (an 800-page History book, "When was the Battle of Plassey?") goes through every step.
// The embedding map is a simplified 2D picture; the page number in the answer is a DEMO value.
const INK = "#111", SOFT = "#77797e", RED = "#e23b2e", GREEN = "#2a9d4b", BLUE = "#3b6fe0", ORANGE = "#d97757";
const CREAM = "#faf9f5", LINE = "#e3dfd3", TXT = "#1f1e1d", MUTED = "#6f6b62", PAPER = "#fffdf7";
const NAVY = "#0b1020", PANEL = "#121a2e", VINK = "#e8edf7", VMUT = "#8b97b3", VAC = "#7c9cff";
const STEP_C = ["#f59e0b", "#8b5cf6", "#0ea5e9", "#2a9d4b", "#d97757", "#3b6fe0"];
const STEPS = ["Chunks", "Embedding", "Vector DB", "Retrieval", "Augmented", "Generation"];

const typed = (s: string, u: number) => s.slice(0, Math.round(s.length * clamp(u)));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const Shadowed = ({ children }: { children: ReactNode }) => <g filter="url(#rg-shadow)">{children}</g>;

function Check({ x, y, r = 20, c = GREEN }: { x: number; y: number; r?: number; c?: string }) {
  return <g><circle cx={x} cy={y} r={r} fill={c} /><path d={`M ${x - r * .45} ${y} L ${x - r * .1} ${y + r * .35} L ${x + r * .5} ${y - r * .35}`} stroke="#fff" strokeWidth={r * .26} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>;
}
/** A thick book seen from the front-side: stacked page edges, a coloured cover, a title. */
function Book({ x, y, w = 300, h = 380, title = "History", sub = "800 pages", dim = 0 }: { x: number; y: number; w?: number; h?: number; title?: string; sub?: string; dim?: number }) {
  return <g opacity={1 - dim * .55}>
    {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={x + 18 - i * 3} y={y + 18 - i * 3} width={w} height={h} rx={10} fill={i % 2 ? "#efe9da" : "#f8f3e6"} stroke="#d8d0bd" strokeWidth={2} />)}
    <rect x={x} y={y} width={w} height={h} rx={12} fill="#7a3b2e" />
    <rect x={x} y={y} width={34} height={h} rx={10} fill="#5e2a20" />
    <rect x={x + 60} y={y + 70} width={w - 100} height={110} rx={10} fill="none" stroke="#e8c98f" strokeWidth={4} />
    <text x={x + w / 2 + 14} y={y + 140} textAnchor="middle" className="ad-m" fontSize={w * .15} fill="#f3dfb5">{title}</text>
    <text x={x + w / 2 + 14} y={y + h - 60} textAnchor="middle" className="sd-b" fontSize={w * .1} fill="#f3dfb5">{sub}</text>
  </g>;
}
/** A small text chunk card. */
function Chunk({ x, y, w = 200, h = 96, label, c = STEP_C[0], hot = false, bad = false }: { x: number; y: number; w?: number; h?: number; label: string; c?: string; hot?: boolean; bad?: boolean }) {
  const st = bad ? RED : hot ? GREEN : c;
  return <g>
    <rect x={x} y={y} width={w} height={h} rx={14} fill={bad ? "#fdecea" : hot ? "#e9f8ef" : PAPER} stroke={st} strokeWidth={hot || bad ? 5 : 3} />
    <text x={x + 18} y={y + 36} className="sd-b" fontSize={Math.min(24, w * .12)} fill={st}>{label}</text>
    {[0, 1].map((j) => <rect key={j} x={x + 18} y={y + 52 + j * 20} width={(w - 40) * (j ? .6 : .9)} height={9} rx={4.5} fill="#ddd6c6" />)}
  </g>;
}
/** The 6-step strip that fills in as each RAG step is named. */
function Strip({ done, active, t, at }: { done: number; active: number; t: number; at: number }) {
  const x0 = 60, w = 960, gap = 8, cw = (w - gap * 5) / 6, y = 216;
  return <g opacity={fade(t, at, .3)}>
    {STEPS.map((s, i) => {
      const on = i < done, act = i === active;
      return <g key={s}>
        <rect x={x0 + i * (cw + gap)} y={y} width={cw} height={86} rx={18} fill={on ? STEP_C[i] : "#fff"} stroke={on ? STEP_C[i] : LINE} strokeWidth={act ? 6 : 3} />
        <text x={x0 + i * (cw + gap) + cw / 2} y={y + 33} textAnchor="middle" className="sd-b" fontSize={22} fill={on ? "#fff" : SOFT}>{i + 1}</text>
        <text x={x0 + i * (cw + gap) + cw / 2} y={y + 67} textAnchor="middle" className="sd-b" fontSize={s.length > 9 ? 23 : 25} fill={on ? "#fff" : SOFT}>{s}</text>
      </g>;
    })}
  </g>;
}
/** A chat window shell (generic, no product branding). */
function Chat({ x = 70, y = 330, w = 940, h = 620, title, children }: { x?: number; y?: number; w?: number; h?: number; title: string; children?: ReactNode }) {
  return <g>
    <Shadowed><rect x={x} y={y} width={w} height={h} rx={28} fill={CREAM} stroke={LINE} strokeWidth={3} /></Shadowed>
    <path d={`M ${x} ${y + 28} Q ${x} ${y} ${x + 28} ${y} L ${x + w - 28} ${y} Q ${x + w} ${y} ${x + w} ${y + 28} L ${x + w} ${y + 62} L ${x} ${y + 62} Z`} fill="#efece3" />
    {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={x + 34 + i * 30} cy={y + 31} r={9} fill={c} />)}
    <text x={x + 140} y={y + 42} className="sd-b" fontSize={28} fill={TXT}>{title}</text>
    {children}
  </g>;
}

// ---------- the simplified 2D embedding map (local coords 0..840 x 0..520) ----------
type Pt = { x: number; y: number; l: string; near?: boolean; below?: boolean };
const MAP: Pt[] = [
  { x: 520, y: 150, l: "Plassey · 1757", near: true }, { x: 720, y: 170, l: "Clive vs Siraj", near: true }, { x: 560, y: 320, l: "East India Co.", near: true, below: true },
  { x: 150, y: 120, l: "Harappa" }, { x: 210, y: 400, l: "Mughal art" }, { x: 380, y: 450, l: "Ashoka" }, { x: 740, y: 440, l: "1857 revolt" },
  { x: 120, y: 260, l: "Vedic age" }, { x: 330, y: 90, l: "Chola navy" }];
const Q = { x: 630, y: 235 };
function EmbedMap({ x, y, u, showQ = 0, pick = 0, t }: { x: number; y: number; u: number; showQ?: number; pick?: number; t: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect x={0} y={0} width={840} height={520} rx={24} fill={NAVY} />
    {[1, 2, 3].map((i) => <line key={"v" + i} x1={i * 210} y1={20} x2={i * 210} y2={500} stroke="#1c2742" strokeWidth={2} />)}
    {[1, 2].map((i) => <line key={"h" + i} x1={20} y1={i * 173} x2={820} y2={i * 173} stroke="#1c2742" strokeWidth={2} />)}
    <text x={820} y={500} textAnchor="end" className="sd-b" fontSize={20} letterSpacing={2} fill={VMUT}>SIMPLIFIED</text>
    {MAP.map((p, i) => {
      const a = clamp((u - i * .07) / .25); if (a <= 0) return null;
      const lit = pick > 0 && p.near, k = lit ? clamp(pick * 3 - MAP.filter((m) => m.near).indexOf(p)) : 0;
      return <g key={p.l} opacity={a}>
        {lit && k > 0 && <line x1={Q.x} y1={Q.y} x2={p.x} y2={p.y} stroke={NEON} strokeWidth={4} strokeDasharray="10 8" opacity={k} />}
        <circle cx={p.x} cy={p.y} r={lit && k > 0 ? 18 : 13} fill={p.near ? "#ffd166" : "#60a5fa"} stroke={lit && k > 0 ? NEON : "none"} strokeWidth={6} />
        <text x={p.x} y={p.below ? p.y + 46 : p.y - 26} textAnchor="middle" className="sd-b" fontSize={22} fill={p.near ? "#ffe4a3" : VMUT}>{p.l}</text>
      </g>;
    })}
    {showQ > 0 && <g opacity={showQ}>
      <circle cx={Q.x} cy={Q.y} r={24 + Math.sin(t * 8) * 3} fill={NEON} opacity={.25} />
      <path d={`M ${Q.x} ${Q.y - 18} L ${Q.x + 6} ${Q.y - 5} L ${Q.x + 19} ${Q.y - 5} L ${Q.x + 8} ${Q.y + 4} L ${Q.x + 12} ${Q.y + 18} L ${Q.x} ${Q.y + 10} L ${Q.x - 12} ${Q.y + 18} L ${Q.x - 8} ${Q.y + 4} L ${Q.x - 19} ${Q.y - 5} L ${Q.x - 6} ${Q.y - 5} Z`} fill={NEON} />
      <text x={Q.x + 34} y={Q.y + 8} className="sd-b" fontSize={22} fill={NEON}>your question</text>
    </g>}
  </g>;
}

export function RagDemoFrame({ timeline, frame }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const { segs, A, N, live } = useMemo(() => ragKeyTimes(timeline), [timeline]);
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
  const from = (k: string) => idx(current) >= idx(k);

  const cue = (key: string, dt: number, p: PoseName): [number, PoseName] | null => A[key] === Infinity ? null : [A[key] + dt, p];
  const cues = ([
    [0, "explain"], cue("hook.0", 1.8, "pointR"), cue("hook.1", 0, "shrug"),
    cue("answer.0", 0, "wag"), cue("answer.0", 1.2, "three"), cue("answer.1", 0, "handsUp"),
    cue("problem.0", 0, "explain"), cue("problem.1", 0, "pointR"), cue("problem.2", 0, "shrug"),
    cue("index.0", 0, "one"), cue("index.1", 0, "two"), cue("index.2", 0, "explain"), cue("index.3", 0, "three"),
    cue("query.0", 0, "explain"), cue("query.1", 0, "pointR"), cue("query.2", 0, "three"), cue("query.3", 0, "four"),
    cue("gen.0", 0, "five"), cue("gen.1", 0, "explain"), cue("gen.1", 1.6, "thumb"),
    cue("payoff.0", 0, "one"), cue("payoff.0", .7, "two"), cue("payoff.0", 1.3, "three"), cue("payoff.1", 0, "handsUp"),
    cue("cta.0", 0, "shrug"), cue("cta.1", 0, "pointR"), cue("cta.2", 0, "wave"),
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

  // ---------- hook: 800-page book into a chat, instant answer, how? ----------
  const hookScene = () => {
    const a0 = at("hook.0"), pin = a0 - .45;
    const drop = out(clamp((t - pin - .1) / .5));
    return <g>
      <Kicker text="INTERVIEW QUESTION" t={t} at={-1} />
      <Pop x={540} y={250} t={t} at={pin}>
        <rect x={250} y={222} width={580} height={76} rx={38} fill={INK} />
        <text x={540} y={273} textAnchor="middle" className="ad-m" fontSize={36} fill={NEON}>Interviewer ne poocha…</text>
      </Pop>
      <g transform={`translate(0 ${(1 - drop) * -60})`} opacity={clamp(drop * 2)}>
        <Book x={110} y={370} w={300} h={400} />
        <Stamp x={260} y={840} text="800 pages" t={t} at={pin + .2} c={INK} size={46} rot={-5} />
      </g>
      <Pop x={760} y={600} t={t} at={pin + .15}>
        <Shadowed><rect x={520} y={360} width={480} height={480} rx={28} fill={CREAM} stroke={LINE} strokeWidth={3} /></Shadowed>
        <text x={550} y={410} className="sd-b" fontSize={28} fill={TXT}>ChatGPT</text>
        <rect x={640} y={440} width={330} height={70} rx={24} fill="#2b2a27" /><text x={665} y={485} className="sd-ui" fontSize={26} fill="#f4f1ea">📕 History.pdf</text>
        <rect x={700} y={525} width={270} height={70} rx={24} fill="#2b2a27" /><text x={725} y={570} className="sd-ui" fontSize={26} fill="#f4f1ea">1 sawaal…</text>
        {(is("hook.1") || t > T("hook.0", .75)) && <g opacity={fade(t, is("hook.1") ? at("hook.1") : T("hook.0", .75), .2)}>
          <rect x={550} y={620} width={330} height={120} rx={24} fill="#fff" stroke={LINE} strokeWidth={3} />
          <text x={575} y={668} className="sd-b" fontSize={26} fill={GREEN}>⚡ jawab turant</text>
          <rect x={575} y={690} width={240} height={12} rx={6} fill="#ddd6c6" /><rect x={575} y={712} width={170} height={12} rx={6} fill="#ddd6c6" />
        </g>}
      </Pop>
      <path d="M 430 580 L 500 580" stroke={INK} strokeWidth={10} markerEnd="url(#rg-arrow)" opacity={clamp(drop * 2)} />
      {is("hook.1") && <Stamp x={760} y={880} text="KAISE?" t={t} at={at("hook.1") + .2} c={RED} size={74} rot={-6} />}
    </g>;
  };

  // ---------- answer: it doesn't read it all; RAG = Retrieval Augmented Generation ----------
  const answerScene = () => {
    if (is("answer.0")) {
      const a = at("answer.0"), pull = out(P("answer.0", .45, .8));
      return <g>
        <Kicker text="SIRF SAHI PAGES" t={t} at={a} />
        <Book x={120} y={360} w={300} h={400} dim={pull} />
        {t > T("answer.0", .25) && <g><CrossMark x={290} y={560} r={70} /><text x={290} y={850} textAnchor="middle" className="ad-m" fontSize={44} fill={RED} opacity={fade(t, T("answer.0", .25))}>poori book ✗</text></g>}
        {[0, 1, 2].map((i) => {
          const u = clamp(pull * 1.4 - i * .2), x = lerp(200, 560 + i * 26, out(u)), y = lerp(500, 400 + i * 120, out(u));
          return u > 0 && <g key={i} transform={`rotate(${(i - 1) * 3} ${x + 180} ${y + 50})`}><Chunk x={x} y={y} w={380} h={104} label={`Page ${[141, 142, 143][i]}`} hot /></g>;
        })}
        {pull > .9 && <text x={770} y={830} textAnchor="middle" className="ad-m" fontSize={50} fill={GREEN} opacity={fade(t, T("answer.0", .75))}>sirf 3 pages ✓</text>}
      </g>;
    }
    const a1 = at("answer.1"), WORDS: [string, string, string][] = [["R", "etrieval", STEP_C[3]], ["A", "ugmented", STEP_C[4]], ["G", "eneration", STEP_C[5]]];
    return <g>
      <Kicker text="ISKO KEHTE HAIN" t={t} at={a1} />
      {WORDS.map(([L, rest, c], i) => {
        const big = clamp((t - a1 - i * .12) / .3), exp = out(P("answer.1", .35 + i * .12, .6 + i * .12));
        const y = 420 + i * 175;
        return <g key={L} opacity={big}>
          <rect x={150 + (1 - exp) * 200} y={y - 105} width={150 + exp * 630} height={150} rx={30} fill={c} />
          <text x={185 + (1 - exp) * 200} y={y + 8} className="ad-m" fontSize={120} fill="#fff">{L}<tspan fontSize={88} opacity={exp}>{exp > .05 ? rest : ""}</tspan></text>
        </g>;
      })}
    </g>;
  };

  // ---------- problem: context window, slow and costly ----------
  const problemScene = () => {
    if (is("problem.2")) {
      const a = at("problem.2");
      return <g>
        <Kicker text="HAR SAWAAL PE 800 PAGES?" t={t} at={a} />
        {[["⏱", "slow", BLUE, 300], ["₹", "mehenga", RED, 780]].map(([ic, lab, c, x], i) => (
          <Pop key={lab as string} x={x as number} y={600} t={t} at={T("problem.2", .1 + i * .25)}>
            <Shadowed><rect x={(x as number) - 200} y={420} width={400} height={380} rx={40} fill="#fff" stroke={c as string} strokeWidth={7} /></Shadowed>
            <text x={x as number} y={600} textAnchor="middle" fontSize={150}>{ic}</text>
            <text x={x as number} y={740} textAnchor="middle" className="ad-m" fontSize={64} fill={c as string}>{lab}</text>
          </Pop>))}
        <text x={540} y={890} textAnchor="middle" className="ad-m" fontSize={40} fill={SOFT} opacity={fade(t, T("problem.2", .55))}>× har ek sawaal</text>
      </g>;
    }
    const a = at("problem.0"), push = out(P("problem.0", .1, .8));
    return <g>
      <Kicker text={is("problem.1") ? "IS LIMIT KA NAAM" : "PROBLEM SAMJHO"} t={t} at={at(current)} />
      <rect x={340} y={380} width={400} height={480} rx={20} fill="#eef3ff" stroke={BLUE} strokeWidth={10} />
      <text x={540} y={360} textAnchor="middle" className="sd-b" fontSize={28} fill={BLUE}>AI ek baar mein itna hi padhta hai</text>
      {Array.from({ length: 9 }, (_, i) => {
        const inside = i < 4, u = clamp(push * 1.6 - i * .08), x = inside ? 380 + (i % 2) * 170 : lerp(1100, 760 + (i % 3) * 60, u), y = inside ? 420 + Math.floor(i / 2) * 210 : 400 + ((i - 4) % 5) * 95;
        return u > 0 && <g key={i} opacity={inside ? 1 : .9}><Chunk x={inside ? lerp(-300, x, u) : x} y={y} w={inside ? 150 : 170} h={inside ? 180 : 80} label={`p.${i * 90 + 1}`} c={inside ? BLUE : RED} bad={!inside} /></g>;
      })}
      {push > .7 && <text x={900} y={900} textAnchor="middle" className="ad-m" fontSize={40} fill={RED} opacity={fade(t, T("problem.0", .7))}>baaki bahar ✗</text>}
      {from("problem.1") && <Stamp x={540} y={940} text="CONTEXT WINDOW" t={t} at={at("problem.1") + .05} c={BLUE} size={60} rot={-4} />}
    </g>;
  };

  // ---------- steps 1-3: chunks, embedding, vector DB ----------
  const indexScene = () => {
    const done = is("index.0") ? 1 : is("index.1") ? 1 : is("index.2") ? 2 : 3;
    const strip = <Strip done={done} active={done - 1} t={t} at={at("index.0")} />;
    if (is("index.0")) {
      const a = at("index.0"), sl = out(P("index.0", .15, .7));
      return <g>
        <Kicker text="STEP 1" t={t} at={a} />{strip}
        <g opacity={1 - sl}><Book x={390} y={360} w={300} h={400} /></g>
        {Array.from({ length: 12 }, (_, i) => {
          const u = clamp(sl * 1.5 - i * .04), x = lerp(450, 90 + (i % 4) * 232, out(u)), y = lerp(500, 340 + Math.floor(i / 4) * 150, out(u));
          return u > 0 && <g key={i} opacity={u}><Chunk x={x} y={y} w={210} h={120} label={`chunk ${i + 1}`} /></g>;
        })}
        {sl > .9 && <Pill x={540} y={880} text="inhe chunks kehte hain" size={40} t={t} at={T("index.0", .7)} />}
      </g>;
    }
    if (is("index.1")) {
      const a = at("index.1"), u = P("index.1", .1, .9);
      const nums = "[0.12, -0.8, 0.33, …]";
      return <g>
        <Kicker text="STEP 2" t={t} at={a} />{strip}
        <Pop x={240} y={520} t={t} at={a + .05}><Chunk x={100} y={430} w={290} h={180} label="chunk 7: Plassey" c={STEP_C[1]} /></Pop>
        <Pop x={540} y={520} t={t} at={T("index.1", .2)}>
          <rect x={455} y={440} width={170} height={160} rx={30} fill={INK} />
          <text x={540} y={515} textAnchor="middle" className="ad-m" fontSize={40} fill={NEON}>AI</text>
          <text x={540} y={560} textAnchor="middle" className="sd-b" fontSize={26} fill="#fff">model</text>
        </Pop>
        {u > .35 && <g opacity={fade(t, T("index.1", .4))}>
          <rect x={655} y={455} width={385} height={130} rx={20} fill={NAVY} />
          <text x={848} y={533} textAnchor="middle" className="sd-mono" fontSize={27} fill={NEON}>{typed(nums, (u - .35) / .5)}</text>
        </g>}
        <path d="M 400 520 L 440 520 M 630 520 L 650 520" stroke={INK} strokeWidth={8} markerEnd="url(#rg-arrow)" />
        {u > .8 && <Pill x={540} y={760} text="matlab → numbers" size={44} fill={STEP_C[1]} c="#fff" t={t} at={T("index.1", .75)} />}
      </g>;
    }
    if (is("index.2")) {
      const a = at("index.2");
      return <g>
        <Kicker text="STEP 2 · EMBEDDING" t={t} at={a} />{strip}
        <EmbedMap x={120} y={330} u={P("index.2", 0, .7) * 1.6} t={t} />
        {t > T("index.2", .55) && <g opacity={fade(t, T("index.2", .55))}>
          <ellipse cx={120 + 610} cy={330 + 225} rx={160} ry={120} fill="none" stroke={NEON} strokeWidth={5} strokeDasharray="14 10" />
        </g>}
        {t > T("index.2", .6) && <Pill x={540} y={900} text="same topic = paas paas" size={42} t={t} at={T("index.2", .6)} />}
      </g>;
    }
    const a = at("index.3"), u = out(P("index.3", .1, .75));
    return <g>
      <Kicker text="STEP 3" t={t} at={a} />{strip}
      <g transform="translate(540 700)">
        <ellipse cx={0} cy={-150} rx={230} ry={55} fill="#cfe8f7" stroke={STEP_C[2]} strokeWidth={7} />
        <path d="M -230 -150 L -230 150 A 230 55 0 0 0 230 150 L 230 -150" fill="#e8f5fc" stroke={STEP_C[2]} strokeWidth={7} />
        <ellipse cx={0} cy={-150} rx={230} ry={55} fill="#cfe8f7" stroke={STEP_C[2]} strokeWidth={7} />
        <text x={0} y={60} textAnchor="middle" className="ad-m" fontSize={56} fill={STEP_C[2]}>Vector DB</text>
      </g>
      {MAP.map((p, i) => {
        const k = clamp(u * 1.5 - i * .06), x = lerp(150 + p.x * .9, 540 + (i - 4) * 30, out(k)), y = lerp(340 + p.y * .4, 560, out(k));
        return k < 1 && <circle key={p.l} cx={x} cy={y} r={14} fill={p.near ? "#ffd166" : "#60a5fa"} opacity={1 - k * .7} />;
      })}
      {u > .9 && <Pill x={540} y={960} text="ek baar, pehle se" size={38} t={t} at={T("index.3", .7)} />}
    </g>;
  };

  // ---------- step 4: the question, its numbers, the 3 nearest chunks ----------
  const queryScene = () => {
    const strip = <Strip done={is("query.3") ? 4 : 3} active={3} t={t} at={at("query.0") - 1} />;
    if (is("query.0")) {
      const a = at("query.0");
      return <g>
        <Kicker text="MAAN LO" t={t} at={a} />{strip}
        <Chat title="History book · 800 pages">
          <rect x={290} y={430} width={680} height={84} rx={28} fill="#2b2a27" />
          <text x={318} y={485} className="sd-ui" fontSize={34} fill="#f4f1ea">{typed("Plassey ki ladai kab hui?", P("query.0", .35, .8))}</text>
          <g transform="translate(140 600) scale(.42)"><Book x={0} y={0} w={300} h={400} /></g>
          <text x={320} y={700} className="ad-m" fontSize={40} fill={MUTED} opacity={fade(t, a + .3)}>History · 800 pages</text>
        </Chat>
      </g>;
    }
    if (is("query.1")) {
      const a = at("query.1"), u = P("query.1", .05, .9);
      return <g>
        <Kicker text="SAWAAL → NUMBERS" t={t} at={a} />{strip}
        <Pop x={300} y={520} t={t} at={a}><rect x={90} y={470} width={440} height={100} rx={30} fill="#2b2a27" /><text x={310} y={533} textAnchor="middle" className="sd-ui" fontSize={30} fill="#f4f1ea">Plassey ki ladai kab hui?</text></Pop>
        <path d="M 540 520 L 600 520" stroke={INK} strokeWidth={8} markerEnd="url(#rg-arrow)" />
        {u > .3 && <g opacity={fade(t, T("query.1", .3))}><rect x={615} y={455} width={410} height={130} rx={20} fill={NAVY} />
          <text x={820} y={533} textAnchor="middle" className="sd-mono" fontSize={27} fill={NEON}>{typed("[0.10, -0.77, 0.35, …]", (u - .3) / .5)}</text></g>}
        {u > .7 && <Pill x={540} y={760} text="same AI model" size={40} t={t} at={T("query.1", .7)} />}
      </g>;
    }
    const a2 = at("query.2"), pick = is("query.2") ? P("query.2", .2, .8) : 1;
    const fly = is("query.3") ? out(P("query.3", 0, .6)) : 0;
    return <g>
      <Kicker text={is("query.3") ? "YEH LAANA = RETRIEVAL" : "SABSE PAAS WALE 3"} t={t} at={at(current)} />{strip}
      <g opacity={1 - fly * .6}><EmbedMap x={120} y={330} u={2} showQ={fade(t, a2, .3)} pick={pick} t={t} /></g>
      {fly > 0 && MAP.filter((p) => p.near).map((p, i) => {
        const x = lerp(120 + p.x, 90 + i * 310, fly), y = lerp(330 + p.y, 880, fly);
        return <g key={p.l} transform={`translate(${x} ${y}) scale(${.4 + .6 * fly}) translate(${-x} ${-y})`}><Chunk x={x} y={y - 50} w={280} h={100} label={p.l} hot /></g>;
      })}
    </g>;
  };

  // ---------- steps 5-6: join into the prompt, write the answer ----------
  const genScene = () => {
    const strip = <Strip done={is("gen.0") ? 5 : 6} active={is("gen.0") ? 4 : 5} t={t} at={at("gen.0") - 1} />;
    if (is("gen.0")) {
      const a = at("gen.0");
      return <g>
        <Kicker text="YEH JODNA = AUGMENTED" t={t} at={a} />{strip}
        <Shadowed><rect x={110} y={330} width={860} height={560} rx={28} fill="#fff" stroke={STEP_C[4]} strokeWidth={6} /></Shadowed>
        <text x={150} y={390} className="sd-b" fontSize={28} letterSpacing={3} fill={STEP_C[4]}>PROMPT</text>
        {MAP.filter((p) => p.near).map((p, i) => {
          const u = out(clamp((t - T("gen.0", .08 + i * .14)) / .3));
          return u > 0 && <g key={p.l} opacity={u} transform={`translate(${(1 - u) * -200} 0)`}><Chunk x={150} y={420 + i * 112} w={780} h={96} label={`Context ${i + 1}: ${p.l}`} hot /></g>;
        })}
        {t > T("gen.0", .5) && <g opacity={fade(t, T("gen.0", .5))} transform={`translate(${(1 - out(clamp((t - T("gen.0", .5)) / .3))) * 200} 0)`}>
          <rect x={150} y={770} width={780} height={90} rx={20} fill="#2b2a27" />
          <text x={180} y={827} className="sd-ui" fontSize={32} fill="#f4f1ea">Question: Plassey ki ladai kab hui?</text>
        </g>}
      </g>;
    }
    const a = at("gen.1"), u = P("gen.1", .05, .6);
    return <g>
      <Kicker text="YEH LIKHNA = GENERATION" t={t} at={a} />{strip}
      <Chat title="AI · sirf in 3 pages se">
        <rect x={290} y={420} width={680} height={84} rx={28} fill="#2b2a27" />
        <text x={318} y={475} className="sd-ui" fontSize={34} fill="#f4f1ea">Plassey ki ladai kab hui?</text>
        <rect x={110} y={540} width={760} height={170} rx={28} fill="#fff" stroke={LINE} strokeWidth={3} />
        <text x={140} y={605} className="ad-m" fontSize={40} fill={TXT}>{typed("23 June 1757 ko.", u)}</text>
        <text x={140} y={665} className="sd-ui" fontSize={30} fill={MUTED}>{typed("Clive ne Siraj-ud-Daulah ko haraya.", (u - .3) / .7)}</text>
        {u > .95 && <g opacity={fade(t, T("gen.1", .62))}>
          <rect x={140} y={740} width={330} height={62} rx={31} fill="#e9efff" /><text x={305} y={781} textAnchor="middle" className="sd-b" fontSize={28} fill={BLUE}>📄 source: p.142</text>
          <rect x={490} y={740} width={140} height={62} rx={31} fill="#efece3" /><text x={560} y={781} textAnchor="middle" className="sd-b" fontSize={24} letterSpacing={2} fill={MUTED}>DEMO</text>
        </g>}
      </Chat>
    </g>;
  };

  // ---------- payoff: laao, jodo, likho; 800 → 3 pages ----------
  const payoffScene = () => {
    if (is("payoff.0")) {
      const a = at("payoff.0"), ROWS: [string, string, string, string][] = [["Laao", "R", "etrieval", STEP_C[3]], ["Jodo", "A", "ugmented", STEP_C[4]], ["Likho", "G", "eneration", STEP_C[5]]];
      return <g>
        <Kicker text="YAHI HAI RAG" t={t} at={a} />
        {ROWS.map(([hi, L, rest, c], i) => (
          <Pop key={hi} x={540} y={400 + i * 175} t={t} at={T("payoff.0", .02 + i * .18)}>
            <rect x={110} y={330 + i * 175} width={860} height={140} rx={30} fill={c} />
            <text x={180} y={425 + i * 175} className="ad-m" fontSize={84} fill="#fff">{hi}</text>
            <text x={560} y={422 + i * 175} className="ad-m" fontSize={60} fill="#fff" opacity={.95}>= <tspan fontSize={74}>{L}</tspan><tspan fontSize={44}>{rest}</tspan></text>
          </Pop>))}
      </g>;
    }
    const a = at("payoff.1"), n = Math.round(lerp(800, 3, out(P("payoff.1", .05, .45))));
    return <g>
      <Kicker text="ISLIYE JAWAB TURANT" t={t} at={a} />
      <text x={540} y={560} textAnchor="middle" className="ad-m" fontSize={260} fill={n > 3 ? RED : GREEN}>{n}</text>
      <text x={540} y={660} textAnchor="middle" className="ad-m" fontSize={70} fill={INK}>pages</text>
      {n === 3 && <Pop x={540} y={830} t={t} at={T("payoff.1", .5)}>
        <rect x={250} y={770} width={580} height={120} rx={60} fill={NEON} stroke={INK} strokeWidth={5} />
        <text x={540} y={850} textAnchor="middle" className="ad-m" fontSize={60} fill={INK}>⚡ jawab turant</text>
      </Pop>}
    </g>;
  };

  // ---------- CTA: open question, then Comment RAG ----------
  const ctaScene = () => {
    if (is("cta.0")) {
      const a = at("cta.0");
      return <g>
        <Kicker text="INTERVIEWER KA NEXT SAWAAL" t={t} at={a} />
        {["Mughal art", "Harappa", "Ashoka"].map((l, i) => {
          const u = out(clamp((t - T("cta.0", .05 + i * .1)) / .3));
          return u > 0 && <g key={l} opacity={u} transform={`translate(0 ${(1 - u) * -80})`}><Chunk x={90 + i * 310} y={340} w={280} h={110} label={l} bad /></g>;
        })}
        {t > T("cta.0", .35) && <Stamp x={540} y={560} text="3 CHUNKS GALAT?" t={t} at={T("cta.0", .35)} c={RED} size={64} rot={-4} />}
        {t > T("cta.0", .6) && <text x={540} y={820} textAnchor="middle" className="ad-m" fontSize={110} fill={INK} opacity={fade(t, T("cta.0", .6))}>Fix kaise?</text>}
      </g>;
    }
    const pulse = 1 + Math.sin(t * 6) * .03;
    return <g>
      <text x={540} y={300} textAnchor="middle" className="ad-m" fontSize={100} fill={INK} opacity={fade(t, at("cta.1"))}>Comment</text>
      <Pop x={540} y={460} t={t} at={at("cta.1") + .15}>
        <g transform={`translate(540 460) scale(${pulse}) translate(-540 -460)`}>
          <rect x={290} y={360} width={500} height={200} rx={100} fill={ORANGE} />
          <text x={540} y={500} textAnchor="middle" className="ad-m" fontSize={130} fill="#fff" letterSpacing={8}>RAG</text>
        </g>
      </Pop>
      <Pill x={540} y={660} text="poora RAG design guide" size={42} t={t} at={T("cta.1", .45)} />
      <Pop x={540} y={830} t={t} at={is("cta.2") ? at("cta.2") : T("cta.1", .8)}>
        <g transform="translate(400 830)"><path d="M -40 0 L 44 -36 L 20 40 L 6 10 Z" fill={INK} /><path d="M 6 10 L 44 -36" stroke="#fff" strokeWidth={4} /></g>
        <text x={470} y={852} className="ad-m" fontSize={64} fill={INK}>in your DM</text>
      </Pop>
    </g>;
  };

  const sceneRanges: [string, string, () => ReactNode][] = [["hook.0", "hook.1", hookScene], ["answer.0", "answer.1", answerScene],
    ["problem.0", "problem.2", problemScene], ["index.0", "index.3", indexScene], ["query.0", "query.3", queryScene],
    ["gen.0", "gen.1", genScene], ["payoff.0", "payoff.1", payoffScene], ["cta.0", "cta.2", ctaScene]];

  return <article id="reel-frame" className="reel ad sd">
    <svg className="en-svg" viewBox="0 0 1080 1920" role="img" aria-label="A cartoon developer with glasses, a beard and a blue sudoengineer.ai tee explains RAG, Retrieval Augmented Generation, with one example: an 800-page History book is cut into chunks, each chunk becomes numbers (an embedding) stored in a vector database; the question 'When was the Battle of Plassey?' also becomes numbers, the 3 nearest chunks are retrieved, added to the prompt, and the AI writes the answer with a source.">
      <defs>
        <filter id="rg-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity=".16" /></filter>
        <marker id="rg-arrow" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={4} markerHeight={4} orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={INK} /></marker>
      </defs>
      {sceneRanges.map(([f, to, draw]) => { const o = O(f, to); return o > 0 ? <g key={f} opacity={o}>{draw()}</g> : null; })}
      <Puppet cues={cues} t={t} mouth={mouth} x={-65} y={-28} scale={1.12} />
    </svg>
    <div className="ad-cap"><p>{caption}</p></div>
    <div className="ad-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
  </article>;
}
