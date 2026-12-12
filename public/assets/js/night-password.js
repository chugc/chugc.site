(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const message = text => { $('status').textContent = text; };
  $('generate').addEventListener('click', async () => {
    try {
      if (!window.isSecureContext || !crypto.subtle || !crypto.getRandomValues) throw new Error('secure_context_required');
      const random = crypto.getRandomValues(new Uint8Array(24));
      const password = btoa(String.fromCharCode(...random)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password)));
      $('password').value = password;
      $('hash').value = [...digest].map(n => n.toString(16).padStart(2,'0')).join('');
      $('result').hidden = false;
      message('পাসওয়ার্ড ও hash এই ডিভাইসে তৈরি হয়েছে। অন্য কাউকে পাঠাবেন না।');
    } catch (_) { message('নিরাপদ পাসওয়ার্ড তৈরি করা যায়নি। HTTPS দিয়ে পেজ খুলুন।'); }
  });
  async function copy(id) {
    try { await navigator.clipboard.writeText($(id).value); message('কপি হয়েছে। শুধু নিজের ডিভাইসে ব্যবহার করুন।'); }
    catch (_) { $(id).focus(); $(id).select(); message('মানটি চেপে ধরে কপি করুন।'); }
  }
  $('copy-password').addEventListener('click', () => copy('password'));
  $('copy-hash').addEventListener('click', () => copy('hash'));
}());
