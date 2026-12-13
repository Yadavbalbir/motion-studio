import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { SEGMENTS, VOICED, edCues, edScene } from "../src/edModel";

test("Event-driven Short: no Day tag, speed 1.5, ordered cues, scenes and SFX in bounds", async () => {
  const reel = await readReel("event-driven");
  assert.equal(reel.voice.speed, 1.5);
  assert.deepEqual(reel.beats.map((beat) => beat.id), [...VOICED]);
  assert.ok(reel.beats.length <= 8);
  assert.ok(reel.beats.every((beat) => beat.visual === "event-driven"));
  assert.ok(reel.beats.every((beat) => !/Balbir|Day \d|of 100/i.test(beat.speech + beat.caption)));
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .8))]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const c = edCues(timeline);
    const order = VOICED.flatMap((id) => Array.from({ length: SEGMENTS[id] }, (_, k) => c[`${id}.${k}`]));
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(c.sub > c["rule.2"] && c.end - c["rule.2"] >= 2 && c.end - c.sub >= 1);
    assert.equal(edScene(c, 0).name, "hook");
    assert.equal(edScene(c, c.event + .01).name, "event");
    assert.equal(edScene(c, c.broker + .01).name, "broker");
    assert.equal(edScene(c, c.twist + .01).name, "dupes");
    assert.equal(edScene(c, c.rule + .01).name, "recap");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 20 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
