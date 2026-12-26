// The land south of the painted town (src/far.js ends at n = -800): ground, a few streets and trees round Hampankatta, so that the junction does not stand at the edge of the world. For computers.
// Estimated: soil and trees are laid out by eye, the heights are carried on from the last measured ones. Houses: outlines read off the satellite map (looked 24 December 2026, 0.58 m a point, good to about 3 m), floors and colours estimated.
import * as THREE from 'three';
import { canvas, rr, rnd, setSeed } from '../textures.js';
import { place } from '../reveal.js';
import { terrainHeight } from '../terrain.js';
import { covered } from '../route/ground.js';
import { around } from '../route/roads.js';
import { BUILDINGS, PLACES } from './index.js';
import { PARK } from './clocktower.data.js';
import { BEYOND } from './beyond.js';
import { buildPeople } from './clocktower.people.js';
import { junctionPeople } from './hampan.people.js';
import { buildBelt } from './hampan.belt.js';

const E0 = -1200, N0 = -1560, W = 1440, D = 800, OLD = 800, ST = 20;
// streets off the plain map, [width, e, n ...]: U.P. Mallya Road, Mother Theresa Road, Market Road
const LANES = [[15, -360, -946, -391, -975, -422, -997, -470, -1032], [12, -190, -898, -150, -902, -90, -908], [7, -392, -917, -440, -926],
  // Noor Masjid Road, Mangalore Railway Station Road, Nandigudda Road, rest of Market Road, Maidan 1st Cross, Bunder Road, Maidan Road, Railway Station Road, Balmatta Road to the clock tower
  [9, -193, -903, -161, -932, -120, -964, -85, -1005, -68, -1034, -62, -1080, -71, -1144], [9, -225, -1010, -216, -1057, -210, -1127, -207, -1150], [9, -207, -1148, -132, -1150, -73, -1144, -16, -1165], [8, -486, -930, -527, -958, -585, -1034, -609, -1063], [7, -594, -1063, -556, -1141], [12, -518, -1141, -548, -1153, -588, -1176], [14, -518, -1141, -524, -1220, -533, -1272], [10, -530, -1266, -452, -1290], [14, -469, -1057, -504, -1138]];
/** Shapes that stand only here: [outline, floors, tiled, wall]. With 0 floors nothing is drawn, only the ground is kept free. The far town reads the list too, so that it puts no house of the open map on top of them.
 * The white church at the end of Mother Theresa Road (T4 and T7, heading 95, May 2025) is drawn in src/places/theresa: towers and gable in wall.js, the long side in church.js. The porch before them is on the open map, but trees hide it from the road. On the right before the church the white school block, about 15 m. */
export const OWN = [
  [[-90, -921.6, -50, -924.2, -50, -936.5, -90, -934.5], 0, 0, '#f6f6f2'], // nave
  [[-74.5, -919.2, -60.2, -920.6, -60.2, -936, -74.5, -936], 0, 0, '#f6f6f2'], // its arm to the north
  [[-82, -911.6, -68.8, -912, -68.8, -919, -82, -919], 0, 0, '#f6f6f2'], // low roof over the cars
  [[-91, -918.6, -86, -918.2, -85.6, -923.2, -90.6, -923.6], 0, 0, '#f6f6f2'], // north tower
  [[-89.6, -936.6, -84.6, -936.2, -84.2, -941.2, -89.2, -941.6], 0, 0, '#f6f6f2'], // south tower
  [[-218, -921, -196, -911, -169, -970, -201, -984], 4, 0, '#eeeee8'], // school block
  [[-107.1, -913.3, -94, -909.8, -98, -938.6, -110.1, -937], 0, 0, '#f6f6f2'], // porch and the feet of the towers
];
// [floors, tiled roof, e, n ...]
export const HOUSES = [
  [2, 1, -504, -833, -491, -830, -478, -880, -491, -885], [2, 1, -478, -865, -454, -856, -449, -880, -470, -888], [3, 0, -449, -853, -414, -842, -408, -865, -443, -877], [2, 1, -440, -882, -393, -874, -390, -897, -431, -907],
  [2, 0, -411, -813, -370, -801, -364, -830, -402, -842], [3, 0, -489, -944, -469, -941, -452, -970, -454, -990, -475, -984], [2, 1, -504, -970, -478, -981, -469, -1010, -491, -1016], [3, 0, -469, -992, -450, -996, -454, -1017, -468, -1015],
  [2, 0, -518, -1063, -489, -1060, -491, -1080, -516, -1080], [2, 1, -556, -946, -527, -935, -518, -952, -548, -967], [2, 1, -574, -970, -556, -963, -548, -978, -565, -988], [2, 1, -449, -928, -411, -920, -406, -938, -443, -946],
  [4, 0, -594, -1115, -559, -1118, -569, -1148, -597, -1144], [2, 0, -524, -993, -507, -987, -501, -1010, -518, -1016], [2, 0, -420, -1037, -379, -1034, -376, -1060, -411, -1063], [2, 1, -318, -1034, -283, -1028, -280, -1045, -315, -1054],
  [3, 0, -271, -1013, -229, -1008, -226, -1037, -265, -1045], [2, 1, -300, -1069, -242, -1066, -242, -1086, -297, -1089], [2, 1, -443, -1104, -411, -1101, -402, -1150, -434, -1156], [2, 1, -388, -1080, -353, -1095, -359, -1127, -393, -1121],
  [2, 1, -347, -996, -295, -987, -292, -1005, -344, -1013], [3, 0, -167, -961, -124, -977, -132, -998, -161, -988], [3, 0, -178, -1008, -143, -1002, -137, -1034, -172, -1040],
  [3, 1, -132, -1022, -97, -1016, -91, -1057, -126, -1063], [3, 1, -111, -1092, -76, -1095, -78, -1130, -111, -1130], [3, 1, -167, -1104, -123, -1104, -126, -1130, -164, -1133], [2, 1, -149, -856, -82, -864, -82, -882, -149, -881],
  [4, 0, -201, -813, -149, -807, -143, -848, -196, -853], [3, 0, -120, -795, -94, -795, -91, -842, -117, -845], [3, 0, -51, -1057, -26, -1057, -26, -1092, -49, -1092],
  [2, 1, -242, -1162, -225, -1162, -225, -1205, -239, -1205], [2, 1, -422, -1179, -396, -1168, -385, -1202, -411, -1214], [1, 0, -411, -1255, -376, -1252, -376, -1284, -411, -1284], [2, 1, -295, -1290, -265, -1287, -263, -1319, -292, -1319],
];
const inside = (e, n) => Math.abs(e) < OLD && n > -OLD, within = (p, e, n) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && e < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

function picture() {
  const N = 1024, c = canvas(N, 576), x = c.getContext('2d'), k = N / W, X = (e) => (e - E0) * k, Y = (n) => (N0 + D - n) * k * (576 / (D * k)); x.fillStyle = '#5d6340'; x.fillRect(0, 0, N, 576);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `hsla(${rr(26, 92)},${rr(18, 34)}%,${rr(20, 42)}%,.3)`; x.beginPath(); x.arc(rnd() * N, rnd() * 576, rr(2, 15), 0, 7); x.fill(); }
  x.lineCap = x.lineJoin = 'round'; for (const [g, col] of [[5, '#8d7a62'], [0, '#8b857b']]) for (const [w, ...p] of LANES) { x.strokeStyle = col; x.lineWidth = (w + g) * k; x.beginPath(); for (let i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](X(p[i]), Y(p[i + 1])); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const street = (e, n, m) => LANES.some(([w, ...p]) => { for (let i = 2; i < p.length; i += 2) { const x = p[i] - p[i - 2], y = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((e - p[i - 2]) * x + (n - p[i - 1]) * y) / (x * x + y * y))); if (Math.hypot(p[i - 2] + x * t - e, p[i - 1] + y * t - n) < w / 2 + m) return true; } return false; });

/** Called once at the end of buildFar. cards(scene, kind, list, ratio): the far trees of src/far.js; blocks(list): its plain houses. */
export function buildSouth(root, cards, blocks) {
  setSeed(3251);
  { const m = W / ST, q = D / ST, pos = [], uv = [], idx = []; for (let j = 0; j <= q; j++) for (let i = 0; i <= m; i++) { const e = E0 + i * ST, n = N0 + j * ST; pos.push(e, terrainHeight(e, n) - (Math.abs(e) <= OLD && n >= -OLD ? 0.05 : 0), -n); uv.push(i / m, j / q); }
    for (let j = 0; j < q; j++) for (let i = 0; i < m; i++) { const e = E0 + (i + 0.5) * ST, n = N0 + (j + 0.5) * ST; if (inside(e, n) || covered(e, n)) continue; const a = j * (m + 1) + i, b = a + 1, c = a + m + 1; idx.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const M = new THREE.MeshStandardMaterial({ map: picture(), roughness: 0.96 }); M.userData = { macro: 0.7 }; root.add(place(new THREE.Mesh(g, M), 'far', { cast: false })); }
  const taken = [];
  { const B = BUILDINGS.filter((b) => b.p[0][1] < -600).map((b) => b.p), own = [];
    for (const [l, tile, ...p] of [...HOUSES, ...BEYOND.houses.map((h) => h.slice(1))]) { const v = []; for (let i = 0; i < p.length; i += 2) v.push([p[i], p[i + 1]]); const c = [0, 1].map((k) => v.reduce((s, q) => s + q[k], 0) / v.length); if (B.some((b) => within(b, ...c) || v.some((q) => within(b, ...q)) || b.some((q) => within(v, ...q))) || v.some((q) => { const r = around(...q)[0]; return r && r.gap < 1; })) continue; taken.push(v); own.push({ p, l, tile, src: 1, wall: BEYOND.houses.find((h) => h[3] === p[0] && h[4] === p[1])?.[0], near: Math.hypot(c[0] + 300, c[1] + 880) < 170 }); }
    for (const [p, l, tile, wall] of OWN) { if (l) own.push({ p, l, tile, src: 1, wall, near: false }); taken.push([0, 2, 4, 6].map((i) => [p[i], p[i + 1]])); } blocks?.(own); }
  { const T = { broad: [], fine: [], banyan: [], palm: [] }, B = BUILDINGS.filter((b) => b.p[0][1] < -600).map((b) => b.p), yards = PLACES.flatMap((p) => [...(p.areas || []), ...(p.pads || [])].map((a) => a.p)).filter((p) => p[0][1] < -600).concat([PARK, [[-580, -1222], [-628, -1230], [-648, -1262], [-640, -1306], [-606, -1306], [-585, -1262]]]), hit = (e, n) => [...B, ...yards, ...taken].some((p) => within(p, e, n) || p.some((v) => Math.hypot(v[0] - e, v[1] - n) < 3.5));
    for (let q = 0; q < 620; q++) { const ce = rr(-1050, 180), cn = rr(-1500, -800); for (let i = 0, m = Math.floor(rr(1, 6)); i < m; i++) { const e = ce + rr(-13, 13), n = cn + rr(-13, 13); if (inside(e, n) || hit(e, n) || street(e, n, 5)) continue; const r = around(e, n)[0]; if (r && r.gap < 75) continue; /* near the road the trees have records or stand in the belt */ const kind = ['broad', 'fine', 'broad', 'palm', 'banyan'][Math.floor(rnd() * 5)]; const t = { e, n, h: terrainHeight(e, n) - 0.3, s: rr(8, 15), c: rr(0.2, 0.31) }; if (!PLACES.some((p) => p.sideGap?.(e, n) < 14)) T[kind].push(t); /* not in a side street or its houses */ } }
    for (const k in T) if (T[k].length) cards(root, k, T[k], k === 'palm' ? 0.95 : 1.02).name = 'fartrees'; }
  buildBelt(root); buildPeople(root); junctionPeople(root);
  // the hazy band of treetops goes along to the south as well, so that nobody walks through it
  const ring = root.getObjectByName('skyline'); if (ring) { const before = ring.onBeforeRender; ring.frustumCulled = false; ring.onBeforeRender = (a, b, cam) => { before?.(a, b, cam); const s = Math.min(0, -cam.matrixWorld.elements[14] + 300); if (s < 0) { ring.matrixWorld.elements[12] = 0.3 * s; ring.matrixWorld.elements[14] = -s; } }; }
}
