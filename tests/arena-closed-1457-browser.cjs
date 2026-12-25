// Actual headless Chromium with exact packed Android WebView assets and no remote traffic.
const { chromium }=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const web=path.resolve('android/app/src/main/assets/public');
const mimes={'.js':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg'};
const sw='self.addEventListener("install",e=>self.skipWaiting());self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(u.pathname==="/menu.js")e.respondWith(new Response("window.LEGACY_STALE_MENU=true",{headers:{"Content-Type":"application/javascript"}}));});';
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');if(u.pathname==='/legacy-fixture.html'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html>old native cache fixture');}
  if(u.pathname==='/sw.js'){res.setHeader('Content-Type',mimes['.js']);return res.end(sw);}
  if(u.pathname==='/other/sw.js'){res.setHeader('Content-Type',mimes['.js']);return res.end('self.addEventListener("install",()=>self.skipWaiting());');}
  const resolved=path.resolve(web,'.'+u.pathname);if(!resolved.startsWith(web+path.sep))throw Error('path');
  res.setHeader('Content-Type',mimes[path.extname(resolved)]||'application/octet-stream');res.end(await fs.readFile(resolved));
 }catch{res.writeHead(404);res.end('offline fixture not found')}
});
(async()=>{
 await new Promise((resolve,reject)=>{server.on('error',reject);server.listen(0,'localhost',resolve);});
 let b;try{
 const base='http://localhost:'+server.address().port;
 b=await chromium.launch({headless:true,args:['--disable-background-networking','--disable-component-update','--no-sandbox']});
 let c=await b.newContext({viewport:{width:430,height:932}});await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 let page=await c.newPage();await page.goto(base+'/legacy-fixture.html');
 await page.evaluate(async()=>{
  localStorage.setItem('fixture-auth','keep');localStorage.setItem('fixture-progress','keep');
  await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;
  await navigator.serviceWorker.register('/other/sw.js',{scope:'/other/'});
  await caches.open('arena-20261126-telefon1');await caches.open('unrelated-test-cache');
 });
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.goto(base+'/arena-closed-1457.html',{waitUntil:'domcontentloaded',timeout:60_000});
 await page.waitForFunction(()=>typeof window.Ekonomi?.dukkan==='function'&&!!document.querySelector('[data-action="market"]'),{timeout:30_000});
 await page.waitForFunction(async()=>!(await caches.keys()).includes('arena-20261126-telefon1'),{timeout:15_000});
 const observed=await page.evaluate(async()=>({build:window.ARENA_CLOSED_BUILD?.build,mode:window.ARENA_PLAY,stale:!!window.LEGACY_STALE_MENU,
  keys:await caches.keys(),scopes:(await navigator.serviceWorker.getRegistrations()).map(x=>new URL(x.scope).pathname),auth:localStorage.getItem('fixture-auth'),progress:localStorage.getItem('fixture-progress'),
  nativeVersionImmutable:!Object.getOwnPropertyDescriptor(window,'ARENA_CLOSED_BUILD').writable,
  assets:[...document.scripts].map(x=>x.src).filter(x=>x.includes('closed-1457')||x.includes('boot-1457')).map(x=>new URL(x).pathname)}));
 assert.equal(observed.build,1457);assert.equal(observed.mode,true);assert.equal(observed.stale,false);assert(observed.keys.includes('unrelated-test-cache'));assert(!observed.keys.includes('arena-20261126-telefon1'));assert(observed.scopes.includes('/other/'));assert(!observed.scopes.includes('/'));assert.equal(observed.auth,'keep');assert.equal(observed.progress,'keep');assert(observed.nativeVersionImmutable);assert(observed.assets.includes('/menu-closed-1457.js'));
 await page.evaluate(()=>{window.ArenaAuth?.kapat();window.ArenaHub?.profile();});
 await page.waitForFunction(()=>!!document.querySelector('#azHome .az-hs-altin[data-az="market"]'));
 assert.equal(await page.locator('#azNav [data-az-nav-icon]').count(),3);
 await page.locator('#azHome .az-hs-altin[data-az="market"]').click();
 const dialog=await page.locator('.ek-ov.show').innerText({timeout:5000});console.log('Synthetic Market fixture text:',JSON.stringify(dialog));console.log('Synthetic Market implementation:',await page.evaluate(()=>({closed:window.ARENA_CLOSED_BUILD?.build,entry:String(window.Ekonomi.dukkan).includes('Google TEST reklamını göster'),scripts:[...document.scripts].map(e=>new URL(e.src||location.href).pathname).filter(x=>x.includes('ekonomi'))})));assert(dialog.includes('Market'));assert(dialog.replace(/\s+/g,' ').includes('Google TEST reklamını göster · ödül yok'));assert(!dialog.includes('Google Publisher'));assert(!dialog.includes('Bu bölüm sonraki geliştirme aşamasında açılacak.'));assert(!dialog.includes('Satın al ·'));
 await page.evaluate(()=>window.Ekonomi.sorKapat());
 await page.locator('#azHome .az-hs-can[data-az="lives"]').click();
 const lives=await page.locator('.ek-ov.show').innerText();assert(lives.includes('2 / 2'));assert(lives.includes('Google hesabıyla girişte 3 can'));assert(!lives.includes('Bu bölüm sonraki geliştirme aşamasında'));
 assert.deepEqual(await page.evaluate(()=>[window.arenaCanSiniri(null),window.arenaCanSiniri({isAnonymous:true}),window.arenaCanSiniri({isAnonymous:false})]),[2,2,3]);
 await page.evaluate(()=>window.Ekonomi.sorKapat());
 // Menu market and visible catalog must route to real UI, not a generic placeholder.
 await page.evaluate(()=>window.arenaOpenMenu());
 await page.locator('[data-ar-menu-market]').click();
 const fromMenu=await page.locator('.ek-ov.show').innerText();assert(fromMenu.includes('Market'));
 // Existing dialog intentionally suppresses trusted taps during its first 700 ms.
 await page.waitForTimeout(750);
 await page.getByText('🛒 Market ürünleri · Önizleme',{exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.ek-ov.show h3')?.textContent==='Market ürünleri');
 const catalog=await page.locator('.ek-ov.show').innerText();assert(catalog.includes('1.000 altın'));assert(catalog.includes('400 elmas'));assert(catalog.includes('Satın alma kapalı'));assert(!catalog.includes('29,99'));
 await page.evaluate(()=>window.Ekonomi.sorKapat());
 // Exact current Test game routes open their own difficulty menus directly.
 for(const [id,layer,difficulty] of [['tankBattleCity','arenaTankLayer','arenaTankDifficulty'],['superPati','arenaIframeLayer','arenaPatiDifficulty']]){
   await page.locator('#azHome [data-az-oyun="'+id+'"]').evaluate(el=>el.click());
   await page.waitForFunction(({layer,difficulty})=>!window.ArenaOyunGiris.acik()&&!!document.getElementById(layer)?.querySelector('iframe')?.contentDocument?.getElementById(difficulty),{layer,difficulty},{timeout:15000});
   await page.evaluate(()=>{window.ArenaTankBattleCity.kapat();window.ArenaHub.goHome();});
 }
 console.log('PASS: actual Chromium loads unique owner assets despite stale old SW, unregisters only old root, keeps login/progress and unrelated cache/worker, opens real closed-test Market; no remote calls.');
 await c.close();
 }finally{if(b)await b.close();server.close();}
})().catch(e=>{console.error('Offline browser test failed:',e.message);process.exitCode=1});
