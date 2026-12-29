// The beat of the ship and the shape of the chamber: shared by every shader, and by the page for what moves.
export const PERIOD = 4.6, SPEED = 340, HEART = [0, -62, 12];
/** one long soft swell after another, never dark. s = metres from the core: the glow is pumped outwards at SPEED */
export const BEAT = `uniform float uTime, uStill; float beat(float s){ float x = .5 + .5 * cos(6.28319 * ((uTime - s / ${SPEED}.0) / ${PERIOD.toFixed(1)} - .109)); return .08 + .92 * x * x * x; }
`;
export const beat = (t, s = 0) => { const x = .5 + .5 * Math.cos(6.28319 * ((t - s / SPEED) / PERIOD - .109)); return .08 + .92 * x * x * x; };
/** a round is five swells; path.js holds what the core does in it */
export const ROUND = 23;
/** the chamber: an upright almond that runs back from the core gate and opens into a room round the heart. half width, half height, centre at z */
export const section = z => { const u = Math.min(1, Math.max(0, (z - 95) / 140)), k = 1 - u * u * (3 - 2 * u); return { w: 50 + 32 * k, h: 74 + 51 * k, c: -79 + 17 * k }; };
export const FRONT = 378, BACK = -60, POWER = 1.7;
export const CHAMBER = `bool inChamber(vec3 w){ if (w.z > ${FRONT}.0 || w.z < ${BACK}.0) return false; float u = clamp((w.z - 95.0) / 140.0, 0.0, 1.0), k = 1.0 - u * u * (3.0 - 2.0 * u); return abs(w.x) / (50.0 + 32.0 * k) + pow(abs(w.y - (-79.0 + 17.0 * k)) / (74.0 + 51.0 * k), ${POWER.toFixed(1)}) < 1.0; }`;
