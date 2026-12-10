// Editorial backup. Callers must enforce authentication, origin and input bounds.
// Version 1 contains notices, v2 adds routine, v3 adds existing-notice edits.
const NOTICE_ID = /^notice\/[0-9a-f-]{36}$/;
const ROUTINE_ID = 'routine/weekly';
const STATIC_ID = /^site\/notice\/[a-z0-9-]{1,80}$/;
const MAX_DOCUMENTS = 201, MAX_REVISIONS = 1000;
const stamp = value => typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value));
function kindFor(id) { return id === ROUTINE_ID ? 'routine' : typeof id === 'string' && NOTICE_ID.test(id) ? 'notice' : typeof id === 'string' && STATIC_ID.test(id) ? 'site' : null; }

export async function exportNoticeBackup(db) {
  const documents = (await db.prepare('SELECT id, kind, draft_json, published_json, revision, updated_at, published_at FROM content_documents ORDER BY id LIMIT 202').all()).results;
  const history = (await db.prepare('SELECT document_id, revision, content_json, recorded_at FROM content_revisions ORDER BY document_id, revision LIMIT 1001').all()).results;
  if (documents.length > MAX_DOCUMENTS || history.length > MAX_REVISIONS) throw new Error('backup_too_large');
  if (documents.some(d => !kindFor(d.id) || kindFor(d.id) !== d.kind) || documents.filter(d => d.kind === 'notice').length > 100 || documents.filter(d => d.kind === 'site').length > 100) throw new Error('invalid_backup');
  return {format:'chugc-night-content', version:3, documents:documents.map(d => ({
    id:d.id, draft:JSON.parse(d.draft_json), published:d.published_json === null ? null : JSON.parse(d.published_json),
    revision:d.revision, updatedAt:d.updated_at, publishedAt:d.published_at,
  })), history:history.map(r => ({id:r.document_id, revision:r.revision, value:JSON.parse(r.content_json), recordedAt:r.recorded_at}))};
}

export async function restoreNoticeBackup(db, backup, validateNotice, validateRoutine, validateExisting) {
  const legacy = backup && backup.format === 'chugc-night-notices' && backup.version === 1;
  if (!backup || (!legacy && !(backup.format === 'chugc-night-content' && [2,3].includes(backup.version))) || !Array.isArray(backup.documents) || !Array.isArray(backup.history) ||
      backup.documents.length > MAX_DOCUMENTS || backup.history.length > MAX_REVISIONS) throw new Error('invalid_backup');
  const seen = new Map(), docs = [];
  for (const item of backup.documents) {
    const kind = item && kindFor(item.id);
    if (!kind || (legacy && kind !== 'notice') || (backup.version === 2 && kind === 'site') || seen.has(item.id) || !Number.isSafeInteger(item.revision) || item.revision < 0 ||
        !stamp(item.updatedAt) || (item.published !== null && !stamp(item.publishedAt)) || (item.published === null && item.publishedAt !== null)) throw new Error('invalid_backup');
    let draft, published;
    try {
      const validate = kind === 'notice' ? validateNotice : kind === 'routine' ? validateRoutine : validateExisting;
      draft = validate(item.draft, item.id); published = item.published === null ? null : validate(item.published, item.id);
    } catch { throw new Error('invalid_backup'); }
    seen.set(item.id, {revision:item.revision, kind});
    docs.push({id:item.id, kind, draft_json:JSON.stringify(draft), published_json:published === null ? null : JSON.stringify(published), revision:item.revision, updated_at:item.updatedAt, published_at:item.publishedAt});
  }
  if (docs.filter(d => d.kind === 'notice').length > 100 || docs.filter(d => d.kind === 'site').length > 100) throw new Error('invalid_backup');
  const keys = new Set(), revisions = [];
  for (const item of backup.history) {
    const doc = item && seen.get(item.id);
    if (!doc || !Number.isSafeInteger(item.revision) || item.revision < 0 || item.revision >= doc.revision || !stamp(item.recordedAt)) throw new Error('invalid_backup');
    const key = item.id + ':' + item.revision;
    if (keys.has(key)) throw new Error('invalid_backup'); keys.add(key);
    let value; try { value = (doc.kind === 'notice' ? validateNotice : doc.kind === 'routine' ? validateRoutine : validateExisting)(item.value, item.id); } catch { throw new Error('invalid_backup'); }
    revisions.push({id:item.id, revision:item.revision, content_json:JSON.stringify(value), recorded_at:item.recordedAt});
  }
  if (new TextEncoder().encode(JSON.stringify({docs,revisions})).length > 900000) throw new Error('backup_too_large');
  // D1 batches are atomic. This guard fails rather than merging or overwriting.
  await db.batch([
    db.prepare("SELECT CASE WHEN EXISTS(SELECT 1 FROM content_documents) THEN json('restore_requires_empty_database') ELSE json('{}') END").bind(),
    db.prepare("INSERT INTO content_documents (id,kind,draft_json,published_json,revision,updated_at,published_at) SELECT json_extract(value,'$.id'),json_extract(value,'$.kind'),json_extract(value,'$.draft_json'),json_extract(value,'$.published_json'),json_extract(value,'$.revision'),json_extract(value,'$.updated_at'),json_extract(value,'$.published_at') FROM json_each(?)").bind(JSON.stringify(docs)),
    db.prepare("INSERT INTO content_revisions (document_id,revision,content_json,recorded_at) SELECT json_extract(value,'$.id'),json_extract(value,'$.revision'),json_extract(value,'$.content_json'),json_extract(value,'$.recorded_at') FROM json_each(?)").bind(JSON.stringify(revisions)),
  ]);
  return {documents:docs.length, revisions:revisions.length};
}
