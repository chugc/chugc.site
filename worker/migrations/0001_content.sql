-- Foundation for a future D1-backed editor. Not bound to the live Worker yet.
-- Records are public editorial content only, never student or credential data.
CREATE TABLE content_documents (
  id TEXT PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 160),
  kind TEXT NOT NULL CHECK (kind IN ('notice', 'teacher', 'routine', 'page', 'site')),
  draft_json TEXT NOT NULL CHECK (json_valid(draft_json) AND length(CAST(draft_json AS BLOB)) <= 131072),
  published_json TEXT CHECK (published_json IS NULL OR (json_valid(published_json) AND length(CAST(published_json AS BLOB)) <= 131072)),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  updated_at TEXT NOT NULL,
  published_at TEXT
);

-- Publishing must update the document and insert the prior revision atomically.
CREATE TABLE content_revisions (
  document_id TEXT NOT NULL REFERENCES content_documents(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK (revision >= 0),
  content_json TEXT NOT NULL CHECK (json_valid(content_json) AND length(CAST(content_json AS BLOB)) <= 131072),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY (document_id, revision)
);
