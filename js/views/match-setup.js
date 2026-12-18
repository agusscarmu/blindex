// Paso 1 del partido: posición y categoría.
import { POSITIONS, CATEGORIES, MIXED_SUMS, categoryLabel } from '../core/match.js';
import { getCurrentMatch, getSetting } from '../core/storage.js';
import { beginMatch, currentRoute } from '../core/flow.js';
import { html, esc, go } from '../router.js';
import { BACK_BUTTON, wireBack, flowDots } from './common.js';

export function matchSetupView() {
  // Con un partido ya empezado no se arma otro: se sigue con ese.
  // Antes de la entrada en calor todavía se puede corregir el armado.
  const current = getCurrentMatch();
  if (current && current.stage !== 'calentamiento') {
    go(currentRoute(), { replace: true });
    return null;
  }

  let position = current?.position ?? getSetting('lastPosition', null);
  let category = current?.category ?? getSetting('lastCategory', null);
  let type = category?.type ?? 'categoria';

  const el = html(`
    <div class="view setup">
      <nav class="topbar">${BACK_BUTTON}${flowDots(0)}<span class="topbar-spacer"></span></nav>
      <header class="routine-hero"><h1>Nuevo partido</h1></header>
      <section class="field">
        <h2 class="field-title">¿De qué lado jugás?</h2>
        <div class="options cols-3" data-group="position"></div>
      </section>
      <section class="field">
        <h2 class="field-title">Categoría</h2>
        <div class="segmented" data-group="type">
          <button data-type="categoria">Por categoría</button>
          <button data-type="mixto">Mixto</button>
        </div>
        <div class="options cols-4" data-group="category"></div>
      </section>
      <div class="cta-bar"><button class="btn-primary" data-act="continue">Continuar</button></div>
    </div>
  `);

  const opt = (label, attrs, pressed) =>
    `<button class="opt" ${attrs} aria-pressed="${pressed}">${esc(label)}</button>`;

  function render() {
    el.querySelector('[data-group="position"]').innerHTML = POSITIONS
      .map(p => opt(p.label, `data-position="${p.id}"`, p.id === position)).join('');
    el.querySelectorAll('[data-type]').forEach(b => b.setAttribute('aria-pressed', b.dataset.type === type));
    const values = type === 'mixto' ? MIXED_SUMS : CATEGORIES;
    const group = el.querySelector('[data-group="category"]');
    group.className = `options ${type === 'mixto' ? 'cols-3' : 'cols-4'}`; // "Suma 16" no entra en 4 columnas
    group.innerHTML = values
      .map(v => opt(categoryLabel({ type, value: v }), `data-value="${v}"`, category?.type === type && category.value === v))
      .join('');
    el.querySelector('[data-act="continue"]').disabled = !(position && category);
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.position) position = b.dataset.position;
    else if (b.dataset.type) {
      type = b.dataset.type;
      if (category?.type !== type) category = null;
    } else if (b.dataset.value) category = { type, value: Number(b.dataset.value) };
    else if (b.dataset.act === 'continue' && position && category) {
      return go(beginMatch({ position, category }), { replace: true });
    } else return;
    render();
  });

  wireBack(el);
  render();
  return { el };
}
