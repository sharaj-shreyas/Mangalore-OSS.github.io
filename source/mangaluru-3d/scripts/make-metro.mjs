// Works out the two imagined metro lines, State Bank to KSRTC, and writes src/improve/metro.lines.json. Numbers only, nothing is drawn; under a minute.
//   over   a light metro on pillars above the same road the tram line uses
//   under  the same trains in two bored tunnels, straight under the hill between City Centre and PVS
// Nobody plans these lines (docs/METRO-LINES.md). Sizes and where they come from: src/improve/metro.sizes.js. Checked on its own by scripts/check-metro.mjs.
import { writeFileSync } from 'node:fs';
import { BUILDINGS } from '../src/places/index.js';
import { TOWN } from '../src/data/town.js';
import { around } from '../src/route/roads.js';
import { groundHeight } from '../src/terrain.js';
import { longLine } from '../src/improve/long.js';
import { OVER, UNDER, STOPS } from '../src/improve/metro.sizes.js';
import { inPoly } from '../src/improve/section.js';

const L = longLine(), r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// ---- houses: those built from pictures, and the rough town where nothing else stands
const own = BUILDINGS.filter((b) => b.p).map((b) => ({ id: b.id, name: b.name, p: b.p, top: (b.gh || 3.3) + ((b.fl || 1) - 1) * (b.fh || 3.2), sure: true })), mid = (p) => [0, 1].map((k) => p.reduce((s, v) => s + v[k], 0) / p.length);
const rough = TOWN.buildings.map((b, i) => { const p = []; for (let k = 0; k < b.p.length; k += 2) p.push([b.p[k], b.p[k + 1]]); return { id: `town-${i}`, name: 'a house known from the map only', p, top: (b.l || 2) * 3.2, sure: false }; }).filter((b) => { const c = mid(b.p); return !own.some((o) => Math.abs(o.p[0][0] - c[0]) < 90 && Math.abs(o.p[0][1] - c[1]) < 90 && (inPoly(o.p, ...c) || inPoly(b.p, ...mid(o.p)))); });
const HOUSES = [...own, ...rough].filter((b) => b.p[0][0] > -1150 && b.p[0][0] < 50 && b.p[0][1] > -1550 && b.p[0][1] < 1450); for (const b of HOUSES) { b.c = mid(b.p); b.r = Math.max(...b.p.map((v) => Math.hypot(v[0] - b.c[0], v[1] - b.c[1]))); }
/** Distance to the nearest house, negative inside one; dir points away from it. */
function house(e, n, max) { let d = max, dir = [0, 0], who = null; for (const b of HOUSES) { if (Math.hypot(b.c[0] - e, b.c[1] - n) > b.r + max) continue; let m = 1e9, v = [0, 0]; for (let i = 0; i < b.p.length; i++) { const [x1, y1] = b.p[i], [x2, y2] = b.p[(i + 1) % b.p.length], dx = x2 - x1, dy = y2 - y1, t = clamp(((e - x1) * dx + (n - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1), a = e - x1 - dx * t, c = n - y1 - dy * t, k = Math.hypot(a, c); if (k < m) { m = k; v = [a / (k || 1), c / (k || 1)]; } } if (inPoly(b.p, e, n)) { m = -m; v = [-v[0], -v[1]]; } if (m < d) { d = m; dir = v; who = b; } } return { d, dir, who }; }

// ---- small tools for lines of points
const turn = (P, i, k = 4) => { const a = P[i - k], b = P[i], c = P[i + k]; if (!a || !c) return 0; const h = Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]); return Math.atan2(Math.sin(h), Math.cos(h)) / ((Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) / 2); };
const even = (P, step = 2) => { const o = [P[0]]; let acc = 0; for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]); let t = step - acc; while (t <= l) { o.push([A[0] + (B[0] - A[0]) * t / l, A[1] + (B[1] - A[1]) * t / l]); t += step; } acc = (acc + l) % step; } return o; };
const nearX = (P, p) => { let b = 0, d = 1e9; P.forEach((q, i) => { const k = Math.hypot(q[0] - p[0], q[1] - p[1]); if (k < d) { d = k; b = i; } }); return b * 2; }, dirAt = (P, x) => { const i = clamp(Math.round(x / 2), 1, P.length - 2), a = P[i - 1], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, off = (P, x, q) => { const i = clamp(x / 2, 0, P.length - 1.001), k = Math.floor(i), t = i - k, u = dirAt(P, x); return [P[k][0] + (P[k + 1][0] - P[k][0]) * t + u[1] * q, P[k][1] + (P[k + 1][1] - P[k][1]) * t - u[0] * q]; };
const blur = (A, w) => A.map((_, i) => { let s = 0, m = 0; for (let k = -w; k <= w; k++) if (A[i + k] !== undefined) { const g = 1 + Math.cos(Math.PI * k / (w + 1)); s += A[i + k] * g; m += g; } return s / m; });
/** Lowest line above `want` that is never steeper than `grade` and level along the stations; sign -1 turns it round: the highest line below. */
function profile(want, grade, flats, sign) { const A = want.map((v) => v * sign), n = A.length, rise = () => { for (let i = 1; i < n; i++) A[i] = Math.max(A[i], A[i - 1] - grade * 2); for (let i = n - 2; i >= 0; i--) A[i] = Math.max(A[i], A[i + 1] - grade * 2); };
  for (let k = 0; k < 40; k++) { rise(); for (const [a, b] of flats) { const i = Math.max(0, Math.floor(a / 2)), j = Math.min(n - 1, Math.ceil(b / 2)); let m = -1e9; for (let q = i; q <= j; q++) m = Math.max(m, A[q]); for (let q = i; q <= j; q++) A[q] = m; } }
  const S = blur(A, 9), lift = Math.max(0, ...S.map((v, i) => A[i] - v)); void lift; const o = S.map((v, i) => Math.max(v, want[i] * sign)); for (const [a, b] of flats) for (let q = Math.max(0, Math.floor(a / 2)); q <= Math.min(n - 1, Math.ceil(b / 2)); q++) o[q] = A[q]; return blur(o, 5).map((v, i) => (flats.some(([a, b]) => i * 2 > a + 4 && i * 2 < b - 4) ? A[i] : v) * sign); }

const base = []; for (let x = 0; x <= L.L; x += 2) base.push(L.at(x).slice(0, 2));
// ---- on pillars: today's road, its bends opened until the trains can take them, kept away from the houses
function overLine(R, keep) {
  const P = base.slice(19, -19).map((p) => [...p]), N = P.length;
  for (let k = 0; k < 2200; k++) { const hot = new Float64Array(N); let any = false; for (let i = 4; i < N - 4; i++) if (Math.abs(turn(P, i)) > 0.985 / R) { any = true; for (let j = -18; j <= 18; j++) if (P[i + j]) hot[i + j] = Math.max(hot[i + j], 1 - Math.abs(j) / 19); } if (!any && k > 1900) break; const o = P.map((p) => [...p]); for (let i = 1; i < N - 1; i++) if (hot[i]) for (const q of [0, 1]) P[i][q] = o[i][q] + ((o[i - 1][q] + o[i + 1][q]) / 2 - o[i][q]) * 0.8 * hot[i];
    if (k < 1900 && k % 5 === 0) { const F = P.map((p) => { const s = house(p[0], p[1], keep); return s.d < keep ? [s.dir[0] * (keep - s.d) * 0.14, s.dir[1] * (keep - s.d) * 0.14] : [0, 0]; }); for (let i = 3; i < N - 3; i++) { let x = 0, y = 0; for (let j = -3; j <= 3; j++) { x += F[i + j][0] / 7; y += F[i + j][1] / 7; } P[i][0] += x; P[i][1] += y; } } }
  return even(P);
}
const touched = (P, half) => { const m = new Map(); P.forEach((p, i) => { const s = house(p[0], p[1], half + 1); if (s.d < half) { const o = m.get(s.who) || { id: s.who.id, name: s.who.name, x: i * 2, gap: 99, high: r1(s.who.top) }; if (s.d < o.gap) { o.gap = r1(s.d); o.x = i * 2; } m.set(s.who, o); } }); return [...m.values()]; };
const smallest = (P) => { let r = 1e9, x = 0; for (let i = 6; i < P.length - 6; i++) { const v = 1 / Math.max(1e-6, Math.abs(turn(P, i))); if (v < r) { r = v; x = i * 2; } } return [r1(r), x]; };

// ---- underground: straight pieces through the stations, true arcs between them
function underLine() {
  const seg = UNDER.straights.map(([a, b]) => { const p = L.at(a), q = L.at(b), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p: [p[0], p[1]], u: [(q[0] - p[0]) / l, (q[1] - p[1]) / l], l }; }), meet = (A, C) => { const D = A.u[0] * C.u[1] - A.u[1] * C.u[0], t = ((C.p[0] - A.p[0]) * C.u[1] - (C.p[1] - A.p[1]) * C.u[0]) / D; return [A.p[0] + A.u[0] * t, A.p[1] + A.u[1] * t]; };
  const go = (s, d) => [s.p[0] + s.u[0] * d, s.p[1] + s.u[1] * d], [S0, S1, S2, S3, S4, S5] = seg; const V = [[go(S0, -UNDER.tail - 13)], [meet(S0, S1), UNDER.radius], [go(S1, S1.l + 92), UNDER.radius], [go(S2, -92), UNDER.radius], [meet(S2, S3), UNDER.radius], [meet(S3, S4), UNDER.wide], [meet(S4, S5), UNDER.tight], [go(S5, S5.l + UNDER.tail + 5)]], o = [V[0][0]];
  for (let i = 1; i < V.length - 1; i++) { const [v, R] = V[i], a = V[i - 1][0], b = V[i + 1][0], u = [v[0] - a[0], v[1] - a[1]], w = [b[0] - v[0], b[1] - v[1]], l = Math.hypot(...u), m = Math.hypot(...w), t = Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]), T = R * Math.tan(Math.abs(t) / 2), s = [v[0] - u[0] / l * T, v[1] - u[1] / l * T], g = Math.sign(t), c = [s[0] - u[1] / l * R * g, s[1] + u[0] / l * R * g], n = Math.max(2, Math.ceil(Math.abs(t) * R / 2)); if (T > l || T > m) console.log('BAD: bend', i, 'does not fit'); for (let k = 0; k <= n; k++) { const f = t * k / n, x = s[0] - c[0], y = s[1] - c[1]; o.push([c[0] + x * Math.cos(f) - y * Math.sin(f), c[1] + x * Math.sin(f) + y * Math.cos(f)]); } }
  o.push(V[V.length - 1][0]); return even(o);
}

/** The best place for a stop near the wanted one: most room to the houses. */
function settle(P, want, len, half, reach) { let best = null; for (let d = -reach; d <= reach; d += 4) { const x = want + d; let m = 30, who = null; for (let a = -len / 2; a <= len / 2; a += 4) for (const q of [-half, 0, half]) { const s = house(...off(P, x + a, q), 30); if (s.d < m) { m = s.d; who = s.who; } } const score = Math.min(m, 6) - Math.abs(d) * 0.03; if (!best || score > best.score) best = { x, score, gap: r1(m), by: who?.name || null }; } return best; }
const G = (p) => groundHeight(p[0], p[1]), across = (P, x, half, f) => { let v = null; for (let q = -half; q <= half; q += half / 3) { const h = G(off(P, x, q)); v = v === null ? h : f(v, h); } return v; };

// ---- ways up and down: a free rectangle beside the road for stairs and a lift
const onRoad = (p, m = 0.2) => around(p[0], p[1]).some((o) => o.over < 0.3 && o.d < o.R.widthAt(o.s)[o.r > 0 ? 1 : 0] + m);
/** Is the rectangle from x0 to x1 and q0 to q1 (metres along and right of line P) free of roads and houses? */
const free = (P, x0, x1, q0, q1) => { for (let a = x0; a <= x1 + 0.01; a += (x1 - x0) / Math.ceil((x1 - x0) / 0.8)) for (let q = q0; q <= q1 + 0.01; q += (q1 - q0) / Math.ceil((q1 - q0) / 0.6)) { const p = off(P, a, q); if (onRoad(p) || house(p[0], p[1], 2).d < 0.3) return false; } return true; };
/** Nearest free place of one of these shapes [long, wide, name] on side g of a stop. from: how close to the line it may stand. */
function beside(P, x, g, shapes, from, reach, far) { let best = null; for (const [i, [long, wide, kind]] of shapes.entries()) for (let q = from; q < far; q += 0.4) for (let d = 0; d <= reach; d += 2) for (const s of d ? [-1, 1] : [1]) { const cost = q + d * 0.35 + i * 2.5; if (best && cost >= best.cost) continue; const a = x + s * d - long / 2; if (free(P, a, a + long, g > 0 ? q : -q - wide, g > 0 ? q + wide : -q)) best = { cost, kind, a: r1(a), b: r1(a + long), q0: r1(g > 0 ? q : -q - wide), q1: r1(g > 0 ? q + wide : -q) }; } if (best) { delete best.cost; best.h = r2(Math.max(...[best.a, best.b].map((v) => G(off(P, v, (best.q0 + best.q1) / 2))))); } return best; }

const out = {};
{ // on pillars
  const bends = [30, 40, 60].map((R) => { const P = overLine(R, 6), t = touched(P, OVER.deck / 2); return { P, R, tightest: smallest(P)[0], houses: t.length, list: t }; }), pick = bends.find((b) => b.R === OVER.radius), P = pick.P;
  const stops = STOPS.map((s) => { const b = settle(P, nearX(P, L.at(s.over)), OVER.platform, OVER.wide / 2, s.end ? 0 : 40); return { id: s.id, x: b.x, gap: b.gap, by: b.by }; }), n = P.length, ground = P.map((_, i) => across(P, i * 2, OVER.deck / 2, Math.max)), want = ground.map((g) => g + OVER.clear + OVER.depth + 0.12), flats = stops.map((s) => [s.x - OVER.platform / 2 - 5, s.x + OVER.platform / 2 + 5]), rail = profile(want, OVER.grade, flats, 1); for (const s of stops) s.ways = [-1, 1].map((g) => beside(P, s.x, g, OVER.stairs, OVER.wide / 2 + 0.2, 26, 24));
  // Pillars: one in the middle of the road where a lane is left on both sides, else two posts beside the road and a beam across it.
  const road = (p) => around(p[0], p[1]).some((o) => o.over < 0.3 && o.d < o.R.widthAt(o.s)[o.r > 0 ? 1 : 0] + 0.5), piers = []; const end = (n - 1) * 2;
  const single = (x) => { const p = off(P, x, 0), o = L.road.near(...p); if (o.over > 0.5) return road(p) ? null : { x, kind: 'one', posts: [0] }; if (L.inJunction(o.s, 0, 1) || L.inJunction(o.s, 1, 1)) return null; const i = clamp(Math.round(o.s), 0, L.n - 1), left = L.W[0][i] + o.r - OVER.foot / 2, right = L.W[1][i] - o.r - OVER.foot / 2; if (L.oneWay(o.s) ? left >= 5.9 : left >= OVER.lane && right >= OVER.lane) return house(...p, 3).d > 2 ? { x, kind: 'one', posts: [0], left: r1(left), right: r1(right) } : null; return null; };
  const pair = (x) => { const find = (g) => { for (let q = OVER.portal[0]; q <= OVER.portal[1]; q += 0.4) { const p = off(P, x, g * q); if (road(p) || road(off(P, x, g * (q + 0.9)))) continue; return house(...p, 3).d > 1 ? q : null; } return null; }, a = find(-1), b = find(1); return a && b ? { x, kind: 'two', posts: [r1(-a), r1(b)] } : null; };
  let x = 1.5, none = 0; piers.push(single(x) || pair(x) || { x, kind: 'one', posts: [0], open: true });
  while (x < end - 4) { let got = null; const last = end - 1.5 - x; if (last <= OVER.span[1]) got = single(end - 1.5) || pair(end - 1.5) || { x: end - 1.5, kind: 'one', posts: [0], open: true }; else for (const f of [single, pair]) { for (const d of OVER.tries) { if (d > last - 12 && d !== last) continue; const c = f(x + d); if (c) { got = c; break; } } if (got) break; } if (!got) { none++; got = { x: x + OVER.span[1], kind: 'one', posts: [0], open: true }; } piers.push(got); x = got.x; }
  out.over = { step: 2, pts: P.map((p, i) => [r2(p[0]), r2(p[1]), r2(G(p)), r2(rail[i])]), stops, piers, touched: pick.list, bends: bends.map(({ P: _, list, ...b }) => ({ ...b, names: list.map((h) => h.name) })), tightest: smallest(P), open: piers.filter((q) => q.open).length };
}
{ // underground
  const P = underLine(), stops = STOPS.map((s) => { const b = settle(P, nearX(P, L.at(s.under)), UNDER.box, UNDER.boxWide / 2, 0); return { id: s.id, x: b.x, gap: b.gap, by: b.by }; }), low = P.map((_, i) => across(P, i * 2, UNDER.boxWide / 2, Math.min)), flats = stops.map((s, i) => [s.x - UNDER.box / 2 - (i === 0 ? UNDER.tail : 4), s.x + UNDER.box / 2 + (i === stops.length - 1 ? UNDER.tail : 4)]), box = (x) => flats.some(([a, b]) => x >= a && x <= b), rail = profile(low.map((g, i) => g - (box(i * 2) ? UNDER.railBox : UNDER.railTunnel)), UNDER.grade, flats, -1);
  for (const s of stops) s.ways = [-1, 1].map((g) => beside(P, s.x, g, UNDER.stairs, 3, 52, 34)); const above = new Map(); P.forEach((p, i) => { if (box(i * 2)) return; for (const q of [-UNDER.apart / 2, UNDER.apart / 2]) { const s = house(...off(P, i * 2, q), 1); if (s.d < 0) above.set(s.who, 1); } });
  out.under = { step: 2, pts: P.map((p, i) => [r2(p[0]), r2(p[1]), r2(G(p)), r2(rail[i])]), stops, above: above.size, tightest: smallest(P) };
}
out.tram = { pts: Array.from({ length: Math.ceil(L.L / 6) + 1 }, (_, i) => L.at(Math.min(L.L, i * 6)).slice(0, 2).map(r1)), stops: L.stops.map((s) => ({ en: s.en, kn: s.kn, p: L.at(s.x).slice(0, 2).map(r1) })) }; // the tram's line, only for the map from the air: working it out takes two seconds
writeFileSync(new URL('../src/improve/metro.lines.json', import.meta.url), JSON.stringify(out));
for (const [k, o] of Object.entries(out).filter(([k]) => k !== 'tram')) { const N = o.pts.length, dg = o.pts.map((p) => p[3] - p[2]); let st = 0; for (let i = 10; i < N; i++) st = Math.max(st, Math.abs(o.pts[i][3] - o.pts[i - 10][3]) / 20); console.log(k, 'length', (N - 1) * 2, 'tightest', o.tightest, 'rail over ground', r1(Math.min(...dg)), r1(Math.max(...dg)), 'steepest', (st * 100).toFixed(1), '\n ', o.stops.map((s) => `${s.id} x ${s.x} gap ${s.gap} ${s.gap < 6 ? s.by : ''} rail ${r1(o.pts[Math.round(s.x / 2)][3] - o.pts[Math.round(s.x / 2)][2])} ground ${r1(o.pts[Math.round(s.x / 2)][2])}`).join('\n  ')); }
for (const k of ['over', 'under']) for (const s of out[k].stops) console.log(k, s.id, s.ways.map((w) => (w ? `${w.kind} x ${r1(w.a - s.x)}..${r1(w.b - s.x)} q ${w.q0}..${w.q1}` : 'no room')).join(' | '));
console.log('piers', out.over.piers.length, 'two', out.over.piers.filter((p) => p.kind === 'two').length, 'open', out.over.open, out.over.piers.filter((p) => p.open).map((p) => p.x)); console.log('bends', JSON.stringify(out.over.bends)); console.log('touched', JSON.stringify(out.over.touched)); console.log('houses above the tunnels', out.under.above);
