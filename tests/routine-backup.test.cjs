'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {webcrypto} = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
let DatabaseSync; try { ({DatabaseSync} = require('node:sqlite')); } catch (_) {}
function d1() {
  const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys=ON');
  db.exec(fs.readFileSync(path.join(__dirname,'../worker/migrations/0001_content.sql'),'utf8'));
  const prepare = sql => ({bind:(...args) => ({run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}}),first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)})}),all:async()=>({results:db.prepare(sql).all()})});
  return {db, prepare, async batch(stmts) { db.exec('BEGIN'); try { const results=[]; for (const s of stmts) results.push(await s.run()); db.exec('COMMIT'); return results; } catch(e) { db.exec('ROLLBACK'); throw e; } }};
}
test('backup round trips routine drafts, publication and history alongside notices', {skip:!DatabaseSync}, async () => {
  const store = await import('../worker/content-store.mjs');
  const backup = await import('../worker/notice-backup.mjs');
  const {routineBaseline, validateRoutine} = await import('../worker/routine-editor.mjs');
  const raw = fs.readFileSync(path.join(__dirname,'../public/assets/data/class-routine.json'),'utf8');
  const baseline = await routineBaseline({ASSETS:{fetch:async()=>new Response(raw)}},'https://example.test/');
  const validate = v => validateRoutine(v,baseline);
  const notice = v => v;
  const a=d1(), b=d1(), bad=d1(), legacy=d1();
  try {
    const routine = {baseline:baseline.hash, values:baseline.cells.map(c => c.subject)};
    await store.createDraft(a,'routine/weekly','routine',routine);
    await store.publish(a,'routine/weekly','routine',0);
    routine.values[0] = 'নতুন বিষয়';
    routine.times = baseline.times.slice(); routine.times[0] = '৯.২০–১০.১০';
    await store.saveDraft(a,'routine/weekly','routine',routine,1);
    await store.publish(a,'routine/weekly','routine',2);
    routine.values[1] = 'খসড়া'; routine.times[0] = '৯.৩০–১০.২০';
    await store.saveDraft(a,'routine/weekly','routine',routine,3);
    const id='notice/00000000-0000-4000-8000-000000000001';
    await store.createDraft(a,id,'notice',{title:'নোটিশ',body:'তথ্য',image:'',link:''});
    const data = await backup.exportNoticeBackup(a);
    assert.equal(data.version,6);
    assert.equal(data.documents.length,2);
    assert.equal(data.history.length,1);
    const saved = data.documents.find(x=>x.id==='routine/weekly');
    assert.equal(saved.published.times[0], '৯.২০–১০.১০');
    assert.equal(saved.draft.times[0], '৯.৩০–১০.২০');
    assert.equal(data.history[0].value.times, undefined); // pre-time legacy history remains restorable
    assert.equal((await backup.restoreNoticeBackup(b,data,notice,validate)).documents,2);
    assert.deepEqual(await backup.exportNoticeBackup(b),data);
    await assert.rejects(backup.restoreNoticeBackup(b,data,notice,validate));
    const invalid = structuredClone(data); invalid.documents.find(x=>x.id==='routine/weekly').draft.baseline='old';
    await assert.rejects(backup.restoreNoticeBackup(bad,invalid,notice,validate), /invalid_backup/);
    assert.equal(bad.db.prepare('SELECT count(*) AS n FROM content_documents').get().n,0);
    const old = {format:'chugc-night-notices',version:1,documents:data.documents.filter(d=>d.id===id),history:[]};
    assert.equal((await backup.restoreNoticeBackup(legacy,old,notice,validate)).documents,1);
  } finally { for(const x of [a,b,bad,legacy]) x.db.close(); }
});
