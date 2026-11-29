'use strict';
// Network-first public pages and assets; save successfully visited copies for
// later offline use, with the bundled snapshot as the first-launch fallback.
const fs = require('node:fs/promises');
const path = require('node:path');
const { classify } = require('./policy.cjs');

const MAX_FILE = 8 * 1024 * 1024;
const MAX_CACHE = 32 * 1024 * 1024;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

function localPath(root, url) {
  let pathname;
  try { pathname = decodeURIComponent(new URL(url).pathname); } catch (_) { return null; }
  if (!/^\/[a-zA-Z0-9_./-]*$/.test(pathname) || pathname.split('/').includes('..')) return null;
  if (pathname.endsWith('/')) pathname += 'index.html';
  const target = path.resolve(root, '.' + pathname);
  return target.startsWith(path.resolve(root) + path.sep) ? target : null;
}

function publicFile(url) {
  const u = new URL(url);
  // Never store API responses, form submissions or arbitrary query results.
  if (u.pathname.startsWith('/api/') || u.pathname === '/sw.js') return false;
  if (u.search && !(u.pathname.startsWith('/assets/') && /^\?v=\d+(?:&scene=\d+)?$/.test(u.search))) return false;
  const file = localPath('/cgc-static-root', url);
  return Boolean(file && types[path.extname(file).toLowerCase()]);
}

async function readLimited(response) {
  if (Number(response.headers.get('content-length') || 0) > MAX_FILE || !response.body) return null;
  const reader = response.body.getReader();
  const chunks = []; let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_FILE) { await reader.cancel(); return null; }
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks, size);
  } finally { reader.releaseLock(); }
}

async function save(root, url, data) {
  const file = localPath(root, url);
  if (!file) return;
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    await fs.writeFile(temp, data, { mode: 0o600 });
    await fs.rename(temp, file);
  } finally { await fs.rm(temp, { force: true }).catch(() => {}); }
  // A small best-effort size cap; the OS may also evict its cache directory.
  const entries = [];
  async function visit(dir) {
    for (const ent of await fs.readdir(dir, { withFileTypes: true })) {
      const name = path.join(dir, ent.name);
      if (ent.isDirectory()) await visit(name);
      else if (ent.isFile() && !name.endsWith('.tmp')) {
        const stat = await fs.stat(name); entries.push({name, size: stat.size, time: stat.mtimeMs});
      }
    }
  }
  await visit(root);
  let total = entries.reduce((n, f) => n + f.size, 0);
  entries.sort((a, b) => a.time - b.time);
  for (const entry of entries) {
    if (total <= MAX_CACHE) break;
    await fs.rm(entry.name, { force: true }); total -= entry.size;
  }
}

function handler({ root, cacheRoot, fetchNetwork, forceOffline = false }) {
  return async (request) => {
    const url = request.url;
    if (request.method !== 'GET' || classify(url) !== 'internal' || !publicFile(url)) return fetchNetwork(request);
    const file = localPath(root, url);
    const cached = cacheRoot && localPath(cacheRoot, url);
    if (!forceOffline) {
      try {
        const response = await fetchNetwork(request, AbortSignal.timeout(6000));
        if (response.status < 500) {
          if (cacheRoot && response.status === 200) {
            // Copy in the background without delaying display; incomplete or large
            // responses are never committed. Only public, static-looking GETs qualify.
            readLimited(response.clone()).then(data => data && save(cacheRoot, url, data)).catch(() => {});
          }
          return response;
        }
      } catch (_) { /* offline or connection failure */ }
    }
    let content;
    try { if (cached) content = await fs.readFile(cached); } catch (_) { /* try bundled copy */ }
    if (!content) {
      try { content = await fs.readFile(file); } catch (_) { return fetchNetwork(request); }
    }
    if (file.endsWith('.html')) {
      content = Buffer.from(content.toString('utf8').replace('id="offline-banner" hidden', 'id="offline-banner" data-offline-copy="true"'));
    }
    return new Response(content, { status: 200, headers: { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' } });
  };
}
module.exports = { handler, localPath, publicFile };
