/*
  Lumi — Today
  ============
  Today's one kind plan: the main movement (with its one-line why), walk
  breaks, and tonight's yoga. Every piece can be swapped, softened or skipped.
*/

import { db } from "../store.js";
import { LEVEL_LABELS, MOVEMENTS, FEEL_AFTER, yogaLabel } from "../engine/vocab.js";
import { NOT_TODAY_OFFER } from "../engine/plan.js";
import { mainMoves } from "../engine/sessions.js";
import { pickVideo } from "../engine/yoga.js";
import { today, planFor, bikramOn } from "../planner.js";
import { esc, range, greetingWord } from "../ui.js";

const LEVEL_TINT = ["sky", "gold", "coral"];

export function renderToday() {
  const d = db();
  const name = d.profile.name.trim();
  const plan = planFor();
  const dateLine = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  let body;
  if (!plan) {
    body = `
      <article class="card">
        <h2>How are you today?</h2>
        <p class="muted">A ten-second check-in and Lumi will offer one kind plan.</p>
        <button type="button" class="primary" data-action="open-checkin">Check in</button>
      </article>`;
  } else {
    const r = plan.result;
    const bikram = bikramOn();
    body = `
      ${plan.response === "notToday" ? restCard() : planCard(plan)}
      ${doneCard()}
      ${walkCard(r.walkBreakTarget)}
      ${yogaCard(r.yogaStyles)}
      ${bikram && r.main.type !== "bikram" ? `<article class="card row-card"><span class="round-icon tint-bikram">🔥</span><h3>Bikram at ${esc(bikram.time)}</h3></article>` : ""}`;
  }

  return `
    <header class="screen-head">
      <div>
        <p class="muted small">${esc(dateLine)}</p>
        <h1>${esc(name ? `${greetingWord()}, ${name}` : greetingWord())}</h1>
      </div>
      <div class="head-buttons">
        <button type="button" class="icon-button" data-action="open-checkin" aria-label="Check in again">💗</button>
        <button type="button" class="icon-button" data-action="open-settings" aria-label="Settings">⚙️</button>
      </div>
    </header>
    ${body}
    <button type="button" class="soft wide" data-action="open-log">＋ Log something I did</button>`;
}

function planCard(plan) {
  const r = plan.result;
  const m = r.main;
  const moves = m.type === "strength" ? mainMoves(m).length : 0;
  const done = plan.response === "accepted";
  return `
    <article class="card plan-card">
      <div class="plan-top">
        <span class="round-icon big tint-${m.type}">${MOVEMENTS[m.type].icon}</span>
        <div>
          <p class="muted small">Today's movement</p>
          <h2>${esc(m.title)}</h2>
        </div>
      </div>
      <div class="chips">
        <span class="chip tint-${LEVEL_TINT[r.level]}">${LEVEL_LABELS[r.level]}</span>
        <span class="chip">${range(m.minutes)}</span>
        ${moves ? `<span class="chip">${moves} moves</span>` : ""}
      </div>
      <p class="reason">${esc(r.reason)}</p>
      <button type="button" class="primary tint-bg-${m.type}" data-action="open-session">${done ? "See it again" : "▶︎ Start"}</button>
      <div class="button-row">
        <button type="button" class="soft" data-action="plan-swap">Swap</button>
        <button type="button" class="soft" data-action="plan-gentler">Gentler</button>
        <button type="button" class="soft" data-action="plan-not-today">Not today</button>
      </div>
    </article>`;
}

function restCard() {
  return `
    <article class="card">
      <h2>Rest is part of it 🌙</h2>
      <p class="muted">Enjoy your day. Lumi will have something kind ready tomorrow.</p>
      <button type="button" class="soft wide" data-action="plan-undo-not-today">Actually, show me something</button>
    </article>`;
}

function doneCard() {
  const todays = db().sessions.filter((s) => s.date === today());
  if (!todays.length) return "";
  return `
    <article class="card">
      <h3>You moved today ✨</h3>
      <ul class="plain-list">
        ${todays.map((s) => `
          <li class="done-row">
            <span>${MOVEMENTS[s.type]?.icon ?? "🌿"} ${esc(MOVEMENTS[s.type]?.label ?? s.type)}</span>
            <span class="muted">${s.minutes} min ${s.feel ? FEEL_AFTER.find((f) => f.key === s.feel)?.emoji ?? "" : ""}</span>
          </li>`).join("")}
      </ul>
    </article>`;
}

function walkCard(target) {
  return `
    <article class="card row-card">
      <span class="round-icon tint-gold">🚶‍♀️</span>
      <div>
        ${target > 0
          ? `<h3>${target} little walk breaks</h3><p class="muted small">A few minutes between sitting stretches. Your body will thank you.</p>`
          : `<h3>No work today</h3><p class="muted small">Any walk outside is a lovely bonus.</p>`}
      </div>
    </article>`;
}

function yogaCard(styles) {
  const videos = db().videos;
  const video = pickVideo(videos, styles);
  const title = video?.title ?? (styles[0] ? `${yogaLabel(styles[0])} yoga` : "Evening yoga");
  return `
    <article class="card">
      <div class="row-card">
        <span class="round-icon tint-sky">🌙</span>
        <div>
          <p class="muted small">Tonight's yoga</p>
          <h3>${esc(title)}</h3>
        </div>
      </div>
      ${video
        ? `<button type="button" class="soft wide" data-action="open-video" data-value="${esc(video.id)}">▶︎ Open in YouTube · ${video.minutes} min</button>`
        : `<p class="muted small">Save a favorite video in Library and Lumi will suggest one that fits your day.</p>`}
    </article>`;
}

export function notTodaySheet() {
  return `
    <h2>No problem at all.</h2>
    <p class="muted">${esc(NOT_TODAY_OFFER)}</p>
    <div class="stack">
      <button type="button" class="primary" data-action="not-today-walk">A 10-minute walk sounds nice</button>
      <button type="button" class="soft wide" data-action="not-today-rest">Not today, thanks</button>
    </div>`;
}
