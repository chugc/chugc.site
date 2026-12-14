'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'), http=require('node:http'), fs=require('node:fs'), path=require('node:path');
let chromium;try{({chromium}=require('playwright-core'));}catch(_){}
const executablePath=process.env.CHROMIUM_PATH;
test('live update region changes without page reload, while preserving focus and offline content', {skip:!(chromium&&executablePath),timeout:60000},async()=>{
  const script=fs.readFileSync(path.join(__dirname,'../public/assets/js/night-live-v1.js'));
  let updates=[],requests=0,fail=false;
  const server=http.createServer((req,res)=>{
    if(req.url==='/live.js'){res.writeHead(200,{'content-type':'text/javascript'});res.end(script);return;}
    if(req.url==='/api/site-live-updates'){requests++;res.writeHead(fail?503:200,{'content-type':'application/json'});res.end(JSON.stringify(fail?{error:'unavailable'}:{updates}));return;}
    res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><html><body><input id="keep" value="original"><main><div data-night-live-updates></div></main><script src="/live.js" defer></script></body></html>');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:375,height:844}});
    await page.clock.install();
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    await page.evaluate(()=>window.__pageMarker='unchanged');
    await page.locator('#keep').fill('visitor input');await page.locator('#keep').focus();
    updates=[{title:'নতুন তথ্য',body:'<script>window.hacked=true</script>',link:'/routine/',image:''}];
    let response=page.waitForResponse(r=>r.url().endsWith('/api/site-live-updates'));
    await page.clock.fastForward(120001);await response;
    await page.getByRole('heading',{name:'নতুন তথ্য'}).waitFor();
    assert.equal(await page.locator('#keep').inputValue(),'visitor input');assert.equal(await page.locator('#keep').evaluate(el=>document.activeElement===el),true);
    assert.equal(await page.evaluate(()=>window.__pageMarker),'unchanged');assert.equal(await page.evaluate(()=>window.hacked),undefined);
    assert.match(await page.locator('[data-night-live-updates]').textContent(),/<script>window.hacked/);
    await page.locator('[data-night-live-updates] a').focus();
    updates=[{title:'আরও নতুন',body:'text',link:'',image:''}];
    response=page.waitForResponse(r=>r.url().endsWith('/api/site-live-updates'));await page.clock.fastForward(120001);await response;
    assert.equal(await page.getByRole('heading',{name:'নতুন তথ্য'}).isVisible(),true,'focused update is not replaced');
    await page.locator('#keep').focus();
    response=page.waitForResponse(r=>r.url().endsWith('/api/site-live-updates'));await page.clock.fastForward(120001);await response;
    await page.getByRole('heading',{name:'আরও নতুন'}).waitFor();
    fail=true;response=page.waitForResponse(r=>r.url().endsWith('/api/site-live-updates'));await page.clock.fastForward(120001);await response;
    assert.equal(await page.getByRole('heading',{name:'আরও নতুন'}).isVisible(),true,'network errors leave the existing update in place');
    const before=requests;
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
    await page.clock.fastForward(300000);assert.equal(requests,before,'hidden pages do not poll');
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
});
