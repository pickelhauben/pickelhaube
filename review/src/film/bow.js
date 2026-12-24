/*
  The bow and the arrow.

  The bow is one shape in space. Seen from the side it is a bow; seen along the
  arrow's path it is 弓. Its height is shared by both views, its width holds the
  strokes of the character, and its depth holds the curve of the limbs.
*/
import * as THREE from 'three';
import { V, track } from './kit.js';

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
// The side view: how far back the limb sits, from the grip (0) to the tip (1).
const profile = track([
  [0, 0],
  [0.18, 3],
  [0.38, 14],
  [0.56, 40],
  [0.74, 92],
  [0.87, 128],
  [0.95, 122],
  [1, 88],
]);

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

const RINGS = 420;
const SIDES = 14;

export function createBow() {
  const spine = centreLine(RINGS);
  const geometry = new THREE.BufferGeometry();
  const index = [];
  for (let i = 0; i < RINGS - 1; i++)
    for (let j = 0; j < SIDES; j++) {
      const a = i * SIDES + j;
      const b = i * SIDES + ((j + 1) % SIDES);
      index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  const first = RINGS * SIDES;
  for (let j = 0; j < SIDES; j++) {
    index.push(first, j, (j + 1) % SIDES);
    const last = (RINGS - 1) * SIDES;
    index.push(first + 1, last + ((j + 1) % SIDES), last + j);
  }
  geometry.setIndex(index);
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array((RINGS * SIDES + 2) * 3), 3),
  );

  /** A point of the centre line in the world, for a given draw (0 to 1). */
  const limbPoint = (q, draw) => {
    const u = Math.min(1, Math.abs(q.y - MID) / HALF);
    return V(
      (q.x - 232) / 100,
      ((MID - q.y) / 100) * (1 - 0.06 * draw),
      profile(u) * 0.0145 * (1 + 0.55 * draw),
    );
  };

  let shaped = -1;
  function shape(draw) {
    if (Math.abs(draw - shaped) < 0.0005) return;
    shaped = draw;
    const points = spine.map((q) => limbPoint(q, draw));
    const position = geometry.attributes.position;
    const tangent = new THREE.Vector3();
    const normal = V(0, 0, 1);
    points.forEach((point, i) => {
      tangent
        .subVectors(points[Math.min(RINGS - 1, i + 1)], points[Math.max(0, i - 1)])
        .normalize();
      normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
      const side = tangent.clone().cross(normal);
      const u = Math.min(1, Math.abs(spine[i].y - MID) / HALF);
      const end = Math.min(1, i / 14, (RINGS - 1 - i) / 14);
      const radius = (0.1 + 0.19 * (1 - u * 0.8) + (u < 0.13 ? 0.05 : 0)) * (0.55 + 0.45 * end);
      for (let j = 0; j < SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        const c = Math.cos(a) * radius;
        const s = Math.sin(a) * radius;
        position.setXYZ(
          i * SIDES + j,
          point.x + normal.x * c + side.x * s,
          point.y + normal.y * c + side.y * s,
          point.z + normal.z * c + side.z * s,
        );
      }
    });
    position.setXYZ(first, ...points[0].toArray());
    position.setXYZ(first + 1, ...points.at(-1).toArray());
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }

  const lacquer = new THREE.MeshStandardMaterial({
    color: 0x9c3318,
    roughness: 0.32,
    metalness: 0.25,
    emissive: 0x2a0a02,
    transparent: true,
    fog: false,
  });
  const limb = new THREE.Mesh(geometry, lacquer);
  limb.frustumCulled = false;
  limb.renderOrder = 1;

  const stringGeometry = new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(4 * 3), 3),
  );
  const stringMaterial = new THREE.LineBasicMaterial({
    color: 0xf4ecda,
    transparent: true,
    fog: false,
  });
  const string = new THREE.LineSegments(stringGeometry, stringMaterial);
  string.frustumCulled = false;
  /** Run the string from tip to nock to tip. */
  function setString(draw, nock) {
    const top = limbPoint(spine[0], draw);
    const low = limbPoint(new THREE.Vector2(262, 914), draw);
    stringGeometry.attributes.position.array.set([
      ...top.toArray(),
      ...nock.toArray(),
      ...nock.toArray(),
      ...low.toArray(),
    ]);
    stringGeometry.attributes.position.needsUpdate = true;
  }
  const restZ = (limbPoint(spine[0], 0).z + limbPoint(new THREE.Vector2(262, 914), 0).z) / 2;

  // Binding on the grip.
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd2a26a,
    roughness: 0.3,
    metalness: 0.7,
    transparent: true,
    fog: false,
  });
  const grip = new THREE.Group();
  for (const dy of [-0.55, -0.3, 0.3, 0.55]) {
    const near = (p) => Math.abs(p.y - (MID - dy * 100)) + Math.abs(p.x - 132);
    const q = spine.reduce((best, p) => (near(p) < near(best) ? p : best), spine[0]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 20), gold);
    ring.position.copy(limbPoint(q, 0));
    ring.rotation.x = Math.PI / 2;
    grip.add(ring);
  }

  const group = new THREE.Group();
  group.add(limb, string, grip);
  return { group, limb, lacquer, gold, grip, string, stringMaterial, shape, setString, restZ };
}

/** The arrow, its point at the origin and its tail along +Z. */
export function createArrow() {
  const group = new THREE.Group();
  const body = new THREE.Group(); // spins in flight
  const wood = new THREE.MeshStandardMaterial({
    color: 0xe2b87c,
    roughness: 0.5,
    emissive: 0x3a2408,
    fog: false,
  });
  const bone = new THREE.MeshStandardMaterial({
    color: 0xf4ecda,
    roughness: 0.3,
    metalness: 0.4,
    emissive: 0x554c38,
    fog: false,
  });
  const red = new THREE.MeshStandardMaterial({
    color: 0xc4552f,
    side: THREE.DoubleSide,
    emissive: 0x4a1a0c,
    fog: false,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.6, 10), wood);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 3.1;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 4), bone);
  head.rotation.x = -Math.PI / 2;
  head.position.z = 0.35;
  head.scale.z = 0.45;
  body.add(shaft, head);
  const vane = new THREE.Shape()
    .moveTo(0, 0.05)
    .lineTo(0.55, 0.38)
    .lineTo(1.4, 0.38)
    .lineTo(1.1, 0.05);
  for (let k = 0; k < 3; k++) {
    const holder = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(vane), red);
    mesh.rotation.y = -Math.PI / 2;
    mesh.position.z = 4.4;
    holder.add(mesh);
    holder.rotation.z = (k / 3) * Math.PI * 2 + 0.3;
    body.add(holder);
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
  trail.position.z = 8.3;
  group.add(body, trail);
  return { group, body, trailMaterial };
}
