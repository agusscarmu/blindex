import { ROUTINES } from '../data/routines.js';
import { EXERCISES_BY_ID } from '../data/exercises.js';
import { routineDuration } from '../core/steps.js';
import { getHistory } from '../core/storage.js';
import { minutesLabel, relativeDay } from '../core/format.js';
import { staticFigure } from '../figure/render.js';
import { html, esc } from '../router.js';
import { phaseBar } from './common.js';
import { ICONS } from './icons.js';

export function homeView() {
  const history = getHistory();
  const last = history[history.length - 1];
  const lastLine = last
    ? `<p class="last-session">Última entrada en calor: ${relativeDay(new Date(last.date))} · ${history.length} en total</p>`
    : '';

  const el = html(`
    <div class="view home">
      <header class="home-head">
        <p class="eyebrow">Entrada en calor · Pádel</p>
        <h1>Blindex<span class="dot">.</span></h1>
        <p class="lead">Activación, movilidad y gestos de juego, guiados paso a paso antes de entrar a la cancha.</p>
      </header>
      ${lastLine}
      <ul class="routine-list"></ul>
      <p class="home-foot">Si algo duele, pará. La entrada en calor prepara el cuerpo, no lo exige al máximo.</p>
    </div>
  `);

  const list = el.querySelector('.routine-list');
  for (const r of ROUTINES) {
    const li = html(`
      <li>
        <a class="routine-card" href="#/rutina/${r.id}">
          <div class="rc-figure phase-${EXERCISES_BY_ID[r.cover].phase}"></div>
          <div class="rc-body">
            <h2>${esc(r.name)}</h2>
            <p class="rc-meta">${minutesLabel(routineDuration(r, EXERCISES_BY_ID))} · ${r.items.length} ejercicios</p>
            ${phaseBar(r)}
          </div>
          <span class="rc-chevron">${ICONS.chevron}</span>
        </a>
      </li>
    `);
    li.querySelector('.rc-figure').append(staticFigure(EXERCISES_BY_ID[r.cover]));
    list.append(li);
  }

  return { el };
}
