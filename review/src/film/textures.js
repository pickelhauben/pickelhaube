/*
  The painted surfaces: the bow's materials, the arrow's, and the light they
  reflect. All drawn here, so the film ships no picture files for them.
*/
import * as THREE from 'three';

/** A repeatable random number, so the film looks the same every time. */
function seeded(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function canvas(width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return [c, c.getContext('2d')];
}

function asTexture(c, color) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.flipY = false;
  return t;
}

/*
  The bow. Across the picture is once round the limb; down it runs from the top
  nock to the bottom one. The belly (facing the archer) is at a quarter of the
  way across and the back at three quarters, with the layered sides between.
*/
const W = 256;
const H = 2048;
// Zones by distance from the grip, 0 to 1.
export const ZONES = [
  ['grip', 0, 0.105],
  ['thread', 0.105, 0.15],
  ['limb', 0.15, 0.645],
  ['thread', 0.645, 0.69],
  ['limb', 0.69, 0.752],
  ['ear', 0.752, 0.962],
  ['bone', 0.962, 1.001],
];
const zoneAt = (s) => ZONES.find(([, from, to]) => s >= from && s < to)?.[0] ?? 'bone';

export function bowSkin() {
  const random = seeded(23);
  const [color, c] = canvas(W, H);
  const [bump, b] = canvas(W, H);
  const [gloss, g] = canvas(W, H); // red: how lacquered; green: how rough
  b.fillStyle = '#808080';
  b.fillRect(0, 0, W, H);

  const fill = (ctx, style, x, y, w, h) => {
    ctx.fillStyle = style;
    ctx.fillRect(x, y, w, h);
  };
  // Each zone occupies the same rows in both halves of the bow.
  const rows = (from, to) => [
    [((1 - to) / 2) * H, ((1 - from) / 2) * H],
    [((1 + from) / 2) * H, ((1 + to) / 2) * H],
  ];

  for (const [zone, from, to] of ZONES) {
    for (const [top, bottom] of rows(from, to)) {
      const height = bottom - top;
      c.save();
      c.beginPath();
      c.rect(0, top, W, height);
      c.clip();

      if (zone === 'limb') {
        // Back: birch bark under red lacquer. Belly: dark horn.
        fill(c, '#7a2412', 0, top, W, height);
        for (let i = 0; i < height * 2.2; i++) {
          const shade = random() < 0.5 ? '#4f160b' : '#9a3418';
          c.globalAlpha = 0.22 + random() * 0.3;
          fill(
            c,
            shade,
            random() * W,
            top + random() * height,
            1 + random() * 2,
            3 + random() * 14,
          );
        }
        c.globalAlpha = 1;
        // The bark's lenticels, short pale dashes across the limb.
        for (let i = 0; i < height * 0.55; i++) {
          const x = 160 + random() * 62;
          const y = top + random() * height;
          const w = 3 + random() * 11;
          fill(c, '#d08a55', x, y, w, 1.4);
          fill(c, '#3a0f07', x, y + 1.4, w, 1);
          fill(b, '#b8b8b8', x, y, w, 2);
        }
        // Gilded lozenges down the back.
        c.strokeStyle = '#d9a94e';
        c.lineWidth = 2.2;
        for (let y = top + 40; y < bottom - 30; y += 92) {
          c.beginPath();
          c.moveTo(192, y - 24);
          c.lineTo(209, y);
          c.lineTo(192, y + 24);
          c.lineTo(175, y);
          c.closePath();
          c.stroke();
          fill(c, '#d9a94e', 189, y - 3, 6, 6);
        }
        // Horn, with its amber grain running the length of the limb.
        fill(c, '#1a0f0a', 33, top, 62, height);
        for (let i = 0; i < 90; i++) {
          const x = 34 + random() * 59;
          c.globalAlpha = 0.15 + random() * 0.45;
          fill(
            c,
            random() < 0.7 ? '#7a4a1e' : '#c78a3c',
            x,
            top + random() * height,
            0.8 + random(),
            40 + random() * 220,
          );
        }
        c.globalAlpha = 1;
        // The sides show the layers: horn, a wooden core, sinew.
        for (const [horn, wood, sinew] of [
          [
            [18, 15],
            [-8, 26],
            [-33, 25],
          ],
          [
            [95, 18],
            [113, 25],
            [138, 23],
          ],
        ]) {
          for (const [[x, w], paint] of [
            [horn, '#22130b'],
            [wood, '#c0915a'],
            [sinew, '#8a4a28'],
          ]) {
            for (const shift of [0, W]) {
              fill(c, paint, x + shift, top, w, height);
              for (let i = 0; i < 7; i++) {
                c.globalAlpha = 0.35;
                fill(c, '#000', x + shift + random() * w, top, 0.7, height);
                c.globalAlpha = 1;
              }
              fill(b, '#505050', x + shift, top, 1.2, height);
            }
          }
        }
        fill(g, 'rgb(255,92,0)', 0, top, W, height);
        fill(g, 'rgb(255,62,0)', 33, top, 62, height);
      } else if (zone === 'grip') {
        // Cord bound in a spiral.
        fill(c, '#5b4630', 0, top, W, height);
        for (let y = -W; y < height + W; y += 13) {
          for (const [ctx, style, width, lift] of [
            [c, '#8d6f4c', 7, 0],
            [c, '#a88a62', 2, -1],
            [c, '#221a12', 3, 6],
            [b, '#d8d8d8', 7, 0],
            [b, '#202020', 3, 6],
          ]) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, top, W, height);
            ctx.clip();
            ctx.strokeStyle = style;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(0, top + y + lift);
            ctx.lineTo(W, top + y + lift + W * 0.45);
            ctx.stroke();
            ctx.restore();
          }
        }
        fill(g, 'rgb(20,225,0)', 0, top, W, height);
      } else if (zone === 'thread') {
        // Silk wound tight over the joints.
        const colours = ['#c9972f', '#c9972f', '#1f5a52', '#c9972f', '#8b2a18', '#c9972f'];
        for (let y = top, i = 0; y < bottom; y += 3.4, i++) {
          fill(
            c,
            colours[Math.floor(((y - top) / height) * colours.length)] ?? '#c9972f',
            0,
            y,
            W,
            3.4,
          );
          c.globalAlpha = 0.5;
          fill(c, '#000', 0, y + 2.4, W, 1);
          c.globalAlpha = 1;
          fill(b, '#e0e0e0', 0, y, W, 2.2);
          fill(b, '#282828', 0, y + 2.2, W, 1.2);
        }
        fill(g, 'rgb(90,150,0)', 0, top, W, height);
      } else if (zone === 'ear') {
        // Hard wood, polished.
        fill(c, '#4a2512', 0, top, W, height);
        for (let i = 0; i < 150; i++) {
          let x = random() * W;
          c.strokeStyle = random() < 0.6 ? '#2a1208' : '#8a5328';
          c.globalAlpha = 0.6;
          c.lineWidth = 0.6 + random() * 1.6;
          c.beginPath();
          c.moveTo(x, top);
          for (let y = top; y <= bottom; y += 24) c.lineTo((x += (random() - 0.5) * 5), y);
          c.stroke();
        }
        c.globalAlpha = 1;
        for (const x of [31, 95, 159, 223]) fill(c, '#d9a94e', x, top, 2, height);
        fill(g, 'rgb(255,80,0)', 0, top, W, height);
      } else {
        fill(c, '#e6d8b8', 0, top, W, height);
        for (let i = 0; i < 90; i++) {
          c.globalAlpha = 0.25;
          fill(c, '#9a845c', random() * W, top, 0.8, height);
        }
        c.globalAlpha = 1;
        fill(g, 'rgb(180,95,0)', 0, top, W, height);
      }
      c.restore();
    }
  }
  return { map: asTexture(color, true), bumpMap: asTexture(bump), gloss: asTexture(gloss) };
}

/** A barred feather: root at the left, tip at the right. */
export function feather() {
  const random = seeded(5);
  const [c, g] = canvas(256, 64);
  g.fillStyle = '#a83c1f';
  g.fillRect(0, 0, 256, 64);
  for (let x = 20; x < 256; x += 34) {
    g.fillStyle = '#2a140c';
    g.beginPath();
    g.moveTo(x, 64);
    g.lineTo(x + 22, 0);
    g.lineTo(x + 34, 0);
    g.lineTo(x + 12, 64);
    g.fill();
  }
  // The barbs.
  for (let x = -40; x < 256; x += 2.6) {
    g.strokeStyle = random() < 0.5 ? '#f0c9a0' : '#1a0a05';
    g.globalAlpha = 0.18 + random() * 0.2;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, 64);
    g.lineTo(x + 28, 0);
    g.stroke();
  }
  g.globalAlpha = 1;
  return asTexture(c, true);
}

/** The arrow's shaft: grain, and painted bands below the feathers. Down is aft. */
export function shaftSkin() {
  const random = seeded(9);
  const [c, g] = canvas(64, 1024);
  g.fillStyle = '#d2a368';
  g.fillRect(0, 0, 64, 1024);
  for (let i = 0; i < 70; i++) {
    g.globalAlpha = 0.18 + random() * 0.3;
    g.fillStyle = random() < 0.6 ? '#7a4a1c' : '#f0d09a';
    g.fillRect(random() * 64, random() * 700, 0.8 + random() * 1.4, 200 + random() * 500);
  }
  g.globalAlpha = 1;
  const band = (y, h, paint) => {
    g.fillStyle = paint;
    g.fillRect(0, y, 64, h);
  };
  band(700, 14, '#1c120c');
  band(720, 36, '#8b2a18');
  band(762, 8, '#d9a94e');
  band(776, 14, '#1c120c');
  band(985, 39, '#2a160c');
  const t = asTexture(c, true);
  t.flipY = true;
  return t;
}

/** A desert evening seen all round, for the lacquer and steel to reflect. */
export function surroundings(renderer) {
  const [c, g] = canvas(512, 256);
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#1d3340');
  sky.addColorStop(0.44, '#7a5a58');
  sky.addColorStop(0.5, '#ffd59a');
  sky.addColorStop(0.56, '#6e4518');
  sky.addColorStop(1, '#160d05');
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 256);
  // Three soft lamps, which show as long highlights down the limbs.
  for (const [x, y, r, paint] of [
    [90, 70, 62, '255,240,214'],
    [300, 40, 46, '190,220,235'],
    [420, 108, 40, '255,186,110'],
  ]) {
    const lamp = g.createRadialGradient(x, y, 0, x, y, r);
    lamp.addColorStop(0, `rgba(${paint},1)`);
    lamp.addColorStop(0.45, `rgba(${paint},0.65)`);
    lamp.addColorStop(1, `rgba(${paint},0)`);
    g.fillStyle = lamp;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.mapping = THREE.EquirectangularReflectionMapping;
  const maker = new THREE.PMREMGenerator(renderer);
  const env = maker.fromEquirectangular(map).texture;
  maker.dispose();
  map.dispose();
  return env;
}
