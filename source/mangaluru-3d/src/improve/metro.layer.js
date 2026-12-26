// The two imagined metro lines as a choice of the viewer: builds what is asked for, runs the trains, brings people to the platforms, looks through the ground, and puts the eye on a platform or at the front of a train.
// It has the same face as buildImprove() of build.js, so join.js can lay it over the street in the same way. Nobody plans these lines: docs/METRO-LINES.md.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { AIR, LAMPLIGHT } from '../reveal.js';
import { canvas } from '../textures.js';
import { OVER, UNDER } from './metro.sizes.js';
import { metroPlan, metroTrains, pillarPlan, inDeck, feet } from './metro.js';
import { POSTS } from './section.js';
import { buildTram } from './tram.js';
import { tramLength } from './run.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), NONE = { tram: 'none', cycle: false, foot: false, metro: 'none' }, LONG = tramLength(5);

export function buildMetro(scene, M, fine = null) {
  const L = {}, below = new THREE.Scene(), root = new THREE.Group(); root.name = 'metro'; scene.add(root); below.matrixWorldAutoUpdate = true; below.add(new THREE.HemisphereLight('#fff6e8', '#8d877c', 2.1)); { const d = new THREE.DirectionalLight('#fff2dc', 0.9); d.position.set(0.3, 1, 0.2); below.add(d); }
  let state = { ...NONE }, now = null, job = null, clock = 0;
  const which = () => state.metro;
  /** All that belongs to one of the lines; made the first time it is asked for, kept afterwards. */
  function* build(w) {
    const up = w === 'up', street = new THREE.Group(), deep = up ? street : new THREE.Group(); street.name = 'metro ' + w; const o = { w, up, plan: metroPlan(w), street, deep, lamps: [], trains: null, models: [], folk: null, ready: false }; L[w] = o; street.visible = false; root.add(street); if (!up) { deep.visible = false; below.add(deep); }
    if (up) { const { buildUp } = await_(yield* wait(import('./metro.up.js'))); o.lamps = (yield* buildUp(street, M)).lamps; o.wire = () => 5.35; } else { const { buildDown } = await_(yield* wait(import('./metro.down.js'))); o.lamps = (yield* buildDown(deep, street, M)).lamps; o.wire = () => 4.16; o.marks = marks(o.plan.line); deep.add(o.marks); }
    o.trains = metroTrains(w); for (const [i] of o.trains.list.entries()) { const m = buildTram(5, i + 20, true); (up ? street : deep).add(m.group); o.models.push(m); yield null; }
    const line = o.plan.line, floor = (up ? OVER.high : 0.3), { platformPeople } = yield* wait(import('./platform.js')); o.folk = yield* platformPeople(up ? street : deep, { layer: { get trams() { return o.trains; }, groundAt: (x) => line.rail(x) + floor } }); o.folk.set({ line, T: { ...o.plan.T, platforms: o.plan.T.platforms.filter((p) => p.dir !== 9) }, V: true }); if (!up) o.folk.crowd.root.traverse((m) => { m.castShadow = false; });
    for (let i = 0; i < 400; i++) { o.trains.step(0.1); if (i % 100 === 99) yield null; } if (up) fine?.add(street); o.ready = true;
  }
  const await_ = (m) => m; function* wait(p) { let v = null, bad = null; p.then((x) => { v = x; }, (e) => { bad = e; }); while (!v) { if (bad) throw bad; yield null; } return v; }
  /** How deep it is: an upright line from the street to the rails at each station, with the number of metres. Shown only when looking through the ground. */
  function marks(line) {
    const g = new THREE.Group(), flat = (o) => new THREE.MeshBasicMaterial({ fog: false, transparent: true, depthTest: false, side: THREE.DoubleSide, ...o }), bar = flat({ color: '#f2c14e' }), box = new THREE.BoxGeometry(1, 1, 1);
    for (const s of line.stops) { const m = line.at(s.x), top = line.ground(s.x), d = top - m[2], p = line.at(s.x + (s.x > line.L / 2 ? -1 : 1) * (UNDER.box / 2 + 2 || 42), 0), put = (w, h, y) => { const b = new THREE.Mesh(box, bar); b.scale.set(w, h, w === 0.28 ? 0.28 : 0.2); b.position.set(p[0], y, -p[1]); b.rotation.y = -p[3]; b.renderOrder = 8; g.add(b); };
      put(0.28, d, top - d / 2); for (let y = 0; y <= d; y += 5) put(y % 10 ? 1.4 : 2.4, 0.2, top - y); // one step every 5 m
      const c = canvas(768, 200), x = c.getContext('2d'); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '600 78px "Helvetica Neue",Arial,sans-serif'; x.fillText(s.en, 384, 82, 750); x.font = '500 52px "Helvetica Neue",Arial,sans-serif'; x.fillStyle = 'rgba(255,255,255,.82)'; x.fillText(`rails ${d.toFixed(0)} m below the street`, 384, 160, 750); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sign = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 5), flat({ map: t })); sign.position.set(p[0], top + 4.4, -p[1]); sign.renderOrder = 9; sign.userData.turns = true; g.add(sign); }
    g.visible = false; return g;
  }

  // ---- the street: what stands in the way, and where cars go
  const line = () => (state.metro === 'none' ? null : metroPlan(state.metro).line); let grounds = null;
  /** Posts of today that would have to go: in the raised strip, under the deck, or where stairs come down. */
  function inWay() { const l = line(); if (!l) return []; const F = feet(state.metro).map((f) => f.p), up = state.metro === 'up'; return POSTS.flatMap(([e, n, r, kind]) => { const o = l.near(e, n); if (!o) return []; const stop = l.stops.some((s) => Math.abs(s.x - o.x) < OVER.platform / 2 + 1); return (up && o.d < (stop ? OVER.wide / 2 : OVER.deck / 2) + 0.5 && o.x > 0 && o.x < l.L) || F.some((p) => near(p, e, n, r + 0.25)) ? [{ e, n, kind, x: Math.round(o.x) }] : []; }); }
  const near = (p, e, n, r) => { let inside = true; for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = ((b[0] - a[0]) * (n - a[1]) - (b[1] - a[1]) * (e - a[0])) / l; const d = mid(p), k = ((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])) / l; if (c * Math.sign(k) < -r) inside = false; } return inside; }, mid = (p) => [0, 1].map((k) => p.reduce((s, v) => s + v[k], 0) / 4);
  /** The space the deck, the trains and the stations take in the air, or null. at(e, n, y): inside it? by(e, n): close to it? */
  const space = { at: (e, n, y) => inDeck(metroPlan('up').line, e, n, y), by: (e, n, r = 0) => { const o = metroPlan('up').line.near(e, n); return !!o && o.d < 8 + r; }, trunk: (e, n) => { const o = metroPlan('up').line.near(e, n); return !!o && o.d < 5.2 && o.x > 0 && o.x < metroPlan('up').line.L; } };

  // ---- the eye. seat: null = wherever the visitor is; {kind: 'see'} = through the ground; 'stop' = on a platform; 'ride' = at the front of a train
  let seat = null; const drag = { on: false, x: 0, y: 0 }, held = new Set(), eye = new THREE.Vector3(), aim = new THREE.Vector3();
  function look(kind, from = null) {
    if (!kind || state.metro === 'none' || kind === 'street') { seat = null; return ''; } 
    const P = metroPlan(state.metro), S = P.line.stops, old = seat; let i = 0; if (old?.kind === 'stop' && kind === 'stop') i = (old.i + 1) % S.length; else if (old?.kind === 'see' && kind === 'see') i = (old.i + 1) % S.length; else if (from) { let d = 1e9; S.forEach((s, k) => { const p = P.line.at(s.x), q = Math.hypot(p[0] - from.e, p[1] - from.n); if (q < d) { d = q; i = k; } }); }
    seat = { kind, i, x: S[i].x + (kind === 'stop' ? -13.5 : 0), q: state.metro === 'up' ? OVER.apart / 2 + 1.27 + 1.75 : -3.3, yaw: state.metro === 'up' ? -0.16 : -0.05, pitch: -0.02, car: old?.kind === 'ride' && kind === 'ride' ? (old.car + 1) % 5 : 0 }; if (kind === 'ride' && old?.kind !== 'ride' && L[state.metro]?.trains) { const p = P.line.at(S[i].x); let d = 1e9; L[state.metro].trains.list.forEach((t, k) => { const q = Math.hypot(t.e - p[0], t.n - p[1]); if (q < d) { d = q; seat.car = k; } }); }
    return kind === 'ride' ? '' : S[i].en;
  }
  /** A place in the air from which the stop chosen last, its depth and the tunnels on both sides are well seen. */ const over = () => { const l = metroPlan(state.metro).line, s = l.stops[seat?.i || 0], m = l.at(s.x), d = s.x > l.L / 2 ? -1 : 1, h = m[3], q = 34 * d; return { eye: [m[0] + Math.sin(h) * 78 * d + Math.cos(h) * q, l.ground(s.x) + 66, -(m[1] + Math.cos(h) * 78 * d - Math.sin(h) * q)], at: [m[0], l.ground(s.x) * 0.4 + m[2] * 0.6, -m[1]] }; }; /* along the road, not across it: houses beside it would fill the picture */
  const inside = () => !!seat && (seat.kind === 'stop' || seat.kind === 'ride') && !!L[state.metro]?.ready;
  /** Puts the camera where the visitor stands or rides. true: it did. */
  function place(dt, camera) {
    if (!inside()) return false; const o = L[state.metro], l = o.plan.line; let h = 0;
    if (seat.kind === 'stop') { const f = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) - (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0), r = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0), v = 1.5 * dt; if (held.has('ArrowLeft')) seat.yaw -= dt * 1.4; if (held.has('ArrowRight')) seat.yaw += dt * 1.4; const s = l.stops[seat.i], half = UNDER.platform / 2 + (o.up ? -0.8 : 3), q = o.up ? [OVER.apart / 2 + 1.27 + 0.45, OVER.wide / 2 - 0.5] : [-4.5, 4.5]; seat.x = clamp(seat.x + (Math.cos(seat.yaw) * f - Math.sin(seat.yaw) * r) * v, s.x - half, s.x + half); seat.q = clamp(seat.q + (Math.sin(seat.yaw) * f + Math.cos(seat.yaw) * r) * v, ...q); const p = l.at(seat.x, seat.q); eye.set(p[0], p[2] + 0.3 + 1.62, -p[1]); h = p[3]; }
    else { const t = o.trains.list[seat.car % o.trains.list.length], p = t.parts[0], d = p.l / 2 + 0.25, x = l.near(p.e, p.n)?.x ?? 0; eye.set(p.e + Math.sin(p.h) * d, l.rail(x) + 2.15, -(p.n + Math.cos(p.h) * d)); seat.h = seat.h === undefined ? p.h : seat.h + Math.atan2(Math.sin(p.h - seat.h), Math.cos(p.h - seat.h)) * Math.min(1, dt * 5); h = seat.h; const u = l.rail(clamp(x + (Math.cos(p.h - l.at(x)[3]) > 0 ? 8 : -8), 0, l.L)) - l.rail(x); seat.tilt = Math.atan2(u, 8); }
    const a = h + seat.yaw * (seat.kind === 'ride' ? 1 : 1), b = clamp(seat.pitch + (seat.tilt || 0), -1.3, 1.3); camera.position.copy(eye); camera.up.set(0, 1, 0); aim.set(eye.x + Math.sin(a) * Math.cos(b), eye.y + Math.sin(b), eye.z - Math.cos(a) * Math.cos(b)); camera.lookAt(aim); if (camera.fov !== 68) { camera.fov = 68; camera.updateProjectionMatrix(); } return true;
  }
  const down = (e) => { if (inside() && e.target.tagName === 'CANVAS') { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; } }, move = (e) => { if (!drag.on || !seat) return; seat.yaw -= (e.clientX - drag.x) * 0.0032; seat.pitch = clamp(seat.pitch + (e.clientY - drag.y) * 0.0032, -1.2, 1.2); drag.x = e.clientX; drag.y = e.clientY; }, off = () => { drag.on = false; }; if (typeof addEventListener === 'function') { addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', off); addEventListener('pointercancel', off); addEventListener('keydown', (e) => { if (inside() && !e.metaKey && !e.ctrlKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) held.add(e.code); }); addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => held.clear()); }

  // ---- drawing below the ground, after the street
  const veil = new FullScreenQuad(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { k: { value: 0.9 } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform float k; void main(){ gl_FragColor=vec4(.012,.016,.022,k); }' }));
  /** Draws the world under the street into the picture that is being made. all: the street is not drawn at all, one stands below. */
  function drawBelow(r, camera) { const o = L.down; if (!o?.ready) return; const auto = r.autoClear, keep = [LAMPLIGHT.on.value, AIR.wet.value, AIR.rain.value, AIR.night.value, r.shadowMap.enabled]; r.autoClear = false; const all = inside(); if (!all) veil.render(r); r.clearDepth(); o.marks.visible = !all; if (!all) for (const m of o.marks.children) if (m.userData.turns) m.quaternion.copy(camera.quaternion); LAMPLIGHT.on.value = 0; AIR.wet.value = 0; AIR.rain.value = 0; AIR.night.value = 0; r.render(below, camera); [LAMPLIGHT.on.value, AIR.wet.value, AIR.rain.value, AIR.night.value] = keep; r.autoClear = auto; }

  const api = {
    metro: true, root, line, below: { /** under the street: only what is down there has to be drawn */ get inside() { return state.metro === 'down' && inside(); }, get on() { return state.metro === 'down' && !!L.down?.ready && seat?.kind === 'see'; }, draw: drawBelow, scene: below }, space, lines: L,
    get state() { return state; }, set(s) { state = { ...NONE, metro: s.metro || 'none', tram: s.metro && s.metro !== 'none' ? 'metro' : 'none' }; grounds = null; if (state.metro === 'none') seat = null; else if (!L[state.metro]) { const w = state.metro; job = build(w); } for (const o of Object.values(L)) if (o.w !== state.metro) { o.street.visible = false; o.deep.visible = false; } return state; },
    standing: () => !!L[state.metro]?.ready, plan: () => (state.metro === 'up' ? pillarPlan() : null), feet: () => (state.metro === 'none' ? [] : (grounds ||= feet(state.metro))), replaces: () => ({ posts: inWay(), dividers: [], parkedOff: [], footpaths: [], zebras: [] }), lamps: () => L[state.metro]?.lamps || [], boxes: () => [], groundAt: () => 0, traffic: null,
    get trams() { return { list: [], models: [], shuts: null, boxes: () => [] }; }, look, place, over, inside, get seat() { return seat; }, stopName: () => (seat?.kind === 'stop' ? metroPlan(state.metro).line.stops[seat.i].en : ''),
    update(dt, camera) {
      if (job) { const t = performance.now(); try { while (job && performance.now() - t < 9) if (job.next().done) job = null; } catch (e) { job = null; throw e; } } const o = L[state.metro]; if (!o?.ready) return; o.street.visible = true; o.deep.visible = true; clock += dt;
      const T = o.trains, l = o.plan.line; T.step(Math.min(0.1, dt)); camera.getWorldPosition(eye); T.list.forEach((t, i) => { const m = o.models[i], d = Math.hypot(t.e - eye.x, t.n + eye.z), S = l.stops, end = t.way === 'down' ? S[S.length - 1] : S[0]; m.setLod(d < 60 ? 1 : 0); m.pose(t, (e, n) => l.rail(l.near(e, n)?.x ?? 0), dt, end, o.wire); m.group.visible = !(seat?.kind === 'ride' && inside() && seat.car % T.list.length === i); });
      o.folk.update(dt, camera); void LONG; },
    skip() { while (job) if (job.next().done) job = null; },
  };
  return api;
}
