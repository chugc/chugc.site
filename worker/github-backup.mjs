// Experimental encrypted GitHub backup transport. This is NOT connected to
// cleanup, a scheduler or any public API. Callers must authorize the admin,
// package all data and images, and validate complete recovery before cleanup.
import {appJwt, imageConfiguration} from './github-images.mjs';
import {encryptBackup, decryptBackup, validateBackupSecret} from './backup-crypto.mjs';
const ID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const COMMIT=/^[a-f0-9]{40}$/;
const MAX_CIPHER=900032;
const HEADERS={'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'chugc-night-backup'};
function config(env){
  const branch=env.NIGHT_BACKUP_BRANCH;
  if(typeof branch!=='string' || branch.toLowerCase()==='main')throw new Error('backup_not_configured');
  try {return imageConfiguration({...env,GITHUB_IMAGE_BRANCH:branch});}
  catch {throw new Error('backup_not_configured');}
}
async function jsonLimited(response,max){
  if(!response.ok || Number(response.headers.get('content-length') || 0)>max || !response.body)throw new Error('backup_remote_failed');
  const reader=response.body.getReader(),chunks=[];let size=0;
  try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new Error('backup_remote_failed');}chunks.push(value);}}
  finally {reader.releaseLock();}
  const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new Error('backup_remote_failed');}
}
async function tokenFor(env,conf,fetcher){
  const jwt=await appJwt(env);
  const result=await jsonLimited(await fetcher(`https://api.github.com/app/installations/${env.GITHUB_INSTALLATION_ID}/access_tokens`,{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{...HEADERS,Authorization:`Bearer ${jwt}`,'Content-Type':'application/json'},
    body:JSON.stringify({repositories:[conf.repo],permissions:{contents:'write'}})
  }),65536);
  if(typeof result.token!=='string'||!result.token||result.token.length>1000)throw new Error('backup_remote_failed');
  return result.token;
}
function filePath(id){if(typeof id!=='string'||!ID.test(id))throw new Error('invalid_backup');return `night-backup/objects/${id}.cgb`;}
function base64(bytes){let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);}
function unbase64(value){
  if(typeof value!=='string'||value.length>1300000)throw new Error('backup_remote_failed');
  const compact=value.replace(/[\r\n]/g,'');
  if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(compact))throw new Error('backup_remote_failed');
  try {const bytes=Uint8Array.from(atob(compact),c=>c.charCodeAt(0));if(!bytes.length||bytes.length>MAX_CIPHER)throw new Error();return bytes;}
  catch {throw new Error('backup_remote_failed');}
}
async function readObject(conf,token,id,commit,fetcher){
  if(!COMMIT.test(commit||''))throw new Error('invalid_backup');
  const path=filePath(id);
  const data=await jsonLimited(await fetcher(`https://api.github.com/repos/${conf.owner}/${conf.repo}/contents/${path}?ref=${commit}`,{
    method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{...HEADERS,Authorization:`Bearer ${token}`}
  }),1400000);
  if(data.encoding!=='base64'||typeof data.size!=='number'||data.size<33||data.size>MAX_CIPHER)throw new Error('backup_remote_failed');
  const bytes=unbase64(data.content);if(bytes.length!==data.size)throw new Error('backup_remote_failed');return bytes;
}
async function equalBytes(a,b){
  if(a.length!==b.length)return false;
  const [x,y]=await Promise.all([crypto.subtle.digest('SHA-256',a),crypto.subtle.digest('SHA-256',b)]);
  const left=new Uint8Array(x), right=new Uint8Array(y);
  return left.every((v,i)=>v===right[i]);
}
// Object names are random, and the plaintext (including metadata) is encrypted
// before any network request. Write succeeds only when the exact commit can be
// read back and authenticated; errors never count as successful backup.
export async function backupEncryptedObject(env,plaintext,fetcher=fetch){
  const conf=config(env);
  const cipher=await encryptBackup(env.NIGHT_BACKUP_KEY,plaintext);
  const id=crypto.randomUUID(),path=filePath(id),token=await tokenFor(env,conf,fetcher);
  const result=await jsonLimited(await fetcher(`https://api.github.com/repos/${conf.owner}/${conf.repo}/contents/${path}`,{
    method:'PUT',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{...HEADERS,Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
    body:JSON.stringify({message:'Store encrypted Night backup',content:base64(cipher),branch:conf.branch})
  }),65536);
  const commit=result?.commit?.sha;
  if(!COMMIT.test(commit||''))throw new Error('backup_remote_failed');
  const verified=await readObject(conf,token,id,commit,fetcher);
  if(!await equalBytes(cipher,verified))throw new Error('backup_remote_failed');
  const decoded=await decryptBackup(env.NIGHT_BACKUP_KEY,verified);
  if(!await equalBytes(decoded,plaintext))throw new Error('backup_remote_failed');
  return {id,commit,bytes:cipher.length};
}
export async function restoreEncryptedObject(env,receipt,fetcher=fetch){
  const conf=config(env);await validateBackupSecret(env.NIGHT_BACKUP_KEY);
  if(!receipt||!ID.test(receipt.id||'')||!COMMIT.test(receipt.commit||''))throw new Error('invalid_backup');
  const token=await tokenFor(env,conf,fetcher);
  const cipher=await readObject(conf,token,receipt.id,receipt.commit,fetcher);
  return decryptBackup(env.NIGHT_BACKUP_KEY,cipher);
}
