import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { frameSize, makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { BEATS, PHRASES, SCENES, bfsLongCues, sceneAt } from "../src/bfsLongModel";

test("BFS long-form: 16:9 English, speed 1.5, beat order, ordered cues, scenes and SFX in bounds", async () => {
  const reel = await readReel("graph-bfs-long");
  assert.equal(reel.format, "long");
  assert.deepEqual(frameSize(reel.format), { width: 1920, height: 1080 });
  assert.equal(reel.voice.language, "en-IN");
  assert.equal(reel.voice.speed, 1.5);
  assert.deepEqual(reel.beats.map((b) => b.id), [...BEATS]);
  assert.ok(reel.beats.every((b) => b.visual === "graph-bfs-long"));
  assert.ok(reel.beats.every((b) => !/Balbir|Day \d|of 100|\bBFS\b|\bLeetCode\b/.test(b.speech)), "acronyms spelled out, no name, no day tag");
  for (const timeline of [makeTimeline(reel), makeTimeline(reel, reel.beats.map((b) => b.seconds * .9))]) {
    const c = bfsLongCues(timeline);
    const order = BEATS.flatMap((id) => reel.beats.find((b) => b.id === id)!.captionSegments.map((_, k) => c[`${id}.${k}`]));
    order.slice(1).forEach((v, i) => assert.ok(v > order[i], `segment cue ${i + 1} must follow cue ${i}`));
    for (const [name, id] of PHRASES) {
      const next = BEATS[BEATS.indexOf(id) + 1];
      assert.ok(c[name] >= c[id] && (!next || c[name] < c[next]), `phrase ${name} inside ${id}`);
    }
    for (const [id, name] of SCENES) assert.equal(sceneAt(c, c[id] + .01).name, name);
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 80 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
