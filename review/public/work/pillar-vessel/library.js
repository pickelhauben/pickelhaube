// The Reference Library: the second bank of the middle ring, right of the gate. The seven columns and the band above them are the ship's own.
// Proposed here: a deck hung in front of them, a walkway from the first bank, six bookcases in the six openings between the columns, five galleries, and one lectern.
// Every bookcase is the same shelf module drawn many times (one instanced mesh). The books on it are drawn by the material; none of them is a record.
// The one real book is the catalog on the lectern, and its rows are in credits.js.
import * as THREE from 'three';
const rad = d => d * Math.PI / 180;
export const LIB = {
  id: 'reference-library', a0: 38.4, a1: 69.4, r0: 668, r1: 690.2, deck: -85.38, face: 689.4, top: -52.7,
  bays: [42.75, 47.25, 51.75, 56.25, 60.75, 65.25], columns: [40.5, 45, 49.5, 54, 58.5, 63, 67.5],
  wide: 40, tier: 5.2, tiers: 6, plinth: 1, across: 10, book: 2 /* the bay the lectern stands in front of */, out: 13.5, link: [32.05, 38.4, 670.5, 676.5]
};
const ring = (deg, r, y) => new THREE.Vector3(r * Math.sin(rad(deg)), y, r * Math.cos(rad(deg)));
/** a bay's own axes: o on the front of the bookcase at deck height, t along it, n out of the ship (into the case) */
export function bay(i) { const c = rad(LIB.bays[i]); return { o: ring(LIB.bays[i], LIB.face, LIB.deck), t: new THREE.Vector3(Math.cos(c), 0, -Math.sin(c)), n: new THREE.Vector3(Math.sin(c), 0, Math.cos(c)), deg: LIB.bays[i] }; }
export const at = (b, u, y, w) => b.o.clone().addScaledVector(b.t, u).addScaledVector(b.n, w).setY(LIB.deck + y);
/** the lectern and the view of it, in the shape the other stands use */
export function places() { const b = bay(LIB.book), c = at(b, 0, 1.25, -LIB.out); return { 'master-catalog': { centre: c.toArray(), front: b.n.clone().negate().toArray(), w: 1.6, h: 1.1, planned: false, deg: b.deg, book: true } }; }
export const HOME = ring(54, 680, -80).toArray();
/** people, for scale: [degrees, radius, height above the deck, turn, walking] */
export const PEOPLE = [[39.6, 675, 0, 1.2, 1], [43.2, 681, 0, -.4, 0], [46.1, 672.5, 0, 2.6, 1], [50.9, 684.5, 0, .2, 0], [53.4, 677, 0, -1.9, 0], [57.2, 671, 0, 1.4, 1], [61.4, 683, 0, .5, 0], [66.3, 676, 0, -2.2, 1],
  [47.6, 688.3, 6.2, .3, 0], [56, 688.3, 11.4, -.2, 0], [60.2, 688.3, 6.2, 1.5, 1], [51.3, 688.3, 16.6, .1, 0], [43.3, 688.3, 21.8, -.5, 0]];

// ---- building ----
function maker() { const pos = [], kind = [], shade = [], idx = []; let n = 0;
  const quad = (a, b, c, d, code, open, sun) => { for (const p of [a, b, c, d]) { pos.push(p.x, p.y, p.z); kind.push(code * 4, 0, 0, 0); shade.push(open, sun); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
  /** a block from eight corners: four below (in order round), four above */
  const block = (lo, hi, code, open = 200, sun = 70) => { quad(hi[0], hi[1], hi[2], hi[3], code, open, sun); quad(lo[3], lo[2], lo[1], lo[0], code, open * .6, sun * .4); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(lo[i], lo[j], hi[j], hi[i], code, open, sun); } };
  const done = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(kind), 4)); g.setAttribute('aShade', new THREE.BufferAttribute(new Uint8Array(shade), 2, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx); return g; };
  return { quad, block, done, get count() { return idx.length / 3; } }; }

export function build(mat) { const L = LIB, g = new THREE.Group(), M = maker(), D = L.deck;
  // a piece of ring between two angles
  const arc = (a0, a1, r0, r1, y0, y1, code, open, sun, step = .5) => { const k = Math.max(1, Math.ceil((a1 - a0) / step)); for (let i = 0; i < k; i++) { const p = a0 + (a1 - a0) * i / k, q = a0 + (a1 - a0) * (i + 1) / k; M.block([ring(p, r0, y0), ring(q, r0, y0), ring(q, r1, y0), ring(p, r1, y0)], [ring(p, r0, y1), ring(q, r0, y1), ring(q, r1, y1), ring(p, r1, y1)], code, open, sun); } };
  // a block in a bay's own axes
  const box = (b, u0, u1, y0, y1, w0, w1, code, open, sun) => M.block([at(b, u0, y0, w0), at(b, u1, y0, w0), at(b, u1, y0, w1), at(b, u0, y0, w1)], [at(b, u0, y1, w0), at(b, u1, y1, w0), at(b, u1, y1, w1), at(b, u0, y1, w1)], code, open, sun);
  const rail = (a0, a1, r, y) => { arc(a0, a1, r - .05, r + .05, y + 1.04, y + 1.12, 1, 220, 90); arc(a0, a1, r - .025, r + .025, y + .52, y + .57, 1, 220, 90); for (let a = a0; a <= a1 + 1e-6; a += .25) arc(a - .004, a + .004, r - .04, r + .04, y, y + 1.04, 1, 220, 90, 1); };
  // the deck, its edge and its rail; the walkway from the first bank
  arc(L.a0, L.a1, L.r0, L.r1, D - 1.2, D, 3, 215, 80); arc(L.a0, L.a1, L.r0 - .35, L.r0, D - 1.6, D + .12, 1, 200, 80); rail(L.a0, L.a1, L.r0 + .12, D);
  arc(L.a0 - .03, L.a0, L.link[3], L.r1, D, D + 1.1, 0, 200, 70, 1); arc(L.a1, L.a1 + .03, L.r0, L.r1, D, D + 1.1, 0, 200, 70, 1);
  arc(L.link[0], L.link[1], L.link[2], L.link[3], D - .7, D, 3, 220, 90); rail(L.link[0], L.link[1], L.link[2] + .08, D); rail(L.link[0], L.link[1], L.link[3] - .08, D);
  // six bookcases and what holds them
  const H = L.top - D, half = L.wide / 2, tierY = k => L.plinth + k * L.tier;
  L.bays.forEach((_, i) => { const b = bay(i), reach = Math.tan(rad(2.25)) * L.face;
    box(b, -half - .6, half + .6, 0, H, 0, 2.4, 0, 170, 50); // the body of the case, in the ship's stone
    box(b, -half - .9, half + .9, 0, L.plinth, -.75, 0, 0, 200, 70); box(b, -half - 1, half + 1, H - .9, H, -1.1, 0, 0, 150, 60); box(b, -half - 1, half + 1, H - 1.02, H - .9, -1.16, -1.02, 4, 255, 255);
    for (const s of [-1, 1]) box(b, s * half + (s < 0 ? -.6 : .1), s * half + (s < 0 ? -.1 : .6), L.plinth, H - .9, -.62, 0, 0, 190, 70); // the stone ends
    for (let k = 1; k < L.tiers; k++) { const y = tierY(k); box(b, -reach, reach, y - .22, y, -2.15, -.02, 6, 190, 60); box(b, -reach, reach, y - .3, y - .22, -2.13, -1.99, 4, 255, 255); // gallery and the lamp under its edge
      box(b, -reach, reach, y + 1.04, y + 1.12, -2.12, -2.02, 1, 220, 90); box(b, -reach, reach, y + .52, y + .57, -2.1, -2.04, 1, 220, 90); for (let u = -reach + .3; u < reach; u += 3) box(b, u - .04, u + .04, y, y + 1.04, -2.11, -2.03, 1, 220, 90); } });
  // the lectern: a stone foot, a sloped desk, the open book, and the step the reader stands on
  { const b = bay(L.book), w = -L.out, tilt = (u0, u1, y, w0, w1, rise, thick, code) => M.block([at(b, u0, y, w0), at(b, u1, y, w0), at(b, u1, y + rise, w1), at(b, u0, y + rise, w1)], [at(b, u0, y + thick, w0), at(b, u1, y + thick, w0), at(b, u1, y + rise + thick, w1), at(b, u0, y + rise + thick, w1)], code, 235, 120);
    box(b, -1.5, 1.5, 0, .03, w - 1.9, w + .9, 1, 220, 90); box(b, -.42, .42, .16, 1, w - .05, w + .55, 0, 220, 90); box(b, -.34, .34, 1, 1.06, w, w + .5, 1, 230, 100);
    tilt(-.78, .78, 1.02, w - .32, w + .62, .42, .06, 1); tilt(-.78, .78, 1.04, w - .36, w - .3, 0, .09, 1);
    tilt(-.68, -.012, 1.085, w - .26, w + .56, .37, .05, 9); tilt(.012, .68, 1.085, w - .26, w + .56, .37, .05, 9); tilt(-.012, .012, 1.08, w - .26, w + .56, .37, .035, 1); // two leaves and the gutter
    tilt(.3, .335, 1.137, w - .44, w + .56, .44, .004, 6); }
  const still = new THREE.Mesh(M.done(), mat); still.name = 'library'; g.add(still);
  // the shelf module: two uprights, a head, a foot, and one face that the material fills with books
  { const m = maker(), w = L.wide / L.across, hw = w / 2, h = L.tier - .3, V = (x, y, z) => new THREE.Vector3(x, y, z), cuboid = (x0, x1, y0, y1, z0, z1, code, open) => m.block([V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)], [V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1)], code, open, 60);
    cuboid(-hw, -hw + .14, 0, h, 0, .56, 1, 210); cuboid(hw - .14, hw, 0, h, 0, .56, 1, 210); cuboid(-hw, hw, h - .2, h, 0, .6, 1, 210); cuboid(-hw, hw, 0, .14, 0, .6, 1, 210);
    m.quad(V(-hw + .14, .14, .34), V(hw - .14, .14, .34), V(hw - .14, h - .2, .34), V(-hw + .14, h - .2, .34), 8, 205, 60);
    const count = L.bays.length * L.across * L.tiers, inst = new THREE.InstancedMesh(m.done(), mat, count), T = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0); let n = 0;
    L.bays.forEach((_, i) => { const b = bay(i), x = b.t.clone().negate(), z = b.n.clone().negate(); for (let k = 0; k < L.tiers; k++) for (let j = 0; j < L.across; j++) { const p = at(b, -half + w * (j + .5), tierY(k), 0); T.makeBasis(x, Y, z).setPosition(p); inst.setMatrixAt(n++, T); } });
    inst.instanceMatrix.needsUpdate = true; inst.frustumCulled = false; inst.name = 'shelves'; g.add(inst); g.userData = { modules: count, moduleTriangles: m.count, stillTriangles: M.count }; }
  return g; }
