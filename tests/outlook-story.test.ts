import assert from "node:assert/strict";
import test from "node:test";
import { readReel } from "../scripts/lib";
import { makeTimeline } from "../src/model";
import { motionSfxFor } from "../src/motion/sfx";
import { failTimes, outlookStoryCues, storySet } from "../src/outlookStoryModel";

const ordered = (c: ReturnType<typeof outlookStoryCues>) => [
  c.open, c.nothing, c.refresh, c.calendar, c.world, c.day, c.hack, c.look, c.date, c.requests, c.gate, c.maint, c.off,
  c.night, c.teams, c.normal, c.morning, c.peak, c.wake, c.july, c.hidden, c.load, c.fight, c.cpu, c.why, c.old, c.newer,
  c.asli, c.stop, c.split, c.more, c.region, c.same, c.world2, c.name, c.restart, c.on, c.flood, c.health, c.tik, c.rollback,
  c.found, c.revert, c.five, c.s1, c.s2, c.s3, c.s4, c.s5, c.groups, c.offices, c.plan, c.ramp, c.local, c.testing, c.cta, c.follow, c.end,
];

test("Outlook story reel keeps cue order, set schedule, cascade and SFX in bounds", async () => {
  const reel = await readReel("outlook-outage-story");
  assert.equal(reel.voice.speed, 1.5);
  assert.ok(reel.beats.length <= 8, "8 Sarvam requests");
  assert.ok(reel.beats.every((beat) => beat.visual === "outlook-story"));
  assert.ok(reel.beats.every((beat) => !/Balbir/i.test(beat.speech + beat.caption)), "the CTA never names the creator");
  const silent = makeTimeline(reel);
  const measured = makeTimeline(reel, reel.beats.map((beat) => beat.seconds * .98));
  for (const timeline of [silent, measured]) {
    const c = outlookStoryCues(timeline);
    const order = ordered(c);
    order.slice(1).forEach((value, i) => assert.ok(value > order[i], `cue ${i + 1} must follow cue ${i}`));
    assert.equal(storySet(c, 0), 0);
    assert.equal(storySet(c, c.world + .01), 1);
    assert.equal(storySet(c, c.hack + .01), 2);
    assert.equal(storySet(c, c.july + .01), 3);
    assert.equal(storySet(c, c.asli + .01), 4);
    assert.equal(storySet(c, c.cta + .01), 0);
    const ft = failTimes(c);
    const down = ft.filter((at) => at < c.region).length;
    assert.ok(down / ft.length > .8, "more than 80% of servers are down before the region overflows");
    assert.ok(ft.every((at) => at === Infinity || at >= c.stop), "nothing fails before the first servers stop");
    assert.ok(c.end - c.cta >= 1.5 && c.end - c.follow >= 1.5);
    const sfx = motionSfxFor(timeline);
    assert.ok(sfx.length > 40 && sfx.every((cue) => cue.at >= 0 && cue.at < c.end));
  }
});
