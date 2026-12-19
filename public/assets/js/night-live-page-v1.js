(function () {
  'use strict';
  if (!window.fetch || !window.DOMParser || location.origin === 'null') return;
  var delay=60000, timer=null, active=false, stopped=false;
  var marker=/^(static-notice:[a-z0-9-]+|teacher:[a-z0-9-]+:(?:card|summary)|new-teachers:[a-z]+:(?:card|summary)|teacher-status|routine-status):(start|end)$/;
  function ranges(root) {
    var tree=document.createTreeWalker(root,NodeFilter.SHOW_COMMENT), node, open=new Map(), result=new Map();
    while ((node=tree.nextNode())) {
      var m=node.data.trim().match(marker); if (!m) continue;
      if (m[2]==='start') { if (!open.has(m[1])) open.set(m[1],[]); open.get(m[1]).push(node); }
      else {
        var queue=open.get(m[1]); if (!queue || !queue.length) continue;
        var start=queue.shift(); if (start.parentNode!==node.parentNode) continue;
        if (!result.has(m[1])) result.set(m[1],[]);
        result.get(m[1]).push({start:start,end:node});
      }
    }
    return result;
  }
  function contents(pair) {
    var r=document.createRange(); r.setStartAfter(pair.start); r.setEndBefore(pair.end); return r;
  }
  function serialize(fragment) {
    var div=document.createElement('div'); div.appendChild(fragment.cloneNode(true));
    div.querySelectorAll('[data-board-notice-status]').forEach(function (el) {el.textContent='';});
    return div.innerHTML;
  }
  function safe(fragment) {
    var div=document.createElement('div'); div.appendChild(fragment.cloneNode(true));
    if (div.querySelector('script,iframe,object,embed,form,style,link,meta,base')) return false;
    return Array.from(div.querySelectorAll('*')).every(function (el) {
      return Array.from(el.attributes).every(function (a) {return !/^on/i.test(a.name) && !/^javascript:/i.test(a.value.trim());});
    });
  }
  function focused(range) { return document.activeElement && document.activeElement!==document.body && range.intersectsNode(document.activeElement); }
  function sync(snapshot) {
    var a=ranges(document.querySelector('main')), b=ranges(snapshot.querySelector('main')), changed=false;
    a.forEach(function (current,key) {
      var next=b.get(key); if (!next || current.length!==next.length) return;
      current.forEach(function (entry,i) {
        var oldRange=contents(entry), newRange=contents(next[i]), old=oldRange.cloneContents(), fresh=newRange.cloneContents();
        if (serialize(old)===serialize(fresh) || focused(oldRange) || !safe(fresh)) return;
        oldRange.deleteContents(); oldRange.insertNode(document.importNode(fresh,true)); changed=true;
      });
    });
    ['data-routine-cell','data-routine-time','data-teacher-count'].forEach(function (attribute) {
      var from=Array.from(document.querySelectorAll('['+attribute+']')), to=Array.from(snapshot.querySelectorAll('['+attribute+']'));
      if (from.length!==to.length) return;
      from.forEach(function (el,i) {
        if (el.getAttribute(attribute)!==to[i].getAttribute(attribute) || el.contains(document.activeElement) || el.textContent===to[i].textContent) return;
        el.textContent=to[i].textContent; changed=true;
      });
    });
    var oldUpdates=document.querySelector('[data-night-live-updates]'), newUpdates=snapshot.querySelector('[data-night-live-updates]');
    if (oldUpdates && newUpdates && !oldUpdates.contains(document.activeElement) && oldUpdates.innerHTML!==newUpdates.innerHTML) {
      var f=document.createDocumentFragment(); Array.from(newUpdates.childNodes).forEach(function (n) {f.appendChild(n.cloneNode(true));});
      if (safe(f)) {oldUpdates.replaceChildren(document.importNode(f,true));changed=true;}
    }
    if (changed) document.dispatchEvent(new Event('night:content-updated'));
  }
  function schedule() {clearTimeout(timer);timer=null;if (!stopped && !document.hidden && navigator.onLine!==false) timer=setTimeout(check,delay);}
  async function check() {
    if (stopped || active || document.hidden || navigator.onLine===false) {schedule();return;}
    active=true;
    try {
      var url='/api/site-live-page?path='+encodeURIComponent(location.pathname);
      var res=await fetch(url,{cache:'no-store',credentials:'omit'});
      if (!res.ok || !(res.headers.get('content-type')||'').includes('text/html')) throw new Error('unavailable');
      var text=await res.text(); if (text.length>1000000 || document.hidden) return;
      var parsed=new DOMParser().parseFromString(text,'text/html');
      if (parsed.querySelector('main') && document.querySelector('main')) sync(parsed);
    } catch (_) { /* Leave current content intact on any failure. */ }
    finally {active=false;schedule();}
  }
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('online',schedule);window.addEventListener('offline',schedule);
  window.addEventListener('pagehide',function () {stopped=true;clearTimeout(timer);});
  window.addEventListener('pageshow',function () {stopped=false;schedule();});
  schedule();
}());
