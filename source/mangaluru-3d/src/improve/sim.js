// What might happen on the road if the imagined tram line (long.js) were there: cars and buses as a flow through 20 m pieces of road, eight trams one by one, people who choose.
// Numbers only and always the same for the same seed. It answers "what if", never "what will": most of what it starts from is assumed (sim.seed.js). Run by scripts/tram-sim.mjs.
import { layout } from './section.js';
import { Trams, doorsOfCount } from './sim.trams.js';
import { SEED, WEATHER, MIX } from './sim.seed.js';

export const CELL = 20;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TRACK = 3; // m of road that one track takes from cars
export const stream = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const middle = () => Object.fromEntries(Object.entries(SEED).map(([k, v]) => [k, v.value]));
/** One draw of every number between its low and high end, most often near its middle value. */
export const draw = (r) => Object.fromEntries(Object.entries(SEED).map(([k, { value: m, low: a, high: b }]) => { const u = r(), c = (m - a) / (b - a || 1); return [k, u < c ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m))]; }));

/** The road in pieces of 20 m, both ways, as it is and as planned. parked: [{e, n, W}] of today between the kerbs. dir 0 = to KSRTC. */
export function road(parked = []) {
  const P = layout({ tram: 'long' }), L = P.line, T = P.T, x0 = T.x0, n = Math.floor((T.x1 - x0) / CELL), at = (e, n) => L.road.near(e, n).s, solo = Trams(P), big = [['Clock Tower', L.tower], ['Hampankatta', at(-311, -877)], ['Govinda Pai Circle', at(-517, -127)], ['PVS Circle', at(-333, 8)], ['Lalbagh', at(-657, 1058)]];
  const lost = [new Float64Array(L.n), new Float64Array(L.n)]; for (const p of parked) { const o = L.road.near(p.e, p.n), g = o.r > 0 ? 1 : 0, W = L.W[g][Math.round(o.s)]; if (o.over > 0.5 || o.d < 2.5 || !(o.d < W)) continue; for (let x = Math.max(0, Math.round(o.s) - 2); x <= Math.min(L.n - 1, Math.round(o.s) + 2); x++) lost[g][x] = Math.max(lost[g][x], W - (o.d - p.W / 2)); }
  const way = (d) => Array.from({ length: n }, (_, i) => { const xs = Array.from({ length: CELL }, (_, k) => Math.min(L.n - 1, Math.round(x0 + i * CELL + k))), one = xs.every((x) => L.oneWay(x)), m = (x) => (L.map.find((q) => x <= q.x1)?.R.median ? 0.45 : 0.1), mean = (f) => { const v = xs.map(f).sort((a, b) => a - b); return v[Math.floor(v.length * 0.2)]; };
    /* today both ways have half the road each, wherever the line of the trams lies in it */ const all = mean((x) => L.W[0][x] + L.W[1][x] - (one ? 0 : 2 * m(x)) - lost[0][x] - lost[1][x]), today = one ? (d ? 0 : all) : all / 2, shared = xs.filter((x) => P.shared(x, d)).length > CELL / 2, plan = one && d ? 0 : shared ? TRACK + 0.2 : Math.max(TRACK + 0.2, mean((x) => P.at(x, d, 'lane') - P.at(x, d, 'plat')));
    const x = x0 + i * CELL + CELL / 2, p = L.at(x, 0); return { x, e: p[0], n: p[1], road: L.onRoad(x).R.name, today: clamp(today, 0, 9), plan: clamp(plan, 0, 8), shared: shared && !(one && d), none: one && !!d, gate: big.find(([, q]) => q > x - CELL / 2 && q <= x + CELL / 2)?.[0] || null, stop: L.stops.find((s) => Math.abs(s.x - x) <= CELL / 2)?.id || null, bus: false, tram: solo.times[d][i] ?? 3 }; });
  const ways = [way(0), way(1)], mid = (a, b, c) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c)); for (const W of ways) { const w = W.map((c) => c.today); for (let i = 0; i < W.length; i++) if (!W[i].none) { const l = W[i - 1]?.none ? w[i + 1] : (w[i - 1] ?? w[i + 1]), r = w[i + 1] ?? w[i - 1]; W[i].today = Math.max(mid(l, w[i], r), W[i].plan); } } // one odd piece in the middle of a junction does not count; the plan never has more room than today
  ways[1].reverse(); // in the direction of travel
  for (const W of ways) for (let i = 0; i < W.length; i++) if (W[i].stop) { let j = Math.min(W.length - 1, i + 4); while (j < W.length - 1 && (W[j].shared || W[j].gate || W[j + 1].gate || W[j - 1].gate)) j++; if (!W[j].none && !W[j].gate && !W[j].shared) W[j].bus = true; } // where buses stop is not mapped: taken at the first ordinary piece of road at least 80 m past the tram stop
  return { ways, n, stops: L.stops, length: T.x1 - x0, trams: T.count, doors: doorsOfCount(T.modules), line: L };
}

/** An hour and a half of rush. plan: with the tram. flow: share of today's cars left on the road; busShare: share of today's buses left; riders: people an hour and way on the tram. Returns minutes for a car from end to end, minutes for a tram, and where it stands. */
export function run(R, Q, { plan = true, weather = 'dry', flow = 1, busShare = 1, riders = 600, minutes = 90, widen = null, seed = 1 } = {}) {
  const w = WEATHER[weather], vf = Q.free / 3.6 / w.road, dt = Math.min(2.4, CELL / (Q.free / 3.6)), damp = 1 / (1 + 0.5 * (w.road - 1)), r = stream(seed), out = { car: [0, 0], tram: [0, 0], queue: [], cap: [], done: [0, 0], came: [0, 0], left: [0, 0] };
  const ways = R.ways.map((C, d) => { const from = C.findIndex((c) => !c.none), to = C.length - [...C].reverse().findIndex((c) => !c.none), N = C.length, width = C.map((c, i) => (widen?.[d]?.has(i) ? Math.max(c.today, c.plan) : plan ? c.plan : c.today)), own = C.map((c) => !!plan && !c.shared && !c.none), gate = C.map((c) => (c.gate ? Q.green : 1)), full = width.map((v) => v * CELL * Q.jam);
    const stand = Math.min(0.95, Q.buses * busShare * Q.busStop / 3600), hold = C.map((c, i) => (c.bus ? 1 - stand * Math.min(1, 2.7 / Math.max(0.1, width[i])) : 1)), base = width.map((v, i) => v * Q.perMetre * damp * gate[i] * hold[i] / 3600); // PCU a second
    const today = Math.min(...C.map((c, i) => (c.none ? 1e9 : c.today * Q.perMetre * (c.gate ? Q.green : 1) * (c.bus ? 1 - Math.min(0.95, Q.buses * Q.busStop / 3600) * Math.min(1, 2.7 / Math.max(0.1, c.today)) : 1)))) / 3600, bus = Q.buses * MIX.bus.pcu / 3600, all = today * Q.demand; // PCU a second that want in, on a dry day today
    out.cap[d] = base; return { C, N, from, to, width, own, full, base, k: new Float64Array(N), f: new Float64Array(N + 1), v: new Float64Array(N).fill(vf), wait: 0, want: Math.max(0, all - bus) * flow + Math.min(bus, all) * busShare, shut: new Float64Array(N), q: new Float64Array(N) }; });
  const back = 1 / 3.2, steps = Math.round(minutes * 60 / dt), warm = Math.round(15 * 60 / dt), n = R.n, trams = [], halts = R.ways.map((C) => C.map((c) => !!c.stop)), perStop = riders / Math.max(1, R.stops.length - 1) / 3600, last = R.ways.map(() => ({})), red = (1 - Q.green) ** 2 * Q.cycle / 2 * (1 - Q.priority);
  if (plan) for (let i = 0; i < R.trams; i++) { const g = i % 2; trams.push({ d: g, i: Math.floor((i + 0.5) / R.trams * n), left: 0, start: null, stood: false }); }
  let pcuOut = [0, 0], tramT = [[], []], blocked = 0;
  for (let t = 0; t < steps; t++) {
    const rush = t * dt < (minutes - 30) * 60 ? 1 : 0.6; // the last half hour is calmer, so a queue can drain
    for (const W of ways) W.shut.fill(0);
    for (const a of trams) { const W = ways[a.d], c = W.C[a.i]; if (a.left <= 0 || a.enter) { // entering a piece: how long does it take?
        if (a.enter) { a.enter = false; const v = Math.max(0.6, W.v[a.i]), s = W.own[a.i] ? (1 - Q.keepOff) * clamp(1 - v / vf, 0, 1) : 0, free = c.tram * (weather === 'heavy' ? 1.15 : 1); let time = c.shared && !c.none ? Math.max(free, CELL / v) : (1 - s) * free + s * Math.max(free, CELL / v); if (c.gate) time += red * (0.5 + r()); a.dwell = 0; if (halts[a.d][a.i]) { const gap = Math.min(1200, (t - (last[a.d][c.stop] ?? t - 210 / dt)) * dt), got = perStop * gap; last[a.d][c.stop] = t; a.dwell = Q.doorsDead + 2 * got * Q.board / R.doors * (0.8 + 0.4 * r()); time += a.dwell; } a.left = time; } }
      if (a.dwell > 0 && c.shared && a.left > 0) { W.shut[a.i] = 1; a.dwell -= dt; } }
    for (let d = 0; d < 2; d++) { const W = ways[d], { k, f, v, width, base, full, own } = W; W.wait += W.want * rush * dt; if (t >= warm) out.came[d] += W.want * rush * dt;
      for (let i = W.from; i <= W.to; i++) { const room = (j) => { const s = own[j] ? (1 - Q.keepOff) * clamp(1 - v[j] / vf, 0, 1) * TRACK : 0, m = (width[j] + s) / (width[j] || 1); return m; };
        const send = i === W.from ? W.wait : Math.min(k[i - 1] * vf * dt / CELL, base[i - 1] * room(i - 1) * dt) * (W.shut[i - 1] ? 0 : 1), take = i === W.to ? 1e9 : Math.min(base[i] * room(i) * dt, Math.max(0, full[i] * room(i) - k[i]) * back * vf * dt / CELL * 1.6); f[i] = Math.max(0, Math.min(send, take)); }
      W.wait -= f[W.from]; let on = W.wait; for (let i = W.from; i < W.to; i++) { k[i] += f[i] - f[i + 1]; v[i] = k[i] > 1e-6 ? clamp(f[i + 1] / dt * CELL / k[i], 0.25, vf) : vf; on += k[i]; if (t >= warm) W.q[i] += clamp(1 - v[i] / vf, 0, 1); }
      if (t >= warm) { out.car[d] += on * dt; pcuOut[d] += f[W.to]; } }
    for (const a of trams) { a.left -= dt; if (a.left > 0) continue; if (a.turn) { a.turn = false; a.d = 1 - a.d; a.i = 0; a.enter = true; a.start = t; continue; } if (a.i >= n - 1) { if (a.start !== null && t >= warm) tramT[a.d].push((t - a.start) * dt / 60); a.turn = true; a.left = Q.layover; continue; } if (trams.some((b) => b !== a && b.d === a.d && !b.turn && b.i > a.i && b.i - a.i < 3)) { blocked += dt; continue; } a.i++; a.enter = true; }
  }
  const km = R.length / 1000, mean = (l) => (l.length ? l.reduce((p, q) => p + q, 0) / l.length : NaN); for (let d = 0; d < 2; d++) { const W = ways[d]; out.queue[d] = Array.from(W.q, (q) => q / (steps - warm)); const len = (W.to - W.from) * CELL / R.length; const rest = W.C.reduce((q, c, i) => q + (c.gate && i >= W.from ? (1 - Q.green) ** 2 * Q.cycle / 2 / (1 - Q.green * Math.min(0.95, W.want / W.base[i])) : 0), 0); /* the red light, which a flow does not feel */ out.want = ((out.want || 0) * d + W.want * 3600) / (d + 1); out.car[d] = (out.car[d] / Math.max(1e-6, out.came[d]) + rest) / 60 / len; out.tram[d] = mean(tramT[d]); out.done[d] = pcuOut[d]; out.left[d] = W.wait + W.k.reduce((p, q) => p + q, 0); }
  out.minutes = (out.car[0] + out.car[1]) / 2; out.ride = mean([...tramT[0], ...tramT[1]]); out.kmh = km / out.ride * 60; const round = 2 * (out.ride + Q.layover / 60); out.headway = plan ? round / R.trams : NaN; out.bunched = blocked; return out;
}

/** People on the road today: would they take the tram? times: minutes from end to end by car and by tram, minutes between trams. */
export function choose(R, Q, { car, ride, headway }, { weather = 'dry', load = 0.6, people = 600, seed = 5, stairs = 0 } = {}) {
  const r = stream(seed), w = WEATHER[weather], km = R.length / 1000, X = R.stops.map((s) => s.x - R.stops[0].x), share = { two: [0, 0], car: [0, 0], auto: [0, 0], bus: [0, 0] }, modes = ['two', 'car', 'auto', 'bus'];
  for (let i = 0; i < people; i++) { const m = modes[i % 4], far = r() < Q.through, a = r() * R.length, b = r() * R.length, d = Math.abs(a - b), g = Math.abs, foot = (p) => { const s = Math.min(...X.map((x) => g(x - p))); return s; }, off = () => -Math.log(1 - r() * 0.98) * Q.aside, along = far ? Math.max(d, km * 500) : d; share[m][1]++; if (along < 400) continue;
    const walk = (foot(a) + off() + (far ? 60 : foot(b) + off())) / 1000 / Q.walkSpeed * 60, wait = headway / 2, inside = along / 1000 / km * ride, taste = 0.6 + 0.8 * r(), tram = (walk * w.walk + stairs) * Q.walkWeight + wait * Q.waitWeight + inside * (1 + Q.crowdWeight * clamp(load, 0, 1.2) ** 2) - Q.comfort * taste * (inside / 8) + (far ? Q.change : 0) + Q.fare / Q.minute;
    const go = along / 1000 / km * car, own = m === 'two' ? go * 0.8 + w.two + along / 1000 * 2 / Q.minute + Q.habit * taste : m === 'car' ? go + Q.parkHassle + along / 1000 * 8 / Q.minute + Q.habit * taste : m === 'auto' ? go + 3 * Q.waitWeight + (35 + 15 * Math.max(0, along / 1000 - 1.5)) / Q.minute / 1.5 : (off() + 150) / 1000 / Q.walkSpeed * 60 * Q.walkWeight * w.walk + 4 * Q.waitWeight + go * 1.35 * (1 + Q.crowdWeight * 0.7) + 12 / Q.minute; const gap = m === 'car' || m === 'two' ? tram - own + 2 * Q.habit * taste : tram - own; if (r() < 1 / (1 + Math.exp(gap / 4))) share[m][0]++; }
  return Object.fromEntries(modes.map((m) => [m, share[m][0] / share[m][1]]));
}
/** From shares of people who change over to cars' worth of road saved and riders an hour and way. pcu: what wants in, an hour and way. */
export function moved(Q, S, pcu) {
  const bus = Math.min(pcu * 0.6, Q.buses * MIX.bus.pcu), cars = pcu - bus, kinds = ['two', 'car', 'auto', 'van'], per = kinds.reduce((s, k) => s + MIX[k].share * MIX[k].pcu, 0), n = cars / per; let saved = 0, riders = Q.buses * MIX.bus.people * S.bus; for (const k of kinds) { const v = n * MIX[k].share * (S[k] || 0); saved += v * MIX[k].pcu; riders += v * MIX[k].people; } return { off: saved / cars, riders, cars, bus };
}
/** Door to door along the line for stops this far apart, minutes as they feel. */
export function spacing(R, Q, gap, { weather = 'dry', seed = 9, people = 500 } = {}) {
  const r = stream(seed), n = Math.max(1, Math.round(R.length / gap)), g = R.length / n, w = WEATHER[weather], lose = Q.doorsDead + 14 + 400 / n * 0.3, ride = (R.length / 9.2 + (n - 1) * lose + 5 * (1 - Q.green) ** 2 * Q.cycle / 2 * (1 - Q.priority)) / 60, head = 2 * (ride + Q.layover / 60) / R.trams; let sum = 0;
  for (let i = 0; i < people; i++) { const a = r() * R.length, b = r() * R.length, d = Math.abs(a - b), near = (x) => Math.abs(x - Math.round(x / g) * g), off = -Math.log(1 - r() * 0.98) * Q.aside - Math.log(1 - r() * 0.98) * Q.aside, walk = (near(a) + near(b) + off) / 1000 / Q.walkSpeed * 60; sum += walk * Q.walkWeight * w.walk + head / 2 * Q.waitWeight + d / R.length * ride; } return { felt: sum / people, ride, head };
}
