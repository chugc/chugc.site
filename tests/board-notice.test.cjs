'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('HSC selection notice is source-dated, links to the board PDF and appears in both notice lists',()=>{
  const notices=JSON.parse(read('data/notices.json')).notices;
  const item=notices.find(n=>n.id==='sylhet-hsc-2027-selection');
  assert.equal(notices[0],item);
  assert.equal(item.dateIso,'2026-12-10');
  assert.equal(item.href,'https://sylhetboard.gov.bd/public/attachment/2026/12/CamScanner%2010-12-2026%2016.27.pdf');
  assert.match(item.bodyBn,/২৮ জানুয়ারি ২০২৭/);
  assert.match(item.bodyBn,/১ ফেব্রুয়ারি ২০২৭/);
  assert.match(item.bodyBn,/বিস্তারিত বিজ্ঞপ্তি বোর্ডের ওয়েবসাইটে প্রকাশ করা হবে/);
  for(const file of ['public/index.html','public/notices/index.html']){
    const html=read(file);
    assert.match(html,/static-notice:sylhet-hsc-2027-selection:start/);
    assert.ok(html.includes(item.href),file);
    assert.ok(html.includes(item.titleBn),file);
    assert.match(html,/নির্বাচনী পরীক্ষার ফল প্রকাশের শেষ সময়/);
    assert.match(html,/ফরম পূরণ ১ ফেব্রুয়ারি ২০২৭ থেকে/);
    assert.match(html,/sylhet-board-hsc-2027-notice\.jpg/);
    assert.equal((html.match(/static-notice:sylhet-hsc-2027-selection:start/g)||[]).length,1, 'one editable card per page');
    const oldNotice = file === 'public/index.html' ? 'কলেজ বিজ্ঞপ্তি · ৩০ নভেম্বর ২০২৬' : 'কলেজের বিজ্ঞপ্তি · নং ২০২৬/৭৭';
    assert.ok(html.indexOf('static-notice:sylhet-hsc-2027-selection:start') < html.indexOf(oldNotice),'board notice precedes the old college notice');
    assert.ok(html.includes('এটি চূড়ান্ত রুটিন নয়'),file+' retains uncertainty about the separate exam timetable');
  }
  assert.ok(JSON.parse(read('public/assets/data/site-notices.json')).some(n=>n.id===item.id),'available to the Night existing notice editor');
});

test('deadline status uses Bangladesh calendar days and keeps the final day inclusive',()=>{
  const vm=require('node:vm'),source=read('public/assets/js/board-notice-v1.js');
  function status(when){
    const node={textContent:''};class Clock extends Date {static now(){return Date.parse(when);}}
    vm.runInNewContext(source,{Date:Clock,document:{querySelectorAll:()=>[node],addEventListener:()=>{},hidden:false},window:{setInterval:()=>{}}});
    return node.textContent;
  }
  assert.match(status('2026-12-09T17:59:59Z'),/বিজ্ঞপ্তির তারিখ/);
  assert.match(status('2026-12-09T18:00:00Z'),/বাকি ৪৯ দিন/);
  assert.match(status('2026-12-15T12:57:47Z'),/বাকি ৪৪ দিন/);
  assert.match(status('2027-01-28T17:59:59Z'),/আজ ফল প্রকাশের শেষ দিন/);
  assert.match(status('2027-01-28T18:00:00Z'),/সময়সীমা শেষ হয়েছে/);
});
