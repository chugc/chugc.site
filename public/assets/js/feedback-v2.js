/* Feedback is sent only when the visitor submits; never queue it offline. */
(function () {
  'use strict';
  var form = document.getElementById('feedback-form');
  var status = document.getElementById('feedback-status');
  if (!form || !status) return;
  var button = form.querySelector('button[type="submit"]');
  // cgc lite runs from a local custom WebView origin; the other versions use
  // the site origin. Never send feedback to the custom protocol handler.
  var endpoint = location.protocol === 'cgc:' || location.hostname === 'cgc.localhost'
    ? 'https://main.chugc.workers.dev/api/feedback' : '/api/feedback';
  function show(message, tone) { status.textContent = message; status.dataset.tone = tone || ''; status.hidden = false; }
  button.disabled = false;
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (button.disabled) return;
    var name = form.elements.namedItem('name').value.trim();
    var phone = form.elements.namedItem('phone').value.trim();
    var email = form.elements.namedItem('email').value.trim();
    var title = form.elements.title.value.trim();
    var body = form.elements.body.value.trim();
    var website = form.elements.website.value;
    if (!name || !title || !body || name.length > 60 || title.length > 120 || body.length > 500) {
      show('নাম, বিষয় ও মতামত লিখুন।', 'error'); return;
    }
    var digits = (phone.match(/[0-9০-৯]/g) || []).length;
    if (phone && (!/^[0-9০-৯+(). -]+$/.test(phone) || digits < 7 || digits > 18)) {
      show('সঠিক মোবাইল নম্বর লিখুন, অথবা ঘরটি খালি রাখুন।', 'error'); return;
    }
    button.disabled = true;
    show('পাঠানো হচ্ছে…');
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 18000);
    try {
      var response = await fetch(endpoint, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, credentials: 'omit',
        cache: 'no-store', referrerPolicy: 'no-referrer',
        body: JSON.stringify({name: name, phone: phone, email: email, title: title, body: body, website: website}), signal: controller.signal
      });
      var result = await response.json();
      if (response.ok && result.accepted === true) {
        if (form.elements.namedItem('name').value.trim() === name && form.elements.namedItem('phone').value.trim() === phone &&
            form.elements.namedItem('email').value.trim() === email && form.elements.title.value.trim() === title &&
            form.elements.body.value.trim() === body && form.elements.website.value === website) form.reset();
        show('আপনার মতামত পাঠানো হয়েছে। ধন্যবাদ!', 'ok');
      } else if (result && result.error === 'rate_limit') {
        show('এই মুহূর্তে অনেক মতামত এসেছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।', 'error');
      } else if (result && ['invalid', 'rejected', 'content_type'].includes(result.error)) {
        show('মতামতটি গ্রহণ করা যায়নি। লেখাটি যাচাই করুন অথবা WhatsApp ব্যবহার করুন।', 'error');
      } else { throw new Error('unconfirmed'); }
    } catch (_) {
      show('মতামত পৌঁছেছে কি না নিশ্চিত হওয়া যায়নি। লেখাটি রয়ে গেছে; আবার পাঠালে একই মতামত দুবার যেতে পারে।', 'error');
    } finally { clearTimeout(timer); button.disabled = false; }
  });
}());
