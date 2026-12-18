import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../js/core/engine.js';

// Reloj falso controlado por el test (en milisegundos).
function fakeClock() {
  let t = 0;
  return { now: () => t, advance: s => { t += s * 1000; } };
}

// ej 0: prep 5 + work 10 ; ej 1: prep 3 + work 20
const STEPS = [
  { kind: 'prep', exIndex: 0, dur: 5 },
  { kind: 'work', exIndex: 0, dur: 10 },
  { kind: 'prep', exIndex: 1, dur: 3 },
  { kind: 'work', exIndex: 1, dur: 20 },
];

function setup() {
  const clock = fakeClock();
  const engine = createEngine(STEPS, { now: clock.now });
  return { clock, engine };
}

const kinds = events => events.map(e => e.type);

test('start emite el primer paso y arranca con el tiempo completo', () => {
  const { engine } = setup();
  engine.start();
  const events = engine.tick();
  assert.deepEqual(events.find(e => e.type === 'step'), { type: 'step', index: 0 });
  const s = engine.state();
  assert.equal(s.index, 0);
  assert.equal(s.remaining, 5);
  assert.equal(s.running, true);
});

test('al agotarse un paso pasa al siguiente y arrastra el tiempo sobrante', () => {
  const { clock, engine } = setup();
  engine.start();
  engine.tick();
  clock.advance(6.5);
  const events = engine.tick();
  assert.ok(events.some(e => e.type === 'step' && e.index === 1));
  assert.equal(engine.state().index, 1);
  assert.equal(engine.state().remaining, 8.5);
});

test('pausar congela el tiempo y reanudar lo continúa', () => {
  const { clock, engine } = setup();
  engine.start();
  clock.advance(2);
  engine.pause();
  clock.advance(100);
  engine.tick();
  assert.equal(engine.state().remaining, 3);
  assert.equal(engine.state().running, false);
  engine.resume();
  clock.advance(1);
  engine.tick();
  assert.equal(engine.state().remaining, 2);
});

test('al terminar el último paso emite done una sola vez', () => {
  const { clock, engine } = setup();
  engine.start();
  clock.advance(1000);
  const events = engine.tick();
  assert.equal(kinds(events).filter(k => k === 'done').length, 1);
  assert.equal(engine.state().done, true);
  assert.equal(engine.state().running, false);
  assert.deepEqual(engine.tick(), []);
});

test('emite un evento second cada vez que cambia el segundo entero restante', () => {
  const { clock, engine } = setup();
  engine.start();
  engine.tick();
  clock.advance(1.2); // 5 → 3.8 : pasa por 4
  const events = engine.tick();
  assert.deepEqual(events.filter(e => e.type === 'second'), [{ type: 'second', remaining: 4, index: 0 }]);
});

test('next salta al primer paso del ejercicio siguiente', () => {
  const { clock, engine } = setup();
  engine.start();
  engine.tick();
  clock.advance(7); // dentro del work del ej 0
  engine.tick();
  engine.next();
  const events = engine.tick();
  assert.equal(engine.state().index, 2);
  assert.equal(engine.state().remaining, 3);
  assert.ok(events.some(e => e.type === 'step' && e.index === 2));
});

test('next en el último ejercicio termina la rutina', () => {
  const { engine } = setup();
  engine.start();
  engine.next();
  engine.next();
  const events = engine.tick();
  assert.ok(kinds(events).includes('done'));
});

test('prev reinicia el ejercicio actual si ya pasaron más de 2 s', () => {
  const { clock, engine } = setup();
  engine.start();
  clock.advance(9); // work del ej 0, 4 s adentro
  engine.tick();
  engine.prev();
  assert.equal(engine.state().index, 0);
  assert.equal(engine.state().remaining, 5);
});

test('prev al inicio de un ejercicio vuelve al ejercicio anterior', () => {
  const { engine } = setup();
  engine.start();
  engine.next(); // inicio del ej 1
  engine.prev();
  assert.equal(engine.state().index, 0);
});

test('state expone el progreso global entre 0 y 1', () => {
  const { clock, engine } = setup();
  engine.start();
  clock.advance(19); // de 38 s totales
  engine.tick();
  assert.equal(engine.state().progress, 0.5);
});
