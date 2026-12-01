import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { boxesAboard, dockerCues, dockerSet } from "../src/dockerStoryModel";

const ordered = (c: ReturnType<typeof dockerCues>) => [
  c.lap, c.deploy, c.line, c.truck, c.year, c.tag, c.topic, c.port, c.d37, c.bales, c.wait, c.workers, c.shapes,
  c.idea, c.april, c.ship, c.fifty, c.cost, c.soft, c.lib, c.same, c.need, c.march, c.talk, c.title, c.open, c.name,
  c.pack, c.run, c.vm, c.kernel, c.fast, c.rename, c.whale, c.next, c.follow, c.end,
];

test("Docker Day 6 reel keeps cue order, sets, 58 boxes and SFX in bounds", async () => {
  const reel = await readReel("docker-origin");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.length <= 8, "8 Sarvam requests");
  assert.ok(reel.beats.every((beat) => beat.visual === "docker-story"));
  assert.ok(reel.beats.every((beat) => !/Balbir/i.test(beat.speech + beat.caption)), "the CTA never names the creator");
  assert.ok(reel.beats.some((beat) => beat.caption.includes("Welcome to Day 6 of 100")));
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .9))]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const c = dockerCues(timeline);
    const order = ordered(c);
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.equal(dockerSet(c, 0), 0);
    assert.equal(dockerSet(c, c.truck + .01), 1);
    assert.equal(dockerSet(c, c.march + .01), 3);
    assert.equal(dockerSet(c, c.next + .01), 0);
    assert.equal(boxesAboard(c, c.cost), 58);
    assert.equal(boxesAboard(c, c.ship - .01), 0);
    assert.ok(c.end - c.next >= 2 && c.end - c.follow >= 1.2);
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 30 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
