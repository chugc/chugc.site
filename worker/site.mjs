// Match metadata to each verified host without choosing a single primary domain.
// Never reflect arbitrary Host headers into crawlable HTML, sitemap, or robots.txt.
const ORIGINS = new Map([
  ['chugc.cyou', 'https://chugc.cyou'],
  ['chugc.site', 'https://chugc.site'],
  ['main.chugc.workers.dev', 'https://main.chugc.workers.dev'],
]);
const GENERATED_ORIGIN = 'https://chugc.site';

export async function serveSite(request, env) {
  const url = new URL(request.url);
  const origin = url.protocol === 'https:' && !url.port ? ORIGINS.get(url.hostname) : null;
  if (!origin || !['GET', 'HEAD'].includes(request.method)) return env.ASSETS.fetch(request);
  // The alternative sitemap is a fixed chugc.cyou sitemap on every host.
  // Do not rewrite it; the primary host-aware sitemap remains /sitemap.xml.
  if (url.pathname === '/sitemap-pages.xml') return env.ASSETS.fetch(request);
  // Files other than HTML and the crawl files are not transformed. Pass
  // their original conditional and range headers straight through to assets.
  const sitemapFile = url.pathname === '/sitemap.xml';
  const crawlFile = sitemapFile || url.pathname === '/robots.txt';
  if (!crawlFile && /\.[^/]+$/.test(url.pathname) && !url.pathname.endsWith('.html')) {
    return env.ASSETS.fetch(request);
  }

  // A transformed response must not inherit validators, ranges, or cached
  // lengths for the unmodified asset. Fetch fresh bytes for this host instead.
  const headers = new Headers(request.headers);
  for (const name of ['If-None-Match', 'If-Modified-Since', 'If-Range', 'Range']) headers.delete(name);
  const assetRequest = new Request(request, {headers});
  const asset = await env.ASSETS.fetch(assetRequest);
  if (asset.status !== 200) return asset;
  const contentType = (asset.headers.get('Content-Type') || '').toLowerCase();
  const kind = sitemapFile ? 'sitemap' : url.pathname === '/robots.txt' ? 'robots'
    : contentType.includes('text/html') ? 'html' : null;
  if (!kind) return asset;

  const outputHeaders = new Headers(asset.headers);
  for (const name of ['ETag', 'Last-Modified', 'Content-Length', 'Content-Encoding', 'Content-Range']) outputHeaders.delete(name);
  outputHeaders.set('Cache-Control', 'public, max-age=300');
  if (request.method === 'HEAD') return new Response(null, {status: asset.status, headers: outputHeaders});
  let body = await asset.text();
  if (kind === 'sitemap') {
    body = body.replaceAll(`<loc>${GENERATED_ORIGIN}/`, `<loc>${origin}/`);
  } else if (kind === 'robots') {
    body = body.replace(`Sitemap: ${GENERATED_ORIGIN}/sitemap.xml`, `Sitemap: ${origin}/sitemap.xml`);
  } else {
    // The generator puts canonical, Open Graph and JSON-LD metadata in <head>.
    // Leave all visible text and normal/source links elsewhere untouched.
    const end = body.indexOf('</head>');
    if (end !== -1) body = body.slice(0, end).replaceAll(`${GENERATED_ORIGIN}/`, `${origin}/`) + body.slice(end);
  }
  return new Response(body, {status: asset.status, headers: outputHeaders});
}
