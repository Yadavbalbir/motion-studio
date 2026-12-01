import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { frameSize, makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { BEATS, SCENES, sceneAt, uberDesignCues } from "../src/uberDesignModel";

test("Design Uber long-form: English, speed 1.5, beat order, scenes, cues and SFX", async () => {
  const reel = await readReel("uber-design");
  assert.equal(reel.format, "long");
  assert.deepEqual(frameSize(reel.format), { width: 1920, height: 1080 });
  assert.equal(reel.voice.language, "en-IN");
  assert.equal(reel.voice.speed, 1.5);
  assert.deepEqual(reel.beats.map((b) => b.id), [...BEATS]);
  assert.ok(reel.beats.every((b) => b.visual === "uber-2d"));
  assert.ok(reel.beats.every((b) => !/\bAPI|\bETA\b|\bH3\b|Balbir|Day \d/.test(b.speech)), "acronyms spelled out, no name, no day tag");
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((b) => b.seconds * .85))]) {
    const c = uberDesignCues(timeline);
    const keys = Object.keys(c).filter((k) => k !== "end");
    const order = BEATS.flatMap((id) => [id, ...keys.filter((k) => k.startsWith(`${id}.`)).sort()]).map((k) => c[k]);
    order.slice(1).forEach((v, i) => assert.ok(v >= order[i], `cue ${i + 1} must not precede cue ${i}`));
    for (const [id, name] of SCENES) assert.equal(sceneAt(c, c[id] + .01).name, name);
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 30 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
