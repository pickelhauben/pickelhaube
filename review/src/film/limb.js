/*
  How one limb of the bow bends, as plain numbers (the lower limb mirrors it).

  The limb is a line of given length that leaves the grip upright. y is height,
  z is distance towards the archer. It has a stiff grip, a working part that
  flexes and a stiff ear that does not. The string has one fixed length, so
  drawing it can only be paid for by bending the limbs further.
*/
export const LENGTH = 4.35; // grip centre to the tip of the ear
export const BRIDGE = 0.72; // where the string rests when braced
export const NOCK = 0.985; // where the string is looped
const STEPS = 100;

const smooth = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/** Lean from upright, in radians, at s (0 grip, 1 tip) when bent by `bend`. */
const lean = (s, bend) =>
  -0.12 * smooth(s / 0.14) - // the grip sets the limbs slightly away
  0.72 * smooth((s - 0.14) / 0.56) - // unstrung, they curve away from the archer
  1.6 * smooth((s - 0.69) / 0.09) + // the ear turns sharply forward
  bend * smooth((s - 0.12) / 0.6); // and the string pulls the working part back

/** The whole limb for one amount of bend: points and leans from grip to tip. */
export function curve(bend) {
  const y = new Float64Array(STEPS + 1);
  const z = new Float64Array(STEPS + 1);
  const a = new Float64Array(STEPS + 1);
  const step = LENGTH / STEPS;
  for (let i = 0; i <= STEPS; i++) {
    a[i] = lean(i / STEPS, bend);
    if (!i) continue;
    const mid = (a[i] + a[i - 1]) / 2;
    y[i] = y[i - 1] + Math.cos(mid) * step;
    z[i] = z[i - 1] + Math.sin(mid) * step;
  }
  /** The point at s, moved `out` towards the archer's face of the limb. */
  return (s, out = 0) => {
    const at = Math.max(0, Math.min(1, s)) * STEPS;
    const i = Math.min(STEPS - 1, Math.floor(at));
    const k = at - i;
    const angle = a[i] + (a[i + 1] - a[i]) * k;
    return {
      y: y[i] + (y[i + 1] - y[i]) * k - Math.sin(angle) * out,
      z: z[i] + (z[i + 1] - z[i]) * k + Math.cos(angle) * out,
      angle,
    };
  };
}

/** How the string runs from the nock point (height 0, depth d) up to the tip. */
function run(limb, d) {
  const tip = limb(NOCK, 0.1);
  const bridge = limb(BRIDGE, 0.27);
  // It lies on the bridge only while the bridge stands in the string's way.
  const straight = d + ((tip.z - d) * bridge.y) / tip.y;
  const touching = bridge.z > straight;
  const points = touching ? [bridge, tip] : [tip];
  let length = 0;
  let from = { y: 0, z: d };
  for (const p of points) {
    length += Math.hypot(p.y - from.y, p.z - from.z);
    from = p;
  }
  return { points, length, touching };
}

const solve = (test, lo, hi) => {
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (test(mid)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};

// Braced: bent until the bridges stand BRACE towards the archer.
export const BRACE = 1.3;
const braced = solve((bend) => curve(bend)(BRIDGE, 0.27).z < BRACE, 0.5, 4);
const STRING = run(curve(braced), BRACE).length;

/** The limb and the string's path when the nock point is pulled to depth d. */
export function drawn(d) {
  const at = Math.max(BRACE, d);
  const bend =
    at === BRACE ? braced : solve((b) => run(curve(b), at).length > STRING, braced, braced + 2);
  const limb = curve(bend);
  return { limb, bend, ...run(limb, at) };
}
/** The limb and string after the loose, still ringing: `ring` is the extra bend. */
export function ringing(ring) {
  const limb = curve(braced + ring);
  const at = BRACE + limb(BRIDGE, 0.27).z - curve(braced)(BRIDGE, 0.27).z;
  return { limb, at, ...run(limb, at) };
}
export { braced, STRING };
