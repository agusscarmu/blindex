import { ROUTINES_BY_ID } from '../data/routines.js';
import { EXERCISES_BY_ID, PHASES } from '../data/exercises.js';
import { buildSteps } from '../core/steps.js';
import { createEngine } from '../core/engine.js';
import { clock } from '../core/format.js';
import { AUDIO_MODES, beep, say, stopVoice, unlockAudio } from '../core/audio.js';
import { keepAwake, releaseAwake } from '../core/wakelock.js';
import { addSession, getSetting, setSetting } from '../core/storage.js';
import { afterRoutine, inFlow } from '../core/flow.js';
import { animatedFigure } from '../figure/render.js';
import { html, go, goBack } from '../router.js';
import { ICONS } from './icons.js';

const SIDE_LABEL = { 1: 'Lado derecho', 2: 'Lado izquierdo' };
const AUDIO_LABEL = { voz: 'Voz', pitidos: 'Pitidos', silencio: 'Silencio' };

export function playerView({ id }) {
  const routine = ROUTINES_BY_ID[id];
  if (!routine) { go(''); return null; }

  const steps = buildSteps(routine, EXERCISES_BY_ID, routine.timing);
  const engine = createEngine(steps);
  const total = steps.reduce((s, x) => s + x.dur, 0);

  // Tramo de tiempo de cada ejercicio, para la barra de segmentos.
  const spans = routine.items.map(() => ({ start: Infinity, end: 0 }));
  steps.reduce((t, s) => {
    const sp = spans[s.exIndex];
    sp.start = Math.min(sp.start, t);
    sp.end = t + s.dur;
    return t + s.dur;
  }, 0);

  const el = html(`
    <section class="player">
      <header class="player-top">
        <button class="icon-btn" data-act="close" aria-label="Salir">${ICONS.close}</button>
        <div class="player-count" aria-live="polite"></div>
        <button class="sound-btn" data-act="sound"></button>
      </header>
      <div class="segments">
        ${routine.items.map(it => `<span class="phase-${EXERCISES_BY_ID[it.ex].phase}"><i></i></span>`).join('')}
      </div>
      <div class="stage" data-act="toggle">
        <div class="stage-inner">
          <svg class="stage-ring" viewBox="0 0 100 100" aria-hidden="true">
            <circle class="ring-track" cx="50" cy="50" r="47" />
            <circle class="ring-fill" cx="50" cy="50" r="47" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
          </svg>
          <div class="stage-figure"></div>
        </div>
      </div>
      <div class="player-info">
        <p class="player-kicker"></p>
        <h1 class="player-name"></h1>
        <p class="player-cue"></p>
        <span class="side-pill"></span>
      </div>
      <div class="player-time" role="timer"></div>
      <div class="controls">
        <button class="ctl" data-act="prev" aria-label="Anterior">${ICONS.prev}</button>
        <button class="ctl ctl-main" data-act="toggle" aria-label="Pausa">${ICONS.pause}</button>
        <button class="ctl" data-act="next" aria-label="Siguiente">${ICONS.next}</button>
      </div>
    </section>
  `);

  const $ = sel => el.querySelector(sel);
  const ui = {
    count: $('.player-count'), sound: $('.sound-btn'),
    segs: [...el.querySelectorAll('.segments i')],
    ring: $('.ring-fill'), figure: $('.stage-figure'),
    kicker: $('.player-kicker'), name: $('.player-name'), cue: $('.player-cue'),
    side: $('.side-pill'), time: $('.player-time'), main: $('.ctl-main'),
  };

  let audioMode = getSetting('audio', 'voz');
  let fig = null, figExId = null, raf = 0, skipped = 0;
  let leaving = false; // la salida ya fue decidida (terminó o confirmó salir)
  const startedAt = Date.now();

  const speak = text => { if (audioMode === 'voz') say(text); };
  const sound = kind => { if (audioMode !== 'silencio') beep(kind); };

  function renderSound() {
    ui.sound.innerHTML = `${ICONS[audioMode]}<span>${AUDIO_LABEL[audioMode]}</span>`;
    ui.sound.setAttribute('aria-label', `Sonido: ${AUDIO_LABEL[audioMode]}`);
  }

  function showStep(index) {
    const step = steps[index];
    const ex = EXERCISES_BY_ID[step.exId];
    const working = step.kind === 'work';

    el.classList.remove(...Object.keys(PHASES).map(p => `phase-${p}`));
    el.classList.add(`phase-${ex.phase}`);
    el.classList.toggle('is-prep', !working);

    ui.count.textContent = `${step.exIndex + 1} / ${routine.items.length}`;
    ui.kicker.textContent =
      step.kind === 'switch' ? 'Cambiá de lado'
      : step.kind === 'prep' ? (index === 0 ? 'Preparate' : 'Siguiente')
      : PHASES[ex.phase].name;
    ui.name.textContent = ex.name;
    ui.cue.textContent = ex.cue;
    ui.side.textContent = SIDE_LABEL[step.side] || '';

    if (figExId !== ex.id) {
      fig?.stop();
      fig = animatedFigure(ex);
      figExId = ex.id;
      ui.figure.replaceChildren(fig.svg);
    }
    fig.setMirror(step.side === 2);
    fig.setPaused(!engine.state().running);

    if (step.kind === 'prep') {
      const sideNote = ex.sides ? ', lado derecho' : '';
      speak(index === 0 ? `Empezamos con ${ex.name}${sideNote}` : `Siguiente: ${ex.name}${sideNote}`);
    } else if (step.kind === 'switch') {
      speak('Cambiá de lado');
    } else {
      sound('go');
    }
  }

  function onSecond({ index, remaining }) {
    const step = steps[index];
    if (step.kind !== 'work' && remaining >= 1 && remaining <= 3) sound('tick');
    const ex = EXERCISES_BY_ID[step.exId];
    if (step.kind === 'work' && ex.half && remaining === Math.floor(step.dur / 2)) {
      sound('half');
      speak(ex.half);
    }
  }

  function finish() {
    leaving = true;
    cancelAnimationFrame(raf);
    const session = {
      routine: routine.id, kind: routine.kind,
      seconds: Math.round((Date.now() - startedAt) / 1000), skipped,
    };
    addSession(session);
    sound('done');
    speak(routine.kind === 'estiramiento' ? 'Estiramiento completo.' : '¡Listo! A jugar.');
    // Si la rutina es parte de un partido, el flujo decide qué pantalla sigue.
    go(afterRoutine(routine, session), { replace: true });
  }

  function render() {
    const st = engine.state();
    ui.time.textContent = clock(st.remaining);
    ui.ring.setAttribute('stroke-dashoffset', (100 * (1 - st.elapsed / st.step.dur)).toFixed(2));
    const done = st.progress * total;
    spans.forEach((sp, i) => {
      const f = Math.min(1, Math.max(0, (done - sp.start) / (sp.end - sp.start)));
      ui.segs[i].style.width = `${f * 100}%`;
    });
    el.classList.toggle('is-paused', !st.running);
    ui.main.innerHTML = st.running ? ICONS.pause : ICONS.play;
    ui.main.setAttribute('aria-label', st.running ? 'Pausa' : 'Seguir');
  }

  function loop() {
    for (const e of engine.tick()) {
      if (e.type === 'step') showStep(e.index);
      else if (e.type === 'second') onSecond(e);
      else if (e.type === 'done') return finish();
    }
    render();
    raf = requestAnimationFrame(loop);
  }

  function act(name) {
    if (name === 'toggle') {
      engine.toggle();
      fig?.setPaused(!engine.state().running);
      if (!engine.state().running) stopVoice();
    } else if (name === 'next') {
      if (!engine.state().done) skipped++;
      engine.next();
    } else if (name === 'prev') {
      engine.prev();
    } else if (name === 'sound') {
      audioMode = AUDIO_MODES[(AUDIO_MODES.indexOf(audioMode) + 1) % AUDIO_MODES.length];
      setSetting('audio', audioMode);
      if (audioMode !== 'voz') stopVoice();
      renderSound();
    } else if (name === 'close') {
      const wasRunning = engine.state().running;
      engine.pause();
      if (confirm('¿Salir de la rutina?')) {
        leaving = true;
        // Vuelve al detalle de la rutina: reemplazando si es parte de un partido,
        // con "atrás" si es una rutina suelta (así no queda duplicada en el historial).
        const detail = `rutina/${routine.id}`;
        return inFlow(routine) ? go(detail, { replace: true }) : goBack(detail);
      }
      if (wasRunning) engine.resume();
    }
    render();
  }

  // Si se llegó por URL directa, el audio se habilita con el primer toque.
  el.addEventListener('pointerdown', unlockAudio, { once: true });
  el.addEventListener('click', e => {
    const target = e.target.closest('[data-act]');
    if (target) act(target.dataset.act);
  });
  const onKey = e => {
    if (e.key === ' ') { e.preventDefault(); act('toggle'); }
    else if (e.key === 'ArrowRight') act('next');
    else if (e.key === 'ArrowLeft') act('prev');
  };
  document.addEventListener('keydown', onKey);

  renderSound();
  engine.start();
  keepAwake();
  loop();

  return {
    el,
    // Con el "atrás" del sistema a mitad de la rutina se pide confirmación,
    // igual que con la X. Si no confirma, la rutina sigue donde estaba.
    beforeLeave() {
      if (leaving || engine.state().done) return true;
      const wasRunning = engine.state().running;
      engine.pause();
      const ok = confirm('¿Salir de la rutina?');
      if (!ok && wasRunning) engine.resume();
      return ok;
    },
    destroy() {
      cancelAnimationFrame(raf);
      fig?.stop();
      releaseAwake();
      if (!engine.state().done) stopVoice(); // al terminar, la frase final se deja sonar
      document.removeEventListener('keydown', onKey);
    },
  };
}
