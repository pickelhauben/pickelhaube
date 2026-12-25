// Three.js adapter. Pass in your own THREE; nothing is imported from it here. NOT yet run against real Three.js.
import { buildGeometry, discFor } from './geometry.js';
import { frameCamera, cameraAt, driftAt, cometAt, orbitAt } from './layout.js';
import { shipUniforms, moonUniforms } from './ship.js';
import * as S from './shaders.js';
export function createPerspectivesEnvironment(THREE, spec, { lod = 'full' } = {}) {
  const group = new THREE.Group(); group.name = 'perspectives-environment';
  // colours are written to the screen as given (sRGB), so they are passed unconverted
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), vec3 = h => new THREE.Vector3(...rgb(h));
  const shared = { uFog: { value: vec3(spec.color.fog) }, uFogRange: { value: new THREE.Vector2(10, 30) }, uClear: { value: new THREE.Vector4(0, 0, 0.3, 0.55) },
    uColor: { value: vec3(spec.color.gold) }, uDim: { value: vec3(spec.color.goldDim) }, uScale: { value: 1000 }, uKeep: { value: 0 }, uNear: { value: 13 }, uTime: { value: 0 }, uPlane: { value: new THREE.Vector2(0, 0) }, uOrbit: { value: new THREE.Vector4(spec.orbit.radPerSecond, spec.orbit.referenceRadius, spec.orbit.falloff, spec.orbit.wavePerSecond) }, uHorizon: { value: vec3(spec.color.horizon) }, uBack: { value: new THREE.Vector3(...spec.backlight.toward) }, uScatter: { value: new THREE.Vector2(spec.backlight.gain, spec.backlight.power) }, uGrain: { value: lod === 'lite' ? spec.lod.lite.grain : 1 } };
  let view = null, nebulaStrength = spec.nebula.strength, comet = null, cometsOn = true, ship = null, moon = null, shipOn = true; const N = spec.nebula;
  let profileTexture = null, occluder = null, disc = null, occluderOn = true;
  const material = (vertexShader, fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra });
  const attr = (g, name, array, size) => g.setAttribute(name, new THREE.BufferAttribute(array, size));
  const rings = [], owned = []; let built = null;
  const add = (Type, geometry, mat, name, order) => { const o = new Type(geometry, mat); o.name = name; o.renderOrder = order; o.frustumCulled = false; group.add(o); owned.push(o); return o; };
  // the vessel and the Moon write depth, so the stars behind them are hidden
  function addShip(s) {
    const u = { uTime: shared.uTime, uStone: { value: vec3(spec.ship.stone) }, uWindow: { value: vec3(spec.ship.window) }, uHaze: { value: vec3(spec.ship.haze) } }, v = { uLit: { value: vec3(spec.ship.moon.lit) }, uDark: { value: vec3(spec.ship.moon.dark) } };
    const set = (to, from) => { for (const [k, x] of Object.entries(from)) to[k] = { value: Array.isArray(x) ? new THREE.Vector3(...x) : x }; }; set(u, shipUniforms(spec, s)); u.uShift = { value: new THREE.Vector3(0, 0, 0) }; set(v, moonUniforms(spec, s));
    let g = new THREE.BufferGeometry(); attr(g, 'position', s.position, 3); attr(g, 'aNormal', s.normal, 3); attr(g, 'aGlow', s.glow, 1); attr(g, 'aMove', s.move, 1); attr(g, 'aLocal', s.local, 3);
    ship = add(THREE.Mesh, g, material(S.shipVertex, S.shipFragment, u, { transparent: false, depthWrite: true }), 'ship', -9);
    g = new THREE.BufferGeometry(); attr(g, 'position', new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3);
    moon = add(THREE.Mesh, g, material(S.moonVertex, S.moonFragment, v, { depthWrite: true }), 'ship-moon', -6.7); ship.visible = moon.visible = shipOn;
  }
  function build(layout) {
    if (built === layout) return; built = layout;
    for (const o of owned) { group.remove(o); o.geometry.dispose(); o.material.dispose(); }
    owned.length = rings.length = 0;
    const d = buildGeometry(spec, layout, lod);
    let g = new THREE.BufferGeometry(); attr(g, 'position', d.backdrop.position, 3); attr(g, 'color', d.backdrop.color, 4);
    add(THREE.Mesh, g, material(S.backVertex, S.backFragment, { uBand: { value: new THREE.Vector4(...N[layout].centre, N[layout].angle, N[layout].width) }, uNebula: { value: new THREE.Vector2(nebulaStrength, N[layout].scale) },
      uOctaves: { value: lod === 'lite' ? N.liteOctaves : N.octaves }, uNebGreen: { value: vec3(N.green) }, uNebTeal: { value: vec3(N.teal) }, uNebGold: { value: vec3(N.gold) } }, { transparent: false }), 'backdrop', -10);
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
    disc = add(THREE.Mesh, g, material(S.discVertex, S.discFragment, { ...shared, uProfile: { value: profileTexture }, uLight: { value: new THREE.Vector3(...spec.lights.key.from) },
      uCentre: { value: new THREE.Vector3(0, D.height, 0) }, uAlpha: { value: D.alpha }, uShadow: { value: spec.shadowRadius }, uPhase: { value: 0 } }), 'ring-disc', -6);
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
    /** 0 hides the nebula, 1 is the designed strength */
    setNebula(strength) { nebulaStrength = strength; const b = owned.find(o => o.name === 'backdrop'); if (b) b.material.uniforms.uNebula.value.x = strength; },
    /** seconds since start: orbits the dust, twinkles the stars and runs the comets */
    setTime(seconds) { shared.uTime.value = seconds; if (ship) { const o = orbitAt(spec, built, seconds); ship.material.uniforms.uShift.value.set(...o.shift); moon.material.uniforms.uMoon.value.set(...o.moon); } this.showComet(cometsOn && view ? cometAt(spec, view.layout, seconds) : null); },
    /** shows or hides the distant vessel and the Moon */
    setShip(on) { shipOn = on; if (ship) ship.visible = moon.visible = on; },
    /** turns the scheduled comets off or on */
    setComets(on) { cometsOn = on; if (!on) this.showComet(null); },
    /** draws one comet state from cometAt(), or hides it with null */
    showComet(c) { if (!comet) return; comet.visible = !!c; if (!c) return; const u = comet.material.uniforms; u.uHead.value.set(...c.head); u.uDir.value.set(...c.dir); u.uSize.value.set(...c.size); u.uFade.value = c.fade; u.uScale.value = c.scale; },
    /** optional ready-made idle drift (dust and camera). With reducedMotion it holds the home frame. */
    drift(camera, seconds, reducedMotion = false) { const d = driftAt(spec, seconds, reducedMotion); this.setPhase(d.phase); this.setTime(d.time); this.moveCamera(camera, d.sx, d.sy); },
    dispose() { for (const o of owned) { group.remove(o); o.geometry.dispose(); o.material.dispose(); } owned.length = rings.length = 0; built = null; profileTexture?.dispose(); profileTexture = null; }
  };
}
