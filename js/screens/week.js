/*
  Lumi — Week
  ===========
  A soft 7-day strip, your Bikram classes, and this week's moments.
  Days with nothing simply stay quiet; there is no "missed" anything.
*/

import { db } from "../store.js";
import { MOVEMENTS, FEEL_AFTER } from "../engine/vocab.js";
import { addDays, weekStart, parseDay } from "../engine/dates.js";
import { BIKRAM_TIMES, googleCalendarLink, timeLabel } from "../engine/calendar.js";
import { today, upcomingBikram } from "../planner.js";
import { esc } from "../ui.js";

const niceDay = (day) => {
  if (day === today()) return "Today";
  if (day === addDays(today(), 1)) return "Tomorrow";
  return parseDay(day).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
};

const timeZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return null; } };

export function renderWeek() {
  const d = db();
  const start = weekStart(today());
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const thisWeek = d.sessions.filter((s) => s.date >= start && s.date <= days[6]);

  const strip = days.map((day) => {
    const done = d.sessions.filter((s) => s.date === day);
    const bikram = d.bikram.some((b) => b.date === day && b.status === "planned") && !done.some((s) => s.type === "bikram");
    const date = parseDay(day);
    return `
      <div class="day ${day === today() ? "is-today" : ""}">
        <span class="day-name">${date.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
        <span class="day-num">${date.getDate()}</span>
        <span class="dots">
          ${done.slice(0, 3).map((s) => `<i class="dot tint-bg-${s.type}" title="${esc(MOVEMENTS[s.type]?.label)}"></i>`).join("")}
          ${bikram ? `<i class="dot ring tint-border-bikram" title="Bikram planned"></i>` : ""}
        </span>
      </div>`;
  }).join("");

  const moments = thisWeek.length
    ? `<ul class="plain-list">${[...thisWeek].reverse().map((s) => `
        <li><button type="button" class="done-row list-button" data-action="edit-session" data-value="${esc(s.id)}">
          <span>${MOVEMENTS[s.type]?.icon ?? "🌿"} ${esc(MOVEMENTS[s.type]?.label ?? s.type)}
            <span class="muted small"> · ${parseDay(s.date).toLocaleDateString(undefined, { weekday: "long" })}</span></span>
          <span>${s.feel ? FEEL_AFTER.find((f) => f.key === s.feel)?.emoji ?? "" : ""} ›</span>
        </button></li>`).join("")}</ul>`
    : `<p class="muted">Your week is wide open. Every bit of movement will show up here.</p>`;

  return `
    <header class="screen-head"><h1>This week</h1></header>
    <article class="card"><div class="strip">${strip}</div></article>
    ${bikramCard()}
    <article class="card"><h3>Moments</h3>${moments}</article>`;
}

function bikramCard() {
  const classes = upcomingBikram().filter((b) => b.date >= today() || b.status !== "planned");
  const upcoming = classes.filter((b) => b.date >= today());
  const recent = classes.filter((b) => b.date < today()).slice(-3);
  const row = (b) => {
    const past = b.date < today();
    const status = b.status === "went" ? "Went 🌟" : b.status === "skipped" ? "Not this time" : "";
    return `
      <li class="class-row">
        <div>
          <strong>${esc(niceDay(b.date))}</strong> <span class="muted">· ${esc(timeLabel(b.time))}</span>
          ${status ? `<p class="muted small">${status}</p>` : ""}
        </div>
        <div class="class-buttons">
          ${b.status === "planned" && !past ? `
            <a class="soft small-pill" href="${esc(googleCalendarLink(b.date, b.time, timeZone()))}" target="_blank" rel="noopener">📅 Google Calendar</a>` : ""}
          <button type="button" class="icon-button small" data-action="bikram-menu" data-value="${esc(b.id)}" aria-label="Options">⋯</button>
        </div>
      </li>`;
  };
  return `
    <article class="card">
      <h3>🔥 Bikram classes</h3>
      ${upcoming.length ? `<ul class="plain-list">${upcoming.map(row).join("")}</ul>`
        : `<p class="muted small">No classes booked. Two or three a week feels lovely.</p>`}
      ${recent.length ? `<p class="muted small spaced">Recently</p><ul class="plain-list">${recent.map(row).join("")}</ul>` : ""}
      <button type="button" class="primary tint-bg-bikram" data-action="open-add-bikram">＋ Add a class</button>
    </article>`;
}

export function addBikramSheet() {
  const options = Array.from({ length: 14 }, (_, i) => addDays(today(), i));
  return `
    <h2>Add a Bikram class</h2>
    <form id="bikram-form" class="form">
      <label>Day
        <select name="date">
          ${options.map((d, i) => `<option value="${d}" ${i === 1 ? "selected" : ""}>${esc(niceDay(d))}</option>`).join("")}
        </select>
      </label>
      <fieldset class="segmented">
        <legend>Class</legend>
        ${BIKRAM_TIMES.map((t, i) => `<label><input type="radio" name="time" value="${t}" ${i === 0 ? "checked" : ""}><span>${timeLabel(t)}</span></label>`).join("")}
      </fieldset>
      <button type="submit" class="primary tint-bg-bikram">Add class</button>
    </form>`;
}

/** After adding: offer the Google Calendar link right away. */
export function bikramAddedSheet(cls) {
  return `
    <h2>Class added 🔥</h2>
    <p class="muted">${esc(niceDay(cls.date))} at ${esc(timeLabel(cls.time))}. Lumi will plan lighter days around it.</p>
    <div class="stack">
      <a class="primary center-text" href="${esc(googleCalendarLink(cls.date, cls.time, timeZone()))}" target="_blank" rel="noopener" data-action="close-sheet-soon">📅 Add to Google Calendar</a>
      <button type="button" class="soft wide" data-action="close-sheet">Done</button>
    </div>`;
}

export function bikramMenuSheet(cls) {
  const past = cls.date < today();
  return `
    <h2>${esc(niceDay(cls.date))} · ${esc(timeLabel(cls.time))}</h2>
    <div class="stack">
      ${cls.status !== "went" && cls.date <= today() ? `<button type="button" class="primary tint-bg-bikram" data-action="bikram-went" data-value="${esc(cls.id)}">I went 🌟</button>` : ""}
      ${cls.status === "planned" ? `<button type="button" class="soft wide" data-action="bikram-skip" data-value="${esc(cls.id)}">Not this time</button>` : ""}
      ${cls.status === "planned" && !past ? `<a class="soft wide center-text" href="${esc(googleCalendarLink(cls.date, cls.time, timeZone()))}" target="_blank" rel="noopener">📅 Add to Google Calendar</a>` : ""}
      <button type="button" class="link-button center" data-action="bikram-delete" data-value="${esc(cls.id)}">Remove this class</button>
    </div>`;
}
