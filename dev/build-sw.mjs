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

// Código del service worker para una versión y una lista de archivos.
const template = (version, files) => `// Service worker: guarda la app en caché para que funcione sin conexión.
// ARCHIVO GENERADO por dev/build-sw.mjs (npm run sw): no editar a mano.
// VERSION es un hash del contenido: cualquier cambio fuerza la actualización.

const VERSION = '${version}';
const ASSETS = [
  './',
${files.map(f => `  './${f}',`).join('\n')}
];

// Al instalarse baja todos los archivos salteando la caché HTTP del navegador
// (cache: 'reload'). Sin esto, un archivo bajado hace pocos minutos se
// reutiliza aunque en el servidor ya haya una versión nueva, y la caché de la
// versión nueva queda con archivos viejos adentro.
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION).then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))),
  );
  self.skipWaiting();
});

// Al activarse borra las versiones anteriores de Blindex. Solo las propias:
// el origen (usuario.github.io) se comparte con otros proyectos de Pages.
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('blindex-') && k !== VERSION).map(k => caches.delete(k))))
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

// La versión es un hash de los archivos de la app y de la lógica del propio
// service worker: si cambia cualquiera de los dos, los celulares actualizan.
export function buildServiceWorker() {
  const files = appFiles();
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(readFileSync(join(ROOT, f)));
  hash.update(template('', files));
  return template(`blindex-${hash.digest('hex').slice(0, 10)}`, files);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(join(ROOT, 'sw.js'), buildServiceWorker());
  console.log('sw.js actualizado');
}
