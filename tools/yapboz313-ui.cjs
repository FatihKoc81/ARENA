const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const web=path.resolve(process.env.ARENA_NEW_ROOT||path.join(__dirname,'..'));
const fixture='<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/arena-level313.css"></head><body><div id="ana"></div><script src="/mini-oyunlar.js"></script><script src="/arena-oyunlar2.js"></script><script src="/zorluk.js"></script><script src="/yapboz-raster312.js"></script><script src="/yapboz-raster312b.js"></script><script src="/yapboz-photos313.js"></script><script src="/yapboz.js"></script><script src="/oyun-giris-art.js"></script><script src="/oyun-giris.js"></script><script>window.ArenaHub={defs:{yapboz:{name:"Yapboz",icon:"🟩",desc:"1000 bölüm"}},launchGame:function(id){return ArenaMiniOyunlar.ac(id)},goHome:function(){ArenaMiniOyunlar.kapat()}};</script></body></html>';
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(u.pathname==='/fixture'){res.setHeader('Content-Type','text/html');return res.end(fixture)}
 const f=path.resolve(web,'.'+u.pathname);if(!f.startsWith(web+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end('missing')}
 res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.webp')?'image/webp':'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(19186,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});
 try{
 const ctx=await browser.newContext({viewport:{width:400,height:850},hasTouch:true,isMobile:true});
 await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://127.0.0.1:19186/fixture');
 await p.evaluate(()=>{localStorage.setItem('arenaYapbozParca','24');localStorage.setItem('arenaYapbozBitti','{"s2":1}');});
 async function start(){assert.equal(await p.evaluate(()=>ArenaOyunGiris.ac('yapboz')),true);await p.getByText('Hemen Oyna',{exact:true}).click();await p.waitForSelector('#ypz.gallery');}
 async function state(){return p.evaluate(()=>ArenaYapboz.durum());}
 async function choose(n,i=0){if(i<68&&await p.locator('.kategoriler button.on').innerText()!=='Arşiv')await p.getByRole('button',{name:'Arşiv',exact:true}).tap();if(i>=68&&await p.locator('.kategoriler button.on').innerText()!=='Tümü')await p.getByRole('button',{name:'Tümü',exact:true}).tap();await p.locator('.zor [data-i="'+n+'"]').tap();await p.locator('.rs[data-a=sahne][data-i="'+i+'"]').tap();await p.waitForSelector('.tah-viewport');}
 async function back(){await p.locator('.ust.oy [data-a=geri]').tap();await p.waitForSelector('#ypz.gallery');}
 async function target(id){return p.evaluate(id=>{const a=ArenaYapboz.durum(),r=document.querySelector('.tah-viewport').getBoundingClientRect(),s=a.fit*a.zoom;return [r.left+a.px+(id%a.C+.5)*a.pw*s,r.top+a.py+(Math.floor(id/a.C)+.5)*a.ph*s];},id);}
 const cdp=await ctx.newCDPSession(p);
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
 await start();assert.deepEqual(await p.locator('.zor button').allTextContents(),['25','50','100','250','500','1000']);assert.equal(await p.locator('.zor button.on').innerText(),"25");
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arenaYapbozBitti')).s2),1);
 assert.equal(await p.evaluate(()=>ArenaYapboz.SAHNE.length),157);
 assert.equal(await p.locator('.rs[data-a=sahne]').count(),89);
 assert.equal(await p.locator('.rs[data-a=sahne]').first().getAttribute('data-i'),'68');
 assert.equal(await p.locator('.rs[data-a=sahne]').nth(1).getAttribute('data-i'),'69');
 assert.equal(await p.locator('.rs[data-a=sahne] img').count(),89);
 assert.ok(await p.locator('.kategoriler').evaluate(e=>{const a=[...e.children].map(x=>x.offsetTop);return a.every(x=>x===a[0])&&getComputedStyle(e).flexWrap==='nowrap'&&getComputedStyle(e).overflowX==='auto'&&parseFloat(getComputedStyle(e.children[0]).fontSize)>=12}));
 await p.setViewportSize({width:320,height:711});
 let chip=await p.locator('.kategoriler').boundingBox();if(await p.locator('.kategoriler').evaluate(e=>e.scrollWidth>e.clientWidth)){await touch('touchStart',[[chip.x+chip.width-18,chip.y+chip.height/2,1]]);await touch('touchMove',[[chip.x+18,chip.y+chip.height/2,1]]);await touch('touchEnd',[]);await p.waitForTimeout(300);assert.ok(await p.locator('.kategoriler').evaluate(e=>e.scrollLeft>0));}
 await p.getByRole('button',{name:'Arşiv',exact:true}).tap();assert.equal(await p.locator('.rs[data-a=sahne]').count(),68);
 await p.locator('.resimler').evaluate(e=>e.scrollTop=e.scrollHeight);await p.locator('.rs[data-i="67"] img[data-painted="1"]').waitFor();
 await p.getByRole('button',{name:'Hayvanlar',exact:true}).tap();assert.ok(await p.locator('.rs[data-a=sahne]').count()>=20);assert.ok(await p.locator('.rs[data-a=sahne]').count()<89);
 await p.getByRole('button',{name:'Tümü',exact:true}).tap();await p.setViewportSize({width:400,height:850});
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-313-Galeri.png'});
 // New photograph must decode offline, not be canvas art; its source credits must be visible.
 await choose(1000,70);let np=await state();assert.equal(np.C*np.R,1000);assert.ok(np.texH>=2048);
 await p.locator('[data-a=photo]').tap();await p.locator('.foto-credit').waitFor();assert.match(await p.locator('.foto-credit').innerText(),/CC BY|Public domain/);assert.match(await p.locator('.foto-credit').innerText(),/commons.wikimedia.org/);await p.locator('[data-a=photoclose]').tap();await back();
 console.log('PASS 89 photo cards, first two exact, legacy archive, offline photo and source attribution, scrollable categories');
 // All 24 original images render locally and the new art is actually playable.
 await choose(25,32);assert.equal((await state()).C*(await state()).R,25);
 await p.locator('[data-a=hayal]').tap();if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-312-Yeni-Oyun.png'});await back();

 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-312-Galeri.png'});
 for(let n of [25,50,100,250,500,1000]){let t=Date.now();await choose(n);let s=await state();assert.equal(s.C*s.R,n);assert.equal(s.kalan,n);assert.ok(Date.now()-t<6000);assert.ok(await p.locator('.tray-grid canvas').count()<=8);assert.ok(s.texW>s.C*s.pw&&s.texH>s.R*s.ph);assert.equal(await p.locator('.tah canvas').count(),2);assert.ok(s.texW*s.texH<=4200000);console.log('entry',n,s.C,s.R,'ms',Date.now()-t);await back();}
 await choose(25);let s=await state(),id=Number(await p.locator('.tray-grid [data-piece]').first().getAttribute('data-piece'));
 let b=await p.locator('.tray-grid [data-piece="'+id+'"]').boundingBox(),t=await target(id);await touch('touchStart',[[b.x+b.width/2,b.y+b.height/2,1]]);await touch('touchMove',[[b.x+b.width/2,(b.y+t[1])/2,1]]);await touch('touchMove',[[t[0],t[1],1]]);await touch('touchEnd',[]);
 s=await state();assert.deepEqual(s.done,[id]);assert.equal(s.kalan,24);
 assert.equal(await p.evaluate(id=>{let a=ArenaYapboz.durum(),src=document.querySelector('.hayal'),dst=document.querySelector('.locked'),x=Math.floor((id%a.C+.5)*src.width/a.C),y=Math.floor((Math.floor(id/a.C)+.5)*src.height/a.R);let A=src.getContext('2d').getImageData(x,y,1,1).data,B=dst.getContext('2d').getImageData(x,y,1,1).data;return Array.from(A).every((n,i)=>Math.abs(n-B[i])<=2);},id),true,'high-res crop pixel equals source');let seed=s.seed,order=s.order;
 await back();await p.reload();await start();await choose(25);s=await state();assert.deepEqual(s.done,[id]);assert.equal(s.seed,seed);assert.deepEqual(s.order,order);
 await p.locator('[data-a=hayal]').tap();assert.equal(await p.locator('.tah.goster').count(),1);
 await p.locator('[data-a=photo]').tap();assert.equal(await p.locator('[data-a=photoclose]').count(),1);await p.locator('[data-a=photoclose]').tap();
 // Tap-select + tap target path. Complete a true 25-piece puzzle through UI.
 for(let k=0;k<24;k++){let btn=p.locator('.tray-grid [data-piece]').first(),id2=Number(await btn.getAttribute('data-piece'));await btn.tap();let xy=await target(id2);await p.touchscreen.tap(...xy);}
 await p.getByText('Tamamlandı!',{exact:false}).waitFor();assert.equal((await state()).kalan,0);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arenaYapbozBitti_v2')).s0_25),1);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arenaYapbozOyun_v2')).s0_25),undefined);
 await p.locator('[data-a=yeniresim]').tap();await choose(1000);s=await state();assert.equal(s.C*s.R,1000);assert.ok(s.texW>=1280&&s.texH>=2048);assert.equal(await p.locator('.tray-grid canvas').count(),8);assert.equal(await p.locator('.pageMax').innerText(),'125');
 await p.locator('[data-a=zin]').tap();await p.locator('[data-a=zin]').tap();await p.locator('[data-a=zin]').tap();assert.ok((await state()).zoom>3);
 const box=await p.locator('.tah-viewport').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 await touch('touchStart',[[x-35,y,1],[x+35,y,2]]);await touch('touchMove',[[x-75,y,1],[x+75,y,2]]);await touch('touchEnd',[]);assert.ok((await state()).zoom>4);
 const before=(await state()).px;
 await touch('touchStart',[[x,y,1]]);await touch('touchMove',[[x-70,y+30,1]]);await touch('touchEnd',[]);assert.notEqual((await state()).px,before);
 await p.locator('[data-a=zreset]').tap();assert.equal((await state()).zoom,1);
 await p.locator('[data-a=edge]').tap();assert.equal((await state()).edge,true);assert.ok(Number(await p.locator('.pageMax').innerText())<125);
 await p.locator('[data-a=edge]').tap();let inp=p.locator('.tray-meta input');await inp.fill('125');await inp.press('Tab');assert.equal((await state()).sayfa,124);assert.equal(await p.locator('.tray-grid canvas').count(),8);
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-312-1000.png'});
 let tile=Number(await p.locator('.tray-grid [data-piece]').first().getAttribute('data-piece'));await p.locator('.tray-grid [data-piece]').first().tap();let xy=await target(tile);await p.touchscreen.tap(...xy);assert.equal((await state()).kalan,999);
 await back();await p.reload();await start();await choose(1000);s=await state();assert.equal(s.kalan,999);assert.equal(s.done[0],tile);
 await back();await p.locator('.zor [data-i="25"]').tap();
 // Personal photo remains local and resumes even without selecting the source again.
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320"><rect width="240" height="320" fill="gold"/><circle cx="70" cy="100" r="50" fill="navy"/><path d="M0 320 L180 30 L240 320" fill="teal"/></svg>';
 await p.locator('input[type=file]').setInputFiles({name:'test.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
 await p.waitForSelector('.tah-viewport');let f=await state(),fp=Number(await p.locator('.tray-grid [data-piece]').first().getAttribute('data-piece'));await p.locator('.tray-grid [data-piece]').first().tap();let fxy=await target(fp);await p.touchscreen.tap(...fxy);assert.equal((await state()).kalan,24);
 await back();await p.reload();await start();await p.locator('.rs[data-a=resumeFoto]').first().tap();await p.waitForSelector('.tah-viewport');assert.equal((await state()).seed,f.seed);assert.deepEqual((await state()).done,[fp]);
 await back();let paintT=Date.now();await choose(1000,32);assert.ok(Date.now()-paintT<8000);console.log('painted 1000 image open ms',Date.now()-paintT);assert.equal((await state()).C*(await state()).R,1000);assert.equal(await p.locator('.tray-grid canvas').count(),8);if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-312-Yeni-1000.png'});
 await back();
 // A record written by Test311 keeps seed, placed IDs, staged position and time in Test312.
 await p.evaluate(()=>{const k='arenaYapbozOyun_v2',all=JSON.parse(localStorage.getItem(k)||'{}');all.s1_1000={seed:424242,done:[0,333,999],loose:{2:[20,20]},elapsed:11,page:4,edge:false,ghost:false,ts:Date.now()};localStorage.setItem(k,JSON.stringify(all));});
 await choose(1000,1);s=await state();assert.equal(s.seed,424242);assert.deepEqual(s.done,[0,333,999]);assert.deepEqual(s.loose,{'2':[20,20]});assert.equal(s.sayfa,4);assert.equal(s.kalan,997);await back();
 await p.evaluate(()=>{const k='arenaYapbozOyun_v2',all=JSON.parse(localStorage.getItem(k)||'{}');all.s2_1000={seed:80808,done:Array.from({length:900},(_,i)=>i),loose:{},elapsed:500,page:0,edge:false,ghost:true,ts:Date.now()};localStorage.setItem(k,JSON.stringify(all));});
 let restoreT=Date.now();await choose(1000,2);s=await state();assert.equal(s.kalan,100);assert.equal(s.done.length,900);assert.ok(Date.now()-restoreT<8000);assert.equal(await p.evaluate(()=>document.querySelector('.locked').getContext('2d').getImageData(10,10,1,1).data[3]),255);assert.ok(await p.locator('.tray-grid canvas').count()<=8);console.log('900-piece high-res composite restore ms',Date.now()-restoreT);await back();
 assert.deepEqual(await p.evaluate(()=>ArenaYapboz.textureSize(1000,1600,2)),[1280,2048]);assert.deepEqual(await p.evaluate(()=>ArenaYapboz.textureSize(1000,1600,8)),[1600,2560]);
 // Actual original raster, decoded offline on two distinct counts.
 await choose(25,68);let rs=await state();assert.equal(rs.C*rs.R,25);assert.ok(rs.texW>=1000);await p.locator('[data-a=hayal]').tap();if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-312-Fotograf-25.png'});
 let rid=Number(await p.locator('.tray-grid [data-piece]').first().getAttribute('data-piece'));await p.locator('.tray-grid [data-piece]').first().tap();let rxy=await target(rid);await p.touchscreen.tap(...rxy);assert.equal((await state()).kalan,24);await back();await choose(25,68);assert.deepEqual((await state()).done,[rid]);await back();
 await choose(1000,68);rs=await state();assert.equal(rs.C*rs.R,1000);assert.ok(rs.texW>=1280&&rs.texH>=2048);if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-312-Fotograf-1000.png'});
 await back();await choose(25,69);let fox=await state();assert.equal(fox.C*fox.R,25);assert.ok(fox.texW>=1000);await p.locator('[data-a=hayal]').tap();if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-312-Tilki-25.png'});
 const cache=await p.evaluate(()=>ArenaYapboz.thumbCacheDurum());assert.ok(cache.adet<=36&&cache.boyut<=3500000);assert.deepEqual(errs,[]);console.log('PASS exact counts 6, local touch drag/tap, correct completion, old record, save/resume, near-balanced 1000 grid, 8-at-time tray, pinch/pan zoom, edge filter/page jump');
 }finally{await browser.close();await new Promise(r=>srv.close(r));}
})().catch(e=>{console.error(e);process.exit(1)});
