'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {webcrypto, generateKeyPairSync, createPrivateKey, verify} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const {privateKey, publicKey} = generateKeyPairSync('rsa', {modulusLength: 2048, privateKeyEncoding: {format: 'pem', type: 'pkcs8'}, publicKeyEncoding: {format: 'pem', type: 'spki'}});
const env = {GITHUB_APP_ID:'123', GITHUB_INSTALLATION_ID:'456', GITHUB_APP_PRIVATE_KEY: privateKey, GITHUB_IMAGE_OWNER:'example', GITHUB_IMAGE_REPO:'example-repo', GITHUB_IMAGE_BRANCH:'test/images'};
const png = new Uint8Array(fs.readFileSync(path.join(__dirname, '../public/assets/icons/app-192.png')));
const modulePromise = import('../worker/github-images.mjs');

test('uploads a signature-checked raster image with a scoped installation token and returns a pinned URL', async () => {
  const {uploadImage} = await modulePromise;
  const calls = [];
  const result = await uploadImage(env, png, async (url, init) => {
    calls.push({url, init});
    if (calls.length === 1) return Response.json({token: 'test-installation-token'});
    return Response.json({commit: {sha: 'a'.repeat(40)}});
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'https://api.github.com/app/installations/456/access_tokens');
  const jwt = calls[0].init.headers.Authorization.replace(/^Bearer /, '').split('.');
  assert.equal(jwt.length, 3);
  assert.equal(verify('RSA-SHA256', Buffer.from(jwt[0] + '.' + jwt[1]), publicKey, Buffer.from(jwt[2], 'base64url')), true);
  const claims = JSON.parse(Buffer.from(jwt[1], 'base64url').toString());
  assert.equal(claims.iss, '123');
  assert.ok(claims.exp - claims.iat <= 600);
  assert.deepEqual(JSON.parse(calls[0].init.body), {repositories: ['example-repo'], permissions: {contents: 'write'}});
  assert.match(calls[1].url, /^https:\/\/api\.github\.com\/repos\/example\/example-repo\/contents\/public\/assets\/uploads\/[0-9a-f-]+\.png$/);
  const body = JSON.parse(calls[1].init.body);
  assert.equal(body.branch, 'test/images');
  assert.deepEqual(Buffer.from(body.content, 'base64'), Buffer.from(png));
  assert.match(result.url, /^https:\/\/raw\.githubusercontent\.com\/example\/example-repo\/a{40}\/public\/assets\/uploads\/[0-9a-f-]+\.png$/);
  assert.equal(result.mime, 'image/png');
  assert.equal(calls[0].init.redirect, 'manual');
  assert.equal(calls[1].init.redirect, 'manual');
});

test('accepts GitHub’s PKCS#1 RSA PEM and produces a valid app signature', async () => {
  const {uploadImage} = await modulePromise;
  const githubKey = createPrivateKey(privateKey).export({type:'pkcs1', format:'pem'});
  let calls = 0;
  await uploadImage({...env, GITHUB_APP_PRIVATE_KEY:githubKey}, png, async (url, init) => {
    if (++calls === 1) {
      const parts = init.headers.Authorization.slice(7).split('.');
      assert.equal(verify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]), publicKey, Buffer.from(parts[2], 'base64url')), true);
      return Response.json({token:'test-installation-token'});
    }
    return Response.json({commit:{sha:'a'.repeat(40)}});
  });
  assert.equal(calls, 2);
});

test('accepts complete JPEG and WebP fixtures and returns the correct media type', async () => {
  const {uploadImage} = await modulePromise;
  for (const [filename, mime] of [['teachers/principal.jpg', 'image/jpeg'], ['photos/mahadin-2026-480.webp', 'image/webp']]) {
    const bytes = new Uint8Array(fs.readFileSync(path.join(__dirname, '../public/assets', filename)));
    let count = 0;
    const result = await uploadImage(env, bytes, async () => Response.json(++count === 1 ? {token:'test'} : {commit:{sha:'a'.repeat(40)}}));
    assert.equal(result.mime, mime);
  }
});

test('rejects invalid data or bad configuration without making any network request', async () => {
  const {uploadImage} = await modulePromise;
  const fetcher = () => { throw new Error('unexpected network'); };
  await assert.rejects(uploadImage(env, new Uint8Array(524289), fetcher), /invalid_image/);
  await assert.rejects(uploadImage(env, new TextEncoder().encode('<svg></svg>'), fetcher), /invalid_image/);
  await assert.rejects(uploadImage(env, png.subarray(0, 24), fetcher), /invalid_image/);
  await assert.rejects(uploadImage(env, png.subarray(0, png.length - 1), fetcher), /invalid_image/);
  const oversizedDimensions = new Uint8Array(png);
  new DataView(oversizedDimensions.buffer).setUint32(16, 90000);
  await assert.rejects(uploadImage(env, oversizedDimensions, fetcher), /invalid_image/);
  for (const filename of ['teachers/principal.jpg', 'photos/mahadin-2026-480.webp']) {
    const bytes = new Uint8Array(fs.readFileSync(path.join(__dirname, '../public/assets', filename)));
    await assert.rejects(uploadImage(env, bytes.subarray(0, bytes.length - 1), fetcher), /invalid_image/);
  }
  await assert.rejects(uploadImage({...env, GITHUB_IMAGE_REPO:'../other'}, png, fetcher), /image_storage_not_configured/);
  await assert.rejects(uploadImage({...env, GITHUB_IMAGE_BRANCH:'a/../b'}, png, fetcher), /image_storage_not_configured/);
});

test('fails closed if GitHub refuses a token or does not return a commit', async () => {
  const {uploadImage} = await modulePromise;
  await assert.rejects(uploadImage(env, png, async () => new Response('', {status:403})), /github_request_failed/);
  let count = 0;
  await assert.rejects(uploadImage(env, png, async () => Response.json(++count === 1 ? {token:'x'} : {})), /github_request_failed/);
});

test('test connection reports safe diagnostics and never writes to a repository', async () => {
  const {checkImageConnection} = await modulePromise;
  assert.deepEqual(await checkImageConnection({}, () => { throw Error('unexpected'); }),{ok:false,stage:'configuration'});
  assert.deepEqual(await checkImageConnection({...env,GITHUB_APP_PRIVATE_KEY:'bad'}, () => {throw Error('unexpected');}),{ok:false,stage:'private-key'});
  assert.deepEqual(await checkImageConnection(env,async()=>new Response('',{status:403})),{ok:false,stage:'installation',status:403});
  assert.deepEqual(await checkImageConnection(env,async()=>{throw Error('contains fake sensitive data');}),{ok:false,stage:'installation-network',error:'Error'});
  let failedCount=0;
  assert.deepEqual(await checkImageConnection(env,async()=> ++failedCount === 1 ? Response.json({token:'x'}) : Promise.reject(new TypeError('sensitive'))),{ok:false,stage:'branch-network',error:'TypeError'});
  assert.deepEqual(await checkImageConnection(env,async()=>new Response('not json')),{ok:false,stage:'installation-response',error:'SyntaxError'});
  const calls=[];
  const result=await checkImageConnection(env,async (url,init)=>{
    calls.push({url,method:init.method,redirect:init.redirect});
    if (calls.length===1) return Response.json({token:'secret-token-must-not-leak'});
    return Response.json({name:'test/images'});
  });
  assert.deepEqual(result,{ok:true,stage:'ready'});
  assert.deepEqual(calls.map(x=>x.method),['POST','GET']);
  assert.deepEqual(calls.map(x=>x.redirect),['manual','manual']);
  assert.match(calls[1].url,/\/branches\/test%2Fimages$/);
  assert.doesNotMatch(JSON.stringify(result),/secret-token|PRIVATE KEY/);
  let count=0;
  assert.deepEqual(await checkImageConnection(env,async()=> ++count === 1 ? Response.json({token:'x'}) : new Response('',{status:404})),{ok:false,stage:'branch',status:404});
});

test('refuses redirects without sending credentials to the target', async () => {
  const {uploadImage,checkImageConnection} = await modulePromise;
  let calls=0;
  const redirected = async (url, init) => { calls++; assert.equal(init.redirect,'manual'); return new Response(null,{status:302,headers:{Location:'https://elsewhere.test/'}}); };
  await assert.rejects(uploadImage(env,png,redirected),/github_request_failed/);
  assert.equal(calls,1);
  calls=0;
  assert.deepEqual(await checkImageConnection(env,redirected),{ok:false,stage:'installation',status:302});
  assert.equal(calls,1);
  calls=0;
  const branchRedirect = async (url, init) => { calls++; assert.equal(init.redirect,'manual'); return calls===1 ? Response.json({token:'x'}) : new Response(null,{status:302,headers:{Location:'https://elsewhere.test/'}}); };
  assert.deepEqual(await checkImageConnection(env,branchRedirect),{ok:false,stage:'branch',status:302});
  assert.equal(calls,2);
});
