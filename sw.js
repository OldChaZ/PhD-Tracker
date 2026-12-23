// Cache just this app's static assets on localhost or HTTPS.
const version = "phd-tracker-v1.2.0-2";
const files = ["./", "index.html", "styles.css", "app.js", "workout.js", "progress.js",
  "reminders.js", "calendar.js", "mobile.js", "alerts.js",
  "icon.svg", "icon-192.png", "icon-512.png", "manifest.webmanifest", "activities.webp", "valley.webp"];
const urls = files.map(file => new URL(file, self.location).href);
self.addEventListener("install", event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(urls)).then(() => self.skipWaiting()));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const area = event.notification.data?.area;
  if (!["reading","writing","exercise","overview"].includes(area)) return;
  const target = new URL("./",self.registration.scope);
  target.hash = area;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type:"window",includeUncontrolled:true });
    const tracker = windows.find(client => {
      const url = new URL(client.url);
      return url.origin === target.origin && [target.pathname,target.pathname+"index.html"].includes(url.pathname);
    });
    if (!tracker) return self.clients.openWindow(target.href);
    await tracker.focus();
    tracker.postMessage({type:"tracker-alert",area});
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("phd-tracker-") && key !== version)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  url.hash = "";
  if (event.request.method !== "GET" || !urls.includes(url.href)) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(url.href, {cacheName: version})));
});
