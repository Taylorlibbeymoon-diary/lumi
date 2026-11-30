/*
  Lumi — the daily plan engine
  ============================
  The transparent rules from SPEC.md, "How the daily plan is built".
  Same inputs always give the same plan. Safety rules run first;
  learned preferences only break ties.
*/

import { GENTLE, STEADY, STRONG } from "./vocab.js";
import {
  phaseOf, yesterdayWasHard, didYesterday, wouldBeThirdInARow,
  workoutsThisWeek, strengthThisWeek,
} from "./context.js";
import { buildSession, shortWalk } from "./sessions.js";
import { writeReason } from "./reason.js";

export const WEEKLY_WORKOUTS = [4, 5];
export const WEEKLY_STRENGTH = 2;
export const MAX_WALK_NUDGES = 4;
export const NOT_TODAY_OFFER = "How about a 10-minute walk or a little stretch instead? Either way is completely fine.";

// ── Step 2: level ────────────────────────────────────────────────

export function pickLevel(ctx) {
  const c = ctx.checkIn;
  let level;
  let hardTrigger = false; // a check-in signal the cycle nudge must not override

  const shortSleep = (c.sleepHours ?? 8) < 6;
  if (c.energy <= 2 || c.sleep === "tired" || shortSleep) {
    level = GENTLE;
    hardTrigger = true;
  } else if (c.energy >= 4 && c.sleep === "rested") {
    level = STRONG;
  } else {
    level = STEADY;
  }

  if (c.body.includes("cramps") || c.body.includes("achyBack")) {
    level = GENTLE;
    hardTrigger = true;
  }
  // Sore legs keeps the level; the movement choice handles the focus.

  const checkInLevel = level;
  let cycleNudge = null;
  const phase = phaseOf(ctx);
  if (!hardTrigger && phase) {
    if ((phase === "earlyPeriod" || phase === "lateLuteal") && level > GENTLE) {
      level -= 1;
      cycleNudge = phase;
    } else if ((phase === "follicular" || phase === "ovulation") && level === STEADY && c.energy >= 3 && c.sleep !== "tired") {
      level = STRONG;
      cycleNudge = phase;
    }
  }
  return { level, checkInLevel, cycleNudge, cappedAfterHardDay: false };
}

// ── Step 3: main movement ────────────────────────────────────────

/** Every movement type she could do today, best first. */
export function rankMovements(ctx, level) {
  if (ctx.bikramBookedToday && !ctx.excludedTypes.includes("bikram")) return ["bikram", "walk", "swim"];

  const c = ctx.checkIn;
  const phase = phaseOf(ctx);
  const done = workoutsThisWeek(ctx);
  const restDay = done >= WEEKLY_WORKOUTS[1];
  const targetMet = done >= WEEKLY_WORKOUTS[0];
  const has = (tag) => c.body.includes(tag);

  let candidates = ["strength", "cardio", "swim", "walk"]
    .filter((t) => !ctx.excludedTypes.includes(t))
    .filter((t) => !wouldBeThirdInARow(ctx, t));
  if (c.minutes <= 15) candidates = candidates.filter((t) => t !== "strength" && t !== "cardio");
  if (candidates.length === 0) candidates = ["walk"]; // every day has a yes

  function score(t) {
    let s = 0;
    if (t === "strength") {
      s = 3;
      if (strengthThisWeek(ctx) >= WEEKLY_STRENGTH) s -= 2;
      if (didYesterday(ctx, "strength")) s -= 3;
      if (level === GENTLE) s -= 3;
      if (phase === "follicular" || phase === "ovulation") s += 1;
      if (phase === "lateLuteal") s -= 1;
      if (has("feelingStrong")) s += 1;
    } else if (t === "cardio") {
      s = 2;
      if (level === GENTLE) s -= 2;
      if (has("cramps") || has("bloated")) s -= 1;
    } else if (t === "swim") {
      s = 2;
      if (has("soreLegs")) s += 2;
      if (level === GENTLE) s += 1;
      if (phase === "lateLuteal" || phase === "earlyPeriod") s += 1;
      if (has("achyBack") || has("achyKnees")) s += 1;
    } else if (t === "walk") {
      s = 1;
      if (level === GENTLE) s += 3;
      if (targetMet) s += 1;
      if (c.minutes <= 15) s += 2;
      if (phase === "lateLuteal") s += 1;
      if (has("tightHips")) s += 1;
    }
    // Rest from workouts doesn't mean nothing: a walk (or easy swim) is the default.
    if (restDay && (t === "strength" || t === "cardio")) s -= 4;
    if (restDay && t === "walk") s += 4;
    return s;
  }

  const order = ["strength", "cardio", "swim", "walk"];
  // Learned preferences for this level when there are any, else the general ones.
  const prefs = ctx.preferencesByLevel?.[level] ?? ctx.preferences;
  return candidates.sort((a, b) => {
    const d = score(b) - score(a);
    if (d !== 0) return d;
    // Ties: learned preferences, then a fixed order so results are stable.
    const p = (prefs[b] ?? 0) - (prefs[a] ?? 0);
    if (p !== 0) return p;
    return order.indexOf(a) - order.indexOf(b);
  });
}

// ── Yoga and walk breaks ─────────────────────────────────────────

export function yogaStyles(ctx, level, mainType) {
  const c = ctx.checkIn;
  const styles = [];
  const add = (s) => { if (!styles.includes(s)) styles.push(s); };
  const phase = phaseOf(ctx);

  if (mainType === "bikram") { add("restorative"); add("yin"); }
  if (c.body.includes("achyBack")) add("backCare");
  if (c.body.includes("tightHips")) add("hips");
  if (phase === "lateLuteal" || phase === "earlyPeriod" || c.body.includes("cramps")) add("restorative");
  if (c.mood === "anxious" || c.mood === "restless") add("yin");

  if (level === GENTLE) { add("yin"); add("restorative"); }
  else if (level === STEADY) { add("flow"); add("hips"); }
  else {
    if (mainType === "strength") { add("hips"); add("yin"); }
    add("vinyasa"); add("flow");
  }
  return styles;
}

export function walkBreakTarget(ctx, mainType) {
  if (!ctx.isWorkday) return 0;
  if (mainType === "bikram") return 2; // class plus a short walk is plenty
  return Math.min(MAX_WALK_NUDGES, 3);
}

function assemble(ctx, decision, session, alternatives) {
  const yoga = yogaStyles(ctx, decision.level, session.type);
  return {
    level: decision.level,
    main: session,
    alternatives,
    walkBreakTarget: walkBreakTarget(ctx, session.type),
    yogaStyles: yoga,
    reason: writeReason(ctx, decision, session, yoga[0]),
    levelDecision: decision,
  };
}

// ── Public: make, swap, gentler ──────────────────────────────────

export function makePlan(ctx) {
  const decision = pickLevel(ctx);
  const ranked = rankMovements(ctx, decision.level);
  const mainType = ranked[0] ?? "walk";

  // No two hard days in a row: a Strong session after a hard day is capped at Steady.
  if (yesterdayWasHard(ctx) && decision.level === STRONG && mainType !== "bikram") {
    decision.level = STEADY;
    decision.cappedAfterHardDay = true;
  }
  return assemble(ctx, decision, buildSession(mainType, decision.level, ctx), ranked.slice(1));
}

/** "Swap": the next best movement type, keeping today's level. */
export function swapPlan(plan, ctx) {
  const next = { ...ctx, excludedTypes: [...new Set([...ctx.excludedTypes, plan.main.type])] };
  let alternatives = plan.alternatives.filter((t) => !next.excludedTypes.includes(t));
  if (alternatives.length === 0) {
    // Everything has been swapped away once: start over, never repeating the current one.
    next.excludedTypes = [plan.main.type];
    alternatives = rankMovements(next, plan.level);
  }
  const type = alternatives[0] ?? "walk";
  const decision = { ...plan.levelDecision, level: plan.level };
  return assemble(next, decision, buildSession(type, plan.level, next), alternatives.slice(1));
}

/** "Make it gentler": same movement one level down; at Gentle, a short sunshine walk. */
export function gentlerPlan(plan, ctx) {
  if (plan.level === GENTLE) {
    const session = shortWalk(plan.main.type === "walk" ? 10 : 15);
    return assemble(ctx, { ...plan.levelDecision, level: GENTLE }, session,
      ["swim"].filter((t) => t !== plan.main.type));
  }
  const level = plan.level - 1;
  return assemble(ctx, { ...plan.levelDecision, level }, buildSession(plan.main.type, level, ctx), plan.alternatives);
}
