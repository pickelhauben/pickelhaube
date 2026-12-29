// The gate passage: one timetable for the machinery and the camera. Every value is a pure function of the second, so it can be played, held,
// stepped through or run backwards and always gives the same picture. The rings never move. No gate carries a light: what shines through is the engine.
import * as THREE from 'three';
const V = (...a) => new THREE.Vector3(...a), rad = d => d * Math.PI / 180;
/** minimum jerk, the same curve as `ease` in the original sequence.py: speed and acceleration are zero at both ends */
export const ease = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return Math.min(1, u * u * u * (10 - 15 * u + 6 * u * u)); };

// ---- what the ship must offer: the only facts about the master used here ----
export const SHIP = { source: 'pillar-vessel-v0.8.0', lane: -66 };
// ---- the machinery, in metres, as modelled in build/parts.py ----
const SWING = { outer: { hinge: 58.5, z: 966, k: 1 }, door: { hinge: 16.2, z: -100.7, k: .3 } }, SLIDE = 28.5, SHOOT = 10, GEAR = 11.55, LEAD = 9.25, MIDDLE = 58, INNER = 74;
/** the clear opening of each gate: centre height, half height, half width, distance from the ship's axis */
export const HOLES = { outer: [-80.8, 70.3, 58.5, 966], middle: [-82.5, 69.5, 58, 768], inner: [-79, 74, 57, 397] };

// ---- the timetable, in seconds. Gates open from the outside in, and each lets go of its locks before anything heavy moves. ----
export const ACTS = { bars: [.8, 3], shoot: [2.2, 3.4], swing: [3.2, 8.4], court: [6.5, 12.5], bolts: [8.6, 10], slide: [9.8, 14], dogs: [12.6, 13.8], lift: [13.6, 17.6], doorBars: [16.4, 17.6], door: [17.4, 20.6], cross: [18, 24.4], turn: [23.2, 28.6] };
export const OPEN = 20.6, END = 28.6;
/** places to stop when stepping through; also the storyboard */
export const STEPS = [
  { t: 0, name: 'Closed', text: 'Three gates and a door stand shut, one behind the other. The engine burns behind them.' },
  { t: 2.9, name: 'Unlocked', text: 'Two gears draw three steel bars apart. The bolts pull out of the lintel and the sill.' },
  { t: 6.6, name: 'Outer gate', text: 'Four rams pull the two leaves inwards on their hinges.' },
  { t: 11.9, name: 'Middle gate', text: 'You pass between the open leaves. Ahead, a train of gears slides the middle gate apart along its rack.' },
  { t: 15.8, name: 'Inner gate', text: 'Two tall screws lift one half and sink the other. The light of the engine comes through as they part.' },
  { t: 19.4, name: 'Engine door', text: 'The last door unlocks and swings open in front of the light.' },
  { t: 21.8, name: 'Crossing', text: 'One long move takes you through the gates and the light.' },
  { t: END, name: 'Inside', text: 'The view turns to face the place you came for, and stops.' }];

/** how far each part has come at second t, from 0 to 1 */
export function ship(t) { const A = ACTS, o = {}; for (const k in A) o[k] = ease(t, ...A[k]); return o; }
/** half width and half height of what each gate leaves clear: x outer, y middle, z inner (height), w door */
export const clear = s => [HOLES.outer[2] * (1 - Math.cos(s.swing * Math.PI / 2)), MIDDLE * s.slide, INNER * s.lift, SWING.door.hinge * (1 - Math.cos(s.door * Math.PI / 2))];
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), R = (axis, a) => new THREE.Matrix4().makeRotationAxis(axis, a);
/** sets the matrix of one moving part. r = { name, gate, pivot, ram? } from places.json, s = ship(t) */
export function part(r, s, out = new THREE.Matrix4()) { const [, kind, a, b] = r.name.split('.'), [px, py, pz] = r.pivot, side = a === 'R' ? 1 : -1; out.makeTranslation(px, py, pz); if (r.gate === 'fixed') return out;
  if (SWING[r.gate]) { const G = SWING[r.gate], k = G.k, door = r.gate === 'door', open = (door ? s.door : s.swing) * Math.PI / 2, pull = (door ? s.doorBars : s.bars) * SLIDE * k, shoot = (door ? s.doorBars : s.shoot) * SHOOT * k, turn = sd => R(Y, -sd * open);
    if (kind === 'leaf') return out.multiply(turn(side)); if (kind === 'shoot') return out.multiply(turn(side)).multiply(T(0, b === 'top' ? -shoot : shoot, 0));
    if (kind === 'bar') { const sd = a === '1' ? -1 : 1; return out.multiply(turn(sd)).multiply(T(sd * pull, 0, 0)); }
    const at = (sd, x, y, z) => T(sd * G.hinge, 0, G.z).multiply(turn(sd)).multiply(T(x - sd * G.hinge, y, z - G.z));
    if (kind === 'gear') return out.copy(at(side, px, py, pz)).multiply(R(Z, -side * pull / (GEAR * k)));
    const joint = V().setFromMatrixPosition(at(side, side * 44.5, py, 956)), seat = V(side * 96, py, 930), from = kind === 'cyl' ? seat : joint, d = (kind === 'cyl' ? joint : seat).clone().sub(from); return out.makeRotationY(Math.atan2(d.x, d.z)).setPosition(from); }
  if (r.gate === 'middle') { const d = MIDDLE * s.slide; if (kind === 'bolts') return out.multiply(T(18 * s.bolts + d, 0, 0)); if (kind === 'leaf' || kind === 'staples') return out.multiply(T(side * d, 0, 0)); return out.multiply(R(Z, side * d * { pinion: 1 / 8, wheel: -1 / 14.5, idler: 1 / 16.9 }[kind])); }
  const h = INNER * s.lift, w = h * 2 * Math.PI / LEAD; if (kind === 'top') return out.multiply(T(0, h, 0)); if (kind === 'foot') return out.multiply(T(0, -h, 0)); if (kind === 'dog') return out.multiply(T(0, h, 0)).multiply(R(Z, side * s.dogs * Math.PI / 2));
  return out.multiply(kind === 'screw' || kind === 'crown' ? R(Y, side * w) : R(X, -w)); }

const FIRST = V(0, -92, 1235), COURT = V(0, -78, 862), LOOK = V(0, -62, 60);
const aim = (p, q) => { const d = q.clone().sub(p), l = d.length(); return { yaw: Math.atan2(d.x, -d.z), pitch: Math.asin(d.y / l), l }; };
/** the camera's own way through, from the view of the gates (`from`) to the view it ends in (`to`). Both ends are exact. */
export function travel(from, to, nave) { const A = ACTS, sd = to.position.x < 0 ? -1 : 1, way = pts => { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 600; c.updateArcLengths(); return c; };
  const a = way([from.position.clone(), FIRST, COURT]), hold = V(0, -72, -165), b = nave ? way([COURT, V(0, -74, 440), V(0, -74, 130), V(0, -73, -40), hold]) : way([COURT, V(0, -76, 735), V(sd * 20, -72, 652), to.position.clone()]), c = nave ? way([hold, V(0, (hold.y + to.position.y) / 2 + 3, (hold.z + to.position.z) / 2), to.position.clone()]) : null;
  const s = aim(from.position, from.target), m = aim(COURT, LOOK), h = aim(hold, V(0, -66, -420)), e = aim(to.position, to.target); if (e.yaw < 0 && (nave || sd > 0)) e.yaw += Math.PI * 2; if (e.yaw > 0 && !nave && sd < 0) e.yaw -= Math.PI * 2;
  return { at(t) { const p = V(), ka = ease(t, ...A.court), kb = ease(t, ...A.cross), kt = nave ? ease(t, ...A.turn) : ease(t, 20, 27.4), L = (x, y, k) => x + (y - x) * k;
      if (t <= A.court[1]) a.getPointAt(ka, p); else if (!nave || t <= A.cross[1]) b.getPointAt(kb, p); else c.getPointAt(0, p); if (nave && t > A.turn[0]) { const q = c.getPointAt(kt), o = c.getPointAt(0); p.add(q.sub(o)); }
      const face = nave ? ease(t, 19, 23.6) : kt, yaw = L(L(s.yaw, m.yaw, ka), e.yaw, kt), pitch = nave ? L(L(L(s.pitch, m.pitch, ka), h.pitch, face), e.pitch, kt) : L(L(s.pitch, m.pitch, ka), e.pitch, kt), l = Math.exp(L(Math.log(s.l), Math.log(e.l), kt));
      const q = Math.cos(pitch); return { position: p, target: p.clone().add(V(Math.sin(yaw) * q, Math.sin(pitch), -Math.cos(yaw) * q).multiplyScalar(l)), mm: Math.exp(L(Math.log(from.mm), Math.log(to.mm), kt)), yaw, pitch }; }, end: nave ? END : 27.4 }; }

// ---- the side way: round the shut gates, beneath the two outer rings, and up in front of a bank of the middle ring. No gate moves. ----
const SIDE = { 1: [[44, -184, 1320], [60, -184, 1200], [164, -208, 1080], [164, -208, 960], [164, -184, 840], [164, -184, 720], [132, -96, 600]], '-1': [[-36, -184, 1320], [-60, -192, 1200], [-164, -208, 1080], [-164, -208, 960], [-164, -184, 840], [-164, -184, 720], [-148, -96, 600]] };
export const SIDE_END = 11;
export const SIDE_STEPS = { in: [{ t: 0, name: 'Side way', text: 'The gates stay shut. You turn aside and drop below the outer colonnade.' }, { t: 3.6, name: 'Under the rings', text: 'You pass beneath the outer ring and the middle ring, well clear of the lane to the core.' }, { t: 8.2, name: 'Middle ring', text: 'You rise in front of the bank and turn to face it.' }],
  out: [{ t: 0, name: 'Leaving', text: 'You turn from the bank and sink below the middle ring.' }, { t: 3.6, name: 'Under the rings', text: 'You pass back beneath the two rings. The gates stay shut.' }, { t: 8.2, name: 'Before the gates', text: 'You rise in front of the closed gates.' }] };
/** from the view of the gates to the view of a bank, or back (`out`). Both ends are exact; the camera looks where it goes and turns at the end. */
const FAR = [[180, -196, 652], [236, -176, 596], [318, -134, 558], [392, -100, 528]]; // on past the first bank, inside the middle ring, to a bank further round
export function sideway(from, to, out) { const bank = out ? from : to, far = Math.abs(Math.atan2(bank.position.x, bank.position.z)) > .6, sd = bank.position.x < 0 ? -1 : 1, mid = (far ? [...SIDE[sd].slice(0, 6), ...FAR.map(p => [p[0] * sd, p[1], p[2]])] : SIDE[sd]).map(p => V(...p)); if (out) mid.reverse(); const B = bank.position, r = Math.hypot(B.x, B.z), step_ = r > 660 ? [V(B.x * (r - 22) / r, B.y + 7, B.z * (r - 22) / r)] : []; // a view on the deck is reached from the open side, over the deck's edge
  const c = new THREE.CatmullRomCurve3(out ? [from.position.clone(), ...step_, ...mid, to.position.clone()] : [from.position.clone(), ...mid, ...step_, to.position.clone()], false, 'centripetal'); c.arcLengthDivisions = 600; c.updateArcLengths();
  const s = aim(from.position, from.target), e = aim(to.position, to.target), N = 200, Y = [], P = [], tau = Math.PI * 2, near = (a, ref) => a + tau * Math.round((ref - a) / tau), q = V(); let last = s.yaw;
  for (let i = 0; i <= N; i++) { c.getTangentAt(i / N, q); Y.push(last = near(Math.atan2(q.x, -q.z), last)); P.push(Math.max(-.25, Math.min(.5, Math.asin(q.y) * .45 + .1))); } const b0 = .6, b1 = .97; e.yaw = near(e.yaw, Y[Math.round(N * .8)]);
  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (10 - 15 * t + 6 * t * t); }, tab = (T, u) => { const x = Math.min(N - 1e-6, u * N), i = Math.floor(x); return T[i] + (T[i + 1] - T[i]) * (x - i); }, L = (x, y, k) => x + (y - x) * k;
  const END_ = far ? SIDE_END + 3.5 : SIDE_END;
  return { side: true, out: !!out, end: END_, steps: SIDE_STEPS[out ? 'out' : 'in'], curve: c, at(t) { const u = ease(t, 0, END_), p = c.getPointAt(u), a = step(0, out ? .36 : .2, u), b = step(b0, b1, u), ahead = Math.min(1, u + .015), yaw = L(L(s.yaw, tab(Y, ahead), a), e.yaw, b), pitch = L(L(s.pitch, tab(P, ahead), a), e.pitch, b), l = Math.exp(L(Math.log(s.l), Math.log(e.l), u)), k = Math.cos(pitch);
      return { position: p, target: p.clone().add(V(Math.sin(yaw) * k, Math.sin(pitch), -Math.cos(yaw) * k).multiplyScalar(l)), mm: Math.exp(L(Math.log(from.mm), Math.log(to.mm), u)), yaw, pitch }; } }; }
