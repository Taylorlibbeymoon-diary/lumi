/*
  Lumi — Insights
  ===============
  Feel patterns (only once they've happened at least 6 times), an energy
  chart, favorite ways to move, strength progress and monthly moments.
  Charts are drawn by hand in SVG so nothing leaves your phone.
  Tap any point or bar for details; every chart also has a "see as a list".
*/

import { db } from "../store.js";
import { MOVEMENTS } from "../engine/vocab.js";
import { addDays, parseDay } from "../engine/dates.js";
import { feelPatterns, energySeries, movementMix, strengthProgress, monthlyMoments, MIN_OCCURRENCES } from "../engine/insights.js";
import { today } from "../planner.js";
import { esc } from "../ui.js";

const shortDate = (day) => parseDay(day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const longDate = (day) => parseDay(day).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

export function renderInsights() {
  const d = db();
  const checkInCount = Object.values(d.checkIns).filter((c) => !c.skipped).length;
  const patterns = feelPatterns(d.checkIns, d.sessions);
  const month = today().slice(0, 7);
  const moments = monthlyMoments(d.sessions, d.setLogs, d.checkIns, month);
  const lifts = strengthProgress(d.setLogs);

  return `
    <header class="screen-head"><h1>Insights</h1></header>
    ${patternsCard(patterns, checkInCount)}
    ${energyCard(d.checkIns)}
    ${mixCard(d.sessions)}
    ${strengthCard(lifts)}
    ${momentsCard(moments)}
    <div class="chart-tip" id="chart-tip" role="status" hidden></div>`;
}

// ── Feel patterns ────────────────────────────────────────────────

function patternsCard(patterns, count) {
  if (!patterns.length) {
    return `
      <article class="card">
        <p class="big-emoji">✨</p>
        <h2>Lumi is getting to know you</h2>
        <p class="muted">Patterns appear once something has happened at least ${MIN_OCCURRENCES} times, so they're honest. Usually that's a few weeks of check-ins. No scores, no grades: just friendly observations.</p>
        ${count ? `<p class="muted small">${count} check-in${count === 1 ? "" : "s"} so far. Thank you for sharing how you feel.</p>` : ""}
      </article>`;
  }
  return `
    <article class="card">
      <h3>What Lumi has noticed</h3>
      <ul class="plain-list patterns">
        ${patterns.slice(0, 4).map((p) => `<li><span aria-hidden="true">🌿</span> ${esc(p.text)} <span class="muted small">(${p.n} times)</span></li>`).join("")}
      </ul>
    </article>`;
}

// ── Energy over the last 30 days (one series: no legend needed) ──

function energyCard(checkIns) {
  const series = energySeries(checkIns, today(), 30);
  const points = series.filter((p) => p.energy != null);
  if (points.length < 3) {
    return `
      <article class="card">
        <h3>Your energy, last 30 days</h3>
        <p class="muted small">A soft chart of your energy appears after a few check-ins.</p>
      </article>`;
  }
  const W = 320, H = 150, L = 22, R = 8, T = 10, B = 24;
  const x = (i) => L + (i / (series.length - 1)) * (W - L - R);
  const y = (e) => T + ((5 - e) / 4) * (H - T - B);

  // Line segments break where there was no check-in, so a gap stays a gap.
  const segments = [];
  let current = [];
  series.forEach((p, i) => {
    if (p.energy == null) { if (current.length) segments.push(current); current = []; }
    else current.push(`${x(i).toFixed(1)},${y(p.energy).toFixed(1)}`);
  });
  if (current.length) segments.push(current);

  const colW = (W - L - R) / (series.length - 1);
  return `
    <article class="card chart-card">
      <h3>Your energy, last 30 days</h3>
      <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Energy from 1 to 5 over the last 30 days">
        ${[1, 3, 5].map((e) => `
          <line class="grid" x1="${L}" x2="${W - R}" y1="${y(e)}" y2="${y(e)}"/>
          <text class="axis" x="${L - 8}" y="${y(e) + 4}" text-anchor="end">${e}</text>`).join("")}
        ${segments.map((seg) => seg.length > 1
          ? `<polyline class="line" points="${seg.join(" ")}"/>` : "").join("")}
        ${series.map((p, i) => p.energy == null ? "" : `<circle class="dot" cx="${x(i)}" cy="${y(p.energy)}" r="4"/>`).join("")}
        ${series.map((p, i) => `<rect class="hit" x="${x(i) - colW / 2}" y="${T}" width="${colW}" height="${H - T - B}"
            data-tip="${esc(`${longDate(p.day)} · ${p.energy == null ? "no check-in" : `energy ${p.energy}`}`)}"/>`).join("")}
        <text class="axis" x="${L}" y="${H - 6}">${esc(shortDate(series[0].day))}</text>
        <text class="axis" x="${W - R}" y="${H - 6}" text-anchor="end">Today</text>
      </svg>
      <details class="as-list"><summary>See as a list</summary>
        <ul class="plain-list small">${points.slice().reverse().map((p) => `<li class="done-row"><span>${esc(longDate(p.day))}</span><span>Energy ${p.energy}</span></li>`).join("")}</ul>
      </details>
    </article>`;
}

// ── Favorite ways to move (bars labeled directly) ────────────────

function mixCard(sessions) {
  const from = addDays(today(), -29);
  const mix = movementMix(sessions, from, today());
  if (!mix.length) return "";
  const max = Math.max(...mix.map((m) => m.count));
  return `
    <article class="card">
      <h3>Favorite ways to move, last 30 days</h3>
      <ul class="plain-list bars">
        ${mix.map((m) => `
          <li class="bar-row" data-tip="${esc(`${MOVEMENTS[m.type]?.label ?? m.type}: ${m.count} time${m.count === 1 ? "" : "s"}`)}">
            <span class="bar-label">${MOVEMENTS[m.type]?.icon ?? "🌿"} ${esc(MOVEMENTS[m.type]?.label ?? m.type)}</span>
            <span class="bar-track"><i class="bar" style="width:${Math.max(6, (m.count / max) * 100)}%"></i></span>
            <span class="bar-value">${m.count}</span>
          </li>`).join("")}
      </ul>
    </article>`;
}

// ── Strength progress (small multiples, one lift each) ───────────

function strengthCard(lifts) {
  if (!lifts.length) {
    return `
      <article class="card">
        <h3>Strength, creeping up</h3>
        <p class="muted small">Log your sets in the step-by-step player and a little chart appears for each lift once you've done it 3 times.</p>
      </article>`;
  }
  return `
    <article class="card">
      <h3>Strength, creeping up</h3>
      ${lifts.slice(0, 6).map(liftChart).join("")}
    </article>`;
}

function liftChart(lift) {
  const W = 300, H = 90, L = 8, R = 30, T = 12, B = 18;
  const ws = lift.points.map((p) => p.weight);
  const lo = Math.min(...ws), hi = Math.max(...ws);
  const span = hi - lo || 1;
  const x = (i) => L + (i / Math.max(1, lift.points.length - 1)) * (W - L - R);
  const y = (w) => (hi === lo ? (T + H - B) / 2 : T + ((hi - w) / span) * (H - T - B));
  const pts = lift.points.map((p, i) => `${x(i).toFixed(1)},${y(p.weight).toFixed(1)}`).join(" ");
  const last = lift.points.at(-1);
  const first = lift.points[0];
  return `
    <div class="lift">
      <p class="lift-name"><strong>${esc(lift.name)}</strong>${lift.milestone ? ` <span class="milestone">🌟 ${esc(lift.milestone)}</span>` : ""}</p>
      <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${lift.name}: from ${first.weight} to ${last.weight} pounds`)}">
        <line class="grid" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>
        <polyline class="line" points="${pts}"/>
        ${lift.points.map((p, i) => `<circle class="dot" cx="${x(i)}" cy="${y(p.weight)}" r="4"/>
          <circle class="hit" cx="${x(i)}" cy="${y(p.weight)}" r="14" data-tip="${esc(`${longDate(p.day)} · best set ${p.weight} lb`)}"/>`).join("")}
        <text class="axis strong" x="${x(lift.points.length - 1) + 8}" y="${y(last.weight) + 4}">${last.weight}</text>
        <text class="axis" x="${L}" y="${H - 4}">${esc(shortDate(first.day))}</text>
        <text class="axis" x="${W - R}" y="${H - 4}" text-anchor="end">${esc(shortDate(last.day))}</text>
      </svg>
      <details class="as-list"><summary>See as a list</summary>
        <ul class="plain-list small">${lift.points.slice().reverse().map((p) => `<li class="done-row"><span>${esc(longDate(p.day))}</span><span>${p.weight} lb</span></li>`).join("")}</ul>
      </details>
    </div>`;
}

// ── Monthly moments ──────────────────────────────────────────────

function momentsCard(m) {
  if (!m) return "";
  const monthName = new Date().toLocaleDateString(undefined, { month: "long" });
  const rows = [
    m.favorite && ["💗", "Favorite movement", m.favorite],
    m.outdoorMinutes && ["🌞", "Time walking outside", `${m.outdoorMinutes} minutes of fresh air`],
    m.strength && ["🏋️", "Strength highlight", m.strength],
    m.pattern && ["🌿", "Pattern of the month", m.pattern],
  ].filter(Boolean);
  return `
    <article class="card moments">
      <h3>${esc(monthName)} moments</h3>
      <ul class="plain-list">
        ${rows.map(([icon, label, text]) => `<li><span class="round-icon">${icon}</span><div><p class="muted small">${label}</p><p>${esc(text)}</p></div></li>`).join("")}
      </ul>
    </article>`;
}

// ── Tap (or hover) for details ───────────────────────────────────

function showTip(target) {
  const tip = document.getElementById("chart-tip");
  if (!tip) return;
  tip.textContent = target.dataset.tip;
  tip.hidden = false;
  const r = target.getBoundingClientRect();
  const left = Math.min(window.innerWidth - tip.offsetWidth - 12, Math.max(12, r.left + r.width / 2 - tip.offsetWidth / 2));
  tip.style.left = `${left}px`;
  tip.style.top = `${r.top + window.scrollY - tip.offsetHeight - 8}px`;
  document.querySelectorAll(".is-tipped").forEach((el) => el.classList.remove("is-tipped"));
  target.classList.add("is-tipped");
}

function hideTip() {
  const tip = document.getElementById("chart-tip");
  if (tip) tip.hidden = true;
  document.querySelectorAll(".is-tipped").forEach((el) => el.classList.remove("is-tipped"));
}

document.addEventListener("pointerover", (e) => {
  const t = e.target.closest?.("[data-tip]");
  if (t && e.pointerType === "mouse") showTip(t);
});
document.addEventListener("pointerout", (e) => {
  if (e.pointerType === "mouse" && e.target.closest?.("[data-tip]")) hideTip();
});
document.addEventListener("click", (e) => {
  const t = e.target.closest?.("[data-tip]");
  if (t) showTip(t); else hideTip();
});
