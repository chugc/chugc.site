'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');

test('test-only health reports booleans, never values, and is disabled by default', async () => {
  const {default:worker}=await import('../worker/index.mjs');
  const request = new Request('https://example.test/api/night/test-health');
  const db={prepare:sql=>({first:async()=>sql.includes('image_table') ? {image_table:1,live_index:1,image_migration:1,index_migration:1} : {n:4}})};
  const base={CONTENT_DB:db,ADMIN_PASSWORD_HASH:'a'.repeat(64)};
  assert.equal((await worker.fetch(request,base)).status,404);
  assert.equal((await worker.fetch(request,{...base,NIGHT_EXPERIMENTAL:'enabled'})).status,404);
  const response=await worker.fetch(request,{...base,NIGHT_EXPERIMENTAL:'enabled',NIGHT_PASSWORD_SETUP:'enabled'});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual(await response.json(),{databaseBound:true,passwordConfigured:true,schemaReady:true,imageSchemaReady:true,liveIndexReady:true});
  const partial={prepare:sql=>({first:async()=>sql.includes('image_table') ? {image_table:1,live_index:0,image_migration:0,index_migration:0} : {n:4}})};
  const partialResponse=await worker.fetch(request,{...base,CONTENT_DB:partial,NIGHT_EXPERIMENTAL:'enabled',NIGHT_PASSWORD_SETUP:'enabled'});
  assert.deepEqual(await partialResponse.json(),{databaseBound:true,passwordConfigured:true,schemaReady:true,imageSchemaReady:false,liveIndexReady:false});
  const missing=await worker.fetch(request,{NIGHT_EXPERIMENTAL:'enabled',NIGHT_PASSWORD_SETUP:'enabled',ADMIN_PASSWORD_HASH:'invalid'});
  assert.deepEqual(await missing.json(),{databaseBound:false,passwordConfigured:false,schemaReady:false,imageSchemaReady:false,liveIndexReady:false});
});

test('test health verifies image and index ledger on a real SQLite schema', async t => {
  let DatabaseSync; try {({DatabaseSync}=require('node:sqlite'));} catch {t.skip('SQLite unavailable');return;}
  const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'../worker');
  const sql=name=>fs.readFileSync(path.join(root,name),'utf8');
  const raw=new DatabaseSync(':memory:');
  try {
    raw.exec(sql('dashboard-initial-setup.sql'));
    const db={prepare:q=>({first:async()=>raw.prepare(q).get()})};
    const {default:worker}=await import('../worker/index.mjs');
    const env={CONTENT_DB:db,ADMIN_PASSWORD_HASH:'a'.repeat(64),NIGHT_EXPERIMENTAL:'enabled',NIGHT_PASSWORD_SETUP:'enabled'};
    const check=async()=>await (await worker.fetch(new Request('https://example.test/api/night/test-health'),env)).json();
    let result=await check(); assert.equal(result.schemaReady,true); assert.equal(result.imageSchemaReady,false);assert.equal(result.liveIndexReady,false);
    raw.exec(sql('dashboard-image-and-live-setup.sql'));
    result=await check();assert.equal(result.imageSchemaReady,true);assert.equal(result.liveIndexReady,true);
    raw.exec("DELETE FROM d1_migrations WHERE name='0004_live_notices_index.sql'");
    result=await check();assert.equal(result.imageSchemaReady,true);assert.equal(result.liveIndexReady,false);
  } finally {raw.close();}
});
