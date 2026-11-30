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
import { today, planFor, bikramOn, noteYogaShown, walkState, walkPromptActive } from "../planner.js";
import { WALK_PROMPTS } from "../engine/walks.js";
import { timeLabel } from "../engine/calendar.js";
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
      ${walkPromptActive() ? walkPrompt() : ""}
      ${plan.response === "notToday" ? restCard() : planCard(plan)}
      ${doneCard()}
      ${walkCard(r.walkBreakTarget)}
      ${yogaCard(plan)}
      ${bikram ? `<article class="card row-card"><span class="round-icon tint-bikram">🔥</span>
        <div><h3>Bikram at ${esc(timeLabel(bikram.time))}</h3><p class="muted small">${bikram.status === "went" ? "Done. Lovely work 🌟" : "Hydrate before and after."}</p></div></article>` : ""}`;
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
          <li><button type="button" class="done-row list-button" data-action="edit-session" data-value="${esc(s.id)}" aria-label="Edit ${esc(MOVEMENTS[s.type]?.label ?? s.type)}">
            <span>${MOVEMENTS[s.type]?.icon ?? "🌿"} ${esc(MOVEMENTS[s.type]?.label ?? s.type)}</span>
            <span class="muted">${s.minutes} min ${s.feel ? FEEL_AFTER.find((f) => f.key === s.feel)?.emoji ?? "" : ""} ›</span>
          </button></li>`).join("")}
      </ul>
    </article>`;
}

function walkPrompt() {
  const w = walkState();
  const line = WALK_PROMPTS[(w.prompts + w.done) % WALK_PROMPTS.length];
  return `
    <article class="card walk-prompt">
      <h3>🌞 Little walk?</h3>
      <p>${esc(line)}</p>
      <div class="button-row two">
        <button type="button" class="primary tint-bg-walk no-margin" data-action="walk-done">Done ✓</button>
        <button type="button" class="soft" data-action="walk-not-now">Not now</button>
      </div>
    </article>`;
}

/** Celebrates the walks she took. Never shows what's "left". */
function walkCard(target) {
  const w = walkState();
  const suns = "☀️".repeat(Math.min(w.done, 8));
  let text;
  if (target <= 0) text = `<h3>No work today</h3><p class="muted small">Any walk outside is a lovely bonus.</p>`;
  else if (w.paused) text = `<h3>Walk breaks paused today</h3><p class="muted small">No prompts today. Enjoy your focus.</p>`;
  else if (w.done) text = `<h3>${suns} ${w.done} little walk${w.done === 1 ? "" : "s"} today</h3><p class="muted small">Lovely. Every one counts.</p>`;
  else text = `<h3>Little walk breaks</h3><p class="muted small">About ${target} short walks between sitting stretches. Lumi will ask softly when you open it.</p>`;
  return `
    <article class="card">
      <div class="row-card">
        <span class="round-icon tint-gold">🚶‍♀️</span>
        <div>${text}</div>
      </div>
      <div class="button-row two">
        <button type="button" class="soft" data-action="walk-done">＋ I took one</button>
        ${target > 0 ? `<button type="button" class="soft" data-action="walk-pause">${w.paused ? "Resume prompts" : "Pause today"}</button>` : ""}
      </div>
    </article>`;
}

/**
 * Tonight's yoga. With saved videos, Swap moves on to the next best video
 * she hasn't seen today; without videos, it suggests another style.
 */
function currentYoga(plan) {
  const styles = plan.result.yogaStyles;
  const y = plan.yoga ?? { shown: [], styleShift: 0 };
  const videos = db().videos;
  if (videos.length) {
    let video;
    if (!y.styleShift) {
      video = pickVideo(videos, styles);
    } else {
      const fresh = videos.filter((v) => !y.shown.includes(v.id));
      video = pickVideo(fresh.length ? fresh : videos.filter((v) => v.id !== y.shown.at(-1)), styles) ?? pickVideo(videos, styles);
    }
    return { video, style: null };
  }
  const style = styles.length ? styles[(y.styleShift ?? 0) % styles.length] : null;
  return { video: null, style };
}

function yogaCard(plan) {
  if (plan.yoga?.skipped) {
    return `
      <article class="card row-card">
        <span class="round-icon tint-sky">🌙</span>
        <div class="grow"><h3>No yoga tonight</h3><p class="muted small">Rest your mat. Sleep well.</p></div>
        <button type="button" class="link-button small" data-action="yoga-undo">Undo</button>
      </article>`;
  }
  const { video, style } = currentYoga(plan);
  if (video) noteYogaShown(video.id);
  const title = video?.title ?? (style ? `${yogaLabel(style)} yoga` : "Evening yoga");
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
        ? `<button type="button" class="soft wide spaced" data-action="open-video" data-value="${esc(video.id)}">▶︎ Open in YouTube · ${video.minutes} min</button>`
        : `<p class="muted small spaced">Save a favorite video in Library and Lumi will suggest one that fits your day.</p>`}
      <div class="button-row two">
        <button type="button" class="soft" data-action="yoga-swap">Swap</button>
        <button type="button" class="soft" data-action="yoga-not-today">Not today</button>
      </div>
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
