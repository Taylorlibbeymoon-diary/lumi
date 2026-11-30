/*
  Lumi — daily check-in
  =====================
  About ten seconds. Sensible answers are already chosen, so one tap on
  "Done" works on any day.
*/

import { MOODS, SLEEP, BODY_TAGS, TIMES, timeLabel, cyclePhase, PHASE_LABELS } from "../engine/vocab.js";
import { checkInFor, saveCheckIn, makeTodaysPlan, cycleDayOn, today } from "../planner.js";
import { db } from "../store.js";
import { esc } from "../ui.js";

let draft = null;

function freshDraft() {
  const existing = checkInFor();
  return existing && !existing.skipped
    ? { ...existing, body: [...existing.body], periodStarted: db().profile.lastPeriodStart === today() }
    : { energy: 3, mood: null, sleep: "okay", body: [], minutes: 45, note: "", sleepHours: null };
}

const tile = (action, value, selected, inner, tint, label = "") => `
  <button type="button" class="tile tint-${tint} ${selected ? "is-selected" : ""}"
    data-action="${action}" data-value="${esc(value)}" aria-pressed="${selected}" ${label ? `aria-label="${esc(label)}"` : ""}>
    ${inner}
  </button>`;

export function renderCheckIn() {
  draft ??= freshDraft();
  const d = draft;
  const energyIcons = ["🪫", "🌱", "🌤️", "☀️", "✨"];
  return `
  <div class="checkin">
    <header class="checkin-head">
      <button type="button" class="link-button" data-action="checkin-skip">Skip</button>
      <h1>${greeting()}</h1>
      <p class="muted">How are you feeling?</p>
    </header>

    <section class="q">
      <h2>Energy</h2>
      <div class="grid grid-5">
        ${[1, 2, 3, 4, 5].map((v) => tile("ci-energy", v, d.energy === v,
          `<span class="tile-emoji">${energyIcons[v - 1]}</span><span class="tile-small">${v}</span>`, "gold", `Energy ${v} of 5`)).join("")}
      </div>
    </section>

    <section class="q">
      <h2>Mood</h2>
      <div class="grid grid-3">
        ${MOODS.map((m) => tile("ci-mood", m.key, d.mood === m.key,
          `<span class="tile-emoji">${m.emoji}</span><span>${m.label}</span>`, "peach")).join("")}
      </div>
    </section>

    <section class="q">
      <h2>Sleep</h2>
      <div class="grid grid-3">
        ${SLEEP.map((s) => tile("ci-sleep", s.key, d.sleep === s.key,
          `<span class="tile-emoji">${s.emoji}</span><span>${s.label}</span>`, "sky")).join("")}
      </div>
      ${d.sleepHours == null
        ? `<button type="button" class="link-button small" data-action="ci-hours-show">+ Add hours slept</button>`
        : `<div class="stepper">
             <button type="button" data-action="ci-hours" data-value="-0.5" aria-label="Less sleep">−</button>
             <span>${d.sleepHours} hours slept</span>
             <button type="button" data-action="ci-hours" data-value="0.5" aria-label="More sleep">+</button>
           </div>`}
    </section>

    <section class="q">
      <h2>Body <span class="muted small">tap any that fit</span></h2>
      <div class="grid grid-2">
        ${BODY_TAGS.map((t) => tile("ci-body", t.key, d.body.includes(t.key), `<span>${t.label}</span>`, "coral")).join("")}
      </div>
    </section>

    ${cycleRow(d)}

    <section class="q">
      <h2>Time today</h2>
      <div class="grid grid-4">
        ${TIMES.map((m) => tile("ci-time", m, d.minutes === m, `<span>${timeLabel(m)}</span>`, "leaf")).join("")}
      </div>
    </section>

    <section class="q">
      <textarea id="ci-note" rows="2" placeholder="Anything on your mind? (optional)">${esc(d.note)}</textarea>
    </section>

    <button type="button" class="primary" data-action="checkin-done">Done</button>
  </div>`;
}

/** Shown when cycle-aware suggestions are on (Settings). */
function cycleRow(d) {
  const p = db().profile;
  if (!p.cycleSync) return "";
  const day = d.periodStarted ? 1 : cycleDayOn(today());
  const phase = day ? PHASE_LABELS[cyclePhase(day, p.cycleLength)] : null;
  return `
    <section class="q">
      ${tile("ci-period", "1", !!d.periodStarted, `<span>🌸 My period started today</span>`, "coral")}
      <p class="muted small center">${day ? `Cycle day ${day} · ${phase}` : "Tap on the first day of your period and Lumi will gently follow along."}</p>
    </section>`;
}

function greeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "Good morning ☀️";
  if (h >= 12 && h < 17) return "Hi there 🌤️";
  return "Good evening 🌙";
}

function readNote() {
  const el = document.getElementById("ci-note");
  if (el && draft) draft.note = el.value.trim();
}

/** Handles taps on the check-in. Returns "close" when it's finished. */
export function checkInAction(action, value) {
  draft ??= freshDraft();
  readNote();
  switch (action) {
    case "ci-energy": draft.energy = Number(value); break;
    case "ci-mood": draft.mood = draft.mood === value ? null : value; break;
    case "ci-sleep": draft.sleep = value; break;
    case "ci-body":
      draft.body = draft.body.includes(value) ? draft.body.filter((b) => b !== value) : [...draft.body, value];
      break;
    case "ci-time": draft.minutes = Number(value); break;
    case "ci-period": draft.periodStarted = !draft.periodStarted; break;
    case "ci-hours-show": draft.sleepHours = 7; break;
    case "ci-hours": draft.sleepHours = Math.min(12, Math.max(3, draft.sleepHours + Number(value))); break;
    case "checkin-done":
      saveCheckIn(draft);
      makeTodaysPlan();
      draft = null;
      return "close";
    case "checkin-skip":
      // Skipping is fine: she still gets a kind, middle-of-the-road plan.
      if (!checkInFor()) {
        saveCheckIn({ energy: 3, sleep: "okay", body: [], minutes: 30, skipped: true });
        makeTodaysPlan();
      }
      draft = null;
      return "close";
  }
  return "rerender";
}

export const resetCheckInDraft = () => { draft = null; };
