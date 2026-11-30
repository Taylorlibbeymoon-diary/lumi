/*
  Lumi — plan inputs (Step 1 in SPEC.md)
  ======================================
  A "context" is everything the engine needs for one day:

  {
    today: "2026-12-02",
    checkIn: { energy: 1-5, mood, sleep: "rested|okay|tired", body: [tags],
               minutes: 15|30|45|60, sleepHours?, cycleDay?, cycleLength },
    history: [{ date, type, level, template? }],   // what she did recently
    bikramBookedToday, isWorkday, cycleSyncEnabled,
    protectedJoints: ["lowBack", ...], movesMarkedFine: [ids],
    preferences: { swim: 2, ... },                  // only breaks ties
    excludedTypes: [types she swapped away from today],
  }
*/

import { BODY_TAGS, STRONG, MOVEMENTS, cyclePhase } from "./vocab.js";
import { addDays, weekStart } from "./dates.js";

export function makeContext(fields) {
  return {
    history: [],
    bikramBookedToday: false,
    isWorkday: true,
    cycleSyncEnabled: true,
    protectedJoints: ["lowBack", "knees", "shouldersNeck"],
    movesMarkedFine: [],
    preferences: {},
    excludedTypes: [],
    ...fields,
    checkIn: {
      energy: 3, mood: null, sleep: "okay", body: [], minutes: 45,
      sleepHours: null, cycleDay: null, cycleLength: 28,
      ...fields.checkIn,
    },
  };
}

export const phaseOf = (ctx) =>
  ctx.cycleSyncEnabled ? cyclePhase(ctx.checkIn.cycleDay, ctx.checkIn.cycleLength) : null;

export const flaggedJoints = (ctx) =>
  BODY_TAGS.filter((t) => t.joint && ctx.checkIn.body.includes(t.key)).map((t) => t.joint);

/** Bikram and Strong-level sessions count as hard. */
export const isHard = (m) => m.type === "bikram" || (m.level === STRONG && m.type !== "walk");

export const movementsDaysAgo = (ctx, n) => {
  const day = addDays(ctx.today, -n);
  return ctx.history.filter((m) => m.date === day);
};

export const yesterdayWasHard = (ctx) => movementsDaysAgo(ctx, 1).some(isHard);
export const didYesterday = (ctx, type) => movementsDaysAgo(ctx, 1).some((m) => m.type === type);

export const wouldBeThirdInARow = (ctx, type) =>
  movementsDaysAgo(ctx, 1).some((m) => m.type === type) && movementsDaysAgo(ctx, 2).some((m) => m.type === type);

/** Movements this week (Monday start) before today. */
export function thisWeek(ctx) {
  const start = weekStart(ctx.today);
  return ctx.history.filter((m) => m.date >= start && m.date < ctx.today);
}

/** Workouts this week, counted at most once per day. Walks are movement, not workouts. */
export const workoutsThisWeek = (ctx) =>
  new Set(thisWeek(ctx).filter((m) => MOVEMENTS[m.type]?.countsAsWorkout).map((m) => m.date)).size;

export const strengthThisWeek = (ctx) => thisWeek(ctx).filter((m) => m.type === "strength").length;

export function lastStrengthTemplate(ctx) {
  const done = ctx.history.filter((m) => m.type === "strength").sort((a, b) => (a.date < b.date ? -1 : 1));
  return done.at(-1)?.template ?? null;
}
