'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../public/app/index.html'), 'utf8');
const script = html.match(/<style>[\s\S]*?<\/style><script>([\s\S]*?)<\/script>/)[1];

function detect({ua = '', protocol = 'https:', host = 'main.chugc.workers.dev', standalone = false, display = false}) {
  let marked = false;
  vm.runInNewContext(script, {
    navigator: {userAgent: ua, standalone}, location: {protocol, hostname: host},
    window: {matchMedia: () => ({matches: display})},
    document: {documentElement: {setAttribute(name) { if (name === 'data-app-context') marked = true; }}},
  });
  return marked;
}
test('detects existing native apps and installed web apps without hiding browser downloads', () => {
  const cases = [
    [{ua: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'}, false],
    [{ua: 'Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 Version/4.0 Chrome/131.0 Mobile Safari/537.36'}, true],
    [{ua: 'Mozilla/5.0 Chrome/120.0 Electron/30.0 Safari/537.36'}, true],
    [{protocol: 'cgc:', host: 'localhost'}, true],
    [{protocol: 'http:', host: 'cgc.localhost'}, true],
    [{standalone: true}, true],
    [{display: true}, true],
    [{}, false],
  ];
  for (const [input, expected] of cases) assert.equal(detect(input), expected, JSON.stringify(input));
});

let chromium;
try { ({chromium} = require('playwright-core')); } catch (_) { /* optional browser checks */ }
const base = process.env.MOBILE_TEST_URL;
const executablePath = process.env.CHROMIUM_PATH;
test('download and install cards appear in browsers but not app contexts', {skip: !(chromium && base && executablePath), timeout: 60000}, async () => {
  const browser = await chromium.launch({executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    const cases = [
      {name: 'browser', app: false},
      {name: 'Android browser', app: false, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'},
      {name: 'Android WebView', app: true, userAgent: 'Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 Version/4.0 Chrome/131.0 Mobile Safari/537.36'},
      {name: 'Electron', app: true, userAgent: 'Mozilla/5.0 Chrome/120.0 Electron/30.0 Safari/537.36'},
      {name: 'Windows Lite', app: true, lite: true},
      {name: 'PWA', app: true, pwa: true},
      {name: 'iOS PWA', app: true, ios: true},
      {name: 'browser without JavaScript', app: false, nojs: true},
    ];
    for (const c of cases) {
      const context = await browser.newContext({userAgent: c.userAgent, javaScriptEnabled: !c.nojs, serviceWorkers: 'block'});
      try {
        const page = await context.newPage();
        if (c.pwa) await page.addInitScript(() => {
          const original = window.matchMedia.bind(window);
          window.matchMedia = q => q === '(display-mode: standalone)' ? {matches: true} : original(q);
        });
        if (c.ios) await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value: true}));
        if (c.lite) await page.route('http://cgc.localhost/**', route => route.continue({url: new URL(new URL(route.request().url()).pathname, base).href}));
        await page.goto(c.lite ? 'http://cgc.localhost/app/' : new URL('/app/', base).href);
        assert.equal(await page.getByRole('heading', {name: 'সরাসরি ডাউনলোড'}).isVisible(), !c.app, c.name);
        assert.equal(await page.getByRole('heading', {name: 'এই সাইট ইনস্টল করুন'}).isVisible(), !c.app, c.name);
        assert.equal(await page.getByRole('heading', {name: 'আপনি cgc অ্যাপ ব্যবহার করছেন'}).isVisible(), c.app, c.name);
        assert.equal(await page.getByRole('link', {name: 'Android APK'}).isVisible(), !c.app, c.name);
        assert.equal(await page.getByRole('link', {name: /বিল্ড ও আর্টিফ্যাক্ট দেখুন/}).first().isVisible(), !c.app, c.name);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
});
