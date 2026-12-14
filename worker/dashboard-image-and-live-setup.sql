-- One-time setup ONLY for the existing Night database where migrations 0001
-- and 0002 exist and neither 0003 nor 0004 has been applied. Inspect first:
-- SELECT name FROM d1_migrations ORDER BY id;
-- SELECT name FROM sqlite_master WHERE name IN ('night_images','content_published_notices_order');
-- Do not run if either new object or either migration is already present.
-- Stop on an error and inspect before retrying. No existing records are deleted.

-- Experimental Night images. Uploads are public by URL; never put private files here.
-- This migration must be applied separately to the existing D1 before enabling use.
CREATE TABLE night_images (
  id TEXT PRIMARY KEY CHECK (length(id) = 36),
  mime TEXT NOT NULL CHECK (mime IN ('image/png', 'image/jpeg', 'image/webp')),
  bytes BLOB NOT NULL CHECK (length(bytes) BETWEEN 24 AND 524288),
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
  created_at TEXT NOT NULL
);

-- Keep the frequent public live-update query from scanning unrelated page,
-- teacher and routine documents. This does not change or delete any content.
CREATE INDEX content_published_notices_order
  ON content_documents(kind, published_at DESC, id DESC)
  WHERE published_json IS NOT NULL;

INSERT INTO d1_migrations (name) VALUES ('0003_images.sql'), ('0004_live_notices_index.sql');
