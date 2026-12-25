// The distant vessel and the Moon beside it. The vessel is built in local units (about 1 across each wing), then scaled and placed.
// Every solid is a closed prism between two outlines. Returned arrays, per vertex:
//   normal; glow (above 0: emits light); move (when the pillar slides); local (across, up, seed) for the surface cuts.

/** collects solids. shape(fn) fills it in local space */
function solids() {
  const P = [], N = [], G = [], M = [], Q = [];
  const face = (pts, inside, glow, move, tag) => { const [a, b, c] = pts, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n); if (l < 1e-12) return;
    if (n.reduce((s, v, i) => s + v * (a[i] - inside[i]), 0) < 0) n = n.map(v => -v);
    for (let k = 1; k + 1 < pts.length; k++) for (const p of [pts[0], pts[k], pts[k + 1]]) { P.push(...p); N.push(...n.map(v => v / l)); G.push(glow); M.push(move); Q.push(...tag(p)); } };
  // prism between outlines a and b, which have the same number of points
  const prism = (a, b, { glow = 0, move = 0, tag = p => p, caps = true } = {}) => { const all = [...a, ...b], mid = [0, 1, 2].map(i => all.reduce((s, p) => s + p[i], 0) / all.length);
    a.forEach((_, k) => { const m = (k + 1) % a.length; face([a[k], a[m], b[m], b[k]], mid, glow, move, tag); }); if (caps) { face(a, mid, glow, move, tag); face(b, mid, glow, move, tag); } };
  return { P, N, G, M, Q, prism };
}

// lengths follow a ruler: every eighth element is longest, then every fourth, then every second. Nothing is random.
const rule = k => k % 8 === 0 ? 1 : k % 4 === 0 ? 0.62 : k % 2 === 0 ? 0.34 : 0.12;
const phaseOf = (k, d) => (k * 0.045 + d * 0.33) % 1; // neighbours move one after another, as a wave

/** one upright pillar from y0 to y1, a diamond in plan, both ends cut to a point toward the centre line */
function pillar(o, x, y0, y1, r, z, move, seed, c0 = 1.4, c1 = 1.4) { const s = Math.sign(x) || 1, ring = (y, cut) => [[x - r, y + cut * (1 + s), z], [x, y + cut, z + r], [x + r, y + cut * (1 - s), z], [x, y + cut, z - r]]; o.prism(ring(y0, r * c0), ring(y1, -r * c1), { move, tag: p => [p[0], p[1], seed] }); }

/** upright pillars on both sides of one lit slit; wings step down by the ruler, keel to a needle. The halves are exact mirrors */
function vessel(o) {
  const C = 17; for (let d = 0; d < 2; d++) for (let c = 0; c < C; c++) { const u = c / (C - 1), x = 0.055 + (c + d * 0.5) * 0.062, z = d ? -0.03 : 0.04 * (1 - u), move = phaseOf(c, d);
    const down = 0.045 + 1.10 * Math.pow(1 - u, 4.5) + 0.16 * (1 - u) + 0.10 * rule(c) * (1 - 0.5 * u), up = 0.035 + 0.42 * Math.pow(1 - u, 3) + 0.06 * rule(c); for (const s of [1, -1]) pillar(o, s * x, -(down - d * 0.05), up - d * 0.03, d ? 0.020 : 0.026, z, move, c + d * 50); }
  const slit = y => 0.95 * Math.exp(-(((y + 0.40) / 0.45) ** 2)) + 0.03; for (let k = 0; k < 30; k++) { const a = -1.22 + 1.66 * k / 30, b = a + 1.66 / 30, q = y => [[-0.022, y, 0.035], [0.022, y, 0.035], [0.022, y, 0.025], [-0.022, y, 0.025]]; o.prism(q(a), q(b), { glow: slit((a + b) / 2), caps: false }); }
}

/** world-space arrays for the vessel, plus its centre and scale for the shader, and the Moon's place and radius */
export function buildShip(spec, layout) {
  const L = spec.ship[layout], o = solids(); vessel(o);
  return { centre: L.position, scale: L.scale, moon: { centre: L.moon.map((v, a) => v * L.scale + L.position[a]), radius: spec.ship.moon.radius * L.scale },
    position: new Float32Array(o.P.map((v, i) => v * L.scale + L.position[i % 3])), normal: new Float32Array(o.N), glow: new Float32Array(o.G), move: new Float32Array(o.M), local: new Float32Array(o.Q) };
}
/** plain numbers for the uniforms, so Three.js and the preview set the same ones. The scene light lights both */
export function shipUniforms(spec, ship) { const S = spec.ship; return { uPeriod: S.period, uGlide: S.glide * ship.scale, uScale: ship.scale, uHazeAmount: S.hazeAmount, uLight: S.light }; }
export function moonUniforms(spec, ship) { const l = Math.hypot(...spec.ship.light); return { uMoon: ship.moon.centre, uRadius: ship.moon.radius, uToLight: spec.ship.light.map(x => x / l) }; }
