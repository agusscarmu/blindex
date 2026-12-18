// Paso 4: resultado por sets. También edita el resultado de un partido
// terminado (ruta con id).
import { MAX_SETS, OUTCOME_LABEL, cleanSets, incompleteSets, matchSummary, playSeconds } from '../core/match.js';
import { getCurrentMatch, getMatches } from '../core/storage.js';
import { saveResult, saveDraft, cancelCurrent, currentRoute } from '../core/flow.js';
import { durationLabel } from '../core/format.js';
import { html, esc, go, goBack } from '../router.js';
import { matchMeta, flowDots, BACK_BUTTON, HOME_BUTTON, wireBack } from './common.js';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7];
const STB_FROM = 2; // desde el tercer set se puede marcar súper tie-break

export function matchResultView({ id } = {}) {
  const editing = !!id;
  const match = editing ? getMatches().find(m => m.id === id) : getCurrentMatch();
  if (!match || (!editing && match.stage !== 'resultado')) {
    go((!editing && currentRoute()) || '', { replace: true });
    return null;
  }

  const both = match.position === 'ambas';
  const blank = prev => ({ us: null, them: null, pos: prev?.pos ?? 'drive' });
  // En el flujo se retoma lo que había quedado a medio cargar.
  const initial = (!editing && match.draft) || match.sets || [];
  let sets = initial.length ? initial.map(s => ({ pos: 'drive', ...s })) : [blank()];

  const el = html(`
    <div class="view result">
      <nav class="topbar">${editing ? BACK_BUTTON : HOME_BUTTON}${editing ? '' : flowDots(3)}<span class="topbar-spacer"></span></nav>
      <header class="routine-hero">
        <p class="eyebrow">${esc(matchMeta(match))} · ${durationLabel(playSeconds(match))}</p>
        <h1>Resultado</h1>
      </header>
      <div class="sets"></div>
      <button class="btn-ghost" data-act="add">+ Agregar set</button>
      <p class="result-preview" aria-live="polite"></p>
      <div class="cta-bar">
        <button class="btn-primary" data-act="save"></button>
        ${editing ? '' : '<button class="btn-ghost is-danger" data-act="cancel">Cancelar partido</button>'}
      </div>
    </div>
  `);

  const digits = (i, side, value) => DIGITS
    .map(n => `<button class="digit" data-set="${i}" data-side="${side}" data-n="${n}" aria-pressed="${value === n}">${n}</button>`)
    .join('');
  const pick = (i, key, value, label, pressed) =>
    `<button data-set="${i}" data-${key}="${value}" aria-pressed="${pressed}">${label}</button>`;

  function setBlock(set, i, missing) {
    const last = i === sets.length - 1;
    const score = set.stb
      ? `<div class="segmented">${pick(i, 'stb-won', '1', 'Ganamos', set.us > set.them)}${pick(i, 'stb-won', '0', 'Perdimos', set.them > set.us)}</div>`
      : `<div class="score-row"><span>Nosotros</span><div class="digits">${digits(i, 'us', set.us)}</div></div>
         <div class="score-row"><span>Ellos</span><div class="digits">${digits(i, 'them', set.them)}</div></div>`;
    return `
      <section class="set${missing.includes(i) ? ' is-incomplete' : ''}">
        <header class="set-head">
          <h2>Set ${i + 1}</h2>
          ${i >= STB_FROM ? `<button class="chip" data-set="${i}" data-act="stb" aria-pressed="${!!set.stb}">Súper tie-break</button>` : ''}
          ${last && sets.length > 1 ? `<button class="chip is-quiet" data-set="${i}" data-act="remove">Quitar</button>` : ''}
        </header>
        ${score}
        ${both ? `<div class="score-row"><span>Jugué de</span><div class="segmented is-small">${pick(i, 'pos', 'drive', 'Drive', set.pos !== 'reves')}${pick(i, 'pos', 'reves', 'Revés', set.pos === 'reves')}</div></div>` : ''}
      </section>`;
  }

  function render() {
    // Un set a medio cargar no se descarta en silencio: hay que completarlo o quitarlo.
    const missing = incompleteSets(sets);
    el.querySelector('.sets').innerHTML = sets.map((s, i) => setBlock(s, i, missing)).join('');
    el.querySelector('[data-act="add"]').hidden = sets.length >= MAX_SETS;
    const clean = cleanSets(sets, match.position);
    const { outcome, setsUs, setsThem } = matchSummary({ sets: clean });
    const preview = el.querySelector('.result-preview');
    const save = el.querySelector('[data-act="save"]');
    if (missing.length) {
      preview.textContent = `Al set ${missing[0] + 1} le falta un número. Completalo o quitá los sets que sobran.`;
      preview.dataset.outcome = 'incompleto';
    } else {
      preview.textContent = clean.length
        ? `${OUTCOME_LABEL[outcome]} · ${setsUs} a ${setsThem} en sets`
        : 'Todavía no cargaste ningún set.';
      preview.dataset.outcome = outcome;
    }
    save.disabled = missing.length > 0;
    save.textContent = clean.length || missing.length ? 'Guardar resultado' : 'Guardar sin resultado';
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset, set = sets[Number(d.set)];
    if (d.side) set[d.side] = set[d.side] === Number(d.n) ? null : Number(d.n); // tocar de nuevo lo borra
    else if (d.pos) set.pos = d.pos;
    else if (d.stbWon) Object.assign(set, d.stbWon === '1' ? { us: 1, them: 0 } : { us: 0, them: 1 });
    else if (d.act === 'stb') Object.assign(set, { stb: !set.stb, us: null, them: null });
    else if (d.act === 'remove') sets.pop();
    else if (d.act === 'add') {
      if (sets.length >= MAX_SETS) return;
      sets.push(blank(sets[sets.length - 1]));
    }
    else if (d.act === 'cancel') {
      if (confirm('¿Cancelar el partido? No se va a guardar.')) go(cancelCurrent(), { replace: true });
      return;
    } else if (d.act === 'save') {
      if (incompleteSets(sets).length) return;
      if (!editing) return go(saveResult(sets), { replace: true });
      // Al editar se vuelve al resumen con "atrás": así no queda duplicado en el historial.
      const summary = saveResult(sets, id);
      return goBack(summary);
    } else return;
    if (!editing) saveDraft(sets);
    render();
  });

  wireBack(el);
  render();
  return { el };
}
