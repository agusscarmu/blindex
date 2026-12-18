// Lista de rutinas de un tipo (entrada en calor o estiramiento), para
// hacerlas sueltas, sin partido.
import { KINDS, routinesOfKind } from '../data/routines.js';
import { html, esc, go } from '../router.js';
import { routineCard, BACK_BUTTON, wireBack } from './common.js';

export function routineListView({ kind }) {
  const info = KINDS[kind];
  if (!info) { go('', { replace: true }); return null; }

  const el = html(`
    <div class="view">
      <nav class="topbar">${BACK_BUTTON}</nav>
      <header class="routine-hero">
        <h1>${esc(info.name)}</h1>
        <p class="lead">${esc(info.lead)}</p>
      </header>
      <ul class="routine-list"></ul>
      <p class="home-foot">Si algo duele, pará. Estas rutinas preparan y cuidan el cuerpo, no lo exigen al máximo.</p>
    </div>
  `);
  el.querySelector('.routine-list').append(...routinesOfKind(kind).map(routineCard));
  wireBack(el);
  return { el };
}
