// The Earth behind the ship: a real sphere, so far away that it stays put however you move. It turns, its clouds drift, and the day passes over it. Pictures: NASA (licenses/PillarVessel-credits.txt).
// It is drawn first and the ship over it. It gives the finished screen colours, as the sky does, so it neither lights the ship nor is dimmed by its haze.
import * as THREE from 'three';
const TURN = 260, CLOUDS = 1500, DRIFT = 210, FAR = 5000, rad = d => d * Math.PI / 180; // seconds for one turn, for the clouds to run once ahead, for one slow sway across the sky
const vert = 'varying vec2 vUv; varying vec3 vP, vN; uniform vec3 uEye; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz - uEye; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
export function createEarth(scene, { small = false } = {}) {
  const U = { uDay: { value: null }, uAir: { value: null }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uEye: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uR: { value: 1 }, uCloud: { value: 0 }, uIn: { value: 0 } };
  const ball = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vert, depthTest: false, depthWrite: false, fog: false, fragmentShader: `varying vec2 vUv; varying vec3 vP, vN; uniform sampler2D uDay, uAir; uniform vec3 uSun; uniform float uCloud, uIn;
    void main(){ vec3 n = normalize(vN), v = -normalize(vP); float s = dot(n, uSun), nv = max(dot(n, v), 0.0), lit = smoothstep(-.10, .42, s), day = smoothstep(-.16, .10, s);
      vec3 land = texture2D(uDay, vUv).rgb, air = texture2D(uAir, vUv).rgb; float cloud = smoothstep(.10, .85, texture2D(uAir, vUv + vec2(-uCloud, 0.0)).r), sea = smoothstep(.2, .7, air.b);
      float shade = smoothstep(.10, .85, texture2D(uAir, vUv + vec2(-uCloud - .0022, .001)).r);
      vec3 c = land * 1.12 * (1.0 - .45 * shade); c += vec3(1.0, .84, .62) * sea * pow(max(dot(reflect(-uSun, n), v), 0.0), 22.0) * .42 * (1.0 - cloud);
      c = mix(c, vec3(.93, .92, .90), cloud * .88) * lit; float dusk = smoothstep(-.12, .06, s) * (1.0 - smoothstep(.06, .34, s)); c = c * mix(vec3(1.0), vec3(1.25, .78, .50), dusk) + vec3(.16, .07, .02) * dusk * (.35 + cloud);
      float light = smoothstep(.03, .55, texture2D(uAir, vUv).g); c += vec3(1.0, .70, .34) * light * (1.0 - smoothstep(-.14, .04, s)) * (1.0 - .7 * cloud) * 1.15; c += vec3(.012, .016, .026) * (1.0 + 1.6 * cloud) * (1.0 - lit);
      float rim = pow(1.0 - nv, 2.6); c = mix(c, vec3(.36, .58, .86) * day, rim * .72); gl_FragColor = vec4(min(c, vec3(1.0)) * uIn, 1.0); }` });
  // the air beyond the edge: how near each line of sight passes to the planet decides how much of it shines
  const halo = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vert, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false, fragmentShader: `varying vec2 vUv; varying vec3 vP, vN; uniform vec3 uSun, uMid; uniform float uR, uIn;
    void main(){ vec3 d = normalize(vP), near = d * dot(uMid, d) - uMid; float b = length(near) / uR; if (b < .985) discard; float s = dot(near / max(length(near), 1e-3), uSun), h = max(b - 1.0, 0.0);
      vec3 c = mix(vec3(.85, .42, .18), vec3(.34, .58, .95), smoothstep(-.1, .3, s)) * smoothstep(-.28, .35, s) * (.62 * exp(-h * 95.0) + .13 * exp(-h * 24.0)) * smoothstep(.12, .05, h); gl_FragColor = vec4(c * uIn, 1.0); }` });
  const geo = new THREE.SphereGeometry(1, small ? 96 : 160, small ? 64 : 100), body = new THREE.Mesh(geo, ball), air = new THREE.Mesh(geo, halo), all = [air, body]; air.renderOrder = -9; body.renderOrder = -8;
  for (const m of all) { m.frustumCulled = false; m.visible = false; m.name = 'earth'; scene.add(m); }
  const dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rad(-23)), spin = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  let at = { az: 0, el: 0, size: 16, from: 0 }, time = 0;
  const api = { body, ready: false, U, get time() { return time; }, set time(t) { time = t; },
    /** where it stands from this place. az: degrees right of the gates' straight line inward, el: degrees up, size: degrees from its middle to its edge, from: the side facing you, degrees of longitude, tall: what differs on an upright screen */
    place(p) { at = { ...at, ...p, ...(innerWidth < innerHeight ? p?.tall : null) }; },
    /** dt: seconds since the last picture, 0 while everything is held still */
    draw(eye, dt) { time += dt; if (!api.ready) return; U.uIn.value = dt ? Math.min(1, U.uIn.value + dt / 1.6) : 1; const az = rad(at.az + 3.5 * Math.sin(time / DRIFT * 2 * Math.PI)), el = rad(at.el + 1.2 * Math.sin(time / DRIFT * 2 * Math.PI + 1)); dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
      side.crossVectors(dir, Y).normalize(); up.crossVectors(side, dir); const R = FAR * Math.sin(rad(at.size)); U.uEye.value.copy(eye); U.uMid.value.copy(dir).multiplyScalar(FAR); U.uR.value = R; U.uSun.value.copy(side).multiplyScalar(.74).addScaledVector(up, .34).addScaledVector(dir, -.42).normalize();
      spin.setFromAxisAngle(Y, time / TURN * 2 * Math.PI - rad(at.from) - az - Math.PI / 2 ); for (const m of all) { m.position.copy(eye).add(U.uMid.value); m.scale.setScalar(m === air ? R * 1.13 : R); m.quaternion.copy(tilt).multiply(spin); } U.uCloud.value = (time / CLOUDS) % 1; } };
  const L = new THREE.TextureLoader(), get = f => L.loadAsync(new URL('img/' + f, import.meta.url).href);
  api.load = Promise.all([get(small ? 'earth-2k.webp' : 'earth-4k.webp'), get('earth-air.webp')]).then(T => { for (const t of T) { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; } [U.uDay.value, U.uAir.value] = T; api.ready = true; for (const m of all) m.visible = true; }).catch(e => console.warn('The Earth did not load', e));
  return api; }
