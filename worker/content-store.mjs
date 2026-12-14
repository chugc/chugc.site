// Internal D1 editorial primitives. These functions do not authenticate callers;
// never expose them as endpoints without administrator authentication and CSRF
// protection. All public text and URLs still need type-specific validation and
// escaping in the renderer.
const KINDS = new Set(['notice', 'teacher', 'routine', 'page', 'site']);
const ID = /^[a-z0-9][a-z0-9:_/-]{0,159}$/;
function validate(id, kind, value) {
  if (typeof id !== 'string' || !ID.test(id) || id.includes('..') || !KINDS.has(kind)) throw new Error('invalid_document');
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid_document');
  let json;
  try { json = JSON.stringify(value); } catch { throw new Error('invalid_document'); }
  if (!json || new TextEncoder().encode(json).length > 131072) throw new Error('invalid_document');
  return json;
}
function expectedRevision(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('invalid_revision');
  return n;
}
function changes(result) { return result && result.meta && result.meta.changes || 0; }

export async function createDraft(db, id, kind, value, now = new Date().toISOString()) {
  const json = validate(id, kind, value);
  // Keep lists, renderers and backups bounded even under concurrent creation.
  const sql = ['teacher','notice'].includes(kind)
    ? `INSERT INTO content_documents (id, kind, draft_json, updated_at) SELECT ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM content_documents WHERE kind = '${kind}') < 100 ON CONFLICT(id) DO NOTHING`
    : 'INSERT INTO content_documents (id, kind, draft_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING';
  const result = await db.prepare(sql).bind(id, kind, json, now).run();
  if (changes(result) !== 1) throw new Error('conflict');
  return {id, revision: 0};
}
export async function saveDraft(db, id, kind, value, revision, now = new Date().toISOString()) {
  const json = validate(id, kind, value);
  expectedRevision(revision);
  const result = await db.prepare('UPDATE content_documents SET draft_json = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND kind = ? AND revision = ?').bind(json, now, id, kind, revision).run();
  if (changes(result) !== 1) throw new Error('conflict');
  return {id, revision: revision + 1};
}
export async function publish(db, id, kind, revision, now = new Date().toISOString()) {
  if (typeof id !== 'string' || !ID.test(id) || id.includes('..') || !KINDS.has(kind)) throw new Error('invalid_document');
  expectedRevision(revision);
  // D1 batch executes these together in a transaction. Snapshot only the prior
  // published value, never an unapproved draft. WHERE guards both against races.
  const results = await db.batch([
    db.prepare('INSERT INTO content_revisions (document_id, revision, content_json, recorded_at) SELECT id, revision, published_json, ? FROM content_documents WHERE id = ? AND kind = ? AND revision = ? AND published_json IS NOT NULL').bind(now, id, kind, revision),
    db.prepare('UPDATE content_documents SET published_json = draft_json, revision = revision + 1, updated_at = ?, published_at = ? WHERE id = ? AND kind = ? AND revision = ?').bind(now, now, id, kind, revision),
  ]);
  if (changes(results[1]) !== 1) throw new Error('conflict');
  return {id, revision: revision + 1};
}
export async function unpublish(db, id, kind, revision, now = new Date().toISOString()) {
  if (typeof id !== 'string' || !ID.test(id) || id.includes('..') || !KINDS.has(kind)) throw new Error('invalid_document');
  expectedRevision(revision);
  const results = await db.batch([
    db.prepare('INSERT INTO content_revisions (document_id, revision, content_json, recorded_at) SELECT id, revision, published_json, ? FROM content_documents WHERE id = ? AND kind = ? AND revision = ? AND published_json IS NOT NULL').bind(now, id, kind, revision),
    db.prepare('UPDATE content_documents SET published_json = NULL, published_at = NULL, revision = revision + 1, updated_at = ? WHERE id = ? AND kind = ? AND revision = ? AND published_json IS NOT NULL').bind(now, id, kind, revision),
  ]);
  if (changes(results[1]) !== 1) throw new Error('conflict');
  return {id, revision: revision + 1};
}
// Permanent deletion is limited to an unpublished draft with the expected
// revision. The foreign-key cascade intentionally removes its history as well.
export async function deleteUnpublished(db, id, kind, revision) {
  if (typeof id !== 'string' || !ID.test(id) || id.includes('..') || !['notice','teacher'].includes(kind)) throw new Error('invalid_document');
  expectedRevision(revision);
  // D1's meta.changes may include cascading history rows, so use the returned
  // parent row instead of treating a multi-row cascade as a failed delete.
  const row = await db.prepare('DELETE FROM content_documents WHERE id = ? AND kind = ? AND revision = ? AND published_json IS NULL RETURNING id').bind(id,kind,revision).first();
  if (!row || row.id !== id) throw new Error('conflict');
  return {id,deleted:true};
}
export async function readPublished(db, id) {
  if (typeof id !== 'string' || !ID.test(id) || id.includes('..')) throw new Error('invalid_document');
  const row = await db.prepare('SELECT kind, published_json, revision, published_at FROM content_documents WHERE id = ? AND published_json IS NOT NULL').bind(id).first();
  if (!row) return null;
  return {id, kind: row.kind, value: JSON.parse(row.published_json), revision: row.revision, publishedAt: row.published_at};
}
