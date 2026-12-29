// Finanxe · Copyright (C) 2026 Marcos Bucarey · SPDX-License-Identifier: AGPL-3.0-or-later (see LICENSE)
// Finanxe works offline once it has been opened online (that visit saves the copy). It tries the network first (to get the latest version);
// with no connection it uses the saved copy. The DATA never goes through here: it lives on the device (IndexedDB).
const VERSION = "2026.12.28.10";  // written by .githooks/pre-commit: YEAR.MONTH.DAY.N
const CACHE = "finanxe-" + VERSION;
const FILES = ["./", "./app.css", "./check.js", "./i18n.js", "./xlsx.js", "./demo.js", "./app.js", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./legal/"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const network = fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  });
  const slow = new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 4000));
  e.respondWith(Promise.race([network, slow]).catch(() =>
    caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("./")).then(r => r || network)));
});
