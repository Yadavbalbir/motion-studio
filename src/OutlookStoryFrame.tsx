import { useLayoutEffect, useMemo, useRef } from "react";
import { Letters, Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { Dateline, EndCard, ProofCard, silentSegment } from "./motion/Story";
import { HEIGHT, WIDTH, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createOutlookStoryScene } from "./OutlookStoryScene";
import { outlookStoryCues, storySet } from "./outlookStoryModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";

const PROOF = "/proof/outlook-story/";
const PIR = "Microsoft Post Incident Report · 20 Nov 2026";

export function OutlookStoryFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => outlookStoryCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createOutlookStoryScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const grain = Math.floor(frame * 7.31) % 97;
  const cuts = [c.world, c.hack, c.night, c.july, c.why, c.asli, c.region, c.name, c.found, c.five, c.offices, c.plan, c.local, c.testing, c.cta];
  const flash = cuts.reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const proofs: [number, number][] = [[c.hack + .3, c.date], [c.off + .3, c.night], [c.teams + .3, c.morning], [c.newer + .4, c.asli],
    [c.more + .2, c.region], [c.flood + .3, c.health], [c.revert + .4, c.five], [c.s1 + .2, c.groups], [c.ramp + .3, c.local]];
  const dim = proofs.some(([a, b]) => t > a && t < b - .1);
  const set = storySet(c, t);
  const day = set === 0;
  const ends = c.cta + .9;

  return <article id="reel-frame" className={`reel motion-reel ds-motion oc-motion ${day ? "ol-day" : "motion-dark"}`}>
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic of the November 2026 Microsoft 365 outage: an office where every mail screen spins, a globe turning red, a network gateway with 14% of servers in maintenance and Teams traffic moving in, lock contention inside a server chip, a load balancer spreading traffic until most servers fail, failed restarts, and the five-step fix applied in groups as regions recover." />
    <div className="motion-vignette" />
    <div className="oc-dim" style={{ opacity: dim ? .35 : 0 }} />

    {/* 1 · punchline hook */}
    <Dateline t={t} at={-.4} until={c.world - .05} text="12 NOV · 11:20 AM ET · NEW YORK" />
    <NewsHook t={t} at={-.4} until={c.refresh - .05} title="Kuch Load Hi Nahi Hua" emoji="💀" y={220}
      proof={{ stat: "~1 din", label: "down", credit: "Microsoft PIR" }} />
    <Shot t={t} at={c.refresh + .05} until={c.calendar - .05}>
      <strong>Refresh <em>🔄</em></strong><strong>Phir <em>refresh</em></strong>
    </Shot>
    <Shot t={t} at={c.calendar + .05} until={c.world - .05}>
      <strong>Na <em>mail</em>.</strong><strong>Na <em>calendar</em>.</strong>
    </Shot>
    <Shot t={t} at={c.world + .05} until={c.day - .05}>
      <small>EK OFFICE NAHI</small><strong>Poori <em>duniya</em> 🌍</strong>
    </Shot>
    <Shot t={t} at={c.day + .05} until={c.hack - .05} className="oc-count">
      <small>12 NOV → 13 NOV</small><strong><em>~1</em> din</strong>
    </Shot>

    {/* 2 · the gate */}
    <Shot t={t} at={c.hack + .05} until={c.look - .05}>
      <strong>Hack <em>nahi</em> tha</strong>
    </Shot>
    <ProofCard t={t} at={c.hack + .3} until={c.date} src={PROOF + "nohack.png"} credit={PIR} mark={[3, 9, 70, 91]} y={1230} />
    <Shot t={t} at={c.look + .05} until={c.requests - .05}>
      <small>12 NOVEMBER 2026</small><strong>Hua <em>kya</em> tha?</strong>
    </Shot>
    <Shot t={t} at={c.requests + .05} until={c.maint - .05} className="oc-flow">
      <small>OUTLOOK → GATEWAY SERVERS</small><strong>Building ka <em>main gate</em> 🚪</strong>
    </Shot>
    <Shot t={t} at={c.maint + .05} until={c.night - .05} className="oc-count">
      <small>ROUTINE MAINTENANCE</small><strong><em>14%</em> off</strong>
    </Shot>
    <ProofCard t={t} at={c.off + .3} until={c.night} src={PROOF + "capacity.png"} credit={PIR} mark={[3, 9, 32, 91]} y={1230} />

    {/* 3 · the trigger */}
    <Dateline t={t} at={c.night} until={c.morning - .05} text="PICHHLI RAAT · TEAMS FAILOVER" />
    <Shot t={t} at={c.teams + .05} until={c.morning - .05} className="oc-flow">
      <small>ROUTING ISSUE · US EAST</small><strong>Teams traffic <em>→</em> yahi gate</strong>
      <span className="motion-pill oc-pill" style={pop(t, c.normal + .1)}>FAILOVER · NORMAL ✓</span>
    </Shot>
    <ProofCard t={t} at={c.teams + .3} until={c.morning} src={PROOF + "teams.png"} credit={PIR} mark={[18, 5, 97, 55]} y={1230} />
    <Dateline t={t} at={c.morning} until={c.july - .05} text="12 NOV · SUBAH · US OFFICES KHULE" />
    <Shot t={t} at={c.peak + .05} until={c.wake - .05}>
      <strong>Traffic <em>peak</em> 📈</strong>
    </Shot>
    <Shot t={t} at={c.wake + .05} until={c.july - .05}>
      <small>JULY SE CHUPA</small><strong>Bug <em>jaag</em> gaya 🐞</strong>
    </Shot>

    {/* 4 · the bug */}
    <Dateline t={t} at={c.july} until={c.load - .05} text="JULY 2026 · GATEWAY UPDATE" />
    <Shot t={t} at={c.hidden + .05} until={c.fight - .05}>
      <small>LOAD BADHA TOH</small><strong>Chhupi <em>problem</em></strong>
    </Shot>
    <Shot t={t} at={c.fight + .05} until={c.cpu - .05}>
      <strong>1 lock, <em>sab ladte</em> 🔒</strong>
    </Shot>
    <Shot t={t} at={c.cpu + .05} until={c.why - .05} className="oc-count">
      <small>CPU + MEMORY</small><strong><em>100%</em></strong>
    </Shot>
    <Shot t={t} at={c.why + .05} until={c.old - .05}>
      <strong>Test mein <em>kyun nahi</em>?</strong>
    </Shot>
    <Shot t={t} at={c.old + .05} until={c.newer - .05} className="oc-flow">
      <small>LOAD TEST</small><strong>Purani machines <em>✓</em></strong>
    </Shot>
    <Shot t={t} at={c.newer + .05} until={c.asli - .05} className="oc-flow">
      <small>PRODUCTION</small><strong>Nayi, <em>zyada cores</em> 💥</strong>
    </Shot>
    <ProofCard t={t} at={c.newer + .4} until={c.asli} src={PROOF + "newer.png"} credit={PIR} mark={[18, 9, 72, 91]} y={1230} />

    {/* 5 · cascade */}
    <Shot t={t} at={c.asli + .05} until={c.stop - .05} className="oc-big ol-cascade">
      <Letters text="ASLI KHEL" t={t} at={c.asli + .1} gap={.04} />
    </Shot>
    <Shot t={t} at={c.stop + .05} until={c.split - .05}>
      <strong>Kuch servers <em>ruke</em></strong>
    </Shot>
    <Shot t={t} at={c.split + .05} until={c.more - .05} className="oc-flow">
      <small>LOAD BALANCER</small><strong>Traffic <em>baaki servers</em> mein</strong>
    </Shot>
    <Shot t={t} at={c.more + .05} until={c.region - .05}>
      <small>WAHI TRAFFIC</small><strong>Kam servers, <em>zyada load</em></strong>
    </Shot>
    <ProofCard t={t} at={c.more + .2} until={c.region} src={PROOF + "cascade.png"} credit={PIR} mark={[3, 9, 97, 91]} y={1230} />
    <Shot t={t} at={c.region + .05} until={c.same - .05}>
      <small>REGION BHAR GAYA</small><strong>Doosre <em>regions</em> mein</strong>
    </Shot>
    <Shot t={t} at={c.same + .05} until={c.world2 - .05}>
      <strong>Wahan bhi <em>wahi bug</em></strong>
    </Shot>
    <Shot t={t} at={c.world2 + .05} until={c.name - .05} className="oc-count">
      <small>~2 GHANTE MEIN</small><strong><em>80%+</em> down</strong>
    </Shot>

    {/* 6 · failed attempts */}
    <Shot t={t} at={c.name + .05} until={c.restart - .05} className="oc-big ol-cascade">
      <Letters text="CASCADING FAILURE" t={t} at={c.name + .1} gap={.03} />
    </Shot>
    <Shot t={t} at={c.restart + .05} until={c.on - .05}>
      <strong>Restart <em>🔄</em></strong>
    </Shot>
    <Shot t={t} at={c.on + .05} until={c.flood - .05}>
      <strong>On <em>→</em> phir atka</strong>
    </Shot>
    <Shot t={t} at={c.flood + .05} until={c.health - .05}>
      <small>LINE MEIN RUKA TRAFFIC</small><strong>Ek saath <em>toot pada</em> 🌊</strong>
    </Shot>
    <ProofCard t={t} at={c.flood + .3} until={c.health} src={PROOF + "queue.png"} credit={PIR} mark={[3, 9, 60, 91]} y={1230} />
    <Shot t={t} at={c.health + .05} until={c.tik - .05}>
      <strong>Health checks <em>✓</em></strong><strong>Capacity <em>+</em></strong>
    </Shot>
    <Shot t={t} at={c.tik + .05} until={c.rollback - .05}>
      <strong>Recovery <em>tik nahi</em> rahi</strong>
    </Shot>
    <Shot t={t} at={c.rollback + .05} until={c.found - .05}>
      <strong>Rollback <em>✗</em></strong>
      <span className="motion-pill oc-pill" style={pop(t, c.rollback + .5)}>UPDATE 4 MAHINE PURANA</span>
    </Shot>

    {/* 7 · the fix */}
    <Dateline t={t} at={c.found} until={c.five - .05} text="13 NOV · GHANTON KI DEBUGGING" />
    <Shot t={t} at={c.found + .05} until={c.revert - .05} className="oc-flow">
      <small>MIL GAYA</small><strong>Connection process <em>jam</em></strong>
    </Shot>
    <Shot t={t} at={c.revert + .05} until={c.five - .05}>
      <small>FIX</small><strong>July change <em>wapas</em> ⟲</strong>
    </Shot>
    <ProofCard t={t} at={c.revert + .4} until={c.five} src={PROOF + "revert.png"} credit={PIR} mark={[4, 5, 96, 95]} y={1230} />
    <Shot t={t} at={c.five + .05} until={c.groups - .05} className="oc-count">
      <small>HAR SERVER PE</small><strong><em>5</em> steps</strong>
    </Shot>
    <ProofCard t={t} at={c.s1 + .2} until={c.groups} src={PROOF + "fivesteps.png"} credit={PIR} mark={[3, 2, 97, 98]} y={1180} />
    <Shot t={t} at={c.groups + .05} until={c.offices - .05}>
      <strong>Bade <em>groups</em> mein</strong>
    </Shot>
    <Dateline t={t} at={c.offices} until={c.plan - .05} text="ASIA PACIFIC → EUROPE → AMERICA" />
    <Shot t={t} at={c.offices + .05} until={c.plan - .05}>
      <small>PEHLE WAHAN</small><strong>Jahan office <em>khule</em> 🌅</strong>
    </Shot>

    {/* 8 · next steps + CTA */}
    <Shot t={t} at={c.plan + .05} until={c.cta - .05} className="ol-three">
      <small>MICROSOFT KA PLAN</small>
      {[["① Traffic dheere badhao", c.ramp], ["② Failover sirf us region ka", c.local], ["③ Testing nayi machines pe", c.testing]].map(([text, at]) =>
        <div key={text as string} className="ws-rule" style={pop(t, (at as number) + .1)}><span>{text}</span></div>)}
    </Shot>
    <ProofCard t={t} at={c.ramp + .3} until={c.local} src={PROOF + "ramp.png"} credit={PIR} mark={[6, 5, 94, 95]} y={1210} />

    <EndCard t={t} at={ends} follow={c.follow} kicker="OUTLOOK OUTAGE · FULL STORY" question={<>Outlook <em>chala tha?</em></>} ask="💬 Comment karo" footer="FOLLOW KARO" />

    {(set === 0 || set === 2) && t < ends && <div className="ds-note oc-note">ILLUSTRATIVE RECREATION · GENERIC MAIL APP</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
