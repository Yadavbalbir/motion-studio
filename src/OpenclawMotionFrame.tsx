import { useLayoutEffect, useMemo, useRef } from "react";
import { Letters, Shot, back, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { Count, Dateline, ProofCard, silentSegment } from "./motion/Story";
import { HEIGHT, WIDTH, clamp, inOut, out, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createOpenclawScene } from "./OpenclawMotionScene";
import { openclawCues } from "./openclawMotionModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";
import { INSTAGRAM_HANDLE, VerifiedBadge } from "./motion/Verified";

const AVATAR = "/brand/avatar.png";
const PROOF = "/proof/openclaw/";
const ease = (t: number, at: number, length: number) => out(clamp((t - at) / length));





export function OpenclawMotionFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => openclawCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createOpenclawScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const grain = Math.floor(frame * 7.31) % 97;
  const flash = [c.stars, c.peter, c.hack, c.marrakesh, c.reveal, c.viral, c.lesson, c.p1, c.p2, c.p3, c.p4, c.p5, c.warn, c.rule]
    .reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const dim = [[c.hire + .1, c.hour - .1], [c.stars + .35, c.question - .1], [c.altman + .1, c.lesson - .1]].some(([a, b]) => t > a && t < b);
  const illustrative = (t > c.hack && t < c.marrakesh) || (t > c.marrakesh + .8 && t < c.reveal) || (t > c.lesson && t < c.cta);
  const P = [c.p1, c.p2, c.p3, c.p4, c.p5];
  const projects: [string, string][] = [["Mail", "agent"], ["Voice →", "sheet"], ["Job", "agent"], ["Scam", "alert"], ["Offline", "Hindi AI"]];

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark">
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic of the OpenClaw story: a stopwatch, GitHub star towers, a developer at a desk, a WhatsApp-to-terminal hack, a voice note in a night street, a lobster shedding its name tags, and five agent projects on a phone." />
    <div className="motion-vignette" />
    <div className="oc-dim" style={{ opacity: dim ? .5 : 0 }} />

    <NewsHook t={t} at={-.4} until={c.stars - .05} title="1 Ghante Ka Project" emoji="🦞" y={210}
      proof={{ stat: "395k ★", label: "GitHub stars", credit: "GitHub · 19 Nov 2026" }} />
    <ProofCard t={t} at={c.hire + .1} until={c.hour - .1} src={PROOF + "techradar-crop.png"} credit="TechRadar · 16 Feb 2026" mark={[1, 18, 54, 33]} y={700} />

    <Shot t={t} at={c.stars + .05} until={c.question - .05} className="oc-count">
      <small>GITHUB STARS · OPENCLAW</small>
      <strong>★ <em><Count t={t} at={c.stars + .1} to={394813} /></em></strong>
    </Shot>
    <ProofCard t={t} at={c.stars + .4} until={c.question - .1} src={PROOF + "openclaw-repo-tight.png"} credit="github.com/openclaw/openclaw" mark={[66, 4, 98.5, 96]} y={660} tilt={-1.2} />
    <ProofCard t={t} at={c.linux} until={c.question - .1} src={PROOF + "linux-repo-tight.png"} credit="github.com/torvalds/linux" mark={[66, 4, 98.5, 96]} y={900} tilt={1.2} />
    <Shot t={t} at={c.question + .05} until={c.peter - .05}>
      <strong>Us <em>1 ghante</em> mein</strong>
      <strong>kya bana?</strong>
    </Shot>

    <Shot t={t} at={c.peter + .05} until={c.years - .05} className="oc-name">
      <small>OPENCLAW CREATOR</small><strong>Peter <em>Steinberger</em></strong>
    </Shot>
    <Shot t={t} at={c.years + .05} until={c.vanish - .05}>
      <strong><em>13 saal</em> → SOLD</strong>
      <span className="motion-pill oc-pill" style={pop(t, c.years + .4)}>PSPDFKit</span>
    </Shot>
    <Shot t={t} at={c.vanish + .05} until={c.hack - .05}>
      <strong>3 saal <em>gayab</em></strong>
    </Shot>

    <Dateline t={t} at={c.hack} until={c.marrakesh - .05} text="NOV 2025" />
    <Shot t={t} at={c.msg + .05} until={c.marrakesh - .05} className="oc-flow">
      <strong>WhatsApp <i>→</i> <em>AI</em> <i>→</i> WhatsApp</strong>
      <span className="motion-pill oc-pill" style={pop(t, c.ai + .1)}>CLAUDE CODE · computer pe khud kaam</span>
    </Shot>

    <Dateline t={t} at={c.marrakesh} until={c.reveal - .05} text="MARRAKESH 🎤" />
    <Shot t={t} at={c.problem + .05} until={c.reply - .05}>
      <strong>Audio? <em>Not built.</em></strong>
    </Shot>
    <Shot t={t} at={c.reply + .05} until={c.reveal - .05}>
      <strong>Reply <em>aata hai</em>…</strong>
    </Shot>

    <Shot t={t} at={c.reveal + .05} until={c.nobody - .05} className="oc-small">
      <small>BOT NE KHUD KIYA</small>
    </Shot>
    <Shot t={t} at={c.nobody + .05} until={c.viral - .05}>
      <strong>Yeh code <em>kisi ne</em></strong>
      <strong>likha hi nahi</strong>
    </Shot>

    <Shot t={t} at={c.viral + .05} until={c.email - .05} className="oc-big">
      <Letters text="VIRAL 🚀" t={t} at={c.viral + .1} gap={.05} />
    </Shot>
    <Dateline t={t} at={c.email} until={c.altman - .05} text="JAN 2026" />
    <Shot t={t} at={c.rename + .05} until={c.altman - .05} className="oc-rename">
      <strong><s>Clawdbot</s> → <s>Moltbot</s> → <em>OpenClaw</em></strong>
    </Shot>
    <Dateline t={t} at={c.altman} until={c.lesson - .05} text="15 FEB 2026" />
    <ProofCard t={t} at={c.altman + .15} until={c.lesson - .1} src={PROOF + "register-crop.png"} credit="The Register · 16 Feb 2026" mark={[0, 10, 56, 36]} y={1050} tilt={1.4} />

    <Shot t={t} at={c.lesson + .05} until={c.formula - .05} className="oc-vs">
      <strong><s>Chatbot</s> ✗</strong>
      <strong style={pop(t, c.lesson + 1.6)}>Kaam karne wala <em>AI</em> ✓</strong>
    </Shot>
    <Shot t={t} at={c.formula + .05} until={c.p1 - .05}>
      <small>2026 · ISI FORMULA PE</small><strong><em>5</em> projects</strong>
    </Shot>

    {P.map((at, i) => <Shot key={i} t={t} at={at + .02} until={(P[i + 1] ?? c.warn) - .05} className="oc-project">
      <b>{i + 1}</b><strong>{projects[i][0]} <em>{projects[i][1]}</em></strong>
    </Shot>)}

    <Shot t={t} at={c.warn + .05} until={c.rule - .05}>
      <small>⚠ WARNING</small><strong>Permissions <em>soch ke</em></strong>
    </Shot>
    <Shot t={t} at={c.rule + .05} until={c.cta - .05}>
      <strong><em>1 ghanta</em> → roz use</strong>
    </Shot>

    {t >= c.cta - .05 && <div className="ds-profile" data-settled={t > c.cta + 1 || undefined}
      style={{ transform: `translateY(${(1 - ease(t, c.cta, .45)) * 100}%)` }}>
      <small style={{ opacity: ease(t, c.cta + .2, .3) }}>2026 KA PROJECT?</small>
      <strong style={{ opacity: ease(t, c.cta + .3, .3) }}>Kaunsa <em>banaoge?</em></strong>
      <span className="ds-comment" style={{ opacity: ease(t, c.cta + .45, .3) }}>💬 1, 2, 3, 4 ya 5</span>
      <div className="ds-profile-row" style={{ opacity: ease(t, c.cta + .6, .3) }}>
        <img src={AVATAR} alt={`${INSTAGRAM_HANDLE} profile picture`} />
        <div><b>{INSTAGRAM_HANDLE}<VerifiedBadge /></b><span>Balbir Yadav | System Design &amp; AI</span><p>Software Engineering, Simplified.</p></div>
      </div>
      <div className="ds-handles" style={{ opacity: ease(t, c.cta + .68, .3) }}>
        <span><small>INSTAGRAM</small>@{INSTAGRAM_HANDLE}<VerifiedBadge /></span>
      </div>
      <div className="ds-follow" style={{ opacity: ease(t, c.cta + .75, .3), transform: `scale(${t > c.follow + .15 && t < c.follow + .45 ? .94 : 1})`, boxShadow: `0 0 0 ${clamp((t - c.follow) / .3) * 14}px #247b6926` }}>Follow</div>
    </div>}

    {illustrative && t < c.cta && <div className="ds-note oc-note">CHAT & SCREENS ILLUSTRATIVE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < c.cta ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
