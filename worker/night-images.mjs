// Experimental D1 image storage primitives. Not connected to production yet.
// Objects are public by their opaque URL even before a document is published.
import {identify} from './github-images.mjs';
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAX_COUNT = 500, MAX_TOTAL = 100 * 1024 * 1024;
const hex = bytes => [...bytes].map(x => x.toString(16).padStart(2, '0')).join('');
const bytesOf = value => value instanceof Uint8Array ? value : value instanceof ArrayBuffer ? new Uint8Array(value) : Array.isArray(value) ? Uint8Array.from(value) : null;
export const isNightImageUrl = url => typeof url === 'string' && /^\/media\/night\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:png|jpg|webp)$/.test(url);
async function checksum(bytes) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))); }
function validCreatedAt(value) { return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value; }

// id and expected hash are provided only when importing a previously exported
// image. We never overwrite: old document revisions rely on immutable URLs.
export async function putNightImage(db, value, options = {}) {
  const bytes = bytesOf(value);
  const {mime, ext} = identify(bytes);
  const id = options.id === undefined ? crypto.randomUUID() : options.id;
  if (!ID.test(id)) throw new Error('invalid_image');
  const hash = await checksum(bytes);
  if (options.sha256 !== undefined && options.sha256 !== hash) throw new Error('invalid_image');
  const createdAt = options.createdAt === undefined ? new Date().toISOString() : options.createdAt;
  if (!validCreatedAt(createdAt)) throw new Error('invalid_image');
  // A single guarded statement atomically enforces both limits under concurrency.
  const row = await db.prepare(`INSERT INTO night_images (id, mime, bytes, sha256, created_at)
    SELECT ?, ?, ?, ?, ? WHERE (SELECT count(*) FROM night_images) < ?
    AND (SELECT coalesce(sum(length(bytes)),0) FROM night_images) + ? <= ? RETURNING id`)
    .bind(id, mime, Array.from(bytes), hash, createdAt, MAX_COUNT, bytes.length, MAX_TOTAL).first();
  if (!row) throw new Error('image_storage_full');
  return {url:`/media/night/${id}.${ext}`, mime, bytes:bytes.length, sha256:hash, createdAt};
}
export async function getNightImage(db, url) {
  if (!isNightImageUrl(url)) return null;
  const name = url.slice('/media/night/'.length), id = name.slice(0,36), ext = name.slice(37);
  const row = await db.prepare('SELECT mime, bytes, sha256, created_at FROM night_images WHERE id = ?').bind(id).first();
  if (!row) return null;
  const bytes = bytesOf(row.bytes);
  const expected = {'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[row.mime];
  if (!bytes || ext !== expected) return null;
  return {id, mime:row.mime, bytes, sha256:row.sha256, createdAt:row.created_at};
}
// Bounded cursor for private backup tooling; does not expose image data.
export async function listNightImages(db, after = '') {
  if (typeof after !== 'string' || (after && !ID.test(after))) throw new Error('invalid_request');
  const rows = (await db.prepare('SELECT id, mime, length(bytes) AS size, sha256, created_at FROM night_images WHERE id > ? ORDER BY id LIMIT 101').bind(after).all()).results;
  const more = rows.length > 100, images = rows.slice(0,100);
  return {images, next:more ? images[images.length - 1].id : null};
}

// An exported image is verified against its recorded hash and media type so a
// broken blob is not presented as a usable backup.
export async function verifiedNightImage(db, url) {
  const image = await getNightImage(db, url);
  if (!image) return null;
  let type;
  try { type = identify(image.bytes); } catch { throw new Error('image_corrupt'); }
  if (type.mime !== image.mime || !/^[0-9a-f]{64}$/.test(image.sha256 || '') || await checksum(image.bytes) !== image.sha256) throw new Error('image_corrupt');
  return image;
}

// An interrupted restore may safely be retried. Only identical bytes under the
// same immutable ID are accepted; conflicting records are never overwritten.
export async function restoreNightImage(db, value, options) {
  const bytes=bytesOf(value);
  const {mime, ext}=identify(bytes);
  if (!options || !ID.test(options.id || '') || !/^[a-f0-9]{64}$/.test(options.sha256 || '') || await checksum(bytes) !== options.sha256 ||
      !validCreatedAt(options.createdAt)) throw new Error('invalid_image');
  const url=`/media/night/${options.id}.${ext}`;
  async function existing() {
    // Check by id, not extension: another format with the same ID is a conflict.
    const row=await db.prepare('SELECT mime, bytes, sha256, created_at FROM night_images WHERE id = ?').bind(options.id).first();
    if (!row) return null;
    const prior=bytesOf(row.bytes);
    if (row.mime !== mime || row.sha256 !== options.sha256 || !prior || await checksum(prior) !== options.sha256) throw new Error('conflict');
    return {url,mime,bytes:bytes.length,sha256:options.sha256,createdAt:row.created_at,alreadyExists:true};
  }
  const old=await existing();
  if (old) return old;
  try { return {...await putNightImage(db,bytes,options),alreadyExists:false}; }
  catch (error) {
    // Another request may have inserted the same ID while we were checking.
    // Propagate failures unless the now-existing immutable record is identical.
    const concurrent=await existing();
    if (concurrent) return concurrent;
    throw error;
  }
}
