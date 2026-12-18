// Biblioteca de ejercicios de entrada en calor para pádel.
// Estructura de la entrada en calor (RAMP): activación → movilidad dinámica
// → potenciación con gestos del juego. No hay elongación estática sostenida.
//
// anim: animación de la figura (ver js/figure/skeleton.js para las poses).
//   view: 'side' (de perfil, mira a la derecha) | 'front' (de frente)
//   period: segundos que dura un ciclo; keys: keyframes, el último repite al primero
//   thumb: índice del keyframe que se usa como miniatura
// arrow: indicación gráfica de movimiento ('lateral' | 'rotate')
// half: aviso a mitad de tiempo (cambio de sentido o de pie)
// paddle: la figura lleva paleta

export const PHASES = {
  activar: { name: 'Activación', short: 'Activar' },
  movilidad: { name: 'Movilidad', short: 'Movilidad' },
  potencia: { name: 'Potencia', short: 'Potencia' },
};

const swapLimbs = pose => ({ ...pose, aA: pose.aB, aB: pose.aA, lA: pose.lB, lB: pose.lA });
const loop = (...keys) => [...keys, keys[0]];

// ---------- Poses reutilizables ----------

const RUN_A = { lean: 8, aA: [-40, 95], aB: [40, 95], lA: [35, -75], lB: [-20, -15], lift: 1 };
const RUN_B = swapLimbs(RUN_A);

const HANDS_ON_HIPS = { aA: [-35, 75], aB: [35, -75] };
// Posición de espera: manos juntas adelante, paleta arriba.
const READY_ARMS = { aA: [-28, 140], aB: [28, -140] };

// Desplazamiento de perfil: alterna zancadas mientras avanza en x.
function travel(fromX, toX, strides, a, b) {
  const keys = [];
  for (let i = 0; i <= strides; i++) {
    const x = fromX + ((toX - fromX) * i) / strides;
    keys.push({ ...(i % 2 ? b : a), p: [x, 76] });
  }
  return keys;
}

function lateralShuffle() {
  const xs = [-24, -12, 0, 12, 24, 12, 0, -12, -24];
  return xs.map((x, i) =>
    i % 2 === 0
      ? { p: [x, 64], lA: { f: [x - 21, 0] }, lB: { f: [x + 21, 0] }, aA: [-34, 40], aB: [34, -40] }
      : { p: [x, 71], lA: { f: [x - 7, 4] }, lB: { f: [x + 7, 4] }, aA: [-28, 44], aB: [28, -44] },
  );
}

function circle(n, fn) {
  return Array.from({ length: n + 1 }, (_, i) => fn((i / n) * 2 * Math.PI));
}

// ---------- Ejercicios ----------

export const EXERCISES = [
  // ===== Activación =====
  {
    id: 'trote',
    name: 'Trote suave',
    phase: 'activar',
    cue: 'Trote liviano, alrededor de la cancha',
    steps: [
      'Trotá suave alrededor de la cancha o en el lugar.',
      'Brazos relajados, acompañando el movimiento.',
      'Subí el ritmo de a poco hacia el final.',
    ],
    anim: { view: 'side', period: 0.7, keys: [RUN_A, RUN_B, RUN_A] },
  },
  {
    id: 'skipping',
    name: 'Skipping',
    phase: 'activar',
    cue: 'Rodillas a la altura de la cadera',
    steps: [
      'Trote en el lugar subiendo las rodillas hasta la altura de la cadera.',
      'Apoyá en la punta del pie, rápido y liviano.',
      'Tronco derecho y brazos activos.',
    ],
    anim: {
      view: 'side', period: 0.56,
      keys: loop(
        { lean: 2, aA: [-45, 95], aB: [55, 95], lA: [88, -98], lB: [2, -4], lift: 3 },
        { lean: 2, aA: [55, 95], aB: [-45, 95], lA: [2, -4], lB: [88, -98], lift: 3 },
      ),
    },
  },
  {
    id: 'talones',
    name: 'Talones a la cola',
    phase: 'activar',
    cue: 'Llevá los talones hacia los glúteos',
    steps: [
      'Trote en el lugar llevando los talones hacia los glúteos.',
      'Rodillas apuntando al piso, ritmo ágil.',
      'Brazos acompañando como al correr.',
    ],
    anim: {
      view: 'side', period: 0.56,
      keys: loop(
        { lean: 5, aA: [-35, 95], aB: [35, 95], lA: [-12, -145], lB: [4, -6], lift: 2 },
        { lean: 5, aA: [35, 95], aB: [-35, 95], lA: [4, -6], lB: [-12, -145], lift: 2 },
      ),
    },
  },
  {
    id: 'lateral',
    name: 'Desplazamiento lateral',
    phase: 'activar',
    cue: 'Pasos laterales sin cruzar los pies',
    steps: [
      'Semiflexionado, desplazate de costado sin cruzar los pies.',
      'Recorré el ancho de la cancha, ida y vuelta.',
      'Peso en la punta de los pies, brazos listos.',
    ],
    arrow: 'lateral',
    anim: { view: 'front', period: 2.4, keys: lateralShuffle() },
  },
  {
    id: 'tijera',
    name: 'Saltos de tijera',
    phase: 'activar',
    cue: 'Abrí y cerrá brazos y piernas saltando',
    steps: [
      'Saltá abriendo piernas y llevando los brazos arriba.',
      'Volvé a cerrar en el siguiente salto.',
      'Aterrizá suave, en la punta de los pies.',
    ],
    anim: {
      view: 'front', period: 0.9, thumb: 2,
      keys: [
        { aA: [-8, 2], aB: [8, -2], lA: [-2, 0], lB: [2, 0], lift: 0 },
        { aA: [-95, -5], aB: [95, 5], lA: [-10, 0], lB: [10, 0], lift: 9 },
        { aA: [-160, -15], aB: [160, 15], lA: [-16, 0], lB: [16, 0], lift: 0 },
        { aA: [-95, -5], aB: [95, 5], lA: [-10, 0], lB: [10, 0], lift: 9 },
        { aA: [-8, 2], aB: [8, -2], lA: [-2, 0], lB: [2, 0], lift: 0 },
      ],
    },
  },

  // ===== Movilidad =====
  {
    id: 'brazos',
    name: 'Círculos de brazos',
    phase: 'movilidad',
    cue: 'Círculos amplios: adelante y después atrás',
    half: 'Ahora hacia atrás',
    steps: [
      'Brazos estirados, hacé círculos amplios hacia adelante.',
      'A mitad de tiempo, cambiá el sentido hacia atrás.',
      'Movimiento controlado, sin elevar los hombros.',
    ],
    anim: {
      view: 'side', period: 5, ease: 'linear', thumb: 2,
      keys: [0, 90, 180, 270, 360, 270, 180, 90, 0].map(a => ({ aA: [a, 0], aB: [a - 12, 0] })),
    },
  },
  {
    id: 'tronco',
    name: 'Rotación de tronco',
    phase: 'movilidad',
    cue: 'Girá el tronco con la cadera quieta',
    steps: [
      'Pies al ancho de hombros y brazos abiertos.',
      'Girá el tronco a un lado y al otro, la cadera mira al frente.',
      'Aumentá el rango de a poco.',
    ],
    arrow: { type: 'rotate', y: 98 },
    anim: {
      view: 'front', period: 3, thumb: 1,
      keys: [0, 55, 0, -55, 0].map(tw => ({ tw, aA: [-90, 0], aB: [90, 0], lA: [-6, 0], lB: [6, 0] })),
    },
  },
  {
    id: 'cadera',
    name: 'Círculos de cadera',
    phase: 'movilidad',
    cue: 'Manos en la cintura, círculos amplios',
    half: 'Cambiá el sentido',
    steps: [
      'Manos en la cintura y pies al ancho de hombros.',
      'Dibujá círculos amplios con la cadera.',
      'Mitad del tiempo para cada lado.',
    ],
    arrow: { type: 'rotate', y: 72 },
    anim: {
      view: 'front', period: 2.4, thumb: 1,
      keys: [
        { p: [0, 73], lean: 0 },
        { p: [11, 71], lean: -10 },
        { p: [0, 69], lean: 0 },
        { p: [-11, 71], lean: 10 },
        { p: [0, 73], lean: 0 },
      ].map(k => ({ ...k, ...HANDS_ON_HIPS, lA: { f: [-11, 0] }, lB: { f: [11, 0] } })),
    },
  },
  {
    id: 'pierna-frontal',
    name: 'Balanceo frontal de pierna',
    phase: 'movilidad',
    cue: 'Balanceá la pierna adelante y atrás',
    sides: true,
    steps: [
      'Apoyate en la reja o el blíndex con una mano.',
      'Balanceá la pierna adelante y atrás, relajada.',
      'Aumentá la amplitud en cada balanceo.',
    ],
    anim: {
      view: 'side', period: 1.5,
      keys: loop(
        { lean: -4, lA: [70, -8], lB: [0, 0], aA: [-35, 15], aB: [75, 5] },
        { lean: 8, lA: [-35, -12], lB: [0, 0], aA: [35, 15], aB: [75, 5] },
      ),
    },
  },
  {
    id: 'pierna-lateral',
    name: 'Balanceo lateral de pierna',
    phase: 'movilidad',
    cue: 'Balanceá la pierna de lado a lado',
    sides: true,
    steps: [
      'Apoyate de frente a la reja o el blíndex.',
      'Balanceá la pierna de lado, cruzando por delante del cuerpo.',
      'Cadera estable, amplitud progresiva.',
    ],
    anim: {
      view: 'front', period: 1.5, thumb: 1,
      keys: loop(
        { lean: 3, lA: [-2, 0], lB: [-24, 0], aA: [-70, 20], aB: [70, -20] },
        { lean: -6, lA: [-2, 0], lB: [42, 0], aA: [-70, 20], aB: [70, -20] },
      ),
    },
  },
  {
    id: 'estocada',
    name: 'Estocada con rotación',
    phase: 'movilidad',
    cue: 'Bajá en estocada y girá hacia la pierna de adelante',
    sides: true,
    steps: [
      'Paso largo adelante y bajá hasta que la rodilla de atrás casi toque el piso.',
      'Girá el tronco hacia la pierna de adelante, abriendo los brazos.',
      'Volvé al centro y repetí con control.',
    ],
    anim: (() => {
      const lunge = { p: [0, 50], lA: { f: [30, 0] }, lB: { f: [-32, 6] }, lean: 0 };
      return {
        view: 'side', period: 3.2, thumb: 1,
        keys: loop(
          { ...lunge, aA: [90, 0], aB: [90, 0] },
          { ...lunge, p: [0, 48], aA: [-85, 0], aB: [95, 0] },
        ),
      };
    })(),
  },
  {
    id: 'sentadilla',
    name: 'Sentadilla profunda',
    phase: 'movilidad',
    cue: 'Bajá profundo con la espalda larga',
    steps: [
      'Pies al ancho de hombros, bajá llevando la cadera atrás.',
      'Talones apoyados y espalda larga.',
      'Subí y repetí a ritmo tranquilo.',
    ],
    anim: (() => {
      const feet = { lA: { f: [3, 0] }, lB: { f: [-2, 0] } };
      return {
        view: 'side', period: 3, thumb: 1,
        keys: loop(
          { p: [0, 76], lean: 0, aA: [6, 14], aB: [-6, 14], ...feet },
          { p: [-14, 36], lean: 35, aA: [90, 0], aB: [85, 0], ...feet },
        ),
      };
    })(),
  },
  {
    id: 'munecas',
    name: 'Muñecas y tobillos',
    phase: 'movilidad',
    cue: 'Círculos de muñecas y de tobillo',
    half: 'Cambiá de pie',
    steps: [
      'Entrelazá las manos y hacé círculos con las muñecas.',
      'Al mismo tiempo, apoyá la punta de un pie y girá el tobillo.',
      'Cambiá de pie a mitad de tiempo.',
    ],
    anim: {
      view: 'side', period: 2, ease: 'linear',
      keys: circle(4, th => ({
        p: [0, 75],
        lA: { f: [12 + 3 * Math.cos(th), 4 + 3 * Math.sin(th)] },
        lB: { f: [-3, 0] },
        aA: [35 + 6 * Math.cos(th), 60 + 10 * Math.sin(th)],
        aB: [30 + 6 * Math.cos(th), 62 + 10 * Math.sin(th)],
      })),
    },
  },

  // ===== Potencia =====
  {
    id: 'split-step',
    name: 'Split step',
    phase: 'potencia',
    cue: 'Saltito y caé abierto, listo para salir',
    paddle: true,
    steps: [
      'Desde la posición de espera, hacé un saltito corto.',
      'Caé con los pies separados y las rodillas flexionadas.',
      'Imaginá que el rival golpea: salí rápido a un costado.',
    ],
    anim: (() => {
      const ready = { p: [0, 68], lA: { f: [-14, 0] }, lB: { f: [14, 0] }, ...READY_ARMS };
      return {
        view: 'front', period: 1.3,
        keys: [
          ready,
          ready,
          { p: [0, 82], lA: { f: [-9, 7] }, lB: { f: [9, 7] }, aA: [-30, 45], aB: [30, -45] },
          { p: [0, 64], lA: { f: [-17, 0] }, lB: { f: [17, 0] }, aA: [-35, 40], aB: [35, -40] },
          ready,
        ],
      };
    })(),
  },
  {
    id: 'red-fondo',
    name: 'Subir a la red y volver',
    phase: 'potencia',
    cue: 'Sprint corto a la red, volvé de espaldas',
    steps: [
      'Desde el fondo, sprint corto hasta la red.',
      'Volvé de espaldas con pasos cortos, como para cubrir un globo.',
      'Mirada siempre hacia adelante.',
    ],
    arrow: 'lateral',
    anim: (() => {
      const fwdA = { ...RUN_A, lean: 12 };
      const fwdB = { ...RUN_B, lean: 12 };
      const backA = { lean: -3, aA: [-25, 80], aB: [25, 80], lA: [20, -45], lB: [-15, -15], lift: 1 };
      const backB = swapLimbs(backA);
      return {
        view: 'side', period: 4.4, thumb: 1,
        keys: [...travel(-36, 36, 6, fwdA, fwdB), ...travel(36, -36, 6, backA, backB).slice(1)],
      };
    })(),
  },
  {
    id: 'saltos-laterales',
    name: 'Saltos laterales',
    phase: 'potencia',
    cue: 'Saltá de lado a lado con los pies juntos',
    steps: [
      'Pies juntos, saltá de un lado al otro.',
      'Aterrizá suave y rebotá enseguida.',
      'Usá los brazos para impulsarte.',
    ],
    arrow: 'lateral',
    anim: (() => {
      const land = x => ({ p: [x, 66], lA: { f: [x - 5, 0] }, lB: { f: [x + 5, 0] }, aA: [-35, 30], aB: [35, -30] });
      const air = { p: [0, 84], lA: { f: [-5, 12] }, lB: { f: [5, 12] }, aA: [-55, 20], aB: [55, -20] };
      return { view: 'front', period: 1.2, keys: [land(-14), air, land(14), air, land(-14)] };
    })(),
  },
  {
    id: 'golpes-fondo',
    name: 'Golpes en sombra: drive y revés',
    phase: 'potencia',
    cue: 'Drive y revés sin pelota, girando el tronco',
    paddle: true,
    steps: [
      'Con la paleta, hacé el gesto completo de drive sin pelota.',
      'Alterná con el revés, girando hombros y cadera.',
      'Empezá suave y aumentá la velocidad del gesto.',
    ],
    anim: (() => {
      const legs = { lA: { f: [-15, 0] }, lB: { f: [15, 0] } };
      const ready = { p: [0, 70], tw: 0, ...READY_ARMS, ...legs };
      return {
        view: 'front', period: 3.6, thumb: 1,
        keys: [
          ready,
          { p: [-3, 69], tw: 45, aA: [-100, 15], aB: [50, -60], ...legs },
          { p: [3, 69], tw: -40, aA: [130, -25], aB: [-20, 30], ...legs },
          ready,
          { p: [3, 69], tw: -45, aA: [70, 70], aB: [40, -60], ...legs },
          { p: [-3, 69], tw: 40, aA: [-125, -15], aB: [20, 10], ...legs },
          ready,
        ],
      };
    })(),
  },
  {
    id: 'golpes-aereos',
    name: 'Golpes en sombra: bandeja y remate',
    phase: 'potencia',
    cue: 'Perfilado, paleta atrás y golpe arriba',
    paddle: true,
    steps: [
      'Perfilate, llevá la paleta atrás y señalá la pelota con la otra mano.',
      'Golpeá arriba, adelante del cuerpo: alterná bandeja y remate.',
      'Terminá el gesto y volvé a la posición de espera.',
    ],
    anim: (() => {
      const feet = { lA: { f: [14, 0] }, lB: { f: [-14, 0] } };
      return {
        view: 'side', period: 2.8, thumb: 1,
        keys: loop(
          { p: [0, 72], lean: 0, aA: [30, 60], aB: [40, 40], ...feet },
          { p: [-2, 73], lean: -8, aA: [200, 105], aB: [150, 0], ...feet },
          { p: [2, 79], lean: 4, aA: [170, 5], aB: [60, 20], lA: { f: [14, 3] }, lB: { f: [-12, 3] } },
          { p: [4, 70], lean: 18, aA: [50, 10], aB: [20, 10], ...feet },
        ),
      };
    })(),
  },
];

export const EXERCISES_BY_ID = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
