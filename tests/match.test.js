import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  POSITIONS, CATEGORIES, MIXED_SUMS, OUTCOME_LABEL,
  positionLabel, categoryLabel, createMatch, startPlay, endPlay, withResult, finishMatch,
  cleanSets, setWinner, matchSummary, stageRoute, playSeconds, incompleteSets, withDraft,
} from '../js/core/match.js';

test('las listas de opciones son las del diseño', () => {
  assert.deepEqual(POSITIONS.map(p => p.id), ['drive', 'reves', 'ambas']);
  assert.deepEqual(CATEGORIES, [8, 7, 6, 5, 4, 3, 2, 1]);
  assert.deepEqual(MIXED_SUMS, [16, 15, 14, 13, 12, 11, 10]);
  assert.equal(positionLabel('reves'), 'Revés');
  assert.equal(OUTCOME_LABEL.empate, 'Empatado');
});

test('categoryLabel', () => {
  assert.equal(categoryLabel({ type: 'categoria', value: 6 }), '6ta');
  assert.equal(categoryLabel({ type: 'categoria', value: 1 }), '1ra');
  assert.equal(categoryLabel({ type: 'categoria', value: 7 }), '7ma');
  assert.equal(categoryLabel({ type: 'mixto', value: 13 }), 'Suma 13');
});

test('setWinner: completos e incompletos', () => {
  assert.equal(setWinner({ us: 6, them: 4 }), 'us');
  assert.equal(setWinner({ us: 5, them: 7 }), 'them');
  assert.equal(setWinner({ us: 7, them: 6 }), 'us');
  assert.equal(setWinner({ us: 6, them: 5 }), null);
  assert.equal(setWinner({ us: 3, them: 2 }), null);
  assert.equal(setWinner({ us: 7, them: 7 }), null);
  assert.equal(setWinner({ us: 0, them: 1, stb: true }), 'them');
});

test('matchSummary: ganado, perdido, empate, sin resultado', () => {
  const m = sets => matchSummary({ sets });
  assert.deepEqual(
    m([{ us: 6, them: 4 }, { us: 3, them: 6 }, { us: 1, them: 0, stb: true }]),
    { setsUs: 2, setsThem: 1, gamesUs: 9, gamesThem: 10, outcome: 'ganado', score: '6-4 3-6 STB' },
  );
  assert.equal(m([{ us: 2, them: 6 }, { us: 3, them: 2 }]).outcome, 'perdido');
  assert.equal(m([{ us: 6, them: 3 }, { us: 4, them: 6 }, { us: 3, them: 2 }]).outcome, 'empate');
  assert.equal(m([]).outcome, 'sin-resultado');
  assert.equal(matchSummary({}).outcome, 'sin-resultado');
});

test('cleanSets descarta sets a medio cargar y maneja pos según la posición', () => {
  const raw = [{ us: 6, them: 4, pos: 'reves' }, { us: 3, them: null }, { us: null, them: null }];
  assert.deepEqual(cleanSets(raw, 'ambas'), [{ us: 6, them: 4, pos: 'reves' }]);
  assert.deepEqual(cleanSets([{ us: 6, them: 4 }], 'ambas'), [{ us: 6, them: 4, pos: 'drive' }]);
  assert.deepEqual(cleanSets(raw, 'drive'), [{ us: 6, them: 4 }]);
  assert.deepEqual(cleanSets([{ us: 1, them: 0, stb: true }], 'reves'), [{ us: 1, them: 0, stb: true }]);
});

test('etapas: calentamiento → jugando → resultado → estiramiento → terminado', () => {
  const t = s => new Date(2026, 11, 18, 10, 0, s);
  let m = createMatch({ position: 'drive', category: { type: 'categoria', value: 6 } }, t(0));
  assert.equal(m.stage, 'calentamiento');
  assert.equal(stageRoute(m), 'partido/calor');
  m = startPlay(m, t(10), { routine: 'express', seconds: 300, skipped: 0 });
  assert.equal(stageRoute(m), 'partido/juego');
  assert.equal(m.warmup.routine, 'express');
  m = endPlay(m, t(40));
  assert.equal(playSeconds(m), 30);
  assert.equal(stageRoute(m), 'partido/resultado');
  m = withResult(m, [{ us: 6, them: 4 }]);
  assert.equal(stageRoute(m), 'partido/estirar');
  m = finishMatch(m);
  assert.equal(m.stretch, null);
  assert.equal(stageRoute(m), `partido/resumen/${m.id}`);
});

test('las transiciones no modifican el partido original', () => {
  const m = createMatch({ position: 'drive', category: { type: 'categoria', value: 6 } }, new Date());
  startPlay(m, new Date());
  assert.equal(m.stage, 'calentamiento');
});

test('editar el resultado de un partido terminado no cambia su etapa', () => {
  const done = { id: 'm1', stage: 'terminado', position: 'drive', sets: [] };
  const edited = withResult(done, [{ us: 6, them: 0 }]);
  assert.equal(edited.stage, 'terminado');
  assert.deepEqual(edited.sets, [{ us: 6, them: 0 }]);
});

test('playSeconds: en juego cuenta hasta ahora y nunca es negativo', () => {
  assert.equal(playSeconds({ startedAt: '2026-12-18T10:00:10Z', endedAt: '2026-12-18T10:00:00Z' }), 0);
  assert.equal(playSeconds({ startedAt: '2026-12-18T10:00:00Z' }, new Date('2026-12-18T10:01:30Z')), 90);
  assert.equal(playSeconds({}), 0);
});

test('incompleteSets marca los sets a medio cargar y los huecos, no los vacíos del final', () => {
  const full = { us: 6, them: 4 }, blank = { us: null, them: null };
  assert.deepEqual(incompleteSets([]), []);
  assert.deepEqual(incompleteSets([blank]), []);
  assert.deepEqual(incompleteSets([full, blank]), []);
  assert.deepEqual(incompleteSets([full, { us: 3, them: null }]), [1]);
  assert.deepEqual(incompleteSets([{ us: null, them: 2 }, full]), [0]);
  assert.deepEqual(incompleteSets([full, blank, { us: 1, them: 0, stb: true }]), [1]);
  assert.deepEqual(incompleteSets([full, { us: null, them: null, stb: true }]), []);
});

test('el borrador del resultado se guarda aparte y desaparece al cargar el resultado', () => {
  const playing = { id: 'm1', stage: 'resultado', position: 'drive', sets: [] };
  const drafted = withDraft(playing, [{ us: 6, them: null }]);
  assert.deepEqual(drafted.draft, [{ us: 6, them: null }]);
  assert.deepEqual(drafted.sets, []);
  assert.equal(drafted.stage, 'resultado');
  const saved = withResult(drafted, [{ us: 6, them: 4 }]);
  assert.equal('draft' in saved, false);
  assert.deepEqual(saved.sets, [{ us: 6, them: 4 }]);
});
