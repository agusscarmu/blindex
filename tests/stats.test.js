import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERIODS, rate, inPeriod, matchStats, routineStats } from '../js/core/stats.js';

const NOW = new Date('2026-12-18T12:00:00Z');
const daysAgo = n => new Date(NOW.getTime() - n * 86400000).toISOString();
const CAT6 = { type: 'categoria', value: 6 };
const SUMA13 = { type: 'mixto', value: 13 };

let seq = 0;
const match = (position, sets, extra = {}) => ({
  id: `m${++seq}`, stage: 'terminado', position, category: CAT6,
  createdAt: daysAgo(1), startedAt: daysAgo(1), endedAt: daysAgo(1),
  warmup: null, stretch: null, sets, ...extra,
});
const S = (us, them, extra = {}) => ({ us, them, ...extra });

test('los períodos son Todo, 90 días y 30 días', () => {
  assert.deepEqual(PERIODS.map(p => [p.id, p.days]), [['todo', null], ['90', 90], ['30', 30]]);
});

test('rate devuelve cuenta y porcentaje, o null sin datos', () => {
  assert.equal(rate(0, 0), null);
  assert.deepEqual(rate(2, 3), { n: 2, of: 3, pct: 67 });
  assert.deepEqual(rate(0, 4), { n: 0, of: 4, pct: 0 });
});

test('sin partidos no hay porcentajes ni filas', () => {
  const s = matchStats([], { now: NOW });
  assert.equal(s.played, 0);
  assert.equal(s.winRate, null);
  assert.deepEqual(s.record, { won: 0, lost: 0, tied: 0, noResult: 0 });
  assert.deepEqual([s.byPosition, s.bySide, s.byCategory], [[], [], []]);
});

test('el porcentaje de ganados no cuenta empates ni partidos sin resultado', () => {
  const s = matchStats([
    match('drive', [S(6, 4), S(6, 3)]),
    match('drive', [S(3, 6), S(2, 6)]),
    match('reves', [S(6, 4), S(4, 6)]),
    match('drive', []),
  ], { now: NOW });
  assert.equal(s.played, 4);
  assert.deepEqual(s.record, { won: 1, lost: 1, tied: 1, noResult: 1 });
  assert.deepEqual(s.winRate, { n: 1, of: 2, pct: 50 });
});

test('por lado, a nivel partido: solo las posiciones jugadas, en orden', () => {
  const s = matchStats([
    match('reves', [S(6, 4), S(4, 6)]),
    match('drive', [S(6, 4), S(6, 3)]),
    match('drive', [S(3, 6), S(2, 6)]),
    match('drive', []),
  ], { now: NOW });
  assert.deepEqual(s.byPosition.map(p => p.id), ['drive', 'reves']);
  const [drive, reves] = s.byPosition;
  assert.deepEqual(
    [drive.label, drive.played, drive.won, drive.lost, drive.tied, drive.rate],
    ['Drive', 3, 1, 1, 0, { n: 1, of: 2, pct: 50 }],
  );
  assert.deepEqual([reves.played, reves.tied, reves.rate], [1, 1, null]);
  assert.deepEqual([drive.noResult, reves.noResult], [1, 0]);
});

test('por lado, a nivel set: reparte los sets de un partido de ambas', () => {
  const s = matchStats([
    match('ambas', [S(6, 4, { pos: 'drive' }), S(3, 6, { pos: 'reves' }), S(1, 0, { stb: true, pos: 'reves' }), S(3, 2)]),
  ], { now: NOW });
  const [drive, reves] = s.bySide;
  // El 3-2 sin pos cuenta como drive: suma games pero no es un set con ganador.
  assert.deepEqual(
    [drive.id, drive.setsWon, drive.setsLost, drive.gamesFor, drive.gamesAgainst, drive.rate],
    ['drive', 1, 0, 9, 6, { n: 1, of: 1, pct: 100 }],
  );
  // El súper tie-break cuenta como set pero no suma games.
  assert.deepEqual(
    [reves.id, reves.setsWon, reves.setsLost, reves.gamesFor, reves.gamesAgainst, reves.rate],
    ['reves', 1, 1, 3, 6, { n: 1, of: 2, pct: 50 }],
  );
});

test('por lado, a nivel set: un partido de un solo lado suma todos sus sets a ese lado', () => {
  const s = matchStats([match('reves', [S(6, 4), S(6, 2)]), match('drive', [S(4, 6)])], { now: NOW });
  assert.deepEqual(s.bySide.map(x => [x.id, x.setsWon, x.setsLost]), [['drive', 0, 1], ['reves', 2, 0]]);
});

test('por categoría: agrupa por etiqueta, de más a menos partidos', () => {
  const s = matchStats([
    match('drive', [S(6, 0)], { category: SUMA13 }),
    match('drive', [S(6, 0)]),
    match('drive', [S(0, 6)]),
  ], { now: NOW });
  assert.deepEqual(s.byCategory, [
    { label: '6ta', played: 2, won: 1, lost: 1, tied: 0, noResult: 0 },
    { label: 'Suma 13', played: 1, won: 1, lost: 0, tied: 0, noResult: 0 },
  ]);
});

test('el período filtra por la fecha del partido; sin fecha solo cuenta en Todo', () => {
  const at = n => ({ createdAt: daysAgo(n), startedAt: daysAgo(n), endedAt: daysAgo(n) });
  const matches = [
    match('drive', [S(6, 0)], at(10)),
    match('drive', [S(6, 0)], at(60)),
    match('drive', [S(6, 0)], { createdAt: undefined, startedAt: null, endedAt: null }),
    match('drive', [S(6, 0)], { createdAt: 'no es fecha', startedAt: null }),
  ];
  assert.equal(matchStats(matches, { days: 30, now: NOW }).played, 1);
  assert.equal(matchStats(matches, { days: 90, now: NOW }).played, 2);
  assert.equal(matchStats(matches, { days: null, now: NOW }).played, 4);
  assert.equal(inPeriod(daysAgo(29), 30, NOW), true);
  assert.equal(inPeriod(undefined, null, NOW), true);
});

test('un partido salteado por completo usa createdAt como fecha', () => {
  const m = match('drive', [], { startedAt: null, createdAt: daysAgo(5) });
  assert.equal(matchStats([m], { days: 30, now: NOW }).played, 1);
});

const ROUTINES = {
  completa: { id: 'completa', name: 'Completa', kind: 'calor', items: Array(18).fill({}) },
  express: { id: 'express', name: 'Express', kind: 'calor', items: Array(10).fill({}) },
  'estirar-rapido': { id: 'estirar-rapido', name: 'Rápido', kind: 'estiramiento', items: Array(6).fill({}) },
};
const session = (routine, seconds, skipped, extra = {}) => ({ date: daysAgo(1), routine, seconds, skipped, ...extra });

test('rutinas en partidos: cuenta las hechas (al menos la mitad de los ejercicios)', () => {
  const matches = [
    match('drive', [], { warmup: session('express', 300, 0), stretch: session('estirar-rapido', 280, 0) }),
    match('drive', [], { warmup: session('express', 200, 5) }),   // justo la mitad: cuenta
    match('drive', [], { warmup: session('express', 5, 10) }),    // salteó todo: no cuenta
    match('drive', []),
  ];
  const r = routineStats(matches, [], ROUTINES, { now: NOW });
  assert.deepEqual(r.calor.inMatches, { n: 2, of: 4, pct: 50 });
  assert.deepEqual(r.estiramiento.inMatches, { n: 1, of: 4, pct: 25 });
});

test('rutinas en partidos: una rutina que ya no existe cuenta como hecha', () => {
  const r = routineStats([match('drive', [], { warmup: session('vieja', 100, 3) })], [], ROUTINES, { now: NOW });
  assert.deepEqual(r.calor.inMatches, { n: 1, of: 1, pct: 100 });
});

test('rutinas: sesiones, tiempo y la más usada salen del historial', () => {
  const history = [
    session('express', 300, 0, { kind: 'calor' }),
    session('express', 310, 1),                         // entrada vieja, sin kind: lo toma de la rutina
    session('completa', 600, 0, { kind: 'calor' }),
    session('express', 4, 10, { kind: 'calor' }),       // salteada entera: no cuenta
    session('estirar-rapido', 280, 0, { kind: 'estiramiento' }),
    session('borrada', 100, 0),                         // rutina inexistente y sin kind: se ignora
  ];
  const r = routineStats([], history, ROUTINES, { now: NOW });
  assert.equal(r.calor.sessions, 3);
  assert.equal(r.calor.seconds, 1210);
  assert.deepEqual(r.calor.top, { name: 'Express', count: 2 });
  assert.equal(r.estiramiento.sessions, 1);
  assert.deepEqual(r.estiramiento.top, { name: 'Rápido', count: 1 });
  assert.equal(r.calor.inMatches, null);
});

test('rutinas: sin sesiones no hay rutina más usada, y el período filtra', () => {
  const history = [session('express', 300, 0, { kind: 'calor', date: daysAgo(60) })];
  const r = routineStats([], history, ROUTINES, { days: 30, now: NOW });
  assert.deepEqual([r.calor.sessions, r.calor.seconds, r.calor.top], [0, 0, null]);
  assert.equal(routineStats([], history, ROUTINES, { days: 90, now: NOW }).calor.sessions, 1);
});

test('el período cuenta días calendario: no depende de la hora a la que se mira', () => {
  const played = new Date(2026, 10, 18, 20, 0).toISOString(); // hace 30 días, a las 20:00
  assert.equal(inPeriod(played, 30, new Date(2026, 11, 18, 19, 0)), true);
  assert.equal(inPeriod(played, 30, new Date(2026, 11, 18, 21, 0)), true);
  const dayBefore = new Date(2026, 10, 17, 23, 59).toISOString();
  assert.equal(inPeriod(dayBefore, 30, new Date(2026, 11, 18, 0, 5)), false);
});

test('por categoría: un partido sin resultado queda contado aparte', () => {
  const s = matchStats([match('drive', []), match('drive', [S(6, 0)])], { now: NOW });
  assert.deepEqual(s.byCategory, [{ label: '6ta', played: 2, won: 1, lost: 0, tied: 0, noResult: 1 }]);
});

test('rutinas: entradas del historial incompletas o vacías no rompen ni cuentan', () => {
  const history = [
    null,
    'basura',
    { date: daysAgo(1), kind: 'calor', seconds: 100, skipped: 0 },   // sin rutina
    session('express', undefined, undefined, { kind: 'calor' }),     // sin segundos ni salteados: cuenta
  ];
  const r = routineStats([], history, ROUTINES, { now: NOW });
  assert.equal(r.calor.sessions, 1);
  assert.equal(r.calor.seconds, 0);
  assert.deepEqual(r.calor.top, { name: 'Express', count: 1 });
});

test('rutinas: si hay empate en la más usada, gana la más reciente', () => {
  const history = [
    session('completa', 600, 0, { kind: 'calor', date: daysAgo(9) }),
    session('express', 300, 0, { kind: 'calor', date: daysAgo(2) }),
  ];
  assert.deepEqual(routineStats([], history, ROUTINES, { now: NOW }).calor.top, { name: 'Express', count: 1 });
  const reversed = [history[1], history[0]];
  assert.deepEqual(routineStats([], reversed, ROUTINES, { now: NOW }).calor.top, { name: 'Express', count: 1 });
});
