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
    const messages = {not_configured:'Night এখনো কনফিগার করা হয়নি।', unauthorized:'সেশন শেষ হয়েছে। আবার লগইন করুন।', invalid_credentials:'ইউজারনেম অথবা পাসওয়ার্ড ভুল।', rate_limited:'অনেক চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।', conflict:'অন্য পরিবর্তন হয়েছে, প্রকাশ এখনো বন্ধ হয়নি, অথবা ১০০টি সংরক্ষিত তথ্যের সীমা পূর্ণ। আবার তালিকা খুলে দেখুন।', invalid_document:'শিরোনাম, বিস্তারিত ও লিংক যাচাই করুন। লিংক https:// অথবা / দিয়ে শুরু হতে হবে।', image_storage_not_configured:'GitHub ছবি সংরক্ষণ এখনো কনফিগার করা হয়নি।', invalid_image:'সর্বোচ্চ ৫১২ KB আকারের JPG, PNG বা WebP দিন।', github_upload_failed:'GitHub-এ ছবি পাঠানো যায়নি। App-এর অনুমতি ও সেটিং পরীক্ষা করতে হবে।', backup_too_large:'ব্যাকআপের আকার বা ইতিহাসের সীমা অতিক্রম করেছে। আগের ব্যাকআপ সংরক্ষণ করুন; সমাধানের আগে কোনো তথ্য মুছবেন না।'};
    const text = messages[err.message] || 'কাজটি সম্পন্ন হয়নি। আবার চেষ্টা করুন।';
    show(text); return text;
  }
  function select(id) {
    current = id || null; const item = docs.find(x => x.id === current); revision = item ? item.revision : null;
    $('title').value = item ? item.draft.title : ''; $('body').value = item ? item.draft.body : ''; $('image').value = item ? item.draft.image || '' : ''; $('link').value = item ? item.draft.link || '' : '';
    $('publish').disabled = !item; $('unpublish').disabled = !item || !item.publishedAt; $('delete-document').disabled = !item || !!item.publishedAt;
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
    try {
      const cfg = await api('login-config');
      if (!cfg || !['pbkdf2-sha256-v1','generated-v1'].includes(cfg.scheme)) throw new Error('not_configured');
      const password = cfg.scheme === 'pbkdf2-sha256-v1' ? await window.NightKdf.derive($('password').value, cfg.salt) : $('password').value;
      await send('login', {username:$('username').value, password});
      $('password').value = ''; await openEditor(); show('লগইন হয়েছে।');
    }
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
  $('delete-document').addEventListener('click', async () => {
    if (!current || !confirm('এই অপ্রকাশিত আপডেট ও তার পুরোনো সংস্করণ স্থায়ীভাবে মুছবেন? ছবির ফাইল GitHub-এ থেকে যাবে।')) return;
    try { await send('delete', {id:current,revision}); await refresh(); show('আপডেট ও তার ইতিহাস মুছে ফেলা হয়েছে।'); } catch (err) { error(err); }
  });
  $('history').addEventListener('change', () => { $('restore').disabled = !$('history').value; });
  $('restore').addEventListener('click', async () => {
    if (!current || !$('history').value || !confirm('আগের সংস্করণটি খসড়ায় ফিরিয়ে আনবেন?')) return;
    try { await send('restore', {id:current, revision, historyRevision:Number($('history').value)}); await refresh(current); show('আগের সংস্করণ খসড়ায় আনা হয়েছে। প্রকাশ না করা পর্যন্ত পাঠকরা পরিবর্তন দেখবেন না।'); } catch (err) { error(err); }
  });
  let existing = null;
  async function loadExisting(id) {
    const result = await api('existing-notices?id=' + encodeURIComponent(id));
    existing = result;
    for (const key of ['title','body','date','tag','link']) $('existing-' + key).value = result.value[key];
    $('existing-hidden').checked = result.value.hidden;
    $('existing-save').disabled = !!result.needsMigration;
    $('existing-publish').disabled = result.revision === null || !!result.needsMigration;
    $('existing-unpublish').disabled = !result.publishedAt;
    for (const key of ['title','body','date','tag','link','hidden']) $('existing-' + key).disabled = !!result.needsMigration;
    if (result.needsMigration) show('মূল নোটিশ বদলেছে; পুরোনো খসড়া সংরক্ষিত আছে। চাইলে পরিবর্তনের প্রকাশ বন্ধ করুন।');
  }
  $('existing-load').addEventListener('click', async () => {
    try {
      const list = $('existing-list'), entries = (await api('existing-notices')).notices;
      list.replaceChildren(); entries.forEach(x => list.add(new Option(x.title,x.id)));
      if (!entries.length) { show('সম্পাদনাযোগ্য নোটিশ নেই।'); return; }
      $('existing-editor').hidden = false; await loadExisting(list.value);
      if (!existing.needsMigration) show('বিদ্যমান নোটিশ খোলা হয়েছে।');
    } catch (err) { error(err); }
  });
  $('existing-list').addEventListener('change', async () => { try { await loadExisting($('existing-list').value); } catch (err) { error(err); } });
  $('existing-save').addEventListener('click', async () => {
    try {
      const value = {baseline:existing.value.baseline, hidden:$('existing-hidden').checked};
      for (const key of ['title','body','date','tag','link']) value[key] = $('existing-' + key).value;
      await send('existing-save',{id:existing.id,revision:existing.revision,value}); await loadExisting(existing.id); show('নোটিশের খসড়া সংরক্ষিত।');
    } catch (err) { error(err); }
  });
  $('existing-publish').addEventListener('click', async () => {
    if (!confirm('সংরক্ষিত নোটিশ প্রকাশ করবেন? অসংরক্ষিত পরিবর্তন প্রকাশ হবে না।')) return;
    try { await send('existing-publish',{id:existing.id,revision:existing.revision}); await loadExisting(existing.id); show('নোটিশের পরিবর্তন প্রকাশিত হয়েছে।'); } catch (err) { error(err); }
  });
  $('existing-unpublish').addEventListener('click', async () => {
    if (!confirm('পরিবর্তনের প্রকাশ বন্ধ করবেন? পুরোনো উৎসের নোটিশ দেখানো হবে।')) return;
    try { await send('existing-unpublish',{id:existing.id,revision:existing.revision}); await loadExisting(existing.id); show('নোটিশের পরিবর্তনের প্রকাশ বন্ধ হয়েছে।'); } catch (err) { error(err); }
  });
  let teacher = null;
  async function loadTeacher(id) {
    const result = await api('teachers?id=' + encodeURIComponent(id)); teacher = result;
    $('teacher-department-row').hidden = !result.isNew;
    if (result.isNew) $('teacher-department').value = result.value.department;
    for (const key of ['name','post','phone','photo']) $('teacher-' + key).value = result.value[key];
    $('teacher-save').disabled = !!result.needsMigration;
    $('teacher-publish').disabled = result.revision === null || !!result.needsMigration;
    $('teacher-unpublish').disabled = !result.publishedAt;
    $('teacher-delete').hidden = !result.isNew; $('teacher-delete').disabled = !result.isNew || !!result.publishedAt;
    for (const key of ['name','post','phone','upload','upload-button','clear-photo']) $('teacher-' + key).disabled = !!result.needsMigration;
    if (result.needsMigration) show('মূল শিক্ষক তথ্য বদলেছে; পুরোনো খসড়া রাখা আছে। চাইলে পরিবর্তনের প্রকাশ বন্ধ করুন।');
  }
  $('teacher-load').addEventListener('click', async () => {
    try {
      const list=$('teacher-list'), entries=(await api('teachers')).teachers;
      list.replaceChildren(); entries.forEach(x=>list.add(new Option(x.department + ' · ' + x.name,x.id)));
      if (!entries.length) { show('শিক্ষক তথ্য পাওয়া যায়নি।'); return; }
      $('teacher-editor').hidden=false; await loadTeacher(list.value);
      if (!teacher.needsMigration) show('শিক্ষক তালিকা খোলা হয়েছে।');
    } catch (err) { error(err); }
  });
  $('teacher-new').addEventListener('click', () => {
    teacher={id:null,revision:null,isNew:true,value:{type:'new-v1',department:'science'},publishedAt:null};
    $('teacher-editor').hidden=false; $('teacher-department-row').hidden=false; $('teacher-department').value='science';
    for (const key of ['name','post','phone','photo']) $('teacher-'+key).value='';
    for (const key of ['name','post','phone','upload','upload-button','clear-photo']) $('teacher-'+key).disabled=false;
    $('teacher-save').disabled=false; $('teacher-publish').disabled=true; $('teacher-unpublish').disabled=true; $('teacher-delete').hidden=true;
    $('teacher-list').value=''; show('নতুন শিক্ষকের তথ্য লিখে খসড়া সংরক্ষণ করুন।');
  });
  $('teacher-list').addEventListener('change', async () => {try {await loadTeacher($('teacher-list').value);} catch(err) {error(err);}});
  $('teacher-clear-photo').addEventListener('click',()=>{$('teacher-photo').value='';});
  $('teacher-save').addEventListener('click', async () => {
    try {
      const value=teacher.isNew ? {type:'new-v1',department:$('teacher-department').value} : {baseline:teacher.value.baseline};
      for (const key of ['name','post','phone','photo']) value[key]=$('teacher-'+key).value;
      const result=await send('teacher-save',{id:teacher.id,revision:teacher.revision,value});
      const savedId=result.teacherId || teacher.id;
      if (result.teacherId) {
        const list=$('teacher-list'), entries=(await api('teachers')).teachers;
        list.replaceChildren(); entries.forEach(x=>list.add(new Option(x.department+' · '+x.name,x.id)));
        list.value=savedId;
      }
      await loadTeacher(savedId); show('শিক্ষকের খসড়া সংরক্ষিত।');
    } catch(err) {error(err);}
  });
  $('teacher-publish').addEventListener('click',async()=>{
    if (!confirm('সংরক্ষিত শিক্ষক পরিচিতি প্রকাশ করবেন? অসংরক্ষিত পরিবর্তন প্রকাশ হবে না।')) return;
    try {await send('teacher-publish',{id:teacher.id,revision:teacher.revision}); await loadTeacher(teacher.id); show('শিক্ষকের পরিবর্তন প্রকাশিত হয়েছে।');} catch(err) {error(err);}
  });
  $('teacher-unpublish').addEventListener('click',async()=>{
    if (!confirm('পরিবর্তনের প্রকাশ বন্ধ করবেন? পুরোনো উৎসের পরিচিতি দেখানো হবে।')) return;
    try {await send('teacher-unpublish',{id:teacher.id,revision:teacher.revision}); await loadTeacher(teacher.id); show('শিক্ষকের পরিবর্তনের প্রকাশ বন্ধ হয়েছে।');} catch(err) {error(err);}
  });
  $('teacher-delete').addEventListener('click',async()=>{
    if (!teacher?.id || !teacher.isNew || !confirm('এই অপ্রকাশিত নতুন শিক্ষক ও ইতিহাস স্থায়ীভাবে মুছবেন? ছবির ফাইল GitHub-এ থেকে যাবে।')) return;
    try {await send('teacher-delete',{id:teacher.id,revision:teacher.revision}); teacher=null; $('teacher-editor').hidden=true; show('নতুন শিক্ষক ও ইতিহাস মুছে ফেলা হয়েছে।');} catch(err) {error(err);}
  });
  let routine = null;
  function showRoutineGroup() {
    const selected = $('routine-group').value;
    const fields = $('routine-fields'); fields.replaceChildren();
    routine.cells.forEach((cell, i) => {
      const group = cell.key.split('-').slice(0, 3).join('-');
      if (group !== selected) return;
      const label = document.createElement('label'); label.htmlFor = 'routine-cell-' + i; label.textContent = 'পিরিয়ড ' + cell.period;
      const input = document.createElement('input'); input.id = label.htmlFor; input.maxLength = 120; input.value = routine.values[i]; input.disabled = !!routine.needsMigration;
      input.addEventListener('input', () => { routine.values[i] = input.value; });
      fields.append(label, input);
    });
  }
  async function loadRoutine(selected) {
    routine = await api('routine');
    const groups = new Set(), list = $('routine-group'); list.replaceChildren();
    routine.cells.forEach(cell => {
      const key = cell.key.split('-').slice(0, 3).join('-');
      if (groups.has(key)) return;
      groups.add(key); list.add(new Option(cell.day + ' · ' + cell.grade + ' · ' + cell.department, key));
    });
    if (groups.has(selected)) list.value = selected;
    $('routine-save').disabled = !!routine.needsMigration;
    $('routine-publish').disabled = routine.revision === null || !!routine.needsMigration;
    $('routine-unpublish').disabled = !routine.publishedAt;
    $('routine-editor').hidden = false; showRoutineGroup();
    const times=$('routine-times'); times.replaceChildren();
    routine.times.forEach((value,i) => {
      const label=document.createElement('label'); label.htmlFor='routine-time-'+i; label.textContent='পিরিয়ড '+(i+1)+' সময়';
      const input=document.createElement('input'); input.id=label.htmlFor; input.maxLength=40; input.required=true; input.value=value; input.disabled=!!routine.needsMigration;
      input.addEventListener('input',()=>{routine.times[i]=input.value;}); times.append(label,input);
    });
    if (routine.needsMigration) show('মূল রুটিন বদলেছে। পুরোনো খসড়া সংরক্ষিত আছে; নতুন সংস্করণে স্থানান্তর না হওয়া পর্যন্ত সম্পাদনা বন্ধ। চাইলে প্রকাশ বন্ধ করতে পারেন।');
  }
  $('routine-load').addEventListener('click', async () => { try { await loadRoutine(); if (!routine.needsMigration) show('রুটিন খোলা হয়েছে।'); } catch (err) { error(err); } });
  $('routine-group').addEventListener('change', showRoutineGroup);
  $('routine-save').addEventListener('click', async () => {
    try { const group = $('routine-group').value; await send('routine-save', {revision:routine.revision, value:{baseline:routine.baseline, values:routine.values, times:routine.times}}); await loadRoutine(group); show('রুটিনের খসড়া সংরক্ষিত।'); } catch (err) { error(err); }
  });
  $('routine-publish').addEventListener('click', async () => {
    if (!confirm('সংরক্ষিত রুটিন প্রকাশ করবেন? সংরক্ষণ না করা পরিবর্তন প্রকাশ হবে না।')) return;
    try { const group = $('routine-group').value; await send('routine-publish', {revision:routine.revision}); await loadRoutine(group); show('রুটিন প্রকাশিত হয়েছে।'); } catch (err) { error(err); }
  });
  $('routine-unpublish').addEventListener('click', async () => {
    if (!confirm('সম্পাদিত রুটিনের প্রকাশ বন্ধ করবেন? পুরোনো উৎসের রুটিন দেখানো হবে।')) return;
    try { const group = $('routine-group').value; await send('routine-unpublish', {revision:routine.revision}); await loadRoutine(group); show('সম্পাদিত রুটিনের প্রকাশ বন্ধ হয়েছে।'); } catch (err) { error(err); }
  });
  $('export-backup').addEventListener('click', async () => {
    try {
      const backup = await api('backup');
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], {type:'application/json'}));
      const link = document.createElement('a'); link.href = url; link.download = 'night-content-backup.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      show('Night-এর তথ্য ও পৃষ্ঠার সম্পাদনার ব্যাকআপ ডাউনলোড হয়েছে; ছবিগুলো এতে নেই।');
    } catch (err) { error(err); }
  });
  $('import-backup').addEventListener('click', async () => {
    const file = $('backup-file').files[0];
    // Older exports used indentation. Allow a bounded larger file, but send
    // only compact JSON and preserve the Worker's 1 MiB request limit.
    if (!file || file.size > 4 * 1024 * 1024) { show('সর্বোচ্চ ৪ MB আকারের Night ব্যাকআপ নির্বাচন করুন।'); return; }
    if (!confirm('শুধু সম্পূর্ণ খালি সম্পাদক ডেটাবেসে ও একই মূল তথ্য থাকলে ব্যাকআপ ফিরিয়ে আনা যাবে। চালিয়ে যাবেন?')) return;
    try {
      const backup = JSON.parse(await file.text());
      if (new Blob([JSON.stringify(backup)]).size > 1024 * 1024) { show('ব্যাকআপের তথ্যের আকার ১ MB সীমা অতিক্রম করেছে; রিস্টোর করা হয়নি।'); return; }
      await send('restore-backup', backup); await refresh();
      show('ব্যাকআপ ফিরিয়ে আনা হয়েছে। ছবির লিংক কার্যকর আছে কি না যাচাই করুন।');
    } catch (err) { show('ব্যাকআপ ফিরিয়ে আনা যায়নি। ফাইল যাচাই করুন এবং ডেটাবেস সম্পূর্ণ খালি কি না দেখুন।'); }
  });
  async function uploadImageFile(file) {
    if (!file || file.size > 10 * 1024 * 1024 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('invalid_image');
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 20000000) throw new Error('invalid_image');
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d'); if (!context) throw new Error('invalid_image');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .82));
      if (!image || image.size > 512 * 1024) throw new Error('invalid_image');
      const result = await api('upload', {method:'POST', headers:{'Content-Type':'application/octet-stream'}, body:image});
      return result.url;
    } finally { if (bitmap) bitmap.close(); }
  }
  const checkButton = $('image-check');
  if (checkButton) checkButton.addEventListener('click', async () => {
    const status = $('image-check-status'); checkButton.disabled=true; status.textContent='সংযোগ পরীক্ষা হচ্ছে…';
    try {
      const result = await send('image-check', {});
      const labels = {configuration:'সেটিং অসম্পূর্ণ', 'private-key':'private key পরীক্ষা করা প্রয়োজন', installation:'GitHub App বা installation-এ অনুমতির সমস্যা', branch:'রিপোজিটরি বা branch পাওয়া যায়নি', 'installation-network':'GitHub App-এর সঙ্গে যোগাযোগ করা যায়নি', 'installation-response':'GitHub App-এর উত্তর পড়া যায়নি', 'branch-network':'branch-এর সঙ্গে যোগাযোগ করা যায়নি', ready:'সংযোগ ঠিক আছে; ছবি লেখা এখনও পরীক্ষা হয়নি'};
      status.textContent = (labels[result.stage] || 'পরীক্ষা সম্পন্ন হয়নি') + (Number.isInteger(result.status) ? ' (HTTP ' + result.status + ')' : '') + ' [' + result.stage + (result.error ? ', ' + result.error : '') + ']';
    } catch (_) { status.textContent='পরীক্ষা করা যায়নি। আবার লগইন করে চেষ্টা করুন।'; }
    finally { checkButton.disabled=false; }
  });
  $('upload-button').addEventListener('click', async () => {
    const selected=current, button=$('upload-button'), status=$('upload-status');
    button.disabled=true; status.textContent='ছবি আপলোড হচ্ছে… অপেক্ষা করুন।';
    try {
      const url=await uploadImageFile($('upload').files[0]);
      if (selected!==current) { status.textContent='ছবি আপলোড হয়েছে, কিন্তু বাছাই বদলে যাওয়ায় সেটি যুক্ত করা হয়নি।'; show(status.textContent); return; }
      $('image').value=url; status.textContent='ছবি সংরক্ষিত। খসড়া সংরক্ষণ করে প্রকাশ করুন।'; show(status.textContent);
    } catch(err) {status.textContent=error(err);}
    finally {button.disabled=false;}
  });
  $('teacher-upload-button').addEventListener('click', async () => {
    const selected=teacher, button=$('teacher-upload-button'), status=$('teacher-upload-status');
    button.disabled=true; status.textContent='ছবি আপলোড হচ্ছে… অপেক্ষা করুন।';
    try {
      const url=await uploadImageFile($('teacher-upload').files[0]);
      if (!teacher || selected!==teacher) { status.textContent='ছবি আপলোড হয়েছে, কিন্তু শিক্ষক বদলে যাওয়ায় সেটি যুক্ত করা হয়নি।'; show(status.textContent); return; }
      $('teacher-photo').value=url; status.textContent='ছবি সংরক্ষিত। খসড়া সংরক্ষণ করে প্রকাশ করুন।'; show(status.textContent);
    } catch(err) {status.textContent=error(err);}
    finally {button.disabled=!!(teacher && teacher.needsMigration);}
  });
  api('session').then(openEditor).catch(err => { if (err.message !== 'unauthorized') error(err); });
}());
