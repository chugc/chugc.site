// Experimental encrypted archive orchestration. No D1 deletion, scheduler, or
// public endpoint is wired here. GitHub access is delegated to the caller's
// configured App, and all recovery output needs validation before D1 writes.
import {prepareExpiredNoticeArchive} from './notice-archive.mjs';
import {verifiedNightImage} from './night-images.mjs';
import {backupEncryptedObject,restoreEncryptedObject} from './github-backup.mjs';
const MAX_IMAGES=4;
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
function b64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
function unb64(value){
  if(typeof value!=='string'||value.length>700000||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value))throw new Error('invalid_backup');
  try{return Uint8Array.from(atob(value),c=>c.charCodeAt(0));}catch{throw new Error('invalid_backup');}
}
async function digest(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');}
function parse(bytes){try{return JSON.parse(decoder.decode(bytes));}catch{throw new Error('invalid_backup');}}

// Every object is encrypted independently and verified by a pinned-commit
// readback. A manifest is written last; interrupted attempts can leave only
// encrypted orphan objects, never an apparently complete manifest.
export async function backupExpiredNotice(env,id,revision,fetcher=fetch,now=Date.now()){
  const archive=await prepareExpiredNoticeArchive(env.CONTENT_DB,id,revision,now);
  if(archive.images.length>MAX_IMAGES)throw new Error('archive_too_large');
  const objects=[];
  for(const entry of archive.images){
    const image=await verifiedNightImage(env.CONTENT_DB,entry.url);
    if(!image || image.sha256!==entry.sha256 || image.bytes.length!==entry.bytes || image.mime!==entry.mime)throw new Error('conflict');
    const record={format:'chugc-night-image',version:1,url:entry.url,sha256:entry.sha256,mime:entry.mime,createdAt:entry.createdAt,data:b64(image.bytes)};
    const receipt=await backupEncryptedObject(env,encoder.encode(JSON.stringify(record)),fetcher);
    objects.push({url:entry.url,sha256:entry.sha256,receipt});
  }
  // A change made while remote objects were being uploaded makes the backup
  // unsuitable for cleanup. Uploaded ciphertext remains as harmless orphans.
  const current=await prepareExpiredNoticeArchive(env.CONTENT_DB,id,revision,now);
  if(JSON.stringify(archive)!==JSON.stringify(current))throw new Error('conflict');
  const manifest={format:'chugc-night-archive-bundle',version:1,archive,objects};
  const receipt=await backupEncryptedObject(env,encoder.encode(JSON.stringify(manifest)),fetcher);
  return {receipt,images:objects.length,revision};
}

// Readback is bounded and returns data only; it does NOT restore/merge D1.
export async function readExpiredNoticeArchive(env,receipt,fetcher=fetch){
  const manifest=parse(await restoreEncryptedObject(env,receipt,fetcher));
  if(!manifest || manifest.format!=='chugc-night-archive-bundle' || manifest.version!==1 || !manifest.archive || manifest.archive.format!=='chugc-night-notice-archive' || manifest.archive.version!==1 || !Array.isArray(manifest.archive.images) || !Array.isArray(manifest.objects) || manifest.objects.length>MAX_IMAGES || manifest.objects.length!==manifest.archive.images.length)throw new Error('invalid_backup');
  const seen=new Set(),images=[];
  for(let i=0;i<manifest.objects.length;i++){
    const item=manifest.objects[i],expected=manifest.archive.images[i];
    if(!item || !expected || item.url!==expected.url || item.sha256!==expected.sha256 || seen.has(item.url))throw new Error('invalid_backup');
    seen.add(item.url);
    const record=parse(await restoreEncryptedObject(env,item.receipt,fetcher));
    if(!record || record.format!=='chugc-night-image' || record.version!==1 || record.url!==expected.url || record.sha256!==expected.sha256 || record.mime!==expected.mime || record.createdAt!==expected.createdAt)throw new Error('invalid_backup');
    const bytes=unb64(record.data);
    if(bytes.length!==expected.bytes || await digest(bytes)!==expected.sha256)throw new Error('invalid_backup');
    images.push({url:record.url,sha256:record.sha256,mime:record.mime,createdAt:record.createdAt,bytes});
  }
  return {archive:manifest.archive,images};
}
