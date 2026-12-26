// A foot remembers the ground in map coordinates. Only the swinging shoe can
// change its place or direction. Convert to the moving pelvis frame at draw time.
import { clamp, lerp, ss } from './mesh.js';
import { gait, POSES, mix } from './pose.js';

const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
function place(x, side, de = 0, dn = 0, h = x.h) {
  const width = (side ? 1 : -1) * .083 * x.J.s;
  return { e: x.e + de + Math.cos(h) * width, n: x.n + dn - Math.sin(h) * width, y: x.y, h };
}

// Separate clocks for a change of weight, a glance and a grip adjustment.
// t already includes the person's own offset, even for identical records.
export function waiting(x, o, t) {
  const { r, J } = x, s = J.s;
  const pulse = (period, start, hold) => {
    const u = (t + start * period) % period;
    return ss(0, .64, u) * ss(hold + 1.26, hold + .62, u);
  };
  const load = Math.tanh(2.1 * Math.sin(t * (.39 + .23 * r[3]) + 6.28 * r[8]));
  const dx = load * .04 * s - o.hip[0];
  o.hip[0] += dx;
  o.hip[1] -= .007 * s * (1 - load * load);
  o.roll = -.041 * load;
  o.side = .035 * load;
  for (const hand of o.hands) hand[0] += dx * .84;
  const glance = pulse(8 + 5 * r[2], r[5], 1 + r[4]);
  const toward = x.track ?? (r[7] < .5 ? -1 : 1);
  o.head.turn = lerp(o.head.turn, toward * .85, glance);
  o.head.pitch = lerp(o.head.pitch, .025, glance);
  o.twist += .115 * toward * glance;
  if (o.phone != null) {
    const hand = o.hands[o.phone];
    hand[1] -= .11 * s * glance;
    hand[2] -= .035 * s * glance;
    o.hunch *= 1 - .85 * glance;
  }
  return o;
}

// A loaded hand stays outside the hip and does not swing like a free arm.
export function carrying(x, o, t, idle) {
  const i = x.rec.carry.side, sign = i ? 1 : -1, s = x.J.s;
  const u = (t + x.r[1] * 10) % (7 + 4 * x.r[3]);
  const lift = ss(0, .47, u) * ss(1.54, .82, u) * idle;
  const z = o.hands[i][2] * .33;
  o.hands[i] = [o.hip[0] + sign * (.313 + .019 * lift) * s, o.hip[1] - (.113 - .096 * lift) * s, z - .063 * lift * s];
  o.handDir ||= [null, null];
  o.handDir[i] = [sign * .035, -1, -.08];
  o.curl[i] = 'grip';
}

// Only sample ground at a new contact. A tall obstruction beside the
// pavement cannot become a foothold.
function ground(p, x, height) {
  if (height) {
    const y = height(p.e, p.n);
    if (Math.abs(y - x.y) <= .24) p.y = y;
  }
  return p;
}

export function walking(x, t, dt, height) {
  const { J, r } = x;
  const age = ss(48, 76, x.rec.age), burden = x.rec.carry ? (x.rec.carry.size ?? 1) : 0;
  let m = x.steps;
  if (!m || dt > .26 || Math.hypot(x.e - m.e, x.n - m.n) > .85) {
    m = x.steps = { e: x.e, n: x.n, h: x.h, v: 0, turn: 0, next: x.u < .5 ? 0 : 1, feet: [ground(place(x, 0), x, height), ground(place(x, 1), x, height)] };
  }
  // Distant figures can miss two frames. Integrate their footfalls in
  // smaller increments without solving or drawing extra skeletons.
  const elapsed = dt;
  if (dt > .08 && dt <= .26) {
    const count = Math.ceil(dt / .08), e = m.e, n = m.n, h = m.h;
    const sample = { J, r, y: x.y };
    for (let i = 1; i < count; i++) {
      sample.e = lerp(e, x.e, i / count);
      sample.n = lerp(n, x.n, i / count);
      sample.h = h + angle(x.h - h) * i / count;
      advance(sample, m, dt / count, height, age, burden);
    }
    dt /= count;
  }
  if (dt > 0) advance(x, m, dt, height, age, burden);
  if (m.u !== undefined) x.u = m.u;

  const phone = x.phone && !x.open, idle = ss(.65, .04, m.v);
  let o = idle < 1 ? gait(J, x.u, m.v, r, { phone, strap: x.strap }) : null;
  if (idle) {
    const rest = waiting(x, phone ? POSES.phone(J, t, r, { hand: 1 }) : POSES.stand(J, t, r, 0), t);
    o = o ? mix(o, rest, idle) : rest;
  }
  const forward = .057 * age + .028 * (r[4] - .5) + (x.rec.bag === 'backpack' ? .022 : 0);
  o.lean += forward;
  o.hunch = (o.hunch || 0) + .032 * age;
  o.head.pitch -= forward * .4;
  // Lead with eyes and chest. Move weight over the supporting shoe even
  // on a short turning step, when the normal walking cycle is fading out.
  o.twist -= .085 * m.turn;
  o.head.turn -= .16 * m.turn;
  if (m.swing) {
    const load = (m.swing.side ? -1 : 1) * Math.sin(Math.PI * m.swing.phase);
    o.hip[0] = lerp(o.hip[0], Math.sign(load) * .035 * J.s, Math.abs(load) * (.55 + idle * .45));
    o.side = (o.side || 0) + load * .023;
  }
  if (x.shoulder) {
    o.head.turn += .19 * x.shoulder;
    o.twist -= .34 * x.shoulder;
    o.side = (o.side || 0) - .045 * x.shoulder;
    for (const hand of o.hands) if (hand[1] < J.s) hand[2] *= 1 - .52 * Math.abs(x.shoulder);
  }
  // Sudden braking or changing which foot gathers must not flip the
  // counter-rotation of the shoulders in a single frame.
  m.twist ??= o.twist;
  m.twist += clamp(o.twist - m.twist, -2.05 * elapsed, 2.05 * elapsed);
  o.twist = m.twist;
  if (x.strap) {
    // Keep hold of the strap through a pause.
    o.hands[0] = [o.hip[0] - .14 * J.s, 1.24 * J.s, -.205 * J.s];
    o.handDir ||= [null, null];
    o.handDir[0] = [.4, .9, -.1];
    o.palm ||= [null, null];
    o.palm[0] = [.2, 0, 1];
    o.elbow = [[-.6, -.8, .1], Array.isArray(o.elbow[0]) ? o.elbow[1] : [.3, -.2, .95]];
  }
  if (x.rec.carry) carrying(x, o, t, idle);
  const c = Math.cos(x.h), s = Math.sin(x.h);
  o.footPitch = [0, 0];
  for (let i = 0; i < 2; i++) {
    const p = m.feet[i], e = p.e - x.e, n = p.n - x.n, a = m.swing;
    const u = a?.side === i ? clamp(a.phase / .91) : 0;
    const lift = u < 1 ? Math.sin(Math.PI * u) : 0;
    o.feet[i] = [c * e - s * n, p.y - x.y + (a?.lift || 0) * lift * J.s, -s * e - c * n];
    o.footYaw[i] = angle(x.h - p.h) + (i ? -.11 : .11);
    o.footPitch[i] = (a?.lift || 0) * 4 * Math.sin(2 * Math.PI * u) * lift;
  }
  // solve() can lower this hip to keep a leg in reach. Use the resulting
  // height as the starting point for the next rise off double support.
  if (m.hip) o.hip[1] = Math.min(o.hip[1], m.hip[1] + .42 * J.s * elapsed);
  m.hip = o.hip;
  o.planted = true;
  return o;
}

function advance(x, m, dt, height, age, burden) {
  const { J, r } = x;
  const de = x.e - m.e, dn = x.n - m.n, dist = Math.hypot(de, dn);
  const v = Math.min(3, dist / dt);
  m.v = lerp(m.v, v, Math.min(1, dt * 12));
  m.turn = lerp(m.turn, clamp(angle(x.h - m.h) / dt, -2.6, 2.6), Math.min(1, dt * 10));
  const moving = v > .065, turning = Math.abs(m.turn) > .42;
  const rhythm = (.91 + .18 * r[0]) * (1 - .085 * age - .045 * burden);
  const period = clamp(.53 - .105 * v, .25, .5) * J.s * (J.narrow || 1) * rhythm;
  if (!m.swing) {
    // Gather the trailing foot even if the root has already stopped.
    let error = 0;
    if (!moving) for (let i = 0; i < 2; i++) {
      const a = place(x, i), p = m.feet[i];
      const d = Math.hypot(p.e - a.e, p.n - a.n) + .09 * Math.abs(angle(p.h - x.h));
      if (d > error) { error = d; m.next = i; }
    }
    if (moving || error > (turning ? .025 : .052) * J.s) {
      const side = m.next, from = m.feet[side];
      m.swing = { side, from, phase: 0, target: place(x, side), lift: 0 };
    }
  }
  const a = m.swing;
  if (a) {
    const support = m.feet[1 - a.side];
    // Shorten the first step, and hurry a landing if the path accelerates
    // unexpectedly. Reserve the last fraction for double support.
    const back = dist > 0 ? ((x.e - support.e) * de + (x.n - support.n) * dn) / (dist * J.s) : 0;
    const length = (.48 + .09 * r[9] - .055 * age) * J.s;
    const duration = moving ? Math.min(period, length / v) : .29 + .06 * r[6];
    a.phase = Math.min(1, a.phase + Math.min(Math.max(dt / duration, ss(.17, .33, back) - a.phase), dt * 5.5));
    const p = a.phase, f = ss(0, .91, p);
    const lead = Math.min(.285 * J.s, v * (duration * .58 + dt * .4)) * ss(.08, .68, v);
    const reach = Math.min(lead + v * duration * Math.max(0, .91 - p),
      Math.max(0, (.565 - back) * J.s));
    const k = dist ? reach / dist : 0;
    const end = place(x, a.side, de * k, dn * k, x.h + m.turn * duration * (.91 - p));
    const track = ss(.9, .56, p);
    for (const key of ['e', 'n', 'y']) a.target[key] = lerp(a.target[key], end[key], track);
    a.target.h += angle(end.h - a.target.h) * track;
    a.lift = lerp(a.lift, .033 + .052 * ss(.12, 1.1, v), track);
    const { from, target } = a;
    if (p >= .91 && !a.landed) {
      ground(target, x, height);
      a.landed = true;
    }
    m.feet[a.side] = { e: lerp(from.e, target.e, f), n: lerp(from.n, target.n, f),
      h: from.h + angle(target.h - from.h) * f, y: lerp(from.y, target.y, f) };
    m.u = (a.side ? 0 : .5) + .5 * p;
    if (p === 1) { m.next = 1 - a.side; m.swing = null; }
  }
  m.e = x.e; m.n = x.n; m.h = x.h;
}
