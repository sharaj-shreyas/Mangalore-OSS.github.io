// The three imagined lines on the same road, asked the same question: how many vehicles would leave it, how much room is left for the rest, how long does a trip by car take then?
// The same people, the same 240 draws of uncertain numbers and one train every so many minutes as in the tram model (src/improve/sim.js). What if, no forecast.
// node scripts/three-lines.mjs            a short look (40 draws)
// node scripts/three-lines.mjs --write    all draws; writes src/data/three-lines.json and docs/THREE-LINES.md
import { readFileSync, writeFileSync } from 'node:fs';
import { road, run, draw, stream, choose, moved } from '../src/improve/sim.js';
import { MIX } from '../src/improve/sim.seed.js';
import { metroPlan, pillarPlan } from '../src/improve/metro.js';
import { OVER } from '../src/improve/metro.sizes.js';
import { parking } from '../src/traffic.js';
import { EDGE } from '../src/site.js';
import { LAMPS_ALL } from '../src/places/index.js';

const WRITE = process.argv.includes('--write'), N = WRITE ? 240 : 40, R = road(parking(EDGE, LAMPS_ALL)), r = stream(41), D = Array.from({ length: N }, () => draw(r));
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + t); };
const q = (l, p) => { const a = l.filter(Number.isFinite).sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; }, band = (l, d = 2) => ({ mid: +q(l, 0.5).toFixed(d), low: +q(l, 0.1).toFixed(d), high: +q(l, 0.9).toFixed(d) });
// minutes from end to end, doors closing to standing (scripts/check-metro.mjs), and minutes on stairs and lifts for one trip, both ends together: assumed, low to high
const LINES = { tram: { name: 'Tram on the road', stairs: [0, 0] }, up: { name: 'Metro on pillars', stairs: [1.5, 3] }, down: { name: 'Metro under the street', stairs: [3, 6] } };
const rides = (which) => { const P = metroPlan(which), L = P.line, s = L.stops, top = P.T.top; let t = 0; for (let i = 1; i < s.length; i++) { const A = s[i - 1].x, n = Math.ceil(s[i].x - A), v = new Float64Array(n + 1).fill(top); for (let k = 0; k <= n; k++) { const [a, b, c] = [-8, 0, 8].map((d) => L.at(A + k + d)), h = Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]), rad = 8 / Math.max(1e-6, Math.abs(Math.atan2(Math.sin(h), Math.cos(h)))); v[k] = Math.min(top, Math.sqrt(P.T.push * rad)); } v[0] = v[n] = 0; for (let k = 1; k <= n; k++) v[k] = Math.min(v[k], Math.sqrt(v[k - 1] ** 2 + 2)); for (let k = n - 1; k >= 0; k--) v[k] = Math.min(v[k], Math.sqrt(v[k + 1] ** 2 + 2)); for (let k = 1; k <= n; k++) t += 2 / (v[k] + v[k - 1]); if (i < s.length - 1) t += 25; } return t / 60; };
// the road beside the pillars: half the raised strip goes from each way where the strip runs beside the piece, less the divider that is there today
const PP = pillarPlan(), cut = (c) => { const m = R.line.map.find((o) => c.x <= o.x1)?.R.median ? 0.45 : 0.1; return [-8, -4, 0, 4, 8].some((d) => PP.on(c.x + d)) ? Math.max(0, OVER.foot / 2 - m) : 0; };
const narrow = { ...R, ways: R.ways.map((W) => W.map((c) => ({ ...c, today: c.none ? c.today : Math.max(2.95, c.today - cut(c)) }))) }, near = (id) => ({ ...R, stops: metroPlan(id).line.stops.map((s) => { const p = metroPlan(id).line.at(s.x, 0); return { id: s.id, x: R.line.road.near(p[0], p[1]).s }; }) });
// the owner's rule of 2026-12-26: where it is narrow only trams run. Cars take another street there. How wide that street is nobody has measured: taken as wide as today's road, a kind guess. The way round is 3 to 8 % longer (scripts/tram-detour.mjs, small streets too).
const only = R.ways.map((W) => W.filter((c) => c.shared && !c.none).length / W.filter((c) => !c.none).length), alone = { ...R, ways: R.ways.map((W) => W.map((c) => (c.shared && !c.none ? { ...c, shared: false, plan: c.today } : c))) }, ROUND = [0.03, 0.08]; console.log('only trams on', only.map((v) => Math.round(v * 100) + ' %').join(' and '));
const S = { up: near('up'), down: near('down') }, ride = { up: rides('up'), down: rides('down') }; { const all = R.ways[0].filter((c) => !c.none), on = all.filter((c) => cut(c) > 0).length / all.length; say(on > 0.5 && on < 1, `the strip takes road on ${Math.round(on * 100)} % of the way`); } console.log('ride', ride);
const cap = (o) => Math.min(...[0, 1].map((d) => Math.min(...o.cap[d].filter((v) => v > 0)))) * 3600, base = D.map((Q) => run(R, Q, { plan: false }));
const settle = (id, Q, i) => { let off = 0.15, load = 0.6, o, M, C, bus = 0; const pcu = base[i].want, u = stream(900 + i)(), stairs = LINES[id].stairs[0] + u * (LINES[id].stairs[1] - LINES[id].stairs[0]), beat = run(id === 'tram' ? alone : R, Q, { flow: 0.6 }).headway;
  for (let k = 0; k < 6; k++) { const f = { flow: 1 - off * (1 - Q.refill), busShare: 1 - 0.5 * bus }; o = id === 'tram' ? run(alone, Q, { ...f, riders: 500 }) : run(id === 'up' ? narrow : R, Q, { ...f, plan: false }); if (id === 'tram') o.minutes *= 1 + ROUND[0] + u * (ROUND[1] - ROUND[0]); C = choose(id === 'tram' ? R : S[id], Q, { car: o.minutes, ride: id === 'tram' ? o.ride : ride[id], headway: beat }, { load, seed: 5 + i, stairs, people: WRITE ? 2400 : 800 });
    M = moved(Q, C, pcu); const room = Q.seats * 60 / beat, fit = Math.min(1, room / Math.max(1, M.riders * 0.45)); load = Math.min(1.2, M.riders * 0.45 / room); off = off * 0.5 + M.off * fit * 0.5; bus = C.bus * fit; }
  // the same number of riders, but coming from where riders really came from elsewhere. Kochi metro, survey of the Centre for Public Policy Research: 19 of 100 from two-wheelers, 10 from four-wheelers, 52 from buses; the rest is not used here. https://cppr.in/wp-content/uploads/2021/10/Kochi-Metro-Ridership-Improvement-Survey.pdf
  const like = Math.min(0.9, M.riders * (0.19 / MIX.two.people * MIX.two.pcu + 0.10 / MIX.car.people * MIX.car.pcu) / M.cars);
  return { off, like, net: off * (1 - Q.refill), room: cap(o) / cap(base[i]), times: o.minutes / base[i].minutes, bus: 0.5 * bus, riders: M.riders, car: o.minutes }; };
const res = { made: '2026-12-26', draws: N, note: 'What-if results for three imagined lines. No forecast. Ranges: 10 to 90 of 100 draws.', today: { car: band(base.map((b) => b.minutes), 1) }, only_trams: { to_ksrtc: +only[0].toFixed(2), to_state_bank: +only[1].toFixed(2) }, lines: {} };
for (const id of ['tram', 'up', 'down']) { const F = D.map((Q, i) => settle(id, Q, i)); res.lines[id] = { name: LINES[id].name, ...Object.fromEntries(['off', 'like', 'net', 'room', 'times', 'bus'].map((k) => [k, band(F.map((f) => f[k]))])), riders: band(F.map((f) => f.riders), 0) }; console.log(id, JSON.stringify(res.lines[id])); }
say(res.lines.down.room.mid > 0.97 && res.lines.tram.room.mid < res.lines.up.room.mid && res.lines.up.room.mid <= res.lines.down.room.mid + 0.02, 'room for vehicles: under the street most, tram least');
if (WRITE) { writeFileSync(new URL('../src/data/three-lines.json', import.meta.url), JSON.stringify(res, null, 1) + '\n'); void readFileSync; }
console.log(bad ? bad + ' checks failed' : 'All checks passed'); process.exitCode = bad ? 1 : 0;
