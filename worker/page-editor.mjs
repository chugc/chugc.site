// Experimental, source-versioned edits to conservative static-page slots.
// Admin input never becomes markup. Special editors and source warnings remain separate.
import {editorialLink} from './editorial-links.mjs';
const enc=new TextEncoder();
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const imagePattern=/^https:\/\/raw\.githubusercontent\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+\/[a-f0-9]{40}\/public\/assets\/uploads\/[0-9a-f-]+\.(?:png|jpg|webp)$/;
const pathPattern=/^\/(?:[a-z0-9-]+\/)*$/;
const warning=/সতর্ক|যাচাই|অনিশ্চিত|অনানুষ্ঠানিক|নয়|নয়|পুরোনো|সংরক্ষিত|আর্কাইভ|সিলেবাস|হতে পারে|নিশ্চিত নয়|নিশ্চিত নয়|অনুমান|সম্ভাব্য|আনুষ্ঠানিক নয়|আনুষ্ঠানিক নয়|অনুমোদন|দাবি নয়|দাবি নয়|সূত্র|উৎস|অ্যাট্রিবিউশন|অনুমতি|syllabus|unverified|disclaimer|warning|attribution/i;
const blockedTags=new Set(['script','style','svg','form','button','select','option','textarea','picture','noscript','code','pre']);
const textTags=new Set(['p','h1','h2','h3','h4','h5','h6','li','td','th','dt','dd','figcaption','span','strong','b','a']);
const warningContainers=new Set(['p','li','td','th','figcaption','figure']);
const voidTags=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
function pageLink(value) {
  if (typeof value !== 'string') return null;
  if (/^tel:\+?[0-9]{3,20}$/.test(value) || /^mailto:[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,63}$/.test(value)) return value;
  return editorialLink(value);
}
function decode(s) {
  // Reject unknown entities instead of changing their meaning during a round trip.
  let invalid=false;
  const result=s.replace(/&([^;\s]{1,16});/g,(_,entity)=>{
    const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",'#39':"'",nbsp:'\u00a0'};
    if (Object.hasOwn(named,entity)) return named[entity];
    let n;if (/^#\d+$/.test(entity)) n=Number(entity.slice(1)); else if (/^#x[0-9a-f]+$/i.test(entity)) n=parseInt(entity.slice(2),16);
    if (Number.isInteger(n) && n>0 && n<=0x10ffff && !(n>=0xd800&&n<=0xdfff)) return String.fromCodePoint(n);
    invalid=true; return '';
  });
  return invalid ? null : result;
}
export const pageId=path=>'page/'+(path==='/'?'root':'path'+path.slice(0,-1));
function validPath(path) {return typeof path==='string' && path.length<=130 && pathPattern.test(path);}
export async function pageList(env,url) {
  const response=await env.ASSETS.fetch(new Request(new URL('/assets/data/night-pages.json',url)));
  if (!response.ok) throw new Error('page_unavailable');
  const list=await response.json();
  if (!Array.isArray(list) || list.length>100 || list.some(p=>!validPath(p.path)||typeof p.title!=='string'||p.title.length>200)) throw new Error('page_unavailable');
  return list;
}
function mainRange(html) {
  const start=html.indexOf('<main id="main">'), end=html.indexOf('</main>',start);
  if(start<0||end<0||html.indexOf('<main id="main">',start+1)!==-1) throw new Error('page_unavailable');
  return {start,end:end+7, main:html.slice(start,end+7)};
}
function extract(main) {
  const tokens=main.matchAll(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>|[^<]+/g);
  const root={tag:'root',start:0,end:main.length,children:[],parent:null,blocked:false};
  const stack=[root], candidates=[]; let protectedRegion=0;
  for (const match of tokens) {
    const t=match[0], pos=match.index, parent=stack[stack.length-1];
    if(t.startsWith('<!--')) {
      if (/^<!-- (?:teacher|static-notice):[^>]+:start -->$/.test(t)) protectedRegion++;
      if (/^<!-- (?:teacher|static-notice):[^>]+:end -->$/.test(t)) protectedRegion=Math.max(0,protectedRegion-1);
      continue;
    }
    if(t.startsWith('<!')) continue;
    if(t.startsWith('</')) {
      const name=(t.match(/^<\/([\w-]+)/)||[])[1]?.toLowerCase();
      let n=stack.length-1;while(n>0 && stack[n].tag!==name)n--;
      if(n>0){for(let i=stack.length-1;i>=n;i--)stack[i].end=pos+t.length;stack.length=n;}
      continue;
    }
    if(t.startsWith('<')) {
      const name=(t.match(/^<([\w-]+)/)||[])[1]?.toLowerCase(); if(!name)continue;
      const node={tag:name,start:pos,end:pos+t.length,parent,blocked:parent.blocked||protectedRegion>0||blockedTags.has(name)||/\sdata-[a-z0-9-]+(?:=|\s|>)/i.test(t)||/\b(?:class|role)="[^"]*(?:warn|alert|disclaimer|source|attribution|callout|status-notice|domain-status)[^"]*"/i.test(t)};
      parent.children.push(node);
      if(!node.blocked && (name==='a'||name==='img')) {
        const attr=name==='a'?'href':'src';
        const found=t.match(new RegExp('\\s'+attr+'="([^"<>]*)"'));
        if(found && !(name==='img' && (parent.tag==='a' || /(?:পুস্তিকা|নোটিশ|বিজ্ঞপ্তি|দলিল|source|notice)/i.test(t)))) {
          const value=decode(found[1]);
          if(value && (name!=='a'||(!value.startsWith('#')&& pageLink(value)))) {
            const offset=pos+found.index+found[0].indexOf('"')+1;
            const srcset=name==='img' ? t.match(/\ssrcset="([^"<>]*)"/) : null;
            const extra=srcset ? {start:pos+srcset.index+srcset[0].indexOf('"')+1,end:pos+srcset.index+srcset[0].indexOf('"')+1+srcset[1].length} : null;
            candidates.push({node,type:name==='a'?'link':'image',value,start:offset,end:offset+found[1].length,extra});
          }
        }
      }
      if(!voidTags.has(name) && !/\/>$/.test(t)){node.children=[];stack.push(node);}
      continue;
    }
    parent.directText=(parent.directText||'')+t;
    if(!parent.blocked && textTags.has(parent.tag) && t.trim() && t.length<=4000) {
      const leading=(t.match(/^\s*/)||[''])[0].length, trailing=(t.match(/\s*$/)||[''])[0].length;
      const raw=t.slice(leading,t.length-trailing), value=decode(raw);
      if(value && !warning.test(value)) candidates.push({node:parent,type:'text',value,start:pos+leading,end:pos+t.length-trailing});
    }
  }
  // A warning containing nested markup remains protected as a whole, including its links.
  return candidates.filter(c=>{
    for(let node=c.node;node && node!==root;node=node.parent){
      if(node.blocked)return false;
      if(warningContainers.has(node.tag) || (node.tag==='div' && warning.test(node.directText||''))) {
        if(node.hasWarning===undefined){
          const content=main.slice(node.start,node.end).replace(/<[^>]*>/g,' ');
          node.hasWarning=warning.test(content);
        }
        if(node.hasWarning)return false;
      }
    }
    return true;
  }).slice(0,1500).map((c,i)=>({id:i,type:c.type,original:c.value,start:c.start,end:c.end,extra:c.extra}));
}
export async function compilePage(html,path) {
  if(!validPath(path)||typeof html!=='string'||html.length>500000)throw new Error('page_unavailable');
  const {main}=mainRange(html), slots=extract(main);
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(main)))].map(x=>x.toString(16).padStart(2,'0')).join('');
  return {path,hash,main,slots};
}
export async function pageBaseline(env,url,path) {
  if (!validPath(path) || !(await pageList(env,url)).some(p=>p.path===path)) throw new Error('invalid_document');
  const response=await env.ASSETS.fetch(new Request(new URL(path,url)));
  if(!response.ok || !(response.headers.get('content-type')||'').includes('text/html'))throw new Error('page_unavailable');
  return compilePage(await response.text(),path);
}
// Generated alongside the static HTML, so a full restore needs one asset fetch
// rather than two per page. These snapshots contain only public source text.
export async function pageRestoreBaselines(env,url) {
  const response=await env.ASSETS.fetch(new Request(new URL('/assets/data/night-page-restore.json',url)));
  if(!response.ok)throw new Error('invalid_backup');
  const raw=await response.text(); if(raw.length>2000000)throw new Error('invalid_backup');
  let values;try{values=JSON.parse(raw);}catch{throw new Error('invalid_backup');}
  if(!Array.isArray(values)||values.length>100)throw new Error('invalid_backup');
  const result=new Map();
  for(const value of values){
    if(!validPath(value?.path)||result.has(pageId(value.path))||!/^[a-f0-9]{64}$/.test(value.hash||'')||!Array.isArray(value.slots)||value.slots.length>1500)throw new Error('invalid_backup');
    for(let i=0;i<value.slots.length;i++){
      const s=value.slots[i];if(s?.id!==i||!['text','link','image'].includes(s.type)||typeof s.original!=='string'||s.original.length>4000)throw new Error('invalid_backup');
    }
    result.set(pageId(value.path),value);
  }
  return result;
}
export function validatePage(value,base) {
  if(!value || value.baseline!==base.hash || !Array.isArray(value.changes) || value.changes.length>200) throw new Error('invalid_document');
  const seen=new Set(), changes=[];
  for(const change of value.changes){
    if(!change || !Number.isSafeInteger(change.id) || seen.has(change.id))throw new Error('invalid_document');
    const slot=base.slots[change.id], v=change.value;
    if(!slot || typeof v!=='string' || !v.trim() || v.length>(slot.type==='text'?4000:1000) || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(v))throw new Error('invalid_document');
    if(slot.type==='link' && !pageLink(v))throw new Error('invalid_document');
    if(slot.type==='image' && !imagePattern.test(v))throw new Error('invalid_document');
    seen.add(change.id); if(v!==slot.original)changes.push({id:change.id,value:v,type:slot.type,original:slot.original});
  }
  const blocks=value.blocks===undefined ? [] : value.blocks;
  if(!Array.isArray(blocks)||blocks.length>10)throw new Error('invalid_document');
  const cleanBlocks=blocks.map(block=>{
    if(!block||typeof block.title!=='string'||!block.title.trim()||block.title.length>160||typeof block.body!=='string'||!block.body.trim()||block.body.length>4000||/[\u0000-\u0008\u000b-\u001f\u007f]/.test(block.title+block.body))throw new Error('invalid_document');
    if(typeof block.link!=='string'||(block.link&&!pageLink(block.link))||typeof block.image!=='string'||(block.image&&!imagePattern.test(block.image)))throw new Error('invalid_document');
    return {title:block.title.trim(),body:block.body.trim(),link:block.link,image:block.image};
  });
  return {baseline:base.hash,changes,blocks:cleanBlocks};
}
// Historical page snapshots can predate the current source. They are never
// rendered or promoted directly, but still receive strict structural validation.
export function validatePageHistory(value) {
  if(!value || !/^[a-f0-9]{64}$/.test(value.baseline||'') || !Array.isArray(value.changes) || value.changes.length>200)throw new Error('invalid_document');
  const slots=[];
  for(const change of value.changes){
    if(!Number.isSafeInteger(change?.id)||change.id<0||change.id>=1500||slots[change.id]||!['text','link','image'].includes(change.type)||typeof change.original!=='string'||!change.original.trim()||change.original.length>4000||/[\u0000-\u0008\u000b-\u001f\u007f]/.test(change.original))throw new Error('invalid_document');
    slots[change.id]={id:change.id,type:change.type,original:change.original};
  }
  return validatePage(value,{hash:value.baseline,slots});
}
// A changed source can only be rebased when every original fragment has one
// unambiguous match. The user must explicitly review and publish the new draft.
export function rebasePage(old,base) {
  if(!old || !Array.isArray(old.changes) || old.changes.length>200)throw new Error('invalid_document');
  const changes=[];
  for(const change of old.changes){
    if(typeof change?.original!=='string'||!['text','link','image'].includes(change.type))throw new Error('invalid_document');
    const matches=base.slots.filter(s=>s.type===change.type&&s.original===change.original);
    if(matches.length!==1)throw new Error('invalid_document');
    changes.push({id:matches[0].id,value:change.value});
  }
  return validatePage({baseline:base.hash,changes,blocks:old.blocks},base);
}
export async function currentPage(db,base) {
  const row=await db.prepare('SELECT draft_json, revision, published_at FROM content_documents WHERE id = ? AND kind = ?').bind(pageId(base.path),'page').first();
  const initial={baseline:base.hash,changes:[],blocks:[]};
  if(!row)return {path:base.path,value:initial,revision:null,publishedAt:null,needsMigration:false};
  try{return {path:base.path,value:validatePage(JSON.parse(row.draft_json),base),revision:row.revision,publishedAt:row.published_at,needsMigration:false};}
  catch{
    let canRebase=false;try{rebasePage(JSON.parse(row.draft_json),base);canRebase=true;}catch{}
    return {path:base.path,value:initial,revision:row.revision,publishedAt:row.published_at,needsMigration:true,canRebase};
  }
}
export async function addPageEdits(response,env,request) {
  const url=new URL(request.url), path=url.pathname.endsWith('/index.html')?url.pathname.slice(0,-10):url.pathname;
  if(!env.CONTENT_DB||request.method!=='GET'||!validPath(path)||response.status!==200||!(response.headers.get('content-type')||'').includes('text/html'))return response;
  const html=await response.text(),headers=new Headers(response.headers);
  for(const name of ['ETag','Last-Modified','Content-Length','Content-Encoding','Content-Range'])headers.delete(name);
  headers.set('Cache-Control','no-store');
  let out=html;
  try{
    const row=await env.CONTENT_DB.prepare('SELECT published_json FROM content_documents WHERE id = ? AND kind = ?').bind(pageId(path),'page').first();
    if(row?.published_json){
      const base=await pageBaseline(env,request.url,path), value=validatePage(JSON.parse(row.published_json),base), range=mainRange(html);
      if(range.main!==base.main)throw new Error('page_source_changed');
      let main=range.main;
      const edits=[];
      for(const change of value.changes){const slot=base.slots[change.id];edits.push({start:slot.start,end:slot.end,value:change.value});if(slot.extra)edits.push({...slot.extra,value:change.value});}
      for(const edit of edits.sort((a,b)=>b.start-a.start))main=main.slice(0,edit.start)+escape(edit.value)+main.slice(edit.end);
      if(value.blocks.length){
        const cards=value.blocks.map(b=>`<article class="card"><h3>${escape(b.title)}</h3><p style="white-space:pre-wrap">${escape(b.body)}</p>${b.image?`<img src="${escape(b.image)}" alt="" loading="lazy" style="max-width:100%;height:auto">`:''}${b.link?`<p><a href="${escape(b.link)}" rel="noopener noreferrer">বিস্তারিত দেখুন</a></p>`:''}</article>`).join('');
        main=main.replace('</main>',`<section class="section"><div class="wrap stack" aria-label="সাইট টিমের সংযোজন"><p class="small muted">সাইট টিমের প্রকাশিত অতিরিক্ত তথ্য; কলেজের আনুষ্ঠানিক বিজ্ঞপ্তির বিকল্প নয়।</p>${cards}</div></section></main>`);
      }
      out=html.slice(0,range.start)+main+html.slice(range.end);
    }
  }catch{
    out=html.replace('<main id="main">','<main id="main"><p role="status" class="small muted">সম্পাদিত কিছু তথ্য এখন দেখানো যাচ্ছে না; মূল উৎসের পুরোনো তথ্য দেখা যেতে পারে। তথ্য যাচাই করুন।</p>');
  }
  return new Response(out,{status:response.status,statusText:response.statusText,headers});
}
