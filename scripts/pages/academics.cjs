'use strict';
const { data, bn, escape, escapeAttr, subjectById, deptOrder, totalChapters } = require('../lib/core.cjs');
const { icon } = require('../lib/icons.cjs');
const L = require('../lib/layout.cjs');
const K = require('../lib/components.cjs');
const S = require('../lib/structure.cjs');

const C = data.college;
const DEPT_PAGES = {
  science: { nameBn: 'বিজ্ঞান বিভাগ', labBn: 'পদার্থ, রসায়ন ও জীববিজ্ঞানের ব্যবহারিক ল্যাব', icon: 'flask' },
  humanities: { nameBn: 'মানবিক বিভাগ', labBn: 'ইতিহাস, পৌরনীতি, সমাজবিজ্ঞান ও অর্থনীতি', icon: 'book' },
  commerce: { nameBn: 'ব্যবসায় শিক্ষা বিভাগ', labBn: 'হিসাববিজ্ঞান, ব্যবস্থাপনা, ফিন্যান্স ও বিপণন', icon: 'briefcase' },
};

function overview() {
  const page = S.byId.academics;
  const main = `${L.pageHero({
    page,
    title: 'একাডেমিক <span style="color:var(--emerald)">কার্যক্রম</span>',
    lede: 'উচ্চমাধ্যমিক থেকে স্নাতক — তিন স্তরের শিক্ষা, চারটি সম্মান বিভাগ এবং প্রতিটি শ্রেণির জন্য নির্ধারিত বিষয় ও রুটিন।',
    aside: `<div class="factrow"><span>শিক্ষাস্তর</span><b>${bn(3)}</b></div><div class="factrow"><span>HSC বিষয়</span><b>${bn(17)}</b></div><div class="factrow"><span>অধ্যায়</span><b>${bn(totalChapters)}</b></div>`,
  })}
  <section class="section">
    <div class="wrap">
      ${K.chapterCountNote()}
      <div class="section-head">
        <p class="kicker">প্রোগ্রাম</p>
        <h2>শিক্ষা কার্যক্রমের স্তর</h2>
      </div>
      <div class="grid grid-3">
${C.about.programmes.map((p, i) => `        <div class="programme"><span class="programme__no">স্তর ${bn(i + 1).padStart(2, '০')}</span><h3>${escape(p.titleBn)}</h3><p>${escape(p.detailBn)}</p></div>`).join('\n')}
      </div>

      <div class="section-head" style="margin-top:56px">
        <p class="kicker">HSC বিভাগ</p>
        <h2>তিন বিভাগ ও তাদের বিষয়</h2>
        <p class="lead">প্রতিটি বিভাগে বাংলা, ইংরেজি ও তথ্য ও যোগাযোগ প্রযুক্তি (ICT) সাধারণ বিষয় হিসেবে পড়ানো হয়।</p>
      </div>
${K.departmentCards()}

      <div class="section-head" style="margin-top:56px">
        <p class="kicker">সময়সূচি</p>
        <h2>শ্রেণি ও রুটিন</h2>
      </div>
      <div class="grid grid-2">
        <div class="card card--hover"><div class="card__head"><span class="card__icon">${icon('calendar')}</span></div><h3>কলেজের ক্লাস রুটিন</h3><p>একাদশ ও দ্বাদশ শ্রেণির তিন বিভাগের সাপ্তাহিক সময়সূচি, সাধারণ ক্লাস ও বিরতিসহ।</p><div class="card__foot"><a class="link-more" href="/routine/">রুটিন দেখুন ${icon('arrow')}</a></div></div>
        <div class="card card--hover"><div class="card__head"><span class="card__icon">${icon('file')}</span></div><h3>HSC ২০২৭ পরীক্ষা</h3><p>সম্ভাব্য পরীক্ষার তারিখ ও বিভাগভিত্তিক পত্রের তালিকা — চূড়ান্ত নয়।</p><div class="card__foot"><a class="link-more" href="/exam-2027/">ক্যালেন্ডার দেখুন ${icon('arrow')}</a></div></div>
      </div>

      <div class="section-head" style="margin-top:56px">
        <p class="kicker">স্নাতক</p>
        <h2>জাতীয় বিশ্ববিদ্যালয়ের অধীনে</h2>
        <p class="lead">স্নাতক (পাস) কোর্স এবং বাংলা, ইতিহাস, রাষ্ট্রবিজ্ঞান ও ব্যবস্থাপনা বিষয়ে চার বছর মেয়াদি সম্মান কোর্স।</p>
      </div>
      <a class="card card--hover card--link" href="/honours/" style="display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:20px">
        <div>
          <h3 style="margin-bottom:6px">স্নাতক (সম্মান) — বাংলা ও ইতিহাস</h3>
          <p style="margin:0">বর্ষভিত্তিক কোর্স তালিকা, বিভাগীয় প্রধান ও ক্লাসের দিন।</p>
        </div>
        ${icon('arrow')}
      </a>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'একাডেমিক কার্যক্রম',
    description: 'চুনারুঘাট সরকারি কলেজের HSC (বিজ্ঞান, মানবিক, ব্যবসায় শিক্ষা), ডিগ্রি (পাস) ও চারটি সম্মান কোর্সের একাডেমিক কার্যক্রম।',
    main,
  });
}

function departmentsIndex() {
  const page = S.byId.departments;
  const main = `${L.pageHero({
    page,
    title: 'বিভাগ<span style="color:var(--emerald)">সমূহ</span>',
    lede: 'বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা — প্রতিটি বিভাগের বিষয়, শিক্ষক ও অধ্যায়ভিত্তিক প্রস্তুতি।',
    aside: `<div class="factrow"><span>বিভাগ</span><b>${bn(3)}</b></div><div class="factrow"><span>মোট বিষয়</span><b>${bn(17)}</b></div>`,
  })}
  <section class="section">
    <div class="wrap">
      ${K.sectionHead({ kicker: 'HSC বিভাগ · প্রস্তুতি', title: 'তিন একাডেমিক বিভাগ', lede: 'বিভাগ কার্ডে ক্লিক করে বিষয়, শিক্ষক ও প্রস্তুতির পরিকল্পনা দেখুন।' })}
${K.departmentCards()}
      <div class="section-head" style="margin-top:56px"><p class="kicker">তুলনা</p><h2>বিভাগভিত্তিক বিষয় সংখ্যা</h2></div>
      <div class="tablewrap" tabindex="0" role="region" aria-label="বিভাগভিত্তিক বিষয় ও অধ্যায় সংখ্যা">
        <table class="data">
          <thead><tr><th scope="col">বিভাগ</th><th scope="col">বিষয়</th><th scope="col">বিভাগীয় তালিকা-এন্ট্রি</th><th scope="col">শিক্ষক</th></tr></thead>
          <tbody>
${deptOrder.map((d) => {
  const subs = data.subjects.subjects.filter((s) => s.group === d.group);
  const dept = data.teachers.departments.find((x) => x.id === d.id);
  return `            <tr><th scope="row">${escape(d.nameBn)}</th><td>${bn(subs.length)}</td><td>${bn(subs.reduce((n, s) => n + s.chapters.length, 0))}</td><td>${K.teacherCount(d.id, dept ? dept.teachers.length : 0)}</td></tr>`;
}).join('\n')}
          </tbody>
        </table>
      </div>
      ${K.chapterCountNote()}
    </div>
  </section>`;
  return L.document({
    page,
    title: 'বিভাগসমূহ',
    description: 'বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা বিভাগের বিষয়, শিক্ষক ও অধ্যায়ভিত্তিক প্রস্তুতির তালিকা।',
    main,
  });
}

function departmentPages() {
  return deptOrder.map((d) => {
    const dept = data.teachers.departments.find((x) => x.id === d.id);
    const subs = data.subjects.subjects.filter((s) => s.group === d.group);
    const path = `/departments/${d.id}/`;
    const meta = DEPT_PAGES[d.id];
    const main = `${L.crumbs([{ labelBn: 'হোম', path: '/' }, { labelBn: 'একাডেমিক', path: '/departments/' }, { labelBn: meta.nameBn, path }])}
  <div class="pagehead">
    <div class="wrap pagehead__grid">
      <div>
        <p class="kicker">বিভাগ</p>
        <h1>${escape(meta.nameBn)}</h1>
        <p class="lead">${escape(meta.labBn)}। বিভাগের ${bn(subs.length)}টি বিষয়ের ${bn(subs.reduce((n, s) => n + s.chapters.length, 0))}টি অধ্যায় এবং ${K.teacherCount(d.id, dept ? dept.teachers.length : 0)} জন শিক্ষকের তথ্য এক জায়গায়।</p>
      </div>
      <div class="pagehead__aside">
        <div class="factrow"><span>বিষয়</span><b>${bn(subs.length)}</b></div>
        <div class="factrow"><span>শিক্ষক</span><b>${K.teacherCount(d.id, dept ? dept.teachers.length : 0)}</b></div>
        <div class="factrow"><span>রুটিন</span><b><a href="/routine/">দেখুন</a></b></div>
      </div>
    </div>
  </div>
  <section class="section">
    <div class="wrap">
      ${K.chapterCountNote()}
      <div class="section-head"><p class="kicker">বিষয়</p><h2>${escape(meta.nameBn)}-এর বিষয়</h2></div>
      <div class="dir">
${subs.map((s) => `        <a class="dir__item" href="/subjects/${s.id}/">${icon(s.icon)}<span><strong>${escape(s.nameBn)}</strong><small>${escape(s.nameEn)}</small></span><span class="dir__meta">${bn(s.chapters.length)} অধ্যায়</span></a>`).join('\n')}
      </div>

      <div class="section-head" style="margin-top:52px"><p class="kicker">শিক্ষক</p><h2>বিভাগীয় শিক্ষক</h2><p class="small muted">বিভাগের শিক্ষক পরিচিতি ও যোগাযোগ।</p></div>
      <div class="teacher-grid">
${(dept ? dept.teachers : []).map((t) => K.teacherCard(t)).join('\n')}
${K.newTeacherSlot(d.id, 'card')}
      </div>

      <div class="section-head" style="margin-top:52px"><p class="kicker">রুটিন</p><h2>সাপ্তাহিক ক্লাস সময়সূচি</h2><p class="small muted">বিভাগ অনুযায়ী সাপ্তাহিক সময়সূচি। <a href="/routine/">সম্পূর্ণ রুটিন ও উৎস দেখুন</a>।</p></div>
      ${K.classRoutineTable()}
    </div>
  </section>`;
    const titleBn = meta.nameBn;
    const doc = L.document({
      page: { ...S.byId.departments, path, id: `dept-${d.id}` },
      title: titleBn,
      description: `${meta.nameBn} — বিষয়, শিক্ষক ও ক্লাস রুটিন। চুনারুঘাট সরকারি কলেজ, HSC বিষয় ও প্রস্তুতি।`,
      main,
    });
    return { path, html: doc };
  });
}

function subjectsIndex() {
  const page = S.byId.subjects;
  const main = `${L.pageHero({
    page,
    title: 'বিষয় ও <span style="color:var(--emerald)">অধ্যায়</span>',
    lede: `${bn(totalChapters)}টি অধ্যায়, ${bn(17)}টি বিষয়ে সাজানো। প্রতিটি বিষয়ে ক্লিক করে অধ্যায়ভিত্তিক অগ্রগতি ট্র্যাক করুন।`,
    aside: `<div class="factrow"><span>বিষয়</span><b>${bn(17)}</b></div><div class="factrow"><span>অধ্যায়</span><b>${bn(totalChapters)}</b></div>`,
  })}
  <section class="section">
    <div class="wrap">
      ${K.chapterCountNote()}
      <div class="tabs" data-dir-tabs role="group" aria-label="বিভাগ অনুযায়ী বিষয় ফিল্টার">
        <button type="button" aria-pressed="true" data-dir-filter="all">সব বিষয়</button>
        <button type="button" aria-pressed="false" data-dir-filter="common">সাধারণ</button>
        <button type="button" aria-pressed="false" data-dir-filter="science">বিজ্ঞান</button>
        <button type="button" aria-pressed="false" data-dir-filter="humanities">মানবিক</button>
        <button type="button" aria-pressed="false" data-dir-filter="commerce">ব্যবসায় শিক্ষা</button>
      </div>
      <div class="dir" id="dir-list" style="margin-top:18px">
${data.subjects.subjects.map((s) => `        <a class="dir__item" href="/subjects/${s.id}/" data-group="${escapeAttr(s.group)}"><span class="card__icon" style="width:38px;height:38px;border-radius:6px">${icon(s.icon)}</span><span><strong>${escape(s.nameBn)}</strong><small>${escape(s.nameEn)} · ${escape(s.departmentBn)}</small></span><span class="dir__meta">${bn(s.chapters.length)} অধ্যায়</span></a>`).join('\n')}
      </div>
      <div style="margin-top:28px">${K.callout('অধ্যায়ের নাম উৎস রিপোজিটরি থেকে নেওয়া; এটি যাচাইকৃত সিলেবাস নয়। নিজের নিবন্ধিত বিষয় ও শিক্ষকের নির্দেশনা অনুসরণ করুন।', { title: 'সতর্কতা', tone: 'warn', ic: 'info' })}</div>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'বিষয় ও অধ্যায়',
    description: `${bn(17)}টি HSC বিষয়ের ${bn(totalChapters)}টি অধ্যায় — বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা।`,
    main,
  });
}

function subjectPages() {
  return data.subjects.subjects.map((s) => {
    const path = `/subjects/${s.id}/`;
    const dept = data.teachers.departments.find((d) => d.id === s.department);
    const deptPage = { bangla: 'humanities', english: 'humanities', science: 'science', humanities: 'humanities', commerce: 'commerce' }[s.department];
    const chapters = s.chapters.map((c) => `            <label class="chapter" id="chapter-${escapeAttr(c.key)}"><input type="checkbox" data-subject="${escapeAttr(s.id)}" data-key="${escapeAttr(c.key)}"><span>${escape(c.name)}</span></label>`).join('\n');
    const main = `${L.crumbs([{ labelBn: 'হোম', path: '/' }, { labelBn: 'বিষয়', path: '/subjects/' }, { labelBn: s.nameBn, path }])}
  <div class="pagehead subject-pagehead" data-scene="${escapeAttr(s.id)}">
    <div class="scene-stage" aria-hidden="true"></div>
    <div class="wrap pagehead__grid">
      <div>
        <p class="kicker">বিষয় · ${escape(dept ? dept.name : s.departmentBn)}</p>
        <h1>${escape(s.nameBn)}</h1>
        <p class="lead">${escape(s.nameEn)} — ${bn(s.chapters.length)}টি অধ্যায়। প্রতিটি অধ্যায় শেষ হলে টিক দিন; অগ্রগতি এই ব্রাউজারেই সংরক্ষিত থাকবে।</p>
        <button class="scene-toggle" type="button" data-motion-toggle aria-pressed="false" hidden>${icon('star')} <span data-motion-label>অ্যানিমেশন হালকা করুন</span></button>
      </div>
      <div class="pagehead__aside">
        <div class="factrow"><span>বিভাগ</span><b>${deptPage ? `<a href="/departments/${deptPage}/">${escape(dept ? dept.name : s.departmentBn)}</a>` : escape(dept ? dept.name : s.departmentBn)}</b></div>
        <div class="factrow"><span>মোট অধ্যায়</span><b>${bn(s.chapters.length)}</b></div>
        <div class="factrow"><span>ট্র্যাকার</span><b><a href="/tracker/">সব বিষয়</a></b></div>
      </div>
    </div>
  </div>
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div>
        <div class="card" style="margin-bottom:20px">
          <div class="card__head"><h2 style="font-size:1.1rem">অগ্রগতি</h2><span class="progress__label" data-progress-label>০/${bn(s.chapters.length)}</span></div>
          <div class="progress" data-progress-for="${escapeAttr(s.id)}" data-total="${s.chapters.length}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="${escapeAttr(s.nameBn)} অগ্রগতি">
            <span class="progress__track"><span class="progress__bar" data-progress-fill style="width:0%"></span></span>
          </div>
          <div class="badge-row" style="margin-top:14px">
            <a class="btn btn--ghost btn--sm" href="${s.id === 'ict' ? '/practice/#play-ict' : s.id === 'bangla' ? '/practice/#play-bangla' : '/practice/'}">${icon('chart')} MCQ অনুশীলন</a>
            <button class="btn btn--ghost btn--sm" type="button" data-reset-progress>${icon('close')} টিক মুছুন</button>
          </div>
        </div>
        <div class="card" id="video-classes" style="margin-bottom:20px">
          <p class="kicker">অনলাইন ক্লাস</p><h2 style="font-size:1.1rem;margin:8px 0">${escape(s.nameBn)} ভিডিও ক্লাস</h2>
          <p class="small">এই বিষয়ের ক্লাস YouTube-এ খুঁজে দেখুন।</p>
          <div class="card__foot"><a class="btn btn--ghost btn--sm" href="${escapeAttr(K.subjectClassUrl(s))}" target="_blank" rel="noopener noreferrer">YouTube-এ ক্লাস খুঁজুন ${icon('external')}</a><a class="link-more" href="/study/#video-classes">সব বিষয় ${icon('arrow')}</a></div>
        </div>
        <h2 style="margin-bottom:12px">অধ্যায় তালিকা</h2>
        <div class="chapter-list" role="group" aria-label="${escapeAttr(s.nameBn)} অধ্যায় তালিকা">
${chapters}
        </div>
        <p class="table-note">অধ্যায়ের তালিকা উৎস রিপোজিটরি থেকে নেওয়া; এটি যাচাইকৃত সিলেবাস নয়। টিক শুধু আপনার ব্রাউজারে সংরক্ষিত হয়।</p>
      </div>
      <aside class="stack" style="--stack-gap:14px">
        <div class="card"><h3 style="font-size:1rem">এই বিভাগের অন্য বিষয়</h3><div class="pill-row" style="margin-top:10px">${data.subjects.subjects.filter((o) => o.group === s.group && o.id !== s.id).map((o) => `<a class="chip" href="/subjects/${o.id}/">${escape(o.nameBn)}</a>`).join('')}</div></div>
        <div class="card"><h3 style="font-size:1rem">শিক্ষক</h3>${dept ? dept.teachers.map((t) => K.teacherSummary(t)).join('') + K.newTeacherSlot(dept.id, 'summary') : ''}<a class="btn btn--ghost btn--block" style="margin-top:10px" href="/teachers/">সব শিক্ষক ${icon('arrow')}</a></div>
        <div class="card"><h3 style="font-size:1rem">পড়ার পরিকল্পনা</h3><p class="small muted" style="margin-top:6px">সাপ্তাহিক পড়ার রুটিন ও ফোকাস সেশন।</p><a class="btn btn--ghost btn--block" style="margin-top:10px" href="/study/">স্টাডি প্ল্যান ${icon('arrow')}</a></div>
      </aside>
    </div>
  </section>`;
    const doc = L.document({
      page: { ...S.byId.subjects, path, id: `subject-${s.id}` },
      title: `${s.nameBn} — অধ্যায় ও প্রস্তুতি`,
      description: `${s.nameBn} (${s.nameEn}) — ${bn(s.chapters.length)}টি অধ্যায়ের তালিকা, অগ্রগতি ট্র্যাকার ও শিক্ষক তথ্য।`,
      main,
    });
    return { path, html: doc };
  });
}

function honours() {
  const page = S.byId.honours;
  const banglaYears = [
    { year: '১ম বর্ষ', items: ['বাংলাদেশ এবং বাঙালির ইতিহাস ও সংস্কৃতি', 'বাংলা ভাষার ইতিহাস ও ব্যবহারিক বাংলা', 'বাংলা কবিতা–১', 'বাংলা উপন্যাস–১', 'বাংলাদেশের ইতিহাস: ভাষা, সংস্কৃতি ও পরিচয়', 'তথ্য ও যোগাযোগ প্রযুক্তি', 'রাষ্ট্রবিজ্ঞান পরিচিতি', 'সমাজকর্ম পরিচিতি', 'সমাজবিজ্ঞান পরিচিতি'] },
    { year: '২য় বর্ষ', items: ['বাংলা সাহিত্যের ইতিহাস–১ (প্রাচীন ও মধ্যযুগ)', 'মধ্যযুগের কবিতা', 'বাংলা কবিতা–২', 'বাংলা নাটক–১', 'ইংরেজি', 'বাংলাদেশের সমাজবিজ্ঞান', 'রাজনৈতিক সংগঠন ও ব্রিটেন-মার্কিন যুক্তরাষ্ট্রের রাজনৈতিক ব্যবস্থা'] },
    { year: '৩য় বর্ষ', items: ['বাংলা সাহিত্যের ইতিহাস–২', 'প্রাচীন ও মধ্যযুগের কবিতা', 'বাংলা ছোটগল্প–১', 'ফোকলোর তত্ত্ব ও বাংলা লোকসাহিত্য', 'রূপতত্ত্ব, রসতত্ত্ব, অলংকার ও ছন্দ', 'বাংলা প্রবন্ধ–১', 'বাংলা রম্য ও ভ্রমণ সাহিত্য', 'বাংলা উপন্যাস–২'] },
    { year: '৪র্থ বর্ষ', items: ['বাংলা সাহিত্যের ইতিহাস–৩', 'বাংলা উপন্যাস–৩', 'পাশ্চাত্য সাহিত্যতত্ত্ব ও সাহিত্য সমালোচনা পদ্ধতি', 'বাংলা নাটক–২', 'চিরায়ত সাহিত্য (অনূদিত)', 'বাংলা ছোটগল্প–২', 'বাংলা কবিতা–৩', 'ধ্বনিবিজ্ঞান ও ভাষাতত্ত্ব', 'বাংলাদেশের মুক্তিযুদ্ধভিত্তিক সাহিত্য', 'মৌখিক পরীক্ষা (Viva-voce)'] },
  ];
  const historyYears = [
    { year: '১ম বর্ষ', items: ['ইতিহাস পরিচিতি ও ইতিহাসতত্ত্ব', 'সমাজবিজ্ঞান পরিচিতি', 'ইংরেজি', 'তথ্য ও যোগাযোগ প্রযুক্তি'] },
    { year: '২য় বর্ষ', items: ['বাংলার ইতিহাস', 'প্রাচীন সভ্যতার ইতিহাস', 'মধ্যযুগের সভ্যতার ইতিহাস', 'বাংলাদেশের সমাজবিজ্ঞান ও অর্থনীতি'] },
    { year: '৩য় বর্ষ', items: ['বাংলার ইতিহাস', 'দক্ষিণ ও পশ্চিম এশিয়ার ইতিহাস', 'ইংল্যান্ড, আফ্রিকা ও ইউরোপের ইতিহাস'] },
    { year: '৪র্থ বর্ষ', items: ['দক্ষিণ এশিয়া, বাংলা, যুক্তরাষ্ট্র ও ইউরোপের ইতিহাস', 'জাতীয় সংস্কৃতি ও ঐতিহ্য', 'Viva-voce'] },
  ];
  const classDays = [
    ['১ম বর্ষ', 'রবিবার ও মঙ্গলবার'], ['২য় বর্ষ', 'সোমবার'], ['৩য় বর্ষ', 'মঙ্গলবার ও বুধবার'], ['৪র্থ বর্ষ', 'বুধবার ও বৃহস্পতিবার'],
  ];
  const yearBlock = (years) => `<div class="stack" style="--stack-gap:12px">${years.map((y) => `<div class="year-card"><h4>${escape(y.year)}</h4><ul>${y.items.map((i) => `<li>${escape(i)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  const main = `${L.pageHero({
    page,
    title: 'স্নাতক <span style="color:var(--emerald)">(সম্মান)</span>',
    lede: 'জাতীয় বিশ্ববিদ্যালয়ের অধীনে চার বছর মেয়াদি সম্মান কোর্স — বাংলা, ইতিহাস, রাষ্ট্রবিজ্ঞান ও ব্যবস্থাপনা।',
    aside: `<div class="factrow"><span>সম্মান বিভাগ</span><b>${bn(4)}</b></div><div class="factrow"><span>মেয়াদ</span><b>${bn(4)} বছর</b></div>`,
  })}
  <section class="section">
    <div class="wrap">
      ${K.callout('নিচের কোর্স তালিকা কলেজের প্রকাশিত পুস্তিকা থেকে নেওয়া এবং <strong>সংশ্লিষ্ট বিষয়ের জন্য নির্বাচিত</strong>। এটি পূর্ণ বা হালনাগাদ জাতীয় বিশ্ববিদ্যালয় সিলেবাস নয় — বিষয় কোড ও সর্বশেষ পাঠ্যসূচির জন্য NU-এর সিলেবাস ও বিভাগীয় প্রধানকে দেখুন।', { tone: 'warn', title: 'সূত্র ও সীমা', ic: 'info' })}

      <div class="honours-block" style="margin-top:26px">
        <div class="honours-block__head"><h2>বাংলা বিভাগ</h2><span class="badge-row"><span class="badge">বিভাগীয় প্রধান: মোঃ জহিরুল হক</span></span></div>
        <div class="honours-block__body">
          <div class="year-grid">${yearBlock(banglaYears)}</div>
          <h3 style="margin:26px 0 10px;font-size:1.02rem">ক্লাস রুটিন (বাংলা)</h3>
          <div class="tablewrap" tabindex="0" role="region" aria-label="বাংলা সম্মান ক্লাস রুটিন">
            <table class="data" style="min-width:640px">
              <thead><tr><th scope="col">বার</th><th scope="col">১০.০০–১০.৫০</th><th scope="col">১০.৫০–১১.৪০</th><th scope="col">১১.৪০–১২.৩০</th><th scope="col">১২.৩০–১.২০</th><th scope="col">১.৩০–২.২০</th></tr></thead>
              <tbody>
                <tr><th scope="row">রবিবার</th><td>—</td><td>২য় বর্ষ</td><td>২য় বর্ষ</td><td>২য় বর্ষ</td><td>২য় বর্ষ</td></tr>
                <tr><th scope="row">সোমবার</th><td>৪র্থ বর্ষ</td><td>৪র্থ বর্ষ</td><td>—</td><td>৪র্থ বর্ষ</td><td>—</td></tr>
                <tr><th scope="row">মঙ্গলবার</th><td>—</td><td>৩য় বর্ষ</td><td>৩য় বর্ষ</td><td>৩য় বর্ষ</td><td>—</td></tr>
                <tr><th scope="row">বুধবার</th><td>—</td><td>১ম বর্ষ</td><td>১ম বর্ষ</td><td>১ম বর্ষ</td><td>—</td></tr>
                <tr><th scope="row">বৃহস্পতিবার</th><td>৩য় বর্ষ</td><td>—</td><td>৪র্থ বর্ষ</td><td>—</td><td>৪র্থ বর্ষ</td></tr>
              </tbody>
            </table>
          </div>
          <p class="table-note">ফাঁকা ঘরকে — দেখানো হয়েছে। রুটিন বদলাতে পারে।</p>
        </div>
      </div>

      <div class="honours-block">
        <div class="honours-block__head"><h2>ইতিহাস বিভাগ</h2><span class="badge-row"><span class="badge">বিভাগীয় প্রধান: মোঃ রবিউল হোসেন</span></span></div>
        <div class="honours-block__body">
          <div class="year-grid">${yearBlock(historyYears)}</div>
          <h3 style="margin:26px 0 10px;font-size:1.02rem">ক্লাসের দিন</h3>
          <div class="tablewrap" tabindex="0" role="region" aria-label="ইতিহাস বিভাগের ক্লাসের দিন">
            <table class="data" style="min-width:380px">
              <thead><tr><th scope="col">বর্ষ</th><th scope="col">ক্লাসের দিন</th></tr></thead>
              <tbody>${classDays.map(([y, d]) => `<tr><th scope="row">${escape(y)}</th><td>${escape(d)}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card"><h3>রাষ্ট্রবিজ্ঞান ও ব্যবস্থাপনা</h3><p>এই দুই বিষয়েও চার বছর মেয়াদি সম্মান কোর্স চালু আছে। বিস্তারিত কোর্স তালিকা ও রুটিনের জন্য সংশ্লিষ্ট বিভাগে যোগাযোগ করুন।</p></div>
        <div class="card"><h3>স্নাতক (পাস) কোর্স</h3><p>তিন বছর মেয়াদি ডিগ্রি (পাস) কোর্স জাতীয় বিশ্ববিদ্যালয়ের অধীনে পরিচালিত হয়। ভর্তি সংক্রান্ত তথ্যের জন্য ভর্তি পেজ দেখুন।</p><div class="card__foot"><a class="link-more" href="/admission/">ভর্তি তথ্য ${icon('arrow')}</a></div></div>
      </div>

      <div class="photo-credit">
        <figure><img src="/assets/photos/honours-bangla.jpg" alt="বাংলা বিভাগের কোর্স ও ক্লাস রুটিনের পুস্তিকা পৃষ্ঠা" loading="lazy"><figcaption>বাংলা বিভাগের কোর্স, বিষয় কোড ও ক্লাস রুটিন — পুস্তিকা পৃষ্ঠা ৩৬</figcaption></figure>
        <figure><img src="/assets/photos/honours-history.jpg" alt="ইতিহাস বিভাগের কোর্স ও ক্লাসের দিনের পুস্তিকা পৃষ্ঠা" loading="lazy"><figcaption>ইতিহাস বিভাগের চার বর্ষের কোর্স — পুস্তিকা পৃষ্ঠা ৩৭</figcaption></figure>
      </div>
    </div>
  </section>`;
  return L.document({
    page,
    title: 'স্নাতক (সম্মান)',
    description: 'বাংলা ও ইতিহাসসহ চারটি সম্মান বিভাগের বর্ষভিত্তিক কোর্স, ক্লাস রুটিন ও বিভাগীয় প্রধান — চুনারুঘাট সরকারি কলেজ।',
    main,
  });
}

module.exports = {
  overview, departmentsIndex, departmentPages, subjectsIndex, subjectPages, honours,
  routes() { return [...departmentPages(), ...subjectPages()]; },
};
