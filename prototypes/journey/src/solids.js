/*
  Landmarks as real geometry, so they turn and hide one another as the camera
  passes. Every face carries a colour and a direction.
*/
const RED = [0.6, 0.16, 0.11];
const DEEP = [0.36, 0.09, 0.07];
const TILE = [0.72, 0.5, 0.17];
const DARK = [0.14, 0.11, 0.09];
const STONE = [0.6, 0.57, 0.52];
const MARBLE = [0.82, 0.78, 0.69];
const STEEL = [0.27, 0.31, 0.34];
const ORANGE = [0.7, 0.23, 0.12];
const CACTUS = [0.2, 0.22, 0.12];

function mason() {
  const v = [];
  const tri = (a, b, c, col) => {
    const n = unit(cross(sub(b, a), sub(c, a)));
    for (const p of [a, b, c]) v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2]);
  };
  const quad = (a, b, c, d, col) => {
    tri(a, b, c, col);
    tri(a, c, d, col);
  };
  // A block standing on y, turned by yaw about its own middle.
  const box = (x, y, z, w, h, d, col, yaw = 0, top = w) => {
    const s = Math.sin(yaw);
    const k = Math.cos(yaw);
    const at = (i, j, l) => {
      const wide = (j ? top : w) / 2;
      const px = i * wide;
      const pz = (l * d) / 2;
      return [x + px * k - pz * s, y + j * h, z + px * s + pz * k];
    };
    quad(at(-1, 0, 1), at(1, 0, 1), at(1, 1, 1), at(-1, 1, 1), col);
    quad(at(1, 0, -1), at(-1, 0, -1), at(-1, 1, -1), at(1, 1, -1), col);
    quad(at(1, 0, 1), at(1, 0, -1), at(1, 1, -1), at(1, 1, 1), col);
    quad(at(-1, 0, -1), at(-1, 0, 1), at(-1, 1, 1), at(-1, 1, -1), col);
    quad(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), col);
  };
  // A square beam from one point to another.
  const bar = (a, b, t, col) => {
    const dir = unit(sub(b, a));
    const side = unit(cross(dir, Math.abs(dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]));
    const up = cross(side, dir);
    const at = (p, i, j) => [p[0] + (side[0] * i + up[0] * j) * t, p[1] + (side[1] * i + up[1] * j) * t, p[2] + (side[2] * i + up[2] * j) * t];
    const ring = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    ring.forEach(([i, j], n) => {
      const [p, q] = ring[(n + 1) % 4];
      quad(at(a, i, j), at(a, p, q), at(b, p, q), at(b, i, j), col);
    });
  };
  // A round stem along a path, closed with a rounded tip.
  const tube = (path, r, col, sides = 8) => {
    const rings = path.map((p, i) => {
      const dir = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
      const side = unit(cross(dir, [0, 0, 1]));
      const front = unit(cross(side, dir));
      const wide = i === path.length - 1 ? r * 0.72 : r;
      return Array.from({ length: sides }, (_, k) => {
        const a = (k / sides) * Math.PI * 2;
        return [0, 1, 2].map((c) => p[c] + (side[c] * Math.cos(a) + front[c] * Math.sin(a)) * wide);
      });
    });
    for (let i = 0; i + 1 < rings.length; i++)
      for (let k = 0; k < sides; k++) {
        const n = (k + 1) % sides;
        quad(rings[i][k], rings[i][n], rings[i + 1][n], rings[i + 1][k], col);
      }
    const end = path[path.length - 1];
    const dir = unit(sub(end, path[path.length - 2]));
    const tip = [0, 1, 2].map((c) => end[c] + dir[c] * r * 0.32);
    const last = rings[rings.length - 1];
    for (let k = 0; k < sides; k++) tri(last[k], last[(k + 1) % sides], tip, col);
  };
  // A tiled roof: concave slopes, eaves that lift at the corners.
  const roof = (x, y, z, w, d, h, ridge, lift, col, trim = DARK) => {
    const N = 10;
    const flick = (s) => lift * Math.pow(Math.abs(s), 3);
    for (const front of [1, -1]) {
      const rows = [0, 0.45, 1].map((r) =>
        Array.from({ length: N + 1 }, (_, i) => {
          const s = (i / N) * 2 - 1;
          return [x + (s * lerp(w, ridge, r)) / 2, y + h * Math.pow(r, 1.35) + flick(s) * (1 - r) * (1 - r), z + front * (d / 2) * (1 - r)];
        }),
      );
      for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) quad(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i], col);
      for (let i = 0; i < N; i++) bar(rows[0][i], rows[0][i + 1], 0.11, trim);
    }
    for (const side of [-1, 1]) {
      const edge = Array.from({ length: 7 }, (_, i) => {
        const s = (i / 6) * 2 - 1;
        return [x + (side * w) / 2, y + flick(s), z + (s * d) / 2];
      });
      const peak = [x + (side * ridge) / 2, y + h, z];
      for (let i = 0; i < 6; i++) tri(edge[i], edge[i + 1], peak, col);
      bar([x + (side * w) / 2, y + lift, z + d / 2], peak, 0.12, trim);
    }
    bar([x - ridge / 2, y + h, z], [x + ridge / 2, y + h, z], 0.22, trim);
  };
  return { v, tri, quad, box, bar, tube, roof };
}

const crestY = (seed, u = 0) => surface(LAND.find((m) => m[7] === seed), u, 1)[1];

function wuhan(m) {
  // Yellow Crane Tower, five storeys on Snake Hill.
  const x = 60;
  const z = -32.5;
  let y = crestY(44, -0.08) - 0.5;
  m.box(x, y, z, 6, 0.7, 4, STONE);
  y += 0.7;
  for (let k = 0; k < 5; k++) {
    const w = 3.9 - k * 0.45;
    m.box(x, y, z, w, 0.85, w * 0.7, DEEP);
    for (let c = 0; c < 5; c++) m.box(x - w / 2 + (c * w) / 4, y, z + w * 0.36, 0.13, 0.85, 0.13, RED);
    y += 0.8;
    const top = k === 4;
    m.roof(x, y, z, w + 1.7, w * 0.7 + 1.5, top ? 1.5 : 0.55, top ? w * 0.35 : w * 0.85, 0.42, TILE);
    y += top ? 1.5 : 0.3;
  }
  m.box(x, y, z, 0.34, 0.6, 0.34, TILE, 0, 0.08);

  // The first Yangtze bridge: road above rail, a steel truss on stone piers.
  const a = [65, 0, -37];
  const b = [96, 0, -7];
  const along = unit(sub(b, a));
  const across = [-along[2], 0, along[0]];
  const length = Math.hypot(...sub(b, a));
  const yaw = Math.atan2(along[2], along[0]);
  const at = (t, y, s = 0) => [a[0] + along[0] * length * t + across[0] * s, y, a[2] + along[2] * length * t + across[2] * s];
  for (const s of [-0.75, 0.75]) {
    m.bar(at(0, 1.25, s), at(1, 1.25, s), 0.18, STEEL);
    m.bar(at(0, 2.45, s), at(1, 2.45, s), 0.22, STEEL);
    m.bar(at(0, 2.72, s * 1.25), at(1, 2.72, s * 1.25), 0.06, DARK);
    const bays = 40;
    for (let i = 0; i <= bays; i++) {
      m.bar(at(i / bays, 1.25, s), at(i / bays, 2.45, s), 0.1, STEEL);
      if (i < bays) m.bar(at(i / bays, i % 2 ? 2.45 : 1.25, s), at((i + 1) / bays, i % 2 ? 1.25 : 2.45, s), 0.09, STEEL);
    }
  }
  const mid = at(0.5, 2.45);
  m.box(mid[0], 2.5, mid[2], length, 0.12, 1.9, STONE, yaw);
  for (let i = 1; i < 9; i++) {
    const p = at(i / 9, 0);
    m.box(p[0], 0, p[2], 1.1, 1.2, 2.1, STONE, yaw, 0.85);
  }
  for (const t of [0.015, 0.985])
    for (const s of [-1.5, 1.5]) {
      const p = at(t, 0, s);
      m.box(p[0], 0, p[2], 1.1, 3.9, 1.1, STONE, yaw);
      m.roof(p[0], 3.9, p[2], 1.7, 1.7, 0.8, 0.25, 0.22, DEEP);
    }

  // The city behind, only as pale blocks: no particular buildings are claimed.
  const random = seeded(12);
  for (let i = 0; i < 46; i++) {
    const h = 2 + random() * random() * 9;
    m.box(48 + random() * 58, 0, -96 - random() * 20, 0.7 + random() * 1.7, h, 1.2, [0.7, 0.73, 0.76]);
  }
}

function beijing(m) {
  // The Great Wall, following two real crests of the far hills.
  for (const [seed, from, to] of [[51, -0.82, 0.78], [52, -0.8, 0.82]]) {
    const hill = LAND.find((h) => h[7] === seed);
    const N = 70;
    const line = Array.from({ length: N + 1 }, (_, i) => {
      const p = surface(hill, lerp(from, to, i / N), 1);
      return [p[0], p[1] - 0.25, p[2] + 0.55];
    });
    const up = (p, h) => [p[0], p[1] + h, p[2]];
    for (let i = 0; i < N; i++) {
      const a = line[i];
      const b = line[i + 1];
      m.quad(a, b, up(b, 1.15), up(a, 1.15), [0.7, 0.63, 0.52]);
      m.bar(up(a, 1.2), up(b, 1.2), 0.2, DARK);
      for (const t of [0.25, 0.75]) {
        const c = mix3(a, b, t);
        m.box(c[0], c[1] + 1.2, c[2], 0.34, 0.42, 0.3, DARK);
      }
    }
    for (let i = 4; i <= N; i += 14) {
      const p = line[i];
      m.box(p[0], p[1], p[2] + 0.2, 2.3, 2.7, 1.9, [0.55, 0.48, 0.4], 0, 2.05);
      for (const dx of [-0.85, -0.28, 0.29, 0.86]) m.box(p[0] + dx, p[1] + 2.7, p[2] + 0.2, 0.34, 0.45, 1.9, DARK);
      for (const dx of [-0.45, 0.45]) m.box(p[0] + dx, p[1] + 1.5, p[2] + 1.2, 0.36, 0.7, 0.05, DARK);
    }
  }

  // The hall on its three marble terraces.
  const x = 149;
  const z = -29;
  [[19, 8], [17, 6.6], [15, 5.2]].forEach(([w, d], i) => {
    m.box(x, i * 0.62, z, w, 0.6, d, MARBLE);
    for (let px = -w / 2 + 0.2; px <= w / 2; px += 0.75) m.box(x + px, i * 0.62 + 0.6, z + d / 2, 0.12, 0.34, 0.12, STONE);
    m.bar([x - w / 2, i * 0.62 + 0.86, z + d / 2], [x + w / 2, i * 0.62 + 0.86, z + d / 2], 0.07, STONE);
  });
  let y = 1.86;
  m.box(x, y, z, 11, 2.1, 3.4, RED);
  for (let i = 0; i <= 12; i++) m.box(x - 5.9 + i * (11.8 / 12), y, z + 2.1, 0.22, 2.1, 0.22, DEEP);
  y += 2.05;
  m.roof(x, y, z, 14.4, 6.4, 1.5, 9.4, 0.75, TILE);
  y += 0.95;
  m.box(x, y, z, 9, 1.15, 2.6, RED);
  m.bar([x - 4.5, y + 0.9, z + 1.35], [x + 4.5, y + 0.9, z + 1.35], 0.22, TILE);
  y += 1.1;
  m.roof(x, y, z, 11.8, 5.2, 2.3, 6.4, 0.75, TILE);
  for (const s of [-1, 1]) m.box(x + s * 3.2, y + 2.3, z, 0.4, 0.7, 0.35, DARK, 0, 0.14);

  // The moat's stone bank, then the outer wall with its doorways and the tower at its corner.
  m.box(154, 0, -18.4, 52, 0.3, 2.6, STONE);
  m.box(154, 0.3, -17.3, 52, 0.08, 0.4, MARBLE);
  m.box(154, 0, -20.5, 50, 1.05, 0.9, RED);
  m.box(154, 1.05, -20.5, 50.2, 0.18, 1.25, TILE);
  for (const dx of [141.5, 146.8, 151.2, 156.5]) {
    const big = dx > 144 && dx < 153;
    const w = big ? 0.95 : 0.72;
    const h = big ? 0.45 : 0.36;
    const front = -20.02;
    m.quad([dx - w / 2, 0, front], [dx + w / 2, 0, front], [dx + w / 2, h, front], [dx - w / 2, h, front], DARK);
    for (let i = 0; i < 8; i++) {
      const p = (a) => [dx - (Math.cos(a) * w) / 2, h + (Math.sin(a) * w) / 2, front];
      m.tri([dx, h, front], p(((i + 1) / 8) * Math.PI), p((i / 8) * Math.PI), DARK);
    }
  }
  const tx = 131;
  const tz = -19;
  m.box(tx, 0, tz, 3.8, 2.4, 3, RED);
  m.roof(tx, 2.4, tz, 5.6, 4.4, 0.75, 3, 0.5, TILE);
  m.box(tx, 2.85, tz, 2.8, 0.9, 2.2, RED);
  m.roof(tx, 3.7, tz, 4.4, 3.4, 0.7, 2.2, 0.5, TILE);
  m.box(tx, 4.1, tz, 1.8, 0.8, 1.4, RED);
  m.roof(tx, 4.85, tz, 3.2, 2.6, 1.35, 0.5, 0.45, TILE);
  m.box(tx, 6.15, tz, 0.4, 0.75, 0.4, TILE, 0, 0.08);
}

function sanFrancisco(m) {
  // The Golden Gate Bridge: two towers, two cables, the deck hung between.
  const a = [308, 0, -15];
  const b = [360, 0, -47];
  const along = unit(sub(b, a));
  const across = [-along[2], 0, along[0]];
  const length = Math.hypot(...sub(b, a));
  const yaw = Math.atan2(along[2], along[0]);
  const at = (t, y, s = 0) => [a[0] + along[0] * length * t + across[0] * s, y, a[2] + along[2] * length * t + across[2] * s];
  const T1 = 0.27;
  const T2 = 0.66;
  const HIGH = 11.2;
  const DECK = 2.9;
  for (const t of [T1, T2]) {
    const foot = at(t, 0);
    m.box(foot[0], 0, foot[2], 2.2, 1, 3.4, STONE, yaw, 1.8);
    for (const s of [-1, 1]) {
      const p = at(t, 0, s);
      m.box(p[0], 1, p[2], 0.85, DECK, 0.6, ORANGE, yaw, 0.75);
      m.box(p[0], 1 + DECK, p[2], 0.75, 3.6, 0.55, ORANGE, yaw, 0.62);
      m.box(p[0], 4.6 + DECK, p[2], 0.62, HIGH - 4.6 - DECK, 0.5, ORANGE, yaw, 0.46);
    }
    for (const y of [DECK + 2.6, DECK + 4.6, DECK + 6.4, HIGH - 0.25]) m.bar(at(t, y, -1), at(t, y, 1), y > HIGH - 1 ? 0.62 : 0.46, ORANGE);
  }
  const height = (t) => {
    if (t < T1) return lerp(DECK + 0.3, HIGH, Math.pow(t / T1, 1.6));
    if (t > T2) return lerp(DECK + 0.3, HIGH, Math.pow((1 - t) / (1 - T2), 1.6));
    const u = ((t - T1) / (T2 - T1)) * 2 - 1;
    return DECK + 0.7 + (HIGH - DECK - 0.7) * u * u;
  };
  const N = 90;
  for (const s of [-1, 1]) {
    for (let i = 0; i < N; i++) m.bar(at(i / N, height(i / N), s), at((i + 1) / N, height((i + 1) / N), s), 0.17, ORANGE);
    for (let i = 1; i < N; i += 2) m.bar(at(i / N, DECK, s), at(i / N, height(i / N), s), 0.05, ORANGE);
    m.bar(at(0, DECK, s), at(1, DECK, s), 0.26, ORANGE);
    m.bar(at(0, DECK - 0.55, s), at(1, DECK - 0.55, s), 0.16, ORANGE);
    for (let i = 0; i < 70; i++) m.bar(at(i / 70, i % 2 ? DECK : DECK - 0.55, s), at((i + 1) / 70, i % 2 ? DECK - 0.55 : DECK, s), 0.07, ORANGE);
  }
  const mid = at(0.5, 0);
  m.box(mid[0], DECK, mid[2], length, 0.14, 2.1, DEEP, yaw);
}

function tucson(m) {
  // Saguaros: a column, and arms that leave sideways before they turn up.
  const saguaro = (x, z, tall, arms, r = tall * 0.055) => {
    m.tube([[x, 0, z], [x, tall * 0.33, z], [x, tall * 0.66, z], [x, tall - r, z], [x, tall, z]], r, CACTUS, 10);
    for (const rib of [-0.55, 0, 0.55])
      m.bar([x + rib * r, 0.05, z + Math.sqrt(1 - rib * rib) * r], [x + rib * r, tall - r, z + Math.sqrt(1 - rib * rib) * r], r * 0.11, [0.11, 0.12, 0.07]);
    for (const [side, from, to, out] of arms) {
      const h = tall * from;
      const w = tall * out * side;
      m.tube(
        [[x, h, z], [x + w * 0.62, h + tall * 0.005, z], [x + w * 0.92, h + tall * 0.05, z], [x + w, h + tall * 0.13, z], [x + w, tall * to - r * 0.7, z], [x + w, tall * to, z]],
        r * 0.72,
        CACTUS,
        9,
      );
    }
  };
  saguaro(393.5, -9, 6.4, [[-1, 0.45, 0.8, 0.17], [1, 0.56, 0.9, 0.15]]);
  saguaro(414, -13, 7.6, [[1, 0.42, 0.74, 0.16], [-1, 0.6, 0.86, 0.13]]);
  saguaro(420.5, -5, 4.2, [[-1, 0.5, 0.82, 0.19]]);
  saguaro(398, -27, 5.6, [[1, 0.5, 0.84, 0.18]]);
  saguaro(386, -20, 4, []);
  saguaro(409, -36, 6, [[-1, 0.48, 0.78, 0.15], [1, 0.62, 0.9, 0.13]]);
  saguaro(429, -26, 5, [[1, 0.5, 0.75, 0.16]]);
  saguaro(377, -6, 5, [[1, 0.46, 0.8, 0.17]]);
  saguaro(437, 1, 5.6, [[-1, 0.5, 0.78, 0.15]]);
  const random = seeded(31);
  for (let i = 0; i < 70; i++) {
    const x = 374 + random() * 62;
    const z = -4 - random() * 44;
    const s = 0.15 + random() * random() * 0.8;
    m.box(x, -0.05, z, s * 1.5, s * 0.6, s, [0.5, 0.3, 0.18], random() * 3, s * 0.6);
  }
  // A path that leaves the foreground and runs on out of sight.
  const way = (s) => [402.5 + Math.sin(s * 6.2) * 3.2 * (1 - s * 0.3) + s * 4, 0.02, 9 - s * 62];
  for (let i = 0; i < 80; i++) {
    const p = way(i / 80);
    const q = way((i + 1) / 80);
    const w = (s) => 1.15 - s * 0.35;
    const a = w(i / 80);
    const b = w((i + 1) / 80);
    m.quad([p[0] - a, p[1], p[2]], [p[0] + a, p[1], p[2]], [q[0] + b, q[1], q[2]], [q[0] - b, q[1], q[2]], [0.83, 0.69, 0.52]);
  }
}

function buildSolids() {
  return [null, wuhan, beijing, null, sanFrancisco, tucson].map((make) => {
    if (!make) return null;
    const m = mason();
    make(m);
    return new Float32Array(m.v);
  });
}
