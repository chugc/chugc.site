'use strict';
const { data, bn, escape, escapeAttr, subjectById, totalChapters } = require('../lib/core.cjs');
const { icon } = require('../lib/icons.cjs');
const L = require('../lib/layout.cjs');
const K = require('../lib/components.cjs');
const S = require('../lib/structure.cjs');

const SR = data.studyRoutines;
const E = data.exams;

/* ---------------------------------------------------------------- study plan */
function study() {
  const p = S.byId.study;
  const bnDept = { science: 'বিজ্ঞান', arts: 'মানবিক', commerce: 'ব্যবসায় শিক্ষা' };
  const tabs = SR.departments.map((d, i) => `        <button role="tab" aria-selected="${i === 0}" id="tab-${d.id}" aria-controls="panel-${d.id}" tabindex="${i === 0 ? 0 : -1}">${escape(bnDept[d.id] || d.nameBn)}</button>`).join('\n');
  const panels = SR.departments.map((d, i) => `        <div role="tabpanel" id="panel-${d.id}" aria-labelledby="tab-${d.id}">
          <div class="card" style="margin-bottom:16px">
            <div class="card__head"><h2 style="font-size:1.12rem">${escape(d.nameBn)} — সাপ্তাহিক পরিকল্পনা</h2><span class="badge-row"><span class="badge">কেন্দ্র: ${escape(d.focusBn)}</span></span></div>
            <p>${escape(d.introBn)}</p>
          </div>
          <div class="tablewrap" tabindex="0" role="region" aria-label="${escape(d.nameBn)} সাপ্তাহিক পরিকল্পনা">
            <table class="data" style="min-width:680px">
              <thead><tr><th scope="col">দিন</th><th scope="col">মূল বিষয়</th><th scope="col">সাধারণ বিষয়</th><th scope="col">কাজ</th></tr></thead>
              <tbody>
${d.week.map((w) => `                <tr><th scope="row" style="white-space:nowrap">${escape(w.dayBn)}</th><td>${w.subjects.map((s) => `<a class="chip" href="/subjects/${s}/" style="margin:2px 3px 2px 0">${escape(subjectById[s] ? subjectById[s].nameBn : s)}</a>`).join('')}</td><td>${w.common.map((s) => `<a class="chip" href="/subjects/${s}/" style="margin:2px 3px 2px 0">${escape(subjectById[s] ? subjectById[s].nameBn : s)}</a>`).join('') || '—'}</td><td class="small">${escape(w.taskBn)}</td></tr>`).join('\n')}
              </tbody>
            </table>
          </div>
          <div class="grid grid-3" style="margin-top:18px">
${Object.entries(d.methods).map(([k, v]) => {
  const sess = SR.sessions.find((s) => s.key === k);
  return `            <div class="card" style="padding:16px"><div class="card__head" style="margin-bottom:8px"><span class="card__icon" style="width:34px;height:34px">${icon('clock')}</span><span class="card__index">${sess ? bn(sess.minutes) + ' মিনিট' : ''}</span></div><h3 style="font-size:.95rem">${escape(sess ? sess.title : k)}</h3><p class="small" style="margin:0">${escape(v)}</p></div>`;
}).join('\n')}
          </div>
        </div>`).join('\n');

  const main = `${L.pageHero({
    page: p,
    title: 'স্টাডি প্ল্যান ও <span style="color:var(--emerald)">ফোকাস সেশন</span>',
    lede: 'কলেজের ক্লাসের বাইরে নিজের প্রস্তুতির জন্য প্রস্তাবিত সাপ্তাহিক পরিকল্পনা — বিভাগ অনুযায়ী আলাদা।',
    aside: `<div class="factrow"><span>দৈনিক সেশন</span><b>${bn(SR.sessions.length)}</b></div><div class="factrow"><span>মোট সময়</span><b>${bn(SR.sessions.reduce((n, s) => n + s.minutes, 0))} মিনিট</b></div>`,
  })}
  <section class="section">
    <div class="wrap">
      <div class="badge-row" style="margin-bottom:20px"><a class="btn btn--ghost btn--sm" href="#focus-timer">পড়ার ঘড়ি ${icon('clock')}</a><a class="btn btn--ghost btn--sm" href="#video-classes">ভিডিও ক্লাস ${icon('play')}</a></div>
      <div style="margin-bottom:22px">${K.callout('<strong>' + escape(SR.noticeBn) + '</strong>', { tone: 'warn', title: 'প্রস্তাবিত পরিকল্পনা', ic: 'info' })}</div>

      <div class="tabs" role="tablist" aria-label="বিভাগ অনুযায়ী স্টাডি প্ল্যান" data-tabs>
${tabs}
      </div>
      <div style="margin-top:22px">
${panels}
      </div>

      <div class="section-head" style="margin-top:52px"><p class="kicker">দৈনিক রুটিন</p><h2>পাঁচটি ফোকাস সেশন</h2></div>
      <div class="tablewrap" tabindex="0" role="region" aria-label="দৈনিক ফোকাস সেশন">
        <table class="data" style="min-width:520px">
          <thead><tr><th scope="col">সময়</th><th scope="col">সেশন</th><th scope="col">মেয়াদ</th></tr></thead>
          <tbody>${SR.sessions.map((s) => `<tr><th scope="row">${escape(s.time)}</th><td>${escape(s.title)}</td><td>${bn(s.minutes)} মিনিট</td></tr>`).join('')}</tbody>
        </table>
      </div>

      <div class="section-head" id="focus-timer" style="margin-top:52px"><p class="kicker">ফোকাস টাইমার</p><h2>পড়ার ঘড়ি ও নোট</h2><p class="lead">২৫ মিনিট ফোকাস, ৫ মিনিট বিরতি; চার সেশন পর ১৫ মিনিট বিরতি। নিজের বিষয় ও অধ্যায় বেছে পড়ুন।</p></div>
      <div class="card" data-study-tools style="margin-bottom:16px">
        <label for="study-subject">বিষয়</label> <select id="study-subject" style="max-width:100%">${data.subjects.subjects.map(s => `<option value="${escapeAttr(s.id)}">${escape(s.nameBn)}</option>`).join('')}</select>
        <label for="study-chapter">অধ্যায়</label> <select id="study-chapter" style="max-width:100%"></select>
        <p class="small muted">নোট, পড়ার হিসাব ও কাজ এই ডিভাইসে থাকে।</p>
        <label for="study-note">এই অধ্যায়ের নোট</label><textarea id="study-note" rows="3" maxlength="5000" style="display:block;width:100%"></textarea><p class="tiny muted">লেখার সময় নোট স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।</p>
        <button class="btn btn--sm" type="button" data-save-note>নোট সংরক্ষণ</button>
        <p id="study-status" role="status" class="small"></p>
      </div>
      <div class="card" style="max-width:460px;text-align:center">
        <p class="tiny muted" id="timerLabel">ফোকাস সেশন</p>
        <div style="font-family:var(--font-serif);font-size:clamp(2.4rem,8vw,3.6rem);font-weight:700;letter-spacing:.02em;line-height:1.1;font-variant-numeric:tabular-nums" id="timerDisplay" aria-live="off" role="timer">২৫:০০</div>
        <div class="badge-row" style="justify-content:center;margin:14px 0">
          <button class="btn btn--sm" type="button" data-timer-start>${icon('play')} শুরু</button>
          <button class="btn btn--ghost btn--sm" type="button" data-timer-pause>বিরত</button>
          <button class="btn btn--ghost btn--sm" type="button" data-timer-reset>রিসেট</button>
        </div>
        <p class="tiny muted" style="margin:0">সম্পূর্ণ ফোকাস সেশন নির্বাচিত অধ্যায়ে সংরক্ষিত হবে। পেজ বন্ধ বা রিফ্রেশ করলে চলমান সেশন শেষ হবে।</p>
      </div>
      <div class="grid grid-2" style="margin-top:20px">
        <div class="card"><h2>পড়ার হিসাব</h2><form id="study-manual"><label for="study-minutes">মিনিট</label> <input id="study-minutes" type="number" min="1" max="720" required><button class="btn btn--sm" type="submit">সময় যোগ করুন</button></form><h3>সাম্প্রতিক ৭ দিন</h3><ul id="study-week"></ul><p id="study-chapter-total" class="small"></p></div>
        <div class="card"><h2>আজকের কাজ</h2><form id="study-task-form"><label for="study-task">নতুন কাজ</label> <input id="study-task" maxlength="200" required><button class="btn btn--sm" type="submit">যোগ করুন</button></form><p class="small muted">অসমাপ্ত কাজ পরের দিনও থাকবে।</p><ul id="study-tasks"></ul></div>
      </div>
      <div class="card" style="margin-top:20px"><h2>ব্যাকআপ</h2><p class="small">অধ্যায়ের টিক, পড়ার হিসাব, নোট ও কাজ ফাইলে রাখুন বা ফিরিয়ে আনুন।</p><button class="btn btn--ghost btn--sm" type="button" id="study-export">ব্যাকআপ ডাউনলোড</button> <label for="study-import">ব্যাকআপ ফিরিয়ে আনুন</label> <input type="file" id="study-import" accept="application/json,.json" style="max-width:100%"></div>
      <script type="application/json" id="study-chapters">${JSON.stringify(data.subjects.subjects.map(s => ({id:s.id, chapters:s.chapters}))).replace(/</g, '\\u003c')}</script>
      <script src="/assets/js/study-tools.js?v=1" defer></script>
      <div class="section-head" id="video-classes" style="margin-top:44px"><p class="kicker">অনলাইন ক্লাস</p><h2>বিষয়ভিত্তিক ভিডিও ক্লাস</h2><p class="lead">বিভাগ থেকে বিষয় বেছে নিন। বিষয়ের পেজে ভিডিও ক্লাস খোঁজার লিংক পাবেন।</p></div>
      <div class="grid grid-2">
${[{id:'common', label:'সাধারণ বিষয়'}, {id:'science', label:'বিজ্ঞান'}, {id:'humanities', label:'মানবিক'}, {id:'commerce', label:'ব্যবসায় শিক্ষা'}].map(g => `        <div class="card"><h3 style="margin-bottom:12px">${g.label}</h3><div class="pill-row">${data.subjects.subjects.filter(s => s.group === g.id).map(s => `<a class="chip" href="/subjects/${escapeAttr(s.id)}/#video-classes">${escape(s.nameBn)} ${icon('arrow')}</a>`).join('')}</div></div>`).join('\n')}
      </div>
      <p class="small" style="margin-top:16px"><a href="https://hsc2027.de5.net/classes" target="_blank" rel="noopener noreferrer">আরও ভিডিও ক্লাস: উৎস সাইটের তালিকা ${icon('external')}</a></p>
      ${K.studentCommunity()}
      <div class="grid grid-2" style="margin-top:36px">
        <div class="card card--hover"><div class="card__head"><span class="card__icon">${icon('check')}</span></div><h3>অধ্যায় ট্র্যাকার</h3><p>${bn(totalChapters)}টি অধ্যায়ের মধ্যে কোনটি শেষ — ব্রাউজারে সংরক্ষিত অগ্রগতি দেখুন।</p><div class="card__foot"><a class="link-more" href="/tracker/">ট্র্যাকার খুলুন ${icon('arrow')}</a></div></div>
        <div class="card card--hover"><div class="card__head"><span class="card__icon">${icon('chart')}</span></div><h3>MCQ অনুশীলন</h3><p>ICT ও বাংলা বিষয়ের বহুনির্বাচনি প্রশ্নে নিজেকে যাচাই করুন।</p><div class="card__foot"><a class="link-more" href="/practice/">অনুশীলন শুরু ${icon('arrow')}</a></div></div>
      </div>
      ${K.chapterCountNote()}
    </div>
  </section>
`;
  return L.document({
    page: p,
    title: 'স্টাডি প্ল্যান ও ফোকাস সেশন',
    description: 'বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা বিভাগের জন্য প্রস্তাবিত সাপ্তাহিক পড়ার পরিকল্পনা, দৈনিক ফোকাস সেশন ও পোমোডোরো টাইমার।',
    main,
  });
}

/* ---------------------------------------------------------------- tracker */
function tracker() {
  const p = S.byId.tracker;
  const groups = [
    { id: 'common', label: 'সাধারণ বিষয়', subs: data.subjects.subjects.filter((s) => s.group === 'common') },
    { id: 'science', label: 'বিজ্ঞান', subs: data.subjects.subjects.filter((s) => s.group === 'science') },
    { id: 'humanities', label: 'মানবিক', subs: data.subjects.subjects.filter((s) => s.group === 'humanities') },
    { id: 'commerce', label: 'ব্যবসায় শিক্ষা', subs: data.subjects.subjects.filter((s) => s.group === 'commerce') },
  ];
  const blocks = groups.map((g) => `      <section style="margin-bottom:34px">
        <div class="section-head section-head--row" style="margin-bottom:14px"><div><h2 style="font-size:1.24rem">${escape(g.label)}</h2></div><span class="dept__count">${bn(g.subs.reduce((n, s) => n + s.chapters.length, 0))} অধ্যায়</span></div>
${g.subs.map((s) => `        <details class="panel">
          <summary><span style="display:grid;gap:2px"><strong>${escape(s.nameBn)}</strong><small class="muted tiny">${escape(s.nameEn)} · ${bn(s.chapters.length)} অধ্যায়</small></span></summary>
          <div class="panel__body">
            <div class="progress" data-progress-for="${escapeAttr(s.id)}" data-total="${s.chapters.length}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="${escapeAttr(s.nameBn)} অগ্রগতি">
              <span class="progress__track"><span class="progress__bar" data-progress-fill style="width:0%"></span></span>
              <span class="progress__label" data-progress-label>০/${bn(s.chapters.length)}</span>
            </div>
            <div class="chapter-list" style="margin-top:14px">
${s.chapters.map((c) => `              <label class="chapter"><input type="checkbox" data-subject="${escapeAttr(s.id)}" data-key="${escapeAttr(c.key)}"><span>${escape(c.name)}</span></label>`).join('\n')}
            </div>
            <div style="margin-top:12px"><a class="link-more" href="/subjects/${s.id}/">বিষয় পেজ ${icon('arrow')}</a></div>
          </div>
        </details>`).join('\n')}
      </section>`).join('\n');

  const main = `${L.pageHero({
    page: p,
    title: 'অধ্যায় <span style="color:var(--emerald)">ট্র্যাকার</span>',
    lede: `সব বিষয়ের ${bn(totalChapters)}টি অধ্যায় এক জায়গায়। টিক দিলে অগ্রগতি এই ব্রাউজারে সংরক্ষিত থাকে — কোথাও পাঠানো হয় না।`,
  })}
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div>
        ${K.chapterCountNote()}
        <div class="card" style="margin-bottom:26px" data-overall>
          <div class="card__head"><h2 style="font-size:1.1rem">সব তালিকার অগ্রগতি</h2><span class="progress__label" data-overall-label>০ / ${bn(totalChapters)} অধ্যায় · ০%</span></div>
          <div class="progress"><span class="progress__track"><span class="progress__bar" data-overall-fill style="width:0%"></span></span></div>
          <div class="badge-row" style="margin-top:14px">
            <button class="btn btn--ghost btn--sm" type="button" data-reset-progress>${icon('close')} সব টিক মুছুন</button>
            <a class="btn btn--ghost btn--sm" href="/study/">${icon('calendar')} স্টাডি প্ল্যান</a>
          </div>
        </div>
${blocks}
      </div>
      <aside class="stack" style="--stack-gap:14px">
        <div class="card"><h3 style="font-size:1rem">কীভাবে কাজ করে</h3><ul class="small" style="margin-top:8px;color:var(--muted)"><li>প্রতিটি অধ্যায় শেষ হলে বক্সে টিক দিন।</li><li>অগ্রগতি আপনার ব্রাউজারের localStorage-এ থাকে।</li><li>ব্রাউজার ডেটা মুছলে বা অন্য ডিভাইসে গেলে অগ্রগতি থাকবে না।</li><li>কোনো লগইন বা অ্যাকাউন্ট লাগে না।</li></ul></div>
        ${K.callout('অধ্যায়ের তালিকা উৎস রিপোজিটরি থেকে নেওয়া; এটি যাচাইকৃত সিলেবাস নয়। নিজের নিবন্ধিত বিষয় অনুসরণ করুন।', { tone: 'warn', ic: 'info' })}
      </aside>
    </div>
  </section>`;
  return L.document({
    page: p,
    title: 'অধ্যায় ট্র্যাকার',
    description: `সব বিষয়ের ${bn(totalChapters)}টি অধ্যায়ের প্রস্তুতি ট্র্যাক করুন — ব্রাউজারে সংরক্ষিত, লগইন ছাড়াই।`,
    main,
  });
}

/* ---------------------------------------------------------------- practice */
function toQuizQuestions(list) {
  return list.map((q) => ({
    q: q.q,
    options: q.options,
    answer: q.answer,
    explain: q.explain || '',
    topic: q.topic || '',
  }));
}

function buildBank(spec) {
  let questions = [];
  if (spec.type === 'ict') {
    questions = data.ictMcq.questions.map((q) => {
      const ch = data.ictMcq.chapters.find((c) => c.id === q.chapterId);
      return { q: q.prompt, options: q.options, answer: q.answer, explain: q.explanation, topic: ch ? ch.title : '' };
    });
  } else if (spec.type === 'bangla') {
    questions = data.banglaMcq.questions.map((q) => {
      const ch = data.banglaMcq.chapters.find((c) => c.id === q.chapterId);
      return { q: q.prompt, options: q.options, answer: q.answer, explain: q.explanation, topic: ch ? ch.title : '' };
    });
  } else if (spec.type === 'topology') {
    const rows = data.topologyMcq.questions.ict;
    questions = Object.keys(rows).reduce((acc, k) => acc.concat(rows[k]), []).map((row) => {
      // [stem, correct, wrong1..3, explanation, difficulty] — rotate so the correct answer is not always first
      const correct = row[1];
      const options = [row[1], row[2], row[3], row[4]];
      const shift = String(row[0]).length % 4;
      const rotated = options.slice(shift).concat(options.slice(0, shift));
      return { q: row[0], options: rotated, answer: rotated.indexOf(correct), explain: row[5], topic: 'টপোলজি ও কেবল' };
    });
  }
  return { id: spec.id, title: spec.title, questions };
}

const BANKS = [
  { id: 'ict', type: 'ict', title: 'ICT — অধ্যায়ভিত্তিক MCQ', note: `${bn(data.ictMcq.questions.length)}টি অনুশীলন প্রশ্ন`, link: '/subjects/ict/' },
  { id: 'bangla', type: 'bangla', title: 'বাংলা ১ম পত্র — MCQ', note: `${bn(data.banglaMcq.questions.length)}টি প্রশ্নব্যাংকভিত্তিক প্রশ্ন`, link: '/subjects/bangla/' },
  { id: 'topology', type: 'topology', title: 'ICT — টপোলজি ও কেবল', note: `${bn(Object.values(data.topologyMcq.questions.ict).reduce((n, a) => n + a.length, 0))}টি অনুশীলন প্রশ্ন`, link: '/subjects/ict/' },
];

function practice() {
  const p = S.byId.practice;
  const bankData = Object.fromEntries(BANKS.map((b) => [b.id, buildBank(b)]));
  const main = `${L.pageHero({
    page: p,
    title: 'MCQ <span style="color:var(--emerald)">অনুশীলন</span>',
    lede: 'নিজেকে যাচাই করার জন্য ইন্টারঅ্যাকটিভ বহুনির্বাচনি প্রশ্ন — উত্তর দেওয়ার সঙ্গে সঙ্গেই ব্যাখ্যা। কোনো উত্তর সংরক্ষণ বা প্রকাশ করা হয় না।',
  })}
  <section class="section">
    <div class="wrap">
      <div class="grid grid-3" style="margin-bottom:26px">
${BANKS.map((b, i) => `        <a class="card card--link ${i === 0 ? 'card--hover' : ''}" href="#play-${b.id}"><div class="card__head"><span class="card__icon">${icon('chart')}</span><span class="card__index">${bn(i + 1).padStart(2, '০')}</span></div><h3 style="font-size:1.02rem">${escape(b.title)}</h3><p class="small">${escape(b.note)}</p><div class="card__foot"><span>অনুশীলন শুরু</span>${icon('arrow')}</div></a>`).join('\n')}
      </div>

${BANKS.map((b) => `      <section id="play-${b.id}" style="margin-bottom:40px">
        <div class="section-head section-head--row" style="margin-bottom:12px">
          <div><p class="kicker">অনুশীলন</p><h2 style="font-size:1.35rem">${escape(b.title)}</h2><p class="lead">${escape(b.note)}</p></div>
          <a class="link-more" href="${b.link}">সংশ্লিষ্ট বিষয় ${icon('arrow')}</a>
        </div>
        <div class="quiz" data-quiz="${b.id}">
          <div class="quiz__bar">
            <span class="quiz__meta" data-quiz-meta></span>
            <span class="quiz__score" data-quiz-score></span>
          </div>
          <p class="quiz__q" data-quiz-question></p>
          <ul class="quiz__opts" data-quiz-options></ul>
          <div class="quiz__explain" data-quiz-explain hidden></div>
          <div class="quiz__foot">
            <div style="display:flex;gap:8px"><button class="btn btn--ghost btn--sm" type="button" data-quiz-prev>${icon('arrow')} আগের</button><button class="btn btn--sm" type="button" data-quiz-next hidden>পরের ${icon('arrow')}</button></div>
            <button class="btn btn--ghost btn--sm" type="button" data-quiz-restart hidden>আবার শুরু</button>
          </div>
          <noscript><p class="table-note">ইন্টারঅ্যাকটিভ অনুশীলনের জন্য JavaScript প্রয়োজন। আপনি বিষয় পেজের অধ্যায় তালিকা ও ব্যাখ্যা ছাড়া MCQ পড়তে পারেন।</p></noscript>
        </div>
      </section>`).join('\n')}

      <div class="card">
        <h2 style="font-size:1.15rem;margin-bottom:10px">গোপনীয়তা</h2>
        <p class="small muted">কুইজের উত্তর, স্কোর বা নাম কোথাও পাঠানো হয় না এবং সংরক্ষণ করা হয় না। পেজ রিফ্রেশ করলে অনুশীলন নতুন করে শুরু হবে। কোনো লগইন, ইমেইল বা ফোন নম্বর লাগে না।</p>
      </div>
    </div>
  </section>
  <script type="application/json" id="quiz-data">${JSON.stringify(bankData).replace(/</g, '\\u003c')}</script>
  <script>window.__CHUGC_QUIZ__ = JSON.parse(document.getElementById('quiz-data').textContent);</script>`;
  return L.document({
    page: p,
    title: 'MCQ অনুশীলন',
    description: 'ICT ও বাংলা বিষয়ের বহুনির্বাচনি প্রশ্নের ইন্টারঅ্যাকটিভ অনুশীলন, তাৎক্ষণিক ব্যাখ্যা ও স্কোর।',
    main,
  });
}

/* ---------------------------------------------------------------- exam 2027 */
function exam() {
  const p = S.byId.exam;
  const main = `${L.pageHero({
    page: p,
    title: 'HSC <span style="color:var(--emerald)">২০২৭</span> পরীক্ষা',
    lede: '${escape(E.disclaimerBn)}',
    aside: `<div class="factrow"><span>শুরুর তারিখ</span><b>${bn(6)} জুন</b></div><div class="factrow"><span>শেষ</span><b>${bn(13)} জুলাই</b></div><div class="factrow"><span>শিফট</span><b>সকাল ১০টা</b></div>`,
  })}
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div>
        <div style="margin-bottom:18px">${K.callout('<strong>এটি চূড়ান্ত রুটিন নয়।</strong> নিচের প্রতিটি তারিখ খসড়া/সংবাদভিত্তিক। সর্বশেষ বোর্ড বিজ্ঞপ্তিকেই অগ্রাধিকার দিন।', { tone: 'warn', title: 'সতর্কতা', ic: 'warning' })}</div>
        ${K.examTable()}
        <div class="section-head" style="margin-top:40px"><p class="kicker">প্রস্তুতি</p><h2>পরীক্ষার আগে কী করবেন</h2></div>
        <div class="grid grid-2">
${[
  ['রুটিন কপি রাখুন', 'সম্ভাব্য রুটিন প্রিন্ট করে পড়ার টেবিলে রাখুন; বোর্ডের নোটিশ এলে তা মিলিয়ে নিন।'],
  ['পত্রভিত্তিক প্রস্তুতি', 'প্রতিটি দিনের আগের সন্ধ্যায় নির্দিষ্ট পত্রের সূত্র ও ব্যাখ্যা দ্রুত রিভিশন করুন।'],
  ['সময় ধরে অনুশীলন', 'সকাল ১০টা–১টা সময়ে মডেল টেস্ট দিন, যাতে পরীক্ষার সময়ের সঙ্গে শরীর-মন অভ্যস্ত হয়।'],
  ['ব্যবহারিক পরীক্ষা', 'তত্ত্বীয় তারিখ আলাদা হলেও ব্যবহারিক পরীক্ষার সময়সূচি বোর্ড আলাদাভাবে ঘোষণা করে।'],
].map(([t, d]) => `          <div class="card"><h3 style="font-size:.98rem">${escape(t)}</h3><p class="small" style="margin:0">${escape(d)}</p></div>`).join('\n')}
        </div>
      </div>
      <aside class="stack" style="--stack-gap:14px">
        <div class="card"><h3 style="font-size:1rem">সূত্র</h3><ul class="small" style="margin-top:8px;padding-left:1.1em">${E.sources.map((s) => `<li><a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">${escape(s.labelBn)}</a>${new URL(s.url).hostname === 'chugc.edu.bd' ? K.domainStatus() : ''}</li>`).join('')}</ul><p class="tiny muted" style="margin-top:10px">তারিখগুলো উৎস রিপোজিটরির খসড়া থেকে নেওয়া; স্বাধীনভাবে যাচাই করা হয়নি।</p></div>
        <div class="card"><h3 style="font-size:1rem">কাউন্টডাউন</h3><p class="small muted" style="margin-top:6px">প্রথম পত্র পর্যন্ত বাকি সময়।</p><div class="countdown" data-countdown-to="2027-06-06T10:00:00+06:00" style="background:var(--panel)"><div style="border-color:var(--line);background:var(--paper)"><b style="color:var(--forest)" data-cd="days">—</b><span style="color:var(--muted)">দিন</span></div><div style="border-color:var(--line);background:var(--paper)"><b style="color:var(--forest)" data-cd="hours">—</b><span style="color:var(--muted)">ঘণ্টা</span></div><div style="border-color:var(--line);background:var(--paper)"><b style="color:var(--forest)" data-cd="minutes">—</b><span style="color:var(--muted)">মিনিট</span></div></div></div>
        <div class="card"><h3 style="font-size:1rem">সহায়ক</h3><div class="pill-row" style="margin-top:10px"><a class="chip" href="/routine/">ক্লাস রুটিন</a><a class="chip" href="/study/">স্টাডি প্ল্যান</a><a class="chip" href="/practice/">MCQ</a><a class="chip" href="/notices/">নোটিশ</a></div></div>
      </aside>
    </div>
  </section>`;
  return L.document({
    page: p,
    title: 'HSC ২০২৭ পরীক্ষা',
    description: 'HSC ২০২৭ পরীক্ষার সম্ভাব্য তারিখ তালিকা, শিফট, প্রস্তুতির পরামর্শ ও বোর্ড সূত্র — চূড়ান্ত নয়।',
    main,
  });
}

module.exports = { study, tracker, practice, exam };
