import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;

function filesIn(dir) {
  return readdirSync(join(ROOT, dir)).flatMap(name => {
    const rel = join(dir, name);
    return statSync(join(ROOT, rel)).isDirectory() ? filesIn(rel) : [rel];
  });
}

const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
const precached = [...sw.matchAll(/'\.\/([^']*)'/g)].map(m => m[1]);

test('el service worker precachea todos los archivos de la app', () => {
  const appFiles = [
    'index.html', 'manifest.webmanifest',
    ...filesIn('css'), ...filesIn('js'), ...filesIn('icons'),
  ].map(f => relative('.', f));
  const missing = appFiles.filter(f => !precached.includes(f));
  assert.deepEqual(missing, [], `faltan en sw.js: ${missing.join(', ')}`);
});

test('todo lo que precachea el service worker existe', () => {
  for (const f of precached.filter(Boolean)) {
    assert.ok(statSync(join(ROOT, f)).isFile(), `${f} no existe`);
  }
});

test('el manifest es válido y apunta a íconos existentes', () => {
  const m = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(m.start_url, './');
  assert.equal(m.display, 'standalone');
  assert.ok(m.icons.some(i => i.sizes === '512x512' && i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(statSync(join(ROOT, i.src)).isFile(), i.src);
});

test('sw.js está al día con los archivos actuales (si falla: npm run sw)', async () => {
  const { buildServiceWorker } = await import('../dev/build-sw.mjs');
  assert.equal(sw, buildServiceWorker());
});

test('las descripciones de la app hablan del partido, no solo de la entrada en calor', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
  const page = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const meta = page.match(/<meta name="description" content="([^"]*)"/)[1];
  for (const [where, text] of [['manifest', manifest.description], ['index.html', meta], ['package.json', pkg.description]]) {
    assert.match(text, /partido/i, where);
    assert.doesNotMatch(text, /^Entrada en calor guiada/, where);
  }
});

// Ejecuta sw.js con un entorno falso de service worker y devuelve lo que
// pidió precachear al instalarse.
async function precacheRequests() {
  const handlers = {};
  const added = [];
  class FakeRequest {
    constructor(url, init = {}) { this.url = url; this.cache = init.cache ?? 'default'; }
  }
  const self = { addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  const caches = { open: async () => ({ addAll: async list => { added.push(...list); } }) };
  new Function('self', 'caches', 'Request', 'location', 'fetch', sw)(self, caches, FakeRequest, { origin: 'https://x' }, () => {});
  let installed;
  handlers.install({ waitUntil: p => { installed = p; } });
  await installed;
  return added;
}

test('al instalarse, el service worker pide cada archivo salteando la caché HTTP', async () => {
  const requests = await precacheRequests();
  // precached incluye './index.html' dos veces: en la lista y en el manejador de fetch.
  assert.equal(requests.length, new Set(precached).size);
  for (const r of requests) {
    assert.equal(typeof r, 'object', 'tiene que ser un Request, no una URL suelta');
    assert.equal(r.cache, 'reload', `${r.url} se pide con cache "${r.cache}"`);
  }
});

test('la versión cubre la lógica del service worker, no solo los archivos de la app', async () => {
  const { appFiles } = await import('../dev/build-sw.mjs');
  const { createHash } = await import('node:crypto');
  // Hash que saldría si la versión dependiera solo de los archivos.
  const hash = createHash('sha256');
  for (const f of appFiles()) hash.update(f).update(readFileSync(join(ROOT, f)));
  const filesOnly = `blindex-${hash.digest('hex').slice(0, 10)}`;
  assert.notEqual(sw.match(/const VERSION = '([^']+)'/)[1], filesOnly);
});

test('al activarse, el service worker borra solo cachés viejas de Blindex', async () => {
  const handlers = {};
  const deleted = [];
  const version = sw.match(/const VERSION = '([^']+)'/)[1];
  const self = { addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  const caches = {
    keys: async () => ['blindex-vieja', 'otra-app-v1', version],
    delete: async key => { deleted.push(key); },
  };
  new Function('self', 'caches', 'Request', 'location', 'fetch', sw)(self, caches, class {}, { origin: 'https://x' }, () => {});
  let activated;
  handlers.activate({ waitUntil: p => { activated = p; } });
  await activated;
  assert.deepEqual(deleted, ['blindex-vieja']);
});
