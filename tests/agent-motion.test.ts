import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { agentCues, countdownAt } from "../src/agentMotionModel";

const ordered = (c: ReturnType<typeof agentCues>) => [
  c.open, c.customer, c.nobody, c.gone, c.agent, c.tag, c.april, c.staging, c.error, c.search, c.token, c.domains, c.master,
  c.guess, c.api, c.prod, c.backups, c.asked, c.quote, c.back, c.rule, c.scope, c.approve, c.blast, c.cta, c.follow, c.end,
];

test("AI agent reel keeps its cue order, countdown, end card and SFX in bounds", async () => {
  const reel = await readReel("ai-agent-database");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.length <= 8, "Sarvam trial allows 8 requests per reel");
  assert.ok(reel.beats.every((beat) => beat.visual === "agent-motion"));
  const silent = makeTimeline(reel);
  const measured = makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .85));
  for (const timeline of [silent, measured]) {
    assert.ok(timeline.totalFrames <= 90 * timeline.fps);
    const cues = agentCues(timeline);
    const order = ordered(cues);
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.equal(countdownAt(cues, cues.gone), 9);
    assert.equal(countdownAt(cues, cues.tag), 0);
    assert.ok(cues.end - cues.cta >= 1.5, "end card must hold at least 1.5 s");
    assert.ok(cues.end - cues.follow >= 1.5, "the follow ask must stay on screen at least 1.5 s");
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 25 && sfx.every((cue) => cue.at >= 0 && cue.at < cues.end));
  }
});
