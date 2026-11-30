/*
  Lumi — service worker
  =====================
  Keeps a copy of the app's own files on your phone so it opens offline.
  It never touches your check-ins or plans.

  When you change any file, bump the version number below (v1 → v2),
  and APP_VERSION in js/app.js to match. That tells phones to fetch the
  fresh files.
*/

const CACHE = "lumi-v2";

const APP_FILES = [
  "./",
  "index.html",
  "css/style.css",
  "js/app.js",
  "js/store.js",
  "js/planner.js",
  "js/ui.js",
  "js/engine/vocab.js",
  "js/engine/library.js",
  "js/engine/dates.js",
  "js/engine/context.js",
  "js/engine/sessions.js",
  "js/engine/plan.js",
  "js/engine/reason.js",
  "js/engine/progression.js",
  "js/engine/yoga.js",
  "js/engine/calendar.js",
  "js/engine/player.js",
  "js/engine/walks.js",
  "js/engine/insights.js",
  "js/screens/checkin.js",
  "js/screens/today.js",
  "js/screens/session.js",
  "js/screens/log.js",
  "js/screens/week.js",
  "js/screens/insights.js",
  "js/screens/library.js",
  "js/screens/settings.js",
  "js/screens/player.js",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache first (fast, works offline), then the network for anything new.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && new URL(req.url).origin === location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    }).catch(() => caches.match("index.html")))
  );
});
