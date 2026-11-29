'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const worker = import(pathToFileURL(path.resolve(__dirname, '../worker/feedback.mjs')));
const api = 'https://main.chugc.workers.dev/api/feedback';
const env = { ASSETS: { fetch: async () => new Response('static 404', {status: 404}) } };
const request = (body, options = {}) => new Request(api, {method: 'POST', headers: {'content-type': 'application/json'}, body: typeof body === 'string' ? body : JSON.stringify(body), ...options});

test('static fallback and read-only health do not call Apps Script', async () => {
  const {handle} = await worker;
  const never = () => { throw new Error('unexpected upstream request'); };
  assert.equal((await handle(new Request('https://main.chugc.workers.dev/missing/'), env, never)).status, 404);
  const health = await handle(new Request(api), env, never);
  assert.deepEqual(await health.json(), {ok: true});
  const options = await handle(new Request(api, {method: 'OPTIONS'}), env, never);
  assert.equal(options.status, 204);
  assert.equal(options.headers.get('access-control-allow-origin'), '*');
});

test('valid feedback forwards only the intended fields to the fixed endpoint', async () => {
  const {handle, APPS_SCRIPT} = await worker;
  let calls = 0;
  const response = await handle(request({name: ' সুমন ', phone: '01712345678', email: 'user@example.com', title: '  পরীক্ষা  ', body: 'পরামর্শ\nদ্বিতীয় লাইন', website: '', extra: 'not forwarded'}), env, async (url, options) => {
    calls++;
    assert.equal(url, APPS_SCRIPT);
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), {title: 'পরীক্ষা', body: 'পরামর্শ\nদ্বিতীয় লাইন', name: 'সুমন', phone: '01712345678', email: 'user@example.com', site: 'চুনারুঘাট সরকারি কলেজ তথ্যসাইট', page: '/feedback/\nমোবাইল: 01712345678', website: ''});
    return Response.json({accepted: true});
  });
  assert.equal(calls, 1);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {accepted: true});
});

test('contact fields are optional for old forms and mobile survives a full-length message', async () => {
  const {handle} = await worker;
  const cases = [
    [{title: 'বিষয়', body: 'মতামত'}, {name: '', phone: '', email: '', page: '/feedback/'}],
    [{title: 'বিষয়', body: 'অ'.repeat(500), name: 'নাম', phone: '০১৭১২৩৪৫৬৭৮', email: ''}, {name: 'নাম', phone: '০১৭১২৩৪৫৬৭৮', email: '', page: '/feedback/\nমোবাইল: ০১৭১২৩৪৫৬৭৮'}],
  ];
  for (const [payload, expected] of cases) {
    const res = await handle(request(payload), env, async (_url, options) => {
      const sent = JSON.parse(options.body);
      for (const [key, value] of Object.entries(expected)) assert.equal(sent[key], value);
      assert.equal(sent.body, payload.body);
      return Response.json({accepted: true});
    });
    assert.equal(res.status, 200);
  }
});

test('Cloudflare execution context is not mistaken for the upstream fetch function', async () => {
  const {default: entry} = await import(pathToFileURL(path.resolve(__dirname, '../worker/index.mjs')));
  const original = globalThis.fetch;
  globalThis.fetch = async () => Response.json({accepted: true});
  try {
    const response = await entry.fetch(request({title: 'বিষয়', body: 'মতামত'}), env, {waitUntil() {}});
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {accepted: true});
  } finally { globalThis.fetch = original; }
});

test('rejects invalid, oversized, honeypot and wrong-method submissions locally', async () => {
  const {handle} = await worker;
  const never = () => { throw new Error('invalid request reached upstream'); };
  for (const body of ['not-json', {title: '', body: 'x'}, {title: 'x'.repeat(121), body: 'x'}, {title: 'x', body: 'x'.repeat(501)}, {title: 'x\ny', body: 'z'}, {title: 'x', body: 'x', website: 'bot'}, {title: 'x', body: 'x', phone: '12'}, {title: 'x', body: 'x', phone: '017\n12345678'}, {title: 'x', body: 'x', email: 'not-an-email'}, {title: 'x', body: 'x', name: 'x\nInjected'}, 'x'.repeat(4097)]) {
    assert.equal((await handle(request(body), env, never)).status, 400);
  }
  assert.equal((await handle(new Request(api, {method: 'DELETE'}), env, never)).status, 405);
  assert.equal((await handle(request('{}', {headers: {'content-type': 'text/plain'}}), env, never)).status, 415);
});

test('upstream rate limit, refusal and unconfirmed delivery stay distinct', async () => {
  const {handle} = await worker;
  const payload = {title: 'বিষয়', body: 'মতামত'};
  const limit = await handle(request(payload), env, async () => Response.json({accepted: false, error: 'rate_limit'}));
  assert.equal(limit.status, 429);
  assert.equal((await limit.json()).error, 'rate_limit');
  const rejected = await handle(request(payload), env, async () => Response.json({accepted: false, error: 'bad_request'}));
  assert.equal((await rejected.json()).error, 'rejected');
  for (const fetcher of [async () => {throw Error('timeout');}, async () => new Response('<html>login</html>'), async () => new Response('', {status: 500})]) {
    const failed = await handle(request(payload), env, fetcher);
    assert.equal(failed.status, 502);
    assert.equal((await failed.json()).error, 'unknown');
  }
});
