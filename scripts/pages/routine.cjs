'use strict';
const { data, bn, escape } = require('../lib/core.cjs');
const { icon } = require('../lib/icons.cjs');
const L = require('../lib/layout.cjs');
const K = require('../lib/components.cjs');
const S = require('../lib/structure.cjs');

const R = data.classRoutine;
const C = data.college;

function page() {
  const p = S.byId.routine;
  const main = `${L.pageHero({
    page: p,
    title: 'ক্লাস <span style="color:var(--emerald)">রুটিন</span>',
    lede: 'উৎসে সংরক্ষিত একাদশ ও দ্বাদশের সাপ্তাহিক সময়সূচি — প্রকাশের তারিখ ও বর্তমান কার্যকারিতা যাচাই করা হয়নি।',
    aside: `<div class="factrow"><span>ক্লাস</span><b>${bn(2)} শ্রেণি</b></div><div class="factrow"><span>দিন</span><b>রবি–বৃহঃ</b></div><div class="factrow"><span>উৎসে শ্রেণি শুরু</span><b>৯:১০</b></div>`,
  })}
  <section class="section">
    <div class="wrap">
      <div class="status-notice" role="note"><span class="tag tag--warning">সংরক্ষিত রুটিন · বর্তমান কি না যাচাই বাকি</span><h2>এই সময়সূচি পুরোনো হতে পারে</h2><p>উৎস রিপোজিটরির রুটিন-ছবি থেকে নেওয়া; প্রকাশের তারিখ জানা নেই এবং বর্তমানে কার্যকর কি না নিশ্চিত নয়। ক্লাস, ছুটি ও বিশেষ কর্মসূচির আগে কলেজের সর্বশেষ রুটিনের সঙ্গে মিলিয়ে নিন।</p><div class="pill-row"><a class="chip" href="/assets/photos/class-routine.jpg" target="_blank" rel="noopener noreferrer">সংরক্ষিত উৎসের ছবি</a><a class="chip" href="/contact/">কলেজ অফিসে যাচাই</a><a class="chip" href="/notices/">নোটিশ ও উৎস</a></div></div>
      <div class="tabs" role="group" aria-label="বিভাগ অনুযায়ী রুটিন ফিল্টার">
        <button type="button" aria-pressed="true" data-routine-filter="all">সব বিভাগ</button>
        <button type="button" aria-pressed="false" data-routine-filter="বিজ্ঞান">বিজ্ঞান</button>
        <button type="button" aria-pressed="false" data-routine-filter="মানবিক">মানবিক</button>
        <button type="button" aria-pressed="false" data-routine-filter="ব্যবসায় শিক্ষা">ব্যবসায় শিক্ষা</button>
      </div>

      <div id="routine-body" style="margin-top:22px">
        ${K.classRoutineTable()}
      </div>

      <div class="grid grid-2" style="margin-top:32px">
        <div class="card">
          <h3>দিনভিত্তিক সময়সূচি</h3>
          <p class="small muted" style="margin-top:6px">প্রতিটি দিনে কোন বিষয় কোন পিরিয়ডে — সংক্ষিপ্ত রূপ।</p>
          <div class="stack" style="--stack-gap:10px;margin-top:14px">
${R.days.slice(0, 2).map((d) => `            <details class="panel"><summary>${escape(d.day)}</summary><div class="panel__body"><ul style="margin:0;padding-left:1.1em;font-size:.87rem">${d.classes[0].departments.map((dep) => `<li><strong>${escape(dep.name)}:</strong> ${dep.periods.map(escape).join(' · ')}</li>`).join('')}</ul></div></details>`).join('\n')}
          </div>
        </div>
        <div class="stack" style="--stack-gap:14px">
          ${K.callout('একই পিরিয়ডে একাধিক বিভাগের একই বিষয় থাকতে পারে। কলেজের নির্দেশনা অনুযায়ী ক্লাসে যোগ দিন।', { title: 'সাধারণ ক্লাস', ic: 'info' })}
          ${K.callout('এই রুটিন কলেজের প্রকাশিত তথ্য থেকে নেওয়া; প্রকাশনার তারিখ বা কার্যকারিতা যাচাই করা নয়। ছুটি, পরীক্ষা বা বিশেষ কর্মসূচিতে সময় বদলাতে পারে।', { tone: 'warn', title: 'সতর্কতা', ic: 'warning' })}
          <div class="card"><h3 style="font-size:1rem">ব্যক্তিগত পড়ার রুটিন</h3><p class="small muted" style="margin-top:6px">ক্লাসের বাইরে নিজের প্রস্তুতির সাপ্তাহিক পরিকল্পনা।</p><a class="btn btn--ghost btn--block" style="margin-top:10px" href="/study/">স্টাডি প্ল্যান ${icon('arrow')}</a></div>
        </div>
      </div>

      <div class="section-head" style="margin-top:48px"><p class="kicker">সাপ্তাহিক বিবরণ</p><h2>দিনভিত্তিক রুটিন</h2></div>
${R.days.map((d) => `      <details class="panel"><summary><span>${escape(d.day)}</span></summary><div class="panel__body">
        <div class="tablewrap" tabindex="0" role="region" aria-label="${escape(d.day)} রুটিন">
          <table class="data" style="min-width:720px">
            <thead><tr><th scope="col">শ্রেণি</th><th scope="col">বিভাগ</th>${['৯.১০–১০.০০', '১০.০০–১০.৫০', '১০.৫০–১১.৪০', '১১.৪০–১২.৩০', '১২.৩০–১.২০', '১.৫০–২.৪০', '২.৪০–৩.৩০'].map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead>
            <tbody>
${d.classes.map((cls) => cls.departments.map((dep) => `              <tr><th scope="row" style="white-space:nowrap">${escape(cls.grade)}</th><th scope="row" style="white-space:nowrap">${escape(dep.name)}</th>${dep.periods.map((x) => `<td>${escape(x)}</td>`).join('')}</tr>`).join('')).join('\n')}
            </tbody>
          </table>
        </div>
      </div></details>`).join('\n')}

      <div style="margin-top:22px">${K.callout('সাপ্তাহিক ও সরকারি ছুটির সময়সূচি পরিবর্তিত হতে পারে। কলেজের সর্বশেষ নির্দেশনা দেখুন।', { title: 'ছুটি যাচাই করুন', ic: 'calendar' })}</div>
    </div>
  </section>`;
  return L.document({
    page: p,
    title: 'ক্লাস রুটিন',
    description: 'চুনারুঘাট সরকারি কলেজের একাদশ ও দ্বাদশ শ্রেণির সাপ্তাহিক ক্লাস রুটিন — বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা।',
    main,
  });
}

module.exports = { page };
