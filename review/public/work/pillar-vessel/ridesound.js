// The sound of the gates and the ride, built round the core's own sound (sound.js). It knows nothing about the page: call go() with where you are and how far each gate has opened.
// No motors, gears or locks: a gate is weight that slides, air that is drawn through the opening, and low strings that open with it. Everything follows the gate itself, so a slow device stays in step.
import { CoreSound, FILES as CORE, LEN, open, breath } from './sound.js';
import { press, ROUND, ease as soft } from './path.js';
const { min, max, hypot, abs, exp } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mod = (t) => ((t % ROUND) + ROUND) % ROUND;
export const FILES = [...CORE, 'mass', 'draw', 'open-outer', 'open-middle', 'open-core', 'let-go', 'rest-1', 'rest-2', ...[1, 2, 3, 4, 5, 6].map((i) => `step-bridge-${i}`)];
const bell = (u) => (u <= 0 || u >= 1 ? 0 : 16 * u * u * (1 - u) ** 2), ez = (t, a, b) => { const u = clamp((t - a) / (b - a)); return u * u * u * (10 - 15 * u + 6 * u * u); };
/** the gates as gates.js moves them. run: how fast the stone goes, 0 to 1, when the gate is g open. gap: how much of the doorway is clear. rests: where something heavy comes to rest */
export const GATES = {
  outer: { z: 966, chord: 'open-outer', pitch: .84, size: 1, run: (g) => bell((g - .22) / .78), gap: (g) => ez(g, .24, 1), rests: [[.93, 1, .56]] },
  middle: { z: 768, chord: 'open-middle', pitch: 1, size: .9, run: (g) => min(1, bell((g - .2) / .44) + bell((g - .56) / .44)), gap: (g) => ez(g, .2, 1), rests: [[.61, 2, .4], [.95, 1, .5]] },
  inner: { z: 404, chord: 'open-core', pitch: 1.12, size: .95, run: (g) => [0, .2, .4, .6, .8, 1].reduce((s, l) => s + bell((g - .16 - .34 * l) / .5), 0) / 4.2, gap: (g) => ez(g, .14, 1), rests: [[.96, 1, .5]] } };
/** places off the bridge: how many walls stand between you and the core */
const WALLS = { ship: .7, street: 1.7, city: 1.3, decks: 1.7, under: 1.7, masts: .9, rings: .7, gardens: .4, court: 1, hall: 1.7, gallery: .3, blades: 1.2 };
export class RideSound extends CoreSound {
  /** the ride begins at this moment of the core's clock, so that the six strikes come once while the core gate opens and again just after you stand in front of it */
  static CLOCK = 18.4;
  constructor(C, buf, out) { super(C, buf, out); const { g } = this, low = (hz, to) => { const n = C.createBiquadFilter(); n.type = 'lowpass'; n.Q.value = .4; n.frequency.value = hz; n.connect(to); return n; };
    // the core now stands behind gates and distance: one more filter and level between it and you
    this.side = C.createStereoPanner(); this.side.connect(this.master); this.wall = g(0, this.side); this.dull = low(400, this.wall); this.lim.disconnect(); this.lim.connect(this.dull);
    this.level.gates = .8; const lim = C.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .012; lim.release.value = .3; lim.connect(this.master); this.glim = lim; const top = C.createBiquadFilter(), cut = C.createBiquadFilter(); cut.type = 'highpass'; cut.Q.value = .5; cut.frequency.value = 44; top.type = 'highshelf'; top.frequency.value = 420; top.gain.value = 7; cut.connect(top); top.connect(lim); this.gates = g(.8, cut); this.low = low; this.st = {}; this.once = []; this.feet = .7; this.n = 0; this.old = null; }
  start(t, clock) { super.start(t, clock); const loop = (n, rate = 1, from = 0) => { const p = this.C.createStereoPanner(), v = this.g(0, p), q = this.low(300, v), s = this.C.createBufferSource(); p.connect(this.gates); s.buffer = this.buf[n]; s.loop = true; s.loopStart = .5; s.loopEnd = .5 + LEN[n]; s.playbackRate.value = rate; s.connect(q); s.start(t, .5 + from); return { s, v, q, p }; };
    this.air = loop('draw', .62); for (const k in GATES) { const i = Object.keys(GATES).indexOf(k); this.st[k] = { g: null, v: 0, mass: loop('mass', 1, 3 * i), air: loop('draw', 1, 2.5 * i), chord: loop(GATES[k].chord) }; } }
  /** begin the music again, from this second of the piece */
  piece(t, from) { for (const s of this.src) s.stop(t + 1.6); const old = this.part, fresh = {}; for (const m in old) { this.to(old[m].gain, 0, t, .3); const s = this.C.createBufferSource(); s.buffer = this.buf['climb-' + m]; s.loop = true; s.loopStart = .5; s.loopEnd = .5 + LEN['climb-' + m]; fresh[m] = this.g(0, this.duck); s.connect(fresh[m]); s.start(t, .5 + from); this.src.push(s); } this.src = this.src.slice(-5); this.part = fresh; this.fresh = true; }
  one(name, t, gain, hz, pan, rate, from) { const p = this.C.createStereoPanner(), v = this.g(gain, p), q = this.low(hz, v), s = this.C.createBufferSource(); p.pan.value = clamp(pan, -1, 1); p.connect(this.gates); s.buffer = this.buf[name]; s.playbackRate.value = rate; s.connect(q); s.start(t); if (from) this.once.push({ v, q, from, gain, end: t + s.buffer.duration / rate }); this.log.push({ t: +t.toFixed(3), what: name, gain: +gain.toFixed(2), gate: from || '' }); }
  /** clock: the core's. pos, right: your place in the ship in metres and your right hand. gate: how far each is open. alive(clock): the snakes. where(point): as in sound.js */
  go(t, { clock, pos, right, gate, place, walking, run, dt, alive, where, tap, speed, cool }) { const [x, y, z] = pos, dx = -x, dy = -62 - y, dz = 12 - z, d = max(20, hypot(dx, dy, dz)), away = max(0, d - 90), axis = !(place in WALLS), jump = this.old && hypot(x - this.old[0], y - this.old[1], z - this.old[2]), pace = this.old && dt > 0 && jump < 30 ? jump / dt : 0; this.old = pos;
    // ---- the core, late by its distance (340 m/s, as its glow), dulled by every gate that is still shut ----
    const c = clock - away / 340; let walls = 1, clear = 1; if (axis) for (const k in GATES) { if (GATES[k].z > z) continue; const o = GATES[k].gap(gate[k]); walls *= .22 + .78 * o ** .7; clear *= .05 + .95 * o ** .8; } else { walls = .3 ** WALLS[place]; clear = .16 ** WALLS[place]; }
    const dist = 1 / (1 + (away / 380) ** 1.3), wide = min(1, 200 / d); this.to(this.wall.gain, dist * walls, t, .08); this.to(this.dull.frequency, max(150, 16000 * clear / (1 + away / 260)), t, .08); this.to(this.side.pan, .75 * clamp((dx * right[0] + dy * right[1] + dz * right[2]) / d, -1, 1), t, .1);
    this.frame(t, c, { far: d / 34, snakes: alive(c), where: (p) => { const [a, b] = where(p); return [a * wide, b]; }, tap, speed, cool });
    // ---- the music: it steps back for the core only as far as the core is heard; its upper voices come in along the way ----
    const r = mod(c), hot = open(r, cool), here = clamp(1.7 * dist * walls); let busy = 0;
    // ---- the gates ----
    for (const k in GATES) { const G = GATES[k], s = this.st[k], g = gate[k], was = s.g ?? g, step = g - was; s.g = g; const D = hypot(x, -84 - y, G.z - z), near = 1.15 / (1 + (D / 330) ** 1.5) * (axis ? 1 : .55), hz = 9000 / (1 + D / 170), pan = .7 * clamp((-x * right[0] + (G.z - z) * right[2]) / max(60, D), -1, 1), real = step && abs(step) < .2, up = step > 0; s.on = real ? 1 : 0; s.hold = real ? .25 : max(0, (s.hold || 0) - dt); const on = s.hold > 0 ? 1 : 0, v = on * G.run(g) * (s.down ? .85 : 1), q = (o, a, f, h) => { this.to(o.v.gain, a * near, t, h); this.to(o.q.frequency, min(f, hz), t, .1); this.to(o.p.pan, pan, t, .1); };
      if (real) { s.down = !up; if (up && was <= .001) this.one('let-go', t, .95 * G.size * near, min(hz, 3000), pan, G.pitch, k); if (!up && was >= .999) this.one('let-go', t, .6 * G.size * near, min(hz, 1400), pan, G.pitch * .9, k);
        if (up) for (const [at, i, a] of G.rests) if (was < at && g >= at) this.one(`rest-${i}`, t, a * G.size * near, min(hz, 2600), pan, G.pitch, k); if (!up && was > .05 && g <= .05) this.one('rest-1', t, 0.62 * G.size * near, min(hz, 2600), pan, G.pitch * .92, k); }
      busy = max(busy, on * near); q(s.mass, .8 * G.size * v ** .7, 260 + 500 * v, .09); this.to(s.mass.s.playbackRate, G.pitch * (.62 + .5 * v), t, .12);
      // passing through the doorway you hear its air, whether or not it moves
      const pass = axis ? exp(-(((z - G.z) / 38) ** 2)) * clamp(pace / 45) : 0; q(s.air, 1.0 * v * (.35 + .65 * G.gap(g)) + .85 * pass, 500 + 2600 * G.gap(g) * v + 900 * pass, .14); this.to(s.air.s.playbackRate, .8 + .35 * v + .2 * pass, t, .2);
      // the strings open with the gate and take their time to leave
      q(s.chord, on * (s.down ? .4 : 1) * (.25 + .75 * soft(.1, .75, g)) * 1.5, 260 + 2200 * soft(.1, .95, g), on ? .5 : 1.5); }
    this.once = this.once.filter((o) => o.end > t); for (const o of this.once) { const D = hypot(x, -84 - y, GATES[o.from].z - z); this.to(o.q.frequency, min(2800, 9000 / (1 + D / 170)), t, .1); }
    // ---- the ship's own air: wider outside, close in the glass corridor. Quiet ----
    const outside = axis ? soft(1000, 1100, z) : .5; this.to(this.air.v.gain, .16 + .3 * outside + .12 * clamp(pace / 60), t, .4); this.to(this.air.q.frequency, 380 + 700 * outside, t, .4);
    this.to(this.duck.gain, (1 - here * (1 - (1 - .5 * hot) * breath(r) * (1 - .45 * press(r)))) * (1 - .22 * clamp(busy)), t, .4); const came = axis ? 1 - soft(650, 1500, z) : .8, k = this.fresh ? .4 : 1; this.fresh = false; for (const [m, a] of [['line', .28 + .17 * came], ['inner', .3 + .4 * came], ['ground', 1]]) this.to(this.part[m].gain, a, t, k);
    if (walking) { this.feet += dt * (run ? 2.5 : 1.75); if (this.feet >= 1) { this.feet -= 1; this.n = (this.n + 1 + (this.count = (this.count || 0) + 1) % 3) % 6; this.one(`step-bridge-${this.n + 1}`, t, this.count % 2 ? .5 : .44, 3200, 0, .94); } } else this.feet = .7;
    this.see = { d, dist, walls, clear, busy, c }; }
}
