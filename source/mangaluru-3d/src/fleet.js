// Draws the traffic: turns the boxes from traffic.js into vehicles with rolling, steering wheels.
// Works for any place: it only needs a height(e, n) function, a fleet list and a parking list.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { make, assemble } from './vehicle/index.js';
import { Q } from './vehicle/hull.js';
import { thin } from './fine.js';
import { LEAN, light as slim, weld, pack, settle, drop, coarse } from './lean.js';
import { AIR } from './reveal.js';
import { crewMaterial, RIDERS, TONES } from './people/riders.js';
import { SHELTER } from './people/cross.js';
import { curtains, curtainMats } from './vehicle/curtain.js';
import { Herds } from './vehicle/herd.js';
import { lesser } from './vehicle/lesser.js';
import { Traffic, FLEET, crowdFleet, busy, parking, boxOf, AROUND, MOST } from './traffic.js';

const FAR = LEAN.on ? 0.42 : 0.34, FULL = LEAN.on ? FAR : 1, NEAR_AT = 24, TINY_AT = LEAN.on ? 28 : 65, SLIM = LEAN.on ? 0.14 : 0.09, SEEN = LEAN.on ? 150 : 260, SEEN_MOVING = LEAN.on ? 230 : 420, TICK = LEAN.on ? 1 / 30 : 1 / 60, // phones: beyond TINY_AT metres a light model loses every bit narrower than SLIM metres
  LESS = [[0.25, 0.022], [0.06, 0.08], [0.02, 0.2, true]], LESS_AT = [35, 90, 200], // computers: the light shape with a quarter of its triangles from 35 m, a very plain one from 90 m, a block with its colours from 200 m; corners move by at most so many metres, less than one point of the picture
  WHOLE = typeof location === 'object' && ['bake', 'now'].some((k) => new URLSearchParams(location.search).has(k)), // things are taken out of the finished city: nothing may be missing because the camera looks elsewhere
  mats = new Set();
const depthMats = new Map();
/** Shadow that lets light through glass and open sides. */
function depthFor(mat) { const map = mat.map; if (!depthMats.has(map)) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.75, side: THREE.DoubleSide }); d.userData = { layer: 'traffic', key: 'vdepth' }; depthMats.set(map, d); } return depthMats.get(map); }
export function dress(o) { o.traverse((m) => { if (m.userData.crew) { m.customDepthMaterial = depthFor(m.material); return; } if (!m.isMesh || m.userData.plain) return; m.material.userData.layer = 'traffic'; mats.add(m.material); if (!m.material.transparent) { m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depthFor(m.material); } }); return o; }
const meshes = (g) => { const a = []; g.traverse((m) => m.isMesh && a.push(m)); return a; };

/** A vehicle with two mesh densities behind one set of materials. */
const models = new Map(); // one model per kind and dress; every copy on the road shares its shapes and pictures
export function lodVehicle(kind, o) { let r; for (const c = lodSteps(kind, o); !(r = c.next()).done;) ; return r.value; }
function* lodSteps(kind, o) {
  const k = kind + JSON.stringify(o); let m = models.get(k), g, f;
  if (!m) { Q.k = FULL; g = make(kind, o); Q.k = 1; yield null; Q.k = FAR; f = make(kind, o); Q.k = 1; unused(f, g); models.set(k, (m = { near: g.userData.model, far: f.userData.model, color: '#' + g.userData.mats.body.color.getHexString() })); yield null; } else { g = assemble(m.near, { color: m.color }); f = assemble(m.far, { color: m.color }); }
  const a = meshes(g), b = meshes(f); a.forEach((q, i) => { q.geometry = q.userData.near = slim(q.geometry); q.userData.far = slim(b[i].geometry); }); g.userData.meshes = a; g.userData.lod = 1; return dress(g);
}
const setLod = (g, near) => { if (g.userData.lod === near) return; g.userData.lod = near; for (const m of g.userData.meshes) m.geometry = near ? m.userData.near : m.userData.far; };

/** The light shape is shown with the drawings of the close one, so its own can go. */
const unused = (f, g) => { const a = f.userData.model.atlas; if (a !== g.userData.model.atlas) drop(a.c, a.m); };
/** Body and wheels as one geometry (for parked vehicles), plus the glass. People: part of the body in the light models, a third piece in the detailed ones. */
const thins = new WeakMap(), slimmer = (g) => { let t = thins.get(g); if (!t) thins.set(g, (t = LEAN.on ? coarse(thin(g, SLIM), 0.085) : thin(g, SLIM))); return t; }, stills = new WeakMap();
export function still(g) { const v = g.userData.model; let s = stills.get(v); if (s) return s; stills.set(v, (s = {})); g.updateMatrixWorld(true); const solid = [], glass = [], inv = g.matrixWorld.clone().invert(); let crew = null; g.traverse((m) => { if (!m.isMesh) return; if (m.userData.crew) { if (m.geometry.attributes.position.count > 2) crew = m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)); return; } const q = m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)); (m.material.transparent ? glass : solid).push(q.index ? q.toNonIndexed() : q); }); return Object.assign(s, { solid: pack(weld(mergeGeometries(solid))), glass: glass.length ? pack(weld(mergeGeometries(glass))) : null, crew: crew && pack(weld(crew)) }); }

/** Sit a vehicle on the ground: height, pitch and roll from the points under its wheels. */
export function seat(g, e, n, h, ground, two) {
  const { axle, W } = g.userData, fx = Math.sin(h), fy = Math.cos(h), a = -axle[0], b = -axle[1], w = two ? 0.1 : W * 0.42;
  const F = ground(e + fx * a, n + fy * a), R = ground(e + fx * b, n + fy * b), l = ground(e - fy * w, n + fx * w), r = ground(e + fy * w, n - fx * w);
  g.position.set(e, (F * -b + R * a) / (a - b) + 0.012, -n); g.rotation.set(Math.atan2(F - R, a - b), -h, two ? 0 : Math.atan2(r - l, 2 * w), 'YXZ');
}

const PAINT = { suv: ['#d9dbdb', '#7c1a1e'], hatch: ['#c9cbcc', '#b2161c'], sedan: ['#dadcdc'], bigsuv: ['#23262b'], tall: ['#c7c9ca'], ...TONES };
const DRESS = { // back: people on the back seat of an auto
  auto: [{ back: 1 }, { back: 2, band: '#24508f', name: 'ಶ್ರೀ ಗುರು', word: 'NAMMA AUTO', rear: 'KEEP DISTANCE' }, { band: '#1f7040', name: 'ಅಮ್ಮ', word: 'KUDLA', trim: '#e7e2d2' }, { back: 3, look: 0.35 }, { back: 1, band: '#7c2c86', name: 'ಸಾಯಿ ಕೃಪಾ' }],
...Object.fromEntries(Object.entries(RIDERS).map(([k, l]) => [k, l.map((o) => ({ rider: true, ...o }))])),
};

const CLOSE = 30; // metres within which one is a full model with turning wheels
export function buildFleet(scene, { height, soft = height, EDGE, LAMPS, level = 'auto', hour = 12, near = null }) { // near = [e, n, metres]: only what stands or drives there is built now, the rest by later() while the page is already open
  const parked = parking(EDGE, LAMPS), boxes = [...parked.map((p) => Object.assign(boxOf(p.e, p.n, p.h, p.L, p.W), { of: p })), SHELTER], T = new Traffic(crowdFleet(MOST), boxes), root = new THREE.Group(); root.name = 'traffic'; scene.add(root); const herds3 = new Herds(scene, root, { all: WHOLE });
  const hang = (to, L) => { const k = curtains(); k.position.z = -L / 2; to.add(k); return k; }; for (const m of curtainMats()) mats.add(m);
  // ---- moving: full models only close by, handed from one vehicle to the next; the rest are light copies, one herd per kind and dress
  const seen = {}, kinds = new Map(), cars = T.cars, want = { level, hour, share: 1, n: 0 };
  const movers = cars.map((c) => {
    const i = (seen[c.kind] = (seen[c.kind] ?? -1) + 1), o = { color: PAINT[c.kind]?.[i % PAINT[c.kind].length], v: DRESS[c.kind]?.[i % DRESS[c.kind].length] }, key = c.kind + JSON.stringify(o); let K = kinds.get(key); if (!K) kinds.set(key, (K = { kind: c.kind, o, idle: [], n: 0, all: 0 })); K.all++;
    const P = new THREE.Object3D(), body = new THREE.Object3D(); P.add(body); P.userData = { body }; return { c, K, g: P, far: P, E: { m: P.matrix, cast: false }, own: null, pitch: 0, lean: 0, d: 0, hidden: true };
  });
  let env3 = null; const shine = () => { if (env3) for (const q of mats) if (!q.envMap) q.envMap = env3; }; // what is built later reflects the street too
  const dressed = (I) => { I.material.userData.layer = 'traffic'; mats.add(I.material); };
  /** One herd, moving or parked. light: { solid, glass }, near: the same in full for those close by. */
  function herdOf({ light, near = null, nearAt = 0, crew = null, mats: { body: B, glass: G }, max, U, seen, two = false, tint = false }) {
    const of = (q) => [[q.solid, B], [q.glass, G]], steps = near ? [{ to: nearAt, soft: two ? 0.8 : 1.5, mesh: [...of(near), [near.crew, crew]] }] : [], cast = [], H = { all: [] };
    if (LEAN.on) { steps.push({ to: TINY_AT, mesh: of(light) }, { to: seen, mesh: of({ solid: slimmer(light.solid), glass: light.glass }) }); cast.push({ to: TINY_AT, mesh: [light.solid, B] }); }
    else { const at = two ? LESS_AT.map((d) => d * 0.8) : LESS_AT; steps.push({ to: at[0], soft: 3, mesh: of(light) }, { to: at[1], soft: 6, mesh: of(light) }, { to: at[2], soft: 12, mesh: of(light) }, { to: seen, soft: 12, mesh: of(light) }); cast.push({ to: 26, mesh: [light.solid, B] }, { to: 60, mesh: [light.solid, B] }, { to: 170, mesh: [light.solid, B] }); }
    const h = herds3.add({ steps, cast, max, r: Math.hypot(U.L, U.W, Math.max(U.H, two ? 1.8 : 0)) / 2 + 0.2, up: U.H / 2, tint, make: (I) => { I.receiveShadow = true; if (!I.material.transparent) I.customDepthMaterial = depthFor(I.material); } }); for (const q of [...h.steps, ...h.cast]) H.all.push(...q.I); H.h = h;
    if (!LEAN.on) { const L = h.steps.slice(-3); lesser(light.solid, LESS).then((x) => { L.forEach((q, i) => q.I[0].geometry.setIndex(x[i])); h.cast[1].I[0].geometry.setIndex(x[0]); h.cast[2].I[0].geometry.setIndex(x[1]); herds3.stir(); }).catch(() => {}); if (light.glass) lesser(light.glass, LESS).then((x) => L.forEach((q, i) => q.I[1]?.geometry.setIndex(x[i]))).catch(() => {}); }
    return H;
  }
  function* kindSteps(K) {
    const first = yield* lodSteps(K.kind, K.o); root.add(first); first.visible = false; if (K.kind === 'auto') first.userData.hood = hang(first.userData.body, first.userData.L); lone(first); K.idle.push(first);
    yield null; const M = models.get(K.kind + JSON.stringify(K.o)), q = still(assemble(M.far, { color: M.color })); yield null; const U = assemble(M.near, { color: M.color }).userData; // light shape, but the close model's pictures: the light one's are thrown away
    K.U = { ...first.userData, lit: U.lit };
    K.herd = herdOf({ light: q, mats: U.mats, max: K.all, U: K.U, seen: SEEN_MOVING }); for (const I of K.herd.all) dressed(I); K.far = [{ geometry: q.solid }]; // also the shape of the ghosts in the race
    for (const m of movers) if (m.K === K) Object.assign(m.far.userData, K.U, { body: m.far.userData.body }); shine(); K.ready = true;
  }
  /** Close by a full model is drawn, but the light shape casts its shadow: the same to the eye for a fifth of the work. */ const lone = (g) => { if (!LEAN.on) for (const q of g.userData.meshes) q.castShadow = false; };
  const full = (m) => { const K = m.K; let g = K.idle.pop(); if (!g) { g = lodVehicle(K.kind, K.o); lone(g); if (K.kind === 'auto') g.userData.hood = hang(g.userData.body, g.userData.L); root.add(g); if (env3) for (const q of g.userData.meshes) q.material.envMap = env3; } m.own = m.g = g; g.userData.onCar?.(m.c); g.visible = true; }, light = (m) => { m.own.visible = false; m.K.idle.push(m.own); m.own = null; m.g = m.far; };
  // ---- parked: bikes as instances, everything else one mesh plus glass
  const herds = {}, P = new THREE.Group(), tones = ['#17181b', '#8e1c1e', '#1f3f8c', '#3b3d40', '#c9c9c6', '#5b1630', '#24507a', '#b5451c', '#101114', '#7d7f82'], O = new THREE.Object3D(); root.add(P); const lodded = [], hoods = [], cabins = []; // cabins: the light inside parked buses that stand with it on
  const DRIVERLESS = { driver: false }; for (const p of parked) { p.dress = p.two ? null : { color: p.color, ...(p.v || {}), ...(p.kind === 'auto' || p.kind === 'eauto' ? {} : { crew: false }), v: p.kind === 'auto' || p.kind === 'eauto' ? { ...(p.empty ? DRIVERLESS : {}), ...(p.kind === 'auto' ? DRESS.auto[(p.i || 0) % DRESS.auto.length] : {}), back: 0 } : p.v }; (herds[p.kind + (p.two ? '' : JSON.stringify(p.dress))] ||= []).push(p); }
  // Every parked vehicle is a copy in a herd: a detailed one close by, a light one further off, none out of sight.
  let lx = 1e9, lz = 1e9; const flocks = [];
  function* flockSteps(list) {
    const { kind, two, dress: o } = list[0]; Q.k = FULL; const g = make(kind, two ? { color: '#ffffff' } : o); if (two) g.userData.mats.body.color.set('#ffffff'); else if (o.v?.lights && kind.startsWith('bus')) { const { uCab, uInZ, uTZ, uHL } = g.userData.lit, z = g.userData.L / 2; cabins.push(uCab); uInZ.value.x -= z; uInZ.value.y -= z; uTZ.value -= z; for (const h of uHL.value) h.z -= z; } /* the light is measured from the front of the vehicle; in these copies the shape is counted from its middle */ Q.k = 1; yield null; const near = still(g); yield null; Q.k = FAR; const f = make(kind, two ? {} : o); Q.k = 1; yield null; const far = still(f); unused(f, g); yield null;
    const B = g.userData.mats.body, W = g.userData.mats.glass, H = herdOf({ light: far, near, nearAt: two ? 11 : NEAR_AT, crew: near.crew && crewMaterial(kind, true), mats: g.userData.mats, max: list.length, U: g.userData, seen: SEEN, two, tint: two }); for (const I of H.all) dressed(I);
    const A = [[near.solid, B], [near.glass, W], [near.crew, near.crew && H.h.steps[0].I.at(-1).material]].filter(([q]) => q).map(([geometry, material]) => ({ geometry, material, castShadow: !material.transparent, customDepthMaterial: material.transparent ? undefined : depthFor(material), renderOrder: material.transparent ? 2 : 0 })); yield null; // what a single one is made of, for src/game/crash
    const M = list.map((p) => { const at = p.y === undefined ? height : () => p.y; /* on a floor of its own */ if (two) { const a = p.h, f = [Math.sin(a), Math.cos(a)], q = Math.atan2(at(p.e + f[0] * 0.65, p.n + f[1] * 0.65) - at(p.e - f[0] * 0.65, p.n - f[1] * 0.65), 1.3); O.position.set(p.e, at(p.e, p.n) + 0.012, -p.n); O.rotation.set(q, -a, 0.15 + ((p.i * 13) % 7 - 3) * 0.006, 'YXZ'); } else { O.userData = g.userData; seat(O, p.e, p.n, p.h, at); }
      if (!two) { const r = new THREE.Object3D(); r.userData = g.userData; seat(r, p.e, p.n, p.h, p.y === undefined ? height : () => p.y); r.updateMatrixWorld(true); lodded.push(r); } // keeps rain off and out
      O.updateMatrix(); if (kind === 'auto') { const h = new THREE.Group(); hang(h, g.userData.L); h.applyMatrix4(O.matrix); P.add(h); hoods.push({ h, p }); } return { m: O.matrix.clone(), c: new THREE.Color(two ? tones[(p.i * 7) % tones.length] : '#fff'), p }; });
    for (const q of M) if (!two) q.c = null; H.h.items = M; flocks.push({ A, M }); shine(); lx = 1e9;
  }
  const cam = new THREE.Vector3(); let down = false;
  function sortNear(camera) { camera.getWorldPosition(cam); const wet = AIR.screen.value > 0.03; if ((cam.x - lx) ** 2 + (cam.z - lz) ** 2 < 1 && wet === down) return; lx = cam.x; lz = cam.z; down = wet; for (const { M } of flocks) for (const q of M) q.off = !!(q.p.away || q.p.alone); for (const { h, p } of hoods) h.visible = wet && !p.away && !p.alone && Math.hypot(p.e - cam.x, -p.n - cam.z) < 90; herds3.stir(); }
  if (LEAN.on) T.spare = true;
  let frame = 0;
  function pose(m, dt) {
    const { c, g } = m; let e = c.e, n = c.n; if (c.glide) { e += Math.cos(c.h) * c.glide; n -= Math.sin(c.h) * c.glide; c.glide *= Math.exp(-dt * 2.4); if (Math.abs(c.glide) < 0.02) c.glide = 0; } if (m.hidden) return; if (!m.K) g.visible = !c.out; if (c.out) return;
    if (m.K && !m.own && m.d > (LEAN.on ? 45 : 90) && (frame + c.id) % 4) { g.position.x = e; g.position.z = -n; g.rotation.y = -c.h; return; } // far off: the lie of the ground now and then, the place every time
    seat(g, e, n, c.h, c.hero ? height : soft, c.two);
    const k = 1 - Math.exp(-dt * 5), a = Math.max(-4, Math.min(2.5, c.a || 0)); m.pitch += (a * (c.two ? 0.006 : 0.0085) - m.pitch) * k; g.userData.body.rotation.x = m.pitch;
    if (c.two) { m.lean += (-Math.atan(c.v * c.v * Math.tan(c.steer) / c.wb / 9.8) - m.lean) * k; g.rotation.z = m.lean; } else { const roll = c.v * c.v * Math.tan(c.steer) / c.wb * 0.012; m.lean += (roll - m.lean) * k; g.userData.body.rotation.z = m.lean; }
    if (m.K && !m.own) return; for (const w of g.userData.wheels) { w.spin.rotation.x = -c.roll / w.r; if (w.front) w.steer.rotation.y = -c.steer; }
  }
  /** Metres within which vehicles really drive: past what the street lets you see, and as far as they are drawn from up high or through a long lens. */
  const reach = (camera) => (whole ? Infinity : LEAN.on ? 240 : Math.min(SEEN_MOVING + 10, 300 * Math.max(1, Math.min(1.5, 45 / (camera.fov || 45))) + Math.max(0, camera.position.y - soft(cam.x, -cam.z) - 15) * 3));
  function moving(dt, camera) {
    frame++; camera.getWorldPosition(cam); T.eye = { e: cam.x, n: -cam.z }; T.reach = reach(camera); const on = new Set(T.cars); const wet = AIR.screen.value > 0.03; for (const K of kinds.values()) if (K.herd) K.herd.h.items.length = 0;
    for (const m of movers) {
      const { c } = m; m.hidden = !m.K.ready || !on.has(c); m.d = Math.hypot(c.e - cam.x, c.n + cam.z); const show = !m.hidden && !c.out && m.d < SEEN_MOVING; if (m.own && (!show || m.d > CLOSE + 5)) light(m); else if (!m.own && show && m.d < CLOSE) full(m); if (!show) continue;
      pose(m, dt); m.g.updateMatrix(); m.E.m = m.g.matrix; m.E.cast = !!m.own; m.K.herd.h.items.push(m.E); if (m.own?.userData.hood) m.own.userData.hood.visible = wet;
    }
    herds3.stir(); if (frame % 20 === 1) movers.sort((a, b) => a.d - b.d); // nearest first, so their lights are drawn first
  }
  /** Every kind and every group of parked ones not built yet, the nearest to e, n first. */
  const todo = [...[...kinds.values()].map((K) => ({ steps: () => kindSteps(K), d: (e, n) => Math.min(...movers.filter((m) => m.K === K && T.cars.includes(m.c)).map((m) => Math.hypot(m.c.e - e, m.c.n - n)), 9e3) })), ...Object.values(herds).map((list) => ({ steps: () => flockSteps(list), d: (e, n) => Math.min(...list.map((p) => Math.hypot(p.e - e, p.n - n))) }))];
  function* build(e, n, r = Infinity) { while (todo.length) { let b = 0, d = Infinity; todo.forEach((q, i) => { const x = q.d(e(), n()); if (x < d) { d = x; b = i; } }); if (d > r) return; yield* todo.splice(b, 1)[0].steps(); yield root; } }
  let whole = false, since = 0; const count = (now) => { const b = busy(want.level, want.hour); T.jam = b.jam; want.n = Math.min(MOST, Math.round(FLEET.length * b.k * (whole ? 1 : AROUND) * want.share)); T.fill(cars, want.n, now); }; count(true);
  let left = 0; for (let i = 0; i < (near ? 90 : 240); i++) T.step(1 / 30); // start with traffic already spread out
  for (const _ of near ? build(() => near[0], () => near[1], near[2]) : build(() => 0, () => 0)) void _;
  return {
    /** The vehicles that `near` left out. e() and n(): where the player is. Yields the root after each finished kind, null in between. */ later: (e, n, r) => build(e, n, r), get missing() { return todo.length; }, /** Is one of those left out within r metres? */ waits: (e, n, r) => todo.some((q) => q.d(e, n) < r),
    T, movers, root, mats, flocks, herds: herds3, boxes, lodded, /** Sort the parked vehicles again: some were taken away (p.away) or came back. */ look() { lx = 1e9; },
    update(dt, camera) { left = Math.min(0.12, left + dt); while (left >= TICK) { T.step(TICK); left -= TICK; } if ((since += dt) > 0.6) { since = 0; count(); } moving(dt, camera); sortNear(camera); if (cabins.length) { const k = Math.max(0, AIR.dim.value - 0.25) / 0.75; for (const u of cabins) u.value = k; } },
    want, /** How busy: 'auto' follows the time of day, or 'light', 'normal', 'heavy', 'jam'. */ setTraffic(level) { want.level = level; count(); }, setHour(h) { const jump = Math.abs(h - want.hour) > 1.5; want.hour = h; if (jump) count(); },
    /** Share of the vehicles a slower device draws, 0 to 1. */ setAmount(k) { if (k === want.share) return; want.share = k; count(true); },
    /** Everybody drives, however far off: for the map of where traffic slows down. */ setWhole(on) { if (whole === on) return; whole = on; count(); },
    pose, setEnv(t) { this.env = env3 = t; for (const m of mats) { if (!m.envMap) m.needsUpdate = true; m.envMap = t; } },
  };
}
