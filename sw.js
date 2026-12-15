const CACHE = 'lemon-mishwar-2027-v3';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png', './icon-180.png', './assets/logo/favicon.svg', './assets/logo/logo-compact.svg', './assets/logo/app-icon.svg', './assets/lemon-2027-icons/sprite.svg', './assets/lemon-2027-icons/lemon-icons.css', './assets/lemon-2027-icons/lemon-icons.js', './assets/customize.css', './assets/customize.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
function cachePut(request, res) {
  if (!res || !res.ok) return;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // Navigations (the app page itself): network-first so updates show immediately,
  // cache only as offline fallback. This stops the old version sticking around.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then((res) => {
        cachePut(e.request, res);
        return res;
      }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  // Static assets: cache-first. On network failure return the cached copy only —
  // never index.html for an asset request (wrong MIME type / broken icon offline).
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      cachePut(e.request, res);
      return res;
    }).catch(() => new Response('', { status: 504, statusText: 'Offline' })))
  );
});
