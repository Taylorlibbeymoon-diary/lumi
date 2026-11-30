/*
  Lumi — session templates (Step 4 in SPEC.md)
  ============================================
  Turns a movement type and a level into a concrete session, and keeps every
  strength move kind to the low back, knees and shoulders/neck.
*/

import { GENTLE, STEADY, STRONG } from "./vocab.js";
import { exercise, isLowerBody } from "./library.js";
import { flaggedJoints, lastStrengthTemplate } from "./context.js";

// ── Joint filtering ──────────────────────────────────────────────

/**
 * Allowed when it doesn't load any joint she flagged today, and loads her
 * protected joints at most 1 (unless she marked the move as fine).
 */
export function isAllowed(ex, ctx) {
  for (const joint of flaggedJoints(ctx)) if (ex.load[joint] > 0) return false;
  for (const joint of ctx.protectedJoints) {
    if (ex.load[joint] >= 2 && !ctx.movesMarkedFine.includes(ex.id)) return false;
  }
  return true;
}

/** First allowed move from a preference-ordered list, following gentler swaps if needed. */
function pick(ids, ctx, used) {
  for (const id of ids) {
    let current = exercise(id);
    for (let hops = 0; current && hops < 4; hops++) {
      if (!used.has(current.id) && isAllowed(current, ctx)) return current;
      current = current.swap ? exercise(current.swap) : null;
    }
  }
  return null;
}

// ── Strength ─────────────────────────────────────────────────────

const SLOTS = {
  a: [
    ["legs", ["box-squat", "goblet-squat", "low-step-up", "glute-bridge"]],
    ["pull", ["chest-supported-row", "cable-row", "single-arm-cable-row"]],
    ["glutes", ["cable-kickback", "db-hip-thrust", "glute-bridge"]],
    ["push", ["incline-db-press", "cable-chest-press", "floor-press"]],
    ["shoulders", ["face-pull", "reverse-fly", "lateral-raise"]],
    ["pull", ["straight-arm-pulldown", "db-curl"]],
  ],
  b: [
    ["glutes", ["db-hip-thrust", "cable-pull-through", "glute-bridge"]],
    ["pull", ["lat-pulldown-bar", "straight-arm-pulldown", "single-arm-cable-row"]],
    ["legs", ["low-step-up", "box-squat", "glute-bridge"]],
    ["push", ["floor-press", "incline-pushup", "cable-chest-press"]],
    ["shoulders", ["lateral-raise", "half-kneeling-press", "face-pull"]],
    ["glutes", ["cable-abduction", "side-lying-leg-lift"]],
  ],
};
const UPPER_FILLERS = ["face-pull", "triceps-pushdown", "cable-curl", "reverse-fly", "straight-arm-pulldown", "db-curl"];
const CORE_FINISHERS = ["dead-bug", "pallof-press", "bird-dog", "side-plank-knees"];
const WARMUPS = ["cat-cow", "hip-flexor-stretch", "band-pull-apart", "bird-dog"];
const COOLDOWNS = ["figure-four", "supine-twist", "childs-pose", "thread-the-needle", "hip-flexor-stretch"];

function moveItem(ex, sets, reps, rest) {
  const side = ex.unilateral ? " each side" : "";
  return {
    exerciseId: ex.id, name: ex.name, cue: ex.cues,
    detail: `${sets} × ${reps[0]}–${reps[1]}${side}`,
    sets, reps, restSeconds: rest,
  };
}

function mobility(ids, count, ctx, used) {
  const out = [];
  for (const id of ids) {
    if (out.length >= count) break;
    const ex = exercise(id);
    if (!ex || used.has(id) || !isAllowed(ex, ctx)) continue;
    used.add(id);
    out.push({ exerciseId: ex.id, name: ex.name, cue: ex.cues, detail: "45 sec", seconds: 45 });
  }
  return out;
}

export function strength(level, ctx) {
  const last = lastStrengthTemplate(ctx);
  const template = last === "a" ? "b" : "a";
  const soreLegs = ctx.checkIn.body.includes("soreLegs");
  const shortOnTime = ctx.checkIn.minutes <= 30;

  let moveCount = level === STRONG ? 5 : 4;
  const sets = level === GENTLE ? 2 : 3;
  const reps = level === STRONG ? [8, 12] : [10, 12];
  if (shortOnTime) moveCount = Math.min(moveCount, 4);
  const rest = level === GENTLE ? 75 : 60;

  const used = new Set();
  const main = [];
  const fillers = [...UPPER_FILLERS];
  for (const [group, ids] of SLOTS[template]) {
    if (main.length >= moveCount) break;
    let ex = null;
    if (soreLegs && isLowerBody(group)) {
      while (!ex && fillers.length) ex = pick([fillers.shift()], ctx, used);
    } else {
      ex = pick(ids, ctx, used);
    }
    if (!ex) continue;
    used.add(ex.id);
    // Steady: 3 sets on the first two moves, then 2 ("2–3 sets").
    const s = level === STEADY && main.length >= 2 ? 2 : sets;
    main.push(moveItem(ex, s, reps, rest));
  }

  const blocks = [];
  blocks.push({ title: "Warm-up", items: mobility(WARMUPS, level === GENTLE ? 3 : 2, ctx, used) });
  blocks.push({ title: "Main moves", items: main });
  if (level !== GENTLE) {
    const core = pick(CORE_FINISHERS, ctx, used);
    if (core) {
      used.add(core.id);
      blocks.push({ title: "Core finisher", items: [moveItem(core, 2, [8, 10], 30)] });
    }
  }
  const coolCount = level === GENTLE ? 3 : shortOnTime ? 1 : 2;
  blocks.push({ title: "Cool-down", items: mobility(COOLDOWNS, coolCount, ctx, used) });

  const minutes = level === STRONG ? (shortOnTime ? [30, 35] : [40, 45]) : level === STEADY ? [30, 40] : [30, 35];
  const label = `Full body ${template.toUpperCase()}`;
  return {
    type: "strength", level, template, minutes, blocks,
    title: soreLegs ? `${label} · upper-body focus` : label,
    note: level === GENTLE ? "Lighter weights today. Leave plenty in the tank." : null,
  };
}

// ── Cardio, swim, walk, Bikram ───────────────────────────────────

const item = (name, detail, extra = {}) => ({ name, detail, ...extra });
const MACHINE_NOTE = "Treadmill, bike or elliptical: your pick.";

export function cardio(level) {
  if (level === STRONG) return {
    type: "cardio", level, title: "Interval cardio", minutes: [30, 30], note: MACHINE_NOTE, blocks: [
      { title: "Warm-up", items: [item("Easy pace", "5 min", { seconds: 300 })] },
      { title: "Intervals", items: [item("1 min hard / 2 min easy", "6 rounds", {
        sets: 6, seconds: 180, cue: "Hard means breathy, not all-out.",
        intervals: [{ label: "Hard", seconds: 60 }, { label: "Easy", seconds: 120 }],
      })] },
      { title: "Cool-down", items: [item("Easy pace", "7 min", { seconds: 420 })] },
    ] };
  if (level === STEADY) return {
    type: "cardio", level, title: "Steady cardio", minutes: [30, 30], note: MACHINE_NOTE, blocks: [
      { title: "Steady", items: [item("Conversational pace", "30 min", { seconds: 1800, cue: "You could chat the whole time." })] },
    ] };
  return {
    type: "cardio", level, title: "Easy cardio", minutes: [20, 20], note: "An incline walk on the treadmill counts beautifully.", blocks: [
      { title: "Easy", items: [item("Easy pace or incline walk", "20 min", { seconds: 1200 })] },
    ] };
}

export function swim(level) {
  if (level === STRONG) return {
    type: "swim", level, title: "Lap sets", minutes: [35, 40], blocks: [
      { title: "Warm-up", items: [item("Easy laps", "4 laps")] },
      { title: "Main set", items: [item("2 laps strong, 20 sec rest", "6 rounds", { sets: 6, restSeconds: 20 })] },
      { title: "Cool-down", items: [item("Easy backstroke", "2 laps")] },
    ] };
  if (level === STEADY) return {
    type: "swim", level, title: "Steady laps", minutes: [30, 30], blocks: [
      { title: "Swim", items: [item("Steady laps, any stroke", "30 min", { seconds: 1800 })] },
    ] };
  return {
    type: "swim", level, title: "Easy swim", minutes: [15, 20], blocks: [
      { title: "Swim", items: [item("Easy laps and floating", "15–20 min", { seconds: 1080, cue: "Float whenever you like." })] },
    ] };
}

export function shortWalk(minutes) {
  return {
    type: "walk", level: GENTLE, title: "Sunshine walk", minutes: [Math.max(10, minutes - 10), minutes], blocks: [
      { title: "Walk", items: [item("Easy walk outside", `${minutes} min`, { seconds: minutes * 60, cue: "Look up, breathe, enjoy the light." })] },
    ] };
}

export function walk(level, minutesAvailable) {
  if (minutesAvailable <= 15) return shortWalk(15);
  if (level === STRONG) return {
    type: "walk", level, title: "Brisk outdoor walk", minutes: [40, 45], blocks: [
      { title: "Walk", items: [item("Brisk walk outside", "40–45 min", { seconds: 2520 })] },
    ] };
  if (level === STEADY) return {
    type: "walk", level, title: "Outdoor walk", minutes: [30, 30], blocks: [
      { title: "Walk", items: [item("Walk outside", "30 min", { seconds: 1800 })] },
    ] };
  return shortWalk(20);
}

export function bikram() {
  return {
    type: "bikram", level: STRONG, title: "Bikram class", minutes: [90, 90], blocks: [
      { title: "Class", items: [item("Bikram class", "90 min", { cue: "Hydrate before and after." })] },
      { title: "Later", items: [item("Short walk outside", "10–15 min", { seconds: 600 })] },
    ] };
}

export function buildSession(type, level, ctx) {
  switch (type) {
    case "strength": return strength(level, ctx);
    case "cardio": return cardio(level);
    case "swim": return swim(level);
    case "walk": return walk(level, ctx.checkIn.minutes);
    case "bikram": return bikram();
    default: return walk(level, ctx.checkIn.minutes);
  }
}

export const allItems = (session) => session.blocks.flatMap((b) => b.items);
export const mainMoves = (session) => session.blocks.find((b) => b.title === "Main moves")?.items ?? [];
