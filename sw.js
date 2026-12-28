// Offline-Start: App-Dateien kommen aus dem Netz, ohne Netz aus dem Zwischenspeicher.
const CACHE = 'knausr-4ad4c9ea65';
const DATEIEN = ['./', 'index.html', 'shim.js', 'update.js', 'beleg.js', 'cloud.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
const SDK = ['app', 'auth', 'firestore'].map(n => `https://www.gstatic.com/firebasejs/13.5.1/firebase-${n}.js`);
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(DATEIEN.map(u => new Request(u, { cache: 'reload' })));
  await Promise.allSettled(SDK.map(u => c.add(u)));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('knausr-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.endsWith('/version.json')) return;
  const fest = (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) || u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com';
  if (u.origin !== location.origin && !fest) return; // Datenbank und Anmeldung nie anfassen
  e.respondWith((async () => {
    const c = await caches.open(CACHE), alt = await c.match(e.request, { ignoreSearch: u.origin === location.origin });
    if (fest && alt) return alt;
    try {
      // Eigene Dateien immer frisch prüfen, sonst hält der Browser alte Versionen bis zu 10 Minuten fest
      const r = u.origin === location.origin ? await fetch(e.request.url, { cache: 'no-cache' }) : await fetch(e.request);
      if (r.ok || r.type === 'opaque') c.put(e.request, r.clone());
      return r;
    } catch (x) {
      if (alt) return alt;
      if (e.request.mode === 'navigate') return (await c.match('index.html')) || Response.error();
      throw x;
    }
  })());
});
