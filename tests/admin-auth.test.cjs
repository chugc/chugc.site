'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash, webcrypto} = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
let DatabaseSync;
try { ({DatabaseSync} = require('node:sqlite')); } catch (_) {}
const auth = import('../worker/admin-auth.mjs');
function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(path.join(__dirname, '../worker/migrations/0002_admin.sql'), 'utf8'));
  return {db, prepare: sql => ({bind: (...args) => ({
    run: async () => ({meta: {changes: Number(db.prepare(sql).run(...args).changes)}}),
    first: async () => db.prepare(sql).get(...args) || null,
  })})};
}
test('login is rate-limited and sessions are random, expiring, secure and revocable', {skip: !DatabaseSync}, async () => {
  const a = await auth, db = setup();
  const password = 'this-is-a-high-entropy-test-password-only';
  const env = {CONTENT_DB: db, ADMIN_PASSWORD_HASH: createHash('sha256').update(password).digest('hex')};
  try {
    await assert.rejects(a.login(env, 'wrong', '192.0.2.1', 1000), /invalid_credentials/);
    const cookie = await a.login(env, password, '192.0.2.1', 1000);
    assert.match(cookie, /^__Host-chugc-night=[a-f0-9]{64}; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=28800$/);
    const token = cookie.split(';')[0];
    const req = new Request('https://example.test/night/', {headers:{Cookie: token}});
    assert.equal(await a.authenticated(env, req, 1001), true);
    assert.equal(await a.authenticated({...env, ADMIN_PASSWORD_HASH:'f'.repeat(64)}, req, 1001), false, 'password rotation invalidates sessions');
    assert.equal(await a.authenticated(env, req, 29800), false);
    assert.notEqual(db.db.prepare('SELECT token_hash FROM admin_sessions').get().token_hash, token.split('=')[1]);
    assert.notEqual(db.db.prepare('SELECT ip_hash FROM admin_login_limits').get().ip_hash, '192.0.2.1');
    for (let i=0; i<4; i++) await assert.rejects(a.login(env, 'wrong', '192.0.2.1', 1000), /invalid_credentials/);
    await assert.rejects(a.login(env, password, '192.0.2.1', 1000), /rate_limited/);
    await a.logout(env, req);
    assert.equal(await a.authenticated(env, req, 1001), false);
    await a.login(env, password, '192.0.2.1', 1901);
  } finally { db.db.close(); }
});
test('same-origin check and missing configuration fail closed', async () => {
  const a = await auth;
  assert.equal(a.sameOrigin(new Request('https://example.test/api/night/', {headers:{Origin:'https://example.test'}})), true);
  assert.equal(a.sameOrigin(new Request('https://example.test/api/night/', {headers:{Origin:'https://evil.test'}})), false);
  assert.equal(a.sameOrigin(new Request('https://example.test/api/night/')), false);
  await assert.rejects(a.login({}, 'x', '192.0.2.1'), /admin_not_configured/);
});
test('configured username is required and rotation invalidates sessions', {skip: !DatabaseSync}, async () => {
  const a = await auth, db = setup();
  const password = 'high-entropy-test-password-only';
  const env = {CONTENT_DB:db, ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex'), ADMIN_USERNAME:'night-admin'};
  try {
    await assert.rejects(a.login(env,password,'192.0.2.4',1000), /invalid_credentials/);
    await assert.rejects(a.login(env,password,'192.0.2.4',1000,'wrong-name'), /invalid_credentials/);
    await assert.rejects(a.login(env,'wrong','192.0.2.4',1000,'night-admin'), /invalid_credentials/);
    const cookie=await a.login(env,password,'192.0.2.4',1000,'night-admin');
    const req=new Request('https://example.test/night/', {headers:{Cookie:cookie.split(';')[0]}});
    assert.equal(await a.authenticated(env,req,1001),true);
    assert.equal(await a.authenticated({...env, ADMIN_USERNAME:'new-name'},req,1001),false);
    assert.equal(await a.authenticated({...env, ADMIN_USERNAME:undefined},req,1001),false);
    await assert.rejects(a.login({...env,ADMIN_USERNAME:''},password,'192.0.2.4'),/admin_not_configured/);
  } finally { db.db.close(); }
});
test('chosen password mode requires derived input and validates salt configuration', {skip: !DatabaseSync}, async () => {
  const {pbkdf2Sync} = require('node:crypto');
  const a=await auth, db=setup(), password='correct only for a test phrase', salt='1234567890abcdef1234567890abcdef';
  const derived=pbkdf2Sync(password,Buffer.from(salt,'hex'),600000,32,'sha256').toString('hex');
  const env={CONTENT_DB:db,ADMIN_USERNAME:'owner',ADMIN_PASSWORD_SALT:salt,ADMIN_PASSWORD_HASH:createHash('sha256').update(derived).digest('hex')};
  try {
    assert.deepEqual(a.loginConfiguration(env),{scheme:'pbkdf2-sha256-v1',salt});
    await assert.rejects(a.login(env,password,'192.0.2.9',1000,'owner'),/invalid_credentials/);
    const cookie=await a.login(env,derived,'192.0.2.9',1000,'owner');
    const req=new Request('https://example.test/',{headers:{Cookie:cookie.split(';')[0]}});
    assert.equal(await a.authenticated(env,req,1001),true);
    assert.equal(await a.authenticated({...env,ADMIN_PASSWORD_SALT:'a'.repeat(32)},req,1001),false);
    assert.throws(()=>a.loginConfiguration({...env,ADMIN_PASSWORD_SALT:''}),/admin_not_configured/);
  } finally {db.db.close();}
});

test('successful login cleans bounded expired authentication records but keeps live ones', {skip: !DatabaseSync}, async () => {
  const a=await auth, db=setup(), password='random-cleanup-test-password';
  const env={CONTENT_DB:db,ADMIN_PASSWORD_HASH:createHash('sha256').update(password).digest('hex')};
  try {
    const insSession=db.db.prepare('INSERT INTO admin_sessions (token_hash,expires_at) VALUES (?,?)');
    const insLimit=db.db.prepare('INSERT INTO admin_login_limits (ip_hash,window_start,attempts) VALUES (?,?,?)');
    for(let i=0;i<110;i++){insSession.run('expired-'+i,10);insLimit.run('old-'+i,10,1);}
    insSession.run('active',20000);insLimit.run('active',19900,1);
    await assert.rejects(a.login(env,'bad','192.0.2.100',20000),/invalid_credentials/);
    assert.equal(db.db.prepare("SELECT count(*) n FROM admin_sessions WHERE token_hash LIKE 'expired-%'").get().n,110);
    await a.login(env,password,'192.0.2.100',20000);
    assert.equal(db.db.prepare("SELECT count(*) n FROM admin_sessions WHERE token_hash LIKE 'expired-%'").get().n,10);
    assert.equal(db.db.prepare("SELECT count(*) n FROM admin_login_limits WHERE ip_hash LIKE 'old-%'").get().n,10);
    assert.ok(db.db.prepare("SELECT token_hash FROM admin_sessions WHERE token_hash='active'").get());
    assert.ok(db.db.prepare("SELECT ip_hash FROM admin_login_limits WHERE ip_hash='active'").get());
  } finally {db.db.close();}
});
test('production chosen-login requirement fails closed on missing username or salt', async () => {
  const a=await auth, base={CONTENT_DB:{},ADMIN_PASSWORD_HASH:'a'.repeat(64),NIGHT_REQUIRE_CHOSEN_LOGIN:'enabled'};
  for(const extra of [{},{ADMIN_USERNAME:'owner'},{ADMIN_PASSWORD_SALT:'1'.repeat(32)},{ADMIN_USERNAME:'',ADMIN_PASSWORD_SALT:'1'.repeat(32)}]) {
    assert.throws(()=>a.loginConfiguration({...base,...extra}),/admin_not_configured/);
  }
  assert.deepEqual(a.loginConfiguration({...base,ADMIN_USERNAME:'owner',ADMIN_PASSWORD_SALT:'1'.repeat(32)}),{scheme:'pbkdf2-sha256-v1',salt:'1'.repeat(32)});
  assert.deepEqual(a.loginConfiguration({...base,NIGHT_REQUIRE_CHOSEN_LOGIN:undefined}),{scheme:'generated-v1'});
});
