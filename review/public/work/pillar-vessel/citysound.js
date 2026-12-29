// The sound of the outer city (v0.16, bronze). It reads where things stand from the city itself (neon.js), so when the city changes its sounds move along.
// Nothing electric and no motors: bronze that turns is a glass rubbed round its rim and slowed down, dust is moving air, power in the walls is low strings.
// TO CHANGE THE CITY'S SOUND, change the two tables below. Numbers are loudness, 1 is full.
import { RideSound, FILES as RIDE } from './ridesound.js';
import { LEN, open } from './sound.js';
import { pump, ROUND } from './path.js';
const { min, max, hypot, abs, sin, cos, floor, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), fract = (x) => x - floor(x), rnd = (n) => fract(abs(sin(n * 12.9898) * 43758.5453)), ez = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
/** sounds that come from a thing. voices: how many of the nearest are heard. reach: metres until it is half as loud. top: brightest it gets, in Hz */
export const THINGS = {
  bronze: { files: ['turn-low', 'turn-mid'], voices: 4, level: .62, reach: 11, top: 1000 },   // rings overhead and dials on the walls
  ember: { files: ['ember'], voices: 3, level: .85, reach: 12, top: 2200 },                    // the small cores people try to build
  people: { files: ['people'], voices: 2, level: .28, reach: 9, top: 1100 },                   // in front of the lit shops
  carrier: { files: ['carrier'], voices: 3, level: 1.1, reach: 9, top: 1100 } };               // the small carriers: air only
/** sounds that are all round you, by view: [loudness, brightest Hz]. all: everything from the table above. wide: how much further things carry there */
export const PLACES = {
  street: { all: 1, wide: 1, drizzle: [.30, 5000], stream: [.42, 2400], crowd: [.16, 600], channel: [.75, 330], wind: [.10, 700], steps: 1 },
  city: { all: 1.1, wide: 3.2, drizzle: [.20, 3600], stream: [.10, 1200], crowd: [.24, 520], channel: [.55, 260], wind: [.42, 1100], steps: 0 },
  decks: { all: 1.1, wide: 2.6, drizzle: [.05, 900], stream: [0, 900], crowd: [.36, 700], channel: [.80, 300], wind: [.26, 600], steps: 0 },
  under: { all: 1.1, wide: 3, drizzle: [.09, 800], stream: [0, 900], crowd: [.15, 420], channel: [.85, 240], wind: [.50, 800], steps: 0 } };
const BEDS = { drizzle: ['drizzle', 1], stream: ['stream', 1], crowd: ['people', .84], channel: ['channel', 1], wind: ['draw', .7] };
export const FILES = [...RIDE, 'turn-low', 'turn-mid', 'stream', 'ember', 'drizzle', 'people', 'carrier', 'channel', ...[1, 2, 3, 4, 5, 6].map((i) => `step-wet-${i}`)];
/** the city's own lists, turned into things that can sound */
export function read({ signs, rigs, traffic, hoops, LANE }) { return {
  bronze: [...hoops.map(([a, s]) => ({ p: [sin(a) * 998, LANE, cos(a) * 998], turn: s > .5 ? .16 : -.16, s, w: 1 })), ...signs.filter((s) => s.kind === 0 && s.w > s.h).map((s) => ({ p: s.p.toArray(), turn: .22, s: s.s, w: clamp(s.w / 9, .4, 1.2) }))],
  ember: rigs.map((r, i) => ({ p: r.p.toArray(), mode: r.mode, s: i * 3.7 + 1, w: clamp(r.R / 4, .55, 1.3) })), people: signs.filter((s) => s.kind === 2).map((s) => ({ p: s.p.toArray(), s: s.s, w: 1 })), carrier: traffic.map(([r, y, a, v, k]) => ({ r, y, a, v, k, w: r === 998 ? .55 : 1.2 })) }; }
/** where a carrier is at this moment of the clock: the same sums as in neon.js */
const way = (o, t) => { const a = o.a + o.v * t, f = abs(((((a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI), dive = o.r > 1040 ? (1 - ez(.16, .34, f)) * (o.y > -100 ? -210 : -120) : 0; return [sin(a) * o.r, o.y + dive + (o.r === 998 ? 0 : 2 * sin(a * 9 + o.k * 6)), cos(a) * o.r]; };
/** how strongly a small core burns: 0 evenly, 1 it stutters, 2 it swells, flies apart and gathers again every 8 s, 3 it is nearly out */
export const burn = (o, c) => { const t = c + o.s * 9; if (o.mode === 0) return .8 + .15 * sin(t * .9); if (o.mode === 1) return rnd(floor(t * 5) + o.s) > .38 ? .95 : .3; if (o.mode === 2) { const u = fract(t / 8); return .35 + .65 * ez(0, .52, u) * (1 - ez(.66, .74, u)) + .5 * ez(.54, .57, u) * (1 - ez(.58, .7, u)); } return .14 + .75 * max(0, sin(t * .45)) ** 6; };
/** the street answers: stone walls 7 to 9 m apart */
function street(C) { const n = floor(1.5 * C.sampleRate), b = C.createBuffer(2, n, C.sampleRate); let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 1073741824 - 1; for (let ch = 0; ch < 2; ch++) { const x = b.getChannelData(ch); let y = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / C.sampleRate; y += (.12 + .4 * Math.exp(-t * 5)) * (R() - y); x[i] = y * (t < .018 ? 0 : Math.exp(-t * 4.6)) * min(1, (n - i) / 4800); e += x[i] ** 2; } e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) x[i] *= e; } return b; }
export class CitySound extends RideSound {
  constructor(C, buf, out, things) { super(C, buf, out); this.things = things; const { g } = this; this.level.city = .8; const lim = C.createDynamicsCompressor(); lim.threshold.value = -12; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .012; lim.release.value = .3; const cut = C.createBiquadFilter(); cut.type = 'highpass'; cut.Q.value = .5; cut.frequency.value = 42; this.city = g(.8, cut); const trim = g(.74, lim); cut.connect(trim); lim.connect(this.master); this.clim = lim;
    const v = C.createConvolver(); v.normalize = false; v.buffer = street(C); const thin = C.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 190; thin.connect(v); this.echo = g(.35, thin); v.connect(this.city); this.pools = {}; this.beds = {}; this.look = 0; this.walk = .7; this.k = 0; this.oldc = null; this.moves = 1; }
  start(t, clock) { super.start(t, clock); const loop = (n, rate, from, wet) => { const p = this.C.createStereoPanner(), v = this.g(0, p), q = this.low(300, v), s = this.C.createBufferSource(), L = LEN[n]; p.connect(this.city); if (wet) p.connect(this.echo); s.buffer = this.buf[n]; s.loop = true; s.loopStart = .5; s.loopEnd = .5 + L; s.playbackRate.value = rate; s.connect(q); s.start(t, .5 + (from % L)); return { s, v, q, p, rate }; };
    for (const k in BEDS) this.beds[k] = loop(BEDS[k][0], BEDS[k][1], 3.1); for (const k in THINGS) { const T = THINGS[k]; this.pools[k] = Array.from({ length: T.voices }, (_, i) => ({ ...loop(T.files[i % T.files.length], 1, 2.7 * i + 1.3, true), item: null, free: 0 })); } }
  go(t, o) { const P = PLACES[o.place], { clock: c, pos, right, dt } = o; super.go(t, P ? { ...o, walking: false } : o); const live = this.oldc === null || dt <= 0 ? 0 : clamp(abs(c - this.oldc) / dt); this.oldc = c; this.moves += (live - this.moves) * .06;
    const late = this.see.c, r = ((late % ROUND) + ROUND) % ROUND, hot = open(r, o.cool), b = pump(late), soft = .35 + .65 * this.moves;
    // ---- all round you. Dust and the power in the walls follow the core: they swell with its glow, and most when it is struck ----
    for (const k in BEDS) { const [a, hz] = P ? P[k] : [0, 300], s = this.beds[k], by = k === 'stream' ? (.75 + .35 * b + .25 * hot) * soft : k === 'channel' ? .22 + .33 * b + .75 * hot : 1; this.to(s.v.gain, a * by, t, .35); this.to(s.q.frequency, hz * (k === 'channel' ? 1 + .5 * hot : 1), t, .3); }
    // ---- things with a place ----
    const at = (k, i) => (k === 'carrier' ? way(i, c) : i.p), far = (p) => hypot(p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]); const again = (this.look -= dt) <= 0; if (again) this.look = .25; const heard = {};
    for (const k in THINGS) { const T = THINGS[k], pool = this.pools[k]; if (!P) { for (const s of pool) { this.to(s.v.gain, 0, t, .3); s.item = null; } continue; }
      if (again) { const near = []; for (const i of this.things[k]) { const d = far(at(k, i)); if (d < T.reach * P.wide * 14) near.push([i.w / (1 + (d / T.reach / P.wide) ** 1.7), i]); } near.sort((x, y) => y[0] - x[0]); const best = near.slice(0, T.voices).map((x) => x[1]); for (const s of pool) if (s.item && !best.includes(s.item)) { s.item = null; s.free = t + .5; s.last = null; } for (const i of best) if (!pool.some((s) => s.item === i)) { const s = pool.find((x) => !x.item && x.free <= t); if (s) { s.item = i; s.fresh = true; } } }
      for (const s of pool) { const i = s.item; if (!i) { this.to(s.v.gain, 0, t, .14); continue; } const p = at(k, i), d = max(1, far(p)), side = ((p[0] - pos[0]) * right[0] + (p[1] - pos[1]) * right[1] + (p[2] - pos[2]) * right[2]) / d; let a = i.w / (1 + (d / T.reach / P.wide) ** 1.7), f = 1, h = .12, rate = s.rate;
        if (k === 'bronze') { a *= (.78 + .22 * sin(c * i.turn + i.s * 40)) * soft; rate *= 1 + .006 * (rnd(i.s * 7) - .5); } if (k === 'ember') { const u = burn(i, c); a *= u; f = .45 + .55 * u; h = i.mode === 1 ? .035 : .1; rate *= .8 + .35 * rnd(i.s); }
        if (k === 'carrier') { const pace = s.last != null && dt > 0 && !s.fresh ? clamp((d - s.last) / dt, -60, 60) : 0; s.last = d; a *= soft * this.moves; rate *= (i.r === 998 ? 1.15 : .85) / (1 + pace / 340 * 1.6); } s.fresh = false;
        const m = a * T.level * P.all; this.to(s.v.gain, m, t, h); this.to(s.q.frequency, max(160, (T.top * f) / (1 + d / 90)), t, h); this.to(s.p.pan, clamp(side * min(1, d / 4), -1, 1) * .85, t, .1); this.to(s.s.playbackRate, rate, t, .1); heard[k] = max(heard[k] || 0, m); } }
    // ---- your own steps on wet stone ----
    if (P?.steps && o.walking) { this.walk += dt * (o.run ? 2.5 : 1.75); if (this.walk >= 1) { this.walk -= 1; this.k = (this.k + 1 + (this.kc = (this.kc || 0) + 1) % 3) % 6; const s = this.C.createBufferSource(), v = this.g((this.kc % 2 ? .62 : .54) * P.steps, this.city); v.connect(this.echo); s.buffer = this.buf[`step-wet-${this.k + 1}`]; s.playbackRate.value = .94 + .06 * rnd(this.kc); s.connect(v); s.start(t); this.log.push({ t: +t.toFixed(3), what: `step-wet-${this.k + 1}`, gain: 1 }); } } else this.walk = .7;
    this.see.city = P ? 1 : 0; this.heard = heard; }
}
