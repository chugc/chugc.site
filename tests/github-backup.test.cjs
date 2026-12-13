'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {generateKeyPairSync,randomBytes,webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{format:'pem',type:'pkcs8'},publicKeyEncoding:{format:'pem',type:'spki'}});
const env={GITHUB_APP_ID:'123',GITHUB_INSTALLATION_ID:'456',GITHUB_APP_PRIVATE_KEY:privateKey,GITHUB_IMAGE_OWNER:'example',GITHUB_IMAGE_REPO:'example-repo',NIGHT_BACKUP_BRANCH:'night-backup',NIGHT_BACKUP_KEY:randomBytes(32).toString('base64url')};
const mod=import('../worker/github-backup.mjs'),cryptoModule=import('../worker/backup-crypto.mjs');

test('backup sends only encrypted bytes to a backup branch and verifies the exact commit',async()=>{
  const {backupEncryptedObject,restoreEncryptedObject}=await mod,{decryptBackup}=await cryptoModule;
  const secret=Buffer.from('private notice and draft'),calls=[];let ciphertext;
  const fetcher=async(url,init)=>{
    calls.push({url,init});assert.equal(init.redirect,'manual');
    if(init.method==='POST')return Response.json({token:'temporary-token'});
    if(init.method==='PUT'){
      const body=JSON.parse(init.body);assert.equal(body.branch,'night-backup');ciphertext=Buffer.from(body.content,'base64');
      assert.equal(ciphertext.includes(secret),false);
      assert.deepEqual(Buffer.from(await decryptBackup(env.NIGHT_BACKUP_KEY,ciphertext)),secret);
      return Response.json({commit:{sha:'a'.repeat(40)}});
    }
    return Response.json({size:ciphertext.length,encoding:'base64',content:ciphertext.toString('base64')});
  };
  const receipt=await backupEncryptedObject(env,secret,fetcher);
  assert.match(receipt.id,/^[0-9a-f-]{36}$/);assert.equal(receipt.commit,'a'.repeat(40));assert.equal(calls.length,3);
  assert.match(calls[1].url,/\/contents\/night-backup\/objects\/[0-9a-f-]+\.cgb$/);
  assert.match(calls[2].url,/\?ref=a{40}$/);
  assert.doesNotMatch(JSON.stringify(receipt),/private notice|temporary-token/);
  const restored=await restoreEncryptedObject(env,receipt,fetcher);assert.deepEqual(Buffer.from(restored),secret);
});

test('backup refuses misconfiguration, redirect and altered or unverified objects',async()=>{
  const {backupEncryptedObject,restoreEncryptedObject}=await mod,payload=Buffer.from('sample');let calls=0;
  const never=()=>{calls++;throw Error('unexpected');};
  for(const bad of [{...env,NIGHT_BACKUP_BRANCH:'main'},{...env,NIGHT_BACKUP_BRANCH:'../main'},{...env,NIGHT_BACKUP_KEY:'bad'}]) await assert.rejects(backupEncryptedObject(bad,payload,never));
  await assert.rejects(restoreEncryptedObject(env,{id:'../../a',commit:'x'},never),/invalid_backup/);
  assert.equal(calls,0);
  await assert.rejects(backupEncryptedObject(env,payload,async(url,init)=>{calls++;assert.equal(init.redirect,'manual');return new Response(null,{status:302,headers:{Location:'https://evil.test/'}});}),/backup_remote_failed/);
  assert.equal(calls,1);
  calls=0;let stored;
  await assert.rejects(backupEncryptedObject(env,payload,async(url,init)=>{
    calls++;if(init.method==='POST')return Response.json({token:'x'});
    if(init.method==='PUT'){stored=Buffer.from(JSON.parse(init.body).content,'base64');return Response.json({commit:{sha:'b'.repeat(40)}});}
    stored[stored.length-1]^=1;return Response.json({size:stored.length,encoding:'base64',content:stored.toString('base64')});
  }),/backup_remote_failed/);
  assert.equal(calls,3);
});
