'use strict';
const { data, bn, escape, escapeAttr, subjectById, deptOrder, totalChapters } = require('./core.cjs');
const { icon } = require('./icons.cjs');

const C = data.college;

const sectionHead = ({ kicker, title, lede, action }) => `  <div class="section-head section-head--row">
    <div>
      ${kicker ? `<p class="kicker">${escape(kicker)}</p>` : ''}
      <h2>${title}</h2>
      ${lede ? `<p class="lead">${lede}</p>` : ''}
    </div>
    ${action || ''}
  </div>`;

const linkMore = (href, label) => `<a class="link-more" href="${escapeAttr(href)}">${escape(label)} ${icon('arrow')}</a>`;

// The channel is public; the group information is specifically for the HSC 2027 batch.
function studentCommunity() {
  return `<section class="section section--tight section--alt" aria-labelledby="community-title" id="student-community">
    <div class="wrap">
      <div class="section-head"><p class="kicker">শিক্ষার্থী যোগাযোগ</p><h2 id="community-title">সঙ্গে থাকুন</h2><p class="lead">আপডেট ও সহপাঠীদের সঙ্গে যোগাযোগের জন্য আলাদা জায়গা।</p></div>
      <div class="grid grid-2">
        <div class="card"><p class="kicker">সবার জন্য উন্মুক্ত</p><h3 style="margin:8px 0">WhatsApp চ্যানেল</h3><p>নোটিশ, রুটিন ও সাইটের নতুন খবর পান।</p><div class="card__foot"><a class="btn btn--sm" href="https://whatsapp.com/channel/0029VbEUympG8l5Eh3ZoBJ2E" target="_blank" rel="noopener noreferrer">চ্যানেল ফলো করুন ${icon('external')}</a></div></div>
        <div class="card"><p class="kicker">চুনারুঘাট সরকারি কলেজ · HSC ২০২৭</p><h3 style="margin:8px 0">শিক্ষার্থী গ্রুপ</h3><p>সহপাঠীদের সঙ্গে যুক্ত হওয়ার গ্রুপের তথ্য দেখুন।</p><div class="card__foot"><a class="btn btn--ghost btn--sm" href="https://hsc2027.de5.net/student-group" target="_blank" rel="noopener noreferrer">গ্রুপের তথ্য দেখুন ${icon('external')}</a></div></div>
      </div>
    </div>
  </section>`;
}

const subjectClassUrl = (subject) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent('HSC ' + subject.nameBn + ' ক্লাস');

const statBand = (items) => `  <div class="stats">
${items.map((s) => `    <div class="stat"><b class="bn-num">${s.value}</b><span>${escape(s.label)}</span></div>`).join('\n')}
  </div>`;

/* ---------- notices ---------- */
function noticeRow(n) {
  const [day, monthYear] = n.dateBn.split(' ');
  return `      <a class="notice" href="${escapeAttr(n.href)}">
        <span class="notice__date"><b class="bn-num">${escape(day)}</b>${escape(n.dateBn.split(' ').slice(1).join(' '))}</span>
        <span>
          <span class="tag tag--${escapeAttr(n.tagTone || 'info')}">${escape(n.tag)}</span>
          <h3>${escape(n.titleBn)}</h3>
          <p>${escape(n.bodyBn)}</p>
        </span>
        <span class="notice__go" aria-hidden="true">${icon('arrow')}</span>
      </a>`;
}
const noticeList = (items) => `    <div class="notice-list">\n${items.map(noticeRow).join('\n')}\n    </div>`;

/* List entries include subject-group items and common subjects; they are not
   each student's prescribed syllabus or necessarily textbook chapters. */
function chapterCountNote() {
  const count = (group) => data.subjects.subjects.filter((s) => s.group === group).reduce((n, s) => n + s.chapters.length, 0);
  return `<p class="table-note chapter-count-note"><strong>সংখ্যার নোট:</strong> সব ${bn(totalChapters)}টি তালিকা-এন্ট্রির মধ্যে সাধারণ বিষয় ${bn(count('common'))}, বিজ্ঞান ${bn(count('science'))}, মানবিক ${bn(count('humanities'))} ও ব্যবসায় শিক্ষা ${bn(count('commerce'))}। বিভাগকার্ডে শুধু বিভাগীয় বিষয়ের সংখ্যা দেখানো হয়; সাধারণ বিষয় আলাদা। এটি একজন শিক্ষার্থীর সিলেবাস বা যাচাইকৃত পাঠ্য অধ্যায়ের সংখ্যা নয়।</p>`;
}

/* ---------- department cards ---------- */
function departmentCards() {
  return `    <div class="dept-grid">
${deptOrder.map((d, i) => {
  const dept = data.teachers.departments.find((x) => x.id === d.id);
  const subs = data.subjects.subjects.filter((s) => s.group === d.group);
  const count = subs.reduce((n, s) => n + s.chapters.length, 0);
  return `      <a class="dept reveal ${i === 0 ? 'is-in' : ''}" href="/departments/${d.id}/">
        <div class="dept__top">
          <span class="card__icon">${icon(d.icon)}</span>
          <span class="dept__count">${bn(subs.length)} বিষয় · ${bn(count)} তালিকা-এন্ট্রি</span>
        </div>
        <h3>${escape(d.nameBn)} বিভাগ</h3>
        <p>${dept ? escape(dept.teachers.length + ' জন শিক্ষক') : ''} · বিষয়, অধ্যায় ও রুটিন দেখুন।</p>
        <div class="subj-chips">${subs.map((s) => `<span class="chip">${escape(s.nameBn)}</span>`).join('')}</div>
        <div class="card__foot"><span>বিভাগ দেখুন</span>${icon('arrow')}</div>
      </a>`;
}).join('\n')}
    </div>`;
}

/* ---------- subject directory ---------- */
function subjectDirectory({ filter = true } = {}) {
  const rows = data.subjects.subjects.map((s) => `      <a class="dir__item" href="/subjects/${s.id}/" data-group="${escapeAttr(s.group)}" data-name="${escapeAttr(s.nameBn + ' ' + s.nameEn)}">
        ${icon(s.icon)}<span><strong>${escape(s.nameBn)}</strong><small>${escape(s.nameEn)} · ${escape(s.departmentBn)}</small></span>
        <span class="dir__meta">${bn(s.chapters.length)} অধ্যায়</span>
      </a>`).join('\n');
  return `${filter ? `    <div class="tabs" data-dir-tabs role="group" aria-label="বিভাগ অনুযায়ী বিষয় ফিল্টার">
      <button type="button" aria-pressed="true" data-dir-filter="all">সব বিষয়</button>
      <button type="button" aria-pressed="false" data-dir-filter="common">সাধারণ</button>
      <button type="button" aria-pressed="false" data-dir-filter="science">বিজ্ঞান</button>
      <button type="button" aria-pressed="false" data-dir-filter="humanities">মানবিক</button>
      <button type="button" aria-pressed="false" data-dir-filter="commerce">ব্যবসায় শিক্ষা</button>
    </div>` : ''}
    <div class="dir" id="dir-list" style="margin-top:18px">
${rows}
    </div>`;
}

/* ---------- quick facts aside ---------- */
const quickFacts = () => `      <div class="factrow"><span>প্রতিষ্ঠা</span><b>${bn('1969')}</b></div>
      <div class="factrow"><span>সরকারিকরণ</span><b>${bn('1986')}</b></div>
      <div class="factrow"><span>EIIN</span><b>${bn(C.identity.eiin)}</b></div>
      <div class="factrow"><span>NU কোড</span><b>${bn(C.identity.nuCollegeCode)}</b></div>`;

/* ---------- callouts ---------- */
const callout = (text, { tone = '', title = '', ic = 'info' } = {}) =>
  `<div class="callout${tone ? ' callout--' + tone : ''}">${icon(ic)}<div>${title ? `<strong>${escape(title)}</strong>` : ''}${text}</div></div>`;

/* Reported domain registration status; this is not a live uptime check. */
function domainStatus() {
  const status = data.domainStatus;
  return `<p class="small muted domain-status">${escape(status.reportSourceBn)}: ডোমেইন “${escape(status.statusAsReported)}”; মেয়াদ দেখানো হয়েছে ${escape(status.validTillDisplayed)} পর্যন্ত। এটি স্বয়ংক্রিয় বা বর্তমান অবস্থার নিশ্চয়তা নয়। <a href="/domain-renewal/">নবায়নের দাবি ও বিস্তারিত</a>।</p>`;
}

/* ---------- teacher card ---------- */
function teacherCard(t, { principal = false } = {}) {
  return `      <div class="teacher${principal ? ' teacher--principal' : ''}">
        ${t.photo ? `<img src="${escapeAttr(t.photo)}" alt="${escapeAttr(t.name)}" width="${principal ? 92 : 62}" height="${principal ? 92 : 62}" loading="lazy">` : ''}
        <div>
          <div class="teacher__name">${escape(t.name)}</div>
          <div class="teacher__post">${escape(t.post)}</div>
          ${t.tel ? `<a class="teacher__tel" href="tel:${escapeAttr(t.tel)}">${icon('phone')}<span dir="ltr">${escape(t.phone)}</span></a>` : ''}
        </div>
      </div>`;
}

/* ---------- class routine table ---------- */
const PERIODS = ['৯.১০–১০.০০', '১০.০০–১০.৫০', '১০.৫০–১১.৪০', '১১.৪০–১২.৩০', '১২.৩০–১.২০', '১.৫০–২.৪০', '২.৪০–৩.৩০'];
// Repeat row headers and shared subjects: every filtered row remains a complete,
// accessible timetable even when the other departments are hidden.
function classRoutineTable() {
  const rows = data.classRoutine.days.flatMap(day => day.classes.flatMap(cls => cls.departments.map(dep => {
    const cells = dep.periods.map((period, i) => `${i === 5 ? '<td class="rt-break">বিরতি</td>' : ''}<td>${escape(period)}</td>`).join('');
    return `<tr data-dept="${escapeAttr(dep.name)}"><th scope="row">${escape(day.day)}</th><td>${escape(cls.grade)}</td><td>${escape(dep.name)}</td>${cells}</tr>`;
  }))).join('\n');
  const head = `<tr><th scope="col">বার</th><th scope="col">শ্রেণি</th><th scope="col">বিভাগ</th>${PERIODS.slice(0, 5).map(p => `<th scope="col">${p}</th>`).join('')}<th scope="col">বিরতি</th>${PERIODS.slice(5).map(p => `<th scope="col">${p}</th>`).join('')}</tr>`;
  return `<div class="tablewrap" tabindex="0" role="region" aria-label="সাপ্তাহিক ক্লাস রুটিন"><table class="data rt"><caption>একাদশ ও দ্বাদশ শ্রেণির সাপ্তাহিক ক্লাস রুটিন</caption><thead>${head}</thead><tbody>${rows}</tbody></table></div><p class="table-note">ছোট পর্দায় টেবিলটি ডানে-বাঁয়ে সরানো যায়।</p>`;
}

/* ---------- exam 2027 table ---------- */
function examTable() {
  const E = data.exams;
  return `    <div class="tablewrap" tabindex="0" role="region" aria-label="HSC ২০২৭ সম্ভাব্য তারিখ তালিকা">
      <table class="data">
        <caption>HSC ২০২৭ — সম্ভাব্য তারিখ (${escape(E.windowBn)})</caption>
        <thead><tr><th scope="col">তারিখ</th><th scope="col">বিষয় / পত্র</th></tr></thead>
        <tbody>
${E.dates.map((d) => `          <tr><th scope="row" style="white-space:nowrap">${escape(d.dateBn)}</th><td>${d.papers.map((p) => `<span class="chip" style="margin:2px 4px 2px 0">${escape(p)}</span>`).join('')}</td></tr>`).join('\n')}
        </tbody>
      </table>
    </div>`;
}

/* ---------- countdown card (home) ---------- */
function examCard() {
  const E = data.exams;
  const first = E.dates.slice(0, 3);
  return `      <aside class="examcard" aria-labelledby="examcard-title">
        <div class="examcard__top">
          <div>
            <p class="examcard__label">পরীক্ষা ক্যালেন্ডার</p>
            <h2 id="examcard-title">HSC ২০২৭</h2>
          </div>
          <span class="badge">সম্ভাব্য · চূড়ান্ত নয়</span>
        </div>
        <div class="countdown" data-countdown-to="2027-06-06T10:00:00+06:00">
          <div><b data-cd="days">—</b><span>দিন</span></div>
          <div><b data-cd="hours">—</b><span>ঘণ্টা</span></div>
          <div><b data-cd="minutes">—</b><span>মিনিট</span></div>
        </div>
        <dl class="examcard__dates">
${first.map((d) => `          <div><dt>${escape(d.dateBn)}</dt><dd>${escape(d.papers[0])}</dd></div>`).join('\n')}
        </dl>
        <div class="examcard__foot">
          <span>সকাল ১০টা · ${escape(E.boardBn)}</span>
          <a href="/exam-2027/">পূর্ণ তালিকা ${icon('arrow')}</a>
        </div>
      </aside>`;
}

module.exports = {
  sectionHead, linkMore, statBand, noticeList, chapterCountNote, departmentCards, subjectDirectory,
  quickFacts, callout, domainStatus, teacherCard, classRoutineTable, examTable, examCard, studentCommunity, subjectClassUrl, C,
};
