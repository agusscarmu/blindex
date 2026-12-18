import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSteps, routineDuration } from '../js/core/steps.js';

const EXS = {
  trote: { id: 'trote', name: 'Trote' },
  skip: { id: 'skip', name: 'Skipping' },
  pierna: { id: 'pierna', name: 'Balanceo', sides: true },
};
const OPTS = { prepFirst: 5, prep: 3, switchSide: 2 };

test('un ejercicio sin lados genera preparación y trabajo', () => {
  const steps = buildSteps({ items: [{ ex: 'trote', dur: 60 }] }, EXS, OPTS);
  assert.deepEqual(
    steps.map(s => [s.kind, s.exId, s.side, s.dur, s.exIndex]),
    [['prep', 'trote', 0, 5, 0], ['work', 'trote', 0, 60, 0]],
  );
});

test('la primera preparación es más larga que las siguientes', () => {
  const steps = buildSteps({ items: [{ ex: 'trote', dur: 60 }, { ex: 'skip', dur: 30 }] }, EXS, OPTS);
  const preps = steps.filter(s => s.kind === 'prep').map(s => s.dur);
  assert.deepEqual(preps, [5, 3]);
});

test('un ejercicio con lados genera ambos lados con cambio en el medio', () => {
  const steps = buildSteps({ items: [{ ex: 'trote', dur: 10 }, { ex: 'pierna', dur: 20 }] }, EXS, OPTS);
  assert.deepEqual(
    steps.slice(2).map(s => [s.kind, s.side, s.dur, s.exIndex]),
    [['prep', 1, 3, 1], ['work', 1, 20, 1], ['switch', 2, 2, 1], ['work', 2, 20, 1]],
  );
});

test('un ejercicio desconocido tira error claro', () => {
  assert.throws(() => buildSteps({ items: [{ ex: 'nope', dur: 10 }] }, EXS, OPTS), /nope/);
});

test('la duración total suma todos los pasos', () => {
  const routine = { items: [{ ex: 'trote', dur: 60 }, { ex: 'pierna', dur: 20 }] };
  assert.equal(routineDuration(routine, EXS, OPTS), 5 + 60 + 3 + 20 + 2 + 20);
});

test('la duración de trabajo excluye transiciones', () => {
  const routine = { items: [{ ex: 'trote', dur: 60 }, { ex: 'pierna', dur: 20 }] };
  assert.equal(routineDuration(routine, EXS, { ...OPTS, workOnly: true }), 100);
});
