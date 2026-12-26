// Many people for few draws. Everyone's middle and far figures live in one mesh; which of them are drawn is only a list of triangles.
// A few people close to the camera get the full figure, one draw each. Bones are worked out here and handed to the graphics card in a small texture.
//
// buildCrowd(scene, {
//   height(e, n),                        ground height in metres
//   spots: [{e, n, h, pose, group?, rec?, opts?, y?, seat?, shelter?}],   h = heading in radians (0 north, clockwise). group: any name; members turn to each other.
//                                        rec = a ready record, opts = passed to person(); y lifts (kerb, step); shelter: true = never opens an umbrella
//   walks: [{pts: [[e, n], ...], count, width?, loop?, speed?, opts?}],   width of the walkable strip in metres (default 1.6), pts along its middle
//          cross: a Crossing (cross.js): these walkers wait at the kerb for a gap; blocked: another blocked() for this walk only
//          side: [[lo, hi], ...] for each point of pts, how far left (negative) and right of the line there is room
//   blocked(e, n),                       true where nobody can walk
//   busy(e, n),                          true where something that moves is in the way just now: walkers stop and wait
//   hard(e, n), taken(e, n),             a wall or its edge; a vehicle stands there: for those who are bumped into (tumble.js)
//   others() -> [{e, n}],                bodies that are not part of the crowd (the player on foot): walkers go round them
//   rainy,                               share of people without a roof or an umbrella who stay out in the rain (default 0.3)
//   night,                               share of people still out at night, 0..1 (default 0.55)
//   seed, near (most full figures at once, default 5), nearAt (metres, default 7), midAt (default 32), midFull (the same at the level full of the detail), far (default 130), sunshade (share with umbrellas on dry days, 0.05)
//   more() -> so many times more full figures and further out, for the level full (LEVEL.far of src/quality.js; default 1)
// }) -> { update(dt, camera), setAmount(0..1), root, people, stats }
import * as THREE from 'three';
import { AIR, place } from '../reveal.js';
import { KEEP, RICH } from '../lean.js';
import { person } from './record.js';
import { buildBody, brolly, weights } from './body.js';
import { outlineOf } from './outline.js';
import { Drape, across, lay } from './sari.js';
import { POSES, solve, habits, shade, NB } from './pose.js';
import { looseParts, looseWeights } from './lag.js';
import { walking, waiting, carrying } from './steps.js';
import { material, shadowMaterial } from './skin.js';
import { stream, clamp, lerp, ss, Build } from './mesh.js';
import { NOBAG, SEATED } from './index.js';
import { toss, hop, stagger, tumble, tumbled, dazed } from './tumble.js';

const W = (NB + 1) * 3 + 1, BODY = 0.29; // texels per person; half the room a standing body needs
const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const way = (a, b, t) => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, l = Math.hypot(x, y) || 1; return { de: x / l, dn: y / l }; };
function track(pts, loop, side) { const P = loop ? [...pts, pts[0]] : pts, L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const spot = (s) => { if (loop) s = ((s % L[L.length - 1]) + L[L.length - 1]) % L[L.length - 1]; s = Math.max(0, Math.min(L[L.length - 1], s)); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
  const U = P.map((p, i) => { for (const r of [0.8, 0.3]) { const a = spot(L[i] - r), b = spot(L[i] + r), x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); if (l > r * 0.4) return [x / l, y / l]; } const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return [(q[0] - o[0]) / l, (q[1] - o[1]) / l]; }); // the way turns evenly round a corner, over a metre and a half even where two points of the line lie close together, so nobody who walks beside the line is thrown across it
  return { len: L[L.length - 1], at(s) { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), a = P[i - 1], b = P[i]; return { e: a[0] + (b[0] - a[0]) * t, n: a[1] + (b[1] - a[1]) * t, ...way(U[i - 1], U[i], t), ...(side ? { lo: Math.max(side[i - 1][0], side[i % side.length][0]), hi: Math.min(side[i - 1][1], side[i % side.length][1]) } : {}) }; } }; }

/** Pack bodies into one geometry; ranges say where each body's triangles are. */
/** The far figure once more with corners FEW metres apart, as a list of triangles over the same corners: from FEW_AT metres on it stands about 40 dots high, its corners about 3 dots apart, and nobody sees the difference. */
const FEW = 0.12, FEW_AT = 34, FEW_FULL = 100; // at the level full only where 12 cm are hardly more than a dot
export function fewer(q) { const at = new Map(), to = new Int32Array(q.n), out = [], seen = new Set(); for (let i = 0; i < q.n; i++) { const c = (k) => Math.round(q.pos[i * 3 + k] / FEW) + 512, J = [0, 1, 2, 3].reduce((m, j) => (q.weights[i * 4 + j] > q.weights[i * 4 + m] ? j : m), 0), k = ((c(0) * 1024 + c(1)) * 1024 + c(2)) * 64 + q.joints[i * 4 + J]; /* corners of two limbs never become one */ if (!at.has(k)) at.set(k, i); to[i] = at.get(k); } for (let i = 0; i < q.index.length; i += 3) { const a = to[q.index[i]], b = to[q.index[i + 1]], c = to[q.index[i + 2]]; if (a === b || b === c || a === c) continue; const lo = Math.min(a, b, c), hi = Math.max(a, b, c), k = (lo * q.n + a + b + c - lo - hi) * q.n + hi; if (seen.has(k)) continue; seen.add(k); out.push(a, b, c); } return out; }
export function pack(list) {
  let nv = 0, ni = 0, nf = 0; for (const p of list) { const { q } = p; nv += q.n; ni += q.index.length; if (p.few) nf += p.few.length; } const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), ca = new Uint8Array(nv * 4), cb = new Uint8Array(nv * 4), jo = new Uint8Array(nv * 4), we = new Uint8Array(nv * 4), who = new Uint16Array(nv), all = new Uint32Array(ni + nf), ranges = []; let v = 0, k = 0;
  for (const { q, id, few } of list) { pos.set(q.pos, v * 3); for (let i = 0; i < q.n; i++) { const a = (v + i) * 4; for (let c = 0; c < 3; c++) nor[a + c] = Math.round(q.nor[i * 3 + c] * 127); uv[(v + i) * 2] = Math.round(q.uv[i * 2] * 65535); uv[(v + i) * 2 + 1] = Math.round(q.uv[i * 2 + 1] * 65535); let t = 255, m = 0; for (let c = 0; c < 4; c++) { t -= we[a + c] = Math.round(q.weights[i * 4 + c] * 255); if (we[a + c] > we[a + m]) m = c; } we[a + m] += t; /* the sum is exactly 1: bones hold places in the town, so 1/255 too much is a metre off, a strand of hair torn out sideways */ } ca.set(q.ca, v * 4); cb.set(q.cb, v * 4); looseWeights(q, cb, v * 4); jo.set(q.joints, v * 4); who.fill(id, v, v + q.n); for (let i = 0; i < q.index.length; i++) all[k + i] = q.index[i] + v; ranges.push([k, q.index.length]); if (few) { const o = ni + (nf -= few.length); for (let i = 0; i < few.length; i++) all[o + i] = few[i] + v; ranges[ranges.length - 1].few = [o, few.length]; } v += q.n; k += q.index.length; }
  const g = new THREE.BufferGeometry(), A = (n, a, s, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, s, norm)); A('position', pos, 3); A('normal', nor, 4, true); A('uv', uv, 2, true); A('ca', ca, 4, true); A('cb', cb, 4, true); A('joints', jo, 4); A('weights', we, 4, true); A('who', who, 1); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ni), 1)); g.setDrawRange(0, 0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return { g, all, ranges, verts: nv };
}

/** All at once. */
export function buildCrowd(scene, o) { const g = crowdSteps(scene, o); for (;;) { const q = g.next(); if (q.done) return q.value; } }
/** The same in small steps, for the background: a pause after every body. */
export function* crowdSteps(scene, o) {
  const { height = () => 0, spots = [], walks = [], blocked = () => false, night = 0.55, seed = 1, near = 5, nearAt = 7, midAt = 32, midFull = midAt, far = 130, sunshade = 0.05, busy = () => false, others = () => [], rainy = 0.3, more: wider = () => 1, hard = blocked, taken = busy, out: aside } = o, falls = { height, hard, taken, out: aside }, r = stream(seed * 991 + 7), P = [], root = new THREE.Group(); root.name = 'people';
  const join = (x) => {
    if (x.phone || (x.still && x.pose !== 'stand')) x.rec.carry = null;
    if (x.rec.carry) {
      if (x.rec.carry.side === 0) x.strap = false;
      if (x.p) x.p = { ...x.p, v: 0 };
    }
    if (x.rec.drape?.kind === 'pallu' && x.rec.drape.way !== 'pleated' && (x.phone || (x.still && x.pose !== 'stand'))) x.rec.drape.way = 'pleated'; /* hands in front: the end is pleated on the shoulder and out of the way */ x.id = P.length; x.r = habits(x.rec.seed); x.t0 = r() * 200; x.wet = 0; x.open = 0; x.sun = x.rec.sex === 'f' && r() < sunshade * 2; x.rank = r(); x.wantsBrolly = !x.shelter && x.rec.umbrella?.has;
    if (x.rec.carry?.side === 1 || x.phone || x.pose === 'phone') x.sun = x.wantsBrolly = false;
    P.push(x); return x;
  };
  // ---- who and where
  for (const s of spots) { const rec = s.rec || person(seed * 1000 + P.length * 17 + 3, { street: true, ...s.opts }); join({ rec, e: s.e, n: s.n, h: s.h, pose: s.pose || 'stand', p: s, group: s.group, shelter: s.shelter || ['sit', 'sitphone', 'busseat', 'counter', 'squat', 'lean'].includes(s.pose), nobag: NOBAG.has(s.pose), y: s.up ?? height(s.e, s.n) + (s.y || 0), still: true }); }
  const groups = {}; for (const x of P) if (x.group !== undefined) (groups[x.group] ||= []).push(x); for (const g of Object.values(groups)) { const ce = g.reduce((a, x) => a + x.e, 0) / g.length, cn = g.reduce((a, x) => a + x.n, 0) / g.length; for (const x of g) { x.mates = g.filter((q) => q !== x); if (x.h === undefined) x.h = Math.atan2(ce - x.e, cn - x.n) + (r() - 0.5) * 0.5; } } for (const g of Object.values(groups)) g.forEach((x, i) => { if (i % 2) x.wantsBrolly = false; }); /* two share one umbrella */ for (const x of P) x.h ??= r() * 6.28;
  for (const w of walks) { const T = track(w.pts, w.loop, w.side), wide = w.width ?? 1.6; let left = w.count; while (left > 0) { const pair = left > 1 && r() < 0.34, dir = r() < 0.5 ? 1 : -1, s = r() * T.len, v = (w.speed || 1.2) * r.near(1, 0.2), lane = clamp(r.near(0.16, 0.3), -0.45, 0.48) * wide; let lead = null; for (let k = 0; k < (pair ? 2 : 1); k++) { const rec = person(seed * 1000 + P.length * 17 + 3, { street: true, ...(pair && lead && r() < 0.6 ? { group: lead.rec.group, sex: lead.rec.sex } : {}), ...(w.opts || {}) }), slow = rec.group === 'older' ? 0.72 : rec.group === 'child' ? 0.92 : rec.sex === 'f' ? 0.93 : 1; const x = join({ rec, T, loop: w.loop, cross: w.cross ? { on: w.cross } : null, bar: w.blocked || blocked, dir, s: clamp(s - k * 0.12, 0, T.len), v0: lead ? lead.v0 : v * slow, v: 0.8, wide, lane: lead ? lead.lane : lane, off: 0, u: r(), lead, side: r() < 0.5 ? 1 : -1, stop: 0, wait: 0, phone: !pair && r() < 0.13, strap: rec.bag === 'backpack' && r() < 0.3 }); x.off = x.lane * -x.dir + (lead ? 0.62 * x.side : 0); lead ||= x; { const q = T.at(x.s); if (q.hi !== undefined) x.off = clamp(x.off, q.lo, q.hi); } seat(x); x.h = Math.atan2(x.de * x.dir, x.dn * x.dir); } left -= pair ? 2 : 1; } }
  const n = P.length; if (!n) return { update() {}, setAmount() {}, root, people: P, stats: {} };
  function seat(x) { const q = x.T.at(x.s); x.de = q.de; x.dn = q.dn; x.lo = q.lo; x.hi = q.hi; x.e = q.e + q.dn * x.off + (x.se || 0); x.n = q.n - q.de * x.off + (x.sn || 0); } // off: metres to the right of the drawn line; se, sn: how far the changed street moves them
  /** The street has changed (src/improve): bend(e, n) says how far somebody at that place moves aside, as [east, north], or null. Walkers go over at walking pace, those who stand move with their group. */
  /** Way round what is new: shut(e, n) says where something solid stands now (platforms, stairs, posts; with room for a body). The line somebody walks on is moved aside before it gets there, to the side with less to go; where there is no room on either side they turn round. Whoever would cross the road through it stays away. */
  function round_(T, shut, bar) { const D = 0.4, N = Math.ceil(T.len / D) + 1, g = new Float32Array(N); let any = false; const put = (q, d) => [q.e + q.dn * d, q.n - q.de * d], ok = (q, d, w) => [-w, 0, w].every((k) => { const m = put(q, d + k); return !shut(...m) && !bar(...m); }), Q = Array.from({ length: N }, (_, i) => T.at(Math.min(T.len, i * D))), hit = Q.map((q) => [-0.55, 0, 0.55].some((k) => shut(...put(q, k)))); if (!hit.includes(true)) return null;
    for (let i = 0; i < N; i++) { if (!hit[i]) continue; let j = i; while (j + 1 < N && (hit[j + 1] || hit[j + 2] || hit[j + 3])) j++; let best = null; for (const s of [1, -1]) { for (let d = 0.2; d < 5; d += 0.2) if (Q.slice(i, j + 1).every((q) => ok(q, s * d, 0.25))) { if (best === null || d < Math.abs(best)) best = s * d; break; } } if (best !== null) { const a = Math.abs(best); for (let k = Math.max(0, i - Math.ceil(a / 0.45 / D)); k < Math.min(N, j + 1 + Math.ceil(a / 0.45 / D)); k++) { const v = a - 0.45 * D * Math.max(0, i - k, k - j); if (v > Math.abs(g[k])) { g[k] = Math.sign(best) * v; any = true; } } } i = j; }
    return { len: T.len, moved: any, at(s) { const q = T.at(s), i = Math.max(0, Math.min(N - 2, Math.floor(s / D))), d = g[i] + (g[i + 1] - g[i]) * Math.max(0, Math.min(1, s / D - i)), k = Math.abs(d) > 0.05 ? 0.2 : 9; return { ...q, e: q.e + q.dn * d, n: q.n - q.de * d, lo: Math.max(q.lo ?? -9, -k), hi: Math.min(q.hi ?? 9, k) }; } }; }
  let ways_ = null; function reroute(shut) { ways_ = shut; const made = new Map(); for (const x of P) { if (x.still || x.led) continue; x.T0 ||= x.T; x.bar0 ||= x.bar; if (!shut) { x.T = x.T0; x.bar = x.bar0; x.away = false; continue; } if (!made.has(x.T0)) made.set(x.T0, round_(x.T0, shut, x.bar0)); const T = made.get(x.T0); x.away = !!(T && x.cross); if (!T || x.cross) { x.T = x.T0; x.bar = x.bar0; continue; } x.T = T; const b = x.bar0; x.bar = (e, n) => b(e, n) || shut(e, n); x.se = x.sn = 0; const free = (s) => { const q = T.at(s), o = clamp(x.off, q.lo, q.hi); return !shut(q.e + q.dn * o, q.n - q.de * o); }; for (let d = 0; d < T.len; d += 0.5) { const s = [x.s + d, x.s - d].find((v) => v >= 0 && v <= T.len && free(v)); if (s !== undefined) { x.s = s; break; } } const q = T.at(x.s); x.off = clamp(x.off, q.lo, q.hi); seat(x); x.away = shut(x.e, x.n); } }
  let bend = null; function street(f, shut = null) { bend = f; reroute(shut); for (const x of P) { if (!x.still || x.fall) continue; x.home ||= [x.e, x.n]; [x.e, x.n] = x.home; } const seen = new Set(); for (const x of P) { if (!x.still || x.fall || seen.has(x)) continue; const g = [x, ...(x.mates || [])]; let m = null; for (const y of g) { seen.add(y); const d = f && ['stand', 'phone', 'call', 'talk'].includes(y.pose) ? f(y.home[0], y.home[1], true) : null; if (d && (!m || Math.hypot(...d) > Math.hypot(...m))) m = d; } for (const y of g) { if (m) { y.e += m[0]; y.n += m[1]; } y.y = y.p?.up ?? height(y.e, y.n) + (y.p?.y || 0); } } for (const x of P) if (!x.still) x.y = undefined; }
  function aside_(x, dt) { if (x.cross || ways_ || !(bend || x.se || x.sn)) return; if (!x.to || (frame + x.id) % 9 === 0) x.to = (bend && bend(x.e - (x.se || 0), x.n - (x.sn || 0))) || [0, 0]; const a = x.to[0] - (x.se || 0), b = x.to[1] - (x.sn || 0), D = Math.hypot(a, b), k = D < 1e-3 || x.d > 90 || x.y === undefined ? 1 : Math.min(1, 0.7 * dt / D); x.se = (x.se || 0) + a * k; x.sn = (x.sn || 0) + b * k; }
  // ---- meshes
  yield null; const parts = []; for (const x of P) { yield null; const pose = x.still ? x.pose : null, first = pose ? (POSES[pose] || POSES.stand)({ ...boneless(x.rec) }, 0, x.r, x.p) : {}; const held = !!pose && !!x.rec.drape && !SEATED.has(pose) && across(first, boneless(x.rec).s), cling = (q) => (held ? lay(q, x.rec, outlineOf(x.rec), weights(q.J), first) : q); const mid = cling(buildBody(x.rec, 'mid', { curl: first.curl, phone: first.phone ?? (x.phone ? 1 : undefined), nobag: x.nobag, seated: SEATED.has(x.pose), held })), fr = cling(buildBody(x.rec, 'far', { nobag: x.nobag, seated: SEATED.has(x.pose), held })); x.J = mid.J; x.parts = [parts.push({ q: mid, id: x.id }) - 1, parts.push({ q: fr, id: x.id, few: fewer(fr) }) - 1]; if (x.wantsBrolly || x.sun) { const b = new Build(); brolly(b, x.rec); x.parts.push(parts.push({ q: b.done(), id: x.id }) - 1); } }
  yield null; const K = pack(parts); for (const x of P) x.few = K.ranges.push(K.ranges[x.parts[1]].few) - 1; const data = new Float32Array(W * 4 * n), tex = new THREE.DataTexture(data, W, n, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; const U = { value: tex }, mat = material({ bones: U }), depth = shadowMaterial(U);
  const wear = (m) => { place(m, 'traffic', { cast: true, receive: true }); m.customDepthMaterial = depth; m.frustumCulled = false; root.add(m); return m; }, many = wear(new THREE.Mesh(K.g, mat)); many.name = 'crowd'; scene.add(root);
  if (!KEEP) for (const k in K.g.attributes) K.g.attributes[k].onUpload(function () { this.array = new this.array.constructor(0); }); // the bodies never change: once the graphics card has them, no second copy is held here (70 MB on a computer). Only the list of who is drawn is sent again
  const close = new Map(), out = new Float32Array(NB * 12), stats = { people: n, vertices: K.verts, near: 0, mid: 0, far: 0, triangles: 0, ms: 0 }; let amount = 1, frame = 0, key = [];
  const write = (x, sol, bones) => { const c = Math.cos(x.h), s = Math.sin(x.h), at = x.id * W * 4, X = x.e, Y = x.y, Z = -x.n; // turn by -h about the upright, then set down
    const one = (M, i, d) => { for (let k = 0; k < 4; k++) { const a = M[i + k], b = M[i + 4 + k], e = M[i + 8 + k]; data[d + k] = c * a - s * e; data[d + 4 + k] = b; data[d + 8 + k] = s * a + c * e; } data[d + 3] += X; data[d + 7] += Y; data[d + 11] += Z; }; for (let b = 0; b < NB; b++) one(bones, b * 12, at + b * 12);
    // Last texel stores two horizontal offsets, in the same frame as the bones.
    const last = at + W * 4 - 4, hair = x.lag?.hair || 0, hem = x.lag?.hem || 0;
    data[last] = c * hair; data[last + 1] = s * hair;
    data[last + 2] = c * hem; data[last + 3] = s * hem;
    if (x.parts[2] !== undefined) { const q = sol.hands[1], k = Math.max(0.02, x.open), y = lerp(1, 1, k), p = [0, 1, 2].map((i) => q.p[i] + q.d[i] * 0.085 * x.J.s + q.n[i] * 0.022 + (i === 1 ? 0.05 * (x.r[4] - 0.5) : 0)), t = 0.04 + 0.16 * x.r[3], M = [k, 0.0, 0, p[0], 0, y * Math.cos(t), k * Math.sin(t), p[1], 0, -Math.sin(t) * y, k * Math.cos(t), p[2]]; one(M, 0, at + NB * 12); } };
  /** The posture of this moment. */
  const now = (x, t) => {
    if (x.fall) { x.steps = null; return tumbled(x, t); }
    let q;
    if (x.still) {
      q = (POSES[x.pose] || POSES.stand)(x.J, t, x.r, x.p);
      if (['stand', 'wait', 'phone'].includes(x.pose)) {
        waiting(x, q, t);
        if (x.rec.carry) carrying(x, q, t, 1);
        q.planted = true;
      }
      if (x.mates?.length) {
        const m = x.mates[Math.floor(t * .13 + x.r[4] * 5) % x.mates.length];
        const a = clamp(turnTo(x.h, Math.atan2(m.e - x.e, m.n - x.n)), -.95, .95);
        x.gaze = lerp(x.gaze ?? 0, -a, .04);
        q.head = { ...q.head, turn: x.gaze + .25 * (q.head.turn || 0) };
      }
    } else {
      q = walking(x, t, clock - (x.lastStep ?? clock), x.led ? null : height);
      x.lastStep = clock;
      const m = x.lead || x.pairOf;
      if (m) {
        const a = clamp(turnTo(x.h, Math.atan2(m.e - x.e, m.n - x.n)), -1, 1);
        q.head.turn = q.head.turn * .4 - .55 * a * ss(.3, .8, Math.sin(t * .35 + x.r[2] * 6));
      }
    }
    if (x.open > .02) shade(x.J, q, ss(0, .6, x.open));
    return q;
  };
  for (const x of P) if (x.lead) x.lead.pairOf = x;

  /** Move the walkers: keep a loose lane, look ahead, go round people, never through them. */
  const CELL = 3.2, cell = new Map(), round = [], spot = (e, n) => Math.floor(e / CELL) * 65536 + Math.floor(n / CELL);
  /** Everybody within 3 m of a place, and a few more: people look only at those about them. Gives the same list again each time, so use it at once. */
  const about = (e, n) => { round.length = 0; const k = spot(e, n); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = cell.get(k + i * 65536 + j); if (L) for (const y of L) round.push(y); } return round; };
  function walk(dt0, live, wet) {
    cell.clear(); for (const x of live) if (!(x.d > 175) || x.cross) { const k = spot(x.e, x.n), L = cell.get(k); if (L) L.push(x); else cell.set(k, [x]); } const every = dt0 > 0.027 ? 2 : 3;
    const more = others(); for (const x of live) { if (x.fall) { tumble(x, dt0, falls); continue; } if (x.still || x.led /* somebody else moves them: src/improve/platform.js */ || (x.d > 170 && !x.cross)) continue;
      const dt = Math.min(0.08, dt0 + (x.owed || 0)); if (x.d > 55 && !x.cross && (frame + x.id) % every) { x.owed = dt; continue; } x.owed = 0; /* far off a step is taken in every third picture only, that much longer: nobody can see it there */ const rush = wet > 0.35 && x.open < 0.5 ? 1.4 : wet > 0.35 ? 0.95 : 1, d = x.dir; let want = x.v0 * rush * (1 + 0.06 * Math.sin(x.t0 + clock * 0.37 + x.r[0] * 6)), lane = -d * x.lane + 0.12 * x.wide * Math.sin(clock * 0.11 * (0.6 + x.r[1]) + x.r[2] * 6); // left of one's own way
      if (x.lead) { const L = x.lead, gap = (L.s - x.s) * d; if (L.dir !== d && x.wait <= 0) { x.dir = L.dir; x.reverse = true; } want = clamp(L.v + (gap - 0.1) * 0.9, 0, x.v0 * 1.5); lane = L.off + 0.62 * x.side; if (Math.abs(lane) > x.wide / 2 + 0.12) { lane = L.off - 0.62 * x.side; if (Math.abs(lane) > x.wide / 2 + 0.12) { lane = L.off; want = clamp(L.v + (gap - 0.8) * 0.9, 0, x.v0 * 1.5); } } }
      let push = 0, shoulder = 0; for (const y of about(x.e, x.n)) { if (y === x) continue; const re = y.e - x.e, rn = y.n - x.n, D = re * re + rn * rn; if (D > 7.5) continue; const fe = x.de * d, fn = x.dn * d, ah = re * fe + rn * fn, sd = re * fn - rn * fe, mate = y === x.lead || y === x.pairOf; if (mate && Math.abs(ah) < 0.9 && Math.abs(sd) > 0.45) continue; const opp = !y.still && (y.de * y.dir * fe + y.dn * y.dir * fn) < 0, room = 0.66 + 0.3 * Math.max(x.open, y.open) + 0.2 * Math.min(x.open, y.open);
        // Both people keep left when directly opposed. Stay out until the
        // other shoulder has cleared, instead of cutting back at the meeting.
        const lateral = Math.abs(sd), away = lateral < .07 ? -1 : -Math.sign(sd);
        if (ah > -.42 && ah < 2.45 && lateral < room + .2 && !mate) {
          const close = ss(2.45, .55, ah) * ss(-.42, 0, ah) * ss(room + .2, room - .24, lateral);
          if (close > Math.abs(shoulder)) shoulder = close * away;
          if (!x.cross && ah > 0 && (opp || y.still)) want *= 1 - .27 * close;
        }
        if (ah > -.32 && ah < (opp ? 2.7 : 1.95) && lateral < room) {
          push += away * (room - lateral) * 1.65 / (.5 + Math.max(0, ah));
          if (ah > .05 && !opp && ah < 1.15) want = Math.min(want, Math.max(.12, (y.still ? 0 : y.v) + (ah - .62) * 1.6));
          if (ah > .05 && ah < .62 && lateral < .5) want = Math.min(want, .12);
        }
      }
      x.shoulder = lerp(x.shoulder || 0, shoulder, Math.min(1, dt * 6));
      for (const y of more) { const re = y.e - x.e, rn = y.n - x.n, ah = (re * x.de + rn * x.dn) * d, sd = (re * x.dn - rn * x.de) * d; if (ah > -0.2 && ah < 1.8 && Math.abs(sd) < 0.8) { push += (sd > 0 ? -1 : 1) * (0.8 - Math.abs(sd)) * (1.5 / (0.5 + Math.max(0, ah))); if (ah < 0.8 && Math.abs(sd) < 0.5) want = Math.min(want, 0.1); } }
      // Two who meet where there is room for one: after a moment they turn their shoulders and squeeze past.
      if (want < 0.3 && x.wait <= 0) x.tight = Math.min(3, (x.tight || 0) + dt); else x.tight = Math.max(0, (x.tight || 0) - dt * 0.6); const slim = x.tight > 1; if (slim && want < 0.6) want = 0.6;
      if (x.cross) want = x.wait > 0 ? 0 : x.cross.on.step(x.cross, x.s, d, want, dt); if (want > 0.05 && x.cross ? x.cross.on.body(x.s, d, x.cross) : want > 0.05 && busy(x.e + x.de * d * 0.75, x.n + x.dn * d * 0.75)) want = 0;
      const o0 = x.off, goal = x.hi === undefined ? clamp(lane + d * push * 1.1, -x.wide / 2 - 0.15, x.wide / 2 + 0.15) : clamp(lane + d * push * 1.1, x.lo - (slim ? 0.25 : 0), x.hi + (slim ? 0.25 : 0)), step = clamp(goal - x.off, -1, 1) * Math.min(1, dt * 2.2) * clamp(0.25 + x.v); x.off += clamp(step, -0.55 * dt, 0.55 * dt); x.wait -= dt; if (x.wait > 0 || x.reverse) want = 0; else { if (!x.loop) want = Math.min(want, 0.2 + Math.sqrt(2.4 * Math.max(0, d > 0 ? x.T.len - x.s : x.s))); /* slower before turning round */ if (want > 0.3) { let y0 = height(x.e, x.n); for (let f = 0.07; f < 0.3 + x.v * 0.5; f += 0.07) { const q = x.T.at(clamp(x.s + d * f, 0, x.T.len)), qe = q.e + q.dn * x.off, qn = q.n - q.de * x.off, y1 = height(qe, qn), o1 = x.off + clamp(goal - x.off, -0.55, 0.55) * Math.min(1, f / Math.max(0.3, x.v)); /* and along the way he is drifting: whoever moves aside used to see the wall only when he touched it */ if (x.bar(qe, qn) || Math.abs(y1 - y0) > 0.24 || x.bar(q.e + q.dn * o1, q.n - q.de * o1)) { want = 0.3; break; } y0 = y1; } } } x.v += clamp(want - x.v, -2.6 * dt, 1.3 * dt); const s0 = x.s, e0 = x.e, n0 = x.n; x.s += x.v * dt * d;
      if (x.loop) x.s = ((x.s % x.T.len) + x.T.len) % x.T.len; else if ((x.s <= 0 && d < 0) || (x.s >= x.T.len && d > 0)) { x.s = clamp(x.s, 0, x.T.len); x.dir = x.s <= 0 ? 1 : -1; x.reverse = true; x.wait = 1.7 + 1.4 * x.r[6] + (x.cross ? 6 * x.r[7] : 0); x.v = Math.min(x.v, 0.25); } seat(x); const graze = (e, n) => !hard(e, n) && [1, -1].some((k) => !x.bar(e + x.dn * k * 0.3, n - x.de * k * 0.3)), /* the last few centimetres of the strip that is kept free beside a lane: whoever touches it steers back and walks on, a wall it is not */ bad = (e, n) => (x.bar(e, n) && !graze(e, n)) || Math.abs(height(e, n) - height(e0, n0)) > 0.24, no = () => { if (!bad(x.e, x.n)) return false; if (Math.abs(height(x.e, x.n) - height(e0, n0)) > 0.24) return true; /* off or onto a high edge: never, however narrow */ for (const f of [0.06, 0.1]) { const q = x.T.at(clamp(s0 + d * f, 0, x.T.len)); if (bad(q.e + q.dn * x.off, q.n - q.de * x.off)) return true; } return false; }; /* a sliver a few centimetres wide is a crumb of the map, not a wall */ /* a wall or a drop, not a kerb */ if (no()) { const f = x.off; x.off = o0; seat(x); if (no()) x.off = f; } // the step aside was the trouble: straight on
      seat(x); if (no()) { x.s = s0; x.off = o0; const q = x.T.at(clamp(s0 + d * 0.35, 0, x.T.len)); let done = false; for (const k of [1, -1, 2, -2, 3, -3]) { const off = o0 + k * 0.28; if (Math.abs(off) < x.wide / 2 + 0.5 && !x.bar(q.e + q.dn * off, q.n - q.de * off)) { x.off += Math.sign(k) * 0.5 * dt; done = true; break; } } x.v = Math.min(x.v, 0.25); x.stop += dt; if ((!done || x.stop > 4) && !(x.cross?.got?.size)) { x.dir = -d; x.reverse = true; x.stop = 0; } seat(x); if (no()) { x.off = o0; seat(x); } } else x.stop = Math.max(0, x.stop - dt); const s2 = x.s, o2 = x.off;
      for (const y of about(x.e, x.n)) { if (y === x) continue; const re = x.e - y.e, rn = x.n - y.n, D = Math.hypot(re, rn), min = (x.tight > 1 || y.tight > 1 ? 1.75 : 2.1) * BODY - 0.02; if (D < min && D > 1e-3) { const g = (min - D) * (y.still ? 1 : 0.5) / D, pe = re * g, pn = rn * g; x.s += clamp(pe * x.de + pn * x.dn, -0.6 * dt, 0.6 * dt); x.off += clamp(pe * x.dn - pn * x.de, -0.7 * dt, 0.7 * dt); x.s = clamp(x.s, 0, x.T.len); } } seat(x); if (no()) { x.s = s2; x.off = o2; seat(x); } // nobody is pushed up a wall or into one
      aside_(x, dt);
      const ve = (x.e - e0) / dt, vn = (x.n - n0) / dt;
      const face = x.reverse ? Math.atan2(x.de * x.dir, x.dn * x.dir)
        : Math.hypot(ve, vn) > .18 ? Math.atan2(ve * .5 + x.de * x.dir * x.v, vn * .5 + x.dn * x.dir * x.v) : x.h;
      const delta = turnTo(x.h, face), rate = x.reverse ? 1.95 : 2.6;
      x.h += clamp(delta, -rate * dt, rate * dt);
      if (x.reverse && Math.abs(delta) < .24) x.reverse = false;
      x.y = lerp(x.y ?? height(x.e, x.n), height(x.e, x.n), Math.min(1, dt * 9)); }
  }
  let clock = 0; const cam = new THREE.Vector3(), dirv = new THREE.Vector3();
  /** Full figure for someone close by; made on first need, a few kept. */
  function full(x, q) { const sig = (q.curl || []).join() + (q.phone ?? ''); let c = close.get(x.id); if (c && c.sig !== sig) { drop(x.id); c = null; } if (!c) { const b = buildBody(x.rec, 'near', { curl: q.curl, phone: q.phone, nobag: x.nobag, seated: SEATED.has(x.pose), nocloth: false }), k = pack([{ q: b, id: x.id }]); k.g.index.array.set(k.all); k.g.setDrawRange(0, k.all.length); const m = wear(new THREE.Mesh(k.g, mat)); m.name = 'person near'; c = { m, sig, tris: b.tris }; if (b.cloth) { c.at = b.cloth[0]; c.drape = new Drape(x.rec, x.J, outlineOf(x.rec), weights(x.J)); c.we = k.g.attributes.weights; k.g.attributes.position.setUsage(THREE.DynamicDrawUsage); k.g.attributes.normal.setUsage(THREE.DynamicDrawUsage); } close.set(x.id, c); } c.used = frame; return c; }
  /** The free end of a sari close by: real cloth, worked out in the person's own space. One spare bone only turns it and sets it down. */
  function flow(x, c, q, dt) {
    const D = c.drape, g = c.m.geometry, turn = c.h === undefined ? 0 : turnTo(c.h, x.h), fresh = c.seen === undefined || frame - c.seen > 20 || Math.hypot(x.e - c.e, x.n - c.n) > 0.6; if (fresh) { D.settle(out, 14); const B4 = g.attributes.joints.array, W4 = g.attributes.weights.array; for (let i = c.at * 4; i < (c.at + D.pos.length / 3) * 4; i += 4) { B4[i] = NB - 1; W4[i] = 255; W4[i + 1] = W4[i + 2] = W4[i + 3] = 0; } g.attributes.joints.needsUpdate = g.attributes.weights.needsUpdate = true; } else if (dt > 0) { const de = x.e - c.e, dz = -(x.n - c.n), co = Math.cos(x.h), si = Math.sin(x.h); D.c.carried(turn, [co * de + si * dz, x.y - c.y, -si * de + co * dz]); const gust = 0.5 + 0.5 * Math.sin(clock * 0.7 + x.t0) * Math.sin(clock * 0.23 + x.t0 * 2), wx = 0.9 * gust * Math.cos(x.h), wz = 0.9 * gust * Math.sin(-x.h); D.step(out, dt, { n: dt > 0.03 ? 6 : 4, wind: [wx, 0, wz] }); }
    c.h = x.h; c.e = x.e; c.n = x.n; c.y = x.y; c.seen = frame; const P = g.attributes.position, N = g.attributes.normal; P.array.set(D.pos, c.at * 3); for (let i = 0, k = c.at * 4; i < D.nor.length; i += 3, k += 4) { N.array[k] = D.nor[i] * 127; N.array[k + 1] = D.nor[i + 1] * 127; N.array[k + 2] = D.nor[i + 2] * 127; } P.needsUpdate = N.needsUpdate = true; void q;
  }
  const drop = (id) => { const c = close.get(id); root.remove(c.m); c.m.geometry.dispose(); close.delete(id); };

  /** Is this person out now? Fewer at night, in the rain mostly those with a roof or an umbrella. Nobody appears or vanishes in plain sight. */
  const present = (x) => { if (x.led) return (x.out = !x.gone); if (x.away || x.lead?.away) { if (x.out) x.cross?.on.leave(x.cross); return (x.out = false); } if (fresh <= 0 && x.out !== undefined && (frame + x.id) % 8) return x.out; /* asked eight times a second at least: rain and night come slowly */ const y = x.lead || x, dry = y.wantsBrolly || y.shelter || y.pairOf?.wantsBrolly, want = y.rank < amount * lerp(1, night, AIR.night.value) * lerp(1, dry ? 0.92 : rainy, ss(0.25, 0.6, AIR.rain.value)); if (want !== x.out && (x.out === undefined || fresh > 0 || !x.shown || x.d > 48) && !(x.cross?.got?.size) && !x.fall) { x.out = want; if (!want) x.cross?.on.leave(x.cross); } return x.out; }; let fresh = 2;
  function update(dt, camera) { fresh--; const more = wider();
    const T0 = performance.now(); dt = Math.min(dt, 0.08); clock += dt; frame++; const wet = AIR.rain.value; camera.getWorldPosition(cam); camera.getWorldDirection(dirv); const live = P.filter(present); if (dt > 0) walk(dt, live, wet);
    const half = Math.tan((camera.fov || 90) * Math.PI / 360), edge = Math.cos(Math.atan(half * Math.hypot(1, camera.aspect || 1)) + 0.1), least = Math.min(0.2, edge); /* outside the picture by 6 degrees and more: from 20 m on not even a shadow is seen */ const list = []; for (const x of live) { const dx = x.e - cam.x, dz = -x.n - cam.z, dy = x.y + 1 - cam.y; x.d = Math.hypot(dx, dy, dz); if (x.d > far * more) continue; const ahead = dx * dirv.x + dy * dirv.y + dz * dirv.z; if (x.d > 9 && ahead < x.d * (x.d > 20 ? edge : least)) continue; list.push(x); const want = x.fall ? 0 : (wet > 0.35 && x.wantsBrolly && wet > 0.3 + 0.3 * x.r[9]) || (x.sun && AIR.night.value < 0.4) ? 1 : 0; x.open += clamp(want - x.open, -dt * (x.fall ? 9 : 1.6), dt * 1.6); } for (const x of live) if (x.d > far * more) x.open = wet > 0.5 && x.wantsBrolly ? 1 : x.sun ? 1 : 0; list.sort((a, b) => a.d - b.d);
    let made = 0, nearN = 0; const show = []; stats.near = stats.mid = stats.far = 0; let tris = 0;
    for (const x of list) { const lod = x.d < (RICH.on ? midFull : midAt) * more * (x.low ? 0.92 : 1.05) ? 1 : 2; x.low = lod === 2; let q = null; if (lod === 1 || (frame + x.id) % 3 === 0 || !x.set || !x.shown) { const t = clock + x.t0; q = now(x, t); looseParts(x, q, t); const sol = solve(x.J, q, out); write(x, sol, out); x.set = true; }
      if (nearN < near * more && x.d < nearAt * more * (close.has(x.id) ? 1.12 : 1) && q) { const have = close.get(x.id); if (have || !made) { if (!have) made = 1; const c = full(x, q); c.m.visible = true; if (c.drape) flow(x, c, q, dt); nearN++; stats.near++; tris += c.tris; if (x.open > 0.03 && x.parts[2] !== undefined) { show.push(x.parts[2]); } continue; } }
      show.push(lod === 2 && x.d > (RICH.on ? FEW_FULL : FEW_AT) * more ? x.few : x.parts[lod - 1]); lod === 1 ? stats.mid++ : stats.far++; if (x.open > 0.03 && x.parts[2] !== undefined) { show.push(x.parts[2]); } }
    for (const x of P) x.shown = false; for (const x of list) x.shown = true; for (const [id, c] of close) if (c.used !== frame) { c.m.visible = false; if (frame - c.used > 600 || close.size > near * more + 6) drop(id); }
    if (show.length !== key.length || show.some((p, i) => p !== key[i])) { key = show; const I = K.g.index; let k = 0; for (const p of show) { const [a, l] = K.ranges[p]; I.array.set(K.all.subarray(a, a + l), k); k += l; } I.clearUpdateRanges(); I.addUpdateRange(0, k); I.needsUpdate = true; K.g.setDrawRange(0, k); stats.drawn = k / 3; } stats.triangles = tris + (stats.drawn || 0); many.visible = show.length > 0; tex.needsUpdate = true; stats.ms = lerp(stats.ms, performance.now() - T0, 0.05);
  }
  /** Something moves through the street: b = {e, n, c, s, l, w} its box, v its speed along (c, s), below 0 when it goes backwards. soft: a person who runs, not a vehicle.
   *  Tells who leapt aside or was bumped into: [{x, how: 'hop' | 'toss' | 'reel', v}]. */
  function bump(b, v, soft = false) {
    const out = [], fast = Math.abs(v), way = Math.sign(v) || 1, de = b.c * way, dn = b.s * way, reach = b.l + fast * 0.7 + 1.2; if (fast < 0.4) return out;
    for (const x of P) { if (!x.out) continue; const re = x.e - b.e, rn = x.n - b.n; if (Math.abs(re) > reach || Math.abs(rn) > reach) continue; const f = re * de + rn * dn, s = re * dn - rn * de, side = Math.abs(s) < 0.04 ? (x.id % 2 ? 1 : -1) : Math.sign(s), k = x.fall?.k; if (Math.abs(x.y - (x.fall?.alt || 0) - height(b.e, b.n)) > 1.4) continue; const on = { de, dn, v: fast, side };
      if (Math.abs(f) < b.l + 0.2 && Math.abs(s) < b.w + 0.2) { if (soft) { if (!x.fall && fast > 2.2 && f > 0) { x.cross?.on.leave(x.cross); stagger(x, on, falls); out.push({ x, how: 'reel', v: fast }); } continue; } if (k === 'fly' || k === 'hop' || (k === 'sit' && x.fall.t < 0.5)) continue; if (fast < 1.6 && !x.fall && !SEATED.has(x.pose)) { x.cross?.on.leave(x.cross); if (hop(x, on, falls, 0.8)) out.push({ x, how: 'hop', v: fast }); continue; } x.cross?.on.leave(x.cross); toss(x, on, falls); out.push({ x, how: 'toss', v: fast }); continue; }
      if (soft || x.fall || SEATED.has(x.pose) || f < b.l || f > b.l + fast * 0.42 + 0.35 || Math.abs(s) > b.w + 0.32) continue; if (clock - (x.sawAt ?? -99) > 3) x.quick = Math.random() < (fast < 4 ? 0.95 : fast < 8 ? 0.62 : 0.4); x.sawAt = clock; if (!x.quick) continue; let seen = true; for (let d = b.l + 0.3; d < f && seen; d += 0.4) seen = !hard(b.e + de * d + dn * s, b.n + dn * d - de * s); if (!seen) continue; /* a wall between: no need to jump */
      x.cross?.on.leave(x.cross); if (hop(x, on, falls, Math.max(0.9, b.w + 0.5 - Math.abs(s) + 0.25))) out.push({ x, how: 'hop', v: fast }); else x.quick = false; } return out;
  }
  return { bump, street, /** Heads that see stars: [[x, y, z], ...] */ dizzy() { const L = []; for (const x of P) if (x.fall && x.out && dazed(x)) { const t = x.fall.k === 'up' ? x.fall.t : 0, h = lerp(0.98, 1.3, clamp(t / 0.5)) * x.J.s, back = 0.1; L.push([x.e - Math.sin(x.h) * back, x.y + h, -(x.n - Math.cos(x.h) * back)]); } return L; }, get fallen() { return P.filter((x) => x.fall); }, update, setAmount: (k) => { amount = clamp(k); fresh = 2; }, rethink() { fresh = 2; }, root, people: P, stats };
}
import { skeleton as boneless } from './pose.js';
