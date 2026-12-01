import { useLayoutEffect, useMemo, useRef } from "react";
import { Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { ProfileCard, type Creator } from "./motion/ProfileCard";
import { HEIGHT, WIDTH, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createCloudScene } from "./CloudMotionScene";
import { cloudCues } from "./cloudMotionModel";
import "./motion/motion.css";
import "./cloudMotion.css";
import { INSTAGRAM_HANDLE } from "./motion/Verified";

const CREATOR: Creator = { handle: INSTAGRAM_HANDLE, verified: true, name: "Balbir Yadav | System Design & AI", bio: "Software Engineering, Simplified.", avatar: "/brand/avatar.png" };

function silentSegment(segments: { caption: string }[], progress: number): string {
  const total = segments.reduce((sum, part) => sum + part.caption.length, 0);
  let edge = 0;
  for (const part of segments) { edge += part.caption.length / total; if (progress < edge) return part.caption; }
  return segments.at(-1)!.caption;
}

export function CloudMotionFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => cloudCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createCloudScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames));
  const grain = Math.floor(frame * 7.31) % 97;

  return <article id="reel-frame" className="reel motion-reel cloud-motion">
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic: an AI chip blocked at a border gate, installed in an overseas data center and used remotely over a cable, then a license gate and a KYC scanner." />
    <div className="motion-vignette" />

    <NewsHook t={t} at={-.4} until={c.reveal - .05} title="Nvidia CEO Out" emoji="🤯"
      proof={{ stat: "12 Nov", label: "CEO resigns", credit: "Nvidia SEC filing" }} />
    <NewsHook t={t} at={c.reveal} until={c.cab - .05} title="GPU Loophole" emoji="🤯"
      proof={{ stat: "16 Nov", label: "new US rule", credit: "NPR · Forbes" }} />

    <Shot t={t} at={c.cab + .05} until={c.chipsToo - .05}><small>KHAREED NAHI SAKTE?</small><strong>Car nahi, <em>ride.</em></strong></Shot>
    <Shot t={t} at={c.chipsToo + .05} until={c.ban - .05}><strong>Chip nahi, <em>rent.</em></strong></Shot>
    <Shot t={t} at={c.ban + .05} until={c.noShip - .05}><small>OCTOBER 2022 SE</small><strong>US <em>license</em></strong></Shot>
    <Shot t={t} at={c.noShip + .05} until={c.why - .05}><strong>Chip <i className="cm-x">✕</i> China</strong></Shot>
    <Shot t={t} at={c.why + .05} until={c.dc - .05}><strong>Zaroorat hi <em>kya?</em></strong></Shot>
    <Shot t={t} at={c.dc + .05} until={c.remote - .05}><small>REPORTS KE MUTAABIK</small><strong>Chip: <em>SG / MY</em></strong></Shot>
    <Shot t={t} at={c.remote + .05} until={c.cloud - .05}><strong>Access: <em>remote</em></strong></Shot>
    <Shot t={t} at={c.cloud + .05} until={c.login - .05}><small>CLOUD COMPUTING</small><strong>Rent <em>GPU-hours</em></strong></Shot>
    <Shot t={t} at={c.login + .05} until={c.still - .05} className="cm-steps">
      {["LOGIN", "JOB →", "← RESULT"].map((word, i) => <span key={word} className="motion-pill" style={pop(t, c.login + .2 + i * .35)}>{word}</span>)}
    </Shot>
    <Shot t={t} at={c.still + .05} until={c.location - .05}><strong>Chip hila? <em>0 inch.</em></strong></Shot>
    <Shot t={t} at={c.location + .05} until={c.who - .05}><small>EXPORT RULES DEKHTE THE</small><strong><em>Location</em></strong></Shot>
    <Shot t={t} at={c.who + .05} until={c.rule - .05}><small>CLOUD KA SAWAAL</small><strong>User <em>kaun?</em></strong></Shot>
    <Shot t={t} at={c.rule + .05} until={c.license - .05}><small>16 NOV 2026</small><strong>Naya <em>US rule</em></strong></Shot>
    <Shot t={t} at={c.license + .05} until={c.hard - .05}><small>EXTRA LICENSE</small><strong className="cm-countries">SG · MY · TH · ID · BR</strong></Shot>
    <Shot t={t} at={c.hard + .05} until={c.kyc - .05} className="cm-steps">
      {["SHELL CO", "FAKE ID", "VPN"].map((word, i) => <span key={word} className="motion-pill cm-red" style={pop(t, c.hard + .5 + i * .3)}>{word}</span>)}
    </Shot>
    <Shot t={t} at={c.kyc + .05} until={c.ask - .05}><small>ASLI FIX</small><strong>Know Your <em>Customer</em></strong></Shot>

    <ProfileCard t={t} at={c.ask} follow={c.follow} creator={CREATOR} kicker="AAP KYA SOCHTE HO?"
      question={<>Cloud ko <em>control</em><br />kar sakte hain?</>} ask="💬 Haan ya na, comment karo" footer="SOFTWARE ENGINEERING, SIMPLIFIED" />

    <div className={`motion-caption motion-caption-bold ${caption ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
