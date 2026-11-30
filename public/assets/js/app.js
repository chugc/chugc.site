/* Install and offline enhancements. No accounts or analytics. */
(function () {
  'use strict';
  var banner = document.getElementById('offline-banner');
  function updateOffline() {
    if (banner) banner.hidden = navigator.onLine && banner.getAttribute('data-offline-copy') !== 'true';
  }
  window.addEventListener('offline', updateOffline);
  window.addEventListener('online', updateOffline);
  updateOffline();
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('/sw.js').catch(function () { /* HTML continues to work without offline support. */ });
  }
  var button = document.getElementById('install-app');
  var prompt = null;
  window.addEventListener('beforeinstallprompt', function (event) {
    if (!button) return;
    event.preventDefault();
    prompt = event;
    if (button) button.hidden = false;
  });
  if (button) button.addEventListener('click', function () {
    if (!prompt) return;
    prompt.prompt();
    prompt = null;
    button.hidden = true;
  });
  window.addEventListener('appinstalled', function () { prompt = null; if (button) button.hidden = true; });

  // This is an in-app notice about website content, not a native binary update
  // or a background push notification. The first observed revision is a baseline.
  var ua = navigator.userAgent || '';
  var isApp = /Electron\//i.test(ua) || /\bAndroid\b.*;\s*wv\)/i.test(ua) ||
    location.protocol === 'cgc:' || location.hostname === 'cgc.localhost' || navigator.standalone === true ||
    (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches));
  if (!isApp || !window.fetch) return;
  var versionKey = 'chugc:site-revision';
  var versionUrl = location.protocol === 'cgc:' || location.hostname === 'cgc.localhost'
    ? 'https://main.chugc.workers.dev/api/site-version' : '/api/site-version';
  var pending = null, checking = false, notice = null;
  function remember(version) {
    try { localStorage.setItem(versionKey, version); return true; } catch (_) { return false; }
  }
  function showNotice(version) {
    pending = version;
    if (notice) return;
    notice = document.createElement('div');
    notice.id = 'site-update-notice';
    notice.setAttribute('role', 'status');
    notice.style.cssText = 'padding:10px 16px;background:#d6f3dc;color:#123923;text-align:center;line-height:1.6';
    var message = document.createElement('span');
    message.textContent = 'সাইটের নতুন তথ্য এসেছে। ';
    var refresh = document.createElement('button');
    refresh.type = 'button'; refresh.textContent = 'রিফ্রেশ করুন';
    refresh.style.cssText = 'margin:2px 8px;padding:4px 10px;cursor:pointer';
    refresh.addEventListener('click', function () { remember(pending); location.reload(); });
    var close = document.createElement('button');
    close.type = 'button'; close.textContent = 'বন্ধ করুন';
    close.style.cssText = 'margin:2px 8px;padding:4px 10px;cursor:pointer';
    close.addEventListener('click', function () { remember(pending); notice.remove(); notice = null; });
    notice.append(message, refresh, close);
    document.body.insertBefore(notice, document.body.firstChild);
  }
  function checkVersion() {
    if (checking || navigator.onLine === false) return;
    checking = true;
    fetch(versionUrl, {cache: 'no-store', credentials: 'omit'}).then(function (res) {
      if (!res.ok) throw new Error('version unavailable');
      return res.json();
    }).then(function (data) {
      if (!data || !/^[a-f0-9]{16}$/.test(data.version)) return;
      var seen;
      try { seen = localStorage.getItem(versionKey); } catch (_) { return; }
      if (!seen) { remember(data.version); return; }
      if (seen !== data.version) showNotice(data.version);
    }).catch(function () { /* No notice while offline or if the check fails. */ })
      .finally(function () { checking = false; });
  }
  checkVersion();
  window.addEventListener('online', checkVersion);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkVersion(); });
  window.setInterval(checkVersion, 5 * 60 * 1000);
})();
