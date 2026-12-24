/*
  The four sides, one stretch of the flight each. Every part moves as the eye
  comes up to it: update(c) gets the eye's place, and near(z, from, to) runs from
  0 (still `from` units away) to 1 (only `to` units away).

  Facts shown here are the site's own: the road figures are Table 1 of the
  Michigan paper, the photographs are the three in Desert, the three groups and
  the advising pair are from the Builder page, the names from the Person page.
*/
import * as THREE from 'three';
import { V, lerp, smooth, span, clamp, label, board, flat, texture } from './kit.js';
import { SEAL, CLERK } from './glyphs.js';

const FLOOR = -7.5;

const solid = (color, extra) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.6,
    emissive: color,
    emissiveIntensity: 0.22,
    ...extra,
  });

// ---- 01 Economist: roads, water and regimes --------------------------------
function economist() {
  const group = new THREE.Group();

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 116),
    solid(0x1b1712, { emissiveIntensity: 0.1 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, FLOOR, -88);
  group.add(road);
  const dash = solid(0xf4ecda, { emissiveIntensity: 0.6 });
  for (let z = -34; z > -144; z -= 4.5) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 2.2), dash);
    mark.position.set(0, FLOOR + 0.05, z);
    group.add(mark);
  }

  // Michigan road construction spending and estimated gas tax, $ millions.
  const spent = [24.4, 24.6, 25, 25.5, 22.8, 15.3, 15.3, 31.2, 18.5, 14.9, 15, 20.5];
  const tax = [23.8, 23.8, 24.7, 23.2, 22.1, 23.8, 26.3, 29.9, 33.3, 31.6, 34.6, 37.8];
  const scale = 0.3;
  const zOf = (i) => -52 - i * 5.2;
  const bars = spent.map((value, i) => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1, 2.6),
      solid(i === 7 ? 0xffc27a : 0xd97a3c),
    );
    group.add(bar);
    return { bar, height: value * scale, z: zOf(i) };
  });
  const tags = [
    [0, '1929', false],
    [5, '1934  $15.3M', true],
    [7, '1936  $31.2M', true],
    [11, '1940', false],
  ].map(([i, text, strong]) => {
    const mesh = label(text, strong ? 1.15 : 0.9, strong ? '#ffd9a8' : '#f4ecda');
    group.add(mesh);
    return { mesh, i };
  });
  const lineMaterial = solid(0xf4ecda, { emissiveIntensity: 0.55 });
  const line = new THREE.Mesh(new THREE.BufferGeometry(), lineMaterial);
  group.add(line);
  const taxTag = label('Gas tax (est.)', 0.9);
  const spentTag = label('Road construction', 0.95, '#ffb070');
  group.add(taxTag, spentTag);
  let lineX = null;

  // A drop falls and the water answers: what an outage costs.
  const water = new THREE.Group();
  const teal = solid(0x93c2bd, { emissiveIntensity: 0.45, transparent: true });
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(5, 48),
    solid(0x2c5a58, { transparent: true, opacity: 0.75 }),
  );
  pool.rotation.x = -Math.PI / 2;
  water.add(pool);
  const rings = [0, 1, 2, 3].map(() => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 64), teal.clone());
    ring.rotation.x = Math.PI / 2;
    water.add(ring);
    return ring;
  });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 16), teal);
  drop.scale.y = 1.5;
  water.add(drop);
  const waterTag = label('Tucson water', 1.05);
  water.add(waterTag);
  group.add(water);

  // Standing stones that go over one after another: why do regimes end?
  const stones = Array.from({ length: 8 }, (_, i) => {
    const pivot = new THREE.Group();
    const stone = new THREE.Mesh(new THREE.BoxGeometry(2.6, 6, 0.7), solid(0xcdbf9f));
    stone.position.set(0, 3, -0.35);
    pivot.add(stone);
    group.add(pivot);
    return { pivot, z: -116 - i * 3.6 };
  });
  const regimeTag = label('Why regimes end', 1.05);
  group.add(regimeTag);

  function update(c) {
    const x = c.tall ? -4.3 : -7.2;
    for (const { bar, height, z } of bars) {
      const up = c.near(z, 62, 30);
      const h = Math.max(0.01, height * up);
      bar.scale.y = h;
      bar.position.set(x, FLOOR + h / 2, z);
    }
    for (const { mesh, i } of tags) {
      const { z, height } = bars[i];
      const up = c.near(z, 62, 30);
      mesh.position.set(x + (c.tall ? 2.4 : 1.6), FLOOR + height * up + 0.9, z + 1.4);
      mesh.material.opacity = span(up, 0.4, 1);
    }
    if (lineX !== x) {
      lineX = x;
      const curve = new THREE.CatmullRomCurve3(
        tax.map((v, i) => V(x - 0.3, FLOOR + v * scale + 1.6, zOf(i))),
      );
      line.geometry.dispose();
      line.geometry = new THREE.TubeGeometry(curve, 160, 0.13, 8);
    }
    line.geometry.setDrawRange(
      0,
      Math.floor((line.geometry.index.count * c.near(-70, 55, 8)) / 3) * 3,
    );
    taxTag.position.set(x, FLOOR + 33.3 * scale + 3, zOf(8));
    spentTag.position.set(x + 1.4, FLOOR + 24.4 * scale + 2.4, zOf(1));

    water.position.set(c.tall ? 3.4 : 8.5, FLOOR + 0.3, -92);
    const fall = c.near(-92, 58, 34);
    drop.position.y = lerp(10, 0, fall * fall);
    drop.visible = fall < 1;
    const since = Math.max(0, c.near(-92, 34, -8));
    rings.forEach((ring, i) => {
      const k = clamp(since * 1.8 - i * 0.22);
      ring.scale.setScalar(0.3 + k * 6.5);
      ring.material.opacity = k > 0 ? 1 - k : 0;
      ring.visible = ring.material.opacity > 0;
    });
    waterTag.position.set(0, 4.6, 0);

    const sx = c.tall ? 4.2 : 7.6;
    stones.forEach(({ pivot, z }, i) => {
      pivot.position.set(sx, FLOOR, z);
      // Each one pushes the next.
      const k = clamp(c.near(-116, 60, 8) * 2.4 - i * 0.18);
      pivot.rotation.x = -smooth(k) * (i === stones.length - 1 ? 1.45 : 1.05);
    });
    regimeTag.position.set(sx, FLOOR + 8.2, -122);
  }
  return { group, update };
}

// ---- 02 Photographer: Desert, in three photographs -------------------------
function photographer(loadMap) {
  const group = new THREE.Group();

  // An iris opens to let the arrow through.
  const iris = new THREE.Group();
  const bladeMaterial = solid(0x2b2622, { metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide });
  const rimMaterial = solid(0xd2a26a, { metalness: 0.7, roughness: 0.3 });
  const blades = Array.from({ length: 9 }, (_, i) => {
    const shape = new THREE.Shape()
      .moveTo(0, 0)
      .lineTo(5.6, -0.4)
      .lineTo(5.2, 3.6)
      .lineTo(0.4, 0.5);
    const holder = new THREE.Group();
    holder.rotation.z = (i / 9) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.ShapeGeometry(shape), bladeMaterial);
    blade.position.z = i * 0.02;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 0.08), rimMaterial);
    edge.position.set(2.8, -0.2, 0.25);
    edge.rotation.z = -0.072;
    blade.add(edge);
    holder.add(blade);
    iris.add(holder);
    return blade;
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.9, 0.35, 12, 72), rimMaterial);
  iris.add(rim);
  iris.position.set(0, 0.3, -148);
  group.add(iris);

  // The three prints swing in and hang in their order.
  const prints = [
    ['1', 'Ridge', 2048 / 1021, -176, -1],
    ['2', 'Mountain', 2048 / 1016, -198, 1],
    ['3', 'Gansu', 1602 / 1962, -214, -1],
  ].map(([file, name, aspect, z, side]) => {
    const print = new THREE.Group();
    const height = aspect > 1 ? 5.4 : 9;
    const width = height * aspect;
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.5, height + 0.5, 0.25),
      solid(0xf4ecda, { emissiveIntensity: 0.5 }),
    );
    const material = new THREE.MeshBasicMaterial({ color: 0x3a2a18 });
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    picture.position.z = 0.14;
    loadMap(`/desert/${file}-960.webp`, material);
    const tag = label(`0${file}  ${name}`, 0.95);
    tag.position.set(0, -height / 2 - 1, 0.2);
    print.add(back, picture, tag);
    group.add(print);
    return { print, width, z, side };
  });

  function update(c) {
    const open = c.near(-148, 46, 16);
    blades.forEach((blade) => {
      blade.position.x = open * 4.6;
      blade.position.y = -open * 0.6;
      blade.rotation.z = open * 0.75;
    });
    iris.rotation.z = c.near(-148, 80, 0) * 1.2;
    iris.scale.setScalar(c.tall ? 0.85 : 1);

    for (const { print, width, z, side } of prints) {
      const k = c.near(z, 78, 34);
      const size = c.tall ? Math.min(1, 6.2 / width) : 1;
      const x = side * (c.tall ? 2.6 : width / 2 + 2.4);
      print.scale.setScalar(size);
      print.position.set(
        x + side * (1 - k) * 16,
        (c.tall ? (side < 0 ? 4 : -2.6) : 0.6) + (1 - k) * 7,
        z,
      );
      print.rotation.set((1 - k) * 0.7, -side * (0.34 + (1 - k) * 2.4), side * (1 - k) * 0.5);
    }
  }
  return { group, update };
}

// ---- 03 Builder: a student association and PhaPhor -------------------------
function builder() {
  const group = new THREE.Group();
  const R = 4.6; // inside
  const W = 1.5; // thickness

  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /** An arch of separate stones, sorted into groups that fly in from their own side. */
  function arch(z, colors, names, whole, from, to) {
    const holder = new THREE.Group();
    holder.position.z = z;
    group.add(holder);
    const materials = colors.map((c) => solid(c, { emissiveIntensity: 0.3 }));
    const pieces = [];
    const add = (mesh, x, y, order) => {
      mesh.position.set(x, y, 0);
      holder.add(mesh);
      pieces.push({ mesh, home: mesh.position.clone(), turn: mesh.rotation.z, order });
    };
    const count = 15;
    const step = Math.PI / count;
    for (let i = 0; i < count; i++) {
      // A wedge of the ring, drawn about its own middle.
      const a0 = Math.PI - i * step - 0.008;
      const a1 = Math.PI - (i + 1) * step + 0.008;
      const mid = (a0 + a1) / 2;
      const r = R + W / 2;
      const at = (rad, a) => [
        rad * Math.cos(a) - r * Math.cos(mid),
        rad * Math.sin(a) - r * Math.sin(mid),
      ];
      const shape = new THREE.Shape()
        .moveTo(...at(R, a0))
        .lineTo(...at(R + W, a0))
        .lineTo(...at(R + W, a1))
        .lineTo(...at(R, a1));
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false });
      geometry.translate(0, 0, -0.8);
      add(new THREE.Mesh(geometry), r * Math.cos(mid), r * Math.sin(mid), (i + 0.5) / count);
    }
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(W, -FLOOR / 4 - 0.05, 1.6));
        add(
          mesh,
          side * (R + W / 2),
          FLOOR + (-FLOOR / 4) * (j + 0.5),
          side < 0 ? j / 40 : 1 - j / 40,
        );
      }
    for (const piece of pieces) {
      const g = Math.min(colors.length - 1, Math.floor(piece.order * colors.length));
      piece.group = g;
      piece.mesh.material = materials[g];
      const toward =
        colors.length === 3
          ? [V(-1, 0.1, 0), V(0, 1, 0), V(1, 0.1, 0)][g]
          : [V(-1, 0.3, 0), V(1, 0.3, 0)][g];
      piece.away = toward
        .clone()
        .multiplyScalar(9 + random() * 8)
        .add(V((random() - 0.5) * 4, (random() - 0.5) * 4, (random() - 0.5) * 8));
      piece.spin = V((random() - 0.5) * 5, (random() - 0.5) * 5, (random() - 0.5) * 5);
      piece.delay = random() * 0.3;
    }
    const tags = names.map((text) => {
      const mesh = label(text, 2.1);
      holder.add(mesh);
      return mesh;
    });
    const title = label(whole, 1.25, '#ffd9a8');
    holder.add(title);
    return { z, pieces, tags, title, from, to };
  }

  const arches = [
    arch(
      -270,
      [0xc4552f, 0xe8884a, 0xffb36b],
      ['Eller Economics Society', 'Women in Economics Club', 'Omicron Delta Epsilon'],
      'Economics Student Association',
      64,
      22,
    ),
    arch(-302, [0xe8884a, 0xf4ecda], ['Academic advising', 'Career advising'], 'PhaPhor', 42, 10),
  ];

  // What stays: more arches rising from the sand behind them.
  const rising = [-318, -332, -346].map((z, i) => {
    const ring = new THREE.Group();
    const material = solid([0xe8884a, 0xc4552f, 0x9c3f27][i]);
    const top = new THREE.Mesh(new THREE.TorusGeometry(R + W / 2, W / 2, 4, 32, Math.PI), material);
    ring.add(top);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(W, -FLOOR, W), material);
      leg.position.set(side * (R + W / 2), FLOOR / 2, 0);
      ring.add(leg);
    }
    ring.position.z = z;
    group.add(ring);
    return { ring, z };
  });

  function update(c) {
    for (const { z, pieces, tags, title, from, to } of arches) {
      const k = c.near(z, from, to);
      for (const p of pieces) {
        const own = smooth(span(k, p.delay, p.delay + 0.7));
        p.mesh.position.copy(p.home).addScaledVector(p.away, 1 - own);
        p.mesh.rotation.set(
          p.spin.x * (1 - own),
          p.spin.y * (1 - own),
          p.turn + p.spin.z * (1 - own),
        );
      }
      tags.forEach((tag, i) => {
        // Three stand left, above and right; two stand left and right.
        const place = tags.length === 3 ? i - 1 : i * 2 - 1;
        const fit = c.tall ? Math.min(0.6, 8.5 / tag.userData.width) : 1;
        tag.scale.setScalar(fit);
        tag.position.set(c.tall ? 0 : place * 12, c.tall ? 12.6 - i * 1.6 : place ? 4.6 : 9.6, 1);
        tag.material.opacity = span(k, 0.02, 0.2);
        tag.visible = tag.material.opacity > 0;
      });
      title.scale.setScalar(c.tall ? Math.min(1, 9 / title.userData.width) : 1);
      title.position.set(0, R + W + 1.2, 1);
      title.material.opacity = span(k, 0.55, 0.8);
    }
    for (const { ring, z } of rising) ring.position.y = lerp(-14, 0, c.near(z, 82, 34));
  }
  return { group, update };
}

// ---- 04 Person: how I chose my name ----------------------------------------
function person(loadMap) {
  const group = new THREE.Group();
  // The same name, in the languages the site has always shown it in.
  const names = [
    'Lawrence',
    'Laurence',
    'Laurent',
    'Lorenz',
    'Lourenço',
    'Laurentius',
    'Lorenzo',
    'Lawrencio',
  ].map((word, i) => {
    const sign = board(word);
    group.add(sign);
    return { sign, z: -356 - i * 6, side: i % 2 ? -1 : 1, level: Math.floor(i / 2) % 2 };
  });

  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  probe.setAttribute('width', 0);
  probe.setAttribute('height', 0);
  probe.style.position = 'absolute';
  document.body.append(probe);
  /** An old written form of 張 as tubes in space, a gate to fly through. */
  function gate(paths, width, height, radius) {
    const holder = new THREE.Group();
    const ink = new THREE.MeshBasicMaterial({ color: 0xf4ecda, transparent: true });
    const strokes = [];
    for (const d of paths.flatMap((p) => p.split(/(?=M)/)).filter((s) => s.trim())) {
      const element = document.createElementNS(probe.namespaceURI, 'path');
      element.setAttribute('d', d);
      probe.append(element);
      const length = element.getTotalLength();
      const points = Array.from({ length: 40 }, (_, i) => {
        const p = element.getPointAtLength((length * i) / 39);
        return V((p.x - width / 2) / height, (height / 2 - p.y) / height, 0);
      });
      element.remove();
      const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.1);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, radius, 8), ink);
      holder.add(tube);
      strokes.push(tube);
    }
    group.add(holder);
    /** Write the strokes in one after another, 0 to 1. */
    holder.userData.write = (k) =>
      strokes.forEach((s, i) => {
        const own = clamp(k * strokes.length - i);
        s.visible = own > 0;
        s.geometry.setDrawRange(0, Math.floor((s.geometry.index.count * own) / 3) * 3);
      });
    holder.userData.ink = ink;
    return holder;
  }
  const seal = gate(SEAL, 110, 140, 0.013);
  const clerk = gate(CLERK, 120, 92, 0.022);

  const paintingMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    color: 0x3a2a18,
  });
  const painting = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paintingMaterial);
  group.add(painting);
  let aspect = 1.5;
  loadMap(
    'film/qing-1200.webp',
    paintingMaterial,
    (image) => (aspect = image.width / image.height),
  );

  function update(c) {
    for (const { sign, z, side, level } of names) {
      sign.scale.setScalar(c.tall ? 1.3 : 1.55);
      const y = c.tall ? (side < 0 ? 5.4 : -2.8) - level * 2 : (side < 0 ? 2.8 : 1) - level * 3.6;
      sign.position.set(side * (c.tall ? 2.3 : 8.4 + level * 2.4), y, z);
      sign.rotation.y = -side * (c.tall ? 0.15 : 0.36);
      sign.userData.flip(c.near(z, 62, 40) * (1 - c.near(z, 13, 5)));
    }
    for (const [mesh, z] of [
      [seal, -410],
      [clerk, -432],
    ]) {
      mesh.scale.setScalar(c.tall ? 6.5 : 7.8);
      mesh.position.set(0, 0.4, z);
      mesh.userData.write(c.near(z, 70, 30));
      mesh.rotation.y = (1 - c.near(z, 70, 14)) * 1.1;
      // Dissolve before it can fill the frame.
      mesh.userData.ink.opacity = 1 - c.near(z, 16, 6);
      mesh.visible = mesh.userData.ink.opacity > 0;
    }
    const h = c.tall ? 8 : 11;
    painting.scale.set(h * aspect, h, 1);
    if (c.tall) {
      painting.position.set(0, -8, -420);
      painting.rotation.set(-0.8, 0, 0);
    } else {
      painting.position.set(-(7 + (h * aspect) / 2), 0.5, -422);
      painting.rotation.set(0, 0.8, 0);
    }
    paintingMaterial.opacity = c.near(-420, 90, 55);
    painting.visible = paintingMaterial.opacity > 0;
  }
  return { group, update };
}

export function createSides(loadMap) {
  const sides = [economist(), photographer(loadMap), builder(), person(loadMap)];
  // Where each stretch begins and ends along the flight.
  const range = [
    [-30, -140],
    [-145, -220],
    [-262, -348],
    [-355, -435],
  ];
  return {
    groups: sides.map((s) => s.group),
    update(eyeZ, tall, visible) {
      const near = (z, from, to) => smooth(span(from - (eyeZ - z), 0, from - to));
      sides.forEach((side, i) => {
        const [start, end] = range[i];
        side.group.visible = visible && eyeZ - start < 130 && eyeZ - end > -20;
        if (side.group.visible) side.update({ near, tall });
      });
    },
  };
}
