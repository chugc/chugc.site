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
})();
