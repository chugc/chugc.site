'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {webcrypto}=require('node:crypto');if(!globalThis.crypto)globalThis.crypto=webcrypto;
let DatabaseSync; try {({DatabaseSync}=require('node:sqlite'));} catch (_) {}
function database(){
  const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
  for(const file of ['0001_content.sql','0003_images.sql']) db.exec(fs.readFileSync(path.join(__dirname,'../worker/migrations',file),'utf8'));
  return {db,prepare(sql){return {bind(...args){const a=args.map(x=>Array.isArray(x)?Buffer.from(x):x);return {first:async()=>db.prepare(sql).get(...a)||null,all:async()=>({results:db.prepare(sql).all(...a)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...a).changes)}})};},all:async()=>({results:db.prepare(sql).all()})};}};
}
const id='notice/00000000-0000-4000-8000-000000000001', stamp='2026-01-01T00:00:00.000Z';
function insert(db,value,{revision=1,draft=value}={}) {db.db.prepare('INSERT INTO content_documents (id,kind,draft_json,published_json,revision,updated_at,published_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id,'notice',JSON.stringify(draft),JSON.stringify(value),revision,stamp,stamp);}
test('expired notice prepares a bounded snapshot with verified image metadata; nothing is deleted', {skip:!DatabaseSync},async()=>{
  const db=database(), {putNightImage}=await import('../worker/night-images.mjs'), {prepareExpiredNoticeArchive}=await import('../worker/notice-archive.mjs'), {encryptBackup,decryptBackup}=await import('../worker/backup-crypto.mjs');
  try {
    const bytes=new Uint8Array(fs.readFileSync(path.join(__dirname,'../public/assets/teachers/principal.jpg'))), image=await putNightImage(db,bytes);
    const value={title:'private draft text',body:'body',link:'',image:image.url,expiresOn:'2000-01-01'};insert(db,value,{revision:2});
    db.db.prepare('INSERT INTO content_revisions (document_id,revision,content_json,recorded_at) VALUES (?,0,?,?)').run(id,JSON.stringify({...value,title:'old'}),stamp);
    const backup=await prepareExpiredNoticeArchive(db,id,2,Date.parse('2026-01-01T00:00:00Z'));
    assert.equal(backup.document.id,id);assert.equal(backup.document.revision,2);
    assert.equal(backup.history.length,1);assert.deepEqual(backup.images.map(i=>i.url),[image.url]);assert.equal(backup.images[0].sha256,image.sha256);
    const key=Buffer.alloc(32,7).toString('base64url'), original=Buffer.from(JSON.stringify(backup));
    const ciphertext=await encryptBackup(key,original);assert.equal(Buffer.from(ciphertext).includes(Buffer.from('private draft text')),false);
    assert.deepEqual(Buffer.from(await decryptBackup(key,ciphertext)),original);
    assert.equal(db.db.prepare('SELECT count(*) AS n FROM content_documents').get().n,1);
    assert.equal(db.db.prepare('SELECT count(*) AS n FROM night_images').get().n,1);
  } finally {db.db.close();}
});
test('archive refuses unexpired, unsaved drafts, old remote images, missing images and stale revisions', {skip:!DatabaseSync},async()=>{
  const {prepareExpiredNoticeArchive}=await import('../worker/notice-archive.mjs');
  for (const [value,opts,expected] of [
    [{title:'x',body:'x',image:'',expiresOn:'2999-01-01'}, {}, /archive_not_ready/],
    [{title:'x',body:'x',image:''}, {}, /archive_not_ready/],
    [{title:'x',body:'x',image:'',expiresOn:'2000-01-01'}, {draft:{title:'unpublished',body:'x',image:'',expiresOn:'2000-01-01'}}, /archive_not_ready/],
    [{title:'x',body:'x',image:'https://example.test/old.jpg',expiresOn:'2000-01-01'}, {}, /archive_unsupported_image/],
    [{title:'x',body:'x',image:'/media/night/00000000-0000-4000-8000-000000000000.webp',expiresOn:'2000-01-01'}, {}, /archive_image_missing/],
  ]) {
    const db=database();try{insert(db,value,opts);await assert.rejects(prepareExpiredNoticeArchive(db,id,1),expected);assert.equal(db.db.prepare('SELECT count(*) n FROM content_documents').get().n,1);}finally{db.db.close();}
  }
  const db=database();try{insert(db,{title:'x',body:'x',image:'',expiresOn:'2000-01-01'});await assert.rejects(prepareExpiredNoticeArchive(db,id,0),/conflict/);}finally{db.db.close();}
});
