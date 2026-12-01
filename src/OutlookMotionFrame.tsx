import { useLayoutEffect, useMemo, useRef } from "react";
import { Letters, Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { Dateline, EndCard, ProofCard, silentSegment } from "./motion/Story";
import { HEIGHT, WIDTH, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createOutlookScene } from "./OutlookMotionScene";
import { outlookCues } from "./outlookMotionModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";

const PROOF = "/proof/outlook/";

export function OutlookMotionFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => outlookCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createOutlookScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const grain = Math.floor(frame * 7.31) % 97;
  const cuts = [c.hack, c.fix, c.three, c.restart, c.rule, c.cta];
  const flash = cuts.reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const dim = [[c.weak + .1, c.three - .1], [c.eighty + .2, c.restart - .1], [c.fixfix, c.rule - .1]].some(([a, b]) => t > a && t < b);
  const day = t < c.hack || t >= c.cta;
  const ends = c.cta + .9;

  return <article id="reel-frame" className={`reel motion-reel ds-motion oc-motion ${day ? "ol-day" : "motion-dark"}`}>
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic of the Outlook outage: a New York office where every mail screen spins, a bug hidden since July, a weak test machine vs a many-core production server, a row of gateway servers falling like dominoes, and a load-shedding gate." />
    <div className="motion-vignette" />
    <div className="oc-dim" style={{ opacity: dim ? .5 : 0 }} />

    <Dateline t={t} at={-.4} until={c.hack - .05} text="12 NOV · 11:20 AM · NEW YORK" />
    <NewsHook t={t} at={-.4} until={c.hack - .05} title="Inbox Khula Hi Nahi" emoji="💀" y={220}
      proof={{ stat: "1.3L+", label: "complaints", credit: "Downdetector" }} />

    <Shot t={t} at={c.hack + .05} until={c.july - .05}>
      <strong>Hack <em>nahi</em> tha</strong>
    </Shot>
    <Shot t={t} at={c.july + .05} until={c.question - .05}>
      <small>EK BUG</small><strong>July se <em>chupa</em></strong>
    </Shot>
    <Shot t={t} at={c.question + .05} until={c.fix - .05}>
      <strong><em>4 mahine</em> tak</strong><strong>kisi ko pata nahi?</strong>
    </Shot>

    <Shot t={t} at={c.fix + .05} until={c.weak - .05}>
      <small>JULY 2026 · GATEWAY FIX</small><strong>Load test <em>pass</em> ✓</strong>
    </Shot>
    <Shot t={t} at={c.weak + .05} until={c.three - .05} className="oc-flow">
      <strong>Test: <em>kam cores</em> · Prod: <em>zyada</em></strong>
    </Shot>
    <ProofCard t={t} at={c.weak + .3} until={c.three - .1} src={PROOF + "cores-crop.png"} credit="The Register · Microsoft's preliminary report" mark={[0, 13, 99, 37]} y={700} />

    <Shot t={t} at={c.three + .05} until={c.fall - .05} className="ol-three">
      <small>12 NOVEMBER · TEEN CHEEZEIN</small>
      {[["① Teams ka traffic", c.teams], ["② 14% servers off", c.off], ["③ Bug jaag gaya", c.wake]].map(([text, at]) =>
        <div key={text as string} className="ws-rule" style={pop(t, (at as number) + .1)}><span>{text}</span></div>)}
    </Shot>

    <Shot t={t} at={c.fall + .05} until={c.eighty - .05}>
      <strong>Ek gira, <em>agla</em> gira</strong>
    </Shot>
    <Shot t={t} at={c.eighty + .05} until={c.cascade - .05} className="oc-count">
      <small>2 GHANTE SE KAM</small><strong><em>80%+</em> down</strong>
    </Shot>
    <ProofCard t={t} at={c.eighty + .3} until={c.restart - .1} src={PROOF + "eighty-crop.png"} credit="The Register · 16 Nov 2026" mark={[0, 77, 78, 97]} y={760} tilt={1.2} />
    <Shot t={t} at={c.cascade + .05} until={c.restart - .05} className="oc-big ol-cascade">
      <Letters text="CASCADING FAILURE" t={t} at={c.cascade + .1} gap={.03} />
    </Shot>

    <Shot t={t} at={c.restart + .05} until={c.again - .05}>
      <strong>Restart <em>→</em></strong>
    </Shot>
    <Shot t={t} at={c.again + .05} until={c.rollback - .05}>
      <strong>Phir <em>crash</em> 💥</strong>
    </Shot>
    <Shot t={t} at={c.rollback + .05} until={c.rule - .05}>
      <strong>Rollback <em>nahi</em></strong>
      <span className="motion-pill oc-pill" style={pop(t, c.fixfix + .1)}>FIX KA FIX · ~1 DIN</span>
    </Shot>
    <ProofCard t={t} at={c.fixfix} until={c.rule - .1} src={PROOF + "headline-crop.png"} credit="The Register · 16 Nov 2026" mark={[0, 70, 99, 92]} y={700} />

    <Shot t={t} at={c.rule + .05} until={c.shed - .05}>
      <small>RULE</small><strong>Failover <em>kaafi nahi</em></strong>
    </Shot>
    <Shot t={t} at={c.shed + .05} until={c.test - .05}>
      <strong>Load <em>shedding</em></strong>
      <span className="motion-pill oc-pill" style={pop(t, c.slow + .1)}>SERVERS DHEERE WAPAS</span>
    </Shot>
    <Shot t={t} at={c.test + .05} until={ends - .05}>
      <strong>Test = <em>Prod</em> hardware</strong>
    </Shot>

    <EndCard t={t} at={ends} follow={c.follow} kicker="SYSTEM DESIGN BONUS" question={<>Outlook <em>chala tha?</em></>} ask="💬 Comment karo" footer="FOLLOW FOR DAY 5" />

    {day && t < ends && <div className="ds-note oc-note">ILLUSTRATIVE RECREATION · GENERIC MAIL APP</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
