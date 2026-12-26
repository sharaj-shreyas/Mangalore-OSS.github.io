// Mother Theresa Road: what stands with the second church gate, and the east half of the south side. The gate itself is in gate.js, the church in church.js, the long house in front.js, the church wall in wall.js, the corner block in src/places/milagres/build.js.
// From Street View of June 2025 (s7 to s11 in place.json), placed by eye: ESTIMATED.
import { rr, setSeed } from '../../textures.js';
import { terrainHeight } from '../../terrain.js';
import { bush } from '../../route/shape.js';
import { near } from '../mgroad.kit.js';
import { g } from '../milagres/kit.js';
import { stand } from './ground.js';
import { churchwall, hang, blooms, marker, towers } from './wall.js';
import { gate } from './gate.js';
import { churchside } from './church.js';

/** The second gate with the guard's hut, and with it what one sees of the church through it; the east half of the wall, the drinking water and the hedge beyond the gate (s9 to s11). */
export function thhut(k, S, b, h0, P) {
  setSeed(6151); gate(k, S, P); churchside(k);
  churchwall(k, P, -120, -87.5); towers(k); for (const [e, w, h] of [[-117.6, 1.6, 0.4], [-108, 1.8, 0.4], [-100.4, 4.2, 1.3], [-95.4, 1.6, 0.4]]) hang(P, e, w, h); blooms(P, -101.5, -898.6, g([-101.5, -898.6]) + 2.7, 2.6, 26);
  stand(k, -119.9, -898.1); for (const s of [-1, 1]) { k.tube('metal', [[s * 0.1, 4.2, 0], [s * 0.25, 4.75, 0], [s * 0.6, 5.05, 0]], 0.02, '#6d7072', 5); k.box('metal', s * 0.8 - 0.2, 5, -0.06, 0.4, 0.08, 0.12, '#2b2d2f'); } // two small lamps on bent arms on one pole (s7); whether they burn was not seen
  // drinking water: a white and blue panel with two taps behind a grille
  stand(k, -88.8, -897.05); near(k, 0, 0, 0, Math.PI, () => { k.box('plaster', -0.45, -0.2, -0.16, 0.9, 2, 0.32, '#dfe2e2'); k.box('paint', -0.38, 0.9, 0.165, 0.76, 0.8, 0.01, '#22386e'); S.add(k.m, -0.34, 1.02, 0.18, 0.68, 0.5, { art: 'word', word: 'WATER', word2: 'ಕುಡಿಯುವ ನೀರು', bg: '#22386e', bg2: '#22386e', fg: '#eef2f7' }); k.box('conc', -0.45, 0.1, 0.16, 0.9, 0.12, 0.3, '#a9a59b'); for (const x of [-0.2, 0.2]) k.tube('metal', [[x, 0.78, 0.16], [x, 0.78, 0.28], [x, 0.7, 0.3]], 0.018, '#c5a24a', 6); }); marker(k, -95.2, -897, 0.95, ['#23407f', '#c9a13a']);
  // bush that has grown over a small box, and marker post
  { const c = [-115.4, -898]; stand(k, c[0], c[1]); k.box('conc', -0.45, 0, -0.35, 0.9, 1.05, 0.55, '#9d978a'); k.box('dark', -0.33, 0.45, 0.205, 0.66, 0.45, 0.01, '#2d2a26'); for (const [x, r] of [[-1.3, 0.85], [1.1, 0.8], [-0.5, 0.45], [0.4, 0.4]]) bush(P, c[0] + x, terrainHeight(...c), c[1] - 0.15, r, { h: r * 1.4, N: 34, size: 0.34, kind: 'broad', tone: 0.85 }); }
  // the wall east of the gate lies under a hedge
  for (let e = -76.6; e < -66.4; e += 0.35) { const q = -895 + rr(-0.6, 0.6); P.tuft(e, q, rr(0.2, 0.42)); } for (let e = -76.4; e < -66.5; e += 0.55) { const n = -896.9 + (e + 77) * 0.05, y = terrainHeight(e, n); bush(P, e, y + rr(0.9, 1.3), n, rr(0.75, 1), { h: rr(1.2, 1.7), N: 60, size: 0.3, kind: 'vine', tone: rr(0.9, 1.1) }); bush(P, e + 0.3, y + 0.2, n + 0.45, 0.7, { h: 1.3, N: 44, size: 0.28, kind: 'vine', tone: rr(0.8, 1) }); }
}
