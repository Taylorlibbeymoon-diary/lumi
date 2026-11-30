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
import { shouldPrompt } from "./engine/walks.js";
import { preferenceScores } from "./engine/insights.js";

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
    // "My period started today": remember the one before, so un-tapping can undo it.
    if (fields.periodStarted && d.profile.lastPeriodStart !== day) {
      d.profile.previousPeriodStart = d.profile.lastPeriodStart;
      d.profile.lastPeriodStart = day;
    } else if (fields.periodStarted === false && d.profile.lastPeriodStart === day) {
      d.profile.lastPeriodStart = d.profile.previousPeriodStart ?? null;
    }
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
    preferences: {},
    preferencesByLevel: preferenceScores(d.plans, d.sessions), // learned; only breaks ties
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

export function logSession({ type, level, minutes, feel = null, place = "", note = "", template = null, fromPlan = false, sets = [] }, day = today()) {
  const id = newId();
  update((d) => {
    d.sessions.push({ id, date: day, type, level, minutes, feel, place, note, template, fromPlan, at: new Date().toISOString() });
    for (const s of sets) d.setLogs.push({ id: newId(), sessionId: id, date: day, ...s });
    if (fromPlan && d.plans[day]) d.plans[day].response = "accepted";
    // A Bikram session means today's planned class happened.
    if (type === "bikram") {
      const cls = d.bikram.find((b) => b.date === day && b.status === "planned");
      if (cls) cls.status = "went";
    }
  });
  return id;
}

export const sessionById = (id) => db().sessions.find((s) => s.id === id) ?? null;

export function updateSession(id, fields) {
  update((d) => {
    const s = d.sessions.find((x) => x.id === id);
    if (s) Object.assign(s, fields);
  });
}

/** Removes a logged session (and its sets). If it was today's plan, the plan is open again. */
export function deleteSession(id) {
  update((d) => {
    const s = d.sessions.find((x) => x.id === id);
    if (!s) return;
    d.sessions = d.sessions.filter((x) => x.id !== id);
    d.setLogs = d.setLogs.filter((x) => x.sessionId !== id);
    const plan = d.plans[s.date];
    if (s.fromPlan && plan && !d.sessions.some((x) => x.date === s.date && x.fromPlan)) plan.response = "pending";
  });
}

// ── Bikram classes ───────────────────────────────────────────────

export const upcomingBikram = (from = today()) =>
  db().bikram.filter((b) => b.date >= addDays(from, -6)).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));

/** Today's plan follows a newly booked (or removed) class, unless she's already moved today. */
function refreshPlanFor(day) {
  if (day !== today() || !checkInFor(day)) return;
  const plan = planFor(day);
  const movedToday = db().sessions.some((s) => s.date === day && s.fromPlan);
  if (!movedToday && (!plan || plan.response !== "notToday")) makeTodaysPlan(day);
}

export function addBikram(day, time) {
  const id = newId();
  update((d) => {
    d.bikram = d.bikram.filter((b) => !(b.date === day && b.time === time));
    d.bikram.push({ id, date: day, time, status: "planned" });
  });
  refreshPlanFor(day);
  return id;
}

export function deleteBikram(id) {
  const cls = db().bikram.find((b) => b.id === id);
  update((d) => { d.bikram = d.bikram.filter((b) => b.id !== id); });
  if (cls) refreshPlanFor(cls.date);
}

/** "went" also logs the class as a workout; "skipped" is shown kindly as "not this time". */
export function setBikramStatus(id, status) {
  const cls = db().bikram.find((b) => b.id === id);
  if (!cls) return;
  update(() => { cls.status = status; });
  if (status === "went" && !db().sessions.some((s) => s.date === cls.date && s.type === "bikram")) {
    logSession({ type: "bikram", level: 2, minutes: 90, fromPlan: cls.date === today() }, cls.date);
  }
  if (status === "skipped") refreshPlanFor(cls.date);
}

// ── Tonight's yoga: Swap and Not today ───────────────────────────

const yogaState = (p) => (p.yoga ??= { shown: [], styleShift: 0, skipped: false });

/** Remembers which video is showing, so Swap can move on to the next one. */
export function noteYogaShown(videoId, day = today()) {
  const plan = planFor(day);
  if (!plan || !videoId) return;
  const y = plan.yoga ?? {};
  if ((y.shown ?? []).at(-1) === videoId) return;
  update((d) => { const s = yogaState(d.plans[day]); s.shown = [...s.shown, videoId]; });
}

export function yogaSwap(day = today()) {
  update((d) => {
    const s = yogaState(d.plans[day]);
    s.styleShift += 1;
    s.skipped = false;
    // Once every video has had a turn, start the round again.
    if (d.videos.length && s.shown.length >= d.videos.length) s.shown = s.shown.slice(-1);
  });
}

export function yogaNotToday(day = today()) {
  update((d) => { yogaState(d.plans[day]).skipped = true; });
}

export function yogaUndo(day = today()) {
  update((d) => { yogaState(d.plans[day]).skipped = false; });
}

export const setLogsFor = (exerciseId) =>
  db().setLogs.filter((s) => s.exerciseId === exerciseId);

// ── Walk breaks ──────────────────────────────────────────────────

const minutesNow = (date = new Date()) => date.getHours() * 60 + date.getMinutes();

export const walkState = (day = today()) => db().walkBreaks[day] ?? { done: 0, prompts: 0, lastAt: null, paused: false, active: false };

function editWalk(fn, day = today()) {
  update((d) => {
    d.walkBreaks[day] ??= { done: 0, prompts: 0, lastAt: null, paused: false, active: false };
    fn(d.walkBreaks[day]);
  });
}

/** True when the "little walk?" card should show. Counts as one prompt the first time it appears. */
export function walkPromptActive(now = new Date()) {
  const day = dayKey(now);
  const state = walkState(day);
  if (state.active) return !state.paused;
  const plan = planFor(day);
  const p = db().profile;
  const show = shouldPrompt({
    nowMinutes: minutesNow(now), workStart: p.workStart, workEnd: p.workEnd,
    isWorkday: p.workdays.includes(weekday(day)), target: plan?.result.walkBreakTarget ?? 0, state,
  });
  if (show) editWalk((w) => { w.active = true; w.prompts += 1; }, day);
  return show;
}

export function walkDone(now = new Date()) {
  editWalk((w) => { w.done += 1; w.active = false; w.lastAt = minutesNow(now); }, dayKey(now));
}

export function walkNotNow(now = new Date()) {
  editWalk((w) => { w.active = false; w.lastAt = minutesNow(now); }, dayKey(now));
}

export function walkPauseToggle(day = today()) {
  editWalk((w) => { w.paused = !w.paused; w.active = false; }, day);
}
