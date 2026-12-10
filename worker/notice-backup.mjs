// Notice-only backup. These functions have no authentication: callers must
// enforce authorization, same-origin checks on restore, and bounded input.
const ID = /^notice\/[0-9a-f-]{36}$/;
const MAX_DOCUMENTS = 100, MAX_REVISIONS = 1000;
const stamp = value => typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value));

export async function exportNoticeBackup(db) {
  const documents = (await db.prepare("SELECT id, draft_json, published_json, revision, updated_at, published_at FROM content_documents WHERE kind = 'notice' ORDER BY id LIMIT 101").all()).results;
  const history = (await db.prepare("SELECT r.document_id, r.revision, r.content_json, r.recorded_at FROM content_revisions r JOIN content_documents d ON d.id = r.document_id WHERE d.kind = 'notice' ORDER BY r.document_id, r.revision LIMIT 1001").all()).results;
  if (documents.length > MAX_DOCUMENTS || history.length > MAX_REVISIONS) throw new Error('backup_too_large');
  return {format:'chugc-night-notices', version:1, documents:documents.map(d => ({
    id:d.id, draft:JSON.parse(d.draft_json), published:d.published_json === null ? null : JSON.parse(d.published_json),
    revision:d.revision, updatedAt:d.updated_at, publishedAt:d.published_at,
  })), history:history.map(r => ({id:r.document_id, revision:r.revision, value:JSON.parse(r.content_json), recordedAt:r.recorded_at}))};
}

export async function restoreNoticeBackup(db, backup, validateNotice) {
  if (!backup || backup.format !== 'chugc-night-notices' || backup.version !== 1 || !Array.isArray(backup.documents) || !Array.isArray(backup.history) ||
      backup.documents.length > MAX_DOCUMENTS || backup.history.length > MAX_REVISIONS) throw new Error('invalid_backup');
  const seen = new Map(), docs = [];
  for (const item of backup.documents) {
    if (!item || typeof item.id !== 'string' || !ID.test(item.id) || seen.has(item.id) || !Number.isSafeInteger(item.revision) || item.revision < 0 ||
        !stamp(item.updatedAt) || (item.published !== null && !stamp(item.publishedAt)) || (item.published === null && item.publishedAt !== null)) throw new Error('invalid_backup');
    let draft, published;
    try { draft = validateNotice(item.draft); published = item.published === null ? null : validateNotice(item.published); } catch { throw new Error('invalid_backup'); }
    seen.set(item.id, item.revision);
    docs.push({id:item.id, draft_json:JSON.stringify(draft), published_json:published === null ? null : JSON.stringify(published), revision:item.revision, updated_at:item.updatedAt, published_at:item.publishedAt});
  }
  const keys = new Set(), revisions = [];
  for (const item of backup.history) {
    if (!item || !seen.has(item.id) || !Number.isSafeInteger(item.revision) || item.revision < 0 || item.revision >= seen.get(item.id) || !stamp(item.recordedAt)) throw new Error('invalid_backup');
    const key = item.id + ':' + item.revision;
    if (keys.has(key)) throw new Error('invalid_backup'); keys.add(key);
    let value; try { value = validateNotice(item.value); } catch { throw new Error('invalid_backup'); }
    revisions.push({id:item.id, revision:item.revision, content_json:JSON.stringify(value), recorded_at:item.recordedAt});
  }
  if (new TextEncoder().encode(JSON.stringify({docs,revisions})).length > 900000) throw new Error('backup_too_large');
  // D1 batch executes atomically. The first statement deliberately fails if any
  // editorial data already exists, so import cannot overwrite or silently merge.
  await db.batch([
    db.prepare("SELECT CASE WHEN EXISTS(SELECT 1 FROM content_documents) THEN json('restore_requires_empty_database') ELSE json('{}') END").bind(),
    db.prepare("INSERT INTO content_documents (id,kind,draft_json,published_json,revision,updated_at,published_at) SELECT json_extract(value,'$.id'),'notice',json_extract(value,'$.draft_json'),json_extract(value,'$.published_json'),json_extract(value,'$.revision'),json_extract(value,'$.updated_at'),json_extract(value,'$.published_at') FROM json_each(?)").bind(JSON.stringify(docs)),
    db.prepare("INSERT INTO content_revisions (document_id,revision,content_json,recorded_at) SELECT json_extract(value,'$.id'),json_extract(value,'$.revision'),json_extract(value,'$.content_json'),json_extract(value,'$.recorded_at') FROM json_each(?)").bind(JSON.stringify(revisions)),
  ]);
  return {documents:docs.length, revisions:revisions.length};
}
