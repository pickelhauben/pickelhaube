// One turning sheet of paper, drawn with WebGL over the resting pages.
// The sheet is a grid hinged on the spine. Every row bends along its length, so the free edge
// leads and the paper rolls after it. At the start and the end it lies exactly flat, which is
// where the page's own HTML takes over again.
const NU = 48;
const NV = 14;
const CAMERA = 3400; // px from the eye to the table
const ROLL = 0.62; // how far the free edge runs ahead of the spine
const CORNER = 0.2; // how far the held corner runs ahead of the other one
const LIGHT = [-0.36, -0.42, 0.83];

const clamp = (x) => Math.min(1, Math.max(0, x));
const angle = (u, v, t, held) => {
  const p = clamp(t * (1 + ROLL + CORNER) - ROLL * (1 - u) - CORNER * (v - held) ** 2);
  return Math.PI * p * p * (3 - 2 * p);
};

const VERTEX = `
attribute vec3 p; attribute vec3 n; attribute vec2 uv;
uniform vec2 half_; uniform vec2 shift; uniform vec3 fall;
varying vec2 t; varying vec3 m;
void main(){
  vec3 q = p;
  // A shadow is the same sheet laid flat on the table, pushed away from the light by its height.
  if (fall.z > 0.) q = vec3(p.xy + fall.xy * p.z, 0.);
  t = uv; m = n;
  float w = 1. - q.z / ${CAMERA.toFixed(1)};
  gl_Position = vec4((q.x + shift.x) / half_.x, -(q.y + shift.y) / half_.y, -q.z / 4000. * w, w);
}`;
const FRAGMENT = `
precision mediump float;
varying vec2 t; varying vec3 m;
uniform sampler2D page; uniform float side; uniform float dark;
const vec3 L = vec3(${LIGHT.join(',')});
void main(){
  if (dark > 0.) { gl_FragColor = vec4(0., 0., 0., dark); return; }
  vec3 n = normalize(m) * side;
  float lit = clamp(dot(n, L) / L.z, 0., 1.12);
  float shade = lit < 1. ? 1. - .62 * (1. - lit) : 1. + .5 * (lit - 1.);
  vec3 c = texture2D(page, vec2(side > 0. ? t.x : 1. - t.x, t.y)).rgb * shade;
  // Photo paper has a soft sheen where it bends, and none where it lies flat.
  float sheen = pow(max(dot(n, normalize(L + vec3(0., 0., 1.))), 0.), 24.) * (1. - n.z) * .5;
  gl_FragColor = vec4(c + sheen, 1.);
}`;

export function createCurl(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const at = Object.fromEntries(
    ['half_', 'shift', 'fall', 'page', 'side', 'dark'].map((n) => [
      n,
      gl.getUniformLocation(program, n),
    ]),
  );

  const count = (NU + 1) * (NV + 1);
  const data = new Float32Array(count * 8);
  const index = [];
  for (let j = 0; j < NV; j++)
    for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i;
      const b = a + NU + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
  [
    ['p', 3, 0],
    ['n', 3, 12],
    ['uv', 2, 24],
  ].forEach(([name, size, offset]) => {
    const spot = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(spot);
    gl.vertexAttribPointer(spot, size, gl.FLOAT, false, 32, offset);
  });
  const textures = [0, 1].map((unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    return unit;
  });
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let box = null;
  /** Bend the grid. t: 0 lies on the right, 1 on the left. forward: which edge was picked up. */
  function shape(t, held, forward) {
    const { w, h } = box;
    const step = w / NU;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV;
      let x = 0;
      let z = 0;
      for (let i = 0; i <= NU; i++) {
        const u = i / NU;
        if (i) {
          const mid = u - 0.5 / NU;
          const a = forward ? angle(mid, v, t, held) : Math.PI - angle(mid, v, 1 - t, held);
          x += Math.cos(a) * step;
          z += Math.sin(a) * step;
        }
        data.set([x, (v - 0.5) * h, z], (j * (NU + 1) + i) * 8);
        data.set([u, v], (j * (NU + 1) + i) * 8 + 6);
      }
    }
    const read = (i, j, k) => data[(j * (NU + 1) + i) * 8 + k];
    for (let j = 0; j <= NV; j++)
      for (let i = 0; i <= NU; i++) {
        const [i0, i1] = [Math.max(0, i - 1), Math.min(NU, i + 1)];
        const [j0, j1] = [Math.max(0, j - 1), Math.min(NV, j + 1)];
        const [ax, ay, az] = [0, 1, 2].map((k) => read(i1, j, k) - read(i0, j, k));
        const [bx, by, bz] = [0, 1, 2].map((k) => read(i, j1, k) - read(i, j0, k));
        const n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
        const l = Math.hypot(...n) || 1;
        data.set([n[0] / l, n[1] / l, n[2] / l], (j * (NU + 1) + i) * 8 + 3);
      }
  }

  return {
    /** The page size, how far the spine sits from the middle of the canvas, and pixels per CSS px. */
    fit({ width, height, w, h, shift, rise, scale }) {
      box = { width, height, w, h, shift, rise };
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.half_, width / 2, height / 2);
      gl.uniform2f(at.shift, shift, -rise);
    },
    /** front faces up while the sheet lies on the right, back while it lies on the left. */
    pages(front, back) {
      [front, back].forEach((image, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      });
    },
    draw(t, held, forward) {
      const { width, height, w, h, shift, rise } = box;
      shape(t, held, forward);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // The shadow, kept on the paper: a few faint copies further and further from the light.
      const px = canvas.width / width;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(
        Math.max(0, (width / 2 + shift - w) * px),
        ((height - h) / 2 + rise) * px,
        2 * w * px,
        h * px,
      );
      gl.disable(gl.CULL_FACE);
      gl.uniform1f(at.dark, 0.022);
      for (let i = 0; i < 22; i++) {
        const far = 0.06 + i * 0.034;
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniform3f(at.fall, far * (forward ? 0.8 : 1), far * 0.7, 1);
        gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(at.dark, 0);
      gl.uniform3f(at.fall, 0, 0, 0);
      gl.enable(gl.CULL_FACE);
      textures.forEach((unit) => {
        gl.cullFace(unit ? gl.FRONT : gl.BACK);
        gl.uniform1i(at.page, unit);
        gl.uniform1f(at.side, unit ? -1 : 1);
        gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
      });
    },
    lost: () => gl.isContextLost(),
  };
}

/** Where the free edge is for a given t, in page widths from the spine: 1 at rest, -1 turned. */
export function edge(t, held, forward) {
  let x = 0;
  for (let i = 0; i < NU; i++) {
    const u = (i + 0.5) / NU;
    x += Math.cos(forward ? angle(u, held, t, held) : Math.PI - angle(u, held, 1 - t, held));
  }
  return x / NU;
}
/** The t that puts the free edge at x, so the paper stays under the finger. */
export function reach(x, held, forward) {
  let [low, high] = [0, 1];
  for (let i = 0; i < 16; i++) {
    const t = (low + high) / 2;
    if (edge(t, held, forward) > x) low = t;
    else high = t;
  }
  return (low + high) / 2;
}
