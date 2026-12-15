'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {webcrypto, createHash} = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
let DatabaseSync; try { ({DatabaseSync} = require('node:sqlite')); } catch (_) {}
const worker = import('../worker/index.mjs');
function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const name of ['0001_content.sql', '0002_admin.sql']) db.exec(fs.readFileSync(path.join(__dirname, '../worker/migrations', name), 'utf8'));
  const prepare = sql => ({bind: (...args) => ({
    run: async () => ({meta:{changes:Number(db.prepare(sql).run(...args).changes)}}),
    first: async () => db.prepare(sql).get(...args) || null,
    all: async () => ({results:db.prepare(sql).all(...args)}),
  }), all: async () => ({results:db.prepare(sql).all()})});
  return {db, prepare, async batch(stmts) { db.exec('BEGIN'); try { const results = []; for (const s of stmts) results.push(await s.run()); db.exec('COMMIT'); return results; } catch (e) { db.exec('ROLLBACK'); throw e; } }};
}
test('authenticated editor publishes safely rendered updates without exposing drafts', {skip: !DatabaseSync}, async () => {
  const {default:w} = await worker, db = setup(), password = 'a-very-high-entropy-test-password';
  const html = '<!doctype html><main><!-- editorial-updates --><p>Existing content</p></main>';
  const env = {NIGHT_EXPERIMENTAL:'enabled', CONTENT_DB:db, ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'), ASSETS:{fetch:async () => new Response(html, {headers:{'Content-Type':'text/html; charset=utf-8', ETag:'old'}})}};
  const call = (url, init={}) => w.fetch(new Request('https://example.test' + url, init), env);
  const post = (url, data, cookie, origin='https://example.test') => call(url, {method:'POST', headers:{Origin:origin, 'Content-Type':'application/json', 'CF-Connecting-IP':'192.0.2.10', ...(cookie ? {Cookie:cookie} : {})}, body:JSON.stringify(data)});
  try {
    const panel = await call('/night/');
    assert.equal(panel.status, 200);
    assert.equal(panel.headers.get('cache-control'), 'no-store');
    assert.match(panel.headers.get('x-robots-tag'), /noindex/);
    const panelHtml = await panel.text();
    assert.match(panelHtml, /<h1>Night<\/h1>/);
    assert.match(panelHtml, /id="image-check"/);
    assert.equal((await call('/api/night/documents')).status, 401);
    assert.equal((await post('/api/night/image-check', {})).status, 401);
    assert.equal((await call('/api/night/backup')).status, 401);
    assert.equal((await post('/api/night/login', {password}, '', 'https://evil.test')).status, 403);
    const login = await post('/api/night/login', {password}); assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const check = await post('/api/night/image-check', {}, cookie);
    assert.equal(check.status, 200);
    assert.deepEqual(await check.json(), {ok:false, stage:'configuration'});
    assert.equal((await post('/api/night/image-check', {}, cookie, 'https://evil.test')).status, 403);
    assert.equal((await post('/api/night/save', {id:null,value:{title:'<script>alert(1)</script>',body:'খসড়া'}}, cookie, 'https://evil.test')).status, 403);
    for (const link of ['javascript:alert(1)', '//evil.test', 'https://user:pass@example.com/']) {
      assert.equal((await post('/api/night/save', {id:null,value:{title:'x',body:'x',link}}, cookie)).status, 400);
    }
    const saved = await post('/api/night/save', {id:null,value:{title:'<script>alert(1)</script>',body:'খসড়া',link:'https://example.com/?a=1&b=2'}}, cookie);
    assert.equal(saved.status, 200); const draft = await saved.json();
    assert.doesNotMatch(await (await call('/notices/')).text(), /খসড়া/);
    assert.equal((await post('/api/night/publish', {id:draft.id,revision:draft.revision}, cookie)).status, 200);
    const publicPage = await call('/notices/'); const content = await publicPage.text();
    assert.match(content, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(content, /<script>/);
    assert.match(content, /খসড়া/); assert.match(content, /Existing content/);
    assert.match(content, /href="https:\/\/example\.com\/\?a=1&amp;b=2"/);
    const corrupt = JSON.stringify({title:'bad',body:'bad',link:'javascript:alert(1)'});
    db.db.prepare('UPDATE content_documents SET published_json = ? WHERE id = ?').run(corrupt, draft.id);
    assert.doesNotMatch(await (await call('/notices/')).text(), /href="javascript:/);
    db.db.prepare('UPDATE content_documents SET published_json = draft_json WHERE id = ?').run(draft.id);
    assert.equal(publicPage.headers.get('cache-control'), 'no-store');
    assert.equal(publicPage.headers.get('etag'), null);
    assert.equal((await post('/api/night/save', {id:draft.id,revision:0,value:{title:'stale',body:'x'}}, cookie)).status, 409);
    assert.equal((await post('/api/night/unpublish', {id:draft.id, revision:1}, cookie)).status, 200);
    assert.doesNotMatch(await (await call('/notices/')).text(), /খসড়া/);
    assert.equal(db.db.prepare('SELECT COUNT(*) AS count FROM content_revisions').get().count, 1);
    const history = await (await call('/api/night/history?id=' + encodeURIComponent(draft.id), {headers:{Cookie:cookie}})).json();
    assert.equal(history.history.length, 1);
    const restore = await post('/api/night/restore', {id:draft.id, revision:2, historyRevision:history.history[0].revision}, cookie);
    assert.equal(restore.status, 200);
    assert.doesNotMatch(await (await call('/notices/')).text(), /খসড়া/, 'restored draft is still private');
    assert.equal((await post('/api/night/publish', {id:draft.id, revision:3}, cookie)).status, 200);
    assert.match(await (await call('/notices/')).text(), /খসড়া/);
    const backupResponse = await call('/api/night/backup', {headers:{Cookie:cookie}});
    assert.equal(backupResponse.status, 200);
    assert.equal(backupResponse.headers.get('cache-control'), 'no-store');
    const backup = await backupResponse.json();
    assert.equal(backup.documents.length, 1);
    assert.equal(backup.documents[0].published.link, 'https://example.com/?a=1&b=2');
    const freshDb = setup();
    try {
      const freshEnv = {...env, CONTENT_DB:freshDb};
      const freshPost = (url, data, session) => w.fetch(new Request('https://example.test' + url, {method:'POST', headers:{Origin:'https://example.test', 'Content-Type':'application/json', 'CF-Connecting-IP':'192.0.2.11', ...(session ? {Cookie:session} : {})}, body:JSON.stringify(data)}), freshEnv);
      const freshLogin = await freshPost('/api/night/login', {password});
      const freshCookie = freshLogin.headers.get('set-cookie').split(';')[0];
      assert.equal((await freshPost('/api/night/restore-backup', backup, freshCookie)).status, 200);
      const restoredPage = await w.fetch(new Request('https://example.test/notices/'), freshEnv);
      assert.match(await restoredPage.text(), /href="https:\/\/example\.com\/\?a=1&amp;b=2"/);
    } finally { freshDb.db.close(); }
    assert.equal((await post('/api/night/restore-backup', backup, cookie, 'https://evil.test')).status, 403);
    assert.equal((await post('/api/night/restore-backup', backup, cookie)).status, 502, 'refuses restore into nonempty database');
    assert.match(await (await call('/notices/')).text(), /খসড়া/, 'refused restore does not alter content');
    assert.equal((await post('/api/night/logout', {}, cookie)).status, 200);
    assert.equal((await call('/api/night/documents', {headers:{Cookie:cookie}})).status, 401);
  } finally { db.db.close(); }
});
test('experimental editor stays disabled by default, even if database and password are configured', async () => {
  const {default:w} = await worker;
  const db = {prepare() { throw new Error('editor database must not be touched'); }};
  const html = '<main>Original <!-- editorial-updates --></main>';
  const env = {CONTENT_DB:db, ADMIN_PASSWORD_HASH:'f'.repeat(64), ASSETS:{fetch:async () => new Response(html, {headers:{'Content-Type':'text/html'}})}};
  assert.equal((await w.fetch(new Request('https://example.test/night/'), env)).status, 404);
  assert.equal((await w.fetch(new Request('https://example.test/night/setup/'), env)).status, 404);
  assert.equal((await w.fetch(new Request('https://example.test/night/setup-custom/'), env)).status, 404);
  assert.equal((await w.fetch(new Request('https://example.test/night/setup-custom/'), {...env, NIGHT_EXPERIMENTAL:'enabled'})).status, 404);
  assert.equal((await w.fetch(new Request('https://example.test/night/setup/'), {...env, NIGHT_EXPERIMENTAL:'enabled'})).status, 404);
  const setupPage = await w.fetch(new Request('https://example.test/night/setup/'), {...env, NIGHT_EXPERIMENTAL:'enabled', NIGHT_PASSWORD_SETUP:'enabled'});
  assert.equal(setupPage.status, 200);
  assert.equal(setupPage.headers.get('cache-control'), 'no-store');
  assert.match(setupPage.headers.get('content-security-policy'), /connect-src 'none'/);
  assert.equal((await w.fetch(new Request('http://example.test/night/setup/'), {...env, NIGHT_EXPERIMENTAL:'enabled', NIGHT_PASSWORD_SETUP:'enabled'})).status, 403);
  assert.equal((await w.fetch(new Request('https://example.test/api/night/session'), env)).status, 404);
  assert.equal(await (await w.fetch(new Request('https://example.test/'), env)).text(), html);
  assert.equal((await w.fetch(new Request('https://example.test/api/night/session'), {...env, NIGHT_EXPERIMENTAL:'enabled', CONTENT_DB:undefined})).status, 503);
});

test('routine edits require login and same origin and reject stale revisions and source changes', {skip: !DatabaseSync}, async () => {
  const {default:w} = await worker, db = setup(), password='random-test-password';
  let raw=fs.readFileSync(path.join(__dirname,'../public/assets/data/class-routine.json'),'utf8');
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'),ASSETS:{fetch:async()=>new Response(raw,{headers:{'Content-Type':'application/json'}})}};
  const get = (url,cookie='') => w.fetch(new Request('https://example.test'+url,{headers:{Cookie:cookie}}),env);
  const post = (url,value,cookie='',origin='https://example.test') => w.fetch(new Request('https://example.test'+url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1',Cookie:cookie},body:JSON.stringify(value)}),env);
  try {
    assert.equal((await get('/api/night/routine')).status,401);
    assert.equal((await post('/api/night/routine-save',{})).status,401);
    const login=await post('/api/night/login',{password}); const cookie=login.headers.get('set-cookie').split(';')[0];
    const routine=await (await get('/api/night/routine',cookie)).json();
    const value={baseline:routine.baseline,values:routine.values}; value.values[0]='নতুন বিষয়';
    assert.equal((await post('/api/night/routine-save',{revision:null,value},cookie,'https://evil.test')).status,403);
    assert.equal((await post('/api/night/routine-save',{revision:null,value:{...value,baseline:'wrong'}},cookie)).status,400);
    assert.equal((await post('/api/night/routine-save',{revision:null,value},cookie)).status,200);
    assert.equal((await post('/api/night/routine-save',{revision:null,value},cookie)).status,409);
    assert.equal((await post('/api/night/routine-publish',{revision:0},cookie)).status,200);
    assert.equal((await post('/api/night/routine-save',{revision:0,value},cookie)).status,409);
    raw += ' ';
    const mismatch = await (await get('/api/night/routine',cookie)).json();
    assert.equal(mismatch.needsMigration,true);
    assert.equal((await post('/api/night/routine-publish',{revision:1},cookie)).status,409);
    assert.equal((await post('/api/night/routine-save',{revision:1,value:{baseline:mismatch.baseline,values:mismatch.values}},cookie)).status,409);
    assert.equal((await post('/api/night/routine-unpublish',{revision:1},cookie)).status,200);
    const originalDraft=db.db.prepare("SELECT draft_json FROM content_documents WHERE id='routine/weekly'").get();
    assert.equal(JSON.parse(originalDraft.draft_json).values[0],'নতুন বিষয়');
  } finally {db.db.close();}
});

test('existing generated notices can be drafted, published, hidden, and backed up securely', {skip: !DatabaseSync}, async () => {
  const {default:w}=await worker, db=setup(), password='random-test-password';
  let raw=fs.readFileSync(path.join(__dirname,'../public/assets/data/site-notices.json'),'utf8');
  const pages={ '/':fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8'), '/notices/':fs.readFileSync(path.join(__dirname,'../public/notices/index.html'),'utf8') };
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'),ASSETS:{fetch:async req => {const p=new URL(req.url).pathname; return p==='/assets/data/site-notices.json' ? new Response(raw,{headers:{'Content-Type':'application/json'}}) : new Response(pages[p]||'',{headers:{'Content-Type':'text/html'}});}}};
  const get=(url,cookie='')=>w.fetch(new Request('https://example.test'+url,{headers:{Cookie:cookie}}),env);
  const post=(url,value,cookie='',origin='https://example.test')=>w.fetch(new Request('https://example.test'+url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.3',Cookie:cookie},body:JSON.stringify(value)}),env);
  try {
    assert.equal((await get('/api/night/existing-notices')).status,401);
    const login=await post('/api/night/login',{password}); const cookie=login.headers.get('set-cookie').split(';')[0];
    const list=await (await get('/api/night/existing-notices',cookie)).json(); assert.equal(list.notices.length,5);
    const id=list.notices[0].id;
    const initial=await (await get('/api/night/existing-notices?id='+id,cookie)).json();
    const value={...initial.value,title:'পরিবর্তিত <script>alert(1)</script>',link:'https://example.com/?a=1&b=2'};
    assert.equal((await post('/api/night/existing-save',{id,revision:null,value},cookie,'https://evil.test')).status,403);
    assert.equal((await post('/api/night/existing-save',{id,revision:null,value:{...value,link:'javascript:alert(1)'}},cookie)).status,400);
    assert.equal((await post('/api/night/existing-save',{id,revision:null,value},cookie)).status,200);
    assert.doesNotMatch(await (await get('/notices/')).text(),/পরিবর্তিত &lt;script/);
    assert.equal((await post('/api/night/existing-publish',{id,revision:0},cookie)).status,200);
    for (const path of ['/','/notices/']) {
      const html=await (await get(path)).text();
      assert.match(html,/পরিবর্তিত &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
      assert.match(html,/href="https:\/\/example.com\/\?a=1&amp;b=2"/);
      assert.doesNotMatch(html,/<script>alert\(1\)<\/script>/);
    }
    const data=await (await get('/api/night/backup',cookie)).json();
    assert.equal(data.version,6); assert.equal(data.documents.find(d=>d.id==='site/notice/'+id).published.title,value.title);
    const fresh=setup();
    try {
      const freshEnv={...env,CONTENT_DB:fresh};
      const freshPost=(url,input,session='')=>w.fetch(new Request('https://example.test'+url,{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.8',Cookie:session},body:JSON.stringify(input)}),freshEnv);
      const freshLogin=await freshPost('/api/night/login',{password}); const freshCookie=freshLogin.headers.get('set-cookie').split(';')[0];
      assert.equal((await freshPost('/api/night/restore-backup',data,freshCookie)).status,200);
      assert.match(await (await w.fetch(new Request('https://example.test/notices/'),freshEnv)).text(),/পরিবর্তিত &lt;script/);
    } finally { fresh.db.close(); }
    assert.equal((await post('/api/night/existing-save',{id,revision:1,value:{...value,hidden:true}},cookie)).status,200);
    assert.equal((await post('/api/night/existing-publish',{id,revision:2},cookie)).status,200);
    for (const route of ['/','/notices/']) {
      const hidden=await (await get(route)).text();
      assert.doesNotMatch(hidden,/পরিবর্তিত &lt;script/);
      assert.doesNotMatch(hidden,/id="sylhet-hsc-2027"/,'hiding removes the entire board notice panel');
    }
    assert.equal((await post('/api/night/existing-unpublish',{id,revision:3},cookie)).status,200);
    assert.match(await (await get('/notices/')).text(),new RegExp(initial.value.title));
    const changed=JSON.parse(raw); changed[0].titleBn='উৎস নতুন'; raw=JSON.stringify(changed);
    assert.equal((await (await get('/api/night/existing-notices?id='+id,cookie)).json()).needsMigration,true);
    assert.equal((await post('/api/night/existing-publish',{id,revision:4},cookie)).status,409);
  } finally {db.db.close();}
});

test('teacher changes are authenticated, versioned, escaped and included in backup', {skip: !DatabaseSync}, async () => {
  const {default:w}=await worker, db=setup(), password='random-test-password';
  let raw=fs.readFileSync(path.join(__dirname,'../public/assets/data/site-teachers.json'),'utf8');
  const files={'/teachers/':'teachers/index.html','/departments/science/':'departments/science/index.html','/subjects/physics/':'subjects/physics/index.html'};
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'),ASSETS:{fetch:async req => {const p=new URL(req.url).pathname; return p==='/assets/data/site-teachers.json' ? new Response(raw,{headers:{'Content-Type':'application/json'}}) : new Response(files[p] ? fs.readFileSync(path.join(__dirname,'../public',files[p]),'utf8') : '',{headers:{'Content-Type':'text/html'}});}}};
  const get=(url,cookie='')=>w.fetch(new Request('https://example.test'+url,{headers:{Cookie:cookie}}),env);
  const post=(url,value,cookie='',origin='https://example.test')=>w.fetch(new Request('https://example.test'+url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.4',Cookie:cookie},body:JSON.stringify(value)}),env);
  try {
    assert.equal((await get('/api/night/teachers')).status,401);
    const login=await post('/api/night/login',{password}), cookie=login.headers.get('set-cookie').split(';')[0];
    const list=await (await get('/api/night/teachers',cookie)).json(); assert.ok(list.teachers.length>10);
    const id='science-1', initial=await (await get('/api/night/teachers?id='+id,cookie)).json();
    const value={...initial.value,name:'নতুন <script>alert(1)</script>',post:'পরিবর্তিত পদবি',phone:'01712345678'};
    assert.equal((await post('/api/night/teacher-save',{id,revision:null,value},cookie,'https://evil.test')).status,403);
    assert.equal((await post('/api/night/teacher-save',{id,revision:null,value:{...value,phone:'123" onclick="bad'}},cookie)).status,400);
    assert.equal((await post('/api/night/teacher-save',{id,revision:null,value:{...value,photo:'https://evil.test/tracker'}},cookie)).status,400);
    assert.equal((await post('/api/night/teacher-save',{id,revision:null,value},cookie)).status,200);
    assert.doesNotMatch(await (await get('/teachers/')).text(),/নতুন &lt;script/);
    assert.equal((await post('/api/night/teacher-publish',{id,revision:0},cookie)).status,200);
    for (const path of ['/teachers/','/departments/science/','/subjects/physics/']) {
      const html=await (await get(path)).text();
      assert.match(html,/নতুন &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
      assert.match(html,/পরিবর্তিত পদবি/); assert.doesNotMatch(html,/<script>alert\(1\)<\/script>/);
      if (!path.startsWith('/subjects/')) assert.match(html,/href="tel:\+8801712345678"/);
    }
    assert.equal((await post('/api/night/teacher-save',{id,revision:0,value},cookie)).status,409);
    const updated={...value,post:'আরেকটি পদবি'};
    assert.equal((await post('/api/night/teacher-save',{id,revision:1,value:updated},cookie)).status,200);
    assert.equal((await post('/api/night/teacher-publish',{id,revision:2},cookie)).status,200);
    const data=await (await get('/api/night/backup',cookie)).json();
    assert.equal(data.version,6); assert.equal(data.documents.find(d=>d.id==='teacher/'+id).published.name,value.name);
    assert.equal(data.history.find(h=>h.id==='teacher/'+id).value.post,value.post);
    const fresh=setup();
    try {
      const freshEnv={...env,CONTENT_DB:fresh};
      const freshPost=(url,input,session='')=>w.fetch(new Request('https://example.test'+url,{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.8',Cookie:session},body:JSON.stringify(input)}),freshEnv);
      const login2=await freshPost('/api/night/login',{password}), cookie2=login2.headers.get('set-cookie').split(';')[0];
      assert.equal((await freshPost('/api/night/restore-backup',{...data,version:4},cookie2)).status,200);
      assert.match(await (await w.fetch(new Request('https://example.test/teachers/'),freshEnv)).text(),/নতুন &lt;script/);
    } finally {fresh.db.close();}
    assert.equal((await post('/api/night/teacher-unpublish',{id,revision:3},cookie)).status,200);
    assert.doesNotMatch(await (await get('/teachers/')).text(),/নতুন &lt;script/);
    const changed=JSON.parse(raw); changed.find(x=>x.id===id).teacher.post='উৎস বদল'; raw=JSON.stringify(changed);
    assert.equal((await (await get('/api/night/teachers?id='+id,cookie)).json()).needsMigration,true);
    assert.equal((await post('/api/night/teacher-publish',{id,revision:4},cookie)).status,409);
  } finally {db.db.close();}
});

test('configured Night username is enforced through the login API', {skip: !DatabaseSync}, async () => {
  const {default:w}=await worker, db=setup(), password='test-random-high-entropy-password';
  const env={NIGHT_EXPERIMENTAL:'enabled', CONTENT_DB:db, ADMIN_USERNAME:'owner', ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex')};
  const post=data=>w.fetch(new Request('https://example.test/api/night/login',{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.20'},body:JSON.stringify(data)}),env);
  try {
    assert.equal((await post({password})).status,401);
    assert.equal((await post({username:'wrong',password})).status,401);
    assert.equal((await post({username:'owner',password})).status,200);
  } finally {db.db.close();}
});

test('new teachers can be drafted, published across pages, counted, backed up and unpublished', {skip: !DatabaseSync}, async () => {
  const {default:w}=await worker, db=setup(), password='test-generated-high-entropy';
  const files={'/':'index.html','/academics/':'academics/index.html','/teachers/':'teachers/index.html','/departments/':'departments/index.html','/departments/science/':'departments/science/index.html','/departments/commerce/':'departments/commerce/index.html','/subjects/physics/':'subjects/physics/index.html','/subjects/accounting/':'subjects/accounting/index.html','/about/governance/':'about/governance/index.html'};
  const teacherData=fs.readFileSync(path.join(__dirname,'../public/assets/data/site-teachers.json'),'utf8');
  const assets={fetch:async req=>{const p=new URL(req.url).pathname; return new Response(p==='/assets/data/site-teachers.json' ? teacherData : files[p] ? fs.readFileSync(path.join(__dirname,'../public',files[p]),'utf8') : '',{headers:{'Content-Type':p.endsWith('.json')?'application/json':'text/html'}});}};
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'),ASSETS:assets};
  const get=(url,cookie)=>w.fetch(new Request('https://example.test'+url,{headers:cookie?{Cookie:cookie}:{}}),env);
  const post=(url,data,cookie,origin='https://example.test')=>w.fetch(new Request('https://example.test'+url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.21',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)}),env);
  const value={type:'new-v1',department:'science',name:'নতুন শিক্ষক <script>alert(1)</script>',post:'প্রভাষক',phone:'01712345678',photo:''};
  try {
    assert.equal((await post('/api/night/teacher-save',{id:null,revision:null,value})).status,401);
    const login=await post('/api/night/login',{password}), cookie=login.headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/night/teacher-save',{id:null,revision:null,value},cookie,'https://evil.test')).status,403);
    for (const bad of [{...value,department:'evil'},{...value,photo:'https://evil.test/photo.png'},{...value,phone:'bad'}]) assert.equal((await post('/api/night/teacher-save',{id:null,revision:null,value:bad},cookie)).status,400);
    const created=await post('/api/night/teacher-save',{id:null,revision:null,value},cookie); assert.equal(created.status,200);
    const result=await created.json(), id=result.teacherId; assert.match(id,/^new-[0-9a-f-]{36}$/); assert.equal(result.revision,0);
    assert.ok((await (await get('/api/night/teachers',cookie)).json()).teachers.some(t=>t.id===id));
    assert.equal((await (await get('/api/night/teachers?id='+id,cookie)).json()).isNew,true);
    assert.doesNotMatch(await (await get('/teachers/')).text(),/নতুন শিক্ষক &lt;script/);
    assert.equal((await post('/api/night/teacher-publish',{id,revision:0},cookie)).status,200);
    for (const p of ['/teachers/','/departments/science/','/subjects/physics/']) {
      const html=await (await get(p)).text(); assert.match(html,/নতুন শিক্ষক &lt;script&gt;alert\(1\)&lt;\/script&gt;/); assert.doesNotMatch(html,/<script>alert\(1\)<\/script>/);
    }
    for (const p of ['/departments/commerce/','/subjects/accounting/']) assert.doesNotMatch(await (await get(p)).text(),/নতুন শিক্ষক &lt;script/);
    for (const p of ['/','/academics/','/teachers/','/departments/','/departments/science/']) assert.match(await (await get(p)).text(),/data-teacher-count="science" data-base-count="3">৪<\/span>/);
    for (const p of ['/teachers/','/about/governance/']) assert.match(await (await get(p)).text(),/data-teacher-count="total" data-base-count="13">১৪<\/span>/);
    assert.equal((await post('/api/night/teacher-save',{id,revision:0,value},cookie)).status,409);
    const updated={...value,post:'সহকারী অধ্যাপক'};
    assert.equal((await post('/api/night/teacher-save',{id,revision:1,value:updated},cookie)).status,200);
    assert.equal((await post('/api/night/teacher-publish',{id,revision:2},cookie)).status,200);
    const backup=await (await get('/api/night/backup',cookie)).json();
    assert.equal(backup.version,6); assert.equal(backup.history.find(x=>x.id==='teacher/'+id).value.post,'প্রভাষক');
    const old={...backup,version:4}, empty=setup();
    try {
      const freshEnv={...env,CONTENT_DB:empty};
      const p=(url,data,session)=>w.fetch(new Request('https://example.test'+url,{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.22',...(session?{Cookie:session}:{})},body:JSON.stringify(data)}),freshEnv);
      const session=(await p('/api/night/login',{password})).headers.get('set-cookie').split(';')[0];
      assert.equal((await p('/api/night/restore-backup',old,session)).status,400);
      assert.equal((await p('/api/night/restore-backup',backup,session)).status,200);
      assert.match(await (await w.fetch(new Request('https://example.test/subjects/physics/'),freshEnv)).text(),/নতুন শিক্ষক &lt;script/);
    } finally {empty.db.close();}
    db.db.prepare('UPDATE content_documents SET draft_json = ? WHERE id = ?').run(JSON.stringify({corrupted:true}),'teacher/'+id);
    assert.equal((await post('/api/night/teacher-unpublish',{id,revision:3},cookie)).status,200);
    const hidden=await (await get('/teachers/')).text(); assert.doesNotMatch(hidden,/নতুন শিক্ষক &lt;script/); assert.match(hidden,/data-teacher-count="science" data-base-count="3">৩<\/span>/);
  } finally {db.db.close();}
});

test('routine time edits survive old clients, draft/publication and backup', {skip: !DatabaseSync}, async () => {
  const {default:w}=await worker, db=setup(), password='test-entropy-for-routine-times';
  const raw=fs.readFileSync(path.join(__dirname,'../public/assets/data/class-routine.json'),'utf8');
  const files={'/routine/':'routine/index.html','/departments/science/':'departments/science/index.html'};
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'), ASSETS:{fetch:async req=>{const p=new URL(req.url).pathname;return new Response(p==='/assets/data/class-routine.json'?raw:files[p]?fs.readFileSync(path.join(__dirname,'../public',files[p]),'utf8'):'',{headers:{'Content-Type':p.endsWith('.json')?'application/json':'text/html'}});}}};
  const get=(url,cookie)=>w.fetch(new Request('https://example.test'+url,{headers:cookie?{Cookie:cookie}:{}}),env);
  const post=(url,data,cookie)=>w.fetch(new Request('https://example.test'+url,{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.31',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)}),env);
  try {
    const cookie=(await post('/api/night/login',{password})).headers.get('set-cookie').split(';')[0];
    const initial=await (await get('/api/night/routine',cookie)).json(); assert.equal(initial.times[0],'৯.১০–১০.০০');
    const times=initial.times.slice();times[0]='৯.২০–১০.১০';
    assert.equal((await post('/api/night/routine-save',{revision:null,value:{baseline:initial.baseline,values:initial.values,times}},cookie)).status,200);
    assert.doesNotMatch(await (await get('/routine/')).text(),/৯.২০–১০.১০/);
    assert.equal((await post('/api/night/routine-publish',{revision:0},cookie)).status,200);
    for(const path of ['/routine/','/departments/science/']) assert.match(await (await get(path)).text(),/data-routine-time="0">৯.২০–১০.১০/);
    // Previous clients submit only subjects; their save must retain times.
    assert.equal((await post('/api/night/routine-save',{revision:1,value:{baseline:initial.baseline,values:initial.values}},cookie)).status,200);
    const saved=await (await get('/api/night/routine',cookie)).json(); assert.equal(saved.times[0],'৯.২০–১০.১০');
    assert.equal((await post('/api/night/routine-save',{revision:2,value:{baseline:initial.baseline,values:initial.values,times:['bad']}},cookie)).status,400);
    const backup=await (await get('/api/night/backup',cookie)).json();assert.equal(backup.documents.find(x=>x.id==='routine/weekly').draft.times[0],'৯.২০–১০.১০');
    assert.equal((await post('/api/night/routine-unpublish',{revision:2},cookie)).status,200);
    assert.doesNotMatch(await (await get('/routine/')).text(),/৯.২০–১০.১০/);
  } finally {db.db.close();}
});

test('delete requires authentication, origin, unpublished state and exact revision', {skip:!DatabaseSync},async()=>{
  const {default:w}=await worker,db=setup(),password='delete-test-password';
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'),ASSETS:{fetch:async()=>new Response('',{status:404})}};
  const post=(p,value,cookie='',origin='https://example.test')=>w.fetch(new Request('https://example.test'+p,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.120',Cookie:cookie},body:JSON.stringify(value)}),env);
  try {
    assert.equal((await post('/api/night/delete',{})).status,401);
    const cookie=(await post('/api/night/login',{password})).headers.get('set-cookie').split(';')[0];
    const saved=await (await post('/api/night/save',{id:null,value:{title:'test',body:'test'}},cookie)).json();
    assert.equal((await post('/api/night/delete',{id:saved.id,revision:0},cookie,'https://evil.test')).status,403);
    assert.equal((await post('/api/night/publish',{id:saved.id,revision:0},cookie)).status,200);
    assert.equal((await post('/api/night/delete',{id:saved.id,revision:1},cookie)).status,409);
    assert.equal((await post('/api/night/unpublish',{id:saved.id,revision:1},cookie)).status,200);
    assert.equal((await post('/api/night/delete',{id:saved.id,revision:1},cookie)).status,409);
    assert.equal((await post('/api/night/delete',{id:saved.id,revision:2},cookie)).status,200);
    assert.equal(db.db.prepare('SELECT count(*) n FROM content_revisions WHERE document_id=?').get(saved.id).n,0);
    assert.equal((await post('/api/night/teacher-delete',{id:'science-0',revision:0},cookie)).status,400);
    const teacher=await (await post('/api/night/teacher-save',{id:null,revision:null,value:{type:'new-v1',department:'science',name:'পরীক্ষা',post:'শিক্ষক',phone:'',photo:''}},cookie)).json();
    assert.equal((await post('/api/night/teacher-publish',{id:teacher.teacherId,revision:0},cookie)).status,200);
    assert.equal((await post('/api/night/teacher-delete',{id:teacher.teacherId,revision:1},cookie)).status,409);
    assert.equal((await post('/api/night/teacher-unpublish',{id:teacher.teacherId,revision:1},cookie)).status,200);
    assert.equal((await post('/api/night/teacher-delete',{id:teacher.teacherId,revision:2},cookie)).status,200);
  }finally{db.db.close();}
});
