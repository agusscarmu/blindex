// Rutinas: secuencias de ejercicios con su duración en segundos.
// kind: 'calor' (antes del partido) o 'estiramiento' (después).
// timing (opcional): tiempos de preparación y cambio de lado propios de la rutina.
// En los ejercicios con lados, dur es por lado.
// minutes es la duración aproximada que se muestra (incluye transiciones);
// un test verifica que coincida con el cálculo real.

// En el estiramiento hace falta más tiempo para acomodarse en cada postura.
const STRETCH_TIMING = { prepFirst: 5, prep: 5, switchSide: 4 };

export const ROUTINES = [
  {
    id: 'completa',
    kind: 'calor',
    name: 'Completa',
    description: 'La entrada en calor entera, de pies a cabeza.',
    minutes: 12,
    cover: 'golpes-aereos',
    items: [
      { ex: 'trote', dur: 60 },
      { ex: 'skipping', dur: 30 },
      { ex: 'talones', dur: 30 },
      { ex: 'lateral', dur: 30 },
      { ex: 'tijera', dur: 30 },
      { ex: 'brazos', dur: 40 },
      { ex: 'tronco', dur: 30 },
      { ex: 'cadera', dur: 30 },
      { ex: 'pierna-frontal', dur: 20 },
      { ex: 'pierna-lateral', dur: 20 },
      { ex: 'estocada', dur: 20 },
      { ex: 'sentadilla', dur: 30 },
      { ex: 'munecas', dur: 30 },
      { ex: 'split-step', dur: 30 },
      { ex: 'red-fondo', dur: 30 },
      { ex: 'saltos-laterales', dur: 20 },
      { ex: 'golpes-fondo', dur: 40 },
      { ex: 'golpes-aereos', dur: 40 },
    ],
  },
  {
    id: 'express',
    kind: 'calor',
    name: 'Express',
    description: 'Lo esencial cuando llegás justo al turno.',
    minutes: 6,
    cover: 'trote',
    items: [
      { ex: 'trote', dur: 45 },
      { ex: 'lateral', dur: 30 },
      { ex: 'tijera', dur: 30 },
      { ex: 'brazos', dur: 30 },
      { ex: 'tronco', dur: 30 },
      { ex: 'pierna-frontal', dur: 15 },
      { ex: 'estocada', dur: 15 },
      { ex: 'split-step', dur: 30 },
      { ex: 'golpes-fondo', dur: 30 },
      { ex: 'golpes-aereos', dur: 30 },
    ],
  },
  {
    id: 'estirar-completo',
    kind: 'estiramiento',
    name: 'Completo',
    description: 'De gemelos a cuello, 20 segundos por lado.',
    minutes: 10,
    cover: 'est-lateral',
    timing: STRETCH_TIMING,
    items: [
      { ex: 'est-gemelos', dur: 20 },
      { ex: 'est-isquios', dur: 20 },
      { ex: 'est-cuadriceps', dur: 20 },
      { ex: 'est-flexor-cadera', dur: 20 },
      { ex: 'est-gluteo', dur: 20 },
      { ex: 'est-aductores', dur: 20 },
      { ex: 'est-lateral', dur: 20 },
      { ex: 'est-dorsal', dur: 30 },
      { ex: 'est-pectoral', dur: 20 },
      { ex: 'est-hombro', dur: 20 },
      { ex: 'est-triceps', dur: 20 },
      { ex: 'est-antebrazo', dur: 20 },
      { ex: 'est-cuello', dur: 20 },
    ],
  },
  {
    id: 'estirar-rapido',
    kind: 'estiramiento',
    name: 'Rápido',
    description: 'Piernas, hombro y antebrazo: lo que más carga el pádel.',
    minutes: 5,
    cover: 'est-cuadriceps',
    timing: STRETCH_TIMING,
    items: [
      { ex: 'est-gemelos', dur: 20 },
      { ex: 'est-isquios', dur: 20 },
      { ex: 'est-cuadriceps', dur: 20 },
      { ex: 'est-gluteo', dur: 20 },
      { ex: 'est-hombro', dur: 20 },
      { ex: 'est-antebrazo', dur: 20 },
    ],
  },
];

export const KINDS = {
  calor: {
    name: 'Entrada en calor',
    lead: 'Activación, movilidad y gestos de juego antes de entrar a la cancha.',
    done: '¡Listo para jugar!',
  },
  estiramiento: {
    name: 'Estiramiento',
    lead: 'Sostenidos suaves para después del partido, sin rebotes y sin dolor.',
    done: '¡Estiramiento completo!',
  },
};

export const routinesOfKind = kind => ROUTINES.filter(r => r.kind === kind);

export const ROUTINES_BY_ID = Object.fromEntries(ROUTINES.map(r => [r.id, r]));
