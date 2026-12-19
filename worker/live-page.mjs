// Public, read-only snapshots of selected frequently changing content.
// The normal renderers validate all published values and omit drafts.
import {serveSite} from './site.mjs';
import {addEditorial} from './editorial.mjs';
import {addStaticNotices} from './static-notices.mjs';
import {addRoutine} from './routine-editor.mjs';
import {addTeachers} from './static-teachers.mjs';

const allowed = path => path === '/' || /^\/(?:notices|routine|teachers|academics|about\/governance|departments(?:\/(?:science|humanities|commerce))?|subjects(?:\/[a-z0-9-]+)?)\/$/.test(path);
export async function livePage(request, env) {
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  if (request.method !== 'GET') return new Response(null,{status:405,headers:{...headers,Allow:'GET'}});
  const path=new URL(request.url).searchParams.get('path');
  if (!allowed(path || '')) return new Response('Not found',{status:404,headers});
  if (!env.CONTENT_DB) return new Response('Unavailable',{status:503,headers});
  try {
    const pageRequest=new Request(new URL(path,request.url),{method:'GET'});
    let response=await serveSite(pageRequest,env);
    response=await addStaticNotices(response,env,pageRequest);
    response=await addEditorial(response,env,pageRequest);
    response=await addRoutine(response,env,pageRequest);
    response=await addTeachers(response,env,pageRequest);
    if (response.status!==200 || !(response.headers.get('content-type')||'').includes('text/html') || response.headers.has('X-Night-Live-Error')) throw new Error('unavailable');
    return new Response(await response.text(),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
  } catch { return new Response('Unavailable',{status:503,headers}); }
}
export async function addLivePageScript(response,env,request) {
  if (!env.CONTENT_DB || request.method!=='GET' || !allowed(new URL(request.url).pathname) || response.status!==200 || !(response.headers.get('content-type')||'').includes('text/html')) return response;
  const html=await response.text();
  if (!/data-night-live-updates|static-notice:|teacher:[^>]+:start|new-teachers:[^>]+:start|data-routine-cell=|data-teacher-count=/.test(html)) return new Response(html,response);
  const headers=new Headers(response.headers);
  for(const name of ['ETag','Last-Modified','Content-Length','Content-Encoding','Content-Range'])headers.delete(name);
  headers.set('Cache-Control','no-store');
  return new Response(html.replace('</body>','<script src="/assets/js/night-live-page-v1.js" defer></script></body>'),{status:response.status,statusText:response.statusText,headers});
}
