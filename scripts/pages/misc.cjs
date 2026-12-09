'use strict';
const { data, bn, escape, escapeAttr } = require('../lib/core.cjs');
const { icon } = require('../lib/icons.cjs');
const L = require('../lib/layout.cjs');
const K = require('../lib/components.cjs');
const S = require('../lib/structure.cjs');

const C = data.college;

function search() {
  const p = S.byId.search;
  const main = `  <section class="section section--tight">
    <div class="wrap-narrow search-hero">
      <p class="kicker">অনুসন্ধান</p>
      <h1 style="margin:10px 0 14px">সাইটে <span style="color:var(--emerald)">খুঁজুন</span></h1>
      <p class="lead" style="margin-bottom:22px">বিষয়, অধ্যায়, শিক্ষক, পেজ বা যেকোনো তথ্য — বাংলা বা ইংরেজি নাম দিয়ে খুঁজুন।</p>
      <form class="bigsearch" role="search" action="/search/" method="get">
        ${icon('search')}
        <label class="sr-only" for="q">খোঁজার শব্দ</label>
        <input id="q" name="q" type="search" placeholder="যেমন: পদার্থবিজ্ঞান, রুটিন, অধ্যক্ষ…" autocomplete="off" autofocus>
        <button class="btn" type="submit">খুঁজুন</button>
      </form>
      <div id="searchPageResults" class="search-results" aria-live="polite"></div>
      <noscript><p class="search-empty">লাইভ অনুসন্ধানের জন্য JavaScript প্রয়োজন। নিচের সাইটম্যাপ থেকে সরাসরি পেজে যান, অথবা প্রতিটি পেজের মেনু ব্যবহার করুন।</p></noscript>
      <div class="section-head" style="margin-top:44px"><p class="kicker">দ্রুত লিংক</p><h2 style="font-size:1.3rem">জনপ্রিয় পেজ</h2></div>
      <div class="mapcols">
${[['কলেজ পরিচিতি', '/about/'], ['ক্লাস রুটিন', '/routine/'], ['শিক্ষক পরিচিতি', '/teachers/'], ['বিষয় ও অধ্যায়', '/subjects/'], ['ভর্তি তথ্য', '/admission/'], ['HSC ২০২৭ পরীক্ষা', '/exam-2027/'], ['অধ্যায় ট্র্যাকার', '/tracker/'], ['MCQ অনুশীলন', '/practice/'], ['নোটিশ', '/notices/'], ['গ্যালারি', '/gallery/'], ['অ্যাপ', '/app/'], ['যোগাযোগ', '/contact/'], ['সাইটম্যাপ', '/sitemap/'], ['মতামত', '/feedback/']].map(([l, h]) => `<a class="chip" href="${h}">${escape(l)}</a>`).join('\n')}
      </div>
    </div>
  </section>
  <script>
  (function(){
    var input=document.getElementById('q'), out=document.getElementById('searchPageResults');
    function esc(s){return String(s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];});}
    function norm(s){return String(s).toLowerCase().replace(/[\\u09E6-\\u09EF]/g,function(c){return String(c.charCodeAt(0)-0x09E6);});}
    function run(){
      var q=input.value.trim();
      if(!q){ out.innerHTML=''; return; }
      var words=norm(q).split(/\\s+/).filter(Boolean);
      var hits=(window.__CHUGC_INDEX__||[]).filter(function(it){ var h=norm(it.t+' '+(it.k||'')+' '+(it.d||'')); return words.every(function(w){return h.indexOf(w)>=0;}); }).slice(0,40);
      if(!hits.length){ out.innerHTML='<p class="search-empty">“'+esc(q)+'” — কোনো ফলাফল পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন।</p>'; return; }
      out.innerHTML=hits.map(function(it){return '<a class="search-hit" href="'+it.href+'"><strong>'+esc(it.t)+'</strong><span>'+esc(it.d||'')+'</span></a>';}).join('');
    }
    var params=new URLSearchParams(location.search);
    if(params.get('q')) input.value=params.get('q');
    document.addEventListener('DOMContentLoaded', run);
    input.addEventListener('input',run);
  })();
  </script>`;
  return L.document({
    page: p,
    title: 'সাইটে খুঁজুন',
    description: 'চুনারুঘাট সরকারি কলেজ সাইটের বিষয়, অধ্যায়, শিক্ষক ও পেজ খুঁজুন।',
    noindex: true,
    main,
  });
}

function notfound() {
  const p = S.byId.notfound;
  const main = `  <section class="section">
    <div class="wrap-narrow" style="text-align:center;padding:40px 0">
      <p class="kicker" style="justify-content:center">ত্রুটি ৪০৪</p>
      <h1 style="margin:12px 0 10px">পাতাটি <span style="color:var(--emerald)">পাওয়া যাচ্ছে না</span></h1>
      <p class="lead" style="margin-inline:auto">আপনি যে পেজটি খুঁজছেন সেটি সরানো হয়েছে, নাম বদলেছে বা কখনো ছিল না। নিচের লিংক থেকে ফিরে যান।</p>
      <div class="pill-row" style="justify-content:center;margin:26px 0">
        <a class="btn" href="/">${icon('building')} হোমে ফিরুন</a>
        <a class="btn btn--ghost" href="/sitemap/">${icon('grid')} সাইটম্যাপ</a>
        <a class="btn btn--ghost" href="/search/">${icon('search')} খুঁজুন</a>
      </div>
      <div class="mapcols" style="text-align:left;margin-top:34px">
        <div><h3>একাডেমিক</h3><ul><li><a href="/departments/">বিভাগসমূহ</a></li><li><a href="/subjects/">বিষয় ও অধ্যায়</a></li><li><a href="/routine/">ক্লাস রুটিন</a></li><li><a href="/honours/">স্নাতক (সম্মান)</a></li></ul></div>
        <div><h3>শিক্ষার্থী</h3><ul><li><a href="/study/">স্টাডি প্ল্যান</a></li><li><a href="/tracker/">ট্র্যাকার</a></li><li><a href="/practice/">MCQ অনুশীলন</a></li><li><a href="/exam-2027/">পরীক্ষা ২০২৭</a></li></ul></div>
        <div><h3>তথ্য</h3><ul><li><a href="/about/">কলেজ পরিচিতি</a></li><li><a href="/teachers/">শিক্ষক</a></li><li><a href="/notices/">নোটিশ</a></li><li><a href="/contact/">যোগাযোগ</a></li></ul></div>
      </div>
    </div>
  </section>`;
  return L.document({ page: p, title: 'পাতা পাওয়া যায়নি', description: 'অনুরোধ করা পাতাটি পাওয়া যায়নি।', noindex: true, main });
}

function feedback() {
  const p = S.byId.feedback;
  const main = `${L.pageHero({
    page: p,
    title: 'মতামত ও <span style="color:var(--emerald)">সমস্যা জানান</span>',
    lede: 'সাইটের ভুল তথ্য, অসম্পূর্ণ বিভাগ বা নতুন কোনো পরামর্শ থাকলে জানান।',
  })}
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div>
        <div class="card" style="margin-bottom:20px">
          <h2 style="font-size:1.15rem">কোন বিষয়ে কোথায় যোগাযোগ করবেন</h2>
          <p class="small" style="margin-top:8px">এই ফর্মটি সাইটের ভুল তথ্য, কারিগরি সমস্যা ও পরামর্শের জন্য। মতামত সাইট পরিচালকের কাছে যায়; এটি কলেজ অফিসে পাঠানো হয় না।</p>
          <p class="small" style="margin-top:8px">ভর্তি রোল, রসিদ, ফলাফল, সনদ, ফি বা অন্য ব্যক্তিগত একাডেমিক তথ্যের জন্য সরাসরি কলেজ অফিস বা দায়িত্বপ্রাপ্ত শিক্ষকের সঙ্গে যোগাযোগ করুন। এই অনানুষ্ঠানিক সাইটে শিক্ষার্থীদের ভর্তি রোলের তালিকা নেই।</p>
          <p class="small" style="margin-top:10px;overflow-wrap:anywhere">কলেজ অফিস: <a href="tel:${escapeAttr(C.contact.phones[0].dial)}" dir="ltr">${escape(C.contact.phones[0].display)}</a> · ইমেইল: <a href="mailto:${escapeAttr(C.contact.email)}">${escape(C.contact.email)}</a></p>
          <div class="pill-row" style="margin-top:12px"><a class="chip" href="/teachers/">শিক্ষকদের নাম ও নম্বর ${icon('arrow')}</a><a class="chip" href="/contact/">কলেজের যোগাযোগ ${icon('arrow')}</a></div>
        </div>
        <div class="card">
          <h2>মতামত পাঠান</h2>
          <p id="feedback-help">আপনার মতামত বা পরামর্শ সাইট পরিচালকের কাছে যাবে। ফর্মে দেওয়া তথ্য Cloudflare Worker হয়ে Google Apps Script-এ পাঠানো হয়; তথ্যের পরবর্তী সংরক্ষণ ও প্রক্রিয়াকরণ পরিচালকের ব্যবস্থার ওপর নির্ভর করে। পাসওয়ার্ড বা সংবেদনশীল তথ্য পাঠাবেন না।</p>
          <form id="feedback-form" class="form-grid" style="margin-top:20px" aria-describedby="feedback-help">
            <div class="field"><label for="feedback-name">নাম</label><input id="feedback-name" name="name" type="text" maxlength="60" required autocomplete="name" placeholder="আপনার নাম"></div>
            <div class="field"><label for="feedback-phone">মোবাইল নম্বর <span class="hint">(ঐচ্ছিক)</span></label><input id="feedback-phone" name="phone" type="tel" maxlength="30" autocomplete="tel" placeholder="আপনার মোবাইল নম্বর"></div>
            <div class="field"><label for="feedback-email">ইমেইল <span class="hint">(ঐচ্ছিক)</span></label><input id="feedback-email" name="email" type="email" maxlength="100" autocomplete="email" placeholder="আপনার ইমেইল"></div>
            <div class="field"><label for="feedback-title">বিষয়</label><input id="feedback-title" name="title" type="text" maxlength="120" required autocomplete="off" placeholder="যেমন: সাইটের তথ্য সংশোধন"></div>
            <div class="field"><label for="feedback-body">মতামত</label><textarea id="feedback-body" name="body" maxlength="500" required rows="7" placeholder="সমস্যা বা পরামর্শ লিখুন"></textarea><span class="hint">সর্বোচ্চ ৫০০ অক্ষর</span></div>
            <div hidden aria-hidden="true"><label for="feedback-website">Website</label><input id="feedback-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
            <div><button class="btn" type="submit" disabled>মতামত পাঠান ${icon('arrow')}</button></div>
            <p id="feedback-status" class="form-status" role="status" aria-live="polite" hidden></p>
          </form>
          <noscript><p class="small">মতামত পাঠাতে JavaScript চালু করুন, অথবা <a href="/mahadin/">Mahadin-এর যোগাযোগ তথ্য</a> দেখুন।</p></noscript>
        </div>
      </div>
      <aside class="stack" style="--stack-gap:14px">
        <div class="card"><h3 style="font-size:1rem">সরাসরি যোগাযোগ</h3><p class="small muted" style="margin-top:6px">Mahadin-এর যোগাযোগ তথ্য দেখুন।</p><a class="btn btn--ghost btn--block" style="margin-top:8px" href="/mahadin/">Mahadin-এর পেজ ${icon('arrow')}</a></div>
        <div class="card"><h3 style="font-size:1rem">কলেজ অফিস</h3><p class="small muted" style="margin-top:6px">প্রাতিষ্ঠানিক তথ্য সংশোধনের জন্য।</p><a class="btn btn--ghost btn--block" style="margin-top:8px" href="/contact/">${icon('phone')} যোগাযোগ পেজ</a></div>
      </aside>
    </div>
  </section>
`;
  return L.document({
    page: p,
    title: 'মতামত ও সমস্যা',
    description: 'সাইটের ভুল তথ্য, সমস্যা বা পরামর্শ জানানোর সরাসরি যোগাযোগের তথ্য।',
    noindex: true,
    main,
  });
}

function app() {
  const page = S.byId.app;
  // Keep this detection inline on the app page: already-released native apps
  // can receive the new HTML online even when their bundled JS is older.
  const main = `<style>
    [data-app-only] { display:none }
    html[data-app-context] [data-web-install] { display:none }
    html[data-app-context] [data-app-only] { display:revert }
    @media (display-mode: standalone), (display-mode: fullscreen) {
      [data-web-install] { display:none }
      [data-app-only] { display:revert }
    }
  </style><script>
    (function () {
      var ua = navigator.userAgent || '';
      var nativeApp = /Electron\\//i.test(ua) || /\\bAndroid\\b.*;\\s*wv\\)/i.test(ua) ||
        location.protocol === 'cgc:' || location.hostname === 'cgc.localhost';
      var installed = navigator.standalone === true || (window.matchMedia &&
        (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches));
      if (nativeApp || installed) document.documentElement.setAttribute('data-app-context', '');
    }());
  </script>${L.pageHero({ page, title: '<span data-web-install>অ্যাপ ও <span style="color:var(--emerald)">ইনস্টল</span></span><span data-app-only>cgc <span style="color:var(--emerald)">অ্যাপ</span></span>', lede: '<span data-web-install>cgc — চুনারুঘাট সরকারি কলেজের অনানুষ্ঠানিক তথ্যসাইট ফোন বা কম্পিউটারে অ্যাপের মতো ব্যবহার করুন।</span><span data-app-only>চুনারুঘাট সরকারি কলেজের অনানুষ্ঠানিক তথ্য অ্যাপে ব্যবহার করুন।</span>' })}
  <section class="section"><div class="wrap">
    <div data-app-only class="card"><h2>আপনি cgc অ্যাপ ব্যবহার করছেন</h2><p>ইন্টারনেট চালু থাকলে নতুন তথ্য লোড হবে।</p></div>
    <div data-web-install class="card"><p class="kicker">cgc beta · পরীক্ষামূলক</p><h2 style="margin:8px 0">সরাসরি ডাউনলোড</h2><div class="pill-row" style="margin-top:12px">
      <a class="chip" href="https://github.com/chugc/chugc.site/releases/download/v0.1.0-beta.3/cgc-android.apk">Android APK</a>
      <a class="chip" href="https://github.com/chugc/chugc.site/releases/download/v0.1.0-beta.3/cgc-windows-setup.exe">Windows installer</a>
      <a class="chip" href="https://github.com/chugc/chugc.site/releases/download/v0.1.0-beta.3/cgc-linux-amd64.deb">Debian / Ubuntu DEB</a>
      <a class="chip" href="https://github.com/chugc/chugc.site/releases/download/v0.1.0-beta.3/cgc-linux-x86_64.rpm">Fedora RPM</a>
    </div><h3 style="margin:18px 0 8px">ছোট PC সংস্করণ · cgc lite</h3><div class="pill-row">
      <a class="chip" href="https://github.com/chugc/chugc.site/releases/download/v0.1.0-beta.3/cgc-lite-windows-setup.exe">Windows lite</a>
      <a class="chip" href="https://github.com/chugc/chugc.site/releases/download/v0.1.0-beta.3/cgc-lite-linux-amd64.deb">Debian / Ubuntu lite</a>
      <a class="chip" href="https://github.com/chugc/chugc.site/releases/download/v0.1.0-beta.3/cgc-lite-linux-x86_64.rpm">Fedora lite</a>
    </div><p class="small muted">Lite কম্পিউটারের WebView ব্যবহার করে: Windows-এ WebView2 এবং Linux-এ WebKitGTK দরকার। আলাদা অ্যাপ হওয়ায় আগের ট্র্যাকার ডেটা নিজে থেকে আসে না।</p><p class="small" style="margin-top:12px"><a href="https://github.com/chugc/chugc.site/releases/tag/v0.1.0-beta.3" target="_blank" rel="noopener noreferrer">অন্যান্য ফাইল, AAB ও checksum দেখুন ${icon('external')}</a> · <a href="https://github.com/chugc/chugc.site/releases" target="_blank" rel="noopener noreferrer">সব রিলিজ</a></p></div>
    <div data-web-install class="card" style="margin-top:20px"><p class="kicker">ইনস্টলযোগ্য ওয়েব অ্যাপ</p><h2 style="margin:10px 0">এই সাইট ইনস্টল করুন</h2><p>প্রথমবার ইন্টারনেট দিয়ে সাইট খুলুন। Chrome বা Edge-এ মেনু থেকে <strong>Install app / অ্যাপ ইনস্টল</strong> বা <strong>Add to Home screen</strong> বেছে নিন। iPhone বা iPad-এ Safari-এর Share মেনুতে <strong>Add to Home Screen</strong> চাপুন। ব্রাউজার ও ডিভাইসভেদে অপশন ভিন্ন হতে পারে।</p><button class="btn" id="install-app" type="button" hidden>অ্যাপ ইনস্টল করুন</button><p class="small muted">বোতাম না দেখালে ব্রাউজারের মেনু ব্যবহার করুন। HTTPS ও সমর্থিত ব্রাউজার প্রয়োজন।</p></div>
    <div data-web-install class="grid grid-2" style="margin-top:20px"><div class="card"><p class="kicker">Android</p><h3>Android অ্যাপ</h3><p>Android WebView অ্যাপের সোর্স ও পরীক্ষামূলক build ব্যবস্থা রিপোজিটরিতে রয়েছে।</p><p class="small muted">নিরাপদ environment থেকে হাতে চালানো build-এ স্বাক্ষরযুক্ত পরীক্ষামূলক APK ও AAB তৈরি করা যায়; এটি Play Store-এ প্রকাশ করে না।</p><a class="link-more" href="https://github.com/chugc/chugc.site/actions" target="_blank" rel="noopener noreferrer">বিল্ড ও আর্টিফ্যাক্ট দেখুন ${icon('external')}</a></div>
    <div class="card"><p class="kicker">Windows ও Linux</p><h3>ডেস্কটপ অ্যাপ</h3><p>ডেস্কটপ অ্যাপের সোর্স ও পরীক্ষামূলক build ব্যবস্থা রিপোজিটরিতে রয়েছে। build সফল হলে GitHub Actions-এ আর্টিফ্যাক্ট দেখা যাবে; ডাউনলোডে GitHub লগইন লাগতে পারে।</p><p class="small muted">Windows-এর installer ও ZIP, Debian/Ubuntu-এর DEB এবং Fedora-এর RPM তৈরি করা হয়।</p><a class="link-more" href="https://github.com/chugc/chugc.site/actions" target="_blank" rel="noopener noreferrer">বিল্ড ও আর্টিফ্যাক্ট দেখুন ${icon('external')}</a></div></div>
    <div style="margin-top:24px">${K.callout('Android ও PC অ্যাপে মূল পেজের কপি যুক্ত থাকে, তাই প্রথমবারও অফলাইনে খোলা যায়। অনলাইনে নতুন তথ্য পাওয়া গেলে তা লোড হয়। ব্রাউজারের ওয়েব অ্যাপে প্রথমবার ইন্টারনেটে খুলে অফলাইন সংরক্ষণ সম্পন্ন করতে হয়। অফলাইনে সংরক্ষিত তথ্য দেখানো হয়; ইন্টারনেট চালু করে পেজ রিফ্রেশ করলে অনলাইন তথ্য লোড হয়। YouTube, বাইরের ছবি ও পোর্টালে ইন্টারনেট লাগে। অ্যাপ বা ব্রাউজারের ডেটা মুছলে স্থানীয় ট্র্যাকারের অগ্রগতি মুছে যেতে পারে।', { title: 'অফলাইন ও গোপনীয়তা', ic: 'info' })}</div>
    <p class="small muted" style="margin-top:18px">ওয়েব অ্যাপ, Android ও ডেস্কটপের স্থানীয় ডেটা আলাদা থাকে; একটির ট্র্যাকার অন্যটিতে স্বয়ংক্রিয়ভাবে যায় না। এই অ্যাপ কলেজের আনুষ্ঠানিক অ্যাপ নয়।</p>
  </div></section>`;
  return L.document({ page, title: 'অ্যাপ ও ইনস্টল', description: 'চুনারুঘাট সরকারি কলেজের তথ্যসাইট অ্যাপের মতো ইনস্টল, অফলাইনে ব্যবহার এবং Android ও ডেস্কটপ build সম্পর্কে তথ্য।', main });
}

function domainRenewal() {
  const page = S.byId['domain-renewal'];
  const status = data.domainStatus;
  const main = `${L.pageHero({ page, title: 'কলেজের ডোমেইন <span style="color:var(--emerald)">নবায়নের দাবি</span>', lede: 'চুনারুঘাট সরকারি কলেজের মূল ডোমেইন নবায়ন ও ওয়েবসাইট পুনরায় চালুর জন্য কলেজ কর্তৃপক্ষের কাছে অনানুষ্ঠানিক আবেদন।' })}
  <section class="section"><div class="wrap-narrow stack" style="--stack-gap:20px">
    <div class="card"><p class="kicker">ডোমেইনের অবস্থা</p><h2 style="margin:10px 0">${escape(status.domain)}</h2>
      <p>BTCL-এ দেখা গেছে, ডোমেইনের স্ট্যাটাস <strong>“${escape(status.statusAsReported)}”</strong> এবং মেয়াদ ছিল <strong>${escape(status.validTillDisplayed)}</strong> পর্যন্ত। দেখানো তথ্য অনুযায়ী ডোমেইনটি নিষ্ক্রিয় এবং মেয়াদ শেষ। নিবন্ধকের নাম দেখানো হয়েছে <strong>${escape(status.registrantAsDisplayed)}</strong>।</p>
      <p>${escape(status.checkDateBn)}। এই তথ্য স্বয়ংক্রিয়ভাবে হালনাগাদ হয় না এবং অবস্থা পরিবর্তিত হতে পারে। BTCL-এ দেখানো “Not Available” বার্তাকে ডোমেইন নিবন্ধনের জন্য খালি আছে বলে বোঝায় না।</p>
      <a class="link-more" href="${escape(status.lookupUrl)}" target="_blank" rel="noopener noreferrer">BTCL-এ যাচাই করুন ${icon('external')}</a>
    </div>
    <div class="card"><p class="kicker">কর্তৃপক্ষের প্রতি আবেদন</p><h2 style="margin:10px 0">নবায়ন ও পুনরায় চালুর অনুরোধ</h2>
      <p>কলেজের গুরুত্বপূর্ণ নোটিশ, একাডেমিক তথ্য ও যোগাযোগের জন্য মূল ওয়েবসাইট সহজলভ্য থাকা জরুরি। তাই চুনারুঘাট সরকারি কলেজ কর্তৃপক্ষের কাছে অনুরোধ, ডোমেইনের বর্তমান অবস্থা যাচাই করে প্রয়োজনীয় নবায়নের ব্যবস্থা করুন এবং মূল ওয়েবসাইট পুনরায় চালু করুন।</p>
      <p>সম্ভব হলে শিক্ষার্থী, অভিভাবক ও সংশ্লিষ্টদের জন্য অগ্রগতি এবং চালু হওয়ার পর নির্ভরযোগ্য ঠিকানাটি জানানো হোক।</p>
      <p class="small muted">এটি এই অনানুষ্ঠানিক তথ্যসাইটের একটি আবেদন; এটি কলেজের আনুষ্ঠানিক নোটিশ নয়।</p>
      <a class="btn btn--ghost" href="/contact/">কলেজের যোগাযোগ তথ্য ${icon('arrow')}</a>
    </div>
  </div></section>`;
  return L.document({ page, title: 'ডোমেইন নবায়নের দাবি', description: 'চুনারুঘাট সরকারি কলেজের মূল ডোমেইন নবায়ন ও ওয়েবসাইট পুনরায় চালুর অনানুষ্ঠানিক আবেদন।', main });
}

function mahadin() {
  const page = S.byId.mahadin;
  const main = `${L.pageHero({
    page,
    title: 'Mahadin',
    lede: 'তথ্য ও ধারণায় অবদান।',
    aside: '<div class="factrow"><span>অবদান</span><b>তথ্য ও ধারণা</b></div>',
    crumbs: S.crumbsFor('mahadin'),
  })}
  <section class="section"><div class="wrap grid grid-sidebar">
    <article class="card">
      <p class="kicker">পরিচিতি</p>
      <h2 style="margin:8px 0 12px">Mahadin</h2>
      <div class="grid grid-2" style="align-items:start;gap:20px">
        <img src="/assets/photos/mahadin-2026-480.webp" srcset="/assets/photos/mahadin-2026-480.webp 480w, /assets/photos/mahadin-2026-900.webp 900w" sizes="(max-width: 620px) 80vw, 280px" width="480" height="720" alt="Mahadin-এর ছবি" style="width:100%;max-width:280px;height:auto;border-radius:var(--radius-lg);margin-inline:auto">
        <div>
          <p>এই সাইটের তথ্য ও ধারণায় Mahadin-এর অবদান রয়েছে।</p>
          <dl style="margin-top:18px">
            <div class="factrow"><dt>অবদান</dt><dd style="margin:0;text-align:right">তথ্য ও ধারণা</dd></div>
            <div class="factrow"><dt>শ্রেণি</dt><dd style="margin:0;text-align:right">দ্বাদশ (Class 12)</dd></div>
            <div class="factrow"><dt>বিভাগ</dt><dd style="margin:0;text-align:right">মানবিক</dd></div>
          </dl>
          <p class="small muted" style="margin-top:14px">শ্রেণি ও বিভাগের তথ্য উৎস পেজে উল্লিখিত পরিচিতি অনুযায়ী।</p>
        </div>
      </div>
    </article>
    <aside class="stack" style="--stack-gap:14px">
      <div class="card"><h2 style="font-size:1.05rem">Mahadin-এর যোগাযোগ</h2><p class="small muted" style="margin-top:8px">মোবাইল: <a href="tel:${escapeAttr(C.credits.whatsapp.replace(/[^+\d]/g, ''))}" dir="ltr">${escape(C.credits.whatsapp)}</a></p><a class="btn btn--ghost btn--block" style="margin-top:12px" href="${escapeAttr(C.credits.whatsappUrl)}" target="_blank" rel="noopener noreferrer">${icon('message')} WhatsApp-এ বার্তা পাঠান</a></div>
      <div class="card"><h2 style="font-size:1.05rem">মূল পরিচিতি</h2><p class="small muted" style="margin-top:8px">HSC ২০২৭ সাইটে প্রকাশিত পরিচিতি ও ছবি দেখুন।</p><a class="btn btn--ghost btn--sm" style="margin-top:12px" href="https://hsc2027.de5.net/mahadin" target="_blank" rel="noopener noreferrer">উৎস পেজ খুলুন ${icon('external')}</a></div>
      <div class="card"><h2 style="font-size:1.05rem">সাইটের কৃতিত্ব</h2><p class="small muted" style="margin-top:8px">তথ্য ও ধারণা এবং ডিজাইন ও পরিচালনার পরিচিতি।</p><a class="link-more" style="margin-top:10px" href="/about/site/">সাইট সম্পর্কে ${icon('arrow')}</a></div>
    </aside>
  </div></section>`;
  return L.document({page, title: 'Mahadin — পরিচিতি', description: 'Mahadin-এর তথ্য ও ধারণায় অবদান এবং HSC ২০২৭ সাইটে প্রকাশিত পরিচিতি।', main});
}

function sitemap() {
  const page = { id: 'sitemap', path: '/sitemap/', labelBn: 'সাইটম্যাপ', icon: 'grid' };
  const groups = [
    { title: 'প্রতিষ্ঠান', items: ['about', 'history', 'campus', 'governance', 'teachers', 'contact', 'colophon'] },
    { title: 'একাডেমিক', items: ['academics', 'departments', 'subjects', 'honours', 'routine'] },
    { title: 'শিক্ষার্থী', items: ['admission', 'study', 'tracker', 'practice', 'exam'] },
    { title: 'তথ্য ও সেবা', items: ['notices', 'domain-renewal', 'gallery', 'app', 'feedback', 'search', 'mahadin'] },
  ];
  const main = `  <section class="section section--tight">
    <div class="wrap">
      <p class="kicker">সাইটম্যাপ</p>
      <h1 style="margin:10px 0 16px">সব <span style="color:var(--emerald)">পেজ</span></h1>
      <p class="lead" style="margin-bottom:30px">${bn(S.allPages.length)}টি পেজ এবং ${bn(data.subjects.subjects.length)}টি বিষয় পেজের পূর্ণ তালিকা।</p>
      <div class="mapcols">
${groups.map((g) => `        <div><h3>${escape(g.title)}</h3><ul>${g.items.map((id) => { const pg = S.byId[id]; return `<li><a href="${pg.path}">${escape(pg.labelBn)}</a></li>`; }).join('')}</ul></div>`).join('\n')}
      </div>
      <div class="mapcols" style="margin-top:36px">
${['common', 'science', 'humanities', 'commerce'].map((grp) => {
  const subs = data.subjects.subjects.filter((s) => s.group === grp);
  const label = { common: 'সাধারণ বিষয়', science: 'বিজ্ঞান বিভাগ', humanities: 'মানবিক বিভাগ', commerce: 'ব্যবসায় শিক্ষা' }[grp];
  return `        <div><h3>${label}</h3><ul>${subs.map((s) => `<li><a href="/subjects/${s.id}/">${escape(s.nameBn)}</a> <span class="muted tiny">(${bn(s.chapters.length)})</span></li>`).join('')}</ul></div>`;
}).join('\n')}
        <div><h3>বিভাগ</h3><ul><li><a href="/departments/science/">বিজ্ঞান বিভাগ</a></li><li><a href="/departments/humanities/">মানবিক বিভাগ</a></li><li><a href="/departments/commerce/">ব্যবসায় শিক্ষা বিভাগ</a></li></ul></div>
      </div>
    </div>
  </section>`;
  return L.document({ page, title: 'সাইটম্যাপ', description: 'চুনারুঘাট সরকারি কলেজ সাইটের সব পেজ ও বিষয়ের তালিকা।', main });
}

const routes = () => [
  { path: '/sitemap/', html: sitemap() },
];

module.exports = { search, notfound, feedback, sitemap, app, domainRenewal, mahadin, routes };
