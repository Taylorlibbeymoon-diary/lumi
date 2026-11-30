/*
  Lumi — "Log something I did"
  ============================
  A spontaneous swim, a beach walk, a class at the other gym. It always counts.
*/

import { MOVEMENTS, LEVEL_LABELS, FEEL_AFTER } from "../engine/vocab.js";

export function logSheet() {
  return `
    <h2>Log something you did</h2>
    <form id="log-form" class="form">
      <label>What
        <select name="type">
          ${Object.entries(MOVEMENTS).map(([k, m]) => `<option value="${k}" ${k === "walk" ? "selected" : ""}>${m.icon} ${m.label}</option>`).join("")}
        </select>
      </label>
      <label>Minutes
        <input name="minutes" type="number" inputmode="numeric" min="5" max="240" step="5" value="30">
      </label>
      <fieldset class="segmented">
        <legend>How it felt</legend>
        ${LEVEL_LABELS.map((l, i) => `<label><input type="radio" name="level" value="${i}" ${i === 1 ? "checked" : ""}><span>${l}</span></label>`).join("")}
      </fieldset>
      <fieldset class="segmented">
        <legend>How you feel now</legend>
        ${FEEL_AFTER.map((f) => `<label><input type="radio" name="feel" value="${f.key}"><span>${f.emoji} ${f.label}</span></label>`).join("")}
      </fieldset>
      <label>Where (optional)
        <input name="place" type="text" placeholder="Beach, condo pool…">
      </label>
      <label>Note (optional)
        <textarea name="note" rows="2"></textarea>
      </label>
      <button type="submit" class="primary">Save</button>
    </form>`;
}

export function readLogForm(form) {
  const f = new FormData(form);
  return {
    type: f.get("type"),
    minutes: Math.max(5, Number(f.get("minutes")) || 30),
    level: Number(f.get("level") ?? 1),
    feel: f.get("feel") || null,
    place: String(f.get("place") ?? "").trim(),
    note: String(f.get("note") ?? "").trim(),
  };
}
