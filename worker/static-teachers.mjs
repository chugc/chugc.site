// Experimental, source-versioned updates to existing teacher cards.
const ID = /^[a-z0-9-]{1,80}$/;
const NEW_ID = /^new-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const isNewTeacherId = id => typeof id === 'string' && NEW_ID.test(id);
export const teacherDepartments = Object.freeze({bangla:'বাংলা বিভাগ', english:'ইংরেজি বিভাগ', science:'বিজ্ঞান বিভাগ', humanities:'মানবিক বিভাগ', commerce:'ব্যবসায় শিক্ষা বিভাগ'});
import {isEditorialImage} from './image-links.mjs';
const hex = bytes => [...bytes].map(x=>x.toString(16).padStart(2,'0')).join('');
const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const teacherId = id => 'teacher/' + id;
export async function teacherBaseline(env,url) {
  const res=await env.ASSETS.fetch(new Request(new URL('/assets/data/site-teachers.json',url)));
  if (!res.ok) throw new Error('teacher_unavailable');
  const raw=await res.text(); if (raw.length>100000) throw new Error('teacher_unavailable');
  const items=JSON.parse(raw); if (!Array.isArray(items) || items.length>100) throw new Error('teacher_unavailable');
  const seen=new Set(), bases=[];
  for (const entry of items) {
    if (!entry || !ID.test(entry.id || '') || seen.has(entry.id) || !entry.teacher) throw new Error('teacher_unavailable');
    seen.add(entry.id);
    const hash=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(entry)))));
    const t=entry.teacher;
    bases.push({id:entry.id,hash,department:entry.department || 'অধ্যক্ষ',value:{name:t.name,post:t.post,phone:t.phone || '',photo:t.photo || ''}});
  }
  return bases;
}
export function validateTeacher(value, base) {
  if (!value || !base || value.baseline!==base.hash) throw new Error('invalid_document');
  for (const [field,max] of [['name',160],['post',160]]) {
    if (typeof value[field]!=='string' || !value[field].trim() || value[field].length>max || /[\u0000-\u001f\u007f]/.test(value[field])) throw new Error('invalid_document');
  }
  if (typeof value.phone!=='string' || (value.phone && !/^\+?[0-9]{5,16}$/.test(value.phone))) throw new Error('invalid_document');
  if (typeof value.photo!=='string' || (value.photo && value.photo!==base.value.photo && !isEditorialImage(value.photo))) throw new Error('invalid_document');
  return {baseline:base.hash,name:value.name.trim(),post:value.post.trim(),phone:value.phone,photo:value.photo};
}
// New teachers are independent of source baselines and explicitly versioned.
export function validateNewTeacher(value) {
  if (!value || value.type !== 'new-v1' || !Object.hasOwn(teacherDepartments, value.department)) throw new Error('invalid_document');
  for (const field of ['name','post']) {
    if (typeof value[field] !== 'string' || !value[field].trim() || value[field].length > 160 || /[\u0000-\u001f\u007f]/.test(value[field])) throw new Error('invalid_document');
  }
  if (typeof value.phone !== 'string' || (value.phone && !/^\+?[0-9]{5,16}$/.test(value.phone))) throw new Error('invalid_document');
  if (typeof value.photo !== 'string' || (value.photo && !isEditorialImage(value.photo))) throw new Error('invalid_document');
  return {type:'new-v1', department:value.department, name:value.name.trim(), post:value.post.trim(), phone:value.phone, photo:value.photo};
}
export async function getNewTeacher(db,id) {
  if (!isNewTeacherId(id)) throw new Error('invalid_document');
  const row=await db.prepare('SELECT draft_json, revision, published_at FROM content_documents WHERE id = ? AND kind = ?').bind(teacherId(id),'teacher').first();
  if (!row) return null;
  return {id, value:validateNewTeacher(JSON.parse(row.draft_json)), revision:row.revision, publishedAt:row.published_at, isNew:true};
}
export async function listNewTeachers(db) {
  const rows=(await db.prepare("SELECT id, draft_json FROM content_documents WHERE kind = 'teacher' AND id LIKE 'teacher/new-%' LIMIT 101").all()).results;
  if (rows.length>100) throw new Error('teacher_unavailable');
  return rows.map(row => {
    const id=row.id.slice('teacher/'.length);
    if (!isNewTeacherId(id)) throw new Error('teacher_unavailable');
    const value=validateNewTeacher(JSON.parse(row.draft_json));
    return {id, name:value.name, department:teacherDepartments[value.department], isNew:true};
  });
}
export async function getTeacher(db,base) {
  const row=await db.prepare('SELECT draft_json, revision, published_at FROM content_documents WHERE id = ? AND kind = ?').bind(teacherId(base.id),'teacher').first();
  if (!row) return {id:base.id,value:{baseline:base.hash,...base.value},revision:null,publishedAt:null};
  try {return {id:base.id,value:validateTeacher(JSON.parse(row.draft_json),base),revision:row.revision,publishedAt:row.published_at,needsMigration:false};}
  catch {return {id:base.id,value:{baseline:base.hash,...base.value},revision:row.revision,publishedAt:row.published_at,needsMigration:true};}
}
function render(value,id,type) {
  if (type==='summary') return `<p class="tiny" style="margin-top:8px"><strong>${escape(value.name)}</strong><br>${escape(value.post)}</p>`;
  const principal=id==='principal', dial=/^0\d{10}$/.test(value.phone) ? '+88'+value.phone : value.phone;
  return `<div class="teacher${principal ? ' teacher--principal' : ''}">${value.photo ? `<img src="${escape(value.photo)}" alt="${escape(value.name)}" width="${principal ? 92 : 62}" height="${principal ? 92 : 62}" loading="lazy">` : ''}<div><div class="teacher__name">${escape(value.name)}</div><div class="teacher__post">${escape(value.post)}</div>${dial ? `<a class="teacher__tel" href="tel:${escape(dial)}"><span dir="ltr">${escape(value.phone)}</span></a>` : ''}</div></div>`;
}
export async function addTeachers(response,env,request) {
  const path=new URL(request.url).pathname;
  if (!env.CONTENT_DB || request.method!=='GET' || !(path === '/' || path === '/index.html' || path.startsWith('/academics/') || path.startsWith('/teachers/') || path.startsWith('/departments/') || path.startsWith('/subjects/') || path.startsWith('/about/governance/')) || response.status!==200 || !(response.headers.get('content-type')||'').includes('text/html')) return response;
  const originalHtml=await response.text();
  const html=originalHtml.replace(/<!-- new-teachers:([a-z]+):(card|summary) -->/g, (marker, dept, type) => `<!-- new-teachers:${dept}:${type}:start -->${marker}<!-- new-teachers:${dept}:${type}:end -->`).replaceAll('<!-- teacher-editorial-status -->','<!-- teacher-status:start --><!-- teacher-editorial-status --><!-- teacher-status:end -->');
  if (!html.includes('<!-- teacher:') && !html.includes('<!-- new-teachers:') && !html.includes('data-teacher-count=')) return new Response(html,response);
  const headers=new Headers(response.headers); for (const name of ['ETag','Last-Modified','Content-Length','Content-Encoding','Content-Range']) headers.delete(name);
  headers.set('Cache-Control','no-store');
  try {
    const rows=(await env.CONTENT_DB.prepare("SELECT id, published_json FROM content_documents WHERE kind = 'teacher' AND published_json IS NOT NULL LIMIT 101").all()).results;
    if (!rows.length) return new Response(html,{status:response.status,headers});
    if (rows.length>100) throw new Error('teacher_unavailable');
    const bases=await teacherBaseline(env,request.url), byId=new Map(bases.map(base=>[teacherId(base.id),base]));
    let out=html, stale=false, changed=false;
    const added = Object.fromEntries(Object.keys(teacherDepartments).map(id => [id, []]));
    for (const row of rows) {
      const shortId=row.id.slice('teacher/'.length);
      if (isNewTeacherId(shortId)) {
        try {const value=validateNewTeacher(JSON.parse(row.published_json)); added[value.department].push({id:shortId,value});}
        catch {stale=true;}
        continue;
      }
      const base=byId.get(row.id); if (!base) {stale=true;continue;}
      let value; try {value=validateTeacher(JSON.parse(row.published_json),base);} catch {stale=true;continue;}
      for (const type of ['card','summary']) {
        const start=`<!-- teacher:${base.id}:${type}:start -->`, end=`<!-- teacher:${base.id}:${type}:end -->`;
        let from=out.indexOf(start), guard=0;
        while (from!==-1 && guard++<100) {
          const to=out.indexOf(end,from+start.length); if (to<0) throw new Error('teacher_mismatch');
          const replacement=start+render(value,base.id,type)+end;
          out=out.slice(0,from)+replacement+out.slice(to+end.length);
          changed=true; from=out.indexOf(start,from+replacement.length);
        }
      }
    }
    const counts=Object.fromEntries(Object.entries(added).map(([id,values])=>[id,values.length]));
    const total=Object.values(counts).reduce((a,b)=>a+b,0);
    if (total) {
      if (out.includes('data-teacher-count=')) changed=true;
      for (const [dept,values] of Object.entries(added)) {
        for (const type of ['card','summary']) {
          const marker=`<!-- new-teachers:${dept}:${type} -->`;
          if (values.length && out.includes(marker)) {out=out.replaceAll(marker, values.map(x=>render(x.value,x.id,type)).join('')+marker); changed=true;}
        }
      }
      const bn = n => String(n).replace(/[0-9]/g,c=>'০১২৩৪৫৬৭৮৯'[Number(c)]);
      out=out.replace(/(<span data-teacher-count="(total|bangla|english|science|humanities|commerce)" data-base-count="(\d+)">)[^<]*(<\/span>)/g,
        (whole,start,id,base,end)=>start+bn(Number(base)+(id==='total'?total:counts[id]))+end);
    }
    if (stale) headers.set('X-Night-Live-Error','1');
    const status=stale ? 'কিছু সম্পাদিত শিক্ষক তথ্য দেখানো যাচ্ছে না; উৎসের পুরোনো তথ্য থাকতে পারে।' : changed ? 'শিক্ষক পরিচিতিতে সাইট টিমের পরিবর্তন দেখানো হচ্ছে; পরিষদের পুরোনো তালিকা আলাদা। কলেজে তথ্য যাচাই করুন।' : '';
    if (status) out=out.replace('<!-- teacher-editorial-status -->',`<p class="small muted" role="status">${status}</p>`);
    return new Response(out,{status:response.status,headers});
  } catch {
    headers.set('X-Night-Live-Error','1');
    const out=html.replace('<!-- teacher-editorial-status -->','<p class="small muted" role="status">সম্পাদিত শিক্ষক তথ্য দেখানো যাচ্ছে না; পুরোনো উৎসের তথ্য থাকতে পারে।</p>');
    return new Response(out,{status:response.status,headers});
  }
}
