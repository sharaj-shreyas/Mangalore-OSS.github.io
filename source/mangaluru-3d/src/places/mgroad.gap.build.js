// What the lists of storeys in mgroad.gap.js cannot say, and the few things that stand only there. Taken in by mgroad.mall.build.js, which is fetched when somebody comes near.
import * as THREE from 'three';
import { rr, rnd, pick } from '../textures.js';
import { bush } from '../route/shape.js';
import { glaze } from '../route/parts.js';
import { ribbon } from '../route/props.js';
import { road } from '../route/roads.js';
import { groundHeight } from '../terrain.js';
import { shade, full, lvl } from './mgroad.kit.js';

const PI = Math.PI;
export const EXTRA = {
  /** Six gables of green sheet side by side over the front, dark below them. */
  mmlrgreen(k, S, L, H) { const n = 6, w = L / n; k.box('dark', 0.3, H, -8, L - 0.6, 1.5, 6.6, '#232a26'); for (let i = 0; i < n; i++) { const s = new THREE.Shape([[0, 0.3], [w / 2, 3.1], [w, 0.3]].map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: 8.6, bevelEnabled: false }); g.translate(i * w, H, -8.3); k.add('sheet', g, i % 2 ? '#2f6b3f' : '#2a6239'); k.box('metal', i * w - 0.05, H, 0.2, 0.1, 0.5, 0.1, '#4c5a50'); } void S; },
  /** Arches over the windows of the middle floor, ledges, a pale strip below the roof. */
  mmlrcream(k, S, L, H) { const n = 6, w = L / n; for (let i = 0; i < n; i++) { const g = new THREE.TorusGeometry(1.05, 0.09, 5, 14, PI); g.scale(1, 0.55, 1); g.translate((i + 0.5) * w, 4 + 0.95 + 1.42, 0.05); k.add('plaster', g, '#a9604c'); for (const x of [-1.2, 1.1]) k.box('plaster', (i + 0.5) * w + x, 4.3, 0, 0.1, 2.1, 0.09, '#a9604c'); } k.box('plaster', -0.05, H - 0.12, 0, L + 0.1, 0.2, 0.35, '#a9604c'); void S; },
  /** A storey set back on the roof and two barrel roofs over it. */
  mmlrback(k, S, L, H) { k.box('plaster', 1, H, -39, L - 2, 4, 36, '#aeb6bb'); for (let x = 2; x < L - 3; x += 3) k.box('glass', x, H + 1, -2.98, 2, 2, 0.05, '#36424c'); for (const i of [0, 1]) { const w = (L - 2) / 2, g = new THREE.CylinderGeometry(w / 2, w / 2, 37, 28, 1, false, PI / 2, PI); g.rotateX(PI / 2); g.scale(1, 0.62, 1); if (!g.boundingBox) g.computeBoundingBox(); if (g.boundingBox.max.y < 0.1) g.rotateZ(PI); g.translate(1 + w * (i + 0.5), H + 4, -21); k.add('sheet', g, i ? '#3d4347' : '#42484c'); } void S; },
  /** Blue glass at the north end, a grey curved-looking field with square windows beside it, then white bands before dark glass; a pale slab as a roof. No name. */
  mmoffice(k, S, L, H) {
    const a = 7.5, b = 19.4; k.box('plaster', -1.6, H + 0.3, -18, L + 2.6, 0.45, 20, '#b9beb9'); glaze(k, 0.2, 0.5, a - 0.3, H - 0.8, 5, 9, { glass: '#27568f', frame: '#86a3ba', z: 0.06 });
    k.box('plaster', a, 4.4, 0, b - a, H - 4.6, 1.1, '#a9b4bd'); for (let f = 0; f < 4; f++) { const y = 4.6 + f * 4.1; for (let i = 0; i < 4; i++) k.box('glass', a + 0.9 + i * 2.75, y + 1.1, 1.08, f === 2 ? 1.5 : 2.5, f === 2 ? 1.5 : 1.7, 0.05, '#1f3044'); k.box('metal', a, y, 1.08, b - a, 0.05, 0.03, '#8c98a2'); } S.add(k.m, a + 2, 4.6 + 4.1 + 0.15, 1.14, 7.5, 0.7, { word: 'ಕಛೇರಿ  OFFICE', art: 'word', bg: '#a9b4bd', fg: '#e9edf0', unlit: true });
    for (let f = 0; f < 4; f++) { const y = 4.6 + f * 4.1; k.box('plaster', b, y - 0.15, 0, L - b, 1.5, 1.7, '#e6eaec'); k.box('glass', b + 0.1, y + 1.35, 0, L - b - 0.2, 2.5, 0.12, f % 2 ? '#1f3650' : '#24405e'); for (let x = b + 1.6; x < L - 0.2; x += 1.7) k.box('metal', x, y + 1.35, 0.1, 0.06, 2.5, 0.06, '#7e93a3'); }
    k.box('glass', b, 0.4, 0, L - b, 3.7, 0.06, '#1c2a36'); for (let x = b; x <= L; x += 4.7) k.box('plaster', Math.min(L - 0.5, x), 0, 0, 0.5, H, 0.5, '#cdd4d8');
  },
};
export const MKIND = {
  /** Earth and plants on the divider of pvs-lalbagh-2: bare earth, grass, bushes up to a man's height, further apart than on the streets to the north. */
  gapplants(k, S, o, P) { const R = road('pvs-lalbagh-2'), m = k.m; ribbon(k, 'conc', R, { a: 0.05, b: R.length - 0.05, l: -0.6, r: 0.6, lift: 0.292, taper: 0.03, step: 0.6, colorAt: (i) => (rnd() < 0.6 ? (i % 2 ? '#4a443c' : '#a3854a') : pick(['#857c6e', '#7b7265', '#6f675b'])) }); ribbon(k, 'conc', R, { a: 0.3, b: R.length - 0.05, l: -0.45, r: 0.45, lift: 0.325, color: '#a27f63', step: 1.4, wob: 0.03 }); k.m = m;
    for (let s = 0.8; s < R.length - 0.8; s += rr(0.5, 1.1)) { const [e, n] = R.at(s, rr(-0.35, 0.35)), y = groundHeight(e, n) + 0.3, q = rnd(); if (q < 0.16) bush(P, e, y, n, rr(0.4, 0.65), { h: rr(0.9, 1.7), kind: rnd() < 0.5 ? 'broad' : 'fine', N: full ? 30 : 14, size: 0.36, tone: rr(0.8, 1.05) }); else if (q < 0.3) bush(P, e, y, n, rr(0.28, 0.45), { h: rr(0.4, 0.8), kind: 'fine', N: 12, size: 0.34, tone: rr(0.75, 1) }); else if (q < 0.75) P.tuft(e, n, rr(0.25, 0.45)); } void S; void o; },
  /** Tea stall under blue plastic sheets tied to the trees. */
  tarpstall(k, S) { for (const [x, z] of [[-3.4, -1.4], [3.4, -1.4], [-3.4, 1.8], [3.4, 1.8]]) k.tube('wood', [[x, -0.1, z], [x, 2.6, z]], 0.04, '#6b543e', 5); for (const i of [0, 1]) { const g = new THREE.PlaneGeometry(4.1, 4, 6, 4); g.rotateX(-PI / 2 + 0.14); const p = g.attributes.position; for (let q = 0; q < p.count; q++) p.setY(q, p.getY(q) + 0.22 * Math.sin(p.getX(q) * 1.6 + i * 2) * Math.cos(p.getZ(q) * 1.1)); g.computeVertexNormals(); g.translate(i * 3.7 - 1.85, 2.72 + i * 0.12, 0.1); k.add('sheet', g, i ? '#2a5fae' : '#2f6fc0'); }
    k.box('wood', -2.6, 0.75, 0, 2.4, 0.06, 0.8, '#7a6148'); k.box('sheet', -2.6, 0, 0.74, 2.4, 0.75, 0.04, '#7f8a8c'); k.box('metal', 0.2, 0, -0.5, 1.6, 0.95, 0.8, '#a9adab'); for (let i = 0; i < 7; i++) k.box('paint', -2.4 + i * 0.32, 0.81, rr(0.1, 0.5), 0.16, rr(0.14, 0.3), 0.16, pick(['#c9a23a', '#b8322c', '#e4e2da', '#2f7a52'])); for (const x of [1.9, 2.6, -3.2]) k.box('paint', x, 0, 0.9, 0.36, 0.45, 0.36, pick(['#2f7a52', '#b8322c'])); void S; },
  /** Iron gate of dark bars, both leaves shut, posts with yellow caps. */
  gapgate(k, S, { w }) { for (const x of [-w / 2 - 0.22, w / 2 - 0.22]) { k.box('plaster', x, -0.4, -0.22, 0.44, 2.5, 0.44, '#cdb05a'); k.box('plaster', x - 0.06, 2.1, -0.28, 0.56, 0.12, 0.56, shade('#cdb05a', 0.85)); } for (const y of [0.2, 1.1, 1.85]) k.box('metal', -w / 2 + 0.24, y, -0.02, w - 0.5, 0.05, 0.05, '#2a2c2e'); for (let x = -w / 2 + 0.3; x < w / 2 - 0.2; x += 0.15) k.box('metal', x, 0.15, -0.01, 0.025, 1.8, 0.025, '#2a2c2e'); void S; },
};
