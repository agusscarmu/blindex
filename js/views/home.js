import { EXERCISES_BY_ID } from '../data/exercises.js';
import { KINDS, routinesOfKind } from '../data/routines.js';
import { getCurrentMatch, getMatches } from '../core/storage.js';
import { currentRoute } from '../core/flow.js';
import { matchSummary, OUTCOME_LABEL, playSeconds } from '../core/match.js';
import { elapsedClock } from '../core/format.js';
import { staticFigure } from '../figure/render.js';
import { html, esc } from '../router.js';
import { matchMeta, matchDate } from './common.js';
import { ICONS } from './icons.js';

const STAGE_TEXT = {
  calentamiento: () => 'Falta la entrada en calor',
  jugando: m => `En juego · ${elapsedClock(playSeconds(m))}`,
  resultado: () => 'Falta cargar el resultado',
  estiramiento: () => 'Falta el estiramiento',
};

function hero() {
  const match = getCurrentMatch();
  if (!match) {
    return `<a class="btn-primary btn-hero" href="#/partido/nuevo">${ICONS.play} Iniciar partido</a>`;
  }
  return `
    <a class="match-banner" href="#/${currentRoute()}">
      <span class="mb-kicker">Partido en curso</span>
      <strong>${esc(matchMeta(match))}</strong>
      <span class="mb-stage">${esc(STAGE_TEXT[match.stage]?.(match) ?? '')}</span>
      <span class="mb-go">Continuar ${ICONS.chevron}</span>
    </a>`;
}

function tile(kind) {
  const routines = routinesOfKind(kind);
  const cover = EXERCISES_BY_ID[routines[0].cover];
  const el = html(`
    <a class="tile" href="#/rutinas/${kind}">
      <div class="tile-fig phase-${cover.phase}"></div>
      <strong>${esc(KINDS[kind].name)}</strong>
      <span>${routines.length} rutinas</span>
    </a>
  `);
  el.querySelector('.tile-fig').append(staticFigure(cover));
  return el;
}

function matchRow(match) {
  const { outcome, score } = matchSummary(match);
  return `
    <li>
      <a class="match-row" href="#/partido/resumen/${match.id}">
        <span class="outcome-dot is-${outcome}"></span>
        <span class="mr-main">
          <strong>${OUTCOME_LABEL[outcome]}${score ? ` · ${esc(score)}` : ''}</strong>
          <span>${esc(matchDate(match))} · ${esc(matchMeta(match))}</span>
        </span>
        <span class="rc-chevron">${ICONS.chevron}</span>
      </a>
    </li>`;
}

export function homeView() {
  const matches = getMatches().slice(-5).reverse();
  const el = html(`
    <div class="view home">
      <header class="home-head">
        <p class="eyebrow">Pádel</p>
        <h1>Blindex<span class="dot">.</span></h1>
      </header>
      <div class="home-hero">${hero()}</div>
      <div class="tiles"></div>
      <section class="matches">
        <div class="section-head">
          <h2 class="section-title">Últimos partidos</h2>
          <a class="section-link" href="#/estadisticas">Estadísticas ${ICONS.chevron}</a>
        </div>
        ${matches.length
          ? `<ul class="match-list">${matches.map(matchRow).join('')}</ul>`
          : '<p class="empty">Todavía no hay partidos. Cuando termines el primero, aparece acá.</p>'}
      </section>
    </div>
  `);
  el.querySelector('.tiles').append(tile('calor'), tile('estiramiento'));
  return { el };
}
