(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  let docs = [], current = null, revision = null;
  const show = text => { $('status').textContent = text; };
  async function api(path, options) {
    const res = await fetch('/api/night/' + path, {credentials:'same-origin', cache:'no-store', ...options});
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'operation_failed');
    return data;
  }
  const send = (path, data) => api(path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)});
  function error(err) {
    const messages = {not_configured:'Night এখনো কনফিগার করা হয়নি।', unauthorized:'সেশন শেষ হয়েছে। আবার লগইন করুন।', invalid_credentials:'পাসওয়ার্ড ভুল।', rate_limited:'অনেক চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।', conflict:'অন্য পরিবর্তন হয়েছে। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।', invalid_document:'শিরোনাম, বিস্তারিত ও লিংক যাচাই করুন। লিংক https:// অথবা / দিয়ে শুরু হতে হবে।', image_storage_not_configured:'GitHub ছবি সংরক্ষণ এখনো কনফিগার করা হয়নি।', invalid_image:'সর্বোচ্চ ৫১২ KB আকারের JPG, PNG বা WebP দিন।'};
    show(messages[err.message] || 'কাজটি সম্পন্ন হয়নি। আবার চেষ্টা করুন।');
  }
  function select(id) {
    current = id || null; const item = docs.find(x => x.id === current); revision = item ? item.revision : null;
    $('title').value = item ? item.draft.title : ''; $('body').value = item ? item.draft.body : ''; $('image').value = item ? item.draft.image || '' : ''; $('link').value = item ? item.draft.link || '' : '';
    $('publish').disabled = !item; $('unpublish').disabled = !item || !item.publishedAt;
    $('history').replaceChildren(new Option('সংস্করণ বাছুন', '')); $('restore').disabled = true;
    if (item) {
      const selected = item.id;
      api('history?id=' + encodeURIComponent(selected)).then(result => {
        if (current !== selected) return;
        result.history.forEach(h => $('history').add(new Option('সংস্করণ ' + h.revision + ' · ' + h.recorded_at, String(h.revision))));
      }).catch(error);
    }
  }
  async function refresh(selected) {
    docs = (await api('documents')).documents;
    const list = $('documents'); list.replaceChildren(new Option('নতুন আপডেট', ''));
    docs.forEach(doc => list.add(new Option(doc.draft.title + (doc.publishedAt ? ' · প্রকাশিত' : ' · খসড়া'), doc.id)));
    list.value = selected || ''; select(list.value);
  }
  async function openEditor() { $('login').hidden = true; $('editor').hidden = false; await refresh(); }
  $('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    try { await send('login', {password:$('password').value}); $('password').value = ''; await openEditor(); show('লগইন হয়েছে।'); }
    catch (err) { error(err); }
  });
  $('logout').addEventListener('click', async () => { try { await send('logout', {}); location.reload(); } catch (err) { error(err); } });
  $('documents').addEventListener('change', e => select(e.target.value));
  $('document-form').addEventListener('submit', async e => {
    e.preventDefault();
    try { const result = await send('save', {id:current, revision, value:{title:$('title').value, body:$('body').value, image:$('image').value, link:$('link').value}}); await refresh(result.id); show('খসড়া সংরক্ষিত। প্রকাশ না করা পর্যন্ত পাঠকরা পরিবর্তন দেখবেন না।'); }
    catch (err) { error(err); }
  });
  $('publish').addEventListener('click', async () => {
    if (!current || !confirm('সংরক্ষিত খসড়াটি প্রকাশ করবেন? সংরক্ষণ না করা পরিবর্তন প্রকাশ হবে না।')) return;
    try { await send('publish', {id:current, revision}); await refresh(current); show('আপডেট প্রকাশিত হয়েছে।'); } catch (err) { error(err); }
  });
  $('unpublish').addEventListener('click', async () => {
    if (!current || !confirm('এই আপডেটের প্রকাশ বন্ধ করবেন? খসড়াটি থাকবে।')) return;
    try { await send('unpublish', {id:current, revision}); await refresh(current); show('আপডেটের প্রকাশ বন্ধ হয়েছে।'); } catch (err) { error(err); }
  });
  $('history').addEventListener('change', () => { $('restore').disabled = !$('history').value; });
  $('restore').addEventListener('click', async () => {
    if (!current || !$('history').value || !confirm('আগের সংস্করণটি খসড়ায় ফিরিয়ে আনবেন?')) return;
    try { await send('restore', {id:current, revision, historyRevision:Number($('history').value)}); await refresh(current); show('আগের সংস্করণ খসড়ায় আনা হয়েছে। প্রকাশ না করা পর্যন্ত পাঠকরা পরিবর্তন দেখবেন না।'); } catch (err) { error(err); }
  });
  $('export-backup').addEventListener('click', async () => {
    try {
      const backup = await api('backup');
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], {type:'application/json'}));
      const link = document.createElement('a'); link.href = url; link.download = 'night-updates-backup.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      show('শুধু Night আপডেটের ব্যাকআপ ডাউনলোড হয়েছে; ছবিগুলো এতে নেই।');
    } catch (err) { error(err); }
  });
  $('import-backup').addEventListener('click', async () => {
    const file = $('backup-file').files[0];
    if (!file || file.size > 1024 * 1024) { show('সর্বোচ্চ ১ MB আকারের Night ব্যাকআপ নির্বাচন করুন।'); return; }
    if (!confirm('শুধু সম্পূর্ণ খালি সম্পাদক ডেটাবেসে আপডেটের ব্যাকআপ ফিরিয়ে আনা যাবে। চালিয়ে যাবেন?')) return;
    try {
      const backup = JSON.parse(await file.text());
      await send('restore-backup', backup); await refresh();
      show('ব্যাকআপ ফিরিয়ে আনা হয়েছে। ছবির লিংক কার্যকর আছে কি না যাচাই করুন।');
    } catch (err) { show('ব্যাকআপ ফিরিয়ে আনা যায়নি। ফাইল যাচাই করুন এবং ডেটাবেস সম্পূর্ণ খালি কি না দেখুন।'); }
  });
  $('upload-button').addEventListener('click', async () => {
    const file = $('upload').files[0];
    if (!file || file.size > 10 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) { show('১০ MB-এর কম JPG, PNG বা WebP ছবি দিন।'); return; }
    let bitmap;
    try {
      // Decode and redraw to remove embedded metadata before public upload.
      bitmap = await createImageBitmap(file);
      if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 20000000) throw new Error('invalid_image');
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d'); if (!context) throw new Error('invalid_image');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .82));
      if (!image || image.size > 512 * 1024) { show('প্রস্তুত ছবিটি ৫১২ KB-এর বেশি হয়েছে; ছোট ছবি ব্যবহার করুন।'); return; }
      const result = await api('upload', {method:'POST', headers:{'Content-Type':'application/octet-stream'}, body:image});
      $('image').value = result.url; show('ছবি সংরক্ষিত। খসড়া সংরক্ষণ করে প্রকাশ করুন।');
    } catch (err) { error(err); }
    finally { if (bitmap) bitmap.close(); }
  });
  api('session').then(openEditor).catch(err => { if (err.message !== 'unauthorized') error(err); });
}());
