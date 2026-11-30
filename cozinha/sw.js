const V = 'cp-1', CASCA = ['/cozinha/', '/cozinha/app.css', '/cozinha/app.js', '/cozinha/procura.js', '/cozinha/montserrat.ttf', '/cozinha/manifest.webmanifest', '/cozinha/icone-192.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(CASCA)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('cp-') && x !== V && x !== 'cp-fotos').map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/cozinha/') || u.pathname.startsWith('/cozinha/api/')) return;
  const foto = u.pathname.startsWith('/cozinha/fotos/');
  e.respondWith(foto
    ? caches.open('cp-fotos').then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }))
    : fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(V).then((c) => c.put(e.request, k)); } return r; }).catch(async () => (await caches.match(e.request)) || caches.match('/cozinha/')));
});
