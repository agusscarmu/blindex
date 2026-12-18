// Resumen de un partido terminado: cierre del flujo y detalle desde el historial.
import { ROUTINES_BY_ID } from '../data/routines.js';
import { OUTCOME_LABEL, matchSummary, playSeconds, positionLabel } from '../core/match.js';
import { getMatches, deleteMatch } from '../core/storage.js';
import { durationLabel } from '../core/format.js';
import { html, esc, go } from '../router.js';
import { matchMeta, matchDate, BACK_BUTTON, wireBack } from './common.js';

export function matchSummaryView({ id }) {
  const match = getMatches().find(m => m.id === id);
  if (!match) { go('', { replace: true }); return null; }

  const { outcome, score, setsUs, setsThem } = matchSummary(match);
  const routineName = session => (session ? ROUTINES_BY_ID[session.routine]?.name ?? 'Sí' : 'No');
  const facts = [
    ['Duración', match.startedAt ? durationLabel(playSeconds(match)) : '—'],
    ['Entrada en calor', routineName(match.warmup)],
    ['Estiramiento', routineName(match.stretch)],
  ];
  if (match.position === 'ambas' && match.sets.length) {
    facts.push(['Lado por set', match.sets.map((s, i) => `${i + 1}: ${positionLabel(s.pos)}`).join(' · ')]);
  }

  // El resumen es el final del flujo: siempre vuelve al inicio, se haya llegado
  // desde el historial o al terminar un partido.
  const home = () => go('', { replace: true });

  const el = html(`
    <div class="view summary">
      <nav class="topbar">${BACK_BUTTON}</nav>
      <section class="summary-head">
        <p class="eyebrow">${esc(matchDate(match))} · ${esc(matchMeta(match))}</p>
        <h1 class="outcome is-${outcome}">${OUTCOME_LABEL[outcome]}</h1>
        ${score ? `<p class="score">${esc(score.replaceAll(' ', '   '))}</p>` : '<p class="lead">No cargaste el resultado de este partido.</p>'}
        ${score ? `<p class="lead">${setsUs} a ${setsThem} en sets</p>` : ''}
      </section>
      <dl class="facts">
        ${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
      </dl>
      <button class="btn-primary" data-act="home">Volver al inicio</button>
      <button class="btn-ghost" data-act="edit">${score ? 'Editar resultado' : 'Cargar resultado'}</button>
      <button class="btn-ghost is-danger" data-act="delete">Borrar partido</button>
    </div>
  `);

  el.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'home') home();
    if (act === 'edit') go(`partido/resultado/${match.id}`);
    if (act === 'delete' && confirm('¿Borrar este partido? No se puede deshacer.')) {
      deleteMatch(match.id);
      go('', { replace: true });
    }
  });
  wireBack(el, home);
  return { el };
}
