import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { SEGMENTS, VOICED, gbCues, gbScene } from "../src/gbModel";

test("Graph basics Short: no Day tag, speed 1.5, ordered cues, scenes and SFX in bounds", async () => {
  const reel = await readReel("graph-basics");
  assert.equal(reel.voice.speed, 1.5);
  assert.equal(reel.soundtrack, "pulse");
  assert.deepEqual(reel.beats.map((beat) => beat.id), [...VOICED]);
  assert.ok(reel.beats.length <= 8);
  assert.ok(reel.beats.every((beat) => beat.visual === "graph-basics"));
  assert.ok(reel.beats.every((beat) => !/Balbir|Day \d|of 100/i.test(beat.speech + beat.caption)));
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .8))]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const c = gbCues(timeline);
    const order = VOICED.flatMap((id) => Array.from({ length: SEGMENTS[id] }, (_, k) => c[`${id}.${k}`]));
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(c.edges > c["series.2"] && c.edges < c.proof);
    assert.ok(c["cycle.2"] < c.needA && c.needA < c.needB && c.needB < c["cycle.3"]);
    assert.ok(c["code.1"] < c.likeA && c.likeA < c["code.2"]);
    assert.ok(c.follow > c["cta.2"] - .01 && c.end - c.follow >= 1);
    assert.equal(gbScene(c, 0).name, "hook");
    assert.equal(gbScene(c, c.proof + .01).name, "proof");
    assert.equal(gbScene(c, c.weight + .01).name, "weight");
    assert.equal(gbScene(c, c.code + .01).name, "code");
    assert.equal(gbScene(c, c.cta + .01).name, "next");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 20 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
