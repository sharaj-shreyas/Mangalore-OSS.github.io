// The street's own measure for street.js and build.js, as in place.json: s metres north along the middle of the divider from Honnakatte junction (this place starts at 158), t metres to the right (east) of it.
// The corners are the lamp posts on the divider, sighted from Street View positions of 2022, 2023 and 2025. The first ones are the same as in ../honnakatte/line.js, so that both places meet. Metres of the scene: [e, n].
const A = [[-4302.85, 10195.22], [-4309.3, 10213.1], [-4329, 10267.7], [-4337.7, 10296], [-4344.1, 10319.7], [-4352, 10352.1], [-4364, 10408], [-4368.35, 10438.2], [-4372.05, 10466.5], [-4375.6, 10495], [-4379.4, 10524.9], [-4382.9, 10552.2]];
const PARTS = A.slice(1).map((q, i) => { const p = A[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, l, u: [(q[0] - p[0]) / l, (q[1] - p[1]) / l] }; }); PARTS.reduce((s, q) => (q.from = s, s + q.l), 0);
const part = (s) => PARTS.find((q) => s <= q.from + q.l) || PARTS.at(-1);
export const place = (s, t) => { const { p, u, from } = part(s), d = s - from; return [p[0] + u[0] * d + u[1] * t, p[1] + u[1] * d - u[0] * t]; };
/** Turn of the scene that makes -z look along the road at s. */
export const north = (s) => { const { u } = part(s); return Math.atan2(-u[0], u[1]); };
/** The same as a compass direction. */
export const compass = (s) => { const { u } = part(s); return (Math.atan2(u[0], u[1]) * 180 / Math.PI + 360) % 360; };
