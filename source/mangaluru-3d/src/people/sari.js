// The sari as it is worn now in Mangaluru: close round the hips, six or seven pleats tucked in at the navel that fall straight and open like a fan,
// then round the back, out over the right hip, across the front, over the left shoulder and down the back. Fitted blouse with an open neck.
// Looked at on 22 Dec 2026 for shape and colours only, no picture was saved: photos of the Saree Run on 8 March 2026, which started at City Centre, and of new georgette, organza and crepe saris; links in SOURCES.js.
import { curve } from '../vehicle/hull.js';
import { add, unit, lerp, clamp, ss, mixc } from './mesh.js';
import { CELL } from './atlas.js';
import { NU, NV, N, AT, WAYS, carry, carryScarf, Cloth, shapeOf, pins } from './cloth.js';
import { DRAPES, BUILDS } from './drapes.js';
import { kurtaForm, loosely } from './kurta.js';
import { B, solve } from './pose.js';
const PI = Math.PI, TAU = PI * 2;
/** Height of cloth over a row of folded pleats, x in pleats: a slow rise and a sharp fold back. Returns [height 0..1, shade]. */
const tooth = (x) => { const f = x - Math.floor(x), h = f < 0.78 ? (f / 0.78) ** 0.8 : 1 - ss(0.78, 1, f); return [h, 1 - 0.42 * (1 - h) ** 2.2]; };

/** Half width, front and back of the wrapped cloth at every height. */
export const form = (g) => [1, 2, 3].map((q) => curve([[0.03, 0.182, -0.158, 0.142], [0.12, 0.17, -0.146, 0.128], [0.28, 0.158, -0.13, 0.114], [0.47, 0.156 + 0.01 * g, -0.122 - 0.01 * g, 0.108], [0.68, 0.17 + 0.022 * g, -0.12 - 0.022 * g, 0.12 + 0.012 * g], [0.86, 0.184 + 0.034 * g, -0.117 - 0.05 * g, 0.139 + 0.02 * g], [0.93, 0.173 + 0.036 * g, -0.113 - 0.06 * g, 0.128 + 0.02 * g], [0.985, 0.155 + 0.036 * g, -0.108 - 0.064 * g, 0.108 + 0.014 * g]].map((r) => [r[0], r[q]])));

/** How far a point of the body lies under the free end, 0..1, away from the cloth's own edges: such points are drawn in a little, so that the coarser levels cannot show the blouse through the cloth. */
export function covered(rec, s, near, far) {
  if (rec.drape?.kind !== 'pallu') return (p) => p; const P = settled(rec.drape.way, rec.build, s), e = far ? 3 : 2, deep = (near ? 0.014 : far ? 0.05 : 0.026) * s, reach = 0.075 * s;
  return (p) => { let m = reach * reach, at = -1; for (let i = 0; i < N; i++) { const x = P[i * 3] - p[0], y = P[i * 3 + 1] - p[1], z = P[i * 3 + 2] - p[2], d = x * x + y * y + z * z; if (d < m) { m = d; at = i; } } if (at < 0) return p; const u = at % (NU + 1), v = Math.floor(at / (NU + 1)), l = Math.hypot(p[0], p[2]) || 1, R = Math.hypot(P[at * 3], P[at * 3 + 2]), k = clamp(l - R + deep, 0, 0.09 * s) * clamp(Math.min(u - 0.5, NU - u - 0.5, NV - v) / e); if (k <= 0 || R < l - 0.07 * s) return p; return [p[0] * (1 - k / l), p[1], p[2] * (1 - k / l)]; };
}

/** The part tucked in at the waist: hips, pleats, hem. */
export function sariSkirt(b, rec, { S, W, near, far, fatness, seated }) {
  const hold = seated ? W.skirt : loosely(W, S([0, 1, 0])[1], 0.35);
  const g = Math.max(0, fatness), k = rec.bottom, c = k.color, end = k.ombre || c, nu = near ? 92 : far ? 8 : 26, nv = near ? 20 : far ? 3 : 8, share = far ? 0.4 : 0.46, N = 6, a0 = -0.05, sd = rec.seed % 7;
  const C = form(g), under = covered(rec, S([0, 1, 0])[1], near, far);
  b.on(CELL['saree' + (k.pat === 'plain' ? '' : k.pat)]);
  b.grid(nu, nv, (i, j) => { const t = (j / nv) ** 1.05, y0 = lerp(0.985, 0.026, t), hw = lerp(0.24, 0.66, ss(0, 1, t) * 0.5 + t * 0.5), q = i / nu, lo = 0.5 - share / 2, hi = 0.5 + share / 2; let a, ph = 2;
    if (q >= lo && q <= hi) { ph = ((q - lo) / share) * 2 - 1; a = a0 + ph * hw; } else if (q < lo) a = lerp(-PI, a0 - hw, q / lo); else a = lerp(a0 + hw, PI, (q - hi) / (1 - hi));
    const aH = q >= lo && q <= hi ? a0 + ph * 0.66 : q < lo ? lerp(-PI, a0 - 0.66, q / lo) : lerp(a0 + 0.66, PI, (q - hi) / (1 - hi)), sn = Math.sin(a), cs = Math.cos(a); let h = 0, sh = 1;
    if (Math.abs(ph) <= 1 && !far) { const [d, s] = tooth((ph * 0.5 + 0.5) * N), env = ss(1.02, 0.86, Math.abs(ph)); h = (near ? 1 : 0.7) * lerp(0.005, 0.021, ss(0, 0.9, t)) * d * env + 0.004 * env; sh = lerp(1, s, env * ss(0, 0.12, t)); }
    else if (near) { const pull = a > 0 ? Math.sin(a * 5.5 + y0 * 17 + sd) : Math.sin(a * 4.5 - y0 * 11 + sd), low = Math.sin(aH * 9 + sd) + 0.6 * Math.sin(aH * 15 + 2 * sd); h = 0.0028 * pull * ss(0.5, 0.8, y0) * ss(1, 0.9, y0) + 0.0055 * low * ss(0.62, 0.1, y0); sh = 1 + 0.06 * low * ss(0.62, 0.15, y0) + 0.05 * pull * ss(0.5, 0.75, y0); } // drawn tight across the hip, loose lower down
    const w = C[0](y0) + h, z = cs > 0 ? C[1](y0) - h : C[2](y0) + h, y = y0 + (t > 0.97 ? 0.006 * Math.sin(aH * 11 + sd) - (cs > 0 ? 0.004 : 0) : 0); b.ink(t > 0.45 && end !== c ? mixc(c, end, ss(0.45, 0.95, t)) : c, k.color2);
    return [under(S([Math.sign(sn) * Math.abs(sn) ** 0.92 * w, y, Math.abs(cs) ** 0.92 * z])), aH / TAU + 0.5, 1 - t, hold(S([Math.sign(sn) * Math.abs(sn) ** 0.92 * w, y, Math.abs(cs) ** 0.92 * z])), sh]; }, { close: true });
}

/** A close blouse: open neck, bare waist below it. */
export function blouse(b, rec, { S, W, outline, near, far, G, skin }) {
  const k = rec.top, o1 = outline(0.0035), o2 = outline(-0.003), nv = near ? 16 : far ? 3 : 7, front = k.neck === 'boat' ? 0.95 : k.neck === 'vee' ? 2.75 : 2.15, back = k.back || 1.6, topAt = (a) => { const f = Math.abs(a), r = PI - f; return 8.72 - front * Math.exp(-((f / (k.neck === 'vee' ? 0.62 : 0.9)) ** (k.neck === 'vee' ? 1.25 : 2.4))) - back * Math.exp(-((r / 0.85) ** 2.4)); }, cu = (i) => (i / G.u) * TAU - PI, under = covered(rec, S([0, 1, 0])[1], near, far);
  b.ink(skin, skin, 'skin').on(CELL.skin); b.grid(G.u, near ? 16 : far ? 2 : 6, (i, j) => { const p = o2(cu(i), lerp(2.1, 9, j / (near ? 16 : far ? 2 : 6))); return [under(S(p)), i / G.u, j / 16, W.trunk(S(p))]; }, { close: true });
  b.ink(k.color, k.color2, 'cloth').on(CELL[k.pat === 'print' ? 'work' : 'blank']); b.grid(G.u, nv, (i, j) => { const a = cu(i), q = j / nv, p = o1(a, lerp(3.75, topAt(a), q)), n = unit([p[0] / 0.17, 0, p[2] / 0.115]), e = add(p, n, near ? 0.0012 * Math.sin(a * 6 + q * 9) - 0.0025 * ss(0.94, 1, q) : 0); return [under(S(e)), i / G.u, q, W.trunk(S(e)), q > 0.93 || q < 0.05 ? 0.82 : 1]; }, { close: true });
}

const read = {}, shapeAt = (way, k) => (read[way + k] ||= (() => { const b = atob(DRAPES[way][k]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Int16Array(a.buffer); })());
/** The settled cloth for this build and size, three numbers a point, on the resting skeleton. */
export function settled(way, build, s, seated = false) { const x = clamp((build - BUILDS[0]) / (BUILDS[1] - BUILDS[0]) , 0, 1) + clamp((build - BUILDS[1]) / (BUILDS[2] - BUILDS[1]), 0, 1), k = Math.min(BUILDS.length - 2, Math.floor(x)), f = x - k, A = shapeAt(way, k), B = shapeAt(way, k + 1), P = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) P[i] = (A[i] * (1 - f) + B[i] * f) * 1e-4 * s;
  // Gather the two loose ends over the front of the kurta. The baked
  // rest shape has them spread across the arm swing on both sides.
  if (!seated && way === 'vee') for (let j = 0; j <= NV; j++) {
    const row = Math.min(j, NV - j);
    if (row >= 14) continue;
    const k = ss(14, 9, row), g = j < 14 ? -1 : 1;
    for (let i = 0; i <= NU; i++) {
      const a = 3 * AT(i, j), u = i / NU;
      P[a] = lerp(P[a], g * (.064 + .093 * u) * s, k);
      P[a + 2] = lerp(P[a + 2], -(.148 + .05 * Math.max(0, build) + .008 * Math.cos(u * 15)) * s, k);
    }
  }
  return P;
}
/** The free end: out of the wrap at the right hip, across the front, over the left shoulder and arm, down the back. Shapes come from the cloth in cloth.js. */
export function pallu(b, rec, { J, W, near, far, seated, held }) {
  const d = rec.drape, k = rec.bottom, s = J.s, P = settled(d.way, rec.build, s, seated), du = near ? 1 : far ? NU / 6 : 2, dv = near ? 1 : far ? 4.4 : 2, out = near ? 0 : (far ? 0.016 : 0.006) * s, nu = Math.round(NU / du), nv = Math.round(NV / dv), from = b.n, sc = WAYS[d.way].scarf, by = sc ? carryScarf : carry; b.on(CELL['pallu' + (d.pat === 'plain' || !d.pat ? '' : d.pat)]);
  b.grid(nu, nv, (i, j) => { const q = AT(Math.round(i * du), Math.round(j * dv)) * 3, l = Math.hypot(P[q], P[q + 2]) || 1, f = 1 + out / l, p = [P[q] * f, P[q + 1], P[q + 2] * f], t = j / nv; b.ink(k.ombre && t > 0.5 ? mixc(d.color, k.ombre, ss(0.5, 1, t)) : d.color, d.color2, 'cloth'); return [p, 0.012 + 0.976 * (i / nu), sc ? 1 - Math.abs(2 * t - 1) : 1 - t, by(p, s, W, J)]; }, { flip: false });
  if (near) return [from, b.n]; if (!held && (!seated || sc)) return null; const map = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) map.push(AT(Math.round(i * du), Math.round(j * dv))); return b.n - from === map.length ? [from, b.n, map] : null; // a sari over a lap is worked out as cloth on the coarser figures too
}
/** People further away have no running cloth. Whoever stands there with the arms before or behind the body gets the cloth laid for that posture once, and it moves with the chest from then on. q: the figure made with { held: true }, o: the posture. */
export function lay(q, rec, outline, W, o) {
  if (!q.cloth) return q; const [from, , map] = q.cloth, M = solve(q.J, o).m, D = new Drape(rec, q.J, outline, W, false).settle(M, 40), c = B.chest * 12, s = q.J.s, n = map ? map.length : N, off = map ? (n < 150 ? 0.012 : 0.004) * s : 0;
  for (let i = 0; i < n; i++) { const k = (map ? map[i] : i) * 3, a = (from + i) * 3, nx = D.nor[k], ny = D.nor[k + 1], nz = D.nor[k + 2], x = D.pos[k] + nx * off - M[c + 3], y = D.pos[k + 1] + ny * off - M[c + 7], z = D.pos[k + 2] + nz * off - M[c + 11]; for (let d = 0; d < 3; d++) { q.pos[a + d] = M[c + d] * x + M[c + 4 + d] * y + M[c + 8 + d] * z; q.nor[a + d] = M[c + d] * nx + M[c + 4 + d] * ny + M[c + 8 + d] * nz; } for (let d = 0; d < 4; d++) { q.joints[(from + i) * 4 + d] = d ? 0 : B.chest; q.weights[(from + i) * 4 + d] = d ? 0 : 1; } }
  q.cloth = null; return q;
}
/** Does somebody stand like that: a hand close before or behind the body? */
export const across = (o, s) => (o.hands || []).some((h) => h && Math.abs(h[0] - o.hip[0]) < 0.17 * s && Math.abs(h[2]) > 0.15 * s && h[1] < 1.25 * s);
/** The same cloth, running. It starts from the settled shape moved along with the bones, so nothing jumps when it takes over. */
export class Drape {
  constructor(rec, J, outline, W, seated) { const g = Math.max(0, rec.build), s = J.s, way = rec.drape.way, sc = WAYS[way].scarf, F = sc ? kurtaForm(outline, rec).form : form(g), P = settled(way, rec.build, s, seated), sh = shapeOf(outline, F, J, rec.build, sc ? 0 : undefined, seated), by = sc ? carryScarf : carry; this.w = []; for (let i = 0; i < N; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; let l = by(p, s, W, J).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, e) => a + e[1], 0); this.w.push(l.map(([b, k]) => [b * 12, k / t])); } this.rest = P; this.c = new Cloth(sh, pins(way, sh, F, W, s), s, P, way, rec.bottom.sheer || sc ? 0.6 : 1); this.pos = new Float32Array(N * 3); this.nor = new Float32Array(N * 3); }
  /** Put the cloth where the bones carry it. */
  place(M) { const { c, w, rest } = this, p = c.p; for (let i = 0; i < N; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2]; let a = 0, b = 0, d = 0; for (const [k, v] of w[i]) { a += v * (M[k] * x + M[k + 1] * y + M[k + 2] * z + M[k + 3]); b += v * (M[k + 4] * x + M[k + 5] * y + M[k + 6] * z + M[k + 7]); d += v * (M[k + 8] * x + M[k + 9] * y + M[k + 10] * z + M[k + 11]); } p[i * 3] = a; p[i * 3 + 1] = b; p[i * 3 + 2] = d; } c.q.set(p); c.body(M, 1 / 60, true); return this; }
  /** Hold still and let it fall into place: for people who sit, stand or ride without moving. */
  settle(M, frames = 40) { const A = new Float32Array(M.length), up = Math.round(frames * 0.6); for (let i = 0; i < A.length; i += 12) A[i] = A[i + 5] = A[i + 10] = 1; const at = A.map((v) => v); this.place(at); /* from the resting stance into the posture, so that an arm or a knee pushes the cloth aside instead of starting on its far side */ for (let i = 0; i < up; i++) { const k = ss(0, 1, (i + 1) / up); for (let q = 0; q < at.length; q++) at[q] = lerp(A[q], M[q], k); this.c.body(at, 1 / 60); this.c.step(1 / 60, { n: 5, damp: 0.96 }); } this.c.body(M, 1 / 60); for (let i = 0; i < frames; i++) this.c.step(1 / 60, { n: 5, damp: i < frames - 8 ? 0.97 : 0.9 }); return this.out(); }
  /** Write the cloth into the points of a figure: q.cloth = [first, end, which cloth point each one is (left out: all in order)]. */
  into([from, , map], P, N3) { if (!map) { P.set(this.pos, from * 3); N3.set(this.nor, from * 3); return; } map.forEach((k, i) => { for (let d = 0; d < 3; d++) { P[(from + i) * 3 + d] = this.pos[k * 3 + d]; N3[(from + i) * 3 + d] = this.nor[k * 3 + d]; } }); }
  step(M, dt, o) { this.c.body(M, dt); this.c.step(dt, o); return this.out(); }
  out() { const { pos: P, nor: Q } = this, p = this.c.p, W = NU + 1; for (let i = 0; i < N * 3; i++) P[i] = p[i]; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const a = (j * W + Math.max(0, i - 1)) * 3, b = (j * W + Math.min(NU, i + 1)) * 3, c = (Math.max(0, j - 1) * W + i) * 3, d = (Math.min(NV, j + 1) * W + i) * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1, k = (j * W + i) * 3; Q[k] = x / l; Q[k + 1] = y / l; Q[k + 2] = z / l; } return this; }
}
