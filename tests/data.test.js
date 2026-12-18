import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISES_BY_ID, PHASES } from '../js/data/exercises.js';
import { ROUTINES, KINDS, routinesOfKind } from '../js/data/routines.js';
import { computeJoints, samplePose } from '../js/figure/skeleton.js';
import { routineDuration } from '../js/core/steps.js';

test('los ids de ejercicios son únicos', () => {
  assert.equal(new Set(EXERCISES.map(e => e.id)).size, EXERCISES.length);
});

test('cada ejercicio tiene nombre, fase válida, indicación y pasos', () => {
  for (const ex of EXERCISES) {
    assert.ok(ex.name, ex.id);
    assert.ok(PHASES[ex.phase], `${ex.id}: fase ${ex.phase}`);
    assert.ok(ex.cue && ex.cue.length <= 60, `${ex.id}: cue corto`);
    assert.ok(Array.isArray(ex.steps) && ex.steps.length >= 2, `${ex.id}: pasos`);
  }
});

test('todas las poses de todos los ejercicios dan coordenadas finitas', () => {
  for (const ex of EXERCISES) {
    for (let t = 0; t < ex.anim.period; t += ex.anim.period / 24) {
      const j = computeJoints(samplePose(ex.anim, t), ex.anim.view);
      for (const [name, p] of Object.entries(j)) {
        if (p && typeof p === 'object') {
          assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${ex.id} ${name} t=${t}`);
        }
      }
    }
  }
});

test('ninguna pose se sale del cuadro de dibujo', () => {
  for (const ex of EXERCISES) {
    for (let t = 0; t < ex.anim.period; t += ex.anim.period / 24) {
      const j = computeJoints(samplePose(ex.anim, t), ex.anim.view);
      assert.ok(j.head.y + 11 < 205, `${ex.id}: cabeza muy alta`);
      for (const k of ['handA', 'handB', 'toeA', 'toeB']) {
        assert.ok(Math.abs(j[k].x) < 100, `${ex.id}: ${k} fuera de cuadro`);
        assert.ok(j[k].y > -8 && j[k].y < 205, `${ex.id}: ${k} y=${j[k].y}`);
      }
    }
  }
});

test('las rutinas usan ejercicios existentes y duran lo que dicen', () => {
  assert.ok(ROUTINES.length >= 2);
  for (const r of ROUTINES) {
    for (const item of r.items) assert.ok(EXERCISES_BY_ID[item.ex], `${r.id}: ${item.ex}`);
    const minutes = routineDuration(r, EXERCISES_BY_ID, r.timing) / 60;
    assert.ok(Math.abs(minutes - r.minutes) <= 1, `${r.id}: ${minutes.toFixed(1)} min vs ${r.minutes}`);
  }
});

test('cada rutina tiene un ejercicio de portada existente', () => {
  for (const r of ROUTINES) assert.ok(EXERCISES_BY_ID[r.cover], `${r.id}: portada ${r.cover}`);
});

test('en la estocada con rotación gira el tronco y los brazos quedan fijos', () => {
  const keys = EXERCISES_BY_ID.estocada.anim.keys;
  assert.equal(new Set(keys.map(k => JSON.stringify([k.aA, k.aB]))).size, 1, 'los brazos cambian entre keyframes');
  assert.ok(Math.max(...keys.map(k => Math.abs(k.tw || 0))) >= 45, 'no hay rotación de tronco');
});

const WARMUP_PHASES = ['activar', 'movilidad', 'potencia'];
const STRETCH_PHASES = ['inferior', 'tronco', 'superior'];

test('cada rutina tiene un tipo conocido y solo usa ejercicios de sus fases', () => {
  for (const r of ROUTINES) {
    assert.ok(KINDS[r.kind], `${r.id}: tipo ${r.kind}`);
    const allowed = r.kind === 'calor' ? WARMUP_PHASES : STRETCH_PHASES;
    for (const item of r.items) {
      const phase = EXERCISES_BY_ID[item.ex].phase;
      assert.ok(allowed.includes(phase), `${r.id}: ${item.ex} es de fase ${phase}`);
    }
  }
});

test('hay dos rutinas de entrada en calor y dos de estiramiento', () => {
  assert.deepEqual(routinesOfKind('calor').map(r => r.id), ['completa', 'express']);
  assert.deepEqual(routinesOfKind('estiramiento').map(r => r.id), ['estirar-completo', 'estirar-rapido']);
});

test('el estiramiento usa tiempos de preparación más largos y 13 ejercicios en el completo', () => {
  const [full, quick] = routinesOfKind('estiramiento');
  assert.deepEqual(full.timing, { prepFirst: 5, prep: 5, switchSide: 4 });
  assert.deepEqual(quick.timing, full.timing);
  assert.equal(full.items.length, 13);
  assert.equal(quick.items.length, 6);
});

test('los estiramientos son por lado, salvo el dorsal', () => {
  const stretches = EXERCISES.filter(e => STRETCH_PHASES.includes(e.phase));
  assert.equal(stretches.length, 13);
  for (const ex of stretches) assert.equal(!!ex.sides, ex.id !== 'est-dorsal', ex.id);
});
