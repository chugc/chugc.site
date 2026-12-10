'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {createHash, webcrypto} = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
let DatabaseSync, chromium;
try { ({DatabaseSync} = require('node:sqlite')); ({chromium} = require('playwright-core')); } catch (_) {}
const executablePath = process.env.CHROMIUM_PATH;

test('admin logs in, drafts, publishes and logs out in a mobile browser', {skip: !(DatabaseSync && chromium && executablePath), timeout:60000}, async () => {
  const {default:worker} = await import('../worker/index.mjs');
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const f of ['0001_content.sql', '0002_admin.sql']) db.exec(fs.readFileSync(path.join(__dirname, '../worker/migrations', f), 'utf8'));
  const prepare = sql => ({bind:(...args) => ({run:async () => ({meta:{changes:Number(db.prepare(sql).run(...args).changes)}}), first:async () => db.prepare(sql).get(...args) || null, all:async () => ({results:db.prepare(sql).all(...args)})}), all:async () => ({results:db.prepare(sql).all()})});
  const binding = {prepare, async batch(stmts) { db.exec('BEGIN'); try { const result=[]; for (const s of stmts) result.push(await s.run()); db.exec('COMMIT'); return result; } catch (e) { db.exec('ROLLBACK'); throw e; } }};
  const password = 'a-random-test-password-with-high-entropy';
  const env = {NIGHT_EXPERIMENTAL:'enabled', CONTENT_DB:binding, ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'), ASSETS:{fetch:async request => {
    const url = new URL(request.url); const rel = url.pathname === '/' ? 'index.html' : url.pathname.endsWith('/') ? url.pathname.slice(1)+'index.html' : url.pathname.slice(1);
    const file = path.resolve(__dirname, '../public', rel);
    if (!file.startsWith(path.resolve(__dirname, '../public') + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return new Response('Not found', {status:404});
    const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
    return new Response(fs.readFileSync(file), {headers:{'Content-Type':type}});
  }}};
  const server = http.createServer(async (req,res) => {
    try {
      const chunks=[]; for await (const b of req) chunks.push(b);
      const headers = new Headers(req.headers); headers.set('CF-Connecting-IP','192.0.2.22');
      const request = new Request('http://localhost:' + server.address().port + req.url, {method:req.method, headers, ...(chunks.length ? {body:Buffer.concat(chunks)} : {})});
      const response = await worker.fetch(request, env);
      res.writeHead(response.status, Object.fromEntries(response.headers)); res.end(Buffer.from(await response.arrayBuffer()));
    } catch (_) { res.writeHead(500); res.end('server error'); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({executablePath, args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    const page = await browser.newPage({viewport:{width:375,height:844}});
    let uploaded;
    const fakeImage = 'https://raw.githubusercontent.com/example/example-repo/' + 'a'.repeat(40) + '/public/assets/uploads/00000000-0000-4000-8000-000000000000.webp';
    await page.route('**/api/night/upload', async route => { uploaded = route.request().postDataBuffer(); await route.fulfill({status:200, contentType:'application/json', body:JSON.stringify({url:fakeImage})}); });
    await page.route('https://raw.githubusercontent.com/**', route => route.abort());
    await page.goto('http://localhost:' + server.address().port + '/night/');
    await page.locator('#password').fill(password); await page.locator('#login-form button').click();
    await page.locator('#editor').waitFor({state:'visible'});
    await page.locator('#title').fill('নতুন তথ্য'); await page.locator('#body').fill('পরীক্ষামূলক আপডেট');
    await page.locator('#link').fill('/routine/');
    await page.locator('#upload').setInputFiles(path.join(__dirname, '../public/assets/teachers/principal.jpg'));
    await page.locator('#upload-button').click();
    await page.getByText('ছবি সংরক্ষিত। খসড়া সংরক্ষণ করে প্রকাশ করুন।').waitFor();
    assert.equal(uploaded.subarray(0, 4).toString(), 'RIFF');
    assert.equal(uploaded.subarray(8, 12).toString(), 'WEBP');
    assert.ok(uploaded.length <= 512 * 1024);
    assert.equal(await page.locator('#image').inputValue(), fakeImage);
    await page.locator('#document-form button[type=submit]').click();
    await page.getByText('খসড়া সংরক্ষিত। প্রকাশ না করা পর্যন্ত পাঠকরা পরিবর্তন দেখবেন না।').waitFor();
    page.once('dialog', d => d.accept()); await page.locator('#publish').click();
    await page.getByText('আপডেট প্রকাশিত হয়েছে।').waitFor();
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export-backup').click()]);
    const bytes = fs.readFileSync(await download.path());
    assert.equal(JSON.parse(bytes.toString()).documents[0].published.title, 'নতুন তথ্য');
    await page.locator('#backup-file').setInputFiles({name:'backup.json', mimeType:'application/json', buffer:bytes});
    page.once('dialog', d => d.accept()); await page.locator('#import-backup').click();
    await page.getByText('ব্যাকআপ ফিরিয়ে আনা যায়নি। ফাইল যাচাই করুন এবং ডেটাবেস সম্পূর্ণ খালি কি না দেখুন।').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.goto('http://localhost:' + server.address().port + '/notices/');
    assert.ok(await page.getByText('পরীক্ষামূলক আপডেট').isVisible());
    assert.equal(await page.getByRole('link', {name:'বিস্তারিত দেখুন'}).first().getAttribute('href'), '/routine/');
    await page.goto('http://localhost:' + server.address().port + '/night/');
    await page.locator('#editor').waitFor({state:'visible'}); await page.locator('#logout').click();
    await page.locator('#login').waitFor({state:'visible'});
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); db.close(); }
});
