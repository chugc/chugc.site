'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const modulePromise=import('../worker/editorial.mjs');

test('public live updates expose only valid published, unexpired content and fail closed',async()=>{
  const {publicLiveUpdates,addEditorial}=await modulePromise;
  const rows=[
    {published_json:JSON.stringify({title:'Public',body:'<script>text</script>',link:'javascript:bad',image:'https://evil.test/track',expiresOn:'2999-01-01'})},
    {published_json:JSON.stringify({title:'Expired',body:'old',expiresOn:'2000-01-01'})},
    {published_json:'bad'},
  ];
  let sql='';const env={CONTENT_DB:{prepare:q=>{sql=q;return {all:async()=>({results:rows})};}}};
  const res=await publicLiveUpdates(new Request('https://example.test/api/site-live-updates'),env);
  assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');
  assert.match(sql,/published_json IS NOT NULL/);assert.doesNotMatch(sql,/draft_json|admin_sessions/);
  assert.deepEqual((await res.json()).updates,[{title:'Public',body:'<script>text</script>',image:'',link:''}]);
  const html=await addEditorial(new Response('<body><main><!-- editorial-updates --></main></body>',{headers:{'content-type':'text/html'}}),env,new Request('https://example.test/notices/'));
  const text=await html.text();assert.match(text,/data-night-live-updates/);assert.match(text,/&lt;script&gt;text&lt;\/script&gt;/);
  const {addLivePageScript}=await import('../worker/live-page.mjs');
  const withLive=await addLivePageScript(new Response(text,{headers:{'content-type':'text/html'}}),env,new Request('https://example.test/notices/'));
  assert.match(await withLive.text(),/night-live-page-v1\.js/);
  const bad={CONTENT_DB:{prepare:()=>({all:async()=>{throw Error('secret data');}})}};
  const failure=await publicLiveUpdates(new Request('https://example.test/api/site-live-updates'),bad);
  assert.equal(failure.status,503);assert.doesNotMatch(await failure.text(),/secret data/);
  assert.equal((await publicLiveUpdates(new Request('https://example.test/',{method:'POST'}),env)).status,405);
  const {default:worker}=await import('../worker/index.mjs');
  assert.equal((await worker.fetch(new Request('https://example.test/api/site-live-updates'),env)).status,404);
});
