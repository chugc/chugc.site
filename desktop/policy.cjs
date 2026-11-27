'use strict';
const HOME = 'https://main.chugc.workers.dev/';
const SITE = new URL(HOME);
function classify(raw) {
  try {
    const url = new URL(raw);
    if (url.username || url.password) return 'block';
    if (url.origin === SITE.origin && url.protocol === 'https:') return 'internal';
    if (['https:', 'http:', 'tel:', 'mailto:'].includes(url.protocol)) return 'external';
  } catch (_) { /* invalid URL */ }
  return 'block';
}
module.exports = { HOME, classify };
