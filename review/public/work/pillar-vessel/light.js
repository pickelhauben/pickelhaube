// How the picture is put together. The ship is drawn as before. Everything that shines (the core, its field, the signs and traffic of the outer city) is drawn on a second
// picture with real brightness, behind whatever of the ship stands in front of it. Then the two are joined: the light glows, spreads and is brought down to what a screen can show.
import * as THREE from 'three';
import { target, screen } from './core.js';
import { at } from './path.js';
export function createLight(S, heart, glow) { const gl = S.gl, draw = screen(), eye = new THREE.PerspectiveCamera(), mid = new THREE.Vector3();
  const u = Object.fromEntries(['a', 'b', 'r', 'e', 's', 'z'].map(k => [k, { value: null }])); Object.assign(u, { px: { value: new THREE.Vector2() }, mid: { value: new THREE.Vector2(.5, .5) }, k: { value: 0 }, ray: { value: 0 }, seed: { value: 0 }, hold: { value: 0 }, edge: { value: new THREE.Vector3() } });
  const P = f => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float; in vec3 position; in vec2 uv; out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 o; uniform sampler2D a, b, r, e, s, z; uniform vec2 px, mid; uniform vec3 edge; uniform float k, ray, seed, hold;' + f, uniforms: u, depthTest: false, depthWrite: false });
  const down = P(`void main(){ vec3 c = texture(a,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 d = vec2(i&1,i>>1)*2.-1.; c += texture(a,vUv+d*px).rgb*2. + texture(a,vUv+d*px*vec2(2.,0.)*step(1.,float(i))).rgb; } c /= 16.; if(k>.5){ float l = max(c.r,max(c.g,c.b)); c = min(c,vec3(24.))*smoothstep(.5,1.6,l); } o = vec4(c,1.); }`);
  const up = P(`void main(){ vec3 c = vec3(0); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c += texture(b,vUv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y))); o = vec4(texture(a,vUv).rgb + c/16.*k, 1.); }`);
  const rays = P(`void main(){ vec2 d = mid-vUv; vec3 c = vec3(0); float w = 1., t = 0., j = fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); for(int i=0;i<22;i++){ c += texture(a,vUv+d*(float(i)+j)/22.*.62).rgb*w; t += w; w *= .93; } o = vec4(c/t,1.); }`);
  // the ship's own picture is finished already: it is taken back to light, joined, and brought down again, so that where nothing shines it stays exactly as it was
  const last = P(`vec3 film(vec3 c){ return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); }
    vec3 back(vec3 y){ y = min(y,.985); vec3 A = 2.43*y-2.51, B = .59*y-.03, C = .14*y; return max((-B-sqrt(max(B*B-4.*A*C,0.)))/(2.*A),0.); }
    void main(){ vec4 l = texture(a,vUv); vec3 g = texture(s,vUv).rgb; g = back(mix(g/12.92, pow((g+.055)/1.055,vec3(2.4)), step(.04045,g)));
      // the faintest cool line where the ship ends and open space begins, on the side away from the Earth: it parts ring and masts from the black and lights nothing else
      if (edge.z > 0. && texture(z,vUv).r < .999995) { vec2 t = vec2(-edge.y,edge.x); float w = 0.; for(int i=0;i<9;i++){ float far = float(i/3)+1.; vec2 q = vUv + (edge.xy + t*float(i%3-1)*.8)*px*far; w += step(1.,texture(z,q).r) * (1.-smoothstep(.10,.30,dot(texture(s,q).rgb,vec3(.33)))) * (4.-far); } g += vec3(.40,.62,1.)*edge.z*w/18.; }
      float av = 0.; for(int i=0;i<16;i++) av += dot(texture(e,(vec2(i&3,i>>2)+.5)/4.).rgb,vec3(.4,.5,.1))/16.; float x = .86/(1.+av*.45);
      vec3 c = g*(1.-clamp(l.a,0.,1.)) + (l.rgb + texture(b,vUv).rgb*.045 + texture(r,vUv).rgb*.24*ray)*x; c = film(c); c = mix(c*12.92, 1.055*pow(max(c,1e-5),vec3(1./2.4))-.055, step(.0031308,c)); c += (fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5)-.5)/255.; o = vec4(c,1.); }`);
  let ship, hdr, D = [], E = [], ray, w = 0, h = 0; const run = (m, set, to) => { for (const n in set) u[n].value = set[n]; draw(gl, m, to); }, v2 = new THREE.Vector2();
  function size(W, H) { if (W === w && H === h) return; w = W; h = H; for (const t of [ship, hdr, ray, ...D, ...E]) t?.dispose(); const deep = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    ship = new THREE.WebGLRenderTarget(W, H, { samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthTexture: deep }); ship.texture.colorSpace = THREE.SRGBColorSpace; ship.texture.internalFormat = 'RGBA8'; ship.isXRRenderTarget = true; // drawn with the same tone and colours as a screen
    hdr = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthTexture: deep }); hdr.resolveDepthBuffer = false;
    const t = i => { const q = target(Math.max(2, W >> i), Math.max(2, H >> i)); q.texture.wrapS = THREE.ClampToEdgeWrapping; return q; }; D = []; E = []; for (let i = 1; i < 7; i++) { D.push(t(i)); E.push(t(i)); } ray = t(2); }
  const api = { size, on: true, /** whether the core can be seen at all from here: it stands in a shut chamber */
    sees(c, inner) { const p = c.position; return api.on && (inner > 0 ? p.z > -60 && Math.abs(p.x) < 60 + Math.max(0, p.z - 380) * .55 : p.z < 404 && p.z > -60 && Math.hypot(p.x, p.y + 62) < 150); },
    draw(inner) { gl.getDrawingBufferSize(v2); size(v2.x, v2.y); const cam = S.camera, core = api.sees(cam, inner), city = api.on && glow.visible !== false;
      gl.setRenderTarget(ship); gl.render(S.scene, cam); const calls = { ...gl.info.render };
      gl.setRenderTarget(hdr); gl.setClearColor(0, 0); const auto = gl.autoClear; gl.clearColor(); gl.autoClear = false;
      if (city) { api.before?.(cam, h); gl.render(glow, cam); }
      if (core) { heart.unit(cam, eye); heart.field.update(at); heart.field.dust.material.uniforms.uPx.value = h / Math.tan(cam.fov * Math.PI / 360) * .5 * 2; gl.render(heart.space, eye); }
      gl.autoClear = auto; let src = hdr; D.forEach((t, i) => { u.px.value.set(1 / src.width, 1 / src.height); run(down, { a: src.texture, k: i ? 0 : 1 }, t); src = t; }); for (let i = 4; i >= 0; i--) { const q = i === 4 ? D[5] : E[i + 1]; u.px.value.set(1 / q.width, 1 / q.height); run(up, { a: D[i].texture, b: q.texture, k: 1 }, E[i]); }
      u.ray.value = 0; if (core) { mid.copy(heart.H).project(cam); if (mid.z < 1 && Math.abs(mid.x) < 1.6 && Math.abs(mid.y) < 1.6) { u.ray.value = 1; u.mid.value.set(mid.x * .5 + .5, mid.y * .5 + .5); } } run(rays, { a: D[1].texture }, ray);
      u.seed.value = (u.seed.value + 1.7) % 97; u.edge.value.copy(S.edge || u.edge.value); { const k = Math.max(1, h / 900); u.px.value.set(k / w, k / h); } run(last, { z: ship.depthTexture, a: hdr.texture, s: ship.texture, b: E[0].texture, r: ray.texture, e: D[5].texture }, null); api.calls = calls; } };
  return api; }
