// Genera sw.js con la lista de archivos de la app y una versión que es un
// hash de su contenido: cualquier cambio produce una versión nueva y los
// celulares descargan la actualización.
// Uso: npm run sw   (un test falla si sw.js quedó desactualizado)
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

function filesIn(dir) {
  return readdirSync(join(ROOT, dir)).sort().flatMap(name => {
    const rel = `${dir}/${name}`;
    return statSync(join(ROOT, rel)).isDirectory() ? filesIn(rel) : [rel];
  });
}

export function appFiles() {
  return ['index.html', 'manifest.webmanifest', ...filesIn('css'), ...filesIn('icons'), ...filesIn('js')];
}

export function buildServiceWorker() {
  const files = appFiles();
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(readFileSync(join(ROOT, f)));
  const version = `blindex-${hash.digest('hex').slice(0, 10)}`;

  return `// Service worker: guarda la app en caché para que funcione sin conexión.
// ARCHIVO GENERADO por dev/build-sw.mjs (npm run sw): no editar a mano.
// VERSION es un hash del contenido: cualquier cambio fuerza la actualización.

const VERSION = '${version}';
const ASSETS = [
  './',
${files.map(f => `  './${f}',`).join('\n')}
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
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(join(ROOT, 'sw.js'), buildServiceWorker());
  console.log('sw.js actualizado');
}
