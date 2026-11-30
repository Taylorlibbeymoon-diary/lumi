/*
  Lumi — today's session, as a calm list
  ======================================
  The step-by-step player with timers and voice arrives in phase 4.
*/

import { LEVEL_LABELS, FEEL_AFTER } from "../engine/vocab.js";
import { exercise } from "../engine/library.js";
import { advise } from "../engine/progression.js";
import { db } from "../store.js";
import { planFor, setLogsFor } from "../planner.js";
import { esc, range } from "../ui.js";

const LEVEL_TINT = ["sky", "gold", "coral"];

export function sessionSheet() {
  const plan = planFor();
  if (!plan) return "<p>No plan yet.</p>";
  const s = plan.result.main;
  const dumbbells = db().profile.dumbbells;

  const rows = (items) => items.map((item) => {
    const ex = item.exerciseId ? exercise(item.exerciseId) : null;
    let advice = "";
    if (ex?.usesWeight && item.reps) {
      advice = `<p class="advice">🌿 ${esc(advise(ex, setLogsFor(ex.id), item.reps, s.level, dumbbells).message)}</p>`;
    }
    const swap = ex?.swap ? exercise(ex.swap) : null;
    return `
      <li class="item">
        <div class="item-top"><strong>${esc(item.name)}</strong><span class="muted mono">${esc(item.detail)}</span></div>
        ${item.cue ? `<p class="muted small">${esc(item.cue)}</p>` : ""}
        ${advice}
        ${swap ? `<details class="swap"><summary>Gentler option</summary><p><strong>${esc(swap.name)}</strong>: ${esc(swap.cues)}</p></details>` : ""}
      </li>`;
  }).join("");

  return `
    <h2>${esc(s.title)}</h2>
    <div class="chips">
      <span class="chip tint-${LEVEL_TINT[s.level]}">${LEVEL_LABELS[s.level]}</span>
      <span class="chip">${range(s.minutes)}</span>
    </div>
    ${s.note ? `<p class="muted">${esc(s.note)}</p>` : ""}
    <button type="button" class="primary tint-bg-${s.type}" data-action="start-player">▶︎ Start step by step</button>
    ${s.blocks.map((b) => `
      <h3 class="block-title">${esc(b.title)}</h3>
      <ul class="plain-list items">${rows(b.items)}</ul>`).join("")}
    <div class="sticky-actions">
      <button type="button" class="soft wide" data-action="session-done">I did it my own way 🌟</button>
    </div>
    <p class="muted small center">Ending early is always fine. Whatever you did counts.</p>`;
}

export function feelSheet() {
  return `
    <h2>How do you feel now?</h2>
    <div class="grid grid-3">
      ${FEEL_AFTER.map((f) => `
        <button type="button" class="tile tint-peach" data-action="session-feel" data-value="${f.key}">
          <span class="tile-emoji">${f.emoji}</span><span>${f.label}</span>
        </button>`).join("")}
    </div>`;
}
