/* Archived images are requested only after a visitor chooses to load them. */
(function () {
  'use strict';
  document.querySelectorAll('[data-archive-photo]').forEach(function (figure) {
    var url = figure.getAttribute('data-archive-photo');
    if (!/^https:\/\/web\.archive\.org\/web\/20260414142643im_\/https:\/\/chugc\.edu\.bd\/wp-content\/uploads\/(?:2025|2026)\/[\w/.-]+\.(?:jpg|jpeg)$/.test(url)) return;
    var frame = figure.querySelector('.archive-card__frame');
    var placeholder = figure.querySelector('[data-photo-placeholder]');
    var button = figure.querySelector('[data-photo-load]');
    var status = figure.querySelector('[data-photo-status]');
    var image = null, timer = null, state = 'idle';
    button.hidden = false;
    function failed() {
      if (state !== 'loading') return;
      clearTimeout(timer);
      state = 'error';
      if (image) { image.onload = image.onerror = null; image.removeAttribute('src'); image.remove(); image = null; }
      placeholder.hidden = false;
      button.disabled = false;
      button.textContent = 'আবার চেষ্টা করুন';
      status.textContent = 'ছবি লোড করা যায়নি। আর্কাইভে মূল ছবি বা সংরক্ষিত মূল পৃষ্ঠার লিংক চেষ্টা করুন।';
    }
    button.addEventListener('click', function () {
      if (state === 'loaded' || state === 'hidden') {
        var show = state === 'hidden';
        image.hidden = !show;
        placeholder.hidden = show;
        state = show ? 'loaded' : 'hidden';
        button.textContent = show ? 'ছবি আড়াল করুন' : 'ছবি দেখুন';
        status.textContent = show ? 'সংরক্ষিত ছবি দেখানো হচ্ছে।' : 'ছবি আড়াল করা হয়েছে।';
        return;
      }
      state = 'loading';
      button.disabled = true;
      status.textContent = 'আর্কাইভ থেকে ছবি লোড হচ্ছে…';
      image = document.createElement('img');
      image.alt = figure.getAttribute('data-photo-alt');
      image.referrerPolicy = 'no-referrer';
      image.decoding = 'async';
      image.hidden = true;
      image.onload = function () {
        if (state !== 'loading') return;
        clearTimeout(timer);
        state = 'loaded';
        image.hidden = false;
        placeholder.hidden = true;
        button.disabled = false;
        button.textContent = 'ছবি আড়াল করুন';
        status.textContent = 'সংরক্ষিত ছবি লোড হয়েছে।';
      };
      image.onerror = failed;
      frame.appendChild(image);
      timer = setTimeout(failed, 15000);
      image.src = url;
    });
  });
}());
