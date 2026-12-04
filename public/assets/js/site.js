/* Chunarughat Govt. College — progressive enhancement.
   Everything below is optional: the HTML works with JavaScript disabled.
   No network requests, no trackers, no third-party code. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- lightweight motion preference ---------------- */
  var MOTION_KEY = 'chugc:motion-mode';
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var motionMode = 'normal';
  try {
    var existingMode = localStorage.getItem(MOTION_KEY);
    if (existingMode === 'lite' || existingMode === 'paused') motionMode = existingMode;
    else if (!existingMode && localStorage.getItem('chugc:scene-paused') === 'true') {
      // Preserve the old explicit pause preference until the visitor changes it.
      motionMode = 'paused';
      localStorage.setItem(MOTION_KEY, 'paused');
      localStorage.removeItem('chugc:scene-paused');
    }
  } catch (e) {}
  function renderMotionMode() {
    var reduced = !!(motionQuery && motionQuery.matches);
    root.classList.toggle('motion-lite', motionMode === 'lite');
    root.classList.toggle('motion-paused', motionMode === 'paused');
    $$('[data-motion-toggle]').forEach(function (button) {
      var text = reduced ? 'ডিভাইস সেটিংসে অ্যানিমেশন বন্ধ' : motionMode === 'paused' ? 'হালকা অ্যানিমেশন চালু করুন' : motionMode === 'lite' ? 'স্বাভাবিক অ্যানিমেশন চালু করুন' : 'অ্যানিমেশন হালকা করুন';
      var label = $('[data-motion-label]', button);
      if (label) label.textContent = text;
      button.hidden = false;
      button.disabled = reduced;
      button.setAttribute('aria-pressed', String(motionMode === 'lite'));
      button.setAttribute('aria-label', text);
      button.title = text;
    });
  }
  $$('[data-motion-toggle]').forEach(function (button) {
    button.addEventListener('click', function () {
      motionMode = motionMode === 'lite' ? 'normal' : 'lite';
      try { localStorage.setItem(MOTION_KEY, motionMode); } catch (e) {}
      renderMotionMode();
    });
  });
  if (motionQuery && motionQuery.addEventListener) motionQuery.addEventListener('change', function () {
    reduceMotion = motionQuery.matches;
    renderMotionMode();
  });
  renderMotionMode();

  // Do not spend frames animating decorative headers outside the viewport.
  if ('IntersectionObserver' in window) {
    var motionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { entry.target.classList.toggle('motion-offscreen', !entry.isIntersecting); });
    }, { rootMargin: '100px' });
    $$('.hero, .pagehead').forEach(function (element) { motionObserver.observe(element); });
  }

  /* ---------------- theme ---------------- */
  var THEME_KEY = 'chugc:theme';
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0a1310' : '#0d3d2f');
    $$('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(t === 'dark'));
      b.setAttribute('aria-label', t === 'dark' ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন');
    });
  }
  try {
    var saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') setTheme(saved);
  } catch (e) { /* storage blocked: keep the light default */ }
  $$('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      setTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  });

  /* ---------------- mobile drawer ---------------- */
  var drawer = $('#drawer');
  var burger = $('[data-nav-toggle]');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.setAttribute('data-open', open ? 'true' : 'false');
    drawer.hidden = !open;
    if (burger) burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      var first = $('a, button', drawer);
      lastFocus = document.activeElement;
      if (first) first.focus();
    } else if (lastFocus) { lastFocus.focus(); lastFocus = null; }
  }
  var lastFocus = null;
  if (burger) burger.addEventListener('click', function () { setDrawer(drawer.getAttribute('data-open') !== 'true'); });
  if (drawer) {
    $$('[data-nav-close]', drawer).forEach(function (b) { b.addEventListener('click', function () { setDrawer(false); }); });
    drawer.addEventListener('click', function (e) { if (e.target === drawer) setDrawer(false); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (drawer && drawer.getAttribute('data-open') === 'true') setDrawer(false);
    }
    if (e.key === 'Tab' && drawer && drawer.getAttribute('data-open') === 'true') {
      var f = $$('a[href], button:not([disabled]), input, select, textarea', drawer).filter(function (n) { return n.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------------- sticky header shadow ---------------- */
  var head = $('.sitehead');
  if (head) {
    var onScroll = function () { head.classList.toggle('is-stuck', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------------- to top ---------------- */
  var toTop = $('[data-to-top]');
  if (toTop) {
    window.addEventListener('scroll', function () {
      toTop.classList.toggle('is-visible', window.scrollY > 700);
    }, { passive: true });
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------------- reveal on scroll ---------------- */
  var reveals = $$('.reveal');
  if (reveals.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      reveals.forEach(function (n) { n.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      reveals.forEach(function (n) { io.observe(n); });
    }
  }

  /* ---------------- search index (built into nearby JSON, no network) ---------------- */
  var INDEX = window.__CHUGC_INDEX__ || [];
  var bnMap = '০১২৩৪৫৬৭৮৯';
  function bnNum(s) { return String(s).replace(/\d/g, function (d) { return bnMap[+d]; }); }
  function norm(s) { return String(s).toLowerCase().replace(/[\u09E6-\u09EF]/g, function (c) { return String(c.charCodeAt(0) - 0x09E6); }).replace(/\s+/g, ' ').trim(); }

  function score(item, q) {
    var hay = norm(item.t + ' ' + (item.k || '') + ' ' + (item.d || ''));
    var needle = norm(q);
    if (!needle) return -1;
    var words = needle.split(' ').filter(Boolean);
    var total = 0;
    for (var i = 0; i < words.length; i++) {
      var at = hay.indexOf(words[i]);
      if (at < 0) return -1;
      total += words[i].length * (item.href === '/search/' ? 0 : 1);
      if (norm(item.t).indexOf(words[i]) === 0) total += 8;
    }
    return total;
  }

  var dialog = $('#searchDialog');
  var dlgInput = $('#searchInput');
  var dlgList = $('#searchResults');
  var openedBy = null;

  function renderResults(q) {
    if (!dlgList) return;
    var found = INDEX.map(function (it) { return { it: it, s: score(it, q) }; })
      .filter(function (r) { return r.s >= 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, 8);
    if (!found.length) {
      dlgList.innerHTML = '<li class="dialog__empty">“' + escapeHtml(q) + '” — কিছু পাওয়া যায়নি। বিষয়ের নাম, পেজের নাম বা অধ্যায়ের শব্দ দিয়ে আবার চেষ্টা করুন।</li>';
      return;
    }
    dlgList.innerHTML = found.map(function (r, i) {
      return '<li><a href="' + r.it.href + '"' + (i === 0 ? ' class="is-active"' : '') + '><svg class="icon" aria-hidden="true"><use href="#i-' + (r.it.icon || 'file') + '"/></svg><span><strong>' +
        escapeHtml(r.it.t) + '</strong><small>' + escapeHtml(r.it.d || '') + '</small></span></a></li>';
    }).join('');
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function openSearch() {
    if (!dialog || typeof dialog.showModal !== 'function') return;
    openedBy = document.activeElement;
    dialog.showModal();
    if (dlgInput) { dlgInput.value = ''; dlgInput.focus(); }
    renderResults('');
  }
  function closeSearch() { if (dialog && dialog.open) dialog.close(); }
  $$('[data-search-open]').forEach(function (b) { b.addEventListener('click', openSearch); });
  if (dialog) {
    dialog.addEventListener('close', function () { if (openedBy && openedBy.focus) openedBy.focus(); });
    $$('[data-search-close]', dialog).forEach(function (b) { b.addEventListener('click', closeSearch); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) closeSearch(); });
  }
  if (dlgInput) {
    dlgInput.addEventListener('input', function () { renderResults(dlgInput.value); });
    dlgInput.addEventListener('keydown', function (e) {
      var links = $$('a', dlgList);
      if (!links.length) return;
      var cur = links.findIndex(function (a) { return a.classList.contains('is-active'); });
      if (e.key === 'ArrowDown') { e.preventDefault(); links[cur].classList.remove('is-active'); var n = links[(cur + 1) % links.length]; n.classList.add('is-active'); n.focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); links[cur].classList.remove('is-active'); var p = links[(cur - 1 + links.length) % links.length]; p.classList.add('is-active'); p.focus(); }
      if (e.key === 'Enter' && cur >= 0) { e.preventDefault(); links[cur].click(); }
    });
  }
  document.addEventListener('keydown', function (e) {
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    var typing = /INPUT|TEXTAREA|SELECT/.test(tag) || (document.activeElement && document.activeElement.isContentEditable);
    if (typing) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openSearch(); }
    else if (e.key === '/' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openSearch(); }
  });

  /* ---------------- study plan tabs ---------------- */
  $$('[data-tabs]').forEach(function (group) {
    var tabs = $$('[role="tab"]', group);
    function activate(tab) {
      tabs.forEach(function (item) {
        var selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        var panel = document.getElementById(item.getAttribute('aria-controls'));
        if (panel) panel.hidden = !selected;
      });
    }
    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () { activate(tab); });
      tab.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        var next = tabs[(index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        activate(next); next.focus();
      });
    });
    if (tabs.length) activate(tabs[0]);
  });

  /* ---------------- chapter tracker (local only) ---------------- */
  var TRACK_KEY = 'chugc:progress:v1';
  var store = (function () {
    try {
      var raw = localStorage.getItem(TRACK_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) { return {}; }
  })();
  function saveStore() {
    try { localStorage.setItem(TRACK_KEY, JSON.stringify(store)); } catch (e) {}
  }
  function doneCount(subject) {
    var set = store[subject] || {};
    return Object.keys(set).filter(function (k) { return set[k]; }).length;
  }
  function refreshProgress() {
    $$('[data-progress-for]').forEach(function (bar) {
      var id = bar.getAttribute('data-progress-for');
      var total = +bar.getAttribute('data-total') || 0;
      var done = doneCount(id);
      var pct = total ? Math.round((done / total) * 100) : 0;
      var fill = $('[data-progress-fill]', bar.parentNode) || $('.progress__bar', bar.parentNode);
      var label = $('[data-progress-label]', bar.parentNode);
      if (fill) fill.style.width = pct + '%';
      if (label) label.textContent = bnNum(done) + '/' + bnNum(total);
      bar.setAttribute('aria-valuenow', String(pct));
    });
    var overall = $('[data-overall]');
    if (overall) {
      var total = 0, done = 0;
      $$('.chapter input[data-subject]').forEach(function (inp) {
        total++;
        if (inp.checked) done++;
      });
      var pct = total ? Math.round((done / total) * 100) : 0;
      var fill = $('[data-overall-fill]');
      var label = $('[data-overall-label]');
      if (fill) fill.style.width = pct + '%';
      if (label) label.textContent = bnNum(done) + ' / ' + bnNum(total) + ' অধ্যায় · ' + bnNum(pct) + '%';
    }
  }
  $$('.chapter input[data-subject]').forEach(function (input) {
    var subject = input.getAttribute('data-subject');
    var key = input.getAttribute('data-key');
    var set = store[subject] || (store[subject] = {});
    input.checked = !!set[key];
    input.addEventListener('change', function () {
      set[key] = input.checked;
      if (!input.checked) delete set[key];
      saveStore();
      refreshProgress();
    });
  });
  refreshProgress();

  $$('[data-reset-progress]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!window.confirm('আপনার সব টিক চিহ্ন (এই ব্রাউজারের জন্য) মুছে ফেলতে চান?')) return;
      Object.keys(store).forEach(function (k) { delete store[k]; });
      saveStore();
      $$('.chapter input[data-subject]').forEach(function (i) { i.checked = false; });
      refreshProgress();
    });
  });

  /* ---------------- quiz player ---------------- */
  $$('[data-quiz]').forEach(function (mount) {
    var BANKS = window.__CHUGC_QUIZ__ || {};
    var bankId = mount.getAttribute('data-quiz');
    var bank = BANKS[bankId];
    if (!bank || !bank.questions || !bank.questions.length) return;
    var state = { i: 0, answered: false, score: 0, picked: [] };
    var pool = bank.questions.slice();
    var qEl = $('[data-quiz-question]', mount);
    var optEl = $('[data-quiz-options]', mount);
    var exEl = $('[data-quiz-explain]', mount);
    var metaEl = $('[data-quiz-meta]', mount);
    var scoreEl = $('[data-quiz-score]', mount);
    var nextBtn = $('[data-quiz-next]', mount);
    var prevBtn = $('[data-quiz-prev]', mount);
    var restartBtn = $('[data-quiz-restart]', mount);
    var letters = ['ক', 'খ', 'গ', 'ঘ'];

    function render() {
      var q = pool[state.i];
      if (!q) return;
      state.answered = state.picked[state.i] !== undefined;
      qEl.textContent = q.q;
      exEl.hidden = true;
      exEl.innerHTML = '';
      metaEl.textContent = 'প্রশ্ন ' + bnNum(state.i + 1) + ' / ' + bnNum(pool.length) + (q.topic ? ' · ' + q.topic : '');
      optEl.innerHTML = '';
      q.options.forEach(function (text, idx) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'quiz__opt';
        b.innerHTML = '<b>' + letters[idx] + '</b><span>' + escapeHtml(text) + '</span>';
        b.addEventListener('click', function () { answer(idx); });
        li.appendChild(b);
        optEl.appendChild(li);
      });
      scoreEl.textContent = 'সঠিক: ' + bnNum(state.score);
      prevBtn.disabled = state.i === 0;
      nextBtn.hidden = !state.answered;
      restartBtn.hidden = true;
      if (state.answered) {
        $$('.quiz__opt', optEl).forEach(function (b, i) { b.disabled = true; if (i === q.answer) b.classList.add('is-correct'); if (i === state.picked[state.i] && i !== q.answer) b.classList.add('is-wrong'); });
        if (q.explain) { exEl.hidden = false; exEl.textContent = q.explain; }
        if (state.i === pool.length - 1) finish();
      }
    }
    function answer(idx) {
      if (state.answered) return;
      state.answered = true;
      var q = pool[state.i];
      var buttons = $$('.quiz__opt', optEl);
      buttons.forEach(function (b, i) {
        b.disabled = true;
        if (i === q.answer) b.classList.add('is-correct');
        if (i === idx && idx !== q.answer) b.classList.add('is-wrong');
      });
      if (idx === q.answer) state.score++;
      state.picked[state.i] = idx;
      scoreEl.textContent = 'সঠিক: ' + bnNum(state.score);
      if (q.explain) {
        exEl.hidden = false;
        exEl.innerHTML = '<strong>' + (idx === q.answer ? 'সঠিক উত্তর।' : 'সঠিক উত্তর: ' + letters[q.answer] + '।') + '</strong> ' + escapeHtml(q.explain);
      }
      if (state.i < pool.length - 1) nextBtn.hidden = false;
      else finish();
    }
    function finish() {
      nextBtn.hidden = true;
      prevBtn.hidden = false;
      exEl.hidden = false;
      var pct = Math.round((state.score / pool.length) * 100);
      exEl.innerHTML = '<div class="quiz__done"><b>' + bnNum(state.score) + ' / ' + bnNum(pool.length) + '</b><span>' + bnNum(pct) + '% সঠিক · ' +
        (pct >= 80 ? 'দুর্দান্ত প্রস্তুতি!' : pct >= 50 ? 'ভালো; ভুল প্রশ্নগুলোর ব্যাখ্যা আবার দেখুন।' : 'আরও অনুশীলন দরকার — অধ্যায়টি আবার পড়ুন।') + '</span></div>';
      restartBtn.hidden = false;
      var log = $('[data-quiz-log]', mount);
      if (log) log.hidden = false;
    }
    nextBtn.addEventListener('click', function () { if (state.i < pool.length - 1) { state.i++; render(); } });
    prevBtn.addEventListener('click', function () { if (state.i > 0) { state.i--; render(); } });
    if (restartBtn) restartBtn.addEventListener('click', function () {
      state = { i: 0, answered: false, score: 0, picked: [] };
      prevBtn.hidden = false;
      render();
    });
    render();
  });


  /* ---------------- subject directory filter ---------------- */
  $$('[data-dir-tabs]').forEach(function (group) {
    var buttons = $$('[data-dir-filter]', group);
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        var want = b.getAttribute('data-dir-filter');
        buttons.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        $$('#dir-list [data-group]').forEach(function (item) {
          item.hidden = want !== 'all' && item.getAttribute('data-group') !== want;
        });
      });
    });
  });

  /* ---------------- routine department filter ---------------- */
  var routineButtons = $$('button[data-routine-filter]');
  routineButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var want = button.getAttribute('data-routine-filter');
      routineButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      $$('#routine-body .rt tbody tr[data-dept]').forEach(function (row) {
        row.hidden = want !== 'all' && row.getAttribute('data-dept') !== want;
      });
    });
  });

  /* ---------------- countdown ---------------- */
  $$('[data-countdown-to]').forEach(function (box) {
    var target = new Date(box.getAttribute('data-countdown-to')).getTime();
    if (isNaN(target)) return;
    var days = $('[data-cd="days"]', box), hours = $('[data-cd="hours"]', box), mins = $('[data-cd="minutes"]', box);
    function paint() {
      var diff = target - Date.now();
      if (diff < 0) diff = 0;
      var d = Math.floor(diff / 86400000);
      var h = Math.floor((diff % 86400000) / 3600000);
      var m = Math.floor((diff % 3600000) / 60000);
      if (days) days.textContent = bnNum(d);
      if (hours) hours.textContent = bnNum(h);
      if (mins) mins.textContent = bnNum(m);
    }
    paint();
    setInterval(paint, 30000);
  });

  /* ---------------- focus timer ---------------- */
  var timerBox = document.querySelector('[data-timer-start]');
  if (timerBox) {
    var display = document.getElementById('timerDisplay');
    var label = document.getElementById('timerLabel');
    var FOCUS = 25 * 60, BREAK = 5 * 60, LONG_BREAK = 15 * 60;
    var left = FOCUS, handle = null, onBreak = false, deadline = 0, completed = 0;
    function show() {
      var m = Math.floor(Math.max(0, left) / 60), sec = Math.max(0, left) % 60;
      var text = (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
      display.textContent = bnNum(text);
    }
    function switchPhase() {
      onBreak = !onBreak;
      var longBreak = onBreak && completed > 0 && completed % 4 === 0;
      left = onBreak ? (longBreak ? LONG_BREAK : BREAK) : FOCUS;
      if (label) label.textContent = onBreak ? (longBreak ? 'দীর্ঘ বিরতি' : 'বিরতি') : 'ফোকাস সেশন';
      show();
    }
    function tick() {
      left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      if (left <= 0) {
        clearInterval(handle); handle = null;
        if (!onBreak) { completed++; document.dispatchEvent(new CustomEvent('chugc:focus-complete', {detail: {minutes: 25}})); }
        switchPhase(); return;
      }
      show();
    }
    show();
    timerBox.addEventListener('click', function () { if (!handle) { if (!onBreak) document.dispatchEvent(new Event('chugc:focus-start')); deadline = Date.now() + left * 1000; handle = setInterval(tick, 1000); } });
    var pause = document.querySelector('[data-timer-pause]');
    var reset = document.querySelector('[data-timer-reset]');
    if (pause) pause.addEventListener('click', function () { if (handle) { tick(); if (handle) { clearInterval(handle); handle = null; } } });
    if (reset) reset.addEventListener('click', function () {
      if (handle) { clearInterval(handle); handle = null; }
      onBreak = false;
      left = FOCUS;
      document.dispatchEvent(new Event('chugc:focus-reset'));
      if (label) label.textContent = 'ফোকাস সেশন';
      show();
    });
  }

  /* ---------------- footer year ---------------- */
  $$('[data-year]').forEach(function (n) { n.textContent = bnNum(new Date().getFullYear()); });
})();
