// SodachiNavi Phase02d PWA wrapper. Only public static assets; no child data.
// Each new release increments VERSION. Cache prefix is scoped to this Pages repo.
const VERSION = '20261222-phase02d-pwa1';
const SCOPE = self.registration.scope;
const PREFIX = 'sodachinavi-static:' + SCOPE + ':';
const CACHE = PREFIX + VERSION;
const INDEX = new URL('index.html', SCOPE).href;
const ROOT = new URL('./', SCOPE).href;
const ASSETS = ['index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','QR-LICENSE.txt']
  .map(file => new URL(file, SCOPE).href);
const STATIC = new Set(ASSETS);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Do not activate an incomplete release, or force a reload while a form is open.
    await cache.addAll(ASSETS.map(url => new Request(url, {cache:'reload'})));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Only exact public app URLs, no queries, no other GitHub Pages projects,
  // no external resources, and no input/QR payloads.
  if (url.search || url.hash) return;
  const isEntry = request.mode === 'navigate' && (url.href === ROOT || url.href === INDEX);
  if (!isEntry && !STATIC.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = isEntry ? INDEX : url.href;
    try {
      const response = await fetch(request, {cache:'no-store'});
      if (response.ok && response.type !== 'opaque' && (response.url === key || (isEntry && response.url === ROOT))) {
        // A cache-write failure (e.g. browser quota) must not hide a live response.
        try { await cache.put(key, response.clone()); } catch (_) {}
      }
      if (response.ok) return response;
      return (await cache.match(key)) || response;
    } catch (_) {
      return (await cache.match(key)) || new Response('オフラインです。最初の起動時は通信環境が必要です。', {status:503,headers:{'Content-Type':'text/plain; charset=UTF-8'}});
    }
  })());
});
