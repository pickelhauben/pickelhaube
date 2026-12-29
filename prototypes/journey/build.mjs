// One self-contained file that opens from disk: no server, nothing fetched.
//   node build.mjs                    the private page, with its placeholders
//   node build.mjs --site <file>      the public page, as the site build writes it
import fs from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { nav, sections } from './content.mjs';
const here = new URL('.', import.meta.url);
const site = process.argv[2] === '--site';
const out = site ? pathToFileURL(resolve(process.argv[3])) : new URL('dist/journey.html', here);
const about = 'A walk through the places in Lawrence Zhang’s life, drawn as one ink landscape: Xiantao, Wuhan, Beijing, Southern California, San Francisco and Tucson.';
const head = `<title>Journey · Lawrence Zhang</title>
<meta name="description" content="${about}">
<link rel="canonical" href="https://pickelhaube.vercel.app/journey">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:site_name" content="Lawrence Zhang">
<meta property="og:type" content="website">
<meta property="og:title" content="Journey · Lawrence Zhang">
<meta property="og:description" content="${about}">
<meta property="og:url" content="https://pickelhaube.vercel.app/journey">
<meta property="og:image" content="https://pickelhaube.vercel.app/og/journey.png">`;
const read = (path) => fs.readFileSync(new URL(path, here));
const data = (path, type) => `data:${type};base64,${read(path).toString('base64')}`;
const blank = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==';
const font = data('../../review/public/_astro/CormorantGaramond-latin-wght.woff2', 'font/woff2');
const hand = data('../../review/public/_astro/LawrenceEditorial-v02.woff2', 'font/woff2');
const css = read('src/journey.css').toString().replace('{{font}}', () => font).replace('{{hand}}', () => hand);
const parts = ['maths', 'world', 'land', 'solids', 'points', 'near', 'shaders', 'scene', 'travel', 'page'];
const js = `(() => {\n'use strict';\n${parts.map((p) => read(`src/${p}.js`).toString()).join('\n')}})();`;
const page = read('src/index.html').toString();
const html = (
  site
    ? page
        .replace('<meta name="robots" content="noindex, nofollow">\n', '')
        .replace('<title>Journey · private prototype</title>', () => head)
        .replace('<a href="https://pickelhaube.vercel.app/#explore">← Site</a>', '<a href="/#explore">← Site</a>')
        .replace('<footer class="note">Private prototype.</footer>\n', '')
    : page
)
  .replace('{{nav}}', () => nav())
  .replace('{{chapters}}', () => sections(site))
  .replace('{{css}}', () => css)
  .replace('{{js}}', () => js)
  .replaceAll('{{mark}}', () => data('assets/zhang-junke-ink.webp', 'image/webp'))
  .replaceAll('{{traveller}}', () => data('assets/traveller.webp', 'image/webp'))
  .replaceAll('{{signature}}', () => data('assets/signature-gold.webp', 'image/webp'))
  .replaceAll('{{symbol}}', () => data('assets/pickelhaube-symbol.webp', 'image/webp'))
  .replace(/\{\{still:([\w-]+)\}\}/g, (_, name) =>
    fs.existsSync(new URL(`assets/still-${name}.webp`, here)) ? data(`assets/still-${name}.webp`, 'image/webp') : blank,
  );
fs.mkdirSync(new URL('.', out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`${site ? 'site' : 'private'} page ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
