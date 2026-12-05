// Service worker: la app abre y funciona sin conexión (los datos del hogar se guardan en el teléfono).
// Sube el número de versión cuando cambies archivos para forzar la actualización.
const V = 'menu-casa-v5';
const FONTS = 'menu-casa-fonts';
const SHELL = ['./', './index.html', './app.js', './data.js', './sync.js', './supabase-config.js', './vendor/supabase.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/logo.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // stale-while-revalidate: abre al instante y se actualiza en segundo plano
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(r, { ignoreSearch: true });
      const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(r);
      if (hit) return hit;
      const res = await fetch(r);
      c.put(r, res.clone());
      return res;
    }));
  }
  // Supabase va directo a la red: la app guarda su propia copia y cola de cambios.
});
