// Lets the app open offline.
const CACHE = 'study-manager-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;

  const save = (res) => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)));
    }
    return res;
  };
  if (url.pathname.includes('/assets/')) {
    // These never change (a new version gets a new name), so the saved copy is always right.
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then(save)));
    return;
  }
  // Everything else: the newest from the network, or the saved copy without one.
  const fresh = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache' }) : fetch(req);
  e.respondWith(fresh.then(save).catch(() => caches.match(req).then((hit) => hit || caches.match('./'))));
});
