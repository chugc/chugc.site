'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch (_) { /* optional browser dependency */ }
const base = process.env.MOBILE_TEST_URL;
const executablePath = process.env.CHROMIUM_PATH;

test('installed service worker serves labeled offline pages and restores online', { skip: !(chromium && base && executablePath), timeout: 120000 }, async () => {
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 375, height: 844 } });
  try {
    const page = await context.newPage();
    await page.goto(new URL('/', base).href);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const cachedUrls = await page.evaluate(async () => {
      const names = (await caches.keys()).filter((key) => key.startsWith('chugc-site-'));
      const cache = await caches.open(names[0]);
      return (await cache.keys()).map((req) => new URL(req.url).pathname);
    });
    for (const url of ['/', '/app/', '/teachers/', '/notices/', '/subjects/physics/', '/mahadin/', '/assets/photos/mahadin-2026-480.webp', '/assets/photos/mahadin-2026-900.webp', '/assets/js/site.js', '/assets/css/base.css']) assert.ok(cachedUrls.includes(url), url);
    await page.evaluate(() => localStorage.setItem('chugc:pwa-test', 'kept'));
    await context.setOffline(true);
    await page.goto(new URL('/teachers/', base).href);
    assert.ok(await page.locator('#offline-banner').isVisible());
    assert.equal(await page.locator('#offline-banner').getAttribute('data-offline-copy'), 'true', 'fallback is marked even if the browser has an HTTP cache');
    assert.ok((await page.locator('#offline-banner').innerText()).includes('পুরোনো হতে পারে'));
    assert.ok((await page.locator('h1').innerText()).includes('শিক্ষক'));
    await page.goto(new URL('/mahadin/', base).href);
    assert.ok(await page.locator('#offline-banner').isVisible());
    assert.ok(await page.locator('main img[alt="Mahadin-এর ছবি"]').evaluate(img => img.decode().then(() => img.naturalWidth > 0)), 'profile portrait available offline');
    await page.goto(new URL('/subjects/physics/', base).href);
    assert.ok(await page.locator('#offline-banner').isVisible());
    assert.equal(await page.locator('.scene-stage svg').count(), 1, 'local subject assets load offline');
    assert.equal(await page.evaluate(() => localStorage.getItem('chugc:pwa-test')), 'kept');
    const imagePage = await context.newPage();
    const imageResponse = await imagePage.goto(new URL('/assets/photos/class-routine.jpg', base).href);
    assert.match(imageResponse.headers()['content-type'], /^image\/jpeg/);
    await imagePage.close();
    await context.setOffline(false);
    // A cached fallback remains labeled even after connectivity returns, until reload.
    assert.ok(await page.locator('#offline-banner').isVisible());
    await page.reload();
    assert.ok(await page.locator('#offline-banner').isHidden());
  } finally { await context.close(); await browser.close(); }
});
