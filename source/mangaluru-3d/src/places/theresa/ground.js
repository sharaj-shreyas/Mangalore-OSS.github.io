// Where things stand along Mother Theresa Road, and its footpath. Numbers and small helpers for front.js, wall.js, build.js and the corner block in src/places/milagres/build.js.
import { rr } from '../../textures.js';
import { terrainHeight } from '../../terrain.js';
import { road } from '../../route/roads.js';
import { tiles, kerb } from '../../route/shape.js';
import { ribbon } from '../../route/props.js';
import { cyl } from '../mgroad.kit.js';

export const R = () => road('hampan-theresa2');
/** Point beside e, r metres right of its middle (left is north). */
export const spot = (e, r) => { const q = R(), n = q.near(e, -890), p = q.at(n.s, r); return [p[0], p[1]]; };
/** Turn that lays a thing along the road at this spot: x runs east, z looks south. */
export const lie = (e, n) => { const q = R(); return Math.PI / 2 - q.at(q.near(e, n).s, 0)[3]; };
export const stand = (k, e, n, turn = 0, up = 0) => k.frame(e, terrainHeight(e, n) + up, n, lie(e, n) + turn);

/** Footpath from e0 to e1: dark tiles with a red band every 1.2 m behind a kerb of black and yellow blocks. inner(e): the point of the front behind it. level: across the way in to the college it lies level with the road, its kerb is bare stone. */
export function walk(k, e0, e1, inner, level) {
  const K = [], A = [], I = [], n = Math.max(2, Math.round((e1 - e0) / 3)); for (let i = 0; i <= n; i++) { const e = e0 + (e1 - e0) * i / n; K.push(spot(e, -7.22 - out(e))); A.push(spot(e, -7.34 - out(e))); I.push(inner(e)); }
  tiles(k, A, I, { lift: level ? 0.05 : 0.2, bands: 1.2, band: 1, tone: ['#57565a', '#5e5d60', '#525155', '#66646a', '#4c4c50'], red: ['#7d4a42', '#86514a', '#74443d'] }); kerb(k, K, { h: level ? 0.06 : 0.22, w: 0.24, len: 0.62, colors: level ? ['#8d8578', '#989082', '#837b6e'] : ['#33302b', '#85733f', '#3b3731', '#77693f', '#2f2c28', '#8f7c48'] });
  for (const [e, q, w, d, round] of LIDS) if (e > e0 && e < e1) { stand(k, e, q, rr(-0.03, 0.03), level ? 0.057 : 0.207); k.box('conc', -w / 2, 0, -d / 2, w, 0.02, d, '#a39c90'); if (round) cyl(k, 'conc', 0, 0.02, 0, 0.3, 0.012, '#6b655a', 18); else for (const x of [-w * 0.28, w * 0.28]) k.box('dark', x - 0.04, 0.021, -0.03, 0.08, 0.004, 0.06, '#4a463f'); }
}
/** Towards the college the kerb draws back from the road (n1). */
const out = (e) => Math.max(0, Math.min(1.45, (-174 - e) * 0.18));
/** Slabs over the drain in the footpath, one by one: [e, n, along, across, round lid in it]. Read from n1 to n8 looking down; recorded in src/data/street/theresa.json. */
export const LIDS = [[-179.6, -886.8, 1.1, 0.8], [-148.8, -884.4, 1, 1.3, true], [-136.9, -883.7, 1, 0.8], [-131.6, -883.3, 0.9, 0.7], [-119.4, -881.5, 1, 1.3], [-113.8, -881.7, 0.9, 0.6], [-107.6, -880.5, 1, 1.4], [-91.9, -880.1, 1, 1.3]];
/** The divider: plain worn concrete, pale on top, dark with dirt at the sides, a rounded nose at both ends (s2 to s10). Its line and size stand in place.json. */
export function divider(k) {
  const q = R(), m = q.median, a = m.from + m.w / 2, b = m.to - m.w / 2, side = ['#6a6055', '#5b5248', '#736859', '#4f473e'], top = ['#8f8576', '#867c6e', '#978d7e', '#7f7567'];
  ribbon(k, 'conc', q, { a, b, l: -m.w / 2, r: m.w / 2, lift: m.h - 0.02, taper: 0.05, step: 0.8, colorAt: (i) => side[(i * 7 + (i >> 2)) % 4] }); ribbon(k, 'conc', q, { a, b, l: -m.w / 2 + 0.055, r: m.w / 2 - 0.055, lift: m.h, taper: 0.01, step: 0.8, colorAt: (i) => top[(i * 5 + (i >> 1)) % 4] });
  for (const s of [a, b]) { const p = q.at(s, 0); k.frame(p[0], terrainHeight(p[0], p[1]), p[1], 0); cyl(k, 'conc', 0, -0.3, 0, m.w / 2, 0.3 + m.h - 0.02, '#655b50', 16, m.w / 2 - 0.05); cyl(k, 'conc', 0, m.h - 0.03, 0, m.w / 2 - 0.055, 0.03, '#8f8576', 16); }
}
