(function () {
  'use strict';
  const target=document.querySelector('[data-night-live-updates]');
  if(!target || !window.fetch || location.origin==='null')return;
  const DELAY=120000; // Two minutes while visible: limit Free-plan requests.
  let timer=null, inFlight=false, stopped=false;
  function safeLink(value) {
    if(typeof value!=='string' || !value || value.length>1000 || /[\u0000-\u0020\u007f\\]/.test(value)) return '';
    if(value.startsWith('/'))return value.startsWith('//')?'':value;
    if(!/^https:\/\//i.test(value))return '';
    try {const u=new URL(value);return u.protocol==='https:' && !u.username && !u.password ? value : '';} catch (_) {return '';}
  }
  function safeImage(value) {
    if(typeof value!=='string')return '';
    return /^\/media\/night\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:png|jpg|webp)$/.test(value) || /^https:\/\/raw\.githubusercontent\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+\/[a-f0-9]{40}\/public\/assets\/uploads\/[0-9a-f-]+\.(?:png|jpg|webp)$/.test(value) ? value : '';
  }
  function build(items) {
    if(!Array.isArray(items) || items.length>30)throw new Error('invalid');
    const fragment=document.createDocumentFragment();
    if(!items.length)return fragment;
    const section=document.createElement('section');section.setAttribute('aria-label','সাইটের প্রকাশিত আপডেট');section.className='stack';section.style.cssText='--stack-gap:12px;margin:14px 0';
    const intro=document.createElement('p');intro.className='small muted';intro.textContent='সাইট টিমের প্রকাশিত আপডেট; কলেজের আনুষ্ঠানিক বিজ্ঞপ্তির বিকল্প নয়।';section.appendChild(intro);
    for(const data of items){
      if(!data || typeof data.title!=='string' || !data.title.trim() || data.title.length>160 || typeof data.body!=='string' || !data.body.trim() || data.body.length>4000 || typeof data.link!=='string' || typeof data.image!=='string')throw new Error('invalid');
      const card=document.createElement('article');card.className='card';
      const title=document.createElement('h3');title.style.fontSize='1.05rem';title.textContent=data.title;
      const body=document.createElement('p');body.style.whiteSpace='pre-wrap';body.textContent=data.body;card.append(title,body);
      const image=safeImage(data.image);if(image){const img=document.createElement('img');img.setAttribute('src',image);img.alt='';img.loading='lazy';img.style.cssText='display:block;max-width:100%;height:auto;margin-top:12px';card.appendChild(img);}
      const link=safeLink(data.link);if(link){const p=document.createElement('p'),a=document.createElement('a');a.setAttribute('href',link);a.rel='noopener noreferrer';a.textContent='বিস্তারিত দেখুন';p.appendChild(a);card.appendChild(p);}
      section.appendChild(card);
    }
    fragment.appendChild(section);return fragment;
  }
  function schedule() {
    clearTimeout(timer);timer=null;
    if(!stopped && !document.hidden && navigator.onLine!==false)timer=setTimeout(check,DELAY);
  }
  async function check() {
    if(stopped || inFlight || document.hidden || navigator.onLine===false){schedule();return;}
    inFlight=true;
    try {
      const res=await fetch('/api/site-live-updates',{cache:'no-store',credentials:'omit'});
      if(!res.ok)throw new Error('unavailable');
      const data=await res.json(), fragment=build(data.updates);
      // Never disturb a focused link while a visitor is using the update area.
      if(document.hidden || target.contains(document.activeElement))return;
      const next=document.createElement('div');next.appendChild(fragment);
      if(next.innerHTML!==target.innerHTML)target.replaceChildren(...next.childNodes);
    } catch (_) { /* Preserve existing information on offline or server errors. */ }
    finally {inFlight=false;schedule();}
  }
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('online',schedule);
  window.addEventListener('offline',schedule);
  window.addEventListener('pagehide',()=>{stopped=true;clearTimeout(timer);});
  // bfcache restores must resume polling when the document is shown again.
  window.addEventListener('pageshow',()=>{stopped=false;schedule();});
  schedule();
}());
