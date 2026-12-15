'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
let chromium;try{({chromium}=require('playwright-core'));}catch(_){}
const executablePath=process.env.CHROMIUM_PATH;
test('board notice scan, PDF and Bangladesh-time countdown work on mobile and desktop', {skip:!(chromium&&executablePath),timeout:60000}, async()=>{
  const root=path.resolve(__dirname,'../public');
  const server=http.createServer((req,res)=>{
    const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),relative=name.endsWith('/')?name+'index.html':name;
    const full=path.resolve(root,'.'+relative);if(!full.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
    fs.readFile(full,(error,bytes)=>{if(error){res.writeHead(404);return res.end();}const ext=path.extname(full);res.setHeader('content-type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp'}[ext]||'application/octet-stream'));res.end(bytes);});
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    for(const width of [375,1200]){
      const page=await browser.newPage({viewport:{width,height:850}});await page.clock.setFixedTime(new Date('2026-12-15T12:57:47Z'));
      for(const route of ['/','/notices/']){
        await page.goto(`http://127.0.0.1:${server.address().port}${route}`);
        const notice=page.locator('#sylhet-hsc-2027');await notice.waitFor({state:'visible'});
        assert.match(await notice.textContent(),/বাকি ৪৪ দিন/);
        assert.match(await notice.textContent(),/২৮ জানুয়ারি ২০২৭/);
        assert.match(await notice.textContent(),/১ ফেব্রুয়ারি ২০২৭/);
        assert.match(await notice.locator('.board-notice__source').getAttribute('href'),/^https:\/\/sylhetboard\.gov\.bd\/public\/attachment\//);
        const image=notice.locator('img');await image.scrollIntoViewIfNeeded();
        await page.waitForFunction(el=>el.complete&&el.naturalWidth>0,await image.elementHandle());
        const box=await notice.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width+1,'notice fits viewport');
      }
      if(width===375)await page.locator('#sylhet-hsc-2027').screenshot({path:'.wrangler/source-check/board-mobile-preview.png'});
      await page.close();
    }
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
});
