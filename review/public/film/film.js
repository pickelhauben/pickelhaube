/*
  The opening film: four sides, two names.

  This file plays it: Pause, Skip, Replay, once per visit, and the side the
  arrow is passing through. The scene itself is scene.js (built from
  review/src/film), fetched only when there is a film to show. Without motion or
  without WebGL, the two names stand still over the photograph.
*/
(() => {
  const film = document.querySelector('.film');
  if (!film) return;
  const $ = (selector) => film.querySelector(selector);
  const source = new URL('scene.js', document.currentScript.src).href;

  const SEEN = 'film-seen';
  // When the arrow is in each side, in seconds.
  const CHAPTERS = [
    [2.4, 5.4, 'economist', '01 Economist', 'Michigan’s roads in the 1930s'],
    [5.6, 7.9, 'photographer', '02 Photographer', 'Desert, in three photographs'],
    [8.1, 11.4, 'builder', '03 Builder', 'A student association and PhaPhor'],
    [11.8, 14.2, 'person', '04 Person', 'How I chose my name'],
  ];

  const canvas = $('.space');
  const photo = $('.photo');
  const chapter = $('.chapter');
  const progress = $('.progress');
  const pauseButton = $('.pause');
  const skipButton = $('.skip');
  const replay = document.getElementById('replay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let scene = null;
  let END = 1;
  let starting = null;
  let frame = 0;
  let time = 0;
  let last = 0;
  let paused = false;

  /** The names standing still: no motion, or no way to draw the film. */
  function still() {
    film.classList.add('still');
    pauseButton.hidden = true;
    chapter.hidden = true;
  }

  const load = () =>
    (starting ??= import(source)
      .then(async (module) => {
        END = module.END;
        scene = await module.createScene(canvas);
        resize();
        // Wait a little for the pictures; any that are late appear as they come.
        await Promise.race([scene.ready, new Promise((done) => setTimeout(done, 900))]);
      })
      .catch((error) => {
        console.warn('The opening film could not start.', error);
        scene = null;
      }));

  function resize() {
    if (!scene || !canvas.clientWidth) return;
    scene.resize(canvas.clientWidth, canvas.clientHeight);
  }

  function render(t) {
    time = t;
    photo.style.opacity = scene.render(t).photo;
    progress.style.transform = `scaleX(${Math.min(1, t / END)})`;
    const now = CHAPTERS.find(([from, to]) => t >= from && t < to);
    chapter.hidden = !now;
    if (now && chapter.dataset.side !== now[2]) {
      const [, , side, name, line] = now;
      chapter.dataset.side = side;
      chapter.href = side;
      chapter.innerHTML = `<b>${name}</b><span>${line}</span>`;
    }
  }

  function tick(now) {
    // Long gaps (a hidden tab) do not skip the story ahead.
    // The first frame can be stamped just before `last`, so never step backwards.
    if (!paused) time += Math.max(0, Math.min(0.1, (now - last) / 1000));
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
    if (film.classList.contains('leaving')) return;
    cancelAnimationFrame(frame);
    frame = 0;
    chapter.hidden = true;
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
    frame = -1; // not playing any more, but Escape should still leave
    pauseButton.hidden = true;
    if (scrollY === 0) return setTimeout(() => frame === -1 && leave(), 900);
    skipButton.textContent = 'Enter';
  }

  async function play() {
    if (reduced.matches) return;
    try {
      sessionStorage.setItem(SEEN, '1');
    } catch {
      // Storage can be blocked; the film then plays on each visit.
    }
    cancelAnimationFrame(frame);
    frame = -1;
    document.documentElement.classList.remove('film-off');
    film.classList.remove('leaving', 'still');
    pauseButton.hidden = false;
    skipButton.textContent = 'Skip film';
    setPaused(false);
    await load();
    // Skipped while the scene was on its way.
    if (frame !== -1 || film.classList.contains('leaving')) return;
    if (document.documentElement.classList.contains('film-off')) return;
    if (!scene) return still();
    time = 0;
    resize();
    render(0);
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  skipButton.addEventListener('click', leave);
  pauseButton.addEventListener('click', () => setPaused(!paused));
  addEventListener('keydown', (event) => {
    if (frame && event.key === 'Escape') leave();
  });
  addEventListener('resize', () => {
    if (!scene || document.documentElement.classList.contains('film-off')) return;
    resize();
    render(Math.min(time, END));
  });
  replay?.addEventListener('click', () => {
    replay.hidden = true;
    play();
    scrollTo(0, 0);
    skipButton.focus({ preventScroll: true });
  });

  if (reduced.matches) {
    still();
    skipButton.hidden = true;
  } else if (document.documentElement.classList.contains('film-off')) {
    if (replay) replay.hidden = false;
  } else {
    play();
  }
})();
