'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
let chromium;
try { ({chromium} = require('playwright-core')); } catch (_) { /* optional browser test */ }
const base = process.env.MOBILE_TEST_URL;
const executablePath = process.env.CHROMIUM_PATH;

test('feedback form sends once, reports only confirmed acceptance, and retains failed text', {skip: !(chromium && base && executablePath), timeout: 60000}, async () => {
  const browser = await chromium.launch({executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  const context = await browser.newContext({viewport: {width: 375, height: 844}, serviceWorkers: 'block'});
  try {
    const page = await context.newPage();
    let status = 200, result = {accepted: true}, submitted = [];
    await page.route('**/api/feedback', async route => {
      submitted.push(route.request().postDataJSON());
      await route.fulfill({status, contentType: 'application/json', body: JSON.stringify(result)});
    });
    await page.goto(new URL('/feedback/', base).href);
    await page.locator('#feedback-name').fill('সুমন');
    await page.locator('#feedback-phone').fill('01712345678');
    await page.locator('#feedback-email').fill('user@example.com');
    await page.locator('#feedback-title').fill('পরীক্ষা');
    await page.locator('#feedback-body').fill('পরামর্শ');
    await page.locator('#feedback-form button').click();
    await page.getByText('আপনার মতামত পাঠানো হয়েছে। ধন্যবাদ!').waitFor();
    assert.deepEqual(submitted, [{name:'সুমন', phone:'01712345678', email:'user@example.com', title:'পরীক্ষা', body:'পরামর্শ', website:''}]);
    assert.equal(await page.locator('#feedback-name').inputValue(), '');
    assert.equal(await page.locator('#feedback-phone').inputValue(), '');
    assert.equal(await page.locator('#feedback-email').inputValue(), '');
    status = 429; result = {accepted: false, error: 'rate_limit'};
    await page.locator('#feedback-name').fill('সুমন');
    await page.locator('#feedback-title').fill('দ্বিতীয় বিষয়');
    await page.locator('#feedback-body').fill('লেখা রয়ে যাবে');
    await page.locator('#feedback-form button').click();
    await page.getByText('এই মুহূর্তে অনেক মতামত এসেছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।').waitFor();
    assert.deepEqual(submitted[1], {name:'সুমন', phone:'', email:'', title:'দ্বিতীয় বিষয়', body:'লেখা রয়ে যাবে', website:''});
    assert.equal(await page.locator('#feedback-body').inputValue(), 'লেখা রয়ে যাবে');
    status = 502; result = {accepted: false, error: 'unknown'};
    await page.locator('#feedback-form button').click();
    await page.getByText(/মতামত পৌঁছেছে কি না নিশ্চিত হওয়া যায়নি/).waitFor();
    assert.equal(await page.locator('#feedback-title').inputValue(), 'দ্বিতীয় বিষয়');
    const geometry = await page.evaluate(() => ({width: document.documentElement.scrollWidth, viewport: innerWidth}));
    assert.ok(geometry.width <= geometry.viewport + 1, 'no horizontal overflow on mobile');
  } finally { await context.close(); await browser.close(); }
});
