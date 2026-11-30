/*
  Lumi — Week
  ===========
  A soft 7-day strip. Days with nothing simply stay quiet; there is no
  "missed" anything.
*/

import { db } from "../store.js";
import { MOVEMENTS, FEEL_AFTER } from "../engine/vocab.js";
import { addDays, weekStart, parseDay } from "../engine/dates.js";
import { today } from "../planner.js";
import { esc } from "../ui.js";

export function renderWeek() {
  const d = db();
  const start = weekStart(today());
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const thisWeek = d.sessions.filter((s) => s.date >= start && s.date <= days[6]);

  const strip = days.map((day) => {
    const done = d.sessions.filter((s) => s.date === day);
    const bikram = d.bikram.some((b) => b.date === day && b.status !== "skipped") && !done.some((s) => s.type === "bikram");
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
        <li class="done-row">
          <span>${MOVEMENTS[s.type]?.icon ?? "🌿"} ${esc(MOVEMENTS[s.type]?.label ?? s.type)}
            <span class="muted small"> · ${parseDay(s.date).toLocaleDateString(undefined, { weekday: "long" })}</span></span>
          <span>${s.feel ? FEEL_AFTER.find((f) => f.key === s.feel)?.emoji ?? "" : ""}</span>
        </li>`).join("")}</ul>`
    : `<p class="muted">Your week is wide open. Every bit of movement will show up here.</p>`;

  return `
    <header class="screen-head"><h1>This week</h1></header>
    <article class="card"><div class="strip">${strip}</div></article>
    <article class="card"><h3>Moments</h3>${moments}</article>
    <article class="card">
      <h3>🔥 Plan my Bikram week</h3>
      <p class="muted small">Coming soon: every Sunday evening, Lumi will suggest two or three classes that fit your week.</p>
    </article>`;
}
