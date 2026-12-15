'use strict';
const { data, bn, escape } = require('../lib/core.cjs');
const { icon } = require('../lib/icons.cjs');
const L = require('../lib/layout.cjs');
const K = require('../lib/components.cjs');
const S = require('../lib/structure.cjs');

const C = data.college;

function intro() {
  const page = S.byId.about;
  const main = `${L.pageHero({
    page,
    title: 'চুনারুঘাট সরকারি কলেজ<span style="color:var(--emerald)"> — পরিচিতি</span>',
    lede: escape(C.about.introBn.split('।')[0] + '।'),
    aside: K.quickFacts(),
  })}
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div>
        <p class="kicker">প্রতিষ্ঠান</p>
        <h2 style="margin:10px 0 16px">আমাদের পরিচয়</h2>
        <p class="lead" style="max-width:none">${escape(C.about.introBn)}</p>

        <h3 id="mission" style="margin:34px 0 12px">লক্ষ্য ও উদ্দেশ্য</h3>
        <p>${escape(C.about.visionBn)}</p>
        <div class="grid grid-2" style="margin-top:20px">
${C.about.missionBn.map((m, i) => `          <div class="card"><div class="card__head"><span class="card__icon">${icon('check')}</span><span class="card__index">${bn(i + 1).padStart(2, '০')}</span></div><p style="margin:0">${escape(m)}</p></div>`).join('\n')}
        </div>

        <h3 style="margin:34px 0 12px">শিক্ষা কার্যক্রম</h3>
        <div class="grid grid-3">
${C.about.programmes.map((p, i) => `          <div class="programme"><span class="programme__no">প্রোগ্রাম ${bn(i + 1).padStart(2, '০')}</span><h3>${escape(p.titleBn)}</h3><p>${escape(p.detailBn)}</p></div>`).join('\n')}
        </div>

        <h3 style="margin:34px 0 12px">শিক্ষক ও জনবল</h3>
        <p>কলেজের শিক্ষক পরিষদে অধ্যক্ষের নেতৃত্বে বিভাগভিত্তিক শিক্ষকগণ দায়িত্ব পালন করেন। প্রতিটি বিভাগের শিক্ষকের নাম, পদবি ও যোগাযোগের তথ্য আলাদা পেজে সংরক্ষিত আছে।</p>
        <div class="pill-row" style="margin-top:8px">
          <a class="chip" href="/teachers/">${icon('users')} শিক্ষক পরিচিতি</a>
          <a class="chip" href="/about/governance/">${icon('shield')} শিক্ষক পরিষদ</a>
          <a class="chip" href="/departments/">${icon('layers')} বিভাগসমূহ</a>
        </div>

        <h3 style="margin:34px 0 12px">অবস্থান</h3>
        <div class="map-frame">
          <div class="map-frame__grid">
            <div><span>উপজেলা</span><b>${escape(C.identity.upazilaBn)} সদর</b></div>
            <div><span>জেলা</span><b>${escape(C.identity.districtBn)}</b></div>
            <div><span>বিভাগ</span><b>${escape(C.identity.divisionBn)}</b></div>
            <div><span>পূর্ণ ঠিকানা</span><b style="text-align:right">${escape(C.identity.addressBn)}</b></div>
            <div><span>EIIN</span><b>${bn(C.identity.eiin)}</b></div>
          </div>
        </div>
      </div>
      <aside class="stack" style="--stack-gap:16px">
        <div class="card">
          <h3 style="font-size:1rem;margin-bottom:12px">যোগাযোগ</h3>
          <p class="small" style="margin-bottom:6px"><strong>ফোন</strong><br><a href="tel:${C.contact.phones[0].dial}" dir="ltr">${escape(C.contact.phones[0].display)}</a></p>
          <p class="small" style="margin-bottom:6px"><strong>ই-মেইল</strong><br><a href="mailto:${C.contact.email}" dir="ltr">${escape(C.contact.email)}</a></p>
          <p class="tiny muted" style="margin-top:10px">${escape(C.contact.officeHoursNoteBn)}</p>
          <a class="btn btn--ghost btn--block" style="margin-top:12px" href="/contact/">সব যোগাযোগ ${icon('arrow')}</a>
        </div>
        ${K.callout('সাইটের সব তথ্য কলেজের প্রকাশিত পরিচিতি, রুটিন ও শিক্ষক-তালিকা থেকে নেওয়া। তারিখ, পদবি বা যোগাযোগ বদলাতে পারে — অফিসিয়াল নিশ্চিতকরণের জন্য কলেজ অফিসে যোগাযোগ করুন।', { title: 'তথ্যের নির্ভরযোগ্যতা', ic: 'info' })}
      </aside>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'কলেজ পরিচিতি',
    description: 'চুনারুঘাট সরকারি কলেজের প্রতিষ্ঠাকাল, সরকারিকরণ, লক্ষ্য-উদ্দেশ্য, শিক্ষা কার্যক্রম, শিক্ষক পরিষদ ও যোগাযোগের পূর্ণ পরিচিতি।',
    main,
  });
}

function history() {
  const page = S.byId.history;
  const items = [
    { year: '১৯৬৯', title: 'প্রতিষ্ঠার উদ্যোগ', text: '১৮ অক্টোবর ১৯৬৯ — চুনারুঘাটের শিক্ষানুরাগী ও স্থানীয় ব্যক্তিবর্গের সম্মিলিত উদ্যোগে কলেজ প্রতিষ্ঠা।' },
    { year: '১৯৭০', title: 'পাঠদানের সূচনা', text: '৬ এপ্রিল ১৯৭০ — চুনারুঘাটের পুরাতন হাসপাতাল ভবনে কলেজের শিক্ষা কার্যক্রম শুরু হয়।' },
    { year: '১৯৮৬', title: 'সরকারিকরণ', text: '২৮ অক্টোবর ১৯৮৬ — কলেজটি সরকারিকরণ করা হয়, যা সরকারি ব্যবস্থাপনা ও অবকাঠামো উন্নয়নের পথ খুলে দেয়।' },
    { year: 'বর্তমান', title: 'তিন স্তরের শিক্ষা', text: 'উচ্চমাধ্যমিক, স্নাতক (পাস) ও স্নাতক (সম্মান) — বাংলা, ইতিহাস, রাষ্ট্রবিজ্ঞান ও ব্যবস্থাপনায় সম্মান কোর্স চলমান।' },
  ];
  const main = `${L.pageHero({
    page,
    title: 'ইতিহাস ও <span style="color:var(--emerald)">ঐতিহ্য</span>',
    lede: 'অর্ধশতাব্দীর বেশি সময় ধরে চুনারুঘাটের শিক্ষার আলো ছড়িয়ে দেওয়া প্রতিষ্ঠানের গুরুত্বপূর্ণ মাইলফলক।',
    aside: `<div class="factrow"><span>প্রতিষ্ঠা</span><b>${bn(1969)}</b></div><div class="factrow"><span>বয়স</span><b>${bn(57)}+ বছর</b></div>`,
  })}
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div>
        <div class="timeline">
${items.map((it) => `          <div class="timeline__item"><div class="timeline__year">${it.year}</div><div class="timeline__body"><h3>${escape(it.title)}</h3><p>${escape(it.text)}</p></div></div>`).join('\n')}
        </div>
        <div class="card" style="margin-top:14px">
          <h3>প্রতিষ্ঠাকালীন প্রেক্ষাপট</h3>
          <p>আধুনিক বাংলাদেশের অভ্যুদয়ের প্রাক্কালে সদ্য স্বাধীন অঞ্চলে উচ্চশিক্ষার সুযোগ ছিল সীমিত। মহকুমা শহর চুনারুঘাটে একটি কলেজ প্রতিষ্ঠার দাবি দীর্ঘদিনের ছিল; স্থানীয় শিক্ষক, অভিভাবক ও সমাজসেবীদের আর্থিক ও সাংগঠনিক সহযোগিতায় তা বাস্তবে রূপ নেয়।</p>
          <p>শুরুতে সীমিত শ্রেণিকক্ষ ও জনবল নিয়ে যাত্রা শুরু হলেও স্বাধীনতা-পরবর্তী সময়ে শিক্ষার্থীসংখ্যা ও কোর্সের পরিধি বাড়তে থাকে। ১৯৮৬ সালে সরকারিকরণের পর কলেজটি জাতীয় শিক্ষা ব্যবস্থার সঙ্গে আরও নিবিড়ভাবে যুক্ত হয়।</p>
        </div>
        <h3 style="margin:30px 0 12px">ইতিহাসের সূত্র</h3>
        ${K.callout('এই সময়রেখাটি কলেজের প্রকাশিত পরিচিতি পুস্তিকার তথ্যের ভিত্তিতে তৈরি। কোনো তারিখ নিয়ে সংশয় থাকলে কলেজ অফিসের সংরক্ষিত নথি দেখুন।', { title: 'সূত্র', ic: 'file' })}
      </div>
      <aside>
        <figure class="photoband">
          <img src="/assets/photos/college-profile.jpg" alt="কলেজ পরিচিতি পুস্তিকায় প্রতিষ্ঠার ইতিহাস ও লক্ষ্য-উদ্দেশ্যের পৃষ্ঠা" loading="lazy">
          <figcaption>কলেজ পরিচিতি পুস্তিকা — মূল পৃষ্ঠা</figcaption>
        </figure>
        <div class="card" style="margin-top:16px">
          <h3 style="font-size:1rem;margin-bottom:10px">আর্কাইভ</h3>
          <p class="small muted">পুরোনো অফিসিয়াল ওয়েবসাইটের সংরক্ষিত তথ্য ও নোটিশ দেখুন।</p>
          <a class="btn btn--ghost btn--block" style="margin-top:12px" href="/notices/#archive">আর্কাইভ দেখুন ${icon('arrow')}</a>
        </div>
      </aside>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'ইতিহাস ও ঐতিহ্য',
    description: '১৯৬৯ থেকে বর্তমান: চুনারুঘাট সরকারি কলেজের প্রতিষ্ঠা, পাঠদান সূচনা, সরকারিকরণ ও শিক্ষা কার্যক্রমের ইতিহাস।',
    main,
  });
}

function campus() {
  const page = S.byId.campus;
  const facilities = [
    { ic: 'book', title: 'শ্রেণিকক্ষ ও বিভাগীয় কর্নার', text: 'প্রতিটি বিভাগের পাঠদানের জন্য আলাদা শ্রেণিকক্ষ এবং বিষয়ভিত্তিক পাঠসামগ্রীর ব্যবস্থা।' },
    { ic: 'flask', title: 'বিজ্ঞানাগার', text: 'পদার্থ, রসায়ন ও জীববিজ্ঞানের ব্যবহারিক ক্লাসের জন্য নির্ধারিত ল্যাব কক্ষ।' },
    { ic: 'atom', title: 'ICT ল্যাব', text: 'HSC ICT বিষয়ের প্র্যাকটিক্যাল ও কম্পিউটার দক্ষতা চর্চার জন্য কম্পিউটার ল্যাব।' },
    { ic: 'users', title: 'খেলার মাঠ ও সহশিক্ষা', text: 'বিশাল খোলা মাঠ, বাৎসরিক ক্রীড়া ও সাংস্কৃতিক কর্মসূচির আয়োজন।' },
    { ic: 'shield', title: 'ভিজিল্যান্স টিম', text: 'দিনভিত্তিক দায়িত্বপ্রাপ্ত শিক্ষকদের ভিজিল্যান্স টিম — শৃঙ্খলা ও পরিবেশ রক্ষায় সক্রিয়।' },
    { ic: 'graduation', title: 'শিক্ষার্থী কর্নার', text: 'শিক্ষার্থীদের জন্য স্টাডি প্ল্যান, অধ্যায় ট্র্যাকার ও অনুশীলনের ডিজিটাল ব্যবস্থা।' },
  ];
  const main = `${L.pageHero({
    page,
    title: 'ক্যাম্পাস ও <span style="color:var(--emerald)">শৃঙ্খলা</span>',
    lede: 'শিক্ষার জন্য নিরাপদ, সবুজ ও সুশৃঙ্খল পরিবেশ — ক্যাম্পাসের প্রধান বৈশিষ্ট্য ও দৈনন্দিন ব্যবস্থাপনা।',
  })}
  <section class="section">
    <div class="wrap">
      <figure class="photoband">
        <img src="/assets/photos/campus.webp" alt="চুনারুঘাট সরকারি কলেজের মূল একাডেমিক ভবন ও সবুজ ক্যাম্পাস" width="1000" height="400" loading="lazy">
        <figcaption>প্রধান একাডেমিক ভবন — কলেজের সংরক্ষিত ছবি</figcaption>
      </figure>
      <div class="section-head" style="margin-top:44px">
        <p class="kicker">সুবিধা</p>
        <h2>ক্যাম্পাসে যা আছে</h2>
        <p class="lead">একাডেমিক ও সহশিক্ষা — দুই দিকেই শিক্ষার্থীদের জন্য প্রয়োজনীয় ব্যবস্থা।</p>
      </div>
      <div class="grid grid-3">
${facilities.map((f) => `        <div class="card card--hover"><div class="card__head"><span class="card__icon">${icon(f.ic)}</span></div><h3>${escape(f.title)}</h3><p>${escape(f.text)}</p></div>`).join('\n')}
      </div>

      <div class="section-head" style="margin-top:52px">
        <p class="kicker">ডিসিপ্লিন</p>
        <h2>ক্যাম্পাস শৃঙ্খলা</h2>
      </div>
      <div class="grid grid-2">
        <div class="card">
          <h3>সাপ্তাহিক ভিজিল্যান্স টিম</h3>
          <p>প্রতিদিন দায়িত্বপ্রাপ্ত দুই-তিন জন শিক্ষক ক্যাম্পাসের শৃঙ্খলা, শ্রেণিকক্ষের উপস্থিতি ও অনিয়মের বিষয়ে নজর রাখেন।</p>
          <div class="tablewrap" style="margin-top:10px">
            <table class="data" style="min-width:460px">
              <thead><tr><th scope="col">বার</th><th scope="col">টিম লিডার</th><th scope="col">সদস্য</th></tr></thead>
              <tbody>
${C.vigilance.map((v) => `                <tr><th scope="row">${escape(v.dayBn)}</th><td>${escape(v.leader)}</td><td>${v.members.map(escape).join(', ')}</td></tr>`).join('\n')}
              </tbody>
            </table>
          </div>
        </div>
        <div class="stack" style="--stack-gap:14px">
          ${K.callout('শ্রেণিকক্ষে নিয়মিত উপস্থিতি, পরিষ্কার-পরিচ্ছন্নতা ও ভদ্র আচরণ — এই তিনটি মূলনীতির ওপর ক্যাম্পাসের দৈনন্দিন শৃঙ্খলা দাঁড়িয়ে আছে।', { title: 'মূলনীতি', ic: 'shield' })}
          ${K.callout('ভিজিল্যান্স টিমের তালিকা কলেজের প্রকাশিত তথ্য থেকে নেওয়া; দায়িত্ব বদলাতে পারে।', { title: 'সতর্কতা', tone: 'warn', ic: 'info' })}
          <a class="btn btn--ghost" href="/teachers/">শিক্ষক পরিচিতি দেখুন ${icon('arrow')}</a>
        </div>
      </div>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'ক্যাম্পাস ও ডিসিপ্লিন',
    description: 'চুনারুঘাট সরকারি কলেজের ক্যাম্পাস, একাডেমিক ভবন, বিজ্ঞানাগার, ICT ল্যাব, খেলার মাঠ ও ভিজিল্যান্স টিম।',
    main,
  });
}

function governance() {
  const page = S.byId.governance;
  const council = data.teachers.council;
  const main = `${L.pageHero({
    page,
    title: 'শিক্ষক <span style="color:var(--emerald)">পরিষদ</span>',
    lede: 'কলেজ পরিচালনার সিদ্ধান্ত প্রক্রিয়ায় শিক্ষক পরিষদের ভূমিকা। যোগাযোগের তথ্য কলেজের প্রকাশিত তালিকা থেকে নেওয়া।',
    aside: `<div class="factrow"><span>সভাপতি</span><b>অধ্যক্ষ</b></div><div class="factrow"><span>কমিটি সদস্য</span><b>${bn(council.length)} জন</b></div>`,
  })}
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div>
        <h2 style="margin-bottom:14px">পরিষদের দায়িত্ব</h2>
        <p>শিক্ষক পরিষদ কলেজের একাডেমিক ও সাংগঠনিক বিষয়ে পরামর্শ দেয় — পরীক্ষার কেন্দ্রসহায়ক ব্যবস্থাপনা, সহশিক্ষা কার্যক্রম, ভিজিল্যান্স ও বিভাগীয় সমন্বয়। সভাপতি হিসেবে অধ্যক্ষ এবং নির্বাচিত / মনোনীত প্রতিনিধি সদস্যগণ পরিষদ পরিচালনা করেন।</p>
        <div class="grid grid-2" style="margin-top:22px">
${council.map((m) => `          <div class="card"><div class="card__head"><span class="card__icon">${icon('users')}</span><span class="card__index">${escape(m.roleBn)}</span></div><h3 style="font-size:1rem">${escape(m.name)}</h3>${m.tel ? `<a class="teacher__tel" href="tel:${escape(m.tel)}">${icon('phone')}<span dir="ltr">${escape(m.phone)}</span></a>` : ''}</div>`).join('\n')}
        </div>
        <h3 style="margin:34px 0 12px">সভাপতি ও অধ্যক্ষ</h3>
        ${K.teacherCard({ ...data.teachers.principal, post: 'অধ্যক্ষ' }, { principal: true })}
        <div style="margin-top:20px">${K.callout('পদবি, যোগাযোগ ও পরিষদের গঠন সময়ের সঙ্গে বদলাতে পারে। কোনো সিদ্ধান্তের জন্য কলেজ অফিসের সর্বশেষ নোটিশ দেখুন।', { tone: 'warn', ic: 'info' })}</div>
      </div>
      <aside class="stack" style="--stack-gap:14px">
        <div class="card"><h3 style="font-size:1rem">বিভাগসমূহ</h3><div class="pill-row" style="margin-top:10px">${[['science', 'বিজ্ঞান'], ['humanities', 'মানবিক'], ['commerce', 'ব্যবসায় শিক্ষা']].map(([id, name]) => `<a class="chip" href="/departments/${id}/">${name}</a>`).join('')}</div></div>
        <div class="card"><h3 style="font-size:1rem">শিক্ষক তালিকা</h3><p class="small muted" style="margin-top:6px">${K.teacherCount('total', data.teachers.departments.reduce((n, d) => n + d.teachers.length, 0))} জন শিক্ষক ও অধ্যক্ষের পূর্ণ পরিচিতি।</p><a class="btn btn--ghost btn--block" style="margin-top:12px" href="/teachers/">দেখুন ${icon('arrow')}</a></div>
      </aside>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'শিক্ষক পরিষদ',
    description: 'চুনারুঘাট সরকারি কলেজের শিক্ষক পরিষদের সদস্য, দায়িত্ব ও যোগাযোগের তথ্য।',
    main,
  });
}

function gallery() {
  const page = S.byId.gallery;
  const G = data.archiveGallery;
  const main = `${L.pageHero({
    page,
    title: 'ফটো ও <span style="color:var(--emerald)">ভিডিও গ্যালারি</span>',
    lede: 'ক্যাম্পাসের ছবি এবং পুরোনো কলেজ ওয়েবসাইটে সংরক্ষিত ছবি ও শিক্ষামূলক ভিডিওর সংগ্রহ।',
  })}
  <section class="section">
    <div class="wrap">
      <div class="pill-row"><a class="chip" href="#photos">ফটো গ্যালারি</a><a class="chip" href="#videos">ভিডিও গ্যালারি</a><a class="chip" href="/notices/#college-notice">পুরোনো কলেজ বিজ্ঞপ্তি</a></div>
      <h2 id="photos" style="margin:36px 0 12px">ফটো গ্যালারি</h2>
      <p class="lead">ক্যাম্পাসের ছবির পাশাপাশি ১৪ এপ্রিল ২০২৬-এ সংরক্ষিত পুরোনো অফিসিয়াল মূল পৃষ্ঠার ছবিগুলোর লিংক। পুরোনো ছবিগুলো আর্কাইভে থাকলে আপনার অনুরোধে লোড হবে; না খুললে মূল পৃষ্ঠাটি দেখুন। ফাইলের নাম থেকে কোনো অনুষ্ঠান বা তারিখ অনুমান করা হয়নি।</p>
      <div class="archive-grid" style="margin-top:20px">
        <figure class="archive-card"><a href="/assets/photos/campus.webp"><img class="archive-card__image" src="/assets/photos/campus.webp" width="1000" height="400" loading="lazy" alt="চুনারুঘাট সরকারি কলেজের ভবন ও ক্যাম্পাস"></a><figcaption class="archive-card__body"><h3>আমাদের ক্যাম্পাস</h3><p>সাইটে সংরক্ষিত ক্যাম্পাসের ছবি।</p></figcaption></figure>
${G.photos.map((photo, i) => `        <figure class="archive-card" data-archive-photo="${escape(photo.url)}" data-photo-alt="${escape(photo.captioned ? photo.titleBn + ' — পুরোনো সাইটের ক্যাপশন অনুযায়ী' : 'পুরোনো কলেজ ওয়েবসাইটের মূল পৃষ্ঠার ছবি ' + bn(i + 1))}">
          <div class="archive-card__frame"><span data-photo-placeholder>পুরোনো আর্কাইভের ছবি</span></div>
          <figcaption class="archive-card__body"><h3>${escape(photo.titleBn)}</h3><p>${photo.captioned ? 'পুরোনো সাইটের ক্যাপশন; ছবির নির্দিষ্ট তারিখ স্বাধীনভাবে যাচাই করা হয়নি।' : 'পুরোনো মূল পৃষ্ঠায় থাকা ছবি; বিষয়বস্তু ও ছবির তারিখ যাচাই করা যায়নি।'}</p><button type="button" class="btn btn--ghost btn--sm" data-photo-load hidden>ছবি লোড করুন</button><p class="tiny muted" role="status" data-photo-status>ছবি দেখতে আর্কাইভের সংযোগ প্রয়োজন।</p><a class="link-more" href="${escape(photo.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">আর্কাইভে মূল ছবি ${icon('external')}</a></figcaption>
        </figure>`).join('\n')}
      </div>
      <p class="small muted" style="margin-top:16px">ছবির উৎস: <a href="${escape(G.homepage)}" target="_blank" rel="noopener noreferrer">কলেজ সাইটের সংরক্ষিত মূল পৃষ্ঠা</a>। সংরক্ষণের তারিখ মানেই প্রতিটি ছবির প্রকাশ বা তোলার তারিখ নয়। ছবির অধিকার মূল স্বত্বাধিকারীদের।</p>
      <h2 id="videos" style="margin:48px 0 12px">ভিডিও গ্যালারি</h2>
      <p class="lead">পুরোনো সাইটের ভিডিও তালিকায় থাকা শিক্ষামূলক ভিডিও। দেখতে YouTube খুলবে; ভিডিওগুলোর বর্তমান প্রাপ্যতা যাচাই করা যায়নি। পৃষ্ঠা ২ ও ৩-এর তালিকা ১৫ নভেম্বর ২০২৫-এর সংরক্ষণ থেকে।</p>
      <div class="archive-video-grid" style="margin-top:20px">
${G.videos.map((v, i) => `        <article class="archive-video card"><span class="tag">ভিডিও ${bn(i + 1)} · আর্কাইভ তালিকা ${bn(v.sourcePage)}</span><h3>${escape(v.titleBn)}</h3><a class="btn btn--ghost btn--sm" href="https://www.youtube.com/watch?v=${escape(v.id)}" target="_blank" rel="noopener noreferrer">YouTube-এ দেখুন ${icon('external')}</a></article>`).join('\n')}
      </div>
      <p class="small muted" style="margin-top:16px">উৎস: সংরক্ষিত ভিডিও তালিকা — ${G.videoSources.map((url, i) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">পৃষ্ঠা ${bn(i + 1)}</a>`).join(' · ')}। এই সাইট স্বয়ংক্রিয়ভাবে YouTube লোড করে না।</p>
    </div>
  </section>`;
  return L.document({ page, title: 'ফটো ও ভিডিও গ্যালারি', description: 'চুনারুঘাট সরকারি কলেজের ক্যাম্পাস, সংরক্ষিত ছবি ও পুরোনো ওয়েবসাইটের ভিডিও গ্যালারি।', main });
}

function notices() {
  const page = S.byId.notices;
  const A = C.archive;
  const main = `${L.pageHero({
    page,
    title: 'নোটিশ ও <span style="color:var(--emerald)">আর্কাইভ</span>',
    lede: 'সাইটের আপডেট ও পুরোনো অফিসিয়াল ওয়েবসাইটের সংরক্ষিত তথ্য। এগুলো বর্তমান কলেজ বিজ্ঞপ্তির বিকল্প নয়।',
  })}
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div>
        ${K.boardNotice(data.notices.notices.find(n => n.id === 'sylhet-hsc-2027-selection'))}
        <section class="card meeting-notice" id="college-notice" aria-labelledby="college-notice-title">
          <p class="kicker">পুরোনো কলেজ বিজ্ঞপ্তি · নং ২০২৬/৭৭ · ৩০ নভেম্বর ২০২৬</p>
          <h2 id="college-notice-title" style="margin:10px 0 12px">১–৮ ডিসেম্বর ২০২৬: শ্রেণি ও পাঠদান বন্ধের পুরোনো বিজ্ঞপ্তি</h2>
          <p>উৎসে প্রকাশিত বিজ্ঞপ্তি অনুযায়ী ২০২৬ সালের উচ্চ মাধ্যমিক সার্টিফিকেট (সাপ্লিমেন্টারি) পরীক্ষার কারণে <strong>১ ডিসেম্বর থেকে ৮ ডিসেম্বর ২০২৬ পর্যন্ত</strong> কলেজের পাঠদান ও শ্রেণি কার্যক্রম বন্ধ রাখার নির্দেশ ছিল। এটি অতীতের বিজ্ঞপ্তি, বর্তমান বন্ধের ঘোষণা নয়।</p>
          <p>সে সময় সরকারি ছুটির দিন ব্যতীত অফিসের সকল কার্যক্রম যথারীতি চালু রাখার কথা ছিল।</p>
          <p class="small muted">বিজ্ঞপ্তির অনুলিপি উৎস সাইট থেকে নেওয়া। পরবর্তী পরিবর্তন বা নির্দেশনা কলেজ অফিসে নিশ্চিত করুন।</p>
          <figure style="margin:16px 0"><a href="/assets/photos/class-suspended-notice-2026.jpg" target="_blank" rel="noopener noreferrer"><img src="/assets/photos/class-suspended-notice-2026.jpg" width="1996" height="2844" loading="lazy" style="display:block;max-width:100%;height:auto" alt="বিজ্ঞপ্তি নং ২০২৬/৭৭: ১–৮ ডিসেম্বর ২০২৬ শ্রেণি ও পাঠদান বন্ধ"></a><figcaption class="small muted">বিজ্ঞপ্তির ছবি — বড় করে দেখতে চাপুন</figcaption></figure>
          <p class="small" style="margin-top:12px"><a href="https://chugc.bond/#college-notice" target="_blank" rel="noopener noreferrer">উৎস রিপোজিটরি দেখুন ${icon('external')}</a></p>
        </section>
        <details class="panel" id="parents-meeting" style="margin-top:16px"><summary>আগের বিজ্ঞপ্তি: অভিভাবক সমাবেশ–২০২৬</summary><div class="panel__body"><p>বিজ্ঞপ্তি নং ২০২৬/৬৫, ১৭ নভেম্বর ২০২৬: বিজ্ঞান ও ব্যবসায় শিক্ষা ২৯ নভেম্বর; মানবিক ৩০ নভেম্বর ২০২৬, সকাল ১১টা, ০২ নং হলরুম। এটি পূর্বের সময়সূচি।</p><a href="/assets/photos/parents-meeting-notice-2026.jpg">পুরোনো বিজ্ঞপ্তির ছবি</a></div></details>
        <h2 style="margin:38px 0 16px">সাইটের আপডেট</h2>
        <!-- editorial-updates -->
${K.noticeList(data.notices.notices.filter(n => n.id !== 'sylhet-hsc-2027-selection'))}
        <h2 id="recent-sources" style="margin:44px 0 12px">সাম্প্রতিক তথ্য ও সূত্র</h2>
        <p class="small muted">অনুসন্ধানের তারিখ: ${escape(data.recentSources.checkedDateBn)}। ${escape(data.recentSources.caveatBn)}</p>
        <div class="stack" style="--stack-gap:12px">
${data.recentSources.reports.map((r) => `          <div class="card"><span class="tag">সংবাদপ্রতিবেদন · ${escape(r.dateBn)}</span><h3 style="font-size:1.05rem">${escape(r.titleBn)}</h3><p>${escape(r.summaryBn)}</p><a class="link-more" href="${escape(r.url)}" target="_blank" rel="noopener noreferrer">${escape(r.publisherBn)}-এর প্রতিবেদন ${icon('external')}</a></div>`).join('\n')}
          <div class="card"><h3 style="font-size:1.05rem">কলেজের সূচিবদ্ধ পুরোনো নোটিশ</h3><p>অনুসন্ধানে কলেজের নোটিশ তালিকায় নিচের শিরোনাম পাওয়া গেছে। এগুলো ২০২৬ সালের পুরোনো বিজ্ঞপ্তি; বিস্তারিত ও বর্তমান কার্যকারিতা সরাসরি যাচাই করা যায়নি।</p><ul>${data.recentSources.indexedNotices.map((n) => `<li>${escape(n.dateBn)} — ${escape(n.titleBn)}</li>`).join('')}</ul><a class="link-more" href="https://chugc.edu.bd/?page_id=17" target="_blank" rel="noopener noreferrer">কলেজের নোটিশ তালিকা ${icon('external')}</a>${K.domainStatus()}</div>
        </div>
        <h2 id="archive" style="margin:44px 0 12px">পুরোনো সাইটের সংরক্ষিত তথ্য</h2>
        <p>${escape(C.identity.nameBn)}-এর পুরোনো অফিসিয়াল সাইট <span style="font-family:var(--font-serif)">chugc.edu.bd</span> ${escape(A.captureDateBn)} তারিখে সংরক্ষণ (archive) করা হয়েছিল। নিচের তথ্যগুলো সেই সংরক্ষিত পৃষ্ঠা থেকে — এগুলো বর্তমান নির্দেশনা নয়।</p>
        <div class="stack" style="--stack-gap:12px">
${A.notices.map((n) => `          <div class="card"><span class="tag">${escape(n.dateBn)} · পুরোনো প্রকাশনা</span><h3 style="font-size:1.05rem">${escape(n.titleBn)}</h3><p>${escape(n.summaryBn)}</p><a class="link-more" href="${escape(n.url)}" target="_blank" rel="noopener noreferrer">সংরক্ষিত উৎস ${icon('external')}</a></div>`).join('\n')}
        </div>
        <div class="card" style="margin-top:16px"><h3>১৪ এপ্রিল ২০২৬-এর মূল পৃষ্ঠায় থাকা অন্যান্য বিজ্ঞপ্তির শিরোনাম</h3><p class="small muted">এই তালিকা সংরক্ষিত মূল পৃষ্ঠা থেকে; প্রকাশের সঠিক তারিখ ও বিস্তারিত যাচাই করা যায়নি। পুরোনো বিজ্ঞপ্তি বর্তমান নির্দেশনা নয়।</p><ul><li>২০২৪ সালের বিএ পাস ২য় বর্ষের পরীক্ষার প্রবেশপত্র ডাউনলোড সংক্রান্ত বিজ্ঞপ্তি</li><li>বাংলা নববর্ষ ১৪৩৩ উপলক্ষ্যে গৃহীত কর্মসূচি</li><li>বার্ষিক ক্রীড়া প্রতিযোগিতার সংশোধিত সময়সূচি</li><li>একাদশ ও দ্বাদশ শ্রেণির ক্লাস রুটিন</li><li>আর্থিকভাবে অসচ্ছল, প্রান্তিক, সুবিধাবঞ্চিত অথচ মেধাবী শিক্ষার্থীর শিক্ষাবৃত্তি তথ্য ছক</li><li>তথ্য প্রদানকারী কর্মকর্তা</li></ul><a href="${escape(A.homepageUrl)}" target="_blank" rel="noopener noreferrer">সংরক্ষিত মূল পৃষ্ঠা দেখুন ${icon('external')}</a></div>
        <div id="archive-warning" style="margin-top:20px">${K.callout('<strong>উপবৃত্তি বা ভর্তির নামে অপরিচিত ব্যক্তির টাকা দাবি যাচাই করুন।</strong> কলেজের নাম ব্যবহার করে টাকা দাবি করলে সঙ্গে সঙ্গে কলেজ অফিসে জানান; কোনো ব্যক্তিগত নম্বরে টাকা পাঠাবেন না।', { tone: 'danger', ic: 'warning' })}</div>
      </div>
      <aside class="stack" style="--stack-gap:14px">
        <div class="card">
          <h3 style="font-size:1rem">আর্কাইভের মূল পৃষ্ঠা</h3>
          <p class="small muted" style="margin-top:6px">সংরক্ষণের তারিখ: ${escape(A.captureDateBn)}</p>
          <a class="btn btn--ghost btn--block" style="margin-top:12px" href="${escape(A.homepageUrl)}" target="_blank" rel="noopener noreferrer">আর্কাইভ খুলুন ${icon('external')}</a>
          <p class="tiny muted" style="margin-top:10px">capture date তথ্য হালনাগাদের তারিখ নয়।</p>
        </div>
        <div class="card">
          <h3 style="font-size:1rem">সাইটের নোটিশ</h3>
          <p class="small muted" style="margin-top:6px">এই সাইটের কোনো তথ্য ভুল মনে হলে বা নতুন তথ্য যোগ করতে চাইলে জানান।</p>
          <a class="btn btn--ghost btn--block" style="margin-top:12px" href="/feedback/">মতামত জানান ${icon('edit')}</a>
        </div>
      </aside>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'নোটিশ ও আর্কাইভ',
    description: 'চুনারুঘাট সরকারি কলেজের সাম্প্রতিক নোটিশ এবং পুরোনো অফিসিয়াল ওয়েবসাইটের সংরক্ষিত তথ্য ও সতর্কতা।',
    main,
  });
}

function contact() {
  const page = S.byId.contact;
  const main = `${L.pageHero({
    page,
    title: 'যোগাযোগ',
    lede: 'কলেজ অফিস, শিক্ষক ও অনলাইন সেবা — কোন প্রয়োজনে কোথায় যোগাযোগ করবেন।',
    aside: `<div class="factrow"><span>অফিস সময়</span><b>৯টা–৪টা</b></div><div class="factrow"><span>ছুটি</span><b>শুক্র–শনি</b></div>`,
  })}
  <section class="section">
    <div class="wrap">
      <div class="contact-grid">
        <div class="contact-card">${icon('pin')}<h3>ঠিকানা</h3><p>${escape(C.identity.addressBn)}</p></div>
        <div class="contact-card">${icon('phone')}<h3>ফোন</h3><a href="tel:${C.contact.phones[0].dial}" dir="ltr">${escape(C.contact.phones[0].display)}</a><p class="tiny muted">${escape(C.contact.phones[1].labelBn)}: <span dir="ltr">${escape(C.contact.phones[1].display)}</span></p></div>
        <div class="contact-card">${icon('mail')}<h3>ই-মেইল</h3><a href="mailto:${C.contact.email}" dir="ltr">${escape(C.contact.email)}</a></div>
        <div class="contact-card">${icon('clock')}<h3>অফিস সময়</h3><p>${escape(C.contact.officeHoursBn)}</p></div>
      </div>

      <div class="grid grid-sidebar" style="margin-top:36px">
        <div>
          <h2 style="margin-bottom:14px">কোথায় কী জন্য যোগাযোগ</h2>
          <div class="tablewrap" tabindex="0" role="region" aria-label="যোগাযোগের নির্দেশনা">
            <table class="data">
              <thead><tr><th scope="col">প্রয়োজন</th><th scope="col">যোগাযোগের স্থান</th><th scope="col">মাধ্যম</th></tr></thead>
              <tbody>
                <tr><th scope="row">ভর্তি, ফি ও একাডেমিক রেকর্ড</th><td>eShiksa শিক্ষার্থী পোর্টাল / কলেজ অফিস</td><td>পোর্টাল · ফোন</td></tr>
                <tr><th scope="row">সনদ, প্রশংসাপত্র, ছাড়পত্র</th><td>কলেজ অফিস</td><td>সরাসরি · ফোন</td></tr>
                <tr><th scope="row">বিষয়ভিত্তিক শিক্ষকের তথ্য</th><td>শিক্ষক পরিচিতি পেজ</td><td>মোবাইল</td></tr>
                <tr><th scope="row">সাইটে ভুল তথ্য বা মতামত</th><td>সাইট টিম</td><td><a href="/feedback/">মতামত ফর্ম</a> · <a href="/mahadin/">Mahadin-এর যোগাযোগ</a></td></tr>
                <tr><th scope="row">পরীক্ষা সংক্রান্ত প্রশ্ন</th><td>সিলেট শিক্ষা বোর্ড / কলেজ পরীক্ষা কেন্দ্র</td><td>বোর্ড নোটিশ</td></tr>
              </tbody>
            </table>
          </div>
          <p class="table-note">কলেজ অফিসের তথ্য সংশ্লিষ্ট কর্তৃপক্ষের কাছে যাচাই করুন। সাইট পোর্টালের পাসওয়ার্ড চায় না; মতামত ফর্মে দেওয়া যোগাযোগের তথ্য পাঠানো হয়।</p>

          <h2 style="margin:36px 0 12px">সাইট সম্পর্কে মতামত</h2>
          <p>সাইটের কোনো তথ্য ভুল, পুরোনো বা অসম্পূর্ণ মনে হলে, অথবা কোনো নতুন তথ্য যোগ করতে চাইলে জানান।</p>
          <a class="btn" href="/feedback/">মতামত জানান ${icon('arrow')}</a>
        </div>
        <aside class="stack" style="--stack-gap:14px">
          <div class="card" style="background:var(--forest);color:#e8f1eb;border-color:transparent">
            <h3 style="color:#fff;font-size:1rem">eShiksa পোর্টাল</h3>
            <p style="color:#c3d5ca;font-size:.87rem;margin-top:8px">ভর্তি, ফি ও ফলাফলের তথ্যের জন্য একটি বিকল্প সেবা।</p>
            <a class="btn btn--onDark btn--block" style="margin-top:10px" href="${escape(C.portals[1].url)}" target="_blank" rel="noopener noreferrer">খুলুন ${icon('external')}</a>
          </div>
          <div class="card">
            <h3 style="font-size:1rem">শিক্ষকদের মোবাইল</h3>
            <p class="small muted" style="margin-top:6px">বিষয়ভিত্তিক শিক্ষকের যোগাযোগের নম্বর।</p>
            <a class="btn btn--ghost btn--block" style="margin-top:10px" href="/teachers/">তালিকা দেখুন ${icon('arrow')}</a>
          </div>
        </aside>
      </div>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'যোগাযোগ',
    description: 'চুনারুঘাট সরকারি কলেজের ঠিকানা, ফোন, ই-মেইল, অফিস সময় এবং কোন প্রয়োজনে কোথায় যোগাযোগ করবেন তার নির্দেশনা।',
    main,
  });
}

function colophon() {
  const page = S.byId.colophon;
  const main = `${L.pageHero({
    page,
    title: 'সাইট <span style="color:var(--emerald)">সম্পর্কে</span>',
    lede: 'এই তথ্যসেবা কীভাবে তৈরি, তথ্য কোথা থেকে এসেছে, এবং এর সীমা কী।',
  })}
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div class="stack" style="--stack-gap:26px">
        <div>
          <h2 style="margin-bottom:10px">এটি কী</h2>
          <p>${escape(C.identity.nameBn)}-এর জন্য শিক্ষার্থী ও শুভাকাঙ্ক্ষীদের উদ্যোগে তৈরি একটি তথ্যসেবা। এখানে কলেজের পরিচিতি, একাডেমিক বিষয়, ক্লাস রুটিন, শিক্ষক পরিচিতি ও শিক্ষার্থীদের জন্য স্টাডি টুল — সব একসঙ্গে সাজানো।</p>
          ${K.callout('<strong>এটি কলেজের আনুষ্ঠানিক ওয়েবসাইট নয়</strong> এবং কোনো সরকারি অনুমোদন বা প্রতিনিধিত্বের দাবি করে না।', { tone: 'warn', ic: 'warning' })}
        </div>
        <div>
          <h2 style="margin-bottom:10px">তথ্যের উৎস</h2>
          <ul>
            <li>কলেজের প্রকাশিত <strong>পরিচিতি পুস্তিকা</strong> — প্রতিষ্ঠার ইতিহাস, লক্ষ্য, শিক্ষক-তালিকা, রুটিন ও কোর্স তালিকা।</li>
            <li>কলেজের <strong>শিক্ষক পরিচিতি</strong> ও ভিজিল্যান্স টিম তালিকা।</li>
            <li><strong>সিলেট শিক্ষা বোর্ড</strong> ও সংবাদভিত্তিক সম্ভাব্য HSC ২০২৭ পরীক্ষার তারিখ তালিকা (স্পষ্টভাবে “চূড়ান্ত নয়” হিসেবে চিহ্নিত)।</li>
            <li>পুরোনো অফিসিয়াল সাইটের <strong>ওয়েব আর্কাইভ</strong> সংস্করণ (আর্কাইভ পেজে উল্লেখিত)।</li>
            <li>পাঠ্যপুস্তকভিত্তিক বহুনির্বাচনি অনুশীলন।</li>
          </ul>
        </div>
        <div>
          <h2 style="margin-bottom:10px">সেবা ও তথ্য ব্যবহার</h2>
          <ul>
            <li>এই সাইট কলেজ বা অন্য কোনো পোর্টালের পাসওয়ার্ড চায় না।</li>
            <li>মতামত ফর্মে নাম, বিষয় ও মতামত দিতে হয়; মোবাইল নম্বর ও ইমেইল ঐচ্ছিক। পাঠালে তথ্য Cloudflare Worker হয়ে Google Apps Script-এ যায়। সেখানে তথ্য কীভাবে সংরক্ষিত বা প্রক্রিয়াকৃত হয় তা পরিচালকের ব্যবস্থার ওপর নির্ভর করে।</li>
            <li>অধ্যায় ট্র্যাকিং, স্টাডি নোট ও কাজের তালিকা আপনার ব্রাউজারে থাকে; কুইজের ফলাফল এই সেশনে দেখানো হয়। এসব স্টাডি ডেটা ফিডব্যাকের সঙ্গে পাঠানো হয় না।</li>
            <li>অ্যানালিটিক্স, বিজ্ঞাপন বা বাইরের সার্ভার থেকে লোড করা স্ক্রিপ্ট নেই। বিষয়ভিত্তিক অ্যানিমেশনের কোড স্থানীয়ভাবে সংরক্ষিত।</li>
            <li>কোনো সরকারি সনদ, মার্কশিট বা আইনি নথি তৈরি বা যাচাই করে না।</li>
          </ul>
        </div>
        <div>
          <h2 style="margin-bottom:10px">প্রযুক্তি ও অ্যাক্সেসিবিলিটি</h2>
          <p>বেশিরভাগ পেজ আগে থেকে তৈরি স্ট্যাটিক ফাইল হিসেবে পরিবেশিত হয়। পাশাপাশি Cloudflare Worker সার্ভার-সাইড কাজ করে, যেমন মতামত পাঠানো ও হোস্ট অনুযায়ী পেজের মেটাডেটা সমন্বয়। মতামতের ব্যাকএন্ডে তথ্য সংরক্ষণের ব্যবস্থা থাকতে পারে; তার বিস্তারিত এখানে যাচাই করা হয়নি। বাংলা ফন্ট (Hind Siliguri, Noto Sans Bengali numerals) নিজস্ব সার্ভারে রাখা; কোনো ফন্ট CDN বা বাইরের CSS ফ্রেমওয়ার্ক ব্যবহার করা হয় না। কীবোর্ড নেভিগেশন, স্কিপ লিংক, ARIA লেবেল, বাংলা সংখ্যার জন্য আলাদা ফন্ট ও reduced-motion সাপোর্ট আছে। JavaScript বন্ধ থাকলেও মূল তথ্য ও লিংক দেখা যায়; স্টাডি টুল ও মতামত পাঠানোর মতো ফিচারে JavaScript দরকার।</p>
        </div>
        <div>
          <h2 style="margin-bottom:10px">কৃতিত্ব</h2>
          <p>তথ্য ও ধারণা: <strong><a href="/mahadin/">${escape(C.credits.requestedBy)}</a></strong> · ডিজাইন ও পরিচালনা: <strong>${escape(C.credits.builtBy)}</strong></p>
          <p class="tiny muted">ফটোগ্রাফির অধিকার মূল স্বত্বাধিকারীর; কোনো উন্মুক্ত লাইসেন্স বা কলেজের অনুমোদন দাবি করা হচ্ছে না।</p>
        </div>
      </div>
      <aside class="stack" style="--stack-gap:14px">
        <div class="card"><h3 style="font-size:1rem">সাইটম্যাপ</h3><p class="small muted" style="margin-top:6px">সব পেজের তালিকা এক পেজে।</p><a class="btn btn--ghost btn--block" style="margin-top:10px" href="/sitemap/">সাইটম্যাপ ${icon('arrow')}</a></div>
        <div class="card"><h3 style="font-size:1rem">মতামত</h3><p class="small muted" style="margin-top:6px">ভুল তথ্য বা পরামর্শ জানান।</p><a class="btn btn--ghost btn--block" style="margin-top:10px" href="/feedback/">যোগাযোগ করুন ${icon('edit')}</a></div>
      </aside>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'সাইট সম্পর্কে',
    description: 'chugc.site কী, তথ্যের উৎস, সীমাবদ্ধতা, প্রযুক্তি, অ্যাক্সেসিবিলিটি ও কৃতিত্ব।',
    main,
  });
}

module.exports = { intro, history, campus, governance, gallery, notices, contact, colophon };
