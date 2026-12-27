const CACHE_NAME = 'hitungrapor-v4';
const ASSET_VER = '2.3.0';

const APP_SHELL = [
  '/ringkasan',
  '/jenjang',
  '/input-nilai',
  '/simulasi',
  '/laporan',
  '/privasi',
  '/site.webmanifest',
  `/assets/css/styles.css?v=${ASSET_VER}`,
  `/assets/js/config.js?v=${ASSET_VER}`,
  `/assets/js/state.js?v=${ASSET_VER}`,
  `/assets/js/ui.js?v=${ASSET_VER}`,
  `/assets/js/ocr.js?v=${ASSET_VER}`,
  `/assets/js/pages/jenjang.js?v=${ASSET_VER}`,
  `/assets/js/pages/ringkasan.js?v=${ASSET_VER}`,
  `/assets/js/pages/input-nilai.js?v=${ASSET_VER}`,
  `/assets/js/pages/simulasi.js?v=${ASSET_VER}`,
  `/assets/js/pages/laporan.js?v=${ASSET_VER}`,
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

  // JS & CSS: network-first agar perubahan terbaru langsung aktif saat online, fallback cache saat offline
  if (url.origin === self.location.origin && (url.pathname.startsWith('/assets/js/') || url.pathname.startsWith('/assets/css/'))) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Same-origin static media/manifest: stale-while-revalidate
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
