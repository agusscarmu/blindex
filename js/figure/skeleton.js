// Modelo de la figura: poses, interpolación y cinemática 2D.
//
// Coordenadas del modelo: x hacia la derecha (0 = centro de la escena),
// y hacia arriba (0 = altura del tobillo apoyado en el piso).
//
// Ángulos en grados, medidos desde "colgando hacia abajo"; positivo gira
// hacia +x. Así 0 = abajo, 90 = horizontal hacia +x, 180 = arriba.
// De perfil la figura mira hacia +x. De frente, A es el lado izquierdo
// de la pantalla (el derecho del jugador) y B el derecho.
//
// Pose:
//   p: [x, h]     pelvis. h se usa solo si alguna pierna va apoyada (IK)
//   lift          con piernas libres, altura del tobillo más bajo (saltos)
//   lean          inclinación del tronco (de frente: inclinación lateral)
//   tw            rotación del tronco sobre su eje vertical. De frente, positivo
//                 lleva el lado A hacia atrás. De perfil, positivo gira el pecho
//                 hacia el observador (hacia el lado de la pierna A).
//   hd            inclinación de la cabeza respecto del tronco
//   aA, aB        brazos: [hombro, codo relativo]
//   wA, wB        (opcional) flexión de la mano respecto del antebrazo; si está,
//                 se dibuja la mano como un segmento corto
//   lA, lB        piernas: [cadera, rodilla relativa] o { f: [x, y] } apoyada

export const SEG = {
  torso: 44, neck: 6, head: 12.5,
  upperArm: 27, forearm: 25, hand: 9,
  thigh: 38, shin: 38, foot: 11,
  shoulderHalf: 12, hipHalf: 7,
};

const STANDING_H = SEG.thigh + SEG.shin;
const FRONT_KNEE = 0.3;

const DEFAULTS = {
  side: { p: [0, STANDING_H], lift: 0, lean: 0, tw: 0, hd: 0, aA: [6, 14], aB: [-6, 14], lA: [0, 0], lB: [0, 0] },
  front: { p: [0, STANDING_H], lift: 0, lean: 0, tw: 0, hd: 0, aA: [-10, 4], aB: [10, -4], lA: [-3, 0], lB: [3, 0] },
};

export function normalizePose(pose, view = 'side') {
  return { ...DEFAULTS[view === 'front' ? 'front' : 'side'], ...pose };
}

// ---------- Interpolación ----------

export function lerpPose(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    return a.map((v, i) => lerpPose(v, b[i], t));
  }
  if (isPlainObject(a) && isPlainObject(b) && !Array.isArray(a) && !Array.isArray(b)) {
    const out = {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      out[key] = lerpPose(a[key], b[key], t);
    }
    return out;
  }
  return t < 0.5 ? a : b; // estructuras distintas: cambio en el medio
}

const isPlainObject = v => v !== null && typeof v === 'object';

const EASE = {
  linear: f => f,
  sine: f => (1 - Math.cos(Math.PI * f)) / 2,
};

// Los keyframes se recorren en orden; para un ciclo que vuelve al inicio,
// el último keyframe repite al primero.
export function samplePose(anim, tSec) {
  const { keys, period } = anim;
  if (keys.length === 1) return keys[0];
  const segs = keys.length - 1;
  const u = ((((tSec % period) + period) % period) / period) * segs;
  const i = Math.min(Math.floor(u), segs - 1);
  const ease = EASE[anim.ease] || EASE.sine;
  return lerpPose(keys[i], keys[i + 1], ease(u - i));
}

// ---------- Cinemática ----------

const rad = deg => (deg * Math.PI) / 180;
const add = (p, v, len = 1) => ({ x: p.x + v.x * len, y: p.y + v.y * len });
const dirOf = deg => ({ x: Math.sin(rad(deg)), y: -Math.cos(rad(deg)) });

// IK de dos segmentos iguales. bend elige hacia qué lado (en x) va la rodilla.
export function solveLeg(hip, target, bend = 1) {
  const L1 = SEG.thigh, L2 = SEG.shin;
  const dx = target.x - hip.x, dy = target.y - hip.y;
  const d = Math.hypot(dx, dy) || 1e-6;
  const u = { x: dx / d, y: dy / d };

  if (d >= L1 + L2 - 1e-6) {
    return { knee: add(hip, u, L1), ankle: add(hip, u, L1 + L2) };
  }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let perp = { x: -u.y, y: u.x };
  if (perp.x * bend < 0 || (perp.x === 0 && bend < 0)) perp = { x: -perp.x, y: -perp.y };
  const mid = add(hip, u, a);
  return { knee: add(mid, perp, h), ankle: { x: target.x, y: target.y } };
}

const isIK = leg => leg && !Array.isArray(leg) && Array.isArray(leg.f);

// Cuánto se adelanta la mano respecto del hombro, en el plano del tronco.
const reach = ([u, e]) => SEG.upperArm * Math.sin(rad(u)) + SEG.forearm * Math.sin(rad(u + e));

export function computeJoints(pose, view = 'side') {
  const P = normalizePose(pose, view);
  const front = view === 'front';
  const tw = rad(P.tw);
  const k = Math.cos(tw), s = Math.sin(tw);
  const anyIK = isIK(P.lA) || isIK(P.lB);

  const pelvis = { x: P.p[0], y: anyIK ? P.p[1] : 0 };
  const up = { x: Math.sin(rad(P.lean)), y: Math.cos(rad(P.lean)) };
  const across = { x: up.y, y: -up.x }; // perpendicular al tronco, hacia +x
  const top = add(pelvis, up, SEG.torso);
  const neckEnd = add(top, up, SEG.neck);
  const headUp = { x: Math.sin(rad(P.lean + P.hd)), y: Math.cos(rad(P.lean + P.hd)) };
  const head = add(neckEnd, headUp, SEG.head);

  // De frente, al rotar los hombros se acercan; de perfil se separan: el
  // cercano (A) va hacia atrás y el lejano (B) hacia adelante.
  const sh = SEG.shoulderHalf * (front ? k : s);
  const shoulderA = add(top, across, -sh);
  const shoulderB = add(top, across, sh);

  // La componente horizontal de los brazos se acorta en perspectiva.
  const kx = k;
  const arm = (shoulder, [u, e], wrist) => {
    const d1 = dirOf(u), d2 = dirOf(u + e);
    const elbow = { x: shoulder.x + d1.x * kx * SEG.upperArm, y: shoulder.y + d1.y * SEG.upperArm };
    const hand = { x: elbow.x + d2.x * kx * SEG.forearm, y: elbow.y + d2.y * SEG.forearm };
    let tip;
    if (typeof wrist === 'number') {
      const d3 = dirOf(u + e + wrist);
      tip = { x: hand.x + d3.x * kx * SEG.hand, y: hand.y + d3.y * SEG.hand };
    }
    return { elbow, hand, tip };
  };
  const armA = arm(shoulderA, P.aA, P.wA);
  const armB = arm(shoulderB, P.aB, P.wB);

  const hh = front ? SEG.hipHalf : 0;
  const hipA = { x: pelvis.x - hh, y: pelvis.y };
  const hipB = { x: pelvis.x + hh, y: pelvis.y };

  const leg = (hip, spec, bend, outward) => {
    let knee, ankle, planted = false;
    if (isIK(spec)) {
      ({ knee, ankle } = solveLeg(hip, { x: spec.f[0], y: spec.f[1] }, bend));
      planted = spec.f[1] <= 1;
      if (front) {
        // De frente la rodilla avanza hacia el observador: se acorta la
        // apertura lateral para simular la perspectiva.
        const mid = { x: (hip.x + ankle.x) / 2, y: (hip.y + ankle.y) / 2 };
        knee = { x: mid.x + (knee.x - mid.x) * FRONT_KNEE, y: mid.y + (knee.y - mid.y) * FRONT_KNEE };
      }
    } else {
      const [t, kn] = spec;
      knee = add(hip, dirOf(t), SEG.thigh);
      ankle = add(knee, dirOf(t + kn), SEG.shin);
    }
    let toe;
    if (front) {
      toe = { x: ankle.x + outward * SEG.foot * 0.5, y: ankle.y };
    } else if (planted) {
      toe = { x: ankle.x + SEG.foot, y: ankle.y };
    } else {
      const v = { x: (ankle.x - knee.x) / SEG.shin, y: (ankle.y - knee.y) / SEG.shin };
      toe = add(ankle, { x: -v.y, y: v.x }, SEG.foot);
    }
    return { knee, ankle, toe };
  };
  const legA = leg(hipA, P.lA, front ? -1 : 1, -1);
  const legB = leg(hipB, P.lB, 1, 1);

  const joints = {
    view, pelvis, top, neckEnd, head,
    shoulderA, shoulderB,
    elbowA: armA.elbow, handA: armA.hand, tipA: armA.tip,
    elbowB: armB.elbow, handB: armB.hand, tipB: armB.tip,
    hipA, hipB,
    kneeA: legA.knee, ankleA: legA.ankle, toeA: legA.toe,
    kneeB: legB.knee, ankleB: legB.ankle, toeB: legB.toe,
    // Profundidad (positivo = más cerca del observador que el tronco).
    // De perfil se usa la de la mano: con el giro, el brazo lejano puede pasar adelante.
    depthA: front ? -s : SEG.shoulderHalf * k + reach(P.aA) * s,
    depthB: front ? s : -SEG.shoulderHalf * k + reach(P.aB) * s,
  };

  if (!anyIK) {
    const lowest = Math.min(joints.ankleA.y, joints.ankleB.y, joints.toeA.y, joints.toeB.y);
    const dy = P.lift - lowest;
    for (const v of Object.values(joints)) {
      if (v && typeof v === 'object') v.y += dy;
    }
  }
  return joints;
}
