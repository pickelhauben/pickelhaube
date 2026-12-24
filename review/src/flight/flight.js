/*
  Flight study: the opening film in three dimensions.

  A bow is drawn and loosed, and the eye follows the arrow past each name, the
  old written forms of 張 and the hunting painting, into the dawn. At the end
  the same bow is waiting. It does not morph: it is one shape that reads as a
  bow from the side and as 弓 from along the arrow's path, so turning it is the
  whole transition. The arrow then writes 長.

  Everything is drawn by render(t), from the time t in seconds.
*/
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { GONG, CHANG, SEAL, CLERK, STROKES } from './glyphs.js';

const END = 15.4;
const FAR = -184; // where the bow is waiting

const stage = document.querySelector('.stage');
const canvas = stage.querySelector('canvas');
const photo = stage.querySelector('.photo');
const progress = document.querySelector('.progress');
const pauseButton = document.querySelector('.pause');
const replayButton = document.querySelector('.replay');

// ---- Small maths helpers -----------------------------------------------------
const clamp = (x) => Math.max(0, Math.min(1, x));
const span = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (x) => x * x * (3 - 2 * x);
const ease = (t, a, b) => smooth(span(t, a, b));
const lerp = (a, b, x) => a + (b - a) * x;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** A smooth curve through [time, value] keys that never overshoots. */
function track(keys) {
  const slope = keys.slice(1).map((k, i) => (k[1] - keys[i][1]) / (k[0] - keys[i][0]));
  const m = keys.map((_, i) => {
    const a = slope[i - 1];
    const b = slope[i];
    if (a === undefined) return 0;
    if (b === undefined) return 0;
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i];
      const [t1, v1] = keys[i + 1];
      if (t > t1) continue;
      const h = t1 - t0;
      const u = (t - t0) / h;
      const u2 = u * u;
      const u3 = u2 * u;
      return (
        (2 * u3 - 3 * u2 + 1) * v0 +
        (u3 - 2 * u2 + u) * h * m[i] +
        (-2 * u3 + 3 * u2) * v1 +
        (u3 - u2) * h * m[i + 1]
      );
    }
    return keys.at(-1)[1];
  };
}

// ---- Canvas pictures used as textures ----------------------------------------
function texture(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d'), width, height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const flat = (map, extra) =>
  new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, ...extra });

/** A name on split-flap tiles, one unit tall per tile. */
function board(word) {
  const W = 120;
  const H = 168;
  const G = 10;
  const map = texture(word.length * (W + G) - G, H, (g) => {
    [...word].forEach((letter, i) => {
      const x = i * (W + G);
      g.fillStyle = '#141d1b';
      g.beginPath();
      g.roundRect(x, 0, W, H, 12);
      g.fill();
      g.fillStyle = '#f4ecda';
      g.font = '500 112px FlightInter, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(letter.toUpperCase(), x + W / 2, H / 2 + 6);
      g.fillStyle = '#000a';
      g.fillRect(x, H / 2 - 2, W, 3);
    });
  });
  const width = (word.length * (W + G) - G) / H;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, 1), flat(map, { fog: true }));
}

const glow = texture(256, 256, (g) => {
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, '#0d0908d0');
  r.addColorStop(0.55, '#0d090870');
  r.addColorStop(1, '#0d090800');
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
});

// ---- The bow -----------------------------------------------------------------
// Its centre line in the 弓 view (a 1000-unit square, y downward): the strokes of
// the character drawn as one line from the top tip to the hook.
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
const MID = 537.5;
const HALF = 372.5;
/** The side view: how far back the limb sits at u, from the grip to the tip. */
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
const spine = centreLine(RINGS);
const bowGeometry = new THREE.BufferGeometry();
{
  const index = [];
  for (let i = 0; i < RINGS - 1; i++)
    for (let j = 0; j < SIDES; j++) {
      const a = i * SIDES + j;
      const b = i * SIDES + ((j + 1) % SIDES);
      index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
    }
  // Close both ends.
  const first = RINGS * SIDES;
  for (let j = 0; j < SIDES; j++) {
    index.push(first, j, (j + 1) % SIDES);
    const last = (RINGS - 1) * SIDES;
    index.push(first + 1, last + ((j + 1) % SIDES), last + j);
  }
  bowGeometry.setIndex(index);
  bowGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array((RINGS * SIDES + 2) * 3), 3),
  );
}

/** A point of the bow's centre line in the world, for a given draw (0 to 1). */
function limbPoint(q, draw) {
  const u = Math.min(1, Math.abs(q.y - MID) / HALF);
  return V(
    (q.x - 232) / 100,
    ((MID - q.y) / 100) * (1 - 0.06 * draw),
    profile(u) * 0.0145 * (1 + 0.55 * draw),
  );
}

let shaped = -1;
function shapeBow(draw) {
  if (Math.abs(draw - shaped) < 0.0005) return;
  shaped = draw;
  const points = spine.map((q) => limbPoint(q, draw));
  const position = bowGeometry.attributes.position;
  const tangent = new THREE.Vector3();
  let normal = V(0, 0, 1);
  points.forEach((point, i) => {
    tangent.subVectors(points[Math.min(RINGS - 1, i + 1)], points[Math.max(0, i - 1)]).normalize();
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
  position.setXYZ(RINGS * SIDES, ...points[0].toArray());
  position.setXYZ(RINGS * SIDES + 1, ...points.at(-1).toArray());
  position.needsUpdate = true;
  bowGeometry.computeVertexNormals();
  bowGeometry.computeBoundingSphere();
}

// ---- The scene ---------------------------------------------------------------
function build() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x061014, 30, 120);
  const camera = new THREE.PerspectiveCamera(20, 1, 0.5, 2000);

  const hemi = new THREE.HemisphereLight(0x9fb6c4, 0x2a1606, 1.1);
  const sunLight = new THREE.DirectionalLight(0xffd9a0, 1.6);
  sunLight.position.set(-0.6, 0.25, -0.75);
  const key = new THREE.DirectionalLight(0xfff1dc, 1.7);
  key.position.set(0.8, 0.7, 0.6);
  scene.add(hemi, sunLight, key);

  // Sky: night to dawn, on the inside of a sphere that travels with the eye.
  const skyUniforms = {
    top: { value: new THREE.Color() },
    mid: { value: new THREE.Color() },
    low: { value: new THREE.Color() },
    sun: { value: new THREE.Vector3(0, 0, -1) },
    light: { value: 0 },
    alpha: { value: 1 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 24),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 dir; void main(){ dir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top, mid, low, sun; uniform float light, alpha; varying vec3 dir;
        void main(){ vec3 d = normalize(dir); float h = d.y;
          vec3 c = mix(low, mid, smoothstep(0.0, 0.16, h));
          c = mix(c, top, smoothstep(0.12, 0.55, h));
          float a = max(dot(d, sun), 0.0);
          c += vec3(1.0, 0.62, 0.22) * (pow(a, 24.0) * 0.35 + pow(a, 260.0) * 0.5) * light;
          c = mix(c, vec3(1.0, 0.84, 0.55), smoothstep(0.99955, 0.99975, a) * light);
          gl_FragColor = vec4(c, alpha);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -2;
  scene.add(sky);

  const starPoints = [];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 700; i++) {
    const a = random() * Math.PI * 2;
    const h = 0.04 + random() ** 1.6 * 0.9;
    const r = Math.sqrt(1 - h * h);
    starPoints.push(Math.cos(a) * r * 700, h * 700, Math.sin(a) * r * 700);
  }
  const stars = new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(starPoints, 3),
    ),
    new THREE.PointsMaterial({
      color: 0xf4ecda,
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      fog: false,
    }),
  );
  stars.renderOrder = -1;
  scene.add(stars);

  // Dunes: long ridges, kept low under the arrow's path.
  const ground = new THREE.PlaneGeometry(700, 560, 260, 220);
  ground.rotateX(-Math.PI / 2);
  ground.translate(0, 0, -160);
  const at = ground.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const z = at.getZ(i);
    const ridge = (1 - Math.abs(Math.sin(x * 0.038 + 2.1 * Math.sin(z * 0.017)))) ** 1.7;
    const swell = (1 - Math.abs(Math.sin(z * 0.045 + x * 0.021))) ** 2;
    const away = 0.25 + 0.75 * smooth(clamp((Math.abs(x) - 5) / 30));
    at.setY(i, -10 + ridge * 9 * away + swell * 2.4 + Math.sin(x * 0.31 + z * 0.23) * 0.15);
  }
  ground.computeVertexNormals();
  const sand = new THREE.MeshStandardMaterial({
    color: 0xb0701c,
    roughness: 0.95,
    transparent: true,
  });
  scene.add(new THREE.Mesh(ground, sand));

  // ---- The bow, its string and grip ------------------------------------------
  const lacquer = new THREE.MeshStandardMaterial({
    color: 0x9c3318,
    roughness: 0.32,
    metalness: 0.25,
    emissive: 0x2a0a02,
    transparent: true,
    fog: false,
  });
  const bow = new THREE.Group();
  const limb = new THREE.Mesh(bowGeometry, lacquer);
  limb.frustumCulled = false;
  const stringGeometry = new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(2 * 3 * 3), 3),
  );
  const stringMaterial = new THREE.LineBasicMaterial({
    color: 0xf4ecda,
    transparent: true,
    fog: false,
  });
  const string = new THREE.LineSegments(stringGeometry, stringMaterial);
  string.frustumCulled = false;
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd2a26a,
    roughness: 0.3,
    metalness: 0.7,
    transparent: true,
    fog: false,
  });
  const grip = new THREE.Group();
  bow.add(limb, string, grip);
  scene.add(bow);

  // ---- The arrow: its point at the origin, its tail along +Z -----------------
  const arrow = new THREE.Group();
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
  arrow.add(shaft, head);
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
    arrow.add(holder);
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
    new THREE.CylinderGeometry(0.003, 0.035, 4.5, 8, 1, true),
    trailMaterial,
  );
  trail.rotation.x = Math.PI / 2;
  trail.position.z = 8;
  arrow.add(trail);
  scene.add(arrow);

  // ---- What the arrow passes -------------------------------------------------
  const passing = new THREE.Group();
  scene.add(passing);
  const names = [
    ['Lawrence', -28, -1],
    ['Laurence', -41, 1],
    ['Laurent', -68, -1],
    ['Lorenz', -79, 1],
    ['Lourenço', -113, -1],
    ['Laurentius', -122, 1],
    ['Lorenzo', -131, -1],
    ['Lawrencio', -140, 1],
  ].map(([word, z, side]) => {
    const mesh = board(word);
    passing.add(mesh);
    return { mesh, z, side };
  });

  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  probe.setAttribute('width', 0);
  probe.setAttribute('height', 0);
  probe.style.position = 'absolute';
  document.body.append(probe);
  /** An old written form, drawn as tubes in space: a gate to fly through. */
  function gate(paths, width, height, radius) {
    const group = new THREE.Group();
    const ink = new THREE.MeshBasicMaterial({ color: 0xf4ecda, transparent: true });
    group.userData.material = ink;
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
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, radius, 8), ink));
      for (const end of [points[0], points.at(-1)]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), ink);
        cap.position.copy(end);
        group.add(cap);
      }
    }
    passing.add(group);
    return group;
  }
  const seal = gate(SEAL, 110, 140, 0.013);
  const clerk = gate(CLERK, 120, 92, 0.022);

  const paintingMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const painting = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paintingMaterial);
  painting.visible = false;
  passing.add(painting);
  const loaded = new THREE.TextureLoader()
    .loadAsync('/film/qing-1200.webp')
    .then((map) => {
      map.colorSpace = THREE.SRGBColorSpace;
      paintingMaterial.map = map;
      paintingMaterial.needsUpdate = true;
      painting.userData.aspect = map.image.width / map.image.height;
      painting.visible = true;
    })
    .catch(() => {});

  // ---- 弓 and 長 as solid characters, and the rest of the name ----------------
  const loader = new SVGLoader();
  function solid(d, material) {
    const parsed = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
    const geometry = new THREE.ExtrudeGeometry(
      parsed.paths.flatMap((p) => p.toShapes()),
      {
        depth: 34,
        bevelEnabled: true,
        bevelSize: 3,
        bevelThickness: 8,
        bevelSegments: 3,
        curveSegments: 10,
      },
    );
    // The outlines count upwards, with the baseline at 875 in the square.
    const p = geometry.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / 1100;
      uv[i * 2 + 1] = 1 - (875 - p.getY(i)) / 1050;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.translate(-232, -(875 - MID), -17);
    geometry.scale(0.01, 0.01, 0.01);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    return mesh;
  }
  const ivory = () =>
    new THREE.MeshStandardMaterial({
      color: 0xf4ecda,
      emissive: 0xb9b09a,
      emissiveIntensity: 0.8,
      roughness: 0.45,
      transparent: true,
      fog: false,
    });
  const gong = solid(GONG, ivory());
  limb.renderOrder = 1;
  gong.renderOrder = 2;

  // 長 appears where the arrow has written, through a mask that fills stroke by stroke.
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = 550;
  maskCanvas.height = 525;
  const mg = maskCanvas.getContext('2d');
  const mask = new THREE.CanvasTexture(maskCanvas);
  const strokes = STROKES.map(([d, width]) => {
    const element = document.createElementNS(probe.namespaceURI, 'path');
    element.setAttribute('d', d);
    probe.append(element);
    const length = element.getTotalLength();
    return { path: new Path2D(d), element, length, width };
  });
  let written = -1;
  function writeChang(progress) {
    if (progress === written) return;
    written = progress;
    mg.setTransform(0.5, 0, 0, 0.5, 0, 0);
    mg.fillStyle = '#000';
    mg.fillRect(0, 0, 1100, 1050);
    mg.strokeStyle = '#fff';
    mg.lineCap = 'round';
    mg.lineJoin = 'round';
    strokes.forEach((s, i) => {
      const done = clamp(progress * strokes.length - i);
      if (!done) return;
      mg.lineWidth = s.width;
      mg.setLineDash([s.length * done, s.length * 2]);
      mg.stroke(s.path);
    });
    mask.needsUpdate = true;
  }
  const changMaterial = ivory();
  changMaterial.alphaMap = mask;
  changMaterial.alphaTest = 0.5;
  const chang = solid(CHANG, changMaterial);

  const givenCanvas = () =>
    texture(1000, 525, (g) => {
      g.fillStyle = '#f4ecda';
      g.font = '500px FilmKai, serif';
      g.textBaseline = 'alphabetic';
      g.fillText('郡科', 0, 437.5);
    });
  const given = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 10.5),
    flat(givenCanvas(), { fog: false }),
  );
  scene.add(given);
  const title = board('Lawrence');
  title.material.fog = false;
  scene.add(title);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat(glow, { fog: false }));
  scene.add(shade);

  // ---- The eye ---------------------------------------------------------------
  let aspect = 1;
  let tall = false;
  function resize() {
    const { clientWidth: w, clientHeight: h } = stage;
    renderer.setSize(w, h, false);
    aspect = w / h;
    tall = aspect < 0.9;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  /** How far back the eye must be to take in a box of this size. */
  const distance = (w, h, fov) => {
    const t = Math.tan((fov * Math.PI) / 360);
    return Math.max(h / 2 / t, w / 2 / (t * aspect));
  };

  // How far the arrow's point has got, along -Z.
  const flight = track([
    [1.55, -1.8],
    [2.2, -9],
    [3.0, -21],
    [8.2, -155],
    [9.1, -180],
    [9.8, -222],
  ]);
  const weave = (z) => V(Math.sin(z * 0.055) * 0.7, Math.sin(z * 0.043) * 0.35, z);

  function drawBow(t) {
    let draw = 0;
    if (t < 1.55) draw = ease(t, 0.35, 1.35);
    else if (t < 2.4) draw = -0.18 * Math.exp(-(t - 1.55) * 9) * Math.sin((t - 1.55) * 40);
    shapeBow(Math.max(0, draw));

    // While the eye is elsewhere, the same bow moves to the far end of the flight.
    const waiting = t > 3.4;
    bow.position.set(0, 0, waiting ? FAR : 0);
    const turn = ease(t, 9.05, 11.0);
    bow.rotation.y = waiting ? (-Math.PI / 2) * (1 - turn) : 0;
    bow.scale.z = waiting ? lerp(1, 0.04, ease(t, 10.6, 11.05)) : 1;

    const tipTop = limbPoint(spine[0], Math.max(0, draw));
    const tipLow = limbPoint(new THREE.Vector2(262, 914), Math.max(0, draw));
    const rest = (tipTop.z + tipLow.z) / 2;
    const nock = V(0, 0, lerp(rest, 4.2, Math.max(0, draw)) + Math.min(0, draw) * 2.5);
    stringGeometry.attributes.position.array.set(
      [...tipTop.toArray(), ...nock.toArray(), ...nock.toArray(), ...tipLow.toArray()].slice(0, 12),
    );
    stringGeometry.attributes.position.needsUpdate = true;
    stringMaterial.opacity = 1 - ease(t, 8.75, 9.15);

    // Lacquer turns to ivory ink as the character comes round.
    const inked = ease(t, 9.8, 10.95);
    lacquer.color.set(0x9c3318).lerp(new THREE.Color(0xf4ecda), inked);
    lacquer.emissive.set(0x2a0a02).lerp(new THREE.Color(0xb9b09a).multiplyScalar(0.8), inked);
    lacquer.metalness = 0.25 * (1 - inked);
    const solidIn = ease(t, 11.1, 11.4);
    lacquer.opacity = 1 - solidIn;
    limb.visible = solidIn < 1;
    gold.opacity = 1 - ease(t, 9.1, 9.7);
    grip.visible = gold.opacity > 0;
    string.visible = stringMaterial.opacity > 0;
    return { nock };
  }

  // Binding on the grip.
  for (const dy of [-0.55, -0.3, 0.3, 0.55]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 20), gold);
    const q = spine.reduce(
      (best, p) =>
        Math.abs(p.y - (MID - dy * 100)) + Math.abs(p.x - 132) <
        Math.abs(best.y - (MID - dy * 100)) + Math.abs(best.x - 132)
          ? p
          : best,
      spine[0],
    );
    ring.position.copy(limbPoint(q, 0));
    ring.rotation.x = Math.PI / 2;
    grip.add(ring);
  }

  const forward = V(0, 0, 1);
  const point = (tail) => arrow.quaternion.setFromUnitVectors(forward, tail.normalize());

  function drawArrow(t, nock) {
    arrow.visible = true;
    arrow.scale.setScalar(1);
    trailMaterial.opacity = 0;
    if (t < 1.55) {
      arrow.position.set(0, 0, nock.z - 6);
      arrow.quaternion.identity();
      return;
    }
    if (t < 10) {
      const z = flight(t);
      const here = weave(z);
      // Ease from the bow's line onto the weaving path.
      const onPath = ease(t, 1.55, 2.6);
      here.x *= onPath;
      here.y *= onPath;
      here.y += ease(t, 8.3, 9.6) * 9;
      here.x += ease(t, 8.3, 9.6) * 6;
      arrow.position.copy(here);
      const next = weave(z - 3);
      const tail = V(here.x - next.x, here.y - next.y, 3);
      tail.x -= ease(t, 8.3, 9.0) * 1.5;
      tail.y -= ease(t, 8.3, 9.0) * 2;
      point(tail);
      trailMaterial.opacity = 0.22 * ease(t, 1.55, 2.0) * (1 - ease(t, 8.2, 8.8));
      return;
    }
    // The arrow comes back as the brush that writes 長.
    const progress = span(t, 11.4, 12.9);
    const each = progress * strokes.length;
    const i = Math.min(strokes.length - 1, Math.floor(each));
    const p = strokes[i].element.getPointAtLength(strokes[i].length * clamp(each - i));
    const tip = V((p.x - 232) / 100, (MID - p.y) / 100, FAR + 0.55);
    const arrive = ease(t, 10.8, 11.4);
    const leave = ease(t, 12.9, 13.4);
    arrow.position.set(
      tip.x + (1 - arrive) * 9 + leave * 10,
      tip.y + (1 - arrive) * 7 + leave * 6,
      tip.z + leave * 2,
    );
    point(V(0.55, 0.6, 0.58));
    arrow.scale.setScalar(0.8);
    arrow.visible = arrive > 0 && leave < 1;
  }

  /** Where the eye is, what it looks at, and how wide it sees. */
  function eye(t) {
    // 1. Beside the bow, a long lens: the flat, classic picture of an archer's bow.
    const push = ease(t, 0, 1.5);
    const sideFov = 18;
    const d = distance(tall ? 9.5 : 13, 10, sideFov) * lerp(1.12, 1, push);
    const side = { pos: V(d, 0.3, 0.2), look: V(0, 0, tall ? 0.2 : -0.4), fov: sideFov };
    // 2. Behind the arrow.
    const z = arrow.position.z;
    const chase = {
      pos: V(
        arrow.position.x * 0.6 + (tall ? 0.7 : 1.25),
        arrow.position.y * 0.6 + (tall ? 1.3 : 1.05),
        z + 9,
      ),
      look: V(arrow.position.x * 0.8, arrow.position.y * 0.8 + 0.35, z - 12),
      fov: tall ? 74 : 56,
    };
    // 3. Before the waiting bow, long lens again; then 張; then the whole name.
    const endFov = 18;
    const shot = (x, y, w, h) => ({
      pos: V(x, y, FAR + distance(w, h, endFov)),
      look: V(x, y, FAR),
      fov: endFov,
    });
    const bowShot = shot(0, 0, 12, 11);
    const zhang = shot(2.9, 0, 12.5, 11.5);
    const whole = shot(13.1, 2.6, 39, 24);

    const mix = (a, b, k) => ({
      pos: a.pos.clone().lerp(b.pos, k),
      look: a.look.clone().lerp(b.look, k),
      fov: lerp(a.fov, b.fov, k),
    });
    if (t < 7.6) {
      const k = ease(t, 1.6, 2.75);
      const swing = mix(side, chase, k);
      const shaftMiddle = arrow.position.clone().add(V(0, 0, 3));
      swing.look.lerp(shaftMiddle, Math.sin(Math.PI * k));
      return swing;
    }
    let view = mix(chase, bowShot, ease(t, 7.6, 9.15));
    view = mix(view, zhang, ease(t, 10.8, 11.6));
    return mix(view, whole, ease(t, 13.1, 14.4));
  }

  // Night to dawn: top, middle and horizon of the sky.
  const SKY = [
    ['#04090c', '#071215', '#0b1a1c'],
    ['#0d141f', '#2a2433', '#5e3a3a'],
    ['#1d2533', '#5a3345', '#b5604c'],
    ['#2c3f4d', '#9a6458', '#d9926b'],
    ['#33525c', '#b9774f', '#eeb773'],
  ].map((row) => row.map((c) => new THREE.Color(c)));

  function render(t) {
    const { nock } = drawBow(t);
    drawArrow(t, nock);

    const view = eye(t);
    camera.position.copy(view.pos);
    camera.fov = view.fov;
    camera.lookAt(view.look);
    // A slight bank into the arrow's weave.
    const flying = ease(t, 2.4, 3.4) * (1 - ease(t, 7.4, 8.4));
    camera.rotateZ(Math.cos(arrow.position.z * 0.055) * 0.035 * flying);
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    stars.position.copy(camera.position);

    const dawn = smooth(span(t, 1.6, 10.2));
    const k = dawn * (SKY.length - 1);
    const n = Math.min(SKY.length - 2, Math.floor(k));
    ['top', 'mid', 'low'].forEach((name, i) =>
      skyUniforms[name].value.copy(SKY[n][i]).lerp(SKY[n + 1][i], k - n),
    );
    skyUniforms.light.value = ease(t, 1.8, 5);
    skyUniforms.sun.value.set(-0.34, lerp(-0.035, 0.085, dawn), -1).normalize();
    const hush = ease(t, 9.0, 10.6);
    for (const name of ['top', 'mid', 'low'])
      skyUniforms[name].value.multiplyScalar(1 - 0.62 * hush);
    skyUniforms.light.value *= 1 - 0.7 * hush;
    sunLight.intensity = 1.6 * (1 - 0.6 * hush);
    sand.color.set(0xb0701c).multiplyScalar(1 - 0.5 * hush);
    scene.fog.color.copy(skyUniforms.low.value);
    scene.fog.near = 26;
    scene.fog.far = lerp(90, 210, ease(t, 7.4, 9));

    // The desert is not there until the arrow is away.
    const open = ease(t, 1.6, 2.5);
    const real = ease(t, 13.4, 14.8);
    skyUniforms.alpha.value = open * (1 - real);
    sand.opacity = open * (1 - real);
    stars.material.opacity = ease(t, 0, 0.6) * 0.8 * (1 - smooth(span(dawn, 0.2, 0.7)));
    hemi.intensity = lerp(0.8, 1.4, dawn);
    photo.style.opacity = real;

    // Names stand to either side; on tall screens above and below.
    const lane = tall ? 1.75 : 6.6;
    for (const { mesh, z, side } of names) {
      const height = tall ? 0.85 : 1.3;
      mesh.scale.setScalar(height);
      mesh.position.set(side * lane, tall ? (side < 0 ? 3.1 : -1.7) : side < 0 ? 1.5 : 0.7, z);
      mesh.rotation.y = -side * (tall ? 0.18 : 0.38);
    }
    seal.scale.setScalar(tall ? 6.5 : 7.5);
    seal.position.set(0, 0.4, -55);
    clerk.scale.setScalar(tall ? 6.5 : 7.5);
    clerk.position.set(0, 0.4, -99);
    if (painting.visible) {
      const h = tall ? 9 : 11;
      painting.scale.set(h * painting.userData.aspect, h, 1);
      painting.position.set(-(lane + (h * painting.userData.aspect) / 2 + 0.5), 0, -90);
      painting.rotation.y = 0.75;
      // On a tall screen it hangs beneath the path instead.
      if (tall) {
        painting.position.set(0, -7.5, -90);
        painting.rotation.set(-0.75, 0, 0);
      }
    }
    passing.visible = t > 1.9 && t < 9.4;
    // Each one appears as it nears, and is gone before it can fill the frame.
    const seen = (z, near) => {
      const ahead = camera.position.z - z;
      return (
        clamp((42 - ahead) / 12) *
        clamp((ahead - near) / 4) *
        ease(t, 2.1, 2.8) *
        (1 - ease(t, 7.8, 8.3))
      );
    };
    for (const { mesh, z } of names) mesh.material.opacity = seen(z, 3);
    seal.userData.material.opacity = seen(seal.position.z, 4);
    seal.visible = seal.userData.material.opacity > 0.01;
    clerk.userData.material.opacity = seen(clerk.position.z, 4);
    clerk.visible = clerk.userData.material.opacity > 0.01;
    paintingMaterial.opacity = 0.95 * seen(painting.position.z, 4);

    const solidIn = ease(t, 10.95, 11.25);
    gong.position.set(0, 0, FAR);
    gong.visible = solidIn > 0;
    gong.material.opacity = solidIn;
    writeChang(span(t, 11.4, 12.9));
    chang.position.set(0, 0, FAR);
    chang.visible = t > 11.4;

    given.position.set(18.08, (MID - 525) / 100, FAR);
    given.material.opacity = ease(t, 13.6, 14.3);
    given.visible = t > 13.5;
    title.scale.setScalar(tall ? 4.6 : 4.1);
    title.position.set(13.1, lerp(7.6, 8.6, ease(t, 14.1, 14.9)), FAR);
    title.material.opacity = ease(t, 14.1, 14.9);
    title.visible = t > 14;

    const wide = ease(t, 13.1, 14.4);
    shade.position.set(lerp(2.9, 13.1, wide), lerp(0, 2.6, wide), FAR - 1.5);
    shade.scale.set(lerp(20, 52, wide), lerp(16, 30, wide), 1);
    shade.material.opacity = ease(t, 9.8, 11.0) * 0.85;

    progress.style.transform = `scaleX(${clamp(t / END)})`;
    renderer.render(scene, camera);
  }

  return { render, resize, loaded };
}

// ---- Playing it --------------------------------------------------------------
async function start() {
  // Fonts first: the name boards are drawn once.
  await Promise.all([
    document.fonts.load('500 112px FlightInter', 'LAWRENCEÇ'),
    document.fonts.load('500px FilmKai', '郡科'),
  ]).catch(() => {});
  let film;
  try {
    film = build();
  } catch (error) {
    console.error(error);
    document.querySelector('.fallback').hidden = false;
    pauseButton.hidden = replayButton.hidden = true;
    return;
  }
  await Promise.race([
    Promise.all([film.loaded, photo.decode().catch(() => {})]),
    new Promise((done) => setTimeout(done, 1500)),
  ]);

  let time = 0;
  let last = 0;
  let frame = 0;
  let paused = false;
  const draw = () => film.render(Math.min(time, END));
  const tick = (now) => {
    if (!paused) time += clamp((now - last) / 100) * 0.1;
    last = now;
    draw();
    frame = time < END ? requestAnimationFrame(tick) : 0;
    if (!frame) pauseButton.hidden = true;
  };
  const play = () => {
    cancelAnimationFrame(frame);
    time = 0;
    paused = false;
    pauseButton.hidden = false;
    pauseButton.textContent = 'Pause';
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  film.resize();
  addEventListener('resize', () => {
    film.resize();
    draw();
  });
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    pauseButton.textContent = paused ? 'Play' : 'Pause';
  });
  replayButton.addEventListener('click', play);

  // ?t=9.5 holds one moment, for looking closely.
  const held = new URLSearchParams(location.search).get('t');
  window.flightSeek = (t) => {
    cancelAnimationFrame(frame);
    time = t;
    draw();
  };
  if (held !== null) window.flightSeek(Number(held));
  else if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    pauseButton.hidden = replayButton.hidden = true;
    window.flightSeek(END);
  } else play();
  document.documentElement.dataset.flight = 'ready';
}

start();
