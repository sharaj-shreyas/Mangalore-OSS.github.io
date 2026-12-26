// KRR Road from Court Road's junction to PVS Circle, the circle, and the first 90 m of MG Road and of KS Rao Road.
// Street View (May 2025), looked at 22 Dec 2026; links and newer photos: src/data/sources.js, `pvs`.
// Points were crossed from two or more of 13 camera positions whose places were first fitted to each other (all sight lines agree to about 0.3 degrees).
// Heights: Street View puts the circle about 4 m below the scene's zero and the road at e -142 already 2 m below it. The first junction's own ground
// falls to -2 at e -150 as well (krrFall in src/site.js), so the road here starts at -2 and falls evenly to -3.4 at e -250; from there west the heights are the measured ones.
// KS Rao Road ends here at e -400: centre of the divider n -30.8, running to compass 234, 8 m clear on each side, height -2.3.
const M = { line: 'measured', width: 'measured', height: 'measured' };
const K = { surface: 'concrete', slab: true, grey: 0.4, verge: 0.25, foot: {}, flatL: 30, flatR: 30, blend: 26, basis: M };
const J = (...pts) => ({ k: 'joint', pts }), C = (...pts) => ({ k: 'crack', pts }), silt = (w, ...pts) => ({ k: 'silt', pts, w }), earth = (w, ...pts) => ({ k: 'silt', pts, w, c: '150,112,82' }), stain = (w, ...pts) => ({ k: 'stain', pts, w }), cover = (e, n, w = 0.36, c = 'rgba(92,86,78,.95)') => ({ k: 'cover', pts: [[e, n]], w, c });
/** Zebra bars: middle of the first and of the last bar, how many, direction and length of a bar, how worn. */
const zebra = (a, b, n, dir, l, w = 0.5, keep = 0.9) => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0, e = a[0] + (b[0] - a[0]) * t, m = a[1] + (b[1] - a[1]) * t, q = dir * Math.PI / 180, u = [Math.sin(q) * l / 2, Math.cos(q) * l / 2]; return { k: 'paint', pts: [[e - u[0], m - u[1]], [e + u[0], m + u[1]]], w, a: keep - (i * 37 % 10) * 0.03, c: 'rgba(222,220,211,.72)' }; });
/** Bands of saw cuts across the road that show as a rough strip. */
const grooves = (e, n0, n1, w = 1.6) => Array.from({ length: 7 }, (_, i) => ({ k: 'joint', pts: [[e + i * w / 6, n0], [e + i * w / 6 - 0.1, n1]], w: 0.035 }));
/** Pavements that are laid stone by stone in the drawing, beside or over the strip a road calls its footpath: a = kerb line, b = back line, h = metres above the bare ground, rim = metres its kerb stands outside a (the pavement lies to the left of a). One list for the drawing and for the ground that feet and wheels rest on (src/terrain.js). */
export const PAVED = {
  south: { a: [[-300, 3.1], [-306, 3], [-312, 2.6], [-318, 2.3], [-321, 2.3], [-324, 2], [-327.5, 0.9], [-333, -0.7], [-336.6, -2.4], [-338.3, -3.6], [-339.4, -5.6], [-339.8, -7.2]], b: [[-299.4, 0.2], [-310, 0.4], [-311.6, 1.95], [-323, 0.55], [-331, -0.2], [-335.4, -1.1], [-335.9, -5], [-336.3, -8]], h: 0.15, rim: 0.1 }, // mouth of KS Rao Road, south side
  krr: { a: [[-280, 2.9], [-272, 2.5], [-260, 1.8], [-256, 1.6], [-252, 0.9], [-244, 1.9], [-235, 1.3], [-229, 1.7]], b: [[-280, 0.95], [-271.5, 0.95], [-258.6, 0.4], [-240.7, 0.25], [-229, -0.6]], h: 0.17 }, // KRR Road, south side
  north: { a: [[-257.6, 20.7], [-250, 20.6], [-242, 20.8], [-236, 21.2]], b: [[-257.6, 22.9], [-250, 22.7], [-242, 22.6], [-236, 22.4]], h: 0.13 }, // KRR Road, north side
};
export default {
  paves: Object.values(PAVED),
  id: 'pvs', label: 'PVS Circle', source: 'pvs',
  roads: [
    { id: 'pvs-krr-1', name: 'KRR Road', pts: [[-190, 5.6, -2.56], [-175, 3.6, -2.35], [-162, 1.7, -2.17], [-150, 0.5, -2]], left: 6.6, right: 7.6, ...K },
    { id: 'pvs-krr-2', name: 'KRR Road', pts: [[-232, 10.5, -3.15], [-210, 7.9, -2.84], [-190, 5.6, -2.56]], left: 7.6, right: 8.4, ...K },
    { id: 'pvs-krr-3', name: 'KRR Road', pts: [[-268, 12.2, -3.7], [-250, 11.4, -3.4], [-232, 10.5, -3.15]], left: 9.2, right: 9.2, ...K },
    { id: 'pvs-krr-4', name: 'KRR Road', pts: [[-314, 12.9, -4], [-306.6, 13.4, -4], [-290, 12.6, -3.9], [-268, 12.2, -3.7]], left: 9.2, right: 9.8, ...K },
    { id: 'pvs-ksr', name: 'KS Rao Road', pts: [[-341, 4.6, -3.85], [-357.5, -6.1, -3.6], [-367, -12, -3.5], [-384.8, -23.1, -3.2], [-400, -30.8, -2.3]], left: 8, right: 8, median: { w: 0.5, h: 0.42, paint: 'blackyellow', from: 32.5 }, ...K },
    { id: 'pvs-mg', name: 'MG Road', pts: [[-322.6, 14, -4.05], [-324.6, 27, -4.7], [-327.3, 41, -5.7], [-329.6, 61, -6.6], [-330.8, 78.6, -7.2], [-333.3, 88.4, -7.45], [-337.6, 108, -7.9]], left: 11, right: 10.8, median: { w: 0.55, h: 0.4, paint: 'blackyellow', from: 11.5 }, ...K },
  ],
  areas: [
    // the true outline of the concrete: the widening by the bus shelters, and the circle, one open sheet with no island in its middle
    { p: [[-152, 7], [-168, 9.8], [-180, 10.1], [-183, 12.9], [-192, 14], [-197, 15.8], [-210, 14.4], [-227, 18.6], [-234, 20], [-243, 21.5], [-266, 21.8], [-276, 20.5], [-286, 22.5], [-305, 23.1], [-305, 3], [-286, 2.4], [-272, 2.4], [-252, 1], [-235, 1.3], [-214, 1.3], [-200, -0.8], [-182, -2.7], [-170, -3.5], [-152, -6.6]], surface: 'concrete' },
    { p: [[-304, 22.6], [-308.8, 25], [-312.6, 32], [-316.5, 44.5], [-339.3, 38.8], [-341.4, 24], [-345.6, 15.5], [-353, 12.4], [-358, 8.4], [-364, 3], [-373.8, -5.6], [-381, -28.6], [-370.9, -20.6], [-353.3, -14.7], [-339.8, -7.2], [-338.3, -3.6], [-333, -0.7], [-327.5, 0.9], [-321, 2.3], [-304, 3]], surface: 'concrete' },
    { p: [[-336, -4], [-353, -14], [-352, -30], [-335.2, -30]], surface: 'concrete' }, // forecourt west of the PVS building
    { p: [[-385, -11.6], [-377.7, -7.4], [-365.5, 3.6], [-378, -2], [-398, -9.4], [-402, -23]], surface: 'concrete' }, // rough concrete with earth on it, full of parked two-wheelers
  ],
  lamps: [
    { e: -180.8, n: 14.9, H: 7.2, arm: 175, basis: 'measured' }, { e: -210.7, n: 1.5, H: 7.4, arm: 5, basis: 'measured' }, { e: -208.3, n: 20.9, H: 6.2, arm: 185, basis: 'measured' }, { e: -336.7, n: -2.2, H: 7.6, arm: 330, basis: 'measured' },
    { e: -300.4, n: 13, H: 9.6, arm: 270, drawn: true, basis: 'measured' }, // mast with three floodlights: drawn in pvs.build.js
    { e: -365.9, n: -10.2, H: 9.5, arm: 324, double: true, basis: 'measured' }, { e: -386, n: -22.8, H: 9.8, arm: 324, double: true, basis: 'measured' },
    { e: -326.2, n: 30.6, H: 7.8, arm: 85, double: true, basis: 'measured' }, { e: -328, n: 46.8, H: 8.4, arm: 85, double: true, basis: 'measured' }, { e: -330.1, n: 68, H: 8.4, arm: 87, double: true, basis: 'measured' }, { e: -334.5, n: 93, H: 8.4, arm: 78, double: true, basis: 'seen' },
    { e: -305.9, n: 1.7, H: 8.6, arm: 0, basis: 'measured' },
    // north footpath: in front of the big hoarding (Street View May 2025, heading 62; lit at 2:34 of the night drive of Oct 2026) and past the blue arch (heading 11 of the view opposite the hostel; lit at 2:40)
    { e: -289.2, n: 24.1, H: 6.1, arm: 175, basis: 'measured' }, { e: -261.6, n: 24, H: 6.5, arm: 185, basis: 'measured' },
  ],
  marks: [
    // slab joints that do not follow the road, and long cracks
    J([-263, 8.7], [-265.8, 8.6], [-272.1, 8.8]), C([-254.5, 8.2], [-258, 8.4], [-262, 8.8]), C([-252, 15.3], [-255, 15.6], [-258.6, 15.6]), J([-258, 14.9], [-258.2, 11], [-258.3, 7.8]), C([-264.9, 15.4], [-263.6, 15.4]), C([-175, 0.3], [-174.9, 1.1], [-174.7, 1.9]), J([-311.9, 9.5], [-314.4, 9.5], [-318.4, 9], [-326, 7.4]), J([-313.8, 6.8], [-314.1, 9.5], [-314, 12.4]), J([-326, 7.4], [-333, 9], [-342, 12]), C([-318.4, 9], [-319.4, 4], [-319, 2.6]), J([-329, 67.6], [-334.8, 67.2], [-339.6, 67]), J([-329.4, 70.6], [-335.1, 70.3], [-338.1, 69.9]), J([-346, -0.6], [-352.4, 6.4], [-358, 8]), C([-352, 3], [-355.4, 1.2], [-359, -2.4], [-364, -4.6]), C([-372, -9], [-377, -12.6], [-384, -16.2]),
    ...grooves(-181, 0.4, 6.2), ...grooves(-211, 2.4, 14), ...grooves(-241.3, 2, 13.4), ...grooves(-271.7, 14.2, 21),
    { k: 'patch', pts: [[-239.2, 6.2], [-240, 6], [-240.7, 6.9], [-239.4, 7.2]], c: 'rgba(74,72,70,.5)' }, { k: 'patch', pts: [[-210.7, 4.8], [-210.4, 6.3], [-208.8, 6.9], [-208.7, 5.5]], c: 'rgba(78,76,73,.5)' }, { k: 'patch', pts: [[-241.8, 6], [-240.8, 6], [-240.8, 7.5], [-241.8, 7.5]], c: 'rgba(120,112,100,.6)' },
    cover(-333.5, 67.6), cover(-330, 6.4, 0.47, 'rgba(180,167,146,.95)'), cover(-330, 6.4, 0.38, 'rgba(150,138,121,.95)'), stain(0.5, [-346.6, 3.2], [-346.9, 3.1]), stain(0.7, [-213, 8.2], [-214.6, 8]), stain(1, [-216, 18], [-219, 18.6]),
    // earth: the unpaved north side, the foot of the divider, the mouths of lanes
    earth(1.2, [-153, 9.4], [-167, 10.6], [-180, 11.2]), earth(1.4, [-153, 11.6], [-167, 12.6], [-181, 14.2]), earth(1.4, [-176, 15], [-191, 17]), earth(0.9, [-183, 13.6], [-191, 14.8], [-199, 17]), earth(1.4, [-196, 18.4], [-205, 18], [-214, 18.2]), earth(0.8, [-202, 16], [-210, 15.4], [-219, 17.6], [-229, 19.6]), earth(1.2, [-244, 22.6], [-256, 23.2], [-268, 23]), earth(1.4, [-268, 23.4], [-280, 23.4], [-292, 25.4], [-304, 24.6]), earth(1.3, [-274, 25.2], [-292, 28], [-305, 27]), earth(0.7, [-268, 11.4], [-279, 11.6], [-290, 11.8], [-303, 12.3]), earth(0.5, [-268, 13.4], [-290, 13.6], [-304, 14.2]), earth(0.6, [-326.8, 32], [-329, 52], [-331.4, 80]), silt(0.7, [-331, 32], [-330.4, 52], [-331.8, 78]), earth(0.9, [-317, 22], [-313, 21.4]), earth(0.7, [-337.6, 15], [-334, 20.4]),
    earth(1, [-170, -5.2], [-180, -4.6], [-192, -4.8]), earth(1.2, [-172, -7.6], [-184, -6.4]), earth(0.8, [-216, 0], [-230, 0.4]), silt(0.5, [-214, 1.8], [-236, 1.8], [-252, 1.2], [-272, 2.8], [-286, 2.8]), silt(0.45, [-306, 3.6], [-318, 3.2], [-327, 1.6], [-333, 0], [-338, -3.2]), earth(0.9, [-345, -10], [-352, -13.4], [-356, -16.6]), silt(0.7, [-356, -17], [-371, -21], [-386, -31]), silt(0.7, [-358, 9], [-364, 4], [-374, -5], [-386, -11.6]), earth(0.9, [-341.4, 18], [-340.4, 32], [-340, 60]), silt(0.7, [-316, 44], [-320, 76], [-321, 100]), earth(1.2, [-306, 25.6], [-310, 27.6], [-314, 38]), silt(0.6, [-360, -8.6], [-374, -17], [-392, -27.6]),
    earth(1.6, [-368, 0], [-378, -5.4], [-388, -9.4], [-397, -14]), earth(1, [-376, -7.4], [-386, -11.4], [-396, -17]), stain(0.8, [-372, -3.4], [-374, -4.4]), C([-370, -2], [-377, -6], [-386, -9.8]), J([-380.6, -4], [-382.8, -9.6]), J([-388, -6.8], [-390.4, -12.8]),
    // zebra crossings, worn in the wheel tracks
    ...zebra([-309, 3.9], [-309.3, 11.6], 8, 90, 2.4, 0.5, 0.86), ...zebra([-310.2, 15.4], [-310.4, 20.8], 6, 90, 2.3, 0.5, 0.8), ...zebra([-344.3, 8.5], [-337.4, -1.4], 11, 54, 2.7, 0.52, 0.92), ...zebra([-338.4, 22.2], [-327.6, 22.8], 11, 354, 2.4, 0.5, 0.82), ...zebra([-324.9, 23], [-319.4, 23.9], 6, 354, 2.4, 0.5, 0.78),
    { k: 'paint', pts: [[-346.6, 1.2], [-349.8, -1]], w: 0.16, a: 0.45 }, { k: 'paint', pts: [[-342, 12], [-346, 9.6]], w: 0.14, a: 0.3 }, { k: 'paint', pts: [[-256, 7], [-268, 7.4]], w: 0.1, a: 0.12 },
  ],
  // Mapped outlines replaced by the ones below: centres in the map's own coordinates.
  replaces: [[-319, -14], [-272.7, -18.5], [-209, -26], [-221, 28], [-151, 19], [-353.6, 29.5], [-393, -1], [-374, 87], [-365, -28], [-372, -58], [-177, 48]],
  buildings: [
    { id: 'pvstower', name: 'PVS building (P.V.S. Sadan)', p: [[-311.6, 2.2], [-335.3, -0.4], [-335.1, -30], [-310.6, -27]], custom: true, fl: 10, gh: 4.3, fh: 3.2, basis: 'measured' },
    { id: 'royalch', name: 'Royal Chambers', p: [[-291.8, -5.4], [-299.2, -0.2], [-310, -1.2], [-309.8, -22], [-292.6, -22]], custom: true, fl: 4, gh: 4.4, fh: 2.8, basis: 'measured' },
    { id: 'ambedkar', name: 'Dr B.R. Ambedkar students\' hostel', p: [[-231.9, -4.4], [-279.2, -6.2], [-279.6, -24.5], [-232.4, -22.6]], custom: true, fl: 5, gh: 3.4, fh: 3.4, basis: 'measured' },
    { id: 'motulrow', name: 'Low row of travel offices and shops', p: [[-187, -10.6], [-215.6, -5.3], [-213.4, 6.5 - 24], [-185, -23]], custom: true, fl: 1, gh: 5, fh: 2.6, basis: 'measured' },
    { id: 'ganesht', name: 'Ganesh Travels building', p: [[-152.6, -17.8], [-177.5, -11.8], [-175.4, -2.6 - 20], [-150.4, -28]], custom: true, fl: 2, gh: 5.4, fh: 2.6, basis: 'measured' },
    { id: 'citiplaza', name: 'Citi Plaza', p: [[-160.3, 19], [-152.4, 15.4], [-146, 30], [-154, 37]], custom: true, fl: 4, gh: 4, fh: 3.6, basis: 'measured' },
    { id: 'centenary', name: 'PVS Birth Centenary Building', p: [[-238.8, 25.5], [-202, 21.7], [-200.4, 38.6], [-236, 45]], custom: true, fl: 6, gh: 4.4, fh: 3, basis: 'measured' },
    { id: 'mahal', name: 'Puthu Vaikunta Mahal', p: [[-257.2, 24.2], [-236.4, 23.6], [-236, 38], [-256.8, 39]], custom: true, fl: 2, gh: 3.2, fh: 3.2, basis: 'measured' },
    { id: 'tiledhall', name: 'Tiled hall behind the wall', p: [[-287, 33], [-272, 31.4], [-270, 47], [-285, 48.6]], custom: true, fl: 1, gh: 4.4, fh: 3, basis: 'seen' },
    { id: 'tasva', name: 'Corner block with the patterned shop front', p: [[-341.1, 19.8], [-338.8, 43.4], [-357, 45], [-360, 21.4]], custom: true, fl: 5, gh: 4.8, fh: 3, basis: 'measured' },
    { id: 'srirama', name: 'Hotel Sri Rama', p: [[-341.9, 48.4], [-341.6, 58.2], [-356, 59], [-356.4, 49]], custom: true, fl: 2, gh: 4.8, fh: 3.4, basis: 'measured' },
    { id: 'manasa', name: 'Manasa Towers', p: [[-355.6, 71.3], [-357.6, 110.1], [-384.4, 107.6], [-382.4, 70.6]], custom: true, fl: 9, gh: 4.6, fh: 3.4, basis: 'measured' },
    { id: 'swglass', name: 'Glass building with the supermarket', p: [[-361.6, 7.8], [-375.2, -1], [-383.2, 12], [-369.6, 20.8]], custom: true, fl: 5, gh: 4.8, fh: 3.2, basis: 'measured' },
    { id: 'abhimancom', name: 'Abhiman Commercial', p: [[-379.2, -2.9], [-393, -7.8], [-397.4, 6], [-383, 11]], custom: true, fl: 5, gh: 5, fh: 3.2, basis: 'measured' },
    { id: 'ayodhya', name: 'Hotel Ayodhya', p: [[-396.1, -11.8], [-411, -20.6], [-418, -8.6], [-403, 0.4]], custom: true, fl: 5, gh: 4, fh: 3, basis: 'measured' },
    { id: 'bluestairs', name: 'Narrow house with the blue stairs', p: [[-415.7, -21.5], [-421.1, -25.5], [-426.8, -17.8], [-421.4, -13.8]], custom: true, fl: 4, gh: 3.9, fh: 3, basis: 'measured' },
    { id: 'foodcourt', name: 'Low eating place beside it', p: [[-417.9, -27.6], [-421.6, -31.3], [-427.6, -25.4], [-423.9, -21.7]], custom: true, fl: 1, gh: 4, fh: 2, basis: 'measured' },
    { id: 'theohall', name: 'Theosophical Society hall', p: [[-314, 77.6], [-314.2, 69.9], [-296, 69.4], [-296, 77.2]], custom: true, fl: 1, gh: 3.8, fh: 2, basis: 'measured' },
    { id: 'cornershack', name: 'Fence, firework stall and shed at the corner of MG Road', p: [[-311, 45], [-307.6, 33], [-298, 36], [-301, 47.6]], custom: true, fl: 1, gh: 3, fh: 2, basis: 'measured' },
    { id: 'taxishelter', name: 'Taxi shelter and hoardings', p: [[-355.5, -19.8], [-366.5, -26.1], [-363.8, -31], [-352.8, -24.6]], custom: true, fl: 1, gh: 3, fh: 2, basis: 'measured' },
    { id: 'sweetyard', name: 'Old sweet shop with its paved yard, and the open plot beside it', p: [[-388.3, -42.8], [-396.4, -48.8], [-391, -56], [-382.9, -50]], custom: true, fl: 1, gh: 4.8, fh: 3, basis: 'measured' },
    // behind the front row, seen only between and above it
    { id: 'pvback1', name: 'House behind the lane', p: [[-201, 45], [-186, 43], [-184, 55], [-199, 57]], fl: 2, gh: 3.2, fh: 3, style: 'verandah', bay: 3, wall: '#d9cdb2', trim: '#8a5a3c', frame: '#5d3a24', roof: 'tile', old: 0.8, shops: 0, basis: 'seen' },
    { id: 'pvback2', name: 'House behind the bus shelter', p: [[-180.5, 34], [-167.4, 32], [-165.6, 45], [-178.6, 47]], fl: 1, gh: 3.4, fh: 3, style: 'verandah', bay: 3, wall: '#c9b89a', trim: '#8a5a3c', frame: '#5d3a24', roof: 'tile', old: 0.9, shops: 0, basis: 'seen' },
    { id: 'pvback3', name: 'Yellow house behind the PVS building', p: [[-331, -40], [-344, -44], [-341, -56], [-328, -52]], fl: 2, gh: 3.4, fh: 3.1, style: 'balcony', bay: 3.4, wall: '#d3ab5e', trim: '#8f5b3a', roof: 'tile', old: 0.7, shops: 0, basis: 'seen' },
    { id: 'pvback4', name: 'White house with a balustrade behind the travel offices', p: [[-178.4, -25], [-186, -23.8], [-184.4, -35], [-176.8, -36]], fl: 2, gh: 3.4, fh: 3.1, style: 'balcony', bay: 3, wall: '#e6e2d8', trim: '#c9c3b4', roof: 'sheet', old: 0.6, shops: 0, basis: 'seen' },
  ],
  poles: [[-173.6, -4.2], [-201.5, -3.1], [-223, -1.2], [-218.7, 0.2]],
  trees: [
    { e: -176, n: -8, kind: 'palm', s: 1.25 }, { e: -178.3, n: 26.7, kind: 'palm', s: 1 }, { e: -169.2, n: 20.8, kind: 'palm', s: 1.2 }, { e: -192.4, n: 20.4, kind: 'banyan', s: 1.15 }, { e: -213.4, n: 18.1, kind: 'tall', s: 1.08 }, { e: -222.3, n: 19.4, kind: 'tall', s: 1 }, { e: -274.3, n: 20.9, kind: 'banyan', s: 1.15 }, { e: -281, n: 28.4, kind: 'broad', s: 1 }, { e: -262.6, n: 33.4, kind: 'fine', s: 0.8 }, { e: -297.6, n: 31.4, kind: 'broad', s: 1.05 }, { e: -303, n: 40, kind: 'banyan', s: 1.2 }, { e: -289, n: 44, kind: 'rain', s: 1.1 },
    { e: -354.6, n: 11.4, kind: 'broad', s: 0.95 }, { e: -350.3, n: -17, kind: 'broad', s: 1 }, { e: -346, n: -31, kind: 'broad', s: 1.7 }, { e: -352, n: -38.5, kind: 'broad', s: 1.5 }, { e: -362.6, n: -42, kind: 'broad', s: 1.6 }, { e: -370.6, n: -44.6, kind: 'fine', s: 0.7 }, { e: -377, n: -58, kind: 'broad', s: 1 }, { e: -372.6, n: -57, kind: 'palm', s: 1.25 }, { e: -384.6, n: -58.6, kind: 'palm', s: 1.45 }, { e: -388.4, n: -60.4, kind: 'palm', s: 1.35 }, { e: -386, n: -48.6, kind: 'palm', s: 0.8 }, { e: -174.4, n: -17.4, kind: 'broad', s: 0.9 }, { e: -189, n: -32, kind: 'rain', s: 1.1 }, { e: -201, n: -35, kind: 'banyan', s: 1.15 }, { e: -214, n: -33, kind: 'broad', s: 1.2 }, { e: -226, n: -30, kind: 'rain', s: 1.1 }, { e: -245, n: -37, kind: 'banyan', s: 1.2 }, { e: -262, n: -38, kind: 'rain', s: 1.1 }, { e: -289, n: -33, kind: 'broad', s: 1 },
    { e: -304, n: 50, kind: 'broad', s: 1 }, { e: -299, n: 57, kind: 'palm', s: 1.25 }, { e: -302, n: 66, kind: 'palm', s: 1.1 }, { e: -291, n: 70.5, kind: 'palm', s: 1.3 }, { e: -287.5, n: 73.6, kind: 'palm', s: 1.35 }, { e: -292.6, n: 66.8, kind: 'palm', s: 1.15 }, { e: -292, n: 60, kind: 'banyan', s: 1 }, { e: -300, n: 94, kind: 'broad', s: 1.1 }, { e: -304.5, n: 101, kind: 'palm', s: 1.15 }, { e: -289, n: 82, kind: 'broad', s: 0.95 }, { e: -294, n: 100, kind: 'palm', s: 1.2 }, { e: -285, n: 74, kind: 'palm', s: 1.1 },
    { e: -322, n: 58, kind: 'broad', s: 0.7 }, { e: -310, n: 64.4, kind: 'palm', s: 0.85 }, { e: -303.6, n: 55.6, kind: 'palm', s: 1.3 }, { e: -297.6, n: 87.5, kind: 'broad', s: 0.75 }, { e: -198, n: 40, kind: 'palm', s: 1 }, { e: -243, n: 48, kind: 'palm', s: 1.1 }, { e: -261, n: 47, kind: 'broad', s: 1.1 }, { e: -160.6, n: 45, kind: 'broad', s: 0.9 },
    // the grove behind the sweet shop and the open plot on KS Rao Road: dark, down to the ground, palms above it
    { e: -383, n: -57, kind: 'broad', s: 1.15 }, { e: -389.6, n: -63.6, kind: 'banyan', s: 1.15 }, { e: -399.6, n: -67.4, kind: 'broad', s: 1.3 }, { e: -407.6, n: -66.4, kind: 'banyan', s: 1.2 }, { e: -413.4, n: -71, kind: 'banyan', s: 1.25 }, { e: -385.4, n: -53, kind: 'palm', s: 1.3 }, { e: -392.6, n: -59.6, kind: 'palm', s: 1.35 }, { e: -397, n: -64, kind: 'palm', s: 1.15 },
  ],
  walls: [
    { pts: [[-262.4, 28.6], [-265.4, 29.6]], h: 1.9, mat: 'plaster', color: '#e3dfd4' }, { pts: [[-271.6, 25.9], [-280, 27.2], [-290.6, 29.4]], h: 1.9, mat: 'plaster', color: '#b7ab98', cap: '#8d8475' },
  ],
  rails: [{ pts: [[-309.4, 25.9], [-305.3, 24.7], [-300, 24.2]], h: 1.05, color: '#a8adae' }],
  standing: [
    // KRR Road, south side, east to west
    ['hatch', -160.4, -8.4, 262, { color: '#e9e9e6' }], ['truck', -168.6, -8.8, 257, { color: '#a92a28' }], ['truck', -178, -7.4, 188, { color: '#d9a02e' }], ['auto', -183.4, -4.6, 278], ['scooter', -191.2, -7.6, 175], ['bike', -193.8, -7, 190], ['scooter', -195, -7.2, 172], ['bike', -197.6, -5.9, 200], ['scooter', -198.8, -6.1, 168], ['sedan', -206, -2.6, 96, { color: '#ecebe8' }], ['hatch', -212.8, -2.8, 118, { color: '#e6e6e4' }], ['eauto', -217, -2, 84],
    ['bike', -285, -1.2, 190], ['scooter', -286.6, -1.6, 172],
    // north side
    ['truck', -176.4, 15.2, 96, { color: '#2f5fa8' }], ['bike', -176.2, 11.6, 60], ['scooter', -173.8, 9.6, 110], ['scooter', -146.2, 8.4, 60], ['bike', -147.4, 9.8, 72], ['mpv', -156.2, 13.2, 78, { color: '#ecebe6' }], ['bike', -204.4, 18.6, 20], ['bike', -205.6, 18.4, 8], ['scooter', -206.8, 18.6, 350], ['bike', -214.6, 19.6, 12], ['scooter', -215.8, 19.8, 355], ['bike', -217, 19.7, 18], ['bike', -218.3, 20, 2], ['scooter', -225, 21.4, 8], ['bike', -226.4, 21.5, 352], ['bike', -227.8, 21.8, 14], ['scooter', -231, 22, 5], ['bike', -232.4, 22.2, 340], ['hatch', -243.2, 19.8, 268, { color: '#b9bcbe' }],
    // two yellow long-distance coaches stand along the mahal and the travel offices by day and by night (videos of 2025-11 and 2026-10)
    ['busNight', -262, 19.9, 268], ['busNight', -222.6, 17.8, 262],
    // autos wait along the wall, nose to tail but never quite in line
    ['auto', -278.6, 22.4, 262], ['auto', -281.9, 22, 270], ['auto', -285, 22.9, 256], ['eauto', -288.3, 22.8, 272], ['auto', -291.6, 23.6, 259], ['auto', -296.5, 21.6, 281], ['auto', -299.8, 20.4, 268], ['auto', -303.4, 21, 289], ['auto', -294.2, 24.2, 266],
    // a long row of two-wheelers in front of Manasa Towers, a second one behind it
    // (Street View, May 2025: two rows south of the porch, a gap before it, slanted rows north of it as far as the lane; measured on 25 Dec 2026)
    ...Array.from({ length: 13 }, (_, i) => [i % 3 ? 'scooter' : 'bike', -345.6 - i * 0.07 + (i % 4) * 0.12, 73.2 + i * 0.8, 80 + (i * 47 % 19)]), ...Array.from({ length: 16 }, (_, i) => [i % 4 === 1 ? 'scooter' : 'bike', -349.6 - (i % 5) * 0.13, 72.8 + i * 0.84, 76 + (i * 31 % 23)]), ...[0, 1, 2, 4, 5, 7, 8, 10].map((i) => [i % 2 ? 'bike' : 'scooter', -353.1 - (i % 3) * 0.12, 73.4 + i * 0.95, 262 + (i * 37 % 17)]),
    ['bike', -346.2, 84.6, 88], ['bike', -346.6, 85.7, 80], ...Array.from({ length: 12 }, (_, i) => [i % 3 === 1 ? 'scooter' : 'bike', -349.8 - i * 0.12 + (i % 3) * 0.15, 96.4 + i * 0.78, 58 + (i * 41 % 21)]), ...Array.from({ length: 9 }, (_, i) => [i % 2 ? 'scooter' : 'bike', -353.6 - i * 0.05, 97 + i * 0.95, 66 + (i * 29 % 18)]),
    // forecourt of the PVS building
    ['scooter', -337.3, -5.2, 264], ['bike', -337.6, -6.3, 272], ['bike', -337.4, -7.4, 258], ['scooter', -337.6, -8.5, 268], ['bike', -338.6, -12.6, 281], ['scooter', -338.2, -13.8, 262], ['bike', -338.7, -15, 274], ['scooter', -338.4, -16.1, 255], ['bike', -339, -18.6, 290], ['scooter', -339.4, -19.9, 268], ['auto', -346.4, -15.4, 325], ['auto', -349, -18.4, 318],
    // taxis under the shelter
    ['sedan', -356.45, -22.17, 330, { color: '#efeeea' }], ['sedan', -358.8, -23.51, 331, { color: '#e8e8e4' }], ['sedan', -361.14, -24.85, 329, { color: '#f1f0ec' }], // nose to the road, side by side (May 2025)
    // the sweet shop's yard: a white van by the steps, a white car across the paving
    ['mpv', -391.6, -42.4, 48, { color: '#eceae6' }], ['suv', -400.6, -48.6, 160, { color: '#efefec' }],
    // two-wheelers in front of the glass buildings
    ['scooter', -379.4, -6.2, 160], ['bike', -380.7, -6.6, 152], ['bike', -382, -7.4, 158], ['scooter', -383.4, -7.7, 149], ['bike', -384.7, -8.5, 156], ['scooter', -386.1, -8.8, 162], ['bike', -387.6, -9.7, 150], ...Array.from({ length: 9 }, (_, i) => [i % 2 ? 'scooter' : 'bike', -381.4 - i * 0.92, -9.3 - i * 0.36, 332 + (i * 41 % 17)]), ['hatch', -367.6, 1.6, 236, { color: '#8a1f22' }],
    // before the old wall: white and silver cars, three two-wheelers by the stall
    ['hatch', -370.2, -22.6, 252, { color: '#eceeee' }], ['hatch', -375, -25.2, 236, { color: '#e9ebea' }], ['sedan', -381.4, -28.8, 243, { color: '#b9bec0' }], ['bike', -385.6, -34.2, 318], ['scooter', -386.6, -34.9, 330], ['bike', -374.6, -29.6, 322], ['scooter', -375.6, -30.2, 310],
    // before the hotel: a rickshaw, a dark car and a white one along the kerb (Street View of May 2025)
    ['auto', -402.4, -19.8, 243], ['suv', -399.4, -18, 236, { color: '#3b3f3d' }], ['suv', -395, -15.9, 62, { color: '#eef0f0' }], ['bike', -412.6, -24.8, 30],
    // MG Road
    ['bike', -341, 33, 268], ['scooter', -341, 34.3, 275], ['sedan', -341.4, 64, 178, { color: '#d9dadb' }], ['hatch', -346.3, 69.4, 92, { color: '#e9e9e6' }], ['auto', -343.4, 98, 176], ['auto', -343.9, 102.4, 182],
  ],
  views: {
    pvs: { label: 'PVS Circle', e: -311.9, n: 18, heading: 226 }, pvsksr: { label: 'PVS Circle, from KS Rao Road', e: -382.1, n: -13.6, heading: 50 }, pvshostel: { label: 'Ambedkar hostel on KRR Road', e: -234.5, n: 10.9, heading: 208 }, pvskrr: { label: 'KRR Road towards PVS Circle', e: -203.1, n: 8.9, heading: 282 },
  },
};
