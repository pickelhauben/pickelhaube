// The core of the ship, in a chamber cut into the pillar behind the core gate. Metres, Y up. A fictional engine, not checked as engineering.
// The room is one recessed pointed arch after another. The core is a fire in one closed, solid container. Light leaks only through thin cracks. Snakes of light break out, melt the metal where they strike, and it closes again.
import * as THREE from 'three';
import { ROUND, HEART, section, FRONT, BACK, POWER, beat } from './beat.js';
import { createCore } from './core.js';
import { createField } from './field.js';
import { threads } from './threads.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), H = V(...HEART), rnd = n => { const v = Math.abs(Math.sin(n * 12.9898) * 43758.5453); return v - Math.floor(v); };
const STONE = 0, BRONZE = 1, STEEL = 13, BRASS = 14, LIGHT = 17, DARK = 18;
/** faces whose points can move: mv = where each point goes when the heart is full */
function maker(mat) { const pos = [], kind = [], shade = [], mov = [], idx = []; let n = 0; const quad = (p, code, open = 215, sun = 0, lit = 0, m = null) => { p.forEach((v, i) => { pos.push(v.x, v.y, v.z); kind.push(code * 4, lit, 0, 0); shade.push(open, sun); const d = m ? (Array.isArray(m) ? m[i] : m) : null; mov.push(d ? d.x : 0, d ? d.y : 0, d ? d.z : 0); }); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
  /** a bar that follows a line; at(i) gives { p, u, v } = middle and two half-width directions, mv(i) = its movement */
  const sweep = (k, at, code, mv = null, lit = 0, caps = true) => { let A = at(0), a = mv && mv(0); const C = q => [q.p.clone().sub(q.u).sub(q.v), q.p.clone().add(q.u).sub(q.v), q.p.clone().add(q.u).add(q.v), q.p.clone().sub(q.u).add(q.v)]; const end = (q, m) => caps && quad(C(q), code, 215, 0, lit, m); end(A, a); for (let i = 1; i <= k; i++) { const B = at(i), b = mv && mv(i), c = C(A), d = C(B); for (let j = 0; j < 4; j++) { const l = (j + 1) % 4; quad([c[j], c[l], d[l], d[j]], code, 215, 0, lit, a && [a, a, b, b]); } A = B; a = b; } end(A, a); };
  const done = name => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aKind', new THREE.BufferAttribute(Uint8Array.from(kind), 4)); g.setAttribute('aShade', new THREE.BufferAttribute(Uint8Array.from(shade), 2, true)); g.setAttribute('aMove', new THREE.BufferAttribute(new Float32Array(mov), 3)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 12; const m = new THREE.Mesh(g, mat); m.name = name; m.userData.triangles = idx.length / 3; return m; };
  return { quad, sweep, done }; }

// ---- the chamber ----
/** a point on the pointed arch at z: q from 0 to 1 runs from the foot up the right side to the tip and down the left; g = share of the full size */
const arch = (z, q, g = 1) => { const s = section(z), a = q < .5 ? q * 2 : 2 - q * 2, y = -1 + 2 * a, x = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y), POWER)), 1); return V((q < .5 ? 1 : -1) * x * s.w * g, s.c + y * s.h * g, z); };
function chamber(mat, LINES) { const B = maker(mat), N = 56, zs = []; for (let z = FRONT; z > BACK; z -= z > 235 ? 24 : 17) zs.push(z); zs.push(BACK);
  const band = (z0, g0, z1, g1, code, open = 200, lit = 0) => { for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; B.quad([arch(z0, a, g0), arch(z0, b, g0), arch(z1, b, g1), arch(z1, a, g1)], code, open, 0, lit); } };
  zs.forEach((z, k) => { const deep = k % 3 === 0, g = deep ? .885 : .945, t = deep ? 5.5 : 3; if (k === zs.length - 1) return; const z1 = zs[k + 1];
    band(z, .985, z1, .985, STONE, 150); // the wall between two arches
    // one arch: front face, a bronze line on its edge, its soffit, its back
    band(z, .99, z, g + .012, STONE, 215); band(z, g + .012, z - .5, g, BRONZE, 235); band(z - .5, g, z - t, g, STONE, 200); band(z - t, g, z - t, .985, STONE, 120);
    if (deep) { band(z + .12, .965, z + .12, .957, LIGHT, 255, 95); band(z + .1, .945, z + .1, .915, DARK, 220); } });
  // the back wall: a fan of long flutes that runs from the arch to a bronze ring behind the core
  { const n = 72, c = V(H.x, H.y, BACK + 1), R = 21, ring = (p, r) => { const d = p.clone().sub(c).setZ(0).normalize(); return c.clone().addScaledVector(d, r); }; for (let i = 0; i < n; i++) { const a = arch(BACK + 1, i / n, .99), b = arch(BACK + 1, (i + 1) / n, .99), m = a.clone().lerp(b, .5), ra = ring(a, R), rb = ring(b, R), rm = ring(m, R).setZ(BACK + 5), mm = m.clone().setZ(BACK + 5); B.quad([a, mm, rm, ra], STONE, 205); B.quad([mm, b, rb, rm], STONE, 175); const s = V(0, 0, .25); if (i % 3 === 0) B.quad([mm.clone().add(s), mm.clone().lerp(b, .12).add(s), rm.clone().lerp(rb, .2).add(s), rm.clone().add(s)], BRASS, 235);
      B.quad([ra.clone().setZ(BACK + 7), rb.clone().setZ(BACK + 7), ring(b, R - 2.4).setZ(BACK + 7), ring(a, R - 2.4).setZ(BACK + 7)], BRONZE, 235); B.quad([ring(a, R - 2.4).setZ(BACK + 7), ring(b, R - 2.4).setZ(BACK + 7), ring(b, R - 3), ring(a, R - 3)], LIGHT, 255, 0, 120); } }
  // the lines that take the glow away: straight along the flutes, then along the wall of the chamber to the ship
  for (let i = 0; i < 24; i++) { const q = (i + .5) / 24, c = V(H.x, H.y, BACK + 7.5), w = arch(BACK + 7.5, q, .872), d = w.clone().sub(c).normalize(), pts = [c.clone().addScaledVector(d, 21), w]; for (let z = BACK + 20; z < 372; z += 12) pts.push(arch(z, q, .872)); LINES.push({ pts, w: .22, gain: .95 }); }
  // the glow also leaves straight up and down, through the two poles (field.js)
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const f = i / 16 * 6.2832; LINES.push({ pts: Array.from({ length: 8 }, (_, k) => V(11.4 * Math.cos(f), H.y + s * (76 + k * 8), HEART[2] + 11.4 * Math.sin(f))), w: .24, gain: .8 }); }
  for (const s of [-1, 1]) { for (let i = 0; i < 16; i++) { const f = i / 16 * 6.2832; LINES.push({ pts: Array.from({ length: 16 }, (_, k) => V(3.6 * Math.cos(f), H.y + s * (38 + k * 7.5), HEART[2] + 3.6 * Math.sin(f))), w: .24, gain: .8 }); } }
  // a round landing in front of the heart
  { const n = 36, r = 15, y = -85.4, c = z => V(0, y, z); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = (t, R, d = 0) => V(R * Math.sin(t), y + d, 104 + R * Math.cos(t)); B.quad([P(a, 0), P(b, 0), P(b, r), P(a, r)], 3, 225); B.quad([P(a, r - 1, .06), P(b, r - 1, .06), P(b, r - .4, .06), P(a, r - .4, .06)], BRASS, 240); B.quad([P(a, r), P(b, r), P(b, r - 1, -2.4), P(a, r - 1, -2.4)], BRONZE, 200); B.quad([P(a, r - 1, -2.4), P(b, r - 1, -2.4), P(b, 0, -26), P(a, 0, -26)], STONE, 140); B.quad([P(a, 5, .05), P(b, 5, .05), P(b, 5.35, .05), P(a, 5.35, .05)], LIGHT, 255, 0, 90); B.quad([P(a, 5.4, .05), P(a + .012, 5.4, .05), P(a + .012, r - 1, .05), P(a, r - 1, .05)], i % 3 ? DARK : BRASS, 240); if (i % 3 === 0) B.quad([P(a + .02, 5.4, .06), P(a + .034, 5.4, .06), P(a + .034, r - 1, .06), P(a + .02, r - 1, .06)], LIGHT, 255, 0, 60); if (Math.cos(a) < .72) { B.quad([P(a, r - .3, 1.02), P(b, r - .3, 1.02), P(b, r - .3, 1.14), P(a, r - .3, 1.14)], DARK, 235); B.quad([P(a, r - .3), P(a + .006, r - .3), P(a + .006, r - .3, 1.05), P(a, r - .3, 1.05)], STEEL, 225); } } }
  return B.done('chamber'); }

// ---- the living core, hung in the field between two poles: core.js, field.js and light.js ----
const SCALE = 34, UNIT = new THREE.Matrix4().makeScale(1 / SCALE, 1 / SCALE, 1 / SCALE).multiply(new THREE.Matrix4().makeTranslation(-H.x, -H.y, -H.z));
/** S = the ship, lines = what carries the glow away; small = a small screen gets smaller pictures of the metal; tell = how far the metal has been aged */
export async function build(S, lines, { small = false, age = 3, tell = () => {} } = {}) { const U = S.U, G = new THREE.Group(); G.name = 'heart'; const room = chamber(S.study.core, lines); G.add(room, threads(U, lines)); S.scene.add(G);
  const core = createCore(S.gl, small), field = createField(core, small), space = new THREE.Scene(), C = core.U; space.add(field.group); U.uSurf = Object.assign(U.uSurf, C.uSurf); await core.age(age, tell);
  let now = 0, asleep = 0;
  // the ship reads the core in its own metres
  const share = () => { U.uBall.value.copy(C.uInv.value); U.uRage.value = C.uRage.value; U.uPress.value = C.uPress.value; };
  const api = { group: G, triangles: room.userData.triangles, core, field, space, SCALE, H, look: core.look, seen: true,
    /** the same place in the core's own measure, so that its small numbers stay exact */
    unit(cam, to) { to.position.copy(cam.position).applyMatrix4(UNIT); to.quaternion.copy(cam.quaternion); to.fov = cam.fov; to.aspect = cam.aspect; to.near = cam.near / SCALE; to.far = cam.far / SCALE; to.updateProjectionMatrix(); to.updateMatrixWorld(); return to; },
    /** time for everything that moves. The metal remembers, so it lives through every moment; when nobody can see it, its picture is not drawn */
    time(t, still) { const p = beat(t), d = t - now; if (d > 0) { if (d > 4) { core.clock += Math.floor(d / ROUND) * ROUND; core.go(t, 1 / 15); asleep = 0; } else if (api.seen) { asleep = 0; for (let r = d; r > 1e-6; r -= .066) core.step(Math.min(r, .066)); } else { asleep += d; if (asleep > .06) { core.quiet(Math.min(asleep, .1)); core.clock = t; asleep = 0; } } } else if (d < -1e-6) { core.clock = t; core.show(); } now = t; if (d >= 0) core.clock = t; share();
      U.uTime.value = t; U.uStill.value = still ? 1 : 0; U.uPump.value = p; U.uGlow.value = 1.1 + .22 * p + .4 * U.uRage.value; },
    wake() { core.show(); share(); } }; U.uCarve.value = 1; api.time(3, false); return api; }
