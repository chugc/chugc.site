(function () {
  'use strict';
  const $=id=>document.getElementById(id), status=text=>{$('page-status').textContent=text;};
  let page=null, dirty=false;
  async function api(path,options){
    const res=await fetch('/api/night/'+path,{credentials:'same-origin',cache:'no-store',...options});
    const data=await res.json(); if(!res.ok)throw new Error(data.error||'operation_failed'); return data;
  }
  const send=(path,data)=>api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  function error(e){status(({conflict:'অন্য পরিবর্তন হয়েছে; আবার পৃষ্ঠা খুলুন।',page_source_changed:'মূল পৃষ্ঠা বদলেছে; পুরোনো খসড়া নিরাপদে রাখা আছে। পরিবর্তনের প্রকাশ বন্ধ করা যায়।',invalid_document:'তথ্য বা লিংক সঠিক নয়। লিংক https://, /, tel: বা mailto: দিয়ে দিন।',unauthorized:'সেশন শেষ হয়েছে; আবার লগইন করুন।',invalid_image:'সঠিক JPG, PNG বা WebP ছবি দিন।'})[e.message]||'কাজটি হয়নি। আবার চেষ্টা করুন।');}
  function valueFor(slot){return page.value.changes.find(x=>x.id===slot.id)?.value ?? slot.original;}
  function selected(){return page?.slots.find(x=>String(x.id)===$('page-slot').value);}
  function showSlot(){
    const slot=selected(); $('page-value').disabled=!slot||page.needsMigration; $('page-image-controls').hidden=!slot||slot.type!=='image';
    $('page-original').textContent=slot ? 'মূল: '+slot.original : 'কোনো অংশ পাওয়া যায়নি।';
    $('page-value').value=slot?valueFor(slot):''; $('page-value').readOnly=!!slot&&slot.type==='image';
    $('page-image-upload').disabled=!!page?.needsMigration;
  }
  function fillSlots(){
    const list=$('page-slot'), old=list.value, q=$('page-search').value.trim().toLocaleLowerCase(); list.replaceChildren();
    for(const slot of page.slots){
      const current=valueFor(slot); if(q&&!((slot.original+' '+current).toLocaleLowerCase().includes(q)))continue;
      const label=({text:'লেখা',link:'লিংক',image:'ছবি'})[slot.type];
      list.add(new Option(label+' · '+slot.original.replace(/\s+/g,' ').slice(0,100)+(current!==slot.original?' · পরিবর্তিত':''),String(slot.id)));
    }
    if([...list.options].some(x=>x.value===old))list.value=old; showSlot();
  }
  async function open(path){
    $('page-editor').inert=true; $('page-load').disabled=true;
    try {
      page=await api('pages?path='+encodeURIComponent(path)); dirty=false; $('page-search').value='';
      $('page-rebase').hidden=!page.needsMigration||!page.canRebase;
      $('page-save').disabled=page.needsMigration; $('page-publish').disabled=page.revision===null||page.needsMigration; $('page-unpublish').disabled=!page.publishedAt;
      fillSlots(); fillBlocks(); status(page.needsMigration?'মূল পৃষ্ঠা বদলেছে; খসড়া রাখা আছে। মিলিয়ে নেওয়া সম্ভব হলে বোতাম চাপুন, এরপর তথ্য যাচাই করে প্রকাশ করুন।':'পৃষ্ঠা খোলা হয়েছে।');
    } finally { $('page-editor').inert=false; $('page-load').disabled=false; }
  }
  $('page-load').addEventListener('click',async()=>{if(dirty&&!confirm('অসংরক্ষিত পরিবর্তন বাদ দিয়ে তালিকা আবার খুলবেন?'))return;try{
    const {pages}=await api('pages'), list=$('page-list'); list.replaceChildren();
    pages.forEach(p=>list.add(new Option(p.title+' · '+p.path,p.path))); if(!pages.length){status('কোনো পৃষ্ঠা নেই।');return;}
    $('page-editor').hidden=false; await open(list.value);
  }catch(e){error(e);}});
  $('page-list').addEventListener('change',async()=>{const chosen=$('page-list').value, previous=page?.path;
    if(dirty&&!confirm('অসংরক্ষিত পরিবর্তন বাদ দিয়ে অন্য পৃষ্ঠা খুলবেন?')){$('page-list').value=previous;return;}
    try{await open(chosen);}catch(e){$('page-list').value=previous||'';error(e);}});
  $('page-search').addEventListener('input',fillSlots); $('page-slot').addEventListener('change',showSlot);
  function setValue(value){const slot=selected();if(!slot)return;
    page.value.changes=page.value.changes.filter(x=>x.id!==slot.id);if(value!==slot.original)page.value.changes.push({id:slot.id,value});dirty=true;
  }
  $('page-value').addEventListener('input',e=>setValue(e.target.value));
  $('page-rebase').addEventListener('click',async()=>{
    if(!confirm('মূল পৃষ্ঠা বদলেছে। পুরোনো তথ্যের একই অংশ খুঁজে নতুন খসড়ায় মিলিয়ে নেবেন? আগে ব্যাকআপ রাখুন; প্রকাশের আগে প্রতিটি পরিবর্তন যাচাই করুন।'))return;
    try{const path=page.path;await send('page-rebase',{path,revision:page.revision});await open(path);status('নতুন মূলের সঙ্গে খসড়া মিলেছে; সব তথ্য যাচাই করে প্রকাশ করুন।');}catch(e){error(e);}
  });
  $('page-save').addEventListener('click',async()=>{try{const path=page.path;await send('page-save',{path,revision:page.revision,value:page.value});await open(path);status('পৃষ্ঠার খসড়া সংরক্ষিত।');}catch(e){error(e);}});
  $('page-publish').addEventListener('click',async()=>{if(!confirm('সংরক্ষিত পৃষ্ঠার পরিবর্তন প্রকাশ করবেন? অসংরক্ষিত পরিবর্তন প্রকাশ হবে না।'))return;
    try{const path=page.path;await send('page-publish',{path,revision:page.revision});await open(path);status('পৃষ্ঠার পরিবর্তন প্রকাশিত।');}catch(e){error(e);}});
  $('page-unpublish').addEventListener('click',async()=>{if(!confirm('পৃষ্ঠার পরিবর্তনের প্রকাশ বন্ধ করবেন?'))return;
    try{const path=page.path;await send('page-unpublish',{path,revision:page.revision});await open(path);status('পৃষ্ঠার পরিবর্তনের প্রকাশ বন্ধ হয়েছে।');}catch(e){error(e);}});
  let blockIndex=-1;
  function fillBlocks(index=0){
    const list=$('page-block-list');list.replaceChildren();
    page.value.blocks.forEach((block,i)=>list.add(new Option(block.title||'নতুন তথ্য',String(i))));
    blockIndex=page.value.blocks.length?Math.min(index,page.value.blocks.length-1):-1;
    if(blockIndex>=0)list.value=String(blockIndex);showBlock();
    $('page-block-new').disabled=page.needsMigration||page.value.blocks.length>=10;
    $('page-block-remove').disabled=page.needsMigration||blockIndex<0;
  }
  function showBlock(){
    const block=page.value.blocks[blockIndex];$('page-block-editor').hidden=!block;
    for(const key of ['title','body','link','image']){$('page-block-'+key).value=block?.[key]||'';$('page-block-'+key).disabled=!!page.needsMigration;}
    $('page-block-upload').disabled=!!page.needsMigration;$('page-block-clear').disabled=!!page.needsMigration;
  }
  $('page-block-list').addEventListener('change',()=>{blockIndex=Number($('page-block-list').value);showBlock();});
  $('page-block-new').addEventListener('click',()=>{page.value.blocks.push({title:'',body:'',link:'',image:''});dirty=true;fillBlocks(page.value.blocks.length-1);});
  $('page-block-remove').addEventListener('click',()=>{if(blockIndex<0)return;page.value.blocks.splice(blockIndex,1);dirty=true;fillBlocks(blockIndex);});
  for(const key of ['title','body','link'])$('page-block-'+key).addEventListener('input',e=>{const block=page.value.blocks[blockIndex];if(!block)return;block[key]=e.target.value;dirty=true;if(key==='title')$('page-block-list').selectedOptions[0].textContent=block.title||'নতুন তথ্য';});
  $('page-block-clear').addEventListener('click',()=>{const block=page.value.blocks[blockIndex];if(block){block.image='';$('page-block-image').value='';dirty=true;}});
  async function upload(file){
    if(!file||file.size>10*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('invalid_image');
    const bitmap=await createImageBitmap(file);let image;
    try{if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>20000000)throw new Error('invalid_image');
      const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)), canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext('2d');if(!ctx)throw new Error('invalid_image');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      image=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.82));
    }finally{bitmap.close();}
    if(!image||image.size>512*1024)throw new Error('invalid_image');
    return (await api('upload',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:image})).url;
  }
  $('page-image-upload').addEventListener('click',async()=>{
    const selectedPage=page, slot=selected(), button=$('page-image-upload');button.disabled=true;
    try{
      const url=await upload($('page-image').files[0]);
      if(page!==selectedPage||selected()?.id!==slot?.id){status('ছবি আপলোড হয়েছে, কিন্তু নির্বাচন বদলে যাওয়ায় যুক্ত হয়নি।');return;}
      setValue(url);$('page-value').value=url;status('ছবি আপলোড হয়েছে; খসড়া সংরক্ষণ করে প্রকাশ করুন।');
    }catch(e){error(e);}finally{button.disabled=!!page?.needsMigration;}
  });
  $('page-block-upload').addEventListener('click',async()=>{
    const selectedPage=page, block=page.value.blocks[blockIndex], button=$('page-block-upload');button.disabled=true;
    try{
      const url=await upload($('page-block-file').files[0]);
      if(page!==selectedPage||page.value.blocks[blockIndex]!==block){status('ছবি আপলোড হয়েছে, কিন্তু নির্বাচন বদলে যাওয়ায় যুক্ত হয়নি।');return;}
      block.image=url;$('page-block-image').value=url;dirty=true;status('ছবি আপলোড হয়েছে; খসড়া সংরক্ষণ করে প্রকাশ করুন।');
    }catch(e){error(e);}finally{button.disabled=!!page?.needsMigration;}
  });
}());
