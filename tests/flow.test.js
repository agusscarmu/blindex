import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// localStorage falso, definido antes de importar los módulos que lo usan.
const data = new Map();
globalThis.localStorage = {
  getItem: k => (data.has(k) ? data.get(k) : null),
  setItem: (k, v) => { data.set(k, String(v)); },
  removeItem: k => { data.delete(k); },
  clear: () => data.clear(),
};

const { getCurrentMatch, setCurrentMatch, getMatches, saveMatch, deleteMatch, getSetting, getHistory, addSession } =
  await import('../js/core/storage.js');
const { beginMatch, afterRoutine, skipStage, endCurrentPlay, saveResult, saveDraft, cancelCurrent, inFlow, currentRoute } =
  await import('../js/core/flow.js');

const SETUP = { position: 'ambas', category: { type: 'mixto', value: 13 } };
const WARMUP = { id: 'express', kind: 'calor' };
const STRETCH = { id: 'estirar-rapido', kind: 'estiramiento' };

beforeEach(() => localStorage.clear());

test('flujo completo con entrada en calor y estiramiento', () => {
  assert.equal(currentRoute(), null);
  assert.equal(beginMatch(SETUP), 'partido/calor');
  assert.equal(currentRoute(), 'partido/calor');
  assert.equal(afterRoutine(WARMUP, { routine: 'express', seconds: 300, skipped: 0 }), 'partido/juego');
  assert.equal(currentRoute(), 'partido/juego');
  assert.equal(endCurrentPlay(), 'partido/resultado');
  assert.equal(saveResult([{ us: 6, them: 4, pos: 'reves' }]), 'partido/estirar');
  const route = afterRoutine(STRETCH, { routine: 'estirar-rapido', seconds: 280, skipped: 0 });

  const [saved] = getMatches();
  assert.equal(route, `partido/resumen/${saved.id}`);
  assert.equal(saved.stage, 'terminado');
  assert.equal(saved.warmup.routine, 'express');
  assert.equal(saved.stretch.routine, 'estirar-rapido');
  assert.deepEqual(saved.sets, [{ us: 6, them: 4, pos: 'reves' }]);
  assert.equal(getCurrentMatch(), null);
  assert.equal(currentRoute(), null);
  assert.equal(getSetting('lastPosition'), 'ambas');
  assert.deepEqual(getSetting('lastCategory'), { type: 'mixto', value: 13 });
});

test('saltear entrada en calor y estiramiento', () => {
  beginMatch(SETUP);
  assert.equal(skipStage(), 'partido/juego');
  endCurrentPlay();
  saveResult([]);
  const route = skipStage();
  const [saved] = getMatches();
  assert.equal(route, `partido/resumen/${saved.id}`);
  assert.equal(saved.warmup, null);
  assert.equal(saved.stretch, null);
  assert.equal(getCurrentMatch(), null);
});

test('una rutina suelta durante el partido no lo modifica', () => {
  beginMatch(SETUP);
  skipStage(); // jugando
  assert.equal(afterRoutine(WARMUP, { routine: 'express', seconds: 10, skipped: 0 }), 'listo/express');
  assert.equal(getCurrentMatch().stage, 'jugando');
  assert.equal(getCurrentMatch().warmup, null);
});

test('una rutina de otro tipo no avanza la etapa', () => {
  beginMatch(SETUP); // calentamiento
  assert.equal(afterRoutine(STRETCH, {}), 'listo/estirar-rapido');
  assert.equal(getCurrentMatch().stage, 'calentamiento');
});

test('sin partido, una rutina termina en su pantalla de listo', () => {
  assert.equal(afterRoutine(WARMUP, {}), 'listo/express');
  assert.deepEqual(getMatches(), []);
});

test('inFlow: la rutina es parte del partido solo en la etapa que la espera', () => {
  assert.equal(inFlow(WARMUP), false);
  beginMatch(SETUP);
  assert.equal(inFlow(WARMUP), true);
  assert.equal(inFlow(STRETCH), false);
  skipStage(); // jugando
  assert.equal(inFlow(WARMUP), false);
  endCurrentPlay(); saveResult([]); // estiramiento
  assert.equal(inFlow(STRETCH), true);
  assert.equal(inFlow(WARMUP), false);
});

test('saveDraft guarda el resultado a medio cargar solo en la etapa de resultado', () => {
  saveDraft([{ us: 6, them: null }]); // sin partido: no rompe
  assert.equal(getCurrentMatch(), null);
  beginMatch(SETUP);
  saveDraft([{ us: 6, them: null }]); // todavía no es la etapa
  assert.equal(getCurrentMatch().draft, undefined);
  skipStage(); endCurrentPlay();
  saveDraft([{ us: 6, them: null, pos: 'reves' }]);
  assert.deepEqual(getCurrentMatch().draft, [{ us: 6, them: null, pos: 'reves' }]);
  assert.equal(getCurrentMatch().stage, 'resultado');
  saveResult([{ us: 6, them: 4, pos: 'reves' }]);
  assert.equal('draft' in getCurrentMatch(), false);
});

test('editar el resultado de un partido terminado lo actualiza sin reabrirlo', () => {
  beginMatch({ position: 'drive', category: { type: 'categoria', value: 6 } });
  skipStage(); endCurrentPlay(); saveResult([]); skipStage();
  const { id } = getMatches()[0];
  assert.equal(saveResult([{ us: 6, them: 2 }, { us: 6, them: 3 }], id), `partido/resumen/${id}`);
  assert.equal(getMatches().length, 1);
  assert.deepEqual(getMatches()[0].sets, [{ us: 6, them: 2 }, { us: 6, them: 3 }]);
  assert.equal(getMatches()[0].stage, 'terminado');
  assert.equal(getCurrentMatch(), null);
});

test('cancelCurrent borra el partido en curso y no guarda nada', () => {
  beginMatch(SETUP);
  assert.equal(cancelCurrent(), '');
  assert.equal(getCurrentMatch(), null);
  assert.deepEqual(getMatches(), []);
});

test('las operaciones sin partido en curso no rompen y vuelven al inicio', () => {
  assert.equal(skipStage(), '');
  assert.equal(endCurrentPlay(), '');
  assert.equal(saveResult([{ us: 6, them: 0 }]), '');
  assert.equal(saveResult([{ us: 6, them: 0 }], 'no-existe'), '');
});

test('saveMatch inserta o reemplaza por id, y deleteMatch borra', () => {
  saveMatch({ id: 'a', stage: 'terminado', sets: [] });
  saveMatch({ id: 'b', stage: 'terminado', sets: [] });
  saveMatch({ id: 'a', stage: 'terminado', sets: [{ us: 6, them: 0 }] });
  assert.deepEqual(getMatches().map(m => m.id), ['a', 'b']);
  assert.equal(getMatches()[0].sets.length, 1);
  deleteMatch('a');
  assert.deepEqual(getMatches().map(m => m.id), ['b']);
});

test('datos viejos o corruptos no rompen', () => {
  localStorage.setItem('blindex:v1', '{"settings":{"audio":"voz"},"history":[{"routine":"completa"}]}');
  assert.deepEqual(getMatches(), []);
  assert.equal(getCurrentMatch(), null);
  assert.equal(getSetting('audio'), 'voz');
  assert.equal(getHistory().length, 1);
  localStorage.setItem('blindex:v1', '{no es json');
  assert.deepEqual(getMatches(), []);
  assert.equal(getCurrentMatch(), null);
  localStorage.setItem('blindex:v1', 'null');
  assert.deepEqual(getMatches(), []);
  addSession({ routine: 'express' });
  assert.equal(getHistory().length, 1);
});

test('setCurrentMatch(null) limpia el partido en curso', () => {
  setCurrentMatch({ id: 'x', stage: 'jugando' });
  assert.equal(getCurrentMatch().id, 'x');
  setCurrentMatch(null);
  assert.equal(getCurrentMatch(), null);
});

test('la rutina guardada en el partido lleva solo rutina, segundos y salteados', () => {
  beginMatch(SETUP);
  afterRoutine(WARMUP, { routine: 'express', kind: 'calor', seconds: 300, skipped: 2, date: 'x' });
  assert.deepEqual(getCurrentMatch().warmup, { routine: 'express', seconds: 300, skipped: 2 });
});

test('las operaciones fuera de etapa no cambian el partido', () => {
  beginMatch(SETUP); // calentamiento: no se puede finalizar ni cargar el resultado
  assert.equal(endCurrentPlay(), 'partido/calor');
  assert.equal(getCurrentMatch().stage, 'calentamiento');
  assert.equal(saveResult([{ us: 6, them: 0 }]), 'partido/calor');
  assert.deepEqual(getCurrentMatch().sets, []);

  skipStage();
  endCurrentPlay(new Date('2026-12-18T12:00:00Z'));
  saveResult([{ us: 6, them: 4, pos: 'drive' }]); // estiramiento
  assert.equal(endCurrentPlay(new Date('2026-12-18T15:00:00Z')), 'partido/estirar');
  assert.equal(getCurrentMatch().stage, 'estiramiento');
  assert.equal(getCurrentMatch().endedAt, '2026-12-18T12:00:00.000Z');
  assert.equal(saveResult([]), 'partido/estirar');
  assert.equal(getCurrentMatch().sets.length, 1);
});

test('beginMatch no pisa un partido que ya empezó', () => {
  beginMatch(SETUP);
  skipStage(); // jugando
  const { id } = getCurrentMatch();
  assert.equal(beginMatch({ position: 'drive', category: { type: 'categoria', value: 6 } }), 'partido/juego');
  assert.equal(getCurrentMatch().id, id);
  assert.equal(getCurrentMatch().position, 'ambas');
});

test('beginMatch antes de la entrada en calor corrige el armado', () => {
  beginMatch(SETUP);
  assert.equal(beginMatch({ position: 'drive', category: { type: 'categoria', value: 6 } }), 'partido/calor');
  assert.equal(getCurrentMatch().position, 'drive');
});

test('partidos con forma inválida se descartan al leer', () => {
  const put = data => localStorage.setItem('blindex:v1', JSON.stringify(data));
  put({
    matches: [null, 5, 'x', { stage: 'terminado' }, { id: 'a', stage: 'terminado' }, { id: 'b', stage: 'terminado', sets: 'no' }],
    current: { stage: 'otra' },
  });
  assert.deepEqual(getMatches().map(m => m.id), ['a', 'b']);
  assert.deepEqual(getMatches().map(m => m.sets), [[], []]);
  assert.equal(getCurrentMatch(), null);
  put({ current: { id: 'x', stage: 'terminado' } });
  assert.equal(getCurrentMatch(), null, 'un partido terminado no está en curso');
  put({ current: { id: 'x', stage: 'jugando' } });
  assert.equal(getCurrentMatch().id, 'x');
  assert.deepEqual(getCurrentMatch().sets, []);
});

test('el historial de rutinas guarda más de 300 sesiones', () => {
  for (let i = 0; i < 350; i++) addSession({ routine: 'express', kind: 'calor', seconds: 300, skipped: 0 });
  assert.equal(getHistory().length, 350);
});
