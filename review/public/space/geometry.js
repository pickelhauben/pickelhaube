import { buildShip } from './ship.js';
// Pure geometry, no library. Y-up, metres. buildGeometry(spec, 'wide'|'phone') -> { backdrop, rings, dust }
export function ringPoint(r, t) {
  const rad = d => d * Math.PI / 180;
  let x = Math.cos(t) * r.a, y = Math.sin(t) * r.b, z = 0;
  [y, z] = [y * Math.cos(-rad(r.pitch)) - z * Math.sin(-rad(r.pitch)), y * Math.sin(-rad(r.pitch)) + z * Math.cos(-rad(r.pitch))];
  [x, z] = [x * Math.cos(rad(r.yaw)) + z * Math.sin(rad(r.yaw)), -x * Math.sin(rad(r.yaw)) + z * Math.cos(rad(r.yaw))];
  [x, y] = [x * Math.cos(rad(r.roll)) - y * Math.sin(rad(r.roll)), x * Math.sin(rad(r.roll)) + y * Math.cos(rad(r.roll))];
  return [x + r.centre[0], y + r.centre[1], z + r.centre[2]];
}
export const discPoint = (D, r, th) => { const x = Math.cos(th) * r, z = Math.sin(th) * r; return [x, D.height - D.tilt * z + D.roll * x, z]; };
export function ellipsoid(o, nu = 40, nv = 24) { const P = [], N = [];
  const v = (i, j) => { const a = i / nu * Math.PI * 2, b = j / nv * Math.PI - Math.PI / 2, n = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
    P.push(...n.map((c, k) => o.centre[k] + c * o.radius[k])); const m = n.map((c, k) => c / o.radius[k]), l = Math.hypot(...m); N.push(...m.map(c => c / l)); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) v(i + a, j + b);
  return { position: new Float32Array(P), normal: new Float32Array(N) }; }
// radial profile of the ring system, inner to outer: broad bands, fine lanes, dark gaps. RGBA8, sRGB colour, alpha = density
export function ringProfile(spec) {
  const W = 4096, out = new Uint8Array(W * 4), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  let seed = 1234567; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = n => { const v = Array.from({ length: n + 2 }, rnd); return u => { const x = u * n, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return v[i] + (v[i + 1] - v[i]) * s; }; };
  const n1 = noise(38), n2 = noise(140), n3 = noise(520), n4 = noise(1500), sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // [start, end, density, colour] in profile units
  const bands = [[0.000, 0.030, 0.90, 'ivory'], [0.038, 0.066, 0.55, 'gold'], [0.074, 0.165, 0.95, 'ivory'], [0.172, 0.215, 0.60, 'gold'],
    [0.232, 0.345, 0.88, 'gold'], [0.352, 0.385, 0.40, 'bronze'], [0.400, 0.500, 0.72, 'ivory'], [0.522, 0.605, 0.66, 'gold'], [0.618, 0.640, 0.60, 'bronze'],
    [0.665, 0.790, 0.55, 'moss'], [0.812, 0.835, 0.55, 'gold'], [0.855, 0.970, 0.36, 'moss']];
  // narrow dark lanes (start, width, depth), unevenly spaced, and broad faint lanes where the dust thins to a veil
  const lanes = Array.from({ length: 74 }, () => [rnd(), 0.0007 + 0.0028 * rnd() ** 2, 0.55 + 0.4 * rnd()]), faint = [[0.118, 0.014], [0.276, 0.022], [0.452, 0.012], [0.565, 0.018], [0.74, 0.03]];
  for (let i = 0; i < W; i++) { const u = (i + 0.5) / W; let d = 0, c = rgb(spec.color.moss);
    for (const [a, b, k, name] of bands) { const e = sm(a, a + 0.006, u) * (1 - sm(b - 0.008, b, u)); if (e * k > d) { d = e * k; c = rgb(spec.color[name]); } }
    d = Math.max(d, 0.11 * (1 - u)) * (0.45 + 0.75 * n1(u)) * (0.6 + 0.65 * n2(u)) * (0.62 + 0.76 * n3(u)) * (0.55 + 0.9 * n4(u)) * (1 - sm(0.9, 1, u));
    for (const [a, w, k] of lanes) d *= 1 - k * sm(a - 0.0004, a, u) * (1 - sm(a + w, a + w + 0.0004, u));
    for (const [a, w] of faint) d *= 1 - 0.68 * sm(a - 0.006, a + 0.004, u) * (1 - sm(a + w - 0.004, a + w + 0.006, u));
    const lum = 0.8 + 0.3 * n2(1 - u);
    out.set([...c.map(v => Math.min(255, Math.round(v * lum))), Math.round(Math.max(0, Math.min(1, d)) * 255)], i * 4); }
  return out;
}
const lin = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
/** ring settings for a layout; lod 'lite' uses fewer, denser layers and fewer grains */
export function discFor(spec, layout, lod = 'full') {
  const D = { ...spec.layouts[layout].disc };
  if (lod === 'lite') { const l = spec.lod.lite[layout]; D.alpha = 1 - (1 - D.alpha) ** (D.layers / l.layers * 0.8); for (const k of ['layers', 'motes', 'grains', 'streaks', 'near', 'stars']) D[k] = l[k]; }
  return D;
}
export function buildGeometry(spec, layout = 'wide', lod = 'full') {
  const L = spec.layouts[layout], c = spec.color;
  // backdrop: unlit vertex-coloured sheet with two soft off-centre glows
  const nx = 72, ny = 80, X = 80, Y = 70, z = -30, P = [], C = [];
  const deep = lin(c.deep), top = lin(c.top), low = lin(c.low), g1 = lin(c.glowGreen), g2 = lin(c.glowWarm);
  const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const wide = layout === 'wide';
  const colour = (x, y) => { let k = mix(low, top, sm((y + 4) / 18)); k = mix(k, deep, sm((-y - 6) / 14));
    const glow = (cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
    k = mix(k, g1, 0.85 * glow(wide ? -5 : -2.5, wide ? 2.5 : 5, wide ? 11 : 6, wide ? 6.5 : 9));
    k = mix(k, g2, 0.8 * glow(wide ? 7 : 3.5, wide ? -4.5 : -8, wide ? 9 : 6, wide ? 4.5 : 6));
    return mix(k, deep, sm((Math.abs(x) - (wide ? 7 : 3)) / (wide ? 16 : 12))); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x0 = -X + 2 * X * i / nx, x1 = -X + 2 * X * (i + 1) / nx, y0 = -Y + 2 * Y * j / ny, y1 = -Y + 2 * Y * (j + 1) / ny;
    for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) { P.push(x, y, z); C.push(...colour(x, y), 1); } }
  const backdrop = { position: new Float32Array(P), color: new Float32Array(C) };
  // secondary arcs: partial soft ribbons, tapered at both ends
  const rings = L.rings.map(r => { const N = 120, position = [], tangent = [], data = [];
    const at = i => { const s = i / N, t = (r.span[0] + (r.span[1] - r.span[0]) * s) * Math.PI * 2, p = ringPoint(r, t), q = ringPoint(r, t + 0.002);
      const d = q.map((v, k) => v - p[k]), l = Math.hypot(...d), blur = Math.max(0, Math.abs(p[2]) - 1.2), half = r.width * (1 + blur * (p[2] > 0 ? 1.2 : 0.2));
      return { p, t: d.map(v => v / l), half: half * 1.9, alpha: r.alpha * Math.pow(r.width / half, 0.55) * Math.pow(Math.sin(Math.PI * s), 0.8), s }; };
    for (let i = 0; i < N; i++) { const a = at(i), b = at(i + 1);
      for (const [v, side] of [[a, -1], [b, -1], [b, 0], [a, -1], [b, 0], [a, 0], [a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) {
        position.push(...v.p); tangent.push(...v.t); data.push(side, v.s, v.half, v.alpha); } }
    return { name: r.name, position: new Float32Array(position), tangent: new Float32Array(tangent), data: new Float32Array(data) }; });
  // dust: three depth bands. Far = small and dim, near = few, large and very faint (out of focus)
  let seed = spec.particles.seed; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dp = [], dd = [], W = wide ? 1 : 0.45, H = wide ? 1 : 1.7;
  const band = (n, z0, z1, rx, ry, s0, s1, a0, a1) => { for (let i = 0; i < n; i++) { let x, y;
    do { x = (rnd() * 2 - 1) * rx * W; y = (rnd() * 2 - 1) * ry * H; } while ((x / (2.2 * W)) ** 2 + (y / (2.6 * H)) ** 2 < 1);
    const k = rnd() ** 2.2; dp.push(x, y, z0 + rnd() * (z1 - z0)); dd.push(s0 + (s1 - s0) * k, a0 + (a1 - a0) * rnd(), rnd() < 0.3 ? 1 : 0); } };
  band(spec.particles.far, -22, -8, 17, 9, 0.025, 0.09, 0.18, 0.5);
  band(spec.particles.middle, -6, 1, 7, 4, 0.018, 0.06, 0.2, 0.65);
  band(spec.particles.near, 1.5, 3.2, 3.6, 2.2, 0.07, 0.24, 0.05, 0.14);
  // the ring: stacked annuli give it thickness. Radius grows geometrically, so bands widen with distance
  const D = discFor(spec, layout, lod), profile = ringProfile(spec), NA = 200, NR = 12, disc = { position: [], uv: [], layer: [] };
  const rad = k => D.inner * Math.pow(D.outer / D.inner, k);
  const lift = (l, r) => (l - (D.layers - 1) / 2) / Math.max(1, D.layers - 1) * D.thickness * Math.min(1.6, 0.35 + r / 9);
  const vert = (l, j, i) => { const k = j / NR, th = i / NA * Math.PI * 2, r = rad(k), p = discPoint(D, r, th); p[1] += lift(l, r); disc.position.push(...p); disc.uv.push(k, i / NA); disc.layer.push(l / Math.max(1, D.layers - 1)); };
  for (let l = 0; l < D.layers; l++) for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) vert(l, j + a, i + b);
  // motes: grains through the thickness of the ring, placed where the profile is dense
  const mp = [], md = [], gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  while (md.length / 3 < D.motes) { const k = Math.pow(rnd(), 1.15) * 0.82, r = rad(k);
    if (rnd() > profile[Math.floor(k * 4095) * 4 + 3] / 255 + 0.08) continue;
    const p = discPoint(D, r * (1 + (rnd() - 0.5) * 0.05), rnd() * Math.PI * 2); p[1] += gauss() * D.thickness * Math.min(2.2, 0.5 + r / 9);
    if (Math.abs(p[0]) < 1.4 && Math.abs(p[2]) < 1.3 && p[1] > -1.7 && p[1] < 1.5) continue;
    mp.push(...p); md.push(0.007 + 0.03 * Math.pow(rnd(), 3) + r * 0.0012, 0.14 + 0.5 * Math.pow(rnd(), 2), rnd() < 0.55 ? 1 : 0); }
  // grains: the body of the ring is individual points. Dense lanes get most of them, true gaps get none
  const gp = [], gd = [], h = spec.hologramClearance, clear = p => p.every((v, a) => v > h.min[a] - 0.15 && v < h.max[a] + 0.15);
  const dens = k => profile[Math.min(4095, Math.floor(k * 4095)) * 4 + 3] / 255;
  const height = r => D.thickness * Math.min(1.5, 0.3 + r / 10);
  const push = (p, size, alpha, tone) => { if (!clear(p)) { gp.push(...p); gd.push(size, alpha, tone); } };
  const target = D.grains;
  while (gd.length / 3 < target) { const k = Math.pow(rnd(), 1.7) * 0.74, th = rnd() * Math.PI * 2, d = dens(k), r = rad(k);
    // the uneven, loosely spiral density is applied in the shader, so orbiting never winds it up
    if (d < 0.14 || rnd() > d * d * 1.2) continue;
    const p = discPoint(D, r * (1 + gauss() * 0.012), th); p[1] += gauss() * height(r) * (rnd() < 0.86 ? 0.2 : 0.75);
    push(p, 0.009 + 0.016 * Math.pow(rnd(), 4) + r * 0.0012, 0.35 + 0.65 * Math.pow(rnd(), 2), Math.max(0, Math.min(1, 0.45 - k * 0.6 + (rnd() - 0.5) * 0.7))); }
  const into = (p, size, alpha, tone) => { if (!clear(p)) { mp.push(...p); md.push(size, alpha, tone); } }; // streaks and near grains travel with the motes
  // streaks: short orbital trails of particles around eye level, close to the camera
  const eyeY = L.eyeY;
  for (let i = 0; i < D.streaks; i++) { const r = 2.6 + 8 * Math.pow(rnd(), 1.3), th = rnd() * Math.PI * 2, y = eyeY + gauss() * 0.9 - 0.35, len = (0.12 + 0.5 * rnd()) / r, a = 0.12 + 0.3 * rnd(), tone = rnd();
    for (let j = 0; j < 30; j++) { const p = discPoint(D, r, th + len * j / 29); p[1] = y + D.roll * p[0] * 0.4 + gauss() * 0.025; p[0] += gauss() * 0.02; into(p, 0.006 + 0.004 * rnd(), a * 0.4 * Math.sin(Math.PI * (j + 0.5) / 30), tone); } }
  // near grains: a few larger soft ones between the camera and the sculpture
  for (let i = 0; i < D.near; i++) { const th = rnd() * Math.PI * 2, r = 2.2 + 3.4 * rnd(); into([Math.cos(th) * r, eyeY + gauss() * 1.1 - 0.2, Math.sin(th) * r], 0.012 + 0.03 * Math.pow(rnd(), 3), 0.1 + 0.3 * rnd(), rnd()); }
  // star sky: far behind everything, gathered along the nebula. tone 2..3 marks a star (warm to cool)
  const B = spec.nebula[layout], ca = Math.cos(B.angle), sa = Math.sin(B.angle);
  for (let i = 0; i < D.stars; i++) { const z = -90 - rnd() * 60, k = 5.2 - z, f = k / 35; let x, y;
    if (rnd() < 0.55) { const u = (rnd() * 2 - 1) * 48, v = gauss() * B.width * 1.25; x = (B.centre[0] + ca * u - sa * v) * f; y = (B.centre[1] + sa * u + ca * v) * f; }
    else { x = (rnd() * 2 - 1) * 150; y = -45 + rnd() * 140; }
    const m = Math.pow(rnd(), 9); dp.push(x, y, z); dd.push(0.13 + 0.5 * m, 0.3 + 0.65 * rnd() ** 2 + 0.4 * m, 2 + rnd()); }
  return { ship: buildShip(spec, layout), grains: { position: new Float32Array(gp), data: new Float32Array(gd) }, backdrop, rings, dust: { position: new Float32Array(dp), data: new Float32Array(dd) }, profile,
    disc: { position: new Float32Array(disc.position), uv: new Float32Array(disc.uv), layer: new Float32Array(disc.layer) }, motes: { position: new Float32Array(mp), data: new Float32Array(md) },
    occluder: ellipsoid(spec.occluder) };
}
