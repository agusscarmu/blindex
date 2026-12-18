// Rutinas: secuencias de ejercicios con su duración en segundos.
// En los ejercicios con lados, dur es por lado.
// minutes es la duración aproximada que se muestra (incluye transiciones);
// un test verifica que coincida con el cálculo real.

export const ROUTINES = [
  {
    id: 'completa',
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
];

export const ROUTINES_BY_ID = Object.fromEntries(ROUTINES.map(r => [r.id, r]));
