// The two imagined metro lines, State Bank to KSRTC: where the track lies, where trains stop, and what the one on pillars does to the road. Numbers only, nothing is drawn, so scripts/check-metro.mjs can test it.
// Nobody plans these lines (docs/METRO-LINES.md). The points come from metro.lines.json, made by scripts/make-metro.mjs.
import DATA from './metro.lines.json' with { type: 'json' };
import { OVER, UNDER, STOPS } from './metro.sizes.js';
import { groundHeight } from '../terrain.js';
import { longLine } from './long.js';
import { Trams, tramLength } from './run.js';
import { swing } from './sizes.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), HALF = 1.2; // half the width of a train: the same one as the tram (tram.js)
/** One of the lines: x = metres from its first point at State Bank, q = metres to the right when facing KSRTC. */
export class MetroLine {
  constructor(id) {
    const D = DATA[id]; this.id = id; this.p = D.pts; this.step = D.step; this.n = this.p.length; this.L = (this.n - 1) * this.step; this.data = D; this.cells = new Map();
    this.u = this.p.map((_, i) => { const a = this.p[Math.max(0, i - 1)], b = this.p[Math.min(this.n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    this.p.forEach((p, i) => { const k = this.key(p[0], p[1]); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = k + a * 4096 + b; if (!this.cells.has(c)) this.cells.set(c, []); this.cells.get(c).push(i); } });
    this.stops = STOPS.map((s) => ({ ...s, ...D.stops.find((d) => d.id === s.id), end: !!s.end }));
  }
  key(e, n) { return (Math.floor(e / 16) + 2048) * 4096 + Math.floor(n / 16) + 2048; }
  /** Height of one of the numbers kept for every point: 2 = ground, 3 = top of the rails. */
  num(x, k) { const f = clamp(x / this.step, 0, this.n - 1.0001), i = Math.floor(f); return this.p[i][k] + (this.p[i + 1][k] - this.p[i][k]) * (f - i); }
  rail(x) { return this.num(x, 3); }
  ground(x) { return this.num(x, 2); }
  /** [e, n, height of the rails, heading] */
  at(x, q = 0) { const f = clamp(x / this.step, 0, this.n - 1.0001), i = Math.floor(f), t = f - i, a = this.p[i], b = this.p[i + 1], U = this.u[i], V = this.u[i + 1]; let x_ = U[0] + (V[0] - U[0]) * t, y_ = U[1] + (V[1] - U[1]) * t; const l = Math.hypot(x_, y_); x_ /= l; y_ /= l; return [a[0] + (b[0] - a[0]) * t + y_ * q, a[1] + (b[1] - a[1]) * t - x_ * q, a[3] + (b[3] - a[3]) * t, Math.atan2(x_, y_)]; }
  /** Nearest point of the line: {x, q, d}, or null further than about 16 m from it. */
  near(e, n) { const L = this.cells.get(this.key(e, n)); if (!L) return null; let best = 1e9, k = 0; for (const i of L) { const p = this.p[i], d = (p[0] - e) ** 2 + (p[1] - n) ** 2; if (d < best) { best = d; k = i; } } const p = this.p[k], u = this.u[k], a = e - p[0], b = n - p[1], along = a * u[0] + b * u[1]; return { x: clamp(k * this.step + along, 0, this.L), q: a * u[1] - b * u[0], d: Math.sqrt(best) }; }
}

const plans = {};
/** Tracks, platforms and trains, in the form tracks() of section.js gives, so that the trains of run.js can use them. which: 'up' on pillars, 'down' in tunnels. */
export function metroPlan(which) {
  if (plans[which]) return plans[which]; const up = which === 'up', S = up ? OVER : UNDER, line = new MetroLine(up ? 'over' : 'under'), t = S.apart / 2, half = S.platform / 2, N = line.stops, A = N[0], Z = N[N.length - 1], platforms = [], edge = HALF + 0.08; let cross;
  if (up) { // side platforms; a train changes over just before the last stop, whose platform on the "up" side serves both directions
    cross = [{ a: A.x + half + 4, b: A.x + half + 36 }, { a: Z.x - half - 36, b: Z.x - half - 4 }];
    for (const s of N) for (const side of [0, 1]) platforms.push({ stop: s, x: s.x, a: s.x - half, b: s.x + half, side, dir: s.end ? (side ? 0 : 9) : side ? -1 : 1, w: S.side, ...(side ? { q0: t + edge } : { q1: -t - edge }) });
  } else { // one platform between the tracks; beyond the last stop the train rolls on into the tail, crosses over there and comes back on the other side
    const len = tramLength(5), box = UNDER.box / 2; cross = [{ a: A.x - box - 58, b: A.x - box - 3 }, { a: Z.x + box + 3, b: Z.x + box + 58 }]; const tail = (i) => ({ id: 'tail' + i, en: 'Turning track', kn: '', x: i ? cross[1].b + len / 2 : cross[0].a - len / 2, end: true, quiet: true });
    for (const s of N) for (const side of [1, 0]) platforms.push({ stop: s, x: s.x, a: s.x - half, b: s.x + half, side, dir: side ? 1 : -1, w: 3, ...(side ? { q0: -t + edge } : { q1: t - edge }) }); /* the two edges of the island: side 1 reaches to the right of the track toward KSRTC, side 0 to the left of the other */ line.all = [tail(0), ...N.map((s) => Object.assign(s, { last: s.end, end: false })), tail(1)];
  }
  const qd = () => -t, qu = () => t, pathDown = (x) => -t + 2 * t * Math.max(1 - swing(cross[0].a, cross[0].b, x), swing(cross[1].a, cross[1].b, x)), track = { L: line.L, n: line.n, at: (x, q) => line.at(x, q), stops: line.all || line.stops };
  const T = { mode: 'metro', line: track, lp: S.platform, x0: 0, x1: line.L, gates: [], qd, qu, pathDown, pathUp: qu, cross, loops: [], platforms, modules: 5, tail: null, count: up ? 5 : 5, top: 16.7, push: 0.95, // 60 km/h; the rails lean a little in bends, so faster round them than a tram
    start: up ? [['down', 0], ['up', 5], ['down', 2], ['up', 3], ['down', 4]] : [['down', 1], ['up', 6], ['down', 3], ['up', 3], ['down', 5]] };
  return (plans[which] = { which, line, T, S, state: { tram: 'long' }, key: 'metro' });
}
/** The trains of a line. */
export const metroTrains = (which) => new Trams('metro', undefined, false, metroPlan(which).T);

let laid = null;
/** What the line on pillars takes from the road: a raised strip in the middle that carries the pillars, in the form layBands() of lanes.js and joinImprove() of join.js take. Along the tram's line L, once a metre. */
export function pillarPlan() {
  if (laid) return laid; const { line } = metroPlan('up'), L = longLine(), N = L.n, half = OVER.foot / 2, mid = new Float32Array(N).fill(99), room = (x, r) => [L.W[0][x] + r - half, L.W[1][x] - r - half];
  for (let i = 0; i < line.n; i++) { const o = L.road.near(line.p[i][0], line.p[i][1]); if (o.over > 0) continue; for (const x of [Math.floor(o.s), Math.ceil(o.s), Math.round(o.s) - 1]) if (x >= 0 && x < N) mid[x] = o.r; }
  const P1 = line.data.piers.map((p) => { const [e, n] = line.at(p.x), o = L.road.near(e, n); return { ...p, s: o.s, r: o.r }; }), one = P1.filter((p) => p.kind === 'one' && !p.open);
  const fits = (x) => { if (mid[x] > 90 || Math.abs(mid[x]) > 3.2) return false; if (L.inJunction(x, 0, 0.5) || L.inJunction(x, 1, 0.5)) return false; const [a, b] = room(x, mid[x]); return L.oneWay(x) ? a >= 5.6 : a >= OVER.lane - 0.05 && b >= OVER.lane - 0.05; };
  const on = Uint8Array.from({ length: N }, (_, x) => (x > one[0].s - 3 && x < one[one.length - 1].s + 3 && fits(x) ? 1 : 0)); for (const p of one) for (let x = Math.floor(p.s - 2.4); x <= p.s + 2.4; x++) if (x >= 0 && x < N && mid[x] < 90) on[x] = 2; // around every pillar at least a small island
  for (let a = 0; a < N;) { let b = a, has = false; while (b < N && !!on[b] === !!on[a]) { if (on[b] === 2) has = true; b++; } if (on[a] && !has) on.fill(0, a, b); a = b; } // no strip without a pillar
  const isOn = (x) => !!on[clamp(Math.round(x), 0, N - 1)], r = (x) => { const v = mid[clamp(Math.round(x), 0, N - 1)]; return v > 90 ? 0 : v; }, E = [0, 1].map((g) => { const o = { tram: [], plat: [], lane: [] }; for (let x = 0; x < N; x++) { const h = on[x] ? half + 0.1 + (g ? mid[x] : -mid[x]) : 0, k = Math.max(L.W[g][x] - 0.1, h); o.tram.push(Math.max(0, h)); o.plat.push(Math.max(0, h)); o.lane.push(Math.max(k, 0)); } for (const k of ['bay', 'rest', 'buf', 'cyc', 'foot']) o[k] = o.lane; o.X = o.lane; return o; });
  const at = (x, g, k) => { const A = E[g][k], i = clamp(Math.floor(x), 0, N - 2), t = clamp(x - i, 0, 1); return A[i] + (A[i + 1] - A[i]) * t; };
  return (laid = { state: { tram: 'metro', cycle: false, foot: false }, key: 'metro', ease: [0.16, 0.3], line: L, metro: line, T: { mode: 'metro', line: L, x0: 0, x1: L.L, gates: [], platforms: [], loops: [], qd: () => 0, qu: () => 0, own: () => false, inner: () => 0 }, E, on: isOn, strip: (x) => (isOn(x) ? [r(x) - half, r(x) + half] : null), piers: P1, shared: () => false, pass: () => false, heart: () => false, divided: () => false, at, keeps: () => false, all: true, V: { top: (x, q) => { const p = L.at(x, q); return groundHeight(p[0], p[1]) + 0.2; } } });
}
/** Is this place inside the space of the line on pillars: beams, deck, trains and wire? y = height in the world. */
export function inDeck(line, e, n, y, pad = 0.3) { const o = line.near(e, n); if (!o || Math.abs(o.q) > OVER.deck / 2 + pad + (line.stops.some((s) => Math.abs(s.x - o.x) < OVER.platform / 2 + 1) ? OVER.wide / 2 - OVER.deck / 2 : 0)) return false; const h = y - line.rail(o.x); return h > -OVER.depth - pad && h < 7; }
/** Stairs, lifts and posts of the line on pillars that stand beside the road: rectangles [[e, n] x 4] of today's street that have to be free. */
export function feet(which) { const { line } = metroPlan(which), o = []; for (const s of line.stops) for (const w of s.ways) if (w) o.push({ stop: s, w, p: [[w.a, w.q0], [w.b, w.q0], [w.b, w.q1], [w.a, w.q1]].map(([a, q]) => line.at(s.x + (a - s.x), q).slice(0, 2)) }); if (which === 'up') for (const p of line.data.piers) if (p.kind === 'two') for (const q of p.posts) o.push({ post: true, p: [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]].map(([a, b]) => line.at(p.x + a, q + b).slice(0, 2)) }); return o; }
