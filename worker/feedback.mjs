// A small same-site bridge for the public Apps Script web app. No credentials or
// feedback are stored here, and arbitrary destinations are never accepted.
export const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbw3tHCOgdv2brR87JVGsVRZuXZJgn1IpvnbTUnnEBWFLz_t72gqwdGFbe3HLa-LOe22/exec';
const MAX_BYTES = 4096;
const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  // The separate Lite app uses a custom WebView origin. This public submission
  // endpoint uses no cookies or credentials and cannot read private information.
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
function json(status, body) {
  return new Response(JSON.stringify(body), {status, headers: HEADERS});
}
async function readJson(request) {
  if (!request.body || Number(request.headers.get('Content-Length') || 0) > MAX_BYTES) throw new Error('size');
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BYTES) { await reader.cancel(); throw new Error('size'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}
export async function handle(request, env, fetcher = fetch) {
  if (new URL(request.url).pathname !== '/api/feedback') return env.ASSETS.fetch(request);
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: HEADERS});
  if (request.method === 'GET') return json(200, {ok: true}); // no messages sent
  if (request.method !== 'POST') return json(405, {accepted: false, error: 'method'});
  if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return json(415, {accepted: false, error: 'content_type'});
  let data;
  try { data = await readJson(request); } catch (_) { return json(400, {accepted: false, error: 'invalid'}); }
  if (!data || typeof data.title !== 'string' || typeof data.body !== 'string' ||
      ['website', 'name', 'phone', 'email'].some((key) => data[key] !== undefined && typeof data[key] !== 'string')) return json(400, {accepted: false, error: 'invalid'});
  if (data.website) return json(400, {accepted: false, error: 'invalid'});
  // Older cached versions of the form do not send contact fields; keep them usable.
  const title = data.title.trim(), body = data.body.trim();
  const name = (data.name || '').trim(), phone = (data.phone || '').trim(), email = (data.email || '').trim();
  const digitCount = (phone.match(/[0-9০-৯]/g) || []).length;
  if (!title || !body || title.length > 120 || body.length > 500 || name.length > 60 || phone.length > 30 || email.length > 100 ||
      /[\x00-\x1f\x7f]/.test(title) || /[\x00-\x1f\x7f]/.test(name) || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(body) ||
      (phone && (!/^[0-9০-৯+(). -]+$/.test(phone) || digitCount < 7 || digitCount > 18)) ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return json(400, {accepted: false, error: 'invalid'});
  // The known Apps Script accepts name/email, but has no phone field. Include
  // the phone on its own line in the displayed page field so it cannot be lost
  // to the script's 500-character message limit. Also send phone for compatible
  // future script versions. No user-provided page or site is accepted.
  const page = '/feedback/' + (phone ? '\nমোবাইল: ' + phone : '');
  try {
    const upstream = await fetcher(APPS_SCRIPT, {
      method: 'POST', redirect: 'follow', signal: AbortSignal.timeout(12000),
      headers: {'Content-Type': 'application/json; charset=utf-8'},
      body: JSON.stringify({title, body, name, phone, email, site: 'চুনারুঘাট সরকারি কলেজ তথ্যসাইট', page, website: ''}),
    });
    if (!upstream.ok) return json(502, {accepted: false, error: 'unknown'});
    const result = await upstream.json();
    if (result && result.accepted === true) return json(200, {accepted: true});
    if (result && result.accepted === false && result.error === 'rate_limit') return json(429, {accepted: false, error: 'rate_limit'});
    if (result && result.accepted === false) return json(502, {accepted: false, error: 'rejected'});
    return json(502, {accepted: false, error: 'unknown'});
  } catch (_) {
    // A timeout can occur after delivery: never claim that a retry is safe.
    return json(502, {accepted: false, error: 'unknown'});
  }
}
