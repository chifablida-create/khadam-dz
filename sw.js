const CACHE_NAME = 'khadam-dz-pwa-v13';
const PRECACHE_ASSETS = ['/manifest.json?v=20261207', '/pwa-192x192.png?v=20261207', '/pwa-512x512.png?v=20261207', '/pwa-maskable-512x512.png?v=20261207', '/icon-512x512.png?v=20261207', '/favicon.png?v=20261207', '/apple-touch-icon.png?v=20261207'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE_NAME).then((c) => Promise.allSettled(PRECACHE_ASSETS.map((u) => c.add(u)))).catch(() => {})); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, clone)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request).then((c) => c || (e.request.mode === 'navigate' ? caches.match('/') : undefined)))
  );
});