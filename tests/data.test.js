import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISES_BY_ID, PHASES } from '../js/data/exercises.js';
import { ROUTINES } from '../js/data/routines.js';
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
    const minutes = routineDuration(r, EXERCISES_BY_ID) / 60;
    assert.ok(Math.abs(minutes - r.minutes) <= 1, `${r.id}: ${minutes.toFixed(1)} min vs ${r.minutes}`);
  }
});

test('cada rutina tiene un ejercicio de portada existente', () => {
  for (const r of ROUTINES) assert.ok(EXERCISES_BY_ID[r.cover], `${r.id}: portada ${r.cover}`);
});
