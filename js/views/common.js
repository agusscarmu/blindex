// Piezas compartidas por las vistas.
import { EXERCISES_BY_ID, PHASES } from '../data/exercises.js';
import { routineDuration } from '../core/steps.js';
import { minutesLabel, relativeDay } from '../core/format.js';
import { positionLabel, categoryLabel } from '../core/match.js';
import { staticFigure } from '../figure/render.js';
import { html, esc, goBack } from '../router.js';
import { ICONS } from './icons.js';

// Barra de colores con la proporción de tiempo de cada fase.
export function phaseBar(routine) {
  const totals = {};
  for (const item of routine.items) {
    const ex = EXERCISES_BY_ID[item.ex];
    totals[ex.phase] = (totals[ex.phase] || 0) + item.dur * (ex.sides ? 2 : 1);
  }
  const spans = Object.keys(PHASES)
    .filter(p => totals[p])
    .map(p => `<span class="phase-${p}" style="flex:${totals[p]}" title="${esc(PHASES[p].name)}"></span>`)
    .join('');
  return `<div class="phase-bar" aria-hidden="true">${spans}</div>`;
}

export function durLabel(dur, sides) {
  const base = dur % 60 === 0 ? `${dur / 60} min` : `${dur} s`;
  return sides ? `${base} × 2` : base;
}

// Duración total de una rutina, con sus propios tiempos de transición.
export function routineSeconds(routine) {
  return routineDuration(routine, EXERCISES_BY_ID, routine.timing);
}

// Tarjeta de rutina (inicio, listas y pasos del partido).
export function routineCard(routine) {
  const cover = EXERCISES_BY_ID[routine.cover];
  const li = html(`
    <li>
      <a class="routine-card" href="#/rutina/${routine.id}">
        <div class="rc-figure phase-${cover.phase}"></div>
        <div class="rc-body">
          <h2>${esc(routine.name)}</h2>
          <p class="rc-meta">${minutesLabel(routineSeconds(routine))} · ${routine.items.length} ejercicios</p>
          ${phaseBar(routine)}
        </div>
        <span class="rc-chevron">${ICONS.chevron}</span>
      </a>
    </li>
  `);
  li.querySelector('.rc-figure').append(staticFigure(cover));
  return li;
}

// "Drive · 6ta"
export function matchMeta(match) {
  return [positionLabel(match.position), categoryLabel(match.category)].filter(Boolean).join(' · ');
}

// "hoy", "ayer", "hace 3 días" o la fecha si pasó más de una semana.
export function matchDate(match) {
  const date = new Date(match.startedAt || match.createdAt);
  const days = (Date.now() - date.getTime()) / 86400000;
  return days < 7 ? relativeDay(date) : date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
}

export const BACK_BUTTON = `<button class="icon-btn" data-act="back" aria-label="Volver">${ICONS.back}</button>`;
export const HOME_BUTTON = `<a class="icon-btn" href="#/" aria-label="Ir al inicio">${ICONS.close}</a>`;

// Conecta la flecha "Volver". Por defecto vuelve a la pantalla anterior; las
// pantallas del partido pasan un destino explícito.
export function wireBack(el, onBack = () => goBack()) {
  el.querySelector('[data-act="back"]')?.addEventListener('click', onBack);
}

// Puntos de avance del flujo de partido (0 = armado … 4 = estiramiento).
const FLOW_STEPS = ['Armado', 'Entrada en calor', 'Partido', 'Resultado', 'Estiramiento'];
export function flowDots(active) {
  const dots = FLOW_STEPS.map((name, i) =>
    `<i class="${i < active ? 'is-done' : i === active ? 'is-active' : ''}" title="${name}"></i>`).join('');
  return `<div class="flow-dots" role="img" aria-label="Paso ${active + 1} de ${FLOW_STEPS.length}: ${FLOW_STEPS[active]}">${dots}</div>`;
}
