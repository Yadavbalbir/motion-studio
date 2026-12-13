import { useMemo, type ReactNode } from "react";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { Puppet, type PoseName } from "./motion/Puppet";
import { rsKeyTimes } from "./resumeModel";
import mouthData from "./data/resume-ats-mouth.json";
import { Big, CrossMark, Kicker, Marker, NEON, Pill, Pop, Stamp, Tile, backOut, fade } from "./AvatarDemoFrame";
import "./emailNotes.css";
import "./avatarDemo.css";
import "./skillsDemo.css";

// Resume ATS Short (slug resume-ats): the locked avatar at the bottom, one idea at a time on top. ATS scenes are simple
// diagrams; the fix is a recreation of Claude Code running the ResumeSkills ATS optimizer, tagged DEMO (scores, keywords
// and the rewritten bullet are example values, never spoken as facts).
const INK = "#111", SOFT = "#77797e", RED = "#e23b2e", GOLD = "#d9a514", GREEN = "#2a9d4b", BLUE = "#3b6fe0";
const ORANGE = "#d97757", CREAM = "#faf9f5", LINE = "#e3dfd3", TXT = "#1f1e1d", MUTED = "#6f6b62";
const W = { x: 70, y: 232, w: 940, h: 748 };

const typed = (s: string, u: number) => s.slice(0, Math.round(s.length * clamp(u)));
const ease = (u: number) => u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;

function Spark({ x, y, r = 22, c = ORANGE, spin = 0 }: { x: number; y: number; r?: number; c?: string; spin?: number }) {
  const rays = [1, .72, .92, .66, 1, .78, .9, .64, .98, .74, .88, .7];
  return <g transform={`translate(${x} ${y}) rotate(${spin})`} stroke={c} strokeWidth={r * .26} strokeLinecap="round">
    {rays.map((l, i) => { const a = i / rays.length * Math.PI * 2; return <line key={i} x1={Math.cos(a) * r * .18} y1={Math.sin(a) * r * .18} x2={Math.cos(a) * r * l} y2={Math.sin(a) * r * l} />; })}
  </g>;
}
const Shadowed = ({ children }: { children: ReactNode }) => <g filter="url(#rs-shadow)">{children}</g>;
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
function Check({ x, y, r = 20, c = GREEN }: { x: number; y: number; r?: number; c?: string }) {
  return <g><circle cx={x} cy={y} r={r} fill={c} /><path d={`M ${x - r * .45} ${y} L ${x - r * .1} ${y + r * .35} L ${x + r * .5} ${y - r * .35}`} stroke="#fff" strokeWidth={r * .26} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>;
}
/** A plain one-column resume page, top-left at (x, y), w wide. */
function Page({ x, y, w = 300, h = 400, o = 1, rot = 0 }: { x: number; y: number; w?: number; h?: number; o?: number; rot?: number }) {
  const k = w / 300;
  return <g opacity={o} transform={`rotate(${rot} ${x + w / 2} ${y + h / 2})`}>
    <rect x={x} y={y} width={w} height={h} rx={14 * k} fill="#fff" stroke={INK} strokeWidth={5} />
    <rect x={x + 26 * k} y={y + 30 * k} width={150 * k} height={20 * k} rx={6 * k} fill={INK} />
    <rect x={x + 26 * k} y={y + 62 * k} width={210 * k} height={10 * k} rx={5 * k} fill="#c9c6bd" />
    {[0, 1, 2].map((s) => <g key={s}>
      <rect x={x + 26 * k} y={y + (100 + s * 95) * k} width={90 * k} height={12 * k} rx={5 * k} fill={BLUE} />
      {[0, 1, 2].map((l) => <rect key={l} x={x + 26 * k} y={y + (124 + s * 95 + l * 20) * k} width={[240, 200, 220][l] * k} height={9 * k} rx={4 * k} fill="#ddd9cf" />)}
    </g>)}
  </g>;
}
function Ring({ x, y, r, v, c }: { x: number; y: number; r: number; v: number; c: string }) {
  const C = 2 * Math.PI * r;
  return <g>
    <circle cx={x} cy={y} r={r} fill="none" stroke="#ece9df" strokeWidth={r * .2} />
    <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={r * .2} strokeLinecap="round" strokeDasharray={`${C * v / 100} ${C}`} transform={`rotate(-90 ${x} ${y})`} />
    <text x={x} y={y + r * .22} textAnchor="middle" className="ad-m" fontSize={r * .62} fill={TXT}>{Math.round(v)}%</text>
  </g>;
}

export function ResumeDemoFrame({ timeline, frame }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const { segs, A, N, live } = useMemo(() => rsKeyTimes(timeline), [timeline]);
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

  const cue = (key: string, dt: number, p: PoseName): [number, PoseName] | null => A[key] === Infinity ? null : [A[key] + dt, p];
  const cues = ([
    [0, "shrug"], cue("hook.1", 0, "wag"), cue("hook.1", 1.4, "explain"), cue("hook.2", 0, "pointR"), cue("hook.2", 2.2, "one"),
    cue("ats.0", 0, "handsUp"), cue("ats.1", 0, "explain"), cue("ats.2", 0, "three"), cue("ats.3", 0, "pointR"),
    cue("twist.0", 0, "handsUp"), cue("twist.0", 1.2, "wag"), cue("twist.1", 0, "shrug"), cue("twist.2", 0, "explain"), cue("twist.3", 0, "three"),
    cue("galti.0", 0, "shrug"), cue("galti.1", 0, "pointR"), cue("galti.2", 0, "wag"), cue("galti.3", 0, "explain"),
    cue("fix.0", 0, "handsUp"), cue("fix.0", 2, "thumb"), cue("fix.1", 0, "one"), cue("fix.2", 0, "pointR"), cue("fix.3", 0, "explain"),
    cue("skill.0", 0, "one"), cue("skill.1", 0, "two"), cue("skill.2", 0, "three"), cue("skill.3", 0, "pointR"), cue("skill.3", 1.8, "thumb"),
    cue("cta.0", 0, "one"), cue("cta.0", 1.6, "wag"), cue("cta.1", 0, "shrug"), cue("cta.2", 0, "explain"), cue("cta.3", 0, "pointR"), cue("cta.3", 1.6, "handsUp"), cue("cta.4", 0, "wave"),
  ] as ([number, PoseName] | null)[]).filter((c): c is [number, PoseName] => !!c).sort((p, q) => p[0] - q[0]);

  // word-by-word caption: the 3-word group holding the current word
  const seg = segs.find((s) => t >= s.start && t < s.end + .25);
  let caption: ReactNode = null;
  if (seg) {
    const words = seg.text.split(" "), total = seg.text.length, p = clamp((t - seg.start) / Math.max(.3, seg.end - seg.start)) * total;
    let acc = 0, cur = 0;
    words.forEach((w, i) => { if (p >= acc) cur = i; acc += w.length + 1; });
    const g = Math.floor(cur / 3) * 3;
    caption = words.slice(g, g + 3).map((w, i) => <span key={g + i} className={g + i === cur ? "on" : g + i < cur ? "past" : ""}>{w}</span>);
  }

  // ---------- hook: applied → rejected, HR?, the ATS scanner ----------
  const MAILS: [string, string, string][] = [["Nimbus Pay", "Application received ✓", GREEN], ["Nimbus Pay", "Unfortunately, we have decided…", RED],
    ["Kite Logistics", "Unfortunately, we will not…", RED], ["Orbit Health", "Unfortunately, after review…", RED], ["Pixel Retail", "Unfortunately, we are moving…", RED]];
  const hookScene = () => {
    if (is("hook.0")) {
      const h0 = at("hook.0");
      return <g>
        <Kicker text="APPLIED → REJECTED" t={t} at={0} />
        <Win tag="DEMO" title={<text x={W.x + 130} y={W.y + 40} className="sd-b" fontSize={26} fill={TXT}>Inbox</text>}>
          {MAILS.map(([from, sub, c], i) => {
            const st = h0 + .05 + i * .3, u = out((t - st) / .3);
            if (u <= 0) return null;
            const y = W.y + 90 + i * 125;
            return <g key={i} opacity={u} transform={`translate(0 ${(1 - u) * -40})`}>
              <rect x={W.x + 30} y={y} width={W.w - 60} height={105} rx={18} fill="#fff" stroke={i ? "#f3c9c4" : LINE} strokeWidth={3} />
              <circle cx={W.x + 82} cy={y + 52} r={26} fill={c} opacity={.9} />
              <text x={W.x + 82} y={y + 62} textAnchor="middle" className="sd-b" fontSize={26} fill="#fff">{from[0]}</text>
              <text x={W.x + 130} y={y + 44} className="sd-b" fontSize={28} fill={TXT}>{from}</text>
              <text x={W.x + 130} y={y + 82} className="sd-ui" fontSize={26} fill={i ? RED : MUTED}>{sub}</text>
              <text x={W.x + W.w - 60} y={y + 44} textAnchor="end" className="sd-ui" fontSize={22} fill={MUTED}>{i ? `${i * 2} min` : "now"}</text>
            </g>;
          })}
        </Win>
        {t > h0 + 1.3 && <Stamp x={560} y={880} text="REJECTED" t={t} at={h0 + 1.3} size={84} rot={-8} />}
      </g>;
    }
    if (is("hook.1")) {
      const h1 = at("hook.1"), fly = out(P("hook.1", .35, .75));
      return <g>
        <Kicker text={t < T("hook.1", .38) ? "YEH GALTI" : "HR PADH RAHA HAI?"} t={t} at={t < T("hook.1", .38) ? h1 : T("hook.1", .38)} />
        {t < T("hook.1", .38) && <Big text="1 galti" t={t} at={h1} size={170} y={600} c={RED} />}
        {t >= T("hook.1", .38) && <g>
          <Tile x={790} y={560} s={260} kind="grey" t={t} at={T("hook.1", .38)}>
            <g fill="#f2f2f2"><circle cx={0} cy={-36} r={38} /><path d="M -70 72 Q -70 6 0 6 Q 70 6 70 72 Z" /></g>
          </Tile>
          <text x={790} y={760} textAnchor="middle" className="ad-m" fontSize={56} fill={INK} opacity={fade(t, T("hook.1", .45))}>HR</text>
          <Page x={140 + 260 * fly} y={430 - 90 * Math.sin(fly * Math.PI)} w={220} h={290} rot={-8 + 14 * fly} />
          {t > T("hook.1", .75) && <Pop x={940} y={380} t={t} at={T("hook.1", .75)}><text x={940} y={440} textAnchor="middle" className="ad-m" fontSize={180} fill={RED}>?</text></Pop>}
        </g>}
      </g>;
    }
    const h2 = at("hook.2"), pull = out(P("hook.2", .05, .4)), beam = (Math.sin(t * 7) + 1) / 2;
    return <g>
      <Kicker text="FIRST READER = SOFTWARE" t={t} at={h2} />
      <g opacity={.35 + .65 * (1 - pull)}>
        <g fill={SOFT} transform="translate(180 470)"><circle cx={0} cy={-40} r={40} /><path d="M -74 74 Q -74 6 0 6 Q 74 6 74 74 Z" /></g>
        <text x={180} y={600} textAnchor="middle" className="ad-p" fontSize={36} fill={SOFT}>HR</text>
        {pull > .5 && <g stroke={RED} strokeWidth={12} strokeLinecap="round"><line x1={110} y1={380} x2={250} y2={560} /><line x1={250} y1={380} x2={110} y2={560} /></g>}
      </g>
      <Pop x={700} y={560} t={t} at={h2}>
        <Shadowed><rect x={500} y={330} width={400} height={470} rx={40} fill={INK} /></Shadowed>
        <rect x={540} y={370} width={320} height={210} rx={22} fill="#1f2a12" stroke={NEON} strokeWidth={5} />
        <text x={700} y={500} textAnchor="middle" className="ad-m" fontSize={110} fill={NEON}>ATS</text>
        <rect x={548} y={380 + 190 * beam} width={304} height={6} rx={3} fill={NEON} opacity={.8} />
        <rect x={560} y={640} width={280} height={26} rx={13} fill="#2c2c2c" />
        {[0, 1, 2].map((i) => <circle key={i} cx={600 + i * 50} cy={730} r={14} fill={i === 0 ? NEON : "#3a3a3a"} />)}
      </Pop>
      <Page x={330 + 260 * pull} y={420 + 210 * pull} w={200 * (1 - .55 * pull)} h={260 * (1 - .55 * pull)} rot={6 - 6 * pull} o={1 - clamp((pull - .9) / .1)} />
      {t > T("hook.2", .55) && <Marker x={700} y={900} text="Applicant Tracking System" t={t} at={T("hook.2", .55)} size={44} />}
    </g>;
  };

  // ---------- ATS: 97.8% of the Fortune 500, parse, search + rank ----------
  const atsScene = () => {
    if (is("ats.0")) {
      const a0 = at("ats.0"), lit = Math.floor(489 * out((t - a0 - .3) / 2.2));
      return <g>
        <Kicker text="FORTUNE 500" t={t} at={a0} />
        <text x={540} y={380} textAnchor="middle" className="ad-m" fontSize={170} fill={INK} opacity={fade(t, a0 + .1)}>97.8%</text>
        <text x={540} y={445} textAnchor="middle" className="ad-p" fontSize={40} fill={SOFT} opacity={fade(t, a0 + .3)}>use an ATS</text>
        {Array.from({ length: 500 }, (_, i) => {
          const cx = 120 + (i % 25) * 35, cy = 500 + Math.floor(i / 25) * 21;
          return <circle key={i} cx={cx} cy={cy} r={8.5} fill={i < lit ? ORANGE : "#d6d4cc"} opacity={fade(t, a0 + (i % 25) * .01)} />;
        })}
        <Pill x={540} y={955} text="Jobscan · 2025" size={30} t={t} at={T("ats.0", .6)} fill="#e9e7e0" c={MUTED} />
      </g>;
    }
    if (is("ats.1") || is("ats.2")) {
      const split = is("ats.2") ? out(P("ats.2", 0, .8)) : 0;
      const fields: [string, string][] = [["Name", "Your Name"], ["Skills", "React · Node.js · SQL"], ["Experience", "2 yrs · Backend Dev"]];
      return <g>
        <Kicker text="STEP 1: PARSE" t={t} at={at("ats.1")} />
        <Pop x={260} y={590} t={t} at={at("ats.1")}><Page x={110} y={380} w={300} h={400} /></Pop>
        {is("ats.1") && <g>
          <Pop x={540} y={580} t={t} at={T("ats.1", .3)}><text x={540} y={605} textAnchor="middle" className="ad-m" fontSize={90} fill={INK}>→</text></Pop>
          <Pop x={790} y={580} t={t} at={T("ats.1", .45)}>
            <rect x={640} y={430} width={300} height={300} rx={24} fill="#0e0e0e" />
            {Array.from({ length: 7 }, (_, i) => <text key={i} x={665} y={480 + i * 38} className="sd-mono" fontSize={22} fill={NEON} opacity={fade(t, T("ats.1", .45 + i * .06), .1)}>{typed("plain text ▒▒▒▒▒▒▒▒", 1).slice(0, 10 + (i * 7) % 9)}</text>)}
          </Pop>
        </g>}
        {is("ats.2") && fields.map(([l, v], i) => {
          const u = clamp(split * 3 - i);
          return <g key={l} opacity={clamp(u * 2)} transform={`translate(${(1 - u) * -200} 0)`}>
            <text x={520} y={400 + i * 170} className="sd-m" fontSize={30} fill={MUTED}>{l}</text>
            <rect x={520} y={420 + i * 170} width={460} height={80} rx={16} fill="#fff" stroke={i === 1 ? BLUE : LINE} strokeWidth={i === 1 ? 5 : 3} />
            <text x={545} y={472 + i * 170} className="sd-b" fontSize={32} fill={TXT}>{v}</text>
          </g>;
        })}
      </g>;
    }
    const q = "React  Node.js  AWS", qU = P("ats.3", 0, .25), rank = out(P("ats.3", .3, .7));
    const rows: [string, number][] = [["Candidate A", 92], ["Candidate B", 88], ["Candidate C", 81], ["Candidate D", 74], ["You", 31]];
    return <g>
      <Kicker text="STEP 2: SEARCH + RANK" t={t} at={at("ats.3")} />
      <Win tag="DEMO" title={<text x={W.x + 130} y={W.y + 40} className="sd-b" fontSize={26} fill={TXT}>Recruiter view</text>}>
        <rect x={W.x + 40} y={W.y + 86} width={W.w - 80} height={74} rx={37} fill="#fff" stroke={BLUE} strokeWidth={4} />
        <circle cx={W.x + 90} cy={W.y + 120} r={16} fill="none" stroke={MUTED} strokeWidth={5} /><line x1={W.x + 102} y1={W.y + 132} x2={W.x + 116} y2={W.y + 146} stroke={MUTED} strokeWidth={5} strokeLinecap="round" />
        <text x={W.x + 130} y={W.y + 134} className="sd-b" fontSize={32} fill={TXT}>{typed(q, qU)}{qU < 1 && t % .5 < .25 ? "▌" : ""}</text>
        {rows.map(([n, s], i) => {
          const you = n === "You", order = you ? 2 + 2 * rank : i < 2 ? i : i + 1 - rank, y = W.y + 200 + order * 105;
          return <g key={n} opacity={fade(t, T("ats.3", .25 + i * .03), .2)}>
            <rect x={W.x + 40} y={y} width={W.w - 80} height={88} rx={18} fill={you ? "#fdecea" : "#fff"} stroke={you ? RED : LINE} strokeWidth={you ? 5 : 3} />
            <text x={W.x + 70} y={y + 57} className="sd-b" fontSize={30} fill={MUTED}>#{Math.round(order + 1)}</text>
            <text x={W.x + 160} y={y + 57} className="sd-b" fontSize={32} fill={you ? RED : TXT}>{n}</text>
            <rect x={W.x + 520} y={y + 36} width={240} height={16} rx={8} fill="#ece9df" />
            <rect x={W.x + 520} y={y + 36} width={240 * s / 100} height={16} rx={8} fill={you ? RED : GREEN} />
            <text x={W.x + W.w - 70} y={y + 57} textAnchor="end" className="sd-b" fontSize={30} fill={TXT}>{s}%</text>
          </g>;
        })}
      </Win>
    </g>;
  };

  // ---------- twist: not rejected, buried; knockout questions ----------
  const twistScene = () => {
    if (is("twist.0")) {
      const w0 = at("twist.0");
      return <g>
        <Kicker text="AB TWIST" t={t} at={w0} />
        <text x={540} y={420} textAnchor="middle" className="ad-m" fontSize={120} fill={INK} opacity={fade(t, w0 + .05)}>Auto-reject?</text>
        {t > T("twist.0", .4) && <Stamp x={540} y={590} text="MOSTLY NO" t={t} at={T("twist.0", .4)} size={96} c={GREEN} rot={-5} />}
        <Pop x={540} y={820} t={t} at={T("twist.0", .65)}>
          <rect x={170} y={770} width={740} height={100} rx={50} fill={INK} />
          <text x={540} y={835} textAnchor="middle" className="ad-p" fontSize={36} fill={NEON}>23 of 25 recruiters: no auto-reject</text>
        </Pop>
        <text x={540} y={930} textAnchor="middle" className="sd-ui" fontSize={26} fill={SOFT} opacity={fade(t, T("twist.0", .75))}>Enhancv recruiter interviews</text>
      </g>;
    }
    if (is("twist.1")) {
      const scroll = ease(P("twist.1", .1, .8)), n = 16, rowH = 64, listH = n * rowH, view = 560;
      const off = scroll * (listH - view + 24);
      return <g>
        <Kicker text="NOT REJECTED. BURIED." t={t} at={at("twist.1")} />
        <defs><clipPath id="rs-list"><rect x={150} y={300} width={780} height={view} rx={24} /></clipPath></defs>
        <rect x={150} y={300} width={780} height={view} rx={24} fill="#fff" stroke={LINE} strokeWidth={4} />
        <g clipPath="url(#rs-list)">
          {Array.from({ length: n }, (_, i) => {
            const y = 320 + i * rowH - off, you = i === n - 1;
            return <g key={i}>
              <rect x={175} y={y} width={730} height={rowH - 12} rx={12} fill={you ? "#fdecea" : i < 3 ? "#e8f6ec" : "#f6f5f1"} stroke={you ? RED : "none"} strokeWidth={4} />
              <text x={205} y={y + 37} className="sd-b" fontSize={26} fill={you ? RED : TXT}>{you ? "You" : `Candidate ${String.fromCharCode(65 + i)}`}</text>
              {i < 3 && <text x={880} y={y + 37} textAnchor="end" className="sd-b" fontSize={22} fill={GREEN}>seen ✓</text>}
            </g>;
          })}
        </g>
        <g opacity={fade(t, at("twist.1") + .2)} clipPath="url(#rs-list)">
          <line x1={140} y1={320 + 3 * rowH - 6 - off} x2={940} y2={320 + 3 * rowH - 6 - off} stroke={GOLD} strokeWidth={6} strokeDasharray="18 12" />
          {320 + 3 * rowH - 6 - off > 330 && <text x={500} y={312 + 3 * rowH - 18 - off} textAnchor="start" className="sd-b" fontSize={24} fill={GOLD}>recruiter stops here</text>}
        </g>
        {scroll > .95 && <Pop x={540} y={930} t={t} at={T("twist.1", .82)}><text x={540} y={945} textAnchor="middle" className="ad-m" fontSize={52} fill={RED}>koi pahunchta hi nahi</text></Pop>}
      </g>;
    }
    const qs: [string, string][] = [["Notice period ≤ 30 days?", "No"], ["3+ years of experience?", "Yes"], ["Can work from Pune?", "Yes"]];
    const ans = is("twist.2") ? P("twist.2", .3, .55) : 1;
    return <g>
      <Kicker text="KNOCKOUT QUESTIONS" t={t} at={at("twist.2")} />
      <Win tag="DEMO" title={<text x={W.x + 130} y={W.y + 40} className="sd-b" fontSize={26} fill={TXT}>Apply · Backend Engineer</text>}>
        {qs.map(([q, a], i) => {
          const y = W.y + 110 + i * 150, hl = is("twist.3") && P("twist.3", 0, 1) * 3 > i;
          return <g key={q} opacity={fade(t, at("twist.2") + i * .12)}>
            <rect x={W.x + 40} y={y} width={W.w - 80} height={120} rx={20} fill="#fff" stroke={hl ? BLUE : LINE} strokeWidth={hl ? 5 : 3} />
            <text x={W.x + 70} y={y + 72} className="sd-b" fontSize={32} fill={TXT}>{q}</text>
            {i === 0 && ans > 0 && <g><rect x={W.x + W.w - 210} y={y + 30} width={130} height={60} rx={14} fill={RED} opacity={ans} />
              <text x={W.x + W.w - 145} y={y + 72} textAnchor="middle" className="sd-b" fontSize={30} fill="#fff" opacity={ans}>{a}</text></g>}
          </g>;
        })}
        {t > T("twist.2", .55) && <Pop x={540} y={W.y + 620} t={t} at={T("twist.2", .55)}>
          <rect x={W.x + 120} y={W.y + 560} width={W.w - 240} height={120} rx={24} fill={RED} />
          <text x={540} y={W.y + 638} textAnchor="middle" className="ad-m" fontSize={50} fill="#fff">Not a fit · 2 min</text>
        </Pop>}
      </Win>
    </g>;
  };

  // ---------- the mistake: a fancy two-column resume the parser can't read ----------
  const galtiScene = () => {
    if (is("galti.0")) return <g>
      <Kicker text="THE MISTAKE" t={t} at={at("galti.0")} />
      <Big text="Galti?" t={t} at={at("galti.0") + .05} size={200} y={620} c={RED} />
    </g>;
    const fancy = <g>
      <Shadowed><rect x={120} y={270} width={500} height={660} rx={22} fill="#fff" stroke="#d6d4cc" strokeWidth={3} /></Shadowed>
      <rect x={120} y={270} width={190} height={660} rx={22} fill="#2b3a67" />
      <circle cx={215} cy={360} r={56} fill="#e3b341" />
      {[0, 1, 2, 3].map((i) => <g key={i}><circle cx={160} cy={470 + i * 56} r={16} fill="#8fb3ff" /><rect x={186} y={462 + i * 56} width={100} height={14} rx={7} fill="#5d6c9c" /></g>)}
      <g>{[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={140 + c * 78} y={720 + r * 52} width={70} height={42} rx={6} fill="none" stroke="#8fb3ff" strokeWidth={3} />))}</g>
      <rect x={340} y={310} width={230} height={26} rx={8} fill={INK} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={340} y={370 + i * 62} width={[240, 200, 250, 180, 230, 210, 160, 220][i]} height={14} rx={7} fill="#ddd9cf" />)}
    </g>;
    if (is("galti.1")) return <g>
      <Kicker text="FANCY RESUME" t={t} at={at("galti.1")} />
      <Pop x={370} y={600} t={t} at={at("galti.1")} d={.3}>{fancy}</Pop>
      <Pill x={830} y={420} text="2 columns" size={40} t={t} at={T("galti.1", .12)} fill={RED} c="#fff" />
      <Pill x={830} y={600} text="icons" size={40} t={t} at={T("galti.1", .4)} fill={RED} c="#fff" />
      <Pill x={830} y={780} text="skills table" size={40} t={t} at={T("galti.1", .7)} fill={RED} c="#fff" />
      {t > T("galti.1", .12) && <line x1={630} y1={420} x2={700} y2={420} stroke={RED} strokeWidth={6} opacity={fade(t, T("galti.1", .12))} />}
      {t > T("galti.1", .4) && <line x1={300} y1={500} x2={740} y2={590} stroke={RED} strokeWidth={6} opacity={fade(t, T("galti.1", .4))} />}
      {t > T("galti.1", .7) && <line x1={300} y1={770} x2={700} y2={780} stroke={RED} strokeWidth={6} opacity={fade(t, T("galti.1", .7))} />}
    </g>;
    if (is("galti.2")) {
      const g2 = at("galti.2"), junk = ["Sk1lls ▢▢ Ex per", "ience 2021 Rea ct", "▢ ▢ Node ▢ js Edu", "cation ▢▢ B.Te ch", "+91 ▢▢▢ Pro je cts"];
      return <g>
        <Kicker text="ATS KO TEXT NAHI MILA" t={t} at={g2} />
        <g transform="translate(-120 40) scale(.8)">{fancy}</g>
        <Pop x={540} y={540} t={t} at={g2 + .1}><text x={515} y={575} textAnchor="middle" className="ad-m" fontSize={90} fill={INK}>→</text></Pop>
        <Pop x={790} y={560} t={t} at={g2 + .2}>
          <rect x={610} y={360} width={380} height={400} rx={24} fill="#0e0e0e" />
          {junk.map((j, i) => <text key={i} x={636} y={420 + i * 66} className="sd-mono" fontSize={26} fill={i % 2 ? "#ff8a80" : "#f2f2f2"} opacity={fade(t, g2 + .3 + i * .1, .1)}>{j}</text>)}
        </Pop>
        {t > T("galti.2", .5) && <Stamp x={790} y={860} text="TEXT LOST" t={t} at={T("galti.2", .5)} size={60} />}
      </g>;
    }
    const kws: [string, boolean][] = [["Node.js", true], ["SQL", true], ["Docker", false], ["CI/CD", false], ["REST APIs", false], ["AWS", false]];
    return <g>
      <Kicker text="JD KEYWORDS MISSING" t={t} at={at("galti.3")} />
      <text x={540} y={330} textAnchor="middle" className="ad-p" fontSize={40} fill={SOFT} opacity={fade(t, at("galti.3"))}>job description asks for:</text>
      {kws.map(([k, ok], i) => {
        const x = 300 + (i % 2) * 480, y = 450 + Math.floor(i / 2) * 170, st = T("galti.3", .05 + i * .12);
        return <Pop key={k} x={x} y={y} t={t} at={st}>
          <rect x={x - 210} y={y - 60} width={420} height={120} rx={26} fill={ok ? "#e8f6ec" : "#fdecea"} stroke={ok ? GREEN : RED} strokeWidth={5} />
          <text x={x - 20} y={y + 18} textAnchor="middle" className="ad-m" fontSize={48} fill={INK}>{k}</text>
          {ok ? <Check x={x + 160} y={y} r={30} /> : <CrossMark x={x + 160} y={y} r={30} />}
        </Pop>;
      })}
    </g>;
  };

  // ---------- the fix: ResumeSkills repo, install + ask in Claude Code ----------
  const fixScene = () => {
    if (is("fix.0")) {
      const f0 = at("fix.0"), k = 3494 * out(clamp((t - f0 - .6) / (dur("fix.0") * .55)));
      return <g>
        <Kicker text="THE FIX: A CLAUDE SKILL" t={t} at={f0} />
        <Pop x={540} y={540} t={t} at={f0 + .15}>
          <Shadowed><rect x={100} y={260} width={880} height={560} rx={34} fill="#0d1117" stroke="#30363d" strokeWidth={4} /></Shadowed>
          <g transform="translate(160 335)"><rect x={-18} y={-26} width={36} height={44} rx={5} fill="none" stroke="#9198a1" strokeWidth={4} /><line x1={-8} y1={-14} x2={8} y2={-14} stroke="#9198a1" strokeWidth={4} /></g>
          <text x={200} y={348} className="sd-ui" fontSize={38} fill="#4493f8">Paramchoudhary / <tspan className="sd-b">ResumeSkills</tspan></text>
          <text x={160} y={420} className="sd-ui" fontSize={30} fill="#9198a1">AI agent skills for resumes, ATS and job search</text>
          <text x={540} y={620} textAnchor="middle" className="ad-m" fontSize={150} fill="#e3b341">★ {Math.round(k).toLocaleString("en-US")}</text>
          <text x={540} y={690} textAnchor="middle" className="sd-m" fontSize={30} fill="#9198a1">GitHub stars · 7 Dec 2026 · MIT</text>
        </Pop>
        <Pill x={330} y={905} text="resume-ats-optimizer" size={34} t={t} at={T("fix.0", .6)} />
        <Pill x={800} y={905} text="resume-tailor" size={34} t={t} at={T("fix.0", .72)} />
      </g>;
    }
    const x0 = W.x + 44, y0 = W.y + 110;
    const cmd = "npx skills add Paramchoudhary/ResumeSkills -g -y", ask = "optimize my resume for ATS";
    const kick = is("fix.1") ? "1 COMMAND" : is("fix.2") ? "RESUME + JOB DESCRIPTION" : "1 PROMPT";
    const line = (y: number, children: ReactNode, o = 1) => <text x={x0} y={y} className="sd-mono" fontSize={26} opacity={o}>{children}</text>;
    const cU = is("fix.1") ? P("fix.1", 0, .75) : 1, done = !is("fix.1") || P("fix.1", 0, 1) > .8;
    const files = t >= at("fix.2") ? out(P("fix.2", .3, .8)) : 0;
    const aU = is("fix.3") ? P("fix.3", .05, .6) : 0, chip = is("fix.3") && P("fix.3", 0, 1) > .72;
    return <g>
      <Kicker text={kick} t={t} at={at(current)} />
      <Win dark tag="DEMO" title={<g><Spark x={W.x + 150} y={W.y + 29} r={13} /><text x={W.x + 172} y={W.y + 39} className="sd-b" fontSize={26} fill="#d8d3c8">Claude Code</text></g>}>
        <rect x={x0 - 10} y={W.y + 80} width={W.w - 70} height={72} rx={14} fill="none" stroke={ORANGE} strokeWidth={3} />
        <text x={x0 + 14} y={W.y + 128} className="sd-mono" fontSize={28} fill="#f2efe8"><tspan fill={ORANGE}>✻</tspan> Welcome to Claude Code</text>
        {line(y0 + 110, <tspan fill="#f2efe8">{"$ " + typed(cmd, cU)}</tspan>)}
        {done && line(y0 + 160, <tspan fill="#5fd38d">✓ Installed 20+ resume skills</tspan>)}
        {files > 0 && <g opacity={files}>
          {[["resume.pdf", "#e9604f"], ["job-description.txt", "#4f7cff"]].map(([f, c], i) => <g key={f} transform={`translate(${x0 + i * 330} ${y0 + 220 + (1 - files) * 30})`}>
            <rect width={i ? 380 : 290} height={64} rx={14} fill="#2e2b27" stroke="#4a463f" strokeWidth={3} />
            <rect x={14} y={14} width={36} height={36} rx={8} fill={c} />
            <text x={64} y={42} className="sd-mono" fontSize={24} fill="#f2efe8">{f}</text>
          </g>)}
        </g>}
        {t >= at("fix.3") && line(y0 + 360, <tspan fill="#f2efe8">{"> " + typed(ask, aU)}<tspan fill={aU < 1 && t % .5 < .25 ? "#f2efe8" : "transparent"}>▌</tspan></tspan>)}
        {chip && <Pop x={x0 + 230} y={y0 + 430} t={t} at={T("fix.3", .72)} d={.25}>
          <rect x={x0} y={y0 + 400} width={470} height={56} rx={28} fill="#3a2a22" stroke={ORANGE} strokeWidth={3} />
          <Spark x={x0 + 34} y={y0 + 428} r={14} spin={t * 120} />
          <text x={x0 + 60} y={y0 + 437} className="sd-b" fontSize={24} fill="#f4c7b3">Using skill · resume-ats-optimizer</text>
        </Pop>}
      </Win>
    </g>;
  };

  // ---------- what the skill finds, then the rewrite ----------
  const skillScene = () => {
    const sc = is("skill.3") ? 54 + 32 * ease(P("skill.3", .45, .85)) : 54 * out(P("skill.0", .1, .6));
    const col = sc >= 80 ? GREEN : sc >= 65 ? GOLD : RED;
    const kick = is("skill.0") ? "MATCH SCORE" : is("skill.1") ? "MISSING KEYWORDS" : is("skill.2") ? "FORMAT ISSUES" : "BULLETS REWRITTEN";
    const missing = ["Docker", "CI/CD", "REST APIs"], flags = ["2-column layout", "icons + skills table", "contact in header"];
    const bx = W.x + 380, by = W.y + 100;
    return <g>
      <Kicker text={kick} t={t} at={at(current)} />
      <Win tag="DEMO" title={<g><Spark x={W.x + 150} y={W.y + 29} r={13} /><text x={W.x + 172} y={W.y + 40} className="sd-b" fontSize={26} fill={TXT}>ATS report</text></g>}>
        <Ring x={W.x + 190} y={W.y + 250} r={120} v={sc} c={col} />
        <text x={W.x + 190} y={W.y + 420} textAnchor="middle" className="sd-b" fontSize={26} fill={MUTED}>ATS match</text>
        {!is("skill.3") && <g>
          <text x={bx} y={by + 20} className="sd-b" fontSize={26} fill={MUTED} opacity={fade(t, at("skill.1"))}>MISSING KEYWORDS</text>
          {missing.map((m, i) => t > T("skill.1", .08 + i * .25) || idx(current) > idx("skill.1") ? <Pop key={m} x={bx + 120} y={by + 70 + i * 66} t={t} at={T("skill.1", .08 + i * .25)} d={.25}>
            <rect x={bx} y={by + 42 + i * 66} width={250} height={52} rx={26} fill="#fdecea" stroke={RED} strokeWidth={3} />
            <text x={bx + 125} y={by + 77 + i * 66} textAnchor="middle" className="sd-b" fontSize={26} fill={RED}>+ {m}</text>
          </Pop> : null)}
          <text x={bx} y={by + 300} className="sd-b" fontSize={26} fill={MUTED} opacity={fade(t, at("skill.2"))}>FORMAT ISSUES</text>
          {flags.map((f, i) => t > T("skill.2", .08 + i * .28) ? <g key={f} opacity={fade(t, T("skill.2", .08 + i * .28), .15)}>
            <text x={bx} y={by + 350 + i * 56} className="sd-ui" fontSize={30} fill={TXT}><tspan fill={GOLD} className="sd-b">⚠ </tspan>{f}</text>
          </g> : null)}
          {is("skill.0") && <text x={bx} y={by + 200} className="sd-ui" fontSize={30} fill={MUTED} opacity={fade(t, T("skill.0", .4))}>vs the job description</text>}
        </g>}
        {is("skill.3") && <g>
          <text x={bx} y={by + 20} className="sd-b" fontSize={24} fill={MUTED}>BEFORE</text>
          <rect x={bx} y={by + 40} width={500} height={90} rx={16} fill="#fdecea" />
          <text x={bx + 20} y={by + 95} className="sd-ui" fontSize={28} fill={TXT}>• Worked on backend APIs</text>
          {t > T("skill.3", .2) && <g opacity={fade(t, T("skill.3", .2))}>
            <text x={bx} y={by + 190} className="sd-b" fontSize={24} fill={GREEN}>AFTER</text>
            <rect x={bx} y={by + 210} width={500} height={150} rx={16} fill="#e8f6ec" stroke={GREEN} strokeWidth={3} />
            <text x={bx + 20} y={by + 262} className="sd-ui" fontSize={27} fill={TXT}>{typed("• Built 12 REST APIs in Node.js,", P("skill.3", .2, .45))}</text>
            <text x={bx + 20} y={by + 304} className="sd-ui" fontSize={27} fill={TXT}>{typed("  shipped via Docker + CI/CD", P("skill.3", .45, .6))}</text>
            <text x={bx + 20} y={by + 344} className="sd-ui" fontSize={22} fill={MUTED}>{typed("  (your real numbers)", P("skill.3", .6, .68))}</text>
          </g>}
        </g>}
      </Win>
      {is("skill.3") && t > T("skill.3", .85) && <Stamp x={300} y={870} text="54 → 86" t={t} at={T("skill.3", .85)} c={GREEN} size={60} />}
    </g>;
  };

  // ---------- rule + CTA ----------
  const ctaScene = () => {
    if (is("cta.0")) return <g>
      <Kicker text="EK RULE" t={t} at={at("cta.0")} />
      <Big text="Sirf sach" t={t} at={at("cta.0") + .05} size={150} y={400} />
      <Pop x={540} y={560} t={t} at={T("cta.0", .3)}>
        <rect x={210} y={510} width={660} height={110} rx={55} fill="#e8f6ec" stroke={GREEN} strokeWidth={5} />
        <text x={500} y={583} textAnchor="middle" className="ad-m" fontSize={50} fill={INK}>Docker · I use it</text>
        <Check x={800} y={565} r={34} />
      </Pop>
      <Pop x={540} y={730} t={t} at={T("cta.0", .5)}>
        <rect x={210} y={680} width={660} height={110} rx={55} fill="#fdecea" stroke={RED} strokeWidth={5} />
        <text x={500} y={753} textAnchor="middle" className="ad-m" fontSize={50} fill={INK}>Kubernetes · never</text>
        <CrossMark x={800} y={735} r={34} />
        {t > T("cta.0", .62) && <line x1={240} y1={735} x2={240 + 520 * out((t - T("cta.0", .62)) / .3)} y2={735} stroke={RED} strokeWidth={10} strokeLinecap="round" />}
      </Pop>
    </g>;
    if (is("cta.1")) return <g>
      <Kicker text="INTERVIEW MEIN" t={t} at={at("cta.1")} />
      <Pop x={540} y={540} t={t} at={at("cta.1") + .05}>
        <rect x={140} y={380} width={800} height={260} rx={50} fill={INK} />
        <path d="M 300 640 L 270 720 L 380 640 Z" fill={INK} />
        <text x={540} y={490} textAnchor="middle" className="ad-m" fontSize={52} fill="#fff">“Explain your</text>
        <text x={540} y={570} textAnchor="middle" className="ad-m" fontSize={52} fill={NEON}>Kubernetes setup?”</text>
      </Pop>
    </g>;
    if (is("cta.2")) {
      const steps: [string, ReactNode][] = [["Resume", <g key="r" transform="scale(.42) translate(-150 -200)"><Page x={0} y={0} w={300} h={400} /></g>],
        ["Optimize", <Spark key="s" x={0} y={0} r={66} c={NEON} spin={t * 40} />], ["Apply", <g key="a" stroke={NEON} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M -54 4 L -14 44 L 58 -40" /></g>]];
      return <g>
        <Kicker text="HAR JOB KE LIYE" t={t} at={at("cta.2")} />
        {steps.map(([w, icon], i) => <g key={w}>
          <Tile x={220 + i * 320} y={540} s={230} t={t} at={at("cta.2") + i * .3} k={i} kind={P("cta.2", 0, 1) * 3 > i ? "neon" : "grey"}>{icon}</Tile>
          <text x={220 + i * 320} y={735} textAnchor="middle" className="ad-m" fontSize={50} fill={INK} opacity={fade(t, at("cta.2") + .15 + i * .3)}>{w}</text>
          {i < 2 && <text x={380 + i * 320} y={560} textAnchor="middle" className="ad-m" fontSize={70} fill={SOFT} opacity={fade(t, at("cta.2") + .3 + i * .3)}>→</text>}
        </g>)}
      </g>;
    }
    const pulse = 1 + Math.sin(t * 6) * .03;
    return <g>
      <text x={540} y={330} textAnchor="middle" className="ad-m" fontSize={110} fill={INK} opacity={fade(t, at("cta.3"))}>Comment</text>
      <Pop x={540} y={500} t={t} at={at("cta.3") + .15}>
        <g transform={`translate(540 500) scale(${pulse}) translate(-540 -500)`}>
          <rect x={160} y={400} width={760} height={200} rx={100} fill={ORANGE} />
          <text x={540} y={540} textAnchor="middle" className="ad-m" fontSize={140} fill="#fff" letterSpacing={6}>RESUME</text>
        </g>
      </Pop>
      <Pill x={540} y={710} text="skill link + install guide" size={38} t={t} at={T("cta.3", .35)} />
      <Pop x={540} y={850} t={t} at={is("cta.4") ? at("cta.4") : T("cta.3", .7)}>
        <g transform="translate(400 850)"><path d="M -40 0 L 44 -36 L 20 40 L 6 10 Z" fill={INK} /><path d="M 6 10 L 44 -36" stroke="#fff" strokeWidth={4} /></g>
        <text x={470} y={872} className="ad-m" fontSize={64} fill={INK}>in your DM</text>
      </Pop>
    </g>;
  };

  const sceneRanges: [string, string, () => ReactNode][] = [["hook.0", "hook.2", hookScene], ["ats.0", "ats.3", atsScene], ["twist.0", "twist.3", twistScene],
    ["galti.0", "galti.3", galtiScene], ["fix.0", "fix.3", fixScene], ["skill.0", "skill.3", skillScene], ["cta.0", "cta.4", ctaScene]];

  return <article id="reel-frame" className="reel ad sd">
    <svg className="en-svg" viewBox="0 0 1080 1920" role="img" aria-label="A cartoon developer with glasses, a beard and a blue sudoengineer.ai tee explains why job applications vanish: an ATS parses and ranks resumes, most ATS don't auto-reject but bury low matches, knockout questions cause instant rejections, fancy two-column resumes lose their text, and the ResumeSkills Claude skill scores the match, finds missing keywords and rewrites bullets.">
      <defs>
        <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="rs-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity=".18" /></filter>
      </defs>
      {sceneRanges.map(([from, to, draw]) => { const o = O(from, to); return o > 0 ? <g key={from} opacity={o}>{draw()}</g> : null; })}
      <Puppet cues={cues} t={t} mouth={mouth} x={-65} y={-28} scale={1.12} />
    </svg>
    <div className="ad-cap"><p>{caption}</p></div>
    <div className="ad-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
  </article>;
}
