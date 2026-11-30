/*
  Lumi — "Log something I did" (and editing what you logged)
  ==========================================================
  A spontaneous swim, a beach walk, a class at the other gym. It always counts.
  Tapping something you already logged opens the same form to fix or remove it.
*/

import { MOVEMENTS, LEVEL_LABELS, FEEL_AFTER } from "../engine/vocab.js";
import { esc } from "../ui.js";

/** @param session  an existing session to edit, or nothing to log a new one */
export function logSheet(session = null) {
  const s = session ?? { type: "walk", minutes: 30, level: 1, feel: null, place: "", note: "" };
  const editing = !!session;
  return `
    <h2>${editing ? "Edit what you did" : "Log something you did"}</h2>
    <form id="log-form" class="form">
      ${editing ? `<input type="hidden" name="sessionId" value="${esc(s.id)}">` : ""}
      <label>What
        <select name="type">
          ${Object.entries(MOVEMENTS).map(([k, m]) => `<option value="${k}" ${k === s.type ? "selected" : ""}>${m.icon} ${m.label}</option>`).join("")}
        </select>
      </label>
      <label>Minutes
        <input name="minutes" type="number" inputmode="numeric" min="1" max="240" value="${Number(s.minutes) || 30}">
      </label>
      <fieldset class="segmented">
        <legend>How it felt</legend>
        ${LEVEL_LABELS.map((l, i) => `<label><input type="radio" name="level" value="${i}" ${i === s.level ? "checked" : ""}><span>${l}</span></label>`).join("")}
      </fieldset>
      <fieldset class="segmented">
        <legend>How you feel now</legend>
        ${FEEL_AFTER.map((f) => `<label><input type="radio" name="feel" value="${f.key}" ${f.key === s.feel ? "checked" : ""}><span>${f.emoji} ${f.label}</span></label>`).join("")}
      </fieldset>
      <label>Where (optional)
        <input name="place" type="text" placeholder="Beach, condo pool…" value="${esc(s.place)}">
      </label>
      <label>Note (optional)
        <textarea name="note" rows="2">${esc(s.note)}</textarea>
      </label>
      <button type="submit" class="primary">Save</button>
      ${editing ? `<button type="button" class="link-button center" data-action="delete-session" data-value="${esc(s.id)}">Remove this</button>` : ""}
    </form>`;
}

export function readLogForm(form) {
  const f = new FormData(form);
  return {
    id: f.get("sessionId") || null,
    type: f.get("type"),
    minutes: Math.max(1, Number(f.get("minutes")) || 30),
    level: Number(f.get("level") ?? 1),
    feel: f.get("feel") || null,
    place: String(f.get("place") ?? "").trim(),
    note: String(f.get("note") ?? "").trim(),
  };
}
