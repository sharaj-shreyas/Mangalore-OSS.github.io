// Can one drive over Light House Hill? Drives the roads below in a hidden Chrome, with the real walls, kerbs, slopes and the edge of the open area, there and back, by rickshaw, car and bus.
// Then the lanes the traffic uses through Hampankatta, from KS Rao Road by City Centre round the junction and over the hill, each the way it runs: node scripts/check-wheels.mjs auto Hampankatta (a second word: only ways with it in their name)
// Then sits down in every vehicle that stands ready on the upper race route and drives it off its place, forwards or backwards.
// node scripts/check-wheels.mjs [auto|car|bus]        about a minute and a half. Run it after changing ground, walls, kerbs or WHEELS in src/route/fence.js.
// Wrong: the vehicle is held, touches something, or cannot leave its place.
import { readFileSync } from 'node:fs';
import { PARTS } from '../src/places/parts.js';
import { hidden, sleep } from './hidden.mjs';
import { toMetres } from '../src/geo.js';
import { makePaths } from '../src/traffic.js';
const only = process.argv[2], part = process.argv[3], bad = [];
/** A lane of the traffic as points about 7 m apart, from near one place to near another. */
const PATHS = makePaths(), along = (k, a, b) => { const P = PATHS[k], s0 = P.nearest(...a).s, s1 = P.nearest(...b).s, o = []; for (let s = s0; s < s1; s += 7) o.push(P.at(s)); return [...o, P.at(s1)]; };
// A bus turns into College Road as a bus must: out to the far side of the hill road first, then between the car at the west kerb (-47.2, -452.2) and the rickshaw across from it (-41.9, -452.6). There are 2.9 m between them, and a bus is 2.5 m wide.
// The line for cars passes the middle of that parked car at 1.6 m; a bus on it had to drive through the car. [there, back]
const REST = [[-35.4, -441], [-29.6, -433.4], [-18.8, -417.5], [-9, -406], [2, -404], [16, -406.5], [33, -410.5], [46, -417.5], [52.4, -426.6], [56.7, -435], [59.8, -441], [62.6, -446.6], [68.6, -458], [84, -474], [110, -470.5]], BUS = [[[-20, -467], [-28, -466], [-40, -470.5], [-47, -464], [-44.9, -452.6], [-40.3, -446.7], ...REST], [...[...REST].reverse(), [-43.4, -451], [-48.4, -457.6], [-48, -461.6], [-38, -465.4], [-20, -466]]];
const HILL = [[150, -462], [121, -468], [100, -474], [78, -475.5], [40, -472], [10, -467.5], [-20, -465.5], [-46, -468], [-64, -476], [-80, -489.5], [-103, -508.5]], WAYS = [
  { name: 'Light House Hill Road', by: ['auto', 'car', 'bus'], at: HILL },
  { name: 'on to the court of Lobo Prabhu', by: ['auto', 'car'], at: [[-64, -476], [-80, -489.5], [-103, -508.5], [-113, -517.5], [-124, -520]] },
  { name: 'foot of College Road and the loop by the gate', by: ['auto', 'car', 'bus'], bus: BUS, at: [[-20, -466], [-40, -463.6], [-46.6, -458.6], [-45.4, -450.6], [-37.6, -441], [-31.2, -433.4], [-18.8, -417.5], [-9, -406], [2, -404], [16, -406.5], [33, -410.5], [46, -417.5], [52.4, -426.6], [56.7, -435], [59.8, -441], [62.6, -446.6], [68.6, -458], [84, -474], [110, -470.5]] }, // between the parked vehicles, not through them
  { name: 'Hampankatta: KS Rao Road, round the divider and towards the clock tower', one: true, by: ['auto', 'car'], at: along('climb', [-334, -580], [-344, -937]) },
  { name: 'Hampankatta: from the clock tower, KS Rao Road to City Centre', one: true, by: ['auto', 'car', 'bus'], at: along('kn', [-351, -932], [-337, -540]) },
  { name: 'Clock tower: down from Hampankatta into Maidan Road', one: true, by: ['auto', 'car', 'bus'], at: along('hdown', [-330, -905], [-529, -1220]) },
  { name: 'Clock tower: from Bunder Road up to Hampankatta', one: true, by: ['auto', 'car', 'bus'], at: along('hup', [-618, -1202], [-345, -925]) },
  { name: 'Hampankatta: up to Jyoti Circle', one: true, by: ['auto', 'car', 'bus'], at: along('hup', [-351, -932], [364, -369]) },
  { name: 'Hampankatta: down from Jyoti Circle', one: true, by: ['auto', 'car', 'bus'], at: along('hdown', [326, -394], [-344, -937]) },
  { name: 'Hampankatta: in from the lower Balmatta Road and into Mother Theresa Road', one: true, by: ['auto', 'car', 'bus'], at: [...along('heast', [-98, -727], [-215, -795]), ...along('htheresa', [-222, -802], [-206, -894])] },
  { name: 'Jail Road: from PVS Circle up MG Road and to the bend', one: true, by: ['auto', 'car', 'bus'], at: along('jout', [-331, 40], [-104, 250]) },
  { name: 'Jail Road: from the bend down to PVS Circle', one: true, by: ['auto', 'car', 'bus'], at: along('jin', [-104, 245], [-327, 40]) },
  { name: 'Maidan Road: from the clock tower to the junction and out to Hamilton Circle', one: true, by: ['auto', 'car', 'bus'], at: along('sbloop', [-606, -1191], [-893.6, -1530]) },
  { name: 'Maidan Road: down from Hampankatta', one: true, by: ['auto', 'car', 'bus'], at: along('hdown', [-507, -1151], [-561, -1326]) },
  { name: 'Maidan Road: Hamilton Circle and out to the south', one: true, by: ['auto', 'car'], at: along('sbdown', [-792, -1606], [-854, -1632]) },
  { name: 'Maidan Road: in from the south, round Hamilton Circle', one: true, by: ['auto', 'car'], at: along('sbup', [-859.5, -1632], [-893.6, -1530]) },
  { name: 'Maidan Road: out of Service Bus Stand Road and round Hamilton Circle', one: true, by: ['auto', 'car', 'bus'], at: along('sbservice', [-790, -1580], [-893.6, -1530]) },
  { name: 'Bejai: from the mall over Lalbagh Road and Bejai Kavoor Road to Kapikad', one: true, by: ['auto', 'car', 'bus'], at: along('gfs', [-404, 1138], [-381, 1944]) },
  { name: 'Bejai: from Kapikad down to the mall', one: true, by: ['auto', 'car', 'bus'], at: along('gft', [-374, 1944], [-396, 1140]) },
  { name: 'Hampankatta: round the end of the bank', one: true, by: ['auto', 'car'], at: along('hlink', [-99, -727], [-140, -692]) },
];
const tools = () => { const P = __drive.play, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), keys = (w, s, a, d) => { P.press('KeyW', w); P.press('KeyS', s); P.press('KeyA', a); P.press('KeyD', d); };
  window.__wheel = {
    to(P1) { const M = P.me; const o = { run: 0, held: null, hit: [], top: 0, off: 0 }; let near = 1e9, still = 0; const from = [M.e, M.n];
      for (let i = 0; i < 4000; i++) { const x = P1[0] - from[0], y = P1[1] - from[1], L = Math.hypot(x, y) || 1, t = ((M.e - from[0]) * x + (M.n - from[1]) * y) / L, d = Math.hypot(P1[0] - M.e, P1[1] - M.n); if (t > L - 2.5 || d < 2.5) break; const q = Math.min(L + 3, t + 5 + M.v * 0.5), g = wrap(Math.atan2(from[0] + x / L * q - M.e, from[1] + y / L * q - M.n) - M.h), want = Math.abs(g) > 0.5 ? 2.2 : Math.abs(g) > 0.2 ? 4 : 8; o.off = Math.max(o.off, Math.abs((M.e - from[0]) * y - (M.n - from[1]) * x) / L);
        keys(M.v < want, M.v > want + 1.5, g < -0.035, g > 0.035); const p = [M.e, M.n]; P.update(1 / 60); o.run += Math.hypot(M.e - p[0], M.n - p[1]); o.top = Math.max(o.top, M.v); if (M.touch) o.hit.push([M.e, M.n]); if (d < near - 0.05) { near = d; still = 0; } else if (++still > 200) { o.held = [M.e, M.n, d]; break; } }
      return o; },
    /** While a part of the street is still on its way the page goes on by itself: the vehicle must not drive on meanwhile. */
    freeze() { const M = P.me; this.kept = { e: M.e, n: M.n, h: M.h, v: M.v }; keys(0, 0, 0, 0); P.press('Space', 1); }, thaw() { P.press('Space', 0); Object.assign(P.me, this.kept); },
    stop() { keys(0, 0, 0, 0); P.press('Space', 1); for (let i = 0; i < 90; i++) P.update(1 / 60); P.press('Space', 0); },
    leave(dir) { const M = P.me, a = [M.e, M.n]; for (let i = 0; i < 260 && Math.hypot(M.e - a[0], M.n - a[1]) < 4; i++) { keys(dir > 0, dir < 0, 0, 0); P.update(1 / 60); } const d = Math.hypot(M.e - a[0], M.n - a[1]); keys(0, 0, 0, 0); return d; } }; return 1; };
const at = ([e, n]) => `${e.toFixed(1)}, ${n.toFixed(1)}`, settled = `!__drive.bg.busy&&__drive.places().every((s)=>s.metres===null||s.full||s.id.endsWith("in")||s.metres>=(${JSON.stringify(Object.fromEntries(PARTS.map((p) => [p.id, p.r])))})[s.id]-1)`; let H;
try {
  const t0 = Date.now(); H = await hidden(); await H.open('?view=hill&detail=full'); await H.until('__drive.stats.whole&&!__drive.bg.busy', 90000, 'the streets'); await H.js("window.addEventListener('error',(e)=>{window.__stopped||=((e.error&&e.error.stack)||e.message).split('\\n').slice(0,4).join(' ')});__drive.fleet.setAmount(0);__drive.people?.setAmount(0);1"); await H.js(`(${tools})()`); console.log(`ready after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  // play.put sets a vehicle down on the nearest lane of the traffic, and there is none up here: sit down as the race does, exactly on the spot.
  let now = null; const sit = (e, n, h) => H.js(`__drive.play.getIn('${now}',{e:${e},n:${n},h:${h}});[__drive.play.me.e,__drive.play.me.n]`), put = async (e, n, h) => { await sit(e, n, h); await sleep(500); await H.until(settled, 60000, `the places at ${at([e, n])}`); const [x, y] = await sit(e, n, h); if (Math.hypot(x - e, y - n) > 1) throw new Error(`could not be set down at ${at([e, n])}, stands at ${at([x, y])}`); };
  for (const type of ['auto', 'car', 'bus'].filter((t) => !only || t === only)) { now = type; await H.js(`__drive.go('${type}');1`); await sleep(500);
    for (const w of WAYS.filter((q) => q.by.includes(type) && (!part || q.name.includes(part)))) for (const back of w.one ? [false] : [false, true]) { const P = type === 'bus' && w.bus ? w.bus[+back] : back ? [...w.at].reverse() : w.at, name = `${type}: ${w.name}${back ? ', back' : ''}`, before = bad.length; let run = 0, top = 0, off = 0; await put(...P[0], Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]));
      for (let i = 1; i < P.length; i++) { const r = await H.js(`(()=>{const r=__wheel.to([${P[i]}]);__wheel.freeze();return r})()`); run += r.run; top = Math.max(top, r.top); off = Math.max(off, r.off); if (r.hit.length) bad.push(`${name}: touches something at ${at(r.hit[0])}, ${r.hit.length} times`); if (r.held) { bad.push(`${name}: held at ${at(r.held)}, ${r.held[2].toFixed(1)} m before ${at(P[i])}`); if (i < P.length - 1) await put(...P[i], Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])); } await H.until(settled, 60000, `the places at ${at(P[i])}`); await H.js(r.held ? "__drive.play.press('Space',0);1" : '__wheel.thaw();1'); }
      await H.js('__wheel.stop();1'); console.log(`${name.padEnd(62)} ${Math.round(run)} m, up to ${(top * 3.6).toFixed(0)} km/h, at most ${off.toFixed(1)} m beside the line, ${bad.length - before} faults`); } }
  for (const v of JSON.parse(readFileSync(new URL('../src/game/content/routes/upper.json', import.meta.url))).vehicles.filter((q) => !part && (!only || q.type === only))) { const [e, n] = toMetres(v.lon, v.lat), h = v.heading_deg * Math.PI / 180; now = v.type; await H.js(`__drive.go('${v.type}');1`); await put(e, n, h); const a = await H.js('__wheel.leave(1)'); await put(e, n, h); const b = await H.js('__wheel.leave(-1)'); if (Math.max(a, b) < 3.6) bad.push(`${v.type} at ${at([e, n])} cannot leave its place: ${a.toFixed(1)} m forwards, ${b.toFixed(1)} m back`); console.log(`${v.type} ready at ${at([e, n])}: ${a.toFixed(1)} m forwards, ${b.toFixed(1)} m back`); }
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
} catch (e) { bad.push(e.message); }
const stop = await H?.js('window.__stopped||null').catch(() => null); if (stop) bad.push('an error on the page: ' + stop); await H?.end();
console.log(bad.length ? 'WRONG:\n  ' + bad.join('\n  ') : 'the hill can be driven'); process.exit(bad.length ? 1 : 0);
