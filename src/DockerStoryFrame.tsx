import { useLayoutEffect, useMemo, useRef } from "react";
import { Letters, Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { Count, Dateline, EndCard, ProofCard, SeriesCard, silentSegment } from "./motion/Story";
import { HEIGHT, WIDTH, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createDockerScene } from "./DockerStoryScene";
import { dockerCues, dockerSet } from "./dockerStoryModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";

const DAY = 6;
const PROOF = "/proof/docker/";

export function DockerStoryFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => dockerCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createDockerScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const grain = Math.floor(frame * 7.31) % 97;
  const cuts = [c.truck, c.port, c.idea, c.soft, c.march, c.pack, c.vm, c.rename, c.next];
  const flash = cuts.reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const dim = [[c.cost + .3, c.soft - .1], [c.title + .3, c.open - .1], [c.rename + .3, c.whale - .1]].some(([a, b]) => t > a && t < b);
  const set = dockerSet(c, t);
  const day = set === 0 || set === 1 || set === 6;
  const ends = c.next + .4;

  return <article id="reel-frame" className={`reel motion-reel ds-motion oc-motion ${day ? "ol-day" : "motion-dark"}`}>
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic: an app that works on a laptop crashes on a server; a 1937 dock where workers load odd-shaped cargo by hand; a 1956 crane loading standard containers onto the Ideal X; the same code failing on a different machine; a 2013 lightning talk; code packed into an image that runs the same on laptop and server; virtual machines vs containers sharing one kernel; a whale carrying containers." />
    <div className="motion-vignette" />
    <div className="oc-dim" style={{ opacity: dim ? .35 : 0 }} />

    {/* 1 · hook */}
    <NewsHook t={t} at={-.4} until={c.line - .05} title="Mere Machine Pe Chala" emoji="😩" y={220}
      proof={{ stat: "1937", label: "solution", credit: "truck driver" }} />
    <Shot t={t} at={c.line + .05} until={c.truck - .05} className="oc-flow">
      <small>HAR DEVELOPER KI LINE</small><strong>"Mere machine pe <em>chala</em>"</strong>
    </Shot>
    <Shot t={t} at={c.truck + .05} until={c.tag - .05}>
      <small>ISKA SOLUTION?</small><strong>Ek <em>truck driver</em> 🚚</strong>
    </Shot>
    <SeriesCard t={t} at={c.tag} until={c.port - .05} day={DAY} platform="youtube" />

    {/* 3 · 1937 dock */}
    <Dateline t={t} at={c.port} until={c.idea - .05} text="1937 · NEW JERSEY PORT" />
    <Shot t={t} at={c.wait + .05} until={c.workers - .05} className="oc-count">
      <small>COTTON KE BALES</small><strong><em>Ghanton</em> wait</strong>
    </Shot>
    <Shot t={t} at={c.workers + .05} until={c.shapes - .05} className="oc-flow">
      <strong>Ek ek <em>bale</em>, haath se</strong>
    </Shot>
    <Shot t={t} at={c.shapes + .05} until={c.idea - .05} className="oc-flow">
      <strong>Har saaman <em>alag shape</em></strong>
    </Shot>

    {/* 4 · 1956 the box */}
    <Shot t={t} at={c.idea + .05} until={c.april - .05} className="oc-flow">
      <small>IDEA</small><strong>Poora <em>dabba</em> hi ship pe</strong>
    </Shot>
    <Dateline t={t} at={c.april} until={c.soft - .05} text="26 APRIL 1956 · IDEAL X · NEWARK" />
    <Shot t={t} at={c.fifty + .05} until={c.cost - .05} className="oc-count">
      <small>CONTAINERS ABOARD</small><strong><em><Count t={t} at={c.fifty} to={58} length={Math.max(.8, c.cost - c.fifty - .3)} /></em></strong>
    </Shot>
    <Shot t={t} at={c.cost + .05} until={c.soft - .05} className="oc-flow">
      <small>LOADING COST · PER TON</small><strong>$5.83 <em>→ &lt; 16¢</em></strong>
    </Shot>
    <ProofCard t={t} at={c.cost + .4} until={c.soft} src={PROOF + "idealx-cost.png"} credit="The Geography of Transport Systems · Ideal-X, 1956" mark={[0, 38, 100, 98]} y={1180} />

    {/* 5 · software */}
    <Shot t={t} at={c.soft + .05} until={c.lib - .05} className="oc-flow">
      <small>AB SOFTWARE DEKHO</small><strong>Python <em>3.12</em> vs <em>3.8</em></strong>
    </Shot>
    <Shot t={t} at={c.lib + .05} until={c.same - .05} className="oc-flow">
      <strong>Library alag, <em>settings</em> alag</strong>
    </Shot>
    <Shot t={t} at={c.same + .05} until={c.need - .05} className="oc-flow">
      <small>CODE WAHI</small><strong>Par shape <em>har jagah alag</em></strong>
    </Shot>
    <Shot t={t} at={c.need + .05} until={c.march - .05} className="oc-flow">
      <small>SOFTWARE KO BHI</small><strong>Ek <em>standard dabba</em> 📦</strong>
    </Shot>

    {/* 6 · 2013 */}
    <Dateline t={t} at={c.march} until={c.pack - .05} text="MARCH 2013 · PYCON US" />
    <Shot t={t} at={c.talk + .05} until={c.title - .05}>
      <small>dotCLOUD · SOLOMON HYKES</small><strong><em>5 minute</em> ka talk</strong>
    </Shot>
    <ProofCard t={t} at={c.title + .3} until={c.open} src={PROOF + "talk.png"} credit="PyVideo · PyCon US 2013" mark={[0, 0, 100, 48]} y={1080} />
    <Shot t={t} at={c.open + .05} until={c.name - .05}>
      <small>KUCH HI DINON MEIN</small><strong>Open <em>source</em></strong>
    </Shot>
    <Shot t={t} at={c.name + .05} until={c.pack - .05} className="oc-big">
      <Letters text="DOCKER" t={t} at={c.name + .1} gap={.05} />
    </Shot>

    {/* 7 · how it works */}
    <Shot t={t} at={c.pack + .05} until={c.run - .05} className="oc-flow">
      <small>CODE + LIBRARIES + SETTINGS</small><strong>Sab ek <em>image</em> mein</strong>
    </Shot>
    <Shot t={t} at={c.run + .05} until={c.vm - .05} className="oc-flow">
      <small>IMAGE → CONTAINER</small><strong>Laptop = <em>Server</em> ✓</strong>
    </Shot>
    <Shot t={t} at={c.vm + .05} until={c.kernel - .05}>
      <small>VIRTUAL MACHINE</small><strong>Poora <em>OS</em> har baar</strong>
    </Shot>
    <Shot t={t} at={c.kernel + .05} until={c.rename - .05}>
      <small>CONTAINER</small><strong><em>1 kernel</em>, share</strong>
      <span className="motion-pill oc-pill" style={pop(t, c.fast + .1)}>HALKA · SECONDS MEIN</span>
    </Shot>

    {/* 8 · payoff + CTA */}
    <Dateline t={t} at={c.rename} until={c.next - .05} text="29 OCT 2013 · dotCLOUD → DOCKER" />
    <ProofCard t={t} at={c.rename + .3} until={c.whale} src={PROOF + "rename.png"} credit="Docker press release · Oct 2013" mark={[0, 10, 100, 92]} y={1200} />
    <Shot t={t} at={c.whale + .05} until={c.next - .05} className="oc-flow">
      <small>ISLIYE LOGO MEIN</small><strong><em>Whale</em> + containers 🐳</strong>
    </Shot>

    <EndCard t={t} at={ends} follow={c.follow} kicker="DAY 7 KAL" question={<><em>docker run</em> ke andar?</>} ask="🔔 Subscribe karo" footer={`DAY ${DAY + 1} KAL`} platform="youtube" />

    {(set === 0 || set === 1) && t < ends && <div className="ds-note oc-note">ILLUSTRATIVE RECREATION</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
