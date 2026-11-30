/*
  Lumi — Library
  ==============
  Moves (with how-to cues, joint loads and gentler swaps), saved yoga videos,
  and places and equipment.
*/

import { db } from "../store.js";
import { EXERCISES, MUSCLE_LABELS, EQUIPMENT_LABELS, exercise, maxLoad } from "../engine/library.js";
import { JOINTS, YOGA_STYLES, yogaLabel } from "../engine/vocab.js";
import { esc } from "../ui.js";

let section = "moves";
let favoritesOnly = false;

export const setLibrarySection = (s) => { section = s; };
export const toggleFavoritesOnly = () => { favoritesOnly = !favoritesOnly; };

export function renderLibrary() {
  const tabs = [["moves", "Moves"], ["yoga", "Yoga"], ["places", "Places"]];
  return `
    <header class="screen-head"><h1>Library</h1></header>
    <div class="segmented-bar" role="tablist">
      ${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${section === k}" class="${section === k ? "is-selected" : ""}" data-action="lib-section" data-value="${k}">${l}</button>`).join("")}
    </div>
    ${section === "moves" ? moves() : section === "yoga" ? yoga() : places()}`;
}

function moves() {
  const favs = db().favorites;
  const groups = Object.keys(MUSCLE_LABELS).map((g) => {
    const items = EXERCISES.filter((e) => e.muscle === g && (!favoritesOnly || favs.includes(e.id)));
    if (!items.length) return "";
    return `
      <h3 class="block-title">${MUSCLE_LABELS[g]}</h3>
      <ul class="plain-list card list-card">
        ${items.map((e) => `
          <li><button type="button" class="list-button" data-action="open-exercise" data-value="${e.id}">
            <span>${esc(e.name)}</span><span>${favs.includes(e.id) ? "💗" : ""} ›</span>
          </button></li>`).join("")}
      </ul>`;
  }).join("");
  return `
    <label class="toggle-row card"><span>Favorites only</span>
      <input type="checkbox" data-action="lib-favorites-only" ${favoritesOnly ? "checked" : ""}></label>
    ${groups || `<p class="muted center">Tap 💗 on a move to keep it here.</p>`}`;
}

export function exerciseSheet(id) {
  const e = exercise(id);
  const p = db().profile;
  const fav = db().favorites.includes(id);
  const swap = e.swap ? exercise(e.swap) : null;
  const heavy = maxLoad(e) >= 2;
  const words = ["Easy", "Some", "A lot"];
  const tints = ["leaf", "gold", "coral"];
  return `
    <h2>${esc(e.name)}</h2>
    <p class="muted small">${EQUIPMENT_LABELS[e.equipment]} · ${MUSCLE_LABELS[e.muscle]}</p>
    <p>${esc(e.cues)}</p>
    <h3 class="block-title">Gentle on your joints</h3>
    <ul class="plain-list card list-card">
      ${JOINTS.map((j) => `<li class="done-row"><span>${j.label}</span><span class="text-${tints[e.load[j.key]]}">${words[e.load[j.key]]}</span></li>`).join("")}
    </ul>
    ${swap ? `<h3 class="block-title">Gentler swap</h3><p><strong>${esc(swap.name)}</strong>: ${esc(swap.cues)}</p>` : ""}
    <div class="stack">
      <button type="button" class="soft wide" data-action="toggle-favorite" data-value="${id}">${fav ? "💗 In your favorites" : "🤍 Add to favorites"}</button>
      ${heavy ? `
        <label class="toggle-row"><span>This move feels fine for me</span>
          <input type="checkbox" data-action="toggle-fine" data-value="${id}" ${p.movesMarkedFine.includes(id) ? "checked" : ""}></label>
        <p class="muted small">Lumi leaves this move out by default. Turn this on if it feels good for your body.</p>` : ""}
    </div>`;
}

function yoga() {
  const videos = [...db().videos].reverse();
  return `
    ${videos.length ? "" : `<p class="muted card">Paste links to the YouTube classes you love. Lumi will suggest one each evening that fits your day.</p>`}
    <ul class="plain-list">
      ${videos.map((v) => `
        <li class="card video-row">
          <div>
            <strong>${esc(v.title)}</strong>
            <p class="muted small">${v.minutes} min · ${v.styles.map(yogaLabel).join(", ") || "Any style"}</p>
          </div>
          <div class="video-buttons">
            <button type="button" class="icon-button" data-action="video-favorite" data-value="${esc(v.id)}" aria-label="Favorite">${v.favorite ? "💗" : "🤍"}</button>
            <button type="button" class="icon-button" data-action="open-video" data-value="${esc(v.id)}" aria-label="Open in YouTube">▶︎</button>
            <button type="button" class="icon-button" data-action="video-delete" data-value="${esc(v.id)}" aria-label="Remove">✕</button>
          </div>
        </li>`).join("")}
    </ul>
    <button type="button" class="soft wide" data-action="open-add-video">＋ Add video</button>`;
}

export function addVideoSheet() {
  return `
    <h2>Add a yoga video</h2>
    <form id="video-form" class="form">
      <label>YouTube link
        <input name="url" type="url" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="https://youtu.be/…" required>
      </label>
      <label>Title
        <input name="title" type="text" placeholder="Yin for tight hips">
      </label>
      <label>Minutes
        <input name="minutes" type="number" inputmode="numeric" min="5" max="120" step="5" value="30">
      </label>
      <fieldset class="checks">
        <legend>Style</legend>
        ${YOGA_STYLES.map((s) => `<label><input type="checkbox" name="styles" value="${s.key}"><span>${s.label}</span></label>`).join("")}
      </fieldset>
      <p class="form-error" id="video-error" hidden>That doesn't look like a YouTube link.</p>
      <button type="submit" class="primary">Save</button>
    </form>`;
}

export function readVideoForm(form) {
  const f = new FormData(form);
  const url = String(f.get("url") ?? "").trim();
  let ok = false;
  try {
    const host = new URL(url).hostname;
    ok = host.endsWith("youtube.com") || host === "youtu.be";
  } catch { ok = false; }
  if (!ok) return null;
  return {
    url,
    title: String(f.get("title") ?? "").trim() || "Yoga class",
    minutes: Math.max(5, Number(f.get("minutes")) || 30),
    styles: f.getAll("styles").map(String),
  };
}

function places() {
  const list = db().profile.places;
  return `
    <ul class="plain-list card list-card">
      ${list.map((p, i) => `<li class="done-row"><span>${esc(p)}</span>
        <button type="button" class="icon-button small" data-action="place-delete" data-value="${i}" aria-label="Remove">✕</button></li>`).join("")}
    </ul>
    <form id="place-form" class="inline-form">
      <input name="place" type="text" placeholder="Add a place or piece of kit">
      <button type="submit" class="soft">Add</button>
    </form>`;
}
