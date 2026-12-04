// Park Days offline cache. Bump VERSION on every deploy.
const VERSION = "pd-8e302f8f5b";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-512.png",
  "maps/epcot.json", "maps/epic.json", "maps/hs.json", "maps/ioa.json", "maps/mk.json", "maps/usf.json"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== "fonts").map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.host)) {
    // fonts: cache on first use, then serve offline
    e.respondWith(caches.open("fonts").then(c => c.match(req).then(hit => hit || fetch(req).then(r => { c.put(req, r.clone()); return r; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  // app + maps: network first (fresh when there's signal), cache when the park Wi-Fi gives up
  e.respondWith(fetch(req, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match("index.html"))));
});
