'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {webcrypto} = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const raw = fs.readFileSync(path.join(__dirname,'../public/assets/data/class-routine.json'),'utf8');
const original = fs.readFileSync(path.join(__dirname,'../public/routine/index.html'),'utf8');
const department = fs.readFileSync(path.join(__dirname,'../public/departments/science/index.html'),'utf8');
const assets = {fetch:async () => new Response(raw, {headers:{'Content-Type':'application/json'}})};

test('routine drafts are bounded and source-versioned; public rendering escapes and falls back safely', async () => {
  const {routineBaseline, validateRoutine, addRoutine} = await import('../worker/routine-editor.mjs');
  const baseline = await routineBaseline({ASSETS:assets}, 'https://example.test/routine/');
  assert.equal(baseline.cells.length, 210);
  const value = {baseline:baseline.hash, values:baseline.cells.map(c => c.subject)};
  value.values[0] = '<script>alert(1)</script>';
  assert.deepEqual(validateRoutine(value, baseline), value);
  assert.throws(() => validateRoutine({...value, baseline:'bad'},baseline), /invalid_document/);
  assert.throws(() => validateRoutine({...value, values:['x']},baseline), /invalid_document/);
  assert.throws(() => validateRoutine({...value, values:value.values.map((x,i) => i ? x : 'x'.repeat(121))},baseline), /invalid_document/);
  const db = {prepare: () => ({bind: () => ({first:async () => ({published_json:JSON.stringify(value)})})})};
  const env = {CONTENT_DB:db, ASSETS:assets};
  const response = async (url, html=original, e=env) => addRoutine(new Response(html,{headers:{'Content-Type':'text/html',ETag:'stale'}}),e,new Request('https://example.test'+url));
  for (const url of ['/routine/', '/routine/index.html', '/departments/science/', '/departments/science/index.html']) {
    const res = await response(url, url.startsWith('/routine/') ? original : department);
    const html = await res.text();
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.match(html, /সাইট টিমের সম্পাদিত/);
    assert.equal(res.headers.get('cache-control'),'no-store');
    assert.equal(res.headers.get('etag'),null);
  }
  const changedSource = {fetch:async () => new Response(raw + ' ')};
  const stale = await response('/routine/', original, {...env,ASSETS:changedSource});
  const staleHtml = await stale.text();
  assert.match(staleHtml, /হালনাগাদ রুটিন এখন দেখানো যাচ্ছে না/);
  assert.doesNotMatch(staleHtml, /&lt;script&gt;alert\(1\)/);
  const brokenDb = {prepare() {throw new Error('unavailable');}};
  const unavailable = await response('/departments/science/', department, {...env,CONTENT_DB:brokenDb});
  assert.match(await unavailable.text(), /হালনাগাদ রুটিন এখন দেখানো যাচ্ছে না/);
});

test('routine times validate, render safely in every table, and retain source fallback', async () => {
  const {routineBaseline,validateRoutine,addRoutine}=await import('../worker/routine-editor.mjs');
  const baseline=await routineBaseline({ASSETS:assets},'https://example.test/');
  assert.equal(baseline.times.length,7); assert.equal(baseline.times[0],'৯.১০–১০.০০');
  const legacy={baseline:baseline.hash,values:baseline.cells.map(c=>c.subject)};
  assert.deepEqual(validateRoutine(legacy,baseline),legacy);
  const value={...legacy,times:baseline.times.slice()}; value.times[0]='<script>বদল</script>';
  assert.deepEqual(validateRoutine(value,baseline),value);
  for(const times of [null,[],['x'],Array(7).fill(''),Array(7).fill('x'.repeat(41)),Array(7).fill('a\nb')]) assert.throws(()=>validateRoutine({...value,times},baseline),/invalid_document/);
  const env={CONTENT_DB:{prepare:()=>({bind:()=>({first:async()=>({published_json:JSON.stringify(value)})})})},ASSETS:assets};
  for (const [url,html,expected] of [['/routine/',original,6],['/departments/science/',department,1]]) {
    const res=await addRoutine(new Response(html,{headers:{'Content-Type':'text/html'}}),env,new Request('https://example.test'+url));
    const result=await res.text(); assert.equal((result.match(/data-routine-time="0">&lt;script&gt;বদল&lt;\/script&gt;/g)||[]).length,expected);
    assert.doesNotMatch(result,/<script>বদল<\/script>/);
  }
  const changed={fetch:async()=>new Response(raw+' ')};
  const fallback=await addRoutine(new Response(original,{headers:{'Content-Type':'text/html'}}),{...env,ASSETS:changed},new Request('https://example.test/routine/'));
  assert.doesNotMatch(await fallback.text(),/&lt;script&gt;বদল/);
});
