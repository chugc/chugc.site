'use strict';
const { data, bn, escape, escapeAttr } = require('./core.cjs');
const { icon, sprite } = require('./icons.cjs');
const S = require('./structure.cjs');

const C = data.college;

const ASSET_V = 'v=11';
const css = (p) => `<link rel="stylesheet" href="/assets/css/${p}?${ASSET_V}${p === 'pages.css' ? '&amp;hero=2' : ''}">`;

function head({ title, description, page, canonical, ogType = 'website', noindex = false, jsonLd }) {
  const fullTitle = page && page.id === 'home' ? title
    : `${title} | ${S.SITE_NAME}`;
  const url = S.ORIGIN + (canonical || (page ? page.path : '/'));
  return `<!DOCTYPE html>
<html lang="bn" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(fullTitle)}</title>
<meta name="description" content="${escapeAttr(description)}">
<meta name="theme-color" content="#0d3d2f">
<meta name="color-scheme" content="light dark">
<meta name="author" content="${escapeAttr(S.SITE_NAME)}">
${noindex ? '<meta name="robots" content="noindex, follow">\n' : ''}<link rel="canonical" href="${escapeAttr(url)}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${escapeAttr(S.SITE_NAME)}">
<meta property="og:title" content="${escapeAttr(fullTitle)}">
<meta property="og:description" content="${escapeAttr(description)}">
<meta property="og:url" content="${escapeAttr(url)}">
<meta property="og:image" content="${S.ORIGIN}/assets/photos/campus.webp">
<meta property="og:locale" content="bn_BD">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/icons/app-192.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/assets/fonts/hind-siliguri-regular.woff2" as="font" type="font/woff2" crossorigin>
${css('base.css')}
${css('pages.css')}
${page && (page.id === 'home' || page.id === 'notices') ? '<link rel="stylesheet" href="/assets/css/board-notice-v1.css">\n' : ''}${page && page.id.startsWith('subject-') ? `<link rel="stylesheet" href="/assets/vendor/subject-scenes/subject-scene.css?${ASSET_V}">\n<link rel="stylesheet" href="/assets/css/subject-scenes-adapter.css?${ASSET_V}&amp;scene=2">` : ''}
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n` : ''}<script src="/assets/js/search-index.js?${ASSET_V}" defer></script>
<script src="/assets/js/site.js?${ASSET_V}&amp;study=2" defer></script>
<script src="/assets/js/app.js?${ASSET_V}" defer></script>
${page && (page.id === 'home' || page.id === 'notices') ? '<script src="/assets/js/board-notice-v1.js" defer></script>\n' : ''}${page && page.id === 'gallery' ? `<script src="/assets/js/archive-gallery.js?${ASSET_V}" defer></script>` : ''}
${page && page.id === 'feedback' ? `<script src="/assets/js/feedback-v2.js?${ASSET_V}" defer></script>\n` : ''}${page && page.id.startsWith('subject-') ? `<script src="/assets/vendor/subject-scenes/subject-scene.js?${ASSET_V}" defer></script>` : ''}
</head>
<body class="page-${page ? page.id.replace(/[^a-z0-9]+/gi, '-') : 'home'}">
<div id="offline-banner" hidden role="status">অফলাইন কপি দেখানো হচ্ছে — নোটিশ, শিক্ষক, ভর্তি ও রুটিন পুরোনো হতে পারে। ইন্টারনেট চালু করে পেজটি রিফ্রেশ করুন।</div>
${sprite()}
<a class="skip-link" href="#main">মূল কনটেন্টে যান</a>`;
}

function topbar() {
  return `  <div class="topbar">
    <div class="wrap topbar__in">
      <div class="topbar__group topbar__group--contact">
        <span class="topbar__tag">${icon('pin')} ${escape(C.identity.upazilaBn)}, ${escape(C.identity.districtBn)}</span>
        <span class="topbar__tag">EIIN ${bn(C.identity.eiin)}</span>
      </div>
      <div class="topbar__group">
        <a href="tel:+8802996608459">${icon('phone')} <span dir="ltr">${escape(C.contact.phones[0].display)}</span></a>
        <a href="/contact/">${icon('message')} যোগাযোগ</a>
      </div>
    </div>
  </div>`;
}

function header(page) {
  const groups = S.navGroups(page ? page.id : 'home');
  const navLinks = groups.map((g) => {
    const first = g.items[0];
    const childActive = g.items.length === 1 && g.items[0].path === (page && page.path);
    return `        <a href="${escapeAttr(first.path)}"${g.active ? ' aria-current="page"' : (childActive ? ' aria-current="page"' : '')}>${g.label}</a>`;
  }).join('\n');
  return `${topbar()}
  <header class="sitehead">
    <div class="wrap sitehead__in">
      <a class="brand" href="/" aria-label="${escapeAttr(C.identity.nameBn)} — হোমপেজ">
        <span class="brand__mark">${icon('graduation')}</span>
        <span class="brand__text">
          <span class="brand__bn">${escape(C.identity.nameBn)}</span>
          <span class="brand__en">Chunarughat Government College</span>
          <span class="brand__rule" aria-hidden="true"></span>
        </span>
      </a>
      <div class="head-actions">
        <button class="iconbtn searchbtn" type="button" data-search-open aria-label="সাইটে খুঁজুন (Ctrl + K)">
          ${icon('search')}<span>খুঁজুন</span><kbd>Ctrl K</kbd>
        </button>
        <button class="iconbtn" type="button" data-theme-toggle aria-pressed="false" aria-label="ডার্ক মোড চালু করুন">
          <span class="theme-moon">${icon('moon')}</span>
          <span class="theme-sun">${icon('sun')}</span>
        </button>
        <button class="iconbtn motion-head" type="button" data-motion-toggle aria-pressed="false" aria-label="অ্যানিমেশন হালকা করুন" title="অ্যানিমেশন হালকা করুন" hidden>${icon('star')}</button>
        <button class="iconbtn burger" type="button" data-nav-toggle aria-expanded="false" aria-controls="drawer" aria-label="মেনু খুলুন">
          ${icon('menu')}
        </button>
      </div>
    </div>
    <div class="mainnav">
      <nav class="wrap mainnav__in" aria-label="প্রধান মেনু">
${navLinks}
        <div class="mainnav__end">
          <a class="mainnav__cta" href="${escapeAttr(C.portals[1].url)}" target="_blank" rel="noopener noreferrer">eShiksa পোর্টাল ${icon('external')}</a>
        </div>
      </nav>
    </div>
  </header>
${drawer(page)}
${searchDialog()}`;
}

function drawer(page) {
  const groups = S.drawerGroups();
  const body = groups.map((g) => `      <p class="drawer__label">${escape(g.label)}</p>
${g.items.map((p) => `      <a href="${escapeAttr(p.path)}"${page && page.path === p.path ? ' aria-current="page"' : ''}>${icon(p.icon)}<span>${escape(p.labelBn)}</span></a>`).join('\n')}
      <hr>`).join('\n');
  return `  <div class="drawer" id="drawer" data-open="false" hidden>
    <div class="drawer__panel" role="dialog" aria-modal="true" aria-label="সাইট মেনু">
      <div class="drawer__head">
        <span class="drawer__label">মেনু</span>
        <button class="iconbtn" type="button" data-nav-close aria-label="মেনু বন্ধ করুন">${icon('close')}</button>
      </div>
${body}
      <button class="motion-menu" type="button" data-motion-toggle aria-pressed="false" hidden>${icon('star')} <span data-motion-label>অ্যানিমেশন হালকা করুন</span></button>
      <div class="drawer__foot">
        <p>${escape(C.identity.nameBn)}</p>
        <p class="tiny">${escape(C.identity.upazilaBn)}, ${escape(C.identity.districtBn)} · EIIN ${bn(C.identity.eiin)}</p>
      </div>
    </div>
  </div>`;
}

function searchDialog() {
  return `  <dialog class="dialog" id="searchDialog" aria-label="সাইটে খুঁজুন">
    <div class="dialog__panel">
      <div class="dialog__field">
        ${icon('search')}
        <label class="sr-only" for="searchInput">বিষয়, পেজ বা অধ্যায় খুঁজুন</label>
        <input id="searchInput" type="search" autocomplete="off" placeholder="বিষয়, পেজ, অধ্যায় বা শিক্ষকের নাম…" aria-controls="searchResults">
        <button type="button" data-search-close aria-label="বন্ধ করুন">Esc</button>
      </div>
      <ul class="dialog__results" id="searchResults"></ul>
      <div class="dialog__foot"><span><kbd>↑</kbd> <kbd>↓</kbd> দিয়ে বাছাই</span><span><kbd>Esc</kbd> বন্ধ</span><span><kbd>/</kbd> দিয়ে খোলা</span></div>
    </div>
  </dialog>`;
}

function crumbs(items) {
  if (!items || !items.length) return '';
  const trail = items.map((c, i) => {
    const last = i === items.length - 1;
    const node = last
      ? `<span aria-current="page">${escape(c.labelBn)}</span>`
      : `<a href="${escapeAttr(c.path)}">${escape(c.labelBn)}</a>`;
    return node + (last ? '' : ` ${icon('chevron')}`);
  }).join(' ');
  return `<div class="wrap"><nav class="crumbs" aria-label="ব্রেডক্রাম্ব">${trail}</nav></div>`;
}

function footer() {
  const year = 2026;
  return `  <footer class="footer">
    <div class="wrap footer__grid">
      <div>
        <div class="footer__brand">
          <span class="brand__mark">${icon('graduation')}</span>
          <div>
            <div class="footer__brand-name">${escape(C.identity.nameBn)}</div>
            <div class="footer__brand-en">Chunarughat Government College</div>
          </div>
        </div>
        <p style="margin-top:16px">${escape(C.identity.upazilaBn)}, ${escape(C.identity.districtBn)}, ${escape(C.identity.divisionBn)} — প্রতিষ্ঠিত ১৯৬৯। উচ্চমাধ্যমিক থেকে স্নাতক (সম্মান) পর্যন্ত শিক্ষার পরিধি।</p>
        <p class="tiny">EIIN ${bn(C.identity.eiin)} · জাতীয় বিশ্ববিদ্যালয় কোড ${bn(C.identity.nuCollegeCode)}</p>
      </div>
      <div>
        <h4>প্রতিষ্ঠান</h4>
        <ul>
          <li><a href="/about/">কলেজ পরিচিতি</a></li>
          <li><a href="/about/history/">ইতিহাস ও ঐতিহ্য</a></li>
          <li><a href="/about/governance/">শিক্ষক পরিষদ</a></li>
          <li><a href="/teachers/">শিক্ষক পরিচিতি</a></li>
          <li><a href="/gallery/">ফটো ও ভিডিও গ্যালারি</a></li>
          <li><a href="/domain-renewal/">ডোমেইন নবায়নের দাবি</a></li>
          <li><a href="/app/">অ্যাপ ও ইনস্টল</a></li>
        </ul>
      </div>
      <div>
        <h4>একাডেমিক</h4>
        <ul>
          <li><a href="/academics/">একাডেমিক কার্যক্রম</a></li>
          <li><a href="/departments/">বিভাগসমূহ</a></li>
          <li><a href="/subjects/">বিষয় ও অধ্যায়</a></li>
          <li><a href="/honours/">স্নাতক (সম্মান)</a></li>
          <li><a href="/routine/">ক্লাস রুটিন</a></li>
        </ul>
      </div>
      <div>
        <h4>শিক্ষার্থী</h4>
        <ul>
          <li><a href="/admission/">ভর্তি তথ্য</a></li>
          <li><a href="/study/">স্টাডি প্ল্যান</a></li>
          <li><a href="/tracker/">অধ্যায় ট্র্যাকার</a></li>
          <li><a href="/practice/">MCQ অনুশীলন</a></li>
          <li><a href="/exam-2027/">HSC ২০২৭ পরীক্ষা</a></li>
        </ul>
      </div>
    </div>
    <div class="wrap">
      <ul class="footer__contact grid-3" style="list-style:none;padding:0;gap:14px 32px;border-top:1px solid rgba(255,255,255,.12);padding-top:22px">
        <li>${icon('pin')}<span>${escape(C.identity.addressBn)}</span></li>
        <li>${icon('phone')}<span dir="ltr">${escape(C.contact.phones[0].display)}</span></li>
        <li>${icon('mail')}<span dir="ltr">${escape(C.contact.email)}</span></li>
      </ul>
    </div>
    <div class="wrap footer__bottom">
      <span>© <span data-year>২০২৬</span> ${escape(C.identity.nameBn)} · এই সাইটটি কলেজের শিক্ষার্থী ও শুভাকাঙ্ক্ষীদের উদ্যোগে তৈরি একটি তথ্যসেবা।</span>
      <button class="motion-footer" type="button" data-motion-toggle aria-pressed="false" hidden>${icon('star')} <span data-motion-label>অ্যানিমেশন হালকা করুন</span></button>
      <span class="footer__credit">
        <span>তথ্য ও ধারণা: <b><a href="/mahadin/">${escape(C.credits.requestedBy)}</a></b></span>
        <span>ডিজাইন ও পরিচালনা: <b>${escape(C.credits.builtBy)}</b></span>
      </span>
    </div>
    <div class="wrap"><p class="footer__disclaimer">এটি কলেজের আনুষ্ঠানিক ওয়েবসাইট নয় এবং কোনো সরকারি অনুমোদনের দাবি করে না। তারিখ, পদবি, যোগাযোগ ও একাডেমিক তথ্য বদলাতে পারে — চূড়ান্ত তথ্যের জন্য কলেজ অফিস ও বোর্ডের সর্বশেষ নোটিশ দেখুন।</p></div>
  </footer>
  <button class="to-top" type="button" data-to-top aria-label="উপরে ফিরে যান">${icon('arrow-up')}</button>`;
}

function pageHero({ page, title, lede, aside = '', crumbs: trail, kicker }) {
  const k = kicker || (page && page.kicker);
  return `${trail ? crumbs(trail) : ''}
  <div class="pagehead">
    <div class="wrap pagehead__grid">
      <div>
        ${k ? `<p class="kicker">${escape(k)}</p>` : ''}
        <h1>${title}</h1>
        ${lede ? `<p class="lead">${lede}</p>` : ''}
      </div>
      ${aside ? `<div class="pagehead__aside">${aside}</div>` : ''}
    </div>
  </div>`;
}

const document_ = ({ page, title, description, main, canonical, noindex, jsonLd, ogType, headExtra = '', bodyClass = '' }) => {
  return `${head({ title, description, page, canonical, noindex, jsonLd, ogType })}
${header(page)}
<main id="main"${bodyClass ? ` class="${escapeAttr(bodyClass)}"` : ''}>
${main}
</main>
${footer()}
${headExtra}
</body>
</html>`;
};

module.exports = { head, header, footer, crumbs, pageHero, document: document_, css, ASSET_V, C };
