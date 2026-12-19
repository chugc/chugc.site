'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let DatabaseSync;try{({DatabaseSync}=require('node:sqlite'));}catch(_){}
const root=path.join(__dirname,'../public');
const assets={fetch:async request=>{
  let p=new URL(request.url).pathname;if(p.endsWith('/'))p+='index.html';
  const f=path.resolve(root,'.'+p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return new Response('Not found',{status:404});
  const type=f.endsWith('.html')?'text/html':f.endsWith('.json')?'application/json':'application/octet-stream';
  return new Response(fs.readFileSync(f),{headers:{'content-type':type}});
}};
test('live page snapshots return validated published notices, teachers and routine, never drafts', {skip:!DatabaseSync},async()=>{
  const {default:worker}=await import('../worker/index.mjs'),{noticeBaseline}=await import('../worker/static-notices.mjs'),{teacherBaseline}=await import('../worker/static-teachers.mjs'),{routineBaseline}=await import('../worker/routine-editor.mjs');
  const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync(path.join(__dirname,'../worker/migrations/0001_content.sql'),'utf8'));
  const d1={prepare:sql=>({bind:(...args)=>({first:async()=>db.prepare(sql).get(...args)||null}),all:async()=>({results:db.prepare(sql).all()})})};
  const env={CONTENT_DB:d1,ASSETS:assets,NIGHT_EXPERIMENTAL:'enabled'};
  const ins=(id,kind,draft,pub)=>db.prepare('INSERT INTO content_documents (id,kind,draft_json,published_json,revision,updated_at,published_at) VALUES (?,?,?,?,1,?,?)').run(id,kind,JSON.stringify(draft),pub ? JSON.stringify(pub):null,'2026-01-01','2026-01-01');
  const url='https://chugc.cyou/';
  try {
    const nb=(await noticeBaseline(env,url)).find(n=>n.id==='sylhet-hsc-2027-selection');
    ins('site/notice/'+nb.id,'site',{...nb.value,baseline:nb.hash,title:'PRIVATE DRAFT'},{...nb.value,baseline:nb.hash,title:'PUBLIC NOTICE'});
    const tb=(await teacherBaseline(env,url)).find(t=>t.id==='principal');
    ins('teacher/principal','teacher',{...tb.value,baseline:tb.hash,name:'PRIVATE TEACHER'},{...tb.value,baseline:tb.hash,name:'PUBLIC TEACHER'});
    const rb=await routineBaseline(env,url),value={baseline:rb.hash,values:rb.cells.map(c=>c.subject),times:rb.times};value.values[0]='PUBLIC SUBJECT';
    ins('routine/weekly','routine',{...value,values:value.values.map(()=> 'PRIVATE SUBJECT')},value);
    ins('notice/test','notice',{title:'PRIVATE UPDATE',body:'private'}, {title:'PUBLIC UPDATE',body:'public',link:'',image:''});
    async function call(p){return worker.fetch(new Request(url+'api/site-live-page?path='+encodeURIComponent(p)),env);}
    for(const p of ['/','/notices/']) {const res=await call(p),text=await res.text();assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');assert.match(text,/PUBLIC NOTICE/);assert.match(text,/PUBLIC UPDATE/);assert.doesNotMatch(text,/PRIVATE/);}
    let res=await call('/routine/'),text=await res.text();assert.equal(res.status,200);assert.match(text,/PUBLIC SUBJECT/);assert.doesNotMatch(text,/PRIVATE SUBJECT/);
    res=await call('/teachers/');text=await res.text();assert.equal(res.status,200);assert.match(text,/PUBLIC TEACHER/);assert.doesNotMatch(text,/PRIVATE TEACHER/);
    const publicPage=await worker.fetch(new Request(url+'teachers/'),env);assert.match(await publicPage.text(),/night-live-page-v1\.js/);
    assert.equal((await call('/night/')).status,404);
    assert.equal((await worker.fetch(new Request(url+'api/site-live-page?path=%2Fnotices%2F',{method:'POST'}),env)).status,405);
    const broken={...env,CONTENT_DB:{prepare(){throw new Error('SECRET DB ERROR')}}};
    res=await worker.fetch(new Request(url+'api/site-live-page?path=%2Fnotices%2F'),broken);assert.equal(res.status,503);assert.doesNotMatch(await res.text(),/SECRET/);
    const disabled={...env,NIGHT_EXPERIMENTAL:'disabled'};assert.equal((await worker.fetch(new Request(url+'api/site-live-page?path=%2Fnotices%2F'),disabled)).status,404);
  } finally {db.close();}
});
