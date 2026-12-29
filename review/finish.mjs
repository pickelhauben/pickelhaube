/**
 * Runs after `astro build --root review` (see build:review in package.json).
 * Turns the reviewed pages into a site that can sit at the live address:
 * clean absolute links, link-preview images, sitemap.xml and robots.txt.
 */
import fs from 'node:fs';
import path from 'node:path';
import { renderOgImage, DISPLAY } from '../src/lib/og.ts';

// Link-preview colours, matching review/public/_astro/palette.v3.css.
const theme = (bg, accent) => ({ bg, accent, text: '#f4ecda', muted: accent, ...DISPLAY });
const hub = theme('#0c1916', '#d2a26a');
const sides = {
  worldview: hub,
  history: hub,
  economics: hub,
  economist: theme('#0a1417', '#93c2bd'),
  builder: theme('#170b07', '#ee9966'),
  person: theme('#14100a', '#dcb16a'),
  journey: theme('#14100a', '#dcb16a'),
  names: theme('#14100a', '#dcb16a'),
  philosophy: theme('#13070a', '#f0c585'),
  photographer: theme('#0d090e', '#dac6a8'),
};

const dist = 'review/dist';
const origin = 'https://pickelhaube.vercel.app';
const pages = fs
  .readdirSync(dist, { recursive: true })
  .filter((file) => file.endsWith('.html'))
  .sort();
const route = (file) => file.replace(/(^|\/)index\.html$/, '');
const missing = [];
const listed = [];

for (const file of pages) {
  const full = path.join(dist, file);
  // `../work/index.html` breaks when the page is opened as /economist, without
  // a trailing slash, so every local link becomes absolute: /work.
  const absolute = (url) => {
    if (/^(#|[a-z]+:)/.test(url)) return url;
    const { pathname, hash } = new URL(url, `http://local/${file}`);
    if (!fs.existsSync(path.join(dist, pathname))) missing.push(`${file}: ${url}`);
    return (pathname.replace(/\/index\.html$/, '') || '/') + hash;
  };
  const html = fs
    .readFileSync(full, 'utf8')
    .replace(/ (href|src)="([^"]*)"/g, (_, name, url) => ` ${name}="${absolute(url)}"`)
    .replace(
      / srcset="([^"]*)"/g,
      (_, set) => ` srcset="${set.replace(/[^\s,]+(?= \d+w)/g, absolute)}"`,
    );
  fs.writeFileSync(full, html);

  const image = html.match(/og:image" content="https:\/\/[^/]+\/([^"]+)"/)?.[1];
  if (image) {
    const [title] = html.match(/<title>([^<]*)/)[1].split(' · ');
    const label = file === 'index.html' ? 'Economics · Photography' : 'Lawrence Zhang';
    const out = path.join(dist, image);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, await renderOgImage(title, label, sides[file.split('/')[0]] ?? hub));
  }
  // The resume page has no text yet, so search engines are not pointed at it.
  if (!['404.html', 'resume/index.html'].includes(file)) listed.push(`${origin}/${route(file)}`);
}
if (missing.length) throw new Error(`Links to missing files:\n${missing.join('\n')}`);

fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((url) => `<url><loc>${url}</loc></url>`).join('\n')}\n</urlset>\n`,
);
fs.writeFileSync(
  path.join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
);
console.log(`✓ ${pages.length} pages finished, ${listed.length} in the sitemap`);

// Serve the pinned ESM build from this origin, including its MIT notice.
const space = path.join(dist, 'space');
fs.copyFileSync('node_modules/three/build/three.module.min.js', path.join(space, 'three.js'));
fs.copyFileSync('node_modules/three/LICENSE', path.join(space, 'three-license.txt'));

// Carry the selected doorway over the destination while the new page appears.
const home = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const doorway = home.split('<template shadowrootmode="open">')[1].split('</template>')[0];
const entry = '<template id="entry">' + doorway + '</template><script src="/space/arrive.js" defer></script>';
for (const side of ['economist', 'photographer', 'builder', 'person', 'philosophy', 'worldview', 'history', 'economics']) {
  const target = path.join(dist, side, 'index.html');
  const html = fs.readFileSync(target, 'utf8');
  fs.writeFileSync(target, html.replace('</body>', () => entry + '</body>'));
}
