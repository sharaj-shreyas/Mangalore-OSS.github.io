// Reads the simple versions of the city (src/places/light/) without a browser and answers: which floors and walls are at this spot? Used by check-light.mjs and settle-parked.mjs.
import { readFileSync, readdirSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
export const LIGHT = fileURLToPath(new URL('../src/places/light/', import.meta.url)), CELL = 2;
export const lightFiles = (home = LIGHT) => ['', 'street/'].flatMap((d) => readdirSync(join(home, d)).filter((f) => f.endsWith('.bin') && !f.startsWith('._')).map((f) => d + f));
/** Every face of the simple versions within `reach` metres of one of the points [[e, n] ...]. The ground itself is left out. */
export function faces(points, reach, home = LIGHT) {
  const at = new Map(), key = (u, v) => (u + 4096) * 8192 + v + 4096; for (const [e, n] of points) for (let u = Math.floor((e - reach) / CELL); u <= Math.floor((e + reach) / CELL); u++) for (let v = Math.floor((n - reach) / CELL); v <= Math.floor((n + reach) / CELL); v++) if (!at.has(key(u, v))) at.set(key(u, v), []);
  const files = lightFiles(home); let all = 0;
  for (const f of files) {
    const z = gunzipSync(readFileSync(join(home, f))), b = z.buffer.slice(z.byteOffset, z.byteOffset + z.length), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), O = head.at, Z = head.size; let o = 4 + n;
    const take = (T, k) => { const a = new T(b.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; return a; };
    for (const g of head.groups) { const p = take(Int16Array, g.corners * 3); take(Uint8Array, g.corners * 3); if (g.smooth) take(Int8Array, g.corners * 3); const I = take(Uint32Array, g.index); if (g.smooth) continue;
      for (let i = 0; i < I.length; i += 3) { all++; const T = new Array(9); for (let q = 0; q < 3; q++) { const k = I[i + q] * 3; T[q * 3] = O[0] + p[k] * Z; T[q * 3 + 1] = -(O[2] + p[k + 2] * Z); T[q * 3 + 2] = O[1] + p[k + 1] * Z; } // e, n, height
        const u0 = Math.floor(Math.min(T[0], T[3], T[6]) / CELL), u1 = Math.floor(Math.max(T[0], T[3], T[6]) / CELL), v0 = Math.floor(Math.min(T[1], T[4], T[7]) / CELL), v1 = Math.floor(Math.max(T[1], T[4], T[7]) / CELL); let face = null;
        for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) { const L = at.get(key(u, v)); if (L) { if (!face) { const D = (T[4] - T[7]) * (T[0] - T[6]) + (T[6] - T[3]) * (T[1] - T[7]); face = { T, D, f }; } L.push(face); } } } }
  }
  /** Heights of everything that lies (more or less flat) over this spot, with the file it is in. */
  const over = (e, n) => { const out = []; for (const { T, D, f } of at.get(key(Math.floor(e / CELL), Math.floor(n / CELL))) || []) { if (Math.abs(D) < 0.02) continue; const s = ((T[4] - T[7]) * (e - T[6]) + (T[6] - T[3]) * (n - T[7])) / D, t = ((T[7] - T[1]) * (e - T[6]) + (T[0] - T[6]) * (n - T[7])) / D; if (s >= 0 && t >= 0 && s + t <= 1) out.push([s * T[2] + t * T[5] + (1 - s - t) * T[8], f]); } return out; };
  /** Does something stand in the way between two heights inside a box { e, n, c, s, l, w } (as boxOf in src/traffic.js makes it)? Edges of faces are followed in steps of 10 cm. */
  const blocked = (B, lo, hi) => { const R = Math.hypot(B.l, B.w), seen = new Set(); for (let u = Math.floor((B.e - R) / CELL); u <= Math.floor((B.e + R) / CELL); u++) for (let v = Math.floor((B.n - R) / CELL); v <= Math.floor((B.n + R) / CELL); v++) for (const F of at.get(key(u, v)) || []) { if (seen.has(F)) continue; seen.add(F); const T = F.T; if (Math.max(T[2], T[5], T[8]) < lo || Math.min(T[2], T[5], T[8]) > hi) continue;
    for (let q = 0; q < 3; q++) { const a = q * 3, b = (q + 1) % 3 * 3, k = Math.min(400, Math.ceil(Math.hypot(T[b] - T[a], T[b + 1] - T[a + 1], T[b + 2] - T[a + 2]) / 0.1)); for (let i = 0; i <= k; i++) { const m = i / (k || 1), h = T[a + 2] + (T[b + 2] - T[a + 2]) * m; if (h < lo || h > hi) continue; const x = T[a] + (T[b] - T[a]) * m - B.e, y = T[a + 1] + (T[b + 1] - T[a + 1]) * m - B.n; if (Math.abs(x * B.c + y * B.s) < B.l && Math.abs(x * B.s - y * B.c) < B.w) return true; } } } return false; };
  return { over, blocked, files: files.length, all };
}
/** The points under a vehicle that have to stand on something: two wheels, or four and the middle. */
export const feet = (p, e = p.e, n = p.n) => { const c = Math.sin(p.h), s = Math.cos(p.h), a = p.L * 0.36, b = p.two ? 0 : p.W * 0.38; return (p.two ? [[0, 0], [a, 0], [-a, 0]] : [[0, 0], [a, b], [a, -b], [-a, b], [-a, -b]]).map(([l, w]) => [e + l * c + w * s, n + l * s - w * c]); };
