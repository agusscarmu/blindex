// Persistencia local (localStorage): ajustes e historial de sesiones.
// El historial es la base para futuras funciones de seguimiento.

const KEY = 'blindex:v1';
const MAX_HISTORY = 300;

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return { settings: {}, history: [], ...data };
  } catch {
    return { settings: {}, history: [] };
  }
}

function write(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* sin espacio o modo privado */ }
}

export function getSetting(name, fallback) {
  const v = read().settings[name];
  return v === undefined ? fallback : v;
}

export function setSetting(name, value) {
  const data = read();
  data.settings[name] = value;
  write(data);
}

export function addSession(entry) {
  const data = read();
  data.history.push({ date: new Date().toISOString(), ...entry });
  data.history = data.history.slice(-MAX_HISTORY);
  write(data);
}

export function getHistory() {
  return read().history;
}
