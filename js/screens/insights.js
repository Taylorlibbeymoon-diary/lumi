/*
  Lumi — Insights
  ===============
  Feel patterns, strength progress and monthly moments arrive in phase 9.
  Until there's enough data to be honest, this stays a gentle placeholder.
*/

import { db } from "../store.js";

export function renderInsights() {
  const count = Object.keys(db().checkIns).length;
  return `
    <header class="screen-head"><h1>Insights</h1></header>
    <article class="card">
      <p class="big-emoji">✨</p>
      <h2>Lumi is getting to know you</h2>
      <p class="muted">Patterns appear once there's enough to be honest about, usually after a few weeks of check-ins. No scores, no grades: just friendly observations.</p>
      ${count ? `<p class="muted small">${count} check-in${count === 1 ? "" : "s"} so far. Thank you for sharing how you feel.</p>` : ""}
    </article>`;
}
