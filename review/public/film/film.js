/*
  The opening film: two names, one horizon.

  A bow is drawn in the dark. One arrow crosses the screen and leaves the
  horizon behind it (the cut from Lawrence of Arabia, with an arrow for the
  match), and the desert opens from that line. Above it, "Lawrence" and the same
  name in other languages. Below it, the family name: the bow that loosed the
  arrow, two old scripts, then 弓 and 長 as 張 is written today. Each change
  above arrives with a change below.

  Everything is drawn by one function, render(t), from the time t in
  milliseconds, so any moment can be drawn on its own. The film plays once per
  visit; "Replay film" plays it again.
*/
(() => {
  const film = document.querySelector('.film');
  if (!film) return;
  const $ = (selector) => film.querySelector(selector);

  const END = 10000; // length of the film
  const SEEN = 'film-seen';
  const DRAW = 150; // the string starts to move
  const LOOSE = 1100; // the arrow leaves
  const ACROSS = 750; // and takes this long to cross

  // ---- Small maths helpers ------------------------------------------------
  const clamp = (x) => Math.max(0, Math.min(1, x));
  /** 0 before `from`, 1 after `to`, and in between while t is between them. */
  const span = (t, from, to) => clamp((t - from) / (to - from));
  const smooth = (x) => x * x * (3 - 2 * x);
  const lerp = (a, b, x) => a + (b - a) * x;
  /** Fades in over `fade` ms from `from`, and out again ending at `to`. */
  const during = (t, from, to, fade = 200) =>
    Math.min(span(t, from, from + fade), 1 - span(t, to - fade, to));

  // ---- The names ------------------------------------------------------------
  // [start time, name]. Each one is held long enough to read.
  const NAMES = [
    [2000, 'Lawrence'],
    [3000, 'Laurence'],
    [3650, 'Laurent'],
    [4300, 'Lorenz'],
    [4950, 'Lourenço'],
    [5650, 'Laurentius'],
    [6350, 'Lorenzo'],
    [7050, 'Lawrencio'],
    [7850, 'Lawrence'],
  ];
  const LONGEST = Math.max(...NAMES.map(([, name]) => name.length));

  // ---- The parts on the stage ---------------------------------------------
  const stage = $('.film-stage');
  const world = $('.world');
  const horizon = $('.horizon');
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

  const tiles = Array.from({ length: LONGEST }, () => {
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
  // The same picture on every screen: a horizon, the name above it and the
  // family name below.
  let G = null;
  function layout() {
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    action.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const line = Math.round(H * 0.52);
    const nameSize = Math.min((W * 0.92) / (LONGEST * 0.99), H * 0.12, 96);
    // The last "Lawrence" grows a little, as the two names settle.
    const endSize = Math.min((W * 0.92) / 7.9, H * 0.13, 104);
    // 張 on its own is large; it makes room when 郡科 arrives.
    const big = Math.min((H - line) * 0.72, W * 0.56);
    const E = Math.min(big, (W * 0.86) / 3.05, endSize * 2.1);
    const family = line + (H - line) * 0.48;
    const openK = Math.min(H * 0.5, W * 0.56) / 504;
    G = {
      W,
      H,
      line,
      nameSize,
      endSize,
      name: [W / 2, line - Math.max(nameSize * 1.2, H * 0.1)],
      family: [W / 2, family],
      big: place([W / 2, family], big),
      // 張郡科 in a row, each in a square E wide.
      small: { s: E / 1000, x: W / 2 - E * 1.52, y: family - (E / 1000) * 530 },
      E,
      openK,
      lowK: (big * 1.02) / 504,
      // The bow starts on the line, far enough in to be drawn fully.
      open: [Math.max(W * 0.22, openK * 265 + 8), line],
    };
    horizon.style.top = line + 'px';
    painting.style.top = line + 'px';
    painting.style.height = H - line + 'px';
    shade.style.width = Math.max(W * 1.3, big * 3) + 'px';
    shade.style.height = big * 2.1 + 'px';
    shade.style.transform = `translate(${W / 2}px, ${family}px) translate(-50%, -50%)`;
    // The drawn desert keeps its ridge on the horizon, whatever the screen's shape.
    const scale = Math.max(W / 1600, H / 900);
    desert.setAttribute(
      'viewBox',
      `${800 - W / scale / 2} ${600 - line / scale} ${W / scale} ${H / scale}`,
    );
    for (const [el, w, h] of [
      [seal, 0.8, 1.02],
      [clerk, 1.04, 0.8],
    ]) {
      el.setAttribute('x', W / 2 - (big * w) / 2);
      el.setAttribute('y', family - (big * h) / 2);
      el.setAttribute('width', big * w);
      el.setAttribute('height', big * h);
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
  /** From the bow's coordinates to the stage. pose: centre, size and turn. At
      180 degrees it shoots right; at 0 it stands as it does in the character. */
  const toStage = ([x, y], pose) => {
    const r = (pose.turn * Math.PI) / 180;
    return [
      pose.x + pose.k * (x * Math.cos(r) - y * Math.sin(r)),
      pose.y + pose.k * (x * Math.sin(r) + y * Math.cos(r)),
    ];
  };

  /** The bow looses its arrow, turns about and comes to rest under the line. */
  function pose(t) {
    const move = smooth(span(t, 1450, 2600));
    return {
      x: lerp(G.open[0], G.family[0], move),
      y: lerp(G.open[1], G.family[1], move),
      k: lerp(G.openK, G.lowK, move),
      turn: 180 * (1 - move),
    };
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

  let bowShape = '';
  function drawArcher(t) {
    const after = t - LOOSE;
    let draw = 0;
    if (after < 0) draw = smooth(span(t, DRAW, LOOSE - 150));
    else if (after < 400) draw = -0.22 * Math.exp(-after / 90) * Math.sin(after / 24);

    const at = pose(t);
    const morph = smooth(span(t, 5850, 6500));
    // Below the line it gives way to the old scripts, then comes back to become 弓.
    const opacity = t < 4000 ? during(t, 40, 3150, 300) : span(t, 5450, 5800);

    const key = [Math.max(0, draw).toFixed(3), at.x, at.y, at.k, at.turn, morph.toFixed(3)].join();
    if (opacity && key !== bowShape) {
      bowShape = key;
      let points = outline(Math.max(0, draw)).map((p) => toStage(p, at));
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
    limbInk.style.opacity = span(t, 6350, 6600);
    archer.style.opacity = t < 6650 ? opacity : 0;

    const nock = [lerp(96, 250, draw), 0];
    const top = upper(0.74, Math.max(0, draw));
    const [a, b, c] = [top, draw < 0 ? [96 + draw * 60, 0] : nock, [top[0], -top[1]]].map((p) =>
      toStage(p, at),
    );
    string.setAttribute('d', `M${a}L${b}L${c}`);
    string.style.opacity = 1 - span(t, 5750, 5950);

    drawArrow(t, nock);
  }

  /** One arrow. It crosses once and leaves the horizon behind it. */
  function drawArrow(t, nock) {
    const k = G.openK;
    const start = { x: G.open[0], y: G.open[1], k, turn: 180 };
    const flown = span(t, LOOSE, LOOSE + ACROSS);
    let tip = toStage([(t < LOOSE ? nock[0] : 250) - 350, 0], start)[0];
    if (t >= LOOSE) tip = lerp(tip, G.W + 380 * k, flown ** 1.35);

    arrow.style.opacity = flown < 1 ? span(t, DRAW - 100, DRAW + 150) : 0;
    arrow.setAttribute('transform', `translate(${tip} ${G.line}) rotate(180) scale(${k})`);

    // The line follows the arrow's tail, then settles back to a fine rule.
    const tail = flown < 1 ? tip - 350 * k : G.W;
    const back = G.open[0] * (1 - smooth(span(t, 1450, 2300)));
    horizon.style.clipPath = `inset(-20px ${Math.max(0, G.W - tail)}px -20px ${back}px)`;
    horizon.style.opacity = span(t, LOOSE, LOOSE + 150) * lerp(1, 0.55, span(t, 2000, 3200));
  }

  // ---- The name -------------------------------------------------------------
  const put = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };

  function drawName(t) {
    const i = NAMES.findLastIndex(([start]) => t >= start);
    board.style.opacity = i < 0 ? 0 : span(t, NAMES[0][0], NAMES[0][0] + 400);
    if (i < 0) return;
    const [start, word] = NAMES[i];
    const before = i ? NAMES[i - 1][1] : word;
    const [x, y] = G.name;
    // It comes up off the horizon once, then holds still.
    const lift = (1 - smooth(span(t, NAMES[0][0], NAMES[0][0] + 600))) * G.nameSize * 0.45;
    const grow = smooth(span(t, 8100, 8900));
    board.style.fontSize = lerp(G.nameSize, G.endSize, grow) + 'px';
    board.style.transform = `translate(${x}px, ${y + lift}px) translate(-50%, -50%)`;
    tiles.forEach((tile, k) => {
      const next = word[k] ?? '';
      const old = before[k] ?? '';
      const turn = next === old ? 1 : span(t - start - k * 22, 0, 240);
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
    // The bow's old written forms, arriving as the name changes above.
    seal.style.opacity = during(t, 2900, 4400, 300);
    write(sealLines, span(t, 3000, 3850));
    clerk.style.opacity = during(t, 4300, 5700, 300);
    write(clerkLines, span(t, 4350, 5050));

    // 弓 once the bow has arrived in its shape, then 長, then room for 郡科.
    const join = smooth(span(t, 7800, 8600));
    family.setAttribute(
      'transform',
      `translate(${lerp(G.big.x, G.small.x, join)} ${lerp(G.big.y, G.small.y, join)}) scale(${lerp(G.big.s, G.small.s, join)})`,
    );
    gong.style.opacity = t < 6650 ? 0 : 1;
    chang.style.opacity = t >= 6600 ? 1 : 0;
    write(strokes, span(t, 6650, 7650));
    given.setAttribute('x', G.small.x + G.small.s * 1040);
    given.setAttribute('y', G.small.y + G.small.s * 875);
    given.setAttribute('font-size', G.E);
    given.style.opacity = smooth(span(t, 8200, 8900));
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
    // The dark parts from the horizon, upward and downward.
    const open = smooth(span(t, 1450, 2700));
    world.style.clipPath =
      open < 1 ? `inset(${G.line * (1 - open)}px 0 ${(G.H - G.line) * (1 - open)}px 0)` : 'none';
    world.style.visibility = open > 0 ? '' : 'hidden';

    const dawn = smooth(span(t, 1600, 8000));
    const at = dawn * (SKY.length - 1);
    const n = Math.min(SKY.length - 2, Math.floor(at));
    skyStops.forEach((stop, i) =>
      stop.setAttribute('stop-color', mixHex(SKY[n][i], SKY[n + 1][i], at - n)),
    );
    sun.setAttribute('transform', `translate(0 ${lerp(70, -130, smooth(span(t, 1800, 9000)))})`);
    stars.style.opacity = 1 - span(dawn, 0.15, 0.65);
    daylight.style.opacity = smooth(span(t, 2600, 8000));
    // The walker: the smallest figure in the landscape, crossing the ridge.
    const along = ridge.getTotalLength() * lerp(0.41, 0.55, span(t, 1500, END));
    const here = ridge.getPointAtLength(along);
    const step = Math.sin(t / 130);
    walker.setAttribute('transform', `translate(${here.x} ${here.y - Math.abs(step) * 1.5})`);
    walker.querySelector('.legs').setAttribute('d', `M0 -13L${-6 * step} 0M0 -13L${6 * step} 0`);

    // One dawn lights both: the painting below the line warms with the sky.
    const real = smooth(span(t, 7800, 9300));
    painting.style.opacity = lerp(0.35, 0.85, dawn) * (1 - 0.55 * real);
    painting.style.transform = `scale(${lerp(1.1, 1.01, span(t, 1500, END))})`;
    photo.style.opacity = real;
    photo.style.transform = `scale(${lerp(1.06, 1, span(t, 7800, END))})`;

    shade.style.opacity = span(t, 2400, 3200);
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
