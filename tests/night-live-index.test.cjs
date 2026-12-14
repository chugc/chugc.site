'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let DatabaseSync;try{({DatabaseSync}=require('node:sqlite'));}catch(_){}
test('live notice index avoids scanning unrelated documents and preserves published ordering', {skip:!DatabaseSync},()=>{
  const db=new DatabaseSync(':memory:');
  try{
    const dir=path.join(__dirname,'../worker/migrations');
    db.exec(fs.readFileSync(path.join(dir,'0001_content.sql'),'utf8'));
    const insert=db.prepare('INSERT INTO content_documents (id,kind,draft_json,published_json,revision,updated_at,published_at) VALUES (?,?,?,?,0,?,?)');
    for(let i=0;i<100;i++) insert.run('page/'+i,'page','{}','{}','2026-01-01','2026-01-01');
    insert.run('notice/first','notice','{}','{"title":"first"}','2026-01-01','2026-01-01');
    insert.run('notice/last','notice','{}','{"title":"last"}','2026-01-02','2026-01-02');
    insert.run('notice/draft','notice','{}',null,'2026-01-03',null);
    const sql="SELECT published_json FROM content_documents WHERE kind = 'notice' AND published_json IS NOT NULL ORDER BY published_at DESC, id DESC LIMIT 100";
    const before=db.prepare(sql).all();
    db.exec(fs.readFileSync(path.join(dir,'0004_live_notices_index.sql'),'utf8'));
    const plan=db.prepare('EXPLAIN QUERY PLAN '+sql).all().map(row=>row.detail).join(' ');
    assert.match(plan,/USING INDEX content_published_notices_order/);
    assert.doesNotMatch(plan,/USE TEMP B-TREE/);
    assert.deepEqual(db.prepare(sql).all(),before);
    assert.deepEqual(before.map(row=>JSON.parse(row.published_json).title),['last','first']);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM content_documents').get().n,103);
  } finally {db.close();}
});
