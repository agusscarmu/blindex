// Operaciones del flujo de partido. Unen la lógica pura (match.js) con el
// guardado (storage.js) y devuelven la ruta a la que hay que navegar, así
// las vistas no deciden qué viene después.
// Sin partido en curso, las operaciones no hacen nada y devuelven '' (inicio).

import { createMatch, startPlay, endPlay, withResult, withDraft, finishMatch, stageRoute } from './match.js';
import { getCurrentMatch, setCurrentMatch, getMatches, saveMatch, setSetting } from './storage.js';

const HOME = '';

// Etapa del partido en la que se ofrece cada tipo de rutina.
const STAGE_OF_KIND = { calor: 'calentamiento', estiramiento: 'estiramiento' };

export function currentRoute() {
  const match = getCurrentMatch();
  return match ? stageRoute(match) : null;
}

// Arma el partido. Antes de la entrada en calor se puede rehacer el armado;
// un partido que ya empezó no se pisa.
export function beginMatch({ position, category }, now = new Date()) {
  const existing = getCurrentMatch();
  if (existing && existing.stage !== 'calentamiento') return stageRoute(existing);
  const match = createMatch({ position, category }, now);
  setCurrentMatch(match);
  setSetting('lastPosition', position);
  setSetting('lastCategory', category);
  return stageRoute(match);
}

// Avanza la etapa de calentamiento (empieza el partido) o la de
// estiramiento (cierra el partido). session es la rutina hecha, o null si se salteó.
function advance(match, session, now) {
  // En el partido se guarda solo lo que describe la rutina hecha.
  session = session && { routine: session.routine, seconds: session.seconds, skipped: session.skipped };
  if (match.stage === 'calentamiento') {
    const playing = startPlay(match, now, session);
    setCurrentMatch(playing);
    return stageRoute(playing);
  }
  if (match.stage === 'estiramiento') {
    const done = finishMatch(match, session);
    saveMatch(done);
    setCurrentMatch(null);
    return stageRoute(done);
  }
  return stageRoute(match);
}

// Al terminar una rutina: si es la que el partido estaba esperando, avanza
// el partido; si no, es una rutina suelta y el partido no se toca.
export function afterRoutine(routine, session, now = new Date()) {
  if (inFlow(routine)) return advance(getCurrentMatch(), session, now);
  return `listo/${routine.id}`;
}

// Saltear la entrada en calor o el estiramiento.
export function skipStage(now = new Date()) {
  const match = getCurrentMatch();
  return match ? advance(match, null, now) : HOME;
}

export function endCurrentPlay(now = new Date()) {
  const match = getCurrentMatch();
  if (!match) return HOME;
  if (match.stage !== 'jugando') return stageRoute(match); // fuera de etapa: no cambia nada
  const ended = endPlay(match, now);
  setCurrentMatch(ended);
  return stageRoute(ended);
}

// Con id edita un partido terminado; sin id carga el resultado del partido en curso.
export function saveResult(sets, id = null) {
  if (id) {
    const match = getMatches().find(m => m.id === id);
    if (!match) return HOME;
    const edited = withResult(match, sets);
    saveMatch(edited);
    return stageRoute(edited);
  }
  const match = getCurrentMatch();
  if (!match) return HOME;
  if (match.stage !== 'resultado') return stageRoute(match); // fuera de etapa: no cambia nada
  const updated = withResult(match, sets);
  setCurrentMatch(updated);
  return stageRoute(updated);
}

export function cancelCurrent() {
  setCurrentMatch(null);
  return HOME;
}

// ¿El partido en curso está esperando una rutina de este tipo? Dentro del
// partido las pantallas se reemplazan en el historial en vez de apilarse,
// así "atrás" nunca lleva a un paso viejo del flujo.
export function inFlow(routine) {
  const match = getCurrentMatch();
  return !!match && match.stage === STAGE_OF_KIND[routine.kind];
}

// Guarda el resultado a medio cargar, para no perderlo al salir de la pantalla.
export function saveDraft(sets) {
  const match = getCurrentMatch();
  if (match?.stage === 'resultado') setCurrentMatch(withDraft(match, sets));
}
