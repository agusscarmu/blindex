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
