// The homepage card for Journey: the walking figure on paper. Run when the artwork changes: node card.cjs
const sharp = require('../../node_modules/sharp');
const path = require('node:path');
const [W, H, K] = [600, 1000, 0.53];
const paper = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="2" seed="3"/>
    <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.27  0 0 0 0 0.18  0 0 0 0.14 0"/></filter></defs>
  <rect width="${W}" height="${H}" fill="#f4ead9"/><rect width="${W}" height="${H}" filter="url(#grain)"/>
  <circle cx="200" cy="190" r="58" fill="#b23a26" opacity="0.86"/>
  <ellipse cx="385" cy="${260 + (1272 - 80) * K}" rx="190" ry="7" fill="#22170f" opacity="0.14"/></svg>`);
(async () => {
  const source = path.join(__dirname, 'assets/source/pickelhaube-walking.webp');
  const art = await sharp(source).extract({ left: 45, top: 75, width: 1010, height: 1215 }).resize(Math.round(1010 * K)).png().toBuffer();
  await sharp(paper)
    .composite([{ input: art, left: Math.round((W - 1010 * K) / 2), top: 260 }])
    .webp({ quality: 86 })
    .toFile(path.join(__dirname, '../../review/public/journey-walker.webp'));
})();
