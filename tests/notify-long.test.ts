import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { frameSize, makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { narrationRequest } from "../scripts/sarvam";
import { BEATS, CHAPTERS, notifyCues, notifySet } from "../src/notifyLongModel";

test("Long-form notification video: 16:9, English, ordered cues, chapters and SFX", async () => {
  const reel = await readReel("notification-system");
  assert.equal(reel.format, "long");
  assert.deepEqual(frameSize(reel.format), { width: 1920, height: 1080 });
  assert.equal(reel.voice.language, "en-IN");
  assert.equal(narrationRequest("hello", "en-IN").language_code, "en-IN");
  assert.equal(narrationRequest("hello").language_code, "hi-IN", "Hindi reels keep their request shape");
  assert.deepEqual(reel.beats.map((b) => b.id), [...BEATS]);
  assert.ok(reel.beats.every((b) => !/[ऀ-ॿ]/.test(b.speech)), "English only, no Devanagari");
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((b) => b.seconds * .95))]) {
    const c = notifyCues(timeline);
    const order = BEATS.map((id) => c[id]);
    order.slice(1).forEach((v, i) => assert.ok(v > order[i], `beat ${BEATS[i + 1]} after ${BEATS[i]}`));
    assert.equal(notifySet(c, 0), 0);
    assert.equal(notifySet(c, c.prov1 + .1), 2);
    assert.equal(notifySet(c, c.rights + .1), 3);
    assert.equal(notifySet(c, c.partition + .1), 4);
    assert.equal(notifySet(c, c.recap1 + .1), 2);
    CHAPTERS.forEach(([n], i) => assert.equal(n, i + 1));
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 30 && sfx.every((s) => s.at >= 0 && s.at < c.end));
  }
});

test("Short reels keep 9:16", () => {
  assert.deepEqual(frameSize("short"), { width: 1080, height: 1920 });
});
