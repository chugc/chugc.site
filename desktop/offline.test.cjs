'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { handler, localPath, publicFile } = require('./offline.cjs');
const root = path.resolve(__dirname, '../public');
const home = 'https://main.chugc.workers.dev/';
const req = (url, method = 'GET') => ({ url, method });

async function saved(file) {
  for (let i = 0; i < 100; i++) {
    try { return await fs.readFile(file, 'utf8'); } catch (_) { await new Promise(r => setTimeout(r, 10)); }
  }
  throw new Error(`Cache not written: ${file}`);
}

test('offline first launch serves bundled pages, labels them, and retains assets', async () => {
  const offline = handler({ root, fetchNetwork: async () => { throw new Error('offline'); } });
  const homeResponse = await offline(req(home));
  const homeText = await homeResponse.text();
  assert.equal(homeResponse.status, 200);
  assert.match(homeText, /data-offline-copy="true"/);
  assert.match(homeText, /চুনারুঘাট সরকারি কলেজ/);
  const teachers = await offline(req(home + 'teachers/'));
  assert.match(await teachers.text(), /data-offline-copy="true"/);
  const css = await offline(req(home + 'assets/css/base.css?v=11'));
  assert.match(css.headers.get('content-type'), /^text\/css/);
  assert.ok((await css.text()).length > 1000);
  await assert.rejects(offline(req(home + 'sw.js')));
});

test('online content takes precedence; unsupported requests go straight to network', async () => {
  const network = [];
  const online = handler({ root, fetchNetwork: async (request) => { network.push(request); return new Response('new online data'); } });
  assert.equal(await (await online(req(home))).text(), 'new online data');
  assert.equal(await (await online(req('https://other.example/'))).text(), 'new online data');
  assert.equal(await (await online(req(home, 'POST'))).text(), 'new online data');
  assert.equal(await (await online(req(home + 'new-page/'))).text(), 'new online data');
  assert.equal(network.length, 4);
});

test('fresh visited public pages including new paths persist for offline use', async () => {
  const cacheRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'cgc-cache-'));
  try {
    const text = '<html><div id="offline-banner" hidden></div><h1>Fresh new page</h1></html>';
    const online = handler({ root, cacheRoot, fetchNetwork: async () => new Response(text) });
    assert.equal(await (await online(req(home + 'new-page/'))).text(), text);
    await saved(path.join(cacheRoot, 'new-page/index.html'));
    const offline = handler({ root, cacheRoot, fetchNetwork: async () => { throw Error('offline'); } });
    const res = await offline(req(home + 'new-page/'));
    assert.match(await res.text(), /data-offline-copy="true".*Fresh new page/);
    const known = handler({ root, cacheRoot, fetchNetwork: async () => new Response(text) });
    await known(req(home)); await saved(path.join(cacheRoot, 'index.html'));
    assert.match(await (await offline(req(home))).text(), /Fresh new page/);
  } finally { await fs.rm(cacheRoot, { recursive: true, force: true }); }
});

test('do not save APIs, query pages, non-GET, errors or oversized resources', async () => {
  const cacheRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'cgc-cache-'));
  try {
    for (const url of ['api/feedback', 'teachers/?private=1', 'assets/css/base.css?token=secret', 'sw.js']) assert.equal(publicFile(home + url), false, url);
    assert.equal(publicFile(home + 'assets/css/base.css?v=11'), true);
    const online = handler({root, cacheRoot, fetchNetwork: async request => new Response('x', {status: request.url.includes('error') ? 404 : 200})});
    await online(req(home + 'api/feedback'));
    await online(req(home + 'teachers/?private=1'));
    await online(req(home + 'new-page/', 'POST'));
    await online(req(home + 'error/'));
    await new Promise(r => setTimeout(r, 50));
    assert.deepEqual(await fs.readdir(cacheRoot), []);
    const huge = handler({root, cacheRoot, fetchNetwork: async () => new Response('large', {headers: {'Content-Length': String(9 * 1024 * 1024)}})});
    await huge(req(home + 'large/')); await new Promise(r => setTimeout(r, 50));
    assert.deepEqual(await fs.readdir(cacheRoot), []);
  } finally { await fs.rm(cacheRoot, { recursive: true, force: true }); }
});

test('path handling rejects traversal, special characters, and malformed encoding', () => {
  assert.equal(localPath(root, home + '%2e%2e%2fprivate'), null);
  assert.equal(localPath(root, home + '%00test'), null);
  assert.equal(localPath(root, home + '%zz'), null);
  assert.equal(localPath(root, home), path.join(root, 'index.html'));
});
