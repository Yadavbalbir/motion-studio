import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { SEGMENTS, VOICED, lbCues, lbScene } from "../src/lbModel";

test("Load balancer Short: no Day tag, speed 1.5, ordered cues, scenes and SFX in bounds", async () => {
  const reel = await readReel("load-balancer");
  assert.equal(reel.voice.speed, 1.5);
  assert.deepEqual(reel.beats.map((beat) => beat.id), [...VOICED]);
  assert.ok(reel.beats.length <= 8);
  assert.ok(reel.beats.every((beat) => beat.visual === "load-balancer"));
  assert.ok(reel.beats.every((beat) => !/Balbir|Day \d|of 100/i.test(beat.speech + beat.caption)));
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .8))]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const c = lbCues(timeline);
    const order = VOICED.flatMap((id) => Array.from({ length: SEGMENTS[id] }, (_, k) => c[`${id}.${k}`]));
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(c.better > c["session.2"] && c.better < c.twist);
    assert.ok(c.sub > c["rule.2"] && c.end - c["rule.2"] >= 2 && c.end - c.sub >= 1);
    assert.equal(lbScene(c, 0).name, "hook");
    assert.equal(lbScene(c, c.algo + .01).name, "lb");
    assert.equal(lbScene(c, c.layer + .01).name, "layer");
    assert.equal(lbScene(c, c.twist + .01).name, "lb");
    assert.equal(lbScene(c, c.rule + .01).name, "recap");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 20 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
