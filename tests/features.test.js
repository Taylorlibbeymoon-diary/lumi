// Tests for the Bikram calendar link, workout player steps, walk-break
// prompts, insights and learned preferences.  Run with:  node --test

import { test } from "node:test";
import assert from "node:assert/strict";

import { GENTLE, STEADY, STRONG } from "../js/engine/vocab.js";
import { makeContext } from "../js/engine/context.js";
import { addDays } from "../js/engine/dates.js";
import { makePlan, rankMovements, MAX_WALK_NUDGES } from "../js/engine/plan.js";
import { strength, cardio, swim, bikram } from "../js/engine/sessions.js";
import { classTimes, googleCalendarLink, timeLabel } from "../js/engine/calendar.js";
import { buildSteps, stepCue, clock } from "../js/engine/player.js";
import { shouldPrompt } from "../js/engine/walks.js";
import { feelPatterns, energySeries, movementMix, strengthProgress, monthlyMoments, preferenceScores } from "../js/engine/insights.js";
import { BANNED_PHRASES } from "../js/engine/reason.js";

const WED = "2026-12-02";

// ── Bikram calendar link ─────────────────────────────────────────
test("class times are 90 minutes", () => {
  assert.deepEqual(classTimes("2026-12-03", "9:00"), { start: "20261203T090000", end: "20261203T103000" });
  assert.deepEqual(classTimes("2026-12-03", "11:30"), { start: "20261203T113000", end: "20261203T130000" });
});

test("Google Calendar link carries the class and time zone", () => {
  const url = new URL(googleCalendarLink("2026-12-03", "11:30", "America/Los_Angeles"));
  assert.equal(url.hostname, "calendar.google.com");
  assert.equal(url.searchParams.get("action"), "TEMPLATE");
  assert.equal(url.searchParams.get("dates"), "20261203T113000/20261203T130000");
  assert.equal(url.searchParams.get("ctz"), "America/Los_Angeles");
  assert.ok(url.searchParams.get("text").includes("Bikram"));
  assert.equal(timeLabel("9:00"), "9:00am");
  assert.equal(timeLabel("11:30"), "11:30am");
});

// ── Player steps ─────────────────────────────────────────────────
const ctx = makeContext({ today: WED, checkIn: { energy: 4, sleep: "rested" } });

test("strength: one step per set, timed warm-ups, no rest after the last step", () => {
  const s = strength(STRONG, ctx);
  const steps = buildSteps(s);
  const totalSets = s.blocks.flatMap((b) => b.items).filter((i) => i.reps).reduce((n, i) => n + i.sets, 0);
  assert.equal(steps.filter((x) => x.kind === "set").length, totalSets);
  assert.equal(steps[0].kind, "timed");
  assert.equal(steps.at(-1).rest ?? 0, 0);
  const firstSet = steps.find((x) => x.kind === "set");
  assert.equal(firstSet.set, 1);
  assert.ok(firstSet.rest > 0);
});

test("cardio intervals become hard/easy rounds", () => {
  const steps = buildSteps(cardio(STRONG));
  const rounds = steps.filter((x) => x.phase);
  assert.equal(rounds.length, 12);
  assert.equal(rounds[0].phase, "Hard");
  assert.equal(rounds[0].seconds, 60);
  assert.equal(rounds[1].phase, "Easy");
  assert.equal(rounds[1].seconds, 120);
});

test("untimed items (laps, a class) are at your own pace", () => {
  assert.ok(buildSteps(swim(STRONG)).some((x) => x.kind === "free"));
  assert.equal(buildSteps(bikram())[0].kind, "free");
});

test("voice cues are short and kind", () => {
  for (const session of [strength(STRONG, ctx), strength(GENTLE, ctx), cardio(STRONG), swim(GENTLE)]) {
    buildSteps(session).forEach((st, i) => {
      const cue = stepCue(st, i === 0).toLowerCase();
      assert.ok(cue.length > 3 && cue.length < 200, cue);
      for (const b of BANNED_PHRASES) assert.ok(!cue.includes(b), cue);
    });
  }
  assert.equal(clock(65), "1:05");
  assert.equal(clock(-3), "0:00");
});

// ── Walk-break prompts ───────────────────────────────────────────
const base = { workStart: "09:00", workEnd: "17:00", isWorkday: true, target: 3 };
const at = (h, m = 0) => h * 60 + m;

test("walk prompts only during work hours, after the first hour", () => {
  assert.equal(shouldPrompt({ ...base, nowMinutes: at(9, 30) }), false);
  assert.equal(shouldPrompt({ ...base, nowMinutes: at(10, 15) }), true);
  assert.equal(shouldPrompt({ ...base, nowMinutes: at(17, 30) }), false);
  assert.equal(shouldPrompt({ ...base, nowMinutes: at(11), isWorkday: false }), false);
});

test("walk prompts wait 75 minutes after the last one, stop when paused, cap at 4", () => {
  assert.equal(shouldPrompt({ ...base, nowMinutes: at(11), state: { lastAt: at(10, 30) } }), false);
  assert.equal(shouldPrompt({ ...base, nowMinutes: at(11, 50), state: { lastAt: at(10, 30) } }), true);
  assert.equal(shouldPrompt({ ...base, nowMinutes: at(12), state: { paused: true } }), false);
  assert.equal(shouldPrompt({ ...base, nowMinutes: at(16), state: { prompts: MAX_WALK_NUDGES } }), false);
});

// ── Insights ─────────────────────────────────────────────────────
function history(days, fn) {
  const checkIns = {}, sessions = [];
  for (let i = 0; i < days; i++) {
    const day = addDays("2026-10-01", i);
    const { energy, session } = fn(i, day);
    checkIns[day] = { energy, sleep: "okay", body: [] };
    if (session) sessions.push({ date: day, ...session });
  }
  return { checkIns, sessions };
}

test("a pattern needs at least 6 occurrences", () => {
  // Swim every 5th day, next day energy high.
  const few = history(25, (i) => ({ energy: i % 5 === 1 ? 5 : 3, session: i % 5 === 0 ? { type: "swim", feel: "better" } : null }));
  assert.equal(feelPatterns(few.checkIns, few.sessions).length, 0);
  const many = history(40, (i) => ({ energy: i % 5 === 1 ? 5 : 3, session: i % 5 === 0 ? { type: "swim", feel: "better" } : null }));
  const texts = feelPatterns(many.checkIns, many.sessions).map((p) => p.text);
  assert.ok(texts.some((t) => t.includes("brighter the day after a swim")), texts.join(" | "));
  assert.ok(texts.some((t) => t.startsWith("Swims usually leave you feeling better")), texts.join(" | "));
});

test("no pattern when the difference isn't clear", () => {
  const h = history(60, (i) => ({ energy: 3, session: i % 3 === 0 ? { type: "walk", feel: "same" } : null }));
  assert.deepEqual(feelPatterns(h.checkIns, h.sessions), []);
});

test("a lower weekday shows up gently", () => {
  // 2026-10-01 is a Thursday; make Thursdays lower.
  const h = history(56, (i) => ({ energy: i % 7 === 0 ? 2 : 4 }));
  const texts = feelPatterns(h.checkIns, h.sessions).map((p) => p.text);
  assert.ok(texts.some((t) => t.startsWith("Thursdays usually start a little lower")), texts.join(" | "));
  for (const t of texts) for (const b of BANNED_PHRASES) assert.ok(!t.toLowerCase().includes(b));
});

test("energy series has a slot for every day, with gaps as null", () => {
  const s = energySeries({ "2026-12-01": { energy: 4 }, "2026-12-02": { energy: 2 } }, WED, 30);
  assert.equal(s.length, 30);
  assert.equal(s.at(-1).energy, 2);
  assert.equal(s.at(-3).energy, null);
});

test("movement mix counts each kind, most first", () => {
  const mix = movementMix([{ date: WED, type: "walk" }, { date: WED, type: "walk" }, { date: WED, type: "swim" }, { date: "2026-01-01", type: "swim" }], "2026-11-03", WED);
  assert.deepEqual(mix, [{ type: "walk", count: 2 }, { type: "swim", count: 1 }]);
});

test("strength progress: best set per day, hidden under 3 days, milestone on a new high", () => {
  const logs = [
    { date: "2026-11-01", exerciseId: "incline-db-press", weight: 15, reps: 12 },
    { date: "2026-11-01", exerciseId: "incline-db-press", weight: 20, reps: 8 },
    { date: "2026-11-05", exerciseId: "incline-db-press", weight: 20, reps: 12 },
    { date: "2026-11-09", exerciseId: "incline-db-press", weight: 25, reps: 8 },
    { date: "2026-11-09", exerciseId: "cable-row", weight: 40, reps: 10 },
  ];
  const p = strengthProgress(logs);
  assert.equal(p.length, 1);
  assert.deepEqual(p[0].points.map((x) => x.weight), [20, 20, 25]);
  assert.ok(p[0].milestone.includes("25 lb"));
});

test("monthly moments: favorite, outdoor time, strength highlight", () => {
  const sessions = [
    { date: "2026-12-01", type: "walk", minutes: 30 },
    { date: "2026-12-02", type: "walk", minutes: 20 },
    { date: "2026-12-03", type: "swim", minutes: 30 },
  ];
  const logs = [
    { date: "2026-12-01", exerciseId: "floor-press", weight: 15, reps: 10 },
    { date: "2026-12-08", exerciseId: "floor-press", weight: 20, reps: 10 },
  ];
  const m = monthlyMoments(sessions, logs, {}, "2026-12");
  assert.equal(m.favorite, "Outdoor walk");
  assert.equal(m.outdoorMinutes, 50);
  assert.ok(m.strength.includes("15 → 20"));
  assert.equal(monthlyMoments(sessions, logs, {}, "2026-11"), null);
});

// ── Learned preferences ──────────────────────────────────────────
test("preference scores: feeling better raises, swapping lowers", () => {
  const plans = {
    "2026-11-01": { result: { level: STEADY }, swappedAway: ["strength"] },
    "2026-11-02": { result: { level: STEADY }, swappedAway: [] },
  };
  const sessions = [
    { date: "2026-11-01", type: "swim", feel: "better", fromPlan: true },
    { date: "2026-11-02", type: "cardio", feel: "worse", fromPlan: true },
    { date: "2026-11-02", type: "walk", feel: "better", fromPlan: false },
  ];
  const s = preferenceScores(plans, sessions);
  assert.equal(s[STEADY].swim, 1);
  assert.equal(s[STEADY].strength, -0.3);
  assert.equal(s[STEADY].cardio, -1);
  assert.equal(s[STEADY].walk, undefined); // logged on her own, not a plan
});

test("learned preferences break ties for that level, never override safety", () => {
  const history = [
    { date: addDays(WED, -2), type: "strength", level: STEADY, template: "a" },
    { date: addDays(WED, -1), type: "strength", level: STEADY, template: "b" },
  ];
  const c = makeContext({ today: WED, checkIn: { energy: 3, sleep: "okay" }, history, preferencesByLevel: { 1: { swim: 2 } } });
  assert.equal(rankMovements(c, STEADY)[0], "swim");
  const gentle = makeContext({ today: WED, checkIn: { energy: 1, sleep: "tired" }, preferencesByLevel: { 0: { strength: 50 } } });
  assert.notEqual(makePlan(gentle).main.type, "strength");
});
