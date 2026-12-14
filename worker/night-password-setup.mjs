// Test-Worker-only page. Secrets are generated in the visitor's browser and
// never sent to the Worker. Do not enable this tool in production.
export function passwordSetup(request) {
  const url = new URL(request.url);
  const headers = {
    'Cache-Control':'no-store',
    'X-Robots-Tag':'noindex, nofollow',
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'no-referrer',
    'X-Frame-Options':'DENY',
    'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
    'Content-Type':'text/html; charset=utf-8',
  };
  if (request.method !== 'GET') return new Response('Method not allowed', {status:405,headers});
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') return new Response('HTTPS required', {status:403,headers});
  return new Response(`<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Night পরীক্ষার পাসওয়ার্ড</title><link rel="stylesheet" href="/assets/css/base.css"><link rel="stylesheet" href="/assets/css/night.css"><script src="/assets/js/night-password.js" defer></script></head><body><main class="night"><h1>Night পরীক্ষার পাসওয়ার্ড</h1><p>এটি শুধু test Worker-এর জন্য। বোতাম চাপলে আপনার এই ডিভাইসেই দৈব পাসওয়ার্ড ও hash তৈরি হবে। এই তথ্য এখানে বা অন্য কাউকে পাঠাবেন না।</p><button id="generate" type="button">নতুন পাসওয়ার্ড তৈরি করুন</button><div id="result" hidden><label for="password">পাসওয়ার্ড — নিজের কাছে নিরাপদে রাখুন</label><input id="password" type="text" readonly autocomplete="off" spellcheck="false"><button id="copy-password" type="button">পাসওয়ার্ড কপি</button><label for="hash">Hash — শুধু test Worker-এর Secret-এ দিন</label><input id="hash" type="text" readonly autocomplete="off" spellcheck="false"><button id="copy-hash" type="button">Hash কপি</button><p>আবার বোতাম চাপলে নতুন তথ্য তৈরি হবে। পুরোনোটি রাখতে চাইলে আবার চাপবেন না। পরীক্ষা শেষে তথ্য মুছে ফেলুন।</p></div><p id="status" role="status" aria-live="polite"></p></main></body></html>`, {headers});
}
