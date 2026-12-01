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
  return [];
}
