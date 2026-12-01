import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { distributedCues } from "../src/distributedMotionModel";

const ordered = (c: ReturnType<typeof distributedCues>) => [
  c.hook, c.record, c.tag, c.pov, c.rush, c.crash, c.lb, c.up, c.pressure, c.replicas, c.failover, c.tooBig,
  c.shard, c.split, c.congrats, c.boss, c.lost, c.partition, c.choice, c.allow, c.cap, c.rule, c.loop, c.cta, c.follow, c.end,
];

test("Distributed systems reel keeps its review keys, duration, cue order and SFX in bounds", async () => {
  const reel = await readReel("distributed-systems");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.every((beat) => beat.visual === "distributed-motion"));
  // Review flags start false and are set only after the creator watches the narrated preview.
  assert.deepEqual(Object.keys(reel.review).sort(), ["pronunciation", "technical", "visuals"]);
  const silent = makeTimeline(reel);
  const measured = makeTimeline(reel, reel.beats.map((beat) => beat.seconds * 1.1));
  for (const timeline of [silent, measured]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const cues = distributedCues(timeline);
    const order = ordered(cues);
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(cues.end - cues.cta >= 1.5, "end card must hold at least 1.5 s");
    assert.ok(cues.end - cues.follow >= 1.5, "the follow ask must stay on screen at least 1.5 s");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 30 && sfx.every((cue) => cue.at >= 0 && cue.at < cues.end));
  }
});
