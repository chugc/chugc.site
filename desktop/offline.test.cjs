'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { handler, localPath } = require('./offline.cjs');
const root = path.resolve(__dirname, '../public');
const home = 'https://main.chugc.workers.dev/';
const req = (url, method = 'GET') => ({ url, method });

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
  await assert.rejects(offline(req(home + 'sw.js'))); // never install bundled data as a fresh online cache
});

test('online content takes precedence; unsupported requests never receive bundled copies', async () => {
  const network = [];
  const online = handler({ root, fetchNetwork: async (request) => { network.push(request); return new Response('new online data'); } });
  assert.equal(await (await online(req(home))).text(), 'new online data');
  assert.equal(await (await online(req('https://other.example/'))).text(), 'new online data');
  assert.equal(await (await online(req(home, 'POST'))).text(), 'new online data');
  assert.equal(await (await online(req(home + 'new-page/'))).text(), 'new online data');
  assert.equal(network.length, 4);
});

test('path handling rejects traversal, special characters, and malformed encoding', () => {
  assert.equal(localPath(root, home + '%2e%2e%2fprivate'), null);
  assert.equal(localPath(root, home + '%00test'), null);
  assert.equal(localPath(root, home + '%zz'), null);
  assert.equal(localPath(root, home), path.join(root, 'index.html'));
});