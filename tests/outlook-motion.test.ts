import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { outlookCues } from "../src/outlookMotionModel";

const ordered = (c: ReturnType<typeof outlookCues>) => [
  c.open, c.office, c.inbox, c.hack, c.july, c.question, c.fix, c.pass, c.weak, c.prod, c.three, c.teams, c.off, c.wake,
  c.fall, c.next, c.eighty, c.cascade, c.restart, c.again, c.rollback, c.fixfix, c.rule, c.shed, c.slow, c.test, c.cta, c.follow, c.end,
];

test("Outlook reel keeps its cue order, end card and SFX in bounds", async () => {
  const reel = await readReel("outlook-outage");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.every((beat) => beat.visual === "outlook-motion"));
  const silent = makeTimeline(reel);
  const measured = makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .85));
  for (const timeline of [silent, measured]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const cues = outlookCues(timeline);
    const order = ordered(cues);
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(cues.end - cues.cta >= 1.5, "end card must hold at least 1.5 s");
    assert.ok(cues.end - cues.follow >= 1.5, "the follow ask must stay on screen at least 1.5 s");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 25 && sfx.every((cue) => cue.at >= 0 && cue.at < cues.end));
  }
});
