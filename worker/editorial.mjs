import {editorialLink} from './editorial-links.mjs';
import {isEditorialImage} from './image-links.mjs';
import {noticeHasExpired} from './notice-expiry.mjs';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const sql="SELECT published_json FROM content_documents WHERE kind = 'notice' AND published_json IS NOT NULL ORDER BY published_at DESC, id DESC LIMIT 100";
function visibleUpdates(rows) {
  const items = [], now = Date.now();
  for (const row of rows) {
    let data; try { data = JSON.parse(row.published_json); } catch { continue; }
    if (!data || typeof data.title !== 'string' || typeof data.body !== 'string' || !data.title.trim() || !data.body.trim() || data.title.length > 160 || data.body.length > 4000) continue;
    try { if (noticeHasExpired(data.expiresOn,now)) continue; } catch { continue; }
    const image = typeof data.image === 'string' && isEditorialImage(data.image) ? data.image : '';
    const link = editorialLink(data.link) || '';
    items.push({title:data.title,body:data.body,image,link});
    if (items.length === 30) break;
  }
  return items;
}
async function loadUpdates(db) {
  const result=await db.prepare(sql).all();
  return visibleUpdates(result.results || []);
}
function render(items) {
  if (!items.length) return '';
  const cards=items.map(data=>{
    const image = data.image ? `<img src="${escape(data.image)}" alt="" loading="lazy" style="display:block;max-width:100%;height:auto;margin-top:12px">` : '';
    const link = data.link ? `<p><a href="${escape(data.link)}" rel="noopener noreferrer">বিস্তারিত দেখুন</a></p>` : '';
    return `<article class="card"><h3 style="font-size:1.05rem">${escape(data.title)}</h3><p style="white-space:pre-wrap">${escape(data.body)}</p>${image}${link}</article>`;
  }).join('');
  return `<section aria-label="সাইটের প্রকাশিত আপডেট" class="stack" style="--stack-gap:12px;margin:14px 0"><p class="small muted">সাইট টিমের প্রকাশিত আপডেট; কলেজের আনুষ্ঠানিক বিজ্ঞপ্তির বিকল্প নয়।</p>${cards}</section>`;
}
// Only public, validated, non-expired published updates are exposed. Never
// return D1 errors, drafts, revisions, usernames or other administrative data.
export async function publicLiveUpdates(request, env) {
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  if(request.method!=='GET')return new Response(null,{status:405,headers:{...headers,Allow:'GET'}});
  if(!env.CONTENT_DB)return Response.json({error:'unavailable'},{status:503,headers});
  try{return Response.json({updates:await loadUpdates(env.CONTENT_DB)},{headers});}
  catch{return Response.json({error:'unavailable'},{status:503,headers});}
}
export async function addEditorial(response, env, request) {
  const path = new URL(request.url).pathname;
  if (!env.CONTENT_DB || request.method !== 'GET' || !['/', '/notices/'].includes(path) || response.status !== 200 || !(response.headers.get('Content-Type') || '').includes('text/html')) return response;
  const html = await response.text();
  if (!html.includes('<!-- editorial-updates -->')) return new Response(html, response);
  let updates;
  try { updates = render(await loadUpdates(env.CONTENT_DB)); }
  catch (_) { updates = '<p class="small muted" role="status">নতুন অনলাইন আপডেট এই মুহূর্তে দেখানো যাচ্ছে না। পরে আবার চেষ্টা করুন।</p>'; }
  const headers = new Headers(response.headers);
  for (const name of ['ETag','Last-Modified','Content-Length','Content-Encoding','Content-Range']) headers.delete(name);
  headers.set('Cache-Control', 'no-store');
  const body=html.replace('<!-- editorial-updates -->', `<div data-night-live-updates>${updates}</div>`);
  // This small module touches only the dedicated non-interactive update region;
  // other widgets, input, focus, offline HTML and page scripts are not replaced.
  const out=body.includes('</body>') ? body.replace('</body>','<script src="/assets/js/night-live-v1.js" defer></script></body>') : body;
  return new Response(out, {status:response.status, statusText:response.statusText, headers});
}
