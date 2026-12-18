import { EXERCISES_BY_ID, PHASES } from '../data/exercises.js';
import { esc } from '../router.js';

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
