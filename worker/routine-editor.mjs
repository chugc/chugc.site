// Experimental subject-cell editor. Original source remains the offline fallback.
const ID = 'routine/weekly';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hex = bytes => [...bytes].map(x => x.toString(16).padStart(2,'0')).join('');

export async function routineBaseline(env, requestUrl) {
  const response = await env.ASSETS.fetch(new Request(new URL('/assets/data/class-routine.json', requestUrl)));
  if (!response.ok) throw new Error('routine_unavailable');
  const raw = await response.text();
  if (raw.length > 100000) throw new Error('routine_unavailable');
  const source = JSON.parse(raw), cells = [];
  if (!Array.isArray(source.periods) || source.periods.length < 7 || source.periods.slice(0,7).some(x=>typeof x !== 'string' || !x.trim() || x.length > 40)) throw new Error('routine_unavailable');
  const times=source.periods.slice(0,7).map(value=>value.replaceAll(':','.').replace('-', '–').replace(/[0-9]/g,c=>'০১২৩৪৫৬৭৮৯'[Number(c)]));
  if (!Array.isArray(source.days) || !source.days.length) throw new Error('routine_unavailable');
  source.days.forEach((day, di) => day.classes.forEach((grade, gi) => grade.departments.forEach((department, pi) => department.periods.forEach((subject, si) => {
    cells.push({key:`${di}-${gi}-${pi}-${si}`, day:day.day, grade:grade.grade, department:department.name, period:si + 1, subject});
  }))));
  if (!cells.length || cells.length > 1000 || cells.some(c => typeof c.subject !== 'string')) throw new Error('routine_unavailable');
  const hash = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))));
  return {hash, cells, times};
}
export function validateRoutine(value, baseline) {
  if (!value || value.baseline !== baseline.hash || !Array.isArray(value.values) || value.values.length !== baseline.cells.length ||
      value.values.some(v => typeof v !== 'string' || v.length > 120 || /[\u0000-\u001f\u007f]/.test(v))) throw new Error('invalid_document');
  if (value.times !== undefined && (!Array.isArray(value.times) || value.times.length !== baseline.times.length ||
      value.times.some(v=>typeof v !== 'string' || !v.trim() || v.length > 40 || /[\u0000-\u001f\u007f]/.test(v)))) throw new Error('invalid_document');
  return {baseline:baseline.hash, values:value.values.map(v => v.trim()), ...(value.times === undefined ? {} : {times:value.times.map(v=>v.trim())})};
}
export async function currentRoutine(db, baseline) {
  const row = await db.prepare('SELECT draft_json, revision, published_at FROM content_documents WHERE id = ? AND kind = ?').bind(ID,'routine').first();
  if (!row) return {baseline:baseline.hash, cells:baseline.cells, values:baseline.cells.map(c => c.subject), times:baseline.times.slice(), revision:null, publishedAt:null};
  let draft;
  try { draft = validateRoutine(JSON.parse(row.draft_json), baseline); }
  catch (_) {
    // Preserve the old draft and let the operator unpublish it; never silently
    // replace it with a different source routine.
    return {baseline:baseline.hash, cells:baseline.cells, values:baseline.cells.map(c => c.subject), times:baseline.times.slice(), revision:row.revision, publishedAt:row.published_at, needsMigration:true};
  }
  return {baseline:baseline.hash, cells:baseline.cells, values:draft.values, times:(draft.times || baseline.times).slice(), revision:row.revision, publishedAt:row.published_at, needsMigration:false};
}
export async function addRoutine(response, env, request) {
  const path = new URL(request.url).pathname;
  const page = path.endsWith('/index.html') ? path.slice(0, -'index.html'.length) : path;
  if (!env.CONTENT_DB || request.method !== 'GET' || !['/routine/', '/departments/science/', '/departments/humanities/', '/departments/commerce/'].includes(page) || response.status !== 200 || !(response.headers.get('content-type') || '').includes('text/html')) return response;
  const sourceHtml = await response.text();
  const html = sourceHtml.replace('<!-- routine-editorial-status -->','<!-- routine-status:start --><!-- routine-editorial-status --><!-- routine-status:end -->');
  const headers = new Headers(response.headers);
  for (const name of ['ETag','Last-Modified','Content-Length','Content-Encoding','Content-Range']) headers.delete(name);
  headers.set('Cache-Control','no-store');
  let result = html;
  try {
    const row = await env.CONTENT_DB.prepare('SELECT published_json FROM content_documents WHERE id = ? AND kind = ?').bind(ID,'routine').first();
    if (row && row.published_json) {
      const baseline = await routineBaseline(env, request.url);
      const value = validateRoutine(JSON.parse(row.published_json), baseline);
      const values = new Map(baseline.cells.map((cell,i) => [cell.key,value.values[i]]));
      const counts = new Map();
      result = html.replace(/(<span data-routine-cell="(\d+-\d+-\d+-\d+)">)[\s\S]*?(<\/span>)/g, (whole, open, key, close) => {
        if (!values.has(key)) throw new Error('routine_mismatch');
        counts.set(key, (counts.get(key) || 0) + 1);
        return open + escape(values.get(key)) + close;
      });
      if (values.size !== counts.size || [...counts.values()].some(n => n < (page === '/routine/' ? 2 : 1))) throw new Error('routine_mismatch');
      const times=value.times || baseline.times, timeCounts=new Map();
      result=result.replace(/(<span data-routine-time="([0-6])">)[\s\S]*?(<\/span>)/g,(whole,open,key,close)=>{
        timeCounts.set(key,(timeCounts.get(key)||0)+1); return open+escape(times[Number(key)])+close;
      });
      const expected=page === '/routine/' ? 6 : 1;
      if (timeCounts.size !== 7 || [...timeCounts.values()].some(n=>n!==expected)) throw new Error('routine_mismatch');
      result = result.replace('<!-- routine-editorial-status -->','<p class="small muted" role="status">সাইট টিমের সম্পাদিত ক্লাসের বিষয় ও সময় দেখানো হচ্ছে। মূল ছবির তথ্য পুরোনো হতে পারে; কলেজের সর্বশেষ নির্দেশনা যাচাই করুন।</p>');
    }
  } catch (_) {
    headers.set('X-Night-Live-Error','1');
    result = html.replace('<!-- routine-editorial-status -->','<p class="small muted" role="status">হালনাগাদ রুটিন এখন দেখানো যাচ্ছে না; নিচে পুরোনো উৎসের রুটিন রয়েছে। কলেজে যাচাই করুন।</p>');
  }
  return new Response(result, {status:response.status, statusText:response.statusText, headers});
}
export {ID as ROUTINE_ID};
