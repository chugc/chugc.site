// Existing generated notices are edited as versioned overrides, never in-place.
import {editorialLink} from './editorial-links.mjs';
const hex = bytes => [...bytes].map(x=>x.toString(16).padStart(2,'0')).join('');
const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idPattern = /^[a-z0-9-]{1,80}$/;
export const staticNoticeId = id => 'site/notice/' + id;

export async function noticeBaseline(env, url) {
  const res = await env.ASSETS.fetch(new Request(new URL('/assets/data/site-notices.json',url)));
  if (!res.ok) throw new Error('notice_unavailable');
  const text=await res.text(); if (text.length > 100000) throw new Error('notice_unavailable');
  const items=JSON.parse(text);
  if (!Array.isArray(items) || items.length > 100) throw new Error('notice_unavailable');
  const result=[]; const seen=new Set();
  for (const item of items) {
    if (!item || !idPattern.test(item.id || '') || seen.has(item.id)) throw new Error('notice_unavailable');
    seen.add(item.id);
    const hash=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(item)))));
    result.push({id:item.id, hash, value:{title:item.titleBn, body:item.bodyBn, date:item.dateBn, tag:item.tag, link:item.href, hidden:false}});
  }
  return result;
}
export function validateStaticNotice(value, baseline) {
  if (!value || value.baseline !== baseline.hash || typeof value.hidden !== 'boolean') throw new Error('invalid_document');
  for (const [field,max] of [['title',160],['body',4000],['date',80],['tag',80]]) {
    const invalidControl = field === 'body' ? /[\u0000-\u0008\u000b-\u001f\u007f]/ : /[\u0000-\u001f\u007f]/;
    if (typeof value[field] !== 'string' || !value[field].trim() || value[field].length > max || invalidControl.test(value[field])) throw new Error('invalid_document');
  }
  const link=editorialLink(value.link); if (link===null || !link) throw new Error('invalid_document');
  return {baseline:baseline.hash, title:value.title.trim(), body:value.body.trim(), date:value.date.trim(), tag:value.tag.trim(), link, hidden:value.hidden};
}
export async function getStaticNotice(db, base) {
  const row=await db.prepare('SELECT draft_json, revision, published_at FROM content_documents WHERE id = ? AND kind = ?').bind(staticNoticeId(base.id),'site').first();
  if (!row) return {id:base.id,value:{baseline:base.hash,...base.value},revision:null,publishedAt:null};
  try { return {id:base.id,value:validateStaticNotice(JSON.parse(row.draft_json),base),revision:row.revision,publishedAt:row.published_at,needsMigration:false}; }
  catch { return {id:base.id,value:{baseline:base.hash,...base.value},revision:row.revision,publishedAt:row.published_at,needsMigration:true}; }
}
function render(value) {
  if (value.hidden) return '';
  const parts=value.date.split(' '), day=parts.shift();
  return `<a class="notice" href="${escape(value.link)}"><span class="notice__date"><b class="bn-num">${escape(day)}</b>${escape(parts.join(' '))}</span><span><span class="tag">${escape(value.tag)}</span><h3>${escape(value.title)}</h3><p style="white-space:pre-wrap">${escape(value.body)}</p></span><span class="notice__go" aria-hidden="true">→</span></a>`;
}
export async function addStaticNotices(response,env,request) {
  const path=new URL(request.url).pathname;
  const page=path.endsWith('/index.html') ? path.slice(0,-'index.html'.length) : path;
  if (!env.CONTENT_DB || request.method!=='GET' || !['/','/notices/'].includes(page) || response.status!==200 || !(response.headers.get('content-type')||'').includes('text/html')) return response;
  const html=await response.text(), headers=new Headers(response.headers);
  for (const name of ['ETag','Last-Modified','Content-Length','Content-Encoding','Content-Range']) headers.delete(name);
  headers.set('Cache-Control','no-store');
  try {
    const rows=(await env.CONTENT_DB.prepare("SELECT id, published_json FROM content_documents WHERE kind = 'site' AND id LIKE 'site/notice/%' AND published_json IS NOT NULL LIMIT 101").all()).results;
    if (!rows.length) return new Response(html,{status:response.status,headers});
    if (rows.length>100) throw new Error('notice_unavailable');
    const bases=await noticeBaseline(env,request.url), byId=new Map(bases.map(base=>[staticNoticeId(base.id),base]));
    let out=html, stale=false;
    for (const row of rows) {
      const base=byId.get(row.id); if (!base) {stale=true; continue;}
      let value; try { value=validateStaticNotice(JSON.parse(row.published_json),base); } catch {stale=true; continue;}
      const start=`<!-- static-notice:${base.id}:start -->`, end=`<!-- static-notice:${base.id}:end -->`;
      const from=out.indexOf(start), to=out.indexOf(end,from+start.length);
      if (from===-1 || to===-1) continue; // Some pages intentionally show a subset.
      out=out.slice(0,from)+start+render(value)+end+out.slice(to+end.length);
    }
    if (stale) headers.set('X-Night-Live-Error','1');
    if (stale) out=out.replace('<!-- editorial-updates -->','<p role="status" class="small muted">কিছু সম্পাদিত তথ্য দেখানো যাচ্ছে না; পুরোনো উৎসের তথ্য থাকতে পারে।</p><!-- editorial-updates -->');
    return new Response(out,{status:response.status,headers});
  } catch {
    headers.set('X-Night-Live-Error','1');
    const fallback=html.replace('<!-- editorial-updates -->','<p role="status" class="small muted">সম্পাদিত তথ্য এখন দেখানো যাচ্ছে না; পুরোনো উৎসের তথ্য থাকতে পারে।</p><!-- editorial-updates -->');
    return new Response(fallback,{status:response.status,headers});
  }
}
