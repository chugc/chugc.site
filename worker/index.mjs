import {handle as feedback} from './feedback.mjs';
import {serveSite} from './site.mjs';
import {handleAdmin} from './admin.mjs';
import {addEditorial} from './editorial.mjs';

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
    if (path === '/api/feedback') return feedback(request, env);
    if (path === '/api/site-version') return siteVersion(request, env);
    if (path === '/night/' || path.startsWith('/api/night/')) return handleAdmin(request, env);
    return serveSite(request, env).then(response => addEditorial(response, env, request));
  },
};
