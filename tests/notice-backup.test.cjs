'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let DatabaseSync; try { ({DatabaseSync} = require('node:sqlite')); } catch (_) {}
const modules = Promise.all([import('../worker/content-store.mjs'), import('../worker/notice-backup.mjs')]);
function d1() {
  const db = new DatabaseSync(':memory:'); db.exec('PRAGMA foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(__dirname, '../worker/migrations/0001_content.sql'), 'utf8'));
  const prepare = sql => ({bind:(...args) => ({run:async () => ({meta:{changes:Number(db.prepare(sql).run(...args).changes)}}), first:async () => db.prepare(sql).get(...args) || null, all:async () => ({results:db.prepare(sql).all(...args)})}), all:async () => ({results:db.prepare(sql).all()})});
  return {db, prepare, async batch(stmts) { db.exec('BEGIN'); try { const results=[]; for (const s of stmts) results.push(await s.run()); db.exec('COMMIT'); return results; } catch(e) { db.exec('ROLLBACK'); throw e; } }};
}
function validate(input) {
  if (!input || typeof input.title !== 'string' || !input.title || typeof input.body !== 'string' || !input.body || typeof input.image !== 'string') throw Error('invalid_document');
  return {title:input.title, body:input.body, image:input.image};
}
test('notice backups preserve drafts, published data and history without leaking auth, and restore atomically', {skip: !DatabaseSync}, async () => {
  const [store, backup] = await modules, a=d1(), b=d1();
  const id='notice/00000000-0000-4000-8000-000000000001';
  try {
    await store.createDraft(a,id,'notice',{title:'আগে',body:'তথ্য',image:''});
    await store.publish(a,id,'notice',0);
    await store.saveDraft(a,id,'notice',{title:'নতুন',body:'তথ্য',image:''},1);
    await store.publish(a,id,'notice',2);
    await store.saveDraft(a,id,'notice',{title:'খসড়া',body:'গোপন',image:''},3);
    const data = await backup.exportNoticeBackup(a);
    assert.equal(data.documents[0].draft.title,'খসড়া');
    assert.equal(data.documents[0].published.title,'নতুন');
    assert.equal(data.history[0].value.title,'আগে');
    assert.doesNotMatch(JSON.stringify(data), /token_hash|password|admin_sessions/i);
    assert.deepEqual(await backup.restoreNoticeBackup(b,data,validate), {documents:1,revisions:1});
    assert.deepEqual(await backup.exportNoticeBackup(b), data);
    await assert.rejects(backup.restoreNoticeBackup(b,data,validate));
    assert.deepEqual(await backup.exportNoticeBackup(b), data, 'failed overwrite leaves data unchanged');
    const bad = structuredClone(data); bad.history[0].id = 'notice/00000000-0000-4000-8000-000000000099';
    const empty = d1();
    try { await assert.rejects(backup.restoreNoticeBackup(empty,bad,validate), /invalid_backup/); assert.equal(empty.db.prepare('SELECT count(*) AS n FROM content_documents').get().n, 0); }
    finally { empty.db.close(); }
  } finally { a.db.close(); b.db.close(); }
});
