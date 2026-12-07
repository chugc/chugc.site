'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let chromium;
try { ({chromium} = require('playwright-core')); } catch (_) {}
const base = process.env.MOBILE_TEST_URL, executablePath = process.env.CHROMIUM_PATH;

test('hero photo has no zoom animation while decorative motion remains', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/assets/css/pages.css'), 'utf8');
  assert.doesNotMatch(css, /hero-breathe|\.hero__media\s+img\s*\{[^}]*animation/);
  assert.match(css, /\.hero__rule i\s*\{\s*animation:\s*rule-turn/);
});

test('hero photo remains aligned across time, viewport sizes and zoom', {skip: !(chromium && base && executablePath), timeout: 30000}, async () => {
  const browser = await chromium.launch({executablePath, args:['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    for (const width of [320, 375, 768, 1280]) {
      const page = await browser.newPage({viewport:{width, height:850}, reducedMotion:'no-preference'});
      await page.clock.install();
      await page.goto(new URL('/', base).href);
      await page.locator('.hero__media img').evaluate(img => img.decode());
      for (const zoom of [1, 1.25, 0.8]) {
        await page.evaluate(z => { document.body.style.zoom = String(z); }, zoom);
        const read = () => page.locator('.hero__media img').evaluate(img => {
          const box = img.getBoundingClientRect(), parent = img.parentElement.getBoundingClientRect(), style = getComputedStyle(img);
          return {x:box.x, y:box.y, width:box.width, height:box.height, parentX:parent.x, parentY:parent.y,
            parentWidth:parent.width, parentHeight:parent.height, transform:style.transform, animation:style.animationName, fit:style.objectFit};
        });
        const before = await read();
        await page.clock.fastForward('00:32');
        const after = await read();
        assert.deepEqual(after, before, `${width}px zoom ${zoom} photo should not shift`);
        assert.equal(before.animation, 'none'); assert.equal(before.transform, 'none'); assert.equal(before.fit, 'cover');
        for (const [a, b] of [['x','parentX'], ['y','parentY'], ['width','parentWidth'], ['height','parentHeight']]) {
          assert.ok(Math.abs(before[a] - before[b]) < 1, `${width}px zoom ${zoom}: ${a} aligned`);
        }
      }
      await page.close();
    }
  } finally { await browser.close(); }
});
