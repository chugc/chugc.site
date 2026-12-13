// Experimental D1 image storage primitives. Not connected to production yet.
// Objects are public by their opaque URL even before a document is published.
import {identify} from './github-images.mjs';
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAX_COUNT = 500, MAX_TOTAL = 100 * 1024 * 1024;
const hex = bytes => [...bytes].map(x => x.toString(16).padStart(2, '0')).join('');
const bytesOf = value => value instanceof Uint8Array ? value : value instanceof ArrayBuffer ? new Uint8Array(value) : Array.isArray(value) ? Uint8Array.from(value) : null;
export const isNightImageUrl = url => typeof url === 'string' && /^\/media\/night\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:png|jpg|webp)$/.test(url);
async function checksum(bytes) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))); }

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
  if (typeof createdAt !== 'string' || createdAt.length > 40 || !Number.isFinite(Date.parse(createdAt))) throw new Error('invalid_image');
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
