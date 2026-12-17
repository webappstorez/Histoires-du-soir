/* Histoires du soir — service worker : permet d'ouvrir l'appli sans connexion */
const CACHE = "hds-app-v1";
const APP = ["./", "./index.html"];
const CDN = ["https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP).then(() => Promise.all(CDN.map(u => c.add(u).catch(() => {}))))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  const isApp = url.origin === location.origin && (req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("index.html") || url.pathname.endsWith("sw.js"));
  if (isApp) {
    // Réseau d'abord (pour avoir toujours la dernière version), copie en cache si hors ligne
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(url.pathname.endsWith("sw.js") ? req : "./index.html", c)); } return r; })
      .catch(() => caches.match("./index.html").then(r => r || caches.match("./"))));
    return;
  }
  if (CDN.includes(req.url) || url.host === "fonts.googleapis.com" || url.host === "fonts.gstatic.com") {
    // Bibliothèques et polices : cache d'abord
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { const c = n.clone(); caches.open(CACHE).then(k => k.put(req, c)); return n; })));
  }
});
