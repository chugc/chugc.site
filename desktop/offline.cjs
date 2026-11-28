'use strict';
// Network-first for known static site files; the bundled site is the offline fallback.
// Requests keep the real site origin, so existing localStorage remains in the same origin.
const fs = require('node:fs/promises');
const path = require('node:path');
const { classify } = require('./policy.cjs');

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
  // Only known static file paths; no encoded separators, traversal or special file access.
  if (!/^\/[a-zA-Z0-9_./-]*$/.test(pathname) || pathname.split('/').includes('..')) return null;
  if (pathname.endsWith('/')) pathname += 'index.html';
  const target = path.resolve(root, '.' + pathname);
  return target.startsWith(path.resolve(root) + path.sep) ? target : null;
}

function handler({ root, fetchNetwork, forceOffline = false }) {
  return async (request) => {
    const url = request.url;
    // Do not interfere with submissions or external content.
    if (request.method !== 'GET' || classify(url) !== 'internal') return fetchNetwork(request);
    const file = localPath(root, url);
    if (!file || path.basename(file) === 'sw.js') return fetchNetwork(request);
    let content;
    try { content = await fs.readFile(file); } catch (_) { return fetchNetwork(request); }
    if (!forceOffline) {
      try {
        const response = await fetchNetwork(request, AbortSignal.timeout(6000));
        if (response.status < 500) return response;
      } catch (_) { /* offline or connection failure */ }
    }
    if (file.endsWith('.html')) {
      content = Buffer.from(content.toString('utf8').replace('id="offline-banner" hidden', 'id="offline-banner" data-offline-copy="true"'));
    }
    return new Response(content, { status: 200, headers: { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' } });
  };
}
module.exports = { handler, localPath };
