// Red primero, copia local de respaldo. La API nunca se guarda.
const CACHE = 'tours-vibras-v1', BASE = ['/base.css', '/agencia.css', '/reglas.js', '/fotos.js', '/comun.js', '/agencia.js', '/lib/qrcode.js', '/lib/bricolage.woff2', '/lib/figtree.woff2'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || (u.pathname.startsWith('/api/') && !u.pathname.startsWith('/api/foto/'))) return;
  const k = e.request.mode === 'navigate' ? u.origin + u.pathname : e.request;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(k, c)); } return r; }).catch(async () => (await caches.match(k)) || Response.error()));
});
