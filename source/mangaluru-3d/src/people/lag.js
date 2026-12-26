// One damped spring per loose part. The exact critically damped solution is
// stable even for distant people drawn once every three frames.
import { clamp, ss } from './mesh.js';

function follow(state, key, target, frequency, dt) {
  const part = state[key] ||= { value: target, speed: 0 };
  const error = part.value - target, slope = part.speed + frequency * error;
  const decay = Math.exp(-frequency * dt);
  part.value = target + (error + slope * dt) * decay;
  part.speed = (part.speed - frequency * slope * dt) * decay;
  return part.value;
}

export function looseParts(x, o, t) {
  const { rec, J } = x;
  if (x.fall || (!rec.tail && !rec.carry && !rec.drape && rec.top.kind !== 'kurti')) return;
  if (!x.lag || t - x.lag.time > .3) x.lag = { time: t };
  const state = x.lag, dt = t - state.time;
  state.time = t;
  const speed = x.still ? 0 : clamp((x.steps?.v || 0) / 1.3);
  const a = speed ? 2 * Math.PI * x.u : 0, turn = x.still ? 0 : x.steps?.turn || 0;
  if (rec.drape) {
    // At close range Drape takes over from these two bones.
    const sway = follow(state, 'scarf', speed * Math.sin(a) + .36 * turn, 11, dt);
    const lift = .03 * Math.sin(1.3 * t) * (1 - speed) - speed * (.095 + .055 * Math.sin(2 * a - .9));
    o.swing = { tail: [lift, .085 * sway], arm: [lift * .7 - .13 * sway, .035 * sway] };
  }
  if (rec.carry && o.handDir?.[rec.carry.side]) {
    const hand = rec.carry.side, target = o.hands[hand][2] / J.s;
    const lag = follow(state, 'load', target, 8, dt) - target;
    o.handDir[hand][2] = -.035 + clamp(lag * 1.65, -.19, .19);
  }
  if (rec.tail && rec.tail !== 'bun') {
    const head = (o.head?.turn || 0) + .28 * turn + .24 * speed * Math.sin(a);
    state.hair = J.s * clamp(.059 * (follow(state, 'locks', head, 13, dt) - head), -.034, .034);
  }
  if (rec.top.kind === 'kurti') {
    const hips = o.hip[0] / J.s + .024 * turn;
    state.hem = J.s * clamp(.35 * (follow(state, 'skirt', hips, 10, dt) - hips), -.016, .016);
  }
}

// The unused alpha of the second dye holds a signed weight. Hair is positive,
// kurta negative. A zero weight leaves the pinned roots and waist still.
export function looseWeights(q, dye, base) {
  if (!q.rec) return;
  const { rec, J, marks, pos } = q;
  for (let k = 0; k < marks.length; k++) {
    const [part, start] = marks[k], end = marks[k + 1]?.[1] ?? q.n;
    const hair = part === 'head' && rec.tail && rec.tail !== 'bun';
    if (!hair && !(part === 'top' && rec.top.kind === 'kurti')) continue;
    for (let i = start; i < end; i++) {
      if (hair && q.ca[i * 4 + 3] !== 100) continue;
      const y = pos[i * 3 + 1] / J.s;
      const weight = hair ? ss(1.52, 1.23, y) : -ss(.86, rec.top.len ?? .42, y);
      if (weight) dye[base + i * 4 + 3] = 127 + Math.round(126 * weight);
    }
  }
}
