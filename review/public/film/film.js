/*
  The opening film: two names.

  West: a match is blown out, the sun comes up over a desert, and "Lawrence"
  flips through the same name in other languages.
  East: the family name 張, from a bow (弓) through two old scripts to the
  character written today, then the given name 郡科.

  Everything on screen is drawn by one function, render(t), from the time t in
  milliseconds. That makes pausing, skipping and testing simple: any moment can
  be drawn on its own. The film plays once per visit; "Replay film" plays it again.
*/
(() => {
  const film = document.querySelector('.film');
  if (!film) return;
  const $ = (selector) => film.querySelector(selector);

  const END = 12000; // length of the film
  const SEEN = 'film-seen';

  // ---- Small maths helpers ------------------------------------------------
  const clamp = (x) => Math.max(0, Math.min(1, x));
  /** 0 before `from`, 1 after `to`, and in between while t is between them. */
  const span = (t, from, to) => clamp((t - from) / (to - from));
  const smooth = (x) => x * x * (3 - 2 * x);
  const lerp = (a, b, x) => a + (b - a) * x;
  /** Fades in over `fade` ms from `from`, and out again ending at `to`. */
  const during = (t, from, to, fade = 250) =>
    Math.min(span(t, from, from + fade), 1 - span(t, to - fade, to));

  // ---- The names ----------------------------------------------------------
  // [start time, name, note shown under it]
  const NAMES = [
    [0, 'Lawrence', 'my name in English'],
    [2500, 'Laurence', 'English, another spelling'],
    [2840, 'Laurens', 'Dutch'],
    [3180, 'Laurent', 'French'],
    [3520, 'Lorenz', 'German'],
    [3860, 'Laurenz', 'German, another spelling'],
    [4200, 'Lars', 'Scandinavian'],
    [4540, 'Lauri', 'Finnish'],
    [4880, 'Llorenç', 'Catalan'],
    [5220, 'Lourenço', 'Portuguese'],
    [5560, 'Lavrentios', 'Greek'],
    [5900, 'Lőrinc', 'Hungarian'],
    [6240, 'Wawrzyniec', 'Polish'],
    // The three that are personal stay longer.
    [6600, 'Laurentius', 'Latin. Sometimes I go by it'],
    [7500, 'Lorenzo', 'some friends call me this'],
    [8400, 'Lawrencio', 'my own invention'],
    [9400, 'Lawrence', 'my name in English'],
  ];
  const TILES = Math.max(...NAMES.map(([, name]) => name.length));

  const board = $('.board');
  const nameNote = $('.west .note');
  const tiles = Array.from({ length: TILES }, () => {
    const tile = document.createElement('span');
    tile.className = 'tile';
    tile.innerHTML =
      '<span class="half top"><span></span></span><span class="half bottom"><span></span></span>' +
      '<span class="flap top"><span></span></span><span class="flap bottom"><span></span></span>';
    board.append(tile);
    const [top, bottom, falling, landing] = tile.children;
    return { tile, top: top.firstChild, bottom: bottom.firstChild, falling, landing };
  });

  /** Size the letters so the current name fits its half. */
  let fitted = '';
  function fit(word) {
    const panel = board.parentElement;
    const key = word.length + ':' + panel.clientWidth + ':' + panel.clientHeight;
    if (key === fitted) return;
    fitted = key;
    const size = Math.min((panel.clientWidth * 0.92) / word.length, panel.clientHeight * 0.13, 92);
    board.style.fontSize = size + 'px';
    panel.style.setProperty('--flap', size + 'px');
  }

  function drawNames(t) {
    const i = NAMES.findLastIndex(([start]) => t >= start);
    const [start, word, note] = NAMES[i];
    const before = NAMES[Math.max(0, i - 1)][1];
    fit(word);
    // The note changes once the new letters have mostly landed.
    nameNote.textContent = i > 0 && t - start < 140 ? NAMES[i - 1][2] : note;
    nameNote.style.opacity = i === 0 ? span(t, 1700, 2100) : 1;
    board.style.opacity = span(t, 1000, 1500);
    tiles.forEach((tile, k) => {
      const letter = word[k] ?? '';
      const old = before[k] ?? '';
      const turn = i === 0 ? 1 : span(t - start - k * 14, 0, 190);
      tile.tile.hidden = !letter && (!old || turn === 1);
      // Behind the moving flap: the new top half and the old bottom half.
      tile.top.textContent = letter;
      tile.bottom.textContent = turn === 1 ? letter : old;
      tile.falling.firstChild.textContent = old;
      tile.landing.firstChild.textContent = letter;
      tile.falling.hidden = turn === 1 || turn >= 0.5;
      tile.landing.hidden = turn === 1 || turn < 0.5;
      tile.falling.style.transform = `rotateX(${-180 * turn}deg)`;
      tile.landing.style.transform = `rotateX(${180 - 180 * turn}deg)`;
    });
  }

  // ---- The match ----------------------------------------------------------
  const match = $('.match');
  const flame = $('#flame');
  const flameGlow = $('#flame-glow');
  const smoke = $('#smoke');

  function drawMatch(t) {
    // The cut is hard, like the one in Lawrence of Arabia: flame out, desert in.
    match.style.display = t < 1000 ? '' : 'none';
    if (t >= 1000) return;
    const blow = span(t, 600, 860);
    const flicker = 1 + 0.07 * Math.sin(t / 47) + 0.05 * Math.sin(t / 23);
    flame.setAttribute(
      'transform',
      `translate(${-26 * blow} ${6 * blow}) skewX(${34 * blow}) scale(${1 - 0.6 * blow} ${flicker * (1 - smooth(blow))})`,
    );
    flame.style.opacity = 1 - span(t, 780, 860);
    flameGlow.style.opacity = (0.9 + 0.1 * Math.sin(t / 61)) * (1 - blow);
    smoke.style.opacity = during(t, 800, 1040, 100);
    smoke.style.strokeDashoffset = 1 - span(t, 800, 990);
  }

  // ---- The desert ---------------------------------------------------------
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
  const desert = $('.desert');
  const photo = $('.photo');

  function drawDesert(t) {
    const dawn = smooth(span(t, 1000, 7200));
    const at = dawn * (SKY.length - 1);
    const n = Math.min(SKY.length - 2, Math.floor(at));
    skyStops.forEach((stop, i) =>
      stop.setAttribute('stop-color', mixHex(SKY[n][i], SKY[n + 1][i], at - n)),
    );
    sun.setAttribute('transform', `translate(0 ${lerp(190, -18, smooth(span(t, 1000, 9000)))})`);
    stars.style.opacity = 1 - span(dawn, 0.1, 0.55);
    daylight.style.opacity = smooth(span(t, 2200, 8200));
    // The walker: the smallest figure in the landscape, crossing the ridge.
    const along = ridge.getTotalLength() * lerp(0.1, 0.62, span(t, 1000, 10500));
    const here = ridge.getPointAtLength(along);
    const step = Math.sin(t / 105);
    walker.setAttribute('transform', `translate(${here.x} ${here.y - Math.abs(step) * 1.2})`);
    walker.querySelector('.legs').setAttribute('d', `M0 -9L${-4 * step} 0M0 -9L${4 * step} 0`);
    desert.style.transform = `scale(${lerp(1.09, 1, smooth(span(t, 1000, 9600)))})`;
    // The drawing turns into one of the real photographs.
    const real = smooth(span(t, 9500, 10900));
    photo.style.opacity = real;
    photo.style.transform = `scale(${lerp(1.08, 1, span(t, 9500, END))})`;
  }

  // ---- The character ------------------------------------------------------
  const glyph = $('.glyph');
  const scroll = $('.scroll');
  const scriptNote = $('.east .note');
  const bow = $('#bow');
  const bowClip = $('#bow-clip rect');
  const string = $('#string');
  const lacquer = $('#lacquer-shape');
  const ribbonInk = $('#ribbon-ink');
  const glint = $('#glint');
  const profile = $('#profile');
  const written = $('#written');
  const family = $('#family');
  const given = $('.given');

  /** Draw a set of line paths one after another. progress runs 0 to 1. */
  function stroke(paths, progress) {
    const each = progress * paths.length;
    paths.forEach((path, i) => {
      const done = clamp(each - i);
      path.style.strokeDashoffset = 1 - done;
      path.style.opacity = done > 0 ? 1 : 0;
    });
  }
  const seal = $('#seal');
  const clerk = $('#clerk');
  const sealLines = seal.querySelectorAll('path');
  const clerkLines = clerk.querySelectorAll('path');
  const writingLines = film.querySelectorAll('#writing path');
  const chang = $('#chang');

  // The bow turns into 弓 by moving 400 points along its outline to 400 points
  // along the character. Measuring paths is slow, so it happens once, when needed.
  const POINTS = 400;
  let outline = null;
  function measure() {
    const sample = (path) => {
      const length = path.getTotalLength();
      return Array.from({ length: POINTS }, (_, i) => path.getPointAtLength((length * i) / POINTS));
    };
    const from = sample(profile);
    const to = sample(written);
    // Matching landmarks keep the upper turn and the lower hook in register.
    const pick = (test) => to.reduce((best, p, i) => (test(p, to[best]) ? i : best), 0);
    const top = pick((p, b) => p.x < 145 && p.y > b.y);
    const tip = pick((p, b) => p.x < 130 && p.y < b.y);
    const bottom = from.reduce((best, p, i) => (p.y > from[best].y ? i : best), 0);
    const side = (tip - top + POINTS) % POINTS;
    outline = from.map((p, i) => {
      const offset =
        i < bottom
          ? (side * i) / bottom
          : side + ((POINTS - side) * (i - bottom)) / (POINTS - bottom);
      const end = to[(top + Math.round(offset)) % POINTS];
      // Font coordinates (y up) to stage coordinates.
      return { x: p.x, y: p.y, dx: -85 + 0.47 * end.x - p.x, dy: 426.25 - 0.47 * end.y - p.y };
    });
  }

  let drawnShape = -1;
  function shape(morph) {
    if (morph === drawnShape) return;
    drawnShape = morph;
    if (morph === 0) return lacquer.setAttribute('d', profile.getAttribute('d'));
    if (!outline) measure();
    lacquer.setAttribute(
      'd',
      'M' +
        outline
          .map((p) => (p.x + morph * p.dx).toFixed(1) + ',' + (p.y + morph * p.dy).toFixed(1))
          .join('L') +
        'Z',
    );
  }

  function drawCharacter(t) {
    scroll.style.transform = `scale(${lerp(1.18, 1.02, span(t, 1000, END))}) translateX(${lerp(3, -2, span(t, 1000, END))}%)`;

    // 1. The bow is drawn, strung, pulled and released.
    const first = during(t, 1000, 3050, 200);
    const second = span(t, 6200, 6500);
    const morph = smooth(span(t, 6700, 7500));
    bow.style.opacity = t < 4000 ? first : second;
    bowClip.setAttribute('y', t < 4000 ? lerp(520, 0, smooth(span(t, 1000, 1650))) : 0);
    shape(t < 4000 ? 0 : morph);
    // The string: pulled back, then let go with a short tremble.
    const pull = smooth(span(t, 1900, 2500)) * (t < 2500 ? 1 : 0);
    const after = t - 2500;
    const tremble = after > 0 ? 34 * Math.exp(-after / 160) * Math.cos(after / 26) : 0;
    const reach = pull * 74 + tremble;
    string.setAttribute('d', `M105 16Q${96 + reach * 2} 250 85 482`);
    string.style.opacity = during(t, 1600, 3050, 200);
    bow.setAttribute(
      'transform',
      `translate(150 250) scale(${1 + 0.16 * (reach / 74)} ${1 - 0.04 * (reach / 74)}) translate(-150 -250)`,
    );
    glint.setAttribute(
      'gradientTransform',
      `translate(0 ${lerp(-65, 575, t < 4000 ? span(t, 1100, 2300) : span(t, 6300, 7500))})`,
    );
    ribbonInk.style.opacity = span(t, 7350, 7650);

    // 2 and 3. The two old scripts, each written line by line.
    seal.style.opacity = during(t, 2950, 4750, 250);
    stroke(sealLines, span(t, 3000, 4300));
    clerk.style.opacity = during(t, 4750, 6350, 250);
    stroke(clerkLines, span(t, 4800, 5900));

    // 4. 長, the right half of 張, in its eight strokes.
    chang.style.opacity = t >= 7600 ? 1 : 0;
    stroke(writingLines, span(t, 7600, 9300));

    // 5. The whole name: 張 makes room for 郡科.
    const settle = smooth(span(t, 9500, 10300));
    // 張 spans about x -38..385 in stage units. It shrinks about its own centre
    // and moves to the first of three places, so 郡科 can stand beside it.
    family.setAttribute(
      'transform',
      `translate(${lerp(173, 58, settle)} 265) scale(${lerp(1, 0.27, settle)}) translate(-173 -265)`,
    );
    given.style.opacity = smooth(span(t, 10100, 10900));

    scriptNote.textContent =
      t < 3000
        ? 'to string a bow'
        : t < 4750
          ? 'small seal, from the Shuowen'
          : t < 6350
            ? 'clerical script, from the Libian'
            : t < 7600
              ? 'and the bow comes back'
              : t < 10100
                ? '張, as it is written today'
                : 'Zhāng Jùnkē';
    scriptNote.style.opacity = span(t, 1500, 1900);
  }

  // ---- Playing it ---------------------------------------------------------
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
    drawMatch(t);
    drawNames(t);
    drawDesert(t);
    drawCharacter(t);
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
    fitted = '';
    if (!frame) return;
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
