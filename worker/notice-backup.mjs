// Editorial backup. Callers must enforce authentication, origin and input bounds.
// Version 1 contains notices, v2 adds routine, v3 adds existing-notice edits, v4 adds teacher edits, v5 adds new teachers, v6 adds page edits.
const NOTICE_ID = /^notice\/[0-9a-f-]{36}$/;
const ROUTINE_ID = 'routine/weekly';
const STATIC_ID = /^site\/notice\/[a-z0-9-]{1,80}$/;
const TEACHER_ID = /^teacher\/[a-z0-9-]{1,80}$/;
const NEW_TEACHER_ID = /^teacher\/new-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const PAGE_ID = /^page\/(?:root|path\/(?:[a-z0-9-]+\/)*[a-z0-9-]+)$/;
const MAX_DOCUMENTS = 401, MAX_REVISIONS = 1000;
const stamp = value => typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value));
function kindFor(id) { return id === ROUTINE_ID ? 'routine' : typeof id === 'string' && NOTICE_ID.test(id) ? 'notice' : typeof id === 'string' && STATIC_ID.test(id) ? 'site' : typeof id === 'string' && TEACHER_ID.test(id) ? 'teacher' : typeof id === 'string' && PAGE_ID.test(id) ? 'page' : null; }

export async function exportNoticeBackup(db) {
  // Avoid loading an unbounded history into a Worker with a small memory budget.
  const size = await db.prepare('SELECT (SELECT coalesce(sum(length(CAST(draft_json AS BLOB)) + coalesce(length(CAST(published_json AS BLOB)),0)),0) FROM content_documents) + (SELECT coalesce(sum(length(CAST(content_json AS BLOB))),0) FROM content_revisions) AS bytes').bind().first();
  if (!size || size.bytes > 800000) throw new Error('backup_too_large');
  const documents = (await db.prepare('SELECT id, kind, draft_json, published_json, revision, updated_at, published_at FROM content_documents ORDER BY id LIMIT 402').all()).results;
  const history = (await db.prepare('SELECT document_id, revision, content_json, recorded_at FROM content_revisions ORDER BY document_id, revision LIMIT 1001').all()).results;
  if (documents.length > MAX_DOCUMENTS || history.length > MAX_REVISIONS) throw new Error('backup_too_large');
  if (documents.some(d => !kindFor(d.id) || kindFor(d.id) !== d.kind) || documents.filter(d => d.kind === 'notice').length > 100 || documents.filter(d => d.kind === 'site').length > 100 || documents.filter(d => d.kind === 'teacher').length > 100 || documents.filter(d => d.kind === 'page').length > 100) throw new Error('invalid_backup');
  const backup = {format:'chugc-night-content', version:6, documents:documents.map(d => ({
    id:d.id, draft:JSON.parse(d.draft_json), published:d.published_json === null ? null : JSON.parse(d.published_json),
    revision:d.revision, updatedAt:d.updated_at, publishedAt:d.published_at,
  })), history:history.map(r => ({id:r.document_id, revision:r.revision, value:JSON.parse(r.content_json), recordedAt:r.recorded_at}))};
  // The restore batch stores JSON as JSON strings, so escaping can make its
  // payload larger than the exported file. Never offer an export that our own
  // restore size guard will inevitably reject. This does not validate source
  // baselines or guarantee a successful production recovery.
  const restoreDocs = backup.documents.map(d => ({id:d.id, kind:kindFor(d.id), draft_json:JSON.stringify(d.draft), published_json:d.published === null ? null : JSON.stringify(d.published), revision:d.revision, updated_at:d.updatedAt, published_at:d.publishedAt}));
  const restoreRevisions = backup.history.map(r => ({id:r.id, revision:r.revision, content_json:JSON.stringify(r.value), recorded_at:r.recordedAt}));
  const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;
  if (bytes(backup) > 900000 || bytes({docs:restoreDocs, revisions:restoreRevisions}) > 900000) throw new Error('backup_too_large');
  return backup;
}

export async function restoreNoticeBackup(db, backup, validateNotice, validateRoutine, validateExisting, validateTeacher, validatePage, validatePageHistory) {
  const legacy = backup && backup.format === 'chugc-night-notices' && backup.version === 1;
  if (!backup || (!legacy && !(backup.format === 'chugc-night-content' && [2,3,4,5,6].includes(backup.version))) || !Array.isArray(backup.documents) || !Array.isArray(backup.history) ||
      backup.documents.length > MAX_DOCUMENTS || backup.history.length > MAX_REVISIONS) throw new Error('invalid_backup');
  const seen = new Map(), docs = [];
  for (const item of backup.documents) {
    const kind = item && kindFor(item.id);
    if (!kind || (legacy && kind !== 'notice') || (backup.version === 2 && kind === 'site') || (backup.version < 4 && kind === 'teacher') || (backup.version < 5 && NEW_TEACHER_ID.test(item.id)) || (backup.version < 6 && kind === 'page') || seen.has(item.id) || !Number.isSafeInteger(item.revision) || item.revision < 0 ||
        !stamp(item.updatedAt) || (item.published !== null && !stamp(item.publishedAt)) || (item.published === null && item.publishedAt !== null)) throw new Error('invalid_backup');
    let draft, published;
    try {
      const validate = kind === 'notice' ? validateNotice : kind === 'routine' ? validateRoutine : kind === 'site' ? validateExisting : kind === 'teacher' ? validateTeacher : validatePage;
      draft = validate(item.draft, item.id); published = item.published === null ? null : validate(item.published, item.id);
    } catch { throw new Error('invalid_backup'); }
    seen.set(item.id, {revision:item.revision, kind});
    docs.push({id:item.id, kind, draft_json:JSON.stringify(draft), published_json:published === null ? null : JSON.stringify(published), revision:item.revision, updated_at:item.updatedAt, published_at:item.publishedAt});
  }
  if (docs.filter(d => d.kind === 'notice').length > 100 || docs.filter(d => d.kind === 'site').length > 100 || docs.filter(d => d.kind === 'teacher').length > 100 || docs.filter(d => d.kind === 'page').length > 100) throw new Error('invalid_backup');
  const keys = new Set(), revisions = [];
  for (const item of backup.history) {
    const doc = item && seen.get(item.id);
    if (!doc || !Number.isSafeInteger(item.revision) || item.revision < 0 || item.revision >= doc.revision || !stamp(item.recordedAt)) throw new Error('invalid_backup');
    const key = item.id + ':' + item.revision;
    if (keys.has(key)) throw new Error('invalid_backup'); keys.add(key);
    let value; try { value = (doc.kind === 'notice' ? validateNotice : doc.kind === 'routine' ? validateRoutine : doc.kind === 'site' ? validateExisting : doc.kind === 'teacher' ? validateTeacher : validatePageHistory)(item.value, item.id); } catch { throw new Error('invalid_backup'); }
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
