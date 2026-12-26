// The town behind the streets: which houses and trees stand in the distance, where no place file draws anything. Plain numbers, no drawing (that is src/far.town.build.js), so that scripts/check-town.mjs can go through them without a browser.
//   made 'map'     outline from the open map (src/data/town-osm.json, OpenStreetMap contributors, ODbL). Floors from the map where `known`, everything else about it is estimated
//   made 'filled'  no outline known: put in by the streets of city.json, so that built-up land is not empty. Wholly estimated. Stands in for real houses until somebody has their outlines, and goes by itself as soon as the map has houses there
// None of this is a record of ours: it is in no list of src/places, so neither the open dataset nor the counts ever see it (scripts/check-town.mjs looks).
import CITY from './city.json' with { type: 'json' };
import AROUND from './around.json' with { type: 'json' };
import { TOWN, SHIFT } from './town.js';
import { BUILDINGS, PLACES } from '../places/index.js';
import { around, roads, road } from '../route/roads.js';
import { covered } from '../route/ground.js';
import { terrainHeight as withHumps, without } from '../terrain.js';
import { HOUSES as SOUTH, OWN } from '../places/hampan.far.js';
import { ROWS, DOMES } from '../places/hampan.belt.js';

/** The area asked for: [e from, e to, n from, n to]. Up to where one can see from its edge (REACH) the town is only filled in. */
export const AREA = [-1300, 1650, -2100, 1400], REACH = [-1800, 1700, -2660, 2080];
/** Metres by which the streets of city.json lie off our own measured lines (best fit over 960 points of our roads, 24 December 2026; the file itself is only good to 5 m). */
const OFF = [3, 3];
/** The grounds of St Aloysius, the courts and the hill: drawn by places that come and go (src/places/parts.js) and by the rough town, both with their own outlines. */
const HILL = [-290, 132, -622, -58];
const terrainHeight = without(withHumps), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A number 0..1 that belongs to a place: the same house looks the same every time, whatever stands beside it. */
export const dice = (a, b = 0, c = 0) => { let h = Math.imul(Math.round(a * 10) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(b * 10) ^ 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(Math.round(c * 10) + 77, 0x27d4eb2f); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const open = (L) => { const o = [[L[0] * 5 + OFF[0], L[1] * 5 + OFF[1]]]; for (let i = 2; i < L.length; i += 2) o.push([o.at(-1)[0] + L[i] * 5, o.at(-1)[1] + L[i + 1] * 5]); return o; };
/** Streets of the open map: g = 0 main road, 1 street, 2 lane; half = metres from the middle to the edge, estimated. */
export const STREETS = CITY.roads.flatMap((L, g) => L.map((r) => ({ g, half: [6, 4.5, 2.8][g], p: open(r) }))).filter((r) => r.p.some(([e, n]) => e > REACH[0] - 80 && e < REACH[1] + 80 && n > REACH[2] - 80 && n < REACH[3] + 80));

// ---- the shore: the western edge of the wards. Beyond it the old port and the river
export const WATER = -16; // estimated, like the fall of the land towards it: our heights end 800 m from the first junction
const SHORE = (() => { const W = CITY.wards.map(open), a = [], n0 = -3000, st = 40; /* from the middle of the old town westwards, over gaps of less than 60 m between two wards: beyond the river the city goes on */
  for (let n = n0; n <= 2400; n += st) { const L = []; for (const w of W) { const X = []; for (let i = 0; i < w.length; i++) { const p = w[i], q = w[(i + 1) % w.length]; if ((p[1] > n) !== (q[1] > n)) X.push(p[0] + (q[0] - p[0]) * (n - p[1]) / (q[1] - p[1])); } X.sort((x, y) => x - y); for (let i = 0; i + 1 < X.length; i += 2) L.push([X[i], X[i + 1]]); } L.sort((x, y) => y[1] - x[1]); let m = -1000; for (const [x, y] of L) if (y > m - 60 && x < m) m = x; a.push(m < -1000 ? m : a.at(-1) ?? -1400); }
  return (n) => { const x = Math.max(0, Math.min(a.length - 1.001, (n - n0) / st)), i = Math.floor(x); return a[i] + (a[i + 1] - a[i]) * (x - i); }; })();
/** Metres from the shore, inland above 0. */
export const inland = (e, n) => e - SHORE(n);

// ---- the ground as it is drawn: squares of 10 m within 800 m of the first junction (src/far.js), 20 m along MG Road and round Hampankatta, 40 m everywhere else (src/far.town.build.js), 1 m along the routes
export const STEP = 40;
const box = (e, n, [a, b, c, d]) => e > a && e < b && n > c && n < d, NORTHBOX = [-1200, 240, 240, 1680], SOUTHBOX = [-1200, 240, -1560, -760];
/** Which ground lies here: 1, 10, 20 or 40 metres from corner to corner. */
export const grain = (e, n) => (covered(e, n) ? 1 : Math.abs(e) < 800 && Math.abs(n) < 800 ? 10 : box(e, n, NORTHBOX) || box(e, n, SOUTHBOX) ? 20 : STEP);
/** Height of the land out there: the terrain of all places, and west of e -1200 a slope down to the water. */
export function land(e, n) { const h = terrainHeight(e, n); if (e > -1200) return h; const s = SHORE(n), k = 1 - ss(0, Math.max(60, -1200 - s), e - s); return h + (WATER - 1.5 - h) * k; }
const known = new Map(), node = (e, n) => { const k = Math.round(e) * 8192 + Math.round(n); let h = known.get(k); if (h === undefined) known.set(k, (h = land(e, n))); return h; };
/** Height of the drawn ground, triangle by triangle, so that a house stands on what one sees. */
export function ground(e, n) { const s = grain(e, n); if (s === 1) return terrainHeight(e, n); const a = Math.floor(e / s) * s, b = Math.floor(n / s) * s, u = (e - a) / s, v = (n - b) / s; return u + v <= 1 ? node(a, b) + (node(a + s, b) - node(a, b)) * u + (node(a, b + s) - node(a, b)) * v : node(a + s, b + s) + (node(a, b + s) - node(a + s, b + s)) * (1 - u) + (node(a + s, b) - node(a + s, b + s)) * (1 - v); }

// ---- what is taken already: one byte for each square metre
export const HOUSE = 1, ROAD = 2, KEEP = 4, NEW = 8, VERGE = 16, STREET = 32, TREE = 64;
export class Taken {
  constructor([e0, e1, n0, n1] = REACH) { Object.assign(this, { e0, n0, W: e1 - e0, D: n1 - n0 }); this.a = new Uint8Array(this.W * this.D); }
  at(e, n) { const i = Math.floor(e - this.e0), j = Math.floor(n - this.n0); return i < 0 || j < 0 || i >= this.W || j >= this.D ? 0 : this.a[j * this.W + i]; }
  /** Every square metre whose middle lies in the outline. f(index) */
  each(p, f) { let lo = 1e9, hi = -1e9; for (const v of p) { lo = Math.min(lo, v[1]); hi = Math.max(hi, v[1]); } for (let j = Math.max(0, Math.floor(lo - this.n0)); j <= Math.min(this.D - 1, Math.floor(hi - this.n0)); j++) { const y = this.n0 + j + 0.5, X = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[1] > y) !== (b[1] > y)) X.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let i = Math.max(0, Math.ceil(X[k] - this.e0 - 0.5)); i <= Math.min(this.W - 1, Math.floor(X[k + 1] - this.e0 - 0.5)); i++) f(j * this.W + i); } }
  fill(p, v) { this.each(p, (i) => { this.a[i] |= v; }); }
  disc(e, n, r, v) { for (let j = Math.floor(n - r - this.n0); j <= n + r - this.n0; j++) for (let i = Math.floor(e - r - this.e0); i <= e + r - this.e0; i++) if (i >= 0 && j >= 0 && i < this.W && j < this.D && Math.hypot(i + 0.5 + this.e0 - e, j + 0.5 + this.n0 - n) <= r) this.a[j * this.W + i] |= v; }
  line(P, r, v) { for (let k = 1; k < P.length; k++) { const [a, b] = P[k - 1], [x, y] = P[k], L = Math.hypot(x - a, y - b); if (L < 0.01) continue; const u = -(y - b) / L * r, w = (x - a) / L * r; this.fill([[a + u, b + w], [x + u, y + w], [x - u, y - w], [a - u, b - w]], v); this.disc(x, y, r, v); } if (P.length) this.disc(...P[0], r, v); }
  /** Share of the outline that lies on something of `mask`. */
  share(p, mask) { let n = 0, on = 0; this.each(p, (i) => { n++; if (this.a[i] & mask) on++; }); return n ? on / n : 0; }
}
const pairs = (p, x = 0, y = 0) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i] + x, p[i + 1] + y]); return o; };
/** Everything that stands or lies there already: all that a place draws, the streets, the rough town (also outlines that were taken out of it for good), the houses round Hampankatta. */
export function* taken() {
  const T = new Taken(); yield null; for (const b of BUILDINGS) T.fill(b.p, HOUSE); yield null; for (const b of [...AROUND.buildings, ...TOWN.buildings]) T.fill(pairs(b.p, ...SHIFT), HOUSE); for (const [, , ...p] of SOUTH) T.fill(pairs(p), HOUSE); for (const [p] of OWN) T.fill(pairs(p), HOUSE); yield null;
  for (const [a, b, c, d] of [HILL]) T.fill([[a, c], [b, c], [b, d], [a, d]], KEEP); for (const o of TOWN.open) T.fill(pairs(o.p, ...SHIFT), KEEP);
  for (const R of roads) { const P = [], w = Math.max(R.left, R.right); for (let s = 0; s < R.length; s += 4) P.push(R.at(s, 0).slice(0, 2)); P.push(R.at(R.length, 0).slice(0, 2)); T.line(P, w + 3, ROAD); T.line(P, w + 13, VERGE); yield null; }
  for (const [i, r] of STREETS.entries()) { T.line(r.p, r.half + 1, STREET); if (i % 80 === 0) yield null; }
  for (const p of PLACES) { for (const a of [...(p.areas || []), ...(p.pads || [])]) T.fill(a.p, KEEP); for (const w of [...(p.walls || []), ...(p.rails || [])]) if (w.pts) T.line(w.pts, 1.5, KEEP); for (const t of p.trees || []) T.disc(t.e, t.n, 3, TREE); for (const [e, n, r] of p.clear || []) T.disc(e, n, r, VERGE);
    for (const [id, side, s0, s1, x0, x1] of p.woods || []) { const R = road(id), k = side === 'L' ? -1 : 1, w = side === 'L' ? R.left : R.right, a = [], b = []; for (let s = s0; s <= s1; s += 4) { a.push(R.at(s, k * (w + x0)).slice(0, 2)); b.unshift(R.at(s, k * (w + x1)).slice(0, 2)); } if (a.length > 1) T.fill([...a, ...b], TREE); } yield null; }
  for (const [, , , ...p] of ROWS) T.line(pairs(p), 9, TREE); for (const [e, n] of DOMES) T.disc(e, n, 4, TREE);
  return T;
}

// ---- how houses look, by what is recorded near by
const RECORDS = (() => { const L = []; for (const b of BUILDINGS) if (b.look?.wall) L.push([...middle(b.p), b.look.wall, b.look.roofc]); for (const b of TOWN.buildings) if (b.wall) L.push([b.p[0], b.p[1], b.wall, b.tile ? b.roof : null]); return L; })();
/** Wall colours of the 14 recorded houses nearest to the middle of a square of 120 m. */
const near = new Map(); function colours(e, n) { const i = Math.floor(e / 120), j = Math.floor(n / 120), k = i * 4096 + j; let c = near.get(k); if (!c) { const x = i * 120 + 60, y = j * 120 + 60; c = [...RECORDS].sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y)).slice(0, 14); near.set(k, c); } return c; }
function middle(p) { return [0, 1].map((k) => p.reduce((s, v) => s + v[k], 0) / p.length); }
export const areaOf = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const TILES = ['#9a5a40', '#a56548', '#8a4c39', '#7e4a37'], FLAT = ['#8f897d', '#a39c8e', '#777268', '#6d6862', '#b0a898'], SHEET = ['#7f8a90', '#8d4a3a', '#5f7f86', '#a7aaa6', '#6b7f6a'];
/** The old town between Bunder, the market and State Bank: narrow houses in closed rows. */
const bazaar = (e, n) => ss(-430, -560, e) * ss(-820, -900, n) * ss(-1980, -1880, n);
function look(p, l, extra) {
  const [e, n] = middle(p), A = Math.abs(areaOf(p)), q = dice(e, n, 1), C = colours(e, n), rec = C[Math.floor(dice(e, n, 2) * C.length)], tile = p.length <= 6 && A < 420 && l <= 2 && q < (l === 1 ? 0.7 : 0.45), g = p.flatMap((a, i) => { const b = p[(i + 1) % p.length], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); return Array.from({ length: m }, (_, k) => ground(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m)); }), lo = Math.min(...g), hi = Math.max(...g, ground(e, n)); // all along the wall, not only at the corners
  return { p, e, n, l, area: A, base: lo - 0.7, top: hi + l * 3.1 + 0.4, tile, wall: rec[2], roof: tile ? (rec[3] || TILES[Math.floor(dice(e, n, 3) * 4)]) : FLAT[Math.floor(dice(e, n, 3) * 5)], sheet: !tile && A < 600 && dice(e, n, 4) < 0.3 ? SHEET[Math.floor(dice(e, n, 5) * 5)] : null,
    face: bazaar(e, n) > 0.5 ? [0, 2, 5, 5][Math.floor(dice(e, n, 6) * 4)] : l > 3 ? [1, 1, 3, 0][Math.floor(dice(e, n, 6) * 4)] : l === 1 ? [0, 5, 5, 0][Math.floor(dice(e, n, 6) * 4)] : [0, 1, 2, 0, 1, 4][Math.floor(dice(e, n, 6) * 5.35)], seed: q, basis: 'estimated', ...extra };
}
/** Floors of a house the map gives none for: by class, then by size, a little by chance. Never more than five: nothing guessed may stand out as a tower. */
function floorsOf(kind, A, e, n) { const q = dice(e, n, 7); if (/^(shed|garage|garages|hut|roof|carport|kiosk|toilets|farm_auxiliary|greenhouse|service)$/.test(kind)) return 1; if (/^(apartments|hotel|dormitory)$/.test(kind)) return A < 180 ? 3 : 4 + (q > 0.6); if (/^(hospital|office|commercial|retail|college|university|school|public|civic|government)$/.test(kind)) return A > 260 ? 3 + (q > 0.6) : 2; if (/^(church|mosque|temple|hall|industrial|warehouse)$/.test(kind)) return 2; if (A < 45) return 1; if (A < 260) return q < 0.42 ? 1 : q < 0.94 ? 2 : 3; if (A < 700) return q < 0.3 ? 2 : q < 0.75 ? 3 : 4; return q < 0.4 ? 2 : q < 0.8 ? 3 : 4; }

/** Beside one of our own streets the pictures were looked at: where no place draws a house, none was seen. There a guessed one may only stand behind a house that is drawn. */
function behind(T, e, n) { const q = around(e, n)[0]; if (!q || q.gap > 34) return true; const c = q.R.at(q.s, 0), d = Math.hypot(c[0] - e, c[1] - n); for (let s = 4; s < d; s += 1) if (T.at(e + (c[0] - e) * s / d, n + (c[1] - n) * s / d) & HOUSE) return true; return false; }
/** Lays the town out: yields null often, returns { houses, trees, T, count }. outlines: what town-osm.json holds, as [{ p: [[e, n] ...], l, known, kind }], empty as long as there is none. */
export function* layout(outlines = []) {
  const T = yield* taken(), houses = [], count = { map: 0, filled: 0, covered: 0, street: 0, outside: 0, small: 0 }; yield null;
  // ---- outlines of the open map
  const cell = 32, seen = new Set(), mark = (e, n) => { const i = Math.floor(e / cell), j = Math.floor(n / cell); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) seen.add((i + x) * 4096 + j + y); }, mapped = (e, n) => seen.has(Math.floor(e / cell) * 4096 + Math.floor(n / cell));
  for (const b of [...AROUND.buildings, ...TOWN.buildings]) mark(b.p[0] + SHIFT[0], b.p[1] + SHIFT[1]);
  let k = 0; for (const o of [...outlines].sort((a, b) => Math.abs(areaOf(b.p)) - Math.abs(areaOf(a.p)))) {
    if (++k % 150 === 0) yield null; let p = o.p; const s = areaOf(p), A = Math.abs(s), [e, n] = middle(p); if (s < 0) p = [...p].reverse(); if (!(e > REACH[0] && e < REACH[1] && n > REACH[2] && n < REACH[3])) { count.outside++; continue; } mark(e, n); if (A < 14) { count.small++; continue; }
    if (T.share(p, HOUSE | NEW) > 0.12 || T.share(p, KEEP) > 0.4) { count.covered++; continue; } if (T.share(p, ROAD) > 0.03) { count.street++; continue; }
    T.fill(p, NEW); houses.push(look(p, o.l || floorsOf(o.kind || '', A, e, n), { made: 'map', known: !!o.l })); count.map++;
  }
  yield null;
  // ---- rows by the streets, where the map has none
  const nogo = HOUSE | ROAD | KEEP | NEW | STREET | TREE, main = [...STREETS].sort((a, b) => a.g - b.g);
  for (let row = 0; row < 4; row++) for (const [si, r] of main.entries()) {
    if (si % 60 === 0) yield null; let along = dice(si, row, 11) * 8;
    for (let i = 1; i < r.p.length; i++) { const [a, b] = r.p[i - 1], x = r.p[i][0] - a, y = r.p[i][1] - b, L = Math.hypot(x, y); if (L < 1) continue; const u = [x / L, y / L];
      for (const side of [-1, 1]) for (let s = along % 9; s < L;) {
        const e0 = a + u[0] * s, n0 = b + u[1] * s, q = (c) => dice(e0 * side, n0 + row * 7.3, c), old = bazaar(e0, n0), w = old > 0.5 ? 6 + 7 * q(20) : 9 + 8 * q(20) + (r.g < 2 && !row ? 4 * q(27) : 0), d = old > 0.5 ? 9 + 8 * q(21) : 8 + 7 * q(21), gap = old > 0.5 ? 0.6 + 1.8 * q(22) ** 3 : 3 + 8 * q(22) ** 2, off = r.half + (old > 0.5 ? 1.6 + 1.6 * q(23) : 3 + 5 * q(23)) + row * (old > 0.5 ? 18 : 21 + 3 * q(26)), turn = (q(24) - 0.5) * (old > 0.5 ? 0.05 : 0.2);
        const m = s + w / 2; s += w + gap; if (m > L + 4 || q(25) < (old > 0.5 ? 0.06 : [0.14, 0.3, 0.5, 0.64][row])) continue; const c = off + d / 2, nx = -u[1] * side, ny = u[0] * side, ce = a + u[0] * m + nx * c, cn = b + u[1] * m + ny * c;
        if (ce < REACH[0] + 20 || ce > REACH[1] - 20 || cn < REACH[2] + 20 || cn > REACH[3] - 20 || inland(ce, cn) < 30 || mapped(ce, cn)) continue; const cs = Math.cos(turn), sn = Math.sin(turn), f = [u[0] * cs - u[1] * sn, u[0] * sn + u[1] * cs], g = [-f[1], f[0]], box4 = (o) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i1, j1]) => [ce + f[0] * i1 * (w / 2 + o) + g[0] * j1 * (d / 2 + o), cn + f[1] * i1 * (w / 2 + o) + g[1] * j1 * (d / 2 + o)]);
        if (T.share(box4(old > 0.5 ? 0.3 : 1.2), nogo) > 0 || !behind(T, ce, cn)) continue; const p = box4(0), h = p.map((v) => ground(...v)); if (Math.max(...h) - Math.min(...h) > 3.2) continue;
        const A = w * d, z = q(28), l = old > 0.5 ? (z < 0.35 ? 1 : z < 0.85 ? 2 : 3) : r.g < 2 && !row ? (z < 0.2 ? 1 : z < 0.7 ? 2 : z < 0.93 ? 3 : 4) : z < 0.46 ? 1 : z < 0.93 ? 2 : 3; T.fill(p, NEW); houses.push(look(p, l, { made: 'filled', known: false, area: A })); count.filled++;
      }
      along += L; }
  }
  yield null;
  // ---- green: palms and garden trees between the houses, closed woods where no street and no house is near, more palms towards the water
  const trees = [], all = HOUSE | ROAD | KEEP | NEW | STREET | TREE | VERGE, far = new Set(); for (const h of houses) { const i = Math.floor(h.e / 30), j = Math.floor(h.n / 30); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) far.add((i + x) * 4096 + j + y); }
  for (const b of TOWN.buildings) { const i = Math.floor(b.p[0] / 30), j = Math.floor(b.p[1] / 30); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) far.add((i + x) * 4096 + j + y); }
  for (let n0 = REACH[2]; n0 < REACH[3]; n0 += 15) { if (n0 % 60 === 0) yield null; for (let e0 = REACH[0]; e0 < REACH[1]; e0 += 15) {
    const e = e0 + dice(e0, n0, 31) * 14, n = n0 + dice(e0, n0, 32) * 14, D = inland(e, n); if (D < 8 || covered(e, n) && T.at(e, n) & VERGE) continue; const town = far.has(Math.floor(e / 30) * 4096 + Math.floor(n / 30)), first = Math.abs(e) < 800 && Math.abs(n) < 800, steep = Math.abs(land(e + 15, n) - land(e - 15, n)) + Math.abs(land(e, n + 15) - land(e, n - 15)) > 5, q = dice(e0, n0, 33);
    if (q > (first ? 0.34 : town ? 0.62 : steep ? 0.95 : 0.75)) continue; const r = town ? 2.5 : 4; if ([[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([x, y]) => T.at(e + x, n + y) & all)) continue;
    const z = dice(e0, n0, 34), palm = town ? 0.5 : D < 500 ? 0.55 : 0.22, kind = z < palm ? 0 : !town && z > 0.62 ? 3 : z < palm + (1 - palm) * 0.6 ? 1 : 2, s = dice(e0, n0, 35); trees.push({ e, n, h: ground(e, n) - 0.4, kind, s: kind === 0 ? 11 + 7 * s : kind === 3 ? 9 + 5 * s : town ? 6 + 6 * s : 9 + 7 * s, c: 0.78 + 0.3 * dice(e0, n0, 36) }); } }
  trees.sort((a, b) => dice(a.e, a.n, 40) - dice(b.e, b.n, 40)); // any first part of the list is spread over the whole town, so fewer can be drawn
  return { houses, trees, T, count };
}
