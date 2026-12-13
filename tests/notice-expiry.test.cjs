'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {webcrypto,createHash}=require('node:crypto');
if (!globalThis.crypto) globalThis.crypto=webcrypto;
let DatabaseSync; try {({DatabaseSync}=require('node:sqlite'));} catch (_) {}
function database(){
  const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
  for(const name of ['0001_content.sql','0002_admin.sql']) db.exec(fs.readFileSync(path.join(__dirname,'../worker/migrations',name),'utf8'));
  const prepare=sql=>({bind:(...args)=>({run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}}),first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)})}),all:async()=>({results:db.prepare(sql).all()})});
  return {db,prepare,async batch(stmts){db.exec('BEGIN');try{const out=[];for(const stmt of stmts)out.push(await stmt.run());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}}};
}

test('expiration is optional and uses the last day inclusive in Bangladesh time',async()=>{
  const {validateNoticeExpiry,noticeHasExpired}=await import('../worker/notice-expiry.mjs');
  assert.equal(validateNoticeExpiry(undefined),'');
  assert.equal(validateNoticeExpiry(''),'');
  assert.equal(validateNoticeExpiry('2028-02-29'),'2028-02-29');
  for(const value of ['2027-02-29','2026-13-01','2026-00-01','01-01-2026',null,123]) assert.throws(()=>validateNoticeExpiry(value),/invalid_document/);
  assert.equal(noticeHasExpired('2026-12-13',Date.parse('2026-12-13T17:59:59.999Z')),false);
  assert.equal(noticeHasExpired('2026-12-13',Date.parse('2026-12-13T18:00:00.000Z')),true);
  assert.equal(noticeHasExpired(undefined,Date.parse('2099-12-13T18:00:00Z')),false);
});

test('notice end date survives old clients and backup without deleting the notice', {skip:!DatabaseSync},async()=>{
  const {default:worker}=await import('../worker/index.mjs'),db=database(),fresh=database();
  const password='random-test-password-for-expiry';
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'),ASSETS:{fetch:async()=>new Response('<main><!-- editorial-updates --></main>',{headers:{'content-type':'text/html'}})}};
  const call=(p,options={},e=env)=>worker.fetch(new Request('https://example.test'+p,options),e);
  const post=(p,body,cookie='',e=env)=>call(p,{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.17',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)},e);
  try {
    const login=await post('/api/night/login',{password});const cookie=login.headers.get('set-cookie').split(';')[0];
    const value={title:'Active notice',body:'Text',expiresOn:'2999-05-21'};
    for(const expiresOn of ['2026-02-29','tomorrow',null]) assert.equal((await post('/api/night/save',{id:null,value:{...value,expiresOn}},cookie)).status,400);
    const created=await (await post('/api/night/save',{id:null,value},cookie)).json();
    assert.equal((await post('/api/night/publish',{id:created.id,revision:0},cookie)).status,200);
    assert.match(await (await call('/notices/')).text(),/Active notice/);
    assert.equal((await post('/api/night/save',{id:created.id,revision:1,value:{title:'Old client',body:'Text'}},cookie)).status,200);
    assert.equal(JSON.parse(db.db.prepare('SELECT draft_json FROM content_documents WHERE id=?').get(created.id).draft_json).expiresOn,'2999-05-21');
    assert.equal((await post('/api/night/save',{id:created.id,revision:1,value:{...value,expiresOn:''}},cookie)).status,409);
    const backup=await (await call('/api/night/backup',{headers:{Cookie:cookie}})).json();
    assert.equal(backup.documents[0].draft.expiresOn,'2999-05-21');
    const env2={...env,CONTENT_DB:fresh},login2=await post('/api/night/login',{password},'',env2),cookie2=login2.headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/night/restore-backup',backup,cookie2,env2)).status,200);
    assert.equal(JSON.parse(fresh.db.prepare('SELECT draft_json FROM content_documents WHERE id=?').get(created.id).draft_json).expiresOn,'2999-05-21');
    assert.equal((await post('/api/night/save',{id:created.id,revision:2,value:{...value,expiresOn:''}},cookie)).status,200);
    assert.equal(Object.hasOwn(JSON.parse(db.db.prepare('SELECT draft_json FROM content_documents WHERE id=?').get(created.id).draft_json),'expiresOn'),false);
    assert.equal(db.db.prepare('SELECT count(*) AS n FROM content_documents').get().n,1);
  } finally {db.db.close();fresh.db.close();}
});

test('expired notices do not crowd active notices out of the public list', {skip:!DatabaseSync}, async()=>{
  const {default:worker}=await import('../worker/index.mjs'),db=database();
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ASSETS:{fetch:async()=>new Response('<main><!-- editorial-updates --></main>',{headers:{'content-type':'text/html'}})}};
  try {
    const insert=db.db.prepare('INSERT INTO content_documents (id,kind,draft_json,published_json,revision,updated_at,published_at) VALUES (?, ?, ?, ?, 1, ?, ?)');
    for(let i=0;i<33;i++) {const value=JSON.stringify({title:'Expired '+i,body:'old',image:'',link:'',expiresOn:'2000-01-01'});insert.run('notice/'+String(i).padStart(8,'0')+'-0000-4000-8000-000000000000','notice',value,value,'2026-01-01','2026-01-01');}
    const active=JSON.stringify({title:'Still active',body:'text',image:'',link:'',expiresOn:'2999-01-01'});
    insert.run('notice/00000000-0000-4000-8000-999999999999','notice',active,active,'2025-01-01','2025-01-01');
    const result=await worker.fetch(new Request('https://example.test/notices/'),env),html=await result.text();
    assert.match(html,/Still active/);assert.doesNotMatch(html,/Expired/);
    assert.equal(db.db.prepare('SELECT count(*) AS n FROM content_documents').get().n,34,'expiration does not delete anything');
  } finally {db.db.close();}
});
