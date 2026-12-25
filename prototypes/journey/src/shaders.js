/* One sheet of paper behind everything, and the four things drawn on it. */
const HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
const PAPER = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y);
}
uniform vec2 res; uniform vec3 paper;
vec3 sheet(vec2 frag) {
  vec2 q = frag / res.y * 800.0;
  float grain = (noise(q * 0.55) - 0.5) * 0.022 + (noise(q * 0.045) - 0.5) * 0.024 + (noise(q * vec2(0.012, 0.2)) - 0.5) * 0.012;
  return paper + grain - 0.035 * smoothstep(0.55, 1.0, frag.y / res.y);
}`;
// Reflections are the same geometry turned over, broken by the water.
const MIRROR = `
vec3 mirrored(vec3 p, float time) {
  p.y = -p.y * 0.8;
  p.x += sin(p.y * 5.0 + time * 0.9) * 0.14 + sin(p.y * 13.0 - time * 1.4) * 0.07;
  return p;
}`;

const SKY_VS = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const SKY_FS = `${HEAD}${PAPER}
uniform vec3 sun, discTone, air; uniform float sunAlpha, horizon, water, time;
void main() {
  vec3 c = sheet(gl_FragCoord.xy);
  // Air thickens towards the horizon, and the water darkens a little towards the eye.
  float far = (gl_FragCoord.y - horizon) / res.y;
  c = mix(c, air, 0.13 * exp(-abs(far) * 9.0) + 0.05 * water * smoothstep(0.02, 0.45, -far));
  // The light lies on the water under the sun, broken into level strokes.
  float deep = max(0.0, -far);
  float column = exp(-pow((gl_FragCoord.x - sun.x) / (sun.z * (0.7 + deep * 5.0)), 2.0));
  float shine = column * water * sunAlpha * 0.55 * exp(-deep * 2.6);
  if (far < -0.004 && shine > 0.01) {
    vec2 lap = vec2(gl_FragCoord.x / res.y * 22.0, pow(deep, 0.75) * 120.0 - time * 0.7);
    float glint = smoothstep(0.52, 0.78, noise(lap) * 0.7 + noise(lap * vec2(2.7, 1.0) + 7.0) * 0.3);
    c = mix(c, discTone + vec3(0.1, 0.16, 0.1), shine * glint);
  }
  vec2 d = gl_FragCoord.xy - sun.xy;
  float r = length(d) / sun.z;
  float ragged = (noise(gl_FragCoord.xy / sun.z * 9.0) - 0.5) * 0.1;
  float disc = 1.0 - smoothstep(0.93, 1.02, r + ragged);
  float wash = 0.72 + 0.28 * noise(gl_FragCoord.xy / sun.z * vec2(2.0, 5.0)) + 0.18 * d.y / sun.z;
  c = mix(c, discTone, disc * clamp(wash, 0.0, 1.0) * sunAlpha);
  c = mix(c, discTone + vec3(0.08, 0.22, 0.14), (1.0 - smoothstep(1.0, 2.6, r)) * 0.07 * sunAlpha);
  gl_FragColor = vec4(c, 1.0);
}`;

const LAND_VS = `attribute vec3 pos; attribute vec3 nor; attribute vec2 form;
uniform mat4 mvp; uniform float mirror, time;
varying vec3 w, n; varying vec2 f;
${MIRROR}
void main() {
  w = pos; n = nor; f = form;
  gl_Position = mvp * vec4(mirror > 0.5 ? mirrored(pos, time) : pos, 1.0);
}`;
const LAND_FS = `${HEAD}${PAPER}
uniform vec3 eye, ink, haze, light, glow; uniform float mirror, reveal, seed, rock;
varying vec3 w, n; varying vec2 f;
void main() {
  // Ink spreading into wet paper.
  float soak = noise(w.xy * 0.28 + seed) * 0.6 + noise(w.xy * 1.3) * 0.4;
  float spread = smoothstep(soak - 0.12, soak + 0.12, reveal * 1.3 - 0.15);
  if (spread < 0.02) discard;
  vec3 bg = sheet(gl_FragCoord.xy);
  float v = f.x, gully = f.y;
  vec3 look = eye - w; float dist = length(look);
  float facing = abs(dot(normalize(n), look / dist));
  // Brush texture: long strokes down the slope, broken where the brush runs dry.
  float along = noise(vec2(w.x * 3.4 + w.y * 1.1, w.y * 0.55 + seed));
  float dry = smoothstep(0.28, 0.72, along * 0.65 + 0.35 * noise(vec2(w.x * 11.0, w.y * 2.6)));
  float wash = 0.6 + 0.4 * noise(w.xy * 0.45 + seed);
  float crest = smoothstep(0.84, 1.0, v);
  float d = 0.12 * v
    + 0.52 * pow(v, 2.4) * wash
    + 0.34 * crest * (0.4 + 0.6 * dry)
    + 0.55 * smoothstep(0.02, -0.2, gully) * smoothstep(0.1, 0.75, v) * (0.35 + 0.65 * dry)
    + 0.3 * pow(1.0 - facing, 3.0) * v;
  // Bare rock: level beds, inked unevenly, under a firm top edge.
  float bed = smoothstep(0.52, 0.8, noise(vec2(w.x * 0.45 + seed, w.y * 3.3 + noise(vec2(w.x * 0.8, seed)))));
  d += rock * (0.1 + 0.3 * bed * (0.4 + 0.6 * dry) + 0.2 * smoothstep(0.93, 0.99, v)) * smoothstep(0.04, 0.3, v);
  // One sun: the flank turned from it drinks more ink, the flank towards it keeps the paper.
  vec3 face = normalize(n); if (face.z < 0.0) face = -face;
  // (the slopes' lean to either side is exaggerated, as a painter would)
  float sunlit = smoothstep(0.02, 0.8, dot(normalize(face * vec3(2.4, 1.0, 1.0)), light));
  float shade = (1.0 - sunlit) * smoothstep(0.08, 0.5, v);
  d = d * mix(1.45, 0.34, sunlit) + 0.3 * shade * wash;
  d *= mix(1.18, 0.86, smoothstep(35.0, 120.0, dist)) * mix(0.78, 1.0, dry) * spread;
  float air = clamp((dist - 22.0) / 135.0, 0.0, 0.76);
  // Mist lies in the valleys, so each range stands clear of the one behind.
  float foot = smoothstep(0.02, 0.42, v + sin(w.x * 0.23 + seed) * 0.07 + sin(w.x * 0.61 + seed * 1.7) * 0.05);
  d *= mix(1.0, 0.12 + 0.88 * foot, smoothstep(28.0, 75.0, dist));
  float amount = clamp(d, 0.0, 0.96) * (1.0 - air) * (mirror > 0.5 ? 0.3 * smoothstep(0.0, 0.25, v) : 1.0);
  // cool in the shade, warm where the sun reaches
  vec3 wet = mix(ink, vec3(0.2, 0.25, 0.36), shade * 0.35);
  vec3 c = mix(bg, mix(wet, haze, air), amount);
  c = mix(c, c * glow, sunlit * smoothstep(0.12, 0.8, v) * (1.0 - air * 0.55) * spread * (mirror > 0.5 ? 0.3 : 1.0));
  gl_FragColor = vec4(c, 1.0);
}`;

const SOLID_VS = `attribute vec3 pos; attribute vec3 nor; attribute vec3 col;
uniform mat4 mvp; uniform float mirror, time, lay; uniform vec3 light;
varying vec3 w, n, k;
${MIRROR}
void main() {
  w = pos; n = nor; k = col;
  vec3 p = mirror > 0.5 ? mirrored(pos, time) : pos;
  // the shadow is the same shape, laid on the ground away from the sun
  if (lay > 0.5) p = vec3(pos.x - sign(light.x) * pos.y * 0.75, 0.04, pos.z + 1.2 * pos.y);
  gl_Position = mvp * vec4(p, 1.0);
}`;
const SOLID_FS = `${HEAD}${PAPER}
uniform vec3 eye, haze, light, glow; uniform float mirror, reveal, lay;
varying vec3 w, n, k;
void main() {
  if (lay > 0.5) {
    if (w.y < 0.08) discard; // what already lies flat casts nothing
    gl_FragColor = vec4(0.3, 0.15, 0.13, 0.34 * reveal);
    return;
  }
  // A landmark comes and goes as one see-through wash, a little sooner in some parts than others.
  float wet = smoothstep(0.0, 1.0, reveal * 1.35 - 0.35 * noise(w.xy * 0.18 + w.z * 0.07));
  if (wet < 0.01) discard;
  vec3 look = eye - w;
  vec3 face = dot(n, look) < 0.0 ? -n : n;
  vec3 to = normalize(face);
  float lit = smoothstep(-0.15, 0.8, dot(to, light));
  // Colour laid on unevenly, the paper showing where the brush skipped.
  float dry = noise(vec2(w.x * 2.6 + w.z * 2.6, w.y * 11.0));
  float pool = noise(w.xy * 1.4 + w.z);
  vec3 tone = mix(k * vec3(0.55, 0.56, 0.68), k * glow * 1.34 + 0.045, lit) * (0.93 + 0.14 * pool);
  tone *= mix(0.7, 1.0, smoothstep(0.0, 2.6, w.y));
  // the sun catches the edges turned towards it
  tone += vec3(0.34, 0.22, 0.1) * pow(1.0 - abs(dot(to, normalize(look))), 3.0) * lit;
  float amount = 0.98 - 0.13 * smoothstep(0.7, 0.96, dry);
  float air = clamp((length(look) - 30.0) / 130.0, 0.0, 0.75);
  amount *= (1.0 - air * 0.6) * (mirror > 0.5 ? 0.22 : 1.0);
  gl_FragColor = vec4(mix(sheet(gl_FragCoord.xy), mix(tone, haze, air), amount), wet);
}`;

const DOT_VS = `attribute vec3 a, b, c; attribute vec4 look; attribute vec3 kind;
uniform mat4 mvp; uniform float flight, intro, time, camX, focal, focus, maxSize, boatX, boat, walk;
uniform vec4 stroke;
varying vec4 st; varying vec2 more;
vec2 turned(vec2 p, vec2 about, float angle) {
  vec2 d = p - about;
  float s = sin(angle), k = cos(angle);
  return about + vec2(k * d.x + s * d.y, -s * d.x + k * d.y);
}
// The hull rocks on the water.
vec3 afloat(vec3 p) {
  p.xy = turned(p.xy, vec2(0.0, 0.2), 0.028 * sin(time * 1.1));
  p.y += sin(time * 1.1) * 0.045;
  return p;
}
void main() {
  float seed = look.x, size = look.y, angle = look.z, aspect = look.w;
  float group = kind.x, alpha = kind.y, tone = kind.z;
  vec3 p = a;
  float lift = 0.0, swell = 1.0;
  bool mist = group > 4.5 && group < 5.5;
  if (group < 1.5 || (group > 5.5 && group < 6.5)) {
    // In flight: out of one landscape, along one brush stroke, into the next.
    float t = clamp((flight - 0.06 - seed * 0.2) / 0.68, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    lift = sin(3.14159 * t);
    p = mix(group < 0.5 ? a : c, b, t);
    if (group < 0.5) {
      size = mix(size, c.x, t); angle = mix(angle, c.y, t); aspect = mix(aspect, c.z, t);
      alpha = mix(alpha, kind.z, t); tone = 0.0;
    }
    float thick = (fract(seed * 13.7) - 0.5) * stroke.w * (1.0 + 0.6 * sin(p.x * 0.17 + 1.0));
    vec3 line = vec3(p.x + sin(seed * 53.0) * 2.0, stroke.x + stroke.y * sin(p.x * stroke.z + time * 0.25) + thick, -30.0 + (fract(seed * 7.3) - 0.5) * 7.0);
    p = mix(p, line, lift * 0.9);
    p.y = max(p.y, 0.05);
    float come = clamp(intro * 1.7 - fract(seed * 3.7) * 0.7, 0.0, 1.0);
    come = 1.0 - pow(1.0 - come, 3.0);
    p += vec3(sin(seed * 91.0) * 9.0, cos(seed * 57.0) * 4.0 + 2.0, sin(seed * 23.0) * 6.0) * (1.0 - come);
    alpha *= come;
    angle = mix(angle, atan(stroke.y * stroke.z * cos(p.x * stroke.z + time * 0.25)), lift);
    aspect = mix(aspect, 6.5, lift);
    swell = 1.0 + lift * (group > 0.5 ? 3.6 : 1.3);
    if (group > 0.5 && group < 1.5) {
      alpha *= smoothstep(0.0, 0.14, flight) * (1.0 - smoothstep(0.7, 1.0, t));
      angle = mix(angle, 0.0, t);
      aspect = mix(aspect, 6.0, t);
    }
    if (group > 5.5) alpha *= smoothstep(0.0, 0.3, flight) * (1.0 - 0.92 * smoothstep(0.9, 1.0, flight));
    alpha *= 1.0 - (group > 0.5 ? 0.72 : 0.62) * lift;
  } else if (group < 2.5) {
    p.x += sin(time * 0.9 + a.x * 0.7 + seed * 3.0) * 0.045 * p.y * p.y * 0.35;
  } else if (group < 3.5) {
    float part = c.x;
    if (part > 4.5) { // reflection
      p.y += 0.012;
      p.x += sin(time * 1.7 + seed * 20.0) * 0.12;
    } else if (part > 3.5) {
      float age = fract(time * 1.75 / 6.28318 + c.y * 0.5);
      float r = 0.2 + 1.5 * age;
      p = vec3(0.8 + r * cos(c.z), 0.015, r * 0.45 * sin(c.z));
      alpha *= smoothstep(0.0, 0.12, age) * (1.0 - age);
    } else p = afloat(p);
    p.x += boatX;
    p.z += -7.0;
    alpha *= boat;
  } else if (group < 4.5) {
    float sea = smoothstep(170.0, 190.0, p.x) * (1.0 - smoothstep(236.0, 256.0, p.x));
    p.x += sin(time * 0.5 + seed * 20.0) * 0.3;
    float roll = sin(p.z * 0.55 + p.x * 0.11 + time * 0.9);
    p.y += 0.02 + sea * (roll * 0.34 + 0.34);
    alpha *= mix(1.0, 0.45 + 1.1 * smoothstep(-0.3, 1.0, roll), sea);
    angle += sea * cos(p.x * 0.3 + time) * 0.06;
  } else if (group < 5.5) {
    p.x += sin(time * 0.13 + seed * 6.3) * 2.2;
  } else if (group < 7.5) {
    p.x += boatX;
    p.z += -6.5;
    alpha *= walk;
  } else {
    p.x += sin(time * 0.21 + seed * 20.0) * 0.8;
    p.y += sin(time * 0.35 + seed * 11.0) * 0.25;
  }
  vec4 at = mvp * vec4(p, 1.0);
  gl_Position = at;
  float depth = max(at.w, 0.1);
  float px = size * swell * focal / depth;
  // Depth of field: what is far from the focus spreads and pales.
  float blur = mist ? 0.0 : clamp(abs(depth - focus) / focus - 0.45, 0.0, 1.4);
  px *= 1.0 + blur * 0.7;
  alpha /= 1.0 + blur * 1.1;
  alpha *= 1.0 - clamp((depth - 25.0) / 170.0, 0.0, 0.65);
  if (mist) alpha *= smoothstep(4.0, 12.0, depth);
  if (px < 1.6) alpha *= px / 1.6;
  gl_PointSize = clamp(px, 1.6, maxSize);
  st = vec4(angle, aspect, alpha, tone);
  more = vec2(mist ? 1.0 : blur / 1.4, seed);
}`;
const DOT_FS = `${HEAD}${PAPER}
uniform vec3 ink;
varying vec4 st; varying vec2 more;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  q.y = -q.y;
  float s = sin(st.x), k = cos(st.x);
  q = vec2(k * q.x + s * q.y, -s * q.x + k * q.y);
  q.y *= st.y;
  float r = length(q) * 2.0;
  float soft = mix(0.3, 1.0, more.x);
  float fill = 1.0 - smoothstep(1.0 - soft, 1.0, r);
  // Ragged, grainy edges, as a loaded brush leaves them.
  if (st.w < 1.5 || st.w > 2.5) fill *= 0.6 + 0.4 * noise(q * 14.0 + more.y * 90.0);
  float a = fill * st.z;
  if (a < 0.01) discard;
  vec3 tone = st.w < 0.5 ? ink : st.w < 1.5 ? vec3(0.72, 0.22, 0.14) : st.w < 2.5 ? sheet(gl_FragCoord.xy) : vec3(0.5, 0.27, 0.12);
  gl_FragColor = vec4(tone, a);
}`;

/* The traveller: layers of one drawing, bent in the wind. q runs over a layer's box in the
   drawing's own pixels; pivot, turn and stretch swing a leg or the staff. */
const FIGURE_VS = `attribute vec2 q; uniform mat4 mvp; uniform vec4 box, tile; uniform vec3 at; uniform vec2 pivot, shift;
uniform float turn, stretch, lean, unit, time, wind, lay, face; varying vec2 uv;
void main() {
  uv = tile.xy + q * tile.zw;
  vec2 p = box.xy + q * box.zw;
  // cape and hair: still at the body, loose at the far ends
  float w = smoothstep(720.0, 80.0, p.x) * wind;
  p += vec2(sin(p.y * 0.016 + time * 2.9) * 10.0 * w, (sin(p.x * 0.011 + p.y * 0.006 + time * 3.7) * 30.0 * w + sin(time * 1.7 + p.y * 0.01) * 10.0) * w);
  vec2 d = (p - pivot) * vec2(1.0, stretch);
  float s = sin(turn), k = cos(turn);
  p = pivot + vec2(k * d.x + s * d.y, -s * d.x + k * d.y) + shift;
  vec2 o = vec2((p.x - 740.0) * face, 1272.0 - p.y) * unit; // from between the feet; face -1 turns round
  s = sin(lean); k = cos(lean);
  vec3 q3 = at + vec3(k * o.x + s * o.y, -s * o.x + k * o.y, 0.0);
  float high = max(q3.y, 0.0);
  if (lay > 1.5) q3 = vec3(q3.x - high * 0.75, 0.045, q3.z + high * 1.2); // shadow on the road
  else if (lay > 0.5) q3 = vec3(q3.x + sin(q3.y * 6.0 + time * 0.9) * 0.09 + sin(q3.y * 15.0 - time * 1.4) * 0.05, -q3.y * 0.82, q3.z); // in the water
  gl_Position = mvp * vec4(q3, 1.0);
}`;
const FIGURE_FS = `${HEAD}
uniform sampler2D mark; uniform float alpha, lay; varying vec2 uv;
void main() {
  vec4 t = texture2D(mark, uv);
  if (lay > 1.5) {
    if (t.a < 0.5) discard;
    gl_FragColor = vec4(0.3, 0.16, 0.12, 0.34 * alpha);
    return;
  }
  float a = t.a * alpha * (lay > 0.5 ? 0.24 : 1.0);
  if (a < 0.01) discard;
  gl_FragColor = vec4(t.rgb, a);
}`;

/* The near layer: the lens's blur comes from reading a smaller copy of the sheet. */
const NEAR_VS = `attribute vec2 q; uniform mat4 mvp; uniform vec3 at; uniform float size, flip, shape, time;
varying vec2 uv;
void main() {
  vec2 cell = vec2(q.x + 0.5, 0.5 - q.y);
  if (flip > 0.5) cell.x = 1.0 - cell.x;
  uv = (vec2(mod(shape, 2.0), floor(shape / 2.0)) + cell) * 0.5;
  // boughs swing from their top, plants on the ground from their tips
  float loose = shape < 0.5 ? 0.5 - q.y : shape < 1.5 ? 0.25 : (0.5 + q.y) * 0.3;
  vec3 p = at + vec3(q * size, 0.0);
  p.x += sin(time * 0.9 + q.y * 3.0 + at.x) * 0.018 * size * loose;
  gl_Position = mvp * vec4(p, 1.0);
}`;
const NEAR_FS = `${HEAD}
uniform sampler2D mark; uniform vec3 ink, haze, paper; uniform float alpha, soft, ceiling, pixel; varying vec2 uv;
void main() {
  vec4 t = texture2D(mark, uv, soft);
  // thin behind the header, so its words stay easy to read
  float a = t.a * alpha * (1.0 - 0.85 * smoothstep(ceiling - 36.0 * pixel, ceiling + 12.0 * pixel, gl_FragCoord.y));
  if (a < 0.01) discard;
  vec3 tone = mix(mix(ink, haze, 0.1), mix(paper, haze, 0.35), t.r);
  gl_FragColor = vec4(tone, a);
}`;

const MARK_VS = `attribute vec2 q; uniform mat4 mvp; uniform vec3 at; uniform vec2 box; varying vec2 uv;
void main() {
  uv = vec2(q.x + 0.5, 0.5 - q.y);
  gl_Position = mvp * vec4(at + vec3(q * box, 0.0), 1.0);
}`;
const MARK_FS = `${HEAD}
uniform sampler2D mark; uniform float alpha, spread; varying vec2 uv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec4 t = texture2D(mark, uv);
  float grain = hash(floor(uv * vec2(420.0, 160.0)));
  float a = t.a * alpha * step(spread, grain + 0.001);
  if (a < 0.01) discard;
  gl_FragColor = vec4(t.rgb, a);
}`;
