// What the cream houses of Milagres Cross Road and Mother Theresa Road have in common: outlines moved in and out, solid blocks between two absolute heights, timber leaves, pipes, and shops that each stand on the ground before their own door.
import { rnd, pick } from '../../textures.js';
import { terrainHeight, groundHeight } from '../../terrain.js';
import { prism, steps } from '../../route/shape.js';
import { on, slope } from '../../route/parts.js';
import { ROW, board } from '../mgroad.kit.js';

export const CREAM = '#ffeac2', LIGHT = '#fff0d2', SHADE = '#e2d5b8', PIPE = '#8a6a48', TILE = '#b8d6cc' /* takes the strong red out of the tile picture: these roofs are old and brown */, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), g = (p) => groundHeight(p[0], p[1]);
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The outline moved out by d metres (in, if d is below 0). Outlines run anticlockwise. */
export const off = (p, d) => p.map((v, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], n = (s, t) => { const L = len(s, t) || 1; return [(t[1] - s[1]) / L, -(t[0] - s[0]) / L]; }, u = n(a, v), w = n(v, b), c = d / Math.max(0.35, 1 + u[0] * w[0] + u[1] * w[1]); return [v[0] + (u[0] + w[0]) * c, v[1] + (u[1] + w[1]) * c]; });
/** Moves only some sides of an outline: d[i] metres for the side from corner i to the next one, outwards; a side that is not named stays. So houses that touch still touch. */
export const inset = (p, d) => { const n = p.length, N = p.map((a, i) => { const b = p[(i + 1) % n], L = len(a, b) || 1; return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; }); return p.map((v, i) => { const h = (i + n - 1) % n, [a, b] = N[h], [c, e] = N[i], u = d[h] || 0, w = d[i] || 0, det = a * e - b * c; if (Math.abs(det) < 0.15) { const m = (u + w) / 2; return [v[0] + c * m, v[1] + e * m]; } return [v[0] + (u * e - w * b) / det, v[1] + (a * w - c * u) / det]; }); };
/** Solid block over an outline between two absolute heights. */
export const block = (k, p, y0, y1, c = CREAM, mat = 'plaster') => { k.frame(); prism(k, mat, p.map(([e, n]) => [e, -n]), y0, y1, c); };
/** Frame on a front whose y is the absolute height. */
export const face = (k, a, b) => on(k, a, b, 0);
/** Two timber leaves, whitewashed; open ones show the bars behind. */
export function leaves(k, x, y, w, h, { open = false, vent = 0, c = '#ebe6db' } = {}) {
  k.box('paint', x - 0.06, y - 0.06, -0.01, w + 0.12, h + 0.12 + vent, 0.03, '#d8cdb8'); k.box(open ? 'dark' : 'paint', x, y, 0.005, w, h, 0.025, open ? '#24231f' : '#8d8678');
  if (open) { for (let i = 0; i <= 5; i++) k.box('metal', x + (w - 0.02) * i / 5, y, 0.03, 0.02, h, 0.02, '#57524a'); for (const q of [0.33, 0.66]) k.box('metal', x, y + h * q, 0.035, w, 0.025, 0.02, '#57524a'); k.box('paint', x - 0.03, y, 0.04, 0.035, h, w * 0.46, c); if (rnd() < 0.7) k.box('paint', x + w - 0.005, y, 0.04, 0.035, h, w * 0.46, c); }
  else for (const s of [0, 1]) { const a = x + 0.012 + s * w / 2, q = w / 2 - 0.024; k.box('paint', a, y + 0.012, 0.03, q, h - 0.024, 0.025, c); k.box('paint', a + q * 0.18, y + h * 0.1, 0.054, q * 0.64, h * 0.34, 0.004, '#cbc4b6'); k.box('paint', a + q * 0.18, y + h * 0.54, 0.054, q * 0.64, h * 0.36, 0.004, '#cbc4b6'); }
  if (vent) for (let i = 0; i < 3; i++) k.box('dark', x + 0.04 + i * (w - 0.02) / 3, y + h + 0.06, 0.02, w / 3 - 0.06, vent - 0.08, 0.008, '#3a3630');
}
export const pipe = (k, x, y0, y1, z = 0.08, c = PIPE, r = 0.055) => k.tube('paint', [[x, y0, z], [x, y1, z]], r, c, 7);

/** Shops along a front, each on the ground before it. list: [from, to (metres along the front), trade, [text, second line, board, letters, letters 2] or 0, {h0, h, z, awn, lit, plain}]. top: how high the shop floor is with its board. fill: absolute height up to which the wall over the shop goes. */
export const TOP = 3.75;
export function shops(k, S, a, b, list, { fill = 0, back = 0.8, wall = CREAM } = {}) {
  const L = len(a, b), yaw = Math.atan2(b[1] - a[1], b[0] - a[0]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; list.forEach(([x0, x1, trade, t, o = {}], i) => {
    const m = [a[0] + u[0] * (x0 + x1) / 2 + u[1] * 0.4, a[1] + u[1] * (x0 + x1) / 2 - u[0] * 0.4], y = terrainHeight(...m) + 0.2, w = x1 - x0; k.frame(a[0] + u[0] * x0, y, a[1] + u[1] * x0, yaw); if (o.way) { k.box('plaster', 0, 0, -1.7, w, TOP, 0.2, '#cbbd99'); k.box('wood', w * 0.2, 0.05, -1.5, w * 0.5, 2.1, 0.05, '#6d5a48'); for (let q = 0; q < 6; q++) k.box('metal', w * 0.74, 0.8 + (q % 3) * 0.42, -1.5, 0.3, 0.32, 0.14, pick(['#8d9294', '#a5a49c', '#77797a'])); k.box('plaster', 0, 2.7, -1.7, w, TOP - 2.7, 1.72, wall); } else ROW.shops(k, S, w, 0, TOP, { list: [trade], bh: 1.05, step: o.step ?? 0.12, pier: o.pier }, { wall, trim: wall });
    if (o.stairs) { const [c, s0, s1, z] = o.stairs; steps(k, 'conc', w * s0, w * (s1 - s0), z, -0.2, 0.14, o.step ?? 0.12, c); }
    if (fill) k.box('plaster', 0, TOP - 0.01, -2.62, w, fill - y - TOP + 0.01, 2.62 - back, wall); k.box('conc', -0.02, TOP - 0.02, -back - 0.05, w + 0.04, 0.09, back + 0.12, '#a59b88');
    if (t) { const [T, T2, bg, fg, fg2] = t, z = (o.z ?? 0.2) + (i % 3) * 0.035, h0 = o.h0 ?? 2.66, h = o.h ?? 1.02, e = o.e ?? 0.06; board(S, k, e, h0, z, w - e * 2, h, T, { ...(T2 ? { word2: T2, split: 0.58 } : {}), bg, bg2: bg, fg, fg2: fg2 || fg, lit: !!o.lit }); }
    if (o.awn) { const Y = o.ay ?? 2.95; slope(k, 'sheet', -0.05, w + 0.05, Y - 0.4, 1.4, Y, 0.05, 0.03, o.awn); for (const x of [0.1, w - 0.1]) k.tube('metal', [[x, Y - 0.41, 1.36], [x, Y - 0.85, 0.05]], 0.02, '#6f6a62', 5); }
    if (o.lamp) for (const x of [w * 0.3, w * 0.75]) { k.tube('metal', [[x, 3.7, 0.2], [x, 3.95, 0.7]], 0.018, '#2c2c2c', 5); k.box('metal', x - 0.13, 3.88, 0.66, 0.26, 0.16, 0.12, '#232425', [0.6, 0, 0]); }
  });
}
