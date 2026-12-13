// GitHub App image storage helper. The caller must authenticate and authorize
// the administrator and enforce CSRF/Origin checks before passing bytes here.
// GitHub App Contents:write applies to the entire installed repository, not
// just the uploads directory; use a dedicated image-only repository if possible.
const MAX_IMAGE_BYTES = 512 * 1024;
const encoder = new TextEncoder();
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const compact = object => b64url(encoder.encode(JSON.stringify(object)));

export function imageConfiguration(env) {
  const owner = env.GITHUB_IMAGE_OWNER, repo = env.GITHUB_IMAGE_REPO, branch = env.GITHUB_IMAGE_BRANCH;
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner || '') ||
      !/^[A-Za-z0-9_.-]{1,100}$/.test(repo || '') || repo === '.' || repo === '..' ||
      !/^[A-Za-z0-9_./-]{1,180}$/.test(branch || '') || branch.startsWith('/') || branch.endsWith('/') || branch.includes('..') || branch.includes('//') ||
      !/^\d{1,20}$/.test(env.GITHUB_APP_ID || '') || !/^\d{1,20}$/.test(env.GITHUB_INSTALLATION_ID || '') ||
      typeof env.GITHUB_APP_PRIVATE_KEY !== 'string') throw new Error('image_storage_not_configured');
  return {owner, repo, branch};
}
export function identify(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 24 || bytes.length > MAX_IMAGE_BYTES) throw new Error('invalid_image');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const word = p => String.fromCharCode(...bytes.subarray(p, p + 4));
  let width, height, type;
  if ([137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v)) {
    let p = 8, idat = false, end = false, first = true;
    while (p + 12 <= bytes.length) {
      const length = view.getUint32(p), name = word(p + 4), next = p + 12 + length;
      if (next > bytes.length || (first && (name !== 'IHDR' || length !== 13))) throw new Error('invalid_image');
      if (first) { width = view.getUint32(p + 8); height = view.getUint32(p + 12); }
      if (name === 'IDAT') idat = true;
      if (name === 'IEND') { end = length === 0 && next === bytes.length; break; }
      first = false; p = next;
    }
    if (!idat || !end) throw new Error('invalid_image');
    type = {mime:'image/png', ext:'png'};
  } else if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9) {
    let p = 2;
    while (p + 4 <= bytes.length) {
      if (bytes[p++] !== 0xff) throw new Error('invalid_image');
      while (bytes[p] === 0xff) p++;
      const marker = bytes[p++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (p + 2 > bytes.length) throw new Error('invalid_image');
      const length = view.getUint16(p);
      if (length < 2 || p + length > bytes.length) throw new Error('invalid_image');
      if ([0xc0,0xc1,0xc2].includes(marker)) {
        if (length < 8) throw new Error('invalid_image');
        height = view.getUint16(p + 3); width = view.getUint16(p + 5); break;
      }
      p += length;
    }
    type = {mime:'image/jpeg', ext:'jpg'};
  } else if (word(0) === 'RIFF' && word(8) === 'WEBP' && view.getUint32(4, true) + 8 === bytes.length) {
    let p = 12, found = false;
    while (p + 8 <= bytes.length) {
      const name = word(p), length = view.getUint32(p + 4, true), data = p + 8, next = data + length + (length & 1);
      if (next > bytes.length) throw new Error('invalid_image');
      if (name === 'VP8X' && length === 10) {
        if (bytes[data] & 0x02) throw new Error('invalid_image');
        width = 1 + bytes[data + 4] + (bytes[data + 5] << 8) + (bytes[data + 6] << 16);
        height = 1 + bytes[data + 7] + (bytes[data + 8] << 8) + (bytes[data + 9] << 16);
      } else if (name === 'VP8 ' && length >= 10 && bytes[data + 3] === 0x9d && bytes[data + 4] === 0x01 && bytes[data + 5] === 0x2a) {
        const w = view.getUint16(data + 6, true) & 0x3fff, h = view.getUint16(data + 8, true) & 0x3fff;
        width ||= w; height ||= h; found = true;
      } else if (name === 'VP8L' && length >= 5 && bytes[data] === 0x2f) {
        const bits = view.getUint32(data + 1, true);
        width ||= (bits & 0x3fff) + 1; height ||= ((bits >>> 14) & 0x3fff) + 1; found = true;
      }
      p = next;
    }
    if (p !== bytes.length || !found) throw new Error('invalid_image');
    type = {mime:'image/webp', ext:'webp'};
  } else throw new Error('invalid_image');
  if (!width || !height || width > 8192 || height > 8192 || width * height > 20000000) throw new Error('invalid_image');
  return type;
}
function derLength(length) {
  if (length < 128) return [length];
  const bytes = []; while (length) { bytes.unshift(length & 255); length >>>= 8; }
  return [0x80 | bytes.length, ...bytes];
}
function pkcs1ToPkcs8(pkcs1) {
  // PrivateKeyInfo(version=0, rsaEncryption OID + NULL, privateKey OCTET STRING).
  const prefix = [0x02,0x01,0x00, 0x30,0x0d,0x06,0x09,0x2a,0x86,0x48,0x86,0xf7,0x0d,0x01,0x01,0x01,0x05,0x00];
  const octet = [0x04, ...derLength(pkcs1.length)];
  return new Uint8Array([0x30, ...derLength(prefix.length + octet.length + pkcs1.length), ...prefix, ...octet, ...pkcs1]);
}
export async function appJwt(env) {
  const pem = env.GITHUB_APP_PRIVATE_KEY.replace(/\\n/g, '\n').trim();
  // GitHub downloads PKCS#1 RSA keys. Web Crypto imports PKCS#8, so wrap the
  // same bytes in a PKCS#8 envelope rather than requiring a key conversion.
  const match = pem.match(/^-----BEGIN (RSA PRIVATE KEY|PRIVATE KEY)-----\s*([A-Za-z0-9+/=\s]+?)\s*-----END \1-----$/);
  if (!match || match[2].length > 20000) throw new Error('invalid_app_key');
  let binary;
  try { binary = Uint8Array.from(atob(match[2].replace(/\s/g, '')), c => c.charCodeAt(0)); } catch { throw new Error('invalid_app_key'); }
  if (match[1] === 'RSA PRIVATE KEY') binary = pkcs1ToPkcs8(binary);
  let key;
  try { key = await crypto.subtle.importKey('pkcs8', binary, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['sign']); }
  catch { throw new Error('invalid_app_key'); }
  const now = Math.floor(Date.now() / 1000);
  const input = compact({alg: 'RS256', typ: 'JWT'}) + '.' + compact({iat: now - 60, exp: now + 540, iss: env.GITHUB_APP_ID});
  return input + '.' + b64url(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, encoder.encode(input))));
}
// Workers does not support redirect:'error'. 'manual' prevents credentials from
// following redirects; response.ok rejects all 3xx responses explicitly.
async function responseJson(response) {
  if (!response.ok) throw new Error('github_request_failed');
  try { return await response.json(); } catch { throw new Error('github_request_failed'); }
}

// The generated opaque filename avoids trusting uploaded names or path input.
// Returns an immutable commit-pinned public URL; GitHub repository must be public.
export async function uploadImage(env, bytes, fetcher = fetch) {
  const {owner, repo, branch} = imageConfiguration(env);
  const {mime, ext} = identify(bytes);
  const jwt = await appJwt(env);
  const headers = {'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'chugc-image-manager'};
  const access = await responseJson(await fetcher(`https://api.github.com/app/installations/${env.GITHUB_INSTALLATION_ID}/access_tokens`, {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(15000), headers: {...headers, 'Authorization': `Bearer ${jwt}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({repositories: [repo], permissions: {contents: 'write'}}),
  }));
  if (typeof access.token !== 'string' || !access.token) throw new Error('github_request_failed');
  const path = `public/assets/uploads/${crypto.randomUUID()}.${ext}`;
  // Avoid exceeding JS argument limits for files larger than a few KiB.
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const result = await responseJson(await fetcher(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`, {
    method: 'PUT', redirect: 'manual', signal: AbortSignal.timeout(15000), headers: {...headers, 'Authorization': `Bearer ${access.token}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({message: 'Add uploaded site image', content: btoa(binary), branch}),
  }));
  const commit = result && result.commit && result.commit.sha;
  if (!/^[a-f0-9]{40}$/.test(commit || '')) throw new Error('github_request_failed');
  return {url: `https://raw.githubusercontent.com/${owner}/${repo}/${commit}/${path}`, mime, bytes: bytes.length};
}

// Authenticated caller only. Do not log or return the key, JWT, token,
// GitHub response body, or settings. No repository writes are made here.
export async function checkImageConnection(env, fetcher = fetch) {
  let config;
  try { config = imageConfiguration(env); } catch { return {ok:false, stage:'configuration'}; }
  let jwt;
  try { jwt = await appJwt(env); } catch { return {ok:false, stage:'private-key'}; }
  const headers = {'Accept':'application/vnd.github+json', 'X-GitHub-Api-Version':'2022-11-28', 'User-Agent':'chugc-image-manager'};
  // Exception names are strictly allowlisted; messages, stack traces, response
  // bodies, JWTs and tokens must never reach the caller or logs.
  const errorName = e => ['TypeError','TimeoutError','AbortError','SyntaxError','Error'].includes(e?.name) ? e.name : 'Other';
  let response;
  try {
    response = await fetcher(`https://api.github.com/app/installations/${env.GITHUB_INSTALLATION_ID}/access_tokens`, {
      method:'POST', redirect:'manual', signal:AbortSignal.timeout(15000),
      headers:{...headers, Authorization:`Bearer ${jwt}`, 'Content-Type':'application/json'},
      body:JSON.stringify({repositories:[config.repo], permissions:{contents:'write'}})
    });
  } catch (e) {return {ok:false,stage:'installation-network',error:errorName(e)};}
  if (!response.ok) return {ok:false,stage:'installation',status:response.status};
  let data;
  try {data = await response.json();} catch (e) {return {ok:false,stage:'installation-response',error:errorName(e)};}
  if (typeof data.token !== 'string' || !data.token) return {ok:false,stage:'installation-response'};
  let branch;
  try {
    branch = await fetcher(`https://api.github.com/repos/${config.owner}/${config.repo}/branches/${encodeURIComponent(config.branch)}`, {
      method:'GET', redirect:'manual', signal:AbortSignal.timeout(15000), headers:{...headers, Authorization:`Bearer ${data.token}`}
    });
  } catch (e) {return {ok:false,stage:'branch-network',error:errorName(e)};}
  if (!branch.ok) return {ok:false,stage:'branch',status:branch.status};
  return {ok:true,stage:'ready'};
}
