/*
  Lumi — planner
  ==============
  The bridge between what's saved on the phone and the plan engine.
  The engine itself (js/engine/) never touches storage.
*/

import { db, update, newId } from "./store.js";
import { dayKey, addDays, daysBetween, weekday } from "./engine/dates.js";
import { makeContext } from "./engine/context.js";
import { makePlan, swapPlan, gentlerPlan } from "./engine/plan.js";
import { shortWalk } from "./engine/sessions.js";
import { GENTLE } from "./engine/vocab.js";

export const today = () => dayKey();

/** Cycle day from her own logged period start. */
export function cycleDayOn(day) {
  const p = db().profile;
  if (!p.cycleSync || !p.lastPeriodStart) return null;
  const diff = daysBetween(p.lastPeriodStart, day);
  if (diff < 0) return null;
  return (diff % Math.max(21, p.cycleLength)) + 1;
}

export const checkInFor = (day = today()) => db().checkIns[day] ?? null;
export const planFor = (day = today()) => db().plans[day] ?? null;
export const bikramOn = (day = today()) => db().bikram.find((b) => b.date === day && b.status !== "skipped") ?? null;

export function saveCheckIn(fields, day = today()) {
  update((d) => {
    d.checkIns[day] = {
      energy: 3, mood: null, sleep: "okay", body: [], minutes: 45, note: "",
      sleepHours: null, skipped: false,
      ...fields,
      cycleDay: cycleDayOn(day),
      savedAt: new Date().toISOString(),
    };
  });
}

function contextFor(day, excluded = []) {
  const d = db();
  const p = d.profile;
  const c = d.checkIns[day];
  const since = addDays(day, -10);
  const history = d.sessions
    .filter((s) => s.date >= since && s.date < day)
    .map((s) => ({ date: s.date, type: s.type, level: s.level, template: s.template }));
  return makeContext({
    today: day,
    checkIn: { ...c, cycleLength: p.cycleLength },
    history,
    bikramBookedToday: !!bikramOn(day),
    isWorkday: p.workdays.includes(weekday(day)),
    cycleSyncEnabled: p.cycleSync,
    protectedJoints: p.protectedJoints,
    movesMarkedFine: p.movesMarkedFine,
    preferences: {}, // learned preferences arrive in phase 9
    excludedTypes: excluded,
  });
}

export function makeTodaysPlan(day = today()) {
  if (!checkInFor(day)) return null;
  const result = makePlan(contextFor(day));
  update((d) => { d.plans[day] = { result, response: "pending", swappedAway: [] }; });
  return planFor(day);
}

export function swap(day = today()) {
  const plan = planFor(day);
  if (!plan) return;
  const next = swapPlan(plan.result, contextFor(day, plan.swappedAway));
  update((d) => {
    const p = d.plans[day];
    p.swappedAway = [...p.swappedAway, plan.result.main.type];
    if (new Set(p.swappedAway).size >= 4) p.swappedAway = [plan.result.main.type];
    p.result = next;
    p.response = "swapped";
  });
}

export function gentler(day = today()) {
  const plan = planFor(day);
  if (!plan) return;
  const next = gentlerPlan(plan.result, contextFor(day));
  update((d) => { d.plans[day].result = next; d.plans[day].response = "gentler"; });
}

/** She took the 10-minute alternative after "Not today". */
export function acceptShortAlternative(day = today()) {
  update((d) => {
    const p = d.plans[day];
    p.result = {
      ...p.result,
      level: GENTLE,
      main: shortWalk(10),
      reason: "A little fresh air still counts. Ten easy minutes, whenever suits you.",
    };
    p.response = "gentler";
  });
}

export function notToday(day = today()) {
  update((d) => { d.plans[day].response = "notToday"; });
}

export function undoNotToday(day = today()) {
  update((d) => { d.plans[day].response = "pending"; });
}

export function logSession({ type, level, minutes, feel = null, place = "", note = "", template = null, fromPlan = false }, day = today()) {
  update((d) => {
    d.sessions.push({ id: newId(), date: day, type, level, minutes, feel, place, note, template, fromPlan, at: new Date().toISOString() });
    if (fromPlan && d.plans[day]) d.plans[day].response = "accepted";
  });
}

export const setLogsFor = (exerciseId) =>
  db().setLogs.filter((s) => s.exerciseId === exerciseId);
