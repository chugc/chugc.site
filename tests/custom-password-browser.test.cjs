'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {webcrypto, pbkdf2Sync, createHash} = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
let DatabaseSync, chromium;
try { ({DatabaseSync} = require('node:sqlite')); ({chromium} = require('playwright-core')); } catch (_) {}
const executablePath = process.env.CHROMIUM_PATH;
test('chosen credentials are stretched on-device, enforced and can rotate', {skip: !(DatabaseSync && chromium && executablePath), timeout:60000}, async () => {
  const {default:worker}=await import('../worker/index.mjs');
  const db=new DatabaseSync(':memory:');
  for (const name of ['0001_content.sql','0002_admin.sql']) db.exec(fs.readFileSync(path.join(__dirname,'../worker/migrations',name),'utf8'));
  const prepare=sql=>({bind:(...args)=>({run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}}), first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)})}),all:async()=>({results:db.prepare(sql).all()})});
  const env={NIGHT_EXPERIMENTAL:'enabled',NIGHT_PASSWORD_SETUP:'enabled', CONTENT_DB:{prepare}, ADMIN_PASSWORD_HASH:'a'.repeat(64),ASSETS:{fetch:async request=>{
    const rel=new URL(request.url).pathname.slice(1); const file=path.resolve(__dirname,'../public',rel);
    if (!file.startsWith(path.resolve(__dirname,'../public')+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) return new Response('not found',{status:404});
    return new Response(fs.readFileSync(file),{headers:{'Content-Type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'application/octet-stream'}});
  }}};
  let submitted;
  const server=http.createServer(async(req,res)=>{try {
    const chunks=[];for await(const b of req) chunks.push(b); const body=Buffer.concat(chunks);
    if(req.url==='/api/night/login') submitted=JSON.parse(body.toString());
    const headers=new Headers(req.headers);headers.set('CF-Connecting-IP','192.0.2.23');
    const response=await worker.fetch(new Request('http://localhost:'+server.address().port+req.url,{method:req.method,headers,...(body.length?{body}: {})}),env);
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch(error){res.writeHead(500);res.end('error');}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    const page=await browser.newPage({viewport:{width:375,height:844}}); const base='http://localhost:'+server.address().port;
    const password='test-only private passphrase 123';
    await page.goto(base+'/night/setup-custom/');
    await page.locator('#username').fill('owner');await page.locator('#password').fill(password);await page.locator('#confirm').fill(password);
    await page.locator('#setup button').click();await page.locator('#result').waitFor({state:'visible'});
    env.ADMIN_USERNAME=await page.locator('#out-user').inputValue();
    env.ADMIN_PASSWORD_SALT=await page.locator('#out-salt').inputValue();
    env.ADMIN_PASSWORD_HASH=await page.locator('#out-hash').inputValue();
    const derived=pbkdf2Sync(password,Buffer.from(env.ADMIN_PASSWORD_SALT,'hex'),600000,32,'sha256').toString('hex');
    assert.equal(env.ADMIN_PASSWORD_HASH,createHash('sha256').update(derived).digest('hex'));
    assert.equal(await page.locator('#password').inputValue(),'');
    await page.goto(base+'/night/');await page.locator('#username').fill('owner');await page.locator('#password').fill(password);
    await page.locator('#login-form button').click();await page.locator('#editor').waitFor({state:'visible'});
    assert.equal(submitted.username,'owner');assert.equal(submitted.password,derived);assert.notEqual(submitted.password,password);
    const config=await (await page.request.get(base+'/api/night/login-config')).json();assert.deepEqual(config,{scheme:'pbkdf2-sha256-v1',salt:env.ADMIN_PASSWORD_SALT});
    env.ADMIN_PASSWORD_SALT='0'.repeat(32);
    assert.equal((await page.request.get(base+'/api/night/session')).status(),401,'salt change invalidates existing session');
    env.ADMIN_PASSWORD_SALT='invalid';
    assert.equal((await page.request.get(base+'/api/night/login-config')).status(),503);
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));db.close();}
});
