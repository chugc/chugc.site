-- Experimental Night images. Uploads are public by URL; never put private files here.
-- This migration must be applied separately to the existing D1 before enabling use.
CREATE TABLE night_images (
  id TEXT PRIMARY KEY CHECK (length(id) = 36),
  mime TEXT NOT NULL CHECK (mime IN ('image/png', 'image/jpeg', 'image/webp')),
  bytes BLOB NOT NULL CHECK (length(bytes) BETWEEN 24 AND 524288),
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
  created_at TEXT NOT NULL
);
