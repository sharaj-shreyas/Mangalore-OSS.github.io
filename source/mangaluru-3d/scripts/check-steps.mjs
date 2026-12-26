// Centimetres at both ends of a solved shoe, not just at the IK target.
// No renderer or wall clock needed. Run with node scripts/check-steps.mjs.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { person, buildCrowd, setSheet } from '../src/people/index.js';
import { bone, habits, skeleton, solve } from '../src/people/pose.js';
import { walking } from '../src/people/steps.js';
import { looseParts } from '../src/people/lag.js';
import { look } from './check-clothes.mjs';
import { Passengers } from '../src/improve/passengers.js';

const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
let slip = 0, contacts = 0, swingCount = 0, maxTurn = 0, maxRise = 0;
const rhythms = new Set();
for (const hz of [24, 30, 60]) for (const seed of [3, 5, 16, 18, 27, 29, 42, 71]) {
  const rec = person(seed, seed === 42 ? { sex: 'f', outfit: 'saree' } : {});
  const J = skeleton(rec), dt = 1 / hz;
  const x = { rec, J, r: habits(seed), e: 310, n: -880, h: 2.85, y: 4, u: seed % 2, phone: seed === 3 };
  const last = [null, null], raised = [0, 0];
  let prevChest, prevY, lifts = 0, stillTime = 0, minHip = 1, maxHip = -1;
  for (let frame = 0; frame < hz * 13; frame++) {
    const t = frame * dt;
    // Accelerate, cross the heading wrap on a bend, brake, wait, restart
    // and stop abruptly. A subsequent half-turn needs actual foot lifts.
    const v = t < 5 ? Math.max(0, Math.min(1.38, t * 1.5, (5 - t) * 1.7)) : t >= 7 && t < 8.5 ? 1.17 : 0;
    x.h = angle(x.h + dt * (t > 2 && t < 3.4 ? 1.42 : t >= 10 && t < 11.6 ? 1.95 : 0));
    const s = Math.sin(x.h), c = Math.cos(x.h);
    x.e += s * v * dt; x.n += c * v * dt;
    const o = walking(x, t, dt);
    looseParts(x, o, t);
    const { m } = solve(J, o);
    assert(m.every(Number.isFinite), 'non-finite bone');
    const chest = x.h - o.twist;
    if (frame) {
      maxTurn = Math.max(maxTurn, Math.abs(angle(chest - prevChest)) / dt);
      maxRise = Math.max(maxRise, Math.abs(o.hip[1] - prevY) / J.s);
    }
    prevChest = chest; prevY = o.hip[1];
    let standing = 0;
    for (let i = 0; i < 2; i++) {
      const k = bone(i, 'foot') * 12, ankle = J.side[i].ankle;
      const sole = [.06, -.19].map(offset => {
        const [u, y, z] = [k, k + 4, k + 8].map(j =>
          m[j] * ankle[0] + m[j + 2] * (ankle[2] + J.s * offset) + m[j + 3]);
        return [x.e + c * u - s * z, y + x.y, x.n - s * u - c * z];
      });
      const height = Math.max(...sole.map(p => Math.abs(p[1] - x.y)));
      if (height < .002) {
        standing++;
        if (!last[i]) { last[i] = sole; contacts++; }
        for (let j = 0; j < 2; j++) slip = Math.max(slip, Math.hypot(...sole[j].map((p, a) => p - last[i][j][a])));
        raised[i] = 0;
      } else {
        if (last[i]) { lifts++; swingCount++; }
        last[i] = null;
        raised[i] += dt;
        assert(raised[i] < .65, 'frozen swing');
      }
    }
    assert(standing, 'no foot on the ground');
    stillTime = v > .5 && standing === 2 ? stillTime + dt : 0;
    assert(stillTime < .22, 'sliding with two grounded feet');
    if ((t >= 6 && t < 7) || (t >= 9.5 && t < 10) || t > 12.6) {
      assert.equal(standing, 2, 'stopped mid-stride');
      minHip = Math.min(minHip, o.hip[0]); maxHip = Math.max(maxHip, o.hip[0]);
    }
  }
  assert(maxHip - minHip > .003, 'motionless wait');
  assert(lifts > 12, 'missing steps');
  if (hz === 60) rhythms.add(lifts);
}
console.log(`${contacts} contacts, ${swingCount} swings, worst slip ${(100 * slip).toFixed(3)} cm, peak chest turn ${maxTurn.toFixed(2)} rad/s, largest hip change ${(100 * maxRise).toFixed(2)} cm`);
assert(slip < .02, 'slip reaches 2 cm');
assert(maxTurn < 5, 'sudden chest turn');
assert(maxRise < .06, 'pelvis jumps');
assert(rhythms.size >= 3, 'uniform cadence');

// Exercise the actual street motion, including a reversal and an oncoming pair.
globalThis.document = { createElement: () => ({ getContext: () => ({ putImageData() {} }) }) };
globalThis.ImageData = class {};
setSheet(256);
const cam = new THREE.PerspectiveCamera(), dt = 1 / 60;
cam.position.set(1, 1, 1);
const ground = (e, n) => .04 * n;
const C = buildCrowd(new THREE.Group(), { height: ground, walks: [{ pts: [[0, -6], [0, 6]], count: 2, width: 1.75 }], sunshade: 0, near: 0 });
for (const [i, x] of C.people.entries()) Object.assign(x, { lead: null, pairOf: null, dir: i ? -1 : 1,
  off: 0, lane: 0, s: i ? 8 : 4, n: i ? 2 : -2, e: 0, h: i ? Math.PI : 0, v: 1.3, v0: 1.3 });
// Read the shared texture the shader actually gets. On a slope, compare
// the sole below the ankle with the elevation at that footprint.
const mesh = C.root.children[0], texture = mesh.material.userData.of.value.image;
const plants = [null, null];
let inclineSlip = 0, uphill = 0;
let nearest = Infinity, shoulder = 0, turned = false, shuffles = 0;
for (let frame = 0; frame < 720; frame++) {
  const [x, y] = C.people, h = x.h;
  C.update(dt, cam);
  for (let i = 0; i < 2; i++) {
    const k = bone(i, 'foot') * 12, f = x.J.side[i].ankle, m = texture.data;
    const [e, y, z] = [k, k + 4, k + 8].map(j => m[j] * f[0] + m[j + 2] * f[2] + m[j + 3]);
    if (Math.abs(y - ground(e, -z)) < .001 && Math.abs(m[k + 6]) < .001) {
      if (!plants[i]) { plants[i] = [e, y, z]; uphill++; }
      const p = plants[i];
      inclineSlip = Math.max(inclineSlip, Math.hypot(e - p[0], y - p[1], z - p[2]));
    } else plants[i] = null;
  }
  nearest = Math.min(nearest, Math.hypot(x.e - y.e, x.n - y.n));
  shoulder = Math.max(shoulder, Math.abs(x.shoulder));
  assert(Math.abs(angle(x.h - h)) <= 2.61 * dt, 'street spin');
  if (x.reverse && x.steps.swing) shuffles++;
  if (x.dir === -1 && x.v > .5 && x.n < 5) turned = true;
}
assert(uphill > 15 && inclineSlip < .02, 'slope contact or slip');
console.log(`${uphill} slope contacts, worst drift ${(100 * inclineSlip).toFixed(3)} cm`);
assert(nearest >= 2.1 * .29 - .02 && shoulder > .15 && turned && shuffles > 20, 'pass or reversal failed');

// A person at a platform turns towards the track after leaving the queue.
const pf = { w: 4, x: 0, a: -12, b: 12, stop: {}, dir: 1 };
const P = new Passengers({ T: { modules: 5, platforms: [pf] } }, () => null, 1);
P.go(pf.stop);
const q = P.list[0];
q.face = 1.2;
for (let i = 0; i < 240; i++) {
  const before = q.face;
  P.step(dt);
  assert(Math.abs(q.face - before) <= 1.66 * dt, 'platform spin');
}
assert(Math.abs(angle(q.face + Math.PI / 2 - q.look)) < .01);
console.log(`Street pass ${nearest.toFixed(3)} m, turn with stepping feet, platform turn and stops passed`);

// Use the existing triangle checks on live postures too. The phase-only
// wardrobe test does not include slowing down with a phone, bag or strap.
let looks = 0;
for (const seed of [668, 369, 187, 473, 928, 3, 5, 16, 18, 27, 29, 42, 71, 22, 6, 8, 7, 30, 40, 44, 61, 78, 107, 169, 231]) {
  const rec = person(seed, seed === 42 ? { outfit: 'saree', sex: 'f' } : {});
  const x = { rec, r: habits(seed), J: skeleton(rec), e: 0, n: 0, h: 0, y: 0, u: .3,
    strap: rec.bag === 'backpack' && !rec.carry, phone: seed === 3 || seed === 16 };
  for (let frame = 0; frame <= 120; frame++) {
    const t = frame / 30, speed = t < 2.8 ? 1.26 : 0, passing = t > 1 && t < 2.1;
    x.h += passing ? .055 : 0;
    x.shoulder = passing ? .65 : 0;
    x.e += speed / 30 * Math.sin(x.h); x.n += speed / 30 * Math.cos(x.h);
    const o = walking(x, t, 1 / 30);
    looseParts(x, o, t);
    solve(x.J, o);
    if (frame % 6) continue;
    const faults = look(rec, { pose: 'walk', phase: x.u, speed, ...o }, 'mid');
    for (const f of faults) assert(f.what !== 'hand', `person ${seed}, ${t}s, ${f.of}`);
    looks++;
  }
}
console.log(`${looks} moving and waiting poses, no hand or forearm crossings`);
