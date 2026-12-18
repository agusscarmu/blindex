// Estadísticas de partidos y de rutinas. Lógica pura: recibe los datos ya
// guardados y la fecha actual, y devuelve los números que dibuja la pantalla.
// No se guarda nada: se calcula cada vez, así editar o borrar un partido
// nunca deja contadores desactualizados.

import { POSITIONS, positionLabel, categoryLabel, matchSummary, setWinner } from './match.js';

export const PERIODS = [
  { id: 'todo', label: 'Todo', days: null },
  { id: '90', label: '90 días', days: 90 },
  { id: '30', label: '30 días', days: 30 },
];

// Cuenta y porcentaje. Sin datos devuelve null: no es lo mismo que 0 %.
export function rate(n, of) {
  return of > 0 ? { n, of, pct: Math.round((100 * n) / of) } : null;
}

// ¿La fecha cae dentro de los últimos `days` días? Sin límite (null), siempre.
// Se cuentan días calendario: el período arranca a las 0:00 de hace `days`
// días, así el resultado no cambia según la hora a la que se mira.
// Una fecha ausente o inválida solo entra cuando no hay límite.
export function inPeriod(dateISO, days, now) {
  if (days == null) return true;
  const t = new Date(dateISO ?? NaN).getTime();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days).getTime();
  return Number.isFinite(t) && t >= start;
}

const matchDate = m => m.startedAt || m.createdAt;

// played siempre es won + lost + tied + noResult.
const tally = () => ({ played: 0, won: 0, lost: 0, tied: 0, noResult: 0 });
function count(row, outcome) {
  row.played++;
  if (outcome === 'ganado') row.won++;
  else if (outcome === 'perdido') row.lost++;
  else if (outcome === 'empate') row.tied++;
  else row.noResult++;
}

export function matchStats(matches, { days = null, now = new Date() } = {}) {
  const total = tally();
  const positions = Object.fromEntries(POSITIONS.map(p => [p.id, tally()]));
  const sides = Object.fromEntries(['drive', 'reves'].map(id => [id, { setsWon: 0, setsLost: 0, gamesFor: 0, gamesAgainst: 0 }]));
  const categories = new Map();

  for (const m of matches) {
    if (!inPeriod(matchDate(m), days, now)) continue;
    const { outcome } = matchSummary(m);
    count(total, outcome);

    if (positions[m.position]) count(positions[m.position], outcome);

    const label = categoryLabel(m.category) || 'Sin categoría';
    if (!categories.has(label)) categories.set(label, tally());
    count(categories.get(label), outcome);

    // Cada set va al lado en que se jugó: el del partido, o el del set si fue de ambas.
    for (const set of m.sets || []) {
      const side = sides[m.position === 'ambas' ? (set.pos === 'reves' ? 'reves' : 'drive') : m.position];
      if (!side) continue;
      const winner = setWinner(set);
      if (winner === 'us') side.setsWon++;
      if (winner === 'them') side.setsLost++;
      if (!set.stb) { side.gamesFor += set.us; side.gamesAgainst += set.them; }
    }
  }

  const { played, ...record } = total;
  return {
    played,
    record,
    winRate: rate(record.won, record.won + record.lost),
    byPosition: POSITIONS
      .filter(p => positions[p.id].played > 0)
      .map(p => ({ id: p.id, label: p.label, ...positions[p.id], rate: rate(positions[p.id].won, positions[p.id].won + positions[p.id].lost) })),
    bySide: ['drive', 'reves']
      .filter(id => sides[id].setsWon + sides[id].setsLost + sides[id].gamesFor + sides[id].gamesAgainst > 0)
      .map(id => ({ id, label: positionLabel(id), ...sides[id], rate: rate(sides[id].setsWon, sides[id].setsWon + sides[id].setsLost) })),
    byCategory: [...categories.entries()]
      .map(([label, row]) => ({ label, ...row }))
      .sort((a, b) => b.played - a.played),
  };
}

// ---------- Rutinas ----------

// Una rutina cuenta como hecha si se hizo al menos la mitad de sus ejercicios.
// Si la rutina ya no existe no se puede saber, y se da por hecha.
function isDone(session, routinesById) {
  const routine = routinesById[session.routine];
  return !routine || (session.skipped || 0) <= routine.items.length / 2;
}

const FIELD_OF_KIND = { calor: 'warmup', estiramiento: 'stretch' };

export function routineStats(matches, history, routinesById, { days = null, now = new Date() } = {}) {
  const inRange = matches.filter(m => inPeriod(matchDate(m), days, now));
  const out = {};

  for (const [kind, field] of Object.entries(FIELD_OF_KIND)) {
    // Sesiones del historial: incluye las rutinas sueltas y las de los partidos.
    // Las entradas viejas no guardaban el tipo: se toma de la rutina.
    const sessions = history.filter(s =>
      s && typeof s === 'object' && s.routine && // entradas incompletas: no se pueden contar
      (s.kind ?? routinesById[s.routine]?.kind) === kind &&
      inPeriod(s.date, days, now) &&
      isDone(s, routinesById));

    // Rutina más usada; si hay empate, la que se hizo más recientemente.
    const uses = new Map();
    for (const s of sessions) {
      const u = uses.get(s.routine) || { count: 0, last: 0 };
      u.count++;
      u.last = Math.max(u.last, new Date(s.date ?? NaN).getTime() || 0);
      uses.set(s.routine, u);
    }
    const [topId, topUse] = [...uses.entries()].sort((a, b) => b[1].count - a[1].count || b[1].last - a[1].last)[0] ?? [];

    out[kind] = {
      inMatches: rate(inRange.filter(m => m[field] && isDone(m[field], routinesById)).length, inRange.length),
      sessions: sessions.length,
      seconds: sessions.reduce((sum, s) => sum + (s.seconds || 0), 0),
      top: topId ? { name: routinesById[topId]?.name ?? topId, count: topUse.count } : null,
    };
  }
  return out;
}
