// Puts the route together: one square of about 120 m at a time, nearest first, so it can load in the background while people look around.
import * as TOWERS from '../places/bunts.towers.js';
import * as HILL from '../places/bunts.hill.js';
import { circle } from '../places/bunts.circle.js';
import * as THREE from 'three';
import { Kit } from '../kit.js';
import { LEAN } from '../lean.js';
import { plantKit } from '../plantkit.js';
import { rr, setSeed } from '../textures.js';
import { groundHeight, floorOf, SITE } from '../terrain.js';
import { PLACES, BUILDINGS } from '../places/index.js';
import { roads, around, road } from './roads.js';
import { onDrive, onRow } from '../places/courts.line.js';
import { Signs } from './signs.js';
import { raise } from './facade.js';
import { edges, lamp, line, hoarding, gate, rail, plotWall, shelter, lid, bollard, cabinet, clutter } from './props.js';
import * as KSR from '../places/ksr.build.js';
import * as KSR_NORTH from '../places/ksr.north.js';
import * as BUNTS from '../places/bunts.build.js';
import { yard } from '../places/bunts.yard.js';
import * as KRR from '../places/krr.build.js';
import * as COURT from '../places/court.build.js';
import * as WEST from '../places/krr.west.js';
import * as BISHOP from '../places/bishop.build.js';
import * as JUNCTION from '../places/junction.build.js';
import { northside, southside } from '../places/junction.street.js';
import { barriers } from './fence.js';
import { barrier } from './barrier.js';
import { makePaths } from '../traffic.js';
import * as PVS from '../places/pvs.build.js';
import { MODELS as MGROAD } from '../places/mgroad.build.js';
import * as ORNATE from '../places/ornate.build.js';
import * as JYOTI from '../places/jyoti.build.js';
import { own as JYTREE } from '../places/jyoti.trees.js';
import { ADDED_MODELS } from '../places/added.models.js';

/** Side of a square, metres. */ export const CELL = 120;
/** Side of the lots its houses, walls and street things are drawn in: a quarter of a square. Phones: one lot, as few draw calls as possible. */ const LOT = LEAN.on ? 0 : CELL / 2;
const CUSTOM = { ...KSR, ...KSR_NORTH, ...BUNTS, ...TOWERS, ...HILL, ...KRR, ...WEST, ...COURT, ...BISHOP, ...JUNCTION, ...PVS, ...ORNATE, ...JYOTI, ...MGROAD, ...ADDED_MODELS };
/** Models that are fetched later, for squares nobody builds before (src/places/south.js). */ export const addModels = (m) => { Object.assign(CUSTOM, m); };
const mid = (P) => [0, 1].map((i) => P.reduce((s, v) => s + v[i], 0) / P.length);
const inPoly = (p, e, n) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && e < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
/** Does a footpath or divider reach into this piece of the road? Many end part of the way: a piece without one draws nothing, and a square with nothing else in it would stand empty. The courts have grass at the edge everywhere. */
const edged = (R, a, b) => /^court/.test(R.id) || [R.foot.l, R.foot.r, R.median].some((f) => f && Math.min(f.to ?? R.length, b) - Math.max(f.from || 0, a) >= 0.4);
/** Everything that has to be drawn, sorted into squares. */
export function squares() {
  const M = new Map(), at = (e, n) => { const i = Math.floor(e / CELL), j = Math.floor(n / CELL), k = i + ',' + j; if (!M.has(k)) M.set(k, { i, j, e: (i + 0.5) * CELL, n: (j + 0.5) * CELL, todo: [] }); return M.get(k).todo; }, add = (p, t, o) => at(p[0], p[1]).push([t, o]);
  for (const p of PLACES) {
    for (const b of p.buildings || []) add(mid(b.p), 'building', b); for (const l of p.lamps || []) if (!l.drawn) add([l.e, l.n], 'lamp', l); for (const h of p.hoardings || []) add(h.a, 'hoarding', h); for (const g of p.gates || []) add(g.a, 'gate', g); for (const r of p.rails || []) add(r.pts[0], 'rail', r); for (const s of p.stands || []) add([s.e, s.n], 'shelter', s); for (const d of p.lids || []) add([d.e, d.n], 'lid', d); for (const d of p.bollards || []) add([d.e, d.n], 'bollard', d); for (const d of p.cabinets || []) add([d.e, d.n], 'cabinet', d); for (const t of p.tufts || []) add([t.e, t.n], 'tuft', t); for (const t of p.trees || []) add([t.e, t.n], 'tree', t);
    for (const w of p.walls || []) add(w.pts ? w.pts[0] : road(w.along).at((w.from + w.to) / 2), 'wall', w); if (p.poles?.length) for (let i = 0; i < p.poles.length; i += 1) add(p.poles[i], 'pole', { place: p, i });
  }
  // Woods: trees strewn over a bank, never on a road, a building, a wall or each other.
  setSeed(3307); const T = PLACES.flatMap((p) => p.trees || []).map((t) => [t.e, t.n]), W = PLACES.flatMap((p) => p.woods || []);
  for (const [id, side, a, b, near, far, gap] of W) { const R = road(id), sg = side === 'L' ? -1 : 1, w = sg < 0 ? R.left : R.right, n = (b - a) * (far - near) / gap ** 2 * 1.5; for (let i = 0; i < n; i++) { const [e, q] = R.at(rr(a, b), sg * (w + rr(near, far))), g = around(e, q)[0]; if (g.gap < 2.6 || (e > SITE.e0 && e < SITE.e1 && q > SITE.n0 && q < SITE.n1) || T.some((t) => Math.hypot(t[0] - e, t[1] - q) < gap) || BUILDINGS.some((o) => inPoly(o.p, e, q) || o.p.some((p, j) => { const z = o.p[(j + 1) % o.p.length], L = Math.hypot(z[0] - p[0], z[1] - p[1]), t = Math.max(0, Math.min(1, ((e - p[0]) * (z[0] - p[0]) + (q - p[1]) * (z[1] - p[1])) / L / L)); return Math.hypot(p[0] + (z[0] - p[0]) * t - e, p[1] + (z[1] - p[1]) * t - q) < 2.4; }))) continue; T.push([e, q]); const o = { e, n: q, kind: ['broad', 'fine', 'banyan', 'broad', 'palm', 'rain'][Math.floor(rr(0, 5.4))], s: rr(0.78, 1.25), wild: g.gap > 9 }; if (!onDrive(e, q) && !onRow(e, q) && !PLACES.some((p) => p.sideGap?.(e, q) < 1)) add([e, q], 'tree', o); } } // the drive to the courts and the placeholders of side streets stay free; the numbers are drawn all the same, so no other tree moves
  for (const R of roads) if (R.id !== 'court-1' && R.id !== 'krr-1' && (R.foot.l || R.foot.r || R.median || /^court/.test(R.id))) /* a road without footpath or divider has no edge to draw */ for (let s = 0; s < R.length; s += 40) if (edged(R, s, Math.min(R.length, s + 40))) add(R.at(Math.min(R.length, s + 20)), 'edge', [R, s, Math.min(R.length, s + 40)]);
  for (const b of barriers(makePaths())) add([b.e, b.n], 'barrier', b);
  return [...M.values()];
}
/** Runs of poles that are strung together, by the place and number of their first pole. The same lists every time: they are what `strings` remembers. */
let RUNS = null;
const runs = () => { if (RUNS) return RUNS; const M = RUNS = new Map(); for (const p of PLACES) { let run = []; for (const [i, q] of (p.poles || []).entries()) { const l = run[run.length - 1]; if (l && Math.hypot(l[0] - q[0], l[1] - q[1]) > 62) run = []; run.push(q); if (run.length === 1) M.set(p.id + i, Object.assign(run, { place: p })); } } return M; };
/** Every run that does not hang yet, wherever it is, each as a group of its own. */
export function* hang(scene, M, strings) { for (const run of runs().values()) { if (strings.has(run)) continue; strings.add(run); const k = new Kit(M), root = new THREE.Group(); root.name = 'strings'; line(k, run, run.place.buildings || []); yield* k.steps(root, 'street'); if (root.children.length) { root.visible = false; scene.add(root); yield root; } } }
/** A generator: builds square after square and yields each as {root, e, n}. In between it yields null, a place to pause and draw a frame. off(square) says how far away a square still is; it is asked again before each one, so what lies ahead of a moving player is always built next. before(square): steps to take first (the ground there). Each result carries off: how far the nearest one still missing is, and square: what to hand in again as `left` to build it once more. within(square): build only these. strings: a list that remembers which runs of poles hang already; with it they come as results of their own (strings: true), since a run crosses several squares. */
export function* buildRoute(scene, M, { off = (q) => Math.hypot(q.e, q.n), before = null, detail = 1, left = new Set(squares()), within = null, strings = null } = {}) {
  const nearest = () => { let b = null, d = Infinity; for (const q of left) { if (within && !within(q)) continue; const x = off(q); if (x < d) { d = x; b = q; } } return [b, d]; }, done = strings || new Set(), lamps = PLACES.flatMap((p) => p.lamps || []), trees = PLACES.flatMap((p) => p.trees || []);
  // Poles are strung in runs: neighbours less than 62 m apart that follow each other along a road.
  const strung = runs();
  while (left.size) {
    const [q] = nearest(); if (!q) return; left.delete(q); if (before) yield* before(q);
    setSeed(20011 + q.i * 577 + q.j * 131); const root = new THREE.Group(); root.name = 'route'; const kb = new Kit(M), kw = new Kit(M), ks = new Kit(M), kp = strings ? new Kit(M) : ks, S = new Signs(), P = plantKit(root, M, groundHeight, true), of = (t) => q.todo.filter((o) => o[0] === t).map((o) => o[1]);
    kb.signs = ks.signs = S; for (const b of of('building')) { const h = floorOf(b); (CUSTOM[b.id] || raise)(kb, S, b, h, P); if (b.id === 'fourwings') KSR_NORTH.scaffold(kb, S); if (b.id === 'redframe') { BUNTS.circlebits(kb, S, P); circle(kb, S, P); BUNTS.circledivider(kb, S, { line: [[283.5, 67.8], [297.4, 74.6], [309.0, 81.2]] }, h, P); } if (b.id === 'jplight') KRR.krrbits(kb, S, b, h, P); if (b.id === 'miniw') yard(kb, S, P); if (b.id === 'orra') WEST.westbits(kb, S, P); if (b.id === 'brickshed') northside(kb, S, P); if (b.id === 'redshed') southside(kb, S, P); if (!b.custom) { let lo = 1e9; for (const p of b.p) lo = Math.min(lo, groundHeight(...p)); if (h - lo > 1.2) b.p.forEach((a, i) => { const c = b.p[(i + 1) % b.p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); kb.frame(a[0], h, a[1], Math.atan2(c[1] - a[1], c[0] - a[0])); kb.box('rubble', -0.02, lo - h - 0.8, -0.36, L + 0.04, h - lo + 0.72, 0.42, '#d6c8b4'); }); } yield null; }
    for (const b of of('building')) { clutter(ks, S, b, 0, (e, n, r) => { const a = around(e, n)[0]; return !(a && a.gap < 0.3 && a.over < 1) && !BUILDINGS.some((o) => o !== b && inPoly(o.p, e, n)) && !lamps.some((l) => Math.hypot(l.e - e, l.n - n) < r + 0.3) && !trees.some((t) => Math.hypot(t.e - e, t.n - n) < r + 0.6); }); yield null; }
    yield null;
    for (const [R, a, b] of of('edge')) { edges(kw, R, a, b); yield null; } for (const o of of('wall')) plotWall(kw, P, o); for (const o of of('gate')) gate(kw, S, o); for (const o of of('hoarding')) hoarding(ks, S, o); for (const o of of('barrier')) barrier(ks, S, o); for (const o of of('rail')) rail(ks, o); for (const o of of('shelter')) shelter(ks, o); for (const o of of('lid')) lid(ks, o); for (const o of of('bollard')) bollard(ks, o); for (const o of of('cabinet')) cabinet(ks, o);
    yield null;
    for (const l of of('lamp')) { const a = around(l.e, l.n)[0]; lamp(ks, l, a?.R.median && a.d < 0.6 ? a.R.median.h : 0); }
    for (const { place: p, i } of of('pole')) { const run = strung.get(p.id + i); if (run && !done.has(run)) { done.add(run); line(kp, run, p.buildings || []); } }
    for (const t of of('tree')) { if (t.palm && detail > 0.5) P.palm(t.e, t.n, t.H, t.lean || [0, 0], undefined, undefined, t.palm); else if ((t.shape || t.plant) && detail > 0.5) JYTREE(P, t); else P.grow(t.kind, t.e, t.n, t.s, detail > 0.5 && !t.wild); if (t.ring) { const g = new THREE.CylinderGeometry(1.7 * t.s, 1.8 * t.s, 0.9, 20, 1, true), h = groundHeight(t.e, t.n); g.translate(t.e, h + 0.35, -t.n); ks.frame(); ks.add('plaster', g, t.ring); const c = new THREE.CircleGeometry(1.7 * t.s, 20); c.rotateX(-Math.PI / 2); c.translate(t.e, h + 0.78, -t.n); ks.add('conc', c, '#7a5a42'); } }
    for (const t of of('tuft')) P.tuft(t.e, t.n, t.s);
    // rough green at wall feet and on bare ground beside Court Road
    for (const [R, a, b] of of('edge')) if (/^court/.test(R.id) && !R.bare) for (let s = a; s < b; s += rr(0.5, 1.4)) { const sd = rr(0, 1) < 0.5 ? -1 : 1, w = sd < 0 ? R.left : R.right, d = w + rr(1.7, 9) , [e, n] = R.at(s, sd * d); if (around(e, n)[0].gap < 1.5 || onDrive(e, n, 4.6) || BUILDINGS.some((o) => inPoly(o.p, e, n))) continue; if (rr(0, 1) < 0.34) P.shrub(e, n, rr(0.5, 1.5), ['broad', 'vine', 'banyan', 'flower'][Math.floor(rr(0, 3.3))], 22, rr(0.8, 1.2)); else P.tuft(e, n, rr(0.18, 0.5)); }
    yield null; yield* kw.steps(root, 'walls', undefined, LOT); yield* kb.steps(root, 'buildings', undefined, LOT); yield* ks.steps(root, 'street', undefined, LOT); S.build(root); yield null; P.flush(); yield null; if (kp !== ks) { const R = new THREE.Group(); R.name = 'strings'; yield* kp.steps(R, 'street'); if (R.children.length) { scene.add(R); yield { root: R, strings: true, off: nearest()[1] }; } }
    if (!root.children.length) continue; scene.add(root); yield { root, square: q, e: q.e, n: q.n, off: nearest()[1] };
  }
}
void SITE;
