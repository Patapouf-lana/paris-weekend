const CACHE = 'paris-a-deux-programme-v6';
const PRECACHE = [];
const SHELL = [
  './', './manifest.webmanifest', './icons/apple-touch-icon.png?v=red-20261215',
  './icons/icon-192.png?v=red-20261215', './icons/icon-512.png?v=red-20261215', ...PRECACHE
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('paris-a-deux-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request, {cache:'no-cache'});
        if (response.ok) await cache.put('./', response.clone());
        return response;
      } catch {
        return await cache.match('./') || Response.error();
      }
    }
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && request.destination === 'image') {
      await cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  })());
});
