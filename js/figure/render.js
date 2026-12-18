// Dibuja la figura en SVG a partir de las articulaciones calculadas por
// skeleton.js, y la anima con requestAnimationFrame.
// Los colores salen de variables CSS (--fig, --fig-far, --fig-paddle, ...),
// así el dibujo respeta el modo claro u oscuro.

import { computeJoints, samplePose, normalizePose, SEG } from './skeleton.js';

const NS = 'http://www.w3.org/2000/svg';
const VIEW = { w: 200, h: 214, baseX: 100, baseY: 196, scale: 0.9 };
const GROUND_Y = VIEW.baseY + 6;

const el = (name, attrs = {}) => {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
};
const pt = p => `${p.x.toFixed(2)},${(-p.y).toFixed(2)}`;
const pts = (...ps) => ps.map(pt).join(' ');

function prepare(anim) {
  return { ...anim, keys: anim.keys.map(k => normalizePose(k, anim.view)) };
}

function arrowMarker(svg, id) {
  const defs = el('defs');
  const marker = el('marker', {
    id, viewBox: '0 0 10 10', refX: 5, refY: 5,
    markerWidth: 4, markerHeight: 4, orient: 'auto-start-reverse',
  });
  marker.append(el('path', { d: 'M0,0 L10,5 L0,10 z', class: 'fig-arrow-head' }));
  defs.append(marker);
  svg.append(defs);
}

function drawArrow(svg, arrow, uid) {
  if (!arrow) return;
  const spec = typeof arrow === 'string' ? { type: arrow } : arrow;
  const id = `arrow-${uid}`;
  arrowMarker(svg, id);
  if (spec.type === 'lateral') {
    svg.append(el('path', {
      d: `M58,${GROUND_Y + 8} L142,${GROUND_Y + 8}`,
      class: 'fig-arrow', 'marker-start': `url(#${id})`, 'marker-end': `url(#${id})`,
    }));
  } else if (spec.type === 'rotate') {
    const cy = VIEW.baseY - spec.y * VIEW.scale;
    svg.append(el('path', {
      d: `M62,${cy - 2} A42,10 0 0 0 138,${cy - 2}`,
      class: 'fig-arrow', 'marker-end': `url(#${id})`,
    }));
  }
}

let uidCounter = 0;

// Crea un SVG con la figura de un ejercicio. Devuelve { svg, draw(pose) }.
export function createFigure(exercise, { arrows = true, className = '', viewBox = `0 0 ${VIEW.w} ${VIEW.h}` } = {}) {
  const uid = ++uidCounter;
  const { view } = exercise.anim;
  // anim.halo: contorno fijo en los brazos, para poses que cruzan el cuerpo.
  const forceHalo = !!exercise.anim.halo;
  const svg = el('svg', {
    viewBox,
    class: `figure ${className}`.trim(),
    role: 'img',
    'aria-label': exercise.name,
  });

  svg.append(el('line', { x1: 24, y1: GROUND_Y, x2: 176, y2: GROUND_Y, class: 'fig-ground' }));
  const shadow = el('ellipse', { cx: 100, cy: GROUND_Y, rx: 26, ry: 3, class: 'fig-shadow' });
  svg.append(shadow);
  if (arrows) drawArrow(svg, exercise.arrow, uid);

  const body = el('g', { class: 'fig-body' });
  svg.append(body);

  const limb = cls => el('polyline', { class: `fig-limb ${cls}` });
  const parts = {
    farArm: limb('fig-far'), farLeg: limb('fig-far'),
    nearArm: limb(''), nearLeg: limb(''),
    // Contorno del color del fondo: separa un brazo del torso cuando pasa por delante.
    nearHalo: limb('fig-halo'), farHalo: limb('fig-halo'),
    // De perfil el torso es un triángulo hombros-pelvis: sin rotación se ve
    // como una línea y al girar se ensancha (el pecho se abre hacia el observador).
    torso: el('polygon', { class: view === 'front' ? 'fig-torso-front' : 'fig-torso' }),
    neck: el('line', { class: 'fig-neck' }),
    head: el('circle', { r: SEG.head, class: forceHalo ? 'fig-head fig-head-halo' : 'fig-head' }),
  };
  let paddle = null;
  if (exercise.paddle) {
    paddle = el('g', { class: 'fig-paddle' });
    paddle.append(el('line', { x1: 0, y1: 0, x2: 0, y2: 10, class: 'fig-paddle-handle' }));
    paddle.append(el('ellipse', { cx: 0, cy: 21, rx: 9.5, ry: 12, class: 'fig-paddle-face' }));
  }

  let mirrored = false;
  const setTransform = () => {
    const sx = mirrored ? -VIEW.scale : VIEW.scale;
    body.setAttribute('transform', `translate(${VIEW.baseX} ${VIEW.baseY}) scale(${sx} ${VIEW.scale})`);
  };
  setTransform();

  function placePaddle(elbow, hand) {
    const dx = hand.x - elbow.x, dy = hand.y - elbow.y;
    // Ángulo en coordenadas SVG (y hacia abajo); la paleta apunta a lo largo del antebrazo.
    const angle = (Math.atan2(-dy, dx) * 180) / Math.PI - 90;
    paddle.setAttribute('transform', `translate(${hand.x.toFixed(2)} ${(-hand.y).toFixed(2)}) rotate(${angle.toFixed(2)})`);
  }

  function draw(pose) {
    const j = computeJoints(pose, view);
    const aBehind = j.depthA < 0;
    const armA = pts(j.shoulderA, j.elbowA, j.handA, ...(j.tipA ? [j.tipA] : []));
    const armB = pts(j.shoulderB, j.elbowB, j.handB, ...(j.tipB ? [j.tipB] : []));
    const legA = pts(j.hipA, j.kneeA, j.ankleA, j.toeA);
    const legB = pts(j.hipB, j.kneeB, j.ankleB, j.toeB);

    // Orden de dibujo: lo de atrás primero.
    const order = [];
    if (view === 'side') {
      parts.farArm.setAttribute('points', armB);
      parts.farLeg.setAttribute('points', legB);
      parts.nearArm.setAttribute('points', armA);
      parts.nearHalo.setAttribute('points', armA);
      parts.farHalo.setAttribute('points', armB);
      parts.nearLeg.setAttribute('points', legA);
      // Con el tronco girado hacia el observador, el brazo lejano pasa adelante.
      const farArmFront = j.depthB > 0;
      // El contorno solo hace falta con el tronco girado (pecho de frente).
      const twisting = forceHalo || Math.hypot(j.shoulderB.x - j.shoulderA.x, j.shoulderB.y - j.shoulderA.y) > 1;
      const halo = h => (twisting ? [h] : []);
      order.push(
        ...(farArmFront ? [] : [parts.farArm]), parts.farLeg, parts.torso, parts.neck, parts.head,
        ...(farArmFront ? [...halo(parts.farHalo), parts.farArm] : []), parts.nearLeg, ...halo(parts.nearHalo), parts.nearArm,
      );
    } else {
      parts.farLeg.setAttribute('points', legA);
      parts.nearLeg.setAttribute('points', legB);
      parts.farLeg.classList.remove('fig-far');
      const turned = Math.abs(j.depthA) > 0.05;
      if (forceHalo && !turned) {
        // Los dos brazos por delante del cuerpo, con contorno. anim.halo: 'B'
        // deja el brazo B arriba; cualquier otro valor, el A.
        const bOnTop = exercise.anim.halo === 'B';
        const under = bOnTop ? armA : armB, over = bOnTop ? armB : armA;
        parts.farArm.setAttribute('points', under);
        parts.farHalo.setAttribute('points', under);
        parts.farArm.classList.remove('fig-far');
        parts.nearArm.setAttribute('points', over);
        parts.nearHalo.setAttribute('points', over);
        // La cabeza va arriba de todo: los brazos que suben pasan por detrás.
        order.push(parts.farLeg, parts.nearLeg, parts.torso, parts.neck,
          parts.farHalo, parts.farArm, parts.nearHalo, parts.nearArm, parts.head);
      } else {
        const backArm = aBehind ? armA : armB;
        const frontArm = aBehind ? armB : armA;
        parts.farArm.setAttribute('points', backArm);
        parts.farArm.classList.toggle('fig-far', turned);
        parts.nearArm.setAttribute('points', frontArm);
        parts.nearHalo.setAttribute('points', frontArm);
        order.push(parts.farArm, parts.farLeg, parts.nearLeg, parts.torso, parts.neck, parts.head,
          ...(turned ? [parts.nearHalo] : []), parts.nearArm);
      }
    }

    parts.torso.setAttribute('points', view === 'front'
      ? pts(j.shoulderA, j.shoulderB, j.hipB, j.hipA)
      : pts(j.shoulderA, j.shoulderB, j.pelvis));
    parts.neck.setAttribute('x1', j.top.x); parts.neck.setAttribute('y1', -j.top.y);
    parts.neck.setAttribute('x2', j.neckEnd.x); parts.neck.setAttribute('y2', -j.neckEnd.y);
    parts.head.setAttribute('cx', j.head.x); parts.head.setAttribute('cy', -j.head.y);

    if (paddle) {
      placePaddle(j.elbowA, j.handA);
      const paddleBehind = view === 'front' && aBehind;
      paddle.classList.toggle('fig-far', paddleBehind);
      // La paleta va con el brazo A: justo después de él.
      const armIndex = order.indexOf(view === 'side' || !aBehind ? parts.nearArm : parts.farArm);
      order.splice(armIndex + 1, 0, paddle);
    }

    body.replaceChildren(...order);

    const footY = Math.min(j.ankleA.y, j.ankleB.y);
    const h = Math.max(0, footY);
    const sx = mirrored ? -1 : 1;
    shadow.setAttribute('cx', (VIEW.baseX + sx * j.pelvis.x * VIEW.scale).toFixed(2));
    shadow.setAttribute('rx', (26 - h * 0.6).toFixed(2));
    shadow.setAttribute('opacity', Math.max(0.35, 1 - h / 30).toFixed(2));
  }

  return {
    svg,
    draw,
    setMirror(value) { mirrored = !!value; setTransform(); },
  };
}

// Figura estática (miniaturas): dibuja el keyframe "thumb", con menos margen.
export function staticFigure(exercise, opts = {}) {
  const fig = createFigure(exercise, { arrows: false, viewBox: '16 26 168 182', ...opts });
  const anim = prepare(exercise.anim);
  fig.draw(anim.keys[exercise.anim.thumb ?? 0]);
  return fig.svg;
}

// Figura animada. Devuelve controles para pausar, espejar y detener.
export function animatedFigure(exercise, opts = {}) {
  const fig = createFigure(exercise, opts);
  const anim = prepare(exercise.anim);
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const speed = reduce ? 0.5 : 1;
  let t = 0, last = null, raf = 0, paused = false;

  const frame = now => {
    if (last !== null && !paused) t += ((now - last) / 1000) * speed;
    last = now;
    fig.draw(samplePose(anim, t));
    raf = requestAnimationFrame(frame);
  };
  fig.draw(samplePose(anim, 0));
  raf = requestAnimationFrame(frame);

  return {
    svg: fig.svg,
    setMirror: fig.setMirror,
    setPaused(value) { paused = !!value; },
    stop() { cancelAnimationFrame(raf); },
  };
}
