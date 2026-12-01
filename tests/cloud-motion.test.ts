import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { cloudCues } from "../src/cloudMotionModel";

test("GPU rent loophole reel keeps its cues ordered, end card held and SFX in bounds", async () => {
  const reel = await readReel("gpu-rent-loophole");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.every((beat) => beat.visual === "cloud-motion"));
  assert.deepEqual(Object.keys(reel.review).sort(), ["pronunciation", "technical", "visuals"]);
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .9))]) {
    const c = cloudCues(timeline);
    const order = [c.hook, c.reveal, c.cab, c.chipsToo, c.ban, c.noShip, c.why, c.dc, c.remote, c.cloud, c.login, c.still,
      c.location, c.who, c.rule, c.license, c.hard, c.kyc, c.verify, c.ask, c.cta, c.follow, c.end];
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(c.end - c.follow >= 1.5, "the follow ask must stay on screen at least 1.5 s");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 30 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
