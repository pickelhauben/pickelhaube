// GLSL shared by the Three.js adapter (ShaderMaterial, GLSL3) and preview.html. No library.
const fog = `uniform vec3 uFog; uniform vec2 uFogRange;`;
export const ringVertex = `in vec3 aTangent; in vec4 aData; out float vSide, vAlpha, vDepth; out vec2 vNdc;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 t = normalize(mat3(modelViewMatrix) * aTangent);
  vec3 n = normalize(cross(t, mv.xyz)); mv.xyz += n * aData.x * aData.z;
  vSide = aData.x; vAlpha = aData.w; vDepth = -mv.z; gl_Position = projectionMatrix * mv; vNdc = gl_Position.xy / gl_Position.w; }`;
export const ringFragment = `${fog} uniform vec3 uColor; uniform vec4 uClear; in float vSide, vAlpha, vDepth; in vec2 vNdc; out vec4 outColor;
void main(){ float across = 1.0 - abs(vSide); across *= across * (3.0 - 2.0 * across);
  float haze = smoothstep(uFogRange.x, uFogRange.y, vDepth);
  float clear = smoothstep(0.85, 1.35, length((vNdc - uClear.xy) / uClear.zw));
  outColor = vec4(mix(uColor, uFog, haze * 0.6), vAlpha * across * (1.0 - 0.8 * haze) * clear); }`;
// ring plane: the radial profile texture carries lanes, bands and gaps; light, shadow, blur and haze are computed here
export const discVertex = `in vec2 aUv; in float aLayer; out float vLayer; out vec2 vUv; out vec3 vWorld; out float vDepth, vBack; out vec3 vView; uniform vec3 uBack; uniform vec2 uScatter; void main(){ vUv = aUv; vLayer = aLayer; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz;
  vec4 mv = viewMatrix * w; vView = mv.xyz; vDepth = -mv.z; gl_Position = projectionMatrix * mv; vBack = pow(max(dot(normalize(mv.xyz), normalize(mat3(viewMatrix) * uBack)), 0.0), uScatter.y); }`;
// The ring lies below and behind everything that orbits, so it is drawn smaller on its own and laid under the scene at one depth.
export const layVertex = `out vec2 vP; void main(){ vP = position.xy * 0.5 + 0.5; vec4 far = projectionMatrix * vec4(0.0, 0.0, -40.0, 1.0); gl_Position = vec4(position.xy, far.z / far.w, 1.0); }`;
export const layFragment = `uniform sampler2D uRing; in vec2 vP; out vec4 outColor; void main(){ vec2 t = 0.5 / vec2(textureSize(uRing, 0));
  // four half-step looks, so the smaller picture's edges do not show as steps
  vec4 c = 0.25 * (texture(uRing, vP + t) + texture(uRing, vP - t) + texture(uRing, vP + vec2(t.x, -t.y)) + texture(uRing, vP + vec2(-t.x, t.y)));
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; outColor = vec4(max(c.rgb + n * (1.6 / 255.0) * step(0.004, c.a), 0.0), c.a); }`;
const ringNoise = `// value noise from a small texture whose three channels repeat every 832, 64 and 26 cells round the ring, so no seam shows as it turns
vec3 ringNoise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return texture(uNoise, (i + f + 0.5) / vec2(256.0, 832.0)).rgb; }
`;
// the part of the ring's pattern that only turns: across is the way out from the centre, up is the way round
export const weaveVertex = `out vec2 vP; void main(){ vP = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const weaveFragment = `uniform sampler2D uNoise; in vec2 vP; out vec4 outColor;
${ringNoise}void main(){ float u = vP.x, th = vP.y * 6.2831853;
  // slow density drift round the ring, so no circle reads as a drawn line
  float drift = 0.7 + 0.28 * sin(th * 2.0 + u * 23.0) + 0.2 * sin(th * 5.0 - u * 61.0) + 0.12 * sin(th * 11.0 + u * 140.0);
  drift *= 0.55 + 0.9 * ringNoise(vec2(u * 34.0, vP.y * 26.0)).b; // soft clumps
  outColor = vec4(drift / 2.6, ringNoise(vec2(u * 119.6, vP.y * 64.0)).g, 0.0, 1.0); }`;
export const discFragment = `${fog} uniform sampler2D uProfile, uNoise, uWeave; uniform vec3 uLight, uCentre; uniform float uAlpha, uShadow, uPhase, uNear, uGrain; uniform vec3 uHorizon;
in vec2 vUv; in vec3 vWorld; in float vDepth, vBack; in vec3 vView; in float vLayer; out vec4 outColor;
${ringNoise}void main(){
  // lens blur: grains soften toward the camera and in the far distance
  float bias = clamp((uNear - vDepth) * 1.4, 0.0, 4.0) + clamp((vDepth - uNear - 20.0) * 0.05, 0.0, 2.0);
  // each layer is shifted a little, so the stack reads as a thick slab of dust rather than copies
  vec4 p = texture(uProfile, vec2(vUv.x + (vLayer - 0.5) * 0.007, 0.5), bias);
  // most of the sheet is gaps, too near or too far to see: those pixels stop here
  float reach = p.a * (1.0 - smoothstep(0.58, 0.97, vUv.x)) * (1.0 - smoothstep(10.0, 55.0, vDepth)) * smoothstep(1.1, 3.1, vDepth);
  if (reach * uAlpha < 0.002) discard;
  // layers turn at slightly different speeds, so depth shows when they drift
  float turn = vUv.y - uPhase * (1.0 + vLayer * 0.35);
  // the slow swirls and clumps, painted once (weaveFragment) and turned here
  vec2 weave = texture(uWeave, vec2(vUv.x, turn + vLayer * 0.37)).rg; float drift = weave.r * 2.6;
  // particulate grain: clumps of dust, dropped where they would be smaller than a pixel (vUv.y wraps once)
  vec2 q = vec2(vUv.x * 520.0, fract(turn + vLayer * 0.37) * 832.0); vec2 fq = vec2(fwidth(vUv.x) * 520.0, min(fwidth(vUv.y), 0.01) * 832.0);
  float keep = 1.0 - smoothstep(0.4, 1.2, max(fq.x, fq.y));
  drift *= 1.0 + (keep > 0.0 ? (ringNoise(q).r - 0.5) * 0.62 * keep : 0.0) + (weave.g - 0.5) * 0.55;
  // fine dust: a second, smaller grain, only where it is still larger than a pixel
  if (uGrain > 0.5) drift *= 1.0 + (ringNoise(q * vec2(2.9, 3.0) + vec2(17.0, 0.0)).r - 0.5) * 0.9 * (1.0 - smoothstep(0.15, 0.45, max(fq.x, fq.y)));
  // thin reaches, different all the way round, so the ring is not evenly striped
  float ang = vUv.y * 6.2831853;
  drift *= 0.82 + 0.3 * sin(ang + 0.7 + vUv.x * 4.0) + 0.16 * sin(ang * 3.0 - vUv.x * 9.0 + 2.0);
  vec3 rel = vWorld - uCentre; vec3 L = normalize(uLight);
  // one side of the system is lit more than the other
  float side = 0.62 + 0.55 * max(0.0, dot(normalize(rel.xz + 1e-5), normalize(L.xz)));
  // soft shadow of the central sculpture across the ring
  float t = dot(-rel, L); float miss = length(-rel - L * t);
  float shade = t > 0.0 ? mix(0.2, 1.0, smoothstep(uShadow * 0.55, uShadow * 1.35, miss)) : 1.0;
  float haze = smoothstep(uFogRange.x, uFogRange.y, vDepth);
  // a sheet seen edge-on would draw a ruled line, so it fades out there
  float graze = smoothstep(0.015, 0.16, abs(dot(normalize(cross(dFdx(vView), dFdy(vView))), normalize(vView))));
  vec3 c = p.rgb * side * shade;
  c *= mix(0.55, 1.6, vLayer * vLayer * (3.0 - 2.0 * vLayer));
  // near dust is warm, the middle gold and ivory, the far reaches cool toward the dark of the space
  c *= mix(vec3(1.02, 0.95, 0.89), vec3(0.96, 0.92, 0.89), smoothstep(0.3, 0.75, vUv.x));
  // warm light falling across one part of the ring, from the upper left
  vec2 pool = (vWorld.xz - vec2(-8.0, -7.0)) / vec2(9.0, 12.0);
  c *= 1.0 + 0.55 * exp(-dot(pool, pool)) * vec3(1.0, 0.86, 0.6);
  c *= mix(0.46, 1.0, smoothstep(uNear * 0.7, uNear * 3.0, vDepth)); // dust beside the camera stays dim, so labels read over it
  c *= mix(1.25, 0.9, p.a) + vBack * 2.2 * (1.0 - 0.75 * p.a);
  c *= vec3(1.14, 1.0, 0.8);
  c = mix(c, c * vec3(0.94, 0.88, 0.84), smoothstep(uNear * 3.5, uNear * 10.0, vDepth));
  c *= 0.86;
  c /= max(1.0, max(c.r, max(c.g, c.b))); // too bright for the screen keeps its colour, instead of losing its red first and turning green
  outColor = vec4(mix(c, uHorizon, haze * 0.85), min(reach * drift * uAlpha, 1.0) * (1.0 - 0.9 * haze) * graze); }`;
export const dustVertex = `in vec3 aData; uniform float uScale, uTime; uniform vec3 uBack; uniform vec2 uScatter, uPlane; uniform vec4 uOrbit; uniform float uMove, uWave; out float vAlpha, vWarm, vDepth, vLit; out vec2 vNdc;
void main(){ float star = step(1.5, aData.z);
  // orbit about the centre, inner grains faster, each keeping its height above the tilted ring plane
  float r = max(length(position.xz), 0.001), turn = uMove * uTime * uOrbit.x * pow(uOrbit.y / max(r, uOrbit.y * 0.8), uOrbit.z), co = cos(turn), si = sin(turn);
  vec3 at = position; at.xz = vec2(co * position.x - si * position.z, si * position.x + co * position.z);
  at.y += dot(at.xz - position.xz, uPlane);
  // a slow density wave: grains brighten as they pass through it and thin out between
  float th = atan(at.z, at.x) - uTime * uOrbit.w, clump = 0.62 + 0.36 * sin(3.0 * th + log(r) * 5.5) + 0.26 * sin(7.0 * th - log(r) * 11.0 + 1.7);
  float own = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453), wave = mix(1.0, smoothstep(own - 0.08, own + 0.08, clump), uWave);
  vec3 drifted = at + (1.0 - star) * 0.03 * vec3(sin(uTime * 0.19 + position.z * 3.1), sin(uTime * 0.23 + position.x * 4.3), sin(uTime * 0.17 + position.y * 5.7));
  vec4 mv = modelViewMatrix * vec4(drifted, 1.0); vDepth = -mv.z; vWarm = star > 0.5 ? 1.999 - aData.z : aData.z;
  // fine dust seen against the light scatters it forward and brightens
  vLit = star > 0.5 ? 1.0 : 0.7 + uScatter.x * 0.3 * pow(max(dot(normalize(mv.xyz), normalize(mat3(viewMatrix) * uBack)), 0.0), uScatter.y);
  gl_Position = projectionMatrix * mv; vNdc = gl_Position.xy / gl_Position.w;
  float px = aData.x * uScale / -mv.z;
  vAlpha = wave * aData.y * clamp(px / 1.6, 0.3, 1.0) * (star > 0.5 ? 0.88 + 0.12 * sin(uTime * 0.7 + position.x * 9.0) : smoothstep(0.8, 2.6, -mv.z));
  gl_PointSize = clamp(px, 1.4, max(2.0, uScale * 0.011)); if (star > 0.5) vDepth = 0.0; }`;
export const dustFragment = `${fog} uniform vec3 uColor, uDim, uHorizon; uniform vec4 uClear; uniform float uKeep; in float vAlpha, vWarm, vDepth, vLit; in vec2 vNdc; out vec4 outColor;
void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float haze = smoothstep(uFogRange.x, uFogRange.y, vDepth);
  float clear = mix(smoothstep(0.8, 1.3, length((vNdc - uClear.xy) / uClear.zw)), 1.0, max(uKeep, step(vWarm, -0.0005)));
  vec3 c = mix(mix(uDim, uColor, vWarm * 0.75) * vec3(1.06, 0.98, 0.86) * min(vLit, 1.15), uHorizon, haze * 0.75);
  if (vWarm < 0.0) c = mix(vec3(0.95, 0.87, 0.70), vec3(0.74, 0.88, 0.85), -vWarm);
  outColor = vec4(c, vAlpha * (1.0 - smoothstep(0.35, 1.0, d)) * (1.0 - 0.85 * haze) * clear); }`;
export const backVertex = `out vec2 vPos; void main(){ vPos = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// the backdrop is painted once into a texture (square roots, to keep the darks smooth) and only looked up afterwards
export const skyVertex = `in vec4 color; uniform vec2 uHalf; out vec4 vColor; out vec2 vPos; void main(){ vColor = color; vPos = position.xy; gl_Position = vec4(position.xy / uHalf, 0.0, 1.0); }`;
export const skyFragment = `uniform sampler2D uSky; uniform vec2 uHalf; in vec2 vPos; out vec4 outColor;
void main(){ vec3 c = texture(uSky, vPos / uHalf * 0.5 + 0.5).rgb; c *= c;
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  outColor = vec4(c + (n - 0.5) * (2.2 / 255.0), 1.0); }`;
// the far background: soft gradient plus a nebula built from noise (no image). uBand = centre x, y, angle, width
export const backFragment = `uniform vec4 uBand; uniform vec2 uNebula; uniform float uOctaves; uniform vec3 uNebGreen, uNebTeal, uNebGold; in vec4 vColor; in vec2 vPos; out vec4 outColor;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5, n = 0.0; for (int i = 0; i < 6; i++) { if (float(i) >= uOctaves) break; s += a * noise2(p); n += a; a *= 0.52; p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; } return s / n; }
void main(){ vec3 c = pow(vColor.rgb, vec3(1.0 / 2.2));
  vec2 d = vPos - uBand.xy; float ca = cos(uBand.z), sa = sin(uBand.z); d = vec2(ca * d.x + sa * d.y, ca * d.y - sa * d.x);
  vec2 q = vec2(d.x * 0.62, d.y) / uNebula.y;
  vec2 w = vec2(fbm(q * 1.4 + 2.1), fbm(q * 1.4 + 8.3)) - 0.5;
  float across = (d.y + w.x * uBand.w * 1.7) / uBand.w, band = exp(-across * across);
  float cloud = smoothstep(0.32, 0.8, fbm(q * 1.9 + w * 1.7)) * band;
  float lane = smoothstep(0.46, 0.68, fbm(q * vec2(1.5, 3.2) + w * 2.0 + 21.0)) * exp(-across * across * 2.2);
  float ridge = pow(1.0 - abs(2.0 * fbm(q * 2.2 + w * 1.5 + 40.0) - 1.0), 3.5) * band * (0.25 + cloud);
  float core = exp(-dot(d / vec2(uBand.w * 1.5, uBand.w * 0.55), d / vec2(uBand.w * 1.5, uBand.w * 0.55)));
  vec3 neb = mix(uNebTeal, uNebGreen, smoothstep(-0.6, 0.7, w.y * 3.0 + across * 0.4)) * cloud * 0.56;
  neb += uNebGold * (ridge * 0.17 + cloud * core * 0.42);
  neb *= 1.0 - 0.8 * lane;
  c += neb * uNebula.x;
  outColor = vec4(sqrt(c), 1.0); }`;
// distant vessel: dark pillars in raking light around one lit slit. Each pillar slides up and down, one after another, too slowly to
// catch directly; at rest at time 0
export const shipVertex = `in vec3 aNormal, aLocal; in float aGlow, aMove; uniform float uTime, uPeriod, uGlide; uniform vec3 uShift; out vec3 vN, vQ; out float vGlow, vBreath;
void main(){ vN = aNormal; vQ = aLocal; vGlow = aGlow; float t = uTime * 6.2831853 / uPeriod, ph = aMove * 6.2831853; vBreath = 0.80 + 0.20 * cos(t * 2.0);
  vec3 p = position + uShift; p.y += uGlide * (sin(t + ph) - sin(ph)) * step(aGlow, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
export const shipFragment = `uniform vec3 uStone, uWindow, uHaze, uLight; uniform float uHazeAmount; in vec3 vN, vQ; in float vGlow, vBreath; out vec4 outColor;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){ vec3 n = normalize(vN); float key = max(0.0, dot(n, normalize(uLight)));
  // shallow cuts and a tone per pillar, the same on both sides
  float w = vQ.y * 24.0, f = fwidth(w), cut = step(0.72, hash(vec2(floor(w), floor(vQ.z)))) * smoothstep(0.16 + f, 0.16 - f * 0.5, abs(fract(w) - 0.5)) * min(1.0, 0.5 / max(f, 0.001));
  vec3 c = uStone * (0.8 + 0.4 * hash(vec2(vQ.z, 4.0))) * (1.0 - 0.6 * cut) * (0.030 + 0.55 * key * key);
  // light spilling from the slit onto the faces turned toward it
  c += uWindow * 0.95 * exp(-abs(vQ.x) * 9.0) * max(0.0, -n.x * sign(vQ.x)) * exp(-pow((vQ.y + 0.40) / 0.5, 2.0)) * vBreath * (1.0 - 0.5 * cut);
  c = mix(c, uHaze, uHazeAmount); outColor = vec4(vGlow > 0.0 ? uWindow * vGlow * vBreath : c, 1.0); }`;
// the Moon as a size reference: a disc facing the viewer, shaded as a ball, with the near side's real seas and the Tycho rays in place
export const moonVertex = `uniform vec3 uMoon, uToLight; uniform float uRadius; out vec2 vC; out vec3 vL; void main(){ vC = position.xy * 1.06; vL = mat3(modelViewMatrix) * uToLight; vec4 p = modelViewMatrix * vec4(uMoon, 1.0); p.xy += vC * uRadius; gl_Position = projectionMatrix * p; }`;
export const moonFragment = `uniform vec3 uLit, uDark; in vec2 vC; in vec3 vL; out vec4 outColor;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float sea(vec2 p, vec2 c, vec2 r){ return smoothstep(1.15, 0.75, length((p - c) / r)); }
void main(){ float d = length(vC), f = fwidth(d); if (d > 1.0 + f) discard; vec3 n = vec3(vC, sqrt(max(0.0, 1.0 - d * d)));
  vec2 p = vC + 0.10 * (vec2(noise(vC * 6.0), noise(vC * 6.0 + 9.0)) - 0.5); float m = 0.0;
  m = max(m, sea(p, vec2(-0.25, 0.53), vec2(0.31, 0.27))); m = max(m, sea(p, vec2(0.27, 0.46), vec2(0.18, 0.17))); m = max(m, sea(p, vec2(0.47, 0.13), vec2(0.23, 0.18))); m = max(m, sea(p, vec2(0.81, 0.29), vec2(0.07, 0.11)));
  m = max(m, sea(p, vec2(0.74, -0.12), vec2(0.11, 0.19))); m = max(m, sea(p, vec2(0.53, -0.26), vec2(0.09, 0.09))); m = max(m, sea(p, vec2(-0.66, 0.22), vec2(0.22, 0.46))); m = max(m, sea(p, vec2(-0.57, -0.40), vec2(0.11, 0.11))); m = max(m, sea(p, vec2(-0.25, -0.32), vec2(0.24, 0.17)));
  vec2 t = vC - vec2(-0.14, -0.68); float rays = pow(max(0.0, noise(vec2(atan(t.y, t.x) * 4.0, 2.0)) - 0.35), 1.0) * exp(-length(t) * 2.4) + 0.8 * smoothstep(0.07, 0.03, length(t));
  float tone = 0.78 + 0.22 * noise(vC * 14.0) - 0.42 * m + 0.45 * rays, lit = smoothstep(-0.04, 0.55, dot(n, normalize(vL)));
  outColor = vec4(mix(uDark, uLit * tone, lit), smoothstep(1.0 + f, 1.0 - f, d)); }`;
// comet: one strip. position.x runs 0 (ahead of the head) to 1 (end of the tail), position.y is -1..1 across
export const cometVertex = `uniform vec3 uHead; uniform vec2 uDir, uSize; uniform float uScale; out vec2 vC; void main(){ float s = mix(-0.09, 1.0, position.x); vC = vec2(s * uSize.x, position.y * uSize.y);
  vec2 p = uHead.xy + uScale * (vec2(-uDir.y, uDir.x) * vC.y - uDir * vC.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, uHead.z, 1.0); }`;
export const cometFragment = `uniform vec2 uSize; uniform float uFade; uniform vec3 uCoreCol, uTailCol, uDustCol; in vec2 vC; out vec4 outColor;
void main(){ float s = clamp(vC.x / uSize.x, 0.0, 1.0), ahead = smoothstep(-0.25, 0.25, vC.x), end = smoothstep(1.0, 0.75, s);
  float ion = exp(-pow(vC.y / (0.10 + 0.55 * s), 2.0)) * pow(1.0 - s, 1.8) * ahead;
  float bend = vC.y - uSize.y * 0.42 * s * s, dust = exp(-pow(bend / (0.18 + 1.4 * s), 2.0)) * pow(1.0 - s, 3.0) * ahead;
  float d = length(vC), head = exp(-d * d * 9.0), halo = exp(-d * 1.9) * 0.4;
  float a = ion * 0.5 + dust * 0.6 + halo + head; vec3 c = (uTailCol * ion * 0.5 + uDustCol * dust * 0.6 + mix(uTailCol, uCoreCol, 0.6) * halo + uCoreCol * head) / max(a, 0.001);
  outColor = vec4(c, min(a, 1.0) * uFade * end * smoothstep(1.0, 0.8, abs(vC.y) / uSize.y)); }`;
export const occluderVertex = `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const occluderFragment = `out vec4 outColor; void main(){ outColor = vec4(0.0); }`;
// ---- the light in the Pillar Vessel's centre: no edge and no lamp, brightest 400 m under the wings ----
export const glowVertex = `out vec2 vM; void main(){ vM = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const glowFragment = `uniform float uSeam, uShow; uniform vec3 uHeart, uBody; in vec2 vM; out vec4 outColor;
void main(){ float y = vM.y - 80.0, x = abs(vM.x); y /= y > 0.0 ? 330.0 : 430.0;
  float fall = exp(-y * y) * (0.45 + 0.55 * uSeam) * min(1.0, uShow), heart = exp(-x * x / 1500.0) * fall, body = exp(-x / 60.0) * smoothstep(190.0, 120.0, x) * fall;
  float a = min(1.0, heart * 0.95 + body * 0.5); outColor = vec4(mix(uBody, uHeart, heart) * a, a); }`;
