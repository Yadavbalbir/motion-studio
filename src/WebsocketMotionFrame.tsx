import { useLayoutEffect, useMemo, useRef } from "react";
import { Letters, Shot, pop } from "./motion/Kinetic";
import { HEIGHT, WIDTH, clamp, out, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createWebsocketScene } from "./WebsocketMotionScene";
import { websocketCues } from "./websocketMotionModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./websocketMotion.css";
import { INSTAGRAM_HANDLE, VerifiedBadge } from "./motion/Verified";

const DAY = 4;
const AVATAR = "/brand/avatar.png";
const ease = (t: number, at: number, length: number) => out(clamp((t - at) / length));

/** Full-screen series card (same design as Day 1): bands wipe in, the day number rises, N of 100 dots fill, then it lifts away. */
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
    <small style={rise(.2)}>AAPKE PHONE MEIN?</small>
    <strong style={rise(.3)}>Aur kaunsa app <em>live?</em></strong>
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

export function WebsocketMotionFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => websocketCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createWebsocketScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames));
  const dark = t > c.twist - .1 && t < c.buy - .2;
  const grain = Math.floor(frame * 7.31) % 97;
  const snapShake = t > c.snap && t < c.snap + .4 ? Math.sin(t * 70) * 14 * (1 - (t - c.snap) / .4) : 0;
  const illustrative = t > c.pov + .2 && t < c.rule;

  return <article id="reel-frame" className={`reel motion-reel ds-motion ws-motion ${dark ? "motion-dark" : ""}`}>
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic: an investor opens a demo trading app; polling requests, a WebSocket line to a price server, a metro tunnel reconnect, and an order sent over HTTP." />
    <div className="motion-vignette" />

    <Shot t={t} at={-.4} until={c.tag - .05} className="ws-hook">
      <span className="motion-pill ws-ink">PWL · LISTING DAY</span>
      <strong>Refresh <em>nahi</em> kiya?</strong>
    </Shot>

    <Shot t={t} at={c.pov + .05} until={c.watch - .05}>
      <small>POV</small><strong>Aap <em>investor</em> ho</strong>
    </Shot>
    <Shot t={t} at={c.watch + .05} until={c.poll - .05} className="ws-listing">
      <strong>PWL <em>₹145</em></strong>
      <span className="motion-pill" style={pop(t, c.watch + .45)}>LISTING · 18 NOV 2025 · +33% vs ₹109</span>
    </Shot>

    <Shot t={t} at={c.poll + .05} until={c.flood - .05}>
      <small>OPTION 1 · POLLING</small><strong>Har second <em>poochna</em></strong>
    </Shot>
    <Shot t={t} at={c.flood + .05} until={c.miss - .05}>
      <strong>Lakhon <em>requests</em></strong>
      <span className="motion-pill ds-red-pill" style={pop(t, c.flood + .4)}>HAR SECOND</span>
    </Shot>
    <Shot t={t} at={c.miss + .05} until={c.ws - .05} className="ds-crash">
      <span className="ds-stamp ds-red">MISSED</span>
      <small style={pop(t, c.miss + .6)}>DO REQUESTS KE BEECH KA MOVE</small>
    </Shot>

    <Shot t={t} at={c.ws + .05} until={c.upgrade - .05} className="ws-big">
      <small>OPTION 2</small>
      <Letters text="WebSocket" t={t} at={c.ws + .1} gap={.04} />
    </Shot>
    <Shot t={t} at={c.upgrade + .05} until={c.open - .05}>
      <strong>Upgrade <i className="ds-arrow">→</i> <em>101</em></strong>
      <small style={pop(t, c.accept + .2)}>HTTP HANDSHAKE · SIRF EK BAAR</small>
    </Shot>
    <Shot t={t} at={c.open + .05} until={c.push - .05}>
      <strong>Ek line, <em>hamesha</em> khuli</strong>
    </Shot>

    <Shot t={t} at={c.push + .05} until={c.bytes - .05}>
      <small>SERVER → PHONE</small><strong>Server <em>khud</em> bhejta</strong>
    </Shot>
    <Shot t={t} at={c.bytes + .05} until={c.scale - .05}>
      <strong>LTP packet = <em>8 bytes</em></strong>
      <small style={pop(t, c.bytes + .5)}>KITE CONNECT · STREAMING DOCS</small>
    </Shot>
    <Shot t={t} at={c.scale + .05} until={c.twist - .05}>
      <small>ZERODHA TECH BLOG · 2020</small>
      <strong>Lakhs of <em>connections</em></strong>
      <span className="motion-pill" style={pop(t, c.scale + .6)}>1 TICKER PROGRAM</span>
    </Shot>

    <Shot t={t} at={c.twist + .05} until={c.snap - .05}>
      <small>TWIST</small><strong>Metro. <em>No network.</em></strong>
    </Shot>
    <Shot t={t} at={c.snap + .02} until={c.retry - .05} className="ds-crash">
      <span className="ds-stamp ds-red" style={{ transform: `translateX(${snapShake}px) rotate(-4deg)` }}>LINE TOOT GAYI</span>
    </Shot>
    <Shot t={t} at={c.retry + .05} until={c.buy - .05} className="ws-retry">
      <strong>Reconnect · <em>resubscribe</em></strong>
      <div className="ws-chips">{["1s", "2s", "4s"].map((s, i) =>
        <span key={s} className="ws-chip" style={pop(t, c.retry + .3 + [0, .6, 1.5][i])}>{s}</span>)}</div>
    </Shot>

    <Shot t={t} at={c.buy + .05} until={c.http - .05}>
      <strong>BUY <em>dabaya</em></strong>
    </Shot>
    <Shot t={t} at={c.http + .05} until={c.update - .05}>
      <small>ORDER</small><strong>= normal <em>HTTP</em></strong>
      <span className="motion-pill ds-orange" style={pop(t, c.http + .4)}>POST /orders</span>
    </Shot>
    <Shot t={t} at={c.update + .05} until={c.rule - .05}>
      <small>ORDER UPDATE</small><strong>= <em>WebSocket</em></strong>
      <span className="motion-pill" style={pop(t, c.update + .7)}>✓ COMPLETE</span>
    </Shot>

    <Shot t={t} at={c.rule + .05} until={c.cta - .05} className="ws-rules">
      <small>RULE</small>
      {[["Dono taraf live", "WebSocket", c.rule + .2], ["Sirf server se", "SSE", c.sse + .1], ["Ek baar ka kaam", "HTTP", c.once + .1]].map(([left, right, at]) =>
        <div key={right as string} className="ws-rule" style={pop(t, at as number)}><span>{left}</span><i>→</i><b>{right}</b></div>)}
    </Shot>

    <SeriesCard t={t} at={c.tag} until={c.pov} />
    <ProfileCard t={t} at={c.cta} follow={c.follow} />
    {illustrative && <div className="ds-note">ILLUSTRATIVE APP & PRICE TICKS · NOT INVESTMENT ADVICE</div>}
    <div className={`motion-caption ${caption ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
