import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { SEGMENTS, VOICED, bfsCues, bfsScene } from "../src/bfsModel";

test("BFS explainer: no Day tag, speed 1.5, ordered cues, scenes and SFX in bounds", async () => {
  const reel = await readReel("graph-bfs");
  assert.equal(reel.voice.speed, 1.5);
  assert.equal(reel.soundtrack, "pulse");
  assert.deepEqual(reel.beats.map((beat) => beat.id), [...VOICED]);
  assert.ok(reel.beats.length <= 18);
  assert.equal(reel.format, "explainer");
  assert.ok(reel.beats.every((beat) => beat.visual === "graph-bfs"));
  assert.ok(reel.beats.every((beat) => !/Balbir|Day \d|of 100/i.test(beat.speech + beat.caption)));
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((beat) => beat.seconds * 1.1))]) {
    assert.ok(timeline.totalFrames <= 120 * timeline.fps);
    const c = bfsCues(timeline);
    const order = VOICED.flatMap((id) => Array.from({ length: SEGMENTS[id] }, (_, k) => c[`${id}.${k}`]));
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(c.follow > c["cta.2"] - .01 && c.end - c.follow >= 1);
    assert.equal(bfsScene(c, 0).name, "hook");
    assert.equal(bfsScene(c, c.queue + .01).name, "queue");
    assert.equal(bfsScene(c, c.setup + .01).name, "setup");
    assert.equal(bfsScene(c, c.dryrun + .01).name, "dryrun");
    assert.equal(bfsScene(c, c.cta + .01).name, "next");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 20 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
