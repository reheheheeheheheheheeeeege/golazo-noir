// Website only. Always tries the network first, so updates show at once; the saved copy is for when there is no signal.
const KEEP = 'golazo-shell';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(KEEP).then(k => k.put(u.pathname, c))); } return r; }).catch(async () => (await caches.match(u.pathname)) || Response.error()));
});
