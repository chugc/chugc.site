'use strict';
// Structural + content tests for the built site.  node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.resolve(__dirname, '..', 'public');
const S = require('../scripts/lib/structure.cjs');
const { data } = require('../scripts/lib/core.cjs');

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const files = walk(PUBLIC);
const pages = files.filter((f) => f.endsWith('.html'));
const read = (f) => fs.readFileSync(f, 'utf8');
const rel = (f) => path.relative(PUBLIC, f);
const fileFor = (url) => (url.endsWith('/') ? path.join(PUBLIC, url, 'index.html') : path.join(PUBLIC, url));

test('the build produced every declared page', () => {
  assert.ok(pages.length >= 40, `only ${pages.length} pages`);
  for (const p of S.allPages) {
    if (p.id === 'notfound') continue;
    assert.ok(fs.existsSync(fileFor(p.path)), `missing page for ${p.path}`);
  }
});

test('every page is a complete, well-formed document', () => {
  for (const f of pages) {
    const s = read(f);
    assert.match(s, /^<!DOCTYPE html>/, `${rel(f)} doctype`);
    assert.match(s, /<html lang="bn"/, `${rel(f)} lang`);
    assert.match(s, /<\/html>\s*$/, `${rel(f)} closing html`);
    assert.ok(s.includes('<main id="main"'), `${rel(f)} main landmark`);
    assert.match(s, /<h1[\s>]/, `${rel(f)} h1`);
    assert.strictEqual((s.match(/<h1[\s>]/g) || []).length, 1, `${rel(f)} exactly one h1`);
    assert.ok(s.includes('skip-link'), `${rel(f)} skip link`);
    assert.ok(s.includes('<meta name="description"'), `${rel(f)} description`);
  }
});

test('internal links and local assets resolve', () => {
  const problems = [];
  for (const f of pages) {
    const s = read(f);
    for (const m of s.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      const url = m[1];
      if (['/manifest.webmanifest', '/robots.txt', '/sitemap.xml'].includes(url) || url.startsWith('/assets')) {
        if (!fs.existsSync(path.join(PUBLIC, url))) problems.push(`${rel(f)} -> missing ${url}`);
        continue;
      }
      if (!fs.existsSync(fileFor(url))) problems.push(`${rel(f)} -> broken ${url}`);
    }
  }
  assert.deepStrictEqual(problems, []);
});

test('there are no off-site scripts, fonts or trackers', () => {
  for (const f of pages) {
    const s = read(f);
    assert.doesNotMatch(s, /<script[^>]+src="https?:/, `${rel(f)} remote script`);
    assert.doesNotMatch(s, /fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com/, `${rel(f)} CDN font/library`);
    assert.doesNotMatch(s, /google-analytics|googletagmanager|fbq\(/, `${rel(f)} tracker`);
  }
});

test('fonts are served locally and exist', () => {
  for (const f of ['hind-siliguri-regular.woff2', 'hind-siliguri-semibold.woff2', 'hind-siliguri-bold.woff2', 'bengali-numerals.woff2']) {
    assert.ok(fs.existsSync(path.join(PUBLIC, 'assets/fonts', f)), `font ${f}`);
    assert.ok(fs.statSync(path.join(PUBLIC, 'assets/fonts', f)).size > 1000, `font ${f} has content`);
  }
  assert.ok(fs.existsSync(path.join(PUBLIC, 'assets/fonts/OFL.txt')), 'font licence');
});

test('photographs referenced by the pages exist and are sized', () => {
  for (const url of ['/assets/photos/campus.webp', '/assets/photos/college-profile.jpg', '/assets/photos/honours-bangla.jpg', '/assets/photos/honours-history.jpg']) {
    const f = path.join(PUBLIC, url);
    assert.ok(fs.existsSync(f), url);
    assert.ok(fs.statSync(f).size > 2000, `${url} not empty`);
  }
});

test('Mahadin profile is linked and searchable with source and listed details', () => {
  for (const file of pages) assert.match(read(file), /তথ্য ও ধারণা:\s*<b><a href="\/mahadin\/">Mahadin<\/a><\/b>/, rel(file));
  const about = read(fileFor('/about/site/'));
  assert.match(about, /<a href="\/mahadin\/">Mahadin<\/a>/);
  const profile = read(fileFor('/mahadin/'));
  for (const text of ['Mahadin', 'তথ্য ও ধারণা', 'দ্বাদশ', 'মানবিক', 'https://hsc2027.de5.net/mahadin', '/assets/photos/mahadin-2026-480.webp', '/assets/photos/mahadin-2026-900.webp']) assert.ok(profile.includes(text), text);
  assert.ok(profile.includes('href="tel:+8801974500165"'));
  assert.ok(profile.includes('href="https://wa.me/8801974500165"'));
  assert.ok(profile.includes('Mahadin-এর যোগাযোগ'));
  const feedback = read(fileFor('/feedback/'));
  assert.ok(feedback.includes('href="/mahadin/"'));
  assert.ok(!feedback.includes('https://wa.me/8801974500165'));
  assert.ok(!feedback.includes('+880 1974-500165'));
  for (const file of ['assets/photos/mahadin-2026-480.webp', 'assets/photos/mahadin-2026-900.webp']) assert.ok(fs.statSync(path.join(PUBLIC, file)).size > 1000, file);
  for (const file of ['sitemap.xml', 'sitemap-pages.xml', 'assets/js/search-index.js', 'sw.js']) assert.ok(read(path.join(PUBLIC, file)).includes('/mahadin/'), file);
});

test('Night is not linked from public pages or listed in discovery files', () => {
  for (const file of pages) assert.doesNotMatch(read(file), /(?:href|action)="\/(?:night|admin)(?:\/|"|\?)/i, rel(file));
  for (const file of ['sitemap.xml', 'sitemap-pages.xml', 'assets/js/search-index.js', 'sw.js', 'robots.txt']) {
    assert.ok(!read(path.join(PUBLIC, file)).includes('/night/'), file);
  }
});

test('institutional facts are consistent everywhere', () => {
  const home = read(path.join(PUBLIC, 'index.html'));
  assert.ok(home.includes('১২৯৪১২'), 'EIIN present on the home page');
  assert.ok(home.includes('১৮০২'), 'NU college code on the home page');
  assert.ok(home.includes('চুনারুঘাট সরকারি কলেজ'), 'college name');
  assert.ok(home.includes('<strong>এটি একটি অনানুষ্ঠানিক তথ্যভিত্তিক সাইট।</strong>'), 'unofficial site label is emphasized');
  assert.ok(home.includes('১৯৬৯'), 'founding year');
});

test('routine table contains all five teaching days and three departments', () => {
  const s = read(path.join(PUBLIC, 'routine', 'index.html'));
  for (const day of ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার']) assert.ok(s.includes(day), day);
  for (const dep of ['বিজ্ঞান', 'মানবিক', 'ব্যবসায় শিক্ষা']) assert.ok(s.includes(dep), dep);
  assert.ok(s.includes('পদার্থবিজ্ঞান'), 'physics period');
  assert.ok(s.includes('হিসাববিজ্ঞান'), 'accounting period');
});

test('every subject page lists its chapters and a tracker control', () => {
  for (const subj of data.subjects.subjects) {
    const s = read(path.join(PUBLIC, 'subjects', subj.id, 'index.html'));
    for (const c of subj.chapters) {
      const rendered = c.name.replace(/&/g, '&amp;').replace(/'/g, '&#39;');
      assert.ok(s.includes(rendered), `${subj.id} chapter ${c.key}`);
    }
    assert.ok(s.includes(`data-subject="${subj.id}"`), `${subj.id} tracker inputs`);
    assert.ok(s.includes('data-progress-for'), `${subj.id} progress bar`);
  }
});

test('teacher page lists every teacher with a dialable number', () => {
  const s = read(path.join(PUBLIC, 'teachers', 'index.html'));
  const all = data.teachers.departments.flatMap((d) => d.teachers);
  for (const t of all) assert.ok(s.includes(t.name), t.name);
  for (const t of all) assert.ok(s.includes(`tel:${t.tel}`), `${t.name} tel link`);
});

test('exam page is clearly labelled as tentative', () => {
  const s = read(path.join(PUBLIC, 'exam-2027', 'index.html'));
  assert.ok(/চূড়ান্ত নয়/.test(s), 'tentative marker');
  assert.ok(s.includes('৬ জুন') && s.includes('৭ জুলাই'), 'date range');
});

test('search index is generated and non-trivial', () => {
  const s = read(path.join(PUBLIC, 'assets', 'js', 'search-index.js'));
  const json = JSON.parse(s.replace(/^[\s\S]*?window\.__CHUGC_INDEX__ = /, '').replace(/;\s*$/, ''));
  assert.ok(json.length > 400, `index has ${json.length} entries`);
  assert.ok(json.some((i) => i.t.includes('পদার্থবিজ্ঞান')), 'subject entries');
  assert.ok(json.some((i) => i.t.includes('অধ্যক্ষ') || i.t.includes('মান্নান')), 'teacher entries');
});

test('quiz data is embedded and answers stay within the option range', () => {
  const s = read(path.join(PUBLIC, 'practice', 'index.html'));
  const m = s.match(/<script type="application\/json" id="quiz-data">([\s\S]*?)<\/script>/);
  assert.ok(m, 'quiz json');
  const banks = JSON.parse(m[1]);
  let n = 0;
  for (const bank of Object.values(banks)) {
    assert.ok(bank.questions.length > 0, `${bank.id} has questions`);
    for (const q of bank.questions) {
      n++;
      assert.ok(q.options.length >= 2, 'options');
      assert.ok(q.answer >= 0 && q.answer < q.options.length, `answer range in ${bank.id}`);
      assert.ok(typeof q.q === 'string' && q.q.length > 4, 'prompt');
    }
  }
  assert.ok(n > 150, `${n} questions`);
});

test('sitemap and robots are valid', () => {
  const sm = read(path.join(PUBLIC, 'sitemap.xml'));
  assert.match(sm, /<urlset/);
  const count = (sm.match(/<loc>/g) || []).length;
  assert.ok(count >= 40, `${count} urls`);
  assert.ok(!sm.includes('/search/'), 'search is excluded');
  const simple = read(path.join(PUBLIC, 'sitemap-pages.xml'));
  assert.match(simple, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.doesNotMatch(simple, /<lastmod>|<changefreq>|<priority>/, 'do not invent dates or optional metadata');
  const locations = text => [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepStrictEqual(locations(simple).map(url => new URL(url).pathname), locations(sm).map(url => new URL(url).pathname));
  assert.equal(new Set(locations(simple)).size, locations(simple).length);
  for (const url of locations(simple)) {
    const parsed = new URL(url);
    assert.equal(parsed.origin, 'https://chugc.cyou');
    const file = parsed.pathname === '/' ? path.join(PUBLIC, 'index.html') : path.join(PUBLIC, parsed.pathname, 'index.html');
    assert.ok(fs.existsSync(file), `sitemap page exists: ${url}`);
    assert.doesNotMatch(read(file), /<meta name="robots" content="noindex/);
  }
  assert.ok(!simple.includes('/feedback/') && !simple.includes('/search/') && !simple.includes('/404.html'));
  const robots = read(path.join(PUBLIC, 'robots.txt'));
  assert.match(robots, /Sitemap: https:\/\/chugc\.site\/sitemap\.xml/);
});

test('manifest is valid JSON with the site identity', () => {
  const m = JSON.parse(read(path.join(PUBLIC, 'manifest.webmanifest')));
  assert.strictEqual(m.name, 'cgc');
  assert.strictEqual(m.short_name, 'cgc');
  assert.strictEqual(m.start_url, '/');
  assert.ok(m.icons.length);
});

test('privacy: no password fields and no credential-looking inputs', () => {
  for (const f of pages) {
    const s = read(f);
    assert.doesNotMatch(s, /type="password"/i, `${rel(f)} has a password field`);
  }
});

test('build is reproducible (--check passes)', () => {
  const { execFileSync } = require('node:child_process');
  execFileSync(process.execPath, [path.resolve(__dirname, '../scripts/build.cjs'), '--check'], { stdio: 'pipe' });
});

test('routine rows remain complete for department filtering', () => {
  const html = read(path.join(PUBLIC, 'routine', 'index.html'));
  const table = html.match(/<table class="data rt">([\s\S]*?)<\/table>/)[1];
  const rows = [...table.matchAll(/<tr data-dept="([^"]+)">([\s\S]*?)<\/tr>/g)];
  assert.strictEqual(rows.length, 30);
  for (const [, department, row] of rows) {
    assert.strictEqual((row.match(/<(?:td|th)\b/g) || []).length, 11, `${department}: full row with day, grade, department, seven periods and break`);
    assert.doesNotMatch(row, /rowspan=/);
  }
});

test('search chapter links point to real anchors', () => {
  const index = read(path.join(PUBLIC, 'assets/js/search-index.js'));
  const entries = JSON.parse(index.replace(/^[\s\S]*?window\.__CHUGC_INDEX__ = /, '').replace(/;\s*$/, ''));
  for (const entry of entries.filter((i) => i.href.includes('#chapter-'))) {
    const [url, id] = entry.href.split('#');
    assert.ok(read(fileFor(url)).includes(`id="${id}"`), entry.href);
  }
});

test('subject animations are locally available and clearly attributed', () => {
  const scenes = read(path.join(PUBLIC, 'assets/vendor/subject-scenes/subject-scene.js'));
  const styles = read(path.join(PUBLIC, 'assets/vendor/subject-scenes/subject-scene.css'));
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(scenes, /pauseAnimations/);
  assert.ok(fs.existsSync(path.join(PUBLIC, 'assets/vendor/subject-scenes/LICENSE.txt')));
  assert.match(read(path.join(PUBLIC, 'assets/vendor/subject-scenes/NOTICE.txt')), /numb-netizen\/Temp/);
  for (const subject of data.subjects.subjects) {
    const html = read(path.join(PUBLIC, 'subjects', subject.id, 'index.html'));
    assert.ok(html.includes(`data-scene="${subject.id}"`), `${subject.id} scene`);
    assert.ok(html.includes('data-motion-toggle'), `${subject.id} lightweight control`);
    assert.ok(html.includes('class="scene-stage"'), `${subject.id} background stage`);
    assert.ok(html.includes('/assets/vendor/subject-scenes/subject-scene.js'), `${subject.id} script`);
  }
});

test('new information distinguishes source reports and indexed historical notices', () => {
  const page = read(path.join(PUBLIC, 'notices/index.html'));
  assert.ok(page.includes('আমার সকাল ২৪'));
  assert.ok(page.includes('স্বাধীনভাবে যাচাই করা হয়নি'));
  assert.ok(page.includes('সরাসরি যাচাই করা যায়নি'));
  assert.ok(page.includes('২০২৬ সালের পুরোনো বিজ্ঞপ্তি'));
  assert.ok(page.includes('https://amarsokal24.com/'));
});

test('Cloudflare config serves static pages and enables branch previews', () => {
  const text = read(path.join(__dirname, '../wrangler.jsonc'));
  const config = JSON.parse(text.replace(/^\s*\/\/.*$/gm, ''));
  assert.strictEqual(config.name, 'main');
  assert.strictEqual(config.assets.directory, './public');
  assert.strictEqual(config.assets.not_found_handling, '404-page');
  assert.strictEqual(config.main, './worker/index.mjs');
  assert.strictEqual(config.assets.binding, 'ASSETS');
  assert.deepStrictEqual(config.assets.run_worker_first, ['/*', '!/assets/*', '!/sw.js', '!/manifest.webmanifest']);
  assert.deepStrictEqual(config.d1_databases, [{binding:'CONTENT_DB', database_name:'chugc-site', database_id:'47f99ae1-0b2c-4894-b3ac-1cb8f4e4ce17'}]);
  assert.deepStrictEqual(config.previews, {}, 'do not declare a production D1 binding in preview config');
  assert.ok(fs.existsSync(path.resolve(__dirname, '..', config.assets.directory, 'index.html')));
});

test('archive galleries and college notice retain sources and dates', () => {
  const gallery = require('../data/archive-gallery.json');
  const html = read(fileFor('/gallery/'));
  const notice = read(fileFor('/notices/'));
  assert.strictEqual(gallery.photos.length, 10);
  assert.strictEqual(gallery.videos.length, 15);
  assert.strictEqual(new Set(gallery.videos.map((v) => v.id)).size, gallery.videos.length);
  for (const photo of gallery.photos) assert.ok(html.includes(photo.url), photo.url);
  for (const video of gallery.videos) assert.ok(html.includes(`youtube.com/watch?v=${video.id}`), video.id);
  assert.ok(!/<img[^>]+src="https:\/\/(?:web\.archive\.org|.*youtube)/.test(html), 'no automatic third-party media');
  assert.ok(html.includes('১৫ নভেম্বর ২০২৫') && html.includes('প্রাপ্যতা যাচাই করা যায়নি'));
  for (const text of ['২০২৬/৭৭', '৩০ নভেম্বর ২০২৬', '১ ডিসেম্বর থেকে ৮ ডিসেম্বর ২০২৬', 'সাপ্লিমেন্টারি', 'সরকারি ছুটির দিন ব্যতীত']) assert.ok(notice.includes(text), text);
  assert.ok(notice.includes('/assets/photos/class-suspended-notice-2026.jpg'));
  assert.ok(fs.existsSync(path.join(PUBLIC, 'assets/photos/class-suspended-notice-2026.jpg')));
  assert.ok(notice.includes('id="parents-meeting"'), 'old link remains an archive');
  assert.ok(!read(fileFor('/')).includes('১–৮ ডিসেম্বর শ্রেণি ও পাঠদান বন্ধ'), 'old closure is not promoted on the homepage');
  assert.ok(read(fileFor('/routine/')).includes('/notices/#college-notice'));
  assert.ok(read(fileFor('/gallery/')).includes('/notices/#college-notice'));
});

test('institutional and preparation paths are distinct and count note matches source data', () => {
  const home = read(fileFor('/'));
  assert.ok(home.includes('কলেজের তথ্য ও প্রস্তুতি আলাদা পথে'));
  assert.ok(home.includes('id="college-information"') && home.includes('id="preparation"'));
  assert.ok(home.includes('HSC ২০২৭ খসড়া') && home.includes('চূড়ান্ত নয়'));
  const totals = Object.fromEntries(['common', 'science', 'humanities', 'commerce'].map((group) => [group, data.subjects.subjects.filter((s) => s.group === group).reduce((sum, s) => sum + s.chapters.length, 0)]));
  assert.deepStrictEqual(totals, { common: 159, science: 75, humanities: 75, commerce: 85 });
  for (const url of ['/', '/academics/', '/departments/', '/subjects/', '/tracker/', '/study/']) {
    const html = read(fileFor(url));
    for (const text of ['সংখ্যার নোট:', '৩৯৪', '১৫৯', '৭৫', '৮৫', 'সাধারণ বিষয় আলাদা', 'যাচাইকৃত পাঠ্য অধ্যায়ের সংখ্যা নয়']) assert.ok(html.includes(text), `${url}: ${text}`);
  }
});

test('institutional pages retain sources and do not repeat old verification badges', () => {
  const teacher = read(fileFor('/teachers/'));
  assert.ok(teacher.includes('https://chugc.bond/teachers.html'));
  assert.ok(!teacher.includes('পুরোনো তথ্য · যাচাই বাকি'));
  assert.ok(teacher.includes('পুরোনো অনলাইন তালিকার নাম ও পদবি'), 'archived-only teachers remain distinguished');
  const routine = read(fileFor('/routine/'));
  assert.ok(routine.includes('প্রকাশের তারিখ উৎসে উল্লেখ নেই'));
  assert.ok(routine.includes('/assets/photos/class-routine.jpg'));
  assert.ok(read(fileFor('/admission/')).includes('এটি চলমান ভর্তি বিজ্ঞপ্তি নয়'));
  assert.ok(read(fileFor('/exam-2027/')).includes('খসড়া'));
  for (const url of ['/', '/teachers/', '/routine/', '/departments/', '/departments/science/', '/departments/humanities/', '/departments/commerce/']) {
    const html = read(fileFor(url));
    assert.ok(!html.includes('পুরোনো তথ্য · যাচাই বাকি'), url);
    assert.ok(!html.includes('বর্তমান কার্যকারিতা যাচাই করা হয়নি'), url);
  }
});

test('reader-facing source links use the requested sites and retain the animation license files', () => {
  for (const url of ['/teachers/', '/notices/', '/about/site/', '/exam-2027/', '/tracker/', '/study/', '/subjects/physics/']) {
    const html = read(fileFor(url));
    assert.doesNotMatch(html, /https:\/\/github\.com\/(?:chugc\/Web-Linked-Structure|numb-netizen\/Temp)/, url);
  }
  const notices = read(fileFor('/notices/'));
  const teacher = read(fileFor('/teachers/'));
  const about = read(fileFor('/about/site/'));
  assert.match(notices, /href="https:\/\/chugc\.bond\/#college-notice"[^>]*>উৎস রিপোজিটরি দেখুন/);
  assert.match(teacher, /href="https:\/\/chugc\.bond\/teachers\.html"[^>]*>উৎস রিপোজিটরির<\/a> তালিকা থেকে নেওয়া/);
  assert.doesNotMatch(about, /বিষয়ভিত্তিক অ্যানিমেশন[^<]*<a href="https:\/\/hsc2027\.de5\.net\/physics"/);
  assert.ok(fs.existsSync(path.join(PUBLIC, 'assets/vendor/subject-scenes/LICENSE.txt')));
  assert.ok(read(path.join(PUBLIC, 'assets/vendor/subject-scenes/NOTICE.txt')).includes('numb-netizen/Temp'));
  assert.ok(read(fileFor('/app/')).includes('https://github.com/chugc/chugc.site/actions'), 'app build links remain usable');
});

test('site description distinguishes static pages, server-side feedback and local study data', () => {
  const about = read(fileFor('/about/site/'));
  const feedback = read(fileFor('/feedback/'));
  assert.doesNotMatch(about, /সম্পূর্ণ স্ট্যাটিক|কোনো ডেটাবেস বা সার্ভার-সাইড স্ক্রিপ্ট নেই|কোনো পাসওয়ার্ড বা ব্যক্তিগত তথ্য চায় না/);
  for (const text of ['স্ট্যাটিক ফাইল', 'Cloudflare Worker', 'Google Apps Script', 'মোবাইল নম্বর ও ইমেইল ঐচ্ছিক', 'স্টাডি নোট', 'যাচাই করা হয়নি']) assert.ok(about.includes(text), text);
  for (const text of ['Cloudflare Worker', 'Google Apps Script', 'সংবেদনশীল তথ্য পাঠাবেন না']) assert.ok(feedback.includes(text), text);
});

test('feedback form is available and the supplied NU profile link is used', () => {
  const feedback = read(fileFor('/feedback/'));
  assert.match(feedback, /id="feedback-form"/);
  assert.match(feedback, /name="title"[^>]*maxlength="120"/);
  assert.match(feedback, /name="body"[^>]*maxlength="500"/);
  assert.match(feedback, /name="name"[^>]*required/);
  assert.match(feedback, /name="phone"[^>]*type="tel"/);
  assert.match(feedback, /name="email"[^>]*type="email"/);
  assert.doesNotMatch(feedback, /name="(?:phone|email)"[^>]*required/);
  assert.match(feedback, /আপনার মতামত বা পরামর্শ সাইট পরিচালকের কাছে যাবে/);
  assert.ok(feedback.indexOf('কোন বিষয়ে কোথায় যোগাযোগ করবেন') < feedback.indexOf('id="feedback-form"'));
  for (const text of ['ভর্তি রোল', 'কলেজ অফিসে পাঠানো হয় না', `tel:${data.college.contact.phones[0].dial}`, `mailto:${data.college.contact.email}`, 'href="/teachers/"', 'href="/contact/"']) assert.ok(feedback.includes(text), text);
  assert.doesNotMatch(feedback, /Google Apps Script সেবায়|পাসওয়ার্ড, ফোন নম্বর বা ব্যক্তিগত তথ্য এখানে লিখবেন না/);
  assert.match(feedback, /\/assets\/js\/feedback-v2\.js/);
  assert.ok(data.college.portals.some((p) => p.id === 'nu-profile' && p.url === 'http://103.113.200.68/nu-app/college/profile/1802'));
  assert.ok(pages.some((f) => read(f).includes('http://103.113.200.68/nu-app/college/profile/1802')));
});

test('displayed phone numbers use copyable ASCII digits and match dial targets', () => {
  const people = [data.teachers.principal, ...data.teachers.council, ...data.teachers.departments.flatMap((d) => d.teachers)];
  for (const person of people) {
    assert.match(person.phone, /^01[3-9][0-9]{8}$/, person.name);
    assert.strictEqual(person.tel, '+88' + person.phone, person.name);
  }
  for (const phone of data.college.contact.phones) {
    assert.match(phone.display, /^\+?[0-9]+$/, phone.labelBn);
    const dial = phone.display.startsWith('0') ? '+88' + phone.display : phone.display;
    assert.strictEqual(phone.dial, dial, phone.labelBn);
  }
  for (const file of pages) {
    for (const match of read(file).matchAll(/<a\b[^>]*href="tel:([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
      const text = match[2].replace(/<[^>]*>/g, '');
      assert.ok(!/[০-৯]/.test(text), `${rel(file)}: Bengali phone digits`);
      const visible = text.replace(/[^+0-9]/g, '');
      if (visible) assert.strictEqual(visible.startsWith('0') ? '+88' + visible : visible, match[1], `${rel(file)}: phone and tel mismatch`);
    }
  }
});

test('installable app links, icons and offline protections are present', () => {
  const manifest = JSON.parse(read(path.join(PUBLIC, 'manifest.webmanifest')));
  for (const size of ['192x192', '512x512']) {
    const icon = manifest.icons.find((i) => i.sizes === size && i.type === 'image/png');
    assert.ok(icon, size);
    assert.ok(fs.existsSync(path.join(PUBLIC, icon.src)), icon.src);
  }
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.display, 'standalone');
  const page = read(fileFor('/app/'));
  for (const text of ['Android', 'Windows', 'Linux', 'ইন্টারনেট', 'পুরোনো হতে পারে']) assert.ok(page.includes(text), text);
  const worker = read(path.join(PUBLIC, 'sw.js'));
  assert.match(worker, /url\.origin !== self\.location\.origin/);
  assert.match(worker, /request\.method !== 'GET'/);
  assert.match(worker, /data-offline-copy/);
  for (const file of pages) assert.ok(read(file).includes('id="offline-banner" hidden'), `${rel(file)} offline status`);
});

test('direct college-domain links carry the reported status and renewal appeal', () => {
  const direct = [];
  for (const f of pages) {
    const html = read(f);
    for (const match of html.matchAll(/href="(https?:\/\/chugc\.edu\.bd(?:[/?#][^"]*)?)"/gi)) {
      direct.push(rel(f));
      const context = html.slice(Math.max(0, match.index - 700), match.index + match[0].length + 700);
      assert.match(context, /class="small muted domain-status"/, `${rel(f)}: status near ${match[1]}`);
      assert.ok(context.includes(data.domainStatus.statusAsReported), `${rel(f)}: reported status`);
      assert.ok(context.includes('BTCL-এ দেখা গেছে'), `${rel(f)}: source attribution`);
      assert.ok(context.includes('নিষ্ক্রিয় এবং মেয়াদ শেষ'), `${rel(f)}: reported status explanation`);
      assert.ok(context.includes('href="/domain-renewal/"'), `${rel(f)}: appeal link`);
    }
  }
  assert.deepStrictEqual(direct.sort(), ['exam-2027/index.html', 'index.html', 'notices/index.html']);
  const appeal = read(fileFor('/domain-renewal/'));
  for (const text of [data.domainStatus.statusAsReported, data.domainStatus.validTillDisplayed, data.domainStatus.registrantAsDisplayed, 'BTCL-এ দেখা গেছে', 'নিষ্ক্রিয় এবং মেয়াদ শেষ', 'যাচাইয়ের নির্দিষ্ট তারিখ উল্লেখ করা হয়নি', 'অবস্থা পরিবর্তিত হতে পারে', 'আনুষ্ঠানিক নোটিশ নয়', 'Not Available', 'নবায়ন', 'পুনরায় চালু']) assert.ok(appeal.includes(text), text);
  assert.doesNotMatch(appeal, /ব্যবহারকারীর সরবরাহ করা BTCL|আমি নিজে/);
  assert.ok(appeal.includes(`href="${data.domainStatus.lookupUrl}"`));
  assert.ok(read(path.join(PUBLIC, 'sitemap.xml')).includes('/domain-renewal/'));
  assert.ok(read(path.join(PUBLIC, 'assets/js/search-index.js')).includes('/domain-renewal/'));
});

test('the supplied BTCL screenshot is not included in public files', () => {
  const crypto = require('node:crypto');
  const screenshotHash = '73bd5d7800d0538b8f9e67ec0b19acfa2cbcbe4cbe5a29ec3828a0909619f1cd';
  for (const f of files) {
    const hash = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
    assert.notStrictEqual(hash, screenshotHash, `${rel(f)} must not include the supplied screenshot`);
  }
});

test('app build targets and signing workflow remain explicit and isolated', () => {
  const root = path.resolve(PUBLIC, '..');
  const desktop = JSON.parse(read(path.join(root, 'desktop/package.json')));
  for (const target of ['nsis', 'zip']) assert.ok(desktop.build.win.target.includes(target), target);
  for (const target of ['deb', 'rpm', 'tar.gz']) assert.ok(desktop.build.linux.target.includes(target), target);
  const release = read(path.join(root, '.github/workflows/android-release.yml'));
  assert.match(release, /workflow_dispatch:/);
  assert.match(release, /github\.ref == 'refs\/heads\/main'/);
  assert.match(release, /environment: android-release/);
  assert.match(release, /secrets\.ANDROID_KEYSTORE_BASE64/);
  assert.match(release, /secrets\.ANDROID_KEYSTORE_PASSWORD/);
  assert.match(release, /trap 'rm -f/);
  assert.match(release, /tr -d '\\r\\n \\t'/, 'strip Windows line endings before decoding');
  assert.match(release, /apksigner.*verify/);
  assert.match(release, /jarsigner -verify/);
  const standard = read(path.join(root, '.github/workflows/apps.yml'));
  const triggers = standard.match(/^on:\n((?:  .*\n)+)/m)?.[1] || '';
  assert.match(triggers, /workflow_dispatch:/, 'manual app builds remain available');
  assert.match(triggers, /workflow_call:/, 'the release workflow can still invoke app builds');
  assert.doesNotMatch(triggers, /^  (?:push|pull_request):/m, 'ordinary changes must not trigger expensive builds');
  assert.ok(!standard.includes('secrets.ANDROID_KEYSTORE'), 'app builds must not use release secrets');
  assert.ok(standard.includes('disposable-ci-test-password'));
  const gradle = read(path.join(root, 'android/app/build.gradle'));
  assert.match(gradle, /Release signing requires ANDROID_KEYSTORE_PATH and ANDROID_KEYSTORE_PASSWORD/);
});

test('cgc app identity and manual beta distribution are consistent', () => {
  const root = path.resolve(PUBLIC, '..');
  const desktop = JSON.parse(read(path.join(root, 'desktop/package.json')));
  const lock = JSON.parse(read(path.join(root, 'desktop/package-lock.json')));
  const manifest = JSON.parse(read(path.join(PUBLIC, 'manifest.webmanifest')));
  assert.equal(desktop.name, 'cgc');
  assert.equal(desktop.build.productName, 'cgc');
  assert.equal(lock.packages[''].name, 'cgc');
  assert.equal(manifest.name, 'cgc');
  assert.match(read(path.join(root, 'android/app/src/main/AndroidManifest.xml')), /android:label="cgc"/);
  const appPage = read(fileFor('/app/'));
  assert.ok(appPage.includes('https://github.com/chugc/chugc.site/releases'));
  for (const file of ['cgc-android.apk', 'cgc-windows-setup.exe', 'cgc-linux-amd64.deb', 'cgc-linux-x86_64.rpm', 'cgc-lite-windows-setup.exe', 'cgc-lite-linux-amd64.deb', 'cgc-lite-linux-x86_64.rpm']) {
    assert.ok(appPage.includes(`https://github.com/chugc/chugc.site/releases/download/v0.1.0-beta.3/${file}`), file);
  }
  const downloadHeading = appPage.indexOf('সরাসরি ডাউনলোড');
  const pwaHeading = appPage.indexOf('ইনস্টলযোগ্য ওয়েব অ্যাপ');
  assert.ok(downloadHeading !== -1 && pwaHeading > downloadHeading, 'native downloads appear before PWA installation');
  assert.doesNotMatch(appPage, /অপারেটিং সিস্টেম সতর্কতা দেখাতে পারে|এগুলো বাস্তব ডিভাইসে এখনো পরীক্ষা করা হয়নি/);
  assert.match(appPage, /id="install-app"/);
  for (const name of ['apps.yml', 'android-release.yml']) assert.match(read(path.join(root, '.github/workflows', name)), /workflow_call:/);
  const publish = read(path.join(root, '.github/workflows/publish-cgc.yml'));
  assert.match(publish, /workflow_dispatch:/);
  assert.doesNotMatch(publish, /pull_request:|push:/);
  assert.match(publish, /needs: \[test-and-build, signed-android\]/);
  assert.match(publish, /--prerelease/);
  assert.match(publish, /oras push/);
});
