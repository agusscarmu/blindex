// Formatos de tiempo y fecha para la interfaz.

export function clock(seconds) {
  const s = Math.max(0, Math.ceil(seconds - 1e-9));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function minutesLabel(seconds) {
  return `${Math.max(1, Math.round(seconds / 60))} min`;
}

const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function relativeDay(date, now = new Date()) {
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (days <= 0) return 'hoy';
  if (days === 1) return 'ayer';
  return `hace ${days} días`;
}

// Cronómetro del partido: m:ss, o h:mm:ss a partir de una hora.
export function elapsedClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

// Duración en palabras: "1 h 24 min", "25 min".
export function durationLabel(seconds) {
  const total = Math.max(1, Math.round(seconds / 60));
  const h = Math.floor(total / 60), m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
