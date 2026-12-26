// Lamplight along MG Road. The light map of the open route (src/lampmap.js, made in src/main.js) ends 100 m north of PVS Circle, and one map for everything would take too much memory.
// So MG Road has a map of its own, a little coarser, made the first time somebody is there after dark. The two take turns: whichever holds the ground round the camera is the one that shines. For computers.
import { LampMap, SHINING } from '../lampmap.js';
import { LAMPLIGHT, AIR } from '../reveal.js';
import { ADDED } from './added.js';

const BOX = [-800, -150, -330, 1330], CELL = 1.5;
/** Streets written as map files that lie beyond every light map get one of their own, 50 m wider than their lamps; neighbours share one. gap: the same for one that lies north of the main map (n 210) and east of where MG Road's is used, as Jail Road does; 100 m wider, so that the road ahead towards MG Road is not dark */
const BEYOND = []; for (const p of ADDED) { const L = p.lamps || []; if (!L.length) continue; const e = L.map((q) => q.e), n = L.map((q) => q.n), gap = Math.min(...n) > 210 && Math.min(...e) > -285, o = gap ? 100 : 50, B = [Math.min(...e) - o, Math.max(...e) + o, Math.min(...n) - o, Math.max(...n) + o]; if (!gap && (B[3] <= BOX[3] || B[2] < BOX[3] - 200)) continue; const near = BEYOND.find((q) => B[0] < q[1] && B[1] > q[0] && B[2] < q[3] && B[3] > q[2]); if (near) for (const k of [0, 1, 2, 3]) near[k] = Math[k % 2 ? 'max' : 'min'](near[k], B[k]); else BEYOND.push(B); }
const AREAS = [{ box: BOX, here: (e, n, m) => n > -20 + m && e < -285 - m && n < BOX[3] - 30 - m /* there the map of Bejai Kavoor Road takes over: this one was asked for 60 m beyond its own end, and the road lay dark under burning lamps */ }, ...BEYOND.map((box) => ({ box, here: (e, n, m) => e > box[0] - 60 + m && e < box[1] + 60 - m && n > box[2] - 60 + m && n < box[3] + 60 - m }))];
/** o: {main: the other LampMap, heads(): every lamp, camera, bg, ground, walls}. Returns what to call once a picture. */
export function northLight({ main, heads, camera, bg, ground, walls }) {
  let on = null, wait = 0; const show = (m) => { LAMPLIGHT.map.value = m.tex; LAMPLIGHT.box.value.set(m.e0, -m.n1, 1 / (m.W * m.cell), 1 / (m.H * m.cell)); };
  return () => {
    if (wait-- > 0) return; wait = 20; const e = camera.position.x, n = -camera.position.z, A = AREAS.find((a) => a.here(e, n, a === on ? 0 : 14)), B = A?.box;
    if (A && !A.map && AIR.night.value > 0.02) { A.map = new LampMap({ box: B, ground, walls: walls.filter((b) => b.p.some((p) => p[0] < B[1] && p[0] > B[0] && p[1] > B[2] && p[1] < B[3])), cell: CELL }); show(main); }
    const now = A?.map ? A : null; if (now !== on) { on = now; show(on ? on.map : main); }
    const k = SHINING.length * 1000 + heads().length; if (on && k !== on.seen && !bg.busy) { on.seen = k; bg.add('lamplight', on.map.add(heads())); }
  };
}
