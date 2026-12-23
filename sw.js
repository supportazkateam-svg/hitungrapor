const CACHE_NAME = 'hitungrapor-v2';

const APP_SHELL = [
  '/ringkasan',
  '/jenjang',
  '/input-nilai',
  '/simulasi',
  '/laporan',
  '/privasi',
  '/site.webmanifest',
  '/assets/css/styles.css',
  '/assets/js/config.js',
  '/assets/js/state.js',
  '/assets/js/ui.js',
  '/assets/js/pages/jenjang.js',
  '/assets/js/pages/ringkasan.js',
  '/assets/js/pages/input-nilai.js',
  '/assets/js/pages/simulasi.js',
  '/assets/js/pages/laporan.js',
  '/assets/favicon.svg',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/apple-touch-icon.png',
  '/assets/azkateam-logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        APP_SHELL.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Selalu ambil version.json langsung dari jaringan (jangan pernah dari cache)
  if (url.origin === self.location.origin && url.pathname === '/version.json') {
    event.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  // HTML navigation: network-first, fallback to cached page or /ringkasan
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('/ringkasan')))
    );
    return;
  }

  // Same-origin static assets: stale-while-revalidate for fast offline loads
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
