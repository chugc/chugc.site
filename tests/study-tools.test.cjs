'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let chromium;
try { ({ chromium } = require('playwright-core')); } catch (_) {}
const base = process.env.MOBILE_TEST_URL, executablePath = process.env.CHROMIUM_PATH;

test('practice labels and study features are present', () => {
  const practice = fs.readFileSync(path.join(__dirname, '../public/practice/index.html'), 'utf8');
  assert.doesNotMatch(practice, /শিক্ষকের যাচাই বাকি|AI-খসড়া|AI-রচিত|বোর্ড-অনুমোদিত মডেল টেস্ট/);
  const study = fs.readFileSync(path.join(__dirname, '../public/study/index.html'), 'utf8');
  assert.match(study, /study-tools\.js/);
  assert.match(study, /study-chapters/);
  assert.match(study, /0029VbEUympG8l5Eh3ZoBJ2E/);
});

test('notes, tasks, timer, Bangladesh-day history and backup work locally', { skip: !(chromium && base && executablePath), timeout: 30000 }, async () => {
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 800}});
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.clock.install({time: new Date('2026-12-05T19:00:00Z')});
    await page.goto(new URL('/study/', base).href);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.locator('#study-note').fill('আমার নোট');
    await page.locator('#study-chapter').selectOption({index: 1});
    assert.equal(await page.locator('#study-note').inputValue(), '');
    await page.locator('#study-chapter').selectOption({index: 0});
    assert.equal(await page.locator('#study-note').inputValue(), 'আমার নোট');
    await page.locator('#study-minutes').fill('12');
    await page.locator('#study-manual button').click();
    assert.match(await page.locator('#study-week').innerText(), /2026-12-06 — 12 মিনিট/);
    await page.locator('#study-task').fill('পড়া শেষ'); await page.locator('#study-task-form button').click();
    await page.locator('#study-tasks input').check();
    await page.locator('[data-timer-start]').click();
    assert.equal(await page.locator('#study-chapter').isDisabled(), true);
    await page.clock.fastForward('25:00');
    assert.match(await page.locator('#study-chapter-total').innerText(), /37 মিনিট/);
    assert.equal(await page.locator('#study-chapter').isDisabled(), false);
    for (let i = 0; i < 3; i++) {
      await page.locator('[data-timer-start]').click(); await page.clock.fastForward('05:00');
      await page.locator('[data-timer-start]').click(); await page.clock.fastForward('25:00');
    }
    assert.equal(await page.locator('#timerLabel').innerText(), 'দীর্ঘ বিরতি');
    assert.equal(await page.locator('#timerDisplay').innerText(), '১৫:০০');
    await page.reload();
    assert.equal(await page.locator('#study-note').inputValue(), 'আমার নোট');
    assert.equal(await page.locator('#study-tasks input').isChecked(), true);
    const downloadPromise = page.waitForEvent('download'); await page.locator('#study-export').click();
    const download = await downloadPromise;
    const backup = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    assert.equal(backup.study.sessions.length, 5);
    await page.locator('#study-note').fill('পরিবর্তন');
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#study-import').setInputFiles({name:'backup.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(backup))});
    await page.locator('#study-status').getByText(/ব্যাকআপ ফিরিয়ে আনা হয়েছে/).waitFor();
    assert.equal(await page.locator('#study-note').inputValue(), 'আমার নোট');
    await page.locator('#study-import').setInputFiles({name:'bad.json', mimeType:'application/json', buffer:Buffer.from('{}')});
    await page.locator('#study-status').getByText(/ব্যাকআপ পড়া যায়নি/).waitFor();
    assert.equal(await page.locator('#study-note').inputValue(), 'আমার নোট');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
