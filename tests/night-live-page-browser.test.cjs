'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
let chromium;try{({chromium}=require('playwright-core'));}catch(_){}
const executablePath=process.env.CHROMIUM_PATH;
test('live notices, teachers and routine update every minute without reloading the page', {skip:!(chromium&&executablePath),timeout:60000},async()=>{
  const script=fs.readFileSync(path.join(__dirname,'../public/assets/js/night-live-page-v1.js'));
  const body=(notice,teacher,subject,update,extra='')=>`<main><!-- static-notice:one:start --><a id="notice" href="/">${notice}</a><!-- static-notice:one:end -->
    <!-- teacher:one:card:start --><div class="teacher">${teacher}</div><!-- teacher:one:card:end -->
    <!-- new-teachers:science:card:start -->${extra}<!-- new-teachers:science:card --><!-- new-teachers:science:card:end -->
    <span data-routine-cell="0-0-0-0">${subject}</span><span data-routine-time="0">9</span><span data-teacher-count="science">1</span>
    <div data-night-live-updates>${update}</div></main>`;
  let current=body('new notice','new teacher','physics','new update','<div class="extra">added teacher</div>'),fail=false,count=0;
  const server=http.createServer((req,res)=>{
    if(req.url==='/live.js'){res.writeHead(200,{'content-type':'text/javascript'});return res.end(script);}
    if(req.url.startsWith('/api/site-live-page?')){count++;res.writeHead(fail?503:200,{'content-type':'text/html'});return res.end(current);}
    res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><html><body><input id="keep">'+body('old notice','old teacher','math','old update')+'<script src="/live.js" defer></script></body></html>');
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:375,height:844}});await page.clock.install();await page.goto('http://127.0.0.1:'+server.address().port+'/');
    await page.evaluate(()=>window.marker=7);await page.locator('#keep').fill('kept');await page.locator('#keep').focus();
    await page.clock.fastForward(59000);assert.equal(count,0);
    let response=page.waitForResponse(r=>r.url().includes('/api/site-live-page?'));await page.clock.fastForward(1001);await response;
    await page.getByText('new notice').waitFor();assert.equal(await page.locator('.teacher').textContent(),'new teacher');
    assert.equal(await page.locator('[data-routine-cell]').textContent(),'physics');assert.equal(await page.locator('.extra').count(),1);
    assert.equal(await page.locator('#keep').inputValue(),'kept');assert.equal(await page.evaluate(()=>window.marker),7);
    await page.locator('#notice').focus();current=body('latest','teacher 3','chemistry','next update');
    response=page.waitForResponse(r=>r.url().includes('/api/site-live-page?'));await page.clock.fastForward(60001);await response;
    await page.getByText('teacher 3').waitFor();assert.equal(await page.locator('#notice').textContent(),'new notice');assert.equal(await page.locator('.extra').count(),0);
    await page.locator('#keep').focus();response=page.waitForResponse(r=>r.url().includes('/api/site-live-page?'));await page.clock.fastForward(60001);await response;await page.getByText('latest').waitFor();
    fail=true;current=body('bad','bad','bad','bad');response=page.waitForResponse(r=>r.url().includes('/api/site-live-page?'));await page.clock.fastForward(60001);await response;assert.equal(await page.locator('#notice').textContent(),'latest');
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});const before=count;await page.clock.fastForward(180000);assert.equal(count,before);
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
});
