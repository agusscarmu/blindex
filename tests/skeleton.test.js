import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerpPose, samplePose, solveLeg, computeJoints, SEG } from '../js/figure/skeleton.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

test('lerpPose interpola números dentro de arrays y objetos anidados', () => {
  const a = { a: [0, 10], b: { f: [0, 0] }, c: 2 };
  const b = { a: [10, 20], b: { f: [4, 8] }, c: 4 };
  assert.deepEqual(lerpPose(a, b, 0.5), { a: [5, 15], b: { f: [2, 4] }, c: 3 });
});

test('samplePose recorre los keyframes en el período y vuelve a empezar', () => {
  const anim = { period: 2, ease: 'linear', keys: [{ v: 0 }, { v: 10 }, { v: 0 }] };
  assert.equal(samplePose(anim, 0).v, 0);
  assert.equal(samplePose(anim, 0.5).v, 5);
  assert.equal(samplePose(anim, 1).v, 10);
  assert.equal(samplePose(anim, 2.5).v, 5);
});

test('samplePose con easing sinusoidal suaviza los extremos', () => {
  const anim = { period: 1, ease: 'sine', keys: [{ v: 0 }, { v: 1 }] };
  close(samplePose(anim, 0.25).v, (1 - Math.cos(Math.PI / 4)) / 2);
});

test('samplePose con un solo keyframe devuelve esa pose', () => {
  assert.deepEqual(samplePose({ period: 1, keys: [{ v: 3 }] }, 0.7), { v: 3 });
});

test('solveLeg alcanza el objetivo respetando el largo de los segmentos', () => {
  const hip = { x: 0, y: 60 };
  const { knee, ankle } = solveLeg(hip, { x: 10, y: 0 }, 1);
  close(ankle.x, 10); close(ankle.y, 0);
  close(dist(hip, knee), SEG.thigh);
  close(dist(knee, ankle), SEG.shin);
  assert.ok(knee.x > 5, 'con bend +1 la rodilla va hacia +x');
  assert.ok(solveLeg(hip, { x: 10, y: 0 }, -1).knee.x < 5, 'con bend -1 va hacia -x');
});

test('solveLeg estira la pierna hacia el objetivo si no llega', () => {
  const { ankle } = solveLeg({ x: 0, y: 100 }, { x: 0, y: -50 }, 1);
  close(ankle.x, 0);
  close(ankle.y, 100 - SEG.thigh - SEG.shin);
});

test('de pie, de perfil, los tobillos quedan en el piso y la cabeza arriba', () => {
  const j = computeJoints({}, 'side');
  close(Math.min(j.ankleA.y, j.ankleB.y), 0);
  close(j.head.y, SEG.thigh + SEG.shin + SEG.torso + SEG.neck + SEG.head);
});

test('lift eleva la figura sobre el piso cuando las piernas son libres', () => {
  const j = computeJoints({ lift: 5, lA: [40, -60] }, 'side');
  close(Math.min(j.ankleA.y, j.ankleB.y), 5);
});

test('con piernas apoyadas (IK) la pelvis queda donde indica p', () => {
  const j = computeJoints({ p: [3, 50], lA: { f: [10, 0] }, lB: { f: [-10, 0] } }, 'side');
  close(j.pelvis.x, 3); close(j.pelvis.y, 50);
  close(j.ankleA.x, 10); close(j.ankleB.y, 0);
});

test('de frente los hombros están separados y la rotación los acerca', () => {
  const sep = j => dist(j.shoulderA, j.shoulderB);
  close(sep(computeJoints({}, 'front')), 2 * SEG.shoulderHalf);
  close(sep(computeJoints({ tw: 60 }, 'front')), SEG.shoulderHalf);
});

test('al rotar el tronco, el brazo que va hacia atrás queda detrás', () => {
  const j = computeJoints({ tw: 40 }, 'front');
  assert.ok(j.depthA < 0 && j.depthB > 0);
  const k = computeJoints({ tw: -40 }, 'front');
  assert.ok(k.depthA > 0 && k.depthB < 0);
});

test('de frente, la rodilla flexionada se ve en perspectiva y no tan abierta', () => {
  const pose = { p: [0, 60], lA: { f: [-7, 0] }, lB: { f: [7, 0] } };
  const full = solveLeg({ x: -SEG.hipHalf, y: 60 }, { x: -7, y: 0 }, -1).knee;
  const j = computeJoints(pose, 'front');
  const bulgeFull = Math.abs(full.x + 7);
  const bulge = Math.abs(j.kneeA.x + 7);
  assert.ok(bulge < bulgeFull * 0.4, `bulge ${bulge} vs ${bulgeFull}`);
  assert.ok(bulge > 0, 'igual se insinúa la flexión');
});

test('con piernas libres, ninguna punta de pie atraviesa el piso', () => {
  const j = computeJoints({ lA: [-4, -75], lB: [-4, -75] }, 'side');
  assert.ok(Math.min(j.toeA.y, j.toeB.y) >= -1e-6, `toe y ${Math.min(j.toeA.y, j.toeB.y)}`);
});
