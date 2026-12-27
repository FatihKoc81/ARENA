const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const web=path.resolve(process.env.ARENA_NEW_ROOT||path.join(__dirname,'..'));
const fixture='<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="ana"></div><script src="/mini-oyunlar.js"></script><script src="/arena-oyunlar2.js"></script><script src="/arena-oyunlar4.js"></script><script src="/oyun-giris-art.js"></script><script src="/oyun-giris.js"></script><script>window.ArenaHub={defs:{renkYolu:{name:"Renk Yolu",icon:"🟩",desc:"1000 bölüm"}},launchGame:function(id){return ArenaMiniOyunlar.ac(id)},goHome:function(){ArenaMiniOyunlar.kapat()}};</script></body></html>';
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(u.pathname==='/fixture'){res.setHeader('Content-Type','text/html');return res.end(fixture)}
 const f=path.resolve(web,'.'+u.pathname);if(!f.startsWith(web+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end('missing')}
 res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.webp')?'image/webp':'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(19181,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});
 try{
 const ctx=await browser.newContext({viewport:{width:400,height:850}});
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());return ['127.0.0.1','localhost'].includes(u.hostname)?r.continue():r.abort()});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('http://127.0.0.1:19181/fixture');
 async function start(){
  assert.equal(await p.evaluate(()=>ArenaOyunGiris.ac('renkYolu')),true);
  await p.getByText('Hemen Oyna',{exact:true}).click();
  await p.waitForFunction(()=>document.querySelector('#ryTah .ry-h')&&ArenaOyunlar4.durum().ry.u>0);
 }
 async function state(){return p.evaluate(()=>ArenaOyunlar4.durum().ry);}
 async function draw(y){
  async function c(h){const b=await p.locator('#ryTah .ry-h[data-h="'+h+'"]').boundingBox();assert.ok(b&&b.width>0&&b.height>0);return [b.x+b.width/2,b.y+b.height/2];}
  await p.mouse.move(...await c(y[0]));await p.mouse.down();
  for(const h of y.slice(1))await p.mouse.move(...await c(h));
  await p.mouse.up();
 }
 async function seedNext(n,hints){
  await p.evaluate(({n,hints})=>{localStorage.setItem('arena_ry_sev',JSON.stringify(n));if(hints!==undefined)localStorage.setItem('arena_ry_ip',JSON.stringify(hints));},{n,hints});
  await p.reload();await start();
 }
 await seedNext(1,8);
 let s=await state();assert.equal(s.sev,1);assert.equal(s.b.R,5);assert.equal(s.b.C,4);assert.equal(s.ip,8);
 assert.match(await p.locator('.ry-level').innerText(),/Seviye 1 \/ 1000/);
 const initial=JSON.stringify(s.b.uclar),first=s.b.cozum[0].slice().reverse().slice(0,3);
 assert.equal(await p.locator('#ryTah svg circle').count(),s.b.uclar.length*2);
 assert.equal(await p.locator('#ryTah svg polygon').count(),0);
 assert.equal(await p.locator('#ryFlow').innerText(),'0/3');assert.equal(await p.locator('#ryFill').innerText(),'%0');
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Renk-Yolu-306-Baslangic.png'});
 await draw(first);assert.deepEqual((await state()).yol[0],first);assert.equal((await state()).hamle,1);
 assert.equal(await p.locator('#ryMoves').innerText(),'1');assert.notEqual(await p.locator('#ryFill').innerText(),'%0');
 assert.equal(await p.locator('[data-a=ryUndo]').isEnabled(),true);
 await p.reload();await start();s=await state();
 assert.equal(JSON.stringify(s.b.uclar),initial);assert.deepEqual(s.yol[0],first);assert.equal(s.hamle,1);
 const other=s.b.cozum[1].slice(0,3);await draw(other);assert.deepEqual((await state()).yol[1],other);assert.equal((await state()).hamle,2);
 await p.locator('[data-a=ryUndo]').click();s=await state();assert.deepEqual(s.yol[0],first);assert.deepEqual(s.yol[1],[s.b.uclar[1][0]]);assert.equal(s.hamle,1);
 await p.locator('[data-a=ryAyar]').click();assert.equal(await p.locator('.ry-panel').count(),1);
 await p.locator('[data-a=ryEtiket]').click();assert.equal((await state()).etiket,true);
 await p.locator('[data-a=ryAyarKapat]').first().click();assert.equal(await p.locator('#ryTah svg text').count(),s.b.uclar.length*2);
 await p.locator('[data-a=ryAyar]').click();await p.locator('[data-a=ryEtiket]').click();await p.locator('[data-a=ryAyarKapat]').first().click();
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Renk-Yolu-306-Hamle.png'});
 await p.locator('.ry-restart').click();s=await state();assert.deepEqual(s.yol[0],[s.b.uclar[0][0]]);assert.equal(s.hamle,0);
 for(const y of s.b.cozum)await draw(y.slice().reverse());
 await p.waitForFunction(()=>ArenaOyunlar4.durum().ry.bitti&&!!document.querySelector('[data-a=rySon]'));
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arena_ry_sev'))),2);assert.equal((await state()).hamle,3);
 assert.equal((await state()).rekor,3);assert.equal(await p.locator('#ryFlow').innerText(),'3/3');assert.equal(await p.locator('#ryFill').innerText(),'%100');
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Renk-Yolu-306-Tamamlandi.png'});
 await p.getByText('Sonraki seviye',{exact:true}).click();assert.equal((await state()).sev,2);
 assert.notEqual(JSON.stringify((await state()).b.uclar),initial);
 console.log('PASS Renk Yolu equal endpoints, both directions, partial move save/reload, undo, settings labels, counters, best score, real completion and next stage');
 await seedNext(100);s=await state();assert.equal(s.sev,100);assert.equal(s.b.R*s.b.C,20);
 await seedNext(500);s=await state();assert.equal(s.sev,500);assert.equal(s.b.R*s.b.C,42);assert.equal(s.ip,8);
 await seedNext(1000);s=await state();assert.equal(s.sev,1000);assert.equal(s.b.R*s.b.C,80);
 for(const y of s.b.cozum)await draw(y);
 await p.waitForFunction(()=>ArenaOyunlar4.durum().ry.bitti&&document.body.innerText.includes('1000 BÖLÜM TAMAMLANDI'));
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arena_ry_sev'))),1001);
 assert.equal(await p.locator('[data-a=rySon]').count(),0);
 await p.reload();await start();assert.equal((await state()).bitti,true);
 await p.getByText('Son bölümü tekrar oyna',{exact:true}).click();
 assert.equal((await state()).bitti,false);assert.equal((await state()).sev,1000);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arena_ry_sev'))),1001);
 console.log('PASS actual UI levels 100, 500, 1000: larger grid and final completion without level 1001 or lost progress');
 // Historical unbounded progress remains stored exactly, rather than being reset.
 await p.evaluate(()=>localStorage.removeItem('arena_ry_campaign_paths_v1'));
 await seedNext(1250,6);s=await state();
 assert.equal(s.sev,1000);assert.equal(s.bitti,true);assert.equal(s.ip,6);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arena_ry_sev'))),1250);
 console.log('PASS legacy >1000 record and hint balance retained; completed campaign screen');
 assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(r=>srv.close(r));}
})().catch(e=>{console.error(e);process.exit(1)});
