import { useMemo, type ReactNode } from "react";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { Puppet, type PoseName } from "./motion/Puppet";
import mouthData from "./data/email-avatar-mouth.json";
import "./emailNotes.css";
import "./avatarDemo.css";

// Avatar style for the class reminder email Short (slugs email-avatar and the shorter avatar-test): light dotted
// background, the locked cartoon developer gesturing at the bottom, one idea at a time on top (kicker, big number, neon icon
// tiles, a final design diagram that builds itself), word-by-word captions in between. Scenes are keyed by caption segment.
export const NEON = "#d7ff3c", TILE = "#0e0e0e", GREY = "#55575c", GOLD = "#d9a514", INK = "#111", RED = "#e23b2e", SOFT = "#77797e";

export const backOut = (u: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
export function Pop({ x, y, t, at, d = .4, children }: { x: number; y: number; t: number; at: number; d?: number; children: ReactNode }) {
  const u = clamp((t - at) / d);
  if (u <= 0) return null;
  return <g opacity={clamp(u * 3)} transform={`translate(${x} ${y}) scale(${backOut(u)}) translate(${-x} ${-y})`}>{children}</g>;
}
export const float = (t: number, k: number) => Math.sin(t * 2 + k * 1.7) * 6;
export const fade = (t: number, at: number, d = .3) => clamp((t - at) / d);

export function Tile({ x, y, s = 220, kind = "neon", t, at, k = 0, children }: { x: number; y: number; s?: number; kind?: "neon" | "grey"; t: number; at: number; k?: number; children: ReactNode }) {
  const fy = y + float(t, k);
  return <Pop x={x} y={fy} t={t} at={at}>
    {kind === "neon" && <rect x={x - s / 2 - 6} y={fy - s / 2 - 6} width={s + 12} height={s + 12} rx={s * .19} fill={NEON} opacity={.35} filter="url(#glow)" />}
    <rect x={x - s / 2} y={fy - s / 2} width={s} height={s} rx={s * .165} fill={kind === "neon" ? TILE : GREY} stroke={kind === "neon" ? NEON : "none"} strokeWidth={7} />
    <g transform={`translate(${x} ${fy}) scale(${s / 220})`}>{children}</g>
  </Pop>;
}

// icons, drawn for a 220 px tile (Tile scales them)
export const Code = ({ size = 92 }: { size?: number }) => <text y={size * .34} textAnchor="middle" className="ad-m" fontSize={size} fill={NEON}>{"</>"}</text>;
export const Env = ({ c = NEON }: { c?: string }) => <g fill="none" stroke={c} strokeWidth={9} strokeLinejoin="round"><rect x={-66} y={-46} width={132} height={92} rx={10} /><path d="M -62 -40 L 0 8 L 62 -40" /></g>;
const Cap = () => <g fill={GOLD}><path d="M -80 -14 L 0 -52 L 80 -14 L 0 24 Z" /><path d="M -46 4 L -46 44 Q 0 70 46 44 L 46 4 L 0 26 Z" /><rect x={66} y={-14} width={8} height={60} /></g>;
export const Server = ({ c = NEON }: { c?: string }) => <g fill="none" stroke={c} strokeWidth={8}>{[-52, 0, 52].map((y) => <g key={y}><rect x={-66} y={y - 20} width={132} height={40} rx={8} /><circle cx={-40} cy={y} r={6} fill={c} /></g>)}</g>;
const Phone = () => <g fill="none" stroke={NEON} strokeWidth={8}><rect x={-44} y={-72} width={88} height={144} rx={16} /><line x1={-14} y1={-56} x2={14} y2={-56} /><rect x={-24} y={10} width={48} height={22} rx={6} fill={NEON} /></g>;
export const Doc = () => <g fill="none" stroke={NEON} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round"><path d="M -50 -70 L 24 -70 L 52 -42 L 52 70 L -50 70 Z" /><path d="M 24 -70 L 24 -42 L 52 -42" /><path d="M -28 -16 L 30 -16 M -28 10 L 30 10 M -28 36 L 10 36" /></g>;
const Shield = ({ c = "#f2f2f2" }: { c?: string }) => <g fill="none" stroke={c} strokeWidth={9} strokeLinejoin="round"><path d="M 0 -70 L 58 -48 L 58 4 Q 58 52 0 74 Q -58 52 -58 4 L -58 -48 Z" /><text y={28} textAnchor="middle" className="ad-m" fontSize={84} fill={c} stroke="none">?</text></g>;
const Lock = () => <g fill="none" stroke="#f2f2f2" strokeWidth={9} strokeLinejoin="round"><rect x={-50} y={-8} width={100} height={78} rx={14} /><path d="M -30 -8 L -30 -34 Q -30 -66 0 -66 Q 30 -66 30 -34 L 30 -8" /><circle cx={0} cy={28} r={9} fill="#f2f2f2" /></g>;
export const Word = ({ text, size = 54, c = NEON }: { text: string; size?: number; c?: string }) => <text y={size * .36} textAnchor="middle" className="ad-m" fontSize={size} fill={c}>{text}</text>;

/** A line that draws itself from (x1,y1) to (x2,y2) and ends in an arrowhead; dashed for return paths. */
export function Link({ x1, y1, x2, y2, t, at, c = INK, dash = false, w = 11 }: { x1: number; y1: number; x2: number; y2: number; t: number; at: number; c?: string; dash?: boolean; w?: number }) {
  const s = out((t - at) / .4);
  if (s <= 0) return null;
  const x = x1 + (x2 - x1) * s, y = y1 + (y2 - y1) * s, a = Math.atan2(y2 - y1, x2 - x1), h = 28;
  return <g stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none">
    <line x1={x1} y1={y1} x2={x} y2={y} strokeDasharray={dash ? "2 24" : undefined} />
    {s > .7 && <path d={`M ${x - h * Math.cos(a - .6)} ${y - h * Math.sin(a - .6)} L ${x} ${y} L ${x - h * Math.cos(a + .6)} ${y - h * Math.sin(a + .6)}`} />}
  </g>;
}
export const Arrow = ({ x, y, t, at, w = 110 }: { x: number; y: number; t: number; at: number; w?: number }) => <Link x1={x - w / 2} y1={y} x2={x + w / 2} y2={y} t={t} at={at} w={12} />;

export function Kicker({ text, t, at }: { text: string; t: number; at: number }) {
  return <text x={540} y={190} textAnchor="middle" className="ad-p" fontSize={44} letterSpacing={5} fill={SOFT} opacity={fade(t, at, .25)}>{text}</text>;
}
export function Big({ text, t, at, size = 230, y = 470, sub, c = INK }: { text: string; t: number; at: number; size?: number; y?: number; sub?: string; c?: string }) {
  return <Pop x={540} y={y - size * .35} t={t} at={at}>
    <text x={540} y={y} textAnchor="middle" className="ad-m" fontSize={size} fill={c}>{text}{sub && <tspan fontSize={size * .36} fill={SOFT}> {sub}</tspan>}</text>
  </Pop>;
}
export const Label = ({ x, y, text, t, at, c = GREY, size = 38 }: { x: number; y: number; text: string; t: number; at: number; c?: string; size?: number }) =>
  <text x={x} y={y} textAnchor="middle" className="ad-p" fontSize={size} fill={c} opacity={fade(t, at)}>{text}</text>;
/** Text on a neon marker stroke. */
export function Marker({ x, y, text, t, at, size = 56 }: { x: number; y: number; text: string; t: number; at: number; size?: number }) {
  const w = text.length * size * .6 + 50;
  return <Pop x={x} y={y} t={t} at={at}>
    <rect x={x - w / 2} y={y - size * .95} width={w} height={size * 1.35} rx={size * .3} fill={NEON} />
    <text x={x} y={y} textAnchor="middle" className="ad-m" fontSize={size} fill={INK}>{text}</text>
  </Pop>;
}
export function Stamp({ x, y, text, t, at, size = 64, c = RED, rot = -6 }: { x: number; y: number; text: string; t: number; at: number; size?: number; c?: string; rot?: number }) {
  const w = text.length * size * .72 + 60;
  return <Pop x={x} y={y} t={t} at={at} d={.3}>
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <rect x={x - w / 2} y={y - size * .85} width={w} height={size * 1.35} rx={16} fill="#fff" stroke={c} strokeWidth={9} />
      <text x={x} y={y + size * .1} textAnchor="middle" className="ad-m" fontSize={size} fill={c}>{text}</text>
    </g>
  </Pop>;
}
export function Pill({ x, y, text, t, at, fill = INK, c = NEON, size = 34 }: { x: number; y: number; text: string; t: number; at: number; fill?: string; c?: string; size?: number }) {
  const w = text.length * size * .66 + 44;
  return <Pop x={x} y={y} t={t} at={at}>
    <rect x={x - w / 2} y={y - size * .95} width={w} height={size * 1.4} rx={size * .7} fill={fill} />
    <text x={x} y={y} textAnchor="middle" className="ad-m" fontSize={size} fill={c}>{text}</text>
  </Pop>;
}
export const CrossMark = ({ x, y, r = 40 }: { x: number; y: number; r?: number }) => <g><circle cx={x} cy={y} r={r} fill={RED} /><path d={`M ${x - r * .4} ${y - r * .4} L ${x + r * .4} ${y + r * .4} M ${x + r * .4} ${y - r * .4} L ${x - r * .4} ${y + r * .4}`} stroke="#fff" strokeWidth={r * .24} strokeLinecap="round" /></g>;

interface Seg { start: number; end: number; text: string; beat: string; k: number }

// Scene order: one per caption segment (beat.k), in speaking order.
const KEYS = ["hook.0", "hook.1", "hook.2", "service.0", "service.1", "service.2", "service.3", "template.0", "template.1", "template.2", "template.3",
  "deliver.0", "deliver.1", "deliver.2", "deliver.3", "auth.0", "auth.1", "auth.2", "auth.3", "auth.4", "bounce.0", "bounce.1", "bounce.2", "bounce.3",
  "opens.0", "opens.1", "opens.2", "opens.3", "design.0", "design.1", "design.2"];

export function AvatarDemoFrame({ timeline, frame }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const segs = useMemo<Seg[]>(() => timeline.beats.flatMap((b) => (b.captions ?? []).map((c, k) => ({
    start: (b.startFrame + c.startFrame) / timeline.fps, end: (b.startFrame + c.endFrame) / timeline.fps, text: c.text, beat: b.id, k,
  }))), [timeline]);
  const t = frame / timeline.fps;
  const timed = timeline.beats[beatAt(timeline, frame)];
  const env = (mouthData as Record<string, number[]>)[timed.id] ?? [];
  const lf = frame - timed.startFrame;
  const raw = (env[lf] ?? 0) * .6 + (env[lf - 1] ?? 0) * .25 + (env[lf + 1] ?? 0) * .15;
  const mouth = clamp((raw - .12) / .7);

  const A: Record<string, number> = {};
  for (const key of KEYS) { const [beat, k] = key.split("."); const s = segs.find((x) => x.beat === beat && x.k === Number(k)); A[key] = s ? s.start : Infinity; }
  const at = (key: string) => A[key];
  const live = KEYS.filter((k) => A[k] !== Infinity);
  const current = live.reduce((acc, k) => t >= A[k] - .05 ? k : acc, live[0]);
  const idx = (k: string) => live.indexOf(k);
  /** Opacity for a scene that spans keys [from..to] (inclusive), fading in at `from`. */
  const sceneO = (from: string, to = from) => {
    const i = idx(current);
    return idx(from) >= 0 && i >= idx(from) && i <= idx(to) ? fade(t, A[from] - .05, .25) : 0;
  };

  const cue = (key: string, dt: number, p: PoseName): [number, PoseName] | null => A[key] === Infinity ? null : [A[key] + dt, p];
  const cues = ([
    [0, "wave"], cue("hook.0", 1.1, "explain"), cue("hook.0", 2.2, "pointR"), cue("hook.1", 0, "wag"), cue("hook.2", 0, "five"),
    cue("service.0", 0, "one"), cue("service.1", 0, "explain"), cue("service.1", 1.6, "handsUp"), cue("service.2", 0, "explain"), cue("service.2", 1.5, "pointR"), cue("service.3", 0, "thumb"),
    cue("template.0", 0, "two"), cue("template.1", 0, "explain"), cue("template.2", 0, "pointR"), cue("template.3", 0, "explain"), cue("template.3", 1, "five"),
    cue("deliver.0", 0, "three"), cue("deliver.1", 0, "pointR"), cue("deliver.2", 0, "shrug"), cue("deliver.2", 1.8, "explain"), cue("deliver.3", 0, "pointR"),
    cue("auth.0", 0, "wag"), cue("auth.0", 1.2, "four"), cue("auth.1", 0, "shrug"), cue("auth.2", 0, "one"), cue("auth.3", 0, "two"), cue("auth.4", 0, "three"),
    cue("bounce.0", 0, "five"), cue("bounce.0", 1.8, "shrug"), cue("bounce.1", 0, "wag"), cue("bounce.2", 0, "pointR"), cue("bounce.3", 0, "thumb"),
    cue("opens.0", 0, "handsUp"), cue("opens.1", 0, "one"), cue("opens.1", 2, "explain"), cue("opens.2", 0, "wag"), cue("opens.3", 0, "shrug"),
    cue("design.0", 0, "explain"), cue("design.0", 1.6, "pointR"), cue("design.1", 0, "explain"), cue("design.1", 2.2, "handsUp"), cue("design.2", 0, "thumb"), cue("design.2", 1.5, "wave"),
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

  const O = (from: string, to?: string) => sceneO(from, to);
  const authActive = current === "auth.4" ? 2 : current === "auth.3" ? 1 : 0;
  const authCopy = [["SPF", "this server may send for you"], ["DKIM", "signed: not changed on the way"], ["DMARC", "if checks fail: spam or reject"]];
  const endO = fade(t, at("design.2") + 1.4, .35);
  // the envelope travelling along the SMTP line (deliver.3)
  const smtpU = out((t - at("deliver.3") - .6) / 1.6);

  return <article id="reel-frame" className="reel ad">
    <svg className="en-svg" viewBox="0 0 1080 1920" role="img" aria-label="A cartoon developer with glasses, a beard and a blue sudoengineer.ai tee gestures at the bottom while icon tiles explain how a class reminder email is sent in five steps: use an email service instead of Gmail, a template filled per student, DNS MX lookup and SMTP delivery, SPF DKIM and DMARC checks, bounces and complaints coming back, the open-tracking pixel and its limit, and a final design diagram.">
      <defs><filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter></defs>

      {/* ---------- hook ---------- */}
      {O("hook.0") > 0 && <g opacity={O("hook.0")}>
        <Kicker text="INTERVIEW QUESTION" t={t} at={at("hook.0")} />
        <Tile x={250} y={560} t={t} at={at("hook.0") + .2} k={0}><Env /></Tile>
        <Arrow x={540} y={560} t={t} at={at("hook.0") + .6} />
        <Tile x={830} y={560} t={t} at={at("hook.0") + .9} kind="grey" k={1}><Cap /></Tile>
        <Pop x={540} y={380} t={t} at={at("hook.0") + 1.6}><text x={540} y={400} textAnchor="middle" className="ad-m" fontSize={120} fill={RED}>?</text></Pop>
      </g>}
      {O("hook.1") > 0 && <g opacity={O("hook.1")}>
        <Kicker text="DON'T JUST SAY" t={t} at={at("hook.1")} />
        <Pop x={540} y={520} t={t} at={at("hook.1") + .1}>
          <rect x={150} y={420} width={780} height={200} rx={40} fill={TILE} stroke={NEON} strokeWidth={7} />
          <text x={540} y={545} textAnchor="middle" className="ad-code" fontSize={66} fill={NEON}>sendEmail()</text>
        </Pop>
        {t > at("hook.1") + 1 && <g stroke={RED} strokeWidth={18} strokeLinecap="round" opacity={fade(t, at("hook.1") + 1, .2)}>
          <line x1={190} y1={440} x2={190 + 700 * out((t - at("hook.1") - 1) / .3)} y2={440 + 160 * out((t - at("hook.1") - 1) / .3)} />
          {t > at("hook.1") + 1.25 && <line x1={890} y1={440} x2={890 - 700 * out((t - at("hook.1") - 1.25) / .3)} y2={440 + 160 * out((t - at("hook.1") - 1.25) / .3)} />}
        </g>}
      </g>}
      {O("hook.2") > 0 && <g opacity={O("hook.2")}>
        <Kicker text="THE ANSWER" t={t} at={at("hook.2")} />
        <Big text="5" sub="STEPS" t={t} at={at("hook.2")} y={430} />
        {[0, 1, 2, 3, 4].map((i) => <Tile key={i} x={180 + i * 180} y={640} s={140} t={t} at={at("hook.2") + .3 + i * .1} k={i}><Word text={String(i + 1)} size={100} /></Tile>)}
      </g>}

      {/* ---------- step 1: email service ---------- */}
      {O("service.0") > 0 && <g opacity={O("service.0")}>
        <Kicker text="STEP 1  >  EMAIL SERVICE" t={t} at={at("service.0")} />
        <Big text="1" t={t} at={at("service.0")} y={440} />
        <Tile x={540} y={640} s={200} kind="grey" t={t} at={at("service.0") + .5}><Env c="#f2f2f2" /></Tile>
        <Label x={540} y={800} text="your own Gmail account" t={t} at={at("service.0") + .7} />
        <Pop x={660} y={540} t={t} at={at("service.0") + 1.2}><CrossMark x={660} y={540} r={44} /></Pop>
      </g>}
      {O("service.1") > 0 && <g opacity={O("service.1")}>
        <Kicker text="GMAIL LIMIT" t={t} at={at("service.1")} />
        <Big text="500+" sub="/day" t={t} at={at("service.1") + .2} size={190} y={440} />
        <rect x={190} y={560} width={700} height={56} rx={28} fill="#e3e3e0" />
        <rect x={190} y={560} width={700 * out((t - at("service.1") - .4) / 2.2)} height={56} rx={28} fill={t > at("service.1") + 2.6 ? RED : INK} />
        {t > at("service.1") + 2.6 && <Pop x={540} y={700} t={t} at={at("service.1") + 2.6}><text x={540} y={720} textAnchor="middle" className="ad-m" fontSize={70} fill={RED}>LIMIT!</text></Pop>}
      </g>}
      {O("service.2") > 0 && <g opacity={O("service.2")}>
        <Kicker text="USE AN EMAIL SERVICE" t={t} at={at("service.2")} />
        <Tile x={330} y={520} t={t} at={at("service.2") + .2} k={0}><Server /></Tile>
        <Tile x={750} y={520} t={t} at={at("service.2") + .2} k={1}><Server /></Tile>
        <text x={330} y={710} textAnchor="middle" className="ad-m" fontSize={54} fill={INK} opacity={fade(t, at("service.2") + 1.4)}>Amazon SES</text>
        <text x={750} y={710} textAnchor="middle" className="ad-m" fontSize={54} fill={INK} opacity={fade(t, at("service.2") + 2)}>SendGrid</text>
        <Label x={540} y={790} text="for example" size={36} t={t} at={at("service.2") + 1.2} />
      </g>}
      {O("service.3") > 0 && <g opacity={O("service.3")}>
        <Kicker text="ONE API CALL" t={t} at={at("service.3")} />
        <Tile x={250} y={540} t={t} at={at("service.3") + .1} k={0}><Phone /></Tile>
        <Arrow x={540} y={540} t={t} at={at("service.3") + .5} w={150} />
        <text x={540} y={490} textAnchor="middle" className="ad-m" fontSize={44} fill={INK} opacity={fade(t, at("service.3") + .7)}>API</text>
        <Tile x={830} y={540} t={t} at={at("service.3") + .8} k={1}><Server /></Tile>
        <Label x={250} y={730} text="class app" t={t} at={at("service.3") + .4} />
        <Label x={830} y={730} text="email service" t={t} at={at("service.3") + 1} />
      </g>}

      {/* ---------- step 2: template ---------- */}
      {O("template.0") > 0 && <g opacity={O("template.0")}>
        <Kicker text="STEP 2  >  TEMPLATE" t={t} at={at("template.0")} />
        <Big text="2" t={t} at={at("template.0")} y={440} />
        <Tile x={540} y={660} s={190} t={t} at={at("template.0") + .5}><Doc /></Tile>
      </g>}
      {O("template.1") > 0 && <g opacity={O("template.1")}>
        <Kicker text="WRITE IT ONCE" t={t} at={at("template.1")} />
        <Pop x={540} y={500} t={t} at={at("template.1") + .1}>
          <rect x={130} y={320} width={820} height={360} rx={40} fill={TILE} stroke={NEON} strokeWidth={7} />
          <circle cx={190} cy={370} r={11} fill="#ff5f57" /><circle cx={226} cy={370} r={11} fill="#febc2e" /><circle cx={262} cy={370} r={11} fill="#28c840" />
        </Pop>
        <text x={190} y={480} className="ad-code" fontSize={54} fill="#f2f2f2" opacity={fade(t, at("template.1") + .4)}>Hi <tspan fill={NEON}>{"{{name}}"}</tspan>,</text>
        <text x={190} y={580} className="ad-code" fontSize={54} fill="#f2f2f2" opacity={fade(t, at("template.1") + 1.2)}>class at <tspan fill={NEON}>{"{{time}}"}</tspan></text>
      </g>}
      {O("template.2") > 0 && <g opacity={O("template.2")}>
        <Kicker text="SERVICE FILLS IT IN" t={t} at={at("template.2")} />
        <Tile x={190} y={520} s={180} t={t} at={at("template.2") + .1}><Doc /></Tile>
        <Arrow x={370} y={520} t={t} at={at("template.2") + .4} w={110} />
        {["Riya", "Aman", "Sara"].map((n, i) => <Pop key={n} x={720} y={360 + i * 160} t={t} at={at("template.2") + .7 + i * .35}>
          <rect x={480} y={300 + i * 160} width={480} height={120} rx={28} fill={TILE} stroke={NEON} strokeWidth={6} />
          <g transform={`translate(560 ${360 + i * 160}) scale(.42)`}><Env /></g>
          <text x={630} y={380 + i * 160} className="ad-m" fontSize={52} fill="#f2f2f2">Hi <tspan fill={NEON}>{n}</tspan></text>
        </Pop>)}
      </g>}
      {O("template.3") > 0 && <g opacity={O("template.3")}>
        <Kicker text="TWO VERSIONS" t={t} at={at("template.3")} />
        <Tile x={300} y={510} t={t} at={at("template.3") + .1} k={0}><Code size={104} /></Tile>
        <Pop x={540} y={510} t={t} at={at("template.3") + .9}><text x={540} y={545} textAnchor="middle" className="ad-m" fontSize={110} fill={INK}>+</text></Pop>
        <Tile x={780} y={510} kind="grey" t={t} at={at("template.3") + 1.1} k={1}><Word text="Aa" size={100} c="#f2f2f2" /></Tile>
        <Label x={300} y={700} text="HTML body" t={t} at={at("template.3") + .3} c={INK} size={44} />
        <Label x={780} y={700} text="plain text" t={t} at={at("template.3") + 1.3} c={INK} size={44} />
      </g>}

      {/* ---------- step 3: delivery ---------- */}
      {O("deliver.0") > 0 && <g opacity={O("deliver.0")}>
        <Kicker text="STEP 3  >  DELIVERY" t={t} at={at("deliver.0")} />
        <Big text="3" t={t} at={at("deliver.0")} y={440} />
        <Tile x={540} y={660} s={190} t={t} at={at("deliver.0") + .4}><Env /></Tile>
      </g>}
      {O("deliver.1") > 0 && <g opacity={O("deliver.1")}>
        <Kicker text="FIRST, ASK DNS" t={t} at={at("deliver.1")} />
        <Tile x={250} y={540} t={t} at={at("deliver.1") + .1} k={0}><Server /></Tile>
        <Arrow x={540} y={540} t={t} at={at("deliver.1") + 1} w={150} />
        <Tile x={830} y={540} kind="grey" t={t} at={at("deliver.1") + 1.4} k={1}><Word text="DNS" size={70} c="#f2f2f2" /></Tile>
        <Label x={250} y={730} text="email service" t={t} at={at("deliver.1") + .4} />
        <Pop x={830} y={360} t={t} at={at("deliver.1") + 2}><text x={830} y={390} textAnchor="middle" className="ad-m" fontSize={100} fill={RED}>?</text></Pop>
      </g>}
      {O("deliver.2") > 0 && <g opacity={O("deliver.2")}>
        <Kicker text="MX RECORD" t={t} at={at("deliver.2")} />
        <Pop x={540} y={470} t={t} at={at("deliver.2") + .1}>
          <rect x={120} y={300} width={840} height={340} rx={40} fill={TILE} stroke={NEON} strokeWidth={7} />
        </Pop>
        <text x={540} y={430} textAnchor="middle" className="ad-code" fontSize={60} fill="#f2f2f2" opacity={fade(t, at("deliver.2") + .3)}>gmail.com  <tspan fill={RED}>MX ?</tspan></text>
        <text x={540} y={560} textAnchor="middle" className="ad-code" fontSize={52} fill={NEON} opacity={fade(t, at("deliver.2") + 1.6)}>→ Gmail mail server</text>
        <Marker x={540} y={790} text="MX record" t={t} at={at("deliver.2") + 2.3} size={60} />
      </g>}
      {O("deliver.3") > 0 && <g opacity={O("deliver.3")}>
        <Kicker text="THEN SEND VIA SMTP" t={t} at={at("deliver.3")} />
        <Tile x={190} y={540} s={190} t={t} at={at("deliver.3") + .1} k={0}><Server /></Tile>
        <Tile x={890} y={540} s={190} kind="grey" t={t} at={at("deliver.3") + .3} k={1}><Server c="#f2f2f2" /></Tile>
        <line x1={300} y1={540} x2={780} y2={540} stroke={INK} strokeWidth={8} strokeDasharray="4 22" strokeLinecap="round" opacity={fade(t, at("deliver.3") + .4)} />
        <text x={540} y={470} textAnchor="middle" className="ad-m" fontSize={56} fill={INK} opacity={fade(t, at("deliver.3") + .4)}>SMTP</text>
        {smtpU > 0 && <g transform={`translate(${310 + 460 * smtpU} 540) scale(.5)`}><rect x={-80} y={-60} width={160} height={120} rx={22} fill={TILE} /><Env /></g>}
        <Label x={190} y={720} text="email service" t={t} at={at("deliver.3") + .3} />
        <Label x={890} y={720} text="Gmail server" t={t} at={at("deliver.3") + .5} />
        {t > at("deliver.3") + 2.3 && <Pop x={890} y={420} t={t} at={at("deliver.3") + 2.3}><circle cx={890} cy={420} r={38} fill="#2fbf5b" /><path d="M 872 420 L 886 434 L 910 406" stroke="#fff" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Pop>}
      </g>}

      {/* ---------- step 4: SPF / DKIM / DMARC (re-hook) ---------- */}
      {O("auth.0") > 0 && <g opacity={O("auth.0")}>
        <Kicker text="STEP 4  >  STAND OUT HERE" t={t} at={at("auth.0")} />
        <Big text="4" t={t} at={at("auth.0")} y={420} />
        {["SPF", "DKIM", "DMARC"].map((w, i) => <Tile key={w} x={240 + i * 300} y={650} s={190} kind="grey" t={t} at={at("auth.0") + .8 + i * .15} k={i}><Word text={w} size={w.length > 4 ? 46 : 58} c="#f2f2f2" /></Tile>)}
      </g>}
      {O("auth.1") > 0 && <g opacity={O("auth.1")}>
        <Kicker text="IS IT REALLY YOU?" t={t} at={at("auth.1")} />
        <Tile x={250} y={540} t={t} at={at("auth.1") + .1} k={0}><Env /></Tile>
        <Arrow x={540} y={540} t={t} at={at("auth.1") + .4} w={150} />
        <Tile x={830} y={540} kind="grey" t={t} at={at("auth.1") + .6} k={1}><Shield /></Tile>
        <Label x={250} y={730} text="your email" t={t} at={at("auth.1") + .3} />
        <Label x={830} y={730} text="Gmail" t={t} at={at("auth.1") + .8} />
      </g>}
      {O("auth.2", "auth.4") > 0 && <g opacity={O("auth.2", "auth.4")}>
        <Kicker text="SPF  ·  DKIM  ·  DMARC" t={t} at={at("auth.2")} />
        {authCopy.map(([w], i) => <g key={w}>
          <Tile x={220 + i * 320} y={430} s={200} kind={i <= authActive ? "neon" : "grey"} t={t} at={at("auth.2") + i * .08} k={i}><Word text={w} size={w.length > 4 ? 48 : 60} c={i <= authActive ? NEON : "#f2f2f2"} /></Tile>
          {i < authActive && <Pop x={220 + i * 320 + 80} y={350} t={t} at={at(["auth.3", "auth.4"][i])}><circle cx={300 + i * 320} cy={350} r={30} fill="#2fbf5b" /><path d={`M ${286 + i * 320} 350 L ${297 + i * 320} 361 L ${316 + i * 320} 339`} stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Pop>}
        </g>)}
        <path d={`M ${220 + authActive * 320 - 26} 560 L ${220 + authActive * 320} 590 L ${220 + authActive * 320 + 26} 560 Z`} fill={INK} />
        <g key={authActive}>
          <Marker x={540} y={700} text={authCopy[authActive][1]} t={t} at={at(["auth.2", "auth.3", "auth.4"][authActive]) + .5} size={46} />
        </g>
      </g>}

      {/* ---------- step 5: feedback ---------- */}
      {O("bounce.0") > 0 && <g opacity={O("bounce.0")}>
        <Kicker text="STEP 5  >  FEEDBACK" t={t} at={at("bounce.0")} />
        <Big text="5" t={t} at={at("bounce.0")} y={390} size={200} />
        <Tile x={260} y={630} s={180} t={t} at={at("bounce.0") + .5} k={0}><Env /></Tile>
        <Arrow x={540} y={630} t={t} at={at("bounce.0") + .8} w={140} />
        <Tile x={820} y={630} s={180} kind="grey" t={t} at={at("bounce.0") + 1} k={1}><Word text="@" size={110} c="#f2f2f2" /></Tile>
        {t > at("bounce.0") + 1.3 && <Pop x={880} y={570} t={t} at={at("bounce.0") + 1.3}><CrossMark x={880} y={570} r={34} /></Pop>}
        <Stamp x={540} y={810} text="BOUNCE" t={t} at={at("bounce.0") + 1.5} />
      </g>}
      {O("bounce.1") > 0 && <g opacity={O("bounce.1")}>
        <Kicker text="MARKED AS SPAM" t={t} at={at("bounce.1")} />
        <Tile x={260} y={520} s={200} t={t} at={at("bounce.1") + .1} k={0}><Env /></Tile>
        <Arrow x={540} y={520} t={t} at={at("bounce.1") + .3} w={140} />
        <Tile x={820} y={520} s={200} kind="grey" t={t} at={at("bounce.1") + .5} k={1}><Word text="SPAM" size={56} c="#ff7a6e" /></Tile>
        <Stamp x={540} y={760} text="COMPLAINT" t={t} at={at("bounce.1") + 1} />
      </g>}
      {O("bounce.2") > 0 && <g opacity={O("bounce.2")}>
        <Kicker text="EVENTS COME BACK" t={t} at={at("bounce.2")} />
        <Tile x={830} y={500} s={200} t={t} at={at("bounce.2") + .1} k={0}><Server /></Tile>
        <Tile x={250} y={500} s={200} t={t} at={at("bounce.2") + .3} k={1}><Phone /></Tile>
        <Link x1={710} y1={500} x2={370} y2={500} t={t} at={at("bounce.2") + .5} w={12} />
        <Label x={830} y={680} text="email service" t={t} at={at("bounce.2") + .2} />
        <Label x={250} y={680} text="your app" t={t} at={at("bounce.2") + .4} />
        <Pill x={540} y={780} text="bounce" fill={RED} c="#fff" t={t} at={at("bounce.2") + .9} />
        <Pill x={540} y={860} text="complaint" fill="#f08a24" c="#fff" t={t} at={at("bounce.2") + 1.2} />
      </g>}
      {O("bounce.3") > 0 && <g opacity={O("bounce.3")}>
        <Kicker text="CLEAN YOUR LIST" t={t} at={at("bounce.3")} />
        <Pop x={540} y={540} t={t} at={at("bounce.3") + .05}><rect x={200} y={290} width={680} height={500} rx={40} fill={TILE} stroke={NEON} strokeWidth={7} /></Pop>
        {["riya@…", "aman@…", "neha@…", "sara@…"].map((e, i) => {
          const bad = i === 1 || i === 3, cut = out((t - at("bounce.3") - .7 - (i === 3 ? .35 : 0)) / .3);
          return <g key={e} opacity={fade(t, at("bounce.3") + .15 + i * .08)}>
            <text x={270} y={390 + i * 110} className="ad-code" fontSize={54} fill={bad && cut > .5 ? "#7d7d7d" : "#f2f2f2"}>{e}</text>
            {bad && cut > 0 && <line x1={260} y1={372 + i * 110} x2={260 + 270 * cut} y2={372 + i * 110} stroke={RED} strokeWidth={10} strokeLinecap="round" />}
            {bad && cut >= 1 && <text x={830} y={390 + i * 110} textAnchor="end" className="ad-m" fontSize={40} fill={RED}>removed</text>}
          </g>;
        })}
      </g>}

      {/* ---------- twist: opens ---------- */}
      {O("opens.0") > 0 && <g opacity={O("opens.0")}>
        <Kicker text="THE INTERVIEWER'S TWIST" t={t} at={at("opens.0")} />
        <Big text="opened?" t={t} at={at("opens.0") + .2} size={170} y={470} />
        <Tile x={540} y={680} s={170} t={t} at={at("opens.0") + .8}><Env /></Tile>
      </g>}
      {O("opens.1") > 0 && <g opacity={O("opens.1")}>
        <Kicker text="1×1 TRACKING PIXEL" t={t} at={at("opens.1")} />
        <Tile x={220} y={520} s={190} t={t} at={at("opens.1") + .1} k={0}><Env /></Tile>
        <Pop x={500} y={520} t={t} at={at("opens.1") + .6}>
          <circle cx={500} cy={510} r={92} fill="#fff" stroke={INK} strokeWidth={12} />
          <line x1={566} y1={576} x2={620} y2={630} stroke={INK} strokeWidth={22} strokeLinecap="round" />
          <rect x={493} y={503} width={14} height={14} fill={NEON} stroke={INK} strokeWidth={2} />
        </Pop>
        <Label x={500} y={700} text="invisible 1×1 image" t={t} at={at("opens.1") + 1} c={INK} size={40} />
        <Link x1={650} y1={520} x2={760} y2={520} t={t} at={at("opens.1") + 2.1} w={12} />
        <Tile x={880} y={520} s={170} t={t} at={at("opens.1") + 2.3} k={1}><Server /></Tile>
        <Marker x={860} y={790} text="OPEN ✓" t={t} at={at("opens.1") + 2.8} size={52} />
      </g>}
      {O("opens.2") > 0 && <g opacity={O("opens.2")}>
        <Kicker text="BUT: MAIL PRIVACY" t={t} at={at("opens.2")} />
        <Tile x={250} y={520} s={200} kind="grey" t={t} at={at("opens.2") + .1} k={0}><Lock /></Tile>
        <Arrow x={540} y={520} t={t} at={at("opens.2") + .6} w={150} />
        <Tile x={830} y={520} s={200} t={t} at={at("opens.2") + .9} k={1}><rect x={-20} y={-20} width={40} height={40} fill={NEON} /></Tile>
        <Label x={250} y={700} text="Apple Mail privacy" t={t} at={at("opens.2") + .3} c={INK} size={40} />
        <Label x={830} y={700} text="loads images early" t={t} at={at("opens.2") + 1.1} c={INK} size={40} />
      </g>}
      {O("opens.3") > 0 && <g opacity={O("opens.3")}>
        <Kicker text="SO" t={t} at={at("opens.3")} />
        <Big text="opens" t={t} at={at("opens.3")} size={180} y={500} />
        <Pop x={905} y={330} t={t} at={at("opens.3") + .4}><text x={905} y={400} textAnchor="middle" className="ad-m" fontSize={170} fill={RED}>?</text></Pop>
        <Label x={540} y={650} text="not fully reliable" t={t} at={at("opens.3") + .6} c={INK} size={52} />
      </g>}

      {/* ---------- final design: builds itself, then the end card ---------- */}
      {O("design.0", "design.2") > 0 && <g opacity={O("design.0", "design.2") * (1 - endO)}>
        <Kicker text="FINAL DESIGN" t={t} at={at("design.0")} />
        <Tile x={170} y={350} s={150} t={t} at={at("design.0") + .2} k={0}><Phone /></Tile>
        <Label x={170} y={470} text="app" t={t} at={at("design.0") + .3} size={34} />
        <Link x1={255} y1={350} x2={455} y2={350} t={t} at={at("design.0") + .8} w={10} />
        <Tile x={540} y={350} s={150} t={t} at={at("design.0") + 1} k={1}><Server /></Tile>
        <Label x={540} y={470} text="email service" t={t} at={at("design.0") + 1.1} size={34} />
        <Link x1={625} y1={350} x2={825} y2={350} t={t} at={at("design.0") + 1.7} w={10} />
        <Tile x={910} y={350} s={150} kind="grey" t={t} at={at("design.0") + 1.9} k={2}><Word text="DNS" size={70} c="#f2f2f2" /></Tile>
        <Label x={910} y={470} text="MX lookup" t={t} at={at("design.0") + 2} size={34} />
        <Link x1={860} y1={500} x2={640} y2={590} t={t} at={at("design.0") + 2.4} w={10} />
        <text x={800} y={600} className="ad-m" fontSize={36} fill={INK} opacity={fade(t, at("design.0") + 2.6)}>SMTP</text>
        <Tile x={540} y={650} s={150} t={t} at={at("design.0") + 2.6} k={3}><Server /></Tile>
        <Label x={540} y={770} text="Gmail server" t={t} at={at("design.0") + 2.7} size={34} />
        {["SPF", "DKIM", "DMARC"].map((w, i) => <Pill key={w} x={420 + i * 120} y={830} text={w} size={28} t={t} at={at("design.1") + .2 + i * .4} />)}
        <Link x1={455} y1={650} x2={255} y2={650} t={t} at={at("design.1") + 1.6} w={10} />
        <Tile x={170} y={650} s={150} t={t} at={at("design.1") + 1.8} k={4}><Env /></Tile>
        <Label x={170} y={770} text="inbox" t={t} at={at("design.1") + 1.9} size={34} />
        <Link x1={470} y1={590} x2={240} y2={430} t={t} at={at("design.1") + 2.6} c={RED} dash w={9} />
        <text x={300} y={560} className="ad-m" fontSize={34} fill={RED} opacity={fade(t, at("design.1") + 2.9)} transform="rotate(34 300 560)">bounces</text>
        <Stamp x={880} y={232} text="ANSWER ✓" t={t} at={at("design.2") + .2} size={42} c="#2a9d4b" rot={-5} />
      </g>}
      {endO > 0 && <g opacity={endO}>
        <text x={540} y={420} textAnchor="middle" className="ad-m" fontSize={110} fill={INK}>Next topic?</text>
        <text x={540} y={510} textAnchor="middle" className="ad-p" fontSize={52} fill={SOFT}>comment karo</text>
        <Pop x={540} y={660} t={t} at={at("design.2") + 1.8}>
          <rect x={290} y={600} width={500} height={120} rx={60} fill={RED} />
          <text x={540} y={682} textAnchor="middle" className="ad-m" fontSize={60} fill="#fff">SUBSCRIBE</text>
        </Pop>
      </g>}

      {/* show the avatar only down to the chest print: the frame edge sits just below it */}
      <Puppet cues={cues} t={t} mouth={mouth} x={-65} y={-28} scale={1.12} />
    </svg>
    <div className="ad-cap"><p>{caption}</p></div>
    <div className="ad-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
  </article>;
}
