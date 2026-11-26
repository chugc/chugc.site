'use strict';
const { data, bn, escape } = require('../lib/core.cjs');
const { icon } = require('../lib/icons.cjs');
const L = require('../lib/layout.cjs');
const K = require('../lib/components.cjs');
const S = require('../lib/structure.cjs');

const T = data.teachers;
const C = data.college;

function page() {
  const p = S.byId.teachers;
  const totalTeachers = T.departments.reduce((n, d) => n + d.teachers.length, 0);
  const body = T.departments.map((d) => `      <section style="margin-bottom:38px">
        <div class="section-head section-head--row" style="margin-bottom:16px">
          <div><p class="kicker">${escape(d.name)}</p><h2>${escape(d.name)}</h2></div>
          <span class="dept__count">${bn(d.teachers.length)} জন শিক্ষক</span>
        </div>
        <div class="teacher-grid">
${d.teachers.map((t) => K.teacherCard(t)).join('\n')}
        </div>
      </section>`).join('\n');

  const main = `${L.pageHero({
    page: p,
    title: 'শিক্ষক <span style="color:var(--emerald)">পরিচিতি</span>',
    lede: `সংরক্ষিত তালিকায় ${bn(totalTeachers)} জন বিভাগীয় শিক্ষক ও অধ্যক্ষের তথ্য রয়েছে; বর্তমান পদবি, কর্মস্থল ও ফোন নম্বর যাচাই করা হয়নি।`,
    aside: `<div class="factrow"><span>শিক্ষক</span><b>${bn(totalTeachers)}</b></div><div class="factrow"><span>বিভাগ</span><b>${bn(T.departments.length)}</b></div><div class="factrow"><span>পরিষদ</span><b>${bn(T.council.length)}</b></div>`,
  })}
  <section class="section">
    <div class="wrap">
      <div class="status-notice" role="note"><span class="tag tag--warning">পুরোনো তালিকা · বর্তমান তথ্য যাচাই বাকি</span><h2>নাম, পদবি ও ফোন ব্যবহার করার আগে নিশ্চিত করুন</h2><p>শিক্ষক ও পরিষদের তালিকা উৎস রিপোজিটরির প্রকাশিত পরিচিতি থেকে নেওয়া; মূল প্রকাশের তারিখ অজানা। বর্তমান কর্মস্থল, পদবি ও নম্বর স্বতন্ত্রভাবে যাচাই করা হয়নি। নিচের প্রতিটি কার্ডও সেইভাবে চিহ্নিত।</p><div class="pill-row"><a class="chip" href="/contact/">কলেজ অফিসে যাচাই</a><a class="chip" href="https://github.com/chugc/Web-Linked-Structure" target="_blank" rel="noopener noreferrer">উৎস রিপোজিটরি</a><a class="chip" href="https://web.archive.org/web/20260414142643/https://chugc.edu.bd/" target="_blank" rel="noopener noreferrer">১৪ এপ্রিল ২০২৬-এর সংরক্ষিত মূল পৃষ্ঠা</a></div><p class="small muted">আর্কাইভ সংরক্ষণের তারিখ মূল তথ্য প্রকাশের তারিখ নয়।</p></div>
      <div style="margin-bottom:30px">
        <p class="kicker">অধ্যক্ষ · পুরোনো তালিকা</p>
        <div class="teacher-grid" style="margin-top:12px">
${K.teacherCard(T.principal, { principal: true })}
        </div>
      </div>
      ${body}

      <section style="margin-top:20px">
        <div class="section-head"><p class="kicker">পুরোনো তালিকা · যাচাই বাকি</p><h2>শিক্ষক পরিষদ</h2></div>
        <div class="tablewrap" tabindex="0" role="region" aria-label="শিক্ষক পরিষদের সদস্য">
          <table class="data">
            <thead><tr><th scope="col">নাম</th><th scope="col">পদ</th><th scope="col">মোবাইল</th></tr></thead>
            <tbody>
${T.council.map((m) => `              <tr><th scope="row">${escape(m.name)}</th><td>${escape(m.roleBn)}</td><td>${m.tel ? `<a href="tel:${escape(m.tel)}" dir="ltr">${escape(m.phone)}</a>` : '—'}</td></tr>`).join('\n')}
            </tbody>
          </table>
        </div>
      </section>

      <section style="margin-top:44px">
        <div class="section-head"><p class="kicker">আর্কাইভ</p><h2>পুরোনো তালিকায় উল্লিখিত আরও দুইজন</h2><p class="lead">এগুলো পুরোনো অনলাইন তালিকার নাম ও পদবি — বর্তমান কর্মস্থল বা দায়িত্ব যাচাই করা নয়।</p></div>
        <div class="grid grid-2">
${T.archiveOnly.map((a) => `          <div class="card"><h3 style="font-size:.98rem">${escape(a.name)}</h3><p class="small" style="margin:0">${escape(a.archivedPost)}</p></div>`).join('\n')}
        </div>
      </section>

      <div style="margin-top:36px">${K.callout('পদবি ও যোগাযোগের তথ্য সময়ের সঙ্গে বদলাতে পারে। কোনো ব্যক্তিগত তথ্য অনুমান করে যোগ করা হয়নি; সম্মতি ছাড়া কোনো সোশ্যাল প্রোফাইল লিংক নেই।', { tone: 'warn', title: 'তথ্যের সীমা', ic: 'info' })}</div>
    </div>
  </section>`;
  return L.document({
    page: p,
    title: 'শিক্ষক পরিচিতি',
    description: 'চুনারুঘাট সরকারি কলেজের অধ্যক্ষ, বিভাগীয় শিক্ষক ও শিক্ষক পরিষদের নাম, পদবি ও যোগাযোগের নম্বর।',
    main,
  });
}

module.exports = { page };
