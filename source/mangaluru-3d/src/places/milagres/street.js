// What a map file has no field for yet: marks on the ground, vehicles that stood there, gates, and which kind of tree is drawn. added.js puts it on top of place.json.
// Read from the same Street View positions (May 2025); the links stand in place.json. Everything here is placed by eye: ESTIMATED, about 0.5 m near the road and 1 m further off.
// Coordinates are metres, as in the other places: [e, n].
const EARTH = 'rgba(150,96,66,.9)', DUST = 'rgba(142,112,88,.72)', GREEN = 'rgba(92,98,58,.55)';
const patch = (pts, c) => ({ k: 'patch', pts, c });
const marks = [
  // the east side has no footpath: earth, grass and rubble from the edge of the concrete to the fronts
  patch([[-83.6, -733.6], [-82.2, -742], [-81.3, -753], [-79.6, -752.4], [-81.9, -739], [-81.6, -733.8]], DUST),
  patch([[-78.4, -774.4], [-76.6, -784], [-75.6, -793], [-74.4, -802], [-73.4, -803.4], [-73.2, -774]], EARTH), patch([[-79.6, -777.4], [-77.6, -776.6], [-76.2, -783.4], [-78, -785.6]], 'rgba(158,102,70,.55)'),
  patch([[-73.1, -775.2], [-73.1, -796], [-58, -795.6], [-58, -775]], EARTH), patch([[-58.2, -775], [-58.2, -795.6], [-44, -794.4], [-44, -774.6]], EARTH),
  patch([[-74.2, -803.4], [-73.2, -813.7], [-72.3, -823.2], [-69.9, -822.6], [-70.9, -805]], GREEN), patch([[-71.8, -834.4], [-71.6, -839], [-70.2, -839], [-70.2, -834.4], [-62, -834.2], [-62, -831.6], [-71, -831.4]], DUST),
  patch([[-71.6, -839], [-71.4, -846], [-71.3, -856], [-71.2, -866], [-69.9, -866], [-69.8, -853], [-70.1, -839]], 'rgba(110,96,62,.75)'), patch([[-71.2, -866], [-71.5, -875], [-72.4, -881.4], [-69.4, -881.6], [-69.7, -872], [-70, -866]], 'rgba(116,98,68,.78)'),
  patch([[-70.2, -868.8], [-70, -870.9], [-60, -871.6], [-60, -868.8]], DUST),
  patch([[-93.2, -731.4], [-90.8, -731.6], [-89.9, -735.2], [-91, -736.4], [-93.2, -734.6]], 'rgba(148,108,82,.9)'),
  // rubble at the north-west corner, where the walk is broken up
  { k: 'break', pts: [[-91.6, -735.2], [-90.2, -735.8], [-89.7, -738.6], [-90.7, -741], [-92, -739.6]], c: 'rgba(122,92,70,.8)' }, { k: 'silt', pts: [[-92.6, -731.8], [-91.4, -734.6]], w: 1.4, c: '128,94,70' },
  // round covers in the road, a slot across the mouth at the south, long joints, cracks
  ...[[-85.2, -743.4, 0.5], [-81.1, -779.8, 0.4], [-75.6, -846.6, 0.45], [-77.5, -852.2, 0.4], [-77.2, -876.6, 0.4], [-80, -876.9, 0.47]].map(([e, n, w]) => ({ k: 'cover', pts: [[e, n]], w })), { k: 'cover', pts: [[-87.9, -732.2]], w: 0.55, c: 'rgba(168,160,146,.95)' },
  { k: 'break', pts: [[-77.4, -820.3], [-77.1, -820.1], [-76.8, -820.3], [-76.9, -820.7], [-77.3, -820.65]], c: 'rgba(122,104,92,.7)' }, { k: 'drain', pts: [[-72.4, -877.8], [-70.6, -881.6]], w: 0.22 },
  { k: 'joint', pts: [[-87.2, -733], [-85.9, -742.1], [-84.8, -753.5], [-83.5, -763.7], [-81.8, -774.1], [-80, -783.9], [-79, -793.2], [-77.7, -803.1], [-76.7, -813.7], [-75.8, -824.4], [-75.2, -834.8], [-75, -844.5], [-74.8, -855.6], [-74.7, -866], [-75.1, -875.8]] },
  { k: 'crack', pts: [[-76, -879], [-78.6, -876.4], [-80.6, -877]] }, { k: 'crack', pts: [[-73.6, -846.4], [-72.8, -850.4]] }, { k: 'crack', pts: [[-83.9, -748], [-82.4, -751.6]] },
  { k: 'silt', pts: [[-82.8, -741], [-81.6, -752], [-80.2, -763], [-78.6, -773]], w: 0.8, c: '142,104,78' }, { k: 'silt', pts: [[-73.4, -812], [-72.5, -823], [-71.9, -834]], w: 0.5, c: '120,96,76' }, { k: 'silt', pts: [[-78.8, -870], [-79.4, -876]], w: 0.6, c: '96,84,74' },
];
// [kind, e, n, compass, extras]. Two-wheelers stand slantwise on the strip before the west kerb; the auto-rickshaws wait in one line on the east side and look north.
const west = [[-89.7, -735.3, 60, 'scooter'], [-90.5, -734.3, 66, 'bike'], [-91.2, -733.4, 70, 'scooter'], [-88.7, -741.9, 100, 'scooter'], [-88.6, -743, 98, 'bike'], [-88.3, -749.3, 108, 'bike'], [-88.2, -750.8, 104, 'bike'], [-88, -752.5, 110, 'bike'], [-87.9, -754.4, 100, 'scooter'], [-87.7, -756.6, 106, 'scooter'], [-87.6, -757.7, 104, 'bike'], [-86.9, -760.2, 110, 'bike'], [-86.8, -761.4, 104, 'scooter'], [-86.6, -765, 100, 'scooter'], [-86.5, -766.4, 98, 'scooter'], [-85.3, -776.8, 74, 'scooter'], [-85.1, -778.3, 80, 'scooter'], [-83.8, -786.6, 74, 'scooter'], [-83.7, -787.8, 80, 'bike'], [-81.9, -793.4, 40, 'bike'], [-81, -808, 60, 'scooter'], [-79.9, -819, 100, 'bike'], [-79, -822.6, 95, 'bike'], [-78.9, -827.5, 60, 'scooter'], [-78.3, -837.6, 92, 'bike'], [-78.1, -841, 70, 'scooter'], [-78, -848, 98, 'bike'], [-77.9, -849.4, 95, 'scooter'], [-77.8, -865.4, 30, 'scooter']].map(([e, n, c, k]) => [k, e, n, c]);
const queue = [[-83, -729.6, 'eauto'], [-83.4, -734, 'eauto'], [-82.7, -738.4, 'auto'], [-82.3, -743, 'auto'], [-81.9, -747.8, 'auto'], [-81.5, -751, 'eauto'], [-80.6, -759, 'eauto'], [-80.1, -762.3, 'auto'], [-79.6, -765.4, 'auto'], [-78.8, -770.4, 'auto'], [-76.1, -790.8, 'auto'], [-75.6, -794.6, 'auto'], [-75.1, -799.6, 'auto'], [-74.7, -803.6, 'eauto'], [-74.2, -808.4, 'auto'], [-73.8, -812.6, 'eauto'], [-73.5, -816.4, 'auto'], [-73.1, -820.4, 'auto'], [-72.7, -824.6, 'auto'], [-72.3, -833.4, 'auto']].map(([e, n, k]) => [k, e, n, 354]);
const standing = [...west, ...queue, ['suv', -83.3, -782.4, 352], ['hatch', -80.7, -804.6, 352, { color: '#4a5a5c' }], ['hatch', -79.9, -812.6, 352, { color: '#b9bcbd' }], ['hatch', -76.4, -758.6, 100, { color: '#27384e' }], ['scooter', -77.8, -765.4, 80], ['ace', -75.2, -785.6, 352], ['auto', -78.1, -855.2, 200], ['auto', -78.4, -869.6, 170], ['mpv', -98.4, -733.2, 246], ['hatch', -103, -735.4, 246, { color: '#a5262b' }]];
// the gates are all drawn in build.js
const gates = [];
/** The mouth on Mother Theresa Road, whose own record stands in src/places/theresa: concrete between the kerbs of the two corners. */
const areas = [{ p: [[-84.2, -879.6], [-80.8, -876.6], [-71.6, -876.6], [-69, -880.4], [-69, -882], [-86, -882]], surface: 'concrete' }];
// Which shape a tree takes, by its number in place.json. A shape says nothing about the species: what is known of that stands in the note of each tree.
const BIG = { r: 0.27, fork: 3.3, leaf: 'broad', size: 1.05, density: 4.6, twigs: 8, tone: 0.72, bark: '#8a7965', crown: [[0.2, 6.5, 0.3, 2.9, 2], [1.4, 5.5, -2.6, 3, 1.9], [2.6, 5.7, 0.2, 2.6, 1.9], [-1.7, 5.6, -1.5, 2.3, 1.6], [0.2, 5.9, 1, 1.9, 1.5], [0.4, 5, -4, 2, 1.4]] }; // dense and dark, hangs low to the south (p13, p14, p15)
const ROUND = { r: 0.09, fork: 2, leaf: 'broad', size: 0.6, density: 19, twigs: 7, tone: 1.8, bark: '#8a7965', crown: [[0, 5.2, 0, 1.8, 1.9], [0.7, 3.9, -0.5, 1.5, 1.5], [-0.7, 3.8, 0.5, 1.5, 1.5]] }; // small light green ball on a thin trunk (p13 to p16)
const TALL = { r: 0.26, fork: 7.5, leaf: 'broad', size: 1, density: 5, twigs: 8, tone: 0.85, bark: '#8a7965', crown: [[0, 12, 0, 2.7, 2.5], [1.2, 10.4, -0.6, 2.2, 1.9], [-1.2, 10.3, 0.6, 2.2, 1.9]] }; // stands high over the roof of the bungalow (p14, p15, p16)
const shapes = [{ shape: BIG }, null, null, { palm: 'coconut', H: 9.6, lean: [-0.7, 1.7] }, null, { shape: ROUND, s2: 0.95 }, null, { shape: ROUND }, { shape: TALL }];

export function withStreet(p) {
  Object.assign(p.roads[0], { flatL: 12, flatR: 12, blend: 30 }); Object.assign(p.roads[0].foot.r, { from: 14, to: 146 }); /* round both corners build.js lays the walk */ p.trees.forEach((t, i) => shapes[i] && Object.assign(t, shapes[i])); for (const w of p.walls) if (w.map.material === 'steel') Object.assign(w, { mat: 'sheet', color: '#a4c2d6' }); else if (w.map.material === 'concrete') w.color = '#8f897c'; else if (w.map.material === 'plaster') w.color = '#a39a88';
  return Object.assign(p, { marks, standing, gates, areas: [...p.areas, ...areas] });
}
