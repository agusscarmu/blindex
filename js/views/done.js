// Pantalla final de una rutina hecha suelta (sin partido).
import { ROUTINES_BY_ID, KINDS } from '../data/routines.js';
import { getHistory } from '../core/storage.js';
import { clock } from '../core/format.js';
import { html, esc, go } from '../router.js';
import { ICONS } from './icons.js';

export function doneView({ id }) {
  const routine = ROUTINES_BY_ID[id];
  if (!routine) { go('', { replace: true }); return null; }
  const last = getHistory().filter(s => s.routine === id).pop();
  const detail = [
    `${KINDS[routine.kind].name}: ${routine.name}`,
    last ? clock(last.seconds) : null,
    `${routine.items.length} ejercicios`,
  ].filter(Boolean).join(' · ');

  const el = html(`
    <div class="view">
      <section class="done">
        <div class="done-badge">${ICONS.check}</div>
        <h1>${esc(KINDS[routine.kind].done)}</h1>
        <p>${esc(detail)}</p>
        <a class="btn-primary" href="#/">Volver al inicio</a>
      </section>
    </div>
  `);
  return { el };
}
