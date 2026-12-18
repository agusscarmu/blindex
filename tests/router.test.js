import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// Navegador falso: historial con estado por entrada y evento hashchange.
let entries, index;
const listeners = [];
const cur = () => entries[index];
const fire = () => listeners.forEach(fn => fn());
const stack = () => entries.map(e => e.hash);

globalThis.window = {
  addEventListener: (type, fn) => { if (type === 'hashchange') listeners.push(fn); },
  scrollTo() {},
};
globalThis.location = {
  get hash() { return cur().hash; },
  set hash(value) {
    if (value === cur().hash) return;
    entries = [...entries.slice(0, index + 1), { hash: value, state: null }];
    index++;
    fire();
  },
  replace(value) {
    const changed = value !== cur().hash;
    entries[index] = { hash: value, state: null };
    if (changed) fire();
  },
};
globalThis.history = {
  get length() { return entries.length; },
  get state() { return cur().state; },
  replaceState(state) { cur().state = state; },
  go(n) {
    const target = index + n;
    if (target < 0 || target >= entries.length) return;
    const before = cur().hash;
    index = target;
    if (cur().hash !== before) fire();
  },
  back() { this.go(-1); },
  forward() { this.go(1); },
};

const { route, go, goBack, startRouter } = await import('../js/router.js');

// Vistas falsas que registran cuántas veces se crean y se destruyen.
const log = { created: {}, destroyed: {} };
let allowLeave = true, asked = 0;
const view = (name, extra = {}) => () => {
  log.created[name] = (log.created[name] || 0) + 1;
  return { el: name, destroy() { log.destroyed[name] = (log.destroyed[name] || 0) + 1; }, ...extra };
};
route('', view('home'));
route('a', view('a'));
route('b', view('b'));
route('guard', view('guard', { beforeLeave: () => { asked++; return allowLeave; } }));
route('redirect', () => { go('b', { replace: true }); return null; });

const root = { child: null, replaceChildren(el) { this.child = el; } };
entries = [{ hash: '#/', state: null }];
index = 0;
startRouter(root);

beforeEach(() => {
  // Vuelve al inicio con un historial limpio, sin recrear el router.
  allowLeave = true;
  go('', { replace: true });
  entries = [{ hash: '#/', state: history.state }];
  index = 0;
  asked = 0;
  log.created = {};
  log.destroyed = {};
});

test('go agrega una entrada al historial y muestra la vista', () => {
  go('a');
  assert.deepEqual(stack(), ['#/', '#/a']);
  assert.equal(root.child, 'a');
});

test('go con replace reemplaza la entrada actual', () => {
  go('a');
  go('b', { replace: true });
  assert.deepEqual(stack(), ['#/', '#/b']);
  assert.equal(root.child, 'b');
  assert.equal(log.destroyed.a, 1);
});

test('goBack vuelve a la entrada anterior cuando hay historial', () => {
  go('a');
  go('b');
  goBack('a');
  assert.equal(location.hash, '#/a');
  assert.equal(root.child, 'a');
});

test('goBack sin historial va al destino de reserva sin agregar entradas', () => {
  entries = [{ hash: '#/b', state: history.state }];
  index = 0;
  goBack('a');
  assert.deepEqual(stack(), ['#/a']);
});

test('una vista que redirige no deja la pantalla vacía', () => {
  go('redirect');
  assert.equal(root.child, 'b');
  assert.deepEqual(stack(), ['#/', '#/b']);
});

test('con "atrás", una vista puede negarse a salir y sigue en pantalla sin recrearse', () => {
  go('a');
  go('guard');
  allowLeave = false;
  history.back();
  assert.equal(asked, 1);
  assert.equal(location.hash, '#/guard');
  assert.equal(root.child, 'guard');
  assert.equal(log.created.guard, 1);
  assert.equal(log.destroyed.guard, undefined);
  assert.deepEqual(stack(), ['#/', '#/a', '#/guard']);
});

test('con "atrás", si la vista acepta salir se muestra la pantalla anterior', () => {
  go('a');
  go('guard');
  history.back();
  assert.equal(asked, 1);
  assert.equal(root.child, 'a');
  assert.equal(log.destroyed.guard, 1);
});

test('la vista puede negarse varias veces seguidas y después aceptar', () => {
  go('a');
  go('guard');
  allowLeave = false;
  history.back();
  history.back();
  assert.equal(asked, 2);
  assert.equal(root.child, 'guard');
  allowLeave = true;
  history.back();
  assert.equal(root.child, 'a');
});

test('navegar hacia una pantalla nueva no consulta a la vista', () => {
  go('guard');
  allowLeave = false;
  go('b', { replace: true });
  assert.equal(asked, 0);
  assert.equal(root.child, 'b');
});

test('después de un replace, "atrás" sigue yendo a la entrada correcta', () => {
  go('a');
  go('b', { replace: true });
  go('guard');
  allowLeave = false;
  history.back();
  assert.equal(root.child, 'guard');
  allowLeave = true;
  history.back();
  assert.equal(root.child, 'b');
  history.back();
  assert.equal(root.child, 'home');
});
