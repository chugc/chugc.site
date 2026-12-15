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
  return `<div class="card" id="student-community" aria-labelledby="community-title" style="margin-top:24px;padding:16px 20px">
    <h3 id="community-title" style="font-size:1rem;margin-bottom:4px">শিক্ষার্থী যোগাযোগ</h3>
    <p class="small muted" style="margin-bottom:10px">চ্যানেল সবার জন্য; গ্রুপটি চুনারুঘাট সরকারি কলেজের HSC ২০২৭ শিক্ষার্থীদের জন্য।</p>
    <div class="pill-row">
      <a class="chip" href="https://whatsapp.com/channel/0029VbEUympG8l5Eh3ZoBJ2E" target="_blank" rel="noopener noreferrer">WhatsApp চ্যানেল ${icon('external')}</a>
      <a class="chip" href="https://hsc2027.de5.net/student-group" target="_blank" rel="noopener noreferrer">শিক্ষার্থী গ্রুপের তথ্য ${icon('external')}</a>
    </div>
  </div>`;
}

const subjectClassUrl = (subject) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent('HSC ' + subject.nameBn + ' ক্লাস');

const statBand = (items) => `  <div class="stats">
${items.map((s) => `    <div class="stat"><b class="bn-num">${s.value}</b><span>${escape(s.label)}</span></div>`).join('\n')}
  </div>`;

/* ---------- notices ---------- */
function noticeRow(n) {
  const [day, monthYear] = n.dateBn.split(' ');
  if (!/^[a-z0-9-]+$/.test(n.id)) throw new Error('Invalid notice ID');
  return `<!-- static-notice:${n.id}:start -->      <a class="notice" href="${escapeAttr(n.href)}">
        <span class="notice__date"><b class="bn-num">${escape(day)}</b>${escape(n.dateBn.split(' ').slice(1).join(' '))}</span>
        <span>
          <span class="tag tag--${escapeAttr(n.tagTone || 'info')}">${escape(n.tag)}</span>
          <h3>${escape(n.titleBn)}</h3>
          <p>${escape(n.bodyBn)}</p>
        </span>
        <span class="notice__go" aria-hidden="true">${icon('arrow')}</span>
      </a><!-- static-notice:${n.id}:end -->`;
}
const noticeList = (items) => `    <div class="notice-list">\n${items.map(noticeRow).join('\n')}\n    </div>`;

// The full scanned notice keeps the same marker as the editable Night notice.
// A published override (including hide) replaces this whole block, not just a
// duplicate summary elsewhere on the page. Dates remain visible without JS.
function boardNotice(item) {
  if (!item || item.id !== 'sylhet-hsc-2027-selection') throw new Error('Missing board notice');
  return `<!-- static-notice:${item.id}:start -->
        <section class="board-notice" id="sylhet-hsc-2027" aria-labelledby="board-notice-title">
          <div class="board-notice__heading">
            <div><p class="kicker">${escape(item.tag)} · ${escape(item.dateBn)}</p><h2 id="board-notice-title">${escape(item.titleBn)}</h2></div>
            <a class="board-notice__source" href="${escapeAttr(item.href)}" target="_blank" rel="noopener noreferrer">মূল নোটিশ দেখুন ${icon('external')}</a>
          </div>
          <p class="board-notice__lead">মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, <strong>সিলেট</strong>-এর অধীনস্থ উচ্চমাধ্যমিক পর্যায়ের প্রতিষ্ঠানপ্রধান ও সংশ্লিষ্টদের জন্য: এইচএসসি ২০২৭ পরীক্ষায় অংশগ্রহণে ইচ্ছুক শিক্ষার্থীদের <strong>নির্বাচনী পরীক্ষা</strong> নিয়ে ফলাফল <strong>২৮ জানুয়ারি ২০২৭</strong>-এর মধ্যে প্রকাশ করতে হবে।</p>
          <div class="board-notice__grid">
            <div class="board-notice__info">
              <div class="board-notice__deadline">
                <div class="board-notice__date"><b>২৮</b><span>জানুয়ারি</span><small>২০২৭</small></div>
                <div><strong>নির্বাচনী পরীক্ষার ফল প্রকাশের শেষ সময়</strong><p>১০ ডিসেম্বর ২০২৬ – ২৮ জানুয়ারি ২০২৭</p><p class="small muted">প্রতিষ্ঠান: মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, সিলেট</p><p class="board-notice__status" data-board-notice-status aria-live="polite"></p></div>
              </div>
              <p>এইচএসসি ২০২৭ পরীক্ষার <strong>ফরম পূরণ ১ ফেব্রুয়ারি ২০২৭ থেকে</strong> শুরু হবে। ফরম পূরণের বিস্তারিত বিজ্ঞপ্তি বোর্ডের ওয়েবসাইটে প্রকাশ করা হবে।</p>
              <p class="small muted">পরবর্তী পরিবর্তন ও বিস্তারিত তথ্যের জন্য বোর্ডের সর্বশেষ নির্দেশনা যাচাই করুন। এটি পরীক্ষার চূড়ান্ত রুটিন নয়।</p>
            </div>
            <figure class="board-notice__figure"><a href="/assets/photos/sylhet-board-hsc-2027-notice.jpg" target="_blank" rel="noopener noreferrer"><img src="/assets/photos/sylhet-board-hsc-2027-notice.jpg" width="1000" height="1050" loading="lazy" decoding="async" alt="সিলেট শিক্ষা বোর্ডের ১০ ডিসেম্বর ২০২৬-এর এইচএসসি ২০২৭ নির্বাচনী পরীক্ষা ও ফরম পূরণের বিজ্ঞপ্তি"></a><figcaption>বোর্ডের বিজ্ঞপ্তির ছবি · <a href="${escapeAttr(item.href)}" target="_blank" rel="noopener noreferrer">মূল PDF দেখুন</a></figcaption></figure>
          </div>
        </section>
<!-- static-notice:${item.id}:end -->`;
}

/* List entries include subject-group items and common subjects; they are not
   each student's prescribed syllabus or necessarily textbook chapters. */
function chapterCountNote() {
  const count = (group) => data.subjects.subjects.filter((s) => s.group === group).reduce((n, s) => n + s.chapters.length, 0);
  return `<p class="table-note chapter-count-note"><strong>সংখ্যার নোট:</strong> সব ${bn(totalChapters)}টি তালিকা-এন্ট্রির মধ্যে সাধারণ বিষয় ${bn(count('common'))}, বিজ্ঞান ${bn(count('science'))}, মানবিক ${bn(count('humanities'))} ও ব্যবসায় শিক্ষা ${bn(count('commerce'))}। বিভাগকার্ডে শুধু বিভাগীয় বিষয়ের সংখ্যা দেখানো হয়; সাধারণ বিষয় আলাদা। এটি একজন শিক্ষার্থীর সিলেবাস বা যাচাইকৃত পাঠ্য অধ্যায়ের সংখ্যা নয়।</p>`;
}

/* ---------- department cards ---------- */
function departmentCards() {
  return `    <!-- teacher-editorial-status --><div class="dept-grid">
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
        <p>${dept ? teacherCount(dept.id, dept.teachers.length) + ' জন শিক্ষক' : ''} · বিষয়, অধ্যায় ও রুটিন দেখুন।</p>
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
  return `<p class="small muted domain-status">${escape(status.reportSourceBn)}, ডোমেইনের স্ট্যাটাস “${escape(status.statusAsReported)}” এবং মেয়াদ ছিল ${escape(status.validTillDisplayed)} পর্যন্ত। দেখানো তথ্য অনুযায়ী ডোমেইনটি নিষ্ক্রিয় এবং মেয়াদ শেষ। অবস্থা পরিবর্তিত হতে পারে। <a href="/domain-renewal/">নবায়নের দাবি ও বিস্তারিত</a>।</p>`;
}

// Stable hooks for adding published Night teachers without replacing static sources.
function teacherCount(id, n) {
  if (!/^(?:total|bangla|english|science|humanities|commerce)$/.test(id) || !Number.isInteger(n) || n < 0) throw new Error('Invalid teacher count');
  return `<span data-teacher-count="${id}" data-base-count="${n}">${bn(n)}</span>`;
}
function newTeacherSlot(id, type) {
  if (!/^(?:bangla|english|science|humanities|commerce)$/.test(id) || !/^(?:card|summary)$/.test(type)) throw new Error('Invalid teacher slot');
  return `<!-- new-teachers:${id}:${type} -->`;
}

/* ---------- teacher card ---------- */
function teacherKey(t, principal = false) {
  if (principal || t.name === data.teachers.principal.name) return 'principal';
  const matches = data.teachers.departments.flatMap(d => d.teachers.map((x,i) => ({key:d.id + '-' + i, name:x.name}))).filter(x => x.name === t.name);
  if (matches.length !== 1) throw new Error('Teacher must have a unique stable source key');
  return matches[0].key;
}
function teacherSummary(t) {
  const key = teacherKey(t);
  return `<!-- teacher-editorial-status --><!-- teacher:${key}:summary:start --><p class="tiny" style="margin-top:8px"><strong>${escape(t.name)}</strong><br>${escape(t.post)}</p><!-- teacher:${key}:summary:end -->`;
}
function teacherCard(t, { principal = false } = {}) {
  const key = teacherKey(t, principal);
  return `<!-- teacher-editorial-status --><!-- teacher:${key}:card:start -->      <div class="teacher${principal ? ' teacher--principal' : ''}">
        ${t.photo ? `<img src="${escapeAttr(t.photo)}" alt="${escapeAttr(t.name)}" width="${principal ? 92 : 62}" height="${principal ? 92 : 62}" loading="lazy">` : ''}
        <div>
          <div class="teacher__name">${escape(t.name)}</div>
          <div class="teacher__post">${escape(t.post)}</div>
          ${t.tel ? `<a class="teacher__tel" href="tel:${escapeAttr(t.tel)}">${icon('phone')}<span dir="ltr">${escape(t.phone)}</span></a>` : ''}
        </div>
      </div><!-- teacher:${key}:card:end -->`;
}

/* ---------- class routine table ---------- */
const PERIODS = data.classRoutine.periods.slice(0,7).map(p => bn(p.replaceAll(':','.').replace('-', '–')));
function routineTime(value, index) {return `<span data-routine-time="${index}">${escape(value)}</span>`;}
// Repeat row headers and shared subjects: every filtered row remains a complete,
// accessible timetable even when the other departments are hidden.
function routineCell(period, day, grade, department, slot) {
  return `<span data-routine-cell="${day}-${grade}-${department}-${slot}">${escape(period)}</span>`;
}
function classRoutineTable() {
  const rows = data.classRoutine.days.flatMap((day, di) => day.classes.flatMap((cls, ci) => cls.departments.map((dep, pi) => {
    const cells = dep.periods.map((period, i) => `${i === 5 ? '<td class="rt-break">বিরতি</td>' : ''}<td>${routineCell(period, di, ci, pi, i)}</td>`).join('');
    return `<tr data-dept="${escapeAttr(dep.name)}"><th scope="row">${escape(day.day)}</th><td>${escape(cls.grade)}</td><td>${escape(dep.name)}</td>${cells}</tr>`;
  }))).join('\n');
  const head = `<tr><th scope="col">বার</th><th scope="col">শ্রেণি</th><th scope="col">বিভাগ</th>${PERIODS.slice(0, 5).map((p,i) => `<th scope="col">${routineTime(p,i)}</th>`).join('')}<th scope="col">বিরতি</th>${PERIODS.slice(5).map((p,i) => `<th scope="col">${routineTime(p,i+5)}</th>`).join('')}</tr>`;
  return `<!-- routine-editorial-status --><div class="tablewrap" tabindex="0" role="region" aria-label="সাপ্তাহিক ক্লাস রুটিন"><table class="data rt"><caption>একাদশ ও দ্বাদশ শ্রেণির সাপ্তাহিক ক্লাস রুটিন</caption><thead>${head}</thead><tbody>${rows}</tbody></table></div><p class="table-note">ছোট পর্দায় টেবিলটি ডানে-বাঁয়ে সরানো যায়।</p>`;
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
  sectionHead, linkMore, statBand, noticeList, boardNotice, chapterCountNote, departmentCards, subjectDirectory,
  quickFacts, callout, domainStatus, teacherCard, teacherSummary, teacherCount, newTeacherSlot, classRoutineTable, routineCell, routineTime, examTable, examCard, studentCommunity, subjectClassUrl, C,
};
