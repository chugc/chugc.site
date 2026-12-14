import {login, logout, authenticated, sameOrigin, loginConfiguration} from './admin-auth.mjs';
import {createDraft, saveDraft, publish, unpublish, deleteUnpublished} from './content-store.mjs';
import {uploadImage, checkImageConnection} from './github-images.mjs';
import {putNightImage, listNightImages, verifiedNightImage, restoreNightImage} from './night-images.mjs';
import {isEditorialImage} from './image-links.mjs';
import {exportNoticeBackup, restoreNoticeBackup} from './notice-backup.mjs';
import {editorialLink} from './editorial-links.mjs';
import {validateNoticeExpiry} from './notice-expiry.mjs';
import {pageList, pageBaseline, pageRestoreBaselines, pageId, currentPage, validatePage, rebasePage, validatePageHistory} from './page-editor.mjs';
import {ROUTINE_ID, routineBaseline, currentRoutine, validateRoutine} from './routine-editor.mjs';
import {staticNoticeId, noticeBaseline, getStaticNotice, validateStaticNotice} from './static-notices.mjs';
import {teacherId, teacherBaseline, getTeacher, validateTeacher, validateNewTeacher, getNewTeacher, listNewTeachers, isNewTeacherId} from './static-teachers.mjs';
const noStore = {'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff', 'X-Robots-Tag':'noindex, nofollow'};
const json = (status, body, extra = {}) => Response.json(body, {status, headers:{...noStore, ...extra}});
async function readBytes(request, max) {
  if (!request.body || Number(request.headers.get('Content-Length') || 0) > max) throw new Error('invalid_request');
  const reader = request.body.getReader(), chunks = []; let n = 0;
  try { while (true) { const {done, value} = await reader.read(); if (done) break; n += value.length; if (n > max) { await reader.cancel(); throw new Error('invalid_request'); } chunks.push(value); } }
  finally { reader.releaseLock(); }
  const result = new Uint8Array(n); let pos = 0; for (const chunk of chunks) { result.set(chunk, pos); pos += chunk.length; } return result;
}
async function bodyJson(request, max = 32768) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) throw new Error('invalid_request');
  try { return JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(await readBytes(request, max))); } catch { throw new Error('invalid_request'); }
}
function notice(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('invalid_document');
  const {title, body, image} = input;
  if (typeof title !== 'string' || !title.trim() || title.length > 160 || typeof body !== 'string' || !body.trim() || body.length > 4000) throw new Error('invalid_document');
  if (image !== undefined && (typeof image !== 'string' || image.length > 500 || (image && !isEditorialImage(image)))) throw new Error('invalid_document');
  const link = editorialLink(input.link);
  if (link === null) throw new Error('invalid_document');
  const expiresOn = validateNoticeExpiry(input.expiresOn);
  return {title: title.trim(), body: body.trim(), image: image || '', link, ...(expiresOn ? {expiresOn} : {})};
}
const ADMIN_HTML = `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Night</title><link rel="stylesheet" href="/assets/css/base.css"><link rel="stylesheet" href="/assets/css/night.css"><script src="/assets/js/night-kdf-v1.js" defer></script><script src="/assets/js/night-image-prep-v1.js" defer></script><script src="/assets/js/night-login-v10.js" defer></script><script src="/assets/js/night-pages-v2.js" defer></script></head><body><main class="night"><h1>Night</h1><p>সাইটের নতুন আপডেট পরিচালনা করুন। শিক্ষক পরিচিতি সম্পাদনা ও যোগ করা যায়; পরিষদের আর্কাইভ আলাদা। রুটিনের বিষয় ও পিরিয়ডের সময় বদলানো যায়।</p><p id="status" role="status" aria-live="polite"></p><section id="login"><h2>লগইন</h2><form id="login-form"><label for="username">ইউজারনেম (সেট করা থাকলে)</label><input id="username" type="text" maxlength="64" autocomplete="username"><label for="password">পাসওয়ার্ড</label><input id="password" type="password" required autocomplete="current-password"><button type="submit">প্রবেশ করুন</button></form></section><section id="editor" hidden><div class="row"><h2>সাইটের নতুন আপডেট</h2><button id="logout" type="button">লগ আউট</button></div><label for="documents">সংরক্ষিত আপডেট</label><select id="documents"><option value="">নতুন আপডেট</option></select><form id="document-form"><label for="title">শিরোনাম</label><input id="title" maxlength="160" required><label for="body">বিস্তারিত</label><textarea id="body" rows="7" maxlength="4000" required></textarea><label for="expires-on">শেষ দিন (ঐচ্ছিক; বাংলাদেশ সময়)</label><input id="expires-on" type="date"><p class="small muted">শেষ দিনের পর আপডেটটি আর দেখানো হবে না। খালি রাখলে নিজে থেকে শেষ হবে না। ব্যাকআপ যাচাই না হওয়া পর্যন্ত তথ্য ডেটাবেসে থাকবে।</p><label for="link">তথ্যের লিংক (ঐচ্ছিক; https:// অথবা / দিয়ে শুরু)</label><input id="link" type="text" maxlength="1000" placeholder="https://example.com/ অথবা /routine/"><label for="image">ছবির লিংক (ঐচ্ছিক)</label><input id="image" type="url" readonly><label for="upload">ছবি আপলোড (সর্বোচ্চ ৭ MB; স্বয়ংক্রিয়ভাবে ছোট হবে)</label><input id="upload" type="file" accept="image/png,image/jpeg,image/webp"><button id="upload-button" type="button">ছবি আপলোড</button><p id="upload-status" role="status" aria-live="polite"></p><!-- image-connection-check --><div class="row"><button type="submit">খসড়া সংরক্ষণ</button><button id="publish" type="button" disabled>প্রকাশ</button><button id="unpublish" type="button" disabled>প্রকাশ বন্ধ</button><button id="delete-document" type="button" disabled>আপডেট মুছুন</button></div></form><label for="history">আগের প্রকাশিত সংস্করণ</label><select id="history"><option value="">সংস্করণ বাছুন</option></select><button id="restore" type="button" disabled>খসড়ায় ফিরিয়ে আনুন</button><hr><h2>বিদ্যমান সাইট নোটিশ</h2><p>এখানে তালিকাভুক্ত চারটি সাইট নোটিশ সম্পাদনা বা লুকানো যায়। আলাদা কলেজ বিজ্ঞপ্তি ও আর্কাইভ এখানে সম্পাদনাযোগ্য নয়।</p><button id="existing-load" type="button">বিদ্যমান নোটিশ খুলুন</button><div id="existing-editor" hidden><label for="existing-list">নোটিশ বাছুন</label><select id="existing-list"></select><label for="existing-title">শিরোনাম</label><input id="existing-title" maxlength="160"><label for="existing-body">বিস্তারিত</label><textarea id="existing-body" rows="5" maxlength="4000"></textarea><label for="existing-date">তারিখ</label><input id="existing-date" maxlength="80"><label for="existing-tag">ধরন</label><input id="existing-tag" maxlength="80"><label for="existing-link">লিংক</label><input id="existing-link" maxlength="1000"><label><input type="checkbox" id="existing-hidden"> প্রকাশের পর নোটিশ লুকিয়ে রাখুন</label><div class="row"><button id="existing-save" type="button">খসড়া সংরক্ষণ</button><button id="existing-publish" type="button">সংরক্ষিত খসড়া প্রকাশ</button><button id="existing-unpublish" type="button">পরিবর্তন বন্ধ করুন</button></div></div><hr><h2>শিক্ষক পরিচিতি</h2><p>বিদ্যমান শিক্ষক তালিকা, বিভাগ ও বিষয় পৃষ্ঠার পরিচিতি বদলান। পুরোনো শিক্ষক পরিষদের তালিকা এবং আর্কাইভ এখানে বদলায় না। নতুন শিক্ষকও যোগ করা যায়। কেবল প্রকাশের সম্মতি থাকা ছবি ও যোগাযোগ দিন। সাইটের সার্চ ও অফলাইন কপিতে নতুন শিক্ষক এখনো যোগ হয় না।</p><button id="teacher-load" type="button">শিক্ষক তালিকা খুলুন</button><button id="teacher-new" type="button">নতুন শিক্ষক যোগ করুন</button><div id="teacher-editor" hidden><label for="teacher-list">শিক্ষক বাছুন</label><select id="teacher-list"></select><div id="teacher-department-row" hidden><label for="teacher-department">বিভাগ</label><select id="teacher-department"><option value="bangla">বাংলা বিভাগ</option><option value="english">ইংরেজি বিভাগ</option><option value="science">বিজ্ঞান বিভাগ</option><option value="humanities">মানবিক বিভাগ</option><option value="commerce">ব্যবসায় শিক্ষা বিভাগ</option></select></div><label for="teacher-name">নাম</label><input id="teacher-name" maxlength="160"><label for="teacher-post">পদবি</label><input id="teacher-post" maxlength="160"><label for="teacher-phone">ফোন নম্বর (শুধু সংখ্যা বা +)</label><input id="teacher-phone" type="tel" maxlength="17"><label for="teacher-photo">ছবির লিংক</label><input id="teacher-photo" type="text" readonly><button id="teacher-clear-photo" type="button">ছবি সরান</button><label for="teacher-upload">নতুন ছবি (সর্বোচ্চ ৭ MB; স্বয়ংক্রিয়ভাবে ছোট হবে)</label><input id="teacher-upload" type="file" accept="image/png,image/jpeg,image/webp"><button id="teacher-upload-button" type="button">ছবি আপলোড</button><p id="teacher-upload-status" role="status" aria-live="polite"></p><div class="row"><button id="teacher-save" type="button">খসড়া সংরক্ষণ</button><button id="teacher-publish" type="button">খসড়া প্রকাশ</button><button id="teacher-unpublish" type="button">পরিবর্তন বন্ধ করুন</button><button id="teacher-delete" type="button" hidden>নতুন শিক্ষক মুছুন</button></div></div><hr><h2>ক্লাস রুটিনের বিষয়</h2><p>দিন, শ্রেণি ও বিভাগ বেছে বিষয় বদলান; পিরিয়ডের সময় সব বিভাগের জন্য একসঙ্গে বদলায়। দিন, পিরিয়ডের সংখ্যা ও বিরতির কাঠামো বদলানো যায় না। কলেজে তথ্য যাচাই করুন।</p><button id="routine-load" type="button">রুটিন খুলুন</button><div id="routine-editor" hidden><label for="routine-group">দিন, শ্রেণি ও বিভাগ</label><select id="routine-group"></select><div id="routine-fields"></div><h3>পিরিয়ডের সময় (সব বিভাগের জন্য)</h3><div id="routine-times"></div><div class="row"><button id="routine-save" type="button">রুটিনের খসড়া সংরক্ষণ</button><button id="routine-publish" type="button">সংরক্ষিত রুটিন প্রকাশ</button><button id="routine-unpublish" type="button">রুটিনের প্রকাশ বন্ধ</button></div></div><hr><h2>পৃষ্ঠার বিদ্যমান তথ্য</h2><p>পৃষ্ঠা ও তার সম্পাদনাযোগ্য লেখা, লিংক বা ছবি বেছে পরিবর্তন করুন। সব উপাদান এখানে নেই; সতর্কতা ও বিশেষ সম্পাদকগুলো আলাদা থাকে। শুধু এই পৃষ্ঠায় পরিবর্তন হয়, সার্চ ও অফলাইন কপি বদলায় না। তথ্য ও প্রকাশের সম্মতি যাচাই করুন।</p><button type="button" id="page-load">পৃষ্ঠা তালিকা খুলুন</button><div id="page-editor" hidden><label for="page-list">পৃষ্ঠা</label><select id="page-list"></select><label for="page-search">লেখা বা লিংক খুঁজুন</label><input id="page-search" type="search"><label for="page-slot">পরিবর্তনের অংশ</label><select id="page-slot"></select><p id="page-original" class="small muted"></p><label for="page-value">নতুন তথ্য</label><textarea id="page-value" rows="4" maxlength="4000"></textarea><div id="page-image-controls" hidden><label for="page-image">নতুন ছবি (সর্বোচ্চ ৭ MB; স্বয়ংক্রিয়ভাবে ছোট হবে)</label><input id="page-image" type="file" accept="image/png,image/jpeg,image/webp"><button id="page-image-upload" type="button">ছবি আপলোড</button></div><hr><h3>এই পৃষ্ঠায় নতুন তথ্য যোগ</h3><p>সর্বোচ্চ ১০টি তথ্য যোগ করা যায়। নতুন ছবির সঙ্গে উপযুক্ত বর্ণনা লিখুন।</p><label for="page-block-list">নতুন তথ্য</label><select id="page-block-list"></select><button id="page-block-new" type="button">আরও তথ্য যোগ</button><button id="page-block-remove" type="button">বাছাই করা তথ্য সরান</button><div id="page-block-editor" hidden><label for="page-block-title">শিরোনাম</label><input id="page-block-title" maxlength="160"><label for="page-block-body">বিবরণ</label><textarea id="page-block-body" rows="4" maxlength="4000"></textarea><label for="page-block-link">লিংক (ঐচ্ছিক)</label><input id="page-block-link" maxlength="1000"><label for="page-block-image">ছবি (ঐচ্ছিক)</label><input id="page-block-image" readonly><input id="page-block-file" type="file" accept="image/png,image/jpeg,image/webp"><button id="page-block-upload" type="button">ছবি আপলোড</button><button id="page-block-clear" type="button">ছবি সরান</button></div><button id="page-rebase" type="button" hidden>মূল বদলেছে: খসড়া মিলিয়ে নিন</button><div class="row"><button id="page-save" type="button">পৃষ্ঠার খসড়া সংরক্ষণ</button><button id="page-publish" type="button">খসড়া প্রকাশ</button><button id="page-unpublish" type="button">পরিবর্তন বন্ধ</button></div><p id="page-status" role="status" aria-live="polite"></p></div><hr><h2>Night ব্যাকআপ</h2><p>এতে Night-এর আপডেট, সম্পাদিত নোটিশ, শিক্ষক, রুটিন ও পৃষ্ঠার সম্পাদনা এবং তাদের ইতিহাস থাকবে। ছবি ও অন্য সাইটের তথ্য থাকবে না। শুধু সম্পূর্ণ খালি সম্পাদক ডেটাবেসে এবং একই মূল তথ্য থাকলে এটি ফিরিয়ে আনা যায়।</p><button id="export-backup" type="button">ব্যাকআপ ডাউনলোড</button><label for="backup-file">ব্যাকআপ ফাইল</label><input id="backup-file" type="file" accept="application/json,.json"><button id="import-backup" type="button">খালি ডেটাবেসে ফিরিয়ে আনুন</button></section><p><a href="/">সাইটে ফিরে যান</a></p></main></body></html>`;

export async function handleAdmin(request, env) {
  const url = new URL(request.url), path = url.pathname;
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') return json(403, {error:'https_required'});
  if (path === '/night/' && request.method === 'GET') {
    const imageNotice = env.NIGHT_D1_IMAGES === 'enabled'
      ? '<p class="small muted">ছবি D1-এ সংরক্ষিত হবে। GitHub-এ ছবির স্বয়ংক্রিয় ব্যাকআপ এখনো চালু নয়; প্রকাশের আগেও ছবির লিংক জানা থাকলে দেখা যাবে।</p>'
      : '<button id="image-check" type="button">GitHub সংযোগ পরীক্ষা</button><p id="image-check-status" role="status" aria-live="polite"></p>';
    return new Response(ADMIN_HTML.replace('<!-- image-connection-check -->', imageNotice), {headers:{...noStore, 'Content-Type':'text/html; charset=utf-8', 'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'", 'X-Frame-Options':'DENY', 'Referrer-Policy':'no-referrer'}});
  }
  if (!path.startsWith('/api/night/')) return json(404, {error:'not_found'});
  if (!env.CONTENT_DB || !/^[a-f0-9]{64}$/.test(env.ADMIN_PASSWORD_HASH || '')) return json(503, {error:'not_configured'});
  if (!['GET','POST'].includes(request.method)) return json(405, {error:'method'});
  if (request.method === 'POST' && !sameOrigin(request)) return json(403, {error:'origin'});
  try {
    if (path === '/api/night/login-config' && request.method === 'GET') return json(200, loginConfiguration(env));
    if (path === '/api/night/login' && request.method === 'POST') {
      const input = await bodyJson(request);
      const cookie = await login(env, input.password, request.headers.get('CF-Connecting-IP'), undefined, input.username ?? '');
      return json(200, {ok:true}, {'Set-Cookie':cookie});
    }
    if (!await authenticated(env, request)) return json(401, {error:'unauthorized'});
    if (path === '/api/night/session' && request.method === 'GET') return json(200, {ok:true});
    if (path === '/api/night/image-check' && request.method === 'POST') return json(200, await checkImageConnection(env));
    if (path === '/api/night/pages' && request.method === 'GET') {
      const page = url.searchParams.get('path');
      if (!page) return json(200,{pages:await pageList(env,request.url)});
      const base=await pageBaseline(env,request.url,page), item=await currentPage(env.CONTENT_DB,base);
      return json(200,{...item,slots:base.slots.map(({id,type,original})=>({id,type,original}))});
    }
    if (['/api/night/page-save','/api/night/page-publish','/api/night/page-unpublish','/api/night/page-rebase'].includes(path) && request.method === 'POST') {
      const input=await bodyJson(request, 131072);
      const base=await pageBaseline(env,request.url,input.path), id=pageId(base.path);
      if(path.endsWith('/page-unpublish'))return json(200,await unpublish(env.CONTENT_DB,id,'page',input.revision));
      const item=await currentPage(env.CONTENT_DB,base);
      if(path.endsWith('/page-rebase')) {
        if(!item.needsMigration || !item.canRebase)throw new Error('page_source_changed');
        const row=await env.CONTENT_DB.prepare('SELECT draft_json FROM content_documents WHERE id = ? AND kind = ?').bind(id,'page').first();
        if(!row)throw new Error('conflict');
        return json(200,await saveDraft(env.CONTENT_DB,id,'page',rebasePage(JSON.parse(row.draft_json),base),input.revision));
      }
      if(item.needsMigration)throw new Error('page_source_changed');
      if(path.endsWith('/page-publish'))return json(200,await publish(env.CONTENT_DB,id,'page',input.revision));
      const value=validatePage(input.value,base);
      if(input.revision===null)return json(200,await createDraft(env.CONTENT_DB,id,'page',value));
      return json(200,await saveDraft(env.CONTENT_DB,id,'page',value,input.revision));
    }
    if (path === '/api/night/teacher-delete' && request.method === 'POST') {
      const input=await bodyJson(request);
      if (!isNewTeacherId(input.id)) throw new Error('invalid_document');
      return json(200,await deleteUnpublished(env.CONTENT_DB,teacherId(input.id),'teacher',input.revision));
    }
    if (path === '/api/night/teachers' && request.method === 'GET') {
      const bases=await teacherBaseline(env,request.url), id=url.searchParams.get('id');
      if (!id) return json(200,{teachers:[...bases.map(base=>({id:base.id,name:base.value.name,department:base.department})), ...await listNewTeachers(env.CONTENT_DB)]});
      if (isNewTeacherId(id)) {const item=await getNewTeacher(env.CONTENT_DB,id); return item ? json(200,item) : json(404,{error:'not_found'});}
      const base=bases.find(item=>item.id===id); if (!base) return json(404,{error:'not_found'});
      return json(200,await getTeacher(env.CONTENT_DB,base));
    }
    if (['/api/night/teacher-save','/api/night/teacher-publish','/api/night/teacher-unpublish'].includes(path) && request.method === 'POST') {
      const input=await bodyJson(request);
      if (path.endsWith('/teacher-save') && input.id === null && input.revision === null) {
        const value=validateNewTeacher(input.value), id='new-'+crypto.randomUUID();
        return json(200,{...(await createDraft(env.CONTENT_DB,teacherId(id),'teacher',value)), teacherId:id});
      }
      if (isNewTeacherId(input.id)) {
        const id=teacherId(input.id);
        if (path.endsWith('/teacher-unpublish')) return json(200,await unpublish(env.CONTENT_DB,id,'teacher',input.revision));
        const item=await getNewTeacher(env.CONTENT_DB,input.id);
        if (!item) return json(404,{error:'not_found'});
        if (path.endsWith('/teacher-publish')) return json(200,await publish(env.CONTENT_DB,id,'teacher',input.revision));
        return json(200,await saveDraft(env.CONTENT_DB,id,'teacher',validateNewTeacher(input.value),input.revision));
      }
      const base=(await teacherBaseline(env,request.url)).find(item=>item.id===input.id);
      if (!base) throw new Error('invalid_document');
      const id=teacherId(base.id);
      if (path.endsWith('/teacher-unpublish')) return json(200,await unpublish(env.CONTENT_DB,id,'teacher',input.revision));
      if ((await getTeacher(env.CONTENT_DB,base)).needsMigration) throw new Error('routine_source_changed');
      if (path.endsWith('/teacher-publish')) return json(200,await publish(env.CONTENT_DB,id,'teacher',input.revision));
      const value=validateTeacher(input.value,base);
      return json(200,input.revision===null ? await createDraft(env.CONTENT_DB,id,'teacher',value) : await saveDraft(env.CONTENT_DB,id,'teacher',value,input.revision));
    }
    if (path === '/api/night/existing-notices' && request.method === 'GET') {
      const bases = await noticeBaseline(env, request.url);
      const id = url.searchParams.get('id');
      if (!id) return json(200, {notices:bases.map(base => ({id:base.id,title:base.value.title}))});
      const base = bases.find(item => item.id === id);
      if (!base) return json(404, {error:'not_found'});
      return json(200, await getStaticNotice(env.CONTENT_DB,base));
    }
    if (['/api/night/existing-save','/api/night/existing-publish','/api/night/existing-unpublish'].includes(path) && request.method === 'POST') {
      const input = await bodyJson(request);
      const base = (await noticeBaseline(env,request.url)).find(item => item.id === input.id);
      if (!base) throw new Error('invalid_document');
      const id = staticNoticeId(base.id);
      if (path.endsWith('/existing-unpublish')) return json(200,await unpublish(env.CONTENT_DB,id,'site',input.revision));
      if ((await getStaticNotice(env.CONTENT_DB,base)).needsMigration) throw new Error('routine_source_changed');
      if (path.endsWith('/existing-publish')) return json(200,await publish(env.CONTENT_DB,id,'site',input.revision));
      const value=validateStaticNotice(input.value,base);
      return json(200,input.revision === null ? await createDraft(env.CONTENT_DB,id,'site',value) : await saveDraft(env.CONTENT_DB,id,'site',value,input.revision));
    }
    if (path === '/api/night/routine' && request.method === 'GET') {
      const baseline = await routineBaseline(env, request.url);
      return json(200, await currentRoutine(env.CONTENT_DB, baseline));
    }
    if (path === '/api/night/routine-save' && request.method === 'POST') {
      const input = await bodyJson(request, 100000);
      const baseline = await routineBaseline(env, request.url);
      const current = await currentRoutine(env.CONTENT_DB, baseline);
      if (current.needsMigration) throw new Error('routine_source_changed');
      // Old clients do not send times. Preserve the current draft rather than
      // silently reverting an administrator's edits after a deployment.
      const value = validateRoutine({...input.value, times:input.value?.times === undefined ? current.times : input.value.times}, baseline);
      if (input.revision === null) return json(200, await createDraft(env.CONTENT_DB, ROUTINE_ID, 'routine', value));
      return json(200, await saveDraft(env.CONTENT_DB, ROUTINE_ID, 'routine', value, input.revision));
    }
    if (path === '/api/night/routine-publish' && request.method === 'POST') {
      const input = await bodyJson(request);
      // A stale baseline must never be published after the source changes.
      if ((await currentRoutine(env.CONTENT_DB, await routineBaseline(env, request.url))).needsMigration) throw new Error('routine_source_changed');
      return json(200, await publish(env.CONTENT_DB, ROUTINE_ID, 'routine', input.revision));
    }
    if (path === '/api/night/routine-unpublish' && request.method === 'POST') {
      const input = await bodyJson(request);
      return json(200, await unpublish(env.CONTENT_DB, ROUTINE_ID, 'routine', input.revision));
    }
    if (path === '/api/night/logout' && request.method === 'POST') return json(200, {ok:true}, {'Set-Cookie':await logout(env, request)});
    // Backup tooling remains experimental and unavailable until D1 images have
    // been explicitly enabled after migration. Same-origin/auth checks apply.
    if (env.NIGHT_D1_IMAGES === 'enabled' && path === '/api/night/image-inventory' && request.method === 'GET') {
      return json(200, await listNightImages(env.CONTENT_DB, url.searchParams.get('after') || ''));
    }
    if (env.NIGHT_D1_IMAGES === 'enabled' && path === '/api/night/image-backup' && request.method === 'GET') {
      const image = await verifiedNightImage(env.CONTENT_DB, url.searchParams.get('url') || '');
      if (!image) return json(404, {error:'not_found'});
      return new Response(image.bytes, {headers:{...noStore, 'Content-Type':'application/octet-stream', 'Content-Length':String(image.bytes.length), 'Content-Disposition':`attachment; filename="${image.id}"`, 'X-Night-SHA256':image.sha256, 'X-Night-Image-Type':image.mime, 'X-Night-Created':image.createdAt}});
    }
    if (env.NIGHT_D1_IMAGES === 'enabled' && path === '/api/night/restore-image' && request.method === 'POST') {
      const bytes=await readBytes(request, 512 * 1024);
      return json(200, await restoreNightImage(env.CONTENT_DB, bytes, {id:request.headers.get('X-Night-Image-Id'),sha256:request.headers.get('X-Night-SHA256'),createdAt:request.headers.get('X-Night-Created')}));
    }
    if (path === '/api/night/backup' && request.method === 'GET') return json(200, await exportNoticeBackup(env.CONTENT_DB));
    if (path === '/api/night/restore-backup' && request.method === 'POST') {
      const backup = await bodyJson(request, 1024 * 1024);
      const hasRoutine = Array.isArray(backup?.documents) && backup.documents.some(d => d?.id === ROUTINE_ID);
      const baseline = hasRoutine ? await routineBaseline(env, request.url) : null;
      const hasExisting = Array.isArray(backup?.documents) && backup.documents.some(d => typeof d?.id === 'string' && d.id.startsWith('site/notice/'));
      const bases = hasExisting ? await noticeBaseline(env,request.url) : [];
      const hasTeachers = Array.isArray(backup?.documents) && backup.documents.some(d => typeof d?.id === 'string' && d.id.startsWith('teacher/'));
      const teachers = hasTeachers ? await teacherBaseline(env,request.url) : [];
      if (!Array.isArray(backup?.documents) || backup.documents.length > 401) throw new Error('invalid_backup');
      const needsPages = backup.documents.some(d => typeof d?.id === 'string' && d.id.startsWith('page/'));
      const pages = needsPages ? await pageRestoreBaselines(env,request.url) : new Map();
      return json(200, await restoreNoticeBackup(env.CONTENT_DB, backup, notice, value => validateRoutine(value, baseline), (value,id) => {
        const base = bases.find(item => staticNoticeId(item.id) === id);
        if (!base) throw new Error('invalid_backup');
        return validateStaticNotice(value,base);
      }, (value,id) => {
        if (isNewTeacherId(id.slice('teacher/'.length))) return validateNewTeacher(value);
        const base=teachers.find(item=>teacherId(item.id)===id);
        if (!base) throw new Error('invalid_backup');
        return validateTeacher(value,base);
      }, (value,id) => {
        const base=pages.get(id); if(!base)throw new Error('invalid_backup'); return validatePage(value,base);
      }, validatePageHistory));
    }
    if (path === '/api/night/documents' && request.method === 'GET') {
      const rows = await env.CONTENT_DB.prepare("SELECT id, draft_json, revision, published_at FROM content_documents WHERE kind = 'notice' ORDER BY updated_at DESC LIMIT 100").all();
      return json(200, {documents:rows.results.map(r => ({id:r.id, draft:JSON.parse(r.draft_json), revision:r.revision, publishedAt:r.published_at}))});
    }
    if (path === '/api/night/history' && request.method === 'GET') {
      const id = url.searchParams.get('id');
      if (!/^notice\/[0-9a-f-]{36}$/.test(id || '')) throw new Error('invalid_document');
      const rows = await env.CONTENT_DB.prepare('SELECT revision, recorded_at FROM content_revisions WHERE document_id = ? ORDER BY revision DESC LIMIT 100').bind(id).all();
      return json(200, {history:rows.results});
    }
    if (path === '/api/night/restore' && request.method === 'POST') {
      const input = await bodyJson(request);
      if (typeof input.id !== 'string' || !/^notice\/[0-9a-f-]{36}$/.test(input.id) || !Number.isSafeInteger(input.historyRevision) || input.historyRevision < 0) throw new Error('invalid_document');
      const row = await env.CONTENT_DB.prepare('SELECT content_json FROM content_revisions WHERE document_id = ? AND revision = ?').bind(input.id, input.historyRevision).first();
      if (!row) return json(404, {error:'not_found'});
      let value; try { value = notice(JSON.parse(row.content_json)); } catch { throw new Error('invalid_document'); }
      return json(200, await saveDraft(env.CONTENT_DB, input.id, 'notice', value, input.revision));
    }
    if (path === '/api/night/save' && request.method === 'POST') {
      const input = await bodyJson(request);
      if (input.id === null) {
        return json(200, await createDraft(env.CONTENT_DB, 'notice/' + crypto.randomUUID(), 'notice', notice(input.value)));
      }
      if (typeof input.id !== 'string' || !/^notice\/[0-9a-f-]{36}$/.test(input.id)) throw new Error('invalid_document');
      let value = input.value;
      // Old cached clients lack the optional expiry field. Preserve the stored
      // value rather than silently clearing it; revision checks still apply.
      if (value && typeof value === 'object' && !Array.isArray(value) && !Object.hasOwn(value,'expiresOn')) {
        const row=await env.CONTENT_DB.prepare("SELECT draft_json FROM content_documents WHERE id = ? AND kind = 'notice'").bind(input.id).first();
        if (row) {
          let stored; try { stored=JSON.parse(row.draft_json); } catch { throw new Error('invalid_document'); }
          if (Object.hasOwn(stored,'expiresOn')) value={...value,expiresOn:stored.expiresOn};
        }
      }
      return json(200, await saveDraft(env.CONTENT_DB, input.id, 'notice', notice(value), input.revision));
    }
    if (path === '/api/night/delete' && request.method === 'POST') {
      const input=await bodyJson(request);
      if (typeof input.id !== 'string' || !/^notice\/[0-9a-f-]{36}$/.test(input.id)) throw new Error('invalid_document');
      return json(200,await deleteUnpublished(env.CONTENT_DB,input.id,'notice',input.revision));
    }
    if ((path === '/api/night/publish' || path === '/api/night/unpublish') && request.method === 'POST') {
      const input = await bodyJson(request);
      if (typeof input.id !== 'string' || !/^notice\/[0-9a-f-]{36}$/.test(input.id)) throw new Error('invalid_document');
      const action = path.endsWith('/unpublish') ? unpublish : publish;
      return json(200, await action(env.CONTENT_DB, input.id, 'notice', input.revision));
    }
    if (path === '/api/night/upload' && request.method === 'POST') {
      const bytes = await readBytes(request, 512 * 1024);
      return json(200, env.NIGHT_D1_IMAGES === 'enabled' ? await putNightImage(env.CONTENT_DB, bytes) : await uploadImage(env, bytes));
    }
    return json(404, {error:'not_found'});
  } catch (error) {
    const code = error && error.message;
    if (code === 'rate_limited') return json(429, {error:code});
    if (code === 'admin_not_configured') return json(503, {error:'not_configured'});
    if (code === 'invalid_credentials') return json(401, {error:code});
    if (code === 'image_corrupt') return json(409, {error:code});
    if (code === 'image_storage_full') return json(409, {error:code});
    if (code === 'conflict' || code === 'routine_source_changed' || code === 'page_source_changed') return json(409, {error:code});
    if (['invalid_request','invalid_document','invalid_revision','invalid_image','invalid_backup','backup_too_large'].includes(code)) return json(400, {error:code});
    if (code === 'github_request_failed') return json(502, {error:'github_upload_failed'});
    if (['image_storage_not_configured','invalid_app_key'].includes(code)) return json(503, {error:'image_storage_not_configured'});
    return json(502, {error:'operation_failed'});
  }
}
