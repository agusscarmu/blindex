// Lógica pura del partido: opciones, etapas, sets y resumen.
// No toca el almacenamiento ni el DOM; todas las transiciones devuelven
// un partido nuevo.
//
// Etapas: calentamiento → jugando → resultado → estiramiento → terminado
//
// match = {
//   id, createdAt, stage,
//   position: 'drive' | 'reves' | 'ambas',
//   category: { type: 'categoria' | 'mixto', value },
//   warmup: { routine, seconds, skipped } | null,
//   startedAt, endedAt,                      // ISO
//   sets: [ { us, them, pos?, stb? } ],      // pos solo si position es 'ambas'
//   stretch: { routine, seconds, skipped } | null,
//   draft?: sets a medio cargar, solo durante la etapa 'resultado'
// }

export const POSITIONS = [
  { id: 'drive', label: 'Drive' },
  { id: 'reves', label: 'Revés' },
  { id: 'ambas', label: 'Ambas' },
];
export const CATEGORIES = [8, 7, 6, 5, 4, 3, 2, 1];
export const MIXED_SUMS = [16, 15, 14, 13, 12, 11, 10];
export const MAX_SETS = 5;

export const OUTCOME_LABEL = {
  ganado: 'Ganado',
  perdido: 'Perdido',
  empate: 'Empatado',
  'sin-resultado': 'Sin resultado',
};

const ORDINAL = { 1: '1ra', 2: '2da', 3: '3ra', 4: '4ta', 5: '5ta', 6: '6ta', 7: '7ma', 8: '8va' };

export function positionLabel(id) {
  return POSITIONS.find(p => p.id === id)?.label ?? '';
}

export function categoryLabel(category) {
  if (!category) return '';
  return category.type === 'mixto' ? `Suma ${category.value}` : ORDINAL[category.value] ?? `${category.value}ª`;
}

// ---------- Etapas ----------

const STAGE_ROUTE = {
  calentamiento: 'partido/calor',
  jugando: 'partido/juego',
  resultado: 'partido/resultado',
  estiramiento: 'partido/estirar',
};

export function createMatch({ position, category }, now) {
  return {
    id: `m${now.getTime()}`,
    createdAt: now.toISOString(),
    stage: 'calentamiento',
    position,
    category,
    warmup: null,
    startedAt: null,
    endedAt: null,
    sets: [],
    stretch: null,
  };
}

export function startPlay(match, now, warmup = null) {
  return { ...match, stage: 'jugando', startedAt: now.toISOString(), warmup };
}

export function endPlay(match, now) {
  return { ...match, stage: 'resultado', endedAt: now.toISOString() };
}

// Cargar el resultado avanza de etapa solo la primera vez; editar un
// partido que ya pasó esa etapa no lo reabre.
export function withResult(match, sets) {
  const { draft, ...rest } = match; // el borrador ya no hace falta
  return {
    ...rest,
    sets: cleanSets(sets, match.position),
    stage: match.stage === 'resultado' ? 'estiramiento' : match.stage,
  };
}

// Resultado a medio cargar: se guarda tal cual (con huecos) para no perderlo
// si se sale de la pantalla antes de guardar.
export function withDraft(match, sets) {
  return { ...match, draft: sets };
}

export function finishMatch(match, stretch = null) {
  return { ...match, stage: 'terminado', stretch };
}

// Etapas en las que un partido está en curso.
export const ACTIVE_STAGES = Object.keys(STAGE_ROUTE);

export function stageRoute(match) {
  return STAGE_ROUTE[match.stage] ?? `partido/resumen/${match.id}`;
}

export function playSeconds(match, now = new Date()) {
  if (!match.startedAt) return 0;
  const end = match.endedAt ? new Date(match.endedAt) : now;
  return Math.max(0, Math.round((end - new Date(match.startedAt)) / 1000));
}

// ---------- Sets ----------

const isCount = v => Number.isInteger(v) && v >= 0;

// Deja solo los sets con ambos números cargados. La posición por set se
// guarda únicamente cuando el partido se jugó de ambos lados.
export function cleanSets(sets, position) {
  return (sets || [])
    .filter(s => s && isCount(s.us) && isCount(s.them))
    .map(s => {
      const set = { us: s.us, them: s.them };
      if (position === 'ambas') set.pos = s.pos === 'reves' ? 'reves' : 'drive';
      if (s.stb) set.stb = true;
      return set;
    });
}

// Índices de los sets que no se pueden guardar como están: les falta un
// número, o están vacíos con otro set cargado después. Los vacíos del final
// no cuentan (simplemente no se guardan).
export function incompleteSets(sets) {
  const filled = s => isCount(s.us) && isCount(s.them);
  const blank = s => !isCount(s.us) && !isCount(s.them);
  const lastUsed = sets.findLastIndex(s => !blank(s));
  return sets.flatMap((s, i) => (i <= lastUsed && !filled(s) ? [i] : []));
}

// Ganador de un set, o null si quedó a medias.
// Completo: 6 con dos de diferencia, o 7. El súper tie-break lo gana quien tenga más.
export function setWinner(set) {
  const { us, them } = set;
  if (us === them) return null;
  const max = Math.max(us, them), diff = Math.abs(us - them);
  const complete = set.stb || (max >= 6 && diff >= 2) || max === 7;
  if (!complete) return null;
  return us > them ? 'us' : 'them';
}

export function matchSummary(match) {
  const sets = match.sets || [];
  let setsUs = 0, setsThem = 0, gamesUs = 0, gamesThem = 0;
  for (const set of sets) {
    const winner = setWinner(set);
    if (winner === 'us') setsUs++;
    if (winner === 'them') setsThem++;
    if (!set.stb) { gamesUs += set.us; gamesThem += set.them; }
  }
  const outcome =
    sets.length === 0 ? 'sin-resultado'
    : setsUs > setsThem ? 'ganado'
    : setsThem > setsUs ? 'perdido'
    : 'empate';
  const score = sets.map(s => (s.stb ? 'STB' : `${s.us}-${s.them}`)).join(' ');
  return { setsUs, setsThem, gamesUs, gamesThem, outcome, score };
}
