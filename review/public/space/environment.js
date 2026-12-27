// Three.js adapter. Pass in your own THREE and renderer; nothing is imported from it here.
import { buildGeometry, discFor } from './geometry.js';
import { frameCamera, cameraAt, driftAt, cometAt, orbitAt } from './layout.js';
import { shipUniforms, moonUniforms } from './ship.js';
import { createVessel } from './vessel.js';
import * as S from './shaders.js';
export function createPerspectivesEnvironment(THREE, spec, { lod = 'full', renderer, onVessel } = {}) {
  const group = new THREE.Group(); group.name = 'perspectives-environment';
  // colours are written to the screen as given (sRGB), so they are passed unconverted
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), vec3 = h => new THREE.Vector3(...rgb(h));
  const shared = { uFog: { value: vec3(spec.color.fog) }, uFogRange: { value: new THREE.Vector2(10, 30) }, uClear: { value: new THREE.Vector4(0, 0, 0.3, 0.55) },
    uColor: { value: vec3(spec.color.gold) }, uDim: { value: vec3(spec.color.goldDim) }, uScale: { value: 1000 }, uKeep: { value: 0 }, uNear: { value: 13 }, uTime: { value: 0 }, uPlane: { value: new THREE.Vector2(0, 0) }, uOrbit: { value: new THREE.Vector4(spec.orbit.radPerSecond, spec.orbit.referenceRadius, spec.orbit.falloff, spec.orbit.wavePerSecond) }, uHorizon: { value: vec3(spec.color.horizon) }, uBack: { value: new THREE.Vector3(...spec.backlight.toward) }, uScatter: { value: new THREE.Vector2(spec.backlight.gain, spec.backlight.power) }, uGrain: { value: lod === 'lite' ? spec.lod.lite.grain : 1 } };
  const nebulaStrength = spec.nebula.strength; let view = null, comet = null, cometsOn = true, ship = null, moon = null, shipOn = true; const N = spec.nebula;
  // Two things that never change are worked out once instead of for every pixel of every frame: the nebula, and the dust's noise.
  let sky = null; const noise = noiseTexture(THREE);
  function paint(geometry, vertexShader, fragmentShader, uniforms, w, h, options = {}) {
    const target = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, ...options });
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, mat), scene = new THREE.Scene(), before = renderer.getRenderTarget(); mesh.frustumCulled = false; scene.add(mesh);
    renderer.setRenderTarget(target); renderer.render(scene, new THREE.Camera()); renderer.setRenderTarget(before); mat.dispose(); geometry.dispose(); return target;
  }
  const weave = paint(new THREE.PlaneGeometry(2, 2), S.weaveVertex, S.weaveFragment, { uNoise: { value: noise } }, 1024, 1024, { wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const ringScene = new THREE.Scene(), ring = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), finer = lod === 'lite' ? 0.6 : 0.7, buffer = new THREE.Vector2();
  let profileTexture = null, occluder = null, disc = null, occluderOn = true;
  const material = (vertexShader, fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra });
  const attr = (g, name, array, size) => g.setAttribute(name, new THREE.BufferAttribute(array, size));
  const rings = [], owned = []; let built = null;
  const add = (Type, geometry, mat, name, order) => { const o = new Type(geometry, mat); o.name = name; o.renderOrder = order; o.frustumCulled = false; group.add(o); owned.push(o); return o; };
  // The vessel comes from its own file, after the page has drawn. The older one, built from code, stays as the stand-in if that file cannot be had.
  const vessel = createVessel(THREE, { stone: vec3(spec.ship.stone), bronze: vec3(spec.ship.bronze), window: vec3(spec.ship.window), haze: vec3(spec.ship.haze), hazeAmount: spec.ship.hazeAmount, light: spec.ship.light, lite: lod === 'lite', order: -9 }); let called = false; group.add(vessel.painter());
  // The soft light in its open centre, as in v0.7.1 of the model. There it is a volume, which a model file cannot hold, so here it is one soft sheet standing in the channel, in metres.
  const slit = vessel.object.children[0].material.uniforms, glow = new THREE.Mesh(new THREE.PlaneGeometry(380, 1900), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: S.glowVertex, fragmentShader: S.glowFragment, uniforms: { uSeam: slit.uSeam, uShow: slit.uShow, uHeart: { value: vec3(spec.ship.glow) }, uBody: { value: vec3(spec.ship.window) } } }));
  glow.name = 'pillar-vessel.glow'; glow.position.set(0, -480, 58); glow.frustumCulled = false; glow.renderOrder = 1; vessel.object.add(glow);
  const showShip = () => { if (ship) ship.visible = shipOn && vessel.state === 'failed'; if (moon) moon.visible = shipOn; vessel.object.visible = shipOn; };
  const callVessel = () => { called = true; const go = () => vessel.load().then(() => { showShip(); onVessel?.(vessel.stats()); }); self.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1500); };
  // the vessel and the Moon write depth, so the stars behind them are hidden
  function addShip(s) {
    const u = { uTime: shared.uTime, uStone: { value: vec3(spec.ship.stone) }, uWindow: { value: vec3(spec.ship.window) }, uHaze: { value: vec3(spec.ship.haze) } }, v = { uLit: { value: vec3(spec.ship.moon.lit) }, uDark: { value: vec3(spec.ship.moon.dark) } };
    const set = (to, from) => { for (const [k, x] of Object.entries(from)) to[k] = { value: Array.isArray(x) ? new THREE.Vector3(...x) : x }; }; set(u, shipUniforms(spec, s)); u.uShift = { value: new THREE.Vector3(0, 0, 0) }; set(v, moonUniforms(spec, s));
    let g = new THREE.BufferGeometry(); attr(g, 'position', s.position, 3); attr(g, 'aNormal', s.normal, 3); attr(g, 'aGlow', s.glow, 1); attr(g, 'aMove', s.move, 1); attr(g, 'aLocal', s.local, 3);
    ship = add(THREE.Mesh, g, material(S.shipVertex, S.shipFragment, u, { transparent: false, depthWrite: true }), 'ship', -9);
    g = new THREE.BufferGeometry(); attr(g, 'position', new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3);
    moon = add(THREE.Mesh, g, material(S.moonVertex, S.moonFragment, v, { depthWrite: true }), 'ship-moon', -6.7); vessel.size(s.scale); vessel.object.position.set(...s.centre); showShip();
  }
  function build(layout) {
    if (built === layout) return; built = layout;
    for (const o of owned) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); }
    owned.length = rings.length = 0;
    const d = buildGeometry(spec, layout, lod);
    let g = new THREE.BufferGeometry(); attr(g, 'position', d.backdrop.position, 3); attr(g, 'color', d.backdrop.color, 4);
    const half = layout === 'phone' ? [26, 32] : [46, 30], size = (layout === 'phone' ? [640, 768] : [1280, 832]).map(v => lod === 'lite' ? v * 0.8 : v);
    sky?.dispose(); sky = paint(g, S.skyVertex, S.backFragment, { uHalf: { value: new THREE.Vector2(...half) }, uBand: { value: new THREE.Vector4(...N[layout].centre, N[layout].angle, N[layout].width) }, uNebula: { value: new THREE.Vector2(nebulaStrength, N[layout].scale) },
      uOctaves: { value: lod === 'lite' ? N.liteOctaves : N.octaves }, uNebGreen: { value: vec3(N.green) }, uNebTeal: { value: vec3(N.teal) }, uNebGold: { value: vec3(N.gold) } }, ...size);
    g = new THREE.BufferGeometry(); attr(g, 'position', new Float32Array([-80, -70, -30, 80, -70, -30, 80, 70, -30, -80, -70, -30, 80, 70, -30, -80, 70, -30]), 3);
    add(THREE.Mesh, g, material(S.backVertex, S.skyFragment, { uSky: { value: sky.texture }, uHalf: { value: new THREE.Vector2(...half) } }, { transparent: false }), 'backdrop', -10);
    addShip(d.ship);
    // depth-only stand-in for the sculpture: a particle portrait writes no depth of its own
    g = new THREE.BufferGeometry(); attr(g, 'position', d.occluder.position, 3);
    occluder = add(THREE.Mesh, g, material(S.occluderVertex, S.occluderFragment, {}, { depthWrite: true, colorWrite: false }), 'occluder', -7); // in the transparent pass, after a particle portrait (-8), before the ring (-6)
    occluder.visible = occluderOn;
    profileTexture?.dispose(); profileTexture = new THREE.DataTexture(d.profile, 4096, 1);
    profileTexture.magFilter = THREE.LinearFilter; profileTexture.minFilter = THREE.LinearMipmapLinearFilter; profileTexture.generateMipmaps = true; profileTexture.needsUpdate = true;
    const D = discFor(spec, layout, lod); shared.uPlane.value.set(D.roll, -D.tilt);
    // the comet is drawn after the occluder and before the ring, so both pass in front of it
    g = new THREE.BufferGeometry(); attr(g, 'position', new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0]), 3);
    comet = add(THREE.Mesh, g, material(S.cometVertex, S.cometFragment, { uHead: { value: new THREE.Vector3(0, 0, 0) }, uDir: { value: new THREE.Vector2(1, 0) }, uSize: { value: new THREE.Vector2(1, 1) }, uFade: { value: 0 }, uScale: { value: 1 },
      uCoreCol: { value: vec3(spec.comet.head) }, uTailCol: { value: vec3(spec.comet.tail) }, uDustCol: { value: vec3(spec.comet.dustTail) } }), 'comet', -6.5); comet.visible = false;
    g = new THREE.BufferGeometry(); attr(g, 'position', d.disc.position, 3); attr(g, 'aUv', d.disc.uv, 2); attr(g, 'aLayer', d.disc.layer, 1);
    disc = add(THREE.Mesh, g, material(S.discVertex, S.discFragment, { ...shared, uProfile: { value: profileTexture }, uNoise: { value: noise }, uWeave: { value: weave.texture }, uLight: { value: new THREE.Vector3(...spec.lights.key.from) },
      uCentre: { value: new THREE.Vector3(0, D.height, 0) }, uAlpha: { value: D.alpha }, uShadow: { value: spec.shadowRadius }, uPhase: { value: 0 } }), 'ring-disc', -6); ringScene.add(disc);
    add(THREE.Mesh, new THREE.PlaneGeometry(2, 2), material(S.layVertex, S.layFragment, { uRing: { value: ring.texture } }, { premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), 'ring', -6);
    for (const r of d.rings) { g = new THREE.BufferGeometry(); attr(g, 'position', r.position, 3); attr(g, 'aTangent', r.tangent, 3); attr(g, 'aData', r.data, 4);
      rings.push(add(THREE.Mesh, g, material(S.ringVertex, S.ringFragment, { ...shared }), r.name, -5)); }
    for (const [name, set, keep] of [['grains', d.grains, 1], ['motes', d.motes, 1], ['dust', d.dust, 0]]) { g = new THREE.BufferGeometry(); attr(g, 'position', set.position, 3); attr(g, 'aData', set.data, 3);
      add(THREE.Points, g, material(S.dustVertex, S.dustFragment, { ...shared, uKeep: { value: keep }, uMove: { value: keep }, uWave: { value: name === 'grains' ? 1 : 0 }, uColor: { value: vec3(spec.color.ivory) }, uDim: { value: vec3(spec.color.gold) } }), name, -4); }
  }
  const L = spec.lights, lights = new THREE.Group(); lights.name = 'environment-lights'; // for your objects and portrait; the environment is unlit
  for (const k of ['key', 'rim']) { const l = new THREE.DirectionalLight(L[k].color, L[k].intensity); l.position.set(...L[k].from); lights.add(l); }
  lights.add(new THREE.HemisphereLight(L.fill.sky, L.fill.ground, L.fill.intensity));
  const fog = new THREE.Fog(spec.fog.color, 12, 31);
  return {
    group, lights, fog,
    /** the three faint secondary arcs */
    get arcs() { return rings; },
    get disc() { return disc; },
    /** the ring's plane: y = height + roll x - tilt z */
    get plane() { const { height, tilt, roll } = discFor(spec, built, lod); return { height, tilt, roll }; },
    /** Call each frame before drawing the scene, once the camera is in place. */
    before(camera) {
      renderer.getDrawingBufferSize(buffer).multiplyScalar(finer).ceil(); if (ring.width !== buffer.x || ring.height !== buffer.y) ring.setSize(buffer.x, buffer.y);
      const alpha = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setRenderTarget(ring); renderer.render(ringScene, camera); renderer.setRenderTarget(null); renderer.setClearAlpha(alpha);
      camera.updateMatrixWorld(); vessel.paint(renderer, camera);
    },
    /** 0..1 turns the ring system's density pattern about the centre. Motion stays the caller's. */
    setPhase(phase) { if (disc) disc.material.uniforms.uPhase.value = phase; },
    /** false once your sculpture writes its own depth */
    setOccluder(on) { occluderOn = on; if (occluder) occluder.visible = on; },
    /** Call on load and resize. height is the drawing-buffer height in CSS px times pixel ratio. */
    frame(camera, width, height, pixelRatio = 1) {
      const v = frameCamera(spec, width, height); view = v; build(v.layout);
      camera.fov = v.fov; camera.aspect = v.aspect; camera.near = spec.camera.near; camera.far = spec.camera.far;
      camera.position.set(...v.eye); camera.lookAt(...v.target); camera.updateProjectionMatrix();
      fog.near = v.fog.near; fog.far = v.fog.far; shared.uFogRange.value.set(v.fog.near, v.fog.far);
      shared.uScale.value = height * pixelRatio / (2 * Math.tan(v.fov * Math.PI / 360));
      shared.uClear.value.set(...v.clear); shared.uNear.value = v.distance * 0.7;
      return v;
    },
    /** sx, sy in -1..1: a short camera move around the home position. Call after frame(). */
    moveCamera(camera, sx, sy) { if (!view) return; const c = cameraAt(spec, view, sx, sy); camera.position.set(...c.eye); camera.lookAt(...c.target); },
    /** seconds since start: orbits the dust, twinkles the stars and runs the comets */
    setTime(seconds) { shared.uTime.value = seconds; if (ship) { const o = orbitAt(spec, built, seconds); ship.material.uniforms.uShift.value.set(...o.shift); vessel.object.position.set(...o.vessel); vessel.setTime(seconds); if (!called) callVessel(); moon.material.uniforms.uMoon.value.set(...o.moon); } this.showComet(cometsOn && view ? cometAt(spec, view.layout, seconds) : null); },
    /** shows or hides the distant vessel and the Moon */
    setShip(on) { shipOn = on; showShip(); },
    /** the vessel's state and size, for tests */
    get vessel() { return vessel.stats(); },
    /** turns the scheduled comets off or on */
    setComets(on) { cometsOn = on; if (!on) this.showComet(null); },
    /** draws one comet state from cometAt(), or hides it with null */
    showComet(c) { if (!comet) return; comet.visible = !!c; if (!c) return; const u = comet.material.uniforms; u.uHead.value.set(...c.head); u.uDir.value.set(...c.dir); u.uSize.value.set(...c.size); u.uFade.value = c.fade; u.uScale.value = c.scale; },
    /** optional ready-made idle drift (dust and camera). With reducedMotion it holds the home frame. */
    drift(camera, seconds, reducedMotion = false) { const d = driftAt(spec, seconds, reducedMotion); this.setPhase(d.phase); this.setTime(d.time); this.moveCamera(camera, d.sx, d.sy); },
    dispose() { for (const o of owned) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } owned.length = rings.length = 0; built = null; vessel.dispose(); glow.geometry.dispose(); glow.material.dispose(); profileTexture?.dispose(); profileTexture = null; sky?.dispose(); sky = null; noise.dispose(); weave.dispose(); ring.dispose(); }
  };
}
// Smooth value noise in three grains that each repeat exactly round the ring: 832 cells (red), 64 (green) and 26 (blue).
function noiseTexture(THREE) {
  const W = 256, H = 832, a = new Uint8Array(W * H * 4); let s = 90210; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 * 256;
  const cells = [832, 64, 26].map(n => Uint8Array.from({ length: W * n }, rnd));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; [832, 64, 26].forEach((n, c) => { a[i + c] = cells[c][y % n * W + x]; }); a[i + 3] = 255; }
  const t = new THREE.DataTexture(a, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
