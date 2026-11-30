/*
  Lumi — the step-by-step workout player
  ======================================
  One move at a time: a big timer, rest countdowns, a quick log after each
  strength set, and a friendly voice for each step.

  iPhone pauses web apps when the screen locks, so the player asks the phone
  to keep the screen awake while it's open. Your own music keeps playing; the
  voice speaks over it.
*/

import { db } from "../store.js";
import { exercise } from "../engine/library.js";
import { SET_FEELS } from "../engine/vocab.js";
import { buildSteps, stepCue, clock } from "../engine/player.js";
import { setLogsFor } from "../planner.js";
import { esc } from "../ui.js";

let st = null;       // the player's state while it's open
let ticker = null;   // updates the clock a few times a second
let wakeLock = null;

const root = () => document.getElementById("player-root");
const now = () => Date.now();

// ── Opening and closing ──────────────────────────────────────────

/**
 * @param session   today's session from the plan
 * @param onFinish  called with { minutes, sets, finished } when she's done (or ends early)
 */
export function openPlayer(session, onFinish) {
  st = {
    session,
    steps: buildSteps(session),
    index: 0,
    phase: "do",          // do → (log → rest) → next step
    startedAt: now(),
    clockStart: now(),    // when the current countdown / stopwatch began
    pausedAt: null,
    restSeconds: 0,
    sets: [],
    draft: null,          // the set being logged
    voice: db().profile.voice && "speechSynthesis" in window,
    onFinish,
    spokeTen: false,
  };
  const el = root();
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add("is-open"));
  document.body.classList.add("no-scroll");
  keepAwake();
  beginStep(true);
  ticker = setInterval(tick, 250);
}

function close() {
  clearInterval(ticker);
  ticker = null;
  try { speechSynthesis.cancel(); } catch { /* fine */ }
  releaseWake();
  const el = root();
  el.classList.remove("is-open");
  document.body.classList.remove("no-scroll");
  setTimeout(() => { el.hidden = true; el.innerHTML = ""; }, 250);
}

function finish(finished) {
  const minutes = Math.max(1, Math.round((now() - st.startedAt) / 60000));
  const result = { minutes, sets: st.sets, finished };
  const done = st.onFinish;
  st = null;
  close();
  done?.(result);
}

// ── Screen awake ─────────────────────────────────────────────────

async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request("screen"); } catch { wakeLock = null; }
}
function releaseWake() {
  try { wakeLock?.release(); } catch { /* fine */ }
  wakeLock = null;
}
document.addEventListener("visibilitychange", () => {
  if (st && document.visibilityState === "visible") keepAwake();
});

// ── Voice ────────────────────────────────────────────────────────

function say(text) {
  if (!st?.voice || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.98;
    u.pitch = 1.05;
    const voice = speechSynthesis.getVoices().find((v) => v.lang?.startsWith("en") && /Samantha|Karen|Moira|Tessa|Serena|Female/i.test(v.name));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  } catch { /* no voice available: fine */ }
}

// ── Steps ────────────────────────────────────────────────────────

const step = () => st.steps[st.index];
const isPaused = () => st.pausedAt != null;
const elapsed = () => ((isPaused() ? st.pausedAt : now()) - st.clockStart) / 1000;

function beginStep(isFirst = false) {
  st.phase = "do";
  st.clockStart = now();
  st.pausedAt = null;
  st.spokeTen = false;
  say(stepCue(step(), isFirst));
  draw();
}

function next() {
  if (st.index >= st.steps.length - 1) {
    st.phase = "done";
    say("All done. Lovely work.");
    draw();
    return;
  }
  st.index += 1;
  beginStep();
}

function startRest(seconds) {
  st.phase = "rest";
  st.restSeconds = seconds;
  st.clockStart = now();
  st.pausedAt = null;
  st.spokeTen = false;
  draw();
}

function tick() {
  if (!st) return;
  const el = document.getElementById("pl-clock");
  const s = step();
  let remaining = null;
  if (st.phase === "rest") remaining = st.restSeconds - elapsed();
  else if (st.phase === "do" && s.kind === "timed") remaining = s.seconds - elapsed();

  if (el) el.textContent = remaining != null ? clock(remaining) : st.phase === "do" ? clock(elapsed()) : "";
  const bar = document.getElementById("pl-ring");
  if (bar && remaining != null) {
    const total = st.phase === "rest" ? st.restSeconds : s.seconds;
    bar.style.setProperty("--p", String(Math.min(1, Math.max(0, 1 - remaining / total))));
  }
  if (remaining == null || isPaused()) return;

  if (remaining <= 10 && remaining > 9 && !st.spokeTen && (st.phase === "rest" || s.seconds >= 60)) {
    st.spokeTen = true;
    say("Ten seconds.");
  }
  if (remaining <= 0) {
    if (st.phase === "rest") say("Rest done.");
    next();
  }
}

// ── Set logging ──────────────────────────────────────────────────

function lastFor(exerciseId) {
  const logs = setLogsFor(exerciseId);
  const fromToday = st.sets.filter((s) => s.exerciseId === exerciseId);
  return fromToday.at(-1) ?? logs.at(-1) ?? null;
}

function startLog() {
  const s = step();
  const ex = s.item.exerciseId ? exercise(s.item.exerciseId) : null;
  const last = ex ? lastFor(ex.id) : null;
  st.draft = {
    exerciseId: s.item.exerciseId,
    weight: ex?.usesWeight ? last?.weight ?? (ex.equipment === "dumbbell" ? 10 : 20) : null,
    reps: last?.reps ?? s.item.reps?.[1] ?? 10,
    feel: "justRight",
    usesWeight: !!ex?.usesWeight,
    dumbbell: ex?.equipment === "dumbbell",
  };
  st.phase = "log";
  draw();
}

function changeWeight(dir) {
  const d = st.draft;
  if (d.dumbbell) {
    // Step through her actual dumbbell sizes.
    const sizes = [...db().profile.dumbbells].sort((a, b) => a - b);
    d.weight = dir > 0
      ? sizes.find((w) => w > d.weight) ?? sizes.at(-1)
      : [...sizes].reverse().find((w) => w < d.weight) ?? sizes[0];
  } else {
    d.weight = Math.max(0, (d.weight ?? 0) + dir * 5);
  }
}

function saveSet() {
  const d = st.draft;
  st.sets.push({ exerciseId: d.exerciseId, weight: d.usesWeight ? d.weight : null, reps: d.reps, feel: d.feel });
  st.draft = null;
  const s = step();
  const isLast = st.index >= st.steps.length - 1;
  if (s.rest > 0 && !isLast) {
    startRest(s.rest);
    say(`Logged. Rest ${s.rest} seconds.`);
  } else {
    next();
  }
}

/** Swap this move (and its remaining sets) for its gentler option. */
function swapMove() {
  const s = step();
  const ex = s.item.exerciseId ? exercise(s.item.exerciseId) : null;
  const swap = ex?.swap ? exercise(ex.swap) : null;
  if (!swap) return;
  const side = swap.unilateral ? " each side" : "";
  const detail = s.item.reps ? `${s.item.sets} × ${s.item.reps[0]}–${s.item.reps[1]}${side}` : s.item.detail;
  const newItem = { ...s.item, exerciseId: swap.id, name: swap.name, cue: swap.cues, detail };
  for (let i = st.index; i < st.steps.length; i++) {
    if (st.steps[i].item.exerciseId === ex.id) st.steps[i] = { ...st.steps[i], item: newItem };
  }
  say(`Swapped to ${swap.name}. ${swap.cues}`);
  draw();
}

// ── Drawing ──────────────────────────────────────────────────────

function draw() {
  if (!st) return;
  const s = step();
  const progress = st.phase === "done" ? 1 : st.index / st.steps.length;
  const ex = s.item.exerciseId ? exercise(s.item.exerciseId) : null;

  let middle;
  if (st.phase === "done") {
    middle = `
      <div class="pl-center">
        <p class="pl-emoji">🌟</p>
        <h2>All done</h2>
        <p class="muted">${st.sets.length ? `${st.sets.length} sets logged. ` : ""}Lovely work.</p>
      </div>
      <button type="button" class="primary" data-pl="finish">Finish</button>`;
  } else if (st.phase === "log") {
    const d = st.draft;
    middle = `
      <div class="pl-center">
        <p class="muted small">${esc(s.item.name)} · set ${s.set} of ${s.sets}</p>
        <h2>How did that go?</h2>
      </div>
      ${d.usesWeight ? `
        <div class="pl-stepper">
          <button type="button" data-pl="w-" aria-label="Less weight">−</button>
          <div><strong>${d.weight}</strong><span class="muted small"> lb</span></div>
          <button type="button" data-pl="w+" aria-label="More weight">+</button>
        </div>` : ""}
      <div class="pl-stepper">
        <button type="button" data-pl="r-" aria-label="Fewer reps">−</button>
        <div><strong>${d.reps}</strong><span class="muted small"> reps</span></div>
        <button type="button" data-pl="r+" aria-label="More reps">+</button>
      </div>
      <div class="grid grid-3">
        ${SET_FEELS.map((f) => `<button type="button" class="tile tint-peach ${d.feel === f.key ? "is-selected" : ""}" data-pl="feel" data-value="${f.key}">${f.label}</button>`).join("")}
      </div>
      <button type="button" class="primary" data-pl="save-set">Log set</button>`;
  } else if (st.phase === "rest") {
    middle = `
      <div class="pl-center">
        <p class="muted small">Rest</p>
        <div class="pl-ring" id="pl-ring"><span id="pl-clock" class="pl-clock">${clock(st.restSeconds)}</span></div>
        <p class="muted">Breathe. Shake it out.</p>
        ${upNext()}
      </div>
      <button type="button" class="soft wide" data-pl="skip-rest">Skip rest</button>`;
  } else {
    const isSet = s.kind === "set";
    const timed = s.kind === "timed";
    middle = `
      <div class="pl-center">
        <p class="muted small">${esc(s.block)}</p>
        <h2 class="pl-move">${esc(s.label ? `${s.item.name}` : s.item.name)}</h2>
        ${s.label ? `<p class="pl-phase">${esc(s.label)}</p>` : ""}
        ${isSet ? `<p class="pl-detail">Set ${s.set} of ${s.sets} · ${s.item.reps[0]}–${s.item.reps[1]} reps${s.item.detail.includes("each side") ? " each side" : ""}</p>`
          : `<p class="pl-detail">${esc(s.item.detail)}</p>`}
        ${timed ? `<div class="pl-ring" id="pl-ring"><span id="pl-clock" class="pl-clock">${clock(s.seconds)}</span></div>`
          : `<span id="pl-clock" class="pl-clock small-clock">0:00</span>`}
        ${s.item.cue ? `<p class="pl-cue">${esc(s.item.cue)}</p>` : ""}
      </div>
      ${isSet ? `<button type="button" class="primary" data-pl="set-done">Done with this set</button>`
        : `<button type="button" class="primary" data-pl="next">${timed ? "Skip ahead" : "Done, next"}</button>`}
      <div class="button-row ${ex?.swap ? "" : "two"}">
        <button type="button" class="soft" data-pl="pause">${isPaused() ? "▶︎ Resume" : "❚❚ Pause"}</button>
        ${ex?.swap ? `<button type="button" class="soft" data-pl="swap">Gentler move</button>` : ""}
        <button type="button" class="soft" data-pl="next">Next ›</button>
      </div>`;
  }

  root().innerHTML = `
    <div class="player">
      <header class="pl-head">
        <button type="button" class="link-button" data-pl="end">End</button>
        <span class="muted small">${esc(st.session.title)}</span>
        <button type="button" class="icon-button small" data-pl="voice" aria-label="Voice ${st.voice ? "on" : "off"}">${st.voice ? "🔊" : "🔇"}</button>
      </header>
      <div class="pl-progress" aria-hidden="true"><i style="width:${Math.round(progress * 100)}%"></i></div>
      ${middle}
    </div>`;
  tick();
}

function upNext() {
  const n = st.steps[st.index + 1];
  if (!n) return "";
  const what = n.kind === "set" && n.item.exerciseId === step().item.exerciseId ? `Set ${n.set} of ${n.sets}` : n.item.name;
  return `<p class="small">Up next: <strong>${esc(what)}</strong></p>`;
}

function endSheet() {
  root().insertAdjacentHTML("beforeend", `
    <div class="pl-end" id="pl-end">
      <div class="pl-end-card">
        <h2>End here?</h2>
        <p class="muted">Ending early is always fine. Whatever you did counts.</p>
        <button type="button" class="primary" data-pl="end-save">Save what I did</button>
        <button type="button" class="soft wide spaced" data-pl="end-discard">Close without saving</button>
        <button type="button" class="link-button center" data-pl="end-cancel">Keep going</button>
      </div>
    </div>`);
}

// ── Taps ─────────────────────────────────────────────────────────

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-pl]");
  if (!el || !st) return;
  const a = el.dataset.pl;
  switch (a) {
    case "set-done": startLog(); break;
    case "save-set": saveSet(); break;
    case "feel": st.draft.feel = el.dataset.value; draw(); break;
    case "w-": changeWeight(-1); draw(); break;
    case "w+": changeWeight(1); draw(); break;
    case "r-": st.draft.reps = Math.max(1, st.draft.reps - 1); draw(); break;
    case "r+": st.draft.reps = Math.min(50, st.draft.reps + 1); draw(); break;
    case "skip-rest": next(); break;
    case "next": next(); break;
    case "swap": swapMove(); break;
    case "pause":
      if (isPaused()) { st.clockStart += now() - st.pausedAt; st.pausedAt = null; }
      else { st.pausedAt = now(); try { speechSynthesis.cancel(); } catch { /* fine */ } }
      draw();
      break;
    case "voice":
      st.voice = !st.voice && "speechSynthesis" in window;
      if (!st.voice) { try { speechSynthesis.cancel(); } catch { /* fine */ } }
      draw();
      break;
    case "finish": finish(true); break;
    case "end": endSheet(); break;
    case "end-save": finish(false); break;
    case "end-discard": { st = null; close(); break; }
    case "end-cancel": document.getElementById("pl-end")?.remove(); break;
  }
});
