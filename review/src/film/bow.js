/*
  The bow and the arrow.

  The bow is a composite archer's bow of the Qing kind: a wooden core, horn on
  the archer's face, sinew and lacquered bark on the other, stiff ears, bone
  string bridges and a silk string. It bends as limb.js works out. At the end of
  the film the same surface turns and bends into the strokes of 弓.
*/
import * as THREE from 'three';
import { V, ease, clamp, lerp } from './kit.js';
import { drawn, ringing, BRACE, BRIDGE, NOCK } from './limb.js';
import { bowSkin, feather, shaftSkin } from './textures.js';

// Centre line in the 弓 view (a 1000-unit square, y downward), top tip to hook.
const LINE = [
  [122, 170],
  [342, 160],
  [316, 368],
  [158, 376],
  [126, 562],
  [342, 556],
  [322, 720],
  [292, 862],
  [262, 914],
  [196, 884],
  [116, 826],
];
export const MID = 537.5;
const HALF = 372.5;
export const FULL = 4.2; // the nock point at full draw
export const REST = BRACE;

function centreLine(count) {
  const p = LINE.map(([x, y]) => new THREE.Vector2(x, y));
  const path = new THREE.CurvePath();
  let from = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const inward = p[i].clone().sub(p[i - 1]);
    const outward = p[i + 1].clone().sub(p[i]);
    const r = Math.min(30, inward.length() / 2, outward.length() / 2);
    const a = p[i].clone().addScaledVector(inward.normalize(), -r);
    const b = p[i].clone().addScaledVector(outward.normalize(), r);
    path.add(new THREE.LineCurve(from, a));
    path.add(new THREE.QuadraticBezierCurve(a, p[i], b));
    from = b;
  }
  path.add(new THREE.LineCurve(from, p.at(-1)));
  return path.getSpacedPoints(count - 1);
}

const RINGS = 440;
const SIDES = 32;
const ROW = SIDES + 1; // the seam is doubled so the skin can wrap round

// Half width (across the bow) and half thickness, from the grip (0) to the nock (1).
const SECTION = [
  // s, width, thickness, squareness
  [0, 0.19, 0.2, 2.2],
  [0.1, 0.2, 0.19, 2.2],
  [0.115, 0.235, 0.205, 2.6],
  [0.14, 0.235, 0.2, 2.6],
  [0.155, 0.26, 0.135, 4],
  [0.45, 0.245, 0.105, 4],
  [0.64, 0.195, 0.11, 4],
  [0.655, 0.215, 0.15, 3],
  [0.685, 0.215, 0.165, 3],
  [0.7, 0.17, 0.165, 3.4],
  [0.76, 0.12, 0.17, 3],
  [0.9, 0.095, 0.125, 2.8],
  [0.955, 0.09, 0.11, 2.6],
  [0.968, 0.11, 0.135, 2.4],
  [0.985, 0.07, 0.085, 2.2], // the groove the string sits in
  [0.993, 0.095, 0.11, 2.2],
  [1, 0.02, 0.025, 2],
];
function section(s) {
  let i = 1;
  while (i < SECTION.length - 1 && SECTION[i][0] < s) i++;
  const [a, b] = [SECTION[i - 1], SECTION[i]];
  const k = clamp((s - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map((n) => lerp(a[n], b[n], k));
}

/** A tube of RINGS rings whose positions are written by the caller. */
function skinGeometry() {
  const index = [];
  const uv = new Float32Array(RINGS * ROW * 2);
  for (let i = 0; i < RINGS; i++)
    for (let j = 0; j < ROW; j++) uv.set([j / SIDES, i / (RINGS - 1)], (i * ROW + j) * 2);
  for (let i = 0; i < RINGS - 1; i++)
    for (let j = 0; j < SIDES; j++) {
      const a = i * ROW + j;
      index.push(a, a + ROW, a + 1, a + 1, a + ROW, a + ROW + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(RINGS * ROW * 3), 3),
  );
  return geometry;
}

/** The 弓 form of every point of the skin: a round stroke, flat to the eye. */
function characterForm() {
  const spine = centreLine(RINGS);
  const out = new Float32Array(RINGS * ROW * 3);
  const points = spine.map((q) => V((q.x - 232) / 100, (MID - q.y) / 100, 0));
  const up = V(0, 0, 1);
  points.forEach((point, i) => {
    const tangent = points[Math.min(RINGS - 1, i + 1)]
      .clone()
      .sub(points[Math.max(0, i - 1)])
      .normalize();
    const side = tangent.clone().cross(up);
    const u = Math.min(1, Math.abs(spine[i].y - MID) / HALF);
    const end = Math.min(1, i / 14, (RINGS - 1 - i) / 14);
    const radius = (0.1 + 0.19 * (1 - u * 0.8) + (u < 0.13 ? 0.05 : 0)) * (0.55 + 0.45 * end);
    for (let j = 0; j < ROW; j++) {
      const a = (j / SIDES) * Math.PI * 2;
      const c = Math.cos(a) * radius;
      const s = Math.sin(a) * radius;
      out.set([point.x + side.x * s, point.y + side.y * s, point.z + up.z * c], (i * ROW + j) * 3);
    }
  });
  return out;
}

export function createBow(env) {
  const geometry = skinGeometry();
  const character = characterForm();
  const archers = new Float32Array(RINGS * ROW * 3); // the form as a bow

  const skin = bowSkin();
  const lacquer = new THREE.MeshPhysicalMaterial({
    map: skin.map,
    bumpMap: skin.bumpMap,
    bumpScale: 2.2,
    roughness: 1,
    roughnessMap: skin.gloss,
    clearcoat: 1,
    clearcoatMap: skin.gloss,
    clearcoatRoughness: 0.14,
    envMap: env,
    envMapIntensity: 1.05,
    emissive: 0x000000,
    transparent: true,
    fog: false,
  });
  // As the character comes round, the painted skin gives way to ivory.
  const ink = { value: 0 };
  lacquer.onBeforeCompile = (shader) => {
    shader.uniforms.ink = ink;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float ink;\nvoid main() {')
      .replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.82, 0.69), ink);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(0.38, 0.34, 0.27), ink);',
      );
  };
  const limb = new THREE.Mesh(geometry, lacquer);
  limb.frustumCulled = false;
  limb.renderOrder = 1;

  // ---- Bone bridges and the string's loops ----------------------------------
  const bone = new THREE.MeshPhysicalMaterial({
    color: 0xe6d6b0,
    roughness: 0.42,
    clearcoat: 0.5,
    envMap: env,
    transparent: true,
    fog: false,
  });
  const silk = new THREE.MeshStandardMaterial({
    color: 0xf1e6c8,
    roughness: 0.55,
    emissive: 0x5a5140,
    vertexColors: true,
    transparent: true,
    fog: false,
  });
  const loopSilk = silk.clone();
  loopSilk.vertexColors = false;
  loopSilk.color.set(0xb98a3a);
  const wedge = new THREE.ExtrudeGeometry(
    new THREE.Shape()
      .moveTo(-0.17, 0)
      .lineTo(0.17, 0)
      .lineTo(0.07, 0.16)
      .quadraticCurveTo(0, 0.19, -0.07, 0.16),
    { depth: 0.2, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 2 },
  );
  wedge.translate(0, 0, -0.1);
  wedge.rotateY(Math.PI / 2); // length up the limb, width across it
  const bridges = [1, -1].map(() => new THREE.Mesh(wedge, bone));
  const loops = [1, -1].map(
    () => new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 24), loopSilk),
  );

  // ---- The string -------------------------------------------------------------
  const STRAND = 96;
  const stringGeometry = new THREE.CylinderGeometry(1, 1, 1, 8, STRAND, true);
  const rest = stringGeometry.attributes.position.array.slice();
  stringGeometry.setAttribute(
    'color',
    new THREE.BufferAttribute(new Float32Array(stringGeometry.attributes.position.count * 3), 3),
  );
  const string = new THREE.Mesh(stringGeometry, silk);
  string.frustumCulled = false;
  const ghostMaterial = new THREE.LineBasicMaterial({
    color: 0xf1e6c8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const ghosts = [1, -0.6].map(() => {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array((STRAND + 1) * 3), 3),
      ),
      ghostMaterial,
    );
    line.frustumCulled = false;
    return line;
  });

  /** Lay the string along `path`, humming `hum` out of line. */
  function strand(path, hum) {
    const lengths = path.slice(1).map((p, i) => p.distanceTo(path[i]));
    const total = lengths.reduce((a, b) => a + b, 0);
    const at = (f) => {
      let d = f * total;
      let i = 0;
      while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
      const p = path[i].clone().lerp(path[i + 1], lengths[i] ? d / lengths[i] : 0);
      return p;
    };
    const humAt = (f) => Math.sin(Math.PI * clamp((f - 0.08) / 0.84)) * hum;
    const points = Array.from({ length: STRAND + 1 }, (_, i) => {
      const p = at(i / STRAND);
      p.z += humAt(i / STRAND);
      return p;
    });
    const position = stringGeometry.attributes.position;
    const color = stringGeometry.attributes.color;
    for (let n = 0; n < position.count; n++) {
      // The cylinder runs from y = 0.5 down to -0.5, one unit across.
      const i = Math.round((0.5 - rest[n * 3 + 1]) * STRAND);
      const p = points[i];
      const along = points[Math.min(STRAND, i + 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize();
      const side = V(1, 0, 0).addScaledVector(along, -along.x).normalize();
      const other = along.clone().cross(side);
      const served = Math.abs(p.y) < 0.5; // the wrapped middle, where the arrow sits
      const radius = served ? 0.027 : 0.02;
      const cx = rest[n * 3] * radius;
      const cz = rest[n * 3 + 2] * radius;
      position.setXYZ(
        n,
        p.x + side.x * cx + other.x * cz,
        p.y + side.y * cx + other.y * cz,
        p.z + side.z * cx + other.z * cz,
      );
      color.setXYZ(n, served ? 0.8 : 1, served ? 0.55 : 1, served ? 0.3 : 1);
    }
    position.needsUpdate = color.needsUpdate = true;
    stringGeometry.computeVertexNormals();
    ghosts.forEach((ghost, g) => {
      const a = ghost.geometry.attributes.position;
      for (let i = 0; i <= STRAND; i++) {
        const p = at(i / STRAND);
        a.setXYZ(i, p.x, p.y, p.z - humAt(i / STRAND) * (g ? 0.6 : 1));
      }
      a.needsUpdate = true;
    });
  }

  // ---- Shaping the skin -------------------------------------------------------
  let limbNow = null;
  function shapeArchers(curve) {
    const rows = archers;
    for (let i = 0; i < RINGS; i++) {
      const v = 1 - (2 * i) / (RINGS - 1); // 1 top nock, 0 grip, -1 bottom nock
      const s = Math.abs(v);
      const up = v >= 0 ? 1 : -1;
      const p = curve(s);
      const [w, h, square] = section(s);
      // Towards the archer, square to the limb.
      const ny = -Math.sin(p.angle) * up;
      const nz = Math.cos(p.angle);
      for (let j = 0; j < ROW; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const x = Math.sign(cos) * Math.abs(cos) ** (2 / square) * w;
        const t = Math.sign(sin) * Math.abs(sin) ** (2 / square) * h;
        const n = (i * ROW + j) * 3;
        rows[n] = x;
        rows[n + 1] = up * p.y + ny * t;
        rows[n + 2] = p.z + nz * t;
      }
    }
  }

  let shaped = '';
  function shape(curve, key, turned) {
    const next = key.toFixed(4) + '/' + turned.toFixed(4);
    if (next === shaped) return;
    if (next.split('/')[0] !== shaped.split('/')[0]) shapeArchers(curve);
    shaped = next;
    const position = geometry.attributes.position;
    const array = position.array;
    for (let n = 0; n < array.length; n++)
      array[n] = archers[n] + (character[n] - archers[n]) * turned;
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    // The doubled seam must not show as a crease.
    const normal = geometry.attributes.normal;
    const a = V(0, 0, 0);
    const b = V(0, 0, 0);
    for (let i = 0; i < RINGS; i++) {
      a.fromBufferAttribute(normal, i * ROW)
        .add(b.fromBufferAttribute(normal, i * ROW + SIDES))
        .normalize();
      normal.setXYZ(i * ROW, a.x, a.y, a.z);
      normal.setXYZ(i * ROW + SIDES, a.x, a.y, a.z);
    }
  }

  // ---- Dust shaken off at the loose ------------------------------------------
  const MOTES = 220;
  let seed = 41;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const motes = Array.from({ length: MOTES }, () => {
    const atString = random() < 0.55;
    const y = (random() - 0.5) * 7;
    const z = atString ? BRACE : 0.3 + random() * 0.7;
    return {
      from: V((random() - 0.5) * 0.7, y + (random() - 0.5) * 0.5, z + (random() - 0.5) * 0.45),
      speed: V((random() - 0.5) * 4, (random() - 0.35) * 3.5, (random() - 0.8) * 5),
    };
  });
  const dustGeometry = new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3),
  );
  const dustMaterial = new THREE.PointsMaterial({
    color: 0xffdfae,
    size: 2.4,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  dust.frustumCulled = false;
  function scatter(tau) {
    dust.visible = tau > 0 && tau < 1.4;
    if (!dust.visible) return;
    const drag = (1 - Math.exp(-2.2 * tau)) / 2.2; // the air slows it
    motes.forEach(({ from, speed }, i) => {
      dustGeometry.attributes.position.setXYZ(
        i,
        from.x + speed.x * drag,
        from.y + speed.y * drag - 1.7 * tau * tau, // and it falls
        from.z + speed.z * drag,
      );
    });
    dustGeometry.attributes.position.needsUpdate = true;
    dustMaterial.opacity = 0.7 * (1 - clamp(tau / 1.4));
  }

  const group = new THREE.Group();
  const key = new THREE.PointLight(0xffe0b4, 46, 18, 1.6);
  key.position.set(4.5, 3, 3);
  const rim = new THREE.PointLight(0x9fd8e8, 60, 18, 1.6);
  rim.position.set(-2.5, 1.5, -4);
  group.add(limb, string, ...ghosts, ...bridges, ...loops, dust, key, rim);

  /**
   * Pose the bow. `nock` is where the arrow holds the string, or null once
   * loosed; `tau` is the time since the loose. `turned` runs 0 (bow) to 1 (弓).
   */
  function pose({ nock, tau, turned }) {
    let state;
    let hum = 0;
    let key;
    if (nock !== null) {
      state = drawn(nock);
      state.at = Math.max(BRACE, nock);
      key = state.bend;
    } else {
      // The limbs ring and the string hums, both dying away.
      const t = Math.max(0, tau);
      const ring = -0.17 * Math.exp(-t / 0.2) * Math.sin(t * 46);
      hum = 0.34 * Math.exp(-t / 0.17) * Math.sin(t * 88);
      state = ringing(Math.abs(ring) < 0.001 ? 0 : ring);
      key = 2 + state.at;
    }
    limbNow = state.limb;
    shape(state.limb, key, turned);

    const up = state.points.map((p) => V(0, p.y, p.z));
    const down = state.points.map((p) => V(0, -p.y, p.z));
    const pulled = V(clamp((state.at - BRACE) / 0.6) * 0.2, 0, state.at);
    strand([...down.reverse(), pulled, ...up], hum);
    ghostMaterial.opacity = nock === null ? 0.5 * Math.min(1, Math.abs(hum) * 5) : 0;
    ghosts.forEach((g) => (g.visible = ghostMaterial.opacity > 0.01));

    [1, -1].forEach((side, i) => {
      const b = limbNow(BRIDGE, 0.11);
      bridges[i].position.set(0, side * b.y, b.z);
      bridges[i].rotation.set(side > 0 ? b.angle : Math.PI - b.angle, 0, 0);
      const n = limbNow(NOCK);
      loops[i].position.set(0, side * n.y, n.z);
      loops[i].rotation.set(Math.PI / 2 + side * n.angle, 0, 0);
    });
  }

  /** Fade the string, the fittings and the skin, each on its own. */
  function show({ strings, fittings, body, inked }) {
    silk.opacity = strings;
    string.visible = strings > 0;
    if (!strings) ghosts.forEach((g) => (g.visible = false));
    bone.opacity = loopSilk.opacity = fittings;
    [...bridges, ...loops].forEach((m) => (m.visible = fittings > 0));
    lacquer.opacity = body;
    limb.visible = body > 0;
    ink.value = inked;
    // The character is lit like the rest of the writing, not like the bow.
    key.intensity = 46 * (1 - 0.8 * inked);
    rim.intensity = 60 * (1 - 0.8 * inked);
    lacquer.clearcoat = 1 - 0.8 * inked;
    lacquer.envMapIntensity = 1.05 * (1 - 0.85 * inked);
  }

  return { group, pose, show, scatter };
}

/** The arrow, its point at the origin and its tail along +Z. */
export function createArrow(env) {
  const group = new THREE.Group();
  const body = new THREE.Group(); // spins in flight
  const lit = (extra) =>
    new THREE.MeshPhysicalMaterial({ envMap: env, fog: false, roughness: 0.5, ...extra });

  const skin = shaftSkin();
  const wood = lit({
    map: skin,
    clearcoat: 0.7,
    clearcoatRoughness: 0.2,
    emissive: 0xffffff,
    emissiveMap: skin,
    emissiveIntensity: 0.12,
  });
  const shaftGeometry = new THREE.CylinderGeometry(0.052, 0.058, 5.6, 14, 48);
  shaftGeometry.rotateX(Math.PI / 2);
  shaftGeometry.translate(0, 0, 3.1);
  const straight = shaftGeometry.attributes.position.array.slice();
  const shaft = new THREE.Mesh(shaftGeometry, wood);
  shaft.frustumCulled = false;

  // A forged leaf-shaped head with a ridge down it.
  const steel = lit({
    color: 0xd8dde0,
    metalness: 1,
    roughness: 0.28,
    emissive: 0x2a2c2e,
    flatShading: true,
  });
  const headGeometry = new THREE.LatheGeometry(
    [
      [0, 0],
      [0.07, 0.14],
      [0.17, 0.36],
      [0.19, 0.48],
      [0.11, 0.66],
      [0.055, 0.72],
      [0.07, 0.86],
      [0.055, 0.9],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    4,
  );
  headGeometry.rotateX(Math.PI / 2);
  const head = new THREE.Mesh(headGeometry, steel);
  head.scale.y = 0.32;
  const horn = lit({ color: 0x2a160c, roughness: 0.3, clearcoat: 1 });
  const nock = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.2, 14), horn);
  nock.rotation.x = Math.PI / 2;
  nock.position.z = 5.98;
  body.add(shaft, head, nock);

  const plume = feather();
  const vaneShape = new THREE.Shape()
    .moveTo(0, 0.045)
    .bezierCurveTo(0.25, 0.3, 0.6, 0.42, 1.15, 0.4)
    .quadraticCurveTo(1.45, 0.36, 1.5, 0.16)
    .lineTo(1.3, 0.045);
  const vaneGeometry = new THREE.ShapeGeometry(vaneShape, 16);
  const at = vaneGeometry.attributes.position;
  const uv = vaneGeometry.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 1.5, 1 - at.getY(i) / 0.42);
  const vaneMaterial = new THREE.MeshStandardMaterial({
    map: plume,
    emissive: 0xffffff,
    emissiveMap: plume,
    emissiveIntensity: 0.28,
    roughness: 0.85,
    side: THREE.DoubleSide,
    fog: false,
  });
  const vanes = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const holder = new THREE.Group();
    const mesh = new THREE.Mesh(vaneGeometry, vaneMaterial);
    mesh.rotation.y = -Math.PI / 2;
    mesh.position.z = 4.3;
    holder.add(mesh);
    holder.rotation.z = (k / 3) * Math.PI * 2 + 0.3;
    vanes.add(holder);
  }
  body.add(vanes);

  /** Freshly loosed, a shaft bows from side to side before it flies straight. */
  let bent = 0;
  function flex(amount) {
    if (Math.abs(amount - bent) < 0.0005) return;
    bent = amount;
    const position = shaftGeometry.attributes.position;
    for (let n = 0; n < position.count; n++) {
      const f = clamp((straight[n * 3 + 2] - 0.3) / 5.6);
      position.setX(n, straight[n * 3] + amount * (Math.sin(Math.PI * f) - 0.64));
    }
    position.needsUpdate = true;
    const end = -amount * 0.64;
    head.position.x = nock.position.x = end;
    vanes.position.x = -amount * 0.2;
  }

  const trailMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe2a8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const trail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.04, 5, 8, 1, true),
    trailMaterial,
  );
  trail.rotation.x = Math.PI / 2;
  trail.position.z = 8.5;
  group.add(body, trail);
  return { group, body, trailMaterial, flex };
}
