import { useMemo, type CSSProperties, type ReactNode } from "react";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { Puppet, type PoseName } from "./motion/Puppet";
import { pfKeyTimes } from "./portfolioModel";
import { PortfolioView } from "./portfolio/PortfolioView";
import mouthData from "./data/ai-portfolio-mouth.json";
import { backOut, fade } from "./AvatarDemoFrame";
import "./emailNotes.css";
import "./avatarDemo.css";
import "./portfolioDemo.css";

// AI Portfolio workflow Short (slug ai-portfolio): the locked avatar at the bottom, the 5-step workflow on top.
// The 3D site in the video is the real portfolio (src/portfolio, also Short-ai-portfolio/portfolio), rendered live per frame.
const typed = (s: string, u: number) => s.slice(0, Math.round(s.length * clamp(u)));
const popS = (t: number, at: number, d = .4): CSSProperties => { const u = clamp((t - at) / d); return { opacity: clamp(u * 3), transform: `scale(${u <= 0 ? .001 : backOut(u)})` }; };
const rise = (t: number, at: number, d = .35, dy = 40): CSSProperties => { const u = clamp((t - at) / d); return { opacity: u, transform: `translateY(${(1 - out(u)) * dy}px)` }; };

// ---------- live portfolio in a browser window / a phone ----------
function Site({ id, x, y, w, h, s, t, scroll = 0, mx = 0, my = 0, url, live = false, demo = false, style }: {
  id: string; x: number; y: number; w: number; h: number; s: number; t: number; scroll?: number; mx?: number; my?: number; url: ReactNode; live?: boolean; demo?: boolean; style?: CSSProperties;
}) {
  return <div className="win" style={{ left: x, top: y, width: w * s, ...style }}>
    <div className="bar"><i /><i /><i /><span>{live ? "🔒" : "ⓘ"} {url}</span>
      {live && <b className="p" style={{ color: "#3dff8b", fontSize: 20, marginLeft: 6 }}>● LIVE</b>}
      {demo && <b className="mono" style={{ color: "#fff", background: "#e5322d", fontSize: 16, padding: "3px 10px", borderRadius: 6, letterSpacing: 2 }}>DEMO</b>}</div>
    <div style={{ width: w * s, height: h * s, overflow: "hidden" }}>
      <PortfolioView key={id} w={w} h={h} t={t} scroll={scroll} mx={mx} my={my} pr={s} style={{ transform: `scale(${s})`, transformOrigin: "0 0" }} />
    </div>
  </div>;
}
function PhoneSite({ id, x, y, k, t, scroll = 0, mx = 0, my = 0, quality = "normal", style, children }: {
  id: string; x: number; y: number; k: number; t: number; scroll?: number; mx?: number; my?: number; quality?: "normal" | "slow"; style?: CSSProperties; children?: ReactNode;
}) {
  return <div className="phone" style={{ left: x, top: y, ...style }}>
    <div className="scr" style={{ width: 390 * k, height: 844 * k }}>
      <div className="isl" style={{ transform: `scale(${k / .9})` }} />
      <PortfolioView key={id + quality} w={390} h={844} t={t} scroll={scroll} mx={mx} my={my} lite quality={quality} pr={k} style={{ transform: `scale(${k})`, transformOrigin: "0 0" }} />
      {children}
    </div>
  </div>;
}
const Cursor = ({ x, y, down = false }: { x: number; y: number; down?: boolean }) =>
  <svg className="abs" style={{ left: x - 6, top: y - 4, width: 54, height: 64, overflow: "visible", zIndex: 20 }} viewBox="0 0 54 64">
    {down && <circle cx={8} cy={6} r={26} fill="#d7ff3c" opacity={.55} />}
    <path d="M6 4 L6 50 L18 39 L27 59 L35 55 L26 36 L42 36 Z" fill="#111" stroke="#fff" strokeWidth={4} strokeLinejoin="round" />
  </svg>;

// ---------- the step rail ----------
const STEPS = ["IDE", "Plan", "Build", "Fix", "Deploy"];
function Rail({ t, at, step, reveal, pulse, lit }: { t: number; at: number; step: number; reveal: boolean; pulse: number; lit: number }) {
  return <div className="rail">{STEPS.map((s, i) => {
    const star = i === 4, on = i === step || i < lit, done = i < step && i >= lit;
    const sc = star ? 1 + pulse * .22 : 1;
    const flip = star ? clamp((t - (reveal ? 0 : Infinity)) / .01) : 0;
    return <div key={s} className={`chip ${star ? "star" : ""} ${on ? "on" : ""} ${done ? "done" : ""}`}
      style={{ ...popS(t, at + i * .12), ...(star ? { transform: `scale(${clamp((t - at - .48) / .4) <= 0 ? .001 : backOut(clamp((t - at - .48) / .4)) * sc})`, zIndex: 5, position: "relative" } : {}) }}>
      <b>{done ? "✓" : star ? "★" : i + 1}</b>{star && !flip ? "  ?" : s}
    </div>;
  })}</div>;
}

const IDES: [string, string, string, string][] = [
  ["❯_", "Claude Code", "Anthropic", "#d97757"], ["{ }", "GitHub Copilot", "GitHub", "#8b5cf6"],
  ["▲", "Cursor", "Anysphere", "#111"], ["⇡", "Antigravity", "Google", "#2f7cf6"]];

const SCENE_CODE: [string, string][] = [
  ["import * as THREE from 'three'", "cy"], ["", ""], ["export function createPortfolioScene(canvas) {", "vi"],
  ["  const renderer = new THREE.WebGLRenderer({ canvas })", ""], ["  const laptop = new THREE.Group()", ""],
  ["  laptop.add(base, lid, screen)", ""], ["  const orbit = skills.map(badge)", ""], ["  const cards = projects.map(flipCard)", ""],
  ["  const globe = dotsOnSphere(2600)", ""], ["  composer.addPass(new UnrealBloomPass())", "ye"], ["  return { draw, resize }", ""], ["}", "vi"]];

export function PortfolioDemoFrame({ timeline, frame }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const { segs, A, N, live } = useMemo(() => pfKeyTimes(timeline), [timeline]);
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
  const O = (from: string, to = from, tail = 0) => {
    const i = idx(current);
    if (idx(from) < 0) return 0;
    if (i >= idx(from) && i <= idx(to)) return idx(from) === 0 ? 1 : fade(t, A[from] - .05, .25);
    return 0 * tail;
  };
  const is = (k: string) => current === k;
  const past = (k: string) => idx(current) >= idx(k);

  const cue = (key: string, dt: number, p: PoseName): [number, PoseName] | null => A[key] === Infinity ? null : [A[key] + dt, p];
  const cues = ([
    [0, "explain"], cue("hook.0", 1.2, "pointR"), cue("hook.1", 0, "shrug"), cue("hook.2", 0, "handsUp"), cue("hook.3", 0, "one"), cue("hook.3", 1, "pointR"),
    cue("ide.0", 0, "one"), cue("ide.1", 0, "explain"), cue("ide.1", 2.6, "thumb"), cue("ide.2", 0, "pointR"),
    cue("plan.0", 0, "two"), cue("plan.0", 1, "shrug"), cue("plan.1", 0, "explain"), cue("plan.2", 0, "pointR"), cue("plan.2", 1.6, "thumb"),
    cue("build.0", 0, "three"), cue("build.0", 1.4, "explain"), cue("build.1", 0, "handsUp"), cue("build.1", 1.5, "pointR"), cue("build.2", 0, "explain"),
    cue("fix.0", 0, "shrug"), cue("fix.1", 0, "pointR"), cue("fix.2", 0, "thumb"), cue("fix.2", 1.6, "one"),
    cue("deploy.0", 0, "handsUp"), cue("deploy.0", 1.8, "shrug"), cue("deploy.1", 0, "explain"), cue("deploy.2", 0, "pointR"), cue("deploy.2", 2.2, "thumb"),
    cue("live.0", 0, "handsUp"), cue("live.1", 0, "thumb"), cue("live.2", 0, "explain"),
    cue("cta.0", 0, "one"), cue("cta.0", 1.4, "two"), cue("cta.1", 0, "pointR"), cue("cta.2", 0, "wave"),
  ] as ([number, PoseName] | null)[]).filter((c): c is [number, PoseName] => !!c).sort((p, q) => p[0] - q[0]);

  const seg = segs.find((s) => t >= s.start && t < s.end + .25);
  let caption: ReactNode = null;
  if (seg) {
    const words = seg.text.replace(/"/g, "").split(" "), total = seg.text.length, p = clamp((t - seg.start) / Math.max(.3, seg.end - seg.start)) * total;
    let acc = 0, cur = 0;
    words.forEach((w, i) => { if (p >= acc) cur = i; acc += w.length + 1; });
    const g = Math.floor(cur / 3) * 3;
    caption = words.slice(g, g + 3).map((w, i) => <span key={g + i} className={g + i === cur ? "on" : g + i < cur ? "past" : ""}>{w}</span>);
  }

  // shared pointer path for the live site
  const mxAuto = Math.sin(t * .9) * .65, myAuto = Math.sin(t * .63) * .3;

  // ---------- hook ----------
  const hookScene = () => {
    const leave = P("hook.3", 0, .2);
    const grow = out(P("hook.2", 0, .35));
    const tiles: [string, string, number][] = [["📱", "App", T("hook.0", .08)], ["🌐", "Website", T("hook.0", .34)], ["⚙️", "Automation", T("hook.0", .6)]];
    const tilesOut = P("hook.2", 0, .2);
    return <>
      {leave < 1 && <Site id="hook" x={120 - grow * 40} y={170} w={640} h={440} s={1.3125 + grow * .125} t={t} mx={mxAuto} my={myAuto}
        url={past("hook.2") ? <><u>{typed("your-name.vercel.app", P("hook.2", .1, .5))}</u></> : "your-name.vercel.app"} live={past("hook.2") && P("hook.2", .1, .5) >= 1}
        style={{ opacity: 1 - leave, transform: `translateY(${-leave * 60}px)` }} />}
      {tilesOut < 1 && tiles.map(([e, l, a], i) => <div key={l} className="abs card" style={{ left: 40 + i * 255, top: 820, width: 235, height: 150, ...popS(t, a), opacity: Math.min(clamp((t - a) / .15), 1 - tilesOut), display: "grid", placeItems: "center", padding: 10 }}>
        <div className="p" style={{ fontSize: 30, color: "#111" }}>{e} {l}</div>
        <div className="p" style={{ fontSize: 21, color: "#2a9d4b" }}>built with AI ✓</div></div>)}
      {tilesOut < 1 && <div className="abs card" style={{ left: 805, top: 820, width: 235, height: 150, background: "#111", ...popS(t, T("hook.1", .12)), opacity: Math.min(clamp((t - T("hook.1", .12)) / .15), 1 - tilesOut), display: "grid", placeItems: "center" }}>
        <div className="m" style={{ fontSize: 44, color: "#d7ff3c" }}>Tum?</div><div className="m" style={{ fontSize: 40, color: "#e5322d", transform: `rotate(${Math.sin(t * 9) * 8}deg)` }}>?</div></div>}
      {past("hook.2") && !past("hook.3") && <div className="abs" style={{ left: 0, width: 1080, top: 880, textAlign: "center", ...rise(t, T("hook.2", .3)) }}>
        <span className="pill">3D portfolio → <span style={{ color: "#3dff8b" }}>● Live</span></span></div>}
      {past("hook.3") && <>
        <div className="abs" style={{ left: 0, width: 1080, top: 300, ...popS(t, T("hook.3", .05)) }}><div className="big" style={{ fontSize: 210 }}>5 <em>steps</em></div></div>
        <div className="abs" style={{ left: 0, width: 1080, top: 600, textAlign: "center", ...popS(t, T("hook.3", .5)) }}>
          <span className="pill" style={{ background: "#fff8de", color: "#111", border: "4px solid #f5b700", fontSize: 44 }}>★ Step 5 = <b style={{ color: "#c98a00" }}>sabse important</b></span></div>
        <svg className="abs" style={{ left: 820, top: 118, width: 140, height: 180, ...rise(t, T("hook.3", .6), .3, -20) }} viewBox="0 0 140 180">
          <path d="M70 170 C 70 110, 100 80, 96 30" stroke="#f5b700" strokeWidth={8} fill="none" strokeLinecap="round" />
          <path d="M78 46 L96 22 L112 50" stroke="#f5b700" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </>}
    </>;
  };

  // ---------- step 1: install + the four IDEs ----------
  const installScene = () => {
    const prog = P("ide.0", .2, .8), cardsIn = past("ide.1");
    return <>
      {!cardsIn && <div className="abs" style={{ left: 190, top: 200, width: 700, ...rise(t, at("ide.0"), .35) }}>
        <svg width={700} height={520} viewBox="0 0 700 520">
          <rect x={90} y={10} width={520} height={340} rx={24} fill="#111" />
          <rect x={110} y={30} width={480} height={300} rx={10} fill="#0d1117" />
          <path d="M30 380 L670 380 L640 430 L60 430 Z" fill="#d8d8d2" stroke="#111" strokeWidth={6} strokeLinejoin="round" />
          <rect x={110} y={350} width={480} height={30} fill="#111" />
        </svg>
        <div className="abs" style={{ left: 150, top: 90, width: 400, color: "#c9d1d9" }}>
          <div className="p" style={{ fontSize: 30, color: "#fff" }}>⬇ AI code IDE</div>
          <div className="mono" style={{ fontSize: 22, marginTop: 10, color: "#8b949e" }}>{prog < 1 ? `Installing… ${Math.round(prog * 100)}%` : "✓ Installed"}</div>
          <div style={{ height: 22, borderRadius: 11, background: "#21262d", marginTop: 16 }}><div style={{ width: `${prog * 100}%`, height: "100%", borderRadius: 11, background: prog < 1 ? "#58a6ff" : "#3fb950" }} /></div>
        </div>
      </div>}
      {!cardsIn && <div className="abs" style={{ left: 0, width: 1080, top: 790, textAlign: "center", ...popS(t, T("ide.0", .5)) }}><span className="pill">Step 1 · AI code IDE</span></div>}
      {cardsIn && IDES.map(([g, n, by, c], i) => {
        const a = T("ide.1", .04 + i * .13), rot = (i - 1.5) * 5;
        return <div key={n} className="abs card" style={{ left: 40 + i * 252, top: 260 + Math.abs(i - 1.5) * 26, width: 240, height: 330, ...popS(t, a), transform: `${popS(t, a).transform} rotate(${rot}deg)`, padding: 22, display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="mono" style={{ width: 96, height: 96, borderRadius: 24, background: c, color: "#fff", display: "grid", placeItems: "center", fontSize: 44, fontWeight: 800 }}>{g}</div>
          <div className="m" style={{ fontSize: 33, lineHeight: 1.05, color: "#111", marginTop: 8 }}>{n}</div>
          <div className="p" style={{ fontSize: 22, color: "#77797e" }}>by {by}</div>
          <div className="p" style={{ fontSize: 26, color: "#2a9d4b", marginTop: "auto", opacity: fade(t, T("ide.1", .72)) }}>✓ works</div>
        </div>;
      })}
      {cardsIn && <div className="abs" style={{ left: 0, width: 1080, top: 700, textAlign: "center", ...popS(t, T("ide.1", .7)) }}><span className="pill" style={{ fontSize: 48 }}>Koi bhi ek ✓</span></div>}
    </>;
  };

  // ---------- the IDE: what it can do, plan, build ----------
  const ideScene = () => {
    const files: [string, number][] = [["index.html", .05], ["package.json", .12], ["src/", .19], ["  main.ts", .26], ["  portfolioScene.ts", .33], ["  portfolio.css", .4], ["  site.css", .47]];
    const building = past("build.0");
    const promptText = "Mera 3D developer portfolio banao. Three.js, dark theme, smooth scroll.";
    const typing = is("plan.1") ? P("plan.1", .02, .8) : past("plan.1") ? 1 : 0;
    const sent = past("plan.2") || (is("plan.1") && P("plan.1") > .86);
    const planList = ["Hero · 3D laptop + code", "Skills · orbit ring", "Projects · flip cards", "Contact · 3D globe"];
    const approve = past("plan.2") ? P("plan.2", .72, .8) : 0;
    const codeU = building ? P("build.0", .1, .9) : 0;
    const grow = past("build.1") ? out(clamp((t - at("build.1") + .15) / .45)) : 0;
    return <>
      <div className="ide" style={{ left: 40, top: 150, width: 1000, height: 830, ...rise(t, at("ide.2"), .35), opacity: (1 - grow) * fade(t, at("ide.2"), .3), transform: `scale(${1 - grow * .08})` }}>
        <div className="top"><i /><i /><i /><b>portfolio</b><span style={{ marginLeft: "auto" }}>AI code IDE</span></div>
        <div className="mid">
          <div className="tree"><h6>EXPLORER</h6><div>📁 portfolio</div>
            {building && files.map(([f, a]) => <div key={f} className={P("build.0", a, a + .1) < 1 ? "new" : ""} style={{ ...rise(t, T("build.0", a), .25, 12) }}>{f.includes(".") ? "📄" : "📁"} {f.trim()}</div>)}</div>
          <div className="ed">
            {!building && <><span className="dim">{"// empty project\n// ask the agent →"}</span>{"\n\n"}<span className="cy" style={{ opacity: Math.floor(t * 2) % 2 }}>▍</span></>}
            {building && <><span className="dim">portfolioScene.ts{"\n\n"}</span>{SCENE_CODE.map(([l, c], i) => { const u = clamp(codeU * SCENE_CODE.length - i); return u > 0 ? <div key={i} className={c}>{typed(l, u) || " "}</div> : null; })}</>}
          </div>
          <div className="ag">
            <h6>✦ AGENT</h6>
            {is("ide.2") && [["📖", "Reads your code", .05], ["✍️", "Writes files", .35], ["▶", "Runs terminal commands", .65]].map(([e, l, a]) =>
              <div key={l as string} className="msg ai" style={{ ...popS(t, T("ide.2", a as number)), fontSize: 24 }}>{e} {l}</div>)}
            {sent && <div className="msg me" style={{ ...rise(t, past("plan.2") ? -9 : T("plan.1", .86), .25, 14), fontSize: 20 }}>{promptText}</div>}
            {past("plan.2") && <div className="msg ai" style={{ ...rise(t, T("plan.2", .02), .3, 14), fontSize: 20 }}>
              <b className="vi">Plan ✦</b>
              {planList.map((p, i) => <div key={p} style={{ opacity: fade(t, T("plan.2", .1 + i * .1)) }}>{i + 1}. {p}</div>)}
              <div className="mono dim" style={{ fontSize: 16, marginTop: 6, opacity: fade(t, T("plan.2", .5)) }}>4 files · Three.js + Vite</div>
              <div style={{ marginTop: 10, opacity: fade(t, T("plan.2", .55)) }}>
                <span className="btn" style={{ background: approve > 0 ? "#2ea043" : "#238636", color: "#fff", transform: `scale(${approve > 0 && approve < 1 ? .92 : 1})` }}>{approve >= 1 ? "Approved ✓" : "Approve"}</span>
                <span className="btn dim" style={{ marginLeft: 8, border: "1px solid #30363d" }}>Edit</span></div>
            </div>}
            {building && <div className="msg ai" style={{ ...rise(t, T("build.0", .5), .3, 14), fontSize: 20 }}><span className="ok">✓</span> 7 files created<br /><span className="ok">✓</span> dev server running</div>}
            {(is("plan.1") || is("plan.0") || is("ide.2")) && !sent && <div style={{ marginTop: "auto", border: "1px solid #30363d", borderRadius: 14, padding: "10px 14px", fontSize: 20, minHeight: 100, color: "#e6edf3" }}>
              {typing > 0 ? typed(promptText, typing) : <span className="dim">Ask the agent…</span>}<span className="cy" style={{ opacity: Math.floor(t * 3) % 2 }}>▍</span></div>}
          </div>
        </div>
        <div className="term">
          {!building && <span className="dim">$ <span style={{ opacity: Math.floor(t * 2) % 2 }}>▍</span></span>}
          {building && <>
            <div style={{ opacity: fade(t, T("build.0", .35), .1) }}><span className="ok">$</span> npm install <span className="dim">three vite</span></div>
            <div style={{ opacity: fade(t, T("build.0", .52), .1) }}><span className="ok">✓</span> added 15 packages</div>
            <div style={{ opacity: fade(t, T("build.0", .64), .1) }}><span className="ok">$</span> npm run dev</div>
            <div style={{ opacity: fade(t, T("build.0", .8), .1) }}><span className="vi">VITE</span> ready · Local: <span className="cy">http://localhost:5173</span></div>
          </>}
        </div>
      </div>
      {is("plan.0") && <div className="abs card" style={{ left: 170, top: 330, width: 740, padding: "34px 40px", ...popS(t, T("plan.0", .08)) }}>
        <div className="m" style={{ fontSize: 56, color: "#b9bab5", textDecoration: "line-through", textDecorationColor: "#e5322d", textDecorationThickness: 8 }}>❌ "Code likho"</div>
        <div className="m" style={{ fontSize: 62, color: "#111", marginTop: 22, ...popS(t, T("plan.0", .5)) }}>✅ "Pehle <span style={{ background: "#d7ff3c", padding: "0 10px", borderRadius: 10 }}>plan</span> do"</div>
      </div>}
      {past("plan.2") && is("plan.2") && <Cursor x={735 + (1 - P("plan.2", .5, .72)) * 120} y={560 + (1 - P("plan.2", .5, .72)) * 160} down={approve > 0 && approve < 1} />}
    </>;
  };

  // ---------- the wow: the real 3D site ----------
  const wowScene = () => {
    const g = out(clamp((t - at("build.1") + .15) / .45));
    const scroll = past("build.2") ? .58 * out(clamp((t - at("build.2")) / (N["build.2"] - at("build.2") - .1))) : 0;
    const cx = 540 + Math.sin(t * 1.4) * 260, cy = 560 + Math.sin(t * 1.9) * 150;
    const mx = (cx - 540) / 500, my = (cy - 560) / 420;
    return <>
      <Site id="wow" x={40} y={150} w={720} h={575} s={1.3889} t={t} scroll={scroll} mx={mx} my={my} url={<><u>localhost:5173</u></>} demo
        style={{ transform: `scale(${.84 + .16 * g})`, opacity: clamp(g * 2) }} />
      {!past("build.2") && <Cursor x={cx} y={cy} />}
      <div className="abs" style={{ left: 60, top: 905, ...popS(t, T("build.1", .4)) }}><span className="pill" style={{ fontSize: 30 }}>✦ 3D laptop · follows the mouse</span></div>
      {past("build.2") && <div className="abs" style={{ right: 60, top: 905, ...popS(t, T("build.2", .05)) }}><span className="pill" style={{ fontSize: 30, background: "#d7ff3c", color: "#111" }}>⇣ scroll → cards flip</span></div>}
    </>;
  };

  // ---------- step 4: fix it in rounds ----------
  const fixScene = () => {
    const fixed = past("fix.2") && P("fix.2", .35) > 0;
    const tq = fixed ? t : Math.floor(t * 5) / 5;
    const flash = past("fix.1") ? clamp(1 - Math.abs(t - T("fix.1", .1)) / .12) : 0;
    const fly = P("fix.1", .14, .45);
    const dim = past("fix.2") ? P("fix.2", .62, .72) : 0;
    return <>
      <PhoneSite id="fix" x={60} y={168} k={.9} t={tq} mx={Math.sin(tq * .9) * .5} quality={fixed ? "normal" : "slow"}>
        <div className="fps" style={{ left: 18, top: 60, background: fixed ? "#2a9d4b" : "#e5322d" }}>{fixed ? "60" : String(16 + (Math.floor(t * 5) % 4))} FPS</div>
        <div className="abs" style={{ inset: 0, background: "#fff", opacity: flash, zIndex: 5 }} />
      </PhoneSite>
      <div className="abs" style={{ left: 480, top: 172, width: 560, ...rise(t, at("fix.0"), .3) }}>
        <div className="kick" style={{ textAlign: "left" }}>{fixed ? "ROUND 2" : "ROUND 1"} · <span style={{ color: "#e5322d" }}>DEMO</span></div>
        {!past("fix.1") && <div className="card" style={{ marginTop: 20, padding: 30, ...popS(t, T("fix.0", .3)) }}>
          <div className="m" style={{ fontSize: 52, color: "#111", lineHeight: 1.1 }}>First try =<br /><span style={{ color: "#e5322d" }}>not perfect</span></div>
          <div className="p" style={{ fontSize: 28, color: "#77797e", marginTop: 14 }}>3D lags on phone 😬</div></div>}
      </div>
      {past("fix.1") && <div className="abs ide" style={{ left: 480, top: 240, width: 560, height: 720, display: "block", padding: "18px 18px", boxSizing: "border-box", ...rise(t, at("fix.1"), .3) }}>
        <div className="mono" style={{ color: "#a78bfa", fontSize: 16, letterSpacing: 2, marginBottom: 14 }}>✦ AGENT</div>
        <div className="msg me" style={{ marginLeft: 40, fontFamily: "Poppins", fontSize: 24, ...rise(t, T("fix.1", .4), .25, 12) }}>
          <div className="mono" style={{ background: "#0b3a8a", borderRadius: 10, padding: "8px 12px", fontSize: 18, marginBottom: 8 }}>📸 screenshot.png</div>
          Phone pe 3D slow hai, fix karo</div>
        {past("fix.2") && <div className="msg ai" style={{ marginTop: 16, fontSize: 18, ...rise(t, T("fix.2", .02), .25, 12) }}>
          <div className="mono" style={{ lineHeight: 1.55 }}>
            <div className="bad" style={{ opacity: fade(t, T("fix.2", .06)) }}>- particles: 24000</div>
            <div className="ok" style={{ opacity: fade(t, T("fix.2", .12)) }}>+ particles: lite ? 700 : 1400</div>
            <div className="bad" style={{ opacity: fade(t, T("fix.2", .2)) }}>- setPixelRatio(devicePixelRatio)</div>
            <div className="ok" style={{ opacity: fade(t, T("fix.2", .26)) }}>+ setPixelRatio(min(dpr, 2))</div>
          </div>
          <div className="p" style={{ marginTop: 10, fontSize: 24, opacity: fade(t, T("fix.2", .36)) }}><span className="ok">✓</span> Smooth on phones</div>
        </div>}
      </div>}
      {past("fix.1") && fly < 1 && fly > 0 && <div className="abs mono" style={{ left: 120 + fly * 440, top: 500 - fly * 140, width: 220 - fly * 80, height: 300 - fly * 200, background: "#0b0d14", border: "4px solid #fff", borderRadius: 18, boxShadow: "0 20px 40px #0005", transform: `rotate(${-8 + fly * 8}deg)` }} />}
      {past("fix.2") && <div className="abs" style={{ left: 60, top: 900, ...popS(t, T("fix.2", .4)) }}><span className="pill" style={{ fontSize: 30 }}>Round 2 ✓ better</span></div>}
      {dim > 0 && <div className="abs" style={{ left: 0, top: 0, width: 1080, height: 1000, background: "#f3f3f1", opacity: dim * .9 }} />}
      {dim > 0 && <div className="abs" style={{ left: 0, width: 1080, top: 420, textAlign: "center", ...popS(t, T("fix.2", .66)) }}>
        <div className="big" style={{ fontSize: 96 }}>Step <span style={{ color: "#c98a00" }}>5</span> ★</div>
        <div className="p" style={{ fontSize: 42, color: "#77797e", marginTop: 16 }}>sabse important…</div></div>}
    </>;
  };

  // ---------- step 5: deploy with AI ----------
  const deployScene = () => {
    const blink = Math.floor(t * 4) % 2;
    const push = "GitHub pe push karo aur Vercel pe deploy karo";
    const yes = P("deploy.2", .1, .18);
    const log: [string, string, number][] = [["$ git push origin main", "ok", .24], ["▲ Vercel · Building…", "dim", .36], ["✓ Build completed", "ok", .5], ["✓ Deploying…", "ok", .62], ["✓ Ready", "ok", .74]];
    return <>
      {is("deploy.0") && <>
        <div className="abs card" style={{ left: 190, top: 200, width: 700, padding: 28, ...popS(t, T("deploy.0", .06)) }}>
          <div style={{ height: 300, borderRadius: 18, background: "radial-gradient(circle at 65% 50%,#6a2a0a,#1c0b05 70%)", display: "grid", placeItems: "center", textAlign: "center" }}>
            <div style={{ fontFamily: "Outfit, sans-serif", color: "#fff" }}><div style={{ fontSize: 30, fontWeight: 300 }}>Hey, I'm <span style={{ color: "#ff7a2a" }}>Aarav</span></div><div style={{ fontSize: 64, fontWeight: 400, letterSpacing: -1 }}>Web developer</div></div></div>
          <div className="p" style={{ marginTop: 22, fontSize: 32, color: "#111" }}>🔗 Link: <span style={{ display: "inline-block", width: 340, borderBottom: `5px ${blink && P("deploy.0", .3) > 0 ? "solid #e5322d" : "dashed #b9bab5"}` }}>&nbsp;</span></div>
        </div>
        <div className="abs" style={{ left: 0, width: 1080, top: 720, textAlign: "center", ...popS(t, T("deploy.0", .55)) }}>
          <span className="pill" style={{ background: "#e5322d", color: "#fff", fontSize: 50, transform: "rotate(-3deg)", display: "inline-flex" }}>No link = no portfolio</span></div>
      </>}
      {past("deploy.1") && <div className="ide" style={{ left: 40, top: 160, width: 1000, height: 820, display: "block", padding: 24, boxSizing: "border-box", ...rise(t, at("deploy.1"), .3) }}>
        <div className="mono" style={{ color: "#a78bfa", fontSize: 18, letterSpacing: 2, marginBottom: 16 }}>✦ AGENT · portfolio</div>
        <div className="msg me" style={{ marginLeft: 200, fontFamily: "Poppins", fontSize: 30 }}>{typed(push, P("deploy.1", .3, .85))}{P("deploy.1", .3, .85) < 1 && <span style={{ opacity: blink }}>▍</span>}</div>
        <div className="mono" style={{ marginTop: 16, fontSize: 21, color: "#d2a8ff", ...rise(t, T("deploy.1", .88), .2, 10) }}>✦ Using skill · deploy-to-vercel</div>
        {past("deploy.2") && <div className="msg ai" style={{ marginTop: 18, marginRight: 260, fontFamily: "Poppins", fontSize: 30, ...rise(t, at("deploy.2"), .25, 12) }}>
          GitHub pe push karun?
          <div style={{ marginTop: 12 }}><span className="btn" style={{ background: yes > 0 ? "#2ea043" : "#238636", color: "#fff", fontSize: 26, transform: `scale(${yes > 0 && yes < 1 ? .9 : 1})` }}>{yes >= 1 ? "Haan ✓" : "Haan"}</span>
            <span className="btn dim" style={{ marginLeft: 10, border: "1px solid #30363d", fontSize: 26 }}>Nahi</span></div></div>}
        {past("deploy.2") && <div className="mono" style={{ marginTop: 22, background: "#070a0e", borderRadius: 14, padding: "16px 20px", fontSize: 25, lineHeight: 1.6 }}>
          {log.map(([l, c, a]) => <div key={l} className={c} style={{ opacity: fade(t, T("deploy.2", a), .08) }}>{l}</div>)}
          <div style={{ opacity: fade(t, T("deploy.2", .84), .1), color: "#3dff8b", fontWeight: 700, background: "#3dff8b1a", borderRadius: 10, padding: "4px 10px", marginTop: 6 }}>🔗 https://your-name.vercel.app</div>
        </div>}
        <div className="p" style={{ position: "absolute", left: 24, bottom: 18, fontSize: 20, color: "#6e7681", opacity: fade(t, T("deploy.2", .4)) }}>First time: log in to Vercel once · DEMO</div>
      </div>}
      {past("deploy.2") && yes < 1 && <Cursor x={160 + (1 - P("deploy.2", 0, .1)) * 200} y={490 + (1 - P("deploy.2", 0, .1)) * 120} down={yes > 0} />}
    </>;
  };

  // ---------- live ----------
  const liveScene = () => {
    const urlU = P("live.0", .05, .45), boom = T("live.0", .5);
    const confetti = Array.from({ length: 46 }, (_, i) => {
      const a = (i * 137.5) % 360 * Math.PI / 180, sp = 380 + (i * 53) % 320, u = clamp((t - boom) / 1.6);
      if (u <= 0 || u >= 1) return null;
      const x = 420 + Math.cos(a) * sp * out(u), y = 420 + Math.sin(a) * sp * out(u) + 260 * u * u;
      return <i key={i} className="abs" style={{ left: x, top: y, width: 16, height: 26, borderRadius: 4, background: ["#22e4ff", "#8b5cff", "#ff4fd8", "#f5b700", "#3dff8b"][i % 5], transform: `rotate(${i * 40 + u * 600}deg)`, opacity: 1 - u }} />;
    });
    return <>
      <Site id="live-d" x={40} y={160} w={640} h={400} s={1.1875} t={t} mx={mxAuto} my={myAuto} url={<u>{typed("your-name.vercel.app", urlU)}</u>} live={urlU >= 1} demo
        style={{ ...rise(t, at("live.0"), .35) }} />
      <PhoneSite id="live-p" x={735} y={330} k={.68} t={t} mx={Math.sin(t * .7) * .5} scroll={.0} style={{ ...rise(t, T("live.0", .3), .35, 60) }} />
      {confetti}
      {past("live.1") && <div className="abs" style={{ left: 40, top: 720, ...popS(t, T("live.1", .1)) }}><span className="pill" style={{ fontSize: 25, padding: "12px 22px" }}>▲ Vercel Hobby · free for personal projects</span></div>}
      {past("live.2") && <div className="abs" style={{ left: 40, top: 815, display: "flex", gap: 10, alignItems: "center" }}>
        {[["git push", .05], ["→", .25], ["⟳ auto deploy", .35], ["→", .55], ["● live ✓", .65]].map(([l, a]) =>
          <span key={l as string} className={l === "→" ? "m" : "pill"} style={{ fontSize: l === "→" ? 36 : 24, padding: l === "→" ? 0 : "12px 20px", ...(l === "● live ✓" ? { background: "#2a9d4b", color: "#fff" } : {}), ...popS(t, T("live.2", a as number)) }}>{l}</span>)}
      </div>}
    </>;
  };

  // ---------- CTA ----------
  const ctaScene = () => <>
    <div className="abs" style={{ left: 0, width: 1080, top: 200, ...popS(t, T("cta.0", .1)) }}>
      <div className="big" style={{ fontSize: 100 }}>Code: <em>AI</em></div></div>
    <div className="abs" style={{ left: 0, width: 1080, top: 340, ...popS(t, T("cta.0", .45)) }}>
      <div className="big" style={{ fontSize: 100 }}>Direction: <span style={{ background: "#d7ff3c", padding: "0 18px", borderRadius: 18 }}>TUM</span></div></div>
    {past("cta.1") && <div className="abs" style={{ left: 0, width: 1080, top: 560, textAlign: "center", ...popS(t, at("cta.1")) }}>
      <div className="p" style={{ fontSize: 40, color: "#77797e" }}>Comment karo</div>
      <span className="pill" style={{ fontSize: 76, padding: "18px 44px", marginTop: 12 }}>PORTFOLIO</span>
      <div className="p" style={{ fontSize: 36, color: "#111", marginTop: 22, ...rise(t, T("cta.1", .5)) }}>prompt + step-by-step guide</div></div>}
    {past("cta.2") && <div className="abs" style={{ left: 0, width: 1080, top: 885, textAlign: "center", ...popS(t, at("cta.2")) }}>
      <span className="m" style={{ fontSize: 62, color: "#111" }}>✈ in your DM</span></div>}
  </>;

  const scenes: [string, string, () => ReactNode][] = [["hook.0", "hook.3", hookScene], ["ide.0", "ide.1", installScene], ["ide.2", "build.0", ideScene],
    ["build.1", "build.2", wowScene], ["fix.0", "fix.2", fixScene], ["deploy.0", "deploy.2", deployScene], ["live.0", "live.2", liveScene], ["cta.0", "cta.2", ctaScene]];
  // build.0 keeps the IDE on screen while the wow window grows out of it
  const ideTail = is("build.1") && t < at("build.1") + .35;

  const step = !past("ide.0") ? -1 : !past("plan.0") ? 0 : !past("build.0") ? 1 : !past("fix.0") ? 2 : !past("deploy.0") ? 3 : !past("live.0") ? 4 : 5;
  const pulse = is("hook.3") ? Math.max(0, Math.sin((t - T("hook.3", .5)) * 7)) * fade(t, T("hook.3", .5)) :
    (is("fix.2") ? fade(t, T("fix.2", .62), .3) * (.8 + .2 * Math.sin(t * 10)) : 0) + (is("deploy.0") ? (1 - fade(t, at("deploy.0") + .3, .4)) : 0);
  const lit = is("cta.0") ? Math.floor(P("cta.0", .4, .9) * 5.99) : past("cta.1") ? 5 : 0;
  const railAt = A["hook.3"];

  return <article id="reel-frame" className="reel ad pd">
    <svg className="en-svg" viewBox="0 0 1080 1920" role="img" aria-label="A cartoon developer with glasses, a beard and a blue sudoengineer.ai tee walks through the full AI coding workflow in five steps: install an AI code IDE, ask for a plan, let the AI build a 3D portfolio, fix it in rounds, and deploy it on Vercel with AI, ending live on a vercel.app link.">
      <Puppet cues={cues} t={t} mouth={mouth} x={-65} y={-28} scale={1.12} />
    </svg>
    <div className="L">
      {scenes.map(([from, to, draw]) => { const o = O(from, to) || (from === "ide.2" && ideTail ? 1 : 0); return o > 0 ? <div key={from} className="L" style={{ opacity: o }}>{draw()}</div> : null; })}
      {t >= railAt - .05 && <Rail t={t} at={railAt} step={step} reveal={t >= at("deploy.0") + .15} pulse={pulse} lit={lit} />}
    </div>
    <div className="ad-cap"><p>{caption}</p></div>
    <div className="ad-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
  </article>;
}
