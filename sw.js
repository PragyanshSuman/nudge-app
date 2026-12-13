// Nudge app: works offline, and handles taps on reminder notifications.
const CACHE = "nudge-app-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// network first, fall back to the saved copy (so the app opens without internet)
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request)
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    })
    .catch(() => caches.match(e.request).then((r) => r || caches.match("./"))));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const itemId = e.notification.data?.itemId || "";
  const action = e.action || "open";
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (wins.length) {
      await wins[0].focus();
      wins[0].postMessage({ type: "reminder-action", action, itemId });
      return;
    }
    await self.clients.openWindow(`./?action=${encodeURIComponent(action)}&item=${encodeURIComponent(itemId)}#home`);
  })());
});
