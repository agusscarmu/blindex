// Paso 3: partido en curso. Solo un cronómetro: el celular va al bolso.
import { ROUTINES_BY_ID } from '../data/routines.js';
import { playSeconds } from '../core/match.js';
import { getCurrentMatch } from '../core/storage.js';
import { endCurrentPlay, cancelCurrent, currentRoute } from '../core/flow.js';
import { elapsedClock } from '../core/format.js';
import { html, esc, go } from '../router.js';
import { matchMeta, flowDots, HOME_BUTTON } from './common.js';

export function matchPlayView() {
  const match = getCurrentMatch();
  if (!match || match.stage !== 'jugando') {
    go(currentRoute() ?? '', { replace: true });
    return null;
  }

  const warmup = match.warmup ? ROUTINES_BY_ID[match.warmup.routine]?.name : null;
  const el = html(`
    <div class="view play">
      <nav class="topbar">${HOME_BUTTON}${flowDots(2)}<span class="topbar-spacer"></span></nav>
      <section class="play-body">
        <p class="eyebrow">${esc(matchMeta(match))}</p>
        <h1>Partido en curso</h1>
        <div class="play-clock" role="timer"></div>
        <p class="lead">Guardá el celular y jugá. Cuando terminen, tocá «Finalizar partido».</p>
        <p class="play-note">${warmup ? `Entrada en calor: ${esc(warmup)} ✓` : 'Sin entrada en calor'}</p>
      </section>
      <div class="cta-bar">
        <button class="btn-primary" data-act="finish">Finalizar partido</button>
        <button class="btn-ghost is-danger" data-act="cancel">Cancelar partido</button>
      </div>
    </div>
  `);

  const clockEl = el.querySelector('.play-clock');
  const tick = () => { clockEl.textContent = elapsedClock(playSeconds(match)); };
  tick();
  const timer = setInterval(tick, 1000);

  el.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'finish' && confirm('¿Finalizar el partido?')) go(endCurrentPlay(), { replace: true });
    if (act === 'cancel' && confirm('¿Cancelar el partido? No se va a guardar.')) go(cancelCurrent(), { replace: true });
  });

  return { el, destroy() { clearInterval(timer); } };
}
