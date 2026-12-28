const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.ARENA_NEW_ROOT||'.');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{let u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});try{
for (const [w,h] of [[360,800],[384,854],[432,960]]) {
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:'block',deviceScaleFactor:1});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.readyState==='complete'&&window.ArenaHub&&window.ArenaOyunGiris&&document.querySelector('.az-izgara'),{},{timeout:30000});
 await p.evaluate(()=>{ArenaOyunGiris.ac('islem');document.querySelector('#ogEkran [data-og=oyna]').click()});
 await p.locator('#isEkran:not(.hidden) #isSay button').first().waitFor();await p.waitForTimeout(400);
 const nums=p.locator('#isSay button'),ops=p.locator('#isIsl button');
 assert.equal(await nums.count(),6);assert.equal(await ops.count(),4);
 const rect=await p.evaluate(()=>Object.fromEntries(['#isEkran','#isSay','#isIsl','#isGeri','#isYeni'].map(s=>{let r=document.querySelector(s).getBoundingClientRect();return [s,[r.x,r.y,r.width,r.height]]})));
 for(const el of [...await nums.all(),...await ops.all(),p.locator('#isGeri'),p.locator('#isYeni')]) {
 const r=await el.boundingBox();assert(r.width>=44&&r.height>=44&&r.x>=0&&r.y>=0&&r.x+r.width<=w+1&&r.y+r.height<=h+1,JSON.stringify(r))}
 assert(h*.42<rect['#isSay'][1]&&rect['#isSay'][1]<h*.72,JSON.stringify(rect));
 assert(Math.abs(rect['#isGeri'][1]-rect['#isYeni'][1])<2);
 const original=await nums.allTextContents();
 for(let i=0;i<6;i++){await nums.nth(i).tap();assert(await nums.nth(i).evaluate(e=>e.classList.contains('secili')))}
 for(let i=0;i<4;i++){await ops.nth(i).tap();assert(await ops.nth(i).evaluate(e=>e.classList.contains('secili')))}
 // Select a nonwinning sum so Undo must remain available.
 const target=Number(await p.locator('#isHedef').textContent());let j=original.findIndex((x,i)=>i!==0&&Number(x)+Number(original[0])!==target);
 assert(j>0);await nums.nth(0).focus();await p.keyboard.press('Enter');await ops.nth(0).focus();await p.keyboard.press('Enter');await nums.nth(j).focus();await p.keyboard.press('Enter');
 assert.equal(await nums.count(),5);await p.locator('#isGeri').tap();assert.deepEqual(await nums.allTextContents(),original);
 await p.locator('#isYeni').tap();assert.equal(await nums.count(),6);
 console.log('PASS Hedef Sayı touch/keyboard/undo/new round',w,h,JSON.stringify(rect));await p.close();
}
}finally{await b.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exit(1)});
