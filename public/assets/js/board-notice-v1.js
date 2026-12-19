(function () {
  'use strict';
  // Calendar days in Bangladesh (UTC+06), inclusive through 28 January.
  var start = Date.UTC(2026, 11, 10) / 86400000;
  var deadline = Date.UTC(2027, 0, 28) / 86400000;
  var digits = '০১২৩৪৫৬৭৮৯';
  function bangla(value) { return String(value).replace(/\d/g, function (n) { return digits[Number(n)]; }); }
  function update() {
    var day = Math.floor((Date.now() + 6 * 60 * 60 * 1000) / 86400000);
    var status = day < start ? 'বিজ্ঞপ্তির তারিখ: ১০ ডিসেম্বর ২০২৬'
      : day > deadline ? 'নির্বাচনী পরীক্ষার ফল প্রকাশের সময়সীমা শেষ হয়েছে।'
      : day === deadline ? 'আজ ফল প্রকাশের শেষ দিন।'
      : 'চলছে · বাকি ' + bangla(deadline - day) + ' দিন (২৮ জানুয়ারি পর্যন্ত)';
    document.querySelectorAll('[data-board-notice-status]').forEach(function (el) { if (el.textContent !== status) el.textContent = status; });
  }
  update();
  document.addEventListener('night:content-updated', update);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) update(); });
  window.setInterval(update, 60 * 60 * 1000);
}());
