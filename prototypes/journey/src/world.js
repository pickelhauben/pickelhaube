/*
  The path: six places from left to right, and what scrolling does between them.
  Progress runs 0 to 1. It is spent holding at a place, then travelling to the next.
*/
const STOPS = [0, 72, 144, 256, 330, 404];
const IDS = ['xiantao', 'wuhan', 'beijing', 'socal', 'sf', 'tucson'];
const HOLD = [1, 1, 1.1, 0.8, 1.1, 1.3];
const MOVE = [1.5, 1.5, 2.4, 1.5, 1.6];
const TOTAL = HOLD.reduce((s, x) => s + x) + MOVE.reduce((s, x) => s + x);
const HOLDS = []; // [start, end] of each place, in progress
{
  let at = 0;
  HOLD.forEach((h, i) => {
    HOLDS.push([at / TOTAL, (at + h) / TOTAL]);
    at += h + (MOVE[i] || 0);
  });
}
const PAD = 0.16 / TOTAL;
const FLIGHTS = MOVE.map((_, i) => [HOLDS[i][1] - PAD, HOLDS[i + 1][0] + PAD]);
const stopProgress = (i) => (i === 0 ? 0 : i === 5 ? 1 : (HOLDS[i][0] + HOLDS[i][1]) / 2);
const nearest = (p) => {
  let i = 0;
  while (i < 5 && p > (HOLDS[i][1] + HOLDS[i + 1][0]) / 2) i++;
  return i;
};

/* The camera drifts while it holds and glides between: a monotone curve through both. */
const cameraX = (() => {
  const knots = [];
  HOLDS.forEach(([a, b], i) => knots.push([a, STOPS[i] - (i ? 3 : 0)], [b, STOPS[i] + (i < 5 ? 3 : 0)]));
  const secant = knots.slice(1).map((k, i) => (k[1] - knots[i][1]) / (k[0] - knots[i][0]));
  const slope = knots.map((_, i) => {
    const a = secant[i - 1];
    const b = secant[i];
    if (a === undefined) return b;
    if (b === undefined) return a;
    return a > 0 && b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  return (p) => {
    let i = 0;
    while (i < knots.length - 2 && p > knots[i + 1][0]) i++;
    const [x0, y0] = knots[i];
    const [x1, y1] = knots[i + 1];
    const h = x1 - x0;
    const t = clamp((p - x0) / h);
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * slope[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * slope[i + 1];
  };
})();

/* Which crossing is under way, how far along it is, and how much of each place shows. */
function moment(p) {
  let seg = 0;
  while (seg < 4 && p >= FLIGHTS[seg + 1][0]) seg++;
  const flight = FLIGHTS.map(([a, b]) => clamp((p - a) / (b - a)));
  const reveal = STOPS.map((_, i) => (i ? smooth(0.42, 0.97, flight[i - 1]) : 1) * (i < 5 ? 1 - smooth(0.06, 0.55, flight[i]) : 1));
  return { seg, t: flight[seg], flight, reveal, camX: cameraX(p) };
}

/* Colour and light at each place. sun: across from the camera, height, size, strength. */
const MOOD = [
  { paper: [0.972, 0.944, 0.902], ink: [0.13, 0.1, 0.075], air: [0.34, 0.37, 0.38], sun: [34, 36, 0.048, 0.9], disc: [0.72, 0.22, 0.14] },
  { paper: [0.953, 0.94, 0.908], ink: [0.105, 0.13, 0.155], air: [0.42, 0.48, 0.52], sun: [-30, 40, 0.042, 0.85], disc: [0.72, 0.22, 0.14] },
  { paper: [0.962, 0.925, 0.855], ink: [0.1, 0.08, 0.065], air: [0.46, 0.42, 0.37], sun: [36, 38, 0.046, 0.92], disc: [0.66, 0.18, 0.13] },
  { paper: [0.968, 0.932, 0.872], ink: [0.19, 0.12, 0.075], air: [0.45, 0.45, 0.43], sun: [-18, 17, 0.07, 0.9], disc: [0.74, 0.25, 0.14] },
  { paper: [0.932, 0.937, 0.92], ink: [0.12, 0.16, 0.175], air: [0.66, 0.7, 0.69], sun: [30, 36, 0.04, 0.55], disc: [0.74, 0.28, 0.2] },
  { paper: [0.962, 0.894, 0.8], ink: [0.17, 0.1, 0.065], air: [0.72, 0.48, 0.33], sun: [62, 34, 0.066, 0.95], disc: [0.77, 0.34, 0.14], land: [0.47, 0.2, 0.1] },
];
/* The shape the ink takes while it crosses: height, wave, how tight, how thick. */
const STROKE = [
  [3.2, 0.9, 0.17, 1.6], // a river
  [9.2, 0.2, 0.05, 1.0], // beams, level and straight
  [7.4, 2.1, 0.085, 1.8], // one great wave
  [6.0, 1.4, 0.11, 3.4], // sea mist
  [4.2, 1.1, 0.2, 4.6], // dust
];
