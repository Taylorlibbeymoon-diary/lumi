/*
  Lumi — Settings
  ===============
  Profile, work hours, reminder time, joints to protect, cycle, voice,
  and keepsakes (your backups).
*/

import { db } from "../store.js";
import { JOINTS } from "../engine/vocab.js";
import { esc } from "../ui.js";

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function settingsSheet() {
  const p = db().profile;
  const last = db().lastKeepsake;
  return `
    <h2>Settings</h2>
    <form id="settings-form" class="form">
      <label>Your name (optional)
        <input name="name" type="text" value="${esc(p.name)}" autocomplete="given-name">
      </label>

      <h3 class="block-title">Work hours</h3>
      <div class="two-col">
        <label>Start <input name="workStart" type="time" value="${esc(p.workStart)}"></label>
        <label>End <input name="workEnd" type="time" value="${esc(p.workEnd)}"></label>
      </div>
      <fieldset class="day-picker">
        <legend>Work days</legend>
        ${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" name="workdays" value="${d}" ${p.workdays.includes(d) ? "checked" : ""}><span>${DAYS[d]}</span></label>`).join("")}
      </fieldset>

      <h3 class="block-title">Reminders</h3>
      <label>Evening yoga
        <input name="yogaReminder" type="time" value="${esc(p.yogaReminder)}">
      </label>

      <h3 class="block-title">Joints to protect</h3>
      <fieldset class="checks">
        ${JOINTS.map((j) => `<label><input type="checkbox" name="protectedJoints" value="${j.key}" ${p.protectedJoints.includes(j.key) ? "checked" : ""}><span>${j.label}</span></label>`).join("")}
      </fieldset>
      <p class="muted small">Lumi skips moves that load these joints a lot, and always offers a gentler swap.</p>

      <h3 class="block-title">Cycle</h3>
      <label class="toggle-row"><span>Cycle-aware suggestions</span>
        <input type="checkbox" name="cycleSync" ${p.cycleSync ? "checked" : ""}></label>
      <div class="two-col">
        <label>Last period started <input name="lastPeriodStart" type="date" value="${esc(p.lastPeriodStart ?? "")}"></label>
        <label>Cycle length <input name="cycleLength" type="number" inputmode="numeric" min="21" max="40" value="${p.cycleLength}"></label>
      </div>
      <p class="muted small">Your cycle is one gentle input, never a rule. How you feel always wins.</p>

      <h3 class="block-title">Voice</h3>
      <label class="toggle-row"><span>Voice cues during workouts</span>
        <input type="checkbox" name="voice" ${p.voice ? "checked" : ""}></label>

      <button type="submit" class="primary">Save</button>
    </form>

    <h3 class="block-title">Keepsakes</h3>
    <article class="card soft-card">
      <p class="small">Everything stays on this phone. Removing Lumi from your home screen or clearing Safari's website data deletes it, so save a keepsake now and then (to iCloud Drive is perfect).</p>
      ${last ? `<p class="muted small">Last keepsake: ${new Date(last).toLocaleDateString()}</p>` : ""}
      <div class="stack">
        <button type="button" class="soft wide" data-action="keepsake-save">💾 Save a keepsake</button>
        <label class="soft wide file-button">📂 Restore from a keepsake
          <input type="file" accept="application/json,.json" data-action="keepsake-restore" hidden>
        </label>
      </div>
    </article>
    <p class="muted small center">🔒 No accounts, no ads, no analytics.</p>`;
}

export function readSettingsForm(form) {
  const f = new FormData(form);
  return {
    name: String(f.get("name") ?? "").trim(),
    workStart: f.get("workStart") || "09:00",
    workEnd: f.get("workEnd") || "17:00",
    workdays: f.getAll("workdays").map(Number),
    yogaReminder: f.get("yogaReminder") || "20:00",
    protectedJoints: f.getAll("protectedJoints").map(String),
    cycleSync: f.get("cycleSync") === "on",
    lastPeriodStart: f.get("lastPeriodStart") || null,
    cycleLength: Math.min(40, Math.max(21, Number(f.get("cycleLength")) || 28)),
    voice: f.get("voice") === "on",
  };
}
