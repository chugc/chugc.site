import {handle as feedback} from './feedback.mjs';
import {serveSite} from './site.mjs';
import {handleAdmin} from './admin.mjs';
import {addEditorial, publicLiveUpdates} from './editorial.mjs';
import {addRoutine} from './routine-editor.mjs';
import {addStaticNotices} from './static-notices.mjs';
import {addTeachers} from './static-teachers.mjs';
import {addPageEdits} from './page-editor.mjs';
import {passwordSetup} from './night-password-setup.mjs';
import {customPasswordSetup} from './night-custom-setup.mjs';
import {getNightImage, isNightImageUrl} from './night-images.mjs';
import {livePage, addLivePageScript} from './live-page.mjs';

// A public, content-only revision for in-app update notices. It uses the
// generator's existing site hash, not the native application version.
async function siteVersion(request, env) {
  const headers = {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*'};
  if (request.method !== 'GET') return new Response(null, {status: 405, headers});
  const asset = await env.ASSETS.fetch(new Request(new URL('/sw.js', request.url)));
  if (asset.status !== 200) return new Response('{"error":"unavailable"}', {status: 503, headers});
  const match = (await asset.text()).match(/const CACHE = 'chugc-site-([a-f0-9]{16})';/);
  return match ? new Response(JSON.stringify({version: match[1]}), {headers})
    : new Response('{"error":"unavailable"}', {status: 503, headers});
}

export default {
  fetch(request, env) {
    const path = new URL(request.url).pathname;
    // Published image URLs remain available even when Night itself is disabled.
    // Editorial drafts are not served here; uploads are public even before publication.
    if (path.startsWith('/media/night/')) {
      if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
      if (!env.CONTENT_DB || !isNightImageUrl(path)) return new Response('Not found',{status:404});
      return (async () => {
        try {
          const image = await getNightImage(env.CONTENT_DB,path);
          if (!image) return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
          return new Response(request.method === 'HEAD' ? null : image.bytes,{headers:{'Content-Type':image.mime,'Content-Length':String(image.bytes.length),'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});
        } catch (_) { return new Response('Unavailable',{status:503,headers:{'Cache-Control':'no-store'}}); }
      })();
    }
    if (path === '/api/feedback') return feedback(request, env);
    if (path === '/api/site-version') return siteVersion(request, env);
    // Editor activation is explicit. Password-setup routes have a separate
    // flag and are not enabled in the limited production configuration.
    const nightEnabled = env.NIGHT_EXPERIMENTAL === 'enabled';
    if (path === '/api/site-live-page') {
      if (!nightEnabled) return new Response('Not found', {status:404,headers:{'Cache-Control':'no-store'}});
      return livePage(request,env);
    }
    if (path === '/api/site-live-updates') {
      if (!nightEnabled) return new Response('Not found', {status:404,headers:{'Cache-Control':'no-store'}});
      return publicLiveUpdates(request,env);
    }
    if (path === '/api/night/test-health') {
      if (!nightEnabled || env.NIGHT_PASSWORD_SETUP !== 'enabled') return new Response('Not found', {status:404, headers:{'Cache-Control':'no-store'}});
      if (request.method !== 'GET') return new Response(null, {status:405, headers:{'Cache-Control':'no-store'}});
      return (async () => {
        let schemaReady = false, imageSchemaReady = false, liveIndexReady = false;
        if (env.CONTENT_DB) {
          try {
            const row = await env.CONTENT_DB.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('content_documents','content_revisions','admin_sessions','admin_login_limits')").first();
            schemaReady = row?.n === 4;
          } catch (_) { /* Report only a boolean, never DB errors or data. */ }
          try {
            const row = await env.CONTENT_DB.prepare("SELECT (SELECT count(*) FROM sqlite_master WHERE type='table' AND name='night_images') AS image_table, (SELECT count(*) FROM sqlite_master WHERE type='index' AND name='content_published_notices_order') AS live_index, (SELECT count(*) FROM d1_migrations WHERE name='0003_images.sql') AS image_migration, (SELECT count(*) FROM d1_migrations WHERE name='0004_live_notices_index.sql') AS index_migration").first();
            imageSchemaReady = row?.image_table === 1 && row?.image_migration === 1;
            liveIndexReady = row?.live_index === 1 && row?.index_migration === 1;
          } catch (_) { /* Missing schema/ledger is not reported as ready. */ }
        }
        return Response.json({databaseBound:!!env.CONTENT_DB, passwordConfigured:/^[a-f0-9]{64}$/.test(env.ADMIN_PASSWORD_HASH || ''), schemaReady, imageSchemaReady, liveIndexReady}, {headers:{'Cache-Control':'no-store', 'X-Robots-Tag':'noindex, nofollow'}});
      })();
    }
    if (path === '/night/setup/' || path === '/night/setup-custom/') {
      if (!nightEnabled || env.NIGHT_PASSWORD_SETUP !== 'enabled') return new Response('Not found', {status:404, headers:{'Cache-Control':'no-store', 'X-Robots-Tag':'noindex, nofollow'}});
      return path === '/night/setup/' ? passwordSetup(request) : customPasswordSetup(request);
    }
    if (path === '/night/' || path.startsWith('/api/night/')) {
      if (!nightEnabled) return new Response('Not found', {status: 404, headers: {'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow'}});
      return handleAdmin(request, env);
    }
    const response = serveSite(request, env);
    return nightEnabled ? response.then(result => addPageEdits(result, env, request)).then(result => addStaticNotices(result, env, request)).then(result => addEditorial(result, env, request)).then(result => addRoutine(result, env, request)).then(result => addTeachers(result, env, request)).then(result => addLivePageScript(result,env,request)) : response;
  },
};
