'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let DatabaseSync;
try { ({DatabaseSync} = require('node:sqlite')); } catch (_) {}
const store = import('../worker/content-store.mjs');
function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(__dirname, '../worker/migrations/0001_content.sql'), 'utf8'));
  const prepare = sql => ({bind: (...args) => ({
    run: async () => ({meta: {changes: Number(db.prepare(sql).run(...args).changes)}}),
    first: async () => db.prepare(sql).get(...args) || null,
  })});
  return {db, prepare, async batch(statements) {
    db.exec('BEGIN');
    try { const results = []; for (const stmt of statements) results.push(await stmt.run()); db.exec('COMMIT'); return results; }
    catch (e) { db.exec('ROLLBACK'); throw e; }
  }};
}
test('draft changes are private, publishing records old content and rejects stale writes', {skip: !DatabaseSync}, async () => {
  const db = d1(), s = await store;
  try {
    await s.createDraft(db, 'notice/one', 'notice', {title:'প্রথম'});
    assert.equal(await s.readPublished(db, 'notice/one'), null);
    await s.publish(db, 'notice/one', 'notice', 0);
    assert.equal((await s.readPublished(db, 'notice/one')).value.title, 'প্রথম');
    await s.saveDraft(db, 'notice/one', 'notice', {title:'দ্বিতীয়'}, 1);
    assert.equal((await s.readPublished(db, 'notice/one')).value.title, 'প্রথম');
    await assert.rejects(s.saveDraft(db, 'notice/one', 'notice', {title:'পুরোনো'}, 1), /conflict/);
    await assert.rejects(s.publish(db, 'notice/one', 'notice', 1), /conflict/);
    await s.publish(db, 'notice/one', 'notice', 2);
    assert.equal((await s.readPublished(db, 'notice/one')).value.title, 'দ্বিতীয়');
    const old = db.db.prepare('SELECT revision, content_json FROM content_revisions').all();
    assert.equal(old.length, 1);
    assert.equal(JSON.parse(old[0].content_json).title, 'প্রথম');
    await assert.rejects(s.createDraft(db, 'notice/one', 'notice', {}), /conflict/);
    await assert.rejects(s.createDraft(db, '../unsafe', 'notice', {}), /invalid_document/);
    await assert.rejects(s.createDraft(db, 'a', 'notice', {large:'x'.repeat(131073)}), /invalid_document/);
  } finally { db.db.close(); }
});

test('teacher draft creation is capped atomically at 100 records', {skip: !DatabaseSync}, async () => {
  const {createDraft}=await import('../worker/content-store.mjs');
  const db=d1();
  try {
    for (let i=0;i<100;i++) await createDraft(db, 'teacher/test-'+i, 'teacher', {name:'test'});
    await assert.rejects(createDraft(db,'teacher/overflow','teacher',{name:'test'}),/conflict/);
    assert.equal(db.db.prepare("SELECT count(*) AS n FROM content_documents WHERE kind = 'teacher'").get().n,100);
    await createDraft(db,'notice/test','notice',{title:'still works'});
  } finally {db.db.close();}
});
