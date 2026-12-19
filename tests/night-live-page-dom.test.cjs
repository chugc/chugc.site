'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let JSDOM;try{({JSDOM}=require('jsdom'));}catch(_){}
const script=fs.readFileSync(path.join(__dirname,'../public/assets/js/night-live-page-v1.js'),'utf8');
test('one-minute selective live changes preserve focus, offline state, page input, and safe content', {skip:!JSDOM},async()=>{
  const page=(notice,teacher,subject,time,count,updates,newTeacher='')=>`<!doctype html><html><body><input id="keep" value="original"><main>
    <!-- static-notice:one:start --><a id="notice" href="/one">${notice}</a><!-- static-notice:one:end -->
    <!-- teacher:one:card:start --><div class="teacher">${teacher}</div><!-- teacher:one:card:end -->
    <!-- new-teachers:science:card:start -->${newTeacher}<!-- new-teachers:science:card --><!-- new-teachers:science:card:end -->
    <span data-routine-cell="0-0-0-0">${subject}</span><span data-routine-time="0">${time}</span>
    <span data-teacher-count="science" data-base-count="1">${count}</span>
    <div data-night-live-updates><p>${updates}</p></div></main></body></html>`;
  const dom=new JSDOM(page('old','teacher 1','math','9','1','old update'),{url:'https://chugc.cyou/',runScripts:'outside-only'});
  const w=dom.window;let scheduled,delay,requests=0,fail=false;
  Object.defineProperty(w.document,'hidden',{value:false,configurable:true});
  w.setTimeout=(fn,ms)=>{scheduled=fn;delay=ms;return 1};w.clearTimeout=()=>{};
  let html=page('new','teacher 2','physics','10','2','new update','<div class="teacher">new teacher</div>');
  w.fetch=async()=>{requests++;return {ok:!fail,headers:{get:()=> 'text/html'},text:async()=>html};};
  w.eval(script);assert.equal(delay,60000);
  const keep=w.document.querySelector('#keep');keep.value='user input';keep.focus();
  await scheduled();
  assert.equal(requests,1);assert.equal(keep.value,'user input');assert.equal(w.document.activeElement,keep);
  assert.equal(w.document.querySelector('#notice').textContent,'new');
  assert.equal(w.document.querySelector('.teacher').textContent,'teacher 2');
  assert.match(w.document.querySelector('main').textContent,/new teacher/);
  assert.equal(w.document.querySelector('[data-routine-cell]').textContent,'physics');
  assert.equal(w.document.querySelector('[data-routine-time]').textContent,'10');
  assert.equal(w.document.querySelector('[data-teacher-count]').textContent,'2');
  assert.match(w.document.querySelector('[data-night-live-updates]').textContent,/new update/);
  w.document.querySelector('#notice').focus();html=page('newer','teacher 3','science','11','1','third');await scheduled();
  assert.equal(w.document.querySelector('#notice').textContent,'new','focused link stays usable');
  assert.equal(w.document.querySelector('.teacher').textContent,'teacher 3');
  assert.doesNotMatch(w.document.querySelector('main').textContent,/new teacher/,'unpublished new teacher removed');
  keep.focus();await scheduled();assert.equal(w.document.querySelector('#notice').textContent,'newer');
  fail=true;html=page('wrong','wrong','wrong','wrong','9','wrong');await scheduled();
  assert.equal(w.document.querySelector('#notice').textContent,'newer','failed request preserves content');
  fail=false;html=page('<img src=x onerror="window.hacked=true">','teacher 3','science','11','1','third');await scheduled();
  assert.equal(w.document.querySelector('#notice').textContent,'newer','unsafe markup rejected');
  Object.defineProperty(w.document,'hidden',{value:true,configurable:true});let before=requests;await scheduled();assert.equal(requests,before);
  dom.window.close();
});
