// Which part of the city is finished and open to walk and drive in. One route, Bunts Hostel, KRR Road, Court Road, Bishop's House, City Centre, and the way round it: KRR Road on to PVS Circle and KS Rao Road past Inland Ornate. From City Centre it goes on to Hampankatta Junction and over Light House Hill back to Jyoti Circle.
// Pure numbers. To open more, add a road here or move its end. from / to = metres along the road; shut = this end is closed by police barricades; own = the ground behind them belongs to the closed street alone, although it lies within the verge of another road; past = the next piece is closed so soon that this one would reach round its barricades: open no more than this many metres past its own end; cap = the same at both ends, for one that begins just behind a closed end.
import { road } from './roads.js';
import { LAMPS_ALL } from '../places/index.js';
import { LEAN } from '../lean.js';
import { eastOf } from '../places/balmatta.open.js';

const ALL = eastOf([
  { id: 'krr-1' }, { id: 'krr-2' }, { id: 'krr-3' }, { id: 'kadri', to: 46, shut: ['to'] }, { id: 'balmatta' },
  { id: 'court-1' }, { id: 'court-2' }, { id: 'court-3' }, { id: 'courts-lane', to: 22, shut: ['to'] }, { id: 'court-4' },
  { id: 'ksr-1' }, { id: 'ksr-2' },
  { id: 'pvs-krr-1' }, { id: 'pvs-krr-2' }, { id: 'pvs-krr-3' }, { id: 'pvs-krr-4' }, { id: 'pvs-mg' }, { id: 'pvs-ksr' },
  // MG Road towards Lalbagh, open as far as its houses stand
  { id: 'pvs-mg-2' }, { id: 'pvs-mg-3' }, { id: 'pvs-mg-4' }, { id: 'pvs-mg-5' }, { id: 'pvs-mg-6' }, { id: 'pvs-mg-7' }, { id: 'pvs-mg-8' }, { id: 'pvs-mg-9' }, { id: 'pvs-mg-10' }, { id: 'pvs-mg-11' }, { id: 'pvs-mg-12' }, { id: 'pvs-mg-13' }, { id: 'pvs-mg-14', to: 34, shut: ['to'] },
  // Jail Road to its bend by the institute
  { id: 'pvs-jail' }, { id: 'jail-0' }, { id: 'jail-1' }, { id: 'jail-2' }, { id: 'jail-3' }, { id: 'jail-4', past: 11 }, { id: 'jail-5', to: 11, shut: ['to'] },
  { id: 'pvs-kala', to: 60, shut: ['to'] }, { id: 'pvs-lali', to: 62, shut: ['to'] }, { id: 'pvs-nine', to: 44, shut: ['to'] }, { id: 'pvs-nara', to: 56, shut: ['to'] }, { id: 'pvs-nehru', to: 46, shut: ['to'] }, { id: 'pvs-fern', to: 299, shut: ['to'] }, { id: 'pvs-lalbagh' },
  // Lalbagh Road on over Bejai Kavoor Road and the Bejai junction to Kapikad, opened on 26 December 2026 as far as the contributors built. For computers
  { id: 'pvs-lalbagh-2', side: 6 }, ...['lalbaghbejai', 'bejaikavoor', 'bejaijunction'].flatMap((id) => [1, 2, 3, 4, 5, 6].map((i) => ({ id: `${id}-${i}`, side: 6 }))), ...[1, 2, 3].map((i) => ({ id: `bejaikapikad-${i}`, side: 6 })), { id: 'kapikadroad-1', side: 6 }, { id: 'kapikadroad-2', side: 6 }, { id: 'kapikadroad-3', shut: ['to'], side: 6 },
  { id: 'orn-1' }, { id: 'orn-2' }, { id: 'orn-3' }, { id: 'orn-4' }, { id: 'orn-n', to: 20, shut: ['to'] }, { id: 'orn-w', to: 13, shut: ['to'] }, { id: 'orn-sw', to: 20, shut: ['to'], own: true },
  // up to Light House Hill: Balmatta Road over Jyoti Circle, for computers
  { id: 'jyoti-n1' }, { id: 'jyoti-n2' }, { id: 'jyoti-n3' }, { id: 'jyoti-n4' }, { id: 'jyoti-hill3' }, { id: 'jyoti-hill2' }, { id: 'jyoti-hill1' }, { id: 'jyoti-link' }, { id: 'jyoti-sw' }, { id: 'balmattacross-1', side: 6 }, { id: 'balmattacross-2', side: 6 }, { id: 'balmattacross-3', side: 6 }, { id: 'balmattacross-4', side: 6 }, { id: 'balmattacross-5', shut: ['to'], side: 6 }, { id: 'jyoti-e', to: 58, shut: ['to'] }, { id: 'jyoti-bridge', to: 24, shut: ['to'] },
  // KS Rao Road on to Hampankatta Junction, and from there up to Light House Hill; shut in Market Road and the lower Balmatta Road. For computers
  { id: 'ksr-3' }, { id: 'hampan-ksr' }, { id: 'hampan-ksr2' }, { id: 'hampan-mid' }, { id: 'hampan-bal' }, { id: 'hampan-hill4' }, { id: 'hampan-hill3' }, { id: 'hampan-hill2' }, { id: 'hampan-hill' }, { id: 'hampan-link' },
  { id: 'hampan-east', from: 1, shut: ['from'] }, { id: 'hampan-mallya' }, { id: 'hampan-theresa' }, { id: 'hampan-market', to: 52, shut: ['to'] },
  // on to the clock tower, as far as the corner of Gandhi Park, a piece of Bunder Road and of Maidan 1st Cross Road. For computers
  { id: 'ct-bal0' }, { id: 'ct-bal' }, { id: 'ct-bal2' }, { id: 'ct-bal3' }, { id: 'ct-mid' }, { id: 'ct-maidan' }, { id: 'ct-bunder' }, { id: 'ct-cross', to: 34, shut: ['to'] },
  // State Bank: Maidan Road along the big ground, its junction with Telecom House Road, that road and Hamilton Circle; a piece of each road that leaves it. For computers. What the roads beyond need to be opened: docs/STATEBANK-LOOK-maidan.md
  { id: 'sb-maidan' }, { id: 'sb-station', from: 10, to: 50, shut: ['to'] }, { id: 'sb-south', to: 276, shut: ['to'] }, { id: 'sb-temple', to: 50, shut: ['to'] },
  { id: 'sb-hamilton' }, { id: 'sb-circle-w', from: 8 }, { id: 'sb-southwest', to: 46, shut: ['to'] }, { id: 'sb-cross4' }, { id: 'sb-service' },
  // State Bank: Bunder Road from the clock tower to Rao and Rao Circle; 4th Cross Road and the road of the bus stand lead from it down to Hamilton Circle. The lanes to the market stay shut at their mouths. For computers
  { id: 'sb-bunder' }, { id: 'sb-rao' }, { id: 'sb-west', to: 30, shut: ['to'] }, { id: 'sb-nellikai', to: 32, shut: ['to'] }, { id: 'sb-cross3', to: 34, shut: ['to'] }, { id: 'sb-central', to: 26, shut: ['to'] },
  // From Balmatta Road down Milagres Cross Road to Mother Theresa Road, and along that from the junction to just past this corner. For computers
  { id: 'hampan-milagres', side: 4 }, { id: 'hampan-theresa2', to: 118, shut: ['to'], side: 6 },
  // Surathkal: NH 66 from Honnakatte junction to the north, a street of its own far from the others. No traffic drives there yet, and its walls are not in the files of scripts/bake-walls.mjs: src/main.js reads them from the street itself. For computers
  ...[{ id: 'honnakatte-1', shut: ['from'] }, { id: 'honnakatte-2', cap: 6 }, { id: 'honnakatte-3' }, { id: 'honnakattenorth-1' }, { id: 'honnakattenorth-2' }, { id: 'hosabettu-1' }, { id: 'hosabettu-2' }, { id: 'hosabettu-3' }, { id: 'hosabettu-4' }, { id: 'hosabettu-5' }, { id: 'hosabettu-6' }, { id: 'hosabettu-7' }].filter((o) => road(o.id)).map((o, i, all) => (i && i === all.length - 1 ? { ...o, shut: ['to'] } : o)), // the last one that is built ends at the barricades
]);
/** Phones keep to the one route for now, Bunts Hostel, Court Road, City Centre: KRR Road ends just past the mouth of Court Road, KS Rao Road by Bishop's House. PVS Circle and Inland Ornate are for computers (decided on 2026-12-23, until a phone has shown that it can carry both). */
const ENDS = { balmatta: { to: 46, shut: ['to'] }, 'krr-1': { from: 90, shut: ['from'] }, 'ksr-1': { from: 5, shut: ['from'] }, 'ksr-2': { to: 348, shut: ['to'] } }, PHONES = (o) => !/^(honnakatte|hosabettu|pvs|lalbaghbejai|bejai|kapikad|jail|orn|jyoti|balmattacross|hampan|ct-|sb-|bm-|ksr-3)/.test(o.id), ONE = LEAN.on ? ALL.filter(PHONES).map((o) => ({ ...o, ...ENDS[o.id] })) : null;
export const OPEN = ONE || ALL;
/** Is this place left out on phones? */
export const beyond = (e, n) => !!ONE && room(e, n, true) < -25;
const R = OPEN.map((o) => { const r = road(o.id), a = o.from ?? 0, b = o.to ?? r.length, x = r.line.map((p) => p[0]), y = r.line.map((p) => p[1]); return { r, a, b, sa: !!o.shut?.includes('from'), sb: !!o.shut?.includes('to'), past: o.past, cap: o.cap ?? 1e9, most: o.side ?? 99, w: Math.max(r.left, r.right), box: [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)] }; });
/** Closed streets marked `own` above: how far their ground reaches to each side. */
const OWN = R.filter((_, i) => OPEN[i].own).map((q) => ({ ...q, half: q.w + 1.4 }));
/** At least this far is a point from the middle of a road whose line lies inside this box. */
const off = (B, e, n) => Math.hypot(Math.max(B[0] - e, 0, e - B[1]), Math.max(B[2] - n, 0, n - B[3]));
/** Ways for feet only, besides the open roads: the loop from City Centre up to Light House Hill, along St Aloysius College Road and down past the courts to Court Road. w = width in metres. Wheels have a list of their own (WHEELS), the barricades know nothing of them, and phones, which do not have the hill, have none.
 *  Checked by scripts/check-loop.mjs. The upper half of College Road lies inside the college's Gate 1, and the last 20 m to the yard of the courts are in no picture: see the records of the hill and of the PU college. */
const flat = (id) => (road(id)?.pts || []).map((p) => [p[0], p[1]]);
export const WALKS = LEAN.on ? [] : [
  { id: 'clocktower-corner', w: 26, pts: [[-508, -1110], [-522, -1119], [-538, -1127.5], [-550, -1137], [-560, -1146], [-574, -1155]] },
  { id: 'citycentre-road', w: 9, pts: [...flat('mall-drive'), ...flat('mall-lane'), [-192.7, -543.5], [-183, -540.4], [-163.8, -533.7], [-145.1, -525.8], [-128.2, -520.5], [-114, -521]] },
  { id: 'hill-road', w: 26, pts: [[-125.4, -564], [-122.1, -544.4], [-119, -534.6], [-114.8, -525], [-101, -508], [-80, -490], [-64, -475.5], [-50, -468], [-20, -466], [10, -468.5], [40, -473], [66, -476], [88, -477]] },
  { id: 'hill-road-down', w: 24, pts: [[-119, -534.6], [-124.6, -548], [-127, -564], [-126.4, -582], [-125.2, -600], [-123, -616]] }, // on to where the open roads of Hampankatta begin
  { id: 'college-road', w: 20, pts: [[-50, -462], [-36, -443], [-20, -421], [-7, -404], [-3, -388]] },
  { id: 'gate-loop', w: 20, pts: [[-7, -404], [16, -406], [33, -410], [46, -415], [57, -429], [63, -445], [70, -460], [78, -474]] },
  { id: 'gate-lot', w: 38, pts: [[39, -410], [40, -396], [46, -384], [66, -388]] },
  { id: 'tagore-park', w: 24, pts: [[-66.6, -466], [-73.6, -459.5], [-83.6, -453.6], [-96.4, -457.6], [-101, -464.4], [-110, -474], [-108.6, -486]] },
  { id: 'tagore-park-back', w: 16, pts: [[-96.4, -457.6], [-94, -447.6], [-103, -439], [-86, -445.4], [-69.6, -447], [-57.6, -448.4], [-60.4, -442], [-56.4, -429]] },
  { id: 'college-road-up', w: 11, pts: [[-3, -388], [-0.4, -382.4], [4.6, -376.5], [7.8, -369.5], [10.6, -362.5], [14, -354], [17.4, -344.5], [20.6, -334], [23, -323], [23.8, -312], [22.6, -300], [19.5, -289], [16.3, -278], [13.6, -269], [12, -262], [14, -246], [13.8, -236], [11, -226], [0.4, -219], [-13.7, -205], [-23.5, -191], [-39.2, -167.5], [-48.8, -158.5], [-57.5, -152.2], [-69.1, -146.4], [-81.6, -140.3], [-90.8, -135.8], [-103, -134.4]] },
  { id: 'courts-way', w: 11, pts: [[-103, -134.4], [-114, -131], [-126, -125], [-130.4, -113], [-134, -102], [-147, -98.8], [-160, -99.2], [-190, -98.2], [-213, -92.6], [-232, -84.6], [-249.6, -75.2], [-257.4, -71]] },
  { id: 'courts-yard', w: 9, pts: [[-207, -96], [-190, -98.2], [-175, -102.3], [-160, -106.6], [-146, -109.5], [-134.6, -109.4], [-130.4, -113]] },
  { id: 'courts-pass', w: 4.5, pts: [[-203, -96.5], [-201.6, -101.8], [-204.7, -107], [-206.6, -113], [-208.9, -121], [-211.6, -130], [-214.4, -137.2]] },
  { id: 'courts-drive', w: 6, pts: [[-291.8, -110.6], [-287.6, -112], [-279, -115], [-270, -118.1], [-255, -123.2], [-239, -128.7], [-230, -132], [-215, -137], [-206, -139.7], [-191, -143], [-172.8, -147.1], [-160, -150.4], [-150, -153], [-141, -155.2], [-134.6, -154], [-131.6, -148], [-131, -140], [-131, -126], [-130.4, -113]] },
];
/** Open to wheels too, for whoever drives there in the race over the hill or in the open city; ordinary traffic does not come here. On from Balmatta Road: Light House Hill Road to the court of Lobo Prabhu, the foot of College Road as far as Gate 1, and the loop by the gate with its parking.
 *  City Centre Road behind the mall, College Road above Gate 1 and Tagore Park stay for feet. w = the paved width and a little of the verge; kerbs and walls stop a vehicle before that. */
export const WHEELS = LEAN.on ? [] : [
  { id: 'hill-road', w: 17, pts: [[-129, -520.6], [-114, -517], [-101, -506.5], [-80, -489], [-64, -475.5], [-50, -468], [-20, -466], [10, -468.5], [40, -473], [66, -476], [88, -477], [100, -474.5]] },
  { id: 'hill-road-down', w: 15, pts: [[-101, -506.5], [-111, -519], [-117.6, -529], [-123.6, -543], [-127, -556], [-127.6, -570], [-126.6, -590], [-124.6, -607], [-121.3, -623]] },
  { id: 'college-road', w: 14, pts: [[-52, -466], [-36, -443], [-20, -421], [-7, -402]] },
  { id: 'gate-loop', w: 15, pts: [[-14, -411], [-6, -404], [16, -406], [33, -410], [46, -415], [57, -429], [63, -445], [70, -460], [78, -474]] },
  { id: 'gate-lot', w: 26, pts: [[39, -410], [42, -400]] },
];
const wide = (list) => list.map(({ pts, w }) => ({ P: pts, w: w / 2 + 2, E: Math.min(...pts.map((p) => p[0])) - 60, F: Math.max(...pts.map((p) => p[0])) + 60, N: Math.min(...pts.map((p) => p[1])) - 60, O: Math.max(...pts.map((p) => p[1])) + 60 })), W = wide(WALKS), V = wide(WHEELS);
/** What belongs to Hampankatta alone is fetched only when somebody comes near: a page that starts at Bunts Hostel and goes as far as City Centre has nothing to do with it. e, n = middle of a 120 m square of houses, of an 80 m tile of ground. */
export const southSquare = (e, n) => n < -840 || (n < -600 && e > -240), southTile = (e, n) => n < -700 || (n < -600 && e > -240), nearSouth = (n) => n < -505;
/** The code for the houses and the life of the south (src/places/south.js): which squares need it, j = row of 120 m squares, and from where on it is fetched. A square there is not built before it has come. */
export const southRow = (j) => j <= -6, southSoon = (n) => n < -240;
/** The same for the houses between Lalbagh and the mall (src/places/mgroad.mall.build.js): which squares need the code, i, j = column and row of 120 m squares, and from where on it is fetched. */
export const mallSquare = (i, j) => i >= -5 && i <= -3 && j >= 8 && j <= 11 /* further north are other streets, which need nothing of it */, mallSoon = (e, n) => Math.hypot(e + 470, n - 1090) < 460;
/** The same for Jail Road and the far view of MG Road beyond the jail: from Bunts Hostel, Court Road and City Centre nobody sees it. */
export const northSquare = (e, n) => n > 330 || (n > 110 && e < 0), /** the ground there, laid within sight of whoever comes */ northTile = (e, n) => e < 0 && (n > 160 || (n > 110 && e < -400)), nearNorth = (e, n) => n > -190 && e < -130;
/** Which 32 m squares of walls a page needs (scripts/bake-walls.mjs): 1 on the route of the phones, 2 only on computers, 3 at State Bank, 0 nobody gets there. e, n = middle of the square. */
export function wallsFor(e, n) { const D = 75, near = (o) => { const r = road(o.id), q = r.near(e, n); return q.d < D + Math.max(r.left, r.right) && q.s > (o.from ?? 0) - D && q.s < (o.to ?? r.length) + D; }; if (ALL.some((o) => PHONES(o) && near(o.id === 'ksr-2' ? { ...o, ...ENDS['ksr-2'] } : o))) return 1; /* the phones' part ends where it did before Hampankatta was opened */ return ALL.some(near) || onWay(e, n) > -D || onWay(e, n, V) > -D ? (n < WEST ? 3 : 2) : 0; }
/** South of this line, at the clock tower, begins State Bank. Its walls are a file of their own (src/places/walls.west.js), fetched 400 m before anybody can get there, 24 s for a car at 60 km/h; a page that starts at Bunts Hostel does without it. */
const WEST = -1160; export const westSoon = (n) => n < WEST + 400;
/** Metres left on the ways for feet; two metres more than their width, so that nobody sticks to the edge. */
function onWay(e, n, ways = W) { let best = -1e9; for (const { P, w, E, F, N, O } of ways) { if (e < E || e > F || n < N || n > O) continue; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], x = P[i][0] - a, y = P[i][1] - b, t = Math.max(0, Math.min(1, ((e - a) * x + (n - b) * y) / (x * x + y * y))), d = w - Math.hypot(a + x * t - e, b + y * t - n); if (d > best) best = d; } } return best; }
/** The limits of each way of going. side = how far off the edge of a road one may be, short = how long before a closed end the middle of it stops (half its length and a little more).
 *  All of WHEELS is open to everything on wheels: a bus may drive the loop by the college gate, but is too long for the corner at the foot of College Road (-46, -455) and has to shunt there. Everything here follows ALL above, so a street that is opened there is open to every way of going that fits. */
export const LIMITS = { walk: { side: 14, short: 1, feet: true }, car: { side: 8, short: 3.5 }, auto: { side: 8, short: 3 }, bus: { side: 6, short: 6.5 },
  truck: { side: 6, short: 4.5 }, ape: { side: 8, short: 3 }, ace: { side: 8, short: 3.5 }, bike: { side: 8, short: 3 }, scooter: { side: 8, short: 3 } };
for (const k of ['sedan', 'tall', 'suv', 'bigsuv', 'mpv', 'van']) LIMITS[k] = LIMITS.car; // the longest of them is 4.4 m: 3.5 m from the middle still keeps its nose off the barricades
/** Metres left before the edge of the open area: above 0 inside, below 0 outside. how: 'walk' or a vehicle of LIMITS (or true for feet, false for any wheels). walks: count the ways for feet as well. */
export function room(e, n, how = 'car', walks = null) {
  const M = LIMITS[how === true ? 'walk' : how || 'car'] || LIMITS.car, feet = !!M.feet, { side: wide, short } = M; let best = feet ? ((walks ?? true) ? onWay(e, n) : -1e9) : onWay(e, n, V); if (!feet && walks) best = Math.max(best, onWay(e, n));
  for (const { r, a, b, sa, sb, past, cap, most, w: half, box } of R) { const side = Math.min(wide, most); /* side of an open street: houses close by, so nobody gets further off its edge than that */ if (half + side - off(box, e, n) <= best) continue; /* asked many times in every picture: a road that cannot be the nearest is not measured */ const q = r.near(e, n), w = (q.r > 0 ? r.right : r.left) + side; let d = w - q.d; if (d <= best || (q.over || 0) > cap) continue;
    if (sa) d = Math.min(d, q.s - a - short - (q.s <= 0 ? q.over || 0 : 0)); if (sb) d = Math.min(d, b - short - q.s - (q.s >= r.length - 1e-6 ? q.over || 0 : 0)); if (past !== undefined && q.s >= r.length - 1e-6) d = Math.min(d, past - short - (q.over || 0)); if (d > best) best = d; }
  for (const { r, b, half, box } of OWN) { if (off(box, e, n) > half) continue; const q = r.near(e, n), d = Math.max(b - short - q.s, q.d - half); if (d < best) best = d; } // up to the barricades, or out of the closed street to the side
  return best;
}
/** The nearest place on an open street, a little in from its edge and from a closed end: where somebody on foot runs back to. */
export function nearestStreet(e, n) {
  let best = null; for (const { r, a, b, sa, sb } of R) { const q = r.near(e, n), s = Math.max(a + (sa ? 9 : 0.5), Math.min(b - (sb ? 9 : 0.5), q.s)); if (s < 0) continue; const x = Math.max(0.5 - r.left, Math.min(r.right - 0.5, q.r)), [E, N] = r.at(s, x), d = Math.hypot(E - e, N - n); if (!best || d < best.d) best = { e: E, n: N, h: r.at(s)[3], d, road: r.id, s }; }
  return best;
}
/** Is this far from the city, as in Surathkal? There no traffic drives, and the files made for the city (walls, skyline) do not reach. */
export const farOut = (e, n) => Math.hypot(e, n) > 1900;
/** The way back far out: the middle of that side of the open street one is on, looking the way its traffic would go. ok(e, n, h): can one stand there? null in the city, where the lanes of the traffic lead back. */
export function backFar(e, n, ok) {
  const q = farOut(e, n) && nearestStreet(e, n), r = q && road(q.road); if (!r) return null; const x = r.near(e, n).r > 0 ? r.right / 2 : -r.left / 2;
  for (let d = 0; d < 60; d += 4) for (const g of d ? [-d, d] : [0]) { const s = q.s + g; if (s < 3 || s > r.length - 3) continue; const p = r.at(s, x), h = p[3] + (x > 0 ? Math.PI : 0); if (room(p[0], p[1], 'bus') > 1 && ok(p[0], p[1], h)) return { e: p[0], n: p[1], h }; } return null;
}
/** Where each closed end lies: {R, s, out}, out = 1 if the closed side is further along the road, -1 if it is back towards its start. */
export const CLOSED = R.flatMap(({ r, a, b, sa, sb }) => [...(sa ? [{ R: r, s: a, out: -1 }] : []), ...(sb ? [{ R: r, s: b, out: 1 }] : [])]);
/** Where a way for feet goes through a closed end: metres to the right of the middle of the road, or null. There the barricades leave a gap for one person, too narrow for anything on three or four wheels. */
const footGap = (r, s) => { for (const { pts } of WALKS) for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], x = pts[i][0] - a, y = pts[i][1] - b, L = Math.hypot(x, y); for (let q = 0; q < L; q += 0.5) { const o = r.near(a + x * q / L, b + y * q / L); if (Math.abs(o.s - s) < 0.4 && o.d < (o.r > 0 ? r.right : r.left)) return o.r; } } return null; };
/** Barricades across the closed ends, a little uneven, leaving the lanes of the passing traffic free. paths = the lines vehicles follow. */
export function barriers(paths, busy = (e, n) => LAMPS_ALL.some((l) => Math.hypot(l.e - e, l.n - n) < 0.7)) {
  const P = Object.values(paths).flatMap((p) => p.p), out = []; let k = 0; const j = (a, b) => { k += 1; const f = Math.sin(k * 78.233) * 43758.5453; return a + (b - a) * (f - Math.floor(f)); };
  for (const { R: r, s, out: o } of CLOSED) { const near = P.filter(([e, n]) => { const c = r.at(s); return Math.hypot(e - c[0], n - c[1]) < 30; }); let gap = footGap(r, s);
    for (let x = -r.left - 1.4; x < r.right + 1.4; x += 0.35) { const w = j(1.45, 1.75), at = s + j(-0.55, 0.55), c = r.at(Math.max(0, Math.min(r.length, at)), x + w / 2), yaw = c[3] + (o > 0 ? 0 : Math.PI) + j(-0.16, 0.16); // it faces the open side
      const u = [Math.cos(yaw), -Math.sin(yaw)], ends = [-w / 2, -w / 4, 0, w / 4, w / 2].map((t) => [c[0] + u[0] * t, c[1] + u[1] * t]);
      if (ends.some(([e, n]) => near.some((q) => Math.hypot(q[0] - e, q[1] - n) < 2.15) || busy(e, n))) continue; out.push({ road: r.id, e: c[0], n: c[1], yaw, w, kind: out.length % 3 }); const on = j(0.1, 0.7); x += w + on; if (gap !== null && x > gap - 0.6) { x += 0.9 - on; gap = null; } } }
  return out;
}
