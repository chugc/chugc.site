'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { PUBLIC, data } = require('./core.cjs');
const S = require('./structure.cjs');

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0d3d2f"/><g fill="none" stroke="#d9b464" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M32 22c-5-3.4-10-3.4-15-1.7v24c5-1.7 10-1.7 15 1.7 5-3.4 10-3.4 15-1.7v-24c-5-1.7-10-1.7-15 1.7Z"/><path d="M32 22v24"/></g><circle cx="32" cy="14" r="3" fill="#d9b464"/></svg>`;

const MANIFEST = {
  name: 'cgc',
  short_name: 'cgc',
  description: 'চুনারুঘাট সরকারি কলেজের তথ্যসেবা — পরিচিতি, বিভাগ, রুটিন, শিক্ষক, ভর্তি ও শিক্ষার্থী কর্নার।',
  lang: 'bn',
  dir: 'ltr',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  background_color: '#fbfaf6',
  theme_color: '#0d3d2f',
  icons: [
    { src: '/assets/icons/app-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/assets/icons/app-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/assets/icons/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
  ],
};

function writeAll() {
  fs.mkdirSync(path.join(PUBLIC, 'assets', 'icons'), { recursive: true });
  fs.writeFileSync(path.join(PUBLIC, 'assets', 'icons', 'favicon.svg'), FAVICON);
  // Apple touch icon: a tiny PNG would need a binary encoder; the SVG is referenced instead.
  fs.writeFileSync(path.join(PUBLIC, 'manifest.webmanifest'), JSON.stringify(MANIFEST, null, 2) + '\n');
}

// Both XML sitemaps list the same indexable paths; the alternate format follows
// the simple loc-only structure used by chugc.bond. Do not invent lastmod dates.
const sitemap = (paths, {simple = false, origin = S.ORIGIN} = {}) => {
  const urls = [...new Set(paths)]
    .filter((p) => !['/search/', '/404.html', '/feedback/'].includes(p))
    .sort()
    .map((p) => {
      const loc = (origin + p).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
      const metadata = simple ? '' : `<changefreq>${p === '/' ? 'weekly' : 'monthly'}</changefreq><priority>${p === '/' ? '1.0' : p.split('/').length > 3 ? '0.6' : '0.8'}</priority>`;
      return `  <url><loc>${loc}</loc>${metadata}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

const robots = () => `User-agent: *\nAllow: /\nDisallow: /search/\nDisallow: /feedback/\n\nSitemap: ${S.ORIGIN}/sitemap.xml\n`;

module.exports = { writeAll, sitemap, robots, FAVICON };
