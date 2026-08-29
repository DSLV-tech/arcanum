/* ARCANUM service worker
   - HTML/navigations: network-first (always get the latest page when online),
     fall back to cache when offline.
   - Other assets (icons, manifest, fonts): cache-first for speed/offline.
   Bump CACHE when you ship changes to force old caches to clear. */
const CACHE = 'arcanum-v10';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  // fonts are precached so a cold offline install renders correctly
  './fonts/cinzel-400-800-latin-ext.woff2',
  './fonts/cinzel-400-800-latin.woff2',
  './fonts/cinzel-decorative-400-latin-ext.woff2',
  './fonts/cinzel-decorative-400-latin.woff2',
  './fonts/cinzel-decorative-700-latin-ext.woff2',
  './fonts/cinzel-decorative-700-latin.woff2',
  './fonts/cinzel-decorative-900-latin-ext.woff2',
  './fonts/cinzel-decorative-900-latin.woff2',
  './fonts/dm-mono-300-italic-latin-ext.woff2',
  './fonts/dm-mono-300-italic-latin.woff2',
  './fonts/dm-mono-300-latin-ext.woff2',
  './fonts/dm-mono-300-latin.woff2',
  './fonts/dm-mono-400-latin-ext.woff2',
  './fonts/dm-mono-400-latin.woff2',
  './fonts/dm-mono-500-latin-ext.woff2',
  './fonts/dm-mono-500-latin.woff2',
  './fonts/syne-600-800-latin-ext.woff2',
  './fonts/syne-600-800-latin.woff2'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const isHTML = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');

  if (isHTML) {
    // network-first: fetch fresh page, update cache, fall back to cache offline
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // cache-first for static assets
  e.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => cached))
  );
});
