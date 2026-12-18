import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createUpdater } from '../js/core/update.js';

// Arma un actualizador con el entorno controlado por el test.
function setup({ hadController = true, home = true } = {}) {
  const env = { home, reloads: 0, checks: 0 };
  const updater = createUpdater({
    hadController,
    isHome: () => env.home,
    reload: () => { env.reloads++; },
    check: () => { env.checks++; },
  });
  return { env, updater };
}

test('una actualización que llega estando en el inicio recarga enseguida', () => {
  const { env, updater } = setup();
  updater.onControllerChange();
  assert.equal(env.reloads, 1);
});

test('fuera del inicio no recarga; lo hace al volver al inicio', () => {
  const { env, updater } = setup({ home: false }); // p. ej. a mitad de una rutina
  updater.onControllerChange();
  updater.onNavigate(); // sigue en otra pantalla
  assert.equal(env.reloads, 0);
  env.home = true;
  updater.onNavigate();
  assert.equal(env.reloads, 1);
});

test('la primera instalación no recarga: la página ya tiene la última versión', () => {
  const { env, updater } = setup({ hadController: false });
  updater.onControllerChange();
  updater.onNavigate();
  assert.equal(env.reloads, 0);
});

test('recarga una sola vez aunque lleguen más avisos', () => {
  const { env, updater } = setup();
  updater.onControllerChange();
  updater.onControllerChange();
  updater.onNavigate();
  assert.equal(env.reloads, 1);
});

test('navegar sin actualización pendiente no recarga', () => {
  const { env, updater } = setup();
  updater.onNavigate();
  assert.equal(env.reloads, 0);
});

test('al volver a primer plano busca actualizaciones, pero no estando oculta', () => {
  const { env, updater } = setup();
  updater.onVisibility(false);
  assert.equal(env.checks, 0);
  updater.onVisibility(true);
  assert.equal(env.checks, 1);
});

test('después de la primera instalación, una actualización posterior sí recarga', () => {
  const { env, updater } = setup({ hadController: false });
  updater.onControllerChange(); // primera instalación en esta misma página
  assert.equal(env.reloads, 0);
  updater.onControllerChange(); // más tarde llega una versión nueva
  assert.equal(env.reloads, 1);
});
