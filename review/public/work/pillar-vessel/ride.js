// The ride as in v0.15's page.js, unchanged: where the camera is and how far each gate has opened, t seconds in.
import { ease } from './gates.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), DECK = -85.4, EYE = 1.7;
export const RIDE = { end: 32, z: [[0, 1500], [7.5, 1040], [13.5, 830], [21, 500], [32, 99]] };
export function rideAt(t) { const Z = RIDE.z; let z = Z.at(-1)[1]; for (let i = 1; i < Z.length; i++) if (t <= Z[i][0]) { // one smooth curve through the marks
    const [t0, z0] = Z[i - 1], [t1, z1] = Z[i], h = t1 - t0, u = (t - t0) / h, s = k => k <= 0 || k >= Z.length - 1 ? 0 : (Z[k + 1][1] - Z[k - 1][1]) / (Z[k + 1][0] - Z[k - 1][0]); z = z0 * (1 + 2 * u) * (1 - u) ** 2 + h * s(i - 1) * u * (1 - u) ** 2 + z1 * u * u * (3 - 2 * u) + h * s(i) * u * u * (u - 1); break; }
  const down = ease(t, 0, 7.2); return { p: [0, -40 + (DECK + EYE + 40) * down, z], g: { outer: clamp(t / 7, 0, 1), middle: clamp((t - 6) / 6, 0, 1), inner: clamp((t - 12) / 7, 0, 1) } }; }
