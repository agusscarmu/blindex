import { route, startRouter } from './router.js';
import { homeView } from './views/home.js';
import { routineListView } from './views/routines.js';
import { routineView } from './views/routine.js';
import { playerView } from './views/player.js';
import { doneView } from './views/done.js';
import { matchSetupView } from './views/match-setup.js';
import { matchRoutineView } from './views/match-routine.js';
import { matchPlayView } from './views/match-play.js';
import { matchResultView } from './views/match-result.js';
import { matchSummaryView } from './views/match-summary.js';
import { createUpdater } from './core/update.js';

route('', homeView);

// Rutinas (sueltas o como parte de un partido)
route('rutinas/:kind', routineListView);
route('rutina/:id', routineView);
route('jugar/:id', playerView);
route('listo/:id', doneView);

// Partido
route('partido/nuevo', matchSetupView);
route('partido/calor', matchRoutineView('calor'));
route('partido/juego', matchPlayView);
route('partido/resultado', matchResultView);
route('partido/resultado/:id', matchResultView);
route('partido/estirar', matchRoutineView('estiramiento'));
route('partido/resumen/:id', matchSummaryView);

startRouter(document.getElementById('app'));

// Service worker: funciona sin conexión una vez instalada.
// En local solo se registra con ?sw, para no cachear mientras se desarrolla.
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!isLocal || location.search.includes('sw'))) {
  const sw = navigator.serviceWorker;
  let registration = null;
  // Cuando termina de bajar una versión nueva, la app se recarga sola estando
  // en el inicio (ver js/core/update.js).
  const updater = createUpdater({
    hadController: !!sw.controller,
    isHome: () => ['', '#', '#/'].includes(location.hash),
    reload: () => location.reload(),
    check: () => registration?.update().catch(() => {}),
  });
  sw.addEventListener('controllerchange', () => updater.onControllerChange());
  window.addEventListener('hashchange', () => updater.onNavigate());
  document.addEventListener('visibilitychange', () => updater.onVisibility(document.visibilityState === 'visible'));
  sw.register('./sw.js').then(reg => { registration = reg; }).catch(() => {});
}
