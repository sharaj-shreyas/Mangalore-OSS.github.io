// What a map file has no field for yet: marks on the ground and vehicles that stood there. added.js puts it on top of place.json.
// Read from the Street View positions of November 2025 whose links stand in place.json. Placed by eye: ESTIMATED, about 0.5 m near the road and 1 m further off.
import { place, compass } from './line.js';
const EARTH = 'rgba(158,104,72,.85)', DUST = 'rgba(146,108,80,.72)', GREEN = 'rgba(92,102,56,.6)', PALE = 'rgba(142,122,102,.8)', DARK = 'rgba(58,58,60,.38)';
const run = (pts) => pts.map(([s, t]) => place(s, t)), patch = (c, ...pts) => ({ k: 'patch', pts: run(pts), c }), strip = (c, a, b, l, r, step = 9) => { const n = Math.max(1, Math.round((b - a) / step)), S = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); return patch(c, ...S.map((s, i) => [s, l + (i % 2) * 0.5]), ...S.reverse().map((s) => [s, r])); };
const marks = [
  // west: red earth from the edge of the asphalt to the fronts, green where grass has taken it
  strip(EARTH, 0, 46, -13.4, -9.5), strip(EARTH, 46, 97, -15.5, -9.6), strip(DUST, 97, 116, -12.4, -10.5), strip(PALE, 114.6, 131, -21, -10.6), strip(EARTH, 131, 158, -13, -10.7),
  patch(EARTH, [20.4, -9.6], [30.4, -9.6], [30, -23.6], [20.6, -23.4]), patch(EARTH, [46.4, -9.8], [53, -9.8], [53.5, -23.8], [46.6, -24]), patch(EARTH, [80, -10], [94.6, -10], [92.8, -20], [79.6, -20]), patch(EARTH, [0, -13.6], [20, -13.6], [20, -20.4], [0, -20.4]),
  patch(GREEN, [30.6, -12.4], [46, -11.8], [46.2, -22], [31, -20]), patch(GREEN, [54, -12.6], [79, -12.8], [77.6, -21], [54, -22]), patch(GREEN, [97.6, -13], [112, -13.6], [112, -30], [97, -28]), patch(GREEN, [136.8, -13.8], [158, -14], [158, -34], [138, -36]),
  // east: dust and pale ground from the slab to the trees and stalls
  strip(EARTH, 14, 41, 12.4, 19), strip(DUST, 41, 122, 14.2, 20.5), patch(PALE, [39, 14], [64, 14], [64, 28.6], [39, 28.6]), patch(PALE, [51, 9.3], [51, 14], [14.4, 13.4], [15.6, 9.4]), strip(DUST, 124.4, 158, 9.4, 11.4), patch(GREEN, [132.8, 12.8], [158, 12.6], [158, 26], [133, 25.6]),
  patch(EARTH, [129.9, 9.4], [129.2, 16], [128, 26], [126.4, 37], [121.2, 37], [122.8, 26], [124, 16], [124.6, 9.4]),
  // behind the houses: grass and undergrowth, as far as the pictures show it between the roofs
  patch(GREEN, [0, -21], [30, -25], [30, -60], [0, -60]), patch(GREEN, [48, -36], [114, -30], [114, -60], [48, -60]), patch(GREEN, [136, -28], [158, -28], [158, -60], [136, -60]), patch(GREEN, [62, 48], [120, 40], [120, 70], [62, 70]), patch(GREEN, [124, 38], [158, 38], [158, 70], [124, 70]), patch(GREEN, [129.8, 26.4], [142, 27], [142, 38], [127.8, 38]),
  patch(EARTH, [84, 20], [98, 20], [97.4, 27], [84, 30]),
  // trodden ways: to the gate with the white bars, to the house behind the creeper
  patch(DUST, [55.6, -9.8], [58.6, -9.8], [58, -22.2], [55.6, -22.2]), patch(DUST, [110.8, -10.6], [114.6, -10.6], [113.9, -26], [111, -26]),
  // darker asphalt laid over cracks, joints across the road
  patch(DARK, [57, -4.6], [65, -4.4], [65.2, -2.6], [57.2, -2.8]), patch(DARK, [70, -6.4], [75.4, -6.2], [75.4, -4.4], [70, -4.7]), patch(DARK, [106, -4.6], [122, -4.2], [122, -1.4], [106.2, -1.6]), patch(DARK, [76, 2], [83, 2.2], [83, 4.8], [76.4, 4.6]), patch(DARK, [2, -3], [9, -2.4], [9, 1], [2, 0.4]),
  ...[[67.4, 2, 8.8], [97, 1.4, 8.6], [118, 1.2, 8.8], [41, -9, -1.4], [70, -9.2, -1.2]].map(([s, a, b]) => ({ k: 'joint', pts: run([[s, a], [s + 0.5, b]]) })),
  ...[[[72, -7], [75, -5.6], [77.4, -6.2], [80, -5]], [[74, -4], [77, -3.2], [80.6, -3.8]], [[33, -6], [38, -5.4], [43, -5.9]], [[112, -7], [118, -6.4], [123, -7.1]], [[139, 3], [146, 3.6], [151, 3.2]]].map((p) => ({ k: 'crack', pts: run(p) })),
  { k: 'silt', pts: run([[18, -1.2], [60, -1.2], [100, -1.2], [157, -1.2]]), w: 0.5, c: '132,104,78' }, { k: 'silt', pts: run([[18, 1.2], [60, 1.2], [100, 1.2], [157, 1.2]]), w: 0.4, c: '124,104,84' }, { k: 'silt', pts: run([[126, 8.6], [140, 8.8], [157, 9]]), w: 1.2, c: '150,116,84' },
  // white edge line along the divider, worn
  ...[[19.6, 43], [44.5, 71], [72, 99], [100.5, 128], [129, 157.6]].flatMap(([a, b]) => [{ k: 'paint', pts: run([[a, -1.35], [(a + b) / 2, -1.35], [b, -1.35]]), w: 0.13, a: 0.6 }, { k: 'paint', pts: run([[a, 1.35], [(a + b) / 2, 1.35], [b, 1.35]]), w: 0.12, a: 0.22 }]),
];
// [kind, s, t, turn from the direction of the road, extras]
const standing = [['auto', 1.6, -16.6, 8], ['auto', 4.6, -17.6, 172], ['auto', 8, -18.4, 4], ['auto', 11.6, -18.6, -5], ['auto', 15.2, -18.8, 6], ['mpv', 22.4, -14.6, -70, { color: '#dfe1e0' }], ['hatch', 88.4, -15.4, 84, { color: '#c87f35' }], ['suv', 118.6, -15.6, 78, { color: '#26292b' }], ['mpv', 93.5, 17.6, 176, { color: '#e2e3e1' }],
  ['bike', 34, 20.8, 60], ['scooter', 36, 19.6, 75], ...[[111.8, 17.6, 'bike'], [112.9, 17.2, 'scooter'], [113.8, 17.7, 'bike'], [115, 16.6, 'scooter'], [116.4, 16.9, 'scooter'], [117.5, 17.4, 'bike'], [118.6, 16.8, 'scooter'], [119.7, 17.5, 'bike'], [120.9, 17, 'scooter']].map(([s, t, k], i) => [k, s, t, 262 + (i * 37 % 26) - 12])]
  .map(([k, s, t, turn, o]) => { const [e, n] = place(s, t); return [k, +e.toFixed(2), +n.toFixed(2), Math.round((compass(s) + turn + 720) % 360), ...(o ? [o] : [])]; });

export function withStreet(p) {
  for (const R of p.roads) Object.assign(R, { flatL: 60, flatR: 60, blend: 60 }, R.median && { median: { ...R.median, own: true } }); /* the kerb of this divider is plain: build.js draws it */
  for (const w of p.walls) if (w.map.material === 'plaster') w.color = '#8fa081'; else if (w.map.material === 'concrete') w.color = w.h < 0.8 ? '#857a68' : '#a8a294';
  /* The survey of heights ends 800 m from the middle of the city; what it says further out would put a cliff of 20 m behind the houses. The land here is level as far as one sees from the road. */
  const pads = [{ p: [[-160, -240], [-160, 240], [320, 240], [320, -240]].map(([s, t]) => place(s, t)), h: p.roads[0].pts[0][2] }];
  /* What lies before the start belongs to the next stretch: only its near ground, so that the junction does not end in the air. Not recorded. */
  const areas = [{ p: run([[-16, -9.6], [0.4, -9.6], [0.4, 9.4], [1.6, 9.4], [1, 34], [-3.4, 34], [-2.6, 13], [-16, 11.6]]).reverse(), surface: 'asphalt' }, { p: run([[8, 9], [13.4, 9.2], [10.6, 13.4], [9.6, 18.6], [8.6, 18.4]]).reverse(), surface: 'asphalt' }];
  return Object.assign(p, { marks, standing, pads, areas: [...p.areas, ...areas] });
}
