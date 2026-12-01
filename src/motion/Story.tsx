import type { ReactNode } from "react";
import { back } from "./Kinetic";
import { clamp, inOut, out } from "./core";
import { INSTAGRAM_HANDLE, VerifiedBadge } from "./Verified";

/** Overlay pieces for story reels: real proof cards, datelines, counters, the series card and the end card. */
const ease = (t: number, at: number, length: number) => out(clamp((t - at) / length));

/**
 * A real screenshot as proof: slides in, then a red marker draws around the key words. Styles: `.oc-proof` in
 * openclawMotion.css. `x`/`width` (px) place it in 16:9 long-form, e.g. the left half beside a diagram.
 */
export function ProofCard({ t, at, until, src, credit, mark, y, tilt = -1.5, x, width }: {
  t: number; at: number; until: number; src: string; credit: string; mark: [number, number, number, number]; y: number; tilt?: number;
  x?: number; width?: number;
}) {
  if (t < at - .05 || t > until + .05) return null;
  const p = back((t - at) / .5), leave = inOut((t - until + .25) / .25);
  const draw = clamp((t - at - .45) / .4);
  const [x0, y0, x1, y1] = mark;
  return <figure className="oc-proof" data-settled={t > at + .9 && t < until - .3 || undefined} style={{
    top: `${y}px`, left: x === undefined ? undefined : `${x}px`, width: width === undefined ? undefined : `${width}px`,
    opacity: clamp((t - at) / .15) * (1 - leave),
    transform: `translateY(${(1 - p) * 80 - leave * 40}px) rotate(${tilt}deg) scale(${.92 + .08 * p})`,
  }}>
    <img src={src} alt="" />
    <i className="oc-mark" style={{ left: `${x0}%`, top: `${y0}%`, width: `${x1 - x0}%`, height: `${y1 - y0}%`, clipPath: `inset(0 ${(1 - draw) * 100}% 0 0)` }} />
    <figcaption>{credit}</figcaption>
  </figure>;
}

/** Small red dateline chip: place or date as the story moves. */
export function Dateline({ t, at, until, text }: { t: number; at: number; until: number; text: string }) {
  if (t < at - .05 || t > until + .05) return null;
  const leave = inOut((t - until + .2) / .2);
  return <div className="oc-dateline" style={{ opacity: 1 - leave, transform: `scaleX(${clamp(back((t - at) / .35))})` }}>{text}</div>;
}

export function Count({ t, at, to, length = 1.4 }: { t: number; at: number; to: number; length?: number }) {
  return <>{Math.round(to * out(clamp((t - at) / length))).toLocaleString("en-IN")}</>;
}

/** Silent storyboards: one caption segment at a time, placed by its share of the text (matches the cue fallback). */
export function silentSegment(segments: { caption: string }[], progress: number): string {
  const total = segments.reduce((sum, part) => sum + part.caption.length + 1, 0);
  let edge = 0;
  for (const part of segments) { edge += (part.caption.length + 1) / total; if (progress < edge) return part.caption; }
  return segments.at(-1)!.caption;
}

/** Full-screen "Day N / 100" card of the Decoding System Design series (styles in distributedMotion.css). */
/** Where a reel is published: Instagram (@sudoengineer.ai, verified) or YouTube (@sudoengineer). */
export type Platform = "instagram" | "youtube";
const HANDLE = { instagram: { label: "INSTAGRAM", handle: `@${INSTAGRAM_HANDLE}`, name: INSTAGRAM_HANDLE, title: "Balbir Yadav | System Design & AI", button: "Follow", verified: true },
  youtube: { label: "YOUTUBE", handle: "@sudoengineer", name: "@sudoengineer", title: "Balbir Yadav | AI & Tech", button: "Subscribe", verified: false } } as const;

export function SeriesCard({ t, at, until, day, platform = "instagram" }: { t: number; at: number; until: number; day: number; platform?: Platform }) {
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
      <div className="ds-day" style={rise(.38)}><span>DAY</span><b>{day}</b><em>/ 100</em></div>
      <div className="ds-dots">{Array.from({ length: 100 }, (_, i) =>
        <i key={i} className={i < day ? "ds-dot-on" : ""} style={{ opacity: ease(t, at + .5 + (i < day ? i * .09 : .55 + i * .004), .2) }} />)}</div>
      <p style={rise(.75)}>{HANDLE[platform].label} · {HANDLE[platform].handle}{HANDLE[platform].verified && <VerifiedBadge />}</p>
    </div>
  </div>;
}

/** Closing card in the shape of the creator's profile, with both handles and a Follow button that pulses on "follow". */
export function EndCard({ t, at, follow, kicker, question, ask, footer, platform = "instagram" }: {
  t: number; at: number; follow: number; kicker: string; question: ReactNode; ask: string; footer?: string; platform?: Platform;
}) {
  const h = HANDLE[platform];
  if (t < at - .05) return null;
  const fade = (delay: number) => ({ opacity: ease(t, at + delay, .3) });
  return <div className="ds-profile" data-settled={t > at + 1 || undefined} style={{ transform: `translateY(${(1 - ease(t, at, .45)) * 100}%)` }}>
    <small style={fade(.2)}>{kicker}</small>
    <strong style={fade(.3)}>{question}</strong>
    <span className="ds-comment" style={fade(.45)}>{ask}</span>
    <div className="ds-profile-row" style={fade(.6)}>
      <img src="/brand/avatar.png" alt={`${h.name} profile picture`} />
      <div><b>{h.name}{h.verified && <VerifiedBadge />}</b><span>{h.title}</span><p>Software Engineering, Simplified.</p></div>
    </div>
    <div className="ds-handles" style={fade(.68)}>
      <span><small>{h.label}</small>{h.handle}{h.verified && <VerifiedBadge />}</span>
    </div>
    <div className="ds-follow" style={{ ...fade(.75), transform: `scale(${t > follow + .15 && t < follow + .45 ? .94 : 1})`, boxShadow: `0 0 0 ${clamp((t - follow) / .3) * 14}px #247b6926` }}>{h.button}</div>
    {footer && <small className="ds-next" style={fade(.9)}>{footer}</small>}
  </div>;
}
