/* Everything made of points: ink in flight, water, reeds, mist, the boat. */
const STRIDE = 16; // a(3) b(3) c(3) look(4: seed size angle aspect) kind(3: group alpha tone)
const FIELD = 0;
const NAME = 1;
const STILL = 2;
const BOAT = 3;
const WATER = 4;
const MIST = 5;
const GATHER = 6;
const WALKER = 7;
const MOTE = 8;

function cloud(random) {
  const rows = [];
  const add = (group, a, o) =>
    rows.push(
      a[0], a[1], a[2],
      ...(o.b || a),
      ...(o.c || a),
      o.seed ?? random(), o.size, o.angle ?? 0, o.aspect ?? 1,
      group, o.alpha, o.tone ?? 0,
    );
  return { add, data: () => new Float32Array(rows) };
}

/* Samples a picture's ink into points. */
function sample(random, image, count) {
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = Math.round((600 * image.height) / image.width);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0, c.width, c.height);
  const ink = g.getImageData(0, 0, c.width, c.height).data;
  const out = [];
  while (out.length < count) {
    const x = random() * c.width;
    const y = random() * c.height;
    if (ink[((y | 0) * c.width + (x | 0)) * 4 + 3] > 110) out.push([x / c.width, y / c.height]);
  }
  return out;
}
/* The same for a shape drawn here: a unit box, y downwards. */
function drawn(random, w, h, count, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#000';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  draw(g, w, h);
  const ink = g.getImageData(0, 0, w, h).data;
  const out = [];
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const x = random() * w;
    const y = random() * h;
    if (ink[((y | 0) * w + (x | 0)) * 4 + 3] > 120) out.push([x / w, y / h]);
  }
  return out;
}

/* A palm in a few brush strokes: a leaning trunk and feathered fronds. */
function palmShape(g, w, h, turn) {
  const top = [w * (0.5 + 0.07 * turn), h * 0.27];
  g.lineWidth = w * 0.035;
  g.beginPath();
  g.moveTo(w * (0.5 - 0.05 * turn), h);
  g.quadraticCurveTo(w * (0.5 - 0.05 * turn), h * 0.6, top[0], top[1]);
  g.stroke();
  for (const [dx, dy, ex, ey] of [
    [-0.2, -0.13, -0.45, 0.04],
    [-0.2, -0.04, -0.34, 0.19],
    [-0.08, -0.22, -0.3, -0.16],
    [0.08, -0.23, 0.28, -0.17],
    [0.22, -0.14, 0.45, 0.01],
    [0.2, -0.03, 0.33, 0.18],
  ]) {
    const c = [top[0] + dx * w, top[1] + dy * w];
    const e = [top[0] + ex * w, top[1] + ey * w];
    g.lineWidth = w * 0.014;
    g.beginPath();
    g.moveTo(...top);
    g.quadraticCurveTo(c[0], c[1], e[0], e[1]);
    g.stroke();
    g.lineWidth = w * 0.011;
    for (let t = 0.12; t < 0.99; t += 0.055) {
      const x = (1 - t) ** 2 * top[0] + 2 * (1 - t) * t * c[0] + t * t * e[0];
      const y = (1 - t) ** 2 * top[1] + 2 * (1 - t) * t * c[1] + t * t * e[1];
      const long = w * 0.11 * (1 - 0.65 * t);
      const out = ex < 0 ? -1 : 1;
      for (const side of [-0.25, 0.3]) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + out * long * (side + 0.3), y + long);
        g.stroke();
      }
    }
  }
}

/* A lone boat and the one who poles it. Only the parts that hold their shape are
   drawn here; the pole, the legs and the stick are laid out point by point so they can move. */
function boatShape(g, w, h) {
  g.beginPath();
  g.moveTo(w * 0.03, h * 0.7);
  g.quadraticCurveTo(w * 0.2, h * 0.86, w * 0.5, h * 0.87);
  g.quadraticCurveTo(w * 0.83, h * 0.86, w * 0.98, h * 0.66);
  g.quadraticCurveTo(w * 0.8, h * 0.99, w * 0.48, h * 0.99);
  g.quadraticCurveTo(w * 0.17, h * 0.98, w * 0.03, h * 0.7);
  g.fill();
  g.lineWidth = w * 0.03;
  g.beginPath(); // low awning
  g.moveTo(w * 0.2, h * 0.84);
  g.quadraticCurveTo(w * 0.34, h * 0.56, w * 0.49, h * 0.85);
  g.stroke();
}
/*
  The travelling ink for one crossing: brush dabs of the place being left become
  those of the place ahead. The name leaves Xiantao as ink and gathers again at
  the end of the road.
*/
function buildFlight(seg, image, small, name, hills) {
  const random = seeded(101 + seg);
  const { add, data } = cloud(random);
  const from = hills[seg];
  const to = hills[seg + 1];
  from.forEach((a, i) => {
    const b = to[i];
    add(FIELD, a.p, { b: b.p, c: [b.size, b.angle, b.aspect], seed: a.seed, size: a.size, angle: a.angle, aspect: a.aspect, alpha: a.alpha, tone: b.alpha });
  });
  if (seg === 0 || seg === 4) {
    const letters = sample(random, image, small ? 3200 : 6500).sort((a, b) => a[0] - b[0]);
    const ground = dabs(random, seg === 0 ? 1 : 4, letters.length);
    const x = seg === 0 ? STOPS[0] : STOPS[5];
    letters.forEach(([u, v], i) => {
      const at = [x + name.x + (u - 0.5) * name.w, name.y - (v - 0.5) * name.h, name.z];
      const look = { size: name.w * (0.006 + random() * 0.009), angle: random() * 3, aspect: 1.6, alpha: 0.55 + random() * 0.45 };
      if (seg === 0) add(NAME, ground[i].p, { ...look, c: at, b: ground[i].p });
      else add(GATHER, at, { ...look, c: ground[i].p, b: at });
    });
  }
  return data();
}

/* What stays where it is, one batch per place so only the near ones are drawn. */
function buildStill(portrait, small) {
  const random = seeded(7);
  const places = STOPS.map(() => cloud(random));
  const nearestStop = (x) => STOPS.reduce((best, s, i) => (Math.abs(s - x) < Math.abs(STOPS[best] - x) ? i : best), 0);
  const add = (group, a, o) => places[nearestStop(a[0])].add(group, a, o);

  // Reeds and grasses close to the eye, which the camera passes.
  const tuft = (x, z, tall, lean, tone, alpha) => {
    const bend = lean + (random() - 0.5) * 0.9;
    const height = tall * (0.55 + random() * 0.6);
    const steps = small ? 14 : 24;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      add(STILL, [x + bend * t * t, height * t * (1 - 0.18 * t * Math.abs(bend)), z], {
        seed: 0.5 + random() * 0.5,
        size: 0.19 * (1 - t * 0.75) + 0.03,
        angle: 1.5708 - Math.atan((2 * bend * t) / height),
        aspect: 4,
        alpha,
        tone,
      });
    }
    if (random() < 0.35)
      for (let s = 0; s < 14; s++)
        add(STILL, [x + bend + random() * 0.28 * Math.sign(bend || 1), height * (0.86 - s * 0.008) + random() * 0.14, z], {
          size: 0.07 + random() * 0.06,
          angle: -0.4,
          aspect: 2.5,
          alpha: alpha * 0.8,
          tone,
        });
  };
  const stand = (list, tone, alpha, lean) => {
    for (const [x, z, n, tall] of list)
      for (let i = 0; i < n; i++) tuft(x + (random() - 0.5) * 3.5, z + (random() - 0.5) * 1.8, tall, lean ?? (x % 72 < 36 ? 0.5 : -0.3), tone, alpha);
  };
  stand([[-8.5, 3, 34, 3], [-5.5, 0, 14, 1.8], [9, 2.5, 30, 2.6], [19, 4, 22, 3.2], [31, 1, 18, 2.1], [-12, -12, 40, 2], [13, -15, 30, 1.6]], 0, 0.75);
  stand([[50, 3, 18, 2.6], [60, 1, 10, 1.4], [89, 3.5, 22, 2.8], [100, 2, 16, 2]], 0, 0.7);
  stand([[122, 4, 14, 2.2], [170, 3, 18, 2.6]], 0, 0.65);
  stand([[243, 2, 20, 1.4], [264, 3.5, 26, 1.9], [248, -13, 40, 1.2], [270, -6, 30, 1.6]], 3, 0.8, 0.9);
  stand([[314, 3, 22, 2.2], [348, 2, 18, 2.6]], 3, 0.6, 0.7);
  // Desert: dry bunches, and tall ocotillo whips.
  stand([[391, 2, 16, 1.2], [414, 3, 22, 1], [397, -16, 30, 0.9], [424, -12, 26, 1.1]], 3, 0.85);
  stand([[389, -3, 9, 3.6], [418, -8, 11, 4.2]], 0, 0.6, 0.35);

  // Slender palms on the far shore, drawn whole and then broken into grains.
  const grove = STOPS[3] + (portrait ? 4.2 : 11);
  for (const [x, z, tall, turn] of [[grove, -11, 7.4, 1], [grove + (portrait ? 2.4 : 4), -13, 5, -1]]) {
    const wide = tall * 0.68;
    for (const [u, v] of drawn(random, 360, 530, small ? 1200 : 2200, (g, w, h) => palmShape(g, w, h, turn)))
      add(STILL, [x + (u - 0.5) * wide, (1 - v) * tall, z + (random() - 0.5) * 0.15], {
        size: 0.07 + random() * 0.06,
        angle: random() * 3,
        aspect: 1.5,
        alpha: 0.9,
      });
  }

  // Water from the first shore to the bay: short level strokes.
  const water = small ? 4800 : 9600;
  for (let i = 0; i < water; i++) {
    const x = -45 + random() * 418;
    const z = 6 - Math.pow(random(), 1.7) * 90;
    add(WATER, [x, 0, z], {
      size: 0.35 + random() * random() * (z > -4 ? 1.1 : 2.4),
      aspect: 14 + random() * 14,
      alpha: (0.06 + random() * 0.2) * (1 - smooth(352, 373, x)),
    });
  }
  // Wave lines, the old way of drawing water: small arches in loose rows.
  const waves = (rows, x0, span, size, strength) => {
    for (let row = 0; row < rows; row++) {
      const x = x0 + random() * span;
      const z = 3 - Math.pow(random(), 1.3) * 46;
      const wide = (1.1 + random() * 2.2) * size;
      const arches = 1 + Math.floor(random() * 3);
      const ink = (0.16 + random() * 0.3) * strength;
      for (let a = 0; a < arches; a++)
        for (let k = 0; k < 17; k++) {
          const u = (k / 16) * 2 - 1;
          add(WATER, [x + (a + u / 2) * wide, (1 - u * u) * wide * 0.17, z], {
            seed: (row % 97) / 97,
            size: (0.14 + 0.12 * (1 - u * u)) * Math.sqrt(size),
            angle: Math.atan(-u * 0.68),
            aspect: 4.5,
            alpha: ink * (1 - 0.6 * u * u),
          });
        }
    }
  };
  waves(small ? 180 : 310, 170, 74, 1, 1); // the Pacific
  waves(small ? 60 : 100, 308, 44, 0.6, 0.8); // the bay

  // Surf: broken lines where the far shore meets the water.
  for (const [cx, cz, half] of [[274, -46, 21], [290, -29.5, 14], [272, -19, 9.5], [245, -41, 8]])
    for (let i = 0; i < half * 9; i++) {
      const u = random() * 2 - 1;
      add(STILL, [cx + u * half, 0.06 + random() * 0.12, cz + random() * 2.4], {
        size: 0.3 + random() * 0.9,
        aspect: 11,
        alpha: (0.1 + random() * 0.35) * (1 - u * u * 0.6),
      });
    }

  // Mist: pale banks that hide the feet of things and part one layer from another.
  const banks = (n, x0, span, y0, rise, z0, deep, s0, grow, alpha) => {
    for (let i = 0; i < n; i++)
      add(MIST, [x0 + random() * span, y0 + random() * rise, z0 - random() * deep], {
        size: s0 + random() * grow,
        aspect: 2.4,
        alpha: alpha + random() * 0.28,
        tone: 2,
      });
  };
  banks(90, -45, 90, 0.2, 1.4, -20, 80, 7, 12, 0.3);
  banks(50, 44, 58, 0.3, 1.6, -48, 40, 7, 11, 0.3);
  banks(60, 116, 60, 0.3, 2.2, -40, 26, 7, 12, 0.35);
  banks(110, 190, 52, 0.4, 4.5, -6, 60, 5, 11, 0.2);
  banks(60, 240, 80, 0.2, 1, -28, 80, 7, 12, 0.25);
  banks(120, 298, 66, 0.2, 2.4, -20, 40, 5, 10, 0.3);
  banks(40, 300, 60, 5, 3, -55, 30, 9, 12, 0.3);

  // The desert floor: warm strokes on the ground, and dust hanging in the light.
  for (let i = 0; i < (small ? 800 : 1600); i++) {
    const x = 368 + random() * 76;
    const z = 8 - Math.pow(random(), 1.5) * 70;
    add(STILL, [x, 0.01, z], { seed: 0, size: 0.4 + random() * 1.6, aspect: 9 + random() * 9, alpha: 0.08 + random() * 0.2, tone: 3 });
  }
  for (let i = 0; i < (small ? 350 : 700); i++)
    add(MOTE, [374 + random() * 62, 0.2 + Math.pow(random(), 2) * 8, 4 - random() * 50], {
      size: 0.04 + random() * 0.09,
      alpha: 0.2 + random() * 0.4,
      tone: 3,
    });

  return places.map((p) => p.data());
}

/* What travels beside the viewer in ink points: the boat, then the walker's shadow.
   c.x says which part; the traveller themself is drawn from the artwork, in scene.js. */
function buildTraveller(small) {
  const random = seeded(19);
  const { add, data } = cloud(random);
  const boats = small ? 1300 : 2400;
  const speck = (group, a, part) => add(group, a, { c: [part, 0, 0], size: 0.055 + random() * 0.05, angle: random() * 3, aspect: 1.5, alpha: 0.85 });

  const aboard = (u, v) => [(u - 0.5) * 3.6, (1 - v) * 2.05 - 0.02, (random() - 0.5) * 0.12];
  for (const [u, v] of drawn(random, 420, 240, Math.round(boats * 0.58), boatShape)) speck(BOAT, aboard(u, v), 0);
  for (let i = 0; i < 170; i++) // rings spreading from where the staff goes in
    add(BOAT, [0, 0, 0], { c: [4, i % 2, random() * 6.283], size: 0.24 + random() * 0.22, aspect: 6, alpha: 0.75 });
  for (let i = 0; i < 160; i++) // its broken reflection
    add(BOAT, [(random() - 0.5) * 3.4, -random() * random() * 0.02, random() * 2.6], { c: [5, 0, 0], size: 0.3 + random() * 0.5, aspect: 8, alpha: 0.16 });

  for (let i = 0; i < 40; i++) // its shadow
    add(WALKER, [(random() - 0.62) * 1.6, 0.01, (random() - 0.5) * 0.3], { c: [7, 0, 0], seed: 0, size: 0.4 + random() * 0.5, aspect: 7, alpha: 0.16 });
  return data();
}
