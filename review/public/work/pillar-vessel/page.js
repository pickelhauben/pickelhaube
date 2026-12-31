// Pillar Vessel Archive: the ship itself (five views, the street, the corridor, the ride, the tour), and the rooms of the middle ring with the works in them.
// Metres, Y up, the gates face +Z. The ship itself: scene.js (the original ship and the light), whole.js (pillar, decks, bridge), rings.js, gates.js.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { createScene } from './scene.js';
import { builder } from './maker.js';
import { swap, ease, clearance, clearWay } from './gates.js';
import { build as corridor } from './corridor.js';
import { build as whole, P, PEOPLE, LINES } from './whole.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { build as rings } from './rings.js';
import { build as heart } from './heart.js';
import { createLight } from './light.js';
import * as streets from './neon.js';
import { RIDE, rideAt } from './ride.js';
import { CitySound, read } from './citysound.js';
import { loadSounds } from './soundload.js';
import { createEarth } from './earth.js';
import { beat, HEART } from './beat.js';
import { createTender } from './tender.js';
import { TOUR, LAST, eyeAt, berth } from './voyage.js';
import { build as rooms, spot, floorAt, FLOOR } from './rooms.js';
import { DISTRICTS, EXHIBITS } from './exhibits.js';
import { createUI } from './ui.js';
import { mode, setMode } from './mode.js';
import { pieces, detail } from './lod.js';
const { build: neon, neonMap } = streets;
const $ = id => document.getElementById(id), rad = d => d * Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)'), canvas = $('view'), stage = $('stage'), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const LOOK = { exposure: 1.45, stone: '#6b6a6e', metal: '#8a5a2c', gate: '#4a1c1c', paving: '#4b4a4e', heart: '#ffb45e', fringe: '#c4560f', line: '#ff9a3c' }, EYE = 1.7, DECK = P.bridge.deck;

// ---- places. An orbit view turns round `at`; a standing view stays at eye height and may walk inside its own floor. ----
const polar = (a, r, y) => [r * Math.sin(rad(a)), y, r * Math.cos(rad(a))];
const ringWalk = (r0, r1, a0, a1) => p => { const r = clamp(Math.hypot(p.x, p.z), r0, r1), a = clamp(Math.atan2(p.x, p.z), rad(a0), rad(a1)); p.x = r * Math.sin(a); p.z = r * Math.cos(a); };
const VIEWS = [
  { id: 'ship', name: 'Whole ship', text: 'The crown always faces the sun; the city below it is called Nightside. Drag to turn, scroll or pinch to move nearer.', from: [2300, 560, 3625], at: [0, -420, 0], fov: 37, earth: { az: -12, el: -35, size: 37, lat: -16, rise: -44, port: [-58, 0], edge: .11, moon: [-55.5, -9.6, 4], tall: { az: -27, el: -46, size: 34, rise: -12, port: [-19, -2], sun: [-20, 30], moon: [-40, -2, 2.4] } } },
  { id: 'core', name: 'Core', text: 'The core floats in its field and lights the whole ship.', from: [13, -34, 130], at: [0, -62, 12], fov: 54, near: [66, 132], opens: 1, earth: { az: 24, el: 8 } },
  { id: 'street', name: 'Outer street', text: 'Standing in the street of the outer city, sealed under its glass vault. Rings overhead carry gold dust from the core.', from: polar(24.35, 998.6, 9.5 + EYE), yaw: rad(-64), pitch: .12, fov: 74, walk: ringWalk(994.6, 1001.4, 14, 42), earth: { az: 80, el: 52, size: 36, lat: 50, rise: -150, moon: [51, 22, 1.8] } },
  { id: 'city', name: 'Outer city', text: 'Over the glass vault that keeps the air in the outer city.', from: polar(27, 1046, 62), at: polar(37, 972, 8), fov: 52, dist: [60, 260], earth: { az: 50, el: 27, size: 36, lat: 50, rise: 176, moon: [54, -16, 1.6], tall: { az: 48, el: 37, rise: -165, moon: [27, -1, 1.5] } } },
  { id: 'bridge', name: 'Corridor', text: 'Standing in the glass corridor that runs to the core.', from: [0, DECK + EYE, 930], yaw: 0, pitch: .06, fov: 62, walk: free, earth: { az: 24, el: 22 } }];
// ---- the rooms: each has a view at eye height from its own floor and one from the court outside; each work has the place a visitor stands in front of it ----
const facing = (p, q, o) => { const x = q.x - p.x, y = q.y - (FLOOR + EYE), z = q.z - p.z; return { from: [p.x, FLOOR + EYE, p.z], yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)), walk: free, earth: { az: 24, el: 22 }, ...o }; }, V3 = a => new THREE.Vector3(...a);
const INSIDE = { 'creative-engine': [polar(-19.6, 676, 0), polar(-15.4, 704, FLOOR + 6)], 'light-the-far-side': [polar(18.9, 676, 0), polar(14.9, 704, FLOOR + 6)], orchestra: [polar(-33.2, 681, 0), polar(-37.2, 722, FLOOR + 8)], library: [polar(43.2, 673.5, 0), polar(53, 690, FLOOR + 9)] }, COURT = { 'creative-engine': -17, 'light-the-far-side': 17, orchestra: -36, library: 54 };
for (const d of DISTRICTS) { const [p, q] = INSIDE[d.id], c = COURT[d.id]; VIEWS.push(facing(V3(p), V3(q), { id: d.id, room: d.id, name: d.name, text: d.line, fov: 70 }), { id: d.id + '-court', room: d.id, court: true, name: d.name, text: 'Seen from the court, through the glass.', from: polar(c * 1.0 + 5 * Math.sign(c), 556, -52), at: polar(c, 700, -76), fov: 48, dist: [70, 330], earth: { az: 24, el: 22 } }); }
for (const x of EXHIBITS) { const { p, look } = spot(x); VIEWS.push(facing(p, look, { id: x.id, work: x, room: x.district, name: x.name, text: x.line, fov: x.stage ? 45 : x.model ? 60 : x.book ? 50 : 58 })); }
/** the corridor is one line, cut where a gate is not open */
const CUTS = [['outer', 946, 991], ['middle', 750, 789], ['inner', 376, 432]], lane = z => z >= 93 && z <= 1028 && !CUTS.some(([g, a, b]) => gate[g] < 1 && z > a && z < b);
/** one floor: the corridor, the side bridges and the galleries. Where the way is blocked you slide along it, and you never leave the floor */
function free(p, was = p) { const ok = (x, z) => floorAt(x, z, lane); let y = ok(p.x, p.z); if (y === null) { const r0 = Math.hypot(was.x, was.z), a0 = Math.atan2(was.x, was.z), r1 = Math.hypot(p.x, p.z), a1 = Math.atan2(p.x, p.z), o = [[p.x, was.z], [was.x, p.z], [r0 * Math.sin(a1), r0 * Math.cos(a1)], [r1 * Math.sin(a0), r1 * Math.cos(a0)], ...[.9, -.9, 1.4, -1.4].map(t => { const dx = p.x - was.x, dz = p.z - was.z, c = Math.cos(t), n = Math.sin(t); return [was.x + dx * c - dz * n, was.z + dx * n + dz * c]; }), [was.x, was.z]]; for (const [x, z] of o) { y = ok(x, z); if (y !== null && Math.hypot(x - was.x, z - was.z) > .25 * Math.hypot(p.x - was.x, p.z - was.z)) { p.x = x; p.z = z; break; } if (x === was.x && z === was.z && y !== null) { p.x = x; p.z = z; } } if (y === null) return; } p.y = y + EYE; }

let graded = [], ui, halls, tender, lamp, core, earth, turned = 0, S, orbit, view = null, G, way, old = false, dirty = true, look = { yaw: 0, pitch: 0 }, stand = false, ride = null, keys = new Set(), ratio = 1, still = 0;
const gate = { outer: 0, middle: 0, inner: 0 }, goal = { outer: 0, middle: 0, inner: 0 }, wait = { outer: 0, middle: 0, inner: 0 }, SECONDS = { outer: 7, middle: 6, inner: 6 }, NAMES = { outer: ['Outer gate', 'Four facets draw apart'], middle: ['Middle gate', 'Slabs nest, then draw apart'], inner: ['Core gate', 'Fine blades draw back'] };
const wake = () => { dirty = true; };

// ---- gates ----
function setGates() { const o = gate.outer, m = gate.middle, i = gate.inner;
  S.gate(old ? 8.4 * o + 5.6 * m + 6.6 * i : i ? 16.4 + 4.2 * i : 0); if (!old) { G.userData.set(gate); S.U.uClear.value.set(...clearance(gate), S.U.uClear.value.w); }
  way.userData.open(gate); wake(); }
function showGates() { ui?.gates(); }
function move(g, to, after = 0) { goal[g] = to; wait[g] = after; if (calm.matches) { gate[g] = to; wait[g] = 0; setGates(); } if (stand && view.walk === free) keepOut(); showGates(); wake(); }
function keepOut() { const p = S.camera.position; if (Math.abs(p.x) > 15) return; for (const [g, a, b] of CUTS) if (!goal[g] && p.z > a && p.z < b) p.z = p.z > (a + b) / 2 ? b : a; }
function all(open) { const order = open ? ['outer', 'middle', 'inner'] : ['inner', 'middle', 'outer']; order.forEach((g, i) => move(g, open ? 1 : 0, i * 3.5)); }

// ---- going to a place: a short dip to dark, so the camera never cuts through stone ----
function place(v) { if (view?.room !== v.room) hush(); if (v.opens) for (const g in gate) { gate[g] = goal[g] = 1; wait[g] = 0; } if (v.opens) { setGates(); showGates(); } touch(); view = v; earth?.place(v.earth); stand = !!v.walk; const c = S.camera; c.fov = fit(v.fov); c.position.set(...v.from); if (stand) { look = { yaw: v.yaw, pitch: v.pitch }; aim(); } else { orbit.target.set(...v.at); [orbit.minDistance, orbit.maxDistance] = v.near || v.dist || [900, 6000]; orbit.minPolarAngle = v.near ? 1.0 : 0; orbit.maxPolarAngle = v.near ? 1.6 : v.court ? 1.75 : Math.PI; { const c0 = v.court ? Math.atan2(v.from[0] - v.at[0], v.from[2] - v.at[2]) : 0; orbit.minAzimuthAngle = v.near ? -.5 : v.court ? c0 - .85 : -Infinity; orbit.maxAzimuthAngle = v.near ? .5 : v.court ? c0 + .85 : Infinity; } if (size[0] < size[1] && !v.near) c.position.sub(orbit.target).multiplyScalar(v.id === 'ship' ? 1.3 : 1.25).add(orbit.target); }
  orbit.enabled = !stand; if (!stand) orbit.update(); $('walk').hidden = !stand; ui.place(v); keys.clear(); wake(); }
const fit = f => size[0] < size[1] ? Math.min(82, f * 1.35) : f;
function go(id, hash = true) { if (ride || waiting) return; const v = VIEWS.find(x => x.id === id) || VIEWS[0]; if (hash && location.hash !== '#' + v.id) history.replaceState(null, '', '#' + v.id); if (calm.matches || !view) return place(v); $('fade').classList.add('on'); setTimeout(() => { place(v); draw(); $('fade').classList.remove('on'); }, 230); }
function aim() { const c = S.camera, cp = Math.cos(look.pitch); c.lookAt(c.position.x - Math.sin(look.yaw) * cp, c.position.y + Math.sin(look.pitch), c.position.z - Math.cos(look.yaw) * cp); }

// ---- the ride: the gates open one after another while the camera comes in along the bridge ----
function startRide() { if (calm.matches) return endRide(); $('fade').classList.add('on'); setTimeout(() => { stand = false; orbit.enabled = false; ride = { t: 0, held: false }; earth.place({ az: 24, el: 42, size: 34, lat: 50, rise: -118, moon: [-24, 14, 1.8], tall: { az: 14, el: 50, moon: [-10, 15, 1.5] } }); clock = CitySound.CLOCK; snd?.piece(ac.currentTime, 0); hush(); $('hold').setAttribute('aria-pressed', 'false'); $('hold').textContent = 'Pause'; document.body.classList.add('ride'); $('ride').hidden = false; ui.say = 'The gates open one after another.'; S.camera.fov = fit(50); rideDraw(); draw(); $('fade').classList.remove('on'); $('skip').focus({ preventScroll: true }); }, 230); }
function rideDraw() { const r = rideAt(ride.t); S.camera.position.set(...r.p); { const far = ease(ride.t, 18, 32), a = r.p[1] + (-79 - r.p[1]) * .35; S.camera.lookAt(0, a + (HEART[1] + 4 - a) * far, r.p[2] - 400 + (HEART[2] + 400 - r.p[2]) * far); } S.camera.fov = fit(50 + 24 * ease(ride.t, 24, 32)); S.camera.updateProjectionMatrix(); for (const g in r.g) { gate[g] = goal[g] = r.g[g]; } setGates(); }
function endRide() { ride = null; hush(); document.body.classList.remove('ride'); $('ride').hidden = true; for (const g in gate) { gate[g] = goal[g] = 1; wait[g] = 0; } setGates(); showGates(); const v = VIEWS.find(x => x.id === 'bridge'); place({ ...v, id: 'heart', from: [0, DECK + EYE, 99], pitch: .2, fov: 74, text: 'Standing in front of the core.' }); canvas.focus({ preventScroll: true }); }

// ---- the tour by ship: the tender flies round the Vessel and the camera goes with it. Same bar as the ride: pause, sound, skip ----
function startTour() { if (calm.matches) return endTour(); $('fade').classList.add('on'); setTimeout(() => { stand = false; orbit.enabled = false; for (const g in gate) { gate[g] = goal[g] = 0; wait[g] = 0; } setGates(); showGates(); earth.place(VIEWS[0].earth); view = VIEWS[0]; ride = { t: 0, held: false, tour: true }; hush(); $('hold').setAttribute('aria-pressed', 'false'); $('hold').textContent = 'Pause'; document.body.classList.add('ride'); $('ride').hidden = false; $('walk').hidden = true; ui.say = 'Once round the ship, from the gate to Nightside.'; tourDraw(); draw(); $('fade').classList.remove('on'); $('skip').focus({ preventScroll: true }); }, 230); }
function tourDraw() { const e = eyeAt(ride.t, size[0] < size[1]), c = S.camera; tender.set(e.s.p, e.s.q); c.position.copy(e.p); if (e.q) c.quaternion.copy(e.q); else c.lookAt(e.look); c.fov = fit(e.fov); c.updateProjectionMatrix(); const f = $('fade'); f.style.transition = e.dark ? 'none' : ''; f.style.opacity = e.dark || ''; wake(); }
function endTour() { ride = null; hush(); const f = $('fade'); f.style.transition = f.style.opacity = ''; document.body.classList.remove('ride'); $('ride').hidden = true; for (const g in gate) { gate[g] = goal[g] = 0; wait[g] = 0; } setGates(); showGates(); place({ ...VIEWS[0], from: LAST.from, at: LAST.at, fov: LAST.fov, dist: [260, 6000], text: 'Back in front of the gate. The ride leads in.' }); $('go').focus({ preventScroll: true }); }
const leave = () => ride?.tour ? endTour() : endRide();

// ---- drawing: only when something moves, and with fewer pixels while a slow device is moving ----
let drawn = 0, beatAt = 0, last = 0, slow = 0, size = [0, 0], clock = 3, pace = 1, pulse = !matchMedia('(prefers-reduced-motion: reduce)').matches, rest = false, touched = 0, light = 1; const touch = () => { touched = performance.now(); };
function tick() { const still = !pulse || rest, was = core.seen; core.seen = !old && lamp.sees(S.camera, gate.inner); if (core.seen && !was) core.wake(); core.time(clock, still); way.userData.time(clock, still); S.U.uSeam.value = light * (old ? 1 : .82 + .42 * S.U.uPump.value); wake(); }
function resize() { const w = Math.max(2, stage.clientWidth), h = Math.max(2, stage.clientHeight); size = [w, h]; S.gl.setPixelRatio(Math.min(devicePixelRatio, mode === 'simple' ? 1 : 1.5) * ratio); S.gl.setSize(w, h, false); S.camera.aspect = w / h; S.camera.updateProjectionMatrix(); wake(); }
function sharp(r) { if (Math.abs(r - ratio) < .01) return; ratio = r; S.gl.setPixelRatio(Math.min(devicePixelRatio, mode === 'simple' ? 1 : 1.5) * ratio); S.gl.setSize(...size, false); wake(); }
function draw() { tender.visible = !!ride?.tour || !ride && view?.id === 'ship'; { const k = tender.getObjectByName?.('tender-people') || S.scene.getObjectByName('tender-people'); if (k) k.visible = !!ride?.tour; } if (tender.visible && !ride) { const b = berth(clock); tender.set(b.p, b.q); } if (!core.seen && lamp.sees(S.camera, gate.inner)) { core.seen = true; core.wake(); } halls?.look(S.camera.position); detail(graded, S.camera, size[1] * S.gl.getPixelRatio(), mode === 'simple' ? 1.6 : 1.4); crowd?.(S.camera.position); earth?.draw(S.camera.position, turned); turned = 0; S.draw(stand || ride ? 12 : S.camera.position.distanceTo(orbit.target)); }
function frame(now) { if (!S) return; requestAnimationFrame(frame); if (mode === 'simple' && now - last < 30) return; const raw = now - last, dt = Math.min(.1, raw / 1000); last = now; let busy = false; if (now - beatAt > 1000) { ui.rate(Math.round(drawn * 1000 / (now - beatAt)), ratio); drawn = 0; beatAt = now; }
  if (ride) { busy = true; if (!ride.held) { ride.t += dt; if (ride.t >= (ride.tour ? TOUR.end : RIDE.end)) leave(); else ride.tour ? tourDraw() : rideDraw(); } }
  else { let moved = false; for (const g in gate) if (gate[g] !== goal[g]) { busy = moved = true; if (wait[g] > 0) wait[g] -= dt; else gate[g] = goal[g] > gate[g] ? Math.min(goal[g], gate[g] + dt / SECONDS[g]) : Math.max(goal[g], gate[g] - dt / SECONDS[g]); if (gate[g] === goal[g]) showGates(); } if (moved) setGates();
    if (stand && keys.size) { const v = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 30 : 10) * dt, f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), t = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0); look.yaw += t * dt * 1.2; if (f || s) { const p = S.camera.position, was = p.clone(); p.x += (-Math.sin(look.yaw) * f + Math.cos(look.yaw) * s) * v; p.z += (-Math.cos(look.yaw) * f - Math.sin(look.yaw) * s) * v; view.walk(p, was); } aim(); busy = true; wake(); }
    if (!stand) { if (keys.size) { const o = S.camera.position.clone().sub(orbit.target), q = new THREE.Spherical().setFromVector3(o), k = dt * 1.1; if (keys.has('ArrowLeft')) q.theta -= k; if (keys.has('ArrowRight')) q.theta += k; if (keys.has('ArrowUp')) q.phi -= k; if (keys.has('ArrowDown')) q.phi += k; q.phi = clamp(q.phi, .05, 3.09); S.camera.position.setFromSpherical(q).add(orbit.target); busy = true; wake(); } orbit.update(); } }
  // the heart beats on every device that can keep up; one that cannot stops it after a while, and the picture gets sharp again
  listen(dt);
  if (pulse && !document.hidden && !ride?.held) { clock += dt * pace; if (!rest) turned += dt; if ((rest || ratio < .6) && now - touched > 6000 && !ride && !view.opens) { if (!rest) { rest = true; tick(); } } else { rest = false; tick(); } }
  if (dirty) { { slow = slow * .85 + Math.min(raw, 160) * .15; if (slow > 60 && ratio <= .5 && now > 20000) ui.slow(); if (slow > 38 && ratio > .5) { sharp(Math.max(.5, ratio * .8)); slow = 25; } } still = 0; dirty = false; drawn++; draw(); } else if (!busy) { slow = 0; if (++still === 12 && ratio < 1) { sharp(1); dirty = false; draw(); } } }

// ---- one control: hold everything still, or let it move ----
function still_() { $('beat').setAttribute('aria-pressed', pulse); $('beat').textContent = pulse ? 'Motion on' : 'Motion off'; }
function panels() { $('beat').onclick = () => { pulse = !pulse; still_(); tick(); wake(); }; still_(); }

// ---- sound: nothing loads or plays until someone asks for it. All of it is in citysound.js, ridesound.js and sound.js ----
let ac = null, snd = null, wants = false, loading = null, part = 0, waiting = false, note = '', nap = 0, tapAt = null; const p3 = new THREE.Vector3(), c3 = new THREE.Vector3(), rt = new THREE.Vector3(), HV = new THREE.Vector3(...HEART), LEVELS = { core: .8, gates: .8, city: .8, music: .6 };
/** a point on the core: how far right of you, and whether it faces you */
const where = p => { p3.set(...p).applyMatrix4(core.core.float.matrix); rt.set(1, 0, 0).applyQuaternion(S.camera.quaternion); c3.copy(S.camera.position).sub(HV).normalize(); const side = p3.dot(rt); p3.normalize(); return [side, p3.dot(c3)]; };
/** the buttons say what is so. The ride brings its sound along, unless someone has turned the sound off */
function face() { if (!S) return; const busy = loading ? part ? `Loading ${Math.round(part * 100)}%` : 'Loading sound' : ''; for (const i of ['sound', 'mute']) { $(i).textContent = busy || note || (wants ? 'Sound on' : 'Sound off'); $(i).dataset.on = wants; $(i).setAttribute('aria-disabled', !!loading); }
  $('go').firstElementChild.textContent = waiting && busy ? busy : wants || !snd ? 'Ride to the core, with sound' : 'Ride to the core'; $('go').setAttribute('aria-disabled', waiting); const s = loading ? 'Loading sound' : note || (snd ? wants ? 'Sound on' : 'Sound off' : ''); if ($('say').textContent !== s) $('say').textContent = s; }
/** quiet at once; and when the sound is off, the audio itself sleeps a moment later */
function hush() { snd?.hush(!wants || !!ride?.held || !!ui?.playing); clearTimeout(nap); if (snd && !wants) nap = setTimeout(() => ac?.suspend(), 700); }
const rouse = () => ac?.resume().catch(() => {});
function turnOn() { if (loading) return loading; note = ''; part = 0; loading = begin().finally(() => { loading = null; face(); }); face(); return loading; }
async function begin() { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { note = 'No sound here'; return; } let C = null;
  try { C = ac = new AC({ sampleRate: 48000 }); rouse(); const buf = await loadSounds(C, f => { if (ac === C) { part = f; face(); } }); if (ac !== C) return; const s = new CitySound(C, buf, C.destination, read(streets)), t = C.currentTime; for (const k in LEVELS) s.set(k, LEVELS[k]); s.start(t + .05, clock); if (ride?.held) s.to(s.master.gain, 0, t + .06, .02); snd = s; wants = true; if (document.hidden) C.suspend(); }
  catch (e) { if (C && ac !== C) return; console.warn(e); C?.close(); ac = null; note = 'Try sound again'; } }
function flip() { if (loading) return; if (!snd) return void turnOn(); if (wants && ac.state !== 'running') return void rouse(); wants = !wants; face(); if (wants) rouse(); hush(); } // a call or an alarm may have stopped it: then the first press brings it back
/** the ride waits for its sound, but not longer than 8 seconds; then the sound joins on the way */
async function rideOut() { if (waiting) return; if (!snd) { waiting = true; const l = turnOn(); face(); await Promise.race([l, new Promise(r => setTimeout(r, 8000))]); waiting = false; face(); } if (S && !ride) startRide(); }
function listen(dt) { if (!snd || !wants || ride?.held || document.hidden) return; const co = core.core, c = S.camera; if (co.tap) tapAt = co.tap.t; else if (tapAt !== null && clock - tapAt > 14) tapAt = null; rt.set(1, 0, 0).applyQuaternion(c.quaternion); const p = c.position, walking = stand && !ride && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown'].some(k => keys.has(k));
  snd.go(ac.currentTime, { clock, pos: [p.x, p.y, p.z], right: [rt.x, rt.y, rt.z], gate, place: ride && !ride.tour || view.room ? 'bridge' : view.id, walking, run: keys.has('ShiftLeft') || keys.has('ShiftRight'), dt, alive: x => co.alive(x), where, tap: tapAt, speed: pulse ? pace : 0, cool: co.look.cool }); }

/** the work under a point of the picture, if the stone in front does not hide it */
const cast = new THREE.Raycaster(), pt = new THREE.Vector2(); function pick(x, y) { if (!halls?.group.visible) return null; const b = canvas.getBoundingClientRect(); pt.set((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2); cast.setFromCamera(pt, S.camera); cast.far = 90; const h = cast.intersectObjects(halls.hits.filter(o => o.name !== 'players' && o.name !== 'cast-ship'), false)[0]; return h ? h.object.userData.id : null; }
function input() { let grab = null; const pts = new Map();
  canvas.addEventListener('pointerdown', e => { canvas.focus({ preventScroll: true }); if (stand) { pts.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch { /* gone already */ } } });
  canvas.addEventListener('pointermove', e => { const a = pts.get(e.pointerId); if (!a || !stand) return; const k = S.camera.fov / size[1] * Math.PI / 180; if (pts.size === 1) { look.yaw += (e.clientX - a[0]) * k; look.pitch = clamp(look.pitch + (e.clientY - a[1]) * k, -1.35, 1.45); aim(); } else { const o = [...pts].find(([i]) => i !== e.pointerId)[1]; const d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); zoom(d0 / Math.max(1, d1)); } pts.set(e.pointerId, [e.clientX, e.clientY]); wake(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => pts.delete(e.pointerId));
  const zoom = k => { S.camera.fov = clamp(S.camera.fov * k, 18, 85); S.camera.updateProjectionMatrix(); wake(); };
  canvas.addEventListener('wheel', e => { if (stand) { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); } }, { passive: false });
  const K = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
  canvas.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (K.includes(e.code)) { keys.add(e.code); e.preventDefault(); } const n = e.key === '+' || e.key === '=' ? .9 : e.key === '-' ? 1.11 : 0; if (n) { if (stand) zoom(n); else { S.camera.position.sub(orbit.target).multiplyScalar(n).clampLength(orbit.minDistance, orbit.maxDistance).add(orbit.target); wake(); } } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear()); canvas.addEventListener('blur', () => keys.clear());
  addEventListener('keydown', e => { if (e.key !== 'Escape' || e.defaultPrevented) return; if (ride) leave(); else ui.back(); });
  // a tap on a work, not a drag, opens it
  let down = null; canvas.addEventListener('pointerdown', e => { down = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null; }); canvas.addEventListener('pointerup', e => { if (!down || ride || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || performance.now() - down[2] > 600) return; const id = pick(e.clientX, e.clientY); if (id) go(id); });
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || ride || !halls?.group.visible) return; canvas.style.cursor = pick(e.clientX, e.clientY) ? 'pointer' : ''; });
  for (const b of $('walk').children) { const k = b.dataset.k; b.onpointerdown = e => { e.preventDefault(); keys.add(k); try { b.setPointerCapture(e.pointerId); } catch { /* gone already */ } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => keys.delete(k); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); keys.add(k); } }; b.onkeyup = b.onblur = () => keys.delete(k); b.oncontextmenu = e => e.preventDefault(); }
  $('skip').onclick = leave; $('hold').onclick = () => { if (!ride) return; ride.held = !ride.held; hush(); $('hold').setAttribute('aria-pressed', ride.held); $('hold').textContent = ride.held ? 'Go on' : 'Pause'; };
  new ResizeObserver(() => { const v = view; resize(); if (v && !ride) { S.camera.fov = fit(v.fov); S.camera.updateProjectionMatrix(); } }).observe(stage); addEventListener('hashchange', () => { if (!ride) go(location.hash.slice(1), false); }); }

// ---- people, for scale only: the original coat figure at its real 1.76 m near the camera, a plain upright shape further off ----
let crowd = null; const NEAR = mode === 'simple' ? 90 : 170;
async function people(B) { const kinds = await Promise.all(['stand', 'walk'].map(k => new GLTFLoader().loadAsync(new URL(`people/coat-${k}.glb`, import.meta.url).href))), cloth = new THREE.MeshStandardMaterial({ color: '#21150b', roughness: .85 }), skin = new THREE.MeshStandardMaterial({ color: '#6d5142', roughness: .7 }), group = new THREE.Group(), T = new THREE.Matrix4(), near = []; group.name = 'people';
  // the lanterns of the galleries light the people in them too
  for (const m of [cloth, skin]) m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHall = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHall;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { float r = length(vHall.xz), a = atan(abs(vHall.x), vHall.z) * 57.29578, k = step(vHall.y, -60.0) * smoothstep(8.8, 9.6, a) * (1.0 - smoothstep(68.0, 69.0, a)) * smoothstep(650.0, 664.0, r) * (1.0 - smoothstep(750.0, 753.0, r)); vec3 n = inverseTransformDirection(normal, viewMatrix); totalEmissiveRadiance += (diffuseColor.rgb * 1.5 + .012) * vec3(1.0, .68, .4) * k * (.35 + .4 * max(0.0, n.y) + .5 * max(0.0, dot(n, normalize(vec3(-vHall.x, 0.0, -vHall.z))))); }`); }; PEOPLE.splice(0, PEOPLE.length, ...PEOPLE.filter(q => { if (q[5]) return true; const g = Math.atan2(q[0], q[2]) * 180 / Math.PI, d = Math.hypot(q[0], q[2]); return (d > 930 && q[1] > -16 && g > 10 && g < 54) || Math.abs(q[0]) < 40; }));
  kinds.forEach((g, w) => { g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const m = new THREE.InstancedMesh(o.geometry, /skin/.test(o.material.name) ? skin : cloth, PEOPLE.length); near.push([m, w, o.matrixWorld.clone()]); }); });
  const box = new THREE.BoxGeometry(.44, 1.74, .3); box.translate(0, .87, 0); const far = new THREE.InstancedMesh(box, cloth, PEOPLE.length); for (const m of [...near.map(n => n[0]), far]) { m.frustumCulled = false; group.add(m); }
  const M = PEOPLE.map(p => new THREE.Matrix4().makeRotationY(p[3]).setPosition(p[0], p[1], p[2])); let was = null;
  crowd = c => { if (was && was.distanceToSquared(c) < 400) return; was = c.clone(); let f = 0; const n = near.map(() => 0); PEOPLE.forEach((p, i) => { if (Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z) > NEAR) return far.setMatrixAt(f++, M[i]); near.forEach(([m, w, o], k) => { if (w === p[4]) m.setMatrixAt(n[k]++, T.multiplyMatrices(M[i], o)); }); }); far.count = f; far.instanceMatrix.needsUpdate = true; near.forEach(([m], k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; }); }; return group; }

const breathe = (t, f) => new Promise(r => { $('loadText').textContent = t; $('bar').style.width = f * 100 + '%'; setTimeout(r, 30); });
function lost(t) { S = null; ac?.close(); ac = snd = null; ui?.stop(); import('./list.js').then(m => m.show(t)); }
async function start() { const T = performance.now(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost('The 3D view stopped on this device. Everything the Archive holds is in this list. Reload the page to try 3D again.'); });
  S = await createScene(canvas, [], f => $('bar').style.width = f * 60 + '%'); const { mat } = S.study, B = { maker: builder(THREE, mat), small: mode === 'simple' }, U = S.U; U.uCool.value = 0; U.uSpill.value = 1.6; U.uEnergy.value = 1; U.uTone.value.setRGB(1, 1, 1); S.setLook({ ...S.colours, ...LOOK });
  await breathe('Building the gates', .62); G = swap(S, B, true);
  await breathe('Building the pillar and the corridor', .7); whole(S, B, true, { open: 0, bridge: 0 }); clearWay(S); way = corridor(S, B); await breathe('Opening the galleries', .78); halls = rooms(S, B, B.small); halls.changed = wake; 
  await breathe('Building the rings', .85); rings(S, B, true); await breathe('Waking the core', .9); const glow = new THREE.Scene(); core = await heart(S, LINES, { small: mode === 'simple', age: window.AGE ?? 1, tell: f => breathe('Waking the core', .9 + .06 * f) }); const shine = neon(glow, U, core.core.U.uN); U.uNeon.value = neonMap(); U.uCity.value = 1; lamp = createLight(S, core, glow); lamp.before = (c, h) => { shine.u.uH.value = h; shine.u.uAir.value = S.scene.fog.density * .8; }; lamp.shine = shine; S.lens = { draw: () => lamp.draw(gate.inner) }; S.added = [G, core.group, way];
  for (const n of ['whole', 'ring-bodies']) { const g = S.scene.getObjectByName(n), H = new THREE.Group(); H.name = n + '-drawn'; for (const m of g.children) H.add(pieces(m)); graded.push(...H.children); S.scene.remove(g); S.scene.add(H); S.added.push(H); }
  for (const n of ['pillar-vessel', 'extra', 'colonnade']) { const m = S.scene.getObjectByName(n); if (!m?.isMesh) continue; const g = pieces(m, 12, 3); graded.push(g); m.updateWorldMatrix(true, false); g.applyMatrix4(m.matrixWorld); for (const c of g.children) { c.receiveShadow = m.receiveShadow; c.castShadow = m.castShadow; } S.scene.add(g); m.visible = false; }
  tender = createTender(S, B, glow);
  earth = createEarth(S, glow, B); earth.load.then(wake);
  const folk = await people(B); S.scene.add(folk); S.added.push(folk);
  await breathe('Lighting the engine', .97); resize(); orbit = new OrbitControls(S.camera, canvas); orbit.enableDamping = !calm.matches; orbit.minDistance = 40; orbit.maxDistance = 6000; orbit.keys = {}; orbit.addEventListener('change', wake); orbit.zoomSpeed = .8; S.changed = wake; ui = createUI({ VIEWS, go, move, all, gate, goal, NAMES, setMode, mode, hush, wake, startRide: rideOut, startTour: () => { if (!ride && !waiting) startTour(); }, get ride() { return ride; } });
  $('sound').onclick = $('mute').onclick = flip; face(); document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend(); else if (wants || loading) rouse(); });
  light = S.colours.light; for (const n of ['pointerdown', 'wheel', 'keydown']) addEventListener(n, touch, { passive: true, capture: true });
  panels(); input(); setGates(); tick(); go(location.hash.slice(1), false); draw(); S.scene.traverse(m => { for (const k of ['before', 'own', 'whole']) delete m.userData[k]; }); $('load').hidden = true; document.body.classList.add('ready'); window.ship = { S, halls, free, floorAt, lane, get stand() { return stand; }, get slow() { return slow; }, ui, core, earth, lamp, glow, setClock(t) { pulse = false; clock = t; core.seen = true; core.time(t, false); way.userData.time(t, false); }, gate, goal, all, go, place, VIEWS, startRide, startTour, tender, eyeAt, TOUR, /** one still moment of the tour, for pictures */ tourAt(t) { stand = false; orbit.enabled = false; ride = { t, held: true, tour: true }; view = VIEWS[0]; for (const g in gate) gate[g] = goal[g] = 0; setGates(); earth.place(VIEWS[0].earth); tourDraw(); }, rideAt, setGates, move, pick, get snd() { return snd; }, get ac() { return ac; }, get clock() { return clock; }, get ride() { return ride; }, set rideT(t) { ride.t = t; }, get look() { return look; }, draw, ms: performance.now() - T, get view() { return view; }, get ratio() { return ratio; } }; requestAnimationFrame(t => { last = t; frame(t); }); }
start().catch(e => { console.error(e); lost('The 3D view could not start on this device. Everything the Archive holds is in this list.'); });
