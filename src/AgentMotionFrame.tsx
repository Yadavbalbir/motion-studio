import { useLayoutEffect, useMemo, useRef } from "react";
import { Letters, Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { Dateline, EndCard, ProofCard, SeriesCard, silentSegment } from "./motion/Story";
import { HEIGHT, WIDTH, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createAgentScene } from "./AgentMotionScene";
import { agentCues, countdownAt } from "./agentMotionModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";

const DAY = 5;
const PROOF = "/proof/agent/";

export function AgentMotionFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => agentCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createAgentScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const grain = Math.floor(frame * 7.31) % 97;
  const cuts = [c.gone, c.april, c.master, c.prod, c.asked, c.rule, c.cta];
  const flash = cuts.reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const dim = [[c.agent + .2, c.tag - .1], [c.domains + .15, c.master - .1], [c.api + .25, c.prod - .1], [c.backups + .25, c.asked - .1], [c.quote + .15, c.back - .1]].some(([a, b]) => t > a && t < b);
  const day = t < c.gone || t >= c.cta;
  const ends = c.cta + .9;
  const count = countdownAt(c, t);

  return <article id="reel-frame" className={`reel motion-reel ds-motion oc-motion ${day ? "ol-day" : "motion-dark"}`}>
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic of an AI agent deleting a production database: a sunny car rental counter where every booking screen shows zero, a database dissolving over nine seconds, a glowing agent finding a gold key in a file cabinet, a beam into the production room, a confession on a terminal, and the fix: scoped keys, an approval gate and a blast radius with the backup outside it." />
    <div className="motion-vignette" />
    <div className="oc-dim" style={{ opacity: dim ? .5 : 0 }} />

    <Dateline t={t} at={-.4} until={c.gone - .05} text="SATURDAY · 9 AM · CAR RENTAL" />
    <NewsHook t={t} at={-.4} until={c.gone - .05} title="Booking Hi Nahi Mili" emoji="💀" y={220}
      proof={{ stat: "9 sec", label: "DB gone", credit: "Euronews" }} />

    <Shot t={t} at={c.gone + .05} until={c.tag - .05} className="ag-count">
      <small>DATABASE · DELETING</small><strong><em>{count}</em> sec</strong>
    </Shot>
    <ProofCard t={t} at={c.agent + .3} until={c.tag - .1} src={PROOF + "headline-crop.png"} credit="Euronews · 28 Apr 2026" mark={[0, 4, 100, 92]} y={1080} />
    <SeriesCard t={t} at={c.tag} until={c.april} day={DAY} />

    <Dateline t={t} at={c.april} until={c.staging + 1.2} text="APRIL 2026 · POCKETOS" />
    <Shot t={t} at={c.staging + .05} until={c.error - .05} className="oc-flow">
      <small>AI CODING AGENT</small><strong>Staging mein <em>chhota kaam</em></strong>
    </Shot>
    <Shot t={t} at={c.error + .05} until={c.search - .05}>
      <strong>Credential <em>error</em> ⚠</strong>
    </Shot>
    <Shot t={t} at={c.search + .05} until={c.token - .05}>
      <strong>Poocha <em>nahi</em>.</strong><strong>Khud dhoondha.</strong>
    </Shot>

    <Shot t={t} at={c.token + .05} until={c.master - .05}>
      <small>EK UNRELATED FILE MEIN</small><strong>API <em>token</em> 🔑</strong>
      <span className="motion-pill oc-pill" style={pop(t, c.domains + .1)}>SIRF DOMAINS KE LIYE</span>
    </Shot>
    <Shot t={t} at={c.master + .05} until={c.guess - .05} className="oc-big ag-master">
      <Letters text="MASTER KEY" t={t} at={c.master + .1} gap={.04} />
    </Shot>
    <ProofCard t={t} at={c.master + .4} until={c.guess - .1} src={PROOF + "token-crop.png"} credit="lukeocodes.dev · from founder Jer Crane's account" mark={[0, 30, 100, 70]} y={1060} />

    <Shot t={t} at={c.guess + .05} until={c.api - .05}>
      <small>AGENT KA GUESS</small><strong>"Yeh <em>staging</em> hai"</strong>
    </Shot>
    <Shot t={t} at={c.api + .05} until={c.prod - .05} className="ag-code">
      <strong>volumeDelete()</strong><span className="motion-pill oc-pill" style={pop(t, c.api + .5)}>NO CONFIRMATION</span>
    </Shot>
    <ProofCard t={t} at={c.api + .5} until={c.prod - .1} src={PROOF + "delete-crop.png"} credit="lukeocodes.dev" mark={[0, 49, 100, 90]} y={1170} />
    <Shot t={t} at={c.prod + .05} until={c.backups - .05} className="oc-big ag-prod">
      <Letters text="PRODUCTION" t={t} at={c.prod + .1} gap={.035} />
    </Shot>
    <Shot t={t} at={c.backups + .05} until={c.asked - .05}>
      <small>AUR BACKUPS?</small><strong>Usi <em>volume</em> mein 💀</strong>
    </Shot>
    <ProofCard t={t} at={c.backups + .5} until={c.asked - .1} src={PROOF + "blast-crop.png"} credit="Hackread · Apr 2026" mark={[0, 49, 100, 88]} y={1180} tilt={1.2} />

    <ProofCard t={t} at={c.quote + .3} until={c.back - .1} src={PROOF + "confess-crop.png"} credit="PC Gamer · 28 Apr 2026" mark={[0, 72, 90, 98]} y={250} />
    <Shot t={t} at={c.back + .05} until={c.rule - .05} className="oc-count">
      <small>DATA WAPAS MILA</small><strong><em>30+</em> ghante</strong>
    </Shot>

    <Shot t={t} at={c.rule + .05} until={ends - .05} className="ol-three">
      <small>RULE · LEAST PRIVILEGE</small>
      {[["① Token = sirf uska kaam", c.scope], ["② Delete pe human approval", c.approve], ["③ Backup blast radius ke bahar", c.blast]].map(([text, at]) =>
        <div key={text as string} className="ws-rule" style={pop(t, (at as number) + .1)}><span>{text}</span></div>)}
    </Shot>

    <EndCard t={t} at={ends} follow={c.follow} kicker="AAPKE AI AGENT KE PAAS" question={<>Kaunsi <em>keys</em> hain?</>} ask="💬 Comment karo" footer={`DAY ${DAY + 1} KAL`} />

    {day && t < ends && <div className="ds-note oc-note">ILLUSTRATIVE RECREATION · GENERIC BOOKING APP</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
