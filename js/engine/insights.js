/*
  Lumi — insights and learning
  ============================
  Friendly observations from her own data. A pattern only appears once it has
  happened at least 6 times and the difference is clear. No scores, grades or
  rankings: just observations, never instructions.
*/

import { MOVEMENTS } from "./vocab.js";
import { addDays, weekday } from "./dates.js";
import { exercise } from "./library.js";

export const MIN_OCCURRENCES = 6;
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

const NEXT_DAY_WORDS = {
  strength: "a strength session", cardio: "cardio", swim: "a swim", walk: "a walk outside", bikram: "Bikram",
};
const FEEL_WORDS = {
  strength: "Strength sessions", cardio: "Cardio sessions", swim: "Swims", walk: "Walks outside", bikram: "Bikram classes",
};

/**
 * @param checkIns  { "YYYY-MM-DD": { energy, ... } }
 * @param sessions  [{ date, type, feel }]
 * @returns         [{ id, text, n }]  friendly sentences, clearest first
 */
export function feelPatterns(checkIns, sessions) {
  const out = [];
  const days = Object.keys(checkIns).filter((d) => !checkIns[d].skipped);
  const baseline = avg(days.map((d) => checkIns[d].energy));

  for (const type of Object.keys(MOVEMENTS)) {
    // 1. Waking up brighter the day after
    const movedDays = [...new Set(sessions.filter((s) => s.type === type).map((s) => s.date))];
    const nextEnergy = movedDays.map((d) => checkIns[addDays(d, 1)]).filter((c) => c && !c.skipped).map((c) => c.energy);
    if (baseline != null && nextEnergy.length >= MIN_OCCURRENCES) {
      const diff = avg(nextEnergy) - baseline;
      if (diff >= 0.5) out.push({ id: `next-${type}`, n: nextEnergy.length, strength: diff,
        text: `You tend to wake up brighter the day after ${NEXT_DAY_WORDS[type]}.` });
    }
    // 2. Feeling better afterwards
    const feels = sessions.filter((s) => s.type === type && s.feel);
    if (feels.length >= MIN_OCCURRENCES) {
      const better = feels.filter((s) => s.feel === "better").length / feels.length;
      if (better >= 0.7) out.push({ id: `feel-${type}`, n: feels.length, strength: better,
        text: `${FEEL_WORDS[type]} usually leave you feeling better.` });
    }
  }

  // 3. A weekday that tends to start lower
  if (baseline != null) {
    for (let wd = 0; wd < 7; wd++) {
      const e = days.filter((d) => weekday(d) === wd).map((d) => checkIns[d].energy);
      if (e.length >= MIN_OCCURRENCES && avg(e) - baseline <= -0.7) {
        out.push({ id: `weekday-${wd}`, n: e.length, strength: baseline - avg(e),
          text: `${WEEKDAYS[wd]} usually start a little lower. Go gently on yourself.` });
      }
    }
  }
  return out.sort((a, b) => b.strength - a.strength);
}

/** Energy for each of the last `days` days (null where there was no check-in). */
export function energySeries(checkIns, endDay, days = 30) {
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(endDay, i - days + 1);
    const c = checkIns[day];
    return { day, energy: c && !c.skipped ? c.energy : null };
  });
}

/** How often each kind of movement happened in a period (her favorite ways to move). */
export function movementMix(sessions, fromDay, toDay) {
  const counts = {};
  for (const s of sessions) if (s.date >= fromDay && s.date <= toDay) counts[s.type] = (counts[s.type] ?? 0) + 1;
  return Object.entries(counts).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);
}

/**
 * For each lift she's logged on at least 3 different days: the weight of her
 * best set each day, plus a gentle milestone when the latest is a new high.
 */
export function strengthProgress(setLogs, minDays = 3) {
  const byExercise = {};
  for (const s of setLogs) {
    if (s.weight == null) continue;
    (byExercise[s.exerciseId] ??= {})[s.date] = Math.max(byExercise[s.exerciseId][s.date] ?? 0, s.weight);
  }
  const out = [];
  for (const [id, byDay] of Object.entries(byExercise)) {
    const points = Object.keys(byDay).sort().map((day) => ({ day, weight: byDay[day] }));
    if (points.length < minDays) continue;
    const ex = exercise(id);
    const last = points.at(-1);
    const before = Math.max(...points.slice(0, -1).map((p) => p.weight));
    const milestone = last.weight > before ? `First time at ${fmt(last.weight)} lb${ex ? ` on ${ex.name.toLowerCase()}` : ""}!` : null;
    out.push({ id, name: ex?.name ?? id, points, milestone });
  }
  return out.sort((a, b) => b.points.length - a.points.length);
}

const fmt = (w) => (Number.isInteger(w) ? String(w) : w.toFixed(1));

/** A short, warm monthly recap. No totals to beat. */
export function monthlyMoments(sessions, setLogs, checkIns, monthKey /* "2026-12" */) {
  const inMonth = sessions.filter((s) => s.date.startsWith(monthKey));
  if (!inMonth.length) return null;
  const mix = movementMix(inMonth, `${monthKey}-01`, `${monthKey}-31`);
  const outdoor = inMonth.filter((s) => s.type === "walk").reduce((m, s) => m + (s.minutes || 0), 0);
  const lifts = strengthProgress(setLogs.filter((s) => s.date.startsWith(monthKey)), 2)
    .map((l) => ({ ...l, gain: l.points.at(-1).weight - l.points[0].weight }))
    .filter((l) => l.gain > 0)
    .sort((a, b) => b.gain - a.gain);
  const pattern = feelPatterns(checkIns, sessions)[0] ?? null;
  return {
    favorite: mix[0] ? MOVEMENTS[mix[0].type]?.label ?? mix[0].type : null,
    outdoorMinutes: outdoor,
    strength: lifts[0] ? `${lifts[0].name}: ${fmt(lifts[0].points[0].weight)} → ${fmt(lifts[0].points.at(-1).weight)} lb` : null,
    pattern: pattern?.text ?? null,
  };
}

/**
 * Learned preferences (version 1, simple and explainable): a score per
 * movement type for each level. Doing a plan and feeling better raises it,
 * swapping away lowers it slightly, feeling worse lowers it more.
 * Scores only ever break ties in the plan engine.
 *
 * @param plans     { day: { result: { level, main: { type } }, swappedAway: [types] } }
 * @param sessions  [{ date, type, feel, fromPlan }]
 * @returns         { 0: { swim: 1.3, ... }, 1: {...}, 2: {...} }
 */
export function preferenceScores(plans, sessions) {
  const scores = { 0: {}, 1: {}, 2: {} };
  const add = (level, type, v) => { scores[level][type] = (scores[level][type] ?? 0) + v; };
  for (const [day, plan] of Object.entries(plans)) {
    const level = plan.result?.level;
    if (level == null) continue;
    for (const t of plan.swappedAway ?? []) add(level, t, -0.3);
    for (const s of sessions.filter((x) => x.date === day && x.fromPlan)) {
      add(level, s.type, s.feel === "better" ? 1 : s.feel === "worse" ? -1 : 0.3);
    }
  }
  return scores;
}
