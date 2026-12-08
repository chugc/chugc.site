// GitHub App image storage helper. The caller must authenticate and authorize
// the administrator and enforce CSRF/Origin checks before passing bytes here.
// GitHub App Contents:write applies to the entire installed repository, not
// just the uploads directory; use a dedicated image-only repository if possible.
const MAX_IMAGE_BYTES = 512 * 1024;
const encoder = new TextEncoder();
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const compact = object => b64url(encoder.encode(JSON.stringify(object)));

function configuration(env) {
  const owner = env.GITHUB_IMAGE_OWNER, repo = env.GITHUB_IMAGE_REPO, branch = env.GITHUB_IMAGE_BRANCH;
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner || '') ||
      !/^[A-Za-z0-9_.-]{1,100}$/.test(repo || '') || repo === '.' || repo === '..' ||
      !/^[A-Za-z0-9_./-]{1,180}$/.test(branch || '') || branch.startsWith('/') || branch.endsWith('/') || branch.includes('..') || branch.includes('//') ||
      !/^\d{1,20}$/.test(env.GITHUB_APP_ID || '') || !/^\d{1,20}$/.test(env.GITHUB_INSTALLATION_ID || '') ||
      typeof env.GITHUB_APP_PRIVATE_KEY !== 'string') throw new Error('image_storage_not_configured');
  return {owner, repo, branch};
}
function identify(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 12 || bytes.length > MAX_IMAGE_BYTES) throw new Error('invalid_image');
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return {mime: 'image/jpeg', ext: 'jpg'};
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v)) return {mime: 'image/png', ext: 'png'};
  if (String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return {mime: 'image/webp', ext: 'webp'};
  throw new Error('invalid_image');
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
async function appJwt(env) {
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
async function responseJson(response) {
  if (!response.ok) throw new Error('github_request_failed');
  try { return await response.json(); } catch { throw new Error('github_request_failed'); }
}

// The generated opaque filename avoids trusting uploaded names or path input.
// Returns an immutable commit-pinned public URL; GitHub repository must be public.
export async function uploadImage(env, bytes, fetcher = fetch) {
  const {owner, repo, branch} = configuration(env);
  const {mime, ext} = identify(bytes);
  const jwt = await appJwt(env);
  const headers = {'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'chugc-image-manager'};
  const access = await responseJson(await fetcher(`https://api.github.com/app/installations/${env.GITHUB_INSTALLATION_ID}/access_tokens`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), headers: {...headers, 'Authorization': `Bearer ${jwt}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({repositories: [repo], permissions: {contents: 'write'}}),
  }));
  if (typeof access.token !== 'string' || !access.token) throw new Error('github_request_failed');
  const path = `public/assets/uploads/${crypto.randomUUID()}.${ext}`;
  // Avoid exceeding JS argument limits for files larger than a few KiB.
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const result = await responseJson(await fetcher(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`, {
    method: 'PUT', redirect: 'error', signal: AbortSignal.timeout(15000), headers: {...headers, 'Authorization': `Bearer ${access.token}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({message: 'Add uploaded site image', content: btoa(binary), branch}),
  }));
  const commit = result && result.commit && result.commit.sha;
  if (!/^[a-f0-9]{40}$/.test(commit || '')) throw new Error('github_request_failed');
  return {url: `https://raw.githubusercontent.com/${owner}/${repo}/${commit}/${path}`, mime, bytes: bytes.length};
}
