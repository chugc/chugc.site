(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  $('setup').addEventListener('input', () => { $('result').hidden = true; });
  $('setup').addEventListener('submit', async event => {
    event.preventDefault();
    $('result').hidden = true;
    if ($('password').value !== $('confirm').value) { $('status').textContent = 'দুটি পাসওয়ার্ড মিলছে না।'; return; }
    try {
      $('status').textContent = 'এই ডিভাইসে প্রস্তুত হচ্ছে…';
      const salt = window.NightKdf.randomSalt();
      const derived = await window.NightKdf.derive($('password').value, salt);
      $('out-user').value = $('username').value;
      $('out-salt').value = salt;
      $('out-hash').value = await window.NightKdf.verifier(derived);
      $('password').value = ''; $('confirm').value = '';
      $('result').hidden = false;
      $('status').textContent = 'তৈরি হয়েছে। তথ্য কাউকে পাঠাবেন না।';
    } catch (_) { $('status').textContent = 'প্রস্তুত করা যায়নি। HTTPS ও আধুনিক ব্রাউজার ব্যবহার করুন।'; }
  });
  document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
    const input = $(button.dataset.copy);
    try { await navigator.clipboard.writeText(input.value); $('status').textContent = 'কপি হয়েছে।'; }
    catch (_) { input.focus(); input.select(); $('status').textContent = 'মানটি নির্বাচন করে কপি করুন।'; }
  }));
}());
