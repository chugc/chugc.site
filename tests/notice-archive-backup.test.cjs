'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {generateKeyPairSync,randomBytes,webcrypto}=require('node:crypto');if(!globalThis.crypto)globalThis.crypto=webcrypto;
let DatabaseSync;try{({DatabaseSync}=require('node:sqlite'));}catch(_){}
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{format:'pem',type:'pkcs8'},publicKeyEncoding:{format:'pem',type:'spki'}});
function database(){const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');for(const f of ['0001_content.sql','0003_images.sql'])db.exec(fs.readFileSync(path.join(__dirname,'../worker/migrations',f),'utf8'));
 return {db,prepare(sql){return {bind(...args){const a=args.map(x=>Array.isArray(x)?Buffer.from(x):x);return{first:async()=>db.prepare(sql).get(...a)||null,all:async()=>({results:db.prepare(sql).all(...a)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...a).changes)}})};},all:async()=>({results:db.prepare(sql).all()})};}};}
function fakeRemote(){
  const objects=new Map(),commits=[];let failRead=false;
  const fetcher=async(url,init)=>{
    assert.equal(init.redirect,'manual');
    if(init.method==='POST')return Response.json({token:'test-token'});
    const id=url.match(/\/objects\/([0-9a-f-]+)\.cgb/)[1];
    if(init.method==='PUT'){
      const body=JSON.parse(init.body);assert.equal(body.branch,'night-backup');
      const bytes=Buffer.from(body.content,'base64');assert.equal(bytes.includes(Buffer.from('PRIVATE_NOTICE_TEST')),false);
      const commit=(commits.length+1).toString(16).padStart(40,'0');commits.push(commit);objects.set(id+':'+commit,bytes);
      return Response.json({commit:{sha:commit}});
    }
    if(failRead)return new Response('',{status:500});
    const commit=new URL(url).searchParams.get('ref'),bytes=objects.get(id+':'+commit);
    return bytes?Response.json({size:bytes.length,encoding:'base64',content:bytes.toString('base64')}):new Response('',{status:404});
  };
  return {fetcher,objects,commits,fail(){failRead=true;}};
}
const id='notice/00000000-0000-4000-8000-000000000001';
function env(db){return {CONTENT_DB:db,GITHUB_APP_ID:'123',GITHUB_INSTALLATION_ID:'456',GITHUB_APP_PRIVATE_KEY:privateKey,GITHUB_IMAGE_OWNER:'example',GITHUB_IMAGE_REPO:'example-repo',NIGHT_BACKUP_BRANCH:'night-backup',NIGHT_BACKUP_KEY:randomBytes(32).toString('base64url')};}
test('expired notice and image archive round-trips through verified encrypted mocked GitHub objects', {skip:!DatabaseSync},async()=>{
  const db=database(),e=env(db),remote=fakeRemote(),{putNightImage}=await import('../worker/night-images.mjs'),{backupExpiredNotice,readExpiredNoticeArchive}=await import('../worker/notice-archive-backup.mjs');
  try{
    const bytes=new Uint8Array(fs.readFileSync(path.join(__dirname,'../public/assets/teachers/principal.jpg'))),photo=await putNightImage(db,bytes);
    const value=JSON.stringify({title:'PRIVATE_NOTICE_TEST',body:'body',image:photo.url,link:'',expiresOn:'2000-01-01'});
    db.db.prepare('INSERT INTO content_documents (id,kind,draft_json,published_json,revision,updated_at,published_at) VALUES (?,\'notice\',?,?,1,?,?)').run(id,value,value,'2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
    const result=await backupExpiredNotice(e,id,1,remote.fetcher);assert.equal(result.images,1);assert.equal(remote.commits.length,2);
    const restored=await readExpiredNoticeArchive(e,result.receipt,remote.fetcher);
    assert.equal(JSON.parse(restored.archive.document.draft_json).title,'PRIVATE_NOTICE_TEST');assert.deepEqual(restored.images[0].bytes,bytes);
    await assert.rejects(readExpiredNoticeArchive({...e,NIGHT_BACKUP_KEY:randomBytes(32).toString('base64url')},result.receipt,remote.fetcher),/invalid_backup/);
    const imageKey=[...remote.objects.keys()][0]; remote.objects.delete(imageKey);
    await assert.rejects(readExpiredNoticeArchive(e,result.receipt,remote.fetcher),/backup_remote_failed/);
    assert.equal(db.db.prepare('SELECT count(*) n FROM content_documents').get().n,1,'preparing backup never deletes live content');
    assert.equal(db.db.prepare('SELECT count(*) n FROM night_images').get().n,1,'preparing backup never deletes photos');
  }finally{db.db.close();}
});
test('failed remote verification never deletes expired content', {skip:!DatabaseSync},async()=>{
  const db=database(),e=env(db),remote=fakeRemote(),{backupExpiredNotice}=await import('../worker/notice-archive-backup.mjs');
  try{
    const value=JSON.stringify({title:'x',body:'x',image:'',expiresOn:'2000-01-01'});
    db.db.prepare('INSERT INTO content_documents (id,kind,draft_json,published_json,revision,updated_at,published_at) VALUES (?,\'notice\',?,?,1,?,?)').run(id,value,value,'2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
    remote.fail();await assert.rejects(backupExpiredNotice(e,id,1,remote.fetcher),/backup_remote_failed/);
    assert.equal(db.db.prepare('SELECT count(*) n FROM content_documents').get().n,1);
  }finally{db.db.close();}
});

test('a simultaneous edit prevents completing the manifest and never removes the edit', {skip:!DatabaseSync},async()=>{
  const db=database(),e=env(db),remote=fakeRemote(),{putNightImage}=await import('../worker/night-images.mjs'),{backupExpiredNotice}=await import('../worker/notice-archive-backup.mjs');
  try {
    const bytes=new Uint8Array(fs.readFileSync(path.join(__dirname,'../public/assets/teachers/principal.jpg'))),photo=await putNightImage(db,bytes);
    const value=JSON.stringify({title:'before',body:'x',image:photo.url,expiresOn:'2000-01-01'});
    db.db.prepare("INSERT INTO content_documents (id,kind,draft_json,published_json,revision,updated_at,published_at) VALUES (?,'notice',?,?,1,?,?)").run(id,value,value,'2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
    let edited=false;
    const concurrent=async(url,init)=>{
      const response=await remote.fetcher(url,init);
      if(init.method==='PUT' && !edited){edited=true;db.db.prepare('UPDATE content_documents SET revision=2 WHERE id=?').run(id);}
      return response;
    };
    await assert.rejects(backupExpiredNotice(e,id,1,concurrent),/conflict/);
    assert.equal(remote.commits.length,1,'manifest is not created after a concurrent change');
    assert.equal(db.db.prepare('SELECT revision FROM content_documents WHERE id=?').get(id).revision,2);
  } finally {db.db.close();}
});
