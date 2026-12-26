// The same street in much less memory, for phones. A phone browser closes a page that takes about a gigabyte; a desktop gives it several.
// Phones get pictures of half the width and one shape for each vehicle, near and far. Everybody gets shared corners, which look exactly the same.
import * as THREE from 'three';

const asked = () => { try { const d = new URLSearchParams(location.search).get('detail'); if (d) return d === 'phone'; const s = JSON.parse(localStorage.getItem('m3d-detail')); return s?.own && s.preset === 'phone'; } catch { return false; } };
/** on: a phone or a tablet, whatever level of detail is chosen, or the light level asked for on a computer. part: width of the pictures. mix: the same for plaster, tar, brick and the like, which repeat every few metres. paint: the same for vehicles, which have the biggest ones. gl: the renderer, once there is one. still: opened for the race, so nothing appears slowly and no surface needs to be ready for it. */
export const LEAN = { on: false, part: 1, mix: 1, paint: 1, gl: null };
/** on: the level full. There nothing is left out or made plainer that somebody could see (docs/HELPER-RULES.md, "Detail first"); src/quality.js switches it, and whoever saves something by distance asks it. */
export const RICH = { on: false };
if (typeof matchMedia === 'function' && typeof location === 'object' && (matchMedia('(pointer: coarse)').matches || asked())) Object.assign(LEAN, { on: true, part: 0.5, mix: 0.375, paint: 0.36 });

/** Computers forget finished drawings too, at full size: they took 1.1 GB for nothing. Not while light versions are made (?bake) or things are taken out of the finished city (?now, scripts/card.mjs): those read them. */
export const KEEP = typeof location === 'object' && ['bake', 'now'].some((k) => new URLSearchParams(location.search).has(k));
/** Hand finished pictures to the graphics chip and forget the drawing they came from. Only for pictures that are never drawn on or read again. Phones also make them smaller. */
export function settle(...list) {
  if (KEEP || !LEAN.gl) return; for (const t of list) { const c = t?.image; if (!c?.getContext || c.width < 2 || c.waiting) continue; const s = LEAN.on ? fit(c) : c; if (s !== c) { t.dispose(); t.image = s; t.needsUpdate = true; } LEAN.gl.initTexture(t); c.width = c.height = s.width = s.height = 1; }
}
const MOST = 2.6e5; // points in one picture. The game is drawn about 400 points wide on a phone, so bigger sheets only take room.
function fit(c) { const k = Math.sqrt(MOST / (c.width * c.height)); if (k > 0.9) return c; const s = document.createElement('canvas'); s.width = Math.max(1, Math.round(c.width * k)); s.height = Math.max(1, Math.round(c.height * k)); const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, s.width, s.height); return s; }
/** A finished drawing at half the width and height, on computers (phones make everything smaller anyway): for how shiny a thing is and which kind of ground lies where, which nobody sees that sharply. The large one is thrown away. */
export function half(c) { if (LEAN.on) return c; const s = document.createElement('canvas'); s.width = Math.ceil(c.width / 2); s.height = Math.ceil(c.height / 2); const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, s.width, s.height); c.width = c.height = 1; return s; }
/** Corners for a grid of ground, W x D points: where four or two squares in a row are flat to about a centimetre, one bigger square does. h(i, j): height. quad(i, j): false where there is no ground, else true, or 2 to cut the square the other way. same(i, j, z): may say no to one bigger square for another reason. */
export function flatten(W, D, h, quad, off = 0.012, same = null) {
  const out = [], big = [], used = new Uint8Array(W * D), use = (i, j, z) => { const a = j * W + i; used[a] = used[a + z] = used[a + z * W] = used[a + z * W + z] = 1; };
  const flat = (i, j, z) => { if (i + z >= W || j + z >= D || (same && !same(i, j, z))) return false; const a = h(i, j), b = h(i + z, j), c = h(i, j + z), d = h(i + z, j + z); for (let y = 0; y <= z; y++) for (let x = 0; x <= z; x++) { if (x < z && y < z && !quad(i + x, j + y)) return false; const u = x / z, v = y / z, p = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); if (Math.abs(h(i + x, j + y) - p) > off) return false; } return true; };
  const go = (i, j, z) => { if (i >= W - 1 || j >= D - 1) return; if (z === 1) { const q = quad(i, j); if (q) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (q === 2) out.push(a, c, d, a, d, b); else out.push(a, c, b, b, c, d); use(i, j, 1); } return; } if (flat(i, j, z)) { big.push([i, j, z]); use(i, j, z); return; } const k = z / 2; go(i, j, k); go(i + k, j, k); go(i, j + k, k); go(i + k, j + k, k); };
  for (let j = 0; j < D - 1; j += 8) for (let i = 0; i < W - 1; i += 8) go(i, j, 8);
  // A big square next to smaller ones, or at the edge of the grid, takes their corners along its sides too: otherwise the sky shines through hairline gaps.
  for (let j = 0; j < D; j++) used[j * W] = used[j * W + W - 1] = 1; for (let i = 0; i < W; i++) used[i] = used[(D - 1) * W + i] = 1;
  for (const [i, j, z] of big) { const a = j * W + i, ring = [], side = (from, by) => { for (let k = 0; k < z; k++) { const v = from + by * k; if (k === 0 || used[v]) ring.push(v); } }; side(a, W); side(a + z * W, 1); side(a + z * W + z, -W); side(a + z, -1); if (ring.length === 4) { out.push(ring[0], ring[1], ring[3], ring[3], ring[1], ring[2]); continue; } const m = a + (z / 2) * W + z / 2; ring.forEach((v, k) => out.push(v, ring[(k + 1) % ring.length], m)); }
  return out;
}
/** The same for every picture under `root`. Call it when that part of the street is finished. */
export function settleAll(root) { if (KEEP || !LEAN.gl) return; root.traverse((o) => { for (const m of [o.material].flat()) if (m) for (const k in m) if (m[k]?.isTexture) settle(m[k]); }); }
/** Throw away a drawing nobody will use. */
export const drop = (...canvases) => { for (const c of canvases) c.width = c.height = 1; };

/** Corners that are the same in every way are stored once. The shape and its look stay exactly as they were. */
export function weld(g) {
  if (g.index) return g; const names = Object.keys(g.attributes), n = g.attributes.position.count; if (n < 4) return g;
  const parts = names.map((k) => { const a = g.attributes[k].array, w = a.byteLength / n / 4; return Number.isInteger(w) && a.byteOffset % 4 === 0 ? [new Uint32Array(a.buffer, a.byteOffset, n * w), w] : null; }); if (parts.includes(null)) return g;
  let size = 1024; while (size < n * 2) size *= 2; const table = new Int32Array(size).fill(-1), to = new Uint32Array(n), first = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 2166136261; for (const [a, w] of parts) for (let j = i * w, e = j + w; j < e; j++) { h = Math.imul(h ^ a[j], 16777619); h ^= h >>> 15; }
    for (let s = h & (size - 1); ; s = (s + 1) & (size - 1)) { const q = table[s]; if (q < 0) { table[s] = m; first[m] = i; to[i] = m++; break; } const p = first[q]; let same = true; for (const [a, w] of parts) { for (let j = 0; j < w; j++) if (a[i * w + j] !== a[p * w + j]) { same = false; break; } if (!same) break; } if (same) { to[i] = q; break; } }
  }
  const o = new THREE.BufferGeometry(); o.userData = g.userData; for (const k of names) { const A = g.attributes[k], z = A.itemSize, a = new A.array.constructor(m * z); for (let i = 0; i < m; i++) for (let j = 0; j < z; j++) a[i * z + j] = A.array[first[i] * z + j]; o.setAttribute(k, new THREE.BufferAttribute(a, z, A.normalized)); }
  o.setIndex(new THREE.BufferAttribute(m < 65536 ? Uint16Array.from(to) : to, 1)); return o;
}
/** On phones: directions in 4 bytes instead of 12, and places on a picture in 4 instead of 8 where they lie between 0 and 1. */
export function pack(g) {
  if (!LEAN.on) return g; const N = g.attributes.normal, U = g.attributes.uv;
  if (N && N.array instanceof Float32Array) { const n = N.count, a = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) a[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, N.array[i * 3 + j])) * 127); g.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); }
  if (U && U.array instanceof Float32Array && U.array.every((v) => v >= 0 && v <= 1)) g.setAttribute('uv', new THREE.BufferAttribute(Uint16Array.from(U.array, (v) => Math.round(v * 65535)), 2, true));
  return g;
}
/** A shape for far away, with corners no closer together than `cell` metres. Triangles that fall together into a line or a point go; colours and the way each face looks stay. */
export function coarse(g, cell) {
  const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, V = P.count, to = new Int32Array(V), M = new Map(), sum = [];
  for (let v = 0; v < V; v++) { const x = P.getX(v), y = P.getY(v), z = P.getZ(v), k = `${Math.round(x / cell)},${Math.round(y / cell)},${Math.round(z / cell)}`; let c = M.get(k); if (c === undefined) { M.set(k, (c = sum.length)); sum.push([0, 0, 0, 0]); } const q = sum[c]; q[0] += x; q[1] += y; q[2] += z; q[3]++; to[v] = c; }
  const keep = [], seen = new Set(), at = (i) => (I ? I.getX(i) : i); for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), A = to[a], B = to[b], C = to[c]; if (A === B || B === C || A === C) continue; const k = [A, B, C].sort((p, q) => p - q).join(); if (seen.has(k)) continue; seen.add(k); keep.push(a, b, c); }
  const used = new Map(), idx = keep.map((v) => { let u = used.get(v); if (u === undefined) used.set(v, (u = used.size)); return u; }), o = new THREE.BufferGeometry(), old = [...used.keys()]; o.userData = g.userData;
  for (const name in g.attributes) { const A = g.attributes[name], z = A.itemSize, a = new A.array.constructor(old.length * z); old.forEach((v, i) => { for (let j = 0; j < z; j++) a[i * z + j] = name === 'position' ? sum[to[v]][j] / sum[to[v]][3] : A.array[v * z + j]; }); o.setAttribute(name, new THREE.BufferAttribute(a, z, A.normalized)); }
  o.setIndex(idx); return o;
}
/** Ground height, remembered every half metre and read in between: about a hundred times faster than working it out, and right to a centimetre or two on a road. For things that only have to look right on a small screen. forget() after the ground has changed. */
export function easy(height) {
  if (!LEAN.on) return Object.assign((e, n) => height(e, n), { forget() {} }); const Z = 0.5, N = 32, M = N + 1, T = new Map(); let lk = null, lt = null;
  const tile = (i, j) => { const k = i * 65536 + j; if (k === lk) return lt; let t = T.get(k); if (!t) { if (T.size > 1500) T.clear(); T.set(k, (t = new Float32Array(M * M).fill(NaN))); } lk = k; lt = t; return t; };
  const f = (e, n) => { const x = e / Z, y = n / Z, i = Math.floor(x / N), j = Math.floor(y / N), t = tile(i, j), a = x - i * N, b = y - j * N, p = Math.min(N - 1, Math.floor(a)), q = Math.min(N - 1, Math.floor(b)), u = a - p, v = b - q, k = q * M + p; const at = (o, dp, dq) => { const h = t[o]; return h === h ? h : (t[o] = height((i * N + p + dp) * Z, (j * N + q + dq) * Z)); };
    return (at(k, 0, 0) * (1 - u) + at(k + 1, 1, 0) * u) * (1 - v) + (at(k + M, 0, 1) * (1 - u) + at(k + M + 1, 1, 1) * u) * v; };
  return Object.assign(f, { forget() { T.clear(); lk = null; } });
}
const slim = new WeakMap();
/** Both, once for each shape. */
export function light(g) { if (g.index) return g; let q = slim.get(g); if (!q) { slim.set(g, (q = pack(weld(g)))); slim.set(q, q); } return q; }
/** On phones, for shapes that stay as they are: directions in 4 bytes, colours in 8, and once the graphics chip has them only the places of the corners are kept here (walls and thin parts still ask for those). Call before the first picture is drawn. */
export function trim(root) {
  if (!LEAN.on) return; const gone = function () { this.array = new this.array.constructor(0); };
  root.traverse((m) => {
    const g = m.geometry; if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !g || g.userData.trim) return; g.userData.trim = true; const C = g.attributes.color, N = g.attributes.normal;
    if (N?.array instanceof Float32Array) { const n = N.count, a = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) a[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, N.array[i * 3 + j])) * 127); g.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); }
    if (C?.array instanceof Float32Array && C.itemSize === 3 && C.array.every((v) => v >= 0 && v <= 1)) { const n = C.count, a = new Uint16Array(n * 4).fill(65535); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) a[i * 4 + j] = Math.round(C.array[i * 3 + j] * 65535); const I = new THREE.InterleavedBuffer(a, 4); I.onUpload(gone); g.setAttribute('color', new THREE.InterleavedBufferAttribute(I, 3, 0, true)); }
    for (const k in g.attributes) if (k !== 'position' && !g.attributes[k].isInterleavedBufferAttribute) g.attributes[k].onUpload(gone);
  });
}
/** Take a finished part of the street away again, with everything only it uses. Pictures marked own belong to one part; all others are shared and stay. */
export function release(root) {
  root.removeFromParent(); const gone = new Set(); root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [o.material].flat()) if (m) { gone.add(m); for (const k in m) { const t = m[k]; if (t?.isTexture && t.userData.own) { if (t.image?.getContext) drop(t.image); t.dispose(); } } } }); return gone;
}
