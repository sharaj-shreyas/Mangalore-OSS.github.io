// The closed line of trees at the end of every view round Hampankatta and the clock tower. Street View of May 2025 shows dark, dense trees behind the walls and between the second-row roofs, never open ground
// (survey/statebank/s15: J5, J9, J14, J16, J19, M1, W2). That they stand there is seen; where each one stands, how high it is and its kind are estimated, so they carry no species and are not in the list of trees.
// Three pictures that turn towards the viewer: a closed row 2 wide by 1 high, a single dome, a mast tree. Three draw calls for all. For computers.
import * as THREE from 'three';
import { canvas, rr, rnd, setSeed } from '../textures.js';
import { place } from '../reveal.js';
import { terrainHeight } from '../terrain.js';
import { around } from '../route/roads.js';
import { BUILDINGS } from './index.js';

/** [lowest, highest, metres between two, e, n, e, n ...] */
export const ROWS = [
  [11, 15, 9, -318, -1000, -338, -1042, -372, -1078, -392, -1110, -408, -1152, -430, -1196, -452, -1236, -470, -1286], // behind the college and its yard
  [9, 12, 8, -350, -1012, -380, -1042], [9, 12, 8, -420, -1078, -434, -1100],
  [12, 16, 8, -474, -1190, -480, -1216, -488, -1246, -496, -1276], // behind the fence on the east side of Maidan Road (M1, heading 100)
  [11, 15, 9, -566, -1236, -572, -1262, -578, -1290], // Gandhi Park, east of the Town Hall, whose front stands free (J19, heading 195; W2, heading 160; c14 (-614.4, -1196.3) heading 150, May 2025)
  [11, 14, 9, -758, -1196, -776, -1226, -812, -1250, -850, -1270], // end of the view down Bunder Road and over the maidan (J19, headings 195 and 280)
  [12, 15, 8, -250, -954, -285, -962, -318, -960, -338, -978], // behind the white school
  [8, 10, 7, -118, -911, -119, -918, -120, -926], // in the church ground beyond the wall of Mother Theresa Road ((-274.7, -893.3), heading 95); until 25 December 2026 the row began in the middle of the road
];
/** Single trees that look over the second row: [e, n, height]. */
export const DOMES = [[-422, -950, 11], [-453, -958, 11], [-498, -1010, 12], [-500, -985, 11], [-520, -1030, 13], [-529, -1064, 12], [-541, -1074, 12], [-606, -1136, 9], [-612, -1138, 8], [-628, -1120, 12], [-652, -1126, 13], [-668, -1150, 12], [-392, -938, 9], [-364, -1000, 12]];

/** Leaves as many small strokes: the shade first, the light side last, darker towards the ground. */
function crown(x, X, Y, r, q, n, hue) { for (let i = 0; i < n; i++) { const t = i / n, a = rr(0, 6.283), d = Math.sqrt(rnd()) * (1 - 0.12 * t), u = X + Math.cos(a) * d * r, v = Y + Math.sin(a) * d * r * q, up = 0.5 - 0.5 * Math.sin(a) * d, l = 4 + 9 * t * (0.3 + 0.7 * up) + rr(-1.5, 2); x.fillStyle = `hsl(${hue + rr(-9, 12)} ${rr(20, 32)}% ${l}%)`; x.save(); x.translate(u, v); x.rotate(rr(0, 3.14)); x.beginPath(); x.ellipse(0, 0, rr(4, 11), rr(2, 5), 0, 0, 7); x.fill(); x.restore(); } }
const PICTURES = {
  row: [1024, 512, (x) => { x.fillStyle = '#10150c'; x.fillRect(60, 260, 904, 252); for (let i = 0; i < 11; i++) { x.strokeStyle = '#2b251e'; x.lineWidth = rr(7, 15); x.beginPath(); x.moveTo(90 + i * 84, 512); x.lineTo(90 + i * 84 + rr(-26, 26), 250); x.stroke(); } for (const [y, m, k] of [[330, 9, 0.8], [210, 8, 1], [385, 12, 0.62]]) for (let i = 0; i < m; i++) crown(x, 80 + (i + rr(0.2, 0.8)) * 864 / m, y + rr(-46, 30), rr(76, 128) * k, rr(0.66, 0.86), 620, rr(84, 104)); }],
  dome: [512, 512, (x) => { x.strokeStyle = '#3a3128'; x.lineWidth = 20; x.beginPath(); x.moveTo(256, 512); x.quadraticCurveTo(246, 400, 258, 270); x.stroke(); for (let i = 0; i < 6; i++) { x.lineWidth = 8; x.beginPath(); x.moveTo(254, 380); x.lineTo(rr(90, 420), rr(150, 300)); x.stroke(); } for (let i = 0; i < 13; i++) { const a = i * 2.4, d = i ? 105 * Math.sqrt(i / 12) : 0; crown(x, 256 + Math.cos(a) * d * 1.3, 215 + Math.sin(a) * d, rr(62, 100), 0.78, 420, rr(82, 102)); } }],
  mast: [256, 512, (x) => { for (let i = 0; i < 24; i++) { const t = i / 24, y = 490 - t * 460, r = 74 * Math.min(1, 0.55 + (1 - t) * 0.8) * (t > 0.86 ? (1 - t) * 6 : 1); for (let j = 0; j < 230; j++) { const u = rr(-1, 1), v = rr(0, 46); x.strokeStyle = `hsl(${rr(78, 98)} ${rr(32, 46)}% ${9 + 20 * rnd() * (1 - Math.abs(u) * 0.4)}%)`; x.lineWidth = rr(2, 4); x.beginPath(); x.moveTo(128 + u * r * 0.7, y - 26); x.lineTo(128 + u * r + rr(-4, 4), y + v); x.stroke(); } } }],
};
const RATIO = { row: 2, dome: 1, mast: 0.5 };

function cards(root, kind, list) {
  const [W, H, draw] = PICTURES[kind], c = canvas(W, H); draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const g = new THREE.PlaneGeometry(RATIO[kind], 1); g.translate(0, 0.5, 0); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0);
  const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide });
  m.userData = { key: 'cardtree', patch(sh) { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 ic=instanceMatrix[3].xyz; vec2 to=normalize(cameraPosition.xz-ic.xz+vec2(1e-4)); vec3 transformed=vec3(position.x*to.y,position.y,-position.x*to.x);'); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'); } }; // the same program as the far trees of src/far.js
  const I = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), k = new THREE.Color(); list.forEach((q, i) => { M.makeScale(q.w * q.H, q.H, q.w * q.H).setPosition(q.e, terrainHeight(q.e, q.n) - 0.4, -q.n); I.setMatrixAt(i, M); I.setColorAt(i, k.setRGB(q.c * rr(0.92, 1.1) * 2.6, q.c * 2.6, q.c * rr(0.8, 1) * 2.6)); }); I.frustumCulled = false; I.name = 'belttrees'; root.add(place(I, 'far', { cast: false, receive: false }));
}
const inside = (p, e, n) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > n) !== (p[j][1] > n) && e < (p[j][0] - p[i][0]) * (n - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

/** Called at the end of buildSouth. */
export function buildBelt(root) {
  setSeed(3260); const B = BUILDINGS.filter((b) => b.p[0][1] < -700).map((b) => b.p), free = (e, n, m) => !B.some((p) => inside(p, e, n) || p.some((v) => Math.hypot(v[0] - e, v[1] - n) < m)) && !((around(e, n)[0]?.gap ?? 99) < m), T = { row: [], dome: [], mast: [] };
  for (const [lo, hi, step, ...p] of ROWS) for (let i = 2; i < p.length; i += 2) { const L = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); for (let s = 0; s < L; s += step) for (const back of [0, 11]) { const u = [(p[i] - p[i - 2]) / L, (p[i + 1] - p[i - 1]) / L], e = p[i - 2] + u[0] * s + u[1] * back + rr(-2, 2), n = p[i - 1] + u[1] * s - u[0] * back + rr(-2, 2); if (!free(e, n, 4)) continue; const one = rnd() < 0.24; T[one ? 'dome' : 'row'].push({ e, n, H: rr(lo, hi) * (one ? 1.12 : 1), w: rr(0.9, 1.15), c: rr(0.8, 1.1) }); } }
  for (const [e, n, H] of DOMES) if (free(e, n, 1.5)) T.dome.push({ e, n, H, w: 1, c: rr(0.85, 1.1) }); for (const [e, n] of [[-470, -1172], [-558, -1244], [-562, -1250], [-340, -1052]]) if (free(e, n, 2)) T.mast.push({ e, n, H: rr(11, 14), w: 1, c: 1.1 });
  for (const k in T) if (T[k].length) cards(root, k, T[k]);
}
