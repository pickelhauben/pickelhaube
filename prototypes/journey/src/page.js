/* The page around the drawing: scrolling, words, controls and every way of doing without. */
const root = document.documentElement;
const canvas = document.getElementById('scene');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const chapters = [...document.querySelectorAll('.chapter')];
const PLACE = chapters.map((c) => IDS.indexOf(c.id)); // -1 for the Pacific
const nav = [...document.querySelectorAll('.chapters li a')];
const modeButton = document.getElementById('mode');
const pauseButton = document.getElementById('pause');
const stepper = document.querySelector('.step');
const [back, forward] = stepper.querySelectorAll('button');

let scene = null; // set once WebGL is running
let wantsText = false;

const scrolled = () => clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight));
function go(p) {
  scrollTo({ top: p * (root.scrollHeight - innerHeight) });
}
const travel = createTravel(() => root.classList.contains('live'));

function show() {
  const live = !!scene && !wantsText && !reduced.matches;
  root.classList.remove('booting');
  root.classList.toggle('live', live);
  modeButton.hidden = !scene || reduced.matches;
  modeButton.textContent = live ? 'Text view' : 'Scroll view';
  pauseButton.hidden = !live;
  stepper.hidden = !live;
  if (live) scene.start();
  else {
    travel.stop();
    scene?.stop();
    for (const c of chapters) c.inert = false;
    for (const a of nav) a.removeAttribute('aria-current');
  }
}
function fail(why) {
  root.dataset.fallback = why;
  scene?.stop();
  scene = null;
  show();
}

modeButton.addEventListener('click', () => {
  const here = scene ? scene.progress() : 0;
  wantsText = !wantsText;
  show();
  if (wantsText) chapters[PLACE.indexOf(nearest(here))].scrollIntoView();
  else go(here);
});
pauseButton.addEventListener('click', () => {
  const paused = pauseButton.getAttribute('aria-pressed') !== 'true';
  pauseButton.setAttribute('aria-pressed', String(paused));
  pauseButton.textContent = paused ? 'Play' : 'Pause';
  scene?.pause(paused);
});
for (const link of document.querySelectorAll('[data-go]'))
  link.addEventListener('click', (event) => {
    if (!root.classList.contains('live')) return; // the plain link does it
    event.preventDefault();
    // Next door is a trip; further away is a cut.
    const i = Number(link.dataset.go);
    if (Math.abs(i - travel.heading()) <= 1) return travel.to(stopProgress(i));
    travel.stop();
    go(stopProgress(i));
  });
back.addEventListener('click', () => travel.to(stopProgress(Math.max(0, travel.heading() - 1))));
forward.addEventListener('click', () => travel.to(stopProgress(Math.min(5, travel.heading() + 1))));
// A turned phone or resized window keeps its place.
addEventListener('resize', () => {
  if (root.classList.contains('live') && !travel.busy()) go(stopProgress(nearest(scene.progress())));
});
document.getElementById('skip').addEventListener('click', (event) => {
  event.preventDefault();
  wantsText = true;
  show();
  chapters[0].scrollIntoView();
  chapters[0].focus({ preventScroll: true });
});
reduced.addEventListener('change', () => (reduced.matches ? show() : boot()));

/* Which words are up, and how strongly. */
function overlay(p, paper) {
  const now = moment(p);
  const f = now.flight;
  const sea = smooth(0.18, 0.32, f[2]) * (1 - smooth(0.7, 0.84, f[2]));
  chapters.forEach((c, k) => {
    const i = PLACE[k];
    const weight = i < 0 ? sea : (i ? smooth(0.72, 0.96, f[i - 1]) : 1) * (i < 5 ? 1 - smooth(0.05, 0.28, f[i]) : 1);
    c.style.setProperty('--in', weight.toFixed(3));
    c.inert = weight < 0.5;
  });
  const at = nearest(p);
  nav.forEach((a, i) => (i === at && sea < 0.5 ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
  back.disabled = at === 0;
  forward.disabled = at === 5;
  root.style.setProperty('--progress', p.toFixed(4));
  root.style.setProperty('--now', paper.map((v) => Math.round(v * 255)).join(' '));
}

/* The loop: the drawing follows the scroll, gently. */
function run(world, tooSlow) {
  let raf = 0;
  let shown = null;
  let laid = null; // the progress the words were last laid out for
  let way = 1; // the last direction travelled
  let face = 1; // the traveller, easing round to it
  let time = 0;
  let intro = 0;
  let last = 0;
  let paused = false;
  let dirty = true;
  let frozen = null; // for stills and tests
  let frames = 0;

  // Slow frames make scrolling itself stall, so draw fewer pixels, and failing that stop.
  // The middle gap of a batch decides, so one hitch counts for nothing.
  let gaps = [];
  let spent = 0;
  let previous = 0;
  function forget() {
    gaps = [];
    spent = previous = 0;
  }
  function pace(now) {
    const gap = previous ? now - previous : 0;
    previous = now;
    if (!gap || gap > 1000) return; // the first frame, or the tab was away
    gaps.push(gap);
    spent += gap;
    if (gaps.length < 12 && (spent < 1500 || gaps.length < 5)) return;
    const middle = gaps.sort((a, b) => a - b)[gaps.length >> 1];
    gaps = [];
    spent = 0;
    if (middle > 45 && world.quality() > 0.5) world.setQuality(Math.max(0.5, world.quality() * 0.7));
    else if (middle > 160) tooSlow();
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (frozen === null && !paused) pace(now);
    const gap = (now - (last || now)) / 1000;
    const dt = Math.min(0.05, gap);
    last = now;
    // A trip keeps its own time, even when frames are slow.
    const travelled = frozen === null ? travel.advance(Math.min(0.25, gap)) : null;
    const want = travelled ?? frozen ?? scrolled();
    if (shown === null) shown = want;
    const before = shown;
    if (travelled !== null) shown = want;
    else if (Math.abs(want - shown) > 0.3) {
      // A long jump is a cut and the ink gathers again: the camera never whips across.
      shown = want;
      intro = Math.min(intro, 0.55);
      way = face = 1;
    }
    const cap = 0.28 * Math.min(0.2, gap);
    shown += clamp((want - shown) * (1 - Math.exp(-dt * 7)), -cap, cap);
    if (Math.abs(want - shown) < 0.0004) shown = want;
    // The traveller turns to face the way they are going.
    if (Math.abs(shown - before) > 0.0002) way = Math.sign(shown - before);
    const turning = face !== way;
    face = Math.abs(way - face) < 0.02 ? way : face + (way - face) * Math.min(1, dt * 9);
    const coming = intro < 1;
    if (frozen !== null) return;
    intro = paused ? 1 : Math.min(1, intro + dt / 2.8);
    if (!paused) time += dt;
    if (paused && !coming && !turning && before === shown && !dirty) return;
    dirty = false;
    frames++;
    const paper = world.draw(shown, intro, time, face);
    if (shown !== laid) overlay((laid = shown), paper);
  }

  addEventListener('resize', () => (dirty = true));
  addEventListener('scroll', () => (dirty = true), { passive: true });
  // For screenshots and checks only.
  window.__journey = {
    seek(p, at = 6, gathered = 1) {
      travel.stop();
      frozen = p;
      shown = p;
      world.setQuality(1);
      intro = gathered;
      time = at;
      paused = true;
      overlay(p, world.draw(p, gathered, at));
    },
    free() {
      frozen = null;
      paused = false;
    },
    state: () => ({ progress: shown, frames, paused, quality: world.quality(), travelling: travel.busy() }),
    stops: Object.fromEntries(IDS.map((id, i) => [id, stopProgress(i)])),
    crossing: (FLIGHTS[2][0] + FLIGHTS[2][1]) / 2,
  };

  return {
    start() {
      if (!raf) {
        last = 0;
        forget();
        dirty = true;
        raf = requestAnimationFrame(tick);
      }
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    pause(value) {
      paused = value;
      dirty = true;
    },
    progress: () => shown ?? 0,
  };
}

let booting = false;
function boot() {
  if (scene || booting || reduced.matches) return show();
  booting = true;
  // The two pictures the drawing is made from: the name, and the traveller.
  const load = (id) =>
    new Promise((done, failed) => {
      const picture = new Image();
      picture.onload = () => done(picture);
      picture.onerror = failed;
      picture.src = document.getElementById(id).src;
    });
  Promise.all([load('mark'), load('traveller')]).then(
    ([image, traveller]) => {
      try {
        scene = run(createScene(canvas, image, traveller), () => {
          root.dataset.slow = 'true';
          wantsText = true;
          show();
        });
        show();
        const asked = IDS.indexOf(location.hash.slice(1));
        if (asked > 0) go(stopProgress(asked));
      } catch (error) {
        console.warn('Journey: showing the still pages.', error.message);
        fail('webgl');
      }
    },
    () => fail('image'),
  );
}
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  fail('context-lost');
});
boot();
