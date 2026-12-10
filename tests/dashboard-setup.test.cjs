'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let DatabaseSync; try { ({DatabaseSync}=require('node:sqlite')); } catch (_) {}
const read = name => fs.readFileSync(path.join(__dirname,'../worker',name),'utf8');
test('dashboard bootstrap uses the checked-in migrations and leaves Wrangler migration records', {skip:!DatabaseSync}, () => {
  const sql=read('dashboard-initial-setup.sql');
  for (const name of ['0001_content.sql','0002_admin.sql']) assert.ok(sql.includes(read('migrations/'+name)),name);
  const db=new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys=ON'); db.exec(sql);
    const names=db.prepare('SELECT name FROM d1_migrations ORDER BY id').all().map(x=>x.name);
    assert.deepEqual(names,['0001_content.sql','0002_admin.sql']);
    const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x=>x.name);
    for (const name of ['content_documents','content_revisions','admin_sessions','admin_login_limits']) assert.ok(tables.includes(name),name);
    assert.throws(()=>db.exec(sql), /already exists/);
  } finally { db.close(); }
});
