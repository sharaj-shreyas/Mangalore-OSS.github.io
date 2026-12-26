// Leaves out what is too thin to see. A street is merged into a few big meshes, each made of thousands of small pieces (a bar, a
// bracket, a twig). A piece narrower than about a pixel where it stands is taken out of the index list, and put back when you come near.
// On computers a piece that stays is drawn with fewer corners from where those it loses lie closer together than a pixel.
// Knows nothing about the place: it only needs meshes whose geometry carries userData.pieces (src/kit.js).
import * as THREE from 'three'; import { LEAN } from './lean.js';

/** How wide a piece looks: its area shared out along its longest side. A 2 m bar 3 cm thick counts as about 6 cm, a wall as metres. */
export function widthOf(P, X, from, to) {
  let area = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = from; i < to; i += 3) {
    const a = X[i] * 3, b = X[i + 1] * 3, c = X[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az;
    area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    for (const k of [a, b, c]) { const x = P[k], y = P[k + 1], z = P[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  }
  const long = Math.hypot(x1 - x0, y1 - y0, z1 - z0) || 1e-6; return { w: area / long, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: long / 2 };
}
/** Separate bits of a merged shape (no corner in common), widest first: a copy with only those at least `min` metres wide. */
export function thin(geo, min) {
  const P = geo.attributes.position.array, X = geo.index ? geo.index.array : Uint32Array.from({ length: P.length / 3 }, (_, i) => i), up = new Int32Array(P.length / 3).map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  { const spot = new Map(); for (let i = 0; i < P.length / 3; i++) { const k = (Math.round(P[i * 3] * 2e3) * 131072 + Math.round(P[i * 3 + 1] * 2e3)) * 131072 + Math.round(P[i * 3 + 2] * 2e3), j = spot.get(k); if (j === undefined) spot.set(k, i); else up[top(i)] = top(j); } } // corners at the same place belong together
  for (let i = 0; i < X.length; i += 3) { const a = top(X[i]); up[top(X[i + 1])] = a; up[top(X[i + 2])] = a; }
  const bits = new Map(); for (let i = 0; i < X.length; i += 3) { const k = top(X[i]); (bits.get(k) || bits.set(k, []).get(k)).push(X[i], X[i + 1], X[i + 2]); }
  const keep = []; for (const b of bits.values()) if (widthOf(P, b, 0, b.length).w >= min) for (const v of b) keep.push(v);
  // corners nobody uses any more are dropped too
  const g = new THREE.BufferGeometry(), to = new Map(), idx = new Uint32Array(keep.length); keep.forEach((v, i) => { let k = to.get(v); if (k === undefined) to.set(v, (k = to.size)); idx[i] = k; }); const old = [...to.keys()];
  for (const [name, A] of Object.entries(geo.attributes)) { const n = A.itemSize, a = new A.array.constructor(old.length * n); old.forEach((v, i) => { for (let j = 0; j < n; j++) a[i * n + j] = A.array[v * n + j]; }); g.setAttribute(name, new THREE.BufferAttribute(a, n, A.normalized)); }
  g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}

const CELLS = LEAN.on ? [] : [0.025, 0.06, 0.15];
/** The triangles from..to once more over the same corners, those within `cell` metres made one. Corners that differ in colour, direction or place on the picture stay apart. null: hardly fewer, or the piece would lose what makes it visible (a thin bar). */
export function fewer(g, X, from, to, cell) {
  const P = g.attributes.position.array, A = g.attributes, N = A.normal, U = A.uv, C = A.color, at = new Map(), own = new Map(), out = [], seen = new Set(), q = (v) => Math.round(v / cell) + 32768, base = [P[X[from] * 3], P[X[from] * 3 + 1], P[X[from] * 3 + 2]];
  const alike = (a, b) => (!N || N.getX(a) * N.getX(b) + N.getY(a) * N.getY(b) + N.getZ(a) * N.getZ(b) > 0.4) && (!U || Math.abs(U.getX(a) - U.getX(b)) + Math.abs(U.getY(a) - U.getY(b)) < 0.4) && (!C || Math.abs(C.getX(a) - C.getX(b)) + Math.abs(C.getY(a) - C.getY(b)) + Math.abs(C.getZ(a) - C.getZ(b)) < 0.12);
  const one = (v) => { let t = own.get(v); if (t !== undefined) return t; const k = (q(P[v * 3] - base[0]) * 65536 + q(P[v * 3 + 1] - base[1])) * 65536 + q(P[v * 3 + 2] - base[2]), L = at.get(k); if (!L) { at.set(k, [v]); t = v; } else { t = L.find((o) => alike(o, v)); if (t === undefined) { L.push(v); t = v; } } own.set(v, t); return t; };
  const size = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); }; let was = 0, is = 0;
  for (let i = from; i < to; i += 3) { was += size(X[i], X[i + 1], X[i + 2]); const a = one(X[i]), b = one(X[i + 1]), c = one(X[i + 2]); if (a === b || b === c || a === c) continue; is += size(a, b, c); out.push(a, b, c); }
  return is < was * 0.82 || is > was * 1.12 || out.length > (to - from) * 0.85 ? null : out;
}

/** A tube or a cylinder with every second, every fourth ring and side: [[how far its outline moves, triangles], ...]. null when it is wound another way than src/kit.js says. */
export function rounder(g, X, from, [R, S, caps]) {
  const P = g.attributes.position.array, o = X[from], W = S + 1; if (X[from + 1] !== o + W || X[from + 2] !== o + 1) return null;
  const mid = [], rad = []; for (let j = 0; j <= R; j++) { let x = 0, y = 0, z = 0; for (let i = 0; i < S; i++) { const v = (o + j * W + i) * 3; x += P[v] / S; y += P[v + 1] / S; z += P[v + 2] / S; } const v = (o + j * W) * 3; mid.push([x, y, z]); rad.push(Math.hypot(P[v] - x, P[v + 1] - y, P[v + 2] - z)); }
  const pick = (n, m) => Array.from({ length: m + 1 }, (_, i) => Math.round(i * n / m)), out = []; let last = R * S; const wide = Math.max(...rad);
  for (const by of [2, 4, 8]) {
    const r = Math.max(1, Math.ceil(R / by)), s = Math.max(3, Math.ceil(S / by)); if (s >= S && r >= R) break; if (r * s > last * 0.85) continue; last = r * s; const J = pick(R, r), I = pick(S, Math.min(s, S)); let off = 0;
    for (let q = 0; q < J.length - 1; q++) { const [a, b] = [J[q], J[q + 1]]; for (let j = a + 1; j < b; j++) { const t = (j - a) / (b - a); off = Math.max(off, Math.hypot(...[0, 1, 2].map((c) => mid[a][c] + (mid[b][c] - mid[a][c]) * t - mid[j][c])) + Math.abs(rad[a] + (rad[b] - rad[a]) * t - rad[j])); } }
    if (s < S) off += wide * (1 - Math.cos(Math.PI / s)); const L = []; for (let q = 0; q < r; q++) for (let i = 0; i < I.length - 1; i++) { const a = o + J[q] * W + I[i], b = o + J[q + 1] * W + I[i], c = o + J[q + 1] * W + I[i + 1], d = o + J[q] * W + I[i + 1]; L.push(a, b, d, b, c, d); }
    let v = o + (R + 1) * W; for (const [bit, down] of [[1, 0], [2, 1]]) if (caps & bit) { for (let i = 0; i < I.length - 1; i++) { const a = v + S + I[i], b = v + S + I[i + 1]; L.push(...(down ? [b, a, v + I[i]] : [a, b, v + I[i]])); } v += S + W; }
    out.push([off, L]);
  }
  return out;
}

export class Fine {
  constructor(camera) { this.camera = camera; this.list = []; this.px = 0.9; this.at = 0; this.eye = new THREE.Vector3(1e9, 0, 0); this.left = 0; this.high = 1000; }
  /** Take on every merged mesh under `root` that is worth it. */
  add(root) {
    root.updateMatrixWorld(true); root.traverse((m) => {
      const g = m.geometry, S = g?.userData.pieces; if (!m.isMesh || m.isInstancedMesh || !S || (S.length < 12 && !g.userData.share) || m.userData.fine) return;
      const old = g.index.array, all = old instanceof Uint32Array && g.attributes.position.count < 65535 ? Uint16Array.from(old) : old, P = g.attributes.position.array, N = S.length, from = new Uint32Array(N + 1), D = new Float32Array(N * 5); for (let i = 0; i < N; i++) from[i] = S[i]; from[N] = all.length;
      for (let i = 0; i < N; i++) { const q = widthOf(P, all, from[i], from[i + 1]); D.set([q.x, q.y, q.z, q.r, q.w], i * 5); }
      g.computeBoundingSphere(); const a = new THREE.BufferAttribute(all.slice(), 1); a.setUsage(THREE.DynamicDrawUsage); g.userData.whole = all; g.setIndex(a); m.userData.fine = true; this.list.push({ m, g, all, from, D, a, n: all.length, inv: m.matrixWorld.clone().invert(), less: null });
    }); for (const q of this.list) if (this.gone && !q.off) for (const _ of this.sift(q)) void _; this.left = this.list.length; return this;
  }
  /** Forget the meshes under `root`: that part of the street is gone. */
  drop(root) { const S = new Set(); root.traverse((m) => S.add(m)); this.list = this.list.filter((q) => !S.has(q.m)); this.left = this.list.length; return this; }
  /** Leave out every piece for which test(corners in world metres) says yes; null brings all of them back. maybe(e, n, r) is a quick look first. A generator: one mesh a step. */
  *clear(test, maybe = null) { this.gone = test; this.maybe = maybe; const far = (q) => (q.g.boundingSphere ? Math.max(0, q.g.boundingSphere.center.distanceTo(this.eye) - q.g.boundingSphere.radius) : 0); for (const q of [...this.list].sort((a, b) => far(a) - far(b))) { q.off = null; if (test) yield* this.sift(q); q.n = -1; yield null; } this.left = this.list.length; }
  *sift(q) { if (q.m.userData.solid === 'improve') return; /* what an imagined line adds is not cleared away for itself */ const { g, all, from, D } = q, P = g.attributes.position.array, W = q.m.matrixWorld, v = new THREE.Vector3(); const off = new Uint8Array(from.length - 1); for (let i = 0; i < off.length; i++) { if (i % 300 === 299) yield null; const L = [], step = Math.max(1, Math.floor((from[i + 1] - from[i]) / 60)); const r = D[i * 5 + 3]; if (r > 45) continue; if (this.maybe) { v.set(D[i * 5], D[i * 5 + 1], D[i * 5 + 2]).applyMatrix4(W); if (!this.maybe(v.x, -v.z, r)) continue; } for (let k = from[i]; k < from[i + 1]; k += step) { v.fromArray(P, all[k] * 3).applyMatrix4(W); L.push(v.x, v.y, v.z); } if (!this.gone) return; off[i] = this.gone(L) ? 1 : 0; } q.off = off; }
  /** The pieces with fewer corners, a little in every picture, nearest meshes first. */
  *simplify(q) {
    const N = q.from.length - 1, less = [], G = q.g.userData.grids, to = (L) => new q.all.constructor(L); let some = false; for (let i = 0; i < N; i++) {
      const a = q.from[i], b = q.from[i + 1], L = []; if (b - a >= 36) { const tube = G?.[i] && rounder(q.g, q.all, a, G[i]); if (tube) for (const [off, t] of tube) L.push([off, to(t)]); else if (b - a >= 60) for (const c of CELLS) { const f = fewer(q.g, q.all, a, b, c); if (f) L.push([c * 0.6, to(f)]); if (b - a > 6000) yield; } if (L.length) { less[i] = L; some = true; } } if (i % 20 === 19) yield; }
    q.less = some ? less : []; if (some) { q.n = -1; this.left = this.list.length; }
  }
  work() {
    const end = performance.now() + 1.5; do { if (!this.job) { let b = null, d = 1e9; for (const q of this.list) if (!q.less && !q.busy) { const s = q.g.boundingSphere, x = s ? s.center.distanceTo(this.eye) : 0; if (x < d) { d = x; b = q; } } if (!b) return; b.busy = true; this.job = this.simplify(b); } if (this.job.next().done) this.job = null; } while (performance.now() < end);
  }
  one(q, k) {
    const { all, from, D, a, g } = q, e = this.p.copy(this.eye).applyMatrix4(q.inv), out = a.array; let n = 0, run = -1;
    const less = q.less, N = from.length - 1; for (let i = 0; i <= N; i++) {
      let on = false, f = null; if (i < N && !q.off?.[i]) { const j = i * 5, w = D[j + 4], d = Math.sqrt((D[j] - e.x) ** 2 + (D[j + 1] - e.y) ** 2 + (D[j + 2] - e.z) ** 2) - D[j + 3]; on = d < 6 || w > d * k; if (on && less && less[i] && d > 6) for (const [off, L] of less[i]) if (off < d * k * 0.6) f = L; }
      if (on && !f) { if (run < 0) run = from[i]; } else { if (run >= 0) { out.set(all.subarray(run, from[i]), n); n += from[i] - run; run = -1; } if (f) { out.set(f, n); n += f.length; } }
    }
    if (n === q.n || (LEAN.on && n < q.n && n > q.n * 0.88)) return; /* phones: a few pieces too many cost less than sending the list again */ q.n = n; g.setDrawRange(0, n); a.clearUpdateRanges(); if (n) a.addUpdateRange(0, n); a.needsUpdate = true; q.m.visible = n > 0;
  }
  p = new THREE.Vector3();
  /** Look again at a few meshes per picture, or at all of them after a jump. */
  update() {
    const c = this.camera, L = this.list, p = this.p.setFromMatrixPosition(c.matrixWorld), far = p.distanceTo(this.eye); if (!L.length) return; if (far > (LEAN.on ? 5 : 3)) { this.eye.copy(p); this.left = L.length; }
    if (CELLS.length) this.work(); if (!this.left) return; const k = this.px / (this.high / 2 / Math.tan(c.fov * Math.PI / 360)); for (let i = far > 25 ? L.length : 8; i > 0 && this.left > 0; i--) { this.one(L[this.at = (this.at + 1) % L.length], k); this.left--; i += 1 - (L[this.at].g.userData.share || 1); /* the lots of one mesh (src/kit.js) count as one together */ }
  }
  /** px: thinnest thing still drawn, in pixels. 0 draws everything. */
  set(px, high = this.high) { this.px = px; this.high = high; this.left = this.list.length; this.eye.x = 1e9; }
}
