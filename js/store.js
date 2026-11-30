/*
  Lumi — on-phone storage
  =======================
  Everything lives in this phone's browser storage (localStorage), inside the
  Lumi home-screen app. Nothing ever goes to the internet.

  Shape of what's saved:
  {
    profile:  { name, workStart, workEnd, workdays, yogaReminder, protectedJoints,
                movesMarkedFine, places, dumbbells, cycleSync, cycleLength,
                lastPeriodStart, voice },
    checkIns: { "2026-12-02": { energy, mood, sleep, body, minutes, note, sleepHours, cycleDay, skipped } },
    plans:    { "2026-12-02": { result, response, swappedAway, yoga: { shown: [ids], styleShift, skipped } } },
    sessions: [ { id, date, type, level, minutes, feel, place, note, template, fromPlan } ],
    setLogs:  [ { id, sessionId, date, exerciseId, weight, reps, feel } ],
    videos:   [ { id, url, title, minutes, styles, favorite, timesUsed, lastUsed } ],
    bikram:   [ { id, date, time, status } ],
    favorites: [ exercise ids ],
    walkBreaks: { "2026-12-02": { done, prompts, lastAt, paused } },
  }
*/

import { DEFAULT_DUMBBELLS } from "./engine/progression.js";

const KEY = "lumi-v1";

export const DEFAULT_PROFILE = {
  name: "",
  workStart: "09:00",
  workEnd: "17:00",
  workdays: [1, 2, 3, 4, 5], // 0 = Sunday … 6 = Saturday
  yogaReminder: "20:00",
  protectedJoints: ["lowBack", "knees", "shouldersNeck"],
  movesMarkedFine: [],
  places: [
    "Condo gym: dumbbells up to 35 lb, cable station (handles, bar), ankle straps",
    "Condo cardio: treadmill, bike, elliptical",
    "Condo pool: laps",
    "Outdoors: walks",
    "Bikram studio: 9:00am or 11:30am classes",
    "Other gym: full gym (occasional)",
  ],
  dumbbells: DEFAULT_DUMBBELLS,
  cycleSync: true,
  cycleLength: 28,
  lastPeriodStart: null,
  voice: true,
};

function empty() {
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE },
    checkIns: {},
    plans: {},
    sessions: [],
    setLogs: [],
    videos: [],
    bikram: [],
    favorites: [],
    walkBreaks: {},
    lastKeepsake: null,
  };
}

let data = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw);
    const base = empty();
    return { ...base, ...parsed, profile: { ...base.profile, ...parsed.profile } };
  } catch {
    return empty();
  }
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    console.warn("Lumi couldn't save", err);
    return false;
  }
}

/** Read-only view of everything. Change things through the functions below, then they save. */
export const db = () => data;

export function update(fn) {
  fn(data);
  save();
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/** Ask the browser to keep Lumi's storage even when the phone is low on space. */
export async function askToPersist() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch { /* not supported: fine */ }
}

// ── Keepsake (backup) ────────────────────────────────────────────

export function keepsakeJSON() {
  return JSON.stringify({ app: "lumi", savedAt: new Date().toISOString(), data }, null, 1);
}

export function restoreKeepsake(text) {
  const parsed = JSON.parse(text);
  if (parsed?.app !== "lumi" || !parsed.data) throw new Error("That file isn't a Lumi keepsake.");
  const base = empty();
  data = { ...base, ...parsed.data, profile: { ...base.profile, ...parsed.data.profile } };
  save();
}
