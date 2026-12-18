import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clock, minutesLabel, relativeDay, elapsedClock, durationLabel } from '../js/core/format.js';

test('clock muestra m:ss redondeando hacia arriba los segundos', () => {
  assert.equal(clock(65), '1:05');
  assert.equal(clock(4.2), '0:05');
  assert.equal(clock(0), '0:00');
  assert.equal(clock(600), '10:00');
});

test('minutesLabel redondea a minutos enteros, mínimo 1', () => {
  assert.equal(minutesLabel(685), '11 min');
  assert.equal(minutesLabel(20), '1 min');
});

test('relativeDay describe días calendario, no horas', () => {
  const now = new Date(2026, 11, 18, 9, 0);
  assert.equal(relativeDay(new Date(2026, 11, 18, 7, 0), now), 'hoy');
  assert.equal(relativeDay(new Date(2026, 11, 17, 23, 0), now), 'ayer');
  assert.equal(relativeDay(new Date(2026, 11, 15, 12, 0), now), 'hace 3 días');
});

test('elapsedClock muestra m:ss y suma las horas cuando hacen falta', () => {
  assert.equal(elapsedClock(0), '0:00');
  assert.equal(elapsedClock(59), '0:59');
  assert.equal(elapsedClock(3725), '1:02:05');
});

test('durationLabel describe la duración en horas y minutos', () => {
  assert.equal(durationLabel(5040), '1 h 24 min');
  assert.equal(durationLabel(3600), '1 h');
  assert.equal(durationLabel(1500), '25 min');
  assert.equal(durationLabel(20), '1 min');
});
