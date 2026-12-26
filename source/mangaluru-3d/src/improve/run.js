// How the trams move. Logic only, so it can be tested without drawing: scripts and the viewer both use it.
// A tram follows the rails exactly, slows for bends and points, stops at every platform with its doors in step with the
// kerb, and never enters a stretch of rail that another tram holds.
import { lines, tracks, SIZE } from './section.js';
import { boxOf, overlap } from '../traffic.js';

const STEP = 0.5, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** Modules from one end to the other: [length, has a bogie]. JOIN is the gangway between two of them. */
export const JOIN = 0.4, PIVOT = 4.0, BASE = 1.85;
export const MODULES = { 3: [[7.4, 1], [6, 0], [7.4, 1]], 5: [[7.4, 1], [6, 0], [3.8, 1], [6, 0], [7.4, 1]] };
export const tramLength = (n) => MODULES[n].reduce((s, m) => s + m[0], 0) + JOIN * (n - 1);

/** One direction of travel: points every half metre along the middle of the track. */
export class Rails {
  constructor(q, x0, x1, dir, L = lines().main, push = 0.72) {
    const D = []; for (let i = 0; i <= Math.ceil((x1 - x0) / 0.25); i++) { const x = dir > 0 ? x0 + i * 0.25 : x1 - i * 0.25, c = clamp(x, x0, x1), p = L.at(c, q(c)); D.push([p[0], p[1], c]); }
    this.dir = dir; this.p = [D[0]]; let acc = 0; for (let i = 1; i < D.length; i++) { const a = D[i - 1], b = D[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let at = 0; while (acc + l - at >= STEP) { at += STEP - acc; acc = 0; const t = at / l; this.p.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t)); } acc += l - at; } this.L = (this.p.length - 1) * STEP;
    // Bends: 15 km/h round 25 m, faster as the bend opens out (sideways push of about 0.7 m/s2).
    this.bend = this.p.map((_, i) => { const a = this.heading(i * STEP - 2.5), b = this.heading(i * STEP + 2.5); let d = Math.abs(b - a); if (d > Math.PI) d = 2 * Math.PI - d; return Math.sqrt(push / Math.max(1e-4, d / 5)); });
  }
  at(s) { const f = s / STEP, i = clamp(Math.floor(f), 0, this.p.length - 2), t = f - i, a = this.p[i], b = this.p[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  heading(s) { const a = this.at(s - 0.6), b = this.at(s + 0.6); return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  sOf(x) { let a = 0, b = this.p.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if ((this.p[m][2] - x) * this.dir <= 0) a = m; else b = m; } const A = this.p[a][2], B = this.p[b][2]; return (a + clamp((x - A) / (B - A || 1), 0, 1)) * STEP; }
}

export class Trams {
  /** plan: tracks that are not one of the tram lines of section.js, the metro of metro.js. */
  constructor(mode, count, cycle = false, plan = null) {
    const T = (this.T = plan || tracks(mode, cycle)), last = T.platforms[T.platforms.length - 1].stop; this.mode = mode; this.n = T.modules; this.len = tramLength(this.n); this.top = T.top || (mode === 'reserved' || mode === 'long' ? 9.7 : 8.3); // 35 km/h in its own lane, 30 among traffic
    this.ways = { down: new Rails(T.pathDown, T.x0, T.x1, 1, T.line, T.push), up: new Rails(T.pathUp, T.x0, T.x1, -1, T.line, T.push) }; this.stops = T.line.stops;
    const S = this.stops, slow = [...T.cross, ...T.loops.flatMap((l) => [{ a: l.a - 22, b: l.a }, { a: l.b, b: l.b + 22 }])];
    for (const w of Object.values(this.ways)) { w.lim = w.bend.map((v, i) => { const x = w.p[i][2]; return Math.min(this.top, v, slow.some((c) => x > c.a - 1 && x < c.b + 1) ? 4.4 : 99); }); const n = Math.ceil(this.len / STEP); w.lim = w.lim.map((_, i) => { let m = 99; for (let k = Math.max(0, i - n); k <= i; k++) m = Math.min(m, w.lim[k]); return m; }); w.halts = (w.dir > 0 ? S.slice(1) : S.slice(0, -1).reverse()).map((s) => ({ stop: s, s: w.sOf(s.x + w.dir * this.len / 2), end: !!s.end })); }
    // Stretches of rail that only one tram may hold. Single track: each piece between two passing loops, and each side of a loop.
    this.held = new Map(); const e0 = S[0].x, e1 = last.x; if (mode === 'one') { const o = T.loops; this.zones = [{ id: 'z0', a: -9, b: o[0].a }, ...o.slice(1).map((l, i) => ({ id: 'z' + (i + 1), a: o[i].b, b: l.a })), { id: 'z' + o.length, a: o[o.length - 1].b, b: 1e5 }]; for (const l of o) for (const d of ['down', 'up']) this.zones.push({ id: 'loop' + l.stop.id + d, a: l.a, b: l.b, way: d }); } else this.zones = [{ id: 'end0', a: -9, b: T.cross[0].b + 1 }, { id: 'end1', a: T.cross[1].a - (T.tail ? 0 : 1), b: 1e5 }]; void e0; void e1;
    const N = count ?? T.count ?? (T.tail ? 2 : 3); this.list = []; const start = T.start || (mode === 'long' ? [['down', 0], ['up', 8], ['down', 4], ['up', 4], ['down', 2], ['up', 6], ['down', 6], ['up', 2]] : mode === 'one' ? [['down', 0], ['up', S.length - 1], ['down', 2]] : [['down', 0], ['up', S.length - 1], ['down', 2], ['up', 2]]);
    for (let i = 0; i < N; i++) { const [way, k] = start[i % start.length], w = this.ways[way], x = S[k].x; const t = { id: i, way, turned: !!S[k].end, s: w.sOf(x + w.dir * this.len / 2), v: 0, a: 0, door: 0, phase: 'dwell', t: 4 + i * 3.5, left: 14 + i * 5, flip: false, stop: S[k], next: 0, side: 0, blocked: 0, trips: 0, km: 0, pan: 0 }; t.next = w.halts.findIndex((h) => h.s > t.s + 1); this.list.push(t); for (const z of this.over(t, t.s)) this.held.set(z.id, t); t.side = this.doorSide(t); }
    this.pose(); }
  x(t, s = t.s) { return this.ways[t.way].at(clamp(s, 0, this.ways[t.way].L))[2]; }
  /** Zones under the whole tram when its nose is at s. */
  over(t, s, pad = 0) { const w = this.ways[t.way], a = w.at(clamp(s + pad, 0, w.L))[2], b = w.at(clamp(s - this.len, 0, w.L))[2], lo = Math.min(a, b), hi = Math.max(a, b); return this.zones.filter((z) => (!z.way || z.way === t.way) && hi > z.a + 0.01 && lo < z.b - 0.01); }
  /** Which side the platform is on, in the tram's own first direction (+1 right, -1 left when its end A leads). */
  doorSide(t) { const { T } = this, p = T.platforms.find((q) => q.stop === t.stop && (q.dir === 0 || q.dir === (t.way === 'down' ? 1 : -1))) || T.platforms.find((q) => q.stop === t.stop && (t.way === 'down' ? q.side === 0 : q.side === 1)); if (!p) return 0; const w = this.ways[t.way], x = t.stop.x, q = (w.dir > 0 ? T.pathDown : T.pathUp)(x), mid = p.side === 'island' ? (p.q0 + p.q1) / 2 : p.side === 0 ? p.q1 - 1 : p.q0 + 1, right = (mid > q) === (w.dir > 0) ? 1 : -1; return right * (t.flip ? -1 : 1); }
  /** Where the next stop point is: a platform, or the last spot before rails held by someone else. */
  target(t) {
    const w = this.ways[t.way], h = w.halts[t.next]; let d = h ? h.s - t.s : w.L - t.s, why = 'stop'; const mine = (z) => this.held.get(z.id) === t;
    // Ask for what lies ahead only as far as needed, and for a single-track piece together with the loop behind it.
    const look = t.v * t.v / 1.6 + 14; for (const z of this.zones) { if (z.way && z.way !== t.way) continue; if (mine(z)) continue; const sIn = w.sOf(clamp(w.dir > 0 ? z.a : z.b, this.T.x0, this.T.x1)), g = sIn - t.s; if (g < -0.5 || g > look) continue; const need = [z]; if (this.mode === 'one' && !z.way) { const beyond = this.zones.find((q) => q.way === t.way && Math.abs(w.dir > 0 ? q.a - z.b : q.b - z.a) < 0.01); if (beyond) need.push(beyond); } if (need.every((q) => !this.held.get(q.id) || mine(q))) { if (t.phase === 'run' || t.phase === 'go') for (const q of need) this.held.set(q.id, t); else if (g < 3) { d = Math.min(d, g); } } else if (g - 1 < d) { d = Math.max(0, g - 1); why = 'signal'; } }
    return { d, why, h };
  }
  /** Something on the rails ahead? boxes: whatever the traffic code reports. Returns free metres. */
  ahead(t, boxes) { const w = this.ways[t.way], look = t.v * t.v / 1.8 + 8, near = boxes.filter((b) => Math.hypot(b.e - t.e, b.n - t.n) < look + 12); if (!near.length) return Infinity; for (let d = 1.5; d < look; d += 1.5) { const [e, n] = w.at(Math.min(w.L, t.s + d)), b = boxOf(e, n, w.heading(Math.min(w.L, t.s + d)), 1.6, SIZE.tramW, 0.25); if (near.some((o) => overlap(b, o))) return Math.max(0, d - 2.5); } return Infinity; }
  /** Cars toward City Centre wait in front of the single line from the moment a tram stands at its last stop until it has come back out. */
  get shut() { return !!this.T.tail && this.list.some((t) => (t.way === 'up' || (t.stop?.id === 'city' && t.phase !== 'run' && t.phase !== 'go')) && this.x(t) > this.T.tail.a - 4 && this.x(t, t.s - this.len) > this.T.tail.a - 1); }
  /** One yes or no for each of this.T.gates. */
  get shuts() { return this.T.gates.map(() => this.shut); }
  /** Has everyone left the single line in front of this tram? */
  swept(t, boxes) { const { tail } = this.T, { main } = lines(), x = this.x(t); return !boxes.some((b) => { if (Math.hypot(b.e - t.e, b.n - t.n) > 330) return false; const o = main.road.near(b.e, b.n); return o.s > tail.a && o.s < x + 4 && o.over < 1 && Math.abs(o.r + SIZE.track) < SIZE.tramW / 2 + b.w; }); }
  step(dt, others = []) {
    for (const t of this.list) {
      const w = this.ways[t.way]; t.t -= dt;
      if (t.phase === 'dwell') { t.door = t.stop.quiet ? 0 : Math.min(1, t.door + dt / 2.4); /* quiet: a place to turn, nobody gets on */ t.v = 0; t.a = 0; if (t.t <= 0) t.phase = 'close'; continue; }
      if (t.phase === 'close') { t.door = Math.max(0, t.door - dt / 2.8); if (t.door === 0) { if (t.stop.end && !t.turned) { // change ends: the tail becomes the nose
        const to = t.way === 'down' ? 'up' : 'down', tail = this.x(t, t.s - this.len); t.way = to; t.flip = !t.flip; t.s = this.ways[to].sOf(tail); t.next = this.ways[to].halts.findIndex((h) => h.s > t.s + 1); t.turned = true; t.trips++; t.t = 5; t.phase = 'turn'; continue; } t.phase = 'go'; t.turned = false; } continue; }
      if (t.phase === 'turn') { if (t.t <= 0) t.phase = 'go'; continue; }
      const q = this.target(t); let d = Math.min(q.d, this.ahead(t, others)); if (t.phase === 'go') { if (this.T.tail && t.way === 'up' && t.stop.id === 'city' && !this.swept(t, others)) { t.blocked += dt; continue; } if (d < 3) { t.blocked += dt; continue; } t.phase = 'run'; t.blocked = 0; }
      for (const o of this.list) if (o !== t && o.way === t.way && o.s > t.s) d = Math.min(d, o.s - this.len - t.s - 6);
      let vt = Math.min(this.top, Math.sqrt(Math.max(0, 2 * 0.95 * Math.max(0, d - 0.02)))); for (let k = 0; k < 40; k += 2) { const l = w.lim[Math.min(w.lim.length - 1, Math.round((t.s + k) / STEP))]; vt = Math.min(vt, Math.sqrt(l * l + 2 * 0.8 * k)); }
      const want = clamp((vt - t.v) / 0.5, -2.2, 1.0), da = clamp(want - t.a, -2.4 * dt, 1.1 * dt); t.a = clamp(t.a + da, -2.2, 1.0); let v = Math.max(0, t.v + t.a * dt); if (v > vt && t.a > -0.9) v = Math.max(vt, t.v - 1.3 * dt); let ds = (t.v + v) / 2 * dt; if (ds > d) { ds = Math.max(0, d); v = 0; } t.s = Math.min(w.L, t.s + ds); t.v = v; t.km += ds / 1000;
      if (d < 1 && v < 0.08 && q.why === 'stop') t.s += Math.min(d, 0.12 * dt * 4); t.blocked = v < 0.05 ? t.blocked + dt : 0;
      if (q.h && q.h.s - t.s < 0.04 && v < 0.3) { t.s = q.h.s; t.v = 0; t.a = 0; t.phase = 'dwell'; t.stop = q.h.stop; t.next++; t.left = (t.left * 7 + 5) % 11; t.t = (q.h.end ? 17 : 11) + t.left; t.side = this.doorSide(t); t.turned = false; }
      const keep = new Set([...this.over(t, t.s), ...this.zones.filter((z) => this.held.get(z.id) === t && (w.dir > 0 ? z.a > this.x(t) - 0.5 : z.b < this.x(t) + 0.5) && (!z.way || z.way === t.way))].map((z) => z.id)); for (const [id, o] of this.held) if (o === t && !keep.has(id)) this.held.delete(id);
    }
    this.pose();
  }
  /** Places every module: bogie modules sit on the rails, the ones between hang from their neighbours. */
  pose() {
    for (const t of this.list) { const w = this.ways[t.way], M = MODULES[this.n], P = [], at = (d) => { const s = t.s - d; if (s >= 0) return w.at(s); const h = w.heading(0.7), a = w.at(0); return [a[0] + Math.sin(h) * s, a[1] + Math.cos(h) * s]; }; let d = 0; const mid = [];
      M.forEach(([l, bogie], i) => { mid.push({ l, d0: d, c: i === 0 ? d + PIVOT : i === M.length - 1 ? d + l - PIVOT : d + l / 2, bogie }); d += l + JOIN; });
      mid.forEach((m, i) => { if (!m.bogie) return; const a = at(m.c - BASE / 2), b = at(m.c + BASE / 2), h = Math.atan2(a[0] - b[0], a[1] - b[1]), e = (a[0] + b[0]) / 2, n = (a[1] + b[1]) / 2, off = m.c - (m.d0 + m.l / 2); P[i] = { e: e + Math.sin(h) * off, n: n + Math.cos(h) * off, h, l: m.l, b: [e, n, h] }; });
      mid.forEach((m, i) => { if (m.bogie) return; const f = P[i - 1], r = P[i + 1], a = [f.e - Math.sin(f.h) * (f.l + JOIN) / 2, f.n - Math.cos(f.h) * (f.l + JOIN) / 2], b = [r.e + Math.sin(r.h) * (r.l + JOIN) / 2, r.n + Math.cos(r.h) * (r.l + JOIN) / 2]; P[i] = { e: (a[0] + b[0]) / 2, n: (a[1] + b[1]) / 2, h: Math.atan2(a[0] - b[0], a[1] - b[1]), l: m.l }; });
      t.parts = P; t.e = P[0].e; t.n = P[0].n; t.h = P[0].h; }
  }
  /** One box per module, in the same form as boxOf in src/traffic.js, with speed v, so cars can see them. */
  boxes() { const o = []; for (const t of this.list) t.parts.forEach((p, i) => { const b = boxOf(p.e, p.n, p.h, p.l + JOIN, SIZE.tramW); b.v = t.v; b.tram = t.id; b.part = i; o.push(b); }); return o; }
}
