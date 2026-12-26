// People at the stops of the long tram line: they wait, go to the doors when a tram comes in, let the others out first and get on. Numbers only, nothing is drawn, so scripts/check-tram.mjs can test it.
// All of them are imagined, like the line itself; how many there would be is not known. Only the stop nearest to the viewer has people: stops are 280 m and more apart, so no one sees the next one empty.
import { MODULES, JOIN, tramLength } from './run.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), stream = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CAB = 2.56, HUNG = [1.48, 4.52]; // middle of the doors from the front of a module (PLAN in tram.js)
/** Middle of every door from the middle of the tram, metres. */
export function doorsOf(n) { const M = MODULES[n], half = tramLength(n) / 2, o = []; let d = 0; M.forEach(([l], i) => { if (i === 0) o.push(d + CAB); else if (i === M.length - 1) o.push(d + l - CAB); else if (l === 6) for (const c of HUNG) o.push(d + c); d += l + JOIN; }); return o.map((v) => v - half); }
export const EDGE = 1.0, SIZE_OF = 0.23, PACE = 1.15; // m kept from the edge while waiting: behind the studded strip, which ends at 0.8 m; half a person; walking pace
/** Closest that the middles of two people come: shoulder beside shoulder. BESIDE: how far from the middle of a door those stand who want to get on; INSIDE: where they stop in the tram, beside the door and beyond it. */
export const APART = 0.57, BESIDE = 0.95, INSIDE = [0.5, -1.0];
const out = (q) => q.state !== 'away', turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** People at the stop. They keep the order in which they stand: whoever waits furthest to the left goes to the leftmost place that is used, so nobody has to go past anybody on the way to a door.
 *  Those who get off were in the tram before it came in; they go straight across the row of those who wait and then along behind it. Those who get on ride away in the tram. Whoever has no room to go on stands still. */
export class Passengers {
  /** plan: layout() of the long line; trams: () => the Trams of run.js; n: how many people there are in all. */
  constructor(plan, trams, n = 26, seed = 7) {
    this.P = plan; this.trams = trams; this.r = stream(seed); this.doors = doorsOf(plan.T.modules); this.stop = null; this.sides = []; this.done = { on: 0, off: 0, late: 0 };
    this.list = Array.from({ length: n }, (_, i) => ({ i, state: 'away', x: 0, v: 0, tx: 0, tv: 0, sp: 0, face: 0, pf: null, door: -1, t: 0, look: 0, held: 0, pace: PACE * (0.85 + 0.3 * this.r()) }));
    const S = this.doors.flatMap((c, d) => [-1, 1].map((s) => ({ d, s, x: c + s * BESIDE }))).sort((a, b) => a.x - b.x); this.slots = S; this.most = S.length - 1; // at every door one place on each side; never more people at a platform than places, so nobody stands in the row without one
  }
  /** Depth of a platform where people stand: from the edge to the benches of the shelter (things.js). */
  static room(p) { const w = p.w - 0.02, deep = clamp(w * 0.92, 1.5, 2.4); return [EDGE, Math.max(EDGE + APART - 0.02, w * 0.56 + 0.36 * deep - 0.44 - SIZE_OF - 0.05)]; }
  /** A free place to wait: in one loose row behind the strip, so that there is a way behind it. */
  spot(pf) { const mine = this.list.filter((q) => q.pf === pf && out(q) && q.state !== 'in'); let best = null, far = -1; for (let k = 0; k < 40; k++) { const x = pf.x + (this.r() + this.r() - 1) * (pf.b - pf.a - 5) / 2, v = EDGE + 0.1 * this.r(), d = Math.min(9, ...mine.flatMap((q) => [Math.abs(q.x - x), q.state === 'leave' ? 9 : Math.abs(q.tx - x)])); if (d > far) { far = d; best = [x, v]; } if (d > 1.5) break; } return far > 0.75 ? best : null; }
  wait(q, pf, stay = false) { if (stay) { q.tx = q.x; q.tv = clamp(q.v, EDGE, EDGE + 0.12); } else { const p = this.spot(pf); if (!p) return false; [q.tx, q.tv] = p; } q.pf = pf; q.state = 'wait'; q.off = false; q.door = -1; q.t = 0; q.look = (this.r() - 0.5) * 1.5; return true; }
  stand(q, pf) { if (!this.wait(q, pf)) return false; q.x = q.tx; q.v = q.tv; q.sp = 0; q.held = 0; q.face = -Math.PI / 2 + q.look; return true; }
  /** near: the stop with people, or null. many: share of all the people who are out (night and rain). */
  go(stop, many = 1) { this.stop = stop; this.sides = stop ? this.P.T.platforms.filter((p) => p.stop === stop) : []; for (const q of this.list) q.state = 'away'; for (const p of this.sides) p.seen = null; if (!stop) return; const n = Math.min(Math.round(this.list.length * 0.72 * many), this.sides.length * this.most); for (let i = 0; i < n; i++) this.stand(this.list[i], this.sides[i % this.sides.length]); }
  /** The tram that stands at a platform or is coming in. */
  tramAt(pf) { const R = this.trams(); for (const t of R?.list || []) { if (pf.dir !== 0 && pf.dir !== (t.way === 'down' ? 1 : -1)) continue; if (t.stop === pf.stop && !['run', 'go'].includes(t.phase)) return { t, here: t.phase === 'dwell' }; const h = R.ways[t.way].halts[t.next]; if (t.phase === 'run' && h?.stop === pf.stop && h.s - t.s < 60) return { t, here: false }; } return null; }
  /** Middle of a tram along the line. */
  mid(t) { const R = this.trams(); return (R.x(t) + R.x(t, t.s - R.len)) / 2; }
  /** Everybody who waits at pf gets one of the places beside the doors: all together walk as little as possible, and their order stays. */
  share(pf, who) { const Q = who.sort((a, b) => a.x - b.x), S = this.slots, n = Q.length, m = S.length, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(1e9)); D[0].fill(0); for (let i = 1; i <= n; i++) for (let j = i; j <= m; j++) D[i][j] = Math.min(D[i][j - 1], D[i - 1][j - 1] + Math.abs(pf.x + S[j - 1].x - Q[i - 1].x) ** 1.3); for (let i = Math.min(n, m), j = m; i > 0; j--) if (D[i][j] < D[i][j - 1] || j === i) { const q = Q[i - 1], s = S[j - 1]; q.state = 'queue'; q.door = s.d; q.side = s.s; q.tx = pf.x + s.x; q.tv = EDGE + 0.04 * (q.i % 3); i--; } }
  /** unseen(x, pf, v): nobody looks at this place now. */
  step(dt, many = 1, unseen = () => false) {
    if (!this.stop) return; const L = this.list, [IN, DEEP] = INSIDE;
    for (const pf of this.sides) {
      const A = this.tramAt(pf), mine = L.filter((q) => q.pf === pf && out(q)), lane = Passengers.room(pf)[1]; pf.seen ??= null;
      if (!A) { pf.seen = null; for (const q of mine) if (q.state === 'queue') this.wait(q, pf, true); }
      else {
        const { t, here } = A, last = t.stop?.end && here && !t.turned, key = t.id + t.way; if (pf.seen !== key) { pf.seen = key; pf.clock = 0;
          // who gets off stands inside at a door already, two at most at each
          if (!here || t.door < 0.05) { const free = L.filter((q) => q.state === 'away'), n = Math.min(free.length, Math.round((last ? 7 : 3) * (0.5 + this.r())) * (many > 0.3 ? 1 : 0)), at = this.doors.flatMap((_, d) => [[d, -1], [d, 1]]); for (let k = 0; k < n; k++) { const [[d, s]] = at.splice(Math.floor(this.r() * at.length), 1), q = free[k]; Object.assign(q, { state: 'in', pf, tram: t, door: d, side: s, off: true, gone: false, dx: this.doors[d] + s * IN, v: DEEP, sp: 0, face: Math.PI / 2, held: 0 }); q.x = this.mid(t) + q.dx; } }
          this.share(pf, mine.filter((q) => q.state === 'wait' && !q.off).slice(0, this.slots.length)); }
        pf.clock += dt; if (here && t.door > 0.85) { const busy = new Set(L.filter((q) => q.pf === pf && (q.state === 'on' || (q.state === 'off' && q.v < EDGE + 0.25))).map((q) => q.door)), leaving = (d) => L.some((q) => q.state === 'in' && q.tram === t && q.off && q.door === d);
          for (const q of L) if (q.state === 'in' && q.tram === t && q.off && !busy.has(q.door)) { q.state = 'off'; q.off = false; q.leg = 0; busy.add(q.door); this.done.off++; }
          for (const q of mine.filter((o) => o.state === 'queue').sort((a, b) => Math.hypot(a.x - a.tx, a.v - a.tv) - Math.hypot(b.x - b.tx, b.v - b.tv))) if (!busy.has(q.door) && !leaving(q.door) && t.t > 3 && Math.hypot(q.x - q.tx, q.v - q.tv) < 0.5) { q.state = 'on'; q.leg = 0; busy.add(q.door); }
          // the doors wait for whoever stands in them; who has not got that far stays behind
          if (t.t < 0.8) for (const q of L) if (q.pf === pf && q.state === 'on') { if (q.v > 0.6) { this.done.late++; this.wait(q, pf, true); } else t.t = Math.max(t.t, 0.15); } else if (q.pf === pf && q.state === 'off' && q.v < 0.6) t.t = Math.max(t.t, 0.15);
        } else if (!here && t.phase === 'close') for (const q of mine) if (q.state === 'queue') { this.done.late++; this.wait(q, pf, true); }
      }
      for (const q of mine) { const c = pf.x + this.doors[q.door];
        if (q.state === 'on') { if (q.leg === 0) { q.tx = c; q.tv = 0.62; if (Math.abs(q.x - c) < 0.12 && q.v < 0.72) q.leg = 1; } if (q.leg === 1) { q.tx = c; q.tv = DEEP + 0.2; if (q.v < -0.55) q.leg = 2; } if (q.leg === 2) { q.tx = c + q.side * IN; q.tv = DEEP; if (Math.hypot(q.x - q.tx, q.v - q.tv) < 0.08) { q.state = 'in'; q.tram = A?.t || null; q.off = false; q.gone = true; q.dx = q.x - (q.tram ? this.mid(q.tram) : pf.x); q.sp = 0; this.done.on++; if (!q.tram) q.state = 'away'; } } }
        if (q.state === 'off') { if (q.leg === 0) { q.tx = c; q.tv = -0.55; if (Math.abs(q.x - c) < 0.1) q.leg = 1; } if (q.leg === 1) { q.tx = c; q.tv = lane; if (q.v > lane - 0.1) { q.state = 'leave'; q.t = 0; const end = q.x > pf.x ? 1 : -1, F = L.filter((o) => o !== q && o.pf === pf && o.state === 'leave' && o.end === end).length; q.end = end; q.tx = pf.x + end * ((pf.b - pf.a) / 2 - 0.6 - 0.8 * F); q.tv = lane; } } }
        if (q.state === 'leave') { q.t += dt; if (Math.abs(q.x - q.tx) < 0.6 && unseen(q)) q.state = 'away'; } }
      // who comes to the stop comes while nobody looks: there is no way over the lane for cars worked out yet
      const n = L.filter((q) => q.pf === pf && (q.state === 'wait' || q.state === 'queue')).length, goal = Math.min(this.most, Math.round(L.length * 0.72 * many / this.sides.length)); if (!A && n < goal) { const q = L.find((o) => o.state === 'away'); if (q && this.stand(q, pf) && !unseen(q)) q.state = 'away'; }
      if (n > goal + 1) { const q = L.find((o) => o.pf === pf && o.state === 'wait' && unseen(o)); if (q) q.state = 'away'; }
    }
    // those in the tram go with it, until nobody sees them or it is well away
    for (const q of L) if (q.state === 'in') { const t = q.tram, x = this.mid(t) + q.dx; if (Math.abs(x - q.pf.x) > 75 || (q.gone && unseen(q)) || (!q.off && !q.gone) || (q.off && t.stop !== q.pf.stop && ['go', 'close'].includes(t.phase))) { q.state = 'away'; continue; } q.x = x; }
    for (const q of L) {
      if (!out(q) || q.state === 'in') continue; const pf = q.pf, dx = q.tx - q.x, dv = q.tv - q.v, D = Math.hypot(dx, dv), door = q.state === 'on' || q.state === 'off', goal = D < 0.05 ? 0 : Math.min(q.pace, 0.22 + D * 1.5);
      // Look beyond the hard clearance test. Ease off behind a slower
      // neighbour and lead with the shoulder away from the approaching body.
      let shoulder = 0, pace = goal;
      if (goal) for (const o of L) {
        if (q === o || o.pf !== pf || !out(o) || o.state === 'in') continue;
        const x = o.x - q.x, v = o.v - q.v;
        if (Math.abs(x) > 2 || Math.abs(v) > 2) continue;
        const front = (dx * x + dv * v) / D, side = (dx * v - dv * x) / D;
        if (front < -.15 || front > 1.7 || Math.abs(side) > .86) continue;
        const close = clamp((1.7 - front) / 1.1, 0, 1) * clamp((.86 - Math.abs(side)) / .42, 0, 1);
        if (close > Math.abs(shoulder)) shoulder = (side > 0 ? -1 : 1) * close;
        if (!door && front > .25) pace = Math.min(pace, goal * (1 - .38 * close));
      }
      q.shoulder = (q.shoulder || 0) + (shoulder - (q.shoulder || 0)) * Math.min(1, dt * 6);
      q.sp += clamp(pace - q.sp, -3 * dt, 1.6 * dt);
      let go = 0; if (D > 0.05 && q.sp > 0.01) { const k = Math.min(q.sp * dt, D) / D; // straight on, or a little to one side; whatever would bring two closer than APART is not done
        const free = (x, v) => { for (const o of L) { if (o === q || !out(o) || o.pf !== pf || (o.state === 'in' && !door)) continue; const d = Math.hypot(o.x - x, o.v - v), min = o.state === 'in' ? 0.36 : APART; if (d < min && d < Math.hypot(o.x - q.x, o.v - q.v)) return false; } return true; }, ahead = (a, m) => { const c = Math.cos(a), s = Math.sin(a), ux = (dx * c - dv * s) / D, uv = (dx * s + dv * c) / D; return free(q.x + ux * m, q.v + uv * m) && free(q.x + ux * k * D, q.v + uv * k * D); };
        const lo = door ? -1.3 : EDGE - 0.12, hi = Passengers.room(pf)[1] + 0.12; const steer = !door && D > .7 && Math.abs(shoulder) > .4 ? .33 * shoulder : 0;
        for (const a of door && q.v < 0.9 ? [0] : [steer, 0.35, -0.35, 0.8, -0.8, 1.2, -1.2]) { if (!ahead(a, Math.min(D, 0.35))) continue; const c = Math.cos(a), s = Math.sin(a), x = q.x + (dx * c - dv * s) * k, v = q.v + (dx * s + dv * c) * k; if (v < lo - 1e-6 && v < q.v || (v > hi && v > q.v)) continue; go = Math.hypot(x - q.x, v - q.v); q.way = Math.atan2(v - q.v, x - q.x); q.x = x; q.v = v; break; } }
      if (go === 0) { q.sp = 0; q.held = D > 0.05 ? q.held + dt : 0; if (q.held > 1.5 && q.state === 'wait') { q.tx = q.x; q.tv = q.v; } if (q.held > 1.5 && q.state === 'leave') { q.tx = q.x; } } else q.held = 0;
      if (door && q.v < 0.3 && q.leg === 1) { const c = pf.x + this.doors[q.door]; q.x = clamp(q.x, c - 0.28, c + 0.28); }
      // which way they look, 0 = along the line, a quarter turn = away from the track: walkers where they go, those who wait toward the track or up the line
      const face = go > 0 ? q.way : q.state === 'leave' ? q.face : -Math.PI / 2 + (q.look || 0) * (q.state === 'wait' ? 1 : 0.3); const rate = go ? 2.45 : 1.65; q.face += clamp(turn(face - q.face), -rate * dt, rate * dt);
    }
  }
  /** Where a person is on the map: [e, n, heading, x, q]. The heading is 0 to the north and grows to the east. */
  place(q) { const pf = q.pf, s = pf.side ? 1 : -1, T = this.P.T, inner = pf.side ? T.qu(q.x) + (pf.q0 - T.qu(pf.x)) : T.qd(q.x) + (pf.q1 - T.qd(pf.x)), c = inner + s * q.v, L = this.P.line, a = L.at(q.x, c), b = L.at(q.x + 0.5, c), ex = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...ex) || 1, r = L.at(q.x, c + 0.5), er = [(r[0] - a[0]) * 2, (r[1] - a[1]) * 2], co = Math.cos(q.face), si = Math.sin(q.face) * s; return [a[0], a[1], Math.atan2(co * ex[0] / l + si * er[0], co * ex[1] / l + si * er[1]), q.x, inner + s * Math.max(0.05, q.v)]; }
}
