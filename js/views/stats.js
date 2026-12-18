// Estadísticas de partidos y rutinas. Los números salen de js/core/stats.js;
// acá solo se dibujan. Toda cifra va escrita junto a su barra: la barra
// ayuda a comparar, pero nunca es la única forma de leer el valor.
import { ROUTINES_BY_ID, KINDS } from '../data/routines.js';
import { PERIODS, matchStats, routineStats } from '../core/stats.js';
import { getMatches, getHistory } from '../core/storage.js';
import { durationLabel } from '../core/format.js';
import { html, esc } from '../router.js';
import { BACK_BUTTON, wireBack } from './common.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// "3 partidos · 1 empatado · 1 sin resultado": lo que hay detrás del porcentaje.
function breakdown(row) {
  return [
    plural(row.played, 'partido', 'partidos'),
    row.tied ? plural(row.tied, 'empatado', 'empatados') : '',
    row.noResult ? `${row.noResult} sin resultado` : '',
  ].filter(Boolean).join(' · ');
}

// Fila de medidor: nombre y cifra arriba, barra debajo, nota opcional.
function meterRow({ name, rate, unit = '', sub = '', empty = 'Sin datos' }) {
  const figure = rate
    ? `<strong>${rate.pct} %</strong> · ${rate.n} de ${rate.of}${unit ? ` ${unit}` : ''}`
    : `<strong>—</strong> · ${esc(empty)}`;
  return `
    <div class="meter-row">
      <div class="meter-head">
        <span class="meter-name">${esc(name)}</span>
        <span class="meter-fig">${figure}</span>
      </div>
      <div class="meter" aria-hidden="true"><i style="width:${rate ? rate.pct : 0}%"></i></div>
      ${sub ? `<p class="meter-sub">${esc(sub)}</p>` : ''}
    </div>`;
}

const card = (title, body, note = '') => `
  <section class="stat-card">
    <h2>${title}</h2>
    ${body}
    ${note ? `<p class="stat-note">${note}</p>` : ''}
  </section>`;

function matchCards(s) {
  const { record } = s;
  const tiles = [
    ['Jugados', s.played], ['Ganados', record.won], ['Perdidos', record.lost], ['Empatados', record.tied],
  ].map(([label, value]) => `<div class="kpi"><span class="kpi-value">${value}</span><span class="kpi-label">${label}</span></div>`).join('');

  const hero = s.winRate
    ? `<p class="hero-figure">${s.winRate.pct} %</p>
       <p class="hero-label">de partidos ganados · ${s.winRate.n} de ${s.winRate.of} con ganador</p>`
    : `<p class="hero-figure">—</p>
       <p class="hero-label">Todavía no hay partidos con ganador</p>`;

  const cards = [card('Partidos', `${hero}<div class="kpi-row">${tiles}</div>`,
    record.tied + record.noResult ? 'Los empates y los partidos sin resultado no cuentan para el porcentaje.' : '')];

  cards.push(card('Por lado · partidos',
    s.byPosition.map(p => meterRow({ name: p.label, rate: p.rate, empty: 'sin partidos con ganador', sub: breakdown(p) })).join(''),
    'Partidos ganados sobre ganados más perdidos.'));

  if (s.bySide.length) {
    cards.push(card('Por lado · sets',
      s.bySide.map(x => meterRow({
        name: x.label, rate: x.rate, unit: 'sets', empty: 'sin sets terminados',
        sub: `Games ${x.gamesFor}–${x.gamesAgainst}`,
      })).join(''),
      'Cada set cuenta para el lado en que lo jugaste, también en los partidos de ambos lados.'));
  }

  cards.push(card('Por categoría', `
    <table class="stat-table">
      <thead><tr>
        <th scope="col">Categoría</th><th scope="col">Partidos</th>
        <th scope="col"><abbr title="Ganados">G</abbr></th><th scope="col"><abbr title="Perdidos">P</abbr></th>
        <th scope="col"><abbr title="Empatados">E</abbr></th><th scope="col"><abbr title="Sin resultado">S/R</abbr></th>
      </tr></thead>
      <tbody>
        ${s.byCategory.map(c => `<tr><th scope="row">${esc(c.label)}</th><td>${c.played}</td><td>${c.won}</td><td>${c.lost}</td><td>${c.tied}</td><td>${c.noResult}</td></tr>`).join('')}
      </tbody>
    </table>`, 'G: ganados · P: perdidos · E: empatados · S/R: sin resultado'));

  return cards.join('');
}

function routineCard(r) {
  const rows = Object.keys(KINDS).map(kind => {
    const k = r[kind];
    const sub = k.sessions
      ? `${plural(k.sessions, 'sesión', 'sesiones')} · ${durationLabel(k.seconds)} en total${k.top ? ` · más usada: ${k.top.name} (${k.top.count})` : ''}`
      : 'Sin sesiones en este período';
    return meterRow({ name: KINDS[kind].name, rate: k.inMatches, unit: 'partidos', empty: 'sin partidos', sub });
  }).join('');
  return card('Entrada en calor y estiramiento', rows,
    'La barra muestra en cuántos partidos la hiciste. Cuenta si hiciste al menos la mitad de los ejercicios; las sesiones incluyen las rutinas sueltas.');
}

export function statsView() {
  let period = PERIODS[0];

  const el = html(`
    <div class="view stats">
      <nav class="topbar">${BACK_BUTTON}</nav>
      <header class="routine-hero"><h1>Estadísticas</h1></header>
      <div class="segmented" role="group" aria-label="Período">
        ${PERIODS.map(p => `<button data-period="${p.id}">${p.label}</button>`).join('')}
      </div>
      <div class="stats-body"></div>
    </div>
  `);

  function render() {
    el.querySelectorAll('[data-period]').forEach(b => b.setAttribute('aria-pressed', b.dataset.period === period.id));
    const matches = getMatches();
    const opts = { days: period.days };
    const s = matchStats(matches, opts);
    const r = routineStats(matches, getHistory(), ROUTINES_BY_ID, opts);

    const noMatches = matches.length
      ? 'No hay partidos en este período.'
      : 'Todavía no hay partidos. Las estadísticas aparecen cuando termines el primero.';
    el.querySelector('.stats-body').innerHTML =
      (s.played ? matchCards(s) : `<p class="empty stats-empty">${noMatches}</p>`) + routineCard(r);
  }

  el.addEventListener('click', e => {
    const id = e.target.closest('[data-period]')?.dataset.period;
    if (!id) return;
    period = PERIODS.find(p => p.id === id);
    render();
  });

  wireBack(el);
  render();
  return { el };
}
