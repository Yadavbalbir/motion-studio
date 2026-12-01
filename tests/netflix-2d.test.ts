import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { frameSize, makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { BEATS, CHAPTERS, SCENES, STEPS, netflixCues, sceneAt } from "../src/netflixModel";

test("Design Netflix long-form: 16:9, English, ordered cues, scenes and SFX", async () => {
  const reel = await readReel("netflix-design");
  assert.equal(reel.format, "long");
  assert.deepEqual(frameSize(reel.format), { width: 1920, height: 1080 });
  assert.equal(reel.voice.language, "en-IN");
  assert.deepEqual(reel.beats.map((b) => b.id), [...BEATS]);
  assert.ok(reel.beats.every((b) => !/[ऀ-ॿ]/.test(b.speech)), "English only");
  assert.ok(reel.beats.every((b) => !/\b(CDN|AWS|API|DRM|S3)\b/.test(b.speech)), "acronyms are spelled out for the voice");
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((b) => b.seconds * .9))]) {
    const c = netflixCues(timeline);
    const order = BEATS.map((id) => c[id]);
    order.slice(1).forEach((v, i) => assert.ok(v > order[i], `beat ${BEATS[i + 1]} after ${BEATS[i]}`));
    for (const [id, name] of SCENES) assert.equal(sceneAt(c, c[id] + .01).name, name);
    for (const [id] of [...CHAPTERS, ...STEPS]) assert.ok(c[id] >= 0);
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 30 && sfx.every((s) => s.at >= 0 && s.at < c.end));
  }
});
