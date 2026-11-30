'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
let chromium;
try { ({chromium} = require('playwright-core')); } catch (_) { /* optional */ }
const base = process.env.MOBILE_TEST_URL;
const executablePath = process.env.CHROMIUM_PATH;

test('installed app sees a site update notice, regular browser does not', {skip: !(chromium && base && executablePath), timeout: 60000}, async () => {
  const browser = await chromium.launch({executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    const context = await browser.newContext({userAgent: 'Mozilla/5.0 Chrome/120 Electron/30 Safari/537.36', serviceWorkers:'block'});
    try {
      const page = await context.newPage();
      let version = '1111111111111111';
      await page.route('**/api/site-version', route => route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({version})}));
      await page.goto(new URL('/', base).href);
      await page.waitForFunction(() => localStorage.getItem('chugc:site-revision') === '1111111111111111');
      assert.equal(await page.locator('#site-update-notice').count(), 0);
      version = '2222222222222222';
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await page.getByText('সাইটের নতুন তথ্য এসেছে।').waitFor();
      await page.getByRole('button', {name: 'বন্ধ করুন'}).click();
      assert.equal(await page.locator('#site-update-notice').count(), 0);
      assert.equal(await page.evaluate(() => localStorage.getItem('chugc:site-revision')), version);
      version = '3333333333333333';
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await page.getByText('সাইটের নতুন তথ্য এসেছে।').waitFor();
      await Promise.all([page.waitForLoadState('load'), page.getByRole('button', {name: 'রিফ্রেশ করুন'}).click()]);
      await page.waitForFunction(() => localStorage.getItem('chugc:site-revision') === '3333333333333333');
    } finally { await context.close(); }
    const regular = await browser.newContext({serviceWorkers:'block'});
    try {
      const page = await regular.newPage(); let checks = 0;
      await page.route('**/api/site-version', route => { checks++; return route.abort(); });
      await page.goto(new URL('/', base).href);
      assert.equal(checks, 0);
      assert.equal(await page.locator('#site-update-notice').count(), 0);
    } finally { await regular.close(); }
  } finally { await browser.close(); }
});
