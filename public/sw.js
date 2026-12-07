// Khadam DZ Production PWA Service Worker (v13 - Installable WebAPK + Network-First Freshness)
const CACHE_NAME = 'khadam-dz-pwa-v13';
const PRECACHE_ASSETS = [
  '/manifest.json?v=20261207',
  '/pwa-192x192.png?v=20261207',
  '/pwa-512x512.png?v=20261207',
  '/pwa-maskable-512x512.png?v=20261207',
  '/icon-512x512.png?v=20261207',
  '/favicon.png?v=20261207',
  '/apple-touch-icon.png?v=20261207'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE_ASSETS.map((url) => cache.add(url))))
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const responseClone = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, responseClone))
            .catch(() => {});
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === 'navigate') {
            return caches.match('/').then((rootCached) => rootCached || caches.match('/index.html'));
          }
          return undefined;
        })
      )
  );
});
