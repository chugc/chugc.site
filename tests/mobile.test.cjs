'use strict';
// Optional real-browser regression checks. Set MOBILE_TEST_URL and CHROMIUM_PATH,
// and install playwright-core outside the project (or make it available via NODE_PATH).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

let chromium;
try { ({ chromium } = require('playwright-core')); } catch (_) { /* optional dependency */ }
const base = process.env.MOBILE_TEST_URL;
const executablePath = process.env.CHROMIUM_PATH;
const enabled = Boolean(chromium && base && executablePath);
const PUBLIC = path.join(__dirname, '..', 'public');
function indexFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? indexFiles(path.join(dir, e.name)) : e.name === 'index.html' ? [path.join(dir, e.name)] : []);
}

test('mobile pages fit the viewport and interactive controls work', { skip: !enabled, timeout: 120000 }, async () => {
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'], headless: true });
  try {
    const routes = indexFiles(PUBLIC).map((file) => {
      const dir = path.relative(PUBLIC, path.dirname(file)).split(path.sep).join('/');
      return dir ? `/${dir}/` : '/';
    });
    routes.push('/404.html');
    for (const width of [320, 375, 390, 768]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
      for (const route of routes) {
        await page.goto(new URL(route, base).href, { waitUntil: 'load' });
        const dimensions = await page.evaluate(() => ({
          inner: innerWidth,
          scroll: document.documentElement.scrollWidth,
          brandRight: document.querySelector('.brand__bn').getBoundingClientRect().right,
          searchLeft: document.querySelector('[data-search-open]').getBoundingClientRect().left,
        }));
        assert.ok(dimensions.inner <= width + 1 && dimensions.scroll <= width + 1, `${width}px ${route} overflows: ${JSON.stringify(dimensions)}`);
        assert.ok(dimensions.brandRight <= dimensions.searchLeft + 1, `${width}px ${route} brand overlaps the search button`);
      }
      assert.deepEqual(errors, [], `${width}px JavaScript errors`);
      if (width === 375) {
        await page.goto(new URL('/', base).href);
        await page.locator('[data-nav-toggle]').click();
        assert.equal(await page.locator('#drawer').getAttribute('data-open'), 'true');
        await page.locator('[data-nav-close]').click();
        assert.equal(await page.locator('#drawer').getAttribute('data-open'), 'false');
        await page.locator('[data-search-open]').first().click();
        await page.locator('#searchInput').fill('physics');
        assert.ok(await page.locator('#searchResults a').count() > 0, 'search results appear');
        await page.locator('[data-search-close]').first().click();
        // Gallery must not contact the archive without a click; test the image UI with a local fixture.
        let archiveRequests = 0;
        await page.route('https://web.archive.org/**', async (route) => {
          archiveRequests++;
          if (archiveRequests === 1) await route.fulfill({ status: 200, contentType: 'image/webp', body: fs.readFileSync(path.join(PUBLIC, 'assets/photos/campus.webp')) });
          else await route.abort();
        });
        await page.goto(new URL('/gallery/', base).href);
        assert.equal(archiveRequests, 0, 'no third-party image loaded by default');
        const photos = page.locator('[data-archive-photo]');
        await photos.nth(0).locator('[data-photo-load]').click();
        await photos.nth(0).locator('[data-photo-status]').getByText('সংরক্ষিত ছবি লোড হয়েছে।').waitFor();
        assert.equal(archiveRequests, 1);
        await photos.nth(0).locator('[data-photo-load]').click();
        await photos.nth(0).locator('[data-photo-load]').click();
        assert.equal(archiveRequests, 1, 'showing a loaded photo does not re-fetch');
        await photos.nth(1).locator('[data-photo-load]').click();
        await photos.nth(1).locator('[data-photo-status]').getByText(/ছবি লোড করা যায়নি/).waitFor();
        assert.equal(await photos.nth(1).locator('.archive-card__frame img').count(), 0, 'failed image removed');
        await page.unroute('https://web.archive.org/**');
        await page.goto(new URL('/routine/', base).href);
        await page.locator('[data-routine-filter="মানবিক"]').click();
        assert.equal(await page.locator('#routine-body tr[data-dept]:visible').count(), 10);
        const scrollableTable = await page.locator('#routine-body .tablewrap').evaluate((el) => el.scrollWidth > el.clientWidth);
        assert.ok(scrollableTable, 'wide timetable scrolls inside its container');
        await page.goto(new URL('/study/', base).href);
        await page.locator('#tab-arts').click();
        assert.ok(await page.locator('#panel-arts').isVisible());
        assert.ok(await page.locator('#panel-science').isHidden());
        await page.goto(new URL('/subjects/', base).href);
        await page.locator('[data-dir-filter="science"]').click();
        assert.equal(await page.locator('#dir-list [data-group]:visible:not([data-group="science"])').count(), 0);
        const subjects = require('../data/subjects.json').subjects;
        for (const subject of subjects) {
          await page.goto(new URL(`/subjects/${subject.id}/`, base).href);
          assert.equal(await page.locator('.scene-stage svg').count(), 1, `${subject.id} scene`);
          assert.equal(await page.locator('.subject-scene').getAttribute('aria-hidden'), 'true');
        }
        await page.goto(new URL('/subjects/physics/', base).href);
        assert.equal(await page.locator('.scene-stage').evaluate((el) => getComputedStyle(el).position), 'absolute');
        await page.locator('.scene-toggle').click();
        assert.equal(await page.locator('.scene-toggle').getAttribute('aria-pressed'), 'true');
        assert.ok(await page.locator('html').evaluate((el) => el.classList.contains('motion-lite')));
        assert.ok(!(await page.locator('.scene-stage svg').evaluate((svg) => svg.animationsPaused())), 'lite mode keeps SMIL moving');
        assert.equal(await page.locator('.scene-stage animateMotion').first().getAttribute('dur'), '4.42s');
        await page.locator('footer').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => document.querySelector('.scene-stage svg').animationsPaused());
        await page.locator('.scene-toggle').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => !document.querySelector('.scene-stage svg').animationsPaused());
        await page.goto(new URL('/subjects/chemistry/', base).href);
        assert.equal(await page.locator('.scene-toggle').getAttribute('aria-pressed'), 'true', 'lite preference persists');
        assert.ok(await page.locator('.subject-scene [class*="sc-"]').first().evaluate((el) => getComputedStyle(el).animationName !== 'none'), 'scene retains animation');
        await page.goto(new URL('/', base).href);
        await page.locator('[data-nav-toggle]').click();
        assert.equal(await page.locator('.motion-menu').getAttribute('aria-pressed'), 'true');
        await page.locator('.motion-menu').click();
        assert.equal(await page.locator('.motion-menu').getAttribute('aria-pressed'), 'false');
        assert.equal(await page.locator('.hero__media img').evaluate((el) => getComputedStyle(el).animationName), 'none', 'hero photo stays still');
        assert.equal(await page.locator('.hero__rule i').evaluate((el) => getComputedStyle(el).animationName), 'rule-turn', 'other decoration remains animated');
      }
      await page.close();
    }
    const legacy = await browser.newPage({ viewport: { width: 375, height: 844 } });
    await legacy.goto(new URL('/', base).href);
    await legacy.evaluate(() => { localStorage.removeItem('chugc:motion-mode'); localStorage.setItem('chugc:scene-paused', 'true'); });
    await legacy.goto(new URL('/subjects/physics/', base).href);
    assert.ok(await legacy.locator('html').evaluate((el) => el.classList.contains('motion-paused')), 'old pause preference is preserved');
    assert.ok(await legacy.locator('.scene-stage svg').evaluate((svg) => svg.animationsPaused()));
    await legacy.locator('.scene-toggle').click();
    assert.ok(await legacy.locator('html').evaluate((el) => el.classList.contains('motion-lite')));
    await legacy.close();
    const reduced = await browser.newPage({ viewport: { width: 375, height: 844 }, reducedMotion: 'reduce' });
    await reduced.goto(new URL('/subjects/physics/', base).href);
    assert.ok(await reduced.locator('.scene-stage svg').evaluate((svg) => svg.animationsPaused()));
    assert.ok(await reduced.locator('.scene-toggle').isDisabled());
    await reduced.goto(new URL('/', base).href);
    assert.equal(await reduced.locator('.hero__media img').evaluate((el) => getComputedStyle(el).animationName), 'none');
    await reduced.close();
  } finally {
    await browser.close();
  }
});

test('subtle interface motion preserves the layout and respects motion preferences', { skip: !enabled, timeout: 30000 }, async () => {
  const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'], headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
    await page.goto(new URL('/', base).href);
    const card = page.locator('.card').filter({ has: page.locator('.card__icon .icon') }).first();
    const icon = card.locator('.card__icon .icon').first();
    await card.scrollIntoViewIfNeeded();
    assert.equal(await icon.evaluate((el) => getComputedStyle(el).transform), 'none');
    const before = await card.boundingBox();
    await card.hover();
    await page.waitForFunction((el) => getComputedStyle(el).transform !== 'none', await icon.elementHandle());
    const after = await card.boundingBox();
    assert.equal(after.width, before.width, 'interaction does not change card width');
    assert.equal(after.height, before.height, 'interaction does not change card height');
    await page.locator('.motion-head').click();
    assert.ok(await page.locator('html').evaluate((el) => el.classList.contains('motion-lite')));
    await card.hover();
    assert.equal(await icon.evaluate((el) => getComputedStyle(el).transform), 'none', 'light mode avoids extra UI transforms');
    await page.close();
    const reduced = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await reduced.goto(new URL('/', base).href);
    const reducedCard = reduced.locator('.card').filter({ has: reduced.locator('.card__icon .icon') }).first();
    await reducedCard.hover();
    assert.equal(await reducedCard.locator('.card__icon .icon').first().evaluate((el) => getComputedStyle(el).transform), 'none');
    await reduced.close();
  } finally { await browser.close(); }
});
