// Paints the pictures used when nothing moves. Run `node build.mjs` before and after.
const { chromium } = require('playwright');
const sharp = require('../../node_modules/sharp');
const path = require('node:path');
const page_ = 'file://' + path.join(__dirname, 'dist/journey.html');
const sizes = { wide: { width: 1200, height: 750 }, tall: { width: 390, height: 600 } };
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [shape, viewport] of Object.entries(sizes)) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: shape === 'tall' ? 2 : 1 });
    await page.goto(page_);
    await page.waitForFunction(() => window.__journey);
    await page.addStyleTag({ content: '.top, .chapters, .chapter, .step, .skip, body::before { display: none !important; }' });
    await page.evaluate(() => (document.querySelector('canvas').dataset.bare = 1));
    const moments = await page.evaluate(() => ({ ...window.__journey.stops, crossing: window.__journey.crossing }));
    for (const [name, p] of Object.entries(moments)) {
      await page.evaluate((p) => window.__journey.seek(p), p);
      const shot = await page.screenshot();
      await sharp(shot).webp({ quality: 68 }).toFile(path.join(__dirname, `assets/still-${name}-${shape}.webp`));
    }
    await page.close();
  }
  await browser.close();
  console.log('stills painted');
})();
