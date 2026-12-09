'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
let chromium;
try { ({chromium} = require('playwright-core')); } catch (_) {}
const base = process.env.MOBILE_TEST_URL, executablePath = process.env.CHROMIUM_PATH;

test('profile is reachable from the footer and fits mobile and desktop screens', {skip: !(chromium && base && executablePath), timeout:30000}, async () => {
  const browser = await chromium.launch({executablePath, args:['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    for (const width of [320, 375, 768, 1280]) {
      const page = await browser.newPage({viewport:{width,height:800}});
      await page.goto(new URL('/', base).href);
      await page.locator('.footer__credit a[href="/mahadin/"]').click();
      assert.equal(new URL(page.url()).pathname, '/mahadin/');
      assert.equal(await page.locator('h1').innerText(), 'Mahadin');
      const portrait = page.locator('main img[alt="Mahadin-এর ছবি"]');
      await portrait.evaluate(img => img.decode());
      assert.equal(await portrait.isVisible(), true);
      assert.ok(await portrait.evaluate(img => img.naturalWidth > 0 && img.naturalHeight > 0), 'portrait loaded');
      assert.match(await portrait.evaluate(img => img.currentSrc), /mahadin-2026-(480|900)\.webp$/);
      assert.equal(await portrait.evaluate(img => img.naturalHeight / img.naturalWidth), 1.5, 'new portrait has its original 2:3 aspect ratio');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width}px fits viewport`);
      assert.ok(await page.getByText('মানবিক', {exact:true}).isVisible());
      assert.equal(await page.locator('main a[href="tel:+8801974500165"]').isVisible(), true);
      const whatsapp = page.locator('main a[href="https://wa.me/8801974500165"]');
      assert.equal(await whatsapp.isVisible(), true);
      assert.equal(await whatsapp.getAttribute('rel'), 'noopener noreferrer');
      const source = page.locator('main a[href="https://hsc2027.de5.net/mahadin"]');
      assert.equal(await source.getAttribute('rel'), 'noopener noreferrer');
      await page.close();
    }
  } finally { await browser.close(); }
});
