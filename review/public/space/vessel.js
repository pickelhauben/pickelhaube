// The Pillar Vessel: a still core, three turning pillar rings and a train of transport modules.
// vessel.bin, vessel-s.bin (phones) and vessel.json are made from the Blender source by export_web.py; vessel.json names the exact version.
// Pass in your own THREE. Nothing is fetched until load() is called.
const HERE = new URL('./', import.meta.url), WING = 1.1, HALF = 1031; // the older vessel was 1.1 wide each side in its own units; this one is 1031 m
const get = (name, as) => fetch(new URL(name, HERE)).then(r => { if (!r.ok) throw Error(name + ': ' + r.status); return r[as](); });
const files = new Map();
/** model file and timetable, fetched once for each size */
const fetchVessel = lite => { const n = lite ? 'vessel-s' : 'vessel'; if (!files.has(n)) files.set(n, Promise.all([get(n + '.bin', 'arrayBuffer'), get('vessel.json', 'json')]).then(([b, m]) => unpack(b, m, n)).catch(e => { files.delete(n); throw e; })); return files.get(n); };
/** 12 bytes a vertex: three 16-bit places, then part, material, bank or module, open sky, sun, slides */
function unpack(buffer, meta, name) {
  const { vertices: n, indices, index_bytes } = meta.files[name], place = new Int16Array(buffer, 0, n * 6), byte = new Uint8Array(buffer, 0, n * 12), position = new Int16Array(n * 3), kind = new Uint8Array(n * 4), shade = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { position[i * 3 + k] = place[i * 6 + k]; kind[i * 4 + k] = byte[i * 12 + 6 + k]; } kind[i * 4 + 3] = byte[i * 12 + 11]; shade[i * 2] = byte[i * 12 + 9]; shade[i * 2 + 1] = byte[i * 12 + 10]; }
  return { meta, position, kind, shade, index: new (index_bytes === 2 ? Uint16Array : Uint32Array)(buffer, n * 12, indices) };
}

// ---- the timetable, as in sequence.py and rings.py ----
/** minimum-jerk move from 0 at a to 1 at b */
const ease = (t, [a, b]) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * u * (10 - 15 * u + 6 * u * u); };
/** everything that moves, at t seconds: ring angles in radians, how open the slit is, module places (x, y, z, size) */
export function vesselAt(meta, t) {
  t = ((t % meta.loop) + meta.loop) % meta.loop;
  const away = 1 - ease(t, meta.align) + ease(t, meta.close), rings = Object.values(meta.rings).map(r => r.away_deg * away * Math.PI / 180), seam = meta.seam_closed + (1 - meta.seam_closed) * (ease(t, meta.open) - ease(t, meta.shut));
  const { modules, step, samples, path } = meta.train, at = Math.min(t / step, samples - 1.001), i = Math.floor(at), f = at - i, train = [];
  for (let m = 0; m < modules; m++) { const a = (m * samples + i) * 4, b = a + 4, seen = path[a + 3] && path[b + 3], p = [0, 1, 2].map(k => path[a + k] + (path[b + k] - path[a + k]) * f);
    // there is no city out here: a module grows out of the dark far below, and goes back into it
    train.push(...p, seen ? Math.min(1, Math.max(0, (p[1] + 1450) / 350)) : 0); }
  return { t, rings, seam, train };
}

const vertex = `in vec4 aKind; in vec2 aShade; uniform float uClock, uSettle; uniform vec3 uTurn; uniform vec4 uTrain[12]; out vec3 vM, vL; out vec2 vShade; flat out ivec2 vKind;
float ease(float a, float b){ float u = clamp((uClock - a) / (b - a), 0.0, 1.0); return u * u * u * (10.0 - 15.0 * u + 6.0 * u * u); }
void main(){ int part = int(aKind.x + 0.5); vec3 p = position; vL = p;
  if (part == 4) { vec4 m = uTrain[int(aKind.z + 0.5)]; p = p * m.w + m.xyz; }
  else if (part > 0) { // the banks sink one after another from the gate to the back, then the ring turns as a whole
    float lag = 1.1 * (1.0 - cos(aKind.z / 255.0 * 6.2831853)) + 0.4 * float(part - 1); p.y -= uSettle * aKind.w * (ease(26.0 + lag, 33.0 + lag) - ease(86.0 + lag, 93.0 + lag));
    float a = uTurn[part - 1], c = cos(a), s = sin(a); p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x); }
  vM = p; vShade = aShade; vKind = ivec2(part, int(aKind.y + 0.5)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const fragment = `uniform vec3 uStone, uBronze, uWindow, uHaze, uLight; uniform float uHazeAmount, uSeam, uShow; in vec3 vM, vL; in vec2 vShade; flat in ivec2 vKind; out vec4 outColor;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){ if (hash(gl_FragCoord.xy) >= uShow) discard;
  vec3 n = normalize(cross(dFdx(vM), dFdy(vM))); float key = max(0.0, dot(n, uLight)) * vShade.y;
  // courses of stone every 40 m, seen only when they are wider than a pixel
  float w = vL.y / 40.0, f = fwidth(w), cut = smoothstep(0.10 + f, 0.10 - f * 0.5, abs(fract(w) - 0.5)) * min(1.0, 0.25 / max(f, 0.001));
  vec3 c = (vKind.y == 1 ? uBronze : uStone) * (0.86 + 0.28 * hash(floor(vL.xz / 40.0))) * (1.0 - 0.45 * cut) * (0.10 + 0.30 * vShade.x + 0.95 * key);
  // light from the slit on the faces turned toward it
  vec3 d = vec3(0.0, clamp(vM.y, -900.0, -40.0), 40.0) - vM; float far = length(d); c += uWindow * uSeam * 1.5 * exp(-far / 170.0) * max(0.0, dot(n, d / max(far, 1.0)));
  if (vKind.y == 2) c = uWindow * (vKind.x == 4 ? 1.1 : 0.2 + 1.3 * uSeam);
  c = mix(c, uHaze, uHazeAmount); outColor = vec4(c, 1.0); }`;

/** o: colours stone, bronze, window, haze as Vector3, hazeAmount, light, lite, order, still (show it at once).
 *  Returns { object, state, size(scale), load(), setTime(seconds), stats(), dispose() }. At 0 seconds the vessel stands as in the approved still: gates in line, train rising. */
export function createVessel(THREE, o) {
  // Far away its rings are thinner than a pixel and would break up. painter() draws it into a small picture of its own first, four times finer, and lays that over the sky.
  const u = { uClock: { value: 0 }, uSettle: { value: 0 }, uTurn: { value: new THREE.Vector3() }, uTrain: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uSeam: { value: 1 }, uShow: { value: 0 },
    uStone: { value: o.stone }, uBronze: { value: o.bronze }, uWindow: { value: o.window }, uHaze: { value: o.haze }, uHazeAmount: { value: o.hazeAmount }, uLight: { value: new THREE.Vector3(...o.light).normalize() } };
  const object = new THREE.Group(), geometry = new THREE.BufferGeometry(), material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertex, fragmentShader: fragment, uniforms: u, side: THREE.DoubleSide }), mesh = new THREE.Mesh(geometry, material);
  object.name = 'pillar-vessel'; mesh.name = 'pillar-vessel.mesh'; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = o.order ?? 0; object.add(mesh);
  let studio = null, target = null, sheet = null, lens = null; const middle = new THREE.Vector3(), buffer = new THREE.Vector2(), REACH = 1500; // metres from a point 430 m under the wings to the farthest tip or module
  let meta = null, state = 'waiting', gone = false, seconds = 0, since = 0;
  return {
    object, get state() { return state; },
    /** scale as the older vessel had it, so both are equally wide */
    size(scale) { object.scale.setScalar(scale * WING / HALF); },
    /** fetches and shows it; resolves true once it is there */
    async load() {
      if (state !== 'waiting') return state === 'ready'; state = 'loading';
      try { const d = await fetchVessel(o.lite); if (gone) return false; meta = d.meta; u.uSettle.value = meta.settle;
        const metres = new Float32Array(d.position.length); for (let i = 0; i < metres.length; i++) metres[i] = d.position[i] / meta.scale;
        geometry.setAttribute('position', new THREE.BufferAttribute(metres, 3)); geometry.setAttribute('aKind', new THREE.BufferAttribute(d.kind, 4)); geometry.setAttribute('aShade', new THREE.BufferAttribute(d.shade, 2, true)); geometry.setIndex(new THREE.BufferAttribute(d.index, 1));
        state = 'ready'; since = seconds; mesh.visible = true; this.setTime(seconds, o.still); return true;
      } catch (e) { state = 'failed'; console.warn('Vessel not available, keeping the older one.', e); return false; }
    },
    /** whole: show it at once instead of letting it appear over 1.6 seconds */
    setTime(t, whole = false) { seconds = t; if (!meta) return; const v = vesselAt(meta, meta.still + t); u.uClock.value = v.t; u.uTurn.value.set(...v.rings); u.uSeam.value = v.seam; v.train.forEach((x, i) => u.uTrain.value[i >> 2].setComponent(i & 3, x)); u.uShow.value = whole ? 1.01 : Math.max(u.uShow.value, Math.min(1.01, (t - since) / 1.6)); },
    stats() { return { state, triangles: geometry.index ? geometry.index.count / 3 : 0, source: meta?.source.version, bytes: geometry.index ? geometry.index.array.byteLength + Object.values(geometry.attributes).reduce((s, a) => s + a.array.byteLength, 0) : 0, show: u.uShow.value, clock: u.uClock.value }; },
    /** Gives back the sheet to add to your scene in place of `object`. Then call paint() before each picture. */
    painter() {
      studio = new THREE.Scene(); studio.add(object); target = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: false }); lens = new THREE.PerspectiveCamera();
      sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uMap: { value: target.texture }, uBox: { value: new THREE.Vector4() }, uDeep: { value: 0 } }, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: 'uniform vec4 uBox; uniform float uDeep; out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(uBox.xy + position.xy * uBox.zw, uDeep, 1.0); }', fragmentShader: 'uniform sampler2D uMap; in vec2 vUv; out vec4 outColor; void main(){ outColor = texture(uMap, vUv); if (outColor.a < 0.02) discard; }' }));
      sheet.name = 'pillar-vessel.sheet'; sheet.frustumCulled = false; sheet.visible = false; sheet.renderOrder = o.order ?? 0; return sheet;
    },
    /** anchor: an object of your scene that carries the vessel, if there is one. The camera may have a view offset. */
    paint(renderer, camera, anchor) {
      if (!sheet) return; sheet.visible = false; if (!meta || !object.visible) return;
      if (anchor) { anchor.updateWorldMatrix(true, false); studio.matrixAutoUpdate = false; studio.matrix.copy(anchor.matrixWorld); studio.matrixWorldNeedsUpdate = true; } object.updateWorldMatrix(true, false);
      const r = REACH * object.matrixWorld.getMaxScaleOnAxis(), P = camera.projectionMatrix.elements; middle.set(0, -430, 0).applyMatrix4(object.matrixWorld).applyMatrix4(camera.matrixWorldInverse); if (middle.z > -r * 1.5) return; // behind the viewer
      const k = r / Math.sqrt(middle.z * middle.z - r * r), wide = k * P[0], up = k * P[5]; middle.applyMatrix4(camera.projectionMatrix);
      if (Math.abs(middle.x) > 1 + wide || Math.abs(middle.y) > 1 + up) return;
      const size = Math.min(o.lite ? 384 : 768, Math.ceil(up * renderer.getDrawingBufferSize(buffer).y / 32) * 64); if (target.width !== size) target.setSize(size, size);
      // the same view, cut down to the square round the vessel
      lens.matrixAutoUpdate = false; lens.matrix.copy(camera.matrixWorld); lens.matrixWorld.copy(camera.matrixWorld); lens.matrixWorldInverse.copy(camera.matrixWorldInverse); lens.projectionMatrix.makeScale(1 / wide, 1 / up, 1).setPosition(-middle.x / wide, -middle.y / up, 0).multiply(camera.projectionMatrix);
      sheet.material.uniforms.uBox.value.set(middle.x, middle.y, wide, up); sheet.material.uniforms.uDeep.value = middle.z; sheet.visible = true;
      const alpha = renderer.getClearAlpha(), before = renderer.getRenderTarget(); renderer.setClearAlpha(0); renderer.setRenderTarget(target); renderer.render(studio, lens); renderer.setRenderTarget(before); renderer.setClearAlpha(alpha);
    },
    dispose() { gone = true; geometry.dispose(); material.dispose(); target?.dispose(); sheet?.geometry.dispose(); sheet?.material.dispose(); }
  };
}
