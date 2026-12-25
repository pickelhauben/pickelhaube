// Cuts the walking figure into the layers that move, packed into one picture.
// Run when the artwork changes: node traveller.cjs
const sharp = require('../../node_modules/sharp');
const root = require('node:path').join(__dirname, 'assets/');

// All points are in the artwork's own pixels.
const STAFF = [[1010, 462], [1050, 462], [1048, 530], [1034, 600], [1026, 740], [990, 900], [961, 1100], [947, 1244], [920, 1244], [930, 1100], [951, 900], [974, 740], [988, 600], [998, 530], [1012, 505]];
const HAND = [[968, 540], [990, 530], [1014, 532], [1032, 536], [1044, 548], [1040, 576], [1030, 587], [1012, 584], [975, 592], [968, 575]];
const LEG = [[776, 884], [866, 882], [870, 950], [878, 985], [869, 1015], [869, 1035], [859, 1052], [867, 1090], [871, 1125], [879, 1170], [887, 1200], [899, 1212], [921, 1228], [951, 1240], [976, 1248], [977, 1268], [955, 1278], [905, 1283], [817, 1283], [817, 1243], [823, 1215], [812, 1180], [791, 1132], [776, 1090], [769, 1070], [776, 1040], [770, 1018], [772, 995], [780, 983], [785, 962], [777, 935], [767, 908]];
const BACK = [[537, 1012], [575, 1016], [648, 1042], [602, 1068], [592, 1088], [561, 1127], [540, 1157], [526, 1180], [517, 1200], [519, 1215], [534, 1230], [553, 1248], [558, 1266], [546, 1274], [496, 1274], [476, 1254], [462, 1230], [452, 1220], [424, 1197], [428, 1176], [450, 1161], [466, 1146], [476, 1128], [488, 1110], [503, 1083], [523, 1044]];
const HEM = [[400, 1070], [470, 1076], [520, 1094], [570, 1114], [620, 1124], [680, 1112]]; // cape's lower edge behind the back boot
const WEDGE = [[765, 884], [846, 884], [806, 945], [776, 1000], [758, 1000]]; // cape behind the thigh
const FRONT = [[390, 750], [938, 750], [933, 915], [866, 941], [856, 886], [786, 885], [751, 955], [700, 1039], [645, 1017], [565, 1004], [475, 1003], [390, 985]];

const inside = (poly, x, y) => {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
};
const hemAt = (x) => {
  const i = HEM.findIndex(([hx]) => hx > x);
  if (i === 0) return HEM[0][1];
  if (i < 0) return HEM[HEM.length - 1][1];
  const [[ax, ay], [bx, by]] = [HEM[i - 1], HEM[i]];
  return ay + ((by - ay) * (x - ax)) / (bx - ax);
};

(async () => {
  const { data, info } = await sharp(root + 'source/pickelhaube-walking.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const get = (x, y) => [...data.subarray((y * W + x) * 4, (y * W + x) * 4 + 4)];
  // one layer: a box of the artwork, each pixel chosen by `pick`
  const layer = (box, pick) => {
    const out = Buffer.alloc(box.width * box.height * 4);
    for (let y = 0; y < box.height; y++)
      for (let x = 0; x < box.width; x++) {
        const px = pick(x + box.left, y + box.top);
        if (px) out.set(px, (y * box.width + x) * 4);
      }
    return sharp(out, { raw: { width: box.width, height: box.height, channels: 4 } });
  };
  // What a leg was hiding is filled from the cloth around it, then given grain.
  const holes = [];
  for (let y = 870; y < 1285; y++)
    for (let x = 415; x < 870; x++) if ((inside(BACK, x, y) && y <= hemAt(x)) || (inside(LEG, x, y) && inside(WEDGE, x, y))) holes.push(y * W + x);
  const hole = new Set(holes);
  const usable = (i) => hole.has(i) || (data[i * 4 + 3] > 240 && !inside(LEG, i % W, Math.floor(i / W)) && !inside(BACK, i % W, Math.floor(i / W)));
  const fill = new Map(holes.map((i) => [i, [78, 70, 62]]));
  for (let turn = 0; turn < 600; turn++)
    for (const i of holes) {
      const sum = [0, 0, 0];
      let n = 0;
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (!usable(j)) continue;
        const c = fill.get(j) ?? data.subarray(j * 4, j * 4 + 3);
        sum[0] += c[0];
        sum[1] += c[1];
        sum[2] += c[2];
        n++;
      }
      if (n) fill.set(i, [sum[0] / n, sum[1] / n, sum[2] / n]);
    }
  const filled = (x, y) => {
    const c = fill.get(y * W + x);
    if (!c) return null;
    const n = (((Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0) % 17) - 8;
    return [...c.map((v) => Math.round(v + n)), 255];
  };

  const boxes = {
    body: { left: 40, top: 70, width: 1020, height: 1080 },
    front: { left: 390, top: 750, width: 550, height: 295 },
    leg: { left: 760, top: 800, width: 225, height: 485 },
    staff: { left: 915, top: 460, width: 140, height: 790 },
  };
  const layers = {
    body: layer(boxes.body, (x, y) => {
      if (inside(STAFF, x, y) && !inside(HAND, x, y)) return null;
      if (inside(LEG, x, y) || inside(BACK, x, y)) return filled(x, y);
      return get(x, y);
    }),
    front: layer(boxes.front, (x, y) => (inside(FRONT, x, y) ? get(x, y) : null)),
    // above the knee the trouser is drawn on up to the hip, under the coat
    leg: layer(boxes.leg, (x, y) => {
      if (y < 892) return y > 815 && x > 780 && x < 862 ? get(x, 892 + ((892 - y) % 40)) : null;
      return inside(LEG, x, y) ? get(x, y) : null;
    }),
    // the stretch the hand covers is borrowed from just below it
    staff: layer(boxes.staff, (x, y) => {
      if (y > 524 && y < 596) return inside(STAFF, x - 7, y + 72) ? get(x - 7, y + 72) : null;
      return inside(STAFF, x, y) ? get(x, y) : null;
    }),
  };

  // Packed at 0.6 of the artwork: the places here match FIGURE in src/scene.js.
  const places = { body: [0, 0], front: [0, 660], leg: [630, 0], staff: [780, 0] };
  const parts = [];
  for (const [name, image] of Object.entries(layers)) {
    const box = boxes[name];
    const png = await image.png().toBuffer();
    const small = await sharp(png).resize(Math.round(box.width * 0.6), Math.round(box.height * 0.6)).png().toBuffer();
    parts.push({ input: small, left: places[name][0], top: places[name][1] });
  }
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(parts)
    .webp({ quality: 88, alphaQuality: 92 })
    .toFile(root + 'traveller.webp');
})();
