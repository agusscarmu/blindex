// Router mínimo por hash (#/ruta/param). Funciona en GitHub Pages sin
// configurar nada en el servidor.
// Cada vista es una función (params) => { el, destroy?, beforeLeave? }, o
// null si redirigió a otra ruta.
//
// beforeLeave() deja que una vista se niegue a salir cuando se llega a otra
// pantalla con "atrás" o "adelante" (el gesto del sistema): si devuelve false,
// el router deshace esa navegación y la vista sigue en pantalla, sin recrearse.
// Para saber cuánto deshacer, cada entrada del historial lleva su posición
// en history.state.

const routes = [];
let current = null;
let pos = 0;            // posición de la entrada actual en el historial de la app
let replacing = false;  // la navegación en curso reemplaza la entrada actual
let restoring = false;  // se está deshaciendo una navegación que la vista rechazó
let mountedPath = null; // ruta de la vista que está en pantalla
const mountListeners = [];

// Ruta de la vista que está realmente en pantalla. No siempre coincide con
// location.hash: durante un "atrás" rechazado el hash cambia por un instante
// mientras la vista sigue siendo la misma.
export function currentPath() {
  return mountedPath;
}

// Avisa cada vez que se monta una pantalla (no cuando una navegación se rechaza).
export function onMount(fn) {
  mountListeners.push(fn);
}

export function route(pattern, view) {
  const keys = [];
  const re = new RegExp(
    '^' + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '/?$',
  );
  routes.push({ re, keys, view });
}

// replace: true reemplaza la entrada actual del historial, así "atrás" no
// vuelve a una pantalla que ya no corresponde (p. ej. el reproductor terminado).
export function go(path, { replace = false } = {}) {
  const target = `#/${path}`;
  if (!replace) location.hash = target;
  else {
    if (location.hash !== target) replacing = true; // sin cambio de hash no hay navegación
    location.replace(target);
  }
}

// Vuelve a la pantalla anterior. Si se entró directo (sin historial), va al
// destino de reserva.
export function goBack(fallback = '') {
  if (history.length > 1) history.back();
  else go(fallback, { replace: true });
}

function resolve() {
  const path = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) return { path, view: r.view, params: Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1]])) };
  }
  return null;
}

export function startRouter(root) {
  const mount = () => {
    const match = resolve();
    if (!match) return go('', { replace: true });
    current?.destroy?.();
    current = null;
    const next = match.view(match.params);
    if (!next) return; // la vista redirigió: la ruta nueva se monta sola
    current = next;
    root.replaceChildren(current.el);
    window.scrollTo(0, 0);
    mountedPath = match.path;
    for (const fn of mountListeners) fn(mountedPath);
  };

  const onNavigate = () => {
    if (restoring) { restoring = false; return; } // volvimos a la vista que no quiso salir

    const idx = history.state?.idx;
    if (Number.isInteger(idx)) {
      // Entrada ya visitada: se llegó con "atrás" o "adelante".
      if (idx !== pos && current?.beforeLeave && !current.beforeLeave()) {
        restoring = true;
        history.go(pos - idx);
        return;
      }
      pos = idx;
    } else {
      // Entrada nueva: ocupa el lugar de la actual (replace) o el siguiente.
      if (!replacing) pos += 1;
      history.replaceState({ idx: pos }, '');
    }
    replacing = false;
    mount();
  };

  if (Number.isInteger(history.state?.idx)) pos = history.state.idx;
  else history.replaceState({ idx: pos }, '');
  window.addEventListener('hashchange', onNavigate);
  mount();
}

// Crea un elemento a partir de HTML.
export function html(str) {
  const t = document.createElement('template');
  t.innerHTML = str.trim();
  return t.content.firstElementChild;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
