import { route, startRouter } from './router.js';
import { homeView } from './views/home.js';
import { routineView } from './views/routine.js';
import { playerView } from './views/player.js';
import { doneView } from './views/done.js';

route('', homeView);
route('rutina/:id', routineView);
route('jugar/:id', playerView);
route('listo/:id', doneView);

startRouter(document.getElementById('app'));

// Service worker: funciona sin conexión una vez instalada.
// En local solo se registra con ?sw, para no cachear mientras se desarrolla.
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!isLocal || location.search.includes('sw'))) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
