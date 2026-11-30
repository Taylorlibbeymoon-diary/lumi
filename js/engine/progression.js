/*
  Lumi — strength progression
  ===========================
  From SPEC.md: if a move is logged "easy" at the top of the rep range twice in
  a row, suggest the next dumbbell or 2 more reps. "Hard" keeps or lowers the
  weight. Never increase on Gentle days. At 35 lb, progress with reps, slower
  tempo or single-arm/single-leg versions.
*/

import { GENTLE } from "./vocab.js";

export const DEFAULT_DUMBBELLS = [5, 8, 10, 12, 15, 17.5, 20, 25, 30, 35];

const fmt = (w) => (Number.isInteger(w) ? String(w) : w.toFixed(1));

/**
 * @param ex       the exercise from the library
 * @param sets     her logged sets: [{ date, weight, reps, feel }]
 * @param reps     today's range, e.g. [8, 12]
 * @param level    today's level
 * @returns        { kind, message, weight?, to?, reps? }
 */
export function advise(ex, sets, reps, level, dumbbells = DEFAULT_DUMBBELLS) {
  // One "top set" per day: heaviest weight, then most reps.
  const byDay = new Map();
  for (const s of sets) {
    const best = byDay.get(s.date);
    const better = !best || (s.weight ?? 0) > (best.weight ?? 0) ||
      ((s.weight ?? 0) === (best.weight ?? 0) && s.reps > best.reps);
    if (better) byDay.set(s.date, s);
  }
  const sessions = [...byDay.keys()].sort().map((d) => byDay.get(d));
  const last = sessions.at(-1);
  const previous = sessions.at(-2);

  if (!last) return { kind: "start", message: "Start with a weight that feels comfortable for every rep." };

  const keep = () => ({
    kind: "keep", weight: last.weight,
    message: last.weight != null ? `Stay with ${fmt(last.weight)} lb today.` : "Same as last time feels right.",
  });

  if (last.feel === "hard") {
    if (previous?.feel === "hard" && last.weight != null && ex.equipment === "dumbbell") {
      const lower = [...dumbbells].reverse().find((w) => w < last.weight);
      if (lower != null) return { kind: "lower", weight: last.weight, to: lower, message: `Let's ease to ${fmt(lower)} lb and enjoy it.` };
    }
    return keep();
  }

  const easyAtTop = (s) => s.feel === "easy" && s.reps >= reps[1];
  if (!easyAtTop(last) || !previous || !easyAtTop(previous) || (previous.weight ?? 0) !== (last.weight ?? 0)) return keep();
  if (level === GENTLE) return keep();

  if (ex.equipment === "dumbbell" && last.weight != null) {
    const next = dumbbells.find((w) => w > last.weight);
    if (next != null) return { kind: "increase", weight: last.weight, to: next, message: `You've made this look easy. Try ${fmt(next)} lb?` };
    if (last.reps < reps[1] + 4) return { kind: "addReps", weight: last.weight, reps: last.reps + 2, message: `Feeling easy? Try ${last.reps + 2} reps.` };
    return {
      kind: "variation", weight: last.weight,
      message: ex.unilateral ? "Try a slow 3-second lowering on every rep."
        : "Try a single-arm or single-leg version, or a slow 3-second lowering.",
    };
  }
  return { kind: "addReps", weight: last.weight, reps: last.reps + 2, message: `Feeling easy? Try ${last.reps + 2} reps.` };
}
