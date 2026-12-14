'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {webcrypto} = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
let DatabaseSync; try { ({DatabaseSync} = require('node:sqlite')); } catch (_) {}
const modulePromise = import('../worker/night-images.mjs');
function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(path.join(__dirname, '../worker/migrations/0003_images.sql'), 'utf8'));
  return {db, prepare(sql) { return {bind(...args) { const values=args.map(x=>Array.isArray(x)?Buffer.from(x):x); return {
    first:async()=>db.prepare(sql).get(...values) || null,
    all:async()=>({results:db.prepare(sql).all(...values)})
  }; }}; }};
}
test('D1 images have immutable opaque URLs and bounded metadata for backup', {skip: !DatabaseSync}, async () => {
  const a=setup(), b=setup(), mod=await modulePromise;
  const bytes=new Uint8Array(fs.readFileSync(path.join(__dirname,'../public/assets/teachers/principal.jpg')));
  try {
    const saved=await mod.putNightImage(a,bytes);
    assert.ok(mod.isNightImageUrl(saved.url));
    assert.equal(saved.mime,'image/jpeg');
    const image=await mod.getNightImage(a,saved.url);
    assert.deepEqual(image.bytes,bytes);
    assert.equal(image.sha256,saved.sha256);
    assert.equal(await mod.getNightImage(a,saved.url.replace('.jpg','.png')),null);
    assert.equal(await mod.getNightImage(a,'//evil.test/img'),null);
    const result=await mod.listNightImages(a);
    assert.equal(result.images.length,1);
    assert.equal(result.images[0].size,bytes.length);
    assert.equal(result.next,null);
    const restored=await mod.restoreNightImage(b,image.bytes,{id:image.id,sha256:image.sha256,createdAt:image.createdAt});
    assert.equal(restored.url,saved.url);
    assert.equal(restored.alreadyExists,false);
    assert.equal((await mod.restoreNightImage(b,image.bytes,{id:image.id,sha256:image.sha256,createdAt:image.createdAt})).alreadyExists,true);
    await assert.rejects(mod.restoreNightImage(b,image.bytes,{id:image.id,sha256:image.sha256,createdAt:'2026-01-01'}),/invalid_image/);
    await assert.rejects(mod.putNightImage(b,bytes,{id:image.id,sha256:image.sha256,createdAt:image.createdAt}));
    await assert.rejects(mod.putNightImage(b,bytes,{sha256:'0'.repeat(64)}),/invalid_image/);
    await assert.rejects(mod.putNightImage(b,new Uint8Array(24)),/invalid_image/);
    await assert.rejects(mod.listNightImages(b,'../../wrong'),/invalid_request/);
  } finally {a.db.close(); b.db.close();}
});
test('image count cap is enforced without writing a partial row', {skip: !DatabaseSync}, async () => {
  const a=setup(), mod=await modulePromise;
  try {
    const bytes=new Uint8Array(fs.readFileSync(path.join(__dirname,'../public/assets/teachers/principal.jpg')));
    const insert=a.db.prepare('INSERT INTO night_images VALUES (?, ?, ?, ?, ?)');
    for (let i=0;i<500;i++) insert.run(String(i).padStart(36,'0'),'image/jpeg',Buffer.from(bytes),'a'.repeat(64),'2026-01-01T00:00:00.000Z');
    await assert.rejects(mod.putNightImage(a,bytes),/image_storage_full/);
    assert.equal(a.db.prepare('SELECT count(*) AS n FROM night_images').get().n,500);
  } finally {a.db.close();}
});

test('experimental D1 upload is authenticated and publicly retrievable without enabling Night', {skip: !DatabaseSync}, async () => {
  const {createHash} = require('node:crypto');
  const {default:worker}=await import('../worker/index.mjs');
  const raw=new DatabaseSync(':memory:');
  for (const name of ['0001_content.sql','0002_admin.sql','0003_images.sql']) raw.exec(fs.readFileSync(path.join(__dirname,'../worker/migrations',name),'utf8'));
  const db={prepare(sql){return {bind(...args){const values=args.map(v=>Array.isArray(v)?Buffer.from(v):v);return {
    first:async()=>raw.prepare(sql).get(...values)||null,
    all:async()=>({results:raw.prepare(sql).all(...values)}),
    run:async()=>({meta:{changes:Number(raw.prepare(sql).run(...values).changes)}})
  };}, all:async()=>({results:raw.prepare(sql).all()})};}, async batch(stmts){ raw.exec('BEGIN'); try { const out=[]; for(const stmt of stmts) out.push(await stmt.run()); raw.exec('COMMIT'); return out; } catch(e){raw.exec('ROLLBACK'); throw e;} }};
  const password='a-high-entropy-test-only-password';
  const env={NIGHT_EXPERIMENTAL:'enabled',NIGHT_D1_IMAGES:'enabled',CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'),ASSETS:{fetch:async()=>new Response('<main><!-- editorial-updates --></main>',{headers:{'content-type':'text/html'}})}};
  const url='https://example.test', img=new Uint8Array(fs.readFileSync(path.join(__dirname,'../public/assets/teachers/principal.jpg')));
  const post=(path,body,cookie='',origin=url,type='application/json')=>worker.fetch(new Request(url+path,{method:'POST',headers:{Origin:origin,'Content-Type':type,'CF-Connecting-IP':'192.0.2.1',...(cookie?{Cookie:cookie}:{})},body}),env);
  try {
    assert.equal((await post('/api/night/upload',img,'',url,'image/jpeg')).status,401);
    const login=await post('/api/night/login',JSON.stringify({password}));
    const cookie=login.headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/night/upload',img,cookie,'https://evil.test','image/jpeg')).status,403);
    const uploaded=await post('/api/night/upload',img,cookie,url,'image/jpeg');
    assert.equal(uploaded.status,200);
    const info=await uploaded.json(); assert.match(info.url,/^\/media\/night\//);
    const request=(route, options={})=>worker.fetch(new Request(url+route, options),env);
    assert.equal((await request('/api/night/image-inventory')).status,401);
    const inventory=await request('/api/night/image-inventory',{headers:{Cookie:cookie}});
    assert.equal(inventory.status,200);
    const entry=(await inventory.json()).images[0];
    assert.equal(entry.sha256,info.sha256);
    const exported=await request('/api/night/image-backup?url='+encodeURIComponent(info.url),{headers:{Cookie:cookie}});
    assert.equal(exported.status,200);
    assert.equal(exported.headers.get('cache-control'),'no-store');
    assert.deepEqual(new Uint8Array(await exported.arrayBuffer()),img);
    const importHeaders={Cookie:cookie,Origin:url,'X-Night-Image-Id':entry.id,'X-Night-SHA256':entry.sha256,'X-Night-Created':entry.created_at};
    const restore=async(headers=importHeaders,content=img)=>request('/api/night/restore-image',{method:'POST',headers,body:content});
    assert.equal((await restore({...importHeaders,Origin:'https://evil.test'})).status,403);
    assert.equal((await restore({...importHeaders,Cookie:''})).status,401);
    assert.equal((await restore({...importHeaders,'X-Night-SHA256':'0'.repeat(64)})).status,400);
    const repeated=await restore(); assert.equal(repeated.status,200); assert.equal((await repeated.json()).alreadyExists,true);
    const altered=Uint8Array.from([...img.slice(0,-2), 1, ...img.slice(-2)]);
    assert.equal((await restore({...importHeaders,'X-Night-SHA256':createHash('sha256').update(altered).digest('hex')},altered)).status,409);
    assert.deepEqual(new Uint8Array((await (await request('/api/night/image-backup?url='+encodeURIComponent(info.url),{headers:{Cookie:cookie}})).arrayBuffer())),img);
    assert.equal((await worker.fetch(new Request(url+'/api/night/image-inventory',{headers:{Cookie:cookie}}),{...env,NIGHT_D1_IMAGES:undefined})).status,404);
    const save=await post('/api/night/save',JSON.stringify({id:null,value:{title:'test',body:'text',image:info.url}}),cookie);
    assert.equal(save.status,200);
    const draft=await save.json();
    assert.equal((await post('/api/night/publish',JSON.stringify({id:draft.id,revision:draft.revision}),cookie)).status,200);
    const page=await worker.fetch(new Request(url+'/'),env);
    assert.ok((await page.text()).includes(`src="${info.url}"`));
    const image=await worker.fetch(new Request(url+info.url),{...env,NIGHT_EXPERIMENTAL:undefined});
    assert.equal(image.status,200);
    assert.equal(image.headers.get('content-type'),'image/jpeg');
    assert.deepEqual(new Uint8Array(await image.arrayBuffer()),img);
    assert.equal((await worker.fetch(new Request(url+info.url.replace('.jpg','.webp')),env)).status,404);
    assert.equal((await worker.fetch(new Request(url+info.url,{method:'POST'}),env)).status,405);
    raw.prepare('UPDATE night_images SET sha256 = ? WHERE id = ?').run('0'.repeat(64), entry.id);
    assert.equal((await request('/api/night/image-backup?url='+encodeURIComponent(info.url),{headers:{Cookie:cookie}})).status,409);
  } finally {raw.close();}
});


test('teacher photos accept D1 image URLs but not arbitrary or malformed paths', async () => {
  const {validateNewTeacher}=await import('../worker/static-teachers.mjs');
  const value={type:'new-v1',department:'science',name:'Teacher',post:'Lecturer',phone:'',photo:'/media/night/00000000-0000-4000-8000-000000000000.webp'};
  assert.equal(validateNewTeacher(value).photo,value.photo);
  for (const photo of ['//evil.test/media/night/00000000-0000-4000-8000-000000000000.webp','/media/night/../../x.png',value.photo+'?x=1']) assert.throws(()=>validateNewTeacher({...value,photo}),/invalid_document/);
});


test('image inventory is bounded and cursor pagination does not omit or duplicate images', {skip:!DatabaseSync}, async()=>{
  const a=setup(), mod=await modulePromise;
  try {
    const b=fs.readFileSync(path.join(__dirname,'../public/assets/teachers/principal.jpg'));
    const insert=a.db.prepare('INSERT INTO night_images VALUES (?, ?, ?, ?, ?)');
    for(let i=0;i<105;i++) insert.run('00000000-0000-4000-8000-'+String(i).padStart(12,'0'),'image/jpeg',b,'a'.repeat(64),'2026-01-01T00:00:00.000Z');
    const first=await mod.listNightImages(a); assert.equal(first.images.length,100); assert.ok(first.next);
    const second=await mod.listNightImages(a,first.next); assert.equal(second.images.length,5); assert.equal(second.next,null);
    assert.equal(new Set([...first.images,...second.images].map(x=>x.id)).size,105);
  } finally {a.db.close();}
});
