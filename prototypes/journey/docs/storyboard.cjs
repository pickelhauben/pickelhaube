// Draws the two storyboard sheets from the working prototype.
// Run after `node build.mjs && node stills.cjs`: node docs/storyboard.cjs
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const here = __dirname;
const read = (file) => fs.readFileSync(path.join(here, '..', file));
const image = (file) => `data:image/webp;base64,${read('assets/' + file).toString('base64')}`;
// The same path and land the page uses, so the sheets cannot drift from it.
const { LAND, IDS, STOPS, HOLDS, FLIGHTS } = new Function(
  `${read('src/maths.js')}\n${read('src/world.js')}\n${read('src/land.js')}\nreturn { LAND, IDS, STOPS, HOLDS, FLIGHTS };`,
)();

const INK = '#22170f';
const RED = '#a62f22';

const chapters = [
  { n: 1, title: '仙桃 Xiantao', q: 'Where does a name begin?',
    see: 'Low hills far off across a flat water plain. Reeds close to the eye. A boat. 張郡科 brushed in the sky.',
    next: 'The name and the hills break into brush strokes and gather into one river of ink.',
    ask: 'Your Xiantao memory. What the family meant by the name, if known.' },
  { n: 2, title: '武汉 Wuhan', q: 'What carries you across?',
    see: 'Yellow Crane Tower on its hill. The truss bridge runs from it towards the viewer. A pale city behind.',
    next: 'The ink straightens into level lines, like beams.',
    ask: 'What you remember here.' },
  { n: 3, title: '北京 Beijing', q: 'What holds a structure up?',
    see: 'The Great Wall along two mountain crests. In front, the Forbidden City: a corner tower, red walls, a great hall on its terraces.',
    next: 'The ink rises into one great wave and the camera crosses the Pacific.',
    ask: 'Story details and dates.' },
  { n: 4, title: 'Southern California', q: 'What changes when the shore changes?',
    see: 'Flat-topped bluffs, surf and two palms under a low red sun. Shorter than the others: one year.',
    next: 'Sea mist thickens along the coast and clears on a bay.',
    ask: 'The city, and what that year was.' },
  { n: 5, title: 'San Francisco', q: 'What do you keep, and what do you remake?',
    see: 'The Golden Gate Bridge running into the fog, round headlands behind, its reflection in the bay.',
    next: 'Fog dries into warm dust. The boat fades and the traveller walks.',
    ask: 'The moment that belongs here.' },
  { n: 6, title: 'Tucson', q: 'How do we build organizations that help people see the systems they live in?',
    see: 'Copper ridges, saguaros, a path running on out of sight. The dust gathers into 張郡科 again.',
    next: 'Three names open from the card. A link returns to Perspectives.',
    ask: 'When Lawrence and Pickelhaube enter the story.' },
];

const css = `
  * { box-sizing: border-box; margin: 0; }
  body { width: 1800px; padding: 48px; background: #fbf7ef; color: ${INK}; font: 18px/1.45 'Cormorant Garamond', Cormorant, Georgia, 'WenQuanYi Zen Hei', serif; }
  h1 { font-size: 36px; } h1 + p { font-size: 19px; color: #5a4a3c; margin: 4px 0 24px; }
  h2 { font-size: 26px; line-height: 1.2; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
  article { border: 1px solid #d8cbb8; background: #fffdf8; }
  article img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
  .body { padding: 16px; }
  .q { font-size: 21px; font-style: italic; margin: 6px 0 8px; }
  dt { font-weight: 700; font-size: 16px; margin-top: 8px; }
`;

const board = `<!doctype html><meta charset="utf-8"><style>${css}</style>
<h1>Journey 旅程 · six chapters, one scroll</h1>
<p>Every picture is a frame from the working prototype. Questions 1 to 5 are drafts. Question 6 is from the current site. Memories and dates are still blank.</p>
<div class="grid">${chapters
  .map(
    (c, i) => `<article><img src="${image(`still-${IDS[i]}-wide.webp`)}" alt="${c.title}"><div class="body">
      <h2>${c.n} · ${c.title}</h2><p class="q">${c.q}</p>
      <dl><dt>What you see</dt><dd>${c.see}</dd><dt>How it leaves</dt><dd>${c.next}</dd><dt>Needed from you</dt><dd>${c.ask}</dd></dl>
    </div></article>`,
  )
  .join('')}</div>`;

/* Second sheet: where things stand in depth, and what scrolling does. */
const label = (x, y, text, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 17}" fill="${o.fill || INK}" text-anchor="${o.anchor || 'start'}" ${o.bold ? 'font-weight="700"' : ''}>${text}</text>`;
const names = ['Xiantao', 'Wuhan', 'Beijing', 'Southern California', 'San Francisco', 'Tucson'];

function plan() {
  // Seen from above: left to right is the path, bottom is near the eye.
  const X = (x) => 230 + ((x + 50) / 510) * 1420;
  const Z = (z) => 372 - ((z - 20) / -175) * 340;
  const band = (z0, z1, fill, name, note) => `<rect x="230" y="${Z(z1)}" width="1420" height="${Z(z0) - Z(z1)}" fill="${fill}"/>${label(14, (Z(z0) + Z(z1)) / 2 - 2, name, { bold: true })}${label(14, (Z(z0) + Z(z1)) / 2 + 17, note, { size: 14, fill: '#5a4a3c' })}`;
  return `<svg viewBox="0 0 1700 470" width="1700">
    ${band(-70, -155, '#eee7da', 'Far', 'slow, pale, sets the scale')}
    ${band(-18, -70, '#e6dccb', 'Middle', 'landmarks, mist, coast')}
    ${band(8, -18, '#dccfb8', 'Near', 'reeds, palms, cacti pass by')}
    ${LAND.map(([x, z, w]) => `<path d="M${X(x - w)} ${Z(z) + 6}L${X(x)} ${Z(z) - 10}L${X(x + w)} ${Z(z) + 6}Z" fill="${INK}" opacity="${Math.max(0.2, 1 - -z / 160)}"/>`).join('')}
    <path d="M${X(0)} ${Z(15)}H${X(404)}" stroke="${RED}" stroke-width="4"/>
    ${STOPS.map((x, i) => `<circle cx="${X(x)}" cy="${Z(15)}" r="8" fill="${RED}"/><path d="M${X(x)} ${Z(15)}L${X(x - 14)} ${Z(-20)}M${X(x)} ${Z(15)}L${X(x + 14)} ${Z(-20)}" stroke="${RED}" stroke-dasharray="5 5" fill="none"/>${label(X(x), 404, names[i], { anchor: 'middle', fill: RED })}`).join('')}
    ${label(230, 444, 'Seen from above. The path is 404 units long. The camera rises a little between places and never turns. Field of view 42° on a desktop, 58° on a phone.')}
  </svg>`;
}

function timeline() {
  const X = (p) => 230 + p * 1420;
  const rows = [
    ...names.map((n, i) => [`${n}: words up`, HOLDS[i][0], HOLDS[i][1], '#8a7a66']),
    ...FLIGHTS.map(([a, b], i) => [`Ink flies to ${names[i + 1]}`, a, b, INK]),
  ];
  return `<svg viewBox="0 0 1700 ${rows.length * 30 + 50}" width="1700">
    ${[0, 0.25, 0.5, 0.75, 1].map((p) => `<path d="M${X(p)} 26V${rows.length * 30 + 30}" stroke="#d8cbb8"/>${label(X(p), 18, `${p * 100}% scrolled`, { anchor: 'middle', size: 14, fill: '#5a4a3c' })}`).join('')}
    ${rows.map(([name, a, b, fill], i) => `${label(14, 48 + i * 30, name, { bold: true })}<rect x="${X(a)}" y="${36 + i * 30}" width="${X(b) - X(a)}" height="16" fill="${fill}"/>`).join('')}
  </svg>`;
}

const depth = (frames) => `<!doctype html><meta charset="utf-8"><style>${css}
  h2 { margin: 32px 0 12px; }
  .frames { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
  .frames img { width: 100%; display: block; border: 1px solid #d8cbb8; }
  .frames p { font-size: 16px; margin-top: 6px; }
</style>
<h1>Journey · depth, camera and transition</h1>
<p>Drawn from the working prototype.</p>
<h2>Halfway through each crossing</h2>
<div class="frames">${frames}</div>
<h2>Where things stand</h2>
${plan()}
<h2>What scrolling does</h2>
${timeline()}`;

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const scene = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await scene.goto('file://' + path.join(here, '..', 'dist', 'journey.html'));
  await scene.waitForFunction(() => window.__journey);
  await scene.addStyleTag({ content: '.chapter, .step { display: none !important; }' });
  let frames = '';
  for (let i = 0; i < 5; i++) {
    await scene.evaluate((p) => window.__journey.seek(p), (FLIGHTS[i][0] + FLIGHTS[i][1]) / 2);
    const shot = await scene.screenshot({ type: 'jpeg', quality: 85 });
    frames += `<div><img src="data:image/jpeg;base64,${shot.toString('base64')}" alt=""><p>${names[i]} to ${names[i + 1]}</p></div>`;
  }
  const page = await browser.newPage({ viewport: { width: 1800, height: 900 } });
  const font = fs.readFileSync(path.join(here, '../../../review/public/_astro/CormorantGaramond-latin-wght.woff2')).toString('base64');
  const face = `<style>@font-face { font-family: 'Cormorant Garamond'; src: url(data:font/woff2;base64,${font}); }</style>`;
  for (const [name, html] of [['storyboard-chapters', board], ['storyboard-depth', depth(frames)]]) {
    await page.setContent(html + face);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(here, `${name}.png`), fullPage: true });
  }
  await browser.close();
  console.log('storyboards drawn');
})();
