// Pasos 2 y 5 del partido: elegir entrada en calor o estiramiento, o saltearlo.
import { routinesOfKind } from '../data/routines.js';
import { getCurrentMatch } from '../core/storage.js';
import { skipStage, cancelCurrent, currentRoute } from '../core/flow.js';
import { html, esc, go } from '../router.js';
import { routineCard, matchMeta, flowDots, BACK_BUTTON, HOME_BUTTON, wireBack } from './common.js';

const COPY = {
  calor: {
    stage: 'calentamiento', step: 1,
    title: 'Entrada en calor',
    lead: 'Elegí una rutina. Cuando la termines, empieza el partido.',
    skip: 'Saltear y empezar el partido',
    nav: BACK_BUTTON, // vuelve al armado, que todavía se puede corregir
  },
  estiramiento: {
    stage: 'estiramiento', step: 4,
    title: 'Estiramiento',
    lead: 'Elegí una rutina para cerrar el partido.',
    skip: 'Saltear estiramiento',
    nav: HOME_BUTTON,
  },
};

export const matchRoutineView = kind => () => {
  const copy = COPY[kind];
  const match = getCurrentMatch();
  if (!match || match.stage !== copy.stage) {
    go(currentRoute() ?? '', { replace: true });
    return null;
  }

  const el = html(`
    <div class="view">
      <nav class="topbar">${copy.nav}${flowDots(copy.step)}<span class="topbar-spacer"></span></nav>
      <header class="routine-hero">
        <p class="eyebrow">${esc(matchMeta(match))}</p>
        <h1>${copy.title}</h1>
        <p class="lead">${copy.lead}</p>
      </header>
      <ul class="routine-list"></ul>
      <button class="btn-ghost" data-act="skip">${copy.skip}</button>
      <button class="btn-ghost is-danger" data-act="cancel">Cancelar partido</button>
    </div>
  `);
  el.querySelector('.routine-list').append(...routinesOfKind(kind).map(routineCard));
  // Todo el flujo navega reemplazando: ocupa una sola entrada del historial.
  el.addEventListener('click', e => {
    const card = e.target.closest('a.routine-card');
    if (card) {
      e.preventDefault();
      return go(card.getAttribute('href').replace(/^#\//, ''), { replace: true });
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'skip') go(skipStage(), { replace: true });
    if (act === 'cancel' && confirm('¿Cancelar el partido? No se va a guardar.')) go(cancelCurrent(), { replace: true });
  });
  wireBack(el, () => go('partido/nuevo', { replace: true }));
  return { el };
};
