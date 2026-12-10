'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');

test('test-only health reports booleans, never values, and is disabled by default', async () => {
  const {default:worker}=await import('../worker/index.mjs');
  const request = new Request('https://example.test/api/night/test-health');
  const db={prepare:()=>({first:async()=>({n:4})})};
  const base={CONTENT_DB:db,ADMIN_PASSWORD_HASH:'a'.repeat(64)};
  assert.equal((await worker.fetch(request,base)).status,404);
  assert.equal((await worker.fetch(request,{...base,NIGHT_EXPERIMENTAL:'enabled'})).status,404);
  const response=await worker.fetch(request,{...base,NIGHT_EXPERIMENTAL:'enabled',NIGHT_PASSWORD_SETUP:'enabled'});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual(await response.json(),{databaseBound:true,passwordConfigured:true,schemaReady:true});
  const missing=await worker.fetch(request,{NIGHT_EXPERIMENTAL:'enabled',NIGHT_PASSWORD_SETUP:'enabled',ADMIN_PASSWORD_HASH:'invalid'});
  assert.deepEqual(await missing.json(),{databaseBound:false,passwordConfigured:false,schemaReady:false});
});
