// Persistencia local (localStorage): ajustes, rutinas hechas y partidos.
//
// {
//   settings: { audio, lastPosition, lastCategory },
//   history:  [ { date, routine, kind, seconds, skipped } ],   // rutinas hechas
//   current:  match | null,                                     // partido en curso
//   matches:  [ match ],                                        // partidos terminados, el más nuevo al final
// }

import { ACTIVE_STAGES } from './match.js';

const KEY = 'blindex:v1';
// Tope de sesiones guardadas. Es alto a propósito: las estadísticas de
// "Todo" salen de este historial (a dos rutinas por partido, son 1000 partidos).
const MAX_HISTORY = 2000;

const empty = () => ({ settings: {}, history: [], current: null, matches: [] });

const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);

// Un partido usable tiene id; sus sets siempre son una lista.
const asMatch = m => (isObject(m) && typeof m.id === 'string'
  ? { ...m, sets: Array.isArray(m.sets) ? m.sets : [] }
  : null);

// Tolera datos de versiones anteriores (sin current ni matches) y datos con
// forma inválida: lo que no se puede usar se descarta en vez de romper la app.
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (!isObject(data)) return empty();
    const current = asMatch(data.current);
    return {
      settings: isObject(data.settings) ? data.settings : {},
      history: Array.isArray(data.history) ? data.history : [],
      current: current && ACTIVE_STAGES.includes(current.stage) ? current : null,
      matches: Array.isArray(data.matches) ? data.matches.map(asMatch).filter(Boolean) : [],
    };
  } catch {
    return empty();
  }
}

function write(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* sin espacio o modo privado */ }
}

function update(fn) {
  const data = read();
  fn(data);
  write(data);
}

// ---------- Ajustes ----------

export function getSetting(name, fallback) {
  const v = read().settings[name];
  return v === undefined ? fallback : v;
}

export function setSetting(name, value) {
  update(data => { data.settings[name] = value; });
}

// ---------- Rutinas hechas ----------

export function addSession(entry) {
  update(data => {
    data.history.push({ date: new Date().toISOString(), ...entry });
    data.history = data.history.slice(-MAX_HISTORY);
  });
}

export function getHistory() {
  return read().history;
}

// ---------- Partidos ----------

export function getCurrentMatch() {
  return read().current;
}

export function setCurrentMatch(match) {
  update(data => { data.current = match || null; });
}

export function getMatches() {
  return read().matches;
}

export function saveMatch(match) {
  update(data => {
    const i = data.matches.findIndex(m => m.id === match.id);
    if (i === -1) data.matches.push(match);
    else data.matches[i] = match;
  });
}

export function deleteMatch(id) {
  update(data => { data.matches = data.matches.filter(m => m.id !== id); });
}
