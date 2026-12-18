import { ROUTINES_BY_ID } from '../data/routines.js';
import { EXERCISES_BY_ID, PHASES } from '../data/exercises.js';
import { minutesLabel } from '../core/format.js';
import { unlockAudio } from '../core/audio.js';
import { staticFigure, animatedFigure } from '../figure/render.js';
import { inFlow, currentRoute } from '../core/flow.js';
import { html, esc, go, goBack } from '../router.js';
import { phaseBar, durLabel, routineSeconds, BACK_BUTTON, wireBack } from './common.js';
import { ICONS } from './icons.js';

export function routineView({ id }) {
  const routine = ROUTINES_BY_ID[id];
  if (!routine) { go(''); return null; }

  const el = html(`
    <div class="view routine">
      <nav class="topbar">
        ${BACK_BUTTON}
      </nav>
      <section class="routine-hero">
        <h1>${esc(routine.name)}</h1>
        <p class="lead">${esc(routine.description)}</p>
        <p class="meta">${minutesLabel(routineSeconds(routine))} · ${routine.items.length} ejercicios</p>
        ${phaseBar(routine)}
      </section>
      <div class="groups"></div>
      <div class="cta-bar">
        <button class="btn-primary" data-act="start">${ICONS.play} Empezar</button>
      </div>
      <dialog class="sheet"></dialog>
    </div>
  `);

  // Agrupa ejercicios consecutivos por fase.
  const groups = [];
  for (const item of routine.items) {
    const ex = EXERCISES_BY_ID[item.ex];
    const prev = groups[groups.length - 1];
    if (prev?.phase === ex.phase) prev.items.push(item);
    else groups.push({ phase: ex.phase, items: [item] });
  }

  const container = el.querySelector('.groups');
  for (const g of groups) {
    const secs = g.items.reduce((s, it) => s + it.dur * (EXERCISES_BY_ID[it.ex].sides ? 2 : 1), 0);
    const section = html(`
      <section class="phase-group phase-${g.phase}">
        <h2 class="phase-title">${PHASES[g.phase].name}<small>${minutesLabel(secs)}</small></h2>
        <ol class="ex-list"></ol>
      </section>
    `);
    const ol = section.querySelector('.ex-list');
    for (const item of g.items) {
      const ex = EXERCISES_BY_ID[item.ex];
      const li = html(`
        <li>
          <button class="ex-row" data-ex="${ex.id}">
            <span class="ex-thumb"></span>
            <span class="ex-name">${esc(ex.name)}</span>
            <span class="ex-dur">${durLabel(item.dur, ex.sides)}</span>
          </button>
        </li>
      `);
      li.querySelector('.ex-thumb').append(staticFigure(ex));
      ol.append(li);
    }
    container.append(section);
  }

  // Hoja de detalle con la animación del ejercicio.
  const sheet = el.querySelector('.sheet');
  let sheetFig = null;

  function openSheet(ex) {
    sheet.className = `sheet phase-${ex.phase}`;
    sheet.innerHTML = `
      <div class="sheet-inner">
        <div class="sheet-handle"></div>
        <button class="icon-btn sheet-close" aria-label="Cerrar">${ICONS.close}</button>
        <div class="sheet-figure"></div>
        <p class="kicker">${PHASES[ex.phase].name}${ex.sides ? ' · ambos lados' : ''}</p>
        <h2>${esc(ex.name)}</h2>
        <ol>${ex.steps.map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol>
      </div>`;
    sheetFig = animatedFigure(ex);
    sheet.querySelector('.sheet-figure').append(sheetFig.svg);
    sheet.querySelector('.sheet-close').addEventListener('click', () => sheet.close());
    sheet.showModal();
  }

  sheet.addEventListener('close', () => { sheetFig?.stop(); sheetFig = null; });
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

  // Dentro de un partido, esta pantalla reemplaza a la del paso del flujo.
  const flow = inFlow(routine);
  wireBack(el, () => (flow ? go(currentRoute(), { replace: true }) : goBack(`rutinas/${routine.kind}`)));
  el.addEventListener('click', e => {
    const row = e.target.closest('[data-ex]');
    if (row) return openSheet(EXERCISES_BY_ID[row.dataset.ex]);
    if (e.target.closest('[data-act="start"]')) {
      unlockAudio(); // tiene que ocurrir dentro del gesto (iOS)
      go(`jugar/${routine.id}`, { replace: flow });
    }
  });

  return { el, destroy() { sheetFig?.stop(); } };
}
