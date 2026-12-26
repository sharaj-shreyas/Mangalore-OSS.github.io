// The second gate of the church, on Mother Theresa Road opposite the shops: two pillars with an angel on each, the leaf that stands open, the small gate for people, the low wall with bars, and the guard's hut behind it.
// Read from three positions (s10, s11, n8 in place.json) that agree to about 0.5 m. Depth of the hut and everything inside it: ESTIMATED.
import * as THREE from 'three';
import { terrainHeight } from '../../terrain.js';
import { rr } from '../../textures.js';
import { plate, bush } from '../../route/shape.js';
import { near, cyl } from '../mgroad.kit.js';
import { block, face } from '../milagres/kit.js';
import { stand } from './ground.js';

const PALE = '#cbcdc9', WHITE = '#e8e8e5', BAR = '#dfe0e2';
/** Angel that kneels, wings raised, about 0.75 m; it looks along z. */
const angel = (k) => { k.box('conc', -0.22, 0, -0.2, 0.44, 0.08, 0.4, WHITE); cyl(k, 'conc', 0, 0.08, 0.02, 0.2, 0.26, WHITE, 10, 0.15); cyl(k, 'conc', 0, 0.3, 0, 0.14, 0.24, WHITE, 10, 0.09); const h = new THREE.SphereGeometry(0.085, 10, 8); h.translate(0, 0.57, 0.04); k.add('conc', h, WHITE); for (const s of [-1, 1]) { k.tube('conc', [[s * 0.1, 0.42, 0.02], [s * 0.12, 0.3, 0.14], [0, 0.36, 0.2]], 0.035, WHITE, 6); plate(k, 'conc', [[0, 0.3], [s * 0.1, 0.12], [s * 0.22, 0.2], [s * 0.27, 0.46], [s * 0.24, 0.66], [s * 0.15, 0.7], [s * 0.06, 0.56]], -0.12, -0.07, '#dededa'); } };
/** Upright bars from x0 to x1 between two heights, pointed. */
const bars = (k, x0, x1, y0, y1, gap, rails) => { const n = Math.round((x1 - x0) / gap); for (let i = 0; i <= n; i++) k.box('metal', x0 + (x1 - x0) * i / n - 0.011, y0, 0, 0.022, y1 - y0, 0.022, BAR); for (const y of rails) k.box('metal', x0, y, -0.008, x1 - x0, 0.04, 0.036, BAR); };

export function gate(k, S, P) {
  const Y = terrainHeight(-83, -896.6), up = (h) => Y + h;
  // hut: pale body, a band of windows, above it a broad band of dark grey panels
  const p = [[-87.1, -901], [-84.3, -901], [-84.3, -898.1], [-87.1, -898]]; block(k, p, up(-0.6), up(2.6), PALE); block(k, [[-87.45, -901.4], [-83.9, -901.4], [-83.9, -897.6], [-87.45, -897.3]], up(2.5), up(3.32), '#5b5f62', 'acp');
  { const L = face(k, [-83.9, -897.6], [-87.45, -897.3]); for (const f of [0.33, 0.67]) k.box('dark', L * f, up(2.51), 0, 0.02, 0.8, 0.006, '#3c4042'); }
  for (const [a, b] of [[p[2], p[3]], [p[1], p[2]]]) { const L = face(k, a, b); k.box('glass', 0.15, up(1.1), 0.01, L - 0.3, 1.3, 0.03, '#39444a'); for (let i = 0; i <= 3; i++) k.box('paint', 0.12 + (L - 0.3) * i / 3, up(1.05), 0.02, 0.06, 1.4, 0.05, '#e6e4dc'); k.box('paint', 0.12, up(1.05), 0.02, L - 0.24, 0.06, 0.06, '#e6e4dc'); }
  // low wall with bars: its body stands in place.json; coping, corner and bars here. x runs west, z looks at the road
  { const L = face(k, [-84.4, -897.2], [-87.4, -897]); k.box('plaster', 0, up(1.34), -0.18, L, 0.08, 0.36, '#dcdad3'); k.box('plaster', -0.1, up(-0.4), -0.2, 0.42, 1.86, 0.4, '#c9cbc7'); near(k, 0, 0, 0, 0, () => bars(k, 0.36, L - 0.2, up(1.42), up(2.2), 0.105, [up(1.5), up(2.02)])); k.box('plaster', L - 0.24, up(-0.3), -0.24, 0.72, 2.75, 0.5, '#d6d5d0'); }
  // small gate for people between pillar and low wall
  { const L = face(k, [-83.42, -897.2], [-84.3, -897.2]); k.box('metal', 0.04, up(0.12), 0, L - 0.08, 0.45, 0.02, BAR); bars(k, 0.06, L - 0.06, up(0.1), up(2.05), 0.1, [up(0.95), up(1.85)]); }
  for (const e of [-83.1, -78.1]) { stand(k, e, e < -80 ? -897.2 : -896.9); const y = Y - k.m.elements[13]; near(k, 0, y, 0, 0, () => { k.box('plaster', -0.31, -0.5, -0.31, 0.62, 2.72, 0.62, PALE); k.box('plaster', -0.34, 2.22, -0.34, 0.68, 0.09, 0.68, WHITE); }); near(k, 0, y + 2.31, 0, 0, () => angel(k)); }
  // the big leaf stands open, turned in from the east pillar
  { const L = face(k, [-78.45, -897.1], [-78.2, -899.5]); near(k, 0, 0, 0, 0, () => { k.box('metal', 0, up(0.1), 0, L, 0.4, 0.02, BAR); bars(k, 0.02, L - 0.02, up(0.1), up(2.1), 0.115, [up(0.52), up(1.3), up(1.9)]); }); }
  // white bollard before the small gate; shrubs along the east side of the drive
  k.frame(-83.75, Y, -896.55, 0); cyl(k, 'plaster', 0, -0.2, 0, 0.07, 0.62, '#ecebe6', 12);
  for (let i = 0; i < 7; i++) { const e = -77.2 + i * 0.75, n = -900.2 - i * 0.95; bush(P, e, terrainHeight(e, n), n, rr(0.55, 0.75), { h: rr(0.7, 1), N: 22, size: 0.34, tone: rr(0.8, 1) }); }
  // round mirror for those who drive out, on a yellow post
  k.frame(-82.62, Y, -896.95, 0); k.tube('metal', [[0, -0.2, 0], [0, 2.3, 0]], 0.035, '#b98f2a', 8); near(k, 0, 1.98, 0, Math.PI * 0.06, () => { const d = new THREE.CylinderGeometry(0.31, 0.31, 0.05, 22); d.rotateZ(Math.PI / 2); d.translate(0.07, 0, 0); k.add('paint', d, '#b5402c'); const f = new THREE.CylinderGeometry(0.27, 0.27, 0.02, 22); f.rotateZ(Math.PI / 2); f.translate(0.105, 0, 0); k.add('glass', f, '#5a6a72'); });
  // banner tied between the wall and the pole
  { const L = face(k, [-88.05, -896.85], [-89.7, -896.8]); near(k, 0, up(2.62), 0.02, 0, () => { k.box('paint', 0, -0.85, -0.01, L, 0.85, 0.012, '#e3b52f', [0, 0, -0.05]); near(k, 0, 0, 0, 0, () => S.add(k.m, 0.06, -0.8, 0.012, L - 0.12, 0.66, { art: 'word', word: 'COURSES', word2: 'ಪ್ರವೇಶ', bg: '#e3b52f', bg2: '#f1eee2', fg: '#3a2412', fg2: '#7a2a20' })); k.tube('metal', [[L, -0.1, 0], [L + 1.2, 0, 0.1]], 0.008, '#8a867c', 4); k.tube('metal', [[0, 0, 0], [-0.6, -0.1, -0.1]], 0.008, '#8a867c', 4); }); }
}
