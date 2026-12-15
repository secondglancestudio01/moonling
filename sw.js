// Moonling offline support. Version changes on every build so phones pick up updates.
const CACHE = "moonling-4064b474";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const url = new URL(r.url);
  if (url.origin !== location.origin) { e.respondWith(fetch(r).catch(() => caches.match(r))); return; }
  // Pages: try the network first so updates arrive, fall back to the saved copy offline.
  if (r.mode === "navigate") { e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(k => k.put("index.html", c)); return res; }).catch(() => caches.match("index.html"))); return; }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
// Reminders sent by the Moonling server.
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || "Moonling", { body: d.body || "", tag: d.tag || "moonling", icon: "icon-192.png", badge: "icon-192.png", data: { url: d.tag === "gift" ? "./#friends" : "./" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    for (const w of ws) { if ("focus" in w) { if (url.includes("#") && "navigate" in w) w.navigate(url); return w.focus(); } }
    return clients.openWindow(url);
  }));
});
