import type { ComponentType } from "react";
import type { Beat, Timeline } from "./model";
import { TapMotionFrame } from "./TapMotionFrame";
import { SqlMotionFrame } from "./SqlMotionFrame";
import { DistributedMotionFrame } from "./DistributedMotionFrame";
import { CloudMotionFrame } from "./CloudMotionFrame";
import { WebsocketMotionFrame } from "./WebsocketMotionFrame";
import { OpenclawMotionFrame } from "./OpenclawMotionFrame";
import { CrowdstrikeMotionFrame } from "./CrowdstrikeMotionFrame";
import { OutlookMotionFrame } from "./OutlookMotionFrame";
import { AgentMotionFrame } from "./AgentMotionFrame";
import { OutlookStoryFrame } from "./OutlookStoryFrame";
import { DockerStoryFrame } from "./DockerStoryFrame";
import { CacheStoryFrame } from "./CacheStoryFrame";
import { UberGeoFrame } from "./UberGeoFrame";
import { UberDesignFrame } from "./UberDesignFrame";
import { BlinkitHldFrame } from "./BlinkitHldFrame";
import { BmsHldFrame } from "./BmsHldFrame";
import { IgFeedFrame } from "./IgFeedFrame";
import { LoadBalancerFrame } from "./LoadBalancerFrame";
import { HldIntroFrame } from "./HldIntroFrame";
import { RateLimiterFrame } from "./RateLimiterFrame";
import { EventDrivenFrame } from "./EventDrivenFrame";
import { GraphBasicsFrame } from "./GraphBasicsFrame";
import { GraphBfsFrame } from "./GraphBfsFrame";
import { GraphBfsLongFrame } from "./GraphBfsLongFrame";
import { NotifyLongFrame } from "./NotifyLongFrame";
import { NetflixFrame } from "./NetflixFrame";
import { EmailNotesFrame } from "./EmailNotesFrame";
import { AvatarDemoFrame } from "./AvatarDemoFrame";
import { SkillsDemoFrame } from "./SkillsDemoFrame";
import { FrontendDemoFrame } from "./FrontendDemoFrame";
import { PortfolioDemoFrame } from "./PortfolioDemoFrame";
import { ResumeDemoFrame } from "./ResumeDemoFrame";
import { CoachDemoFrame } from "./CoachDemoFrame";
import { RagDemoFrame } from "./RagDemoFrame";
import { GsapDemoFrame } from "./GsapDemoFrame";

export interface FrameProps { timeline: Timeline; frame: number; guides?: boolean }

// One full-frame motion composition per visual family; register new families here, in model.ts and in motion/sfx.ts.
const frames: Record<Beat["visual"], ComponentType<FrameProps>> = {
  "tap-motion": TapMotionFrame,
  "sql-motion": SqlMotionFrame,
  "distributed-motion": DistributedMotionFrame,
  "cloud-motion": CloudMotionFrame,
  "websocket-motion": WebsocketMotionFrame,
  "openclaw-motion": OpenclawMotionFrame,
  "crowdstrike-motion": CrowdstrikeMotionFrame,
  "outlook-motion": OutlookMotionFrame,
  "agent-motion": AgentMotionFrame,
  "outlook-story": OutlookStoryFrame,
  "docker-story": DockerStoryFrame,
  "cache-story": CacheStoryFrame,
  "uber-geo": UberGeoFrame,
  "uber-2d": UberDesignFrame,
  "blinkit-hld": BlinkitHldFrame,
  "bms-hld": BmsHldFrame,
  "ig-feed": IgFeedFrame,
  "load-balancer": LoadBalancerFrame,
  "hld-intro": HldIntroFrame,
  "rate-limiter": RateLimiterFrame,
  "event-driven": EventDrivenFrame,
  "graph-basics": GraphBasicsFrame,
  "graph-bfs": GraphBfsFrame,
  "graph-bfs-long": GraphBfsLongFrame,
  "email-notes": EmailNotesFrame,
  "avatar-demo": AvatarDemoFrame,
  "skills-demo": SkillsDemoFrame,
  "frontend-demo": FrontendDemoFrame,
  "portfolio-demo": PortfolioDemoFrame,
  "resume-demo": ResumeDemoFrame,
  "coach-demo": CoachDemoFrame,
  "rag-demo": RagDemoFrame,
  "gsap-demo": GsapDemoFrame,
  "notify-long": NotifyLongFrame,
  "netflix-2d": NetflixFrame,
};

export function ReelFrame(props: FrameProps) {
  const Frame = frames[props.timeline.reel.beats[0].visual];
  return <Frame {...props} />;
}
