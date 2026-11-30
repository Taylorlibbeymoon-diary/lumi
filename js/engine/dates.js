/*
  Lumi — calendar days
  ====================
  Days are plain "YYYY-MM-DD" strings in your local time, so a day is a day
  wherever you are. Weeks start on Monday.
*/

export function dayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDay(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12); // noon avoids daylight-saving edge cases
}

export function addDays(key, n) {
  const date = parseDay(key);
  date.setDate(date.getDate() + n);
  return dayKey(date);
}

/** 0 = Sunday … 6 = Saturday */
export const weekday = (key) => parseDay(key).getDay();

/** The Monday on or before this day. */
export function weekStart(key) {
  const offset = (weekday(key) + 6) % 7;
  return addDays(key, -offset);
}

export function daysBetween(a, b) {
  return Math.round((parseDay(b) - parseDay(a)) / 86400000);
}
