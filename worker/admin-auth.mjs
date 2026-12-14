// Password authentication primitives for the D1-backed editor.
// Never treat a client-provided IP header as trustworthy outside Cloudflare.
const enc = new TextEncoder();
const COOKIE = '__Host-chugc-night';
const SESSION_SECONDS = 8 * 60 * 60;
const WINDOW_SECONDS = 15 * 60;
const MAX_ATTEMPTS = 6;
const hex = bytes => [...bytes].map(x => x.toString(16).padStart(2, '0')).join('');
async function digest(text) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)))); }
function config(env) {
  // Legacy raw passwords must be generated with 192 bits of randomness.
  // Human passwords must first be stretched client-side using the configured salt.
  if (!env.CONTENT_DB || !/^[0-9a-f]{64}$/.test(env.ADMIN_PASSWORD_HASH || '') ||
      (env.NIGHT_REQUIRE_CHOSEN_LOGIN === 'enabled' && (env.ADMIN_USERNAME === undefined || env.ADMIN_PASSWORD_SALT === undefined)) ||
      (env.ADMIN_USERNAME !== undefined && (typeof env.ADMIN_USERNAME !== 'string' || !/^[A-Za-z0-9_.-]{3,64}$/.test(env.ADMIN_USERNAME))) ||
      (env.ADMIN_PASSWORD_SALT !== undefined && (typeof env.ADMIN_PASSWORD_SALT !== 'string' || !/^[a-f0-9]{32}$/.test(env.ADMIN_PASSWORD_SALT)))) throw new Error('admin_not_configured');
}
// Keep existing password-only sessions compatible until a username is configured.
function sessionKey(env) {
  const key = env.ADMIN_USERNAME === undefined ? env.ADMIN_PASSWORD_HASH : env.ADMIN_PASSWORD_HASH + ':username:' + env.ADMIN_USERNAME;
  return env.ADMIN_PASSWORD_SALT === undefined ? key : key + ':salt:' + env.ADMIN_PASSWORD_SALT;
}
export function loginConfiguration(env) {
  config(env);
  return env.ADMIN_PASSWORD_SALT === undefined ? {scheme:'generated-v1'} : {scheme:'pbkdf2-sha256-v1', salt:env.ADMIN_PASSWORD_SALT};
}
function constantEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function cookieValue(request) {
  const cookie = request.headers.get('Cookie') || '';
  const parts = cookie.split(';').map(s => s.trim()).filter(s => s.startsWith(COOKIE + '='));
  if (parts.length !== 1) return null;
  const value = parts[0].slice(COOKIE.length + 1);
  return /^[0-9a-f]{64}$/.test(value) ? value : null;
}
export function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  return !!origin && origin === new URL(request.url).origin;
}
export async function login(env, password, ip, now = Math.floor(Date.now() / 1000), username = '') {
  config(env);
  if (typeof ip !== 'string' || !ip || ip.length > 80 || typeof password !== 'string' || password.length > 256 || typeof username !== 'string' || username.length > 64) throw new Error('invalid_request');
  // Keep only a pseudonymous IP key in the database, not the IP address.
  const key = await digest(env.ADMIN_PASSWORD_HASH + ':' + ip);
  const db = env.CONTENT_DB;
  const row = await db.prepare(`INSERT INTO admin_login_limits (ip_hash, window_start, attempts) VALUES (?, ?, 1)
    ON CONFLICT(ip_hash) DO UPDATE SET
      window_start = CASE WHEN excluded.window_start - window_start >= ? THEN excluded.window_start ELSE window_start END,
      attempts = CASE WHEN excluded.window_start - window_start >= ? THEN 1 ELSE attempts + 1 END
    RETURNING attempts`).bind(key, now, WINDOW_SECONDS, WINDOW_SECONDS).first();
  if (!row || row.attempts > MAX_ATTEMPTS) throw new Error('rate_limited');
  // The stretched browser value is a bearer credential; reject all other formats.
  const passwordMatches = (env.ADMIN_PASSWORD_SALT === undefined || /^[a-f0-9]{64}$/.test(password)) && constantEqual(await digest(password), env.ADMIN_PASSWORD_HASH);
  const usernameMatches = env.ADMIN_USERNAME === undefined || constantEqual(username, env.ADMIN_USERNAME);
  if (!passwordMatches || !usernameMatches) throw new Error('invalid_credentials');
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)').bind(await digest(sessionKey(env) + ':' + token), now + SESSION_SECONDS).run();
  // Bounded best-effort cleanup only after successful authentication. Never
  // expire an active login window or session; cleanup failure must not log out
  // an otherwise valid user. Distributed abuse still requires edge controls.
  try {
    await db.prepare('DELETE FROM admin_sessions WHERE token_hash IN (SELECT token_hash FROM admin_sessions WHERE expires_at <= ? ORDER BY expires_at LIMIT 100)').bind(now).run();
    await db.prepare('DELETE FROM admin_login_limits WHERE ip_hash IN (SELECT ip_hash FROM admin_login_limits WHERE window_start <= ? ORDER BY window_start LIMIT 100)').bind(now - WINDOW_SECONDS).run();
  } catch (_) { /* Cleanup is optional, never log sensitive material. */ }
  return `${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SECONDS}`;
}
export async function authenticated(env, request, now = Math.floor(Date.now() / 1000)) {
  config(env);
  const token = cookieValue(request); if (!token) return false;
  const row = await env.CONTENT_DB.prepare('SELECT expires_at FROM admin_sessions WHERE token_hash = ? AND expires_at > ?').bind(await digest(sessionKey(env) + ':' + token), now).first();
  return !!row;
}
export async function logout(env, request) {
  config(env);
  const token = cookieValue(request);
  if (token) await env.CONTENT_DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await digest(sessionKey(env) + ':' + token)).run();
  return `${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0`;
}
