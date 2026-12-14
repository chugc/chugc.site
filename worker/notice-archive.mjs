// Experimental, read-only archive preparation. This NEVER deletes or writes to
// GitHub. The caller must encrypt the result before sending it to a public repo,
// include all verified image bytes, and independently confirm the remote backup.
// A later cleanup must re-check the document revision and every shared reference.
import {noticeHasExpired} from './notice-expiry.mjs';
import {isNightImageUrl, verifiedNightImage} from './night-images.mjs';
const NOTICE_ID=/^notice\/[0-9a-f-]{36}$/;
const MAX_HISTORY=1000, MAX_BYTES=700000, MAX_IMAGES=20;
const encode=new TextEncoder();

export async function prepareExpiredNoticeArchive(db, id, revision, now=Date.now()) {
  if(typeof id!=='string' || !NOTICE_ID.test(id) || !Number.isSafeInteger(revision) || revision<0) throw new Error('invalid_document');
  const row=await db.prepare("SELECT id, kind, draft_json, published_json, revision, updated_at, published_at FROM content_documents WHERE id = ? AND kind = 'notice'").bind(id).first();
  if(!row || row.revision!==revision) throw new Error('conflict');
  // Don't discard a saved draft that differs from the published notice, or
  // archive items that never had a published value and explicit end date.
  if(!row.published_json || row.draft_json!==row.published_json) throw new Error('archive_not_ready');
  let draft;
  try { draft=JSON.parse(row.draft_json); } catch { throw new Error('archive_invalid'); }
  if(!draft || typeof draft!=='object' || !draft.expiresOn) throw new Error('archive_not_ready');
  try {if(!noticeHasExpired(draft.expiresOn,now)) throw new Error('archive_not_ready');}
  catch(e) {if(e.message==='archive_not_ready')throw e; throw new Error('archive_invalid');}
  const stats=await db.prepare('SELECT count(*) AS n, coalesce(sum(length(CAST(content_json AS BLOB))),0) AS bytes FROM content_revisions WHERE document_id = ?').bind(id).first();
  if(!stats || stats.n>MAX_HISTORY || stats.bytes>MAX_BYTES || encode.encode(row.draft_json).length*2+stats.bytes>MAX_BYTES) throw new Error('archive_too_large');
  const history=(await db.prepare(`SELECT revision, content_json, recorded_at FROM content_revisions WHERE document_id = ?
    AND (SELECT coalesce(sum(length(CAST(content_json AS BLOB))),0) FROM content_revisions WHERE document_id = ?) <= ?
    ORDER BY revision LIMIT 1001`).bind(id,id,MAX_BYTES).all()).results;
  if(history.length!==stats.n || history.length>MAX_HISTORY) throw new Error('conflict');
  const urls=new Set();
  for(const text of [row.draft_json,...history.map(h=>h.content_json)]) {
    let value;try {value=JSON.parse(text);} catch {throw new Error('archive_invalid');}
    if(!value || typeof value!=='object' || typeof value.image!=='string') throw new Error('archive_invalid');
    if(value.image) {
      // Old GitHub-hosted images must be migrated/verified separately before
      // this item is safe to archive; retaining only a remote link is not backup.
      if(!isNightImageUrl(value.image)) throw new Error('archive_unsupported_image');
      urls.add(value.image);
    }
  }
  if(urls.size>MAX_IMAGES) throw new Error('archive_too_large');
  const images=[];
  for(const url of urls){
    const image=await verifiedNightImage(db,url);
    if(!image)throw new Error('archive_image_missing');
    images.push({url,sha256:image.sha256,mime:image.mime,bytes:image.bytes.length,createdAt:image.createdAt});
  }
  const current=await db.prepare("SELECT revision, draft_json, published_json FROM content_documents WHERE id = ? AND kind = 'notice'").bind(id).first();
  if(!current || current.revision!==revision || current.draft_json!==row.draft_json || current.published_json!==row.published_json) throw new Error('conflict');
  const archive={format:'chugc-night-notice-archive',version:1,document:{...row},history,images};
  if(encode.encode(JSON.stringify(archive)).length>900000) throw new Error('archive_too_large');
  return archive;
}
