/*
  Lumi — app
  ==========
  Draws the current tab, opens sheets, and handles every tap.
  Buttons say what they do with data-action="…"; the ACTIONS table below
  maps each one to what happens.

  When you change any file, bump APP_VERSION here and CACHE in sw.js to match,
  so phones fetch the fresh files.
*/

export const APP_VERSION = "1";

import { db, update, newId, askToPersist, keepsakeJSON, restoreKeepsake } from "./store.js";
import { checkInFor, planFor, swap, gentler, notToday, undoNotToday, acceptShortAlternative, logSession, today } from "./planner.js";
import { openSheet, closeSheet, toast, tap } from "./ui.js";
import { renderCheckIn, checkInAction, resetCheckInDraft } from "./screens/checkin.js";
import { renderToday, notTodaySheet } from "./screens/today.js";
import { sessionSheet, feelSheet } from "./screens/session.js";
import { logSheet, readLogForm } from "./screens/log.js";
import { renderWeek } from "./screens/week.js";
import { renderInsights } from "./screens/insights.js";
import { renderLibrary, setLibrarySection, toggleFavoritesOnly, exerciseSheet, addVideoSheet, readVideoForm } from "./screens/library.js";
import { settingsSheet, readSettingsForm } from "./screens/settings.js";

const SCREENS = { today: renderToday, week: renderWeek, insights: renderInsights, library: renderLibrary };
let tab = "today";
let sheet = null; // which sheet is open, so it can be redrawn after a change

const $ = (id) => document.getElementById(id);

// ── Drawing ──────────────────────────────────────────────────────

function render() {
  $("screen").innerHTML = SCREENS[tab]();
  document.querySelectorAll(".tabbar button").forEach((b) => {
    const on = b.dataset.value === tab;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-current", on ? "page" : "false");
  });
}

function showCheckIn() {
  const el = $("checkin-root");
  el.innerHTML = renderCheckIn();
  if (el.hidden) {
    el.hidden = false;
    el.scrollTop = 0;
    requestAnimationFrame(() => el.classList.add("is-open"));
    document.body.classList.add("no-scroll");
  }
}

function hideCheckIn() {
  const el = $("checkin-root");
  el.classList.remove("is-open");
  document.body.classList.remove("no-scroll");
  setTimeout(() => { el.hidden = true; el.innerHTML = ""; }, 250);
}

function show(name, html, opts) {
  sheet = name;
  openSheet(html, opts);
}

function hide() {
  sheet = null;
  closeSheet();
}

// ── What every button does ───────────────────────────────────────

const ACTIONS = {
  "tab": (v) => { tab = v; window.scrollTo(0, 0); render(); },
  "close-sheet": () => hide(),

  "open-checkin": () => { resetCheckInDraft(); showCheckIn(); },
  "open-settings": () => show("settings", settingsSheet(), { tall: true }),
  "open-log": () => show("log", logSheet(), { tall: true }),
  "open-session": () => show("session", sessionSheet(), { tall: true }),

  "plan-swap": () => { swap(); render(); toast("Here's another idea ✨"); },
  "plan-gentler": () => { gentler(); render(); toast("Softer it is 🌿"); },
  "plan-not-today": () => {
    const plan = planFor();
    // "Not today" offers the 10-minute alternative once, then simply accepts.
    if (plan?.result.main.minutes[1] <= 10) { notToday(); render(); return; }
    show("not-today", notTodaySheet());
  },
  "not-today-walk": () => { acceptShortAlternative(); hide(); render(); },
  "not-today-rest": () => { notToday(); hide(); render(); },
  "plan-undo-not-today": () => { undoNotToday(); render(); },

  "session-done": () => show("feel", feelSheet()),
  "session-feel": (v) => {
    const s = planFor().result.main;
    logSession({ type: s.type, level: s.level, minutes: s.minutes[1], feel: v, template: s.template ?? null, fromPlan: true });
    hide();
    render();
    toast("Lovely. That counts 🌟");
  },

  "open-video": (id) => {
    const v = db().videos.find((x) => x.id === id);
    if (!v) return;
    update(() => { v.timesUsed = (v.timesUsed ?? 0) + 1; v.lastUsed = today(); });
    window.open(v.url, "_blank", "noopener");
  },

  "lib-section": (v) => { setLibrarySection(v); render(); },
  "lib-favorites-only": () => { toggleFavoritesOnly(); render(); },
  "open-exercise": (id) => show("exercise:" + id, exerciseSheet(id), { tall: true }),
  "toggle-favorite": (id) => {
    update((d) => { d.favorites = d.favorites.includes(id) ? d.favorites.filter((x) => x !== id) : [...d.favorites, id]; });
    redrawSheet(); render();
  },
  "toggle-fine": (id) => {
    update((d) => {
      const list = d.profile.movesMarkedFine;
      d.profile.movesMarkedFine = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    });
  },
  "open-add-video": () => show("add-video", addVideoSheet(), { tall: true }),
  "video-favorite": (id) => { update((d) => { const v = d.videos.find((x) => x.id === id); if (v) v.favorite = !v.favorite; }); render(); },
  "video-delete": (id) => {
    if (!confirm("Remove this video from your library?")) return;
    update((d) => { d.videos = d.videos.filter((x) => x.id !== id); });
    render();
  },
  "place-delete": (i) => { update((d) => { d.profile.places.splice(Number(i), 1); }); render(); },

  "keepsake-save": () => saveKeepsake(),
};

function redrawSheet() {
  if (sheet?.startsWith("exercise:")) {
    const body = document.querySelector("#sheet-root .sheet");
    if (body) body.innerHTML = `<div class="sheet-grabber" aria-hidden="true"></div>${exerciseSheet(sheet.slice(9))}`;
  }
}

// ── Keepsakes ────────────────────────────────────────────────────

async function saveKeepsake() {
  const name = `lumi-keepsake-${today()}.json`;
  const file = new File([keepsakeJSON()], name, { type: "application/json" });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "Lumi keepsake" });
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
    update((d) => { d.lastKeepsake = new Date().toISOString(); });
    toast("Keepsake saved 💾");
  } catch (err) {
    if (err?.name !== "AbortError") toast("Couldn't save the keepsake. Try again?");
  }
}

async function restoreFrom(input) {
  const file = input.files?.[0];
  if (!file) return;
  if (!confirm("Replace everything in Lumi with this keepsake?")) { input.value = ""; return; }
  try {
    restoreKeepsake(await file.text());
    hide();
    render();
    toast("Welcome back 🌞");
  } catch (err) {
    toast(err.message || "That file couldn't be read.");
  }
}

// ── Wiring ───────────────────────────────────────────────────────

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el || el.tagName === "INPUT") return;
  const action = el.dataset.action;
  const value = el.dataset.value;

  if (action.startsWith("ci-") || action.startsWith("checkin-")) {
    tap();
    const result = checkInAction(action, value);
    if (result === "close") { hideCheckIn(); render(); } else { showCheckIn(); }
    return;
  }
  const fn = ACTIONS[action];
  if (fn) { event.preventDefault(); fn(value); }
});

document.addEventListener("change", (event) => {
  const el = event.target;
  if (el.dataset.action === "keepsake-restore") return restoreFrom(el);
  if (el.dataset.action === "lib-favorites-only") return ACTIONS["lib-favorites-only"]();
  if (el.dataset.action === "toggle-fine") return ACTIONS["toggle-fine"](el.dataset.value);
});

document.addEventListener("submit", (event) => {
  const form = event.target;
  event.preventDefault();
  if (form.id === "log-form") {
    logSession(readLogForm(form));
    hide(); render(); toast("Added. It all counts 🌟");
  } else if (form.id === "video-form") {
    const video = readVideoForm(form);
    if (!video) { $("video-error").hidden = false; return; }
    update((d) => { d.videos.push({ id: newId(), favorite: false, timesUsed: 0, lastUsed: null, ...video }); });
    hide(); render(); toast("Saved to your yoga library 🌙");
  } else if (form.id === "settings-form") {
    update((d) => { Object.assign(d.profile, readSettingsForm(form)); });
    hide(); render(); toast("Saved");
  } else if (form.id === "place-form") {
    const value = String(new FormData(form).get("place") ?? "").trim();
    if (value) { update((d) => { d.profile.places.push(value); }); render(); }
  }
});

document.addEventListener("keydown", (e) => { if (e.key === "Escape" && sheet) hide(); });

/** Opening the app goes straight to the check-in if she hasn't checked in today. */
function checkInIfNeeded() {
  if (!checkInFor() && $("checkin-root").hidden) {
    tab = "today";
    render();
    resetCheckInDraft();
    showCheckIn();
  } else if (planFor() == null && checkInFor()) {
    render();
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { render(); checkInIfNeeded(); }
});

// ── Start ────────────────────────────────────────────────────────

render();
checkInIfNeeded();
askToPersist();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => { /* offline support is a bonus */ });
}
