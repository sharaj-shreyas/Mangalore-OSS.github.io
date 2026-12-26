// Draws the people of passengers.js at the stops of the long tram line, with bodies and clothes from src/people (the same as in the streets).
import * as THREE from 'three';
import { crowdSteps } from '../people/crowd.js';
import { AIR } from '../reveal.js';
import { LEAN } from '../lean.js';
import { Passengers } from './passengers.js';

/** layer: buildImprove() of build.js. height(e, n): where nothing new lies. */
export function* platformPeople(scene, { layer }) {
  const n = LEAN.on ? 10 : 26, spots = Array.from({ length: n }, (_, i) => ({ e: 0, n: 0, h: 0, up: -50, pose: i % 5 === 2 ? 'phone' : 'stand', hand: 1, v: 0 }));
  const crowd = yield* crowdSteps(scene, { spots, seed: 23, near: LEAN.on ? 1 : 3, nearAt: LEAN.on ? 5 : 7, midAt: LEAN.on ? 16 : 26, far: LEAN.on ? 80 : 130, sunshade: 0.02 }); crowd.root.name = 'platform people';
  const body = crowd.people; for (const x of body) { x.led = true; x.phone = x.pose === 'phone'; x.still = false; x.gone = true; x.v = 0; x.u = x.r[1]; x.brolly = x.wantsBrolly; }
  let P = null, all = null, stop = null; const eye = new THREE.Vector3(), way = new THREE.Vector3(), to = new THREE.Vector3(), L = (q) => all.place(q);
  const unseen = (q) => { const [e, m, , x, c] = L(q); to.set(e, layer.groundAt(x, c) + 1, -m).sub(eye); const d = to.length(); return d > 100 || to.dot(way) < d * 0.45; };
  const share = () => (1 - 0.5 * AIR.night.value) * (1 - 0.35 * Math.min(1, AIR.rain.value * 1.3));
  return { crowd, get all() { return all; }, get on() { return !!P; },
    /** plan of the long line, or null: nobody. */
    set(plan) { P = plan; all = P ? new Passengers(P, () => layer.trams, n) : null; stop = null; for (const x of body) x.gone = true; crowd.root.visible = !!P; },
    update(dt, camera) {
      if (!P?.V || !layer.trams.list.length) return; camera.getWorldPosition(eye); camera.getWorldDirection(way); let best = null, D = 210; for (const p of P.T.platforms) { const o = (p.mid ||= P.line.at(p.x, 0)), d = Math.hypot(o[0] - eye.x, o[1] + eye.z); if (d < D) { D = d; best = p.stop; } }
      if (best !== stop) { stop = best; all.go(stop, share()); for (const x of body) x.y = undefined; } if (dt > 0) all.step(Math.min(dt, 0.08), share(), unseen);
      for (const [i, x] of body.entries()) {
        const q = all.list[i];
        x.gone = q.state === 'away';
        if (x.gone) { x.steps = null; continue; }
        const [e, m, h, a, c] = L(q), side = q.pf.side ? 1 : -1;
        x.e = e; x.n = m; x.h = h; x.y = layer.groundAt(a, c); x.v = q.sp;
        x.track = side * (q.pf.dir || 1);
        x.shoulder = side * (q.shoulder || 0);
        // Inside, the vehicle floor carries both feet together.
        if (q.state === 'in') x.steps = null;
        x.wantsBrolly = x.brolly && Math.abs(q.x - q.pf.x) > 6.5 && q.state !== 'on' && q.state !== 'off';
      }
      crowd.update(dt, camera);
    } };
}
