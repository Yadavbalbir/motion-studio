import { useMemo, type ReactNode } from "react";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { Puppet, type PoseName } from "./motion/Puppet";
import { keyTimes } from "./skillsModel";
import mouthData from "./data/claude-skills-mouth.json";
import ytCtaMouth from "./data/claude-skills-yt-cta-mouth.json";
import { Big, Doc, Kicker, Label, Marker, NEON, Pill, Pop, Stamp, Tile, Word, backOut, fade } from "./AvatarDemoFrame";
import "./emailNotes.css";
import "./avatarDemo.css";
import "./skillsDemo.css";

// Claude Skills Short (slug claude-skills): the locked avatar at the bottom, one idea at a time on top. The middle of the
// reel is a recreation of Claude's UI (app settings, the Skills page, Claude Code, a chat that runs a job-hunt skill, a
// browser form, a tracker). It is drawn here, not a screenshot, and carries a small tag saying so.
const INK = "#111", SOFT = "#77797e", RED = "#e23b2e", GOLD = "#d9a514", GREEN = "#2a9d4b";
const ORANGE = "#d97757", CREAM = "#faf9f5", SIDE = "#f1efe7", LINE = "#e3dfd3", TXT = "#1f1e1d", MUTED = "#6f6b62";
const W = { x: 70, y: 232, w: 940, h: 748 };

// ---------- small drawing pieces ----------
const typed = (s: string, u: number) => s.slice(0, Math.round(s.length * clamp(u)));
const ease = (u: number) => u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;

/** Claude's orange spark: rounded rays around a centre. */
function Spark({ x, y, r = 22, c = ORANGE, spin = 0 }: { x: number; y: number; r?: number; c?: string; spin?: number }) {
  const rays = [1, .72, .92, .66, 1, .78, .9, .64, .98, .74, .88, .7];
  return <g transform={`translate(${x} ${y}) rotate(${spin})`} stroke={c} strokeWidth={r * .26} strokeLinecap="round">
    {rays.map((l, i) => { const a = i / rays.length * Math.PI * 2; return <line key={i} x1={Math.cos(a) * r * .18} y1={Math.sin(a) * r * .18} x2={Math.cos(a) * r * l} y2={Math.sin(a) * r * l} />; })}
  </g>;
}
function Shadowed({ children }: { children: ReactNode }) { return <g filter="url(#sd-shadow)">{children}</g>; }
/** A desktop window: rounded body, title bar with traffic lights. */
function Win({ x = W.x, y = W.y, w = W.w, h = W.h, title, dark = false, children, tag }: { x?: number; y?: number; w?: number; h?: number; title?: ReactNode; dark?: boolean; children?: ReactNode; tag?: string }) {
  return <g>
    <Shadowed><rect x={x} y={y} width={w} height={h} rx={26} fill={dark ? "#1b1a18" : CREAM} stroke={dark ? "#33312d" : LINE} strokeWidth={3} /></Shadowed>
    <path d={`M ${x} ${y + 26} Q ${x} ${y} ${x + 26} ${y} L ${x + w - 26} ${y} Q ${x + w} ${y} ${x + w} ${y + 26} L ${x + w} ${y + 58} L ${x} ${y + 58} Z`} fill={dark ? "#262421" : "#efece3"} />
    {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={x + 32 + i * 30} cy={y + 29} r={9} fill={c} />)}
    {title && <g>{title}</g>}
    {tag && <g><rect x={x + w - 196} y={y + 13} width={176} height={34} rx={17} fill={dark ? "#3a3733" : "#e4e0d4"} />
      <text x={x + w - 108} y={y + 37} textAnchor="middle" className="sd-b" fontSize={19} letterSpacing={2} fill={dark ? "#bdb8ad" : MUTED}>{tag}</text></g>}
    {children}
  </g>;
}
function Toggle({ x, y, on }: { x: number; y: number; on: number }) {
  return <g>
    <rect x={x} y={y} width={84} height={46} rx={23} fill={on > .5 ? ORANGE : "#cfcabd"} />
    <circle cx={x + 23 + 38 * ease(on)} cy={y + 23} r={18} fill="#fff" />
  </g>;
}
/** Mouse pointer that moves between waypoints [time, x, y] and ripples on clicks. */
function Cursor({ t, path, clicks = [] }: { t: number; path: [number, number, number][]; clicks?: number[] }) {
  if (!path.length || t < path[0][0] - .2) return null;
  let x = path[0][1], y = path[0][2];
  for (let i = 1; i < path.length; i++) {
    const [t0, x0, y0] = path[i - 1], [t1, x1, y1] = path[i];
    if (t >= t1) { x = x1; y = y1; continue; }
    if (t > t0) { const u = ease((t - t0) / (t1 - t0)); x = x0 + (x1 - x0) * u; y = y0 + (y1 - y0) * u; }
    break;
  }
  const c = clicks.find((ct) => t >= ct && t < ct + .35);
  const ru = c !== undefined ? (t - c) / .35 : 0;
  return <g>
    {c !== undefined && <circle cx={x} cy={y} r={14 + 40 * ru} fill="none" stroke={ORANGE} strokeWidth={6} opacity={1 - ru} />}
    <g transform={`translate(${x} ${y}) scale(${c !== undefined && ru < .4 ? .9 : 1})`}>
      <path d="M 0 0 L 0 46 L 12 35 L 21 56 L 30 52 L 21 32 L 37 32 Z" fill="#111" stroke="#fff" strokeWidth={4} strokeLinejoin="round" />
    </g>
  </g>;
}
function Check({ x, y, r = 20, c = GREEN }: { x: number; y: number; r?: number; c?: string }) {
  return <g><circle cx={x} cy={y} r={r} fill={c} /><path d={`M ${x - r * .45} ${y} L ${x - r * .1} ${y + r * .35} L ${x + r * .5} ${y - r * .35}`} stroke="#fff" strokeWidth={r * .26} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>;
}
function JobCard({ x, y, s = 1, hue = 0, o = 1 }: { x: number; y: number; s?: number; hue?: number; o?: number }) {
  const cs = ["#4f7cff", "#ff8a3d", "#2bb3a3", "#c45bff", "#ffcb2f", "#ff5b7f"];
  return <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-80} y={-48} width={160} height={96} rx={16} fill="#fff" stroke="#d6d4cc" strokeWidth={3} />
    <rect x={-64} y={-32} width={34} height={34} rx={9} fill={cs[hue % cs.length]} />
    <rect x={-20} y={-30} width={84} height={12} rx={6} fill="#2b2b2b" />
    <rect x={-20} y={-10} width={60} height={10} rx={5} fill="#c9c6bd" />
    <rect x={-64} y={14} width={128} height={10} rx={5} fill="#e4e1d8" />
    <rect x={-64} y={30} width={90} height={10} rx={5} fill="#e4e1d8" />
  </g>;
}
const Folder = ({ open = 0 }: { open?: number }) => <g>
  <path d="M -90 -60 L -30 -60 L -12 -40 L 90 -40 L 90 70 L -90 70 Z" fill="#f2b33d" stroke="#b97f12" strokeWidth={6} strokeLinejoin="round" />
  <path d={`M -90 ${-20 + open * 14} L 90 ${-20 + open * 14} L ${84 - open * 10} 70 L -84 70 Z`} fill="#ffcd5e" stroke="#b97f12" strokeWidth={6} strokeLinejoin="round" />
</g>;
const FileIcon = ({ label, c = INK }: { label: string; c?: string }) => <g>
  <path d="M -56 -76 L 26 -76 L 58 -44 L 58 76 L -56 76 Z" fill="#fff" stroke={c} strokeWidth={7} strokeLinejoin="round" />
  <path d="M 26 -76 L 26 -44 L 58 -44" fill="none" stroke={c} strokeWidth={7} strokeLinejoin="round" />
  <text y={20} textAnchor="middle" className="sd-b" fontSize={label.length > 6 ? 22 : 30} fill={c}>{label}</text>
</g>;

export function SkillsDemoFrame({ timeline, frame }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const { segs, A, N, live } = useMemo(() => keyTimes(timeline), [timeline]);
  const t = frame / timeline.fps;
  const timed = timeline.beats[beatAt(timeline, frame)];
  const yt = timeline.reel.slug.endsWith("-yt");
  const env = (yt && timed.id === "cta" ? ytCtaMouth as number[] : (mouthData as Record<string, number[]>)[timed.id]) ?? [];
  const lf = frame - timed.startFrame;
  const raw = (env[lf] ?? 0) * .6 + (env[lf - 1] ?? 0) * .25 + (env[lf + 1] ?? 0) * .15;
  const mouth = clamp((raw - .12) / .7);

  const at = (key: string) => A[key];
  const dur = (key: string) => Math.max(.4, N[key] - A[key]);
  /** Progress through a key's own time, rescaled to the window [a, b] of it. */
  const P = (key: string, a = 0, b = 1) => clamp(((t - A[key]) / dur(key) - a) / (b - a));
  /** Absolute time at fraction f of a key. */
  const T = (key: string, f: number) => A[key] + dur(key) * f;
  const current = live.reduce((acc, k) => t >= A[k] - .05 ? k : acc, live[0]);
  const idx = (k: string) => live.indexOf(k);
  const O = (from: string, to = from) => {
    const i = idx(current);
    return idx(from) >= 0 && i >= idx(from) && i <= idx(to) ? (idx(from) === 0 ? 1 : fade(t, A[from] - .05, .25)) : 0;
  };
  const is = (k: string) => current === k;

  const cue = (key: string, dt: number, p: PoseName): [number, PoseName] | null => A[key] === Infinity ? null : [A[key] + dt, p];
  const cues = ([
    [0, "handsUp"], cue("hook.0", 1.4, "pointR"), cue("hook.1", 0, "handsUp"),
    cue("stars.0", 0, "explain"), cue("stars.1", 0, "pointR"), cue("stars.1", 2, "thumb"),
    cue("roadmap.0", 0, "shrug"), cue("roadmap.1", 0, "explain"), cue("roadmap.2", 0, "one"), cue("roadmap.2", .8, "two"), cue("roadmap.2", 1.6, "three"),
    cue("story.0", 0, "shrug"), cue("story.1", 0, "explain"), cue("story.1", 1.4, "pointR"), cue("story.2", 0, "handsUp"), cue("story.2", 2.5, "one"),
    cue("what.0", 0, "shrug"), cue("what.1", 0, "explain"), cue("what.2", 0, "pointR"), cue("what.3", 0, "thumb"),
    cue("load.0", 0, "one"), cue("load.1", 0, "pointR"), cue("load.2", 0, "explain"), cue("load.2", 1.4, "thumb"),
    cue("install-app.0", 0, "handsUp"), cue("install-app.1", 0, "one"), cue("install-app.2", 0, "two"), cue("install-app.3", 0, "three"), cue("install-app.3", 1.4, "thumb"),
    cue("install-code.0", 0, "explain"), cue("install-code.1", 0, "pointR"), cue("install-code.2", 0, "two"), cue("install-code.2", 2.4, "thumb"),
    cue("ask.0", 0, "handsUp"), cue("ask.1", 0, "pointR"),
    cue("search.0", 0, "explain"), cue("search.1", 0, "pointR"), cue("search.2", 0, "five"),
    cue("tailor.0", 0, "explain"), cue("tailor.1", 0, "pointR"),
    cue("apply.0", 0, "explain"), cue("apply.1", 0, "shrug"), cue("apply.2", 0, "thumb"),
    cue("tracker.0", 0, "explain"), cue("tracker.1", 0, "pointR"),
    cue("cta.0", 0, "one"), cue("cta.0", 1.8, "explain"), cue("cta.1", 0, "pointR"), cue("cta.1", 2.6, "handsUp"), cue("cta.2", 0, "wave"),
  ] as ([number, PoseName] | null)[]).filter((c): c is [number, PoseName] => !!c).sort((p, q) => p[0] - q[0]);

  // word-by-word caption: show the 3-word group holding the current word
  const seg = segs.find((s) => t >= s.start && t < s.end + .25);
  let caption: ReactNode = null;
  if (seg) {
    const words = seg.text.split(" "), total = seg.text.length, p = clamp((t - seg.start) / Math.max(.3, seg.end - seg.start)) * total;
    let acc = 0, cur = 0;
    words.forEach((w, i) => { if (p >= acc) cur = i; acc += w.length + 1; });
    const g = Math.floor(cur / 3) * 3;
    caption = words.slice(g, g + 3).map((w, i) => <span key={g + i} className={g + i === cur ? "on" : g + i < cur ? "past" : ""}>{w}</span>);
  }

  // ---------- hook: job cards pour into a funnel, the counter races to 740 ----------
  const hookScene = () => {
    const h0 = at("hook.0"), count = Math.round(740 * out((t - h0 + .15) / 2.6));
    const cards = Array.from({ length: 46 }, (_, i) => {
      const st = h0 - .6 + i * .06, u = (t - st) / .85;
      if (u <= 0 || u >= 1) return null;
      const left = i % 2 === 0, sy = 560 + ((i * 137) % 380), sx = left ? -120 : 1200;
      const e = ease(u), x = sx + (540 - sx) * e, y = sy + (560 - sy) * e;
      return <JobCard key={i} x={x} y={y} s={1 - .55 * e} hue={i} o={1 - clamp((u - .8) / .2)} />;
    });
    const off = P("hook.1", 0, .35);
    return <g>
      {cards}
      <path d="M 330 540 L 750 540 L 600 760 L 480 760 Z" fill={INK} opacity={.92} />
      <path d="M 330 540 L 750 540" stroke={NEON} strokeWidth={10} strokeLinecap="round" />
      <text x={540} y={380} textAnchor="middle" className="ad-m" fontSize={190} fill={INK}>{count}</text>
      <text x={540} y={445} textAnchor="middle" className="ad-p" fontSize={44} fill={SOFT} letterSpacing={3}>JOBS CHECKED</text>
      {off > 0 && <g transform={`translate(540 ${770 + 110 * backOut(off)}) scale(${.6 + .6 * off})`}>
        <JobCard x={0} y={0} s={1.1} hue={4} />
      </g>}
      {t > T("hook.1", .25) && <Stamp x={540} y={905} text="OFFER ✓" t={t} at={T("hook.1", .25)} c={GOLD} size={56} />}
      {t > T("hook.1", .25) && Array.from({ length: 26 }, (_, i) => {
        const u = (t - T("hook.1", .25)) / 1.4; if (u > 1) return null;
        const a = i / 26 * Math.PI * 2, d = 120 + (i % 5) * 50;
        return <rect key={i} x={540 + Math.cos(a) * d * out(u) - 7} y={880 + Math.sin(a) * d * out(u) + 160 * u * u - 7} width={14} height={14} rx={3}
          fill={[NEON, GOLD, ORANGE, "#4f7cff"][i % 4]} opacity={1 - u} transform={`rotate(${i * 40 + u * 300} ${540 + Math.cos(a) * d * out(u)} ${880 + Math.sin(a) * d * out(u)})`} />;
      })}
    </g>;
  };

  // ---------- stars: the repo card, star counter climbing ----------
  const starsScene = () => {
    const k = 86.7 * out(clamp((t - at("stars.0") - .3) / (at("stars.1") + dur("stars.1") * .6 - at("stars.0") - .3))), stars = k >= 86.65 ? "86.7K" : `${k.toFixed(1)}K`;
    return <g>
      <Pop x={540} y={540} t={t} at={at("stars.0")}>
        <Shadowed><rect x={100} y={260} width={880} height={560} rx={34} fill="#0d1117" stroke="#30363d" strokeWidth={4} /></Shadowed>
        <g transform="translate(160 335)"><rect x={-18} y={-26} width={36} height={44} rx={5} fill="none" stroke="#9198a1" strokeWidth={4} /><line x1={-8} y1={-14} x2={8} y2={-14} stroke="#9198a1" strokeWidth={4} /></g>
        <text x={200} y={348} className="sd-ui" fontSize={42} fill="#4493f8">santifer / <tspan className="sd-b" fill="#4493f8">career-ops</tspan></text>
        <rect x={760} y={312} width={120} height={44} rx={22} fill="none" stroke="#3d444d" strokeWidth={3} />
        <text x={820} y={343} textAnchor="middle" className="sd-m" fontSize={24} fill="#9198a1">Public</text>
        <text x={160} y={420} className="sd-ui" fontSize={32} fill="#9198a1">Open-source AI job search, for your AI CLI</text>
        <text x={540} y={650} textAnchor="middle" className="ad-m" fontSize={170} fill="#e3b341">★ {stars}</text>
        <text x={540} y={715} textAnchor="middle" className="sd-m" fontSize={32} fill="#9198a1">GitHub stars · 6 Dec 2026</text>
      </Pop>
      {is("stars.0") && <Stamp x={540} y={890} text="FREE · OPEN SOURCE" t={t} at={T("stars.0", .3)} c={GREEN} size={46} />}
      {is("stars.1") && <g>
        <Pill x={360} y={895} text="15.8K forks" size={34} t={t} at={T("stars.1", .55)} />
        <Pill x={730} y={895} text="900+ contributors" size={34} t={t} at={T("stars.1", .7)} />
      </g>}
      {is("stars.1") && Array.from({ length: 12 }, (_, i) => {
        const st = T("stars.1", .05 + (i % 6) * .1), u = (t - st) / .9; if (u <= 0 || u > 1) return null;
        const x = 200 + ((i * 263) % 680), y = 560 - 220 * out(u);
        return <text key={i} x={x} y={y} textAnchor="middle" fontSize={44} fill="#e3b341" opacity={1 - u}>★</text>;
      })}
    </g>;
  };

  // ---------- roadmap ----------
  const roadmapScene = () => {
    if (is("roadmap.0")) return <g>
      <Kicker text="SKILL KYA HAI?" t={t} at={at("roadmap.0")} />
      <Tile x={400} y={560} s={260} t={t} at={at("roadmap.0") + .1}><Doc /></Tile>
      <text x={400} y={760} textAnchor="middle" className="sd-mono" fontSize={46} fill={INK} opacity={fade(t, at("roadmap.0") + .3)}>SKILL.md</text>
      <Pop x={720} y={520} t={t} at={at("roadmap.0") + .6}><text x={720} y={620} textAnchor="middle" className="ad-m" fontSize={300} fill={RED}>?</text></Pop>
    </g>;
    const lit = is("roadmap.2") ? Math.min(2, Math.floor(P("roadmap.2", 0, 1) * 3)) : -1;
    const items: [string, ReactNode][] = [["WHAT", <Doc key="d" />],
      ["INSTALL", <g key="i" stroke={NEON} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M 0 -64 L 0 30 M -40 -10 L 0 30 L 40 -10" /><path d="M -60 40 L -60 66 L 60 66 L 60 40" /></g>],
      ["USE", <Spark key="s" x={0} y={0} r={66} c={NEON} />]];
    return <g>
      <Kicker text="AAJ SAB DEKHENGE" t={t} at={at("roadmap.1")} />
      {items.map(([w, icon], i) => <g key={w}>
        <Tile x={220 + i * 320} y={520} s={240} kind={i <= lit ? "neon" : "grey"} t={t} at={at("roadmap.1") + i * .12} k={i}>{icon}</Tile>
        <text x={220 + i * 320} y={720} textAnchor="middle" className="ad-m" fontSize={52} fill={i <= lit ? INK : SOFT} opacity={fade(t, at("roadmap.1") + .2 + i * .12)}>{w}</text>
        <text x={220 + i * 320} y={790} textAnchor="middle" className="ad-p" fontSize={36} fill={SOFT} opacity={fade(t, at("roadmap.1") + .3 + i * .12)}>{i + 1}</text>
      </g>)}
    </g>;
  };

  // ---------- story ----------
  const storyScene = () => {
    if (is("story.0")) {
      const s0 = at("story.0");
      return <g>
        <Kicker text="MONTHS OF CVs" t={t} at={s0} />
        {Array.from({ length: 7 }, (_, i) => {
          const u = (t - s0 - .1 - i * .22) / .7; if (u <= 0 || u > 1) return null;
          return <g key={i} transform={`translate(${190 + 560 * ease(u)} ${520 - 120 * Math.sin(u * Math.PI)}) rotate(${-10 + 20 * u}) scale(.7)`} opacity={1 - clamp((u - .85) / .15)}><FileIcon label="CV" /></g>;
        })}
        <Tile x={820} y={540} s={230} kind="grey" t={t} at={s0 + .05}><g fill="none" stroke="#f2f2f2" strokeWidth={9} strokeLinejoin="round"><rect x={-70} y={-50} width={140} height={100} rx={12} /><path d="M -66 -44 L 0 6 L 66 -44" /></g></Tile>
        <Label x={820} y={710} text="inbox" t={t} at={s0 + .2} c={INK} size={40} />
        <Pop x={540} y={850} t={t} at={T("story.0", .55)}><text x={540} y={880} textAnchor="middle" className="ad-m" fontSize={92} fill={RED}>0 replies</text></Pop>
      </g>;
    }
    if (is("story.1")) {
      const s1 = at("story.1");
      return <g>
        <Kicker text="SO HE BUILT A SKILL" t={t} at={s1} />
        <Tile x={260} y={520} s={240} t={t} at={s1 + .05} k={0}><Spark x={0} y={-10} r={62} c={ORANGE} /><text y={88} textAnchor="middle" className="sd-b" fontSize={28} fill="#f2f2f2">Claude Code</text></Tile>
        <Pop x={540} y={520} t={t} at={s1 + .4}><text x={540} y={555} textAnchor="middle" className="ad-m" fontSize={120} fill={INK}>+</text></Pop>
        <Tile x={820} y={520} s={240} t={t} at={s1 + .6} k={1}><g transform="scale(.9)"><Folder open={P("story.1", .3, .6)} /></g></Tile>
        <Marker x={540} y={810} text="career-ops" t={t} at={T("story.1", .45)} size={72} />
      </g>;
    }
    const rows: [string, string, number, string][] = [["740", "jobs checked", 520, INK], ["68", "applications", 380, "#3a3c42"], ["12", "interviews", 260, "#55575c"], ["1", "offer", 150, GREEN]];
    return <g>
      <Kicker text="THE RESULT" t={t} at={at("story.2")} />
      {rows.map(([n, l, w, c], i) => {
        const st = T("story.2", .08 + i * .2), u = out((t - st) / .45);
        if (u <= 0) return null;
        const y = 300 + i * 150;
        return <g key={n}>
          <rect x={140} y={y} width={w * u} height={118} rx={24} fill={c} />
          {i === 3 && <rect x={136} y={y - 4} width={w * u + 8} height={126} rx={27} fill="none" stroke={NEON} strokeWidth={6} />}
          <text x={170} y={y + 84} className="ad-m" fontSize={78} fill={i === 3 ? "#fff" : NEON} opacity={clamp(u * 2 - .5)}>{n}</text>
          <text x={140 + w + 28} y={y + 78} className="ad-p" fontSize={44} fill={INK} opacity={clamp(u * 2 - 1)}>{l}</text>
        </g>;
      })}
    </g>;
  };

  // ---------- what is a skill ----------
  const SKILL_LINES: [string, string][] = [["---", "#8b8d92"], ["name: job-hunt", NEON], ["description: Use when the user", NEON], ["  wants to find or apply for jobs", NEON], ["---", "#8b8d92"],
    ["## Steps", "#f2f2f2"], ["1. Search jobs matching my CV", "#f2f2f2"], ["2. Score each job, 1 to 5", "#f2f2f2"], ["3. Tailor the CV + cover letter", "#f2f2f2"], ["4. Fill the form, ask before Submit", "#f2f2f2"], ["5. Update the tracker", "#f2f2f2"]];
  const whatScene = () => {
    if (is("what.0") || is("what.1")) {
      const opened = P("what.1", 0, .3);
      return <g>
        <Kicker text="WHAT IS A SKILL?" t={t} at={at("what.0")} />
        <g transform={`translate(${is("what.0") ? 540 : 540 - 220 * out(P("what.1", 0, .3))} 560) scale(1.6)`}><Folder open={opened} /></g>
        <text x={is("what.0") ? 540 : 320} y={760} textAnchor="middle" className="sd-mono" fontSize={44} fill={INK} opacity={fade(t, at("what.0") + .1)}>job-hunt/</text>
        {is("what.1") && <Pop x={800} y={540} t={t} at={T("what.1", .3)}><g transform="translate(800 540) scale(1.5)"><FileIcon label="SKILL.md" c={INK} /></g></Pop>}
        {is("what.1") && <Label x={800} y={760} text="1 folder · 1 file" t={t} at={T("what.1", .55)} c={INK} size={40} />}
      </g>;
    }
    const top = P("what.2", 0, .35), steps = clamp((t - T("what.2", .3)) / (dur("what.2") * .7 + dur("what.3") * .4));
    const shown = Math.min(5, Math.floor(top * 5.99)) + Math.floor(steps * 6.99);
    const hiTop = is("what.2") && P("what.2", 0, .5) < 1;
    return <g>
      <Kicker text={is("what.3") ? "= A TEAMMATE'S CHECKLIST" : "SKILL.md"} t={t} at={is("what.3") ? at("what.3") : at("what.2")} />
      <Pop x={540} y={560} t={t} at={at("what.2")} d={.3}>
        <Shadowed><rect x={90} y={250} width={900} height={640} rx={34} fill="#0e0e0e" stroke={NEON} strokeWidth={6} /></Shadowed>
        <text x={130} y={300} className="sd-mono" fontSize={26} fill="#8b8d92">job-hunt/SKILL.md</text>
      </Pop>
      <rect x={112} y={322 + 3} width={856} height={5 * 50 + 6} rx={14} fill={NEON} opacity={hiTop ? .14 : 0} />
      <rect x={112} y={322 + 5 * 50 + 3} width={856} height={6 * 50 + 6} rx={14} fill={NEON} opacity={!hiTop && is("what.2") ? .1 : 0} />
      {SKILL_LINES.slice(0, shown).map(([l, c], i) => <text key={i} x={134} y={362 + i * 50} className="sd-mono" fontSize={33} fill={c}>{l}</text>)}
      {is("what.3") && <Pop x={930} y={880} t={t} at={T("what.3", .15)}>
        <g transform="translate(930 880) rotate(8) scale(.8)">
          <rect x={-90} y={-110} width={180} height={220} rx={18} fill="#fff" stroke={INK} strokeWidth={7} />
          <rect x={-40} y={-126} width={80} height={36} rx={10} fill={GOLD} stroke={INK} strokeWidth={5} />
          {[0, 1, 2].map((i) => <g key={i}><Check x={-50} y={-40 + i * 60} r={15} /><rect x={-24} y={-48 + i * 60} width={90} height={14} rx={7} fill="#c9c6bd" /></g>)}
        </g>
      </Pop>}
    </g>;
  };

  // ---------- how Claude loads skills ----------
  const SKILLS: [string, string][] = [["pdf", "Read, fill and create PDF files"], ["job-hunt", "Use when the user wants to find or apply for jobs"], ["email-writer", "Draft emails in my tone"], ["code-review", "Review a diff for bugs"], ["slides", "Make a deck from notes"]];
  const loadScene = () => {
    const l0 = at("load.0"), match = out((t - at("load.1") - .5) / .6), scan = clamp((t - l0 - .2) / 1.6);
    const kick = is("load.0") ? "CLAUDE READS ONLY DESCRIPTIONS" : is("load.1") ? "MATCH → FULL SKILL LOADS" : "CONTEXT STAYS LIGHT";
    return <g>
      <Kicker text={kick} t={t} at={at(current)} />
      {t >= at("load.1") && <Pop x={760} y={268} t={t} at={at("load.1") + .05}>
        <rect x={540} y={240} width={450} height={64} rx={32} fill={INK} />
        <text x={765} y={282} textAnchor="middle" className="sd-m" fontSize={28} fill="#fff">“find backend jobs”</text>
      </Pop>}
      {SKILLS.map(([n, d], i) => {
        if (i === 1) return null;
        const y = 330 + i * 120;
        return <g key={n} opacity={fade(t, l0 + i * .08) * (1 - .65 * match)}>
          <rect x={90} y={y} width={900} height={100} rx={22} fill="#fff" stroke="#d6d4cc" strokeWidth={3} />
          <rect x={112} y={y + 22} width={56} height={56} rx={14} fill="#ece9df" /><Spark x={140} y={y + 50} r={18} c={MUTED} />
          <text x={190} y={y + 44} className="sd-b" fontSize={32} fill={TXT}>{n}</text>
          <text x={190} y={y + 80} className="sd-ui" fontSize={26} fill={MUTED}>{d}</text>
        </g>;
      })}
      {(() => {
        const y = 450, h = 100 + 380 * match;
        return <g opacity={fade(t, l0 + .08)}>
          <rect x={90} y={y} width={900} height={h} rx={22} fill="#fff" stroke={match > 0 ? ORANGE : "#d6d4cc"} strokeWidth={match > 0 ? 7 : 3} />
          <rect x={112} y={y + 22} width={56} height={56} rx={14} fill={match > 0 ? "#fbe3d9" : "#ece9df"} /><Spark x={140} y={y + 50} r={18} c={match > 0 ? ORANGE : MUTED} />
          <text x={190} y={y + 44} className="sd-b" fontSize={32} fill={TXT}>job-hunt</text>
          <text x={190} y={y + 80} className="sd-ui" fontSize={26} fill={MUTED}>{SKILLS[1][1]}</text>
          {match > .3 && SKILL_LINES.slice(6).map(([l], i) => y + 150 + i * 62 < y + h - 24 ? <text key={i} x={150} y={y + 150 + i * 62} className="sd-mono" fontSize={30} fill={TXT} opacity={clamp((match - .3) * 3 - i * .25)}>{l}</text> : null)}
          {match > .9 && <g><rect x={790} y={y + 18} width={180} height={44} rx={22} fill={ORANGE} /><text x={880} y={y + 49} textAnchor="middle" className="sd-b" fontSize={22} fill="#fff">LOADED</text></g>}
        </g>;
      })()}
      {is("load.0") && scan > 0 && scan < 1 && <g>
        <line x1={80} y1={330 + scan * 600} x2={1000} y2={330 + scan * 600} stroke={ORANGE} strokeWidth={5} opacity={.7} />
        <Spark x={1010} y={330 + scan * 600} r={22} spin={t * 120} />
      </g>}
      {is("load.2") && <Pop x={540} y={950} t={t} at={at("load.2") + .2}>
        <rect x={150} y={918} width={780} height={56} rx={28} fill="#fff" stroke="#d6d4cc" strokeWidth={3} />
        <rect x={156} y={924} width={150 * out(P("load.2", .1, .5))} height={44} rx={22} fill={GREEN} />
        <text x={330} y={958} className="sd-b" fontSize={28} fill={TXT} opacity={fade(t, T("load.2", .3))}>context used: light</text>
      </Pop>}
    </g>;
  };

  // ---------- install in the Claude app ----------
  const appScene = () => {
    const sx = W.x, mx = W.x + 250, my = W.y + 58;
    const page = is("install-app.0") ? "home" : is("install-app.1") ? "settings" : "skills";
    const sideItems = ["New chat", "Chats", "Projects", "Customize"];
    const activeSide = page === "skills" ? 3 : -1;
    const capOn = page === "settings" ? clamp((t - T("install-app.1", .62)) / .25) : 1;
    // Customize > Skills sequence
    const plusAt = T("install-app.2", .18), createAt = T("install-app.2", .45), uploadAt = T("install-app.2", .75);
    const menu = is("install-app.2") && t > plusAt, sub = is("install-app.2") && t > createAt;
    const zipU = is("install-app.3") ? out(P("install-app.3", 0, .35)) : 0;
    const modal = is("install-app.3") && P("install-app.3") < .42;
    const added = is("install-app.3") && P("install-app.3") >= .42;
    const newOn = added ? clamp((t - T("install-app.3", .58)) / .2) : 0;
    const path: [number, number, number][] = page === "settings"
      ? [[at("install-app.1"), 600, 860], [T("install-app.1", .2), 165, 930], [T("install-app.1", .35), 165, 930], [T("install-app.1", .5), 925, 560], [T("install-app.1", .62), 925, 560]]
      : page === "skills" && is("install-app.2")
        ? [[at("install-app.2"), 220, 610], [T("install-app.2", .05), 220, 600], [plusAt - .2, 948, 336], [plusAt, 948, 336], [createAt - .2, 760, 420], [createAt, 760, 420], [uploadAt - .2, 690, 495], [uploadAt, 690, 495]]
        : is("install-app.3") ? [[at("install-app.3"), 690, 495], [T("install-app.3", .5), 690, 495], [T("install-app.3", .58) - .15, 930, 446], [T("install-app.3", .58), 930, 446]] : [];
    const clicks = page === "settings" ? [T("install-app.1", .35), T("install-app.1", .62)] : is("install-app.2") ? [T("install-app.2", .05), plusAt, createAt, uploadAt] : is("install-app.3") ? [T("install-app.3", .58)] : [];
    const kick = page === "home" ? "STEP 1 · OPEN CLAUDE" : page === "settings" ? "STEP 2 · SETTINGS › CAPABILITIES" : "STEP 3 · CUSTOMIZE › SKILLS";
    return <g>
      <Kicker text={kick} t={t} at={at(current)} />
      <Win tag="UI RECREATED">
        <rect x={sx + 2} y={my} width={248} height={W.h - 60} fill={SIDE} />
        <path d={`M ${sx + 2} ${W.y + W.h - 30} L ${sx + 2} ${W.y + W.h - 26} Q ${sx + 2} ${W.y + W.h - 2} ${sx + 26} ${W.y + W.h - 2} L ${sx + 250} ${W.y + W.h - 2} L ${sx + 250} ${W.y + W.h - 30} Z`} fill={SIDE} />
        <Spark x={sx + 44} y={my + 50} r={20} />
        <text x={sx + 76} y={my + 63} className="sd-serif" fontSize={38} fill={TXT}>Claude</text>
        {sideItems.map((s, i) => <g key={s}>
          {i === activeSide && <rect x={sx + 14} y={my + 118 + i * 66} width={222} height={54} rx={14} fill="#e2ddcf" />}
          <text x={sx + 34} y={my + 155 + i * 66} className={i === activeSide ? "sd-b" : "sd-m"} fontSize={29} fill={TXT}>{s}</text>
        </g>)}
        <g>
          {page === "settings" && <rect x={sx + 14} y={W.y + W.h - 90} width={222} height={54} rx={14} fill="#e2ddcf" />}
          <circle cx={sx + 50} cy={W.y + W.h - 63} r={14} fill="none" stroke={TXT} strokeWidth={4} />
          <text x={sx + 76} y={W.y + W.h - 52} className={page === "settings" ? "sd-b" : "sd-m"} fontSize={29} fill={TXT}>Settings</text>
        </g>
        {page === "home" && <g opacity={fade(t, at("install-app.0") + .1)}>
          <Spark x={mx + 345} y={my + 230} r={52} spin={t * 30} />
          <text x={mx + 345} y={my + 350} textAnchor="middle" className="sd-serif" fontSize={44} fill={TXT}>How can I help you today?</text>
          <rect x={mx + 40} y={my + 420} width={610} height={130} rx={26} fill="#fff" stroke={LINE} strokeWidth={3} />
          <text x={mx + 72} y={my + 475} className="sd-ui" fontSize={28} fill="#a29d92">Reply to Claude…</text>
          <circle cx={mx + 610} cy={my + 512} r={22} fill={ORANGE} /><path d={`M ${mx + 610} ${my + 524} L ${mx + 610} ${my + 500} M ${mx + 600} ${my + 510} L ${mx + 610} ${my + 500} L ${mx + 620} ${my + 510}`} stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>}
        {page === "settings" && <g opacity={fade(t, at("install-app.1") + .05)}>
          <text x={mx + 40} y={my + 80} className="sd-serif" fontSize={46} fill={TXT}>Settings</text>
          {["General", "Account", "Capabilities"].map((s, i) => <g key={s}>
            <text x={mx + 40 + i * 190} y={my + 150} className={i === 2 ? "sd-b" : "sd-m"} fontSize={28} fill={i === 2 ? TXT : MUTED}>{s}</text>
            {i === 2 && <rect x={mx + 40 + i * 190} y={my + 164} width={176} height={5} rx={2} fill={ORANGE} />}
          </g>)}
          <line x1={mx + 40} y1={my + 170} x2={mx + 650} y2={my + 170} stroke={LINE} strokeWidth={3} />
          <rect x={mx + 40} y={my + 205} width={620} height={170} rx={20} fill="#fff" stroke={capOn > .5 ? ORANGE : LINE} strokeWidth={capOn > .5 ? 5 : 3} />
          <text x={mx + 70} y={my + 260} className="sd-b" fontSize={30} fill={TXT}>Code execution and</text>
          <text x={mx + 70} y={my + 298} className="sd-b" fontSize={30} fill={TXT}>file creation</text>
          <text x={mx + 70} y={my + 344} className="sd-ui" fontSize={23} fill={MUTED}>Needed for skills</text>
          <Toggle x={mx + 548} y={my + 268} on={capOn} />
          {[0, 1].map((i) => <rect key={i} x={mx + 40} y={my + 410 + i * 110} width={620} height={86} rx={20} fill="#fff" stroke={LINE} strokeWidth={3} opacity={.7} />)}
          {[0, 1].map((i) => <rect key={i} x={mx + 70} y={my + 444 + i * 110} width={260 - i * 60} height={18} rx={9} fill="#e4e1d8" />)}
        </g>}
        {page === "skills" && <g opacity={fade(t, at("install-app.2") + .05)}>
          <text x={mx + 40} y={my + 80} className="sd-serif" fontSize={46} fill={TXT}>Skills</text>
          <circle cx={mx + 628} cy={my + 66} r={30} fill={menu ? "#e2ddcf" : "#fff"} stroke={LINE} strokeWidth={3} />
          <path d={`M ${mx + 628} ${my + 52} L ${mx + 628} ${my + 80} M ${mx + 614} ${my + 66} L ${mx + 642} ${my + 66}`} stroke={TXT} strokeWidth={4.5} strokeLinecap="round" />
          {(added ? [["job-hunt", "Find and apply for jobs"], ["pdf", "PDF files"], ["xlsx", "Excel spreadsheets"], ["pptx", "PowerPoint decks"]] : [["pdf", "PDF files"], ["xlsx", "Excel spreadsheets"], ["pptx", "PowerPoint decks"], ["docx", "Word documents"]]).map(([n, d], i) => {
            const isNew = added && i === 0;
            return <g key={n} opacity={isNew ? fade(t, T("install-app.3", .42), .2) : 1}>
              <rect x={mx + 40} y={my + 130 + i * 112} width={620} height={96} rx={20} fill={isNew ? "#fdf1eb" : "#fff"} stroke={isNew ? ORANGE : LINE} strokeWidth={isNew ? 5 : 3} />
              <text x={mx + 70} y={my + 172 + i * 112} className="sd-b" fontSize={30} fill={TXT}>{n}</text>
              <text x={mx + 70} y={my + 206 + i * 112} className="sd-ui" fontSize={23} fill={MUTED}>{d}</text>
              <Toggle x={mx + 548} y={my + 155 + i * 112} on={isNew ? newOn : 1} />
            </g>;
          })}
          {menu && <g>
            <Shadowed><rect x={mx + 330} y={my + 108} width={330} height={sub ? 190 : 78} rx={16} fill="#fff" stroke={LINE} strokeWidth={3} /></Shadowed>
            <rect x={mx + 340} y={my + 117} width={310} height={60} rx={12} fill={sub ? "#efece3" : "#fff"} />
            <text x={mx + 362} y={my + 157} className="sd-b" fontSize={28} fill={TXT}>+ Create skill</text>
            {sub && <g>
              <rect x={mx + 340} y={my + 190} width={310} height={98} rx={12} fill={t > uploadAt ? "#fbe3d9" : "#fff"} />
              <text x={mx + 362} y={my + 232} className="sd-b" fontSize={28} fill={TXT}>Upload a skill</text>
              <text x={mx + 362} y={my + 268} className="sd-ui" fontSize={22} fill={MUTED}>.zip of the skill folder</text>
            </g>}
          </g>}
          {modal && <g>
            <rect x={W.x + 2} y={my} width={W.w - 4} height={W.h - 62} fill="#00000040" />
            <Shadowed><rect x={mx - 40} y={my + 120} width={700} height={440} rx={26} fill="#fff" /></Shadowed>
            <text x={mx} y={my + 185} className="sd-b" fontSize={34} fill={TXT}>Upload skill</text>
            <rect x={mx} y={my + 220} width={620} height={290} rx={20} fill={zipU > .9 ? "#fdf1eb" : "#faf9f5"} stroke={zipU > .9 ? ORANGE : "#c9c3b4"} strokeWidth={4} strokeDasharray="14 10" />
            <text x={mx + 310} y={my + 470} textAnchor="middle" className="sd-ui" fontSize={26} fill={MUTED}>Drop a .zip here</text>
            <g transform={`translate(${mx + 310 + 420 * (1 - zipU)} ${my + 345 + 360 * (1 - zipU)}) rotate(${(1 - zipU) * 20})`}>
              <rect x={-60} y={-74} width={120} height={148} rx={14} fill="#fff" stroke={INK} strokeWidth={6} />
              <rect x={-12} y={-74} width={24} height={70} fill="#f2b33d" stroke={INK} strokeWidth={4} />
              <text y={50} textAnchor="middle" className="sd-b" fontSize={22} fill={INK}>job-hunt.zip</text>
            </g>
          </g>}
        </g>}
        <Cursor t={t} path={path} clicks={clicks} />
      </Win>
      {added && t > T("install-app.3", .78) && <Stamp x={540} y={930} text="INSTALLED ✓" t={t} at={T("install-app.3", .78)} c={GREEN} size={50} rot={-4} />}
    </g>;
  };

  // ---------- install in Claude Code ----------
  const codeScene = () => {
    const x0 = W.x + 44, y0 = W.y + 200;
    const kick = is("install-code.0") ? "CLAUDE CODE? EVEN EASIER" : is("install-code.1") ? "COPY INTO .claude/skills" : "PLUGIN: 2 COMMANDS";
    const line = (y: number, children: ReactNode, o = 1) => <g opacity={o}><text x={x0} y={y} className="sd-mono" fontSize={27}>{children}</text></g>;
    const tree = ["~/.claude/skills/", "└─ job-hunt/", "   └─ SKILL.md"];
    const cmd1 = "/plugin marketplace add career-ops-hq/career-ops", cmd2 = "/plugin install career-ops@career-ops";
    return <g>
      <Kicker text={kick} t={t} at={at(current)} />
      <Win dark tag="UI RECREATED" title={<g><Spark x={W.x + 150} y={W.y + 29} r={13} /><text x={W.x + 172} y={W.y + 39} className="sd-b" fontSize={26} fill="#d8d3c8">Claude Code</text></g>}>
        <rect x={x0 - 10} y={W.y + 86} width={W.w - 70} height={78} rx={14} fill="none" stroke={ORANGE} strokeWidth={3} />
        <text x={x0 + 14} y={W.y + 137} className="sd-mono" fontSize={30} fill="#f2efe8"><tspan fill={ORANGE}>✻</tspan> Welcome to Claude Code</text>
        {is("install-code.0") && line(y0 + 40, <tspan fill="#f2efe8">{"> "}<tspan fill={t % 1 < .5 ? "#f2efe8" : "transparent"}>▌</tspan></tspan>)}
        {is("install-code.1") && <g>
          {tree.map((s, i) => line(y0 + 30 + i * 52, <tspan fill={i === 2 ? NEON : "#9fd3ff"}>{s}</tspan>, fade(t, T("install-code.1", .05 + i * .12), .15)))}
          {t > T("install-code.1", .5) && line(y0 + 230, <tspan fill="#f2efe8">{"> " + typed("/job-hunt", P("install-code.1", .5, .7))}</tspan>)}
          {t > T("install-code.1", .72) && <Pop x={x0 + 300} y={y0 + 300} t={t} at={T("install-code.1", .72)} d={.25}>
            <rect x={x0} y={y0 + 256} width={830} height={96} rx={14} fill="#2e2b27" stroke="#4a463f" strokeWidth={3} />
            <text x={x0 + 24} y={y0 + 296} className="sd-mono" fontSize={27} fill={ORANGE}>/job-hunt</text>
            <text x={x0 + 24} y={y0 + 334} className="sd-ui" fontSize={24} fill="#bdb8ad">Use when the user wants to find or apply for jobs</text>
          </Pop>}
        </g>}
        {is("install-code.2") && <g>
          {line(y0 + 30, <tspan fill="#f2efe8">{"> " + typed(cmd1, P("install-code.2", 0, .3))}</tspan>)}
          {t > T("install-code.2", .34) && line(y0 + 82, <tspan fill="#5fd38d">✓ Marketplace added</tspan>)}
          {t > T("install-code.2", .4) && line(y0 + 160, <tspan fill="#f2efe8">{"> " + typed(cmd2, P("install-code.2", .4, .66))}</tspan>)}
          {t > T("install-code.2", .7) && line(y0 + 212, <tspan fill="#5fd38d">✓ Installed career-ops</tspan>)}
          {t > T("install-code.2", .76) && line(y0 + 290, <tspan fill="#f2efe8">{"> /career-ops scan"}</tspan>, fade(t, T("install-code.2", .76)))}
        </g>}
      </Win>
      {is("install-code.2") && <g>
        <Pill x={300} y={925} text="1. marketplace add" size={32} t={t} at={T("install-code.2", .34)} />
        <Pill x={760} y={925} text="2. install" size={32} t={t} at={T("install-code.2", .7)} />
      </g>}
    </g>;
  };

  // ---------- the demo: one line to Claude, Claude does the rest ----------
  const JOBS: [string, string, string, number][] = [["Nimbus Pay", "Backend Engineer", "#4f7cff", 4.6], ["Kite Logistics", "SDE II, Backend", "#2bb3a3", 4.2], ["Orbit Health", "Platform Engineer", "#c45bff", 3.8], ["Pixel Retail", "Frontend Lead", "#ff8a3d", 3.1]];
  const ASK = "Mere CV se match karti backend jobs dhoondho, aur apply karo";
const CUT = ASK.indexOf("dhoondho");
  const chatScene = () => {
    const cx = W.x + 40, cw = W.w - 80, top = W.y + 80;
    const askSent = t > T("ask.1", .72);
    const kick = is("ask.0") ? "NOW THE MAGIC ✨" : is("ask.1") ? "JUST ONE LINE" : is("search.0") ? "SEARCH" : is("search.1") ? "MATCH WITH YOUR CV" : "SCORE EVERY JOB";
    const chip = t > T("ask.1", .85);
    const steps = ["Searching job boards", "Reading 37 postings", "Matching with your CV"];
    const listOn = t >= at("search.1");
    const typedAsk = is("ask.1") ? typed(ASK, P("ask.1", .05, .68)) : "";
    return <g>
      <Kicker text={kick} t={t} at={at(current)} />
      {is("ask.0") && Array.from({ length: 10 }, (_, i) => {
        const u = (t - at("ask.0") - i * .08) / 1.2; if (u <= 0 || u > 1) return null;
        const a = i / 10 * Math.PI * 2;
        return <Spark key={i} x={540 + Math.cos(a) * (380 + 120 * u)} y={600 + Math.sin(a) * (300 + 90 * u)} r={22 * (1 - u * .6)} c={i % 2 ? NEON : ORANGE} spin={u * 180} />;
      })}
      <Win tag="DEMO" title={<g><Spark x={W.x + 150} y={W.y + 29} r={13} /><text x={W.x + 172} y={W.y + 40} className="sd-serif" fontSize={28} fill={TXT}>Claude</text></g>}>
        {!askSent && <g>
          <Spark x={540} y={W.y + 270} r={56} spin={t * 30} />
          <text x={540} y={W.y + 400} textAnchor="middle" className="sd-serif" fontSize={44} fill={TXT}>How can I help you today?</text>
          <rect x={cx} y={W.y + W.h - 250} width={cw} height={200} rx={28} fill="#fff" stroke={is("ask.1") ? ORANGE : LINE} strokeWidth={is("ask.1") ? 4 : 3} />
          {typedAsk ? <g>
            <text x={cx + 32} y={W.y + W.h - 190} className="sd-ui" fontSize={32} fill={TXT}>{typedAsk.slice(0, CUT)}</text>
            <text x={cx + 32} y={W.y + W.h - 145} className="sd-ui" fontSize={32} fill={TXT}>{typedAsk.slice(CUT)}{t % .6 < .3 ? "▌" : ""}</text>
          </g> : <text x={cx + 32} y={W.y + W.h - 190} className="sd-ui" fontSize={30} fill="#a29d92">Reply to Claude…</text>}
          <circle cx={cx + cw - 50} cy={W.y + W.h - 100} r={28} fill={ORANGE} />
          <path d={`M ${cx + cw - 50} ${W.y + W.h - 86} L ${cx + cw - 50} ${W.y + W.h - 114} M ${cx + cw - 62} ${W.y + W.h - 102} L ${cx + cw - 50} ${W.y + W.h - 114} L ${cx + cw - 38} ${W.y + W.h - 102}`} stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>}
        {askSent && <g>
          <Pop x={700} y={top + 50} t={t} at={T("ask.1", .72)} d={.3}>
            <rect x={cx + 180} y={top} width={cw - 180} height={110} rx={24} fill={SIDE} />
            <text x={cx + 210} y={top + 44} className="sd-ui" fontSize={29} fill={TXT}>{ASK.slice(0, CUT)}</text>
            <text x={cx + 210} y={top + 86} className="sd-ui" fontSize={29} fill={TXT}>{ASK.slice(CUT)}</text>
          </Pop>
          <Spark x={cx + 24} y={top + 160} r={20} spin={listOn ? 0 : t * 90} />
          {chip && <Pop x={cx + 200} y={top + 160} t={t} at={T("ask.1", .85)} d={.25}>
            <rect x={cx + 60} y={top + 136} width={330} height={50} rx={25} fill="#fbe3d9" stroke={ORANGE} strokeWidth={3} />
            <text x={cx + 225} y={top + 170} textAnchor="middle" className="sd-b" fontSize={24} fill="#8a3b1f">Using skill · job-hunt</text>
          </Pop>}
          {!listOn && t >= at("search.0") && steps.map((s, i) => {
            const st = T("search.0", .05 + i * .28);
            return t > st ? <g key={s} opacity={fade(t, st, .15)}>
              {t > st + .35 ? <Check x={cx + 40} y={top + 245 + i * 70} r={18} /> : <circle cx={cx + 40} cy={top + 245 + i * 70} r={16} fill="none" stroke={ORANGE} strokeWidth={5} strokeDasharray="60 40" transform={`rotate(${t * 400} ${cx + 40} ${top + 245 + i * 70})`} />}
              <text x={cx + 76} y={top + 256 + i * 70} className="sd-ui" fontSize={30} fill={TXT}>{s}…</text>
            </g> : null;
          })}
          {listOn && <g>
            <Check x={cx + 40} y={top + 236} r={16} />
            <text x={cx + 70} y={top + 246} className="sd-ui" fontSize={26} fill={MUTED}>37 postings checked against your CV</text>
            {JOBS.map(([co, role, c, score], i) => {
              const st = T("search.1", .1 + i * .15), y = top + 280 + i * 100, skip = i === 3 && t > T("search.2", .3);
              const bar = is("search.1") ? out((t - st - .2) / .5) : 1;
              return t > st ? <g key={co} opacity={fade(t, st, .2) * (skip ? .45 : 1)}>
                <rect x={cx} y={y} width={cw} height={86} rx={18} fill="#fff" stroke={i === 0 && is("search.2") ? ORANGE : LINE} strokeWidth={i === 0 && is("search.2") ? 5 : 3} />
                <rect x={cx + 18} y={y + 17} width={52} height={52} rx={12} fill={c} />
                <text x={cx + 44} y={y + 54} textAnchor="middle" className="sd-b" fontSize={28} fill="#fff">{co[0]}</text>
                <text x={cx + 90} y={y + 38} className="sd-b" fontSize={28} fill={TXT}>{role}</text>
                <text x={cx + 90} y={y + 70} className="sd-ui" fontSize={23} fill={MUTED}>{co}</text>
                <rect x={cx + 500} y={y + 36} width={190} height={14} rx={7} fill="#ece9df" />
                <rect x={cx + 500} y={y + 36} width={190 * (score / 5) * bar} height={14} rx={7} fill={score >= 4 ? GREEN : score >= 3.5 ? GOLD : RED} />
                <text x={cx + cw - 24} y={y + 54} textAnchor="end" className="sd-b" fontSize={32} fill={TXT}>{(score * bar).toFixed(1)}</text>
                {skip && <text x={cx + 500} y={y + 80} className="sd-b" fontSize={20} fill={RED}>skip: low match</text>}
              </g> : null;
            })}
          </g>}
        </g>}
      </Win>
    </g>;
  };

  const tailorScene = () => {
    const hi = P("tailor.0", .25, .6), cover = clamp((t - at("tailor.1")) / Math.max(.6, dur("tailor.1") * .9));
    const kws = ["Go", "Kafka", "PostgreSQL"];
    return <g>
      <Kicker text={is("tailor.0") ? "CV TAILORED FOR THE BEST MATCH" : "COVER LETTER, WRITTEN"} t={t} at={at(current)} />
      <Pop x={320} y={590} t={t} at={at("tailor.0")} d={.3}>
        <Shadowed><rect x={90} y={250} width={450} height={680} rx={22} fill="#fff" stroke="#d6d4cc" strokeWidth={3} /></Shadowed>
        <rect x={90} y={250} width={450} height={70} rx={22} fill={SIDE} />
        <text x={120} y={296} className="sd-b" fontSize={26} fill={TXT}>CV_tailored.pdf</text>
        <rect x={120} y={350} width={220} height={26} rx={8} fill="#2b2b2b" />
        <rect x={120} y={390} width={300} height={14} rx={7} fill="#c9c6bd" />
        <text x={120} y={460} className="sd-b" fontSize={24} fill={MUTED}>SKILLS</text>
        {kws.map((k, i) => {
          const on = hi > i / 3;
          const w = k.length * 15 + 30, x = 120 + [0, 72, 190][i];
          return <g key={k}><rect x={x} y={478} width={w} height={46} rx={12} fill={on ? NEON : "#ece9df"} stroke={on ? INK : "none"} strokeWidth={3} />
            <text x={x + w / 2} y={510} textAnchor="middle" className="sd-b" fontSize={24} fill={INK}>{k}</text></g>;
        })}
        <text x={120} y={580} className="sd-b" fontSize={24} fill={MUTED}>EXPERIENCE</text>
        {[0, 1, 2, 3, 4].map((i) => {
          const moved = hi > .6 && i < 2;
          return <g key={i}><circle cx={128} cy={612 + i * 58} r={6} fill={INK} />
            <rect x={146} y={604 + i * 58} width={[330, 280, 350, 250, 300][i]} height={16} rx={8} fill={moved ? "#b7e36a" : "#ddd9cf"} /></g>;
        })}
      </Pop>
      {t >= at("tailor.1") && <Pop x={760} y={590} t={t} at={at("tailor.1")} d={.3}>
        <Shadowed><rect x={560} y={250} width={430} height={680} rx={22} fill="#fff" stroke={ORANGE} strokeWidth={5} /></Shadowed>
        <rect x={560} y={250} width={430} height={70} rx={22} fill="#fbe3d9" />
        <text x={590} y={296} className="sd-b" fontSize={26} fill="#8a3b1f">Cover_letter.pdf</text>
        <text x={590} y={380} className="sd-serif" fontSize={30} fill={TXT}>{typed("Dear Hiring Team,", cover * 3)}</text>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={590} y={420 + i * 52} width={[350, 320, 360, 300, 340, 260, 200][i] * clamp(cover * 8 - 1 - i)} height={16} rx={8} fill="#ddd9cf" />)}
        {cover > .9 && <text x={590} y={840} className="sd-serif" fontSize={28} fill={TXT}>Regards,</text>}
      </Pop>}
      {t >= at("tailor.1") && <Spark x={560 + 30 + 360 * clamp(cover * 1.1)} y={420 + 52 * Math.min(6, Math.floor(cover * 7))} r={18} spin={t * 200} />}
    </g>;
  };

  const applyScene = () => {
    const fields: [string, string][] = [["Full name", "Your Name"], ["Email", "you@email.com"], ["Resume", "CV_tailored.pdf ✓"], ["Why this role?", "Built payment APIs in Go + Kafka…"]];
    const fillU = is("apply.0") ? P("apply.0", .12, .95) : 1;
    const ask = t >= at("apply.1");
    const yesAt = T("apply.2", .12), submitAt = T("apply.2", .3);
    const bx = W.x, by = W.y;
    const path: [number, number, number][] = is("apply.2") ? [[at("apply.2"), 760, 900], [yesAt - .05, 400, 846], [yesAt, 400, 846]] : [];
    return <g>
      <Kicker text={is("apply.0") ? "CLAUDE FILLS THE FORM" : is("apply.1") ? "SUBMIT KARUN?" : "APPLIED"} t={t} at={at(current)} />
      <Win tag="DEMO" title={<g><rect x={bx + 130} y={by + 12} width={560} height={36} rx={18} fill="#fff" stroke={LINE} strokeWidth={2} />
        <text x={bx + 152} y={by + 38} className="sd-ui" fontSize={21} fill={MUTED}>careers.nimbuspay.example/apply</text></g>}>
        <text x={bx + 50} y={by + 125} className="sd-b" fontSize={36} fill={TXT}>Apply · Backend Engineer</text>
        {fields.map(([l, v], i) => {
          const u = clamp(fillU * 4 - i), y = by + 160 + i * 118;
          return <g key={l}>
            <text x={bx + 50} y={y + 26} className="sd-m" fontSize={24} fill={MUTED}>{l}</text>
            <rect x={bx + 50} y={y + 40} width={W.w - 100} height={62} rx={12} fill="#fff" stroke={u > 0 && u < 1 ? ORANGE : LINE} strokeWidth={u > 0 && u < 1 ? 4 : 3} />
            <text x={bx + 74} y={y + 82} className="sd-ui" fontSize={28} fill={TXT}>{typed(v, u)}{u > 0 && u < 1 && t % .5 < .25 ? "▌" : ""}</text>
          </g>;
        })}
        {is("apply.0") && <g><rect x={bx + W.w - 340} y={by + 80} width={300} height={50} rx={25} fill="#fbe3d9" /><Spark x={bx + W.w - 312} y={by + 105} r={14} spin={t * 200} />
          <text x={bx + W.w - 290} y={by + 114} className="sd-b" fontSize={22} fill="#8a3b1f">Claude is filling…</text></g>}
        <rect x={bx + 50} y={by + 650} width={260} height={66} rx={16} fill={t > submitAt ? GREEN : INK} transform={t > submitAt && t < submitAt + .15 ? `translate(0 4)` : undefined} />
        <text x={bx + 180} y={by + 693} textAnchor="middle" className="sd-b" fontSize={30} fill="#fff">{t > submitAt ? "Submitted ✓" : "Submit"}</text>
        {ask && t < submitAt && <Pop x={680} y={by + 620} t={t} at={at("apply.1")} d={.3}>
          <Shadowed><rect x={bx + 340} y={by + 520} width={560} height={200} rx={24} fill="#fff" stroke={ORANGE} strokeWidth={4} /></Shadowed>
          <Spark x={bx + 380} y={by + 568} r={18} />
          <text x={bx + 410} y={by + 578} className="sd-serif" fontSize={30} fill={TXT}>Sab fields bhar diye.</text>
          <text x={bx + 410} y={by + 618} className="sd-serif" fontSize={30} fill={TXT}>Submit karun?</text>
          <rect x={bx + 410} y={by + 645} width={150} height={56} rx={16} fill={t > yesAt ? GREEN : ORANGE} />
          <text x={bx + 485} y={by + 683} textAnchor="middle" className="sd-b" fontSize={28} fill="#fff">Haan</text>
          <rect x={bx + 580} y={by + 645} width={150} height={56} rx={16} fill="#fff" stroke={LINE} strokeWidth={3} />
          <text x={bx + 655} y={by + 683} textAnchor="middle" className="sd-b" fontSize={28} fill={TXT}>Ruko</text>
        </Pop>}
        <Cursor t={t} path={path} clicks={is("apply.2") ? [yesAt] : []} />
      </Win>
      {t > T("apply.2", .38) && <Stamp x={700} y={640} text="APPLIED ✓" t={t} at={T("apply.2", .38)} c={GREEN} size={78} rot={-7} />}
    </g>;
  };

  const trackerScene = () => {
    const rows: [string, string, string, string][] = [["Nimbus Pay", "Backend Eng", "Applied ✓", "+7 days"], ["Kite Logistics", "SDE II", "Applied ✓", "+7 days"], ["Orbit Health", "Platform Eng", "Applied ✓", "+7 days"], ["Pixel Retail", "Frontend Lead", "Skipped", "–"]];
    const cols = [W.x + 40, W.x + 320, W.x + 570, W.x + 770];
    const follow = is("tracker.1") ? P("tracker.1", .1, .4) : 0;
    return <g>
      <Kicker text={is("tracker.0") ? "EVERYTHING IN ONE TRACKER" : "FOLLOW-UPS, SORTED"} t={t} at={at(current)} />
      <Win tag="DEMO" title={<text x={W.x + 130} y={W.y + 40} className="sd-b" fontSize={26} fill={TXT}>Job tracker</text>}>
        {["Company", "Role", "Status", "Follow-up"].map((h, i) => <text key={h} x={cols[i]} y={W.y + 130} className="sd-b" fontSize={26} fill={MUTED}>{h}</text>)}
        <line x1={W.x + 30} y1={W.y + 150} x2={W.x + W.w - 30} y2={W.y + 150} stroke={LINE} strokeWidth={3} />
        {follow > 0 && <rect x={cols[3] - 16} y={W.y + 92} width={170} height={560} rx={18} fill={NEON} opacity={.25 * follow} />}
        {rows.map((r, i) => {
          const st = T("tracker.0", .1 + i * .2), y = W.y + 220 + i * 120;
          return t > st ? <g key={r[0]} opacity={fade(t, st, .2) * (i === 3 ? .55 : 1)}>
            <text x={cols[0]} y={y} className="sd-b" fontSize={29} fill={TXT}>{r[0]}</text>
            <text x={cols[1]} y={y} className="sd-ui" fontSize={27} fill={TXT}>{r[1]}</text>
            <rect x={cols[2] - 10} y={y - 34} width={170} height={48} rx={24} fill={i === 3 ? "#ece9df" : "#dff3e5"} />
            <text x={cols[2] + 75} y={y} textAnchor="middle" className="sd-b" fontSize={24} fill={i === 3 ? MUTED : GREEN}>{r[2]}</text>
            <text x={cols[3]} y={y} className="sd-b" fontSize={27} fill={TXT}>{r[3]}</text>
            <line x1={W.x + 30} y1={y + 44} x2={W.x + W.w - 30} y2={y + 44} stroke="#efece3" strokeWidth={3} />
          </g> : null;
        })}
        {follow > .5 && <g transform={`translate(${cols[3] - 44} ${W.y + 120}) rotate(${Math.sin(t * 18) * 12})`}>
          <path d="M -16 8 Q -16 -18 0 -18 Q 16 -18 16 8 L 22 16 L -22 16 Z" fill={GOLD} stroke={INK} strokeWidth={3} /><circle cy={22} r={5} fill={INK} />
        </g>}
      </Win>
    </g>;
  };

  // ---------- rule + CTA ----------
  const ctaScene = () => {
    if (is("cta.0")) return <g>
      <Kicker text="THE RULE" t={t} at={at("cta.0")} />
      <Big text="Repeat task?" t={t} at={at("cta.0") + .1} size={110} y={420} />
      <Pop x={540} y={560} t={t} at={T("cta.0", .35)}><text x={540} y={590} textAnchor="middle" className="ad-m" fontSize={110} fill={INK}>↓</text></Pop>
      <Tile x={360} y={760} s={200} t={t} at={T("cta.0", .45)}><Doc /></Tile>
      <Marker x={700} y={790} text="make a skill" t={t} at={T("cta.0", .55)} size={58} />
    </g>;
    const pulse = 1 + Math.sin(t * 6) * .03;
    if (yt) {
      // YouTube ending: no DMs on YouTube, so the link lives in the description
      if (is("cta.1")) return <g>
        <Kicker text="CAREER-OPS" t={t} at={at("cta.1")} />
        <Big text="Link in" t={t} at={at("cta.1") + .05} size={130} y={400} />
        <Marker x={540} y={580} text="description" t={t} at={at("cta.1") + .3} size={100} />
        <Pop x={540} y={760} t={t} at={at("cta.1") + .6}><text x={540} y={800 + Math.sin(t * 6) * 10} textAnchor="middle" className="ad-m" fontSize={150} fill={INK}>↓</text></Pop>
      </g>;
      return <g>
        <text x={540} y={360} textAnchor="middle" className="ad-m" fontSize={96} fill={INK} opacity={fade(t, at("cta.2"))}>Tumhari pehli</text>
        <text x={540} y={470} textAnchor="middle" className="ad-m" fontSize={96} fill={ORANGE} opacity={fade(t, at("cta.2") + .1)}>skill?</text>
        <text x={540} y={560} textAnchor="middle" className="ad-p" fontSize={52} fill={SOFT} opacity={fade(t, at("cta.2") + .3)}>comment karo</text>
        <Pop x={540} y={720} t={t} at={T("cta.2", .45)}>
          <g transform={`translate(540 720) scale(${pulse}) translate(-540 -720)`}>
            <rect x={290} y={660} width={500} height={120} rx={60} fill={RED} />
            <text x={540} y={742} textAnchor="middle" className="ad-m" fontSize={60} fill="#fff">SUBSCRIBE</text>
          </g>
        </Pop>
      </g>;
    }
    return <g>
      <text x={540} y={330} textAnchor="middle" className="ad-m" fontSize={110} fill={INK} opacity={fade(t, at("cta.1"))}>Comment</text>
      <Pop x={540} y={500} t={t} at={at("cta.1") + .15}>
        <g transform={`translate(540 500) scale(${pulse}) translate(-540 -500)`}>
          <rect x={160} y={400} width={760} height={200} rx={100} fill={ORANGE} />
          <text x={540} y={540} textAnchor="middle" className="ad-m" fontSize={140} fill="#fff" letterSpacing={6}>SKILLS</text>
        </g>
      </Pop>
      <Pill x={540} y={710} text="career-ops link + install guide" size={38} t={t} at={T("cta.1", .3)} />
      <Pop x={540} y={850} t={t} at={T("cta.1", .55)}>
        <g transform="translate(400 850)"><path d="M -40 0 L 44 -36 L 20 40 L 6 10 Z" fill={INK} /><path d="M 6 10 L 44 -36" stroke="#fff" strokeWidth={4} /></g>
        <text x={470} y={872} className="ad-m" fontSize={64} fill={INK}>in your DM</text>
      </Pop>
    </g>;
  };

  const sceneRanges: [string, string, () => ReactNode][] = [["hook.0", "hook.1", hookScene], ["stars.0", "stars.1", starsScene], ["roadmap.0", "roadmap.2", roadmapScene],
    ["story.0", "story.2", storyScene], ["what.0", "what.3", whatScene], ["load.0", "load.2", loadScene], ["install-app.0", "install-app.3", appScene],
    ["install-code.0", "install-code.2", codeScene], ["ask.0", "search.2", chatScene], ["tailor.0", "tailor.1", tailorScene], ["apply.0", "apply.2", applyScene],
    ["tracker.0", "tracker.1", trackerScene], ["cta.0", "cta.2", ctaScene]];

  return <article id="reel-frame" className="reel ad sd">
    <svg className="en-svg" viewBox="0 0 1080 1920" role="img" aria-label="A cartoon developer with glasses, a beard and a blue sudoengineer.ai tee explains Claude Skills: a developer's career-ops skill checked 740 jobs and got him hired, what a SKILL.md is, how to install a skill in the Claude app and Claude Code, and a demo where Claude finds jobs, tailors a CV, fills a form and tracks applications.">
      <defs>
        <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="sd-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity=".18" /></filter>
      </defs>
      {sceneRanges.map(([from, to, draw]) => { const o = O(from, to); return o > 0 ? <g key={from} opacity={o}>{draw()}</g> : null; })}
      <Puppet cues={cues} t={t} mouth={mouth} x={-65} y={-28} scale={1.12} />
    </svg>
    <div className="ad-cap"><p>{caption}</p></div>
    <div className="ad-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
  </article>;
}
