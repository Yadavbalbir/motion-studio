import type { ReactNode } from "react";
import { clamp, out } from "./core";
import "./profile.css";
import { VerifiedBadge } from "./Verified";

export interface Creator { handle: string; name: string; bio: string; avatar: string; verified?: boolean }

const ease = (t: number, at: number, length: number) => out(clamp((t - at) / length));

/**
 * Closing card in the shape of the creator's profile: the comment question, avatar, handle, bio and a
 * Follow button that pulses on the spoken "follow". Always mounted (hidden) so the avatar is loaded early.
 */
export function ProfileCard({ t, at, follow, kicker, question, ask, creator, footer }: {
  t: number; at: number; follow: number; kicker: string; question: ReactNode; ask: string; creator: Creator; footer?: string;
}) {
  const shown = t >= at - .05;
  const rise = (delay: number) => ({ opacity: ease(t, at + delay, .3), transform: `translateY(${(1 - ease(t, at + delay, .45)) * 50}px)` });
  const press = t > follow + .15 && t < follow + .45 ? .94 : 1;
  const glow = clamp((t - follow) / .3);
  return <div className="motion-profile" data-settled={t > at + 1 || undefined}
    style={shown ? { transform: `translateY(${(1 - ease(t, at, .45)) * 100}%)` } : { visibility: "hidden" }}>
    <small style={rise(.2)}>{kicker}</small>
    <strong style={rise(.3)}>{question}</strong>
    <span className="motion-profile-ask" style={rise(.45)}>{ask}</span>
    <div className="motion-profile-row" style={rise(.6)}>
      <img src={creator.avatar} alt={`${creator.handle} profile picture`} />
      <div><b>{creator.handle}{creator.verified && <VerifiedBadge />}</b><span>{creator.name}</span><p>{creator.bio}</p></div>
    </div>
    <div className="motion-profile-follow" style={{ ...rise(.75), transform: `scale(${press})`, boxShadow: `0 0 0 ${glow * 14}px #247b6926` }}>Follow</div>
    {footer && <small className="motion-profile-footer" style={rise(.9)}>{footer}</small>}
  </div>;
}
