'use strict';
const { data, bn, escape, totalChapters } = require('../lib/core.cjs');
const { icon } = require('../lib/icons.cjs');
const L = require('../lib/layout.cjs');
const K = require('../lib/components.cjs');
const S = require('../lib/structure.cjs');

const C = data.college;

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CollegeOrUniversity',
  name: C.identity.nameBn,
  alternateName: C.identity.nameEn,
  url: S.ORIGIN + '/',
  foundingDate: C.identity.establishedIso,
  identifier: [{ '@type': 'PropertyValue', name: 'EIIN', value: C.identity.eiin }],
  address: {
    '@type': 'PostalAddress',
    streetAddress: C.identity.upazilaBn + ' সদর',
    addressLocality: C.identity.upazilaBn,
    addressRegion: C.identity.districtBn,
    addressCountry: 'BD',
  },
  telephone: C.contact.phones[0].dial,
  email: C.contact.email,
};

function hero() {
  return `  <section class="hero" aria-labelledby="hero-title">
    <div class="hero__media">
      <img src="/assets/photos/campus.webp" width="1000" height="400" alt="চুনারুঘাট সরকারি কলেজের মূল একাডেমিক ভবন ও সবুজ ক্যাম্পাস" fetchpriority="high" decoding="async">
    </div>
    <div class="hero__scrim" aria-hidden="true"></div>
    <div class="wrap hero__in">
      <div>
        <p class="hero__eyebrow">প্রতিষ্ঠিত ১৯৬৯ <span>· চুনারুঘাট, হবিগঞ্জ</span></p>
        <h1 id="hero-title">জ্ঞানের আলোয়<span class="accent"> গড়ি আগামী</span>
          <span class="hero__latin">Chunarughat Government College</span>
        </h1>
        <div class="hero__rule" aria-hidden="true"><i></i></div>
        <p class="hero__lede">উচ্চমাধ্যমিক থেকে স্নাতক (সম্মান) — বিভাগ, বিষয়, ক্লাস রুটিন, শিক্ষক পরিচিতি ও শিক্ষার্থী সেবা এক জায়গায়। <strong>এটি একটি অনানুষ্ঠানিক তথ্যভিত্তিক সাইট।</strong></p>
        <div class="hero__actions">
          <a class="btn btn--gold" href="/admission/">ভর্তি তথ্য ${icon('arrow')}</a>
          <a class="btn btn--onDark" href="/routine/">ক্লাস রুটিন ${icon('calendar')}</a>
        </div>
        <p class="hero__meta">
          <span>${icon('pin')} ${escape(C.identity.upazilaBn)}, ${escape(C.identity.districtBn)}</span>
          <span>${icon('shield')} EIIN ${bn(C.identity.eiin)}</span>
          <span>${icon('graduation')} NU কোড ${bn(C.identity.nuCollegeCode)}</span>
        </p>
      </div>
      <aside class="examcard" aria-label="কলেজের সংক্ষিপ্ত পরিচিতি">
        <div class="examcard__top"><div><p class="examcard__label">প্রতিষ্ঠানের পরিচিতি</p><h2>চুনারুঘাট সরকারি কলেজ</h2></div></div>
        <dl class="examcard__dates"><div><dt>প্রতিষ্ঠা</dt><dd>১৮ অক্টোবর ১৯৬৯</dd></div><div><dt>EIIN</dt><dd>১২৯৪১২</dd></div><div><dt>জাতীয় বিশ্ববিদ্যালয় কোড</dt><dd>১৮০২</dd></div></dl>
        <div class="examcard__foot"><span>চুনারুঘাট, হবিগঞ্জ</span><a href="/about/">পরিচিতি ${icon('arrow')}</a></div>
      </aside>
    </div>
  </section>

  <div class="rib" aria-label="দ্রুত লিংক">
    <div class="wrap rib__in">
${data.notices.quickLinks.map((q) => `      <a href="${escape(q.href)}"${q.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${icon(q.icon)}<span>${escape(q.labelBn)}</span></a>`).join('\n')}
    </div>
  </div>`;
}

function pathways() {
  return `  <section class="section section--tight" aria-labelledby="pathways-title">
    <div class="wrap">
      <p class="kicker">কোথায় যেতে চান</p>
      <h2 id="pathways-title" style="margin:10px 0 18px">কলেজের তথ্য ও প্রস্তুতি আলাদা পথে</h2>
      <div class="grid grid-2">
        <div class="card"><p class="kicker">সবার জন্য · প্রতিষ্ঠান</p><h3 style="margin:8px 0">কলেজের তথ্য</h3><p>কলেজ পরিচিতি, ভর্তি, শিক্ষক, রুটিন, নোটিশ ও গ্যালারি এক জায়গায়।</p><div class="pill-row"><a class="chip" href="/about/">পরিচিতি</a><a class="chip" href="/admission/">ভর্তি</a><a class="chip" href="/teachers/">শিক্ষক</a><a class="chip" href="/routine/">ক্লাস রুটিন</a><a class="chip" href="/notices/">নোটিশ</a></div><p style="margin:12px 0 0"><a class="link-more" href="#college-information">প্রাতিষ্ঠানিক তথ্য ${icon('arrow')}</a></p></div>
        <div class="card"><p class="kicker">শিক্ষার্থী সেবা · প্রস্তুতি</p><h3 style="margin:8px 0">পড়াশোনা ও HSC ২০২৭</h3><p>বিষয় তালিকা, ট্র্যাকার ও অনুশীলন বিভিন্ন শিক্ষার্থীর জন্য; HSC ২০২৭ পরীক্ষার তারিখের তালিকা আলাদা ও খসড়া, চূড়ান্ত নয়।</p><div class="pill-row"><a class="chip" href="/subjects/">বিষয়</a><a class="chip" href="/tracker/">ট্র্যাকার</a><a class="chip" href="/study/">স্টাডি প্ল্যান</a><a class="chip" href="/practice/">অনুশীলন</a><a class="chip" href="/exam-2027/">HSC ২০২৭ খসড়া</a></div><p style="margin:12px 0 0"><a class="link-more" href="#preparation">প্রস্তুতি অংশ ${icon('arrow')}</a></p></div>
      </div>
    </div>
  </section>`;
}

function intro() {
  return `  <section class="section section--tight" id="college-information" aria-labelledby="intro-title">
    <div class="wrap">
      ${K.sectionHead({
        kicker: 'আমাদের সম্পর্কে',
        title: 'এক নজরে <span style="color:var(--emerald)">চুনারুঘাট সরকারি কলেজ</span>',
        lede: 'চুনারুঘাট উপজেলার প্রাচীনতম উচ্চশিক্ষা প্রতিষ্ঠান। ১৯৬৯ সালে স্থানীয় শিক্ষানুরাগীদের উদ্যোগে প্রতিষ্ঠিত হয়ে ১৯৮৬ সালে সরকারিকরণ; আজ সহস্রাধিক শিক্ষার্থীর শিক্ষাকেন্দ্র।',
        action: K.linkMore('/about/', 'পূর্ণ পরিচিতি'),
      })}
      ${K.statBand([
        { value: bn(1969), label: 'প্রতিষ্ঠার উদ্যোগ' },
        { value: bn(3), label: 'শিক্ষাস্তর: HSC, ডিগ্রি, সম্মান' },
        { value: bn(4), label: 'স্নাতক (সম্মান) বিভাগ' },
        { value: bn(C.identity.nuCollegeCode), label: 'জাতীয় বিশ্ববিদ্যালয় কোড' },
      ])}
    </div>
  </section>`;
}

function aboutSplit() {
  return `  <section class="section section--alt" aria-labelledby="about-title">
    <div class="wrap grid grid-sidebar">
      <div>
        <p class="kicker">পরিচিতি</p>
        <h2 id="about-title" style="margin:10px 0 16px">শিক্ষা, মূল্যবোধ ও সুযোগের সমন্বয়</h2>
        <p class="lead" style="max-width:none">${escape(C.about.introBn)}</p>
        <div class="grid grid-2" style="margin-top:26px">
          <div class="card card--hover reveal">
            <div class="card__head"><span class="card__icon">${icon('compass')}</span><span class="card__index">০১</span></div>
            <h3>লক্ষ্য</h3>
            <p>${escape(C.about.visionBn)}</p>
          </div>
          <div class="card card--hover reveal">
            <div class="card__head"><span class="card__icon">${icon('checklist')}</span><span class="card__index">০২</span></div>
            <h3>কর্মপরিধি</h3>
            <p>${C.about.missionBn.slice(0, 2).map((m) => escape(m)).join(' ')}</p>
          </div>
        </div>
        <div style="margin-top:24px">${K.linkMore('/about/#mission', 'লক্ষ্য ও উদ্দেশ্য বিস্তারিত')}</div>
      </div>
      <aside>
        <div class="card">
          <h3 style="font-size:1.05rem;margin-bottom:14px">প্রাতিষ্ঠানিক তথ্য</h3>
          <div class="stack" style="--stack-gap:9px">
            <div class="factrow"><span>প্রতিষ্ঠার উদ্যোগ</span><b>${escape(C.identity.establishedBn)}</b></div>
            <div class="factrow"><span>শিক্ষাকার্যক্রম শুরু</span><b>${escape(C.identity.classesStartedBn)}</b></div>
            <div class="factrow"><span>সরকারিকরণ</span><b>${escape(C.identity.nationalisedBn)}</b></div>
            <div class="factrow"><span>EIIN</span><b>${bn(C.identity.eiin)}</b></div>
            <div class="factrow"><span>NU কলেজ কোড</span><b>${bn(C.identity.nuCollegeCode)}</b></div>
          </div>
          <p class="tiny muted" style="margin-top:14px">উৎস: কলেজের প্রকাশিত পরিচিতি পুস্তিকা। তারিখ ও তথ্য বদলাতে পারে।</p>
        </div>
      </aside>
    </div>
  </section>`;
}

function departments() {
  return `  <section class="section" id="preparation" aria-labelledby="dept-title">
    <div class="wrap">
      ${K.sectionHead({
        kicker: 'শিক্ষার্থী প্রস্তুতি · HSC বিষয়',
        title: 'তিন বিভাগ, <span style="color:var(--emerald)">এক অভিন্ন লক্ষ্য</span>',
        lede: 'প্রতিটি বিভাগের বিষয়, অধ্যায় ও প্রস্তুতির রুটিন আলাদাভাবে সাজানো।',
        action: K.linkMore('/departments/', 'সব বিভাগ'),
      })}
${K.departmentCards()}
      ${K.chapterCountNote()}
    </div>
  </section>`;
}

function notices() {
  return `  <section class="section section--alt" aria-labelledby="notice-title">
    <div class="wrap grid grid-sidebar">
      <div>
        ${K.sectionHead({
          kicker: 'সাইটের আপডেট',
          title: 'সাম্প্রতিক <span style="color:var(--emerald)">আপডেট ও তথ্য</span>',
          action: K.linkMore('/notices/', 'সব নোটিশ'),
        })}
${K.boardNotice(data.notices.notices.find(n => n.id === 'sylhet-hsc-2027-selection'))}
<div class="card" style="margin-bottom:16px"><span class="tag">কলেজ বিজ্ঞপ্তি · ৩০ নভেম্বর ২০২৬</span><h3>১–৮ ডিসেম্বর শ্রেণি ও পাঠদান বন্ধ</h3><p>এইচএসসি (সাপ্লিমেন্টারি) পরীক্ষার জন্য ১ থেকে ৮ ডিসেম্বর ২০২৬ পর্যন্ত শ্রেণি ও পাঠদান বন্ধ থাকবে। সরকারি ছুটি ছাড়া অফিস চালু থাকবে।</p><a class="link-more" href="/notices/#college-notice">বিজ্ঞপ্তির বিস্তারিত ${icon('arrow')}</a></div>
          <!-- editorial-updates -->
${K.noticeList(data.notices.notices.filter(n => n.id !== 'sylhet-hsc-2027-selection').slice(0, 3))}
        <div class="card" style="margin-top:16px"><h3 style="font-size:1rem">সাম্প্রতিক তথ্যের উৎস</h3><p class="small muted">কলেজ সম্পর্কিত সংবাদ ও সূচিবদ্ধ পুরোনো নোটিশ দেখুন; সংবাদে প্রকাশিত তথ্য বোর্ডের মূল ফলাফলের সঙ্গে যাচাই করা হয়নি।</p><a class="link-more" href="/notices/#recent-sources">সূত্রসহ দেখুন ${icon('arrow')}</a></div>
      </div>
      <aside>
        <div class="card" style="background:var(--forest);color:#e8f1eb;border-color:transparent">
          <p class="hero__eyebrow" style="color:var(--gold-light)">শিক্ষার্থী সেবা</p>
          <h3 style="color:#fff;margin:8px 0 10px">eShiksa পোর্টাল</h3>
          <p style="color:#c3d5ca;font-size:.9rem">ভর্তি, ফি ও ফলাফলের তথ্যের জন্য কলেজের শিক্ষার্থী পোর্টাল। পাসওয়ার্ড কেবল পোর্টালেই দিন — এই সাইট কখনো পাসওয়ার্ড চায় না।</p>
          <a class="btn btn--onDark" style="margin-top:6px" href="${escape(C.portals[1].url)}" target="_blank" rel="noopener noreferrer">পোর্টালে যান ${icon('external')}</a>
        </div>
        <div class="card" style="margin-top:16px">
          <h3 style="font-size:1rem;margin-bottom:10px">সাইটে খুঁজুন</h3>
          <p class="small muted" style="margin-bottom:12px">${bn(17)} বিষয়, ${bn(totalChapters)} অধ্যায় ও সব পেজ একসঙ্গে।</p>
          <button class="btn btn--ghost btn--block" type="button" data-search-open>${icon('search')} অনুসন্ধান খুলুন</button>
        </div>
      </aside>
    </div>
  </section>`;
}

function subjectsSection() {
  return `  <section class="section" aria-labelledby="subjects-title">
    <div class="wrap">
      ${K.sectionHead({
        kicker: 'বিষয় ডিরেক্টরি',
        title: 'প্রতিটি বিষয়ের <span style="color:var(--emerald)">অধ্যায় ও অগ্রগতি</span>',
        lede: 'বিভাগ অনুযায়ী ফিল্টার করুন, তারপর যেকোনো বিষয়ে গিয়ে অধ্যায়ভিত্তিক ট্র্যাকিং শুরু করুন।',
        action: K.linkMore('/subjects/', 'সব বিষয়'),
      })}
${K.subjectDirectory()}
      ${K.studentCommunity()}
    </div>
  </section>`;
}

function principalMessage() {
  const p = data.teachers.principal;
  return `  <section class="section section--alt" aria-labelledby="principal-title">
    <div class="wrap">
      <p class="kicker">অধ্যক্ষের বাণী</p>
      <div class="message" style="margin-top:18px">
        <figure class="message__portrait">
          <img src="${escape(p.photo)}" alt="${escape(p.name)}" width="260" height="260" loading="lazy">
          <figcaption><b>${escape(p.name)}</b>অধ্যক্ষ, ${escape(C.identity.nameBn)}</figcaption>
        </figure>
        <div>
          <h2 id="principal-title" style="margin-bottom:16px">সংরক্ষিত ওয়েবসাইটে অধ্যক্ষের বার্তা</h2>
          <p>১৪ এপ্রিল ২০২৬-এর সংরক্ষিত মূল পৃষ্ঠায় শিক্ষার্থীদের মেধা, সৃজনশীলতা, নেতৃত্ব, শৃঙ্খলা ও মানবিক মূল্যবোধের বিকাশের কথা তুলে ধরা হয়েছে। এটি সংরক্ষিত বার্তার সারাংশ; বর্তমান পদবি ও বক্তব্য কলেজ অফিসে যাচাই করুন।</p>
          <p><a href="${escape(C.archive.homepageUrl)}" target="_blank" rel="noopener noreferrer">সংরক্ষিত মূল পৃষ্ঠা ${icon('external')}</a></p>
          <div style="margin-top:12px">${K.linkMore('/teachers/', 'শিক্ষক পরিচিতি')}</div>
        </div>
      </div>
    </div>
  </section>`;
}

function timeline() {
  const items = [
    { year: '১৯৬৯', title: 'প্রতিষ্ঠার উদ্যোগ', text: '১৮ অক্টোবর ১৯৬৯ — স্থানীয় শিক্ষানুরাগী ও প্রথম সারির লোকজনের উদ্যোগে কলেজ প্রতিষ্ঠার সিদ্ধান্ত।' },
    { year: '১৯৭০', title: 'শিক্ষা কার্যক্রমের সূচনা', text: '৬ এপ্রিল ১৯৭০, চুনারুঘাটের পুরাতন হাসপাতাল ভবনে পাঠদান শুরু।' },
    { year: '১৯৮৬', title: 'সরকারিকরণ', text: '২৮ অক্টোবর ১৯৮৬ — কলেজটি সরকারিকরণ করা হয় এবং সরকারি ব্যবস্থাপনায় আধুনিকায়নের পথ তৈরি হয়।' },
    { year: 'বর্তমান', title: 'তিন স্তরের শিক্ষা', text: 'উচ্চমাধ্যমিক, স্নাতক (পাস) এবং বাংলা, ইতিহাস, রাষ্ট্রবিজ্ঞান ও ব্যবস্থাপনা বিষয়ে স্নাতক (সম্মান) কার্যক্রম চলমান।' },
  ];
  return `  <section class="section" aria-labelledby="timeline-title">
    <div class="wrap grid grid-sidebar">
      <div>
        <p class="kicker">ঐতিহ্য</p>
        <h2 id="timeline-title" style="margin:10px 0 22px">পাঁচ দশকের <span style="color:var(--emerald)">শিক্ষার অধ্যায়</span></h2>
        <div class="timeline">
${items.map((it) => `          <div class="timeline__item">
            <div class="timeline__year">${it.year}</div>
            <div class="timeline__body"><h3>${escape(it.title)}</h3><p>${escape(it.text)}</p></div>
          </div>`).join('\n')}
        </div>
        <div style="margin-top:8px">${K.linkMore('/about/history/', 'ইতিহাস বিস্তারিত')}</div>
      </div>
      <div>
        <figure class="photoband">
          <img src="/assets/photos/campus.webp" width="1000" height="400" alt="চুনারুঘাট সরকারি কলেজের মূল ভবন — গাছপালা ও লাল ইটের স্থাপত্য" loading="lazy">
          <figcaption>প্রধান একাডেমিক ভবন — কলেজের সংরক্ষিত ছবি</figcaption>
        </figure>
        <div class="card" style="margin-top:16px">
          <h3 style="font-size:1rem">একাডেমিক তথ্য</h3>
          <p class="small muted" style="margin-top:6px">কলেজের সংরক্ষিত ক্লাস রুটিন এবং আলাদা শিক্ষার্থী প্রস্তুতির পরিকল্পনা।</p>
          <div class="pill-row" style="margin-top:12px">
            <a class="chip" href="/routine/">ক্লাস রুটিন</a>
            <a class="chip" href="/study/">স্টাডি প্ল্যান</a>
            <a class="chip" href="/exam-2027/">HSC ২০২৭ খসড়া</a>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

function portals() {
  return `  <section class="section section--alt" aria-labelledby="portals-title">
    <div class="wrap">
      ${K.sectionHead({
        kicker: 'অনলাইন সেবা',
        title: 'দরকারি <span style="color:var(--emerald)">পোর্টাল ও ঠিকানা</span>',
        lede: 'কলেজের সেবা, জাতীয় বিশ্ববিদ্যালয়ের প্রোফাইল ও যোগাযোগের নির্ভরযোগ্য উৎস।',
        action: K.linkMore('/contact/', 'যোগাযোগ'),
      })}
      <div class="grid grid-3">
${C.portals.map((p) => `        <div class="card card--hover">
          <div class="card__head">
            <span class="card__icon">${icon(p.kind === 'student' ? 'graduation' : p.kind === 'official' ? 'globe' : 'shield')}</span>
            <span class="badge">তথ্যসূত্র</span>
          </div>
          <h3>${escape(p.titleBn)}</h3>
          <p class="tiny" style="font-family:var(--font-serif);letter-spacing:.03em;color:var(--gold)">${escape(p.domain)}</p>
          <p>${escape(p.noteBn)}</p>${p.id === 'main-site' ? `\n          ${K.domainStatus()}` : ''}
          <div class="card__foot"><a class="link-more" href="${escape(p.url)}" target="_blank" rel="noopener noreferrer">খুলুন ${icon('external')}</a></div>
        </div>`).join('\n')}
      </div>
      <p class="table-note">বাইরের পোর্টালগুলোর কার্যকারিতা স্বয়ংক্রিয়ভাবে যাচাই করা হয় না।</p>
    </div>
  </section>`;
}

function closingCta() {
  return `  <section class="section section--forest">
    <div class="wrap closing-cta">
      <div>
        <p class="kicker" style="color:var(--gold-light)">শিক্ষার্থী কর্নার</p>
        <h2 style="margin:10px 0 12px">আজকের ছোট প্রচেষ্টা, আগামীকালের বড় প্রস্তুতি।</h2>
        <p style="max-width:62ch">অধ্যায় ট্র্যাকার দিয়ে অগ্রগতি দেখুন, MCQ দিয়ে নিজেকে যাচাই করুন, আর সাপ্তাহিক পড়ার পরিকল্পনা অনুযায়ী এগিয়ে যান — সবই আপনার ব্রাউজারেই সংরক্ষিত।</p>
      </div>
      <div style="display:grid;gap:10px">
        <a class="btn btn--gold btn--block" href="/tracker/">অধ্যায় ট্র্যাকার ${icon('check')}</a>
        <a class="btn btn--onDark btn--block" href="/practice/">MCQ অনুশীলন ${icon('chart')}</a>
        <a class="btn btn--onDark btn--block" href="/study/">স্টাডি প্ল্যান ${icon('calendar')}</a>
      </div>
    </div>
  </section>`;
}

function build() {
  const main = [
    hero(), pathways(), intro(), aboutSplit(), notices(), principalMessage(),
    timeline(), portals(), departments(), subjectsSection(), closingCta(),
  ].join('\n\n');
  return L.document({
    page: S.byId.home,
    title: 'চুনারুঘাট সরকারি কলেজ | হবিগঞ্জ, সিলেট — প্রতিষ্ঠিত ১৯৬৯',
    description: 'চুনারুঘাট সরকারি কলেজের তথ্যভিত্তিক অনানুষ্ঠানিক সাইট: কলেজ পরিচিতি, তিন বিভাগের HSC বিষয় ও অধ্যায়, ক্লাস রুটিন, শিক্ষক পরিচিতি, ভর্তি তথ্য, HSC ২০২৭ পরীক্ষা ক্যালেন্ডার ও শিক্ষার্থী কর্নার।',
    jsonLd,
    main,
  });
}

module.exports = { build };
