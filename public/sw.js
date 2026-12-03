// Horizontal Memory — service worker (offline-first, no dependencies, no analytics).
// It only caches this site's own files.
const VERSION = "hm-__BUILD__"; // replaced at build time with a content hash
const SHELL = `${VERSION}-shell`;
const ASSETS = `${VERSION}-assets`;

const SCOPE = self.registration.scope; // e.g. https://example.com/
const SCOPE_PATH = new URL(SCOPE).pathname;
const rel = (p) => new URL(p, SCOPE).href;

// Every file the build emitted (injected by vite.config.js) — so the whole site works offline after the first visit.
const BUILD_FILES = /*__PRECACHE__*/ [];
const PAGES = ["./"].map(rel);
const FILES = BUILD_FILES.map(rel);

self.addEventListener("install", (e) => {
  e.waitUntil(
    Promise.all([caches.open(SHELL).then((c) => c.addAll(PAGES)), caches.open(ASSETS).then((c) => c.addAll(FILES))]).then(() =>
      self.skipWaiting(),
    ),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Vary and ?v= query strings must not turn a cached file into an offline miss.
const MATCH = { ignoreVary: true, ignoreSearch: true };

const cacheFirst = async (req, name) => {
  const cache = await caches.open(name);
  const hit = await cache.match(req, MATCH);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.status === 200) cache.put(req, res.clone());
  return res;
};

const staleWhileRevalidate = async (req, name) => {
  const cache = await caches.open(name);
  // Precached files (manifest, favicons…) live in the assets cache until a fresher copy lands here.
  const hit = (await cache.match(req, MATCH)) ?? (await caches.match(req, MATCH));
  const net = fetch(req).then((res) => {
    if (res.status === 200) cache.put(req, res.clone());
    return res;
  });
  if (!hit) return net;
  net.catch(() => {}); // offline: the cached copy is served
  return hit;
};

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Pages: network first, fall back to the cached shell when offline.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put(rel("./"), copy));
          }
          return res;
        })
        .catch(() => caches.match(rel("./"), MATCH)),
    );
    return;
  }

  // Hashed bundles, photos, icons: cache first.
  // (mediapipe/ is large: it is cached the first time hand navigation is switched on, not before)
  if (/^(assets|photos|icons|mediapipe)\//.test(url.pathname.slice(SCOPE_PATH.length))) {
    e.respondWith(cacheFirst(req, ASSETS));
  } else {
    e.respondWith(staleWhileRevalidate(req, SHELL));
  }
});
