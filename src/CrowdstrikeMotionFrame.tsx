import { useLayoutEffect, useMemo, useRef } from "react";
import { Letters, Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { Dateline, EndCard, ProofCard, SeriesCard, silentSegment } from "./motion/Story";
import { HEIGHT, WIDTH, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createCrowdstrikeScene } from "./CrowdstrikeMotionScene";
import { crowdstrikeCues } from "./crowdstrikeMotionModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";

const DAY = 4;
const PROOF = "/proof/crowdstrike/";

export function CrowdstrikeMotionFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => crowdstrikeCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createCrowdstrikeScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const grain = Math.floor(frame * 7.31) % 97;
  const cuts = [c.cs, c.update, c.says21, c.blue, c.real, c.never, c.pir, c.rule];
  const flash = cuts.reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const bsod = t > c.blue && t < c.blue + .18 ? 1 - (t - c.blue) / .18 : 0;
  const dim = [[c.lakh + .1, c.tag - .1], [c.update + .2, c.file - .1], [c.revert + .1, c.never - .1], [c.pir + .1, c.rule - .1]].some(([a, b]) => t > a && t < b);
  const recreation = (t < c.tag) || (t > c.rule && t < c.next);
  const ends = c.next;

  return <article id="reel-frame" className="reel motion-reel ds-motion oc-motion motion-dark">
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic of the CrowdStrike outage: a boarding pass written by hand at a check-in counter of blue screens, a security shield in the operating system kernel, an update file flying to a globe, 21 fields read against 20 inputs, cities turning blue, a canary on one of 100 machines, and a grounded plane." />
    <div className="motion-vignette" />
    <div className="oc-dim" style={{ opacity: dim ? .5 : 0 }} />

    <NewsHook t={t} at={-.4} until={c.tag - .05} title="Ek File Ka Kaand" emoji="💀" y={210}
      proof={{ stat: "85 lakh", label: "PCs crashed", credit: "Microsoft estimate" }} />
    <ProofCard t={t} at={c.lakh + .15} until={c.tag - .1} src={PROOF + "microsoft-crop.png"} credit="Microsoft · 20 Jul 2024" mark={[0, 64, 50, 97]} y={760} />
    <SeriesCard t={t} at={c.tag} until={c.cs} day={DAY} />

    <Shot t={t} at={c.cs + .05} until={c.kernel - .05} className="oc-name">
      <small>BADI COMPANIES KI SECURITY</small><strong>Crowd<em>Strike</em></strong>
    </Shot>
    <Shot t={t} at={c.kernel + .05} until={c.update - .05}>
      <small>WINDOWS KA KERNEL</small><strong>OS ka <em>dil</em> ❤️</strong>
    </Shot>

    <Dateline t={t} at={c.update} until={c.says21 - .05} text="19 JUL · 9:39 AM IST" />
    <ProofCard t={t} at={c.update + .3} until={c.file - .1} src={PROOF + "pir-time-crop.png"} credit="CrowdStrike · Post Incident Review" mark={[9, 58, 97, 97]} y={720} />
    <Shot t={t} at={c.file + .05} until={c.config - .05}>
      <small>EK CHHOTI SI UPDATE</small><strong>Channel File <em>291</em></strong>
    </Shot>
    <Shot t={t} at={c.config + .05} until={c.says21 - .05}>
      <strong>Code nahi, <em>config</em></strong>
    </Shot>

    <Shot t={t} at={c.says21 + .05} until={c.only20 - .05} className="oc-flow">
      <small>FILE</small><strong><em>21</em> cheezein check karo</strong>
    </Shot>
    <Shot t={t} at={c.only20 + .05} until={c.search - .05}>
      <small>CODE</small><strong>Paas sirf <em>20</em></strong>
    </Shot>
    <Shot t={t} at={c.search + .05} until={c.blue - .05} className="oc-flow">
      <strong>21st → <em>memory ke bahar</em></strong>
      <span className="motion-pill oc-pill" style={pop(t, c.search + .5)}>OUT-OF-BOUNDS READ</span>
    </Shot>
    <Shot t={t} at={c.blue + .2} until={c.real - .05} className="oc-big cs-blue">
      <Letters text="BLUE SCREEN" t={t} at={c.blue + .25} gap={.04} />
    </Shot>

    <Shot t={t} at={c.real + .05} until={c.all - .05}>
      <small>ASLI GALTI</small><strong>Bug <em>nahi</em> thi</strong>
    </Shot>
    <Shot t={t} at={c.all + .05} until={c.revert - .05}>
      <strong>Sabko <em>ek saath</em></strong>
    </Shot>
    <Dateline t={t} at={c.revert} until={c.never - .05} text="04:09 → 05:27 UTC" />
    <Shot t={t} at={c.revert + .05} until={c.never - .05} className="oc-count">
      <strong><em>78</em> min</strong>
    </Shot>
    <ProofCard t={t} at={c.revert + .5} until={c.never - .1} src={PROOF + "slashgear-crop.png"} credit="SlashGear · 23 Jul 2024" mark={[1, 22, 99, 98]} y={820} tilt={1.2} />

    <Shot t={t} at={c.never + .05} until={c.one - .05}>
      <strong>Kabhi <em>sabko ek saath</em></strong><strong>nahi</strong>
    </Shot>
    <Shot t={t} at={c.one + .05} until={c.ten - .05}>
      <small>STEP 1</small><strong><em>1%</em> = canary 🐤</strong>
    </Shot>
    <Shot t={t} at={c.ten + .05} until={c.hundred - .05}>
      <small>STEP 2</small><strong><em>10%</em></strong>
    </Shot>
    <Shot t={t} at={c.hundred + .05} until={c.broke - .05}>
      <small>STEP 3</small><strong><em>100%</em> ✓</strong>
    </Shot>
    <Shot t={t} at={c.broke + .05} until={c.pir - .05}>
      <strong>Rollback <em>↩</em></strong>
      <span className="motion-pill oc-pill" style={pop(t, c.broke + .6)}>NUKSAAN SIRF 1%</span>
    </Shot>

    <ProofCard t={t} at={c.pir + .2} until={c.delta - .05} src={PROOF + "pir-stagger-crop.png"} credit="CrowdStrike · Post Incident Review" mark={[6, 26, 99, 96]} y={640} tilt={-1.2} />
    <Shot t={t} at={c.delta + .05} until={c.rule - .05} className="oc-count">
      <small>DELTA AIRLINES KA NUKSAAN</small><strong><em>$500M</em></strong>
    </Shot>
    <ProofCard t={t} at={c.delta + .3} until={c.rule - .1} src={PROOF + "delta-crop.png"} credit="CIO Dive · 31 Jul 2024" mark={[58, 18, 89, 42]} y={760} tilt={1.2} />

    <Shot t={t} at={c.rule + .05} until={ends - .05}>
      <small>RULE</small><strong>Pehle <em>1%</em> pe</strong>
      <span className="motion-pill oc-pill" style={pop(t, c.interview + .1)}>INTERVIEW MEIN YEH KAHANI</span>
    </Shot>

    <EndCard t={t} at={ends} follow={c.follow} kicker="DECODING SYSTEM DESIGN" question={<>Day 4 <em>done.</em></>} ask="🐤 Pehle 1%, phir sab" footer={`DAY ${DAY + 1} KAL`} />

    {recreation && t < ends && <div className="ds-note oc-note">ILLUSTRATIVE RECREATION</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className="oc-flash" style={{ opacity: bsod * .55, background: "#0a6fd6" }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
