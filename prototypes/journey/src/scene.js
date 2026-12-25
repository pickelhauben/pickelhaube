/* The drawing: paper and sun, then hills and landmarks, then everything in ink points. */
function createScene(canvas, image, traveller) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no-webgl');

  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const attributes = {};
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) {
      const { name } = gl.getActiveAttrib(p, i);
      attributes[name] = gl.getAttribLocation(p, name);
    }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      uniforms[name] = gl.getUniformLocation(p, name);
    }
    return { p, attributes, uniforms };
  };
  const buffer = (data, target = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return b;
  };
  let enabled = [];
  const use = (prog, buf, layout, stride) => {
    gl.useProgram(prog.p);
    for (const l of enabled) gl.disableVertexAttribArray(l);
    enabled = [];
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (const [name, size, offset] of layout) {
      const l = prog.attributes[name];
      if (l === undefined) continue;
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, offset * 4);
      enabled.push(l);
    }
  };

  const sky = program(SKY_VS, SKY_FS);
  const land = program(LAND_VS, LAND_FS);
  const solid = program(SOLID_VS, SOLID_FS);
  const dot = program(DOT_VS, DOT_FS);
  const mark = program(MARK_VS, MARK_FS);
  const figure = program(FIGURE_VS, FIGURE_FS);
  const near = program(NEAR_VS, NEAR_FS);
  const sheetTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, sheetTexture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintNear());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  // Each place's sun comes from the side it is painted on; its light is ochre, fainter in the bay's fog.
  const LIGHT = MOOD.map((m) => unit([Math.sign(m.sun[0]) * 0.8, 0.52, 0.3]));
  const GLOW = MOOD.map((_, i) => mix3([1, 1, 1], [0.95, 0.74, 0.48], i === 4 ? 0.4 : 0.6));

  const triangle = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const quad = buffer(new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5]));
  const hills = buildLand().map((h) => ({ ...h, buffer: buffer(h.data) }));
  const marks = buildSolids().map((data) => data && { buffer: buffer(data), count: data.length / 9 });
  const index = [];
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const k = j * (COLS + 1) + i;
      index.push(k, k + 1, k + COLS + 1, k + COLS + 1, k + 1, k + COLS + 2);
    }
  const indexBuffer = buffer(new Uint16Array(index), gl.ELEMENT_ARRAY_BUFFER);

  // The traveller's layers, as traveller.cjs packed them: [box in the drawing, place in the picture].
  const figureTexture = gl.createTexture(); // 1024 square
  gl.bindTexture(gl.TEXTURE_2D, figureTexture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, traveller);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const layer = ([left, top, width, height], [u, v]) => ({
    box: [left, top, width, height],
    tile: [u / 1024, v / 1024, (width * 0.6) / 1024, (height * 0.6) / 1024],
  });
  const FIGURE = {
    body: layer([40, 70, 1020, 1080], [0, 0]),
    front: layer([390, 750, 550, 295], [0, 660]),
    leg: layer([760, 800, 225, 485], [630, 0]),
    staff: layer([915, 460, 140, 790], [780, 0]),
  };
  const mesh = [];
  for (let j = 0; j < 36; j++)
    for (let i = 0; i < 36; i++)
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) mesh.push((i + u) / 36, (j + v) / 36);
  const grid = buffer(new Float32Array(mesh));

  // Where the figure stands and how each limb is swung. Angles lean or swing forwards.
  const FIGURE_HEIGHT = 3.05; // the same person, standing or walking
  const HIP = [795, 840];
  const HAND = [1012, 560];
  const about = ([x, y], [cx, cy], angle) => {
    const s = Math.sin(angle);
    const k = Math.cos(angle);
    return [cx + k * (x - cx) + s * (y - cy), cy - s * (x - cx) + k * (y - cy)];
  };
  // Standing in the boat: a stroke every three and a half seconds, the staff for a pole.
  const boatman = (time) => {
    const beat = time * 1.75;
    const lean = 0.07 * Math.sin(beat);
    const rock = 0.028 * Math.sin(time * 1.1);
    const [x, y] = about([0.35, 0.06], [0, 0.2], rock);
    return {
      at: [x, y + Math.sin(time * 1.1) * 0.045, -7],
      lean: lean + rock,
      unit: FIGURE_HEIGHT / 1190,
      legs: [{ turn: 0, shift: [0, 0] }, { turn: -0.6, shift: [0, 0] }],
      staff: { turn: -0.08 + 0.17 * Math.sin(beat + 1.2), stretch: 1.4, shift: [0, 0] },
    };
  };
  // On the road: the two legs take turns, and the pose at beat 0 is the drawing itself.
  const walker = (time, camX) => {
    const beat = time * 3.6 + camX * 1.5 * (facing < 0 ? -1 : 1);
    const leg = (side) => {
      const angle = -0.19 + side * 0.37 * Math.cos(beat); // from upright
      return { turn: angle - 0.18, shift: [0, -42 * Math.max(0, -side * Math.sin(beat))] }; // the drawn leg is at 0.18
    };
    return {
      at: [0, 0.02 + 0.035 * Math.sin(beat) ** 2, -6.5],
      lean: 0,
      unit: FIGURE_HEIGHT / 1190,
      legs: [leg(1), leg(-1)],
      staff: { turn: 0.11 * Math.sin(beat), stretch: 1, shift: [0, -26 * Math.max(0, Math.cos(beat))] },
    };
  };

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  const pot = document.createElement('canvas');
  pot.width = 1024;
  pot.height = 512;
  pot.getContext('2d').drawImage(image, 0, 0, 1024, 512);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pot);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  let W = 1;
  let H = 1;
  let portrait = false;
  let layout = '';
  let name = null;
  let points = null; // { flights, still, traveller }
  const maxSize = Math.min(220, gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]);
  let quality = 1; // lowered when frames come too slowly

  const batch = (data) => ({ buffer: buffer(data), count: data.length / STRIDE });

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.75 : 1.5) * quality;
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (w === W && h === H) return;
    W = canvas.width = w;
    H = canvas.height = h;
    // On a phone the camera stands further back and looks wider, so it gets its own layout,
    // and so does a screen too short for the header and the name together.
    const shape = W < H ? 'tall' : innerHeight < 520 ? 'short' : 'wide';
    if (points && shape === layout) return;
    layout = shape;
    portrait = shape === 'tall';
    name = {
      tall: { x: 0, y: 10.6, z: -18, w: 13 },
      short: { x: -0.5, y: 7.7, z: -18, w: 11 },
      wide: { x: -3.2, y: 10, z: -18, w: 14.5 },
    }[shape];
    name.h = name.w * (image.height / image.width);
    const small = portrait || Math.min(innerWidth, innerHeight) < 600;
    const random = seeded(7);
    const ground = STOPS.map((_, i) => dabs(random, i, small ? 8000 : 17000));
    if (points) for (const b of [...points.flights, ...points.still, points.traveller]) gl.deleteBuffer(b.buffer);
    points = {
      flights: [0, 1, 2, 3, 4].map((seg) => batch(buildFlight(seg, image, small, name, ground))),
      still: buildStill(portrait, small).map(batch),
      traveller: batch(buildTraveller(small)),
    };
  }

  // A tall screen sees less to the sides, so it turns towards the landmark.
  const LEAN = [0, -4.5, 2.5, 0, 0, 0];

  function view(now) {
    const { seg, t, flight } = now;
    const camX = now.camX + (portrait ? lerp(LEAN[seg], LEAN[seg + 1], smooth(0, 1, t)) : 0);
    const sea = Math.sin(Math.PI * flight[2]);
    const hop = Math.sin(Math.PI * t);
    const fov = ((portrait ? 58 : 42) * Math.PI) / 180;
    // A slight rise between places, more over the open sea; the heading never swings.
    const eye = [camX, (portrait ? 4.2 : 3.6) + sea * 0.9 + (seg === 2 ? 0 : hop * 0.3), portrait ? 19 : 15];
    const at = [camX + hop * 0.5, portrait ? 3.2 : 4.3, -20];
    const mvp = multiply(perspective(fov, W / H, 0.5, 400), lookAt(eye, at));
    return { camX, eye, at, mvp, fov };
  }

  function project(m, p) {
    const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
    const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
    const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [((x / w) * 0.5 + 0.5) * W, ((y / w) * 0.5 + 0.5) * H];
  }

  function moodAt(seg, t) {
    const k = smooth(0.2, 0.8, t);
    const a = MOOD[seg];
    const b = MOOD[seg + 1];
    return {
      paper: mix3(a.paper, b.paper, k),
      ink: mix3(a.ink, b.ink, k),
      disc: mix3(a.disc, b.disc, k),
      sun: a.sun.map((v, i) => lerp(v, b.sun[i], k)),
    };
  }

  let facing = 1; // the way the traveller looks: 1 onwards, -1 back
  function draw(progress, intro, time, face = 1) {
    facing = face;
    resize();
    const now = moment(progress);
    const { seg, t, flight } = now;
    const { camX, eye, at, mvp, fov } = view(now);
    const mood = moodAt(seg, t);
    const common = (prog) => {
      gl.uniform2f(prog.uniforms.res, W, H);
      gl.uniform3fv(prog.uniforms.paper, mood.paper);
    };
    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    // Paper, and the sun behind everything: its place and colour belong to each chapter.
    use(sky, triangle, [['p', 2, 0]], 2);
    common(sky);
    const [dx, high, size, strength] = mood.sun;
    const sunAt = project(mvp, [camX + dx * (portrait ? 0.32 : 1), portrait ? high * 1.45 + 3 : layout === 'short' ? high * 0.72 : high, -150]);
    gl.uniform3f(sky.uniforms.sun, sunAt[0], sunAt[1], Math.min(H, W * 1.5) * size);
    gl.uniform3fv(sky.uniforms.discTone, mood.disc);
    gl.uniform1f(sky.uniforms.sunAlpha, strength * smooth(0, 0.6, intro));
    gl.uniform1f(sky.uniforms.horizon, project(mvp, [camX, eye[1], -1000])[1]);
    gl.uniform1f(sky.uniforms.water, 1 - smooth(0.3, 0.9, flight[4])); // none in the desert
    gl.uniform3fv(sky.uniforms.air, mix3(MOOD[seg].air, MOOD[seg + 1].air, smooth(0.2, 0.8, t)));
    gl.uniform1f(sky.uniforms.time, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // A landmark part-way in or out lays down its depth first, then one even see-through coat,
    // so its own far walls never show through its near ones.
    function landmarks(mirror, fading) {
      marks.forEach((m, place) => {
        if (!m || reveal[place] < 0.001 || reveal[place] < 0.999 !== fading || (mirror && place === 5)) return;
        use(solid, m.buffer, [['pos', 3, 0], ['nor', 3, 3], ['col', 3, 6]], 9);
        common(solid);
        gl.uniformMatrix4fv(solid.uniforms.mvp, false, mvp);
        gl.uniform3fv(solid.uniforms.eye, eye);
        gl.uniform3fv(solid.uniforms.haze, MOOD[place].air);
        gl.uniform1f(solid.uniforms.mirror, mirror);
        gl.uniform1f(solid.uniforms.time, time);
        gl.uniform1f(solid.uniforms.reveal, reveal[place]);
        gl.uniform3fv(solid.uniforms.light, LIGHT[place]);
        gl.uniform3fv(solid.uniforms.glow, GLOW[place]);
        gl.uniform1f(solid.uniforms.lay, 0);
        // In the desert everything upright throws a long shadow. Writing depth keeps
        // overlapping parts from darkening twice.
        if (place === 5 && !mirror && !fading) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.uniform1f(solid.uniforms.lay, 1);
          gl.drawArrays(gl.TRIANGLES, 0, m.count);
          gl.uniform1f(solid.uniforms.lay, 0);
          gl.disable(gl.BLEND);
        }
        if (!fading) return gl.drawArrays(gl.TRIANGLES, 0, m.count);
        gl.disable(gl.BLEND);
        gl.depthMask(true);
        gl.colorMask(false, false, false, false);
        gl.drawArrays(gl.TRIANGLES, 0, m.count);
        gl.colorMask(true, true, true, true);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthFunc(gl.LEQUAL); // the same surface again
        gl.drawArrays(gl.TRIANGLES, 0, m.count);
        gl.depthFunc(gl.LESS);
        gl.disable(gl.BLEND);
        gl.depthMask(true);
      });
    }

    function travellers(mvp, camX, time, [boat, walk]) {
      const beside = camX + (portrait ? 1.6 : 4.6);
      use(figure, grid, [['q', 2, 0]], 2);
      const u = figure.uniforms;
      gl.uniformMatrix4fv(u.mvp, false, mvp);
      gl.uniform1i(u.mark, 0);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.face, facing);
      gl.bindTexture(gl.TEXTURE_2D, figureTexture);
      // [how visible, pose, 1 = its reflection, 2 = its shadow]: the doubles first
      const boating = boat > 0.005 && boatman(time);
      const walking = walk > 0.005 && walker(time, camX);
      for (const [alpha, pose, cast] of [[boat, boating, 1], [walk, walking, 2], [boat, boating, 0], [walk, walking, 0]]) {
        if (!pose) continue;
        gl.depthMask(cast === 2);
        gl.uniform1f(u.lay, cast);
        gl.uniform3f(u.at, beside + pose.at[0], pose.at[1], pose.at[2]);
        gl.uniform1f(u.lean, pose.lean);
        gl.uniform1f(u.unit, pose.unit);
        gl.uniform1f(u.alpha, alpha);
        const draw = (part, { turn = 0, stretch = 1, shift = [0, 0] } = {}, pivot = HIP, wind = 0) => {
          gl.uniform4fv(u.box, part.box);
          gl.uniform4fv(u.tile, part.tile);
          gl.uniform2fv(u.pivot, pivot);
          gl.uniform2fv(u.shift, shift);
          gl.uniform1f(u.turn, turn);
          gl.uniform1f(u.stretch, stretch);
          gl.uniform1f(u.wind, wind);
          gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 2);
        };
        // back to front: staff, cape and body, both legs, then the coat over their tops
        draw(FIGURE.staff, pose.staff, HAND);
        draw(FIGURE.body, {}, HIP, 1);
        draw(FIGURE.leg, pose.legs[1]);
        draw(FIGURE.leg, pose.legs[0]);
        draw(FIGURE.front, {}, HIP, 1);
      }
      gl.depthMask(false);
    }

    // Hills and landmarks: reflections first, then the things themselves over them.
    gl.enable(gl.DEPTH_TEST);
    const reveal = now.reveal.map((v) => v * smooth(0.05, 1, intro));
    for (const mirror of [1, 0]) {
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      for (const hill of hills) {
        const place = hill.place;
        if (reveal[place] < 0.001 || Math.abs(hill.x - camX) > 190 || (mirror && place === 5)) continue; // no reflections in a desert
        use(land, hill.buffer, [['pos', 3, 0], ['nor', 3, 3], ['form', 2, 6]], 8);
        common(land);
        gl.uniformMatrix4fv(land.uniforms.mvp, false, mvp);
        gl.uniform3fv(land.uniforms.eye, eye);
        gl.uniform3fv(land.uniforms.ink, MOOD[place].land || MOOD[place].ink);
        gl.uniform3fv(land.uniforms.haze, MOOD[place].air);
        gl.uniform1f(land.uniforms.mirror, mirror);
        gl.uniform1f(land.uniforms.time, time);
        gl.uniform1f(land.uniforms.reveal, reveal[place]);
        gl.uniform1f(land.uniforms.seed, hill.seed);
        gl.uniform1f(land.uniforms.rock, hill.rock);
        gl.uniform3fv(land.uniforms.light, LIGHT[place]);
        gl.uniform3fv(land.uniforms.glow, GLOW[place]);
        gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
      }
      landmarks(mirror, false);
      if (mirror) landmarks(mirror, true);
    }

    // Points: hidden by whatever is nearer, but never hiding one another.
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const near = points.still.filter((_, i) => Math.abs(STOPS[i] - camX) < 125);
    for (const b of [points.flights[seg], null, ...near, 'travellers', points.traveller]) {
      if (b === 'travellers') {
        travellers(mvp, camX, time, [1 - smooth(0.2, 0.6, flight[4]), smooth(0.5, 0.9, flight[4])]);
        continue;
      }
      if (!b) {
        landmarks(0, true);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        continue;
      }
      use(dot, b.buffer, [['a', 3, 0], ['b', 3, 3], ['c', 3, 6], ['look', 4, 9], ['kind', 3, 13]], STRIDE);
      common(dot);
      const u = dot.uniforms;
      gl.uniformMatrix4fv(u.mvp, false, mvp);
      gl.uniform3fv(u.ink, mood.ink);
      gl.uniform1f(u.flight, t);
      gl.uniform4fv(u.stroke, STROKE[seg]);
      gl.uniform1f(u.intro, intro);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.camX, camX);
      gl.uniform1f(u.focal, H / 2 / Math.tan(fov / 2));
      gl.uniform1f(u.focus, portrait ? 34 : 30);
      gl.uniform1f(u.maxSize, maxSize);
      gl.uniform1f(u.boatX, camX + (portrait ? 1.6 : 4.6));
      gl.uniform1f(u.boat, 1 - smooth(0.2, 0.6, flight[4]));
      gl.uniform1f(u.walk, smooth(0.5, 0.9, flight[4]));
      gl.drawArrays(gl.POINTS, 0, b.count);
    }

    // The name, as brushed: at the start of the road, and again where it has reached.
    const brushed = [
      [STOPS[0], smooth(0.35, 1, intro) * (1 - smooth(0.04, 0.16, flight[0])), smooth(0, 0.16, flight[0])],
      [STOPS[5], smooth(0.8, 0.98, flight[4]) * smooth(0.35, 1, intro), 1 - smooth(0.76, 0.99, flight[4])],
    ];
    for (const [x, fade, spread] of brushed) {
      if (fade < 0.005) continue;
      gl.disable(gl.DEPTH_TEST);
      use(mark, quad, [['q', 2, 0]], 2);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniformMatrix4fv(mark.uniforms.mvp, false, mvp);
      gl.uniform3f(mark.uniforms.at, x + name.x, name.y, name.z);
      gl.uniform2f(mark.uniforms.box, name.w, name.h);
      gl.uniform1f(mark.uniforms.alpha, Math.min(1, fade * 1.15));
      gl.uniform1f(mark.uniforms.spread, spread);
      gl.uniform1i(mark.uniforms.mark, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    drawNear(reveal, { camX, eye, at, fov, mvp }, mood, time); // nearest of all, over everything
    return mood.paper;
  }

  function drawNear(reveal, { camX, eye, at, fov, mvp }, mood, time) {
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    use(near, quad, [['q', 2, 0]], 2);
    const u = near.uniforms;
    gl.bindTexture(gl.TEXTURE_2D, sheetTexture);
    gl.uniformMatrix4fv(u.mvp, false, mvp);
    gl.uniform1i(u.mark, 0);
    gl.uniform1f(u.time, time);
    gl.uniform3fv(u.paper, mood.paper);
    const pixel = W / (canvas.clientWidth || W); // canvas pixels to one CSS pixel
    gl.uniform1f(u.pixel, pixel);
    gl.uniform1f(u.ceiling, canvas.dataset.bare ? H * 2 : H - 112 * pixel); // no header on a still
    for (const [place, shape, across, up, z, height, flip] of NEAR[portrait ? 'tall' : 'wide']) {
      const home = STOPS[place] + (portrait ? LEAN[place] : 0);
      // gone before its cut edge could drift into the open
      const alpha = reveal[place] * (1 - smooth(4, 11, Math.abs(camX - home)));
      if (alpha < 0.005) continue;
      const away = eye[2] - z;
      const half = away * Math.tan(fov / 2);
      const middle = eye[1] + ((at[1] - eye[1]) * away) / (eye[2] - at[2]);
      // Held near the edge it was composed for while the camera rests, then swept past.
      const x = home + clamp(camX - home, -3.5, 3.5) * 0.65;
      gl.uniform3f(u.at, x + across * half * (W / H), middle + up * half, z);
      gl.uniform1f(u.size, height * half * 2);
      gl.uniform1f(u.shape, shape);
      gl.uniform1f(u.flip, flip);
      gl.uniform1f(u.alpha, alpha * (place === 5 ? 0.92 : 0.86));
      gl.uniform1f(u.soft, 0.6 + Math.max(0, z - 2) * 0.28);
      gl.uniform3fv(u.ink, MOOD[place].ink);
      gl.uniform3fv(u.haze, MOOD[place].air);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }
  return {
    draw,
    quality: () => quality,
    setQuality: (q) => (quality = q),
  };
}
