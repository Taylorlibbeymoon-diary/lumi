/*
  Lumi — walk-break prompts
  =========================
  A web app can't send reminders while it's closed, so Lumi shows a soft
  "little walk?" card when you open it during work hours, if it's been a while.

  - Only on work days, between an hour after work starts and when work ends
  - At least 75 minutes since the last prompt or walk break
  - Never more than 4 prompts a day, and none once you pause for the day
*/

import { MAX_WALK_NUDGES } from "./plan.js";

export const PROMPT_GAP_MINUTES = 75;

export const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

/**
 * @param nowMinutes  minutes since midnight right now
 * @param state       today's { done, prompts, lastAt, paused } (lastAt in minutes since midnight)
 */
export function shouldPrompt({ nowMinutes, workStart, workEnd, isWorkday, target, state = {} }) {
  if (!isWorkday || !target || state.paused) return false;
  if ((state.prompts ?? 0) >= MAX_WALK_NUDGES) return false;
  const start = toMinutes(workStart), end = toMinutes(workEnd);
  if (nowMinutes < start + 60 || nowMinutes > end) return false;
  const since = state.lastAt ?? start;
  return nowMinutes - since >= PROMPT_GAP_MINUTES;
}

export const WALK_PROMPTS = [
  "Five-minute walk? A little fresh air does wonders.",
  "Time to stretch your legs? Even a lap around the block counts.",
  "A short walk to reset? Your hips will thank you.",
  "Little walk break? Look at the sky for a minute.",
];
