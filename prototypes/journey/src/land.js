/*
  The hills: real meshes shaded as ink wash.
  [centre x, z, half width, height, depth, place (0 to 5), kind, seed]
*/
const LAND = [
  // Xiantao: the plain is flat, so the hills stay far off and low.
  [-34, -95, 26, 13, 9, 0, 'peak', 3],
  [-4, -120, 34, 19, 10, 0, 'peak', 11],
  [30, -100, 24, 12, 9, 0, 'peak', 5],
  [58, -130, 34, 15, 10, 0, 'peak', 8],
  [-18, -58, 13, 6.2, 5, 0, 'peak', 21],
  [9, -66, 16, 7.5, 6, 0, 'peak', 14],
  [24, -44, 9, 3.6, 4, 0, 'peak', 9],
  [-14, -30, 7, 2.3, 3, 0, 'peak', 4],
  [19, -24, 6, 1.4, 2.5, 0, 'peak', 17],
  // Wuhan: Snake Hill under the tower, Turtle Hill where the bridge lands.
  [40, -125, 30, 11, 9, 1, 'peak', 41],
  [106, -118, 32, 13, 9, 1, 'peak', 42],
  [72, -145, 40, 15, 9, 1, 'peak', 43],
  [61, -34, 12, 3.1, 4, 1, 'round', 44],
  [101, -19, 7, 1.7, 3, 1, 'round', 45],
  // Beijing: mountains to the north, with the wall along two of their crests.
  [127, -76, 27, 12.5, 9, 2, 'peak', 51],
  [167, -84, 29, 15, 9, 2, 'peak', 52],
  [146, -130, 44, 20, 10, 2, 'peak', 53],
  [103, -112, 26, 11, 9, 2, 'peak', 54],
  [192, -120, 30, 13, 9, 2, 'peak', 55],
  // Southern California: long flat-topped bluffs that fall to the sea.
  [232, -125, 36, 10, 9, 3, 'bluff', 31],
  [278, -105, 34, 13, 9, 3, 'peak', 12],
  [310, -90, 26, 10, 8, 3, 'peak', 27],
  [274, -52, 20, 6.5, 5, 3, 'bluff', 19],
  [290, -34, 13, 4.6, 4, 3, 'bluff', 23],
  [272, -22, 9, 2.2, 2.5, 3, 'bluff', 6],
  [245, -44, 8, 1.6, 2.5, 3, 'peak', 33],
  // San Francisco: round headlands around the bay.
  [303, -82, 24, 10, 9, 4, 'round', 61],
  [350, -96, 30, 13, 9, 4, 'round', 62],
  [326, -135, 46, 13, 10, 4, 'round', 63],
  [357, -48, 15, 4.2, 4, 4, 'round', 64],
  [303, -20, 8, 2.2, 3, 4, 'round', 65],
  // Tucson: bare, broken ridges above the desert floor.
  [383, -100, 34, 15, 10, 5, 'ridge', 71],
  [425, -86, 30, 17, 10, 5, 'ridge', 72],
  [404, -142, 52, 20, 10, 5, 'ridge', 73],
  [374, -54, 13, 3.6, 4, 5, 'ridge', 74],
  [440, -50, 16, 4.4, 5, 5, 'ridge', 75],
  // Low islets and spits in the middle distance: something to measure the water by.
  [-17, -15, 6, 0.9, 2, 0, 'round', 81],
  [23, -13, 4, 0.6, 1.5, 0, 'round', 82],
  [55, -20, 6, 0.8, 2, 1, 'round', 83],
  [118, -40, 9, 1.4, 3, 2, 'round', 84],
  [236, -18, 7, 0.8, 2, 3, 'bluff', 85],
  [312, -44, 5, 1.1, 2, 4, 'round', 86],
  [348, -16, 6, 0.8, 2, 4, 'round', 87],
  [381, -30, 7, 1.0, 3, 5, 'ridge', 88],
  [432, -24, 8, 1.2, 3, 5, 'ridge', 89],
];
const COLS = 96;
const ROWS = 22;

function surface([cx, cz, w, h, d, , kind, seed], u, v) {
  const edge = Math.abs(u);
  const grain = fbm(u * 2.6 + seed, seed * 1.7);
  let shape;
  if (kind === 'bluff') shape = smooth(1, 0.62, edge) * (0.74 + 0.34 * fbm(u * 3.1 + seed, seed));
  else if (kind === 'round') shape = Math.pow(Math.max(0, 1 - u * u), 1.3) * (0.78 + 0.4 * grain);
  else if (kind === 'ridge') shape = Math.pow(Math.max(0, 1 - Math.pow(edge, 2)), 1.1) * (0.3 + 1.2 * fbm(u * 4.4 + seed, seed));
  else shape = Math.pow(Math.max(0, 1 - Math.pow(edge, 1.5)), 1.25) * (0.45 + 1.1 * grain);
  const crest = h * shape * (1 + 0.16 * (noise(u * 19 + seed, 1) - 0.5));
  const gully = fbm(u * 8 + seed * 3 + v * 1.1, v * 2.2 + seed) - 0.5;
  const rise = kind === 'bluff' ? Math.pow(v, 0.85) : Math.pow(v, 1.1);
  return [
    cx + u * w + (fbm(v * 3 + seed, u * 5) - 0.5) * w * 0.07,
    crest * rise,
    cz + d * (1 - v) * (crest / h) + gully * d * 1.1 * (1 - v * 0.6),
    gully,
  ];
}

const rocky = (kind) => (kind === 'bluff' ? 1 : kind === 'ridge' ? 0.7 : 0);

function buildLand() {
  return LAND.map((m) => {
    const data = new Float32Array((COLS + 1) * (ROWS + 1) * 8);
    let o = 0;
    for (let j = 0; j <= ROWS; j++)
      for (let i = 0; i <= COLS; i++) {
        const u = (i / COLS) * 2 - 1;
        const v = j / ROWS;
        const p = surface(m, u, v);
        const a = surface(m, u + 0.012, v);
        const b = surface(m, u, Math.min(1, v + 0.03));
        const c = surface(m, u, Math.max(0, v - 0.03));
        const n = unit(cross(sub(a, p), sub(b, c)));
        data.set([p[0], p[1], p[2], n[0], n[1], n[2], v, p[3]], o);
        o += 8;
      }
    return { data, x: m[0], place: m[5], seed: m[7], rock: rocky(m[6]) };
  });
}

/* Where brush dabs fall on the hills of one place: more of them near the crests. */
function dabs(random, place, count) {
  const hills = LAND.filter((m) => m[5] === place);
  const weight = hills.map((m) => (m[2] * m[3]) / (1 + Math.abs(m[1]) / 40));
  const total = weight.reduce((s, x) => s + x, 0);
  const out = [];
  while (out.length < count) {
    let pick = random() * total;
    let k = 0;
    while (pick > weight[k]) pick -= weight[k++];
    const m = hills[k];
    const u = random() * 2 - 1;
    const moss = random() < 0.14; // dots along the crest
    const cliff = m[6] === 'bluff';
    const bed = (1 + Math.floor(random() * 5)) / 5.4 + (random() - 0.5) * 0.035;
    const v = moss ? 0.97 + random() * 0.05 : cliff ? bed : 0.25 + Math.pow(random(), 0.6) * 0.75;
    const p = surface(m, u, Math.min(1, v));
    if (!moss && !cliff && p[3] > 0.08 && random() < 0.7) continue; // strokes gather in the gullies
    const far = 1 + Math.abs(m[1]) / 45;
    const slope = surface(m, u + 0.03, 1)[1] - surface(m, u - 0.03, 1)[1];
    out.push({
      p: [p[0] + (random() - 0.5) * 0.2, p[1] + (moss ? random() * 0.22 * far : 0), p[2] + 0.18],
      size: (moss ? 0.16 + random() * 0.2 : 0.22 + Math.pow(random(), 3) * 0.75) * Math.sqrt(far),
      angle: moss
        ? random() * 3
        : cliff
          ? (random() - 0.5) * 0.12
          : Math.atan(clamp(slope, -3, 3)) * 0.6 + (u < 0 ? 1.05 : -1.05) * (0.6 + random() * 0.4),
      aspect: moss ? 1.1 : cliff ? 6 + random() * 4 : 2.6 + random() * 2.4,
      alpha: moss ? 0.7 : 0.16 + random() * 0.42,
      seed: random(),
    });
  }
  return out.sort((a, b) => a.p[0] - b.p[0]); // left stays left in flight
}
