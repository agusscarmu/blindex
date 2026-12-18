// Service worker: guarda la app en caché para que funcione sin conexión.
// ARCHIVO GENERADO por dev/build-sw.mjs (npm run sw): no editar a mano.
// VERSION es un hash del contenido: cualquier cambio fuerza la actualización.

const VERSION = 'blindex-676af842d7';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/icon.svg',
  './js/core/audio.js',
  './js/core/engine.js',
  './js/core/flow.js',
  './js/core/format.js',
  './js/core/match.js',
  './js/core/steps.js',
  './js/core/storage.js',
  './js/core/update.js',
  './js/core/wakelock.js',
  './js/data/exercises.js',
  './js/data/routines.js',
  './js/figure/render.js',
  './js/figure/skeleton.js',
  './js/main.js',
  './js/router.js',
  './js/views/common.js',
  './js/views/done.js',
  './js/views/home.js',
  './js/views/icons.js',
  './js/views/match-play.js',
  './js/views/match-result.js',
  './js/views/match-routine.js',
  './js/views/match-setup.js',
  './js/views/match-summary.js',
  './js/views/player.js',
  './js/views/routine.js',
  './js/views/routines.js',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Primero caché, después red. Las navegaciones devuelven index.html
// (las rutas van en el #, así que siempre es la misma página).
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const key = request.mode === 'navigate' ? './index.html' : request;
  event.respondWith(
    caches.match(key, { ignoreSearch: true }).then(hit => hit || fetch(request).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then(cache => cache.put(request, copy));
      }
      return res;
    })),
  );
});
