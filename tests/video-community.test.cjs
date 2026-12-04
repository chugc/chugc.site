'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {data} = require('../scripts/lib/core.cjs');
const K = require('../scripts/lib/components.cjs');
const read = p => fs.readFileSync(path.join(__dirname, '..', 'public', p), 'utf8');
let chromium;
try { ({chromium} = require('playwright-core')); } catch (_) {}
const base = process.env.MOBILE_TEST_URL, executablePath = process.env.CHROMIUM_PATH;

test('each subject has its own labelled class search, and the directory is grouped', () => {
  const study = read('study/index.html');
  const directory = study.slice(study.indexOf('id="video-classes"'), study.indexOf('id="student-community"'));
  for (const group of ['সাধারণ বিষয়', 'বিজ্ঞান', 'মানবিক', 'ব্যবসায় শিক্ষা']) assert.ok(directory.includes(group));
  for (const s of data.subjects.subjects) {
    assert.ok(directory.includes(`/subjects/${s.id}/#video-classes`), s.id);
    const page = read(`subjects/${s.id}/index.html`);
    assert.ok(page.includes('id="video-classes"'), s.id);
    assert.ok(page.includes(K.subjectClassUrl(s).replace(/&/g, '&amp;')), s.id);
    assert.ok(page.includes('YouTube-এ ক্লাস খুঁজুন'), s.id);
  }
  assert.ok(!directory.includes('whatsapp.com/channel/'), 'community is separate from class directory');
});

test('community links are compact and placed alongside student resources, not at the top', () => {
  for (const route of ['index.html', 'study/index.html']) {
    const page = read(route);
    assert.ok(page.indexOf('id="student-community"') > 0);
    assert.ok(page.indexOf('id="student-community"') > page.indexOf(route === 'index.html' ? 'id="subjects-title"' : 'id="video-classes"'));
    assert.ok(page.indexOf('id="student-community"') > page.indexOf(route === 'index.html' ? 'id="pathways-title"' : 'id="focus-timer"'));
    assert.ok(page.includes('https://whatsapp.com/channel/0029VbEUympG8l5Eh3ZoBJ2E'));
    assert.ok(page.includes('https://hsc2027.de5.net/student-group'));
    assert.ok(page.includes('HSC ২০২৭'));
  }
});

test('mobile community and subject class links are usable', {skip: !(chromium && base && executablePath), timeout: 30000}, async () => {
  const browser = await chromium.launch({executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    const page = await browser.newPage({viewport:{width:320,height:800}});
    for (const route of ['/', '/study/', '/subjects/ict/', '/subjects/marketing/']) {
      await page.goto(new URL(route, base).href);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, route);
      if (route === '/' || route === '/study/') {
        const community = page.locator('#student-community');
        assert.equal(await community.getByRole('link', {name: /WhatsApp চ্যানেল/}).isVisible(), true);
        assert.equal(await community.getByRole('link', {name: /গ্রুপের তথ্য/}).isVisible(), true);
      } else {
        const link = page.locator('#video-classes').getByRole('link', {name: /YouTube/});
        assert.equal(await link.isVisible(), true);
        assert.match(await link.getAttribute('href'), /^https:\/\/www\.youtube\.com\/results\?search_query=/);
      }
    }
  } finally { await browser.close(); }
});
