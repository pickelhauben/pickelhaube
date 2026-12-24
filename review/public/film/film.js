/*
  The opening film: two names, one stage.

  A bow is drawn in the dark. The arrow flies, the desert comes up (the cut from
  Lawrence of Arabia, with an arrow for the match) and the shot lands on the name:
  each arrow changes "Lawrence". The bow is the left half of 張. At the end it
  turns into 弓, the arrow writes 長, and the two names settle together.

  Everything is drawn by one function, render(t), from the time t in
  milliseconds, so any moment can be drawn on its own. The film plays once per
  visit; "Replay film" plays it again.
*/
(() => {
  const film = document.querySelector('.film');
  if (!film) return;
  const $ = (selector) => film.querySelector(selector);

  const END = 12000; // length of the film
  const SEEN = 'film-seen';
  const FLIGHT = 240; // how long an arrow takes to arrive

  // ---- Small maths helpers ------------------------------------------------
  const clamp = (x) => Math.max(0, Math.min(1, x));
  /** 0 before `from`, 1 after `to`, and in between while t is between them. */
  const span = (t, from, to) => clamp((t - from) / (to - from));
  const smooth = (x) => x * x * (3 - 2 * x);
  const lerp = (a, b, x) => a + (b - a) * x;
  /** Fades in over `fade` ms from `from`, and out again ending at `to`. */
  const during = (t, from, to, fade = 200) =>
    Math.min(span(t, from, from + fade), 1 - span(t, to - fade, to));

  // ---- The story ----------------------------------------------------------
  // Each shot: when the draw starts, and when the arrow is loosed.
  const SHOTS = [
    [150, 1200],
    [1700, 2100],
    [4800, 5150],
    [5600, 5950],
    [6400, 6750],
    [7200, 7600],
  ];
  const hit = (i) => SHOTS[i][1] + FLIGHT;

  // [start time, name, struck by an arrow?]
  const ELSEWHERE = [
    'Laurence',
    'Laurens',
    'Laurent',
    'Lorenz',
    'Laurenz',
    'Lars',
    'Lauri',
    'Llorenç',
    'Lourenço',
    'Lavrentios',
    'Lőrinc',
    'Wawrzyniec',
  ];
  const NAMES = [
    [hit(0), 'Lawrence', true],
    ...ELSEWHERE.map((name, i) => [hit(1) + i * 200, name, i === 0]),
    [hit(2), 'Laurentius', true],
    [hit(3), 'Lorenzo', true],
    [hit(4), 'Lawrencio', true],
    [hit(5), 'Lawrence', true],
  ];

  // ---- The parts on the stage ---------------------------------------------
  const stage = $('.film-stage');
  const night = $('.night');
  const painting = $('.painting');
  const photo = $('.photo');
  const action = $('.action');
  const desert = $('.desert');
  const board = $('.board');
  const shade = $('.shade');
  const archer = $('#archer');
  const limb = $('#limb');
  const limbInk = $('#limb-ink');
  const flecks = $('#limb-flecks');
  const string = $('#string');
  const arrow = $('#arrow');
  const trail = $('#trail');
  const burst = $('#burst');
  const family = $('#family');
  const gong = $('#gong');
  const chang = $('#chang');
  const given = $('#given');
  const written = $('#written');
  const seal = $('#seal');
  const clerk = $('#clerk');
  const sealLines = seal.querySelectorAll('path');
  const clerkLines = clerk.querySelectorAll('path');
  const strokes = [...film.querySelectorAll('#writing path')];

  const tiles = Array.from({ length: Math.max(...NAMES.map(([, n]) => n.length)) }, () => {
    const tile = document.createElement('span');
    tile.className = 'tile';
    tile.innerHTML =
      '<span class="half top"><span></span></span><span class="half bottom"><span></span></span>' +
      '<span class="flap top"><span></span></span><span class="flap bottom"><span></span></span>';
    board.append(tile);
    const [top, bottom, falling, landing] = tile.children;
    return { tile, top: top.firstChild, bottom: bottom.firstChild, falling, landing };
  });

  // ---- Where things stand, for this screen --------------------------------
  // Wide screens: the name on the left, the bow on the right, arrows fly left.
  // Tall screens: the name above, the bow below, arrows fly up.
  let G = null;
  function layout() {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const tall = H > W * 1.1;
    film.classList.toggle('tall', tall);
    action.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const bowSize = tall ? Math.min(W * 0.78, H * 0.4) : Math.min(H * 0.68, W * 0.38);
    const E = tall ? Math.min((W * 0.8) / 3, H * 0.14) : Math.min(H * 0.2, (W * 0.6) / 3);
    G = {
      W,
      H,
      tall,
      k: bowSize / 504,
      bow: tall ? [W * 0.5, H * 0.7] : [W * 0.76, H * 0.5],
      name: tall ? [W * 0.5, H * 0.24] : [W * 0.29, H * 0.5],
      nameWidth: tall ? W * 0.92 : W * 0.45,
      nameSize: tall ? Math.min(H * 0.08, 80) : Math.min(H * 0.13, 92),
      // The finished title: the name above, 張郡科 below it.
      endName: [W * 0.5, H * (tall ? 0.38 : 0.36)],
      endSize: tall ? Math.min((W * 0.92) / 8, 62) : Math.min(H * 0.14, (W * 0.8) / 8, 100),
      E,
      // Big 張, standing where the bow was; then small, under the name.
      big: place(tall ? [W * 0.5, H * 0.7] : [W * 0.76, H * 0.5], bowSize * 0.95),
      small: { s: E / 1000, x: W / 2 - E * 1.52, y: H * (tall ? 0.56 : 0.66) - (E / 1000) * 530 },
    };
    shade.style.width = shade.style.height = bowSize * 1.5 + 'px';
    for (const [el, w, h] of [
      [seal, 0.7, 0.9],
      [clerk, 0.9, 0.7],
    ]) {
      el.setAttribute('x', G.bow[0] - (bowSize * w) / 2);
      el.setAttribute('y', G.bow[1] - (bowSize * h) / 2);
      el.setAttribute('width', bowSize * w);
      el.setAttribute('height', bowSize * h);
    }
  }
  /** Put the character 張, drawn in a 1000 unit square, at a point and size. */
  function place([cx, cy], size) {
    const s = size / 900;
    return { s, x: cx - s * 550, y: cy - s * 530 };
  }

  // ---- The bow and the arrow ----------------------------------------------
  // The bow is worked out from its centre line: a grip, two limbs that bend as
  // the string is drawn, and two ears that curl forward, like a Qing bow.
  const bezier = (p0, p1, p2, p3, u) => {
    const v = 1 - u;
    return [0, 1].map(
      (i) => v * v * v * p0[i] + 3 * v * v * u * p1[i] + 3 * v * u * u * p2[i] + u * u * u * p3[i],
    );
  };
  /** A point on the upper limb. u runs from the grip (0) to the tip (1). */
  function upper(u, draw) {
    const p =
      u < 0.74
        ? bezier([0, 0], [0, -84], [26, -150], [96, -204], u / 0.74)
        : bezier([96, -204], [124, -226], [108, -246], [72, -256], (u - 0.74) / 0.26);
    return [p[0] * (1 + 0.5 * draw), p[1] * (1 - 0.07 * draw)];
  }
  const HALF = 100;
  /** 400 points round the outline, in the bow's own coordinates. */
  function outline(draw) {
    const spine = [];
    for (let i = 0; i < HALF * 2; i++) {
      const v = (i / (HALF * 2 - 1)) * 2 - 1; // -1 top tip, 0 grip, 1 bottom tip
      const u = Math.abs(v);
      const [x, y] = upper(u, draw);
      const width = 8 + 17 * (1 - u) + (u < 0.1 ? 7 : 0);
      spine.push([x, v < 0 ? y : -y, width / 2]);
    }
    const side = (sign) =>
      spine.map(([x, y, half], i) => {
        const a = spine[Math.max(0, i - 1)];
        const b = spine[Math.min(spine.length - 1, i + 1)];
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [
          x - (sign * half * (b[1] - a[1])) / length,
          y + (sign * half * (b[0] - a[0])) / length,
        ];
      });
    return side(1).concat(side(-1).reverse());
  }
  /** From the bow's coordinates to the stage. angle 90 turns it to shoot upward. */
  function toStage([x, y], angle) {
    const r = (angle * Math.PI) / 180;
    return [
      G.bow[0] + G.k * (x * Math.cos(r) - y * Math.sin(r)),
      G.bow[1] + G.k * (x * Math.sin(r) + y * Math.cos(r)),
    ];
  }
  const path = (points) =>
    'M' + points.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join('L') + 'Z';

  // Which point of 弓 each point of the bow moves to. Worked out once.
  let letter = null;
  function measure() {
    const length = written.getTotalLength();
    const to = Array.from({ length: 400 }, (_, i) => written.getPointAtLength((length * i) / 400));
    const pick = (test) => to.reduce((best, p, i) => (test(p, to[best]) ? i : best), 0);
    const top = pick((p, b) => p.x < 145 && p.y > b.y);
    const tip = pick((p, b) => p.x < 130 && p.y < b.y);
    const side = (tip - top + 400) % 400;
    letter = to.map((_, i) => {
      const offset = i < 200 ? (side * i) / 200 : side + ((400 - side) * (i - 200)) / 200;
      const p = to[(top + Math.round(offset)) % 400];
      return [p.x, 875 - p.y]; // the font counts upwards
    });
  }

  /** The arrow, placed by its point. angle 0 points left, 90 points up. */
  function setArrow([x, y], angle, scale, opacity, tail = 0) {
    arrow.style.opacity = opacity;
    if (!opacity) return;
    arrow.setAttribute('transform', `translate(${x} ${y}) rotate(${angle}) scale(${scale})`);
    trail.setAttribute('width', tail / scale);
    trail.style.opacity = tail ? 1 : 0;
  }

  /** The point an arrow strikes: the near edge of the name. */
  function target(word) {
    const size = nameSize(word, 0);
    return G.tall
      ? [G.name[0], G.name[1] + size * 0.62]
      : [G.name[0] + word.length * size * 0.49, G.name[1]];
  }

  let bowShape = '';
  function drawArcher(t) {
    const shot = SHOTS.findLastIndex(([start]) => t >= start - 150);
    const [start, loose] = SHOTS[Math.max(0, shot)];
    const after = t - loose;
    let draw = 0;
    if (t < loose) draw = smooth(span(t, start, loose - 120));
    else if (after < 400) draw = -0.28 * Math.exp(-after / 90) * Math.sin(after / 24);

    // Tall screens: the bow stands upright again before it turns into 弓.
    const angle = G.tall ? 90 * (1 - smooth(span(t, 7900, 8200))) : 0;
    const morph = smooth(span(t, 8100, 8750));
    const opacity = t < 4000 ? during(t, 60, 2750, 250) : span(t, 4550, 4850);

    const key = [Math.max(0, draw).toFixed(3), angle.toFixed(1), morph.toFixed(3), G.W, G.H].join();
    if (opacity && key !== bowShape) {
      bowShape = key;
      let points = outline(Math.max(0, draw)).map((p) => toStage(p, angle));
      if (morph > 0) {
        if (!letter) measure();
        const { s, x, y } = G.big;
        points = points.map(([px, py], i) => [
          lerp(px, x + s * letter[i][0], morph),
          lerp(py, y + s * letter[i][1], morph),
        ]);
      }
      const shape = path(points);
      limb.setAttribute('d', shape);
      flecks.setAttribute('d', shape);
      limbInk.setAttribute('d', shape);
    }
    limbInk.style.opacity = span(t, 8550, 8800);
    archer.style.opacity = t < 8850 ? opacity : 0;

    const nock = [lerp(96, 250, draw), 0];
    const [top, bottom] = [upper(0.74, Math.max(0, draw)), upper(0.74, Math.max(0, draw))];
    bottom[1] = -bottom[1];
    const [a, b, c] = [top, draw < 0 ? [96 + draw * 60, 0] : nock, bottom].map((p) =>
      toStage(p, angle),
    );
    string.setAttribute('d', `M${a}L${b}L${c}`);
    string.style.opacity = 1 - span(t, 7900, 8150);

    // A small push in on the first draw, released with the arrow.
    const close = 1 + 0.22 * (1 - smooth(span(t, 1150, 1700)));
    const [cx, cy] = G.bow;
    for (const el of [archer]) {
      el.setAttribute(
        'transform',
        `translate(${cx} ${cy}) scale(${close}) translate(${-cx} ${-cy})`,
      );
    }

    drawArrow(t, shot, nock, close);
    drawBurst(t);
  }

  /** A short spark where each arrow lands, facing back the way it came. */
  function drawBurst(t) {
    const shot = SHOTS.findLastIndex((_, i) => t >= hit(i));
    const since = shot < 0 ? Infinity : t - hit(shot);
    burst.style.opacity = since < 260 ? 1 - since / 260 : 0;
    if (since >= 260) return;
    const [x, y] = target(NAMES.find(([at]) => at >= hit(shot))[1]);
    const grow = (0.6 + since / 260) * G.k;
    burst.setAttribute(
      'transform',
      `translate(${x} ${y}) rotate(${G.tall ? 90 : 0}) scale(${grow})`,
    );
  }

  function drawArrow(t, shot, nock, close) {
    const dir = G.tall ? [0, -1] : [-1, 0];
    const angle = G.tall ? 90 : 0;
    // 4. Writing 長: the arrow is the brush.
    if (t >= 8750 && t < 9950) {
      const each = span(t, 8800, 9850) * strokes.length;
      const i = Math.min(strokes.length - 1, Math.floor(each));
      const done = clamp(each - i);
      const length = strokes[i].getTotalLength();
      const here = strokes[i].getPointAtLength(length * done);
      const back = strokes[i].getPointAtLength(Math.max(0, length * done - 24));
      const on = strokes[i].getPointAtLength(Math.min(length, length * done + 24));
      const heading = (Math.atan2(on.y - back.y, on.x - back.x) * 180) / Math.PI - 180;
      const { s, x, y } = G.big;
      return setArrow(
        [x + s * here.x, y + s * here.y],
        heading,
        G.k * 0.5,
        1 - span(t, 9850, 9950),
      );
    }
    if (shot < 0 || t >= 8750) return setArrow([0, 0], 0, 1, 0);
    const [start, loose] = SHOTS[shot];
    const word = NAMES.find(([at]) => at >= loose + FLIGHT)[1];
    const nocked = toStage([nock[0] - 350, 0], angle);
    const from = toStage([250 - 350, 0], angle);
    const to = target(word);
    if (t < loose) {
      const [cx, cy] = G.bow;
      const zoomed = [cx + (nocked[0] - cx) * close, cy + (nocked[1] - cy) * close];
      return setArrow(zoomed, angle, G.k * close, span(t, start - 150, start));
    }
    const flown = span(t, loose, loose + FLIGHT);
    if (flown < 1) {
      const u = flown ** 1.25;
      const here = [lerp(from[0], to[0], u), lerp(from[1], to[1], u)];
      const travelled = Math.hypot(here[0] - from[0], here[1] - from[1]);
      return setArrow(here, angle, G.k, 1, Math.min(travelled, 220));
    }
    // Stuck for a moment, quivering, then gone.
    const since = t - loose - FLIGHT;
    const quiver = 3 * Math.exp(-since / 80) * Math.sin(since / 12);
    setArrow(
      [to[0] + dir[0] * 4, to[1] + dir[1] * 4],
      angle + quiver,
      G.k,
      1 - span(since, 110, 230),
    );
  }

  // ---- The name -------------------------------------------------------------
  const put = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };
  function nameSize(word, settle) {
    const size = Math.min(G.nameWidth / (word.length * 0.99), G.nameSize);
    return lerp(size, G.endSize, settle);
  }

  function drawName(t) {
    const i = NAMES.findLastIndex(([start]) => t >= start);
    if (i < 0) {
      board.style.opacity = 0;
      return;
    }
    const [start, word, struck] = NAMES[i];
    const before = i ? NAMES[i - 1][1] : '';
    // Up first, then across, so the two names pass each other without touching.
    const rise = smooth(span(t, 10000, 10500));
    const across = smooth(span(t, 10250, 10900));
    // While letters are still turning, size for the longer of the two names.
    const longer = before.length > word.length ? before : word;
    const small = nameSize(longer, across);
    const size = lerp(small, nameSize(word, across), smooth(span(t - start, 380, 520)));
    // The arrow's push: the name jolts along the line of the shot and settles.
    const since = t - start;
    const jolt = struck ? size * 0.2 * Math.exp(-since / 90) * Math.sin(since / 28) : 0;
    const x = lerp(G.name[0], G.endName[0], across) - (G.tall ? 0 : jolt);
    const y = lerp(G.name[1], G.endName[1], rise) - (G.tall ? jolt : 0);
    board.style.opacity = 1;
    board.style.fontSize = size + 'px';
    board.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    tiles.forEach((tile, k) => {
      const next = word[k] ?? '';
      const old = before[k] ?? '';
      // The letters turn over outward from where the arrow landed.
      const from = G.tall ? Math.abs(k - (word.length - 1) / 2) * 34 : (word.length - 1 - k) * 26;
      const turn = span(since - (struck ? from : k * 8), 0, struck ? 190 : 150);
      tile.tile.hidden = !next && (!old || turn === 1);
      // Behind the moving flap: the new top half and the old bottom half.
      put(tile.top, next);
      put(tile.bottom, turn === 1 ? next : old);
      put(tile.falling.firstChild, old);
      put(tile.landing.firstChild, next);
      tile.falling.hidden = turn === 1 || turn >= 0.5;
      tile.landing.hidden = turn === 1 || turn < 0.5;
      tile.falling.style.transform = `rotateX(${-180 * turn}deg)`;
      tile.landing.style.transform = `rotateX(${180 - 180 * turn}deg)`;
    });
  }

  // ---- The family name ------------------------------------------------------
  /** Draw a set of line paths one after another. progress runs 0 to 1. */
  function write(paths, progress) {
    const each = progress * paths.length;
    paths.forEach((p, i) => {
      const done = clamp(each - i);
      p.style.strokeDashoffset = 1 - done;
      p.style.opacity = done > 0 ? 1 : 0;
    });
  }

  function drawFamily(t) {
    // While the name travels between languages, the bow remembers its old forms.
    seal.style.opacity = during(t, 2600, 3700, 250);
    write(sealLines, span(t, 2650, 3450));
    clerk.style.opacity = during(t, 3700, 4700, 250);
    write(clerkLines, span(t, 3750, 4450));

    // 弓 once the bow has arrived in its shape, then 長, then both move under the name.
    // It shrinks and drops first, then slides across.
    const rise = smooth(span(t, 10000, 10500));
    const across = smooth(span(t, 10250, 10900));
    const s = lerp(G.big.s, G.small.s, rise);
    // Keep its centre (550, 530 in the character's square) on the move.
    const x = lerp(G.big.x + G.big.s * 550, G.small.x + G.small.s * 550, across) - s * 550;
    const y = lerp(G.big.y + G.big.s * 530, G.small.y + G.small.s * 530, rise) - s * 530;
    family.setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
    gong.style.opacity = t < 8850 ? 0 : 1;
    chang.style.opacity = t >= 8800 ? 1 : 0;
    write(strokes, span(t, 8800, 9850));
    given.setAttribute('x', G.small.x + G.small.s * 1040);
    given.setAttribute('y', G.small.y + G.small.s * 875);
    given.setAttribute('font-size', G.E);
    given.style.opacity = smooth(span(t, 10500, 10950));
  }

  // ---- The desert -----------------------------------------------------------
  // Night to dawn, mixed with spectral.js (paint-like mixing) and written down.
  const SKY = [
    ['#061014', '#0a1a1d', '#12282a'],
    ['#111b24', '#2a2433', '#5e3a3a'],
    ['#1d2533', '#5a3345', '#b5604c'],
    ['#2c3f4d', '#9a6458', '#d9926b'],
    ['#33525c', '#c7855a', '#f6c77e'],
  ];
  const mixHex = (a, b, x) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), x))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  const skyStops = film.querySelectorAll('#sky stop');
  const sun = $('#sun');
  const stars = $('#stars');
  const daylight = $('#daylight');
  const ridge = $('#ridge');
  const walker = $('#walker');

  function drawWorld(t) {
    // Dark until the arrow is away: then a hard cut.
    night.style.display = t < SHOTS[0][1] + 40 ? '' : 'none';
    const dawn = smooth(span(t, SHOTS[0][1], 8200));
    const at = dawn * (SKY.length - 1);
    const n = Math.min(SKY.length - 2, Math.floor(at));
    skyStops.forEach((stop, i) =>
      stop.setAttribute('stop-color', mixHex(SKY[n][i], SKY[n + 1][i], at - n)),
    );
    sun.setAttribute('transform', `translate(0 ${lerp(240, -40, smooth(span(t, 1200, 9800)))})`);
    stars.style.opacity = 1 - span(dawn, 0.1, 0.55);
    daylight.style.opacity = smooth(span(t, 2200, 9000));
    // The walker: the smallest figure in the landscape, crossing the ridge.
    const along = ridge.getTotalLength() * lerp(0.4, 0.57, span(t, 1200, 11000));
    const here = ridge.getPointAtLength(along);
    const step = Math.sin(t / 105);
    walker.setAttribute('transform', `translate(${here.x} ${here.y - Math.abs(step) * 1.5})`);
    walker.querySelector('.legs').setAttribute('d', `M0 -13L${-6 * step} 0M0 -13L${6 * step} 0`);
    desert.style.transform = `scale(${lerp(1.08, 1, smooth(span(t, 1200, 10000)))})`;

    // One sun lights both worlds: the painting comes up with the dawn.
    const real = smooth(span(t, 9950, 11100));
    painting.style.opacity = lerp(0.3, 0.95, dawn) * (1 - 0.75 * real);
    painting.style.transform = `scale(${lerp(1.14, 1.02, span(t, 1200, END))})`;
    photo.style.opacity = real;
    photo.style.transform = `scale(${lerp(1.08, 1, span(t, 9950, END))})`;

    // The shade sits behind whatever is in the foreground.
    const settle = smooth(span(t, 10000, 10900));
    const sx = lerp(G.bow[0], G.W / 2, settle);
    const sy = lerp(G.bow[1], (G.endName[1] + G.H * 0.66) / 2, settle);
    shade.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) scale(${lerp(1, 1.25, settle)})`;
    shade.style.opacity = span(t, 1500, 2400) * lerp(1, 0.85, settle);
  }

  // ---- Playing it -----------------------------------------------------------
  const progress = $('.progress');
  const pauseButton = $('.pause');
  const skipButton = $('.skip');
  const replay = document.getElementById('replay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let time = 0;
  let last = 0;
  let paused = false;

  function render(t) {
    time = t;
    // The film may be hidden, with no size to lay out.
    if (!G || !G.W) layout();
    if (!G.W) return;
    drawWorld(t);
    drawName(t);
    drawArcher(t);
    drawFamily(t);
    progress.style.transform = `scaleX(${clamp(t / END)})`;
  }

  function tick(now) {
    // Long gaps (a hidden tab) do not skip the story ahead.
    // The first frame can be stamped just before `last`, so never step backwards.
    if (!paused) time += clamp((now - last) / 100) * 100;
    last = now;
    render(Math.min(time, END));
    if (time < END) frame = requestAnimationFrame(tick);
    else finish();
  }

  function setPaused(value) {
    paused = value;
    pauseButton.textContent = paused ? 'Play' : 'Pause';
  }

  function hide() {
    cancelAnimationFrame(frame);
    frame = 0;
    document.documentElement.classList.add('film-off');
    film.classList.remove('leaving');
    if (replay) replay.hidden = reduced.matches;
  }

  /** Lift the film away so the overview is the top of the page. */
  function leave() {
    if (!frame && !film.classList.contains('leaving')) return;
    cancelAnimationFrame(frame);
    frame = 0;
    const focused = film.contains(document.activeElement);
    film.classList.add('leaving');
    scrollTo(0, 0);
    setTimeout(() => {
      if (!film.classList.contains('leaving')) return;
      hide();
      if (focused) document.getElementById('overview').focus({ preventScroll: true });
    }, 800);
  }

  /** The end of the film. Someone who has already scrolled on keeps their place. */
  function finish() {
    frame = -1; // not playing any more, but leave() should still run
    if (scrollY === 0) return leave();
    pauseButton.hidden = true;
    skipButton.textContent = 'Enter';
  }

  function play() {
    if (reduced.matches) return;
    try {
      sessionStorage.setItem(SEEN, '1');
    } catch {
      // Storage can be blocked; the film then plays on each visit.
    }
    cancelAnimationFrame(frame);
    document.documentElement.classList.remove('film-off');
    film.classList.remove('leaving');
    pauseButton.hidden = false;
    skipButton.textContent = 'Skip film';
    setPaused(false);
    time = 0;
    layout();
    render(0);
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  skipButton.addEventListener('click', leave);
  pauseButton.addEventListener('click', () => setPaused(!paused));
  addEventListener('keydown', (event) => {
    if (!frame) return;
    if (event.key === 'Escape') leave();
  });
  addEventListener('resize', () => {
    if (document.documentElement.classList.contains('film-off')) return;
    layout();
    render(Math.min(time, END));
  });
  replay?.addEventListener('click', () => {
    replay.hidden = true;
    play();
    scrollTo(0, 0);
    skipButton.focus({ preventScroll: true });
  });

  if (reduced.matches) {
    // No motion: the finished names, standing still.
    pauseButton.hidden = skipButton.hidden = true;
    document.fonts.ready.then(() => render(END));
  } else if (document.documentElement.classList.contains('film-off')) {
    if (replay) replay.hidden = false;
  } else {
    // Wait briefly for the pictures so nothing pops in halfway through.
    render(0);
    const pictures = [...film.querySelectorAll('img')].map((img) => img.decode().catch(() => {}));
    Promise.race([Promise.all(pictures), new Promise((done) => setTimeout(done, 900))]).then(play);
  }
})();
