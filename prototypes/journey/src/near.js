/*
  The layer closest to the eye: boughs, rocks and desert plants painted once on a
  small sheet, drawn soft, as a lens leaves whatever is nearer than its subject.
  They are scenery, not memories.
*/
const WILLOW = 0;
const PINE = 1;
const ROCKS = 2;
const PEAR = 3;

/* Red carries how much light a stroke catches; the shader supplies the colour. */
function paintNear() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  const random = seeded(53);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const ink = (light, alpha) => (g.strokeStyle = g.fillStyle = `rgba(${Math.round(light * 255)},0,0,${alpha})`);
  const stroke = (points, width) => {
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(points[0], points[1]);
    g.quadraticCurveTo(points[2], points[3], points[4], points[5]);
    g.stroke();
  };
  const leaf = (x, y, angle, long, wide) => {
    g.beginPath();
    g.ellipse(x, y, long, wide, angle, 0, Math.PI * 2);
    g.fill();
  };
  const cell = (i, draw) => {
    g.save();
    g.translate((i % 2) * 512, Math.floor(i / 2) * 512);
    g.beginPath();
    g.rect(14, 0, 484, 512); // a clear margin, so one cell never bleeds into the next
    g.clip();
    draw();
    // Feather the edges a bough or rock runs off, so no cut shows when it sweeps into the open.
    const fade = (x0, y0, x1, y1) => {
      const wash = g.createLinearGradient(x0, y0, x1, y1);
      wash.addColorStop(0, 'rgba(0,0,0,1)');
      wash.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = wash;
      g.fillRect(0, 0, 512, 512);
      g.globalCompositeOperation = 'source-over';
    };
    if (i === PINE) fade(512, 0, 400, 0);
    else if (i !== WILLOW) fade(0, 512, 0, 448);
    g.restore();
  };

  // Willow: two limbs from the top, strands hanging from them.
  cell(WILLOW, () => {
    ink(0.02, 0.95);
    stroke([20, 30, 190, 8, 330, 96], 13);
    stroke([150, 22, 300, 10, 470, 52], 8);
    for (let i = 0; i < 52; i++) {
      const t = random();
      const x = 40 + t * 420;
      const y = 26 + Math.sin(t * 3) * 52 + random() * 22;
      const long = 110 + random() * 300 * (1 - t * 0.45);
      const drift = (random() - 0.35) * 56;
      ink(0.05 + random() * 0.25, 0.55 + random() * 0.4);
      stroke([x, y, x + drift * 0.3, y + long * 0.45, x + drift, y + long], 1.6);
      for (let s = 0.18; s < 1; s += 0.055 + random() * 0.03) {
        const at = x + drift * s * s;
        const side = random() < 0.5 ? -1 : 1;
        leaf(at + side * 7, y + long * s, side * 1.15 + (random() - 0.5) * 0.4, 9 + random() * 6, 2.4);
      }
    }
  });

  // Pine: a bough reaching in from the right, needles in flat fans.
  cell(PINE, () => {
    ink(0.03, 0.96);
    stroke([512, 150, 330, 120, 190, 200], 20);
    stroke([190, 200, 130, 232, 74, 214], 9);
    stroke([380, 136, 320, 70, 238, 66], 9);
    stroke([300, 158, 270, 240, 200, 292], 7);
    for (const [cx, cy, r] of [[86, 208, 66], [178, 188, 76], [262, 68, 70], [330, 102, 74], [214, 296, 64], [296, 160, 58], [418, 122, 84], [484, 190, 66], [138, 250, 54]])
      for (let i = 0; i < 150; i++) {
        const a = -Math.PI * (0.02 + random() * 0.96);
        const from = random() * 14;
        const x = cx + (random() - 0.5) * r * 0.9;
        const y = cy + 14 + (random() - 0.5) * 18;
        const long = r * (0.35 + random() * 0.45);
        ink(random() * 0.2, 0.45 + random() * 0.45);
        stroke([x + Math.cos(a) * from, y + Math.sin(a) * from, x + Math.cos(a) * long * 0.6, y + Math.sin(a) * long * 0.45, x + Math.cos(a) * long, y + Math.sin(a) * long * 0.72], 2.2);
      }
  });

  const grass = (x0, x1, base, tall, n) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + random() * (x1 - x0);
      const h = tall * (0.35 + random() * 0.65);
      const lean = (random() - 0.5) * 90;
      ink(0.04 + random() * 0.22, 0.6 + random() * 0.4);
      stroke([x, base, x + lean * 0.15, base - h * 0.65, x + lean, base - h], 2 + random() * 2.4);
    }
  };
  const rock = (x, y, w, h) => {
    const edge = Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI * (i / 10);
      const k = 0.78 + random() * 0.34;
      return [x - Math.cos(a) * w * k, y - Math.sin(a) * h * k];
    });
    ink(0.04, 0.96);
    g.beginPath();
    g.moveTo(x - w, y + 40);
    for (const p of edge) g.lineTo(p[0], p[1]);
    g.lineTo(x + w, y + 40);
    g.fill();
    // Dry strokes down the face, paler towards the lit crown.
    for (let i = 0; i < 70; i++) {
      const u = random() * 1.5 - 0.75;
      const top = y - h * (1 - u * u) * 0.8;
      const s = top + random() * (y - top);
      ink(0.3 + 0.5 * (1 - (s - top) / (y - top + 1)) * random(), 0.16 + random() * 0.24);
      stroke([x + u * w, s, x + u * w + 8, s + 12, x + u * w + 4 + random() * 14, s + 26 + random() * 22], 3 + random() * 5);
    }
  };

  // Rocks at the water's edge, with grass growing between them.
  cell(ROCKS, () => {
    grass(90, 420, 470, 330, 60);
    rock(350, 480, 140, 190);
    rock(190, 500, 120, 110);
    rock(440, 505, 90, 90);
    grass(40, 500, 510, 150, 90);
  });

  // Desert: prickly pear beside a warm rock. Pads overlap, each with a pale rim and spines.
  cell(PEAR, () => {
    rock(400, 500, 105, 110);
    const pad = (x, y, rx, ry, a) => {
      ink(0.34, 1);
      leaf(x, y, a, rx + 3, ry + 3);
      ink(0.06, 1);
      leaf(x + 2, y + 3, a, rx, ry);
      for (let i = 0; i < 40; i++) {
        const u = random() * 1.7 - 0.85;
        const v = random() * 1.7 - 0.85;
        if (u * u + v * v > 0.75) continue;
        const px = x + u * rx * Math.cos(a) - v * ry * Math.sin(a);
        const py = y + u * rx * Math.sin(a) + v * ry * Math.cos(a);
        ink(0.55, 0.6);
        stroke([px, py, px + 3, py - 2, px + 6 * (random() - 0.5), py - 7], 1.4);
      }
    };
    for (const [x, y, rx, ry, a] of [
      [228, 468, 62, 72, 0.1],
      [156, 430, 44, 58, -0.75],
      [290, 414, 40, 62, 0.55],
      [208, 374, 46, 60, -0.2],
      [118, 372, 27, 40, -0.35],
      [258, 312, 32, 46, 0.25],
      [330, 352, 24, 36, 0.9],
      [190, 298, 22, 32, -0.5],
      [106, 480, 40, 44, -1.0],
      [316, 484, 44, 40, 0.8],
    ])
      pad(x, y, rx, ry, a);
    grass(40, 490, 512, 120, 110);
  });
  return c;
}

/*
  [place, shape, across, up, depth, height, mirrored] for a wide screen and a tall one.
  across and up are where the middle of the cell sits, -1 to 1 of the screen;
  height is a share of the screen's height.
*/
const NEAR = {
  wide: [
    [0, WILLOW, -0.82, 0.5, 3, 0.62, 0],
    [0, ROCKS, 0.84, -0.68, 5, 0.42, 0],
    [1, WILLOW, 0.82, 0.55, 2, 0.6, 1],
    [1, ROCKS, 0.88, -0.72, 6, 0.36, 0],
    [2, PINE, 0.8, 0.5, 2, 0.56, 0],
    [3, ROCKS, 0.9, -0.74, 6, 0.36, 1],
    [4, PINE, -0.82, 0.46, 1, 0.55, 1],
    [4, ROCKS, 0.86, -0.72, 5, 0.38, 0],
    [5, PEAR, 0.82, -0.62, 4, 0.48, 0],
    [5, ROCKS, -0.08, -0.9, 7, 0.26, 1],
  ],
  tall: [
    [0, WILLOW, -0.62, 0.56, 3, 0.36, 0],
    [0, ROCKS, 0.78, -0.26, 5, 0.2, 0],
    [1, WILLOW, 0.66, 0.56, 2, 0.36, 1],
    [2, PINE, 0.66, 0.54, 2, 0.34, 0],
    [3, ROCKS, 0.8, -0.28, 6, 0.2, 1],
    [4, PINE, -0.68, 0.5, 1, 0.32, 1],
    [4, ROCKS, 0.8, -0.28, 5, 0.2, 0],
    [5, PEAR, 0.72, -0.28, 4, 0.22, 0],
  ],
};
