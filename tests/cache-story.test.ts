import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { cacheCues, cacheSet } from "../src/cacheStoryModel";

const ordered = (c: ReturnType<typeof cacheCues>) => [
  c.date, c.other, c.details, c.hack, c.tag, c.topic, c.what, c.slow, c.copy, c.yahi, c.req, c.hit, c.miss, c.db, c.again,
  c.fb, c.billions, c.without, c.back, c.attack, c.rules, c.wrong, c.page, c.userB, c.gotYour, c.count, c.rule, c.key, c.ask, c.sub, c.end,
];

test("Caching Day 7 reel keeps cue order, sets and SFX in bounds", async () => {
  const reel = await readReel("caching-steam");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.length <= 8);
  assert.ok(reel.beats.every((beat) => beat.visual === "cache-story"));
  assert.ok(reel.beats.every((beat) => !/Balbir/i.test(beat.speech + beat.caption)));
  assert.ok(reel.beats.some((beat) => beat.caption.includes("Welcome to Day 7 of 100")));
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .9))]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const c = cacheCues(timeline);
    const order = ordered(c);
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.equal(cacheSet(c, 0), 0);
    assert.equal(cacheSet(c, c.what + .01), 1);
    assert.equal(cacheSet(c, c.fb + .01), 2);
    assert.equal(cacheSet(c, c.back + .01), 3);
    assert.ok(c.end - c.ask >= 2 && c.end - c.sub >= 1);
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 20 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
