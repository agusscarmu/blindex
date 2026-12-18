// Motor del reproductor: recorre la lista de pasos con un reloj inyectable.
// No usa timers propios. Quien lo usa llama a tick() (por ejemplo en cada
// requestAnimationFrame) y recibe los eventos ocurridos desde el último tick:
//   { type: 'step', index }               → empezó un paso nuevo
//   { type: 'second', remaining, index }  → cambió el segundo entero restante
//   { type: 'done' }                      → terminó la rutina
// Medir con timestamps (y no contando intervalos) mantiene el tiempo correcto
// aunque el navegador frene la pestaña.

const RESTART_THRESHOLD = 2; // s: antes de esto, "anterior" va al ejercicio previo

export function createEngine(steps, { now = () => performance.now() } = {}) {
  const total = steps.reduce((sum, s) => sum + s.dur, 0);
  const startOffsets = [];
  steps.reduce((acc, s, i) => ((startOffsets[i] = acc), acc + s.dur), 0);

  let index = 0;
  let elapsedBefore = 0; // s acumulados en el paso actual antes de la última reanudación
  let resumedAt = null;  // ms del reloj, o null si está en pausa
  let done = false;
  let lastSecond = null;
  let queue = [];

  const running = () => resumedAt !== null;
  const elapsed = () => elapsedBefore + (running() ? (now() - resumedAt) / 1000 : 0);

  function goTo(i) {
    elapsedBefore = 0;
    if (running()) resumedAt = now();
    if (i >= steps.length) return finish();
    index = i;
    lastSecond = Math.ceil(steps[i].dur);
    queue.push({ type: 'step', index: i });
  }

  function finish() {
    if (done) return;
    done = true;
    resumedAt = null;
    index = steps.length - 1;
    elapsedBefore = steps[index].dur;
    queue.push({ type: 'done' });
  }

  const firstStepOf = exIndex => steps.findIndex(s => s.exIndex === exIndex);

  return {
    start() {
      done = false;
      resumedAt = now();
      goTo(0);
    },

    pause() {
      if (!running()) return;
      elapsedBefore = elapsed();
      resumedAt = null;
    },

    resume() {
      if (running() || done) return;
      resumedAt = now();
    },

    toggle() {
      running() ? this.pause() : this.resume();
    },

    next() {
      if (done) return;
      const nextFirst = firstStepOf(steps[index].exIndex + 1);
      goTo(nextFirst === -1 ? steps.length : nextFirst);
    },

    prev() {
      if (done) return;
      const exIndex = steps[index].exIndex;
      const first = firstStepOf(exIndex);
      const intoExercise = startOffsets[index] - startOffsets[first] + elapsed();
      if (intoExercise > RESTART_THRESHOLD || exIndex === 0) goTo(first);
      else goTo(firstStepOf(exIndex - 1));
    },

    tick() {
      if (running()) {
        let e = elapsed();
        while (!done && e >= steps[index].dur) {
          e -= steps[index].dur;
          goTo(index + 1);
          if (!done) {
            elapsedBefore = e;
            resumedAt = now();
          }
        }
        if (!done) {
          const second = Math.ceil(steps[index].dur - e);
          if (second !== lastSecond) {
            lastSecond = second;
            queue.push({ type: 'second', remaining: second, index });
          }
        }
      }
      const out = queue;
      queue = [];
      return out;
    },

    state() {
      const e = Math.min(elapsed(), steps[index].dur);
      return {
        index,
        step: steps[index],
        remaining: steps[index].dur - e,
        elapsed: e,
        running: running(),
        done,
        progress: total ? (startOffsets[index] + e) / total : 0,
      };
    },
  };
}
