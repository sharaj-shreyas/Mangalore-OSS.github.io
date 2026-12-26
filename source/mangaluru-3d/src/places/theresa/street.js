// What a map file has no field for yet: marks on the ground, vehicles that stood there, how the footpath reaches the shops, and which shape a tree takes. added.js puts it on top of place.json.
// Read from the same Street View positions (May and June 2025); the links stand in place.json. Everything here is placed by eye: ESTIMATED, about 0.5 m near the road and 1 m further off.
// Coordinates are metres, as in the other places: [e, n].
const EARTH = 'rgba(128,94,72,.92)', GRAVEL = 'rgba(126,106,88,.88)', GREEN = 'rgba(84,96,54,.6)';
const patch = (pts, c) => ({ k: 'patch', pts, c }), joint = (...pts) => ({ k: 'joint', pts }), cover = (e, n, w, c) => ({ k: 'cover', pts: [[e, n]], w, ...(c && { c }) });
const marks = [
  { k: 'cover', pts: [[-180.9, -884.3]], w: 0.45 },
  // south side: no footpath, red earth and gravel from the edge of the concrete to the church wall, green at its foot
  patch([[-173.6, -902.2], [-162.3, -901.2], [-152, -900.1], [-142, -898.9], [-132, -897.9], [-132, -899.7], [-140.6, -900.6], [-150.6, -901.6], [-160.9, -902.8], [-174, -904.5]], GRAVEL), patch([[-132, -897.9], [-116, -896.6], [-101.2, -895.5], [-86, -895], [-85, -897.1], [-99.8, -897.5], [-115, -898.5], [-132, -899.7]], EARTH),
  patch([[-172, -903.4], [-160.9, -902], [-150.6, -900.9], [-140.6, -899.9], [-130.6, -898.9], [-115, -897.8], [-99.8, -896.8], [-86, -896.6], [-86, -897.4], [-99.8, -897.5], [-115, -898.5], [-130.6, -899.6], [-150.6, -901.6], [-172, -904.2]], GREEN),
  patch([[-77.4, -894.6], [-66, -894.2], [-66, -896.6], [-77.4, -897.2]], 'rgba(112,102,72,.8)'),
  // lids in the road; the set of long plates before the shops lies across the north carriageway (s8, s9)
  cover(-176.4, -890.8, 0.23), cover(-168.8, -889.4, 0.23), cover(-165.2, -889, 0.2),
  ...[0, 1, 2, 3, 4].flatMap((i) => { const e = -104 + i * 0.6, n = -885.3 + i * 0.05; return [patch([[e, n], [e + 0.52, n + 0.04], [e + 0.42, n + 1.4], [e - 0.1, n + 1.36]], 'rgba(150,136,116,.9)'), { k: 'drain', pts: [[e - 0.06, n], [e - 0.16, n + 1.38]], w: 0.07 }]; }), { k: 'drain', pts: [[-104.1, -885.35], [-101.2, -885.1]], w: 0.06 }, { k: 'drain', pts: [[-104.2, -883.95], [-101.35, -883.7]], w: 0.06 },
  // long joint in the middle of each carriageway, seam across the open mouth, cracks and patches
  joint([-172, -891.4], [-160, -890.1], [-147, -888.7], [-134, -887.4], [-121, -886.4], [-108, -885.5], [-95, -884.8], [-84, -884.4]), joint([-188, -901.6], [-176, -899.4], [-163, -897.4], [-150, -896.1], [-137, -894.8], [-124, -893.7], [-111, -892.7], [-98, -892.1], [-85, -891.5], [-70, -890.6]), joint([-83.4, -887.7], [-66, -886.8]),
  { k: 'crack', pts: [[-164.6, -890.6], [-162, -892.8]] }, { k: 'crack', pts: [[-160.4, -888.2], [-156.6, -892.2]] }, { k: 'break', pts: [[-84.4, -889.6], [-82.6, -889.4], [-81.8, -888.8], [-83.2, -888.7]], c: 'rgba(128,92,70,.75)' }, patch([[-169.6, -892.6], [-162.4, -892], [-162.6, -889.6], [-169, -890.2]], 'rgba(96,90,84,.35)'),
  { k: 'silt', pts: [[-176, -889.4], [-160, -887.4], [-140, -885], [-120, -883.6], [-95, -881.8]], w: 0.5, c: '112,92,76' }, { k: 'silt', pts: [[-166, -895], [-150, -893.4], [-130, -891.4], [-110, -889.9], [-86, -888.6]], w: 0.4, c: '118,98,80' }, { k: 'silt', pts: [[-172, -901.4], [-150, -899.2], [-130, -897.2], [-100, -895], [-86, -894.4]], w: 0.7, c: '122,102,84' },
  // yellow lines of the auto stand before the church arch (s1)
  { k: 'paint', pts: [[-179.9, -901.6], [-175.4, -902.9]], w: 0.13, c: 'rgba(206,150,40,.8)', a: 0.85 }, { k: 'paint', pts: [[-179.9, -901.6], [-180.6, -903.4]], w: 0.13, c: 'rgba(206,150,40,.8)', a: 0.8 },
];
/** Vehicles that stood there: [kind, e, metres north of the middle of the road, compass]. Two-wheelers stand at right angles to the kerb. */
const LINE = [[-190, -898.6], [-180, -896.5], [-170, -894.6], [-163.1, -893.9], [-150, -892.5], [-137.4, -891.2], [-124.4, -890.1], [-111.4, -889.1], [-98.4, -888.4], [-85.4, -887.8], [-66, -886.8]], mid = (e) => { let i = 1; while (i < LINE.length - 1 && LINE[i][0] < e) i++; const [a, b] = [LINE[i - 1], LINE[i]]; return a[1] + (b[1] - a[1]) * (e - a[0]) / (b[0] - a[0]); };
const standing = [['scooter', -173.4, 6.2, 176], ['scooter', -170.6, 6.1, 184], ['bike', -166.6, 6.1, 172], ['scooter', -164.6, 6, 176], ['scooter', -163, 6.1, 170], ['bike', -157.8, 6.3, 95], ['scooter', -149.4, 6, 186], ['scooter', -144.8, 6.1, 178], ['mpv', -135.4, 5.9, 87], ['scooter', -121.4, 6, 178], ['ace', -108.6, 5.8, 87], ['bike', -104.8, 6, 174], ['scooter', -103.4, 6.1, 182], ['scooter', -101.4, 5.7, 170], ['scooter', -100.3, 6.1, 178], ['hatch', -95.8, 5.7, 90, { color: '#6d7072' }], ['bike', -92.6, 6, 172], ['bike', -91.7, 6, 180], ['scooter', -87.4, 5.6, 120]].map(([k, e, r, c, o]) => [k, e, mid(e) + r, c, ...(o ? [o] : [])]).concat([['auto', -178.8, -905.6, 340], ['auto', -181.6, -907, 338], ['scooter', -183.6, -884.9, 215], ['bike', -184.7, -884.8, 205], ['scooter', -185.8, -885.1, 200], ['scooter', -186.9, -884.9, 210], ['bike', -188, -885.3, 200], ['scooter', -184.9, -882.7, 190], ['scooter', -186.1, -882.9, 200], ['scooter', -182.6, -882.2, 170]]);
// Which shape a tree takes, by its number in place.json. A shape says nothing about the species.
const TUFT = { r: 0.09, fork: 1.5, leaf: 'broad', size: 0.62, density: 15, twigs: 8, tone: 1.35, bark: '#7d6d5a', crown: [[0, 4.2, 0, 2, 1.7], [1.3, 3.3, -0.4, 1.7, 1.5], [-1.3, 3.2, 0.5, 1.7, 1.5], [0.2, 2.4, 0.2, 1.8, 1.2]] };
export function withRoad(p) {
  const R = p.roads[0]; Object.assign(R, { flatL: 16, flatR: 14, blend: 30 }); R.median.own = true; Object.assign(R.foot.l, { own: true, h: 0.2, deep: [[0, 20, 3.9], [20, 30, 3.5], [30, 45, 3], [45, 58, 2.6], [58, 75, 1.8], [75, 90, 1.5], [90, 140, 1.8]] }); // own: ground.js lays the tiles and the divider; deep: how far the paved ground reaches, up to the doors
  p.trees.forEach((t) => { if (t.kind === 'palm') Object.assign(t, { palm: 'areca', H: 12.5, lean: [0.2, 0] }); else if (t.kind === 'broad') Object.assign(t, { shape: TUFT, s2: t.map.height_m / 5.9 }); });
  p.clear = [[-165, -917, 14], [-145, -918, 14], [-125, -919, 14], [-110, -924, 14]]; // church ground seen over the wall: the far town puts no filled-in trees here
  for (const l of p.lamps) l.heads = [[1.51, 0, 0], [-1.51, 0, 0]]; // one over each carriageway: metres along the arm
  for (const w of p.walls) w.color = '#c3c0b8'; return Object.assign(p, { marks, standing });
}
