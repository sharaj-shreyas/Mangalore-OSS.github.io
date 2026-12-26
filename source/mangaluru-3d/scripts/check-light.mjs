// Does every parked vehicle stand on the ground, and not in it? On 26 Dec 2026 bikes stood in concrete for two reasons, and this finds both:
//   the simple versions (src/places/light/) are drawings of a place made on some day; when the place is corrected later the old one still shows from far off and while the page loads (Manasa Towers).   Then: node scripts/bake-light.mjs streets
//   a floor was built where vehicles are parked, and they stayed at the height of the road (taxi shelter at PVS).                                                                                     Then: node scripts/settle-parked.mjs
// Run: node scripts/check-light.mjs [folder with other simple versions]
import { parking } from '../src/traffic.js'; import { EDGE } from '../src/site.js'; import { LAMPS_ALL as LAMPS } from '../src/places/index.js'; import { groundHeight } from '../src/terrain.js'; import { faces, feet, LIGHT } from './light-read.mjs';
const cars = parking(EDGE, LAMPS), F = faces(cars.map((c) => [c.e, c.n]), 3, process.argv[2] || LIGHT), by = new Map(); let bad = 0;
for (const c of cars) { const y = c.y ?? groundHeight(c.e, c.n), hit = F.over(c.e, c.n).filter(([h]) => h - y > 0.2 && h - y < 1.25)[0]; if (!hit) continue; bad++; if (!by.has(hit[1])) by.set(hit[1], []); by.get(hit[1]).push(`${c.kind} ${c.e.toFixed(1)}/${c.n.toFixed(1)} (${(hit[0] - y).toFixed(2)} m)`); }
console.log(`${F.files} simple versions, ${F.all} faces, ${cars.length} parked vehicles: ${bad} stand in a floor`); for (const [f, L] of by) console.log(`  ${f}: ${L.length}   ${L.slice(0, 5).join('  ')}${L.length > 5 ? ' ...' : ''}`);
process.exit(bad ? 1 : 0);
