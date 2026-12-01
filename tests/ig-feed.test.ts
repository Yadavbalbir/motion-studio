import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { BEATS, SECTIONS, VOICED, igCues, igScene } from "../src/igFeedModel";

test("Instagram feed HLD Short: no Day tag, speed 1.5, ordered cues, scenes and SFX in bounds", async () => {
  const reel = await readReel("ig-feed");
  assert.equal(reel.voice.speed, 1.5);
  assert.deepEqual(reel.beats.map((beat) => beat.id), [...VOICED]);
  assert.ok(reel.beats.length <= 8);
  assert.ok(reel.beats.every((beat) => beat.visual === "ig-feed"));
  assert.ok(reel.beats.every((beat) => !/Balbir|Day \d|of 100/i.test(beat.speech + beat.caption)));
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .8))]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const c = igCues(timeline);
    const order = BEATS.flatMap((id) => Array.from({ length: SECTIONS[id][2] }, (_, k) => c[`${id}.${k}`]));
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(c.sub > c["rule.3"] && c.end - c["rule.3"] >= 2 && c.end - c.sub >= 1);
    assert.equal(igScene(c, 0).name, "feed");
    assert.equal(igScene(c, c.celeb + .01).name, "storm");
    assert.equal(igScene(c, c.push + .01).name, "hld");
    assert.equal(igScene(c, c.rule + .01).name, "recap");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 20 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
