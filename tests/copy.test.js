// Cuida el voseo rioplatense en los textos de la app: detecta formas de
// tuteo o acentos que no corresponden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const filesIn = dir => readdirSync(join(ROOT, dir)).flatMap(name => {
  const rel = join(dir, name);
  return statSync(join(ROOT, rel)).isDirectory() ? filesIn(rel) : [rel];
});

const FORBIDDEN = [
  [/Prepárate/, 'Preparate'],
  [/\bDá\b/, 'Da'],
  [/\bMantén\b/, 'Mantené'],
  [/\bElige\b/, 'Elegí'],
  [/\bHaz\b/, 'Hacé'],
  [/\bPulsa\b/, 'Tocá'],
];

test('los textos de la app usan voseo', () => {
  const found = [];
  for (const file of ['index.html', ...filesIn('js')]) {
    const text = readFileSync(join(ROOT, file), 'utf8');
    for (const [re, fix] of FORBIDDEN) {
      if (re.test(text)) found.push(`${file}: "${text.match(re)[0]}" → "${fix}"`);
    }
  }
  assert.deepEqual(found, []);
});
