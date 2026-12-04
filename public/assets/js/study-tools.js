/* Local study log. No personal content is sent to a server. */
(function () {
  'use strict';
  var root = document.querySelector('[data-study-tools]');
  if (!root) return;
  var subjects = JSON.parse(document.getElementById('study-chapters').textContent);
  var subject = document.getElementById('study-subject');
  var chapter = document.getElementById('study-chapter');
  var note = document.getElementById('study-note');
  var status = document.getElementById('study-status');
  var key = 'chugc:study-tools:v1', progressKey = 'chugc:progress:v1';
  var week = document.getElementById('study-week');
  var chapterTotal = document.getElementById('study-chapter-total');
  var tasks = document.getElementById('study-tasks');
  var data;
  function valid(d) {
    return d && typeof d === 'object' && !Array.isArray(d) && Array.isArray(d.sessions) && d.sessions.length <= 20000 &&
      d.sessions.every(function (x) { return x && typeof x.chapter === 'string' && x.chapter.length < 100 && /^\d{4}-\d{2}-\d{2}$/.test(x.day) && Number.isInteger(x.minutes) && x.minutes > 0 && x.minutes <= 720; }) &&
      d.notes && typeof d.notes === 'object' && !Array.isArray(d.notes) && Object.keys(d.notes).length <= 1000 && Object.keys(d.notes).every(function (k) { return k.length < 100 && typeof d.notes[k] === 'string' && d.notes[k].length <= 5000; }) &&
      Array.isArray(d.tasks) && d.tasks.length <= 1000 && d.tasks.every(function (x) { return x && typeof x.text === 'string' && x.text.length <= 200 && typeof x.done === 'boolean'; });
  }
  try { data = JSON.parse(localStorage.getItem(key)); } catch (_) {}
  if (!valid(data)) data = {sessions: [], notes: {}, tasks: []};
  function save() {
    try { localStorage.setItem(key, JSON.stringify(data)); return true; }
    catch (_) { status.textContent = 'সংরক্ষণ করা যায়নি। ডিভাইসের স্টোরেজ পরীক্ষা করুন।'; return false; }
  }
  function chapterKey() { return subject.value + ':' + chapter.value; }
  function dateAt(offset) {
    var d = new Date(Date.now() + 6 * 3600000 + offset * 86400000);
    return d.toISOString().slice(0, 10);
  }
  function fillChapters() {
    chapter.textContent = '';
    var s = subjects.find(function (v) { return v.id === subject.value; });
    (s ? s.chapters : []).forEach(function (item) {
      var o = document.createElement('option'); o.value = item.key; o.textContent = item.name; chapter.appendChild(o);
    });
    updateNote();
  }
  function updateNote() { note.value = data.notes[chapterKey()] || ''; renderTotals(); }
  function renderTotals() {
    var selected = chapterKey(), total = 0;
    week.textContent = '';
    for (var i = -6; i <= 0; i++) {
      var day = dateAt(i), mins = 0;
      data.sessions.forEach(function (s) { if (s.day === day) mins += s.minutes; });
      var li = document.createElement('li'); li.textContent = day + ' — ' + mins + ' মিনিট'; week.appendChild(li);
    }
    data.sessions.forEach(function (s) { if (s.chapter === selected) total += s.minutes; });
    chapterTotal.textContent = 'নির্বাচিত অধ্যায়ে মোট: ' + total + ' মিনিট';
  }
  function renderTasks() {
    tasks.textContent = '';
    data.tasks.forEach(function (item, index) {
      var li = document.createElement('li'), label = document.createElement('label'), box = document.createElement('input'), del = document.createElement('button');
      box.type = 'checkbox'; box.checked = item.done;
      box.addEventListener('change', function () { item.done = box.checked; save(); });
      label.appendChild(box); label.appendChild(document.createTextNode(' ' + item.text + ' '));
      del.type = 'button'; del.textContent = 'মুছুন'; del.setAttribute('aria-label', item.text + ' মুছুন');
      del.addEventListener('click', function () { data.tasks.splice(index, 1); save(); renderTasks(); });
      li.appendChild(label); li.appendChild(del); tasks.appendChild(li);
    });
  }
  function addMinutes(minutes) {
    if (!chapter.value || data.sessions.length >= 20000) { status.textContent = 'সময় যোগ করা যায়নি।'; return; }
    data.sessions.push({chapter: chapterKey(), day: dateAt(0), minutes: minutes});
    if (save()) status.textContent = 'পড়ার সময় সংরক্ষিত হয়েছে।';
    renderTotals();
  }
  subject.addEventListener('change', fillChapters);
  chapter.addEventListener('change', updateNote);
  function saveNote() {
    if (!chapter.value) return;
    data.notes[chapterKey()] = note.value;
    if (save()) status.textContent = 'নোট সংরক্ষিত হয়েছে।';
  }
  note.addEventListener('input', saveNote);
  root.querySelector('[data-save-note]').addEventListener('click', saveNote);
  document.getElementById('study-manual').addEventListener('submit', function (event) {
    event.preventDefault(); var input = document.getElementById('study-minutes'); var minutes = Number(input.value);
    if (Number.isInteger(minutes) && minutes >= 1 && minutes <= 720) { addMinutes(minutes); input.value = ''; }
  });
  document.getElementById('study-task-form').addEventListener('submit', function (event) {
    event.preventDefault(); var input = document.getElementById('study-task'), text = input.value.trim();
    if (!text || data.tasks.length >= 1000) return;
    data.tasks.push({text: text, done: false}); if (save()) input.value = ''; renderTasks();
  });
  document.addEventListener('chugc:focus-start', function () { subject.disabled = chapter.disabled = true; });
  document.addEventListener('chugc:focus-reset', function () { subject.disabled = chapter.disabled = false; });
  document.addEventListener('chugc:focus-complete', function () { addMinutes(25); subject.disabled = chapter.disabled = false; });
  document.getElementById('study-export').addEventListener('click', function () {
    var progress = {};
    try { progress = JSON.parse(localStorage.getItem(progressKey) || '{}'); } catch (_) {}
    var blob = new Blob([JSON.stringify({version: 1, study: data, progress: progress}, null, 2)], {type: 'application/json'});
    var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'cgc-study-backup.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });
  document.getElementById('study-import').addEventListener('change', function (event) {
    var file = event.target.files[0]; if (!file) return;
    if (file.size > 2 * 1024 * 1024) { status.textContent = 'ব্যাকআপ ফাইলটি খুব বড়।'; return; }
    file.text().then(function (text) {
      var obj = JSON.parse(text), progress = obj && obj.progress;
      if (obj.version !== 1 || !valid(obj.study) || !progress || typeof progress !== 'object' || Array.isArray(progress) || Object.keys(progress).length > 1000 ||
        !Object.keys(progress).every(function (k) { var s = progress[k]; return s && typeof s === 'object' && !Array.isArray(s) && Object.keys(s).length <= 1000 && Object.keys(s).every(function (c) { return s[c] === true || s[c] === false; }); })) throw Error('invalid');
      if (!window.confirm('ব্যাকআপ ফিরিয়ে আনলে এই ডিভাইসের বর্তমান নোট, হিসাব, কাজ ও টিক বদলে যাবে। চালিয়ে যাবেন?')) return;
      var oldStudy = localStorage.getItem(key), oldProgress = localStorage.getItem(progressKey);
      try { localStorage.setItem(key, JSON.stringify(obj.study)); localStorage.setItem(progressKey, JSON.stringify(progress)); }
      catch (e) {
        try { if (oldStudy === null) localStorage.removeItem(key); else localStorage.setItem(key, oldStudy); if (oldProgress === null) localStorage.removeItem(progressKey); else localStorage.setItem(progressKey, oldProgress); } catch (_) {}
        throw e;
      }
      data = obj.study; fillChapters(); renderTasks(); status.textContent = 'ব্যাকআপ ফিরিয়ে আনা হয়েছে। ট্র্যাকার পেজ রিফ্রেশ করুন।';
    }).catch(function () { status.textContent = 'ব্যাকআপ পড়া যায়নি।'; }).finally(function () { event.target.value = ''; });
  });
  fillChapters(); renderTasks();
})();
