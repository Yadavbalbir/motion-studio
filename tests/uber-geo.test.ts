import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { UBER_ORDER, uberCues, uberScene } from "../src/uberGeoModel";

test("Uber geo Short: no Day tag, speed 1.4, cue order, scenes and SFX in bounds", async () => {
  const reel = await readReel("uber-geo");
  assert.equal(reel.voice.speed, 1.4);
  assert.ok(reel.beats.every((beat) => beat.visual === "uber-geo"));
  assert.ok(reel.beats.every((beat) => !/Balbir|Day \d|of 100/i.test(beat.speech + beat.caption)));
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .9))]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const c = uberCues(timeline);
    const order = [...UBER_ORDER.map((name) => c[name]), c.end];
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.equal(uberScene(c, 0), "map");
    assert.equal(uberScene(c, c.ring + .01), "ring");
    assert.equal(uberScene(c, c.dc + .01), "dc");
    assert.equal(uberScene(c, c.rule + .01), "rule");
    assert.ok(c.end - c.ask >= 2 && c.end - c.sub >= 1);
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 20 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
