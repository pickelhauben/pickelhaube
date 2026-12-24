/*
  The opening film, in space.

  A bow is drawn and loosed. The eye follows the arrow through the four sides
  (Economist, Photographer, Builder, Person) into the dawn, to the same bow
  waiting at the far end. It turns and reads as 弓, and the arrow writes 長.

  Bundled to film/scene.js by review/bundle-film.mjs; film.js plays it.
  Everything is drawn by render(t), from the time t in seconds.
*/
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { V, clamp, span, smooth, ease, lerp, track, texture, flat, board } from './kit.js';
import { createBow, createArrow, MID, FULL, REST } from './bow.js';
import { surroundings } from './textures.js';
import { createSides } from './sides.js';
import { GONG, CHANG, STROKES } from './glyphs.js';

export const END = 20.7;
// The film's clock to the story's: the draw, Builder and Person get longer.
const pace = track([
  [-1, -0.6],
  [0, 0],
  [2.2, 1.3],
  [8.3, 7.4],
  [12.5, 11],
  [15.3, 13.4],
  [20.7, 19.4],
  [22, 20.7],
]);
const FAR = -505; // where the bow is waiting
const LOOSE = 1.3;

// How far the arrow's point has got, along -Z. Fast between things, slower at them.
const flight = track([
  [LOOSE, -1.8],
  [2.2, -24],
  [3.4, -62],
  [5, -122],
  [5.8, -146],
  [7, -186],
  [7.9, -226],
  [9, -262],
  [10.2, -302],
  [11.1, -346],
  [12.1, -386],
  [13.2, -434],
  [14, -478],
  [14.8, -548],
]);
// The arrow weaves, but runs straight through openings.
const sway = track([
  [-600, 0],
  [-440, 0.3],
  [-396, 1],
  [-348, 0.25],
  [-250, 0.15],
  [-222, 0.9],
  [-160, 0.9],
  [-146, 0.15],
  [-134, 1],
  [-40, 1],
  [0, 0],
]);
const path = (z) => V(Math.sin(z * 0.047) * 2.2 * sway(z), Math.sin(z * 0.031) * 1.3 * sway(z), z);
// The eye moves about the arrow: out to see each thing, in again between.
const offsetX = track([
  [2.3, 1.3],
  [3.4, 3.4],
  [4.6, 1.2],
  [5.6, 0.5],
  [6.6, 2],
  [7.4, -2],
  [8.3, 0.6],
  [9, 1.8],
  [10, -1.6],
  [11, 1],
  [12, -1.4],
  [13, 1.2],
]);
const offsetY = track([
  [2.3, 1.1],
  [3.4, 4.2],
  [4.7, 2.6],
  [5.7, 0.8],
  [6.8, 1.6],
  [8.2, 1],
  [9.2, 0.5],
  [10.4, 2.4],
  [11.4, 1],
  [13.2, 1.1],
]);
const bank = track([
  [2.3, 0],
  [3.3, 0.1],
  [4.5, -0.07],
  [5.7, 0],
  [6.4, -0.16],
  [7.3, 0.15],
  [8.3, 0],
  [9.6, -0.08],
  [10.6, 0.08],
  [11.6, -0.1],
  [12.6, 0.06],
  [13.3, 0],
]);

// Night to dawn: top, middle and horizon of the sky.
const SKY = [
  ['#04090c', '#071215', '#0b1a1c'],
  ['#0d141f', '#2a2433', '#5e3a3a'],
  ['#1d2533', '#5a3345', '#b5604c'],
  ['#2c3f4d', '#9a6458', '#d9926b'],
  ['#33525c', '#b9774f', '#eeb773'],
];

export async function createScene(canvas) {
  await Promise.all([
    document.fonts.load('500 112px FilmInter', 'LAWRENCE'),
    document.fonts.load('500px FilmKai', '郡科'),
  ]).catch(() => {});

  // Throws where WebGL is off; film.js then shows the still.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x061014, 30, 150);
  const camera = new THREE.PerspectiveCamera(20, 1, 0.5, 2000);

  const loading = [];
  const textures = new THREE.TextureLoader();
  const loadMap = (url, material, then) =>
    loading.push(
      textures
        .loadAsync(url)
        .then((map) => {
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = 8;
          material.map = map;
          material.color.set(0xffffff);
          material.needsUpdate = true;
          then?.(map.image);
        })
        .catch(() => {}),
    );

  const hemi = new THREE.HemisphereLight(0x9fb6c4, 0x2a1606, 1.1);
  const sunLight = new THREE.DirectionalLight(0xffd9a0, 1.6);
  sunLight.position.set(-0.6, 0.25, -0.75);
  const key = new THREE.DirectionalLight(0xfff1dc, 1.7);
  key.position.set(0.8, 0.7, 0.6);
  scene.add(hemi, sunLight, key);

  // ---- Sky, stars, dunes, and the air rushing past --------------------------
  const skyColors = SKY.map((row) => row.map((c) => new THREE.Color(c)));
  const skyUniforms = {
    top: { value: new THREE.Color() },
    mid: { value: new THREE.Color() },
    low: { value: new THREE.Color() },
    sun: { value: new THREE.Vector3(0, 0, -1) },
    light: { value: 0 },
    alpha: { value: 1 },
    reveal: { value: 2 },
    line: { value: 0 },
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
      fragmentShader: `uniform vec3 top, mid, low, sun; uniform float light, alpha, reveal, line; varying vec3 dir;
        void main(){ vec3 d = normalize(dir); float h = d.y;
          vec3 c = mix(low, mid, smoothstep(0.0, 0.16, h));
          c = mix(c, top, smoothstep(0.12, 0.55, h));
          float a = max(dot(d, sun), 0.0);
          c += vec3(1.0, 0.62, 0.22) * (pow(a, 24.0) * 0.35 + pow(a, 260.0) * 0.5) * light;
          c = mix(c, vec3(1.0, 0.84, 0.55), smoothstep(0.99955, 0.99975, a) * light);
          float open = (1.0 - smoothstep(reveal * 0.85, reveal + 0.002, abs(h))) * step(0.0005, reveal);
          float gold = exp(-abs(h) * 900.0) * line;
          c += vec3(1.0, 0.72, 0.34) * gold;
          gl_FragColor = vec4(c, max(alpha * open, gold));
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -2;
  scene.add(sky);

  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starPoints = [];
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

  const ground = new THREE.PlaneGeometry(700, 960, 240, 340);
  ground.rotateX(-Math.PI / 2);
  ground.translate(0, 0, -360);
  const at = ground.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const z = at.getZ(i);
    const ridge = (1 - Math.abs(Math.sin(x * 0.038 + 2.1 * Math.sin(z * 0.017)))) ** 1.7;
    const swell = (1 - Math.abs(Math.sin(z * 0.045 + x * 0.021))) ** 2;
    const away = smooth(clamp((Math.abs(x) - 11) / 30));
    const dune = -10.5 + ridge * 9 + swell * 2.4;
    at.setY(i, lerp(-7.7, dune, away) + Math.sin(x * 0.31 + z * 0.23) * 0.12);
  }
  ground.computeVertexNormals();
  const sand = new THREE.MeshStandardMaterial({
    color: 0xb0701c,
    roughness: 0.95,
    transparent: true,
  });
  scene.add(new THREE.Mesh(ground, sand));

  // Grains of sand that stretch into streaks with speed.
  const GRAINS = 420;
  const grains = Array.from({ length: GRAINS }, () => {
    const a = random() * Math.PI * 2;
    const r = 4 + random() ** 0.7 * 18;
    return [Math.cos(a) * r, Math.sin(a) * r * 0.7, random() * 120];
  });
  const streakGeometry = new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(GRAINS * 6), 3),
  );
  const streakMaterial = new THREE.LineBasicMaterial({
    color: 0xffe2a8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const streaks = new THREE.LineSegments(streakGeometry, streakMaterial);
  streaks.frustumCulled = false;
  scene.add(streaks);

  const env = surroundings(renderer);
  const bow = createBow(env);
  const arrow = createArrow(env);
  scene.add(bow.group, arrow.group);
  const sides = createSides(loadMap);
  scene.add(...sides.groups);

  // ---- 弓 and 長 as solid characters ----------------------------------------
  const loader = new SVGLoader();
  function character(d, material) {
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
    mesh.position.z = FAR;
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
  const gong = character(GONG, ivory());
  gong.renderOrder = 2;

  // 長 appears where the arrow has written, through a mask filled stroke by stroke.
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = 550;
  maskCanvas.height = 525;
  const mg = maskCanvas.getContext('2d');
  const mask = new THREE.CanvasTexture(maskCanvas);
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  probe.setAttribute('width', 0);
  probe.setAttribute('height', 0);
  probe.style.position = 'absolute';
  document.body.append(probe);
  const strokes = STROKES.map(([d, width]) => {
    const element = document.createElementNS(probe.namespaceURI, 'path');
    element.setAttribute('d', d);
    probe.append(element);
    return { path: new Path2D(d), element, length: element.getTotalLength(), width };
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
  const chang = character(CHANG, changMaterial);

  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { opacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p; void main(){ p = uv - 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float opacity; varying vec2 p; void main(){
        float a = 1.0 - smoothstep(0.1, 0.5, length(p));
        gl_FragColor = vec4(0.004, 0.003, 0.002, a * opacity); }`,
    }),
  );
  scene.add(shade);

  // ---- The whole name --------------------------------------------------------
  const given = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 10.5),
    flat(
      texture(1000, 525, (g) => {
        g.fillStyle = '#f4ecda';
        g.font = '500px FilmKai, serif';
        g.fillText('郡科', 0, 437.5);
      }),
      { fog: false },
    ),
  );
  given.position.set(18.08, (MID - 525) / 100, FAR);
  given.renderOrder = 3;
  const title = board('Lawrence');
  title.traverse((part) => part.material && (part.material.fog = false));
  scene.add(given, title);

  // ---- The eye ---------------------------------------------------------------
  let aspect = 1;
  let tall = false;
  function resize(width, height) {
    renderer.setSize(width, height, false);
    aspect = width / height;
    tall = aspect < 0.9;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  /** How far back the eye must be to take in a box of this size. */
  const distance = (w, h, fov) => {
    const t = Math.tan((fov * Math.PI) / 360);
    return Math.max(h / 2 / t, w / 2 / (t * aspect));
  };

  const mix = (a, b, k) => ({
    pos: a.pos.clone().lerp(b.pos, k),
    look: a.look.clone().lerp(b.look, k),
    fov: lerp(a.fov, b.fov, k),
  });

  function eye(t) {
    // 1. Beside the bow with a long lens: the classic picture of an archer's bow.
    const fov = 18;
    const d = distance(tall ? 9.5 : 13, 10, fov);
    const round = ease(t, 0, LOOSE + 0.35);
    const yaw = lerp(0.92, 0.04, round); // from the archer's shoulder to side on
    const far = d * lerp(tall ? 0.56 : 0.5, 1, round);
    const look = V(0, lerp(1.25, 0, round), lerp(0.7, tall ? 0.2 : -0.4, round));
    const side = {
      pos: look.clone().add(V(Math.cos(yaw) * far, lerp(1.6, 0.3, round), Math.sin(yaw) * far)),
      look,
      fov,
    };
    // 2. Behind the arrow.
    const a = arrow.group.position;
    const chase = {
      pos: V(a.x * 0.65 + offsetX(t) * (tall ? 0.45 : 1), a.y * 0.65 + offsetY(t), a.z + 9.4),
      look: V(a.x * 0.8, a.y * 0.8 + 0.3 - (offsetY(t) - 1.1) * 0.55, a.z - 13),
      fov: (tall ? 74 : 58) + 14 * Math.exp(-Math.max(0, t - LOOSE - 0.6) * 2.2),
    };
    // 3. Before the waiting bow, long lens again; then 張.
    const shot = (x, w, h, y = 0) => ({
      pos: V(x, y, FAR + distance(w, h, fov)),
      look: V(x, y, FAR),
      fov,
    });
    if (t < 8) {
      const k = ease(t, LOOSE + 0.05, 2.4);
      const view = mix(side, chase, k);
      // While the eye swings round, it stays on the arrow.
      view.look.lerp(a.clone().add(V(0, 0, 3)), Math.sin(Math.PI * k));
      return view;
    }
    const view = mix(chase, shot(0, 12, 11), ease(t, 12.9, 14.1));
    const family = mix(view, shot(2.9, 13, 12), ease(t, 15.6, 16.4));
    return mix(family, shot(13.1, 39, 24, 2.6), ease(t, 17.6, 18.8));
  }

  const forward = V(0, 0, 1);
  const point = (tail) => arrow.group.quaternion.setFromUnitVectors(forward, tail.normalize());

  function drawArrow(t, nock) {
    const tau = t - LOOSE;
    arrow.group.visible = true;
    arrow.group.scale.setScalar(1);
    arrow.body.rotation.z = Math.max(0, tau) * 9; // it spins as it flies
    arrow.trailMaterial.opacity = 0;
    arrow.flex(tau > 0 && tau < 1.6 ? 0.2 * Math.exp(-tau / 0.4) * Math.sin(tau * 30) : 0);
    if (tau <= 0) {
      arrow.group.position.set(0.25, 0, nock - 6); // beside the grip, not through it
      arrow.group.quaternion.identity();
      return;
    }
    if (t < 14.8) {
      // The string throws it forward; then it is on its own.
      const z = tau < 0.09 ? stringAt(tau) - 6 : Math.min(flight(t), REST - 6 - 30 * (tau - 0.09));
      const here = path(z);
      const onPath = ease(t, LOOSE, 2.6);
      here.x *= onPath;
      here.y *= onPath;
      here.x += 0.25 * (1 - onPath);
      // Past the waiting bow it climbs away.
      here.y += ease(t, 13.3, 14.6) * 9;
      here.x += ease(t, 13.3, 14.6) * 6;
      arrow.group.position.copy(here);
      const next = path(z - 3);
      const tail = V(here.x - next.x, here.y - next.y, 3);
      tail.x -= ease(t, 13.3, 14) * 1.5;
      tail.y -= ease(t, 13.3, 14) * 2;
      point(tail);
      arrow.trailMaterial.opacity = 0.25 * ease(t, LOOSE, 1.8) * (1 - ease(t, 13, 13.6));
      return;
    }
    // It comes back as the brush that writes 長.
    const progress = span(t, 16.2, 17.5);
    const each = progress * strokes.length;
    const i = Math.min(strokes.length - 1, Math.floor(each));
    const p = strokes[i].element.getPointAtLength(strokes[i].length * clamp(each - i));
    const tip = V((p.x - 232) / 100, (MID - p.y) / 100, FAR + 0.55);
    const arrive = ease(t, 15.65, 16.2);
    const leave = ease(t, 17.5, 17.95);
    arrow.group.position.set(
      tip.x + (1 - arrive) * 9 + leave * 10,
      tip.y + (1 - arrive) * 7 + leave * 6,
      tip.z + leave * 2,
    );
    point(V(0.55, 0.6, 0.58));
    arrow.body.rotation.z = 0;
    arrow.group.scale.setScalar(0.8);
    arrow.group.visible = arrive > 0 && leave < 1;
  }

  /** Where the string holds the arrow in the instant after the loose. */
  const stringAt = (tau) => lerp(FULL, REST, clamp(tau / 0.09) ** 2);

  function drawBow(t) {
    const tau = t - LOOSE;
    // While the eye is elsewhere, the same bow moves to the far end of the flight.
    const waiting = t > 3.2;
    const turn = ease(t, 13.9, 15.7);

    let nock = REST;
    if (tau <= 0) {
      // A steady draw, with the strain showing as it nears the ear.
      const pulled = ease(t, 0.15, LOOSE - 0.14);
      nock = lerp(REST, FULL, pulled) + Math.sin(t * 61) * 0.012 * pulled ** 4;
    } else if (tau < 0.09) nock = stringAt(tau);
    const released = tau >= 0.09 || waiting;
    bow.pose({ nock: released ? null : nock, tau: waiting ? 9 : tau - 0.09, turned: turn });
    bow.scatter(waiting ? -1 : tau);

    // The bow hand gives: the top of the bow tips toward the mark.
    const give = !waiting && tau > 0 ? Math.exp(-tau / 0.4) * Math.sin(tau * 7.5) : 0;
    bow.group.position.set(0, 0, waiting ? FAR : -0.25 * give);
    bow.group.rotation.set(-0.3 * give, waiting ? (-Math.PI / 2 + 0.36) * (1 - turn) : 0, 0);

    bow.show({
      strings: 1 - ease(t, 13.6, 14),
      fittings: 1 - ease(t, 13.95, 14.5),
      body: 1 - ease(t, 15.9, 16.2),
      inked: ease(t, 14.6, 15.75),
    });
    return nock;
  }

  function drawStreaks(t) {
    const speed = t > LOOSE && t < 14.8 ? Math.abs(flight(t + 0.03) - flight(t - 0.03)) / 0.06 : 0;
    streakMaterial.opacity = clamp((speed - 12) / 45) * 0.55 * (1 - ease(t, 13, 13.8));
    streaks.visible = streakMaterial.opacity > 0;
    if (!streaks.visible) return;
    const length = speed * 0.07;
    const array = streakGeometry.attributes.position.array;
    const front = camera.position.z - 105;
    grains.forEach(([x, y, z], i) => {
      const at = front + ((((z - front) % 120) + 120) % 120);
      array.set([x, y, at, x, y, at - length], i * 6);
    });
    streakGeometry.attributes.position.needsUpdate = true;
  }

  function render(time) {
    const t = pace(time);
    drawArrow(t, drawBow(t));

    const view = eye(t);
    camera.position.copy(view.pos);
    // The string lets go: a short shake.
    const jolt = t > LOOSE ? Math.exp(-(t - LOOSE) * 7) * 0.45 : 0;
    camera.position.x += Math.sin(t * 90) * jolt;
    camera.position.y += Math.cos(t * 77) * jolt;
    camera.fov = view.fov;
    camera.lookAt(view.look);
    camera.rotateZ(bank(t) * (1 - ease(t, 12.9, 13.6)));
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    stars.position.copy(camera.position);
    drawStreaks(t);

    const dawn = smooth(span(t, 1.4, 14));
    const k = dawn * (skyColors.length - 1);
    const n = Math.min(skyColors.length - 2, Math.floor(k));
    ['top', 'mid', 'low'].forEach((name, i) =>
      skyUniforms[name].value.copy(skyColors[n][i]).lerp(skyColors[n + 1][i], k - n),
    );
    skyUniforms.light.value = ease(t, 1.6, 6);
    skyUniforms.sun.value.set(-0.34, lerp(-0.035, 0.11, dawn), -1).normalize();
    // The light goes down for the turn, so ivory reads against it.
    const hush = ease(t, 13.8, 15.4);
    for (const name of ['top', 'mid', 'low'])
      skyUniforms[name].value.multiplyScalar(1 - 0.62 * hush);
    skyUniforms.light.value *= 1 - 0.7 * hush;
    sunLight.intensity = 1.6 * (1 - 0.6 * hush);
    sand.color.set(0xb0701c).multiplyScalar(1 - 0.5 * hush);
    scene.fog.color.copy(skyUniforms.low.value);
    scene.fog.near = 34;
    scene.fog.far = lerp(140, 230, ease(t, 12.9, 14));

    // It opens from the horizon the arrow draws, and at the end gives way to the photograph.
    const open = ease(t, LOOSE + 0.1, 2.3);
    const real = ease(t, 17.8, 19.1);
    skyUniforms.reveal.value = t >= 2.3 ? 2 : open * open * 1.1;
    skyUniforms.line.value = ease(t, LOOSE, LOOSE + 0.2) * (1 - ease(t, 1.9, 2.4));
    skyUniforms.alpha.value = 1 - real;
    sand.opacity = ease(t, LOOSE + 0.25, 2.3) * (1 - real);
    stars.material.opacity = open * 0.8 * (1 - smooth(span(dawn, 0.15, 0.6)));
    hemi.intensity = lerp(0.8, 1.4, dawn);

    sides.update(camera.position.z, tall, t > 1.8 && t < 13.5);

    const solidIn = ease(t, 15.75, 16.05);
    gong.visible = solidIn > 0;
    gong.material.opacity = solidIn;
    writeChang(span(t, 16.2, 17.5));
    chang.visible = t > 16.2;

    const wide = ease(t, 17.6, 18.8);
    shade.position.set(lerp(2.9 * ease(t, 15.6, 16.4), 13.1, wide), lerp(0, 2, wide), FAR - 1.5);
    shade.scale.set(lerp(24, 52, wide), lerp(20, 34, wide), 1);
    shade.material.uniforms.opacity.value = ease(t, 14.4, 15.6) * 0.75;

    given.material.opacity = ease(t, 18.4, 19);
    given.visible = t > 18.4;
    title.scale.setScalar(tall ? 4.6 : 4.1);
    title.position.set(13.1, 8.6, FAR);
    title.userData.flip(span(t, 18.3, 19.3));
    title.visible = t > 18.3;

    renderer.render(scene, camera);
    return { photo: real };
  }

  return { render, resize, ready: Promise.all(loading) };
}
