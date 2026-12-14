'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {webcrypto,createHash}=require('node:crypto');if(!globalThis.crypto)globalThis.crypto=webcrypto;
let DatabaseSync;try{({DatabaseSync}=require('node:sqlite'));}catch{}
function database(){const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');for(const f of ['0001_content.sql','0002_admin.sql'])db.exec(fs.readFileSync(path.join(__dirname,'../worker/migrations',f),'utf8'));
  const prepare=sql=>({bind:(...args)=>({run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}}),first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)})}),all:async()=>({results:db.prepare(sql).all()})});
  return {db,prepare,async batch(stmts){db.exec('BEGIN');try{const result=[];for(const s of stmts)result.push(await s.run());db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}};}
const HTML='<!doctype html><html><head></head><body><main id="main"><p>মূল তথ্য &amp; কথা</p><p><a href="https://example.org/old">ক্লাস লিংক</a></p><img src="/assets/pic.jpg" srcset="/assets/pic.jpg 1x, /assets/pic-2.jpg 2x" alt="ছবি"><p>সতর্কতা: <strong>যাচাই করুন</strong> <a href="https://board.example/">সূত্র</a></p><!-- teacher:a:card:start --><p>শিক্ষক অপরিবর্তিত</p><!-- teacher:a:card:end --><span data-routine-time="0">৯টা</span></main></body></html>';
const image='https://raw.githubusercontent.com/example/repo/'+ 'a'.repeat(40)+'/public/assets/uploads/00000000-0000-4000-8000-000000000000.webp';
function assets(getHTML){return {fetch:async req=>{const p=new URL(req.url).pathname;
  if(p==='/assets/data/night-pages.json')return Response.json([{path:'/about/',title:'পরিচিতি'}]);
  if(p==='/assets/data/night-page-restore.json'){
    const {compilePage}=await import('../worker/page-editor.mjs'), base=await compilePage(getHTML(),'/about/');
    return Response.json([{path:base.path,hash:base.hash,slots:base.slots.map(({id,type,original})=>({id,type,original}))}]);
  }
  if(p==='/about/')return new Response(getHTML(),{headers:{'content-type':'text/html'}});return new Response('missing',{status:404});}};}
test('page extraction protects warnings, teacher and routine blocks and rejects unsafe changes',async()=>{
  const {pageBaseline,validatePage}=await import('../worker/page-editor.mjs');const base=await pageBaseline({ASSETS:assets(()=>HTML)},'https://example.test/','/about/');
  const slots=base.slots;assert.ok(slots.some(s=>s.original==='মূল তথ্য & কথা'));assert.ok(slots.some(s=>s.type==='link'));assert.ok(slots.some(s=>s.type==='image'));
  for(const text of ['যাচাই করুন','https://board.example/','শিক্ষক অপরিবর্তিত','৯টা'])assert.ok(!slots.some(s=>s.original===text),text);
  const link=slots.find(s=>s.type==='link'),photo=slots.find(s=>s.type==='image');
  for(const value of ['javascript:alert(1)','//evil.test','https://user:pass@example.test/'])assert.throws(()=>validatePage({baseline:base.hash,changes:[{id:link.id,value}]},base),/invalid_document/);
  for(const value of ['https://evil.test/a.png','/assets/pic.jpg','javascript:alert(1)'])assert.throws(()=>validatePage({baseline:base.hash,changes:[{id:photo.id,value}]},base),/invalid_document/);
  assert.equal(validatePage({baseline:base.hash,changes:[{id:photo.id,value:image}]},base).changes[0].value,image);
  const d1image='/media/night/00000000-0000-4000-8000-000000000000.webp';
  assert.equal(validatePage({baseline:base.hash,changes:[{id:photo.id,value:d1image}]},base).changes[0].value,d1image);
  assert.throws(()=>validatePage({baseline:base.hash,changes:[{id:photo.id,value:d1image+'?x=1'}]},base),/invalid_document/);
  assert.throws(()=>validatePage({baseline:base.hash,changes:[],blocks:[{title:'ok',body:'ok',link:'javascript:alert(1)',image:''}]},base),/invalid_document/);
  assert.throws(()=>validatePage({baseline:base.hash,changes:[],blocks:Array(11).fill({title:'ok',body:'ok',link:'',image:''})},base),/invalid_document/);
  assert.throws(()=>validatePage({baseline:base.hash,changes:[{id:0,value:'a'},{id:0,value:'b'}]},base),/invalid_document/);
  await assert.rejects(pageBaseline({ASSETS:assets(()=>HTML)},'https://example.test/','/api/night/'),/invalid_document/);
});
test('page editor authenticates, publishes safely, backs up and refuses stale source', {skip:!DatabaseSync},async()=>{
  const {default:worker}=await import('../worker/index.mjs'),db=database(),fresh=database(),password='random-test-password';let html=HTML;
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'),ASSETS:assets(()=>html)};
  const call=(p,options={})=>worker.fetch(new Request('https://example.test'+p,options),env);
  const post=(p,data,cookie,origin='https://example.test')=>call(p,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.90',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)});
  try{
    assert.equal((await call('/api/night/pages')).status,401);
    const cookie=(await post('/api/night/login',{password})).headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/night/page-save',{},cookie,'https://evil.test')).status,403);
    const page=await (await call('/api/night/pages?path=%2Fabout%2F',{headers:{Cookie:cookie}})).json();
    const text=page.slots.find(s=>s.original==='মূল তথ্য & কথা'),link=page.slots.find(s=>s.type==='link'),photo=page.slots.find(s=>s.type==='image');
    const value={baseline:page.value.baseline,changes:[{id:text.id,value:'নতুন <script>alert(1)</script>'},{id:link.id,value:'https://example.com/?a=1&b=2'},{id:photo.id,value:image}],blocks:[{title:'যোগ <b>তথ্য</b>',body:'এটি অতিরিক্ত তথ্য',link:'/routine/',image}]};
    assert.equal((await post('/api/night/page-save',{path:'/about/',revision:null,value},cookie)).status,200);
    assert.doesNotMatch(await (await call('/about/')).text(),/নতুন/);
    assert.equal((await post('/api/night/page-publish',{path:'/about/',revision:0},cookie)).status,200);
    const visible=await (await call('/about/')).text();assert.match(visible,/নতুন &lt;script&gt;alert\(1\)&lt;\/script&gt;/);assert.doesNotMatch(visible,/<script>/);assert.match(visible,/a=1&amp;b=2/);assert.ok(visible.includes('src="'+image+'"'));assert.ok(visible.includes('srcset="'+image+'"'));assert.match(visible,/সতর্কতা/);assert.match(visible,/যোগ &lt;b&gt;তথ্য&lt;\/b&gt;/);assert.match(visible,/সাইট টিমের প্রকাশিত অতিরিক্ত তথ্য/);
    assert.equal((await post('/api/night/page-save',{path:'/about/',revision:0,value},cookie)).status,409);
    const backup=await (await call('/api/night/backup',{headers:{Cookie:cookie}})).json();assert.equal(backup.version,6);assert.equal(backup.documents[0].published.changes.length,3);assert.equal(backup.documents[0].published.blocks[0].title,'যোগ <b>তথ্য</b>');
    const env2={...env,CONTENT_DB:fresh};const login2=await worker.fetch(new Request('https://example.test/api/night/login',{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.91'},body:JSON.stringify({password})}),env2);
    const cookie2=login2.headers.get('set-cookie').split(';')[0];const restore=await worker.fetch(new Request('https://example.test/api/night/restore-backup',{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json',Cookie:cookie2},body:JSON.stringify(backup)}),env2);assert.equal(restore.status,200);
    assert.match(await (await worker.fetch(new Request('https://example.test/about/'),env2)).text(),/নতুন &lt;script&gt;/);
    html=HTML.replace('</main>','<p>অন্য উৎসের নতুন তথ্য</p></main>');
    assert.match(await (await call('/about/')).text(),/সম্পাদিত কিছু তথ্য/);
    let changedPage=await (await call('/api/night/pages?path=%2Fabout%2F',{headers:{Cookie:cookie}})).json();assert.equal(changedPage.canRebase,true);
    assert.equal((await post('/api/night/page-publish',{path:'/about/',revision:1},cookie)).status,409);
    assert.equal((await post('/api/night/page-rebase',{path:'/about/',revision:1},cookie)).status,200);
    assert.doesNotMatch(await (await call('/about/')).text(),/নতুন &lt;script&gt;/,'rebasing does not publish');
    assert.equal((await post('/api/night/page-publish',{path:'/about/',revision:2},cookie)).status,200);
    assert.match(await (await call('/about/')).text(),/নতুন &lt;script&gt;/);
    const rebasedBackup=await (await call('/api/night/backup',{headers:{Cookie:cookie}})).json();
    assert.equal(rebasedBackup.history.length,1);assert.notEqual(rebasedBackup.history[0].value.baseline,rebasedBackup.documents[0].draft.baseline);
    const restored=database(), bad=database();
    try {
      for(const [target,content,expected] of [[restored,rebasedBackup,200],[bad,(()=>{const b=structuredClone(rebasedBackup);b.history[0].value.changes[1].value='javascript:alert(1)';return b;})(),400]]){
        const env3={...env,CONTENT_DB:target};const login=await worker.fetch(new Request('https://example.test/api/night/login',{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.92'},body:JSON.stringify({password})}),env3);
        const res=await worker.fetch(new Request('https://example.test/api/night/restore-backup',{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json',Cookie:login.headers.get('set-cookie').split(';')[0]},body:JSON.stringify(content)}),env3);
        assert.equal(res.status,expected);
        if(expected===200)assert.match(await (await worker.fetch(new Request('https://example.test/about/'),env3)).text(),/নতুন &lt;script&gt;/);
        else assert.equal(target.db.prepare('SELECT count(*) n FROM content_documents').get().n,0);
      }
    } finally {restored.db.close();bad.db.close();}
    html=HTML.replace('মূল তথ্য','নতুন উৎস');const changed=await (await call('/about/')).text();assert.doesNotMatch(changed,/নতুন &lt;script&gt;/);assert.match(changed,/সম্পাদিত কিছু তথ্য/);
    changedPage=await (await call('/api/night/pages?path=%2Fabout%2F',{headers:{Cookie:cookie}})).json();assert.equal(changedPage.canRebase,false);
    assert.equal((await post('/api/night/page-rebase',{path:'/about/',revision:3},cookie)).status,409);
    assert.equal((await post('/api/night/page-unpublish',{path:'/about/',revision:3},cookie)).status,200);
    assert.doesNotMatch(await (await call('/about/')).text(),/সম্পাদিত কিছু তথ্য/);
  }finally{db.db.close();fresh.db.close();}
});

test('page content and specialized routine, notice and teacher overlays coexist', {skip:!DatabaseSync}, async()=>{
  const {default:worker}=await import('../worker/index.mjs');const {pageBaseline,pageId}=await import('../worker/page-editor.mjs');
  const {routineBaseline}=await import('../worker/routine-editor.mjs');const {noticeBaseline,staticNoticeId}=await import('../worker/static-notices.mjs');
  const {teacherBaseline,teacherId}=await import('../worker/static-teachers.mjs');const store=await import('../worker/content-store.mjs');
  const db=database(), root=path.resolve(__dirname,'../public');
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ASSETS:{fetch:async req=>{const p=new URL(req.url).pathname,rel=p==='/'?'index.html':p.endsWith('/')?p.slice(1)+'index.html':p.slice(1),f=path.resolve(root,rel);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return new Response('not found',{status:404});return new Response(fs.readFileSync(f),{headers:{'Content-Type':f.endsWith('.html')?'text/html':f.endsWith('.json')?'application/json':'text/plain'}});}}};
  try{
    const routine=await routineBaseline(env,'https://example.test/'); const routineValue={baseline:routine.hash,values:routine.cells.map(c=>c.subject),times:routine.times.slice()};routineValue.values[0]='একসঙ্গে রুটিন';routineValue.times[0]='৯.২০–১০.১০';
    await store.createDraft(db,'routine/weekly','routine',routineValue);await store.publish(db,'routine/weekly','routine',0);
    const teacher=(await teacherBaseline(env,'https://example.test/')).find(x=>x.id==='science-0');
    await store.createDraft(db,teacherId(teacher.id),'teacher',{baseline:teacher.hash,...teacher.value,name:'একসঙ্গে শিক্ষক'});await store.publish(db,teacherId(teacher.id),'teacher',0);
    const notice=(await noticeBaseline(env,'https://example.test/'))[0];
    await store.createDraft(db,staticNoticeId(notice.id),'site',{baseline:notice.hash,...notice.value,title:'একসঙ্গে নোটিশ'});await store.publish(db,staticNoticeId(notice.id),'site',0);
    for(const route of ['/departments/science/','/notices/']){
      const base=await pageBaseline(env,'https://example.test/',route),slot=base.slots.find(s=>s.type==='text'&&s.original.length>10);assert.ok(slot);
      await store.createDraft(db,pageId(route),'page',{baseline:base.hash,changes:[{id:slot.id,value:'একসঙ্গে পৃষ্ঠা'}],blocks:[]});await store.publish(db,pageId(route),'page',0);
    }
    const science=await (await worker.fetch(new Request('https://example.test/departments/science/'),env)).text();
    assert.match(science,/একসঙ্গে পৃষ্ঠা/);assert.match(science,/একসঙ্গে রুটিন/);assert.match(science,/৯.২০–১০.১০/);assert.match(science,/একসঙ্গে শিক্ষক/);
    const notices=await (await worker.fetch(new Request('https://example.test/notices/'),env)).text();assert.match(notices,/একসঙ্গে পৃষ্ঠা/);assert.match(notices,/একসঙ্গে নোটিশ/);
  }finally{db.db.close();}
});

test('generated institutional source and warning statements are not editable slots',async()=>{
  const {pageBaseline}=await import('../worker/page-editor.mjs'), root=path.resolve(__dirname,'../public');
  const env={ASSETS:{fetch:async req=>{const p=new URL(req.url).pathname,rel=p==='/'?'index.html':p.endsWith('/')?p.slice(1)+'index.html':p.slice(1),f=path.resolve(root,rel);return new Response(fs.readFileSync(f),{headers:{'content-type':f.endsWith('.html')?'text/html':'application/json'}});}}};
  for(const [url, protectedWords] of [
    ['/', ['এটি একটি অনানুষ্ঠানিক তথ্যভিত্তিক সাইট।']],
    ['/admission/', ['এটি চলমান ভর্তি বিজ্ঞপ্তি নয়']],
    ['/subjects/ict/', ['অধ্যায়ের তালিকা উৎস রিপোজিটরি থেকে নেওয়া']],
    ['/exam-2027/', ['এটি চূড়ান্ত রুটিন নয়।']],
    ['/domain-renewal/', ['অবস্থা পরিবর্তিত হতে পারে']],
    ['/about/history/', ['/assets/photos/college-profile.jpg']],
  ]) {
    const base=await pageBaseline(env,'https://example.test/',url);
    for(const text of protectedWords){assert.ok(base.main.includes(text),url+' original warning exists');assert.ok(!base.slots.some(s=>s.original.includes(text)),url+' warning or source is not a slot');}
  }
});

test('multi-page backup restores with a single page snapshot fetch and no partial overwrite', {skip:!DatabaseSync},async()=>{
  const {default:worker}=await import('../worker/index.mjs'),store=await import('../worker/content-store.mjs');
  const {pageId}=await import('../worker/page-editor.mjs');const {routineBaseline}=await import('../worker/routine-editor.mjs');
  const {noticeBaseline,staticNoticeId}=await import('../worker/static-notices.mjs');
  const db=database(),fresh=database(),failed=database(),root=path.resolve(__dirname,'../public'),password='bulk-restore-test-password';let requested=[];
  const assets={fetch:async req=>{const p=new URL(req.url).pathname;requested.push(p);const rel=p==='/'?'index.html':p.endsWith('/')?p.slice(1)+'index.html':p.slice(1),f=path.resolve(root,rel);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return new Response('not found',{status:404});return new Response(fs.readFileSync(f),{headers:{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.json')?'application/json':'text/plain'}});}};
  const env={NIGHT_EXPERIMENTAL:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'),ASSETS:assets};
  const post=(target,p,value,cookie='')=>worker.fetch(new Request('https://example.test'+p,{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.140',Cookie:cookie},body:JSON.stringify(value)}),{...env,CONTENT_DB:target});
  try{
    const snapshots=JSON.parse(fs.readFileSync(path.join(root,'assets/data/night-page-restore.json'),'utf8'));
    assert.ok(snapshots.length>=40);
    for(const base of snapshots){await store.createDraft(db,pageId(base.path),'page',{baseline:base.hash,changes:[],blocks:[{title:'পরীক্ষা',body:'তথ্য',link:'',image:''}]});await store.publish(db,pageId(base.path),'page',0);}
    const routine=await routineBaseline(env,'https://example.test/');await store.createDraft(db,'routine/weekly','routine',{baseline:routine.hash,values:routine.cells.map(x=>x.subject),times:routine.times});
    const notice=(await noticeBaseline(env,'https://example.test/'))[0];await store.createDraft(db,staticNoticeId(notice.id),'site',{baseline:notice.hash,...notice.value});
    await store.createDraft(db,'teacher/new-00000000-0000-4000-8000-000000000001','teacher',{type:'new-v1',department:'science',name:'পরীক্ষা',post:'শিক্ষক',phone:'',photo:''});
    const login=await post(db,'/api/night/login',{password}), cookie=login.headers.get('set-cookie').split(';')[0];
    const backup=await (await worker.fetch(new Request('https://example.test/api/night/backup',{headers:{Cookie:cookie}}),env)).json();assert.equal(backup.documents.length,snapshots.length+3);
    for(const [target,bad] of [[fresh,false],[failed,true]]){
      const login2=await post(target,'/api/night/login',{password}), cookie2=login2.headers.get('set-cookie').split(';')[0];
      const content=structuredClone(backup);if(bad)content.documents.find(d=>d.id.startsWith('page/')).draft.baseline='a'.repeat(64);
      requested=[];const result=await post(target,'/api/night/restore-backup',content,cookie2);
      assert.equal(result.status,bad?400:200);assert.equal(requested.filter(p=>p==='/assets/data/night-page-restore.json').length,1);
      assert.equal(requested.length,4,'all pages, routine, teacher and notice use only four asset fetches');
      assert.equal(target.db.prepare('SELECT count(*) n FROM content_documents').get().n,bad?0:snapshots.length+3);
    }
  }finally{db.db.close();fresh.db.close();failed.db.close();}
});
