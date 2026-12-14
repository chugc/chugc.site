'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
function config(file) { return JSON.parse(fs.readFileSync(path.join(__dirname,'..',file),'utf8').replace(/^\s*\/\/.*$/gm,'')); }
test('test Worker is separate from production but intentionally uses the owner-approved empty D1', () => {
  const prod=config('wrangler.jsonc'), test=config('wrangler.test.jsonc');
  assert.notEqual(test.name,prod.name);
  assert.equal(test.name,'chugc-night-test');
  assert.equal(test.main,prod.main);
  assert.equal(test.workers_dev,true);
  assert.equal(test.routes,undefined);
  assert.equal(test.route,undefined);
  assert.deepEqual(test.assets,prod.assets);
  assert.equal(test.d1_databases.length,1);
  assert.equal(test.d1_databases[0].binding,'CONTENT_DB');
  assert.equal(test.d1_databases[0].database_id,prod.d1_databases[0].database_id);
  assert.equal(test.d1_databases[0].migrations_dir,'worker/migrations');
  assert.deepEqual(test.vars,{NIGHT_EXPERIMENTAL:'enabled', NIGHT_D1_IMAGES:'enabled', NIGHT_PASSWORD_SETUP:'enabled', GITHUB_IMAGE_OWNER:'chugc', GITHUB_IMAGE_REPO:'chugc.site', GITHUB_IMAGE_BRANCH:'arena/3faa7a72-chugc-site'});
  assert.deepEqual(prod.vars,{NIGHT_EXPERIMENTAL:'enabled',NIGHT_D1_IMAGES:'enabled',NIGHT_REQUIRE_CHOSEN_LOGIN:'enabled',GITHUB_IMAGE_OWNER:'chugc',GITHUB_IMAGE_REPO:'chugc.site'});
  assert.equal(prod.vars?.GITHUB_IMAGE_BRANCH,undefined);
  assert.equal(prod.vars?.NIGHT_PASSWORD_SETUP,undefined);
});
test('Night explains the active image destination and missing backup', async () => {
  const {default:worker}=await import('../worker/index.mjs');
  const request=new Request('https://example.test/night/');
  const d1=await (await worker.fetch(request,{NIGHT_EXPERIMENTAL:'enabled',NIGHT_D1_IMAGES:'enabled'})).text();
  assert.match(d1,/ছবি D1-এ সংরক্ষিত হবে/);
  assert.match(d1,/স্বয়ংক্রিয় ব্যাকআপ এখনো চালু নয়/);
  assert.doesNotMatch(d1,/id="image-check"/);
  const github=await (await worker.fetch(request,{NIGHT_EXPERIMENTAL:'enabled'})).text();
  assert.match(github,/id="image-check"/);
});
test('production config keeps setup closed and requires chosen login before accepting credentials', async () => {
  const {default:worker}=await import('../worker/index.mjs');
  const base='https://example.test',vars=config('wrangler.jsonc').vars;
  const env={...vars,CONTENT_DB:{},ADMIN_PASSWORD_HASH:'a'.repeat(64)};
  const get=path=>worker.fetch(new Request(base+path),env);
  assert.equal((await get('/night/setup/')).status,404);
  assert.equal((await get('/night/setup-custom/')).status,404);
  const page=await get('/night/');assert.equal(page.status,200);assert.match(page.headers.get('x-robots-tag'),/noindex/);
  assert.equal((await get('/api/night/login-config')).status,503);
  const configured={...env,ADMIN_USERNAME:'owner',ADMIN_PASSWORD_SALT:'1'.repeat(32)};
  const result=await worker.fetch(new Request(base+'/api/night/login-config'),configured);
  assert.equal(result.status,200);assert.deepEqual(await result.json(),{scheme:'pbkdf2-sha256-v1',salt:'1'.repeat(32)});
});
