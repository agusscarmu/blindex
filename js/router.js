// Router mínimo por hash (#/ruta/param). Funciona en GitHub Pages sin
// configurar nada en el servidor.
// Cada vista es una función (params) => { el, destroy? }.

const routes = [];
let current = null;

export function route(pattern, view) {
  const keys = [];
  const re = new RegExp(
    '^' + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '/?$',
  );
  routes.push({ re, keys, view });
}

export function go(path) {
  location.hash = `#/${path}`;
}

function resolve() {
  const path = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) return { view: r.view, params: Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1]])) };
  }
  return null;
}

export function startRouter(root) {
  const render = () => {
    const match = resolve();
    if (!match) return go('');
    current?.destroy?.();
    current = match.view(match.params);
    if (!current) return;
    root.replaceChildren(current.el);
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', render);
  render();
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
