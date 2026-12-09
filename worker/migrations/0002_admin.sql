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
