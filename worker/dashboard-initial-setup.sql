-- One-time Cloudflare D1 dashboard bootstrap for a confirmed empty user database.
-- This is outside migrations/ so Wrangler will not run it as a migration.
-- Stop on any error. It creates the same migration ledger Wrangler uses.
CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL);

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

-- Private administrative sessions and login attempt limits.
-- Only SHA-256 digests of random session tokens and pseudonymous IP keys are stored.
CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
CREATE INDEX admin_sessions_expiry ON admin_sessions(expires_at);
CREATE TABLE admin_login_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL CHECK (attempts > 0)
);
CREATE INDEX admin_login_limits_expiry ON admin_login_limits(window_start);

INSERT INTO d1_migrations (name) VALUES ('0001_content.sql'), ('0002_admin.sql');
