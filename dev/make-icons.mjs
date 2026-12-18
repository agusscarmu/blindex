// Genera los íconos de la app a partir de la misma figura que usa la interfaz.
// Uso: node dev/make-icons.mjs && python3 dev/rasterize-icons.py
// Escribe icons/icon.svg y dev/icon-shapes.json (para rasterizar a PNG).
import { writeFileSync } from 'node:fs';
import { computeJoints, SEG } from '../js/figure/skeleton.js';

const BG = '#d7f25a', INK = '#16181d', FAR = 'rgba(22,24,29,0.42)', PADDLE = '#2d5be3';
const pose = { lean: 14, aA: [55, 85], aB: [-55, 95], lA: [-28, -25], lB: [50, -85], lift: 4 };
const j = computeJoints(pose, 'side');

function shapes(size, fill) {
  // Encaja la figura (con paleta) en el cuadro: fill = fracción del lado que ocupa.
  const pts = Object.values(j).filter(p => p && typeof p === 'object');
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const minX = Math.min(...xs) - 10, maxX = Math.max(...xs) + 30;
  const minY = Math.min(...ys) - 6, maxY = Math.max(...ys) + SEG.head + 34;
  const k = (size * fill) / Math.max(maxX - minX, maxY - minY);
  const ox = size / 2 - ((minX + maxX) / 2) * k;
  const oy = size / 2 + ((minY + maxY) / 2) * k;
  const T = p => [ox + p.x * k, oy - p.y * k];

  const out = [];
  const BOLD = 1.35; // trazos más gruesos para que se lea en tamaño chico
  const poly = (ps, w, color) => out.push({ type: 'poly', points: ps.map(T), width: w * k * BOLD, color });
  poly([j.shoulderB, j.elbowB, j.handB], 9, FAR);
  poly([j.hipB, j.kneeB, j.ankleB, j.toeB], 9, FAR);
  poly([j.pelvis, j.top], 16, INK);
  poly([j.top, j.neckEnd], 7, INK);
  out.push({ type: 'circle', c: T(j.head), r: SEG.head * k * 1.1, color: INK });
  poly([j.hipA, j.kneeA, j.ankleA, j.toeA], 9, INK);

  // Paleta en la mano cercana, alineada con el antebrazo.
  const dx = j.handA.x - j.elbowA.x, dy = j.handA.y - j.elbowA.y;
  const len = Math.hypot(dx, dy), u = { x: dx / len, y: dy / len }, n = { x: -u.y, y: u.x };
  const at = d => ({ x: j.handA.x + u.x * d, y: j.handA.y + u.y * d });
  poly([j.handA, at(10)], 4.5, PADDLE);
  const c = at(21), ellipse = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 2 * Math.PI;
    ellipse.push(T({ x: c.x + u.x * 12 * Math.cos(a) + n.x * 9.5 * Math.sin(a), y: c.y + u.y * 12 * Math.cos(a) + n.y * 9.5 * Math.sin(a) }));
  }
  out.push({ type: 'polygon', points: ellipse, color: PADDLE });
  poly([j.shoulderA, j.elbowA, j.handA], 9, INK);
  return center(out, size);
}

// Centra el dibujo según su contorno real (incluye grosor de trazos).
function center(list, size) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const grow = (x, y, r) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
  for (const s of list) {
    if (s.type === 'circle') grow(s.c[0], s.c[1], s.r);
    else for (const [x, y] of s.points) grow(x, y, (s.width || 0) / 2);
  }
  const dx = size / 2 - (x0 + x1) / 2, dy = size / 2 - (y0 + y1) / 2;
  const mv = ([x, y]) => [x + dx, y + dy];
  return list.map(s => s.type === 'circle' ? { ...s, c: mv(s.c) } : { ...s, points: s.points.map(mv) });
}

const toSvg = (size, list) => {
  const body = list.map(s => {
    if (s.type === 'poly') return `<polyline points="${s.points.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${s.width.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (s.type === 'circle') return `<circle cx="${s.c[0].toFixed(1)}" cy="${s.c[1].toFixed(1)}" r="${s.r.toFixed(1)}" fill="${s.color}"/>`;
    return `<polygon points="${s.points.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${s.color}"/>`;
  }).join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">\n  <rect width="${size}" height="${size}" rx="${size * 0.22}" fill="${BG}"/>\n  ${body}\n</svg>\n`;
};

writeFileSync(new URL('../icons/icon.svg', import.meta.url), toSvg(512, shapes(512, 0.74)));
writeFileSync(new URL('./icon-shapes.json', import.meta.url), JSON.stringify({
  bg: BG,
  any: shapes(512, 0.74),
  maskable: shapes(512, 0.56),
}));
console.log('icon.svg y icon-shapes.json generados');
