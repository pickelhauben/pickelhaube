// The rhythm of the core and the paths of its fire. One unit is the core's radius, 34 m.
export const ROUND = 23, BEAT = 4.6, START = [8, 8.55, 8.95, 9.3, 9.6, 9.85], RUN = 1.7, BODY = 1.45;
const { sin, cos, exp, PI, max, min, hypot } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rnd = n => { const v = Math.abs(sin(n * 12.9898) * 43758.5453); return v - Math.floor(v); };
const norm = v => { const l = hypot(...v); return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** one snake: where it breaks out, which way it goes, how it winds */
export function snake(seed, from, len = 3.1) { const q = k => rnd(seed * 7.31 + k * 3.17 + 1.7), a = q(1) * 2 * PI, p = from || norm([cos(a) * (.35 + q(2)), (q(3) - .5) * 1.5, sin(a) * .5 + .45]), b = q(4) * 2 * PI, u = norm(cross(p, [.13, 1, .21])), v = cross(p, u), t = norm(u.map((x, i) => x * cos(b) + v[i] * sin(b)));
  return { p, t, n: cross(p, t), len: len + q(5) * .7, w: [.32 + q(6) * .22, 2.1 + q(7) * 1.2, q(8) * 6.28] }; }
export const lift = x => .4 * sin(PI * x) * (.56 + .44 * cos(4 * PI * x)) - .15 * (exp(-((x / .06) ** 2)) + exp(-(((1 - x) / .06) ** 2)));
export function at(s, u) { const x = clamp(u / s.len), side = s.w[0] * (sin(s.w[1] * u + s.w[2]) - sin(s.w[2])) * sin(PI * x) ** .5; return norm(s.p.map((c, i) => c * cos(u) + s.t[i] * sin(u) + s.n[i] * side)); }
/** distance the head has gone t seconds after it broke out: quick at first, never quite even */
export const head = (s, t) => (s.len + BODY) * clamp(t / RUN) ** .86;
/** the swell the fire makes twice in each beat, 0 to 1 */
export const pump = t => { const x = ((t % BEAT) + BEAT) % BEAT; return exp(-(((x - .5) / .34) ** 2)) + .55 * exp(-(((x - 1.25) / .42) ** 2)); };
/** how hard the fire pushes at the shell */
export const press = r => ease(4.4, 8, r) * (1 - ease(9.9, 12.5, r));
/** the fire that wanders under the metal while the core is calm */
export const under = t => norm([sin(t * .43) + .35 * sin(t * 1.1 + 1), .75 * sin(t * .31 + 2) + .25 * sin(t * .83), cos(t * .37) * .7 + .75]);

/** how the core hangs in its field: it drifts, turns, breathes, and is thrown back by each strike */
export const turn = t => [.16 * sin(t * .23) + .05 * sin(t * .71), t * .055 + .25 * sin(t * .17), .15 * sin(t * .19 + 1.3) + .04 * sin(t * .83)];
export function pose(t, alive, dirs) { const r = ((t % ROUND) + ROUND) % ROUND, o = [.07 * sin(t * .37) + .03 * sin(t * .91 + 2), .085 * sin(t * .52 + .6) + .03 * sin(t * 1.13), .06 * sin(t * .29 + 4)]; let big = 1 + .03 * pump(t) + .085 * press(r); const p = press(r); o[0] += .007 * p * sin(t * 31); o[1] += .007 * p * sin(t * 37 + 1);
  alive.forEach(([, , e], i) => { if (e < 0) return; const k = .11 * exp(-e * 1.5) * sin(min(e * 5.5, 6 * PI)); dirs[i].forEach((d, j) => { o[j] -= d * k; }); big += .05 * exp(-e * 2.4) * sin(e * 7); }); return { o, big }; }
