/*
  Lumi — small helpers for drawing screens
  ========================================
*/

/** Makes any text safe to put inside HTML. Always use it for things she typed. */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const sheetRoot = () => document.getElementById("sheet-root");

/** Opens a bottom sheet. `html` is its inside; tapping the dim background closes it. */
export function openSheet(html, { tall = false } = {}) {
  const root = sheetRoot();
  root.innerHTML = `
    <div class="sheet-backdrop" data-action="close-sheet"></div>
    <section class="sheet ${tall ? "sheet-tall" : ""}" role="dialog" aria-modal="true">
      <div class="sheet-grabber" aria-hidden="true"></div>
      ${html}
    </section>`;
  root.hidden = false;
  requestAnimationFrame(() => root.classList.add("is-open"));
  document.body.classList.add("no-scroll");
}

export function closeSheet() {
  const root = sheetRoot();
  root.classList.remove("is-open");
  document.body.classList.remove("no-scroll");
  setTimeout(() => { if (!root.classList.contains("is-open")) { root.hidden = true; root.innerHTML = ""; } }, 250);
}

export const isSheetOpen = () => !sheetRoot().hidden;

let toastTimer;
export function toast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.classList.add("is-shown");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-shown"), 2600);
}

export const range = ([a, b]) => (a === b ? `${a} min` : `${a}–${b} min`);

export function greetingWord(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  return "Good evening";
}

/** A gentle little vibration on supported phones (iPhone ignores it). */
export const tap = () => { try { navigator.vibrate?.(8); } catch { /* fine */ } };
