// Run with:  node --test
// Every rule from "How the daily plan is built" in SPEC.md has a test here.

import { test } from "node:test";
import assert from "node:assert/strict";

import { GENTLE, STEADY, STRONG, BODY_TAGS, SLEEP, TIMES, cyclePhase } from "../js/engine/vocab.js";
import { EXERCISES, exercise, maxLoad, totalLoad, isLowerBody } from "../js/engine/library.js";
import { makeContext, workoutsThisWeek } from "../js/engine/context.js";
import { addDays, weekStart, weekday } from "../js/engine/dates.js";
import { pickLevel, rankMovements, makePlan, swapPlan, gentlerPlan, NOT_TODAY_OFFER, MAX_WALK_NUDGES } from "../js/engine/plan.js";
import { strength, cardio, swim, walk, isAllowed, allItems, mainMoves } from "../js/engine/sessions.js";
import { BANNED_PHRASES } from "../js/engine/reason.js";
import { advise } from "../js/engine/progression.js";
import { pickVideo } from "../js/engine/yoga.js";

const WED = "2026-12-02"; // a Wednesday
const day = (n) => addDays(WED, n);
const ctx = (checkIn, extra = {}) => makeContext({ today: WED, checkIn, ...extra });
const level = (checkIn, extra) => pickLevel(ctx(checkIn, extra)).level;

// ── Dates ────────────────────────────────────────────────────────
test("dates: weeks start on Monday", () => {
  assert.equal(weekday(WED), 3);
  assert.equal(weekStart(WED), "2026-11-30");
  assert.equal(weekStart("2026-12-06"), "2026-11-30"); // Sunday
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

// ── Step 2: levels ───────────────────────────────────────────────
test("low energy is Gentle", () => {
  assert.equal(level({ energy: 2, sleep: "rested" }), GENTLE);
  assert.equal(level({ energy: 1, sleep: "rested" }), GENTLE);
});

test("tired or under 6 hours of sleep is Gentle", () => {
  assert.equal(level({ energy: 5, sleep: "tired" }), GENTLE);
  assert.equal(level({ energy: 5, sleep: "rested", sleepHours: 5.5 }), GENTLE);
});

test("energy 3 is Steady", () => assert.equal(level({ energy: 3, sleep: "rested" }), STEADY));

test("energy 4–5 and rested is Strong; okay sleep stays Steady", () => {
  assert.equal(level({ energy: 4, sleep: "rested" }), STRONG);
  assert.equal(level({ energy: 5, sleep: "okay" }), STEADY);
});

test("cramps or achy back make the day Gentle", () => {
  assert.equal(level({ energy: 5, sleep: "rested", body: ["cramps"] }), GENTLE);
  assert.equal(level({ energy: 5, sleep: "rested", body: ["achyBack"] }), GENTLE);
});

test("sore legs keeps the level but focuses on upper body or swimming", () => {
  const c = ctx({ energy: 4, sleep: "rested", body: ["soreLegs"] });
  assert.equal(pickLevel(c).level, STRONG);
  assert.ok(["swim", "strength"].includes(makePlan(c).main.type));
  const lower = mainMoves(strength(STRONG, c)).map((i) => exercise(i.exerciseId)).filter((e) => isLowerBody(e.muscle));
  assert.deepEqual(lower, []);
});

// ── Cycle nudge ──────────────────────────────────────────────────
test("cycle phases map from cycle day", () => {
  assert.equal(cyclePhase(1), "earlyPeriod");
  assert.equal(cyclePhase(3), "earlyPeriod");
  assert.equal(cyclePhase(4), "follicular");
  assert.equal(cyclePhase(14), "ovulation");
  assert.equal(cyclePhase(18), "earlyLuteal");
  assert.equal(cyclePhase(25), "lateLuteal");
  assert.equal(cyclePhase(29), "earlyPeriod");
  assert.equal(cyclePhase(0), null);
});

test("period days 1–3 lean one step gentler", () => {
  const d = pickLevel(ctx({ energy: 4, sleep: "rested", cycleDay: 2 }));
  assert.equal(d.checkInLevel, STRONG);
  assert.equal(d.level, STEADY);
  assert.equal(d.cycleNudge, "earlyPeriod");
});

test("late luteal leans gentler", () => assert.equal(level({ energy: 3, sleep: "okay", cycleDay: 25 }), GENTLE));

test("follicular can lift Steady to Strong", () => {
  const d = pickLevel(ctx({ energy: 3, sleep: "rested", cycleDay: 8 }));
  assert.equal(d.level, STRONG);
  assert.equal(d.cycleNudge, "follicular");
});

test("cycle never moves the level more than one step", () => {
  for (let cd = 1; cd <= 28; cd++)
    for (let e = 1; e <= 5; e++)
      for (const s of SLEEP) {
        const d = pickLevel(ctx({ energy: e, sleep: s.key, cycleDay: cd }));
        assert.ok(Math.abs(d.level - d.checkInLevel) <= 1);
      }
});

test("her check-in wins over the cycle", () => {
  const d = pickLevel(ctx({ energy: 2, sleep: "tired", cycleDay: 8 }));
  assert.equal(d.level, GENTLE);
  assert.equal(d.cycleNudge, null);
});

test("cycle sync can be turned off", () => {
  const d = pickLevel(ctx({ energy: 4, sleep: "rested", cycleDay: 2 }, { cycleSyncEnabled: false }));
  assert.equal(d.level, STRONG);
  assert.equal(d.cycleNudge, null);
});

// ── Step 3: main movement ────────────────────────────────────────
test("no two hard days in a row", () => {
  const p1 = makePlan(ctx({ energy: 5, sleep: "rested" }, { history: [{ date: day(-1), type: "bikram", level: STRONG }] }));
  assert.notEqual(p1.level, STRONG);
  assert.ok(p1.levelDecision.cappedAfterHardDay);
  const p2 = makePlan(ctx({ energy: 5, sleep: "rested" }, { history: [{ date: day(-1), type: "strength", level: STRONG, template: "a" }] }));
  assert.notEqual(p2.level, STRONG);
});

test("a strong walk yesterday isn't a hard day", () => {
  const p = makePlan(ctx({ energy: 5, sleep: "rested" }, { history: [{ date: day(-1), type: "walk", level: STRONG }] }));
  assert.equal(p.level, STRONG);
});

test("no same type three days running", () => {
  const history = [{ date: day(-1), type: "swim", level: STEADY }, { date: day(-2), type: "swim", level: STEADY }];
  const c = ctx({ energy: 2, sleep: "okay", body: ["soreLegs"] }, { history });
  assert.ok(!rankMovements(c, GENTLE).includes("swim"));
  assert.notEqual(makePlan(c).main.type, "swim");
});

test("Bikram day: Bikram, a short walk, restorative yoga", () => {
  const p = makePlan(ctx({ energy: 3, sleep: "okay" }, { bikramBookedToday: true }));
  assert.equal(p.main.type, "bikram");
  assert.equal(p.yogaStyles[0], "restorative");
  assert.ok(allItems(p.main).some((i) => i.name.toLowerCase().includes("walk")));
});

test("the lowest day still has a yes", () => {
  const p = makePlan(ctx({ energy: 1, sleep: "tired", body: ["cramps", "achyBack"], minutes: 15 }));
  assert.equal(p.level, GENTLE);
  assert.ok(["walk", "swim"].includes(p.main.type));
  assert.ok(p.main.minutes[1] <= 20);
});

test("after five workouts this week, rest day defaults to a walk", () => {
  const sunday = "2026-12-06";
  const types = ["strength", "cardio", "bikram", "swim", "strength"];
  const history = types.map((t, i) => ({ date: addDays("2026-11-30", i), type: t, level: STEADY, template: "a" }));
  const c = makeContext({ today: sunday, checkIn: { energy: 4, sleep: "rested" }, history });
  assert.equal(workoutsThisWeek(c), 5);
  assert.equal(makePlan(c).main.type, "walk");
});

test("aims for about two strength sessions a week", () => {
  assert.equal(makePlan(ctx({ energy: 3, sleep: "okay" })).main.type, "strength");
  const history = [{ date: day(-2), type: "strength", level: STEADY, template: "a" }, { date: day(-1), type: "cardio", level: STEADY }];
  assert.equal(makePlan(ctx({ energy: 3, sleep: "okay" }, { history })).main.type, "strength");
});

test("strength alternates full-body A and B", () => {
  const p = makePlan(ctx({ energy: 3, sleep: "okay" }, { history: [{ date: day(-3), type: "strength", level: STEADY, template: "a" }] }));
  assert.equal(p.main.type, "strength");
  assert.equal(p.main.template, "b");
});

test("learned preferences only break ties", () => {
  const history = [
    { date: day(-2), type: "strength", level: STEADY, template: "a" },
    { date: day(-1), type: "strength", level: STEADY, template: "b" },
  ];
  assert.deepEqual(rankMovements(ctx({ energy: 3, sleep: "okay" }, { history }), STEADY).slice(0, 2), ["cardio", "swim"]);
  assert.equal(rankMovements(ctx({ energy: 3, sleep: "okay" }, { history, preferences: { swim: 5 } }), STEADY)[0], "swim");
  // A huge preference for strength can't beat a gentle day.
  assert.notEqual(makePlan(ctx({ energy: 1, sleep: "tired" }, { preferences: { strength: 100 } })).main.type, "strength");
});

// ── Swap / Gentler / Not today ───────────────────────────────────
test("swap offers a different type at the same level", () => {
  const c = ctx({ energy: 3, sleep: "okay" });
  const p = makePlan(c);
  const s = swapPlan(p, c);
  assert.notEqual(s.main.type, p.main.type);
  assert.equal(s.level, p.level);
});

test("swapping again and again always offers something", () => {
  const c = ctx({ energy: 3, sleep: "okay" });
  let p = makePlan(c);
  const seen = new Set([p.main.type]);
  let excluded = [];
  for (let i = 0; i < 8; i++) {
    excluded = [...excluded, p.main.type];
    const next = swapPlan(p, { ...c, excludedTypes: excluded });
    assert.notEqual(next.main.type, p.main.type);
    seen.add(next.main.type);
    p = next;
    if (excluded.length >= 4) excluded = [];
  }
  assert.ok(seen.size >= 3);
});

test("gentler steps down, then shrinks to a short walk", () => {
  const c = ctx({ energy: 4, sleep: "rested" });
  const p = makePlan(c);
  assert.equal(p.level, STRONG);
  const g1 = gentlerPlan(p, c);
  assert.equal(g1.level, STEADY);
  assert.equal(g1.main.type, p.main.type);
  const g2 = gentlerPlan(g1, c);
  assert.equal(g2.level, GENTLE);
  const g3 = gentlerPlan(g2, c);
  assert.equal(g3.main.type, "walk");
  assert.ok(g3.main.minutes[1] <= 15);
});

test("the Not today offer is kind", () => {
  const t = NOT_TODAY_OFFER.toLowerCase();
  assert.ok(t.includes("10-minute walk"));
  for (const b of BANNED_PHRASES) assert.ok(!t.includes(b));
});

// ── Walk breaks, yoga, reasons ───────────────────────────────────
test("walk breaks are capped and zero on non-work days", () => {
  assert.ok(makePlan(ctx({ energy: 3, sleep: "okay" })).walkBreakTarget <= MAX_WALK_NUDGES);
  assert.equal(makePlan(ctx({ energy: 3, sleep: "okay" }, { isWorkday: false })).walkBreakTarget, 0);
});

test("yoga fits the day", () => {
  assert.equal(makePlan(ctx({ energy: 2, sleep: "okay", body: ["tightHips"] })).yogaStyles[0], "hips");
  assert.equal(makePlan(ctx({ energy: 3, sleep: "okay", body: ["achyBack"] })).yogaStyles[0], "backCare");
});

test("the why is warm and specific", () => {
  const p = makePlan(ctx({ energy: 2, sleep: "okay", body: ["tightHips"] }));
  assert.ok(p.reason.startsWith("Energy's low and your hips feel tight."), p.reason);
  assert.ok(p.reason.includes("tonight?"), p.reason);
});

test("reasons never use banned words and stay short", () => {
  for (let e = 1; e <= 5; e++)
    for (const s of SLEEP)
      for (const tag of BODY_TAGS)
        for (const cd of [null, 2, 8, 25]) {
          const p = makePlan(ctx({ energy: e, sleep: s.key, body: [tag.key], cycleDay: cd }));
          const t = p.reason.toLowerCase();
          for (const b of BANNED_PHRASES) assert.ok(!t.includes(b), `${b} in: ${p.reason}`);
          assert.ok(p.reason.length < 160, p.reason);
        }
});

test("every check-in combination produces a plan", () => {
  for (let e = 1; e <= 5; e++)
    for (const s of SLEEP)
      for (const m of TIMES)
        for (const tag of [null, ...BODY_TAGS.map((t) => t.key)]) {
          const p = makePlan(ctx({ energy: e, sleep: s.key, minutes: m, body: tag ? [tag] : [] }));
          assert.ok(allItems(p.main).length > 0);
          if (p.main.type === "strength") assert.ok(mainMoves(p.main).length >= 4);
        }
});

// ── Joints ───────────────────────────────────────────────────────
const strongMoves = (c, lvl = STRONG) => allItems(strength(lvl, c)).map((i) => exercise(i.exerciseId));

test("library has about 40 moves with unique ids", () => {
  assert.ok(EXERCISES.length >= 38);
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
});

test("every loaded move has a strictly gentler swap", () => {
  for (const e of EXERCISES) {
    if (e.swap) assert.ok(exercise(e.swap), `${e.id} swap ${e.swap} missing`);
    if (maxLoad(e) > 0) {
      const s = exercise(e.swap);
      assert.ok(s, `${e.name} has no gentler swap`);
      assert.ok(totalLoad(s) < totalLoad(e), `${e.name} → ${s.name}`);
    }
  }
});

test("by default, heavy joint loads are left out", () => {
  for (const lvl of [GENTLE, STEADY, STRONG])
    for (const e of strongMoves(ctx({ energy: 4, sleep: "rested" }), lvl)) assert.ok(maxLoad(e) <= 1, e.name);
});

test("a flagged joint gets zero load", () => {
  for (const lvl of [GENTLE, STEADY, STRONG])
    for (const e of strongMoves(ctx({ energy: 4, sleep: "rested", body: ["achyBack"] }), lvl)) assert.equal(e.load.lowBack, 0, e.name);
  for (const e of strongMoves(ctx({ energy: 4, sleep: "rested", body: ["achyKnees"] }))) assert.equal(e.load.knees, 0, e.name);
  for (const e of strongMoves(ctx({ energy: 4, sleep: "rested", body: ["stiffNeck"] }))) assert.equal(e.load.shouldersNeck, 0, e.name);
});

test("a move marked fine is allowed, except on a day that joint is flagged", () => {
  const goblet = exercise("goblet-squat");
  assert.ok(!isAllowed(goblet, ctx({ energy: 4 })));
  assert.ok(isAllowed(goblet, ctx({ energy: 4 }, { movesMarkedFine: ["goblet-squat"] })));
  assert.ok(!isAllowed(goblet, ctx({ energy: 4, body: ["achyKnees"] }, { movesMarkedFine: ["goblet-squat"] })));
});

test("session templates match SPEC.md", () => {
  const c = ctx({ energy: 4, sleep: "rested" });
  const strong = strength(STRONG, c);
  const sm = mainMoves(strong);
  assert.ok(sm.length >= 5 && sm.length <= 6);
  assert.ok(sm.every((i) => i.sets === 3 && i.reps[0] === 8 && i.reps[1] === 12));
  for (const t of ["Warm-up", "Core finisher", "Cool-down"]) assert.ok(strong.blocks.some((b) => b.title === t));

  const steady = mainMoves(strength(STEADY, c));
  assert.ok(steady.length >= 4 && steady.length <= 5);
  assert.ok(steady.every((i) => i.sets >= 2 && i.sets <= 3));

  const gentle = strength(GENTLE, c);
  assert.equal(mainMoves(gentle).length, 4);
  assert.ok(mainMoves(gentle).every((i) => i.sets === 2));
  assert.equal(gentle.blocks.find((b) => b.title === "Cool-down").items.length, 3);
  assert.ok(gentle.note);

  assert.deepEqual(cardio(STEADY).minutes, [30, 30]);
  assert.deepEqual(swim(GENTLE).minutes, [15, 20]);
  assert.deepEqual(walk(STRONG, 60).minutes, [40, 45]);
});

// ── Progression ──────────────────────────────────────────────────
const press = exercise("incline-db-press");
const S = (date, weight, reps, feel) => ({ date, weight, reps, feel });

test("progression: no history yet", () => assert.equal(advise(press, [], [8, 12], STEADY).kind, "start"));

test("progression: easy at the top twice → next dumbbell", () => {
  const a = advise(press, [S("2026-11-10", 20, 12, "easy"), S("2026-11-13", 20, 12, "easy")], [8, 12], STEADY);
  assert.equal(a.kind, "increase");
  assert.equal(a.to, 25);
});

test("progression: easy once, or not at the top, keeps", () => {
  assert.equal(advise(press, [S("2026-11-10", 20, 12, "justRight"), S("2026-11-13", 20, 12, "easy")], [8, 12], STEADY).kind, "keep");
  assert.equal(advise(press, [S("2026-11-10", 20, 10, "easy"), S("2026-11-13", 20, 10, "easy")], [8, 12], STEADY).kind, "keep");
});

test("progression: never increase on Gentle days", () => {
  assert.equal(advise(press, [S("2026-11-10", 20, 12, "easy"), S("2026-11-13", 20, 12, "easy")], [8, 12], GENTLE).kind, "keep");
});

test("progression: hard keeps, hard twice lowers", () => {
  assert.equal(advise(press, [S("2026-11-13", 25, 8, "hard")], [8, 12], STRONG).kind, "keep");
  const a = advise(press, [S("2026-11-10", 25, 8, "hard"), S("2026-11-13", 25, 7, "hard")], [8, 12], STRONG);
  assert.equal(a.kind, "lower");
  assert.equal(a.to, 20);
});

test("progression: at 35 lb, reps then a variation", () => {
  const a = advise(press, [S("2026-11-10", 35, 12, "easy"), S("2026-11-13", 35, 12, "easy")], [8, 12], STRONG);
  assert.equal(a.kind, "addReps");
  assert.equal(a.reps, 14);
  assert.equal(advise(press, [S("2026-11-10", 35, 16, "easy"), S("2026-11-13", 35, 16, "easy")], [8, 12], STRONG).kind, "variation");
});

test("progression: cable moves progress with reps", () => {
  const a = advise(exercise("cable-row"), [S("2026-11-10", 40, 12, "easy"), S("2026-11-13", 40, 12, "easy")], [8, 12], STEADY);
  assert.equal(a.kind, "addReps");
  assert.equal(a.reps, 14);
});

test("progression: uses the top set of each day", () => {
  const a = advise(press, [S("2026-11-10", 15, 12, "hard"), S("2026-11-10", 20, 12, "easy"), S("2026-11-13", 20, 12, "easy")], [8, 12], STEADY);
  assert.equal(a.kind, "increase");
});

// ── Yoga picker ──────────────────────────────────────────────────
test("yoga picker: best style match, then least recently used", () => {
  const videos = [
    { id: "1", title: "Power flow", minutes: 30, styles: ["vinyasa", "flow"] },
    { id: "2", title: "Yin hips", minutes: 25, styles: ["yin", "hips"], lastUsed: "2026-11-29" },
    { id: "3", title: "Deep hips", minutes: 20, styles: ["hips", "yin"], lastUsed: "2026-10-01" },
  ];
  assert.equal(pickVideo(videos, ["hips", "yin"]).id, "3");
  assert.equal(pickVideo(videos, ["vinyasa"]).id, "1");
  assert.equal(pickVideo([], ["yin"]), null);
});
