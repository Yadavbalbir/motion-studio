import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { openclawCues, revealSteps } from "../src/openclawMotionModel";

const ordered = (c: ReturnType<typeof openclawCues>) => [
  c.open, c.hire, c.hour, c.stars, c.linux, c.question, c.peter, c.years, c.vanish, c.hack, c.msg, c.ai, c.back,
  c.marrakesh, c.problem, c.reply, c.reveal, c.answered, c.nobody, c.viral, c.email, c.rename, c.altman,
  c.lesson, c.formula, c.p1, c.p2, c.p3, c.p4, c.p5, c.warn, c.perms, c.rule, c.cta, c.follow, c.end,
];

test("OpenClaw reel keeps its cue order, end card, reveal steps and SFX in bounds", async () => {
  const reel = await readReel("openclaw-projects");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.every((beat) => beat.visual === "openclaw-motion"));
  const silent = makeTimeline(reel);
  const measured = makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .85));
  for (const timeline of [silent, measured]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const cues = openclawCues(timeline);
    const order = ordered(cues);
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.ok(cues.end - cues.cta >= 1.5, "end card must hold at least 1.5 s");
    assert.ok(cues.end - cues.follow >= 1.5, "the follow ask must stay on screen at least 1.5 s");
    const steps = revealSteps(cues);
    assert.ok(steps[0] > cues.reveal && steps[3] < cues.nobody, "all four steps light before 'Yeh code kisi ne'");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 30 && sfx.every((cue) => cue.at >= 0 && cue.at < cues.end));
  }
});
