// The Earth close behind the ship, with the sun and the moon. All three are so far away that they stay put however you move; only time moves them.
// The sun goes round once in DAY seconds: it comes up over the edge of the Earth, daylight spreads, evening falls, and the cities light up. The moon is lit by the same sun, so it waxes and wanes.
// Pictures: NASA (licenses/PillarVessel-credits.txt). Earth and moon are drawn first and the ship over them, in finished screen colours, as the sky is. The sun is drawn with the lights, so it glows round the masts.
import * as THREE from 'three';
const TURN = 720, DAY = 240, CLOUDS = 3000, DRIFT = 210, FAR = 4000, rad = d => d * Math.PI / 180; // seconds: one turn, one day, the clouds once ahead, one slow sway
const vert = 'varying vec2 vUv; varying vec3 vP, vN, vO; uniform vec3 uEye; void main(){ vUv = uv; vO = position; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz - uEye; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
const noise = `float h3(vec3 p){ p = fract(p * .3183099 + vec3(.71, .113, .419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
export function createEarth(S, glow, { small = false } = {}) { const scene = S.scene;
  const U = { uDay: { value: null }, uAir: { value: null }, uMoon: { value: null }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uEye: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uR: { value: 1 }, uCloud: { value: 0 }, uIn: { value: 0 } };
  const flat = { depthTest: false, depthWrite: false, fog: false }, mat = (fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: vert, ...flat, ...more, fragmentShader: 'varying vec2 vUv; varying vec3 vP, vN, vO; uniform sampler2D uDay, uAir, uMoon; uniform vec3 uSun, uMid; uniform float uCloud, uIn, uR;' + fragmentShader });
  const ball = mat(`${noise}
    float clouds(vec2 uv, float fine){ float c = texture2D(uAir, uv).r; return smoothstep(.16, .86, c + (fine - .5) * 1.15 * smoothstep(.02, .28, c) * (1.0 - .55 * c)); }
    void main(){ vec3 n = normalize(vN), v = -normalize(vP), o = normalize(vO); float s = dot(n, uSun), nv = max(dot(n, v), 0.0), lit = smoothstep(-.06, .40, s), day = smoothstep(-.16, .10, s);
      vec3 q = o + vec3(0.0, 0.0, uCloud * 6.2831853); float a = n3(q * 34.0), b = n3(q * 83.0), e = n3(q * 190.0), g = n3(q * 430.0), fine = a * .36 + b * .28 + e * .21 + g * .15; vec2 at = vUv + vec2(-uCloud, 0.0) + (vec2(a, b) - .5) * .009;
      vec3 land = texture2D(uDay, vUv).rgb, air = texture2D(uAir, vUv, -.7).rgb; float cloud = clouds(at, fine), shade = clouds(at + vec2(-.0022, .001), fine), sea = smoothstep(.2, .7, air.b), grain = n3(o * 420.0);
      vec3 c = land * (1.12 + (grain - .5) * .22 * (1.0 - sea)) * (1.0 - .45 * shade); c += vec3(1.0, .84, .62) * sea * pow(max(dot(reflect(-uSun, n), v), 0.0), 26.0) * .5 * (1.0 - cloud);
      c = mix(c, vec3(.93, .92, .90) * (.86 + .22 * fine), cloud * .9) * lit; float dusk = smoothstep(-.10, .04, s) * (1.0 - smoothstep(.04, .30, s)); c = c * mix(vec3(1.0), vec3(1.25, .78, .50), dusk) + vec3(.13, .055, .018) * dusk * (.3 + cloud);
      float town = air.g * air.g, night = 1.0 - smoothstep(-.13, .03, s), spark = .45 + 1.5 * smoothstep(.35, .8, n3(o * 900.0)); vec3 glowing = mix(vec3(1.0, .62, .28), vec3(1.0, .88, .68), smoothstep(.08, .6, town)) * (town * 1.55 * spark + smoothstep(.10, .5, air.g) * .13);
      c += glowing * night * (1.0 - .72 * cloud) + (land * vec3(.075, .095, .15) + vec3(.004, .006, .012) + vec3(.020, .024, .034) * cloud) * (1.0 - lit);
      float rim = pow(1.0 - nv, 3.2); c = mix(c, vec3(.36, .58, .88) * day, rim * .62 * day); gl_FragColor = vec4(min(c, vec3(1.0)) * uIn, 1.0); }`);
  // the air beyond the edge: how near each line of sight passes to the planet decides how much of it shines; towards a low sun it burns
  const halo = mat(`void main(){ vec3 d = normalize(vP), near = d * dot(uMid, d) - uMid; float b = length(near) / uR; if (b < .985) discard; float s = dot(near / max(length(near), 1e-3), uSun), h = max(b - 1.0, 0.0), to = max(dot(d, uSun), 0.0);
      float burn = pow(to, 60.0) * 1.5 + pow(to, 9.0) * .45; vec3 c = mix(vec3(.95, .42, .15), vec3(.30, .56, .98), clamp(smoothstep(-.12, .25, s) + h * 34.0 - .25, 0.0, 1.0)) * smoothstep(-.34, .30, s) * (1.0 + burn * 2.0) * (.60 * exp(-h * 150.0) + .14 * exp(-h * 42.0)) * (1.0 - smoothstep(.05, .10, h)); gl_FragColor = vec4(c * uIn, 1.0); }`, { side: THREE.BackSide, blending: THREE.AdditiveBlending });
  const stone = mat(`void main(){ vec3 n = normalize(vN); float s = dot(n, uSun); vec3 c = pow(texture2D(uMoon, vUv).rgb, vec3(1.25)) * vec3(1.42, 1.36, 1.26); gl_FragColor = vec4(min(c * (smoothstep(-.02, .55, s) + .022), vec3(1.0)) * uIn, 1.0); }`);
  // the sun: a small disc and its glare, reddened and then hidden by the edge of the Earth
  const fire = mat(`void main(){ vec3 d = normalize(vP), near = d * dot(uMid, d) - uMid; float b = dot(uMid, d) > 0.0 ? length(near) / uR : 9.0, r = acos(clamp(dot(d, uSun), -1.0, 1.0)) * 57.29578, thick = exp(-max(b - 1.0, 0.0) * 55.0), over = smoothstep(.999, 1.004, b);
      vec3 cu = uSun * dot(uMid, uSun) - uMid; float up = dot(uMid, uSun) > 0.0 ? smoothstep(.985, 1.02, length(cu) / uR) : 1.0;
      vec3 c = mix(vec3(1.0, .84, .60), vec3(1.0, .50, .18), thick) * (26.0 * (1.0 - smoothstep(.84, 1.0, r)) * over + up * (.85 * exp(-r * .85) + .11 * exp(-r * .24)) * mix(.35, 1.0, over)) * (1.0 - smoothstep(12.0, 23.0, r)); gl_FragColor = vec4(c * uIn, 0.0); }`, { depthTest: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const geo = new THREE.SphereGeometry(1, small ? 128 : 224, small ? 80 : 140), mesh = (g, m, order, to) => { const x = new THREE.Mesh(g, m); x.renderOrder = order; x.frustumCulled = false; x.visible = false; x.name = 'earth'; to.add(x); return x; };
  const moon = mesh(new THREE.SphereGeometry(1, 48, 32), stone, -9.6, scene), air = mesh(geo, halo, -9, scene), body = mesh(geo, ball, -8, scene), sun = mesh(new THREE.PlaneGeometry(2, 2), fire, -5, glow), all = [moon, air, body, sun], keys = []; scene.traverse(o => o.isDirectionalLight && keys.push([o, o.intensity]));
  const dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), md = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), B = new THREE.Matrix4(), turn = new THREE.Quaternion();
  const aim = (v, az, el) => v.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  let at = { az: 0, el: 0, size: 36, lat: 24, lean: -18, from: 14, rise: 0, moon: [0, 40, 2] }, time = 0;
  const api = { body, ready: false, U, get time() { return time; }, set time(t) { time = t; },
    /** how it stands from this place. az: degrees right of the gates' straight line inward, el: degrees up, size: degrees from its middle to its edge, lat and from: the place on Earth that faces you, lean: its axis, rise: which edge the sun comes over (degrees right of the top), moon: [az, el, size], tall: what differs on an upright screen */
    place(p) { at = { ...at, ...p, ...(innerWidth < innerHeight ? p?.tall : null) }; },
    /** on to the next full daylight, for the ride: its strip of sky is narrow */
    noon() { time = Math.ceil((time - 105) / DAY) * DAY + 105; },
    /** dt: seconds since the last picture, 0 while everything is held still */
    draw(eye, dt) { time += dt; if (!api.ready) return; U.uIn.value = dt ? Math.min(1, U.uIn.value + dt / 1.6) : 1; const sway = Math.sin(time / DRIFT * 2 * Math.PI); aim(dir, rad(at.az + 1.2 * sway), rad(at.el + .8 * sway));
      side.crossVectors(dir, Y).normalize(); up.crossVectors(side, dir); const R = FAR * Math.sin(rad(at.size)); U.uEye.value.copy(eye); U.uMid.value.copy(dir).multiplyScalar(FAR); U.uR.value = R;
      // the sun lingers near the edge and hurries round the back
      const x = time / DAY * 2 * Math.PI - .12, f = rad(at.size + 5.5) + x - .62 * Math.sin(x), r = rad(at.rise), su = U.uSun.value.copy(dir).multiplyScalar(Math.cos(f)).addScaledVector(up, Math.sin(f) * Math.cos(r)).addScaledVector(side, Math.sin(f) * Math.sin(r)).normalize();
      turn.setFromRotationMatrix(B.makeBasis(side, up, md.copy(dir).negate())).multiply(q.setFromAxisAngle(Z, rad(at.lean))).multiply(q.setFromAxisAngle(X, rad(at.lat))).multiply(q.setFromAxisAngle(Y, time / TURN * 2 * Math.PI - rad(at.from) - Math.PI / 2));
      for (const m of [air, body]) { m.position.copy(eye).add(U.uMid.value); m.scale.setScalar(m === air ? R * 1.10 : R); m.quaternion.copy(turn); }
      aim(md, rad(at.moon[0] - 2.5 * sway), rad(at.moon[1] + 1.5 * sway)); moon.position.copy(eye).addScaledVector(md, FAR); moon.scale.setScalar(FAR * Math.sin(rad(at.moon[2]))); moon.quaternion.setFromRotationMatrix(B.lookAt(eye, moon.position, Y)).multiply(q.setFromAxisAngle(Y, -Math.PI / 2));
      sun.position.copy(eye).addScaledVector(su, 8000); sun.scale.setScalar(8000 * Math.tan(rad(24))); sun.lookAt(eye); U.uCloud.value = time / CLOUDS % 1;
      const light = .74 + .26 * Math.min(1, Math.max(0, .5 - .8 * dir.dot(su))); for (const [k, v] of keys) k.intensity = v * light; } };
  const L = new THREE.TextureLoader(), s = small ? '-s' : '', get = f => L.loadAsync(new URL('img/' + f + '.webp', import.meta.url).href);
  api.load = Promise.all([get('earth-day' + s), get('earth-air' + s), get('moon')]).then(T => { for (const t of T) { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; S.gl.initTexture(t); } [U.uDay.value, U.uAir.value, U.uMoon.value] = T; api.ready = true; for (const m of all) m.visible = true; }).catch(e => console.warn('The Earth did not load', e));
  return api; }
