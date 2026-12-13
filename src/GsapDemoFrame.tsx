import { useMemo, type ReactNode } from "react";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { Puppet, type PoseName } from "./motion/Puppet";
import { gsapKeyTimes } from "./gsapModel";
import mouthData from "./data/gsap-skills-mouth.json";
import { CrossMark, Kicker, NEON, Pill, Pop, Stamp, fade } from "./AvatarDemoFrame";
import "./emailNotes.css";
import "./avatarDemo.css";
import "./skillsDemo.css";
import "./gsapDemo.css";

// GSAP skills Short (slug gsap-skills): the locked avatar at the bottom, one idea at a time on top.
// The demo footage is the real portfolio site (Short-gsap-skills/demo-site), captured frame by frame with a fake
// clock into public/generated/footage/gsap-skills/{desk,port}/NNNNN.jpg (30 fps). The person and numbers in it
// are sample data, tagged DEMO on screen. No emojis: every icon is drawn.
const INK = "#111", SOFT = "#77797e", RED = "#e23b2e", GREEN = "#2a9d4b", ORANGE = "#d97757";
const CREAM = "#faf9f5", LINE = "#e3dfd3", TXT = "#1f1e1d", MUTED = "#6f6b62";
const DARK = "#0c0c11", DARK2 = "#16161d", DTXT = "#e8e8ef", DMUT = "#8a8a99", LIME = "#c6ff3d", CYAN = "#3de0ff", GSAPG = "#0ae448";
const FOOT = "/generated/footage/gsap-skills", FOOT_FRAMES = 1050;

const typed = (s: string, u: number) => s.slice(0, Math.round(s.length * clamp(u)));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const footSrc = (clip: "desk" | "port", sec: number) => `${FOOT}/${clip}/${String(Math.max(0, Math.min(FOOT_FRAMES - 1, Math.round(sec * 30)))).padStart(5, "0")}.jpg`;
const Shadowed = ({ children }: { children: ReactNode }) => <g filter="url(#gs-shadow)">{children}</g>;
const fmtK = (v: number) => v >= 1000 ? (v / 1000).toFixed(1) + "K" : String(Math.round(v));

function Check({ x, y, r = 20, c = GREEN }: { x: number; y: number; r?: number; c?: string }) {
  return <g><circle cx={x} cy={y} r={r} fill={c} /><path d={`M ${x - r * .45} ${y} L ${x - r * .1} ${y + r * .35} L ${x + r * .5} ${y - r * .35}`} stroke="#fff" strokeWidth={r * .26} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>;
}
const StarIcon = ({ x, y, s = 1, c = GOLD_STAR }: { x: number; y: number; s?: number; c?: string }) =>
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -20 L5.9 -6.5 L20 -6.2 L9.2 3.2 L12.4 17.5 L0 9.8 L-12.4 17.5 L-9.2 3.2 L-20 -6.2 L-5.9 -6.5 Z" fill={c} />;
const GOLD_STAR = "#e3b341";
const RepoIcon = ({ x, y, c = MUTED }: { x: number; y: number; c?: string }) =>
  <g transform={`translate(${x} ${y})`} fill="none" stroke={c} strokeWidth={4} strokeLinejoin="round"><path d="M -14 -18 L 14 -18 L 14 14 L -8 14 Q -14 14 -14 8 Z" /><path d="M -14 8 Q -14 2 -8 2 L 14 2" /></g>;
const LockIcon = ({ x, y, open = 0, c = INK }: { x: number; y: number; open?: number; c?: string }) =>
  <g transform={`translate(${x} ${y})`}><path d={`M -10 -4 L -10 -14 Q -10 -26 0 -26 Q 10 -26 10 -14 L 10 ${-4 - open * 10}`} fill="none" stroke={c} strokeWidth={5} transform={`translate(${open * 9} 0)`} /><rect x={-15} y={-6} width={30} height={24} rx={5} fill={c} /></g>;
const Plane = ({ x, y, s = 1, c = INK }: { x: number; y: number; s?: number; c?: string }) =>
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M -40 0 L 44 -36 L 20 40 L 6 10 Z" fill={c} /><path d="M 6 10 L 44 -36" stroke="#fff" strokeWidth={4} /></g>;

/** Dark browser / app window chrome. Content area starts 50px below y. */
function DarkWin({ x, y, w, h, title, url }: { x: number; y: number; w: number; h: number; title?: string; url?: string }) {
  return <g>
    <Shadowed><rect x={x} y={y} width={w} height={h} rx={22} fill={DARK} stroke="#2a2a33" strokeWidth={3} /></Shadowed>
    <path d={`M ${x} ${y + 22} Q ${x} ${y} ${x + 22} ${y} L ${x + w - 22} ${y} Q ${x + w} ${y} ${x + w} ${y + 22} L ${x + w} ${y + 50} L ${x} ${y + 50} Z`} fill="#1b1b23" />
    {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={x + 30 + i * 26} cy={y + 25} r={8} fill={c} />)}
    {url && <g><rect x={x + 130} y={y + 11} width={w - 260} height={28} rx={14} fill="#26262f" />
      <text x={x + w / 2} y={y + 32} textAnchor="middle" className="gs-mono" fontSize={18} fill={DMUT}>{url}</text></g>}
    {title && <text x={x + 120} y={y + 33} className="gs-mono" fontSize={20} fill={DMUT}>{title}</text>}
  </g>;
}
/** A GitHub-style repo card (drawn, not a screenshot). */
function RepoCard({ x, y, w = 900, owner, name, desc, stars, badge, t, at }: { x: number; y: number; w?: number; owner: string; name: string; desc: string; stars: number; badge?: string; t: number; at: number }) {
  return <Pop x={x + w / 2} y={y + 150} t={t} at={at}>
    <Shadowed><rect x={x} y={y} width={w} height={300} rx={26} fill="#fff" stroke={LINE} strokeWidth={3} /></Shadowed>
    <RepoIcon x={x + 56} y={y + 70} />
    <text x={x + 90} y={y + 82} className="sd-b" fontSize={40} fill="#0969da">{owner} / <tspan fontWeight={800}>{name}</tspan></text>
    {badge && <g><rect x={x + w - 230} y={y + 46} width={190} height={50} rx={25} fill="none" stroke={GREEN} strokeWidth={3} />
      <text x={x + w - 135} y={y + 80} textAnchor="middle" className="sd-b" fontSize={26} fill={GREEN}>{badge}</text></g>}
    <text x={x + 56} y={y + 150} className="sd-ui" fontSize={30} fill={MUTED}>{desc}</text>
    <StarIcon x={x + 78} y={y + 236} s={1.5} />
    <text x={x + 120} y={y + 254} className="ad-m" fontSize={58} fill={INK}>{fmtK(stars)}</text>
    <text x={x + 120 + fmtK(stars).length * 40 + 20} y={y + 252} className="sd-b" fontSize={30} fill={SOFT}>stars</text>
  </Pop>;
}

// ---------- footage cut lists (seconds in the captured site timeline) ----------
// 0–5.7 Claude terminal + curtain, 5.7–8 name assembles, 9–11.5 explodes, 11.5–15.5 stats, 15.5–17 marquee,
// 18–27 six cards stack, 27–30 languages donut, 31–35 contact.
const RESULT_CUTS: [number, number][] = [[6.2, 11.0], [11.9, 15.4], [18.4, 26.6], [27.4, 30.0], [31.2, 34.6]];
const cutAt = (cuts: [number, number][], u: number) => {
  const total = cuts.reduce((s, [a, b]) => s + b - a, 0);
  let left = clamp(u) * total;
  for (const [a, b] of cuts) { if (left <= b - a) return a + left; left -= b - a; }
  return cuts[cuts.length - 1][1];
};

interface Shot { clip: "desk" | "port"; sec: number; x: number; y: number; w: number; h: number; o: number; r?: string }

export function GsapDemoFrame({ timeline, frame }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const { segs, A, N, live } = useMemo(() => gsapKeyTimes(timeline), [timeline]);
  const t = frame / timeline.fps;
  const timed = timeline.beats[beatAt(timeline, frame)];
  const lf = frame - timed.startFrame;
  const env = (mouthData as Record<string, number[]>)[timed.id] ?? [];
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
  const shots: Shot[] = [];

  const cue = (key: string, dt: number, p: PoseName): [number, PoseName] | null => A[key] === Infinity ? null : [A[key] + dt, p];
  const cues = ([
    [0, "explain"], cue("hook.0", .2, "pointR"), cue("hook.1", 0, "handsUp"),
    cue("wow.0", 0, "one"), cue("wow.1", 0, "two"), cue("wow.2", 0, "three"),
    cue("gsap.0", 0, "explain"), cue("gsap.1", 0, "pointR"), cue("free.0", 0, "shrug"), cue("free.1", 0, "handsUp"),
    cue("official.0", 0, "explain"), cue("official.1", 0, "thumb"),
    cue("why.0", 0, "shrug"), cue("why.1", 0, "wag"), cue("why.2", 0, "pointR"), cue("why.3", 0, "wag"),
    cue("rules.0", 0, "explain"), cue("rules.1", 0, "one"), cue("rules.2", 0, "two"), cue("rules.3", 0, "three"),
    cue("eight.0", 0, "five"), cue("eight.1", 0, "explain"), cue("install.0", 0, "one"), cue("install.1", 0, "pointR"), cue("install.2", 0, "thumb"),
    cue("plugin.0", 0, "shrug"), cue("plugin.1", 0, "explain"),
    cue("magic.0", 0, "handsUp"), cue("magic.1", 0, "explain"), cue("magic.2", 0, "pointR"),
    cue("how.0", 0, "one"), cue("how.1", 0, "three"), cue("result.0", 0, "handsUp"), cue("result.1", 0, "thumb"),
    cue("cta.0", 0, "one"), cue("cta.1", 0, "explain"), cue("cta.2", 0, "pointR"), cue("cta.3", 0, "thumb"), cue("cta.4", 0, "wave"),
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

  // ---------- hook + wow: the real site in a browser window ----------
  const WIN = { x: 60, y: 330, w: 960, h: 650 };
  const siteScene = () => {
    const aH = at("hook.0"), eH = A["wow.0"];
    let sec: number;
    if (t < eH) sec = .2 + (t - aH) / Math.max(.5, eH - aH) * 8.4;
    else if (t < A["wow.1"]) sec = lerp(8.6, 11.4, P("wow.0"));
    else if (t < A["wow.2"]) sec = lerp(18.2, 26.6, P("wow.1"));
    else sec = lerp(13.2, 15.5, P("wow.2"));
    shots.push({ clip: "desk", sec, x: WIN.x + 3, y: WIN.y + 50, w: WIN.w - 6, h: WIN.h - 53, o: 1, r: "0 0 20px 20px" });
    const inWow = t >= eH;
    const chips: [string, string][] = [["wow.0", "Particle name"], ["wow.1", "3D card stack"], ["wow.2", "Live graph"]];
    return <g>
      {!inWow ? <g>
        <Kicker text="EK SKILL KE SAATH" t={t} at={-1} />
        <Pop x={300} y={265} t={t} at={-1}>
          <rect x={90} y={228} width={420} height={70} rx={35} fill={INK} />
          <RepoIcon x={135} y={265} c={NEON} />
          <text x={165} y={276} className="gs-mono" fontSize={28} fill={NEON}>github.com/aarav-dev</text>
        </Pop>
        <path d="M 540 263 L 610 263" stroke={INK} strokeWidth={9} markerEnd="url(#gs-arrow)" opacity={fade(t, T("hook.0", .3))} />
        <Pill x={815} y={276} text="Portfolio" size={40} t={t} at={T("hook.0", .4)} fill={LIME} c={INK} />
      </g> : <g>
        <Kicker text="SCROLL = STORY" t={t} at={eH} />
        {chips.map(([k, label], i) => {
          const on = t >= A[k];
          return <Pop key={k} x={200 + i * 340} y={262} t={t} at={A[k] - .05}>
            <rect x={45 + i * 340} y={226} width={310} height={70} rx={35} fill={on ? INK : "#fff"} stroke={on ? INK : LINE} strokeWidth={3} />
            <text x={200 + i * 340} y={272} textAnchor="middle" className="ad-m" fontSize={30} fill={on ? NEON : SOFT}>{label}</text>
          </Pop>;
        })}
      </g>}
      <DarkWin x={WIN.x} y={WIN.y} w={WIN.w} h={WIN.h} url="aarav.dev" />
    </g>;
  };

  // ---------- gsap: who made the skill ----------
  const gsapScene = () => {
    const a = at("gsap.0"), s1 = A["gsap.1"];
    const stars = 32149 * out(P("gsap.1", .2, .8));
    return <g>
      <Kicker text="KAUN HAI GSAP?" t={t} at={a} />
      <Pop x={540} y={400} t={t} at={a + .1}>
        <rect x={250} y={250} width={580} height={250} rx={40} fill={INK} />
        <text x={540} y={420} textAnchor="middle" className="ad-m" fontSize={170} fill={GSAPG} letterSpacing={6}>GSAP</text>
      </Pop>
      <text x={540} y={570} textAnchor="middle" className="ad-p" fontSize={40} fill={SOFT} opacity={fade(t, a + .4)}>web animations ki library</text>
      {t >= s1 && <RepoCard x={90} y={630} owner="greensock" name="GSAP" desc="JavaScript animation library" stars={stars} t={t} at={s1} />}
    </g>;
  };

  // ---------- free: paid Club plugins, Webflow, now free ----------
  const freeScene = () => {
    const a = at("free.0"), s1 = A["free.1"], open = out(P("free.1", .35, .6));
    const PLUG = ["SplitText", "MorphSVG", "DrawSVG"];
    return <g>
      <Kicker text={t < s1 ? "PEHLE" : "AB"} t={t} at={t < s1 ? a : s1} />
      <Pop x={540} y={450} t={t} at={a + .05}>
        <Shadowed><rect x={120} y={250} width={840} height={420} rx={32} fill="#fff" stroke={LINE} strokeWidth={3} /></Shadowed>
        <text x={180} y={330} className="ad-m" fontSize={52} fill={INK}>Club GSAP</text>
        <text x={180} y={380} className="sd-ui" fontSize={30} fill={MUTED}>bonus plugins, paid membership</text>
        {PLUG.map((p, i) => {
          const u = clamp(open * 1.6 - i * .25), c = u > .5 ? GREEN : INK;
          return <g key={p}>
            <rect x={180 + i * 250} y={450} width={220} height={150} rx={24} fill={u > .5 ? "#e9f8ef" : "#f3f1ea"} stroke={c} strokeWidth={4} />
            {u > .5 ? <Check x={290 + i * 250} y={500} r={24} /> : <LockIcon x={290 + i * 250} y={502} open={u * 2} c={INK} />}
            <text x={290 + i * 250} y={572} textAnchor="middle" className="sd-b" fontSize={30} fill={c}>{p}</text>
          </g>;
        })}
      </Pop>
      {t < s1 && <Stamp x={800} y={300} text="PAID" t={t} at={T("free.0", .45)} c={RED} size={60} rot={8} />}
      {t >= s1 && <g>
        <Pop x={540} y={760} t={t} at={s1}>
          <rect x={230} y={712} width={620} height={90} rx={45} fill={INK} />
          <text x={540} y={772} textAnchor="middle" className="ad-m" fontSize={44} fill="#fff">Webflow <tspan fill={NEON}>+</tspan> GSAP</text>
        </Pop>
        <Stamp x={800} y={300} text="FREE" t={t} at={T("free.1", .55)} c={GREEN} size={72} rot={-8} />
        {t > T("free.1", .72) && <g opacity={fade(t, T("free.1", .72))}>
          <Check x={330} y={880} r={26} />
          <text x={370} y={895} className="ad-m" fontSize={44} fill={INK}>Commercial use bhi</text>
        </g>}
      </g>}
    </g>;
  };

  // ---------- official: greensock/gsap-skills ----------
  const officialScene = () => {
    const a = at("official.0"), s1 = A["official.1"];
    const stars = 19837 * out(P("official.1", .05, .7));
    const tools = ["Claude Code", "Cursor", "Codex", "Copilot"];
    return <g>
      <Kicker text="OFFICIAL SKILLS" t={t} at={a} />
      <RepoCard x={90} y={260} owner="greensock" name="gsap-skills" desc="Official AI skills for GSAP" stars={t >= s1 ? stars : 0} badge="Official" t={t} at={a + .05} />
      {tools.map((n, i) => <Pill key={n} x={[200, 470, 690, 900][i]} y={720} text={n} size={34} t={t} at={T("official.0", .45 + i * .1)} />)}
      <text x={540} y={860} textAnchor="middle" className="ad-p" fontSize={38} fill={SOFT} opacity={fade(t, T("official.0", .8))}>ek hi skill, har AI tool mein</text>
    </g>;
  };

  // ---------- why: AI can write outdated GSAP ----------
  const whyScene = () => {
    if (is("why.0")) {
      const a = at("why.0");
      return <g>
        <Kicker text="SAWAAL" t={t} at={a} />
        <Pop x={540} y={520} t={t} at={a + .05}>
          <Shadowed><rect x={110} y={330} width={860} height={300} rx={40} fill="#fff" stroke={LINE} strokeWidth={3} /></Shadowed>
          <path d="M 200 628 L 180 700 L 270 628 Z" fill="#fff" />
          <text x={540} y={460} textAnchor="middle" className="ad-m" fontSize={58} fill={INK}>Claude to pehle se</text>
          <text x={540} y={545} textAnchor="middle" className="ad-m" fontSize={58} fill={INK}>GSAP <tspan fill={ORANGE}>likh leta hai?</tspan></text>
        </Pop>
      </g>;
    }
    if (is("why.1")) {
      const a = at("why.1"), pull = out(P("why.1", .3, .75));
      return <g>
        <Kicker text="PURANI DOCS" t={t} at={a} />
        {[0, 1, 2].map((i) => <g key={i} transform={`rotate(${(i - 1) * 5} 300 560)`} opacity={fade(t, a + i * .1)}>
          <rect x={160 + i * 14} y={360 + i * 10} width={280} height={360} rx={14} fill="#efe3c4" stroke="#cdb989" strokeWidth={3} />
          {[0, 1, 2, 3, 4].map((j) => <rect key={j} x={190 + i * 14} y={410 + i * 10 + j * 50} width={220 - j * 20} height={14} rx={7} fill="#d3c094" />)}
        </g>)}
        <text x={300} y={800} textAnchor="middle" className="ad-m" fontSize={44} fill="#9a7b3c" opacity={fade(t, a + .2)}>2021 ki docs</text>
        <path d="M 470 540 L 600 540" stroke={INK} strokeWidth={10} markerEnd="url(#gs-arrow)" opacity={pull} />
        <g opacity={pull}>
          <rect x={630} y={400} width={360} height={300} rx={24} fill={DARK} />
          {["gsap.to(box, {", "  width: 600,", "  ...", "})"].map((l, i) => <text key={i} x={660} y={470 + i * 52} className="gs-mono" fontSize={30} fill={i === 1 ? "#ff8a80" : DTXT}>{l}</text>)}
        </g>
        <text x={810} y={780} textAnchor="middle" className="ad-m" fontSize={44} fill={INK} opacity={pull}>AI ka code</text>
      </g>;
    }
    if (is("why.2")) {
      const a = at("why.2");
      const lines = ["# .npmrc", "//npm.greensock.com/", "  :_authToken=a1b2...", "@gsap:registry=", "  https://npm.greensock.com"];
      return <g>
        <Kicker text="PAID PLUGIN KA TOKEN" t={t} at={a} />
        <Pop x={540} y={540} t={t} at={a + .05}>
          <Shadowed><rect x={110} y={320} width={860} height={430} rx={28} fill={DARK} /></Shadowed>
          {lines.map((l, i) => <text key={i} x={160} y={400 + i * 70} className="gs-mono" fontSize={38} fill={i ? DTXT : DMUT}>{typed(l, P("why.2", i * .08, i * .08 + .2))}</text>)}
        </Pop>
        {t > T("why.2", .5) && <g><CrossMark x={890} y={340} r={60} />
          <Stamp x={540} y={860} text="OUTDATED" t={t} at={T("why.2", .55)} c={RED} size={70} rot={-5} /></g>}
      </g>;
    }
    const a = at("why.3"), u = P("why.3", .1, .9);
    const stutter = Math.floor(u * 7) / 7;
    return <g>
      <Kicker text="WIDTH ANIMATE KARNA" t={t} at={a} />
      <Pop x={540} y={400} t={t} at={a + .05}>
        <rect x={110} y={330} width={860} height={120} rx={24} fill={DARK} />
        <text x={150} y={408} className="gs-mono" fontSize={40} fill={DTXT}>gsap.to(box, {"{"} <tspan fill="#ff8a80">width</tspan>: 800 {"}"})</text>
      </Pop>
      <g opacity={fade(t, a + .2)}>
        <rect x={110} y={520} width={860} height={160} rx={24} fill="#fff" stroke={LINE} strokeWidth={3} />
        <rect x={140} y={550} width={100 + stutter * 700} height={100} rx={16} fill={RED} />
        <text x={540} y={760} textAnchor="middle" className="ad-p" fontSize={36} fill={SOFT}>har frame pe layout dobara</text>
      </g>
      {t > T("why.3", .55) && <Stamp x={540} y={880} text="JANKY" t={t} at={T("why.3", .55)} c={RED} size={70} rot={4} />}
    </g>;
  };

  // ---------- rules: SKILL.md ----------
  const rulesScene = () => {
    const a = at("rules.0");
    const RULES: [string, string, string][] = [["rules.1", "x / y / scale, not width", "60 FPS"], ["rules.2", "useGSAP() cleanup", "React"], ["rules.3", "prefers-reduced-motion", "motion off"]];
    const slide = (t * .8) % 1;
    return <g>
      <Kicker text="GSAP TEAM KE RULES" t={t} at={a} />
      <Pop x={540} y={600} t={t} at={a + .05}>
        <Shadowed><rect x={90} y={250} width={900} height={720} rx={30} fill="#fff" stroke={LINE} strokeWidth={3} /></Shadowed>
        <rect x={90} y={250} width={900} height={90} rx={30} fill="#f3f1ea" /><rect x={90} y={300} width={900} height={40} fill="#f3f1ea" />
        <text x={140} y={310} className="gs-mono" fontSize={32} fill={MUTED}>gsap-skills / SKILL.md</text>
      </Pop>
      {RULES.map(([k, rule, tag], i) => {
        const on = t >= A[k] - .05;
        return on && <g key={k} opacity={fade(t, A[k] - .05, .25)} transform={`translate(${(1 - out(fade(t, A[k] - .05, .35))) * -40} 0)`}>
          <Check x={160} y={420 + i * 170} r={30} />
          <text x={215} y={432 + i * 170} className="gs-mono" fontSize={38} fill={INK}>{rule}</text>
          <rect x={215} y={460 + i * 170} width={tag.length * 22 + 40} height={52} rx={26} fill={INK} />
          <text x={235} y={496 + i * 170} className="sd-b" fontSize={30} fill={NEON}>{tag}</text>
          {i === 0 && <rect x={650 + Math.sin(slide * Math.PI * 2) * 120} y={470} width={70} height={70} rx={14} fill={GREEN} />}
        </g>;
      })}
    </g>;
  };

  // ---------- eight skills ----------
  const eightScene = () => {
    const a = at("eight.0"), s1 = A["eight.1"];
    const NAMES = ["gsap-core", "gsap-timeline", "gsap-scrolltrigger", "gsap-plugins", "gsap-utils", "gsap-react", "gsap-performance", "gsap-frameworks"];
    const hot = t >= s1 ? ["gsap-plugins", "gsap-scrolltrigger"] : [];
    const word = "Hello", u = P("eight.1", .05, .5), d = P("eight.1", .35, .85);
    return <g>
      <Kicker text="8 SKILLS" t={t} at={a} />
      {NAMES.map((n, i) => {
        const x = 90 + (i % 2) * 460, y = 240 + Math.floor(i / 2) * 115, h = hot.includes(n);
        return <Pop key={n} x={x + 210} y={y + 45} t={t} at={a + .1 + i * .12}>
          <rect x={x} y={y} width={440} height={92} rx={20} fill={h ? INK : "#fff"} stroke={h ? INK : LINE} strokeWidth={3} />
          <text x={x + 220} y={y + 58} textAnchor="middle" className="gs-mono" fontSize={33} fill={h ? NEON : INK}>{n}</text>
        </Pop>;
      })}
      {t >= s1 && <g opacity={fade(t, s1)}>
        <rect x={90} y={720} width={280} height={230} rx={24} fill={DARK} />
        {word.split("").map((ch, i) => { const k = clamp(u * 1.8 - i * .15); return <text key={i} x={130 + i * 44} y={850 + (1 - out(k)) * 60} className="gs-mono" fontSize={70} fontWeight={800} fill={LIME} opacity={k}>{ch}</text>; })}
        <rect x={400} y={720} width={280} height={230} rx={24} fill={DARK} />
        <path d="M 540 770 L 540 860 M 510 860 L 570 860 M 540 860 L 540 900" stroke={CYAN} strokeWidth={10} strokeLinecap="round" />
        <circle cx={540} cy={770} r={22} fill={CYAN} />
        <text x={540} y={935} textAnchor="middle" className="gs-mono" fontSize={22} fill={DMUT}>pin</text>
        <rect x={710} y={720} width={280} height={230} rx={24} fill={DARK} />
        <path d="M 740 900 C 790 740, 860 960, 900 800 S 960 760, 965 760" fill="none" stroke="#ff7a45" strokeWidth={8} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - d} />
      </g>}
    </g>;
  };

  // ---------- install: one command ----------
  const installScene = () => {
    const a = at("install.0"), s1 = A["install.1"], s2 = A["install.2"];
    const cmd1 = "npx skills add", cmd2 = "https://github.com/greensock/gsap-skills";
    const ty = P("install.1", 0, .45);
    const NAMES = ["gsap-core", "gsap-timeline", "gsap-scrolltrigger", "gsap-plugins", "gsap-utils", "gsap-react", "gsap-performance", "gsap-frameworks"];
    const done = t >= s1 ? clamp((P("install.1", .5, .95)) * 8) : 0;
    return <g>
      <Kicker text="INSTALL · 1 COMMAND" t={t} at={a} />
      <DarkWin x={60} y={240} w={960} h={630} title="terminal" />
      <text x={100} y={340} className="gs-mono" fontSize={34} fill={DTXT}><tspan fill={LIME}>$ </tspan>{t >= s1 ? typed(cmd1 + " " + cmd2, ty).slice(0, cmd1.length) : ""}</text>
      <text x={130} y={392} className="gs-mono" fontSize={30} fill={CYAN}>{t >= s1 ? typed(cmd1 + " " + cmd2, ty).slice(cmd1.length + 1) : ""}</text>
      {t < s1 && (Math.floor(t * 3) % 2 === 0) && <rect x={136} y={312} width={18} height={34} fill={LIME} />}
      {NAMES.map((n, i) => i < done && <g key={n}>
        <Check x={115 + (i % 2) * 450} y={460 + Math.floor(i / 2) * 90} r={20} />
        <text x={150 + (i % 2) * 450} y={472 + Math.floor(i / 2) * 90} className="gs-mono" fontSize={30} fill={DTXT}>{n}</text>
      </g>)}
      {t >= s2 && ["Claude Code", "Cursor", "Codex"].map((n, i) => <Pill key={n} x={[260, 540, 800][i]} y={955} text={n} size={34} t={t} at={s2 + i * .15} />)}
    </g>;
  };

  // ---------- plugin: Claude Code marketplace ----------
  const pluginScene = () => {
    const a = at("plugin.0"), s1 = A["plugin.1"];
    const l1 = "/plugin marketplace add greensock/gsap-skills", l2 = "/plugin install gsap-skills@gsap-skills";
    const u1 = P("plugin.1", 0, .35), u2 = P("plugin.1", .45, .8);
    return <g>
      <Kicker text="CLAUDE CODE PLUGIN" t={t} at={a} />
      <DarkWin x={60} y={260} w={960} h={600} title="Claude Code" />
      <rect x={100} y={350} width={880} height={90} rx={18} fill={DARK2} stroke="#2a2a33" strokeWidth={2} />
      <text x={130} y={407} className="gs-mono" fontSize={30} fill={DTXT}><tspan fill={ORANGE}>&gt; </tspan>{t >= s1 ? typed(l1, u1) : ""}</text>
      {u1 >= 1 && <g><Check x={130} y={500} r={18} /><text x={162} y={510} className="gs-mono" fontSize={28} fill={DMUT}>marketplace added</text></g>}
      {t >= s1 && u2 > 0 && <g>
        <rect x={100} y={560} width={880} height={90} rx={18} fill={DARK2} stroke="#2a2a33" strokeWidth={2} />
        <text x={130} y={617} className="gs-mono" fontSize={30} fill={DTXT}><tspan fill={ORANGE}>&gt; </tspan>{typed(l2, u2)}</text>
      </g>}
      {u2 >= 1 && <g><Check x={130} y={710} r={18} /><text x={162} y={720} className="gs-mono" fontSize={28} fill={DMUT}>gsap-skills installed</text></g>}
      {t < s1 && <Pop x={540} y={620} t={t} at={a + .2}><text x={540} y={640} textAnchor="middle" className="ad-m" fontSize={64} fill={DTXT}>plugin?</text></Pop>}
    </g>;
  };

  // ---------- magic: one prompt ----------
  const magicScene = () => {
    if (is("magic.0")) {
      const a = at("magic.0");
      return <g>
        <Pop x={540} y={520} t={t} at={a + .05}>
          <text x={540} y={500} textAnchor="middle" className="ad-m" fontSize={130} fill={INK}>Ab asli</text>
          <text x={540} y={650} textAnchor="middle" className="ad-m" fontSize={170} fill={ORANGE}>magic.</text>
        </Pop>
      </g>;
    }
    const a = at("magic.1"), s2 = A["magic.2"];
    const PROMPT = ["Meri GitHub se portfolio banao.", "Top projects, stats,", "aur crazy animations."];
    const u = t >= s2 ? P("magic.2", 0, .6) : 0, all = PROMPT.join("\n"), shown = typed(all, u).split("\n");
    return <g>
      <Kicker text="1 PROMPT" t={t} at={a} />
      <DarkWin x={60} y={250} w={960} h={700} title="Claude Code" />
      <rect x={100} y={340} width={880} height={250} rx={18} fill={DARK2} stroke="#2a2a33" strokeWidth={2} />
      {shown.map((l, i) => <text key={i} x={130} y={410 + i * 64} className="gs-mono" fontSize={36} fill={DTXT}>{i === 0 && <tspan fill={ORANGE}>&gt; </tspan>}{l}</text>)}
      {t < s2 && (Math.floor(t * 3) % 2 === 0) && <rect x={170} y={382} width={18} height={36} fill={DTXT} />}
      {t >= s2 && [["gsap-scrolltrigger", .68], ["gsap-plugins", .82]].map(([n, f], i) => {
        const on = t > T("magic.2", f as number);
        return on && <g key={n as string} opacity={fade(t, T("magic.2", f as number), .2)}>
          <rect x={100} y={630 + i * 110} width={880} height={84} rx={42} fill="#1d2a12" stroke={LIME} strokeWidth={3} />
          <circle cx={150} cy={672 + i * 110} r={12} fill={LIME} />
          <text x={180} y={684 + i * 110} className="gs-mono" fontSize={32} fill={LIME}>Using skill · {n as string}</text>
        </g>;
      })}
    </g>;
  };

  // ---------- how: code lines glow next to the matching footage ----------
  const howScene = () => {
    const a = at("how.0"), s1 = A["how.1"];
    const CODE: [string, string][] = [["fetch(`api.github.com/users/${user}/repos`)", CYAN], ["scrollTrigger: { pin: true, scrub: 1 }", LIME], ["SplitText.create(title, { type: \"chars\" })", "#ff7a45"], ["drawSVG: 0", "#ff4fa3"]];
    const line = t < s1 ? 0 : 1 + Math.min(2, Math.floor(P("how.1") * 3));
    const sub = t < s1 ? P("how.0") : (P("how.1") * 3) % 1;
    const CLIPS: [number, number][] = [[18.2, 20.6], [11.8, 15.2], [20.8, 23.4], [23.6, 26.6]];
    const [c0, c1] = CLIPS[line];
    const FW = { x: 220, y: 560, w: 640, h: 450 };
    shots.push({ clip: "desk", sec: lerp(c0, c1, sub), x: FW.x + 3, y: FW.y + 50, w: FW.w - 6, h: FW.h - 53, o: 1, r: "0 0 18px 18px" });
    return <g>
      <Kicker text="PIN · SPLIT · DRAW" t={t} at={a} />
      <Pop x={540} y={380} t={t} at={a + .05}>
        <rect x={60} y={230} width={960} height={300} rx={24} fill={DARK} />
        {CODE.map(([c, col], i) => {
          const on = i === line;
          return <g key={i}>
            {on && <rect x={80} y={258 + i * 66} width={920} height={56} rx={12} fill={col} opacity={.16} />}
            {on && <rect x={80} y={258 + i * 66} width={8} height={56} rx={4} fill={col} />}
            <text x={110} y={297 + i * 66} className="gs-mono" fontSize={i === 0 ? 27 : 30} fill={on ? col : DMUT}>{c}</text>
          </g>;
        })}
      </Pop>
      <DarkWin x={FW.x} y={FW.y} w={FW.w} h={FW.h} url="aarav.dev" />
    </g>;
  };

  // ---------- result: full-screen portrait footage ----------
  const resultActive = idx(current) >= idx("result.0") && idx(current) <= idx("result.1");
  if (resultActive) {
    const a = at("result.0"), end = A["cta.0"] ?? timeline.totalFrames / timeline.fps;
    const u = clamp((t - a) / Math.max(1, end - a));
    shots.push({ clip: "port", sec: cutAt(RESULT_CUTS, u), x: 0, y: 0, w: 1080, h: 1920, o: fade(t, a - .05, .25) });
  }

  // ---------- CTA: the rule, then Comment ANIMATE ----------
  const ctaScene = () => {
    if (is("cta.0") || is("cta.1")) {
      const a = at("cta.0"), s1 = A["cta.1"];
      return <g>
        <Kicker text="RULE SIMPLE HAI" t={t} at={a} />
        <Pop x={540} y={400} t={t} at={a + .05}>
          <rect x={110} y={290} width={860} height={200} rx={32} fill={INK} />
          <text x={540} y={375} textAnchor="middle" className="ad-m" fontSize={50} fill="#fff">Library ki</text>
          <text x={540} y={450} textAnchor="middle" className="ad-m" fontSize={58} fill={NEON}>official skill</text>
        </Pop>
        {t >= s1 && <g>
          <path d="M 540 510 L 540 600" stroke={INK} strokeWidth={10} markerEnd="url(#gs-arrow)" opacity={fade(t, s1)} />
          <Pop x={540} y={720} t={t} at={T("cta.1", .35)}>
            <Shadowed><rect x={110} y={620} width={860} height={200} rx={32} fill="#fff" stroke={GREEN} strokeWidth={6} /></Shadowed>
            <Check x={200} y={720} r={36} />
            <text x={570} y={705} textAnchor="middle" className="ad-m" fontSize={50} fill={INK}>code, library wale</text>
            <text x={570} y={775} textAnchor="middle" className="ad-m" fontSize={50} fill={GREEN}>jaisa</text>
          </Pop>
        </g>}
      </g>;
    }
    const a2 = at("cta.2"), pulse = 1 + Math.sin(t * 6) * .03;
    const user = "your-username", u4 = t >= A["cta.4"] ? P("cta.4", .1, .6) : 0;
    return <g>
      <text x={540} y={290} textAnchor="middle" className="ad-m" fontSize={90} fill={INK} opacity={fade(t, a2)}>Comment</text>
      <Pop x={540} y={420} t={t} at={a2 + .12}>
        <g transform={`translate(540 420) scale(${pulse}) translate(-540 -420)`}>
          <rect x={190} y={335} width={700} height={170} rx={85} fill={ORANGE} />
          <text x={540} y={455} textAnchor="middle" className="ad-m" fontSize={104} fill="#fff" letterSpacing={6}>ANIMATE</text>
        </g>
      </Pop>
      {t >= A["cta.3"] && <g>
        {["skill ka link", "prompt", "poore portfolio ka code"].map((l, i) => <g key={l} opacity={fade(t, T("cta.3", .1 + i * .15))}>
          <Check x={250} y={585 + i * 72} r={22} />
          <text x={290} y={598 + i * 72} className="ad-m" fontSize={42} fill={INK}>{l}</text>
        </g>)}
        <Plane x={900} y={650} s={1.2} />
      </g>}
      {t >= A["cta.4"] && <Pop x={540} y={880} t={t} at={A["cta.4"]}>
        <rect x={90} y={828} width={900} height={110} rx={22} fill={DARK} />
        <text x={130} y={898} className="gs-mono" fontSize={34} fill={DTXT}>GITHUB_USER = <tspan fill={LIME}>"{typed(user, u4)}"</tspan></text>
      </Pop>}
    </g>;
  };

  const sceneRanges: [string, string, () => ReactNode][] = [["hook.0", "wow.2", siteScene], ["gsap.0", "gsap.1", gsapScene],
    ["free.0", "free.1", freeScene], ["official.0", "official.1", officialScene], ["why.0", "why.3", whyScene], ["rules.0", "rules.3", rulesScene],
    ["eight.0", "eight.1", eightScene], ["install.0", "install.2", installScene], ["plugin.0", "plugin.1", pluginScene],
    ["magic.0", "magic.2", magicScene], ["how.0", "how.1", howScene], ["cta.0", "cta.4", ctaScene]];
  const drawn = sceneRanges.map(([f, to, draw]) => { const o = O(f, to); return o > 0 ? <g key={f} opacity={o}>{draw()}</g> : null; });

  return <article id="reel-frame" className={`reel ad sd${resultActive ? " gs-dark" : ""}`}>
    <svg className="en-svg" viewBox="0 0 1080 1920" role="img" aria-label="A cartoon developer with glasses, a beard and a blue sudoengineer.ai tee explains GSAP's official Claude skills, then shows a real animated portfolio website that Claude built from a GitHub profile using them.">
      <defs>
        <filter id="gs-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity=".16" /></filter>
        <marker id="gs-arrow" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={4} markerHeight={4} orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={INK} /></marker>
      </defs>
      {drawn}
      {!resultActive && <Puppet cues={cues} t={t} mouth={mouth} x={-65} y={-28} scale={1.12} />}
    </svg>
    {shots.map((s, i) => <img key={i} data-await="" src={footSrc(s.clip, s.sec)} alt="" className="gs-shot"
      style={{ left: s.x, top: s.y, width: s.w, height: s.h, opacity: s.o, borderRadius: s.r }} />)}
    {resultActive && <svg className="gs-mini" viewBox="0 0 1080 1920"><Puppet cues={cues} t={t} mouth={mouth} x={520} y={1010} scale={.5} /></svg>}
    <div className="ad-cap"><p>{caption}</p></div>
    <div className="ad-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
  </article>;
}
