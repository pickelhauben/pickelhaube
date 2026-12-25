// The contact sheet in the page is the single source of photographs, order and alt text.
// Without this script the sheet still works: each photograph links to its full-size file.
const $ = (id) => document.getElementById(id);
const albums = [...document.querySelectorAll('.row')].map((row) => ({
  slug: row.id,
  title: row.dataset.title,
  photos: [...row.querySelectorAll('.strip a')].map((link) => {
    const image = link.querySelector('img');
    return { link, image, w: +image.getAttribute('width'), h: +image.getAttribute('height') };
  }),
}));
const books = [...document.querySelectorAll('.vol')];
const reader = $('reader');
const pages = $('pages');
const full = $('full');
const room = document.querySelector('.room');
const shelf = $('shelf');
const behind = [...document.querySelectorAll('.skip-link,.site-header,.room,.sheet,.endpaper')];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let album = 0;
let at = 0;
let opening = false;
let pushed = false; // this visit to the reader added a history entry
let opener = null;
let zoomed = null;

const address = (n, i) => `#${albums[n].slug}-${i + 1}`;
const plain = (e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);

books.forEach((book, n) => {
  book.onclick = (e) => {
    if (!plain(e)) return;
    e.preventDefault();
    open(n, book);
  };
});
albums.forEach(({ title, photos }, n) =>
  photos.forEach(({ link, image }, i) => {
    link.setAttribute('aria-label', `Open ${title} photograph ${i + 1}. ${image.alt}`);
    link.onclick = (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      start(n, i, link);
    };
  }),
);
shelf.onpointermove = (e) => {
  if (e.pointerType !== 'mouse' || still.matches) return;
  shelf.style.setProperty('--ry', `${((e.clientX / innerWidth - 0.5) * 7).toFixed(2)}deg`);
  shelf.style.setProperty('--rx', `${((0.5 - e.clientY / innerHeight) * 3).toFixed(2)}deg`);
};

/** Bring the book forward, open its cover, then show its first photograph. */
async function open(n, link) {
  if (opening) return;
  if (still.matches) return start(n, 0, link);
  opening = true;
  const r = link.getBoundingClientRect();
  const book = link.querySelector('.book');
  const scale = Math.min((innerHeight * 0.8) / r.height, (innerWidth * 0.62) / r.width, 1.9);
  const x = innerWidth / 2 - r.left - r.width / 2 + r.width * 0.2;
  const y = innerHeight / 2 - r.top - r.height * 0.44;
  link.classList.add('open');
  room.classList.add('away');
  book.style.transform = `translate(${x}px,${y}px) scale(${scale}) rotateY(0deg)`;
  await wait(900);
  start(n, 0, link);
  await wait(300);
  link.classList.remove('open');
  room.classList.remove('away');
  book.style.transform = '';
  opening = false;
}
function start(n, i, from) {
  opener = from;
  history.pushState(null, '', address(n, i));
  pushed = true;
  show(n, i);
}

function fit() {
  const s = getComputedStyle(pages.firstChild);
  const w = pages.clientWidth - parseFloat(s.paddingLeft) * 2;
  const h = pages.clientHeight - parseFloat(s.paddingTop) * 2;
  albums[album].photos.forEach((p, i) =>
    pages.children[i].style.setProperty(
      '--fit',
      `${Math.floor(Math.min(w, (h * p.w) / p.h, p.w))}px`,
    ),
  );
}
function page({ image, w, h, link }, i) {
  const figure = document.createElement('figure');
  const button = document.createElement('button');
  const photo = image.cloneNode();
  figure.style.setProperty('--r', `${w}/${h}`);
  photo.sizes = `(max-aspect-ratio:${w}/${h}) 100vw, ${Math.round((w / h) * 92)}vh`;
  button.setAttribute('aria-label', `View photograph ${i + 1} at full size. ${image.alt}`);
  button.onclick = () => enlarge({ image, w, h, link }, button);
  button.append(photo);
  figure.append(button);
  return figure;
}
function show(n, i) {
  const fresh = reader.hidden || n !== album;
  album = n;
  behind.forEach((el) => (el.inert = true));
  reader.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  if (fresh) {
    $('name').textContent = albums[n].title;
    pages.replaceChildren(...albums[n].photos.map(page));
  }
  fit();
  pages.scrollTo({ left: i * pages.clientWidth, behavior: 'instant' });
  mark(i);
  if (fresh) pages.focus({ preventScroll: true });
}
function mark(i) {
  at = i;
  const { photos } = albums[album];
  const more = i < photos.length - 1;
  $('count').textContent = `${i + 1} of ${photos.length}`;
  $('prev').style.visibility = i ? '' : 'hidden';
  $('next').textContent = more ? 'Next' : 'Next book';
  $('next').setAttribute(
    'aria-label',
    more ? 'Next photograph' : `Next book: ${albums[(album + 1) % albums.length].title}`,
  );
  [...pages.children].forEach((figure, n) => {
    figure.inert = n !== i;
    if (Math.abs(n - i) < 2) figure.querySelector('img').loading = 'eager';
  });
  if (location.hash !== address(album, i)) history.replaceState(null, '', address(album, i));
}
const next = () =>
  at < albums[album].photos.length - 1 ? show(album, at + 1) : show((album + 1) % albums.length, 0);
const prev = () => at && show(album, at - 1);

function close() {
  if (reader.hidden) return;
  if (!full.hidden) shut();
  reader.hidden = true;
  behind.forEach((el) => (el.inert = false));
  document.documentElement.style.overflow = '';
  (opener ?? books[album]).focus({ preventScroll: true });
  opener = null;
  pushed = false;
}
function leave() {
  if (pushed) return history.back(); // Back closes the reader, see route()
  history.replaceState(null, '', location.pathname);
  close();
}

function enlarge({ image, w, h, link }, button) {
  zoomed = button;
  const photo = new Image(w, h);
  photo.src = link.href;
  photo.alt = image.alt;
  full.querySelector('img')?.remove();
  full.append(photo);
  full.hidden = false;
  reader.inert = true;
  full.scrollTo((w - innerWidth) / 2, (h - innerHeight) / 2);
  $('shut').focus();
}
function shut() {
  full.hidden = true;
  reader.inert = false;
  zoomed?.focus({ preventScroll: true });
}

pages.onscroll = () => {
  const i = Math.round(pages.scrollLeft / pages.clientWidth);
  if (!reader.hidden && i !== at && i < albums[album].photos.length) mark(i);
};
$('next').onclick = next;
$('prev').onclick = prev;
$('close').onclick = leave;
full.onclick = shut;
addEventListener('keydown', (e) => {
  if (!full.hidden) return void (e.key === 'Escape' && shut());
  if (reader.hidden || !plain(e)) return;
  if (e.key === 'ArrowRight') next();
  else if (e.key === 'ArrowLeft') prev();
  else if (e.key === 'Escape') leave();
  else return;
  e.preventDefault();
});
addEventListener('resize', () => {
  if (reader.hidden) return;
  fit();
  pages.scrollTo({ left: at * pages.clientWidth, behavior: 'instant' });
});

/** #waterlines-2 opens that photograph. #frame-2 is Desert's earlier address for the same thing. */
function route() {
  const [, slug, number] =
    location.hash.replace('#frame-', '#desert-').match(/^#(.+)-(\d+)$/) ?? [];
  const n = albums.findIndex((a) => a.slug === slug);
  if (n >= 0 && albums[n].photos[number - 1]) show(n, number - 1);
  else close();
}
addEventListener('popstate', route);
route();
