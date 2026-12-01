import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { priceTicks, websocketCues } from "../src/websocketMotionModel";

const ordered = (c: ReturnType<typeof websocketCues>) => [
  c.hook, c.refresh, c.tag, c.pov, c.watch, c.poll, c.flood, c.miss, c.ws, c.upgrade, c.accept, c.open,
  c.push, c.bytes, c.scale, c.twist, c.snap, c.retry, c.resub, c.buy, c.http, c.update, c.rule, c.sse, c.once, c.cta, c.follow, c.end,
];

test("WebSocket reel keeps its review keys, duration, cue order, end card and SFX in bounds", async () => {
  const reel = await readReel("websockets");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.every((beat) => beat.visual === "websocket-motion"));
  assert.deepEqual(Object.keys(reel.review).sort(), ["pronunciation", "technical", "visuals"]);
  const silent = makeTimeline(reel);
  const measured = makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .85));
  for (const timeline of [silent, measured]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const cues = websocketCues(timeline);
    const order = ordered(cues);
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(cues.end - cues.cta >= 1.5, "end card must hold at least 1.5 s");
    assert.ok(cues.end - cues.follow >= 1.5, "the follow ask must stay on screen at least 1.5 s");
    assert.ok(priceTicks(cues).every((at, i, all) => at >= 0 && at < cues.end && (i === 0 || at > all[i - 1])));
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 30 && sfx.every((cue) => cue.at >= 0 && cue.at < cues.end));
  }
});
