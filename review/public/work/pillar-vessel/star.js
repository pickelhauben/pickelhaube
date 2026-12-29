// The Unity Star as a building: an upright diamond in front of a lying one, with a smaller diamond cut through it as the doorway.
// Everything is drawn in one quarter (x and y from 0 up, measured from the star's centre) and set in four quarters. Metres.
/** shares of the star's full height, measured from the logo (unity_star_spec.json). Do not change */
export const UNITY = { a: .2348, h: .5, A: .485, B: .2029, w: .1316, v: .2531 };
export const STONE = 0, BRONZE = 1, STEEL = 13, BRASS = 14, COAL = 15, DARK = 18;
/** the sizes of one star of full height H */
export function size(H) { const o = {}; for (const k in UNITY) o[k] = UNITY[k] * H; const l = Math.hypot(o.w, o.v); o.n = [o.v / l, o.w / l]; o.e = [-o.w / l, o.v / l]; o.P = o.w * o.v / l; return o; } // n: square to the door's edge, e: along it, P: centre to edge

// ---- flat shapes in (x, y) ----
/** the part of a convex shape where x * a + y * b <= c */
export function clip(poly, a, b, c) { const out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], d = p[0] * a + p[1] * b - c, e = q[0] * a + q[1] * b - c; if (d <= 1e-9) out.push(p); if (d < -1e-9 && e > 1e-9 || d > 1e-9 && e < -1e-9) { const t = d / (d - e); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; }
/** the same shape with every side moved in by d; null when nothing is left */
export function inset(poly, d) { const n = poly.length, m = poly.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]), L = poly.map((p, i) => { const q = poly[(i + 1) % n]; let a = q[1] - p[1], b = p[0] - q[0]; const l = Math.hypot(a, b); a /= l; b /= l; let c = a * p[0] + b * p[1]; if (a * m[0] + b * m[1] > c) { a = -a; b = -b; c = -c; } return [a, b, c - d]; });
  const out = L.map((l, i) => { const k = L[(i + n - 1) % n], D = k[0] * l[1] - k[1] * l[0]; return [(k[2] * l[1] - k[1] * l[2]) / D, (k[0] * l[2] - k[2] * l[0]) / D]; }); return out.every(p => L.every(l => p[0] * l[0] + p[1] * l[1] <= l[2] + 1e-4)) ? out : null; }
/** drops corners that fall together */
export const tidy = poly => poly.filter((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .02; });

/** drawing tools for one star. put(a, b, c, d, code, open, sun) takes four points [x, y, z] in the world */
export function kit(put, cy, H) { const D = size(H), QUARTERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; let q = QUARTERS[0]; const tone = () => q[1] > 0 ? q[0] > 0 ? 1.3 : .95 : q[0] > 0 ? .85 : .6; // the four quarters are lit a little differently, like the star's own four facets
  const at = p => [p[0] * q[0], cy + p[1] * q[1], p[2]], face4 = (a, b, c, d, code, open = 200, sun = 95) => put(at(a), at(b), at(c), at(d), code, open, sun * tone());
  const fan = (poly, z, code, open, sun) => { for (let i = 1; i < poly.length - 1; i++) face4([...poly[0], z(...poly[0])], [...poly[i], z(...poly[i])], [...poly[i + 1], z(...poly[i + 1])], [...poly[i + 1], z(...poly[i + 1])], code, open, sun); };
  /** a stepped panel: walks in from the outline. steps = [distance in, height over the surface, material of the way there]; the last material fills the middle */
  const panel = (poly, z, steps, fill, open = 205, sun = 100) => { let p = poly, l = 0, f = z; for (const [d, lift, code] of steps) { const r = d ? inset(p, d) : p; if (!r) break; const g = (x, y) => z(x, y) + lift; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; face4([...p[i], f(...p[i])], [...p[j], f(...p[j])], [...r[j], g(...r[j])], [...r[i], g(...r[i])], code, d ? open : open * .6, sun); } p = r; l = lift; f = g; } if (fill !== null) fan(p, f, fill, open, sun); return p; };
  /** the edge of a slab, in bands from front to back: bands = [[share of the thickness, material], ...] */
  const edge = (poly, z0, z1, bands, open = 120) => { for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; let t = 0; for (const [k, code] of bands) { const m = (p, u) => z0(...p) + (z1(...p) - z0(...p)) * u; face4([...a, m(a, t)], [...b, m(b, t)], [...b, m(b, k)], [...a, m(a, k)], code, open, 60); t = k; } } };
  /** a box along a line on the face: w wide, from z0 to z1 (numbers), a and b in (x, y) */
  const bar = (a, b, w, z0, z1, code, open = 215, sun = 110) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2], c = [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], za = p => typeof z1 === 'function' ? z1(...p) : z1, zb = p => typeof z0 === 'function' ? z0(...p) : z0; face4(...c.map(p => [...p, za(p)]), code, open, sun); face4(...c.map(p => [...p, zb(p)]), code, open * .5, 30); for (let i = 0; i < 4; i++) { const p = c[i], r = c[(i + 1) % 4]; face4([...p, zb(p)], [...r, zb(r)], [...r, za(r)], [...p, za(p)], code, open * .8, sun * .8); } };
  /** a point of the upright diamond's band: f 0 at the doorway, 1 at the outer edge; s 0 at the side corner, 1 at the tip */
  const on = (f, s) => { const x = D.w + f * (D.a - D.w), y = D.v + f * (D.h - D.v); return [x * (1 - s), y * s]; };
  /** the frame: a profile of [f, z, material of the way there, openness] carried from the side corner to the tip, in blocks with sunk joints */
  const frame = (path, blocks, joint = .6, sink = .55, code = COAL) => { const len = Math.hypot(D.w, D.v) * 1.5, j = joint / len, cut = [0]; for (let i = 1; i < blocks; i++) cut.push(i / blocks - j / 2, i / blocks + j / 2); cut.push(1);
    const low = path.map(([f, z, c, o]) => { const s = z > path[0][1] + .1 && f > .001 ? sink : 0; return [f, z - s, c, o]; }), P = (r, i, s) => [...on(r[i][0], s), r[i][1]];
    for (let k = 0; k < cut.length - 1; k++) { const deep = k % 2, r = deep ? low : path, s0 = cut[k], s1 = cut[k + 1]; for (let i = 1; i < path.length; i++) { const o = path[i][3] ?? 200; face4(P(r, i - 1, s0), P(r, i - 1, s1), P(r, i, s1), P(r, i, s0), deep && path[i][2] !== BRASS ? code : path[i][2], deep ? o * .6 : o, 100); if (deep) for (const s of [s0, s1]) face4(P(path, i - 1, s), P(path, i, s), P(low, i, s), P(low, i - 1, s), code, o * .5, 60); } } };
  /** nested outlines of the same diamond that step back into the wall and close it up to the old opening */
  const echo = (ks, zs, X, Y, codes, open = 150) => { const lim = p => clip(clip(p, 1, 0, X), 0, 1, Y), cutLine = k => { let a = [k * D.a, 0], b = [0, k * D.h]; const t = (p, r, i, c) => { if (p[i] > c) { const u = (p[i] - c) / (p[i] - r[i]); return [p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u]; } return p; }; if (k * D.a > X && k * D.h * (1 - X / (k * D.a)) > Y) return null; a = t(a, b, 0, X); b = t(b, a, 1, Y); return [a, b]; };
    for (let i = 0; i < ks.length - 1; i++) { const k0 = ks[i], k1 = ks[i + 1], p = tidy(lim([[k0 * D.a, 0], [k1 * D.a, 0], [0, k1 * D.h], [0, k0 * D.h]])); if (p.length < 3) continue; const o = open * (1 - i * .06); fan(p, () => zs[i], codes[i % codes.length], o, 80); const l = cutLine(k1); if (l && i < zs.length - 1) { const [a, b] = l; face4([...a, zs[i]], [...b, zs[i]], [...b, zs[i + 1]], [...a, zs[i + 1]], STONE, o * .8, 70); bar(a, b, .8, zs[i] - 1, zs[i] + .35, i % 2 ? BRONZE : DARK, 200, 100); } } };
  /** one lying arm: the part of the lying diamond that the upright one leaves open */
  const armShape = () => { const { a, h, A, B } = D, x = (h - B) / (h / a - B / A), y = h - h / a * x; return [[a, 0], [A, 0], [x, y]]; };
  return { D, QUARTERS, turn(i) { q = QUARTERS[i]; return q; }, at, face4, fan, panel, edge, bar, on, frame, echo, armShape }; }
