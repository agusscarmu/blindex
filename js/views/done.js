import { ROUTINES_BY_ID } from '../data/routines.js';
import { getHistory } from '../core/storage.js';
import { clock } from '../core/format.js';
import { html, esc } from '../router.js';
import { ICONS } from './icons.js';

export function doneView({ id }) {
  const routine = ROUTINES_BY_ID[id];
  const last = getHistory().filter(s => s.routine === id).pop();
  const detail = [
    routine ? esc(routine.name) : null,
    last ? clock(last.seconds) : null,
    routine ? `${routine.items.length} ejercicios` : null,
  ].filter(Boolean).join(' · ');

  const el = html(`
    <div class="view">
      <section class="done">
        <div class="done-badge">${ICONS.check}</div>
        <h1>¡Listo para jugar!</h1>
        <p>${detail}</p>
        <a class="btn-primary" href="#/">Volver al inicio</a>
      </section>
    </div>
  `);
  return { el };
}
