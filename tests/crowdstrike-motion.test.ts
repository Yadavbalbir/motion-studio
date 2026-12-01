import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { crowdstrikeCues } from "../src/crowdstrikeMotionModel";

const ordered = (c: ReturnType<typeof crowdstrikeCues>) => [
  c.open, c.wajah, c.lakh, c.tag, c.cs, c.hands, c.kernel, c.update, c.sends, c.file, c.config,
  c.says21, c.only20, c.search, c.blue, c.real, c.all, c.revert, c.never, c.one, c.ten, c.hundred, c.broke,
  c.pir, c.stagger, c.delta, c.rule, c.interview, c.next, c.follow, c.end,
];

test("CrowdStrike reel keeps its cue order, end card and SFX in bounds", async () => {
  const reel = await readReel("crowdstrike-canary");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.every((beat) => beat.visual === "crowdstrike-motion"));
  const silent = makeTimeline(reel);
  const measured = makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .85));
  for (const timeline of [silent, measured]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const cues = crowdstrikeCues(timeline);
    const order = ordered(cues);
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(cues.end - cues.next >= 1.5, "end card must hold at least 1.5 s");
    assert.ok(cues.end - cues.follow >= 1.5, "the follow ask must stay on screen at least 1.5 s");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 30 && sfx.every((cue) => cue.at >= 0 && cue.at < cues.end));
  }
});
