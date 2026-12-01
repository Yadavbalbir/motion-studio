import { useLayoutEffect, useMemo, useRef } from "react";
import { Letters, Shot, pop } from "./motion/Kinetic";
import { HEIGHT, WIDTH, clamp, out, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createDistributedScene } from "./DistributedMotionScene";
import { distributedCues } from "./distributedMotionModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import { INSTAGRAM_HANDLE, VerifiedBadge } from "./motion/Verified";

const RECORD = 31814;
const DAY = 1;
const AVATAR = "/brand/avatar.png";
const ease = (t: number, at: number, length: number) => out(clamp((t - at) / length));

/** Full-screen series card: three bands wipe in, the day number rises, 1 of 100 dots fills, then it lifts away. */
function SeriesCard({ t, at, until }: { t: number; at: number; until: number }) {
  if (t < at - .05 || t > until + .05) return null;
  const leave = clamp((t - (until - .35)) / .35);
  const band = (i: number) => ({ transform: `translateX(${(1 - ease(t, at + i * .08, .38)) * 100}%)` });
  const rise = (delay: number) => ({ opacity: ease(t, at + delay, .3), transform: `translateY(${(1 - ease(t, at + delay, .45)) * 60}px)` });
  return <div className="ds-series" style={{ transform: `translateY(${-leave * leave * 100}%)` }}>
    <i className="ds-band ds-band-amber" style={band(0)} />
    <i className="ds-band ds-band-teal" style={band(1)} />
    <i className="ds-band ds-band-ink" style={band(2)} />
    <div className="ds-series-body">
      <small style={rise(.3)}>DECODING SYSTEM DESIGN</small>
      <div className="ds-day" style={rise(.38)}><span>DAY</span><b>{DAY}</b><em>/ 100</em></div>
      <div className="ds-dots">{Array.from({ length: 100 }, (_, i) =>
        <i key={i} className={i < DAY ? "ds-dot-on" : ""} style={{ opacity: ease(t, at + .5 + (i < DAY ? i * .09 : .55 + i * .004), .2) }} />)}</div>
      <p style={rise(.75)}>INSTAGRAM · @{INSTAGRAM_HANDLE}<VerifiedBadge /></p>
    </div>
  </div>;
}

/** Closing card in the shape of the creator's profile: the question, both platform handles and a Follow button. */
function ProfileCard({ t, at, follow }: { t: number; at: number; follow: number }) {
  const shown = t >= at - .05;
  const rise = (delay: number) => ({ opacity: ease(t, at + delay, .3), transform: `translateY(${(1 - ease(t, at + delay, .45)) * 50}px)` });
  const press = t > follow + .15 && t < follow + .45 ? .94 : 1;
  const glow = clamp((t - follow) / .3);
  return <div className="ds-profile" data-settled={t > at + 1 || undefined}
    style={shown ? { transform: `translateY(${(1 - ease(t, at, .45)) * 100}%)` } : { visibility: "hidden" }}>
    <small style={rise(.2)}>AAP HOTE TO?</small>
    <strong style={rise(.3)}>Roko <em>ya</em> chalne do?</strong>
    <span className="ds-comment" style={rise(.45)}>💬 Comment karo</span>
    <div className="ds-profile-row" style={rise(.6)}>
      <img src={AVATAR} alt={`${INSTAGRAM_HANDLE} profile picture`} />
      <div>
        <b>{INSTAGRAM_HANDLE}<VerifiedBadge /></b>
        <span>Balbir Yadav | System Design &amp; AI</span>
        <p>Software Engineering, Simplified.</p>
      </div>
    </div>
    <div className="ds-handles" style={rise(.68)}>
      <span><small>INSTAGRAM</small>@{INSTAGRAM_HANDLE}<VerifiedBadge /></span>
    </div>
    <div className="ds-follow" style={{ ...rise(.75), transform: `scale(${press})`, boxShadow: `0 0 0 ${glow * 14}px #247b6926` }}>Follow</div>
    <small className="ds-next" style={rise(.9)}>DAY {DAY + 1} NEXT</small>
  </div>;
}
const fmt = (n: number) => n.toLocaleString("en-IN");

/** Silent storyboards have no aligned cues: show one caption segment at a time, timed by its share of the text. */
function silentSegment(segments: { caption: string }[], progress: number): string {
  const total = segments.reduce((sum, part) => sum + part.caption.length, 0);
  let edge = 0;
  for (const part of segments) {
    edge += part.caption.length / total;
    if (progress < edge) return part.caption;
  }
  return segments.at(-1)!.caption;
}

export function DistributedMotionFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => distributedCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createDistributedScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames));
  const dark = t > c.boss - .1 && t < c.rule;
  const grain = Math.floor(frame * 7.31) % 97;
  const count = Math.round(9000 + (RECORD - 9000) * out(clamp((t - c.hook - .1) / 1.1)));
  const crashShake = t > c.crash && t < c.crash + .4 ? Math.sin(t * 70) * 14 * (1 - (t - c.crash) / .4) : 0;
  const allowing = t > c.allow;
  const illustrative = t > c.pov + .2 && t < c.pov + 3.6;

  return <article id="reel-frame" className={`reel motion-reel ds-motion ${dark ? "motion-dark" : ""}`}>
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic of an illustrative rail-ticket booking system: servers, a load balancer, database replicas and shards, a passing train and a contested seat." />
    <div className="motion-vignette" />

    <Shot t={t} at={-.4} until={c.tag - .05} className="ds-hook">
      <small>EK MINUTE MEIN</small>
      <strong className="ds-count">{fmt(count)}</strong>
      <span className="motion-pill ds-orange" style={pop(t, c.record + .1)}>TICKETS · IRCTC RECORD · 22 MAY 2025</span>
    </Shot>

    <Shot t={t} at={c.pov + .05} until={c.rush - .05}>
      <small>POV</small><strong>Aap <em>engineer</em> ho</strong>
    </Shot>
    <Shot t={t} at={c.rush + .05} until={c.crash - .05}>
      <strong className="ds-clock">10:00 AM</strong>
      <span className="motion-pill ds-orange" style={pop(t, c.rush + .4)}>TATKAL OPEN</span>
    </Shot>
    <Shot t={t} at={c.crash + .02} until={c.lb - .05} className="ds-crash">
      <span className="ds-stamp ds-red" style={{ transform: `translateX(${crashShake}px) rotate(-4deg)` }}>SERVER DOWN</span>
      <small style={pop(t, c.crash + .5)}>10:01 · EK HI MACHINE THI</small>
    </Shot>

    <Shot t={t} at={c.lb + .05} until={c.up - .05}>
      <small>FIX 1 · SCALE OUT</small><strong>Load <em>balancer</em></strong>
    </Shot>
    <Shot t={t} at={c.up + .05} until={c.pressure - .05}>
      <span className="motion-pill ds-big-pill">✓ SITE UP</span>
      <small style={pop(t, c.up + .4)}>TRAFFIC ÷ 5 SERVERS</small>
    </Shot>
    <Shot t={t} at={c.pressure + .05} until={c.replicas - .05}>
      <strong>Database</strong>
      <span className="motion-pill ds-red-pill" style={pop(t, c.pressure + .4)}>⚠ FULL PRESSURE</span>
    </Shot>

    <Shot t={t} at={c.replicas + .05} until={c.failover - .05}>
      <small>FIX 2 · DATA KI COPIES</small><strong><em>Replicas</em></strong>
    </Shot>
    <Shot t={t} at={c.failover + .05} until={c.tooBig - .05}>
      <strong>1 down <i className="ds-arrow">→</i> 1 <em>ready</em></strong>
    </Shot>
    <Shot t={t} at={c.tooBig + .05} until={c.shard - .05}>
      <strong>Data <i className="ds-arrow">&gt;</i> 1 machine</strong>
    </Shot>

    <Shot t={t} at={c.shard + .05} until={c.split - .05}>
      <small>FIX 3 · DATA KE PARTS</small><strong><em>Sharding</em></strong>
    </Shot>
    <Shot t={t} at={c.split + .05} until={c.congrats - .05}>
      <small>TRAINS KE HISAAB SE</small>
      <div className="ds-chips">
        {["12xxx", "13xxx", "14xxx"].map((label, i) => <span key={label} className={`ds-chip ds-chip-${i}`} style={pop(t, c.split + .3 + i * .22)}>{label}</span>)}
      </div>
    </Shot>
    <Shot t={t} at={c.congrats + .05} until={c.boss - .1} className="ds-congrats">
      <small>CONGRATS</small><strong>Distributed <em>system</em></strong>
      <span className="motion-pill" style={pop(t, c.congrats + .6)}>✓ MANY MACHINES, ONE APP</span>
    </Shot>

    <Shot t={t} at={c.boss + .05} until={c.lost - .05} className="ds-boss">
      <small>FINAL BOSS</small>
      <Letters text="NETWORK" t={t} at={c.boss + .1} gap={.05} />
    </Shot>
    <Shot t={t} at={c.lost + .05} until={c.partition - .05} className="ds-lost">
      <strong>{["Slow?", "Down?", "Lost?"].map((word, i) => <span key={word} style={pop(t, c.lost + .7 + i * .35)}>{i === 2 ? <em>{word}</em> : word}</span>)}</strong>
    </Shot>

    <Shot t={t} at={c.partition + .05} until={c.choice - .05}>
      <strong>1 seat · <em>2 log</em></strong>
    </Shot>
    <Shot t={t} at={c.choice + .05} until={c.cap - .05} className="ds-choice">
      <span className={`ds-tag ds-teal ${allowing ? "ds-dim" : ""}`} style={pop(t, c.choice + .1)}>ROKO</span>
      <em style={pop(t, c.choice + .5)}>ya</em>
      <span className={`ds-tag ds-orange ${allowing ? "" : "ds-dim"}`} style={pop(t, c.allow)}>CHALNE DO</span>
    </Shot>
    <Shot t={t} at={c.cap + .05} until={c.rule - .05} className="ds-cap">
      <Letters text="CAP" t={t} at={c.cap + .05} gap={.07} />
      <p style={pop(t, c.cap + .6)}>Consistency <i>vs</i> Availability</p>
    </Shot>

    <Shot t={t} at={c.rule + .05} until={c.loop - .05} className="ds-rule">
      <small>RULE</small><strong>1 machine kaafi?<br /><em>Distribute mat karo.</em></strong>
    </Shot>
    <Shot t={t} at={c.loop + .05} until={c.cta - .05}>
      <strong className="ds-count">{fmt(RECORD)}</strong>
      <small style={pop(t, c.loop + .5)}>TICKETS / MINUTE · AB AAP JAANTE HO</small>
    </Shot>


    <SeriesCard t={t} at={c.tag} until={c.pov} />
    <ProfileCard t={t} at={c.cta} follow={c.follow} />
    {illustrative && <div className="ds-note">ILLUSTRATIVE SYSTEM · NOT IRCTC'S ACTUAL DESIGN</div>}
    <div className={`motion-caption ${caption ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
