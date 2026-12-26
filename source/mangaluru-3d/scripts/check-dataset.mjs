// Checks the open dataset: node scripts/check-dataset.mjs [--dir path]      exit 1 when something is wrong
// It needs only the dataset folder, not the app, so it can move to another repository together with it. The other two dataset scripts use its functions.
// What a field may hold is written in dataset/data_dictionary.csv, not here: a new field starts there.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const arg = (name) => { const i = process.argv.indexOf('--' + name); return i < 0 ? undefined : process.argv[i + 1]; };
export const home = () => arg('dir') || join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'mangaluru-3d');
export const isMain = (url) => process.argv[1] && pathToFileURL(process.argv[1]).href === url;
export const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v) => String(v).padStart(2, '0')).join('-'); };

// ---- places: longitude and latitude in the files, metres (x east, y north) for sums. The same numbers as ORIGIN and the scale in src/.
export const ORIGIN = { lat: 12.87586, lon: 74.8450592, mPerLon: 108530, mPerLat: 110620 };
export const toLL = ([e, n]) => [+(ORIGIN.lon + e / ORIGIN.mPerLon).toFixed(7), +(ORIGIN.lat + n / ORIGIN.mPerLat).toFixed(7)];
export const toEN = ([lon, lat]) => [(lon - ORIGIN.lon) * ORIGIN.mPerLon, (lat - ORIGIN.lat) * ORIGIN.mPerLat];
const BOX = [74.78, 12.8, 74.93, 13.04]; // Mangaluru, with room to grow: west, south, east, north
export const points = (g) => (g.type === 'Point' ? [g.coordinates] : g.type === 'Polygon' ? g.coordinates[0].slice(0, -1) : g.coordinates);
export const middle = (g) => { const P = points(g); return [0, 1].map((i) => P.reduce((s, v) => s + v[i], 0) / P.length); };
export const lineLength = (P) => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
export const ringArea = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; a += P[i][0] * q[1] - q[0] * P[i][1]; } return a / 2; };

// ---- CSV: commas, double quotes round a cell that needs them
export const parseCsv = (text) => {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"' && cell === '') quoted = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head = [], ...rest] = rows.filter((r) => r.length > 1 || r[0]); head[0] = head[0]?.replace(/^\uFEFF/, '');
  return { head, rows: rest.map((r) => Object.assign(Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])), r.length === head.length ? {} : { _cells: r.length })) };
};
const cellOut = (v) => { const t = v === undefined || v === null ? '' : String(v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
export const csvText = (head, rows) => [head, ...rows.map((r) => head.map((h) => r[h]))].map((r) => r.map(cellOut).join(',')).join('\n') + '\n';
export const HEADS = {
  'corrections.csv': ['date', 'id', 'layer', 'field', 'was', 'should_be', 'lon', 'lat', 'source_url', 'by', 'state', 'note'],
  'source_manifest.csv': ['id', 'type', 'title', 'author', 'url', 'date_of_image', 'date_looked', 'licence_note', 'may_publish_openly'],
  'data_dictionary.csv': ['layer', 'field', 'type', 'unit', 'required', 'allowed_values', 'meaning'],
  'id_ledger.csv': ['id', 'layer', 'kind', 'code_id', 'lon', 'lat'],
  'observations/traffic-counts.csv': ['date', 'time_start', 'time_end', 'place', 'road', 'direction', 'lon', 'lat', 'motorcycles', 'autorickshaws', 'cars', 'buses', 'goods_vehicles', 'cycles', 'pedestrians', 'other', 'how_counted', 'source', 'by', 'note'],
};

// ---- layer files: one feature per line, sorted by id
export const layerText = (name, L) => `{"type":"FeatureCollection","name":${JSON.stringify(name)},"features":[\n${[...L].sort((a, b) => (a.properties.id < b.properties.id ? -1 : 1)).map((f) => JSON.stringify(f)).join(',\n')}\n]}\n`;
export const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
export const save = (file, text) => { if (existsSync(file) && readFileSync(file, 'utf8') === text) return false; mkdirSync(dirname(file), { recursive: true }); writeFileSync(file + '.new', text); renameSync(file + '.new', file); return true; };

/** Reads the whole dataset. Parts that are missing come back empty, so that the first export can start from nothing. */
export function load(dir) {
  const text = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : ''), ds = { dir, layers: {}, raw: {}, faults: [] };
  const json = (f, empty) => { try { return JSON.parse(text(f) || empty); } catch (e) { ds.faults.push(`${f} cannot be read: ${e.message}`); return JSON.parse(empty); } };
  ds.index = json('dataset.json', '{"layers":[]}'); ds.overrides = json('overrides.json', '{"overrides":[]}').overrides || []; ds.summary = json('summary.json', 'null');
  for (const [k, f] of [['dict', 'data_dictionary.csv'], ['sources', 'source_manifest.csv'], ['corrections', 'corrections.csv'], ['counts', 'observations/traffic-counts.csv'], ['ledger', 'id_ledger.csv']]) { const c = parseCsv(text(f)); ds[k] = c.rows; ds[k + 'Head'] = c.head; }
  for (const l of ds.index.layers || []) { const f = l.file; ds.raw[l.name] = text(f); if (!ds.raw[l.name]) ds.faults.push(`${f} is named in dataset.json but is not there`); ds.layers[l.name] = json(f, '{"features":[]}').features || []; }
  return ds;
}
/** The fields of one layer from the dictionary: those of every layer ("*") first. */
export const fieldsOf = (ds, layer) => { const all = {}; for (const r of ds.dict) if (r.layer === '*' || r.layer === layer) all[r.field] = r; return all; };
/** Properties in the order of the dictionary, so that a line always looks the same. */
export const tidy = (ds, layer, p) => { const o = {}; for (const f of [...Object.keys(fieldsOf(ds, layer)), ...Object.keys(p)]) if (p[f] !== undefined && p[f] !== null && p[f] !== '') o[f] = p[f]; return o; };

const DATE = /^\d{4}(-\d\d(-\d\d)?)?$/;
/** Text from a CSV cell to the value a field holds. Throws when it does not fit. */
export const readValue = (rule, text) => {
  const t = String(text).trim(); if (t === '') return undefined; if (!rule) throw new Error('this layer has no such field; see data_dictionary.csv');
  let v = t; if (rule.type === 'number' || rule.type === 'integer') { v = Number(t); if (Number.isNaN(v)) throw new Error(`"${t}" is not a number`); } else if (rule.type.startsWith('list')) v = t.startsWith('[') ? JSON.parse(t) : t.split(/[;|]\s*/);
  const e = wrong(rule, v); if (e) throw new Error(e); return v;
};
/** Says what is wrong with a value, or nothing. */
export const wrong = (rule, v) => {
  const allowed = rule.allowed_values, range = /^(-?[\d.]+) to (-?[\d.]+)$/.exec(allowed);
  if (rule.type === 'number' || rule.type === 'integer') { if (typeof v !== 'number' || !Number.isFinite(v)) return `"${v}" is not a number`; if (rule.type === 'integer' && !Number.isInteger(v)) return `${v} is not a whole number`; if (range && (v < +range[1] || v > +range[2])) return `${v} is outside ${allowed}`; return; }
  if (rule.type === 'list of numbers') return Array.isArray(v) && v.every((q) => Number.isFinite(q)) ? undefined : 'is not a list of numbers';
  if (rule.type === 'list of texts') return Array.isArray(v) && v.length && v.every((q) => typeof q === 'string') ? undefined : 'is not a list of texts';
  if (rule.type === 'list of source ids') return Array.isArray(v) && v.length && v.every((q) => typeof q === 'string') ? undefined : 'is not a list of source ids';
  if (typeof v !== 'string') return `${JSON.stringify(v)} is not text`;
  if (rule.type === 'date') return DATE.test(v) ? undefined : `"${v}" is not a date like 2026-12-22`;
  if (allowed && !range && !allowed.split('|').includes(v)) return `"${v}" is not one of ${allowed.split('|').join(', ')}`;
};

// ---- the sums in summary.json, worked out from the layers alone
const r1 = (v, d = 1) => +v.toFixed(d), median = (A) => { const s = [...A].sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
const tally = (L, key) => { const o = {}; for (const f of L) { const k = f.properties[key] ?? 'not said'; o[k] = (o[k] || 0) + 1; } return Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))); };
/** The pieces of each named road put end to end, in metres. near(point) gives the distance along the road. */
export function chains(roads) {
  const by = {}; for (const f of roads) if (f.properties.kind === 'road') (by[f.properties.road] ||= []).push(f);
  return Object.fromEntries(Object.entries(by).map(([name, L]) => {
    L.sort((a, b) => a.properties.part - b.properties.part); const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), lines = L.map((f) => f.geometry.coordinates.map(toEN)); let at = 0, end = null; const parts = [];
    // The pieces are numbered in the order they were built, not along the road: start with every piece both ways round, always go on with the nearest end, and keep the way with the shortest jumps.
    let best = null; for (let i = 0; i < L.length; i++) for (const back of [false, true]) { const left = new Set(L.keys()), way = [[i, back]]; left.delete(i); let jumps = 0, e = back ? lines[i][0] : lines[i][lines[i].length - 1]; while (left.size) { let q = null; for (const k of left) for (const b of [false, true]) { const p = lines[k], d = gap(e, b ? p[p.length - 1] : p[0]); if (!q || d < q.d) q = { k, b, d }; } left.delete(q.k); way.push([q.k, q.b]); jumps += q.d; const p = lines[q.k]; e = q.b ? p[0] : p[p.length - 1]; } if (!best || jumps < best.jumps - 0.5) best = { jumps, way }; }
    for (const [k, back] of best.way) { const p = back ? [...lines[k]].reverse() : lines[k]; if (end) at += gap(p[0], end); parts.push({ f: L[k], p, at, len: lineLength(p) }); at += lineLength(p); end = p[p.length - 1]; }
    const near = ([e, n]) => { let best = { d: Infinity }; for (const q of parts) { let s = q.at; for (let i = 1; i < q.p.length; i++) { const [a, b] = [q.p[i - 1], q.p[i]], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y), t = Math.max(0, Math.min(1, ((e - a[0]) * x + (n - a[1]) * y) / (l * l || 1))), d = Math.hypot(a[0] + x * t - e, a[1] + y * t - n); if (d < best.d) best = { d, s: s + t * l, part: q }; s += l; } } return best; };
    return [name, { name, parts, length: at, near }];
  }));
}
export function summarise(ds) {
  const here = (n) => (ds.layers[n] || []).filter((f) => f.properties.status === 'present'), sum = (L, k) => L.reduce((s, f) => s + (f.properties[k] || 0), 0), C = chains(here('roads'));
  const lights = here('street-lights'), poles = lights.filter((f) => f.properties.kind === 'street-light'), roads = here('roads'), foot = here('footpaths'), cross = here('crossings-and-dividers'), signs = here('signs-and-hoardings'), built = here('buildings'), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const byRoad = Object.fromEntries(Object.values(C).map((c) => {
    const L = poles.filter((f) => f.properties.road === c.name).map((f) => ({ f, s: c.near(toEN(f.geometry.coordinates)).s })).sort((a, b) => a.s - b.s), gaps = L.slice(1).map((q, i) => ({ m: q.s - L[i].s, from: L[i].f.properties.id, to: q.f.properties.id, a: L[i].s, b: q.s })), far = gaps.reduce((a, b) => (b.m > (a?.m ?? -1) ? b : a), null);
    return [c.name, { poles: L.length, heads: L.reduce((s, q) => s + (q.f.properties.heads || 1), 0), lights_per_100_m: r1(L.length / c.length * 100, 2), spacing_median_m: gaps.length ? r1(median(gaps.map((g) => g.m))) : null, longest_dark_gap_m: far ? r1(far.m) : null, longest_dark_gap_between: far ? [far.from, far.to] : null, road_start_to_first_light_m: L.length ? r1(L[0].s) : null, last_light_to_road_end_m: L.length ? r1(c.length - L[L.length - 1].s) : null }];
  }));
  const widths = Object.fromEntries(Object.values(C).map((c) => { // one reading every metre along the road; between two readings the width changes evenly and counts as measured
    const W = []; let known = 0; for (const q of c.parts) { const S = here('road-widths').filter((f) => f.properties.road === c.name && f.properties.part === q.f.properties.part).map((f) => [c.near(toEN(f.geometry.coordinates)).s, f.properties.width_m]).sort((a, b) => a[0] - b[0]);
      for (let s = q.at + 0.5; s < q.at + q.len; s++) { if (q.f.properties.basis_width === 'measured' || (S.length && s >= S[0][0] && s <= S[S.length - 1][0])) known++; if (!S.length) { W.push(q.f.properties.width_m); continue; } const i = S.findIndex((v) => v[0] > s); W.push(i < 0 ? S[S.length - 1][1] : i === 0 ? S[0][1] : S[i - 1][1] + (S[i][1] - S[i - 1][1]) * (s - S[i - 1][0]) / (S[i][0] - S[i - 1][0])); } }
    const f = foot.filter((q) => q.properties.road === c.name);
    return [c.name, { length_m: r1(c.length), width_min_m: r1(Math.min(...W)), width_median_m: r1(median(W)), width_max_m: r1(Math.max(...W)), width_measured_share: r1(known / c.length, 2), footpath_recorded_m: r1(sum(f, 'length_m')), no_footpath_recorded_m: r1(Math.max(0, c.length * 2 - sum(f, 'length_m'))) }]; }));
  const share = {}, total = { measured: 0, mapped: 0, estimated: 0 }; for (const n of Object.keys(ds.layers)) { const o = { measured: 0, mapped: 0, estimated: 0 }; for (const f of here(n)) for (const [k, v] of Object.entries(f.properties)) if (k.startsWith('basis_') && v in o) { o[v]++; total[v]++; } share[n] = o; }
  const all = total.measured + total.mapped + total.estimated, heights = built.map((f) => f.properties.height_m).filter(Boolean), kinds = (L, k) => L.filter((f) => f.properties.kind === k);
  return {
    about: 'Worked out from the layer files by the scripts. Do not edit by hand. Only things with status "present" are counted.',
    street_lights: { poles: poles.length, lamp_heads: sum(poles, 'heads'), poles_with_two_heads: poles.filter((f) => f.properties.heads === 2).length, poles_whose_existence_is_a_guess: poles.filter((f) => f.properties.seen === 'no').length, other_lights: Object.fromEntries(Object.entries(tally(lights, 'kind')).filter(([k]) => k !== 'street-light')), by_road: byRoad,
      note: 'A dark gap is the distance along the road between two neighbouring lights in this file. It is not a light reading. The road before the first and after the last light is given apart, because the ends were often not looked at. KRR Road west of Court Road was not surveyed for lights.' },
    roads: { named_roads_km: r1(Object.values(C).reduce((s, c) => s + c.length, 0) / 1000, 3), lanes_and_drives_km: r1(sum(roads.filter((f) => ['lane', 'drive'].includes(f.properties.kind)), 'length_m') / 1000, 3), by_road: widths, note: 'Width is from kerb to kerb (or road edge to road edge) with the divider in it. "No footpath recorded" counts both sides of the road and means that no footpath is in this file. It does not prove that there is none.' },
    footpaths: { stretches: foot.length, recorded_m: r1(sum(foot, 'length_m')) },
    crossings_and_dividers: { zebra_crossings: kinds(cross, 'zebra-crossing').length, raised_crossings: kinds(cross, 'raised-crossing').length, speed_humps_and_bumps: here('road-humps').length, divider_m: r1(sum(cross.filter((f) => f.properties.kind.startsWith('divider')), 'length_m')) },
    other_street_things: tally(here('street-things'), 'kind'),
    buildings: { count: built.length, height_median_m: median(heights) === null ? null : r1(median(heights)), height_max_m: heights.length ? r1(Math.max(...heights)) : null, footprint_m2: Math.round(sum(built, 'footprint_m2')) },
    trees: { counted_one_by_one: here('trees').length, by_kind: tally(here('trees'), 'kind'), wooded_patches: here('woods').length }, poles: tally(here('poles'), 'kind'),
    walls_and_fences: { count: here('walls').length, length_m: r1(sum(here('walls'), 'length_m')) }, signs_and_hoardings: tally(signs, 'kind'), parking_rows: here('parking').length, stops_and_stands: tally(here('stops-and-stands'), 'kind'),
    basis: { share_measured: all ? r1(total.measured / all, 3) : null, share_mapped: all ? r1(total.mapped / all, 3) : null, share_estimated: all ? r1(total.estimated / all, 3) : null, values: total, by_layer: share },
    traffic_counts: { rows: ds.counts.length },
  };
}
/** Writes everything that is worked out: layers, summary and the index. The date changes only when something else did. Returns the names of files that changed. */
export function finish(ds) {
  const done = [], put = (f, t) => { if (save(join(ds.dir, f), t)) done.push(f); };
  for (const l of ds.index.layers) { const L = ds.layers[l.name], t = layerText(l.name, L); put(l.file, t); ds.raw[l.name] = t; l.count = L.filter((f) => f.properties.status === 'present').length; l.lines = L.length; l.hash = hash(t); }
  put('source_manifest.csv', csvText(HEADS['source_manifest.csv'], ds.sources)); put('overrides.json', `{"about":"Written by scripts/apply-corrections.mjs: corrections that the export from the code must keep.","overrides":[\n${ds.overrides.map((o) => JSON.stringify(o)).join(',\n')}\n]}\n`);
  put('id_ledger.csv', csvText(HEADS['id_ledger.csv'], ds.ledger));
  ds.summary = summarise(ds); put('summary.json', JSON.stringify(ds.summary, null, 1) + '\n');
  const text = () => JSON.stringify(ds.index, null, 1) + '\n', old = existsSync(join(ds.dir, 'dataset.json')) ? readFileSync(join(ds.dir, 'dataset.json'), 'utf8') : ''; if (done.length || text() !== old) { ds.index.generated = today(); } put('dataset.json', text()); return done;
}

/** All faults of a loaded dataset. `sums` false leaves out what finish() is going to write anyway. */
export function validate(ds, sums = true) {
  const bad = [...ds.faults], look = [], ids = new Map(), src = new Map(ds.sources.map((s) => [s.id, s])), names = ds.index.layers.map((l) => l.name); let values = 0;
  const table = (file, rows, head, key) => { if (head.join() !== HEADS[file].join()) bad.push(`${file}: the first line should be ${HEADS[file].join(',')}`); rows.forEach((r, i) => { if (r._cells) bad.push(`${file} row ${i + 2} has ${r._cells} cells, the first line has ${head.length}`); }); const D = fieldsOf(ds, key); for (const [i, r] of rows.entries()) for (const f of head) { const q = D[f]; if (!q) continue; if (r[f] === '') { if (q.required === 'yes') bad.push(`${file} row ${i + 2}: ${f} is empty`); continue; } try { readValue(q, r[f]); values++; } catch (e) { bad.push(`${file} row ${i + 2}: ${f}: ${e.message}`); } } };
  for (const k of ['version', 'origin', 'coordinate_system', 'generated']) if (!ds.index[k] && (sums || k !== 'generated')) bad.push(`dataset.json has no ${k}`); if (ds.index.version && !/^\d+\.\d+\.\d+$/.test(ds.index.version)) bad.push('dataset.json: the version should look like 1.2.3');
  if (ds.dictHead.join() !== HEADS['data_dictionary.csv'].join()) bad.push(`data_dictionary.csv: the first line should be ${HEADS['data_dictionary.csv'].join(',')}`);
  table('source_manifest.csv', ds.sources, ds.sourcesHead, 'source_manifest'); table('corrections.csv', ds.corrections, ds.correctionsHead, 'corrections'); table('observations/traffic-counts.csv', ds.counts, ds.countsHead, 'traffic-counts');
  if (src.size !== ds.sources.length) bad.push('source_manifest.csv: an id is there twice');
  for (const l of ds.index.layers) {
    const D = fieldsOf(ds, l.name), L = ds.layers[l.name], stamp = new RegExp(`^${l.idPrefix}\\d{4,}$`); let last = '';
    if (sums && ds.raw[l.name] !== layerText(l.name, L)) look.push(`${l.file} is not one feature per line in the order of the ids`);
    if (sums && l.hash !== hash(ds.raw[l.name])) bad.push(`${l.file} was edited by hand: run node scripts/apply-corrections.mjs --adopt, so that the next export keeps the edit`);
    if (sums && l.count !== L.filter((f) => f.properties?.status === 'present').length) bad.push(`dataset.json: the count of ${l.name} does not match the file`);
    for (const f of L) { const p = f.properties || {}, id = p.id, say = (t) => bad.push(`${id || l.name + ' (no id)'}: ${t}`);
      if (!stamp.test(id || '')) say(`the id should look like ${l.idPrefix}0001`); if (ids.has(id)) say(`this id is there twice (${ids.get(id)} and ${l.name})`); ids.set(id, l.name); if (id < last) look.push(`${id} stands out of order`); last = id;
      for (const [k, q] of Object.entries(D)) { if (p[k] === undefined) { if (q.required === 'yes') say(`${k} is missing`); continue; } values++; const e = wrong(q, p[k]); if (e) say(`${k}: ${e}`); }
      if (l.name === 'poles' && p.kind !== 'bench' && p.height_m < 1) say(`height_m: ${p.height_m} is under 1 m; only a bench may be`); // the limit in the dictionary is that of the benches
      if (l.name === 'trees' && !p.species !== !p.basis_species) say('species and basis_species belong together');
      for (const k of Object.keys(p)) if (!D[k]) say(`the field "${k}" is not in data_dictionary.csv`);
      for (const s of Array.isArray(p.sources) ? p.sources : []) if (!src.has(s)) say(`source "${s}" is not in source_manifest.csv`);
      const g = f.geometry; if (!g || !l.geometry.split('|').includes(g.type)) { say(`the geometry should be ${l.geometry}`); continue; } const P = points(g);
      if (P.some((q) => !(Array.isArray(q) && q[0] > BOX[0] && q[0] < BOX[2] && q[1] > BOX[1] && q[1] < BOX[3]))) { say('a point lies outside Mangaluru (order is longitude, latitude)'); continue; } if (P.some((q) => q.some((v) => +v.toFixed(7) !== v))) say('coordinates should have at most 7 decimals');
      if (g.type === 'LineString' && P.length < 2) say('a line needs two points'); if (g.type === 'Polygon' && (P.length < 3 || g.coordinates[0][0].join() !== g.coordinates[0][P.length].join())) say('the outline is not closed');
      if (Array.isArray(p.line_heights_m) && p.line_heights_m.length !== P.length) say('line_heights_m needs one height for each point of the line'); if (g.type === 'LineString' && p.length_m && Math.abs(lineLength(P.map(toEN)) - p.length_m) > 0.3 + p.length_m * 0.01) say(`length_m says ${p.length_m}, the line is ${lineLength(P.map(toEN)).toFixed(1)} m long`);
      if (p.width_left_m && Math.abs(p.width_left_m + p.width_right_m - p.width_m) > 0.06) say('width_left_m and width_right_m do not add up to width_m'); if (g.type === 'Polygon' && p.footprint_m2 && Math.abs(Math.abs(ringArea(P.map(toEN))) - p.footprint_m2) > 1.5 + p.footprint_m2 * 0.02) say('footprint_m2 does not match the outline');
    }
  }
  for (const [i, r] of ds.corrections.entries()) { const say = (t) => bad.push(`corrections.csv row ${i + 2}: ${t}`); if (r.layer && !names.includes(r.layer)) say(`there is no layer "${r.layer}"`); if (r.id && !ids.has(r.id)) say(`there is no ${r.id}`); if (r.id && ids.has(r.id) && ids.get(r.id) !== r.layer) say(`${r.id} is in ${ids.get(r.id)}, not in ${r.layer}`); if (!r.id && r.field !== 'new') say('without an id the field must be "new"'); if ((r.field === 'position' || (r.field === 'new' && !r.should_be.includes('geometry='))) && !(r.lon && r.lat)) say('longitude and latitude are needed here'); if (r.source_url && !/^https?:\/\//.test(r.source_url)) say('source_url should start with https://'); }
  for (const r of ds.counts) if (r.source && !src.has(r.source)) bad.push(`traffic-counts.csv: source "${r.source}" is not in source_manifest.csv`);
  { const L = new Set(); for (const r of ds.ledger) { if (L.has(r.id)) bad.push(`id_ledger.csv: ${r.id} is there twice`); L.add(r.id); if (ids.has(r.id) && ids.get(r.id) !== r.layer) bad.push(`${r.id} belongs to ${r.layer}, not to ${ids.get(r.id)}`); if (!ids.has(r.id)) look.push(`${r.id} is in id_ledger.csv but its line is gone; a thing that is not there any more should keep its line with status "removed"`); } const A = new Set(ds.overrides.filter((o) => o.action === 'add').map((o) => o.id)); for (const id of ids.keys()) if (sums && !L.has(id) && !A.has(id)) bad.push(`${id} is known neither to id_ledger.csv nor to overrides.json: run node scripts/apply-corrections.mjs --adopt`); }
  for (const o of ds.overrides) if (!ids.has(o.id)) bad.push(`overrides.json names ${o.id}, which is in no layer`);
  if (sums && JSON.stringify(ds.summary) !== JSON.stringify(summarise(ds))) bad.push('summary.json does not match the layers');
  return { bad, look, things: ids.size, values };
}

if (isMain(import.meta.url)) {
  const t = Date.now(), ds = load(home()), { bad, look, things, values } = validate(ds), open = ds.corrections.filter((r) => r.state === 'open').length;
  if (!ds.index.layers.length) bad.push('no dataset here: ' + ds.dir);
  console.log(`${ds.index.layers.length} layers, ${things} things, ${values} values, ${ds.sources.length} sources, ${ds.corrections.length} corrections (${open} open), ${((Date.now() - t) / 1000).toFixed(1)} s`);
  for (const w of look) console.log('look at: ' + w); console.log(bad.length ? 'WRONG:\n  ' + bad.slice(0, 60).join('\n  ') + (bad.length > 60 ? `\n  and ${bad.length - 60} more` : '') : 'the dataset is in order'); process.exitCode = bad.length ? 1 : 0;
}
