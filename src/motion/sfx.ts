import type { Timeline } from "../model";
import { motionCues, motionSfx } from "../tapMotionModel";
import { sqlCues, sqlSfx } from "../sqlMotionModel";
import { distributedCues, distributedSfx } from "../distributedMotionModel";
import { cloudCues, cloudSfx } from "../cloudMotionModel";
import { websocketCues, websocketSfx } from "../websocketMotionModel";
import { openclawCues, openclawSfx } from "../openclawMotionModel";
import { crowdstrikeCues, crowdstrikeSfx } from "../crowdstrikeMotionModel";
import { outlookCues, outlookSfx } from "../outlookMotionModel";
import { agentCues, agentSfx } from "../agentMotionModel";
import { outlookStoryCues, outlookStorySfx } from "../outlookStoryModel";
import { dockerCues, dockerSfx } from "../dockerStoryModel";
import { cacheCues, cacheSfx } from "../cacheStoryModel";
import { notifyCues, notifySfx } from "../notifyLongModel";
import { netflixCues, netflixSfx } from "../netflixModel";
import { uberCues, uberSfx } from "../uberGeoModel";
import { uberDesignCues, uberDesignSfx } from "../uberDesignModel";
import { blinkitCues, blinkitSfx } from "../blinkitHldModel";
import { bmsCues, bmsSfx } from "../bmsHldModel";
import { igCues, igSfx } from "../igFeedModel";
import { lbCues, lbSfx } from "../lbModel";
import { hldIntroCues, hldIntroSfx } from "../hldIntroModel";
import { rlCues, rlSfx } from "../rlModel";
import { edCues, edSfx } from "../edModel";
import { gbCues, gbSfx } from "../gbModel";
import { bfsCues, bfsSfx } from "../bfsModel";
import { bfsLongCues, bfsLongSfx } from "../bfsLongModel";
import { emailCues, emailSfx } from "../emailModel";
import { portfolioSfx } from "../portfolioModel";
import { resumeSfx } from "../resumeModel";
import { coachSfx } from "../coachModel";
import { ragSfx } from "../ragModel";
import { gsapSfx } from "../gsapModel";
import { frontendSfx } from "../frontendModel";
import { skillsSfx } from "../skillsModel";

export type SfxKind = "whoosh" | "tap" | "chime" | "pop" | "key" | "riser" | "shimmer" | "thud" | "buzz";
export interface SfxCue { at: number; kind: SfxKind }

/** Shot-locked effects for motion reels; an empty list keeps the default beat-transition sweeps. */
export function motionSfxFor(timeline: Timeline): SfxCue[] {
  const visual = timeline.reel.beats[0].visual;
  if (visual === "tap-motion") return motionSfx(motionCues(timeline));
  if (visual === "sql-motion") return sqlSfx(sqlCues(timeline));
  if (visual === "distributed-motion") return distributedSfx(distributedCues(timeline));
  if (visual === "cloud-motion") return cloudSfx(cloudCues(timeline));
  if (visual === "websocket-motion") return websocketSfx(websocketCues(timeline));
  if (visual === "openclaw-motion") return openclawSfx(openclawCues(timeline));
  if (visual === "crowdstrike-motion") return crowdstrikeSfx(crowdstrikeCues(timeline));
  if (visual === "outlook-motion") return outlookSfx(outlookCues(timeline));
  if (visual === "agent-motion") return agentSfx(agentCues(timeline));
  if (visual === "outlook-story") return outlookStorySfx(outlookStoryCues(timeline));
  if (visual === "docker-story") return dockerSfx(dockerCues(timeline));
  if (visual === "cache-story") return cacheSfx(cacheCues(timeline));
  if (visual === "notify-long") return notifySfx(notifyCues(timeline));
  if (visual === "netflix-2d") return netflixSfx(netflixCues(timeline));
  if (visual === "uber-geo") return uberSfx(uberCues(timeline));
  if (visual === "uber-2d") return uberDesignSfx(uberDesignCues(timeline));
  if (visual === "blinkit-hld") return blinkitSfx(blinkitCues(timeline));
  if (visual === "bms-hld") return bmsSfx(bmsCues(timeline));
  if (visual === "ig-feed") return igSfx(igCues(timeline));
  if (visual === "load-balancer") return lbSfx(lbCues(timeline));
  if (visual === "hld-intro") return hldIntroSfx(hldIntroCues(timeline));
  if (visual === "rate-limiter") return rlSfx(rlCues(timeline));
  if (visual === "event-driven") return edSfx(edCues(timeline));
  if (visual === "graph-basics") return gbSfx(gbCues(timeline));
  if (visual === "graph-bfs") return bfsSfx(bfsCues(timeline));
  if (visual === "graph-bfs-long") return bfsLongSfx(bfsLongCues(timeline));
  if (visual === "email-notes") return emailSfx(emailCues(timeline));
  if (visual === "skills-demo") return skillsSfx(timeline);
  if (visual === "frontend-demo") return frontendSfx(timeline);
  if (visual === "portfolio-demo") return portfolioSfx(timeline);
  if (visual === "resume-demo") return resumeSfx(timeline);
  if (visual === "coach-demo") return coachSfx(timeline);
  if (visual === "rag-demo") return ragSfx(timeline);
  if (visual === "gsap-demo") return gsapSfx(timeline);
  if (visual === "avatar-demo") {
    const starts = timeline.beats.flatMap((b) => (b.captions ?? []).map((c) => (b.startFrame + c.startFrame) / timeline.fps));
    return starts.flatMap((at, i) => [{ at: Math.max(.02, at), kind: i ? "whoosh" : "thud" }, { at: at + .3, kind: "pop" }] as SfxCue[]);
  }
  return [];
}
