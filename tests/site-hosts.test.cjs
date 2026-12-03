'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const site = import(pathToFileURL(path.resolve(__dirname, '../worker/site.mjs')));
const entry = import(pathToFileURL(path.resolve(__dirname, '../worker/index.mjs')));
const root = path.resolve(__dirname, '../public');
const headers = {'Content-Type': 'text/html; charset=utf-8', ETag: '"static-etag"', 'Last-Modified': 'Tue, 01 Jan 2019 00:00:00 GMT'};
const fixture = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const env = {ASSETS: {async fetch(req) {
  const url = new URL(req.url);
  let filename = {'/': 'index.html', '/about/': 'about/index.html', '/sitemap.xml': 'sitemap.xml', '/sitemap-pages.xml': 'sitemap-pages.xml', '/robots.txt': 'robots.txt'}[url.pathname];
  if (!filename) return new Response('missing', {status: 404});
  const type = filename.endsWith('.xml') ? 'application/xml' : filename.endsWith('.txt') ? 'text/plain' : 'text/html; charset=utf-8';
  return new Response(req.method === 'HEAD' ? null : fixture(filename), {status: 200, headers: {...headers, 'Content-Type': type}});
}}};

test('each allowed host receives a sitemap and robots pointing at itself', async () => {
  const {serveSite} = await site;
  for (const host of ['chugc.cyou', 'main.chugc.workers.dev', 'chugc.site']) {
    for (const path of ['/sitemap.xml', '/sitemap-pages.xml']) {
      const map = await serveSite(new Request(`https://${host}${path}`), env);
      const xml = await map.text();
      const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
      assert.ok(locs.length >= 40);
      const expected = path === '/sitemap-pages.xml' ? 'https://chugc.cyou' : `https://${host}`;
      assert.ok(locs.every(loc => new URL(loc).origin === expected), `${host}${path}`);
      assert.match(map.headers.get('content-type'), /xml/);
      const head = await serveSite(new Request(`https://${host}${path}`, {method: 'HEAD'}), env);
      assert.equal(head.status, 200);
      assert.equal(await head.text(), '');
      assert.equal(head.headers.get('etag'), path === '/sitemap-pages.xml' ? '"static-etag"' : null);
    }
    const robots = await (await serveSite(new Request(`https://${host}/robots.txt`), env)).text();
    assert.ok(robots.includes(`Sitemap: https://${host}/sitemap.xml`));
    assert.ok(robots.includes('Disallow: /feedback/'));
  }
});

test('canonical, Open Graph, image and JSON-LD match the requested host without changing visible content', async () => {
  const {serveSite} = await site;
  for (const [host, page, rel] of [['chugc.cyou', '/', 'index.html'], ['main.chugc.workers.dev', '/about/', 'about/index.html']]) {
    const res = await serveSite(new Request(`https://${host}${page}`), env);
    const html = await res.text();
    assert.ok(html.includes(`<link rel="canonical" href="https://${host}${page}">`));
    assert.ok(html.includes(`<meta property="og:url" content="https://${host}${page}">`));
    assert.ok(html.includes(`<meta property="og:image" content="https://${host}/assets/photos/campus.webp">`));
    if (page === '/') assert.ok(html.includes(`"url":"https://${host}/"`));
    assert.equal(html.split('</head>')[1], fixture(rel).split('</head>')[1]);
    assert.equal(res.headers.get('etag'), null);
    assert.equal(res.headers.get('last-modified'), null);
    assert.equal(res.headers.get('content-length'), null);
  }
});

test('unknown hosts, non-HTML and 404 are not rewritten; HEAD and validators are safe', async () => {
  const {serveSite} = await site;
  const alien = await (await serveSite(new Request('https://attacker.example/'), env)).text();
  assert.ok(alien.includes('https://chugc.site/'));
  assert.ok(!alien.includes('https://attacker.example/'));
  assert.equal((await serveSite(new Request('https://chugc.cyou/missing/'), env)).status, 404);
  const head = await serveSite(new Request('https://chugc.cyou/sitemap.xml', {method:'HEAD'}), env);
  assert.equal(await head.text(), '');
  assert.equal(head.headers.get('etag'), null);
  let received;
  const checked = {ASSETS: {fetch: async req => {received = req; return new Response(fixture('sitemap.xml'), {headers: {'Content-Type':'application/xml', ETag:'old'}});}}};
  const result = await serveSite(new Request('https://chugc.cyou/sitemap.xml', {headers: {'If-None-Match':'"old"','Range':'bytes=0-10'}}), checked);
  assert.equal(received.headers.get('if-none-match'), null);
  assert.equal(received.headers.get('range'), null);
  assert.ok((await result.text()).includes('<loc>https://chugc.cyou/'));
  const untouched = await serveSite(new Request('https://chugc.cyou/data.json', {headers: {'Range':'bytes=0-10'}}), checked);
  assert.equal(received.headers.get('range'), 'bytes=0-10');
  assert.equal(untouched.headers.get('etag'), 'old');
});

test('feedback routing still reaches its own handler', async () => {
  const {default: worker} = await entry;
  const res = await worker.fetch(new Request('https://chugc.cyou/api/feedback'), env, {});
  assert.deepEqual(await res.json(), {ok:true});
});

test('public site version exposes only the generated content revision without caching', async () => {
  const {default: worker} = await entry;
  const assets = {ASSETS: {fetch: async req => {
    assert.equal(new URL(req.url).pathname, '/sw.js');
    return new Response(fixture('sw.js'));
  }}};
  const res = await worker.fetch(new Request('https://main.chugc.workers.dev/api/site-version'), assets);
  assert.match((await res.json()).version, /^[a-f0-9]{16}$/);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.equal((await worker.fetch(new Request('https://main.chugc.workers.dev/api/site-version', {method:'POST'}), assets)).status, 405);
  assert.equal((await worker.fetch(new Request('https://main.chugc.workers.dev/api/site-version'), {ASSETS:{fetch: async () => new Response('bad')}})).status, 503);
});
