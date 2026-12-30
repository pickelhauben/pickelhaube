// The wet glass of the ship: clear panes with a few irregular drops and slow streaks on the outside. One light shader, no second drawing of the scene.
// Metres. The geometry needs normals, one per flat pane (faces must not share corners). Works on plain and on instanced meshes.
import * as THREE from 'three';
import { HEART } from './beat.js';
/** mirror = the least it reflects, for dark coated glass; sky = the light it finds above; tint = how much the glass takes away, 0 to 1; rough = how soft its reflections are; wet = how many drops, 0 for dry glass */
export function pane(S, { tint = .07, rough = .12, wet = 1, mirror = 0, sky = [.10, .135, .185] } = {}) { const U = S.U, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uHeart: U.uHeart, uFringe: U.uFringe, uTime: U.uTime, uSeam: U.uSeam, uTint: { value: tint }, uRough: { value: rough }, uWet: { value: wet }, uMirror: { value: mirror }, uSky: { value: new THREE.Vector3(...sky) } },
    // a pane has its own flat map: x along the pane, y up it. Drops stay on the glass when the glass moves
    vertexShader: `varying vec3 vP; varying vec2 vQ; flat varying vec3 vN, vT, vB;
      void main(){ vec4 p = vec4(position, 1.0); vec3 n = normal; float seed = 0.0;
        #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = mat3(instanceMatrix) * n; seed = float(gl_InstanceID) * 7.0;
        #endif
        p = modelMatrix * p; vN = normalize(mat3(modelMatrix) * n); vec3 up = vec3(0.0, 1.0, 0.0) - normal * normal.y; up = length(up) < .05 ? vec3(0.0, 0.0, 1.0) : normalize(up); vec3 a = normalize(cross(up, normal)); vB = up; vT = a;
        vQ = vec2(dot(position, a) + seed, dot(position, up) + 31.0 * floor(dot(normal, vec3(5.3, 9.1, 3.7)) * 8.0 + .5)); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vP; varying vec2 vQ; flat varying vec3 vN, vT, vB; uniform vec3 uHeart, uFringe; uniform float uTime, uSeam, uTint, uRough, uWet, uMirror; uniform vec3 uSky;
      vec3 h3(vec2 p){ vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h3(vec2(i, 3.0)).x, h3(vec2(i + 1.0, 3.0)).x, f); }
      // what the ship looks like in a mirror: the warm engine one way, dim lamps of the city on the level, cool grey light from above, dark below
      vec3 room(vec3 d){ vec3 L = normalize(vec3(${HEART.map(v => v.toFixed(1)).join(', ')}) - vP); float a = max(dot(d, L), 0.0), lamps = n1(atan(d.x, d.z) * mix(26.0, 9.0, uRough)); lamps *= lamps;
        return mix(uFringe, uHeart, .35) * uSeam * (.55 * pow(a, 18.0) + .16 * pow(a, 3.0)) + mix(uFringe, vec3(1.0, .72, .46), .45) * .20 * lamps * exp(-pow((d.y - .06) * 3.4, 2.0)) + uSky * smoothstep(-.15, .9, d.y); }
      // dark coated glass is a mirror first: it shows the lit towers across the court, storey by storey, and the bright lines of the masts between them
      vec3 town(vec3 d){ vec3 q = vP + d * 170.0; float a = atan(q.x, q.z) * 520.0, px = length(vec2(fwidth(a), fwidth(q.y))), house = floor(a / 26.0); vec3 h = h3(vec2(house, 7.0)); float top = -40.0 + 330.0 * h.x, on = step(q.y, top) * step(.12, abs(fract(a / 26.0) - .5) * -1.0 + .5);
        vec2 c = vec2(a / 1.8, q.y / 4.4), i = floor(c), u = fract(c); float w = step(.62, h3(i).x) * step(.25, h3(floor(c / vec2(5.0, 2.0))).y) * smoothstep(.12, .2, u.x) * smoothstep(.88, .8, u.x) * smoothstep(.2, .28, u.y) * smoothstep(.85, .75, u.y); w = mix(w, .13, smoothstep(.6, 2.2, px));
        float line = smoothstep(1.5 + px, .5, abs(fract(a / 104.0) - .5) * 104.0) * step(q.y, 330.0); return on * (mix(uFringe, vec3(1.0, .62, .32), .5) * w * 1.25 + vec3(.030, .024, .020)) + vec3(1.0, .66, .38) * line * 1.1; }
      // one drop in each cell, some with a second drop run into it; xy = where on the drop, z = how much of it covers this point
      vec3 drops(vec2 p, float cell, float share, float px){ vec2 id = floor(p / cell); vec3 h = h3(id + 17.0), k = h3(id + 91.0); if (h.z > share) return vec3(0.0); float r = cell * (.07 + .15 * h.x * h.x); vec2 q = (fract(p / cell) - .5 - (k.xy - .5) * .46) * cell / r;
        q += .20 * vec2(sin(q.y * 2.1 + h.y * 6.3), sin(q.x * 1.8 + k.z * 6.3)); q.x += .22 * (k.x - .5) * q.y; q.y *= q.y > 0.0 ? .58 + .25 * h.y : 1.06; float d = length(q); vec2 o = (k.zy - .5) * 2.1; if (h.y > .55) d = min(d, length((q - o) / .62) + .02);
        float soft = clamp(px / r, .10, 1.0); return vec3(q, smoothstep(1.0 + soft * .5, 1.0 - soft, d) * smoothstep(.45, 1.5, r / px)); }
      // a drop that runs: it wanders down a wide lane, slowly, and leaves a broken thread behind
      vec3 streak(vec2 p, float px){ float lane = 1.9, i = floor(p.x / lane); vec3 h = h3(vec2(i, 5.0)); float len = 7.0 + 5.0 * h.y, s = p.y / len + uTime * (.004 + .008 * h.z) + h.x, y = fract(s) * len; vec3 k = h3(vec2(i, floor(s) + 40.0)); if (k.x > .55) return vec3(0.0);
        float x = (fract(p.x / lane) - .5) * lane - (k.y - .5) * 1.0 - .055 * sin(p.y * 2.3 + k.z * 9.0) - .025 * sin(p.y * 6.1 + k.y * 20.0), top = 1.5 + 1.6 * k.z, r = .034 + .012 * k.y, at = y - 1.0;
        if (at < -.2 || at > top) return vec3(0.0); float body = r * (at < 0.0 ? sqrt(max(0.0, 1.0 - at * at / (r * r * 1.4))) : max(exp(-at * 9.0), .36 * smoothstep(top, top * .6, at) * smoothstep(.34, .52, n1(p.y * 4.2 + k.x * 50.0)))); if (body < .002) return vec3(0.0);
        return vec3(x / body, clamp(at / r, -1.0, .3), smoothstep(body + px * .5, body - max(px * .5, body * .15), abs(x)) * smoothstep(.45, 1.5, body / px)); }
      void main(){ vec3 v = normalize(vP - cameraPosition), n = dot(vN, v) > 0.0 ? -vN : vN; float c = abs(dot(n, v)), f = .035 + .965 * pow(1.0 - c, 5.0), far = length(vP - cameraPosition);
        // where the core stands behind the glass, the glass steps back
        vec3 o = vec3(${HEART.map(v => v.toFixed(1)).join(', ')}) - cameraPosition; float t = dot(o, v), clear = smoothstep(38.0, 95.0, length(o - v * t)) + step(t, far); clear = min(1.0, clear); f = min(f, mix(.44, .10, uRough)) * mix(.25, 1.0, clear);
        f = max(f, uMirror); vec3 back = reflect(v, n), light = (room(back) + (uMirror > 0.0 ? town(back) : vec3(0.0))) * f * 1.5; float take = uTint * mix(.35, 1.0, clear) * (.7 + .5 * (1.0 - c)); light += (uMirror > 0.0 ? vec3(.009, .007, .006) : vec3(.030, .042, .050)) * take * (1.0 - uRough);
        if (uWet > 0.0) { vec2 g = fwidth(vQ); float px = max(length(g) * .72, .0004); if (px < .10) { vec3 a = drops(vQ, .46, .62 * uWet, px); if (a.z < .02) a = drops(vQ + 7.7, .19, .5 * uWet, px); if (a.z < .02) a = drops(vQ + 3.1, .075, .42 * uWet, px); vec3 s = streak(vQ, px); if (s.z > a.z) a = s;
          if (a.z > .002) { vec2 q = clamp(a.xy, -1.0, 1.0); float e = dot(q, q); // a drop is a small lens: it shows the room upside down, with a thin bright line where the light leaves it
            vec3 l = normalize(v - vT * q.x * .9 - vB * q.y * 1.2), body = room(l) * .55 + vec3(.010, .012, .016); float low = smoothstep(-.42, -.66, q.y) * smoothstep(-1.0, -.78, q.y) * smoothstep(.75, .3, abs(q.x)), edge = smoothstep(.45, .7, abs(q.x)) * smoothstep(1.0, .82, abs(q.x)) * step(0.0, q.x * (dot(vT, vec3(0.0, 0.0, -1.0)) > 0.0 ? 1.0 : -1.0)) * smoothstep(-.6, .1, q.y);
            body += vec3(.42, .55, .64) * low * .75 + mix(uFringe, uHeart, .4) * edge * .50; float hold = (.30 + .42 * smoothstep(.25, 1.0, e)) * a.z; light = mix(light, body * a.z, a.z); take = max(take, hold); } } }
        gl_FragColor = vec4(light, clamp(take + f * .35, 0.0, 1.0));
#include <tonemapping_fragment>
#include <colorspace_fragment>
      }` }); m.userData.glass = true; return m; }
