// The contact sheet in the page is the single source of photographs, order and alt text.
// Without this script the sheet still works: each photograph links to its full-size file.
import { createCurl, edge, reach } from './photobooks/curl.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const albums = [...document.querySelectorAll('.row')].map((row) => ({
  slug: row.id,
  title: row.dataset.title,
  photos: [...row.querySelectorAll('.strip a')].map((link, i) => {
    const image = link.querySelector('img');
    const [w, h] = ['width', 'height'].map((side) => +image.getAttribute(side));
    const files = image.srcset
      .split(',')
      .map((part) => part.trim().split(' '))
      .map(([url, width]) => ({ url, width: parseInt(width) }));
    const { place, fold } = link.dataset;
    return { i, link, alt: image.alt, w, h, files, place, fold: +(fold ?? 0.5) };
  }),
}));
const books = [...document.querySelectorAll('.vol')];
const reader = $('reader');
const stage = $('stage');
const full = $('full');
const shelf = $('shelf');
const behind = [...document.querySelectorAll('.skip-link,.site-header,.room,.sheet,.endpaper')];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const swing = (t) => mix(ease(t), (1 - Math.cos(Math.PI * t)) / 2, 0.7); // a hand turning paper
const mix = (a, b, k) => a + (b - a) * k;
const el = (tag, name = '', css = '') => {
  const node = document.createElement(tag);
  node.className = name;
  node.style.cssText = css;
  return node;
};

let album = 0;
let at = 0; // the opening on show; 0 is the title page
let openings = [];
let page = {}; // the page size and how the book sits on this screen
let busy = false;
let waiting = 0; // one turn asked for while another is still in the air
let pushed = false; // this visit to the reader added a history entry
let opener = null;
let zoomed = null;
let frame = 0;

/* ---------- Pages ---------- */

function measure() {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const one = W < H * 1.15;
  let w;
  let h;
  if (one) {
    w = Math.min(W - 30, (H - 40) * 0.68, 640);
    h = Math.min(H - 40, w / 0.68);
  } else {
    h = Math.min(H - 44, 1000);
    w = Math.min(h * 0.82, (W - 48) / 2);
    h = w / 0.82;
  }
  w = Math.round(w);
  h = Math.round(h / 2) * 2;
  const sq = Math.max(3, Math.round(w * 0.014));
  page = { W, H, w, h, sq, one, shift: one ? -Math.round(w / 2) : 0 };
  for (const [name, value] of Object.entries({ pw: w, ph: h, sq, shift: page.shift }))
    reader.style.setProperty(`--${name}`, `${value}px`);
  reader.classList.toggle('one', one);
  fitted = 0;
}

/** Give every photograph its place. x runs from the spine, y from the top of the page. */
function layOut({ photos }) {
  const { w, h, one } = page;
  const result = [{ photos: [], title: true }];
  const rect = (photo, width, x, y) => {
    const high = (width * photo.h) / photo.w;
    return { photo, x: x(width), y: (h - high) * y, w: width, h: high };
  };
  const alone = (photo, left) => {
    const r = photo.w / photo.h;
    const width = one ? Math.min(w * 0.93, h * 0.92 * r) : Math.min(w * 0.86, h * 0.86 * r);
    return rect(photo, width, (n) => (w - n) / 2 - (left ? w : 0), 0.44);
  };
  const wide = (photo) =>
    !one && (photo.place ? photo.place === 'spread' : photo.w / photo.h >= 1.2);
  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    if (wide(photo)) {
      const { fold } = photo;
      const width = Math.min(w / Math.max(fold, 1 - fold), (h * 0.89 * photo.w) / photo.h);
      result.push({ photos: [rect(photo, width, (n) => -n * fold, 0.48)] });
    } else if (!one && photos[i + 1] && !wide(photos[i + 1])) {
      result.push({ photos: [alone(photo, true), alone(photos[++i], false)] });
    } else result.push({ photos: [alone(photo, false)] });
  }
  return result;
}
const opening = (i) =>
  Math.max(
    0,
    openings.findIndex((o) => o.photos.some(({ photo }) => photo.i === i)),
  );

/* A page is described once, and drawn twice: as HTML at rest and on a canvas while it turns. */
const FOLD = [
  [0, 0.24],
  [0.004, 0.1],
  [0.02, 0.035],
  [0.07, 0],
  [1, 0],
];
const foldCss = (side) =>
  `linear-gradient(${side === 'left' ? 270 : 90}deg,${FOLD.map(([x, a]) => `rgb(20 14 10/${a}) ${x * 100}%`)})`;
const images = new Map();
const paper = new Image();
paper.src = '/photobooks/paper.webp';

/** The smallest file that is sharp at this size, decoded and kept. */
function load({ photo, w }) {
  const need = w * Math.min(devicePixelRatio || 1, 2) * 0.92;
  const { url } = photo.files.find(({ width }) => width >= need) ?? photo.files.at(-1);
  if (!images.has(url)) {
    const image = new Image();
    image.src = url;
    images.set(url, { image, ready: image.decode().catch(() => {}) });
  }
  return images.get(url);
}
const fetchAround = (n) =>
  [n, n + 1, n - 1].forEach((i) => openings[i]?.photos.forEach((place) => load(place)));
const ready = (...which) =>
  Promise.all(which.flatMap((n) => openings[n]?.photos.map((place) => load(place).ready) ?? []));

/** What lies on one side of an opening. Left x runs from the page's own left edge. */
function side(n, name) {
  const from = name === 'left' ? -page.w : 0;
  const o = openings[n];
  if (!o) return { name, items: [] };
  if (o.title && name === 'left') return { name, end: true, items: [] };
  return {
    name,
    title: o.title,
    items: o.photos
      .filter(({ x, w }) => (name === 'left' ? x < -0.5 : x + w > 0.5))
      .map((place) => ({ ...place, x: place.x - from })),
  };
}
const lines = () => {
  const { w, h } = page;
  const { title } = albums[album];
  const size = Math.min(w * 0.135, (w * 1.55) / title.length);
  return [
    { text: title, y: h * 0.4, font: 600, size, ink: '#2a2024' },
    { text: 'Lawrence Zhang', y: h * 0.4 + w * 0.085, font: 500, size: w * 0.046, ink: '#6b5d5a' },
  ];
};
const serif = () => getComputedStyle(reader).getPropertyValue('--serif');

function html({ name, end, title, items }) {
  const { w, h } = page;
  const node = el('div', `page${end ? ' end' : ''}`);
  node.style.setProperty('--fold', foldCss(name));
  if (title) {
    const svg = lines().map(
      ({ text, y, font, size, ink }) =>
        `<text x="${w / 2}" y="${y}" text-anchor="middle" fill="${ink}" style="font:${font} ${size}px var(--serif)">${text}</text>`,
    );
    node.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${svg.join('')}</svg>`;
  }
  items.forEach((place) => {
    const image = new Image();
    image.decoding = 'sync';
    image.alt = '';
    image.draggable = false;
    image.src = load(place).image.src;
    image.style.cssText = `left:${place.x}px;top:${place.y}px;width:${place.w}px;height:${place.h}px`;
    node.append(image);
  });
  return node;
}
function paint(canvas, { name, end, title, items }, scale) {
  const { w, h } = page;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const c = canvas.getContext('2d', { alpha: false });
  c.scale(canvas.width / w, canvas.height / h);
  c.fillStyle = end ? reader.style.getPropertyValue('--end') : '#f5f2eb';
  c.fillRect(0, 0, w, h);
  if (!end && paper.complete && paper.naturalWidth) {
    c.fillStyle = c.createPattern(paper, 'repeat');
    c.fillRect(0, 0, w, h);
  }
  if (title) {
    c.textAlign = 'center';
    lines().forEach(({ text, y, font, size, ink }) => {
      c.font = `${font} ${size}px ${serif()}`;
      c.fillStyle = ink;
      c.fillText(text, w / 2, y);
    });
  }
  items.forEach((place) => {
    const { image } = load(place);
    if (image.complete && image.naturalWidth)
      c.drawImage(image, place.x, place.y, place.w, place.h);
  });
  const g =
    name === 'left' ? c.createLinearGradient(w, 0, 0, 0) : c.createLinearGradient(0, 0, w, 0);
  FOLD.forEach(([x, a]) => g.addColorStop(x, `rgba(20,14,10,${a})`));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  return canvas;
}

/** The book at rest: plain HTML, flat and sharp. */
function place() {
  const { photos } = albums[album];
  const o = openings[at];
  $('left').replaceChildren(html(side(at, 'left')));
  $('right').replaceChildren(html(side(at, 'right')));
  $('photos').replaceChildren(
    ...o.photos.map((spot) => {
      const { photo, x, y, w, h } = spot;
      const button = el(
        'button',
        '',
        `left:${x}px;top:${y - page.h / 2}px;width:${w}px;height:${h}px`,
      );
      button.setAttribute('aria-label', `View photograph ${photo.i + 1} whole. ${photo.alt}`);
      button.onclick = () => enlarge(photo, button);
      return button;
    }),
  );
  thickness(at);
  const last = at === openings.length - 1;
  const numbers = o.photos.map(({ photo }) => photo.i + 1).join('–');
  $('count').textContent = numbers ? `${numbers} of ${photos.length}` : '';
  $('prev').disabled = !at;
  $('pull-back').hidden = !at;
  $('pull-next').hidden = last;
  $('next').textContent = last ? 'Next book' : 'Next';
  const following = albums[(album + 1) % albums.length].title;
  $('next').setAttribute('aria-label', last ? `Next book: ${following}` : 'Next page');
  const hash = address(album, (o.photos[0]?.photo.i ?? -1) + 1);
  if (location.hash !== hash) history.replaceState(history.state, '', hash);
  fetchAround(at);
}
function thickness(n) {
  const all = page.sq * 0.75;
  const done = openings.length > 1 ? n / (openings.length - 1) : 1;
  const [left, right] = reader.querySelectorAll('.stack.left,.stack.right');
  left.style.width = `${1 + all * done * 0.9}px`;
  right.style.width = `${1 + all * (1 - done) * 0.9}px`;
}
const address = (n, number) => `#${albums[n].slug}-${number}`;

/* ---------- Turning a page ---------- */

let curl; // made on the first turn
let fitted = 0;
let quality = 1;
const faces = [el('canvas'), el('canvas')];

function run(ms, draw, done) {
  cancelAnimationFrame(frame);
  const start = performance.now();
  let frames = 0;
  const step = (now) => {
    const t = clamp((now - start) / ms);
    frames++;
    draw(t);
    if (t < 1) return void (frame = requestAnimationFrame(step));
    done(ms / frames);
  };
  frame = requestAnimationFrame(step);
}
/** Pick up a sheet. The pages beneath it are already the ones it will uncover. */
function lift(to, held) {
  const forward = to > at;
  const [early, late] = forward ? [at, to] : [to, at];
  curl ??= createCurl($('curl')) ?? false;
  if (!curl || curl.lost()) return null;
  const scale = Math.min(devicePixelRatio || 1, 2) * quality;
  if (fitted !== scale) {
    // The canvas runs on under the bar, so that a lifted corner is never cut off.
    const { W: width, H, w, h, shift } = page;
    const height = reader.clientHeight;
    curl.fit({ width, height, w, h, shift, rise: (height - H) / 2, scale });
    fitted = scale;
  }
  const back = page.one ? { name: 'left', items: [] } : side(late, 'left');
  try {
    curl.pages(paint(faces[0], side(early, 'right'), scale), paint(faces[1], back, scale));
  } catch {
    curl = false; // the browser won't hand the photographs to WebGL: change pages without it
    return null;
  }
  const sheet = { to, forward, held, t: forward ? 0 : 1 };
  curl.draw(sheet.t, held, forward);
  reader.classList.add('turning');
  $('photos').replaceChildren();
  $('left').replaceChildren(html(side(early, 'left')));
  $('right').replaceChildren(html(side(late, 'right')));
  return sheet;
}
const bend = (sheet, t) => curl.draw((sheet.t = t), sheet.held, sheet.forward);
function settle(sheet, keep, ms, curve = swing) {
  const from = sheet.t;
  const end = sheet.forward === keep ? 1 : 0;
  run(
    ms,
    (t) => bend(sheet, mix(from, end, curve(t))),
    (pace) => {
      // A device that can't keep up gets a lighter sheet next time.
      if (pace > 30 && quality > 0.5) quality = Math.max(0.5, quality * 0.7);
      if (keep) at = sheet.to;
      place();
      reader.classList.remove('turning');
      busy = false;
      const then = waiting;
      waiting = 0;
      if (then) turn(then);
    },
  );
}
async function turn(step) {
  if (reader.hidden || !full.hidden) return;
  if (busy) return void (waiting = drag ? 0 : step);
  const to = at + step;
  if (to < 0) return leave();
  if (to >= openings.length) return nextBook();
  busy = true;
  const visit = album;
  // Wait a moment for the photograph, so that a page never turns over empty.
  await Promise.race([ready(to), new Promise((done) => setTimeout(done, 900))]);
  if (reader.hidden || visit !== album) return void (busy = false);
  const sheet = still.matches ? null : lift(to, 0.82);
  if (sheet) return settle(sheet, true, page.one ? 850 : 1150);
  at = to;
  place();
  busy = false;
  if (!still.matches) {
    reader.classList.remove('fading');
    void reader.offsetWidth;
    reader.classList.add('fading');
  }
}

let drag = null;
let dragged = 0;
stage.addEventListener('pointerdown', (e) => {
  if (busy || e.button || !e.isPrimary) return void (drag = null);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sheet: null, trail: [] };
});
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (!drag.sheet) {
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
    const to = at + (dx < 0 ? 1 : -1);
    if (still.matches || !openings[to]) {
      const step = dx < 0 ? 1 : -1;
      if (Math.abs(dx) < 40) return;
      drag = null;
      dragged = performance.now();
      return void turn(step);
    }
    const box = stage.getBoundingClientRect();
    const spine = box.left + box.width / 2 + page.shift;
    const held = clamp((drag.y - box.top - (box.height - page.h) / 2) / page.h) > 0.5 ? 1 : 0;
    drag.sheet = lift(to, held);
    if (!drag.sheet) {
      drag = null;
      return void turn(to - at);
    }
    busy = true;
    stage.setPointerCapture(e.pointerId);
    // From the page's edge the paper follows the finger exactly; from further in, a little faster.
    const inward = dx < 0 ? drag.x - spine + page.w : spine + page.w - drag.x;
    drag.gain = page.one ? 1.9 : clamp((2 * page.w) / Math.max(inward, 1), 1, 1.8);
  }
  const { sheet, gain } = drag;
  const moved = ((e.clientX - drag.x) * gain) / page.w;
  const x = sheet.forward ? 1 + Math.min(0, moved) : -1 + Math.max(0, moved);
  drag.trail = [...drag.trail.slice(-4), [e.timeStamp, e.clientX]];
  bend(sheet, reach(clamp(x, -0.98, 0.98), sheet.held, sheet.forward));
});
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { sheet, trail } = drag;
  drag = null;
  if (!sheet) return;
  dragged = performance.now();
  const [first, last] = [trail[0], trail.at(-1)];
  const speed = first && last[0] > first[0] ? (last[1] - first[1]) / (last[0] - first[0]) : 0;
  const flung = Math.abs(speed) > 0.35 && e.type === 'pointerup';
  const done = sheet.forward ? sheet.t : 1 - sheet.t;
  const keep = flung ? speed < 0 === sheet.forward : done > 0.42;
  settle(sheet, keep, mix(320, 800, keep ? 1 - done : done), (t) => 1 - (1 - t) ** 3);
}
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);
// The click that ends a drag is not a tap on the photograph under it.
stage.addEventListener(
  'click',
  (e) => performance.now() - dragged < 350 && (e.stopPropagation(), e.preventDefault()),
  true,
);

/* ---------- Taking a book from the shelf, and putting it back ---------- */

/** Stand a copy of the shelf's book on the stage. k: 0 on the shelf, 1 open on the table. */
function copy(n) {
  const { w, h, sq, shift, W, H } = page;
  const vol = books[n];
  const spot = vol.querySelector('.book');
  const width = w + sq;
  const height = h + sq * 2;
  const box = vol.getBoundingClientRect();
  const size = { w: spot.offsetWidth, h: spot.offsetHeight };
  const book = spot.cloneNode(true);
  const thick = parseFloat(vol.style.getPropertyValue('--thick'));
  const angle = parseFloat(vol.style.getPropertyValue('--turn'));
  book.style.cssText = `${vol.getAttribute('style')};--w:${width}px;--h:${height}px;--sq:${sq}px`;
  book.querySelector('img').sizes = `${Math.round(width * 0.72)}px`;
  const inside = html(side(at, 'left'));
  inside.style.cssText += `;inset:${sq}px 0 ${sq}px ${sq}px`;
  if (!page.one) book.querySelector('.inner').append(inside);
  book.querySelector('.leaf').append(html(side(at, 'right')));
  const from = {
    x: box.left + size.w / 2 - W / 2,
    y: box.top + size.h / 2 - H / 2,
    sx: size.w / width,
    sy: size.h / height,
  };
  const pose = (k) => {
    const go = ease(clamp(k * 1.5));
    const lid = ease(clamp(k * 1.55 - 0.55));
    const flat = ease(clamp(k * 1.25 - 0.1));
    // The closed book comes to the middle. It moves aside as the cover needs the room.
    const x = mix(mix(from.x, page.one ? 0 : width * 0.12, go), width / 2 + shift, lid);
    const lift = Math.sin(Math.PI * go) * -14;
    const eye = 1 / mix(from.sx / 1700, 1 / 3400, go);
    const back = 1 - 0.13 * Math.sin(Math.PI * clamp(k)); // stands off a little while it opens
    const lean = mix(angle * (1 - go), 0, flat) + Math.sin(Math.PI * clamp(k * 1.1)) * angle * 0.25;
    book.style.transform =
      `translate(${x}px,${mix(from.y, 0, go) + lift}px) ` +
      `scale(${mix(from.sx, 1, go) * back},${mix(from.sy, 1, go) * back}) perspective(${eye}px) ` +
      `rotateX(${Math.sin(Math.PI * clamp(k * 1.05)) * 16}deg) rotateY(${lean}deg) ` +
      `translateZ(${-((thick * width) / 2 - 2) * flat}px)`;
    book.style.setProperty('--lid', lid);
    reader.style.setProperty('--room', clamp(k * 2.4));
  };
  return { book, pose };
}
function carry(n, opening, ms, done) {
  // A link to a photograph leaves the page scrolled down, with the shelf out of sight.
  const spot = books[n].getBoundingClientRect();
  if (spot.bottom < 0 || spot.top > innerHeight) scrollTo({ top: 0, behavior: 'instant' });
  const { book, pose } = copy(n);
  pose(opening ? 0 : 1);
  stage.append(book);
  reader.classList.add('moving');
  books[n].classList.add('taken');
  run(
    ms,
    (t) => pose(opening ? t : 1 - t),
    () => {
      books[n].classList.remove('taken');
      reader.classList.remove('moving');
      reader.style.removeProperty('--room');
      done();
      book.remove();
    },
  );
}

/** Show the reader with album n open at photograph i, or at its title page when i is -1. */
function show(n, i) {
  cancelAnimationFrame(frame);
  reader.classList.remove('turning', 'moving', 'fading');
  stage.querySelector(':scope > .book')?.remove();
  books.forEach((book) => book.classList.remove('taken'));
  drag = null;
  busy = false;
  waiting = 0;
  const fresh = reader.hidden;
  album = n;
  behind.forEach((node) => (node.inert = true));
  reader.hidden = false;
  root.style.overflow = 'hidden';
  const cloth = books[n].style.getPropertyValue('--cloth').trim();
  const end = cloth.match(/\w\w/g).map((pair) => Math.round(parseInt(pair, 16) * 0.74));
  reader.style.setProperty('--cloth', cloth);
  reader.style.setProperty('--end', `rgb(${end})`);
  $('name').textContent = albums[n].title;
  measure();
  openings = layOut(albums[n]);
  at = i < 0 ? 0 : opening(i);
  place();
  if (fresh) stage.focus({ preventScroll: true });
}
function open(n, i, from) {
  opener = from;
  history.pushState(null, '', address(n, i + 1));
  pushed = true;
  show(n, i);
  if (i < 0) take(n);
}
/** Play the book's way from the shelf to the table. */
function take(n) {
  if (still.matches) return;
  busy = true;
  carry(n, true, 1700, () => (busy = false));
}
function nextBook() {
  const n = (album + 1) % albums.length;
  opener = books[n];
  const then = () => {
    show(n, -1);
    take(n);
  };
  if (still.matches) return then();
  busy = true;
  carry(album, false, 900, then);
}
function hide() {
  reader.hidden = true;
  behind.forEach((node) => (node.inert = false));
  root.style.overflow = '';
  busy = false;
  (opener ?? books[album]).focus({ preventScroll: true });
  opener = null;
}
let closing = false;
function close() {
  if (reader.hidden || closing) return;
  if (!full.hidden) shut();
  pushed = false;
  cancelAnimationFrame(frame);
  if (still.matches || reader.classList.contains('moving')) {
    show(album, -1);
    return hide();
  }
  reader.classList.remove('turning');
  drag = null;
  busy = closing = true;
  const done = () => {
    closing = false;
    reader.style.opacity = '';
    hide();
  };
  // Opened from the contact sheet, the shelf is out of sight: fade back to the photograph there.
  if (opener && !books.includes(opener))
    return run(260, (t) => (reader.style.opacity = 1 - t), done);
  carry(album, false, 1100, done);
}
function leave() {
  if (closing) return;
  if (pushed) return history.back(); // Back closes the reader, see route()
  history.replaceState(null, '', location.pathname + location.search);
  close();
}

/* ---------- The whole photograph ---------- */

function enlarge({ w, h, link, alt }, button) {
  zoomed = button;
  const photo = new Image(w, h);
  photo.src = link.href;
  photo.alt = alt;
  full.querySelector('img')?.remove();
  full.append(photo);
  full.classList.remove('actual');
  full.hidden = false;
  reader.inert = true;
  $('shut').focus();
}
function shut() {
  full.hidden = true;
  reader.inert = false;
  (zoomed?.isConnected ? zoomed : stage).focus({ preventScroll: true });
}
full.onclick = (e) => {
  if (e.target.tagName !== 'IMG') return shut();
  const { offsetX, offsetY, target } = e;
  const [x, y] = [offsetX / target.width, offsetY / target.height];
  if (!full.classList.toggle('actual')) return;
  full.scrollTo(x * target.width - innerWidth / 2, y * target.height - innerHeight / 2);
};

/* ---------- Controls ---------- */

const plain = (e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);
books.forEach((book, n) => {
  book.onclick = (e) => {
    if (!plain(e)) return;
    e.preventDefault();
    if (reader.hidden) open(n, -1, book);
  };
});
albums.forEach(({ title, photos }, n) =>
  photos.forEach(({ link, alt }, i) => {
    link.setAttribute('aria-label', `Open ${title} photograph ${i + 1}. ${alt}`);
    link.onclick = (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      open(n, i, link);
    };
  }),
);
shelf.onpointermove = (e) => {
  if (e.pointerType !== 'mouse' || still.matches) return;
  shelf.style.setProperty('--ry', `${((e.clientX / innerWidth - 0.5) * 7).toFixed(2)}deg`);
  shelf.style.setProperty('--rx', `${((0.5 - e.clientY / innerHeight) * 3).toFixed(2)}deg`);
};
$('next').onclick = $('pull-next').onclick = () => turn(1);
$('prev').onclick = $('pull-back').onclick = () => turn(-1);
$('close').onclick = leave;
addEventListener('keydown', (e) => {
  if (!full.hidden) return void (e.key === 'Escape' && shut());
  if (reader.hidden || closing || !plain(e)) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') turn(1);
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') turn(-1);
  else if (e.key === 'Home') !busy && show(album, -1);
  else if (e.key === 'End') !busy && show(album, albums[album].photos.length - 1);
  else if (e.key === 'Escape') leave();
  else return;
  e.preventDefault();
});
let resized = 0;
addEventListener('resize', () => {
  if (reader.hidden || closing) return;
  clearTimeout(resized);
  resized = setTimeout(() => {
    if (!reader.hidden && !closing) show(album, openings[at].photos[0]?.photo.i ?? -1);
  }, 120);
});

/** #waterlines-2 opens that photograph, #waterlines-0 the title page. #frame-2 is Desert's earlier address. */
function route() {
  const [, slug, number] =
    location.hash.replace('#frame-', '#desert-').match(/^#(.+)-(\d+)$/) ?? [];
  const n = albums.findIndex((a) => a.slug === slug);
  if (n >= 0 && +number <= albums[n].photos.length) show(n, number - 1);
  else close();
}
addEventListener('popstate', route);
route();
