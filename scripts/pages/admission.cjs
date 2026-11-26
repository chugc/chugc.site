'use strict';
const { data, bn, escape } = require('../lib/core.cjs');
const { icon } = require('../lib/icons.cjs');
const L = require('../lib/layout.cjs');
const K = require('../lib/components.cjs');
const S = require('../lib/structure.cjs');

const C = data.college;

const steps = [
  { n: '০১', t: 'অফিসিয়াল বিজ্ঞপ্তি দেখুন', d: 'ভর্তির আবেদনের তারিখ, যোগ্যতা ও শর্ত সবসময় কলেজের নোটিশ বোর্ড, জাতীয় বিশ্ববিদ্যালয়ের সাইট বা দৈনিক পত্রিকার বিজ্ঞপ্তি থেকে নিশ্চিত করুন। এই সাইট কোনো নির্দিষ্ট তারিখ ঘোষণা করে না।' },
  { n: '০২', t: 'অনলাইন আবেদন', d: 'একাদশের ভর্তি ও জাতীয় বিশ্ববিদ্যালয়ের স্নাতক ভর্তির পদ্ধতি আলাদা হতে পারে। সংশ্লিষ্ট বছরের অফিসিয়াল বিজ্ঞপ্তিতে নির্ধারিত পোর্টাল ও নিয়ম অনুসরণ করুন।' },
  { n: '০৩', t: 'ফলাফল ও মনোনয়ন', d: 'পছন্দক্রম ও মেধার ভিত্তিতে কলেজ বরাদ্দ হয়। মনোনয়ন পেলে নির্ধারিত সময়ের মধ্যে কলেজে উপস্থিত হয়ে নিশ্চিতকরণ করতে হয়।' },
  { n: '০৪', t: 'কাগজপত্র নিশ্চিতকরণ', d: 'মূল সনদ, মার্কশিট, জন্মনিবন্ধন, ছবি ও নির্ধারিত ফিসহ কলেজ অফিসে যাচাই সম্পন্ন করুন। ফি কেবল নির্ধারিত ব্যাংক/অনলাইন চ্যানেলে দিন।' },
  { n: '০৫', t: 'শ্রেণি শুরু', d: 'ভর্তি সম্পন্ন হলে নির্ধারিত বিভাগ ও শ্রেণির ক্লাস শুরু হয়। প্রথম দিন থেকেই ক্লাস রুটিন অনুসরণ করুন।' },
];

function page() {
  const p = S.byId.admission;
  const main = `${L.pageHero({
    page: p,
    title: 'ভর্তি <span style="color:var(--emerald)">তথ্য</span>',
    lede: 'সাধারণ ধারণা মাত্র — কোনো নির্দিষ্ট শিক্ষাবর্ষের যাচাইকৃত ভর্তি বিজ্ঞপ্তি নয়। একাদশ ও স্নাতকের নিয়ম আলাদা হতে পারে।',
    aside: `<div class="factrow"><span>EIIN</span><b>${bn(C.identity.eiin)}</b></div><div class="factrow"><span>NU কোড</span><b>${bn(C.identity.nuCollegeCode)}</b></div>`,
  })}
  <section class="section">
    <div class="wrap grid grid-sidebar">
      <div>
        <div class="status-notice" role="note"><span class="tag tag--warning">সাধারণ তথ্য · বর্তমান শিক্ষাবর্ষের জন্য যাচাই বাকি</span><h2>এটি চলমান ভর্তি বিজ্ঞপ্তি নয়</h2><p>এখানের ধাপ ও কাগজপত্র উদাহরণ; কোনো শিক্ষাবর্ষের সরকারি নিয়ম হিসেবে যাচাই করা হয়নি। তারিখ, যোগ্যতা, আসন ও ফি জানতে সর্বশেষ কলেজ, শিক্ষা বোর্ড বা জাতীয় বিশ্ববিদ্যালয়ের বিজ্ঞপ্তি দেখুন।</p><div class="pill-row"><a class="chip" href="/notices/">সাইটের নোটিশ ও উৎস</a><a class="chip" href="/contact/">কলেজ অফিসে যোগাযোগ</a><a class="chip" href="https://chugc.eshiksaems.com/" target="_blank" rel="noopener noreferrer">কলেজ পোর্টাল</a></div></div>

        <h2 style="margin:30px 0 16px">ভর্তির সাধারণ ধাপ</h2>
        <div class="stack" style="--stack-gap:0">
${steps.map((s) => `          <div class="timeline__item"><div class="timeline__year">${s.n}</div><div class="timeline__body"><h3>${escape(s.t)}</h3><p>${escape(s.d)}</p></div></div>`).join('\n')}
        </div>

        <h2 style="margin:28px 0 14px">শ্রেণি ও আসন-সংক্রান্ত তথ্য</h2>
        <div class="tablewrap" tabindex="0" role="region" aria-label="শ্রেণিভিত্তিক সাধারণ তথ্য">
          <table class="data">
            <thead><tr><th scope="col">শ্রেণি / কোর্স</th><th scope="col">মেয়াদ</th><th scope="col">নিশ্চিতকরণের উৎস</th></tr></thead>
            <tbody>
              <tr><th scope="row">একাদশ (HSC) — বিজ্ঞান</th><td>২ বছর</td><td>কলেজ নোটিশ / XI ভর্তি পোর্টাল</td></tr>
              <tr><th scope="row">একাদশ (HSC) — মানবিক</th><td>২ বছর</td><td>কলেজ নোটিশ / XI ভর্তি পোর্টাল</td></tr>
              <tr><th scope="row">একাদশ (HSC) — ব্যবসায় শিক্ষা</th><td>২ বছর</td><td>কলেজ নোটিশ / XI ভর্তি পোর্টাল</td></tr>
              <tr><th scope="row">স্নাতক (পাস)</th><td>৩ বছর</td><td>জাতীয় বিশ্ববিদ্যালয় + কলেজ নোটিশ</td></tr>
              <tr><th scope="row">স্নাতক (সম্মান)</th><td>৪ বছর</td><td>জাতীয় বিশ্ববিদ্যালয় + বিভাগীয় নোটিশ</td></tr>
            </tbody>
          </table>
        </div>
        <p class="table-note">আসন সংখ্যা, কোটা ও বিষয়ভিত্তিক ন্যূনতম যোগ্যতা প্রতিবছর বদলাতে পারে — এই টেবিলে তা ধরা হয়নি।</p>

        <h2 style="margin:34px 0 14px">যে ডকুমেন্ট সাধারণত লাগে</h2>
        <div class="grid grid-2">
${['এসএসসি/সমমানের মূল সনদ ও মার্কশিট (২ কপি)', 'জন্মনিবন্ধন বা জন্ম সনদ', 'সদ্য তোলা পাসপোর্ট সাইজের ছবি', 'অভিভাবকের জাতীয় পরিচয়পত্রের কপি', 'পূর্ববর্তী প্রতিষ্ঠানের ছাড়পত্র', 'নির্ধারিত ভর্তি ফির রসিদ'].map((d) => `<div class="card" style="padding:14px 16px;display:flex;gap:10px;align-items:flex-start">${icon('check')}<p class="small" style="margin:0">${escape(d)}</p></div>`).join('\n')}
        </div>
        <p class="table-note">প্রয়োজনীয় কাগজপত্রের চূড়ান্ত তালিকা কলেজের বিজ্ঞপ্তিতে দেওয়া থাকে; এটি সাধারণ ধারণা।</p>

        <div style="margin-top:26px">${K.callout('ভর্তির নামে অপরিচিত ব্যক্তি টাকা বা ব্যক্তিগত তথ্য চাইলে কলেজে যাচাই করুন। ফি শুধু কলেজের ঘোষিত চ্যানেলে দিন এবং রশিদ নিন।', { tone: 'danger', title: 'প্রতারণা থেকে সতর্ক থাকুন', ic: 'shield' })}</div>
      </div>
      <aside class="stack" style="--stack-gap:14px">
        <div class="card" style="background:var(--forest);color:#e8f1eb;border-color:transparent">
          <p class="kicker" style="color:var(--gold-light)">শিক্ষার্থী পোর্টাল</p>
          <h3 style="color:#fff;margin:8px 0 8px">eShiksa</h3>
          <p style="color:#c3d5ca;font-size:.88rem">ভর্তি, ফি ও অনলাইন সেবার জন্য কলেজের শিক্ষার্থী পোর্টাল।</p>
          <a class="btn btn--onDark btn--block" style="margin-top:8px" href="${escape(C.portals[1].url)}" target="_blank" rel="noopener noreferrer">পোর্টালে যান ${icon('external')}</a>
        </div>
        <div class="card"><h3 style="font-size:1rem">কলেজ অফিস</h3><p class="small muted" style="margin-top:6px">${escape(C.contact.officeHoursBn)}</p><a href="tel:${C.contact.phones[0].dial}" class="btn btn--ghost btn--block" style="margin-top:10px">${icon('phone')} <span dir="ltr">${escape(C.contact.phones[0].display)}</span></a></div>
        <div class="card"><h3 style="font-size:1rem">সহায়ক লিংক</h3><div class="pill-row" style="margin-top:10px"><a class="chip" href="/notices/">নোটিশ</a><a class="chip" href="/academics/">একাডেমিক</a><a class="chip" href="/contact/">যোগাযোগ</a><a class="chip" href="/honours/">অনার্স</a></div></div>
      </aside>
    </div>
  </section>`;
  return L.document({
    page: p,
    title: 'ভর্তি তথ্য',
    description: 'চুনারুঘাট সরকারি কলেজে একাদশ (HSC) ও স্নাতক শ্রেণিতে ভর্তির সাধারণ ধাপ, প্রয়োজনীয় কাগজপত্র, সতর্কতা ও অফিসিয়াল যোগাযোগ।',
    main,
  });
}

module.exports = { page };
