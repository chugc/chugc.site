'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomBytes, webcrypto} = require('node:crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const mod = import('../worker/backup-crypto.mjs');
const key = () => randomBytes(32).toString('base64url');

test('backup envelope authenticates, conceals content, and uses fresh nonces', async () => {
  const {encryptBackup,decryptBackup}=await mod, secret=key(), plaintext=Buffer.from('Private draft; test only');
  const a=await encryptBackup(secret,plaintext), b=await encryptBackup(secret,plaintext);
  assert.equal(Buffer.from(a).subarray(0,4).toString(),'CGB1');
  assert.notDeepEqual(a,b);
  assert.equal(Buffer.from(a).includes(plaintext),false);
  assert.deepEqual(Buffer.from(await decryptBackup(secret,a)),plaintext);
  for (const offset of [0,4,16,a.length-1]) {
    const corrupted=a.slice(); corrupted[offset]^=1;
    await assert.rejects(decryptBackup(secret,corrupted),/invalid_backup/);
  }
  await assert.rejects(decryptBackup(key(),a),/invalid_backup/);
});
test('backup key and payload validation is strict and size bounded', async () => {
  const {encryptBackup,decryptBackup}=await mod, secret=key();
  for(const bad of ['', 'test', 'a'.repeat(42), 'a'.repeat(42)+'b']) await assert.rejects(encryptBackup(bad,new Uint8Array([1])),/backup_key_not_configured/);
  await assert.rejects(encryptBackup(secret,new Uint8Array()),/invalid_backup/);
  await assert.rejects(encryptBackup(secret,new Uint8Array(900001)),/invalid_backup/);
  await assert.rejects(decryptBackup(secret,new Uint8Array(32)),/invalid_backup/);
  const largest=new Uint8Array(900000); largest[0]=1; largest[largest.length-1]=255;
  assert.deepEqual(await decryptBackup(secret,await encryptBackup(secret,largest)),largest);
});
