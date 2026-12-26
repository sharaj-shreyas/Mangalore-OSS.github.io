// What the second gate lets one see of the church: the long side of the nave under its tiled roof, the arm that stands out to the north with its gable, and the low roof over the cars. The towers and the west front are in wall.js.
// Read from three positions (s10, s11, n8 in place.json): the front of the arm, its gable and the wall of the nave agree to about 0.5 m, heights to about 1 m. How far they reach back, and everything below the low roof, was not seen: ESTIMATED.
import { terrainHeight } from '../../terrain.js';
import { plate } from '../../route/shape.js';
import { slope } from '../../route/parts.js';
import { near } from '../mgroad.kit.js';
import { block, face } from '../milagres/kit.js';

const WALL = '#c3c9cb', TRIM = '#e3e6e6', DARK = '#4c5356', TILE = '#c4c9b2' /* takes some of the red out of the tile picture */;
/** Window with a round top, white frame and bars; y is its sill, h its whole height. */
function arched(k, x, y, w, h) {
  const shape = (r, b) => [[x - r, y - b], [x + r, y - b], ...Array.from({ length: 11 }, (_, i) => { const t = Math.PI * i / 10; return [x + Math.cos(t) * r, y + h - w / 2 + Math.sin(t) * r]; })];
  plate(k, 'plaster', shape(w / 2 + 0.18, 0.15), 0.01, 0.08, TRIM); plate(k, 'dark', shape(w / 2, 0), 0.08, 0.1, DARK); k.box('paint', x - 0.03, y, 0.1, 0.06, h - 0.05, 0.02, '#d9cdb4'); for (const q of [0.3, 0.62]) k.box('paint', x - w / 2, y + h * q, 0.1, w, 0.05, 0.02, '#d9cdb4');
}
export function churchside(k) {
  const Y = terrainHeight(-82.8, -892), up = (h) => Y + h; // heights were read against the road before the gate
  // nave, 9.2 m to the eaves, 14.2 m to the ridge
  block(k, [[-90, -934.5], [-50, -936.5], [-50, -924.2], [-74.5, -922.3], [-90, -921.6]], up(-1), up(9.2), WALL); const L = face(k, [-74.5, -922.3], [-90, -921.6]);
  slope(k, 'tile', -24.6, L, up(8.95), 0.7, up(14.2), -6.5, 0.12, TILE); slope(k, 'tile', -24.6, L, up(8.95), -13.7, up(14.2), -6.5, 0.12, TILE); k.box('conc', -24.6, up(14.2), -6.6, L + 24.6, 0.18, 0.22, '#8d4a38'); k.box('plaster', 0, up(8.6), 0, L, 0.3, 0.3, TRIM); k.box('plaster', 0, up(5.7), 0, L, 0.35, 0.22, TRIM);
  for (const x of [2.5, 6, 9.8, 13.5]) arched(k, x, up(6.7), 1.15, 2.05); for (const x of [0.6, 4.1, 7.7, 11.5, 15]) k.box('plaster', x, up(6), 0, 0.4, 2.7, 0.1, TRIM);
  // lower roof along the nave, open below
  slope(k, 'tile', 0, L, up(3.4), 4.4, up(5.65), 0.02, 0.1, TILE); k.box('dark', 0.2, up(-0.4), 0.01, L - 0.4, 3.4, 0.04, '#33383a'); for (let x = 0.3; x < L; x += 3.4) k.box('plaster', x, up(-0.6), 4, 0.35, 4, 0.35, TRIM);
  // the arm to the north: a gable of 8.6 m, and beside it a flat part with a balustrade
  block(k, [[-74.5, -936], [-60.2, -936], [-60.2, -920.6], [-74.5, -919.2]], up(-1), up(12), WALL); const M = face(k, [-60.2, -920.6], [-74.5, -919.2]);
  plate(k, 'plaster', [[0.7, up(12)], [9.7, up(12)], [5.2, up(15.4)]], -0.4, 0.14, WALL); plate(k, 'tile', [[0.6, up(12)], [9.8, up(12)], [5.2, up(15.3)]], -14.4, -0.4, TILE); for (const s of [-1, 1]) slope2(k, 5.2, up(15.5), 5.2 + s * 4.7, up(12.05));
  for (const [y, h, z] of [[6.1, 0.4, 0.35], [6.75, 0.15, 0.2], [11.8, 0.35, 0.3]]) k.box('plaster', -0.05, up(y), 0, M + 0.1, h, z, TRIM); for (const x of [0.75, 8.5, 9.5, 13.6]) { k.box('plaster', x, up(-0.6), 0, 0.6, 12.4, 0.2, TRIM); k.box('plaster', x - 0.08, up(11.3), 0, 0.76, 0.3, 0.3, TRIM); }
  k.box('plaster', 9.8, up(12.85), -0.25, M - 9.8, 0.18, 0.4, TRIM); for (let x = 9.9; x < M - 0.1; x += 0.3) k.box('plaster', x, up(12.15), -0.15, 0.13, 0.7, 0.16, TRIM); for (const x of [9.75, M - 0.45]) k.box('plaster', x, up(12.1), -0.3, 0.5, 1.05, 0.5, TRIM); near(k, M, 0, 0, -Math.PI / 2, () => { k.box('plaster', -14, up(11.8), 0, 14, 0.35, 0.3, TRIM); arched(k, -1.7, up(6.9), 0.9, 2.6); });
  arched(k, 5.1, up(7.3), 1.1, 2.7); for (const s of [-1, 1]) { k.box('dark', 5.1 + s * 1.15 - 0.28, up(7.3), 0.02, 0.56, 1.9, 0.05, DARK); k.box('plaster', 5.1 + s * 1.55 - 0.1, up(7.1), 0, 0.2, 2.3, 0.16, TRIM); } k.box('plaster', 3.3, up(9.3), 0, 1.1, 0.2, 0.2, TRIM); k.box('plaster', 5.8, up(9.3), 0, 1.1, 0.2, 0.2, TRIM); k.box('plaster', 3.3, up(7), 0, 3.6, 0.18, 0.25, TRIM); arched(k, 11.6, up(7.3), 1.1, 2.9); k.box('dark', 1.6, up(-0.4), 0.01, 6.6, 3.6, 0.04, '#33383a');
  // low flat roof over the cars, blue cloth along its edge
  const a = [-68.8, -912], b = [-82, -911.6], N = face(k, a, b); k.box('sheet', 0, up(2.78), -7, N, 0.06, 7, '#8b5f4c'); k.box('paint', 0, up(2.48), 0, N, 0.3, 0.03, '#2a5fae'); near(k, N, 0, 0, Math.PI / 2, () => k.box('paint', 0, up(2.48), 0, 7, 0.3, 0.03, '#2a5fae')); for (let i = 0; i <= 4; i++) for (const z of [-0.1, -6.4]) k.box('metal', 0.05 + (N - 0.2) * i / 4, up(-0.5), z, 0.08, 3.3, 0.08, '#6b7072');
}
/** Raised edge of the gable from its peak (x0, y0) down to (x1, y1). */
const slope2 = (k, x0, y0, x1, y1) => k.tube('plaster', [[x0, y0, 0.05], [x1, y1, 0.05]], 0.2, TRIM, 6);
