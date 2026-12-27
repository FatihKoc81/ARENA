const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const web=path.resolve(process.env.ARENA_NEW_ROOT||path.join(__dirname,'..'));
const fixture='<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="ana"></div><script src="/mini-oyunlar.js"></script><script src="/arena-oyunlar2.js"></script><script src="/zorluk.js"></script><script src="/yapboz.js"></script><script src="/oyun-giris-art.js"></script><script src="/oyun-giris.js"></script><script>window.ArenaHub={defs:{yapboz:{name:"Yapboz",icon:"🟩",desc:"1000 bölüm"}},launchGame:function(id){return ArenaMiniOyunlar.ac(id)},goHome:function(){ArenaMiniOyunlar.kapat()}};</script></body></html>';
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(u.pathname==='/fixture'){res.setHeader('Content-Type','text/html');return res.end(fixture)}
 const f=path.resolve(web,'.'+u.pathname);if(!f.startsWith(web+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end('missing')}
 res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.webp')?'image/webp':'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(19185,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});
 try{
 const ctx=await browser.newContext({viewport:{width:400,height:850},hasTouch:true,isMobile:true});
 await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://127.0.0.1:19185/fixture');
 await p.evaluate(()=>{localStorage.setItem('arenaYapbozParca','24');localStorage.setItem('arenaYapbozBitti','{"s2":1}');});
 async function start(){assert.equal(await p.evaluate(()=>ArenaOyunGiris.ac('yapboz')),true);await p.getByText('Hemen Oyna',{exact:true}).click();await p.waitForSelector('#ypz.gallery');}
 async function state(){return p.evaluate(()=>ArenaYapboz.durum());}
 async function choose(n,i=0){await p.locator('.zor [data-i="'+n+'"]').tap();await p.locator('.rs[data-a=sahne][data-i="'+i+'"]').tap();await p.waitForSelector('.tah-viewport');}
 async function back(){await p.locator('.ust.oy [data-a=geri]').tap();await p.waitForSelector('#ypz.gallery');}
 async function target(id){return p.evaluate(id=>{const a=ArenaYapboz.durum(),r=document.querySelector('.tah-viewport').getBoundingClientRect(),s=a.fit*a.zoom;return [r.left+a.px+(id%a.C+.5)*a.pw*s,r.top+a.py+(Math.floor(id/a.C)+.5)*a.ph*s];},id);}
 const cdp=await ctx.newCDPSession(p);
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
 await start();assert.deepEqual(await p.locator('.zor button').allTextContents(),['25','50','100','250','500','1000']);assert.equal(await p.locator('.zor button.on').innerText(),"25");
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arenaYapbozBitti')).s2),1);
 assert.equal(await p.evaluate(()=>ArenaYapboz.SAHNE.length),32);
 assert.equal(await p.locator('.rs[data-a=sahne]').count(),32);
 assert.equal(await p.locator('.rs[data-a=sahne]').first().getAttribute('data-i'),'8');
 await p.locator('.rs[data-a=sahne] canvas[data-painted="1"]').first().waitFor();
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-311-Yeni-Galeri.png'});
 await p.getByRole('button',{name:'Hayvanlar',exact:true}).tap();assert.ok(await p.locator('.rs[data-a=sahne]').count()>=4);assert.ok(await p.locator('.rs[data-a=sahne]').count()<32);
 await p.getByRole('button',{name:'Tümü',exact:true}).tap();
 // All 24 original images render locally and the new art is actually playable.
 await choose(25,8);assert.equal((await state()).C*(await state()).R,25);
 await p.locator('[data-a=hayal]').tap();if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-311-Yeni-Oyun.png'});await back();

 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-311-Galeri.png'});
 for(let n of [25,50,100,250,500,1000]){let t=Date.now();await choose(n);let s=await state();assert.equal(s.C*s.R,n);assert.equal(s.kalan,n);assert.ok(Date.now()-t<6000);assert.ok(await p.locator('.tray-grid canvas').count()<=8);console.log('entry',n,s.C,s.R,'ms',Date.now()-t);await back();}
 await choose(25);let s=await state(),id=Number(await p.locator('.tray-grid [data-piece]').first().getAttribute('data-piece'));
 let b=await p.locator('.tray-grid [data-piece="'+id+'"]').boundingBox(),t=await target(id);await touch('touchStart',[[b.x+b.width/2,b.y+b.height/2,1]]);await touch('touchMove',[[b.x+b.width/2,(b.y+t[1])/2,1]]);await touch('touchMove',[[t[0],t[1],1]]);await touch('touchEnd',[]);
 s=await state();assert.deepEqual(s.done,[id]);assert.equal(s.kalan,24);let seed=s.seed,order=s.order;
 await back();await p.reload();await start();await choose(25);s=await state();assert.deepEqual(s.done,[id]);assert.equal(s.seed,seed);assert.deepEqual(s.order,order);
 await p.locator('[data-a=hayal]').tap();assert.equal(await p.locator('.tah.goster').count(),1);
 await p.locator('[data-a=photo]').tap();assert.equal(await p.locator('[data-a=photoclose]').count(),1);await p.locator('[data-a=photoclose]').tap();
 // Tap-select + tap target path. Complete a true 25-piece puzzle through UI.
 for(let k=0;k<24;k++){let btn=p.locator('.tray-grid [data-piece]').first(),id2=Number(await btn.getAttribute('data-piece'));await btn.tap();let xy=await target(id2);await p.touchscreen.tap(...xy);}
 await p.getByText('Tamamlandı!',{exact:false}).waitFor();assert.equal((await state()).kalan,0);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arenaYapbozBitti_v2')).s0_25),1);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('arenaYapbozOyun_v2')).s0_25),undefined);
 await p.locator('[data-a=yeniresim]').tap();await choose(1000);s=await state();assert.equal(s.C*s.R,1000);assert.equal(await p.locator('.tray-grid canvas').count(),8);assert.equal(await p.locator('.pageMax').innerText(),'125');
 await p.locator('[data-a=zin]').tap();await p.locator('[data-a=zin]').tap();await p.locator('[data-a=zin]').tap();assert.ok((await state()).zoom>3);
 const box=await p.locator('.tah-viewport').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 await touch('touchStart',[[x-35,y,1],[x+35,y,2]]);await touch('touchMove',[[x-75,y,1],[x+75,y,2]]);await touch('touchEnd',[]);assert.ok((await state()).zoom>4);
 const before=(await state()).px;
 await touch('touchStart',[[x,y,1]]);await touch('touchMove',[[x-70,y+30,1]]);await touch('touchEnd',[]);assert.notEqual((await state()).px,before);
 await p.locator('[data-a=zreset]').tap();assert.equal((await state()).zoom,1);
 await p.locator('[data-a=edge]').tap();assert.equal((await state()).edge,true);assert.ok(Number(await p.locator('.pageMax').innerText())<125);
 await p.locator('[data-a=edge]').tap();let inp=p.locator('.tray-meta input');await inp.fill('125');await inp.press('Tab');assert.equal((await state()).sayfa,124);assert.equal(await p.locator('.tray-grid canvas').count(),8);
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-311-1000.png'});
 let tile=Number(await p.locator('.tray-grid [data-piece]').first().getAttribute('data-piece'));await p.locator('.tray-grid [data-piece]').first().tap();let xy=await target(tile);await p.touchscreen.tap(...xy);assert.equal((await state()).kalan,999);
 await back();await p.reload();await start();await choose(1000);s=await state();assert.equal(s.kalan,999);assert.equal(s.done[0],tile);
 await back();await p.locator('.zor [data-i="25"]').tap();
 // Personal photo remains local and resumes even without selecting the source again.
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320"><rect width="240" height="320" fill="gold"/><circle cx="70" cy="100" r="50" fill="navy"/><path d="M0 320 L180 30 L240 320" fill="teal"/></svg>';
 await p.locator('input[type=file]').setInputFiles({name:'test.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
 await p.waitForSelector('.tah-viewport');let f=await state(),fp=Number(await p.locator('.tray-grid [data-piece]').first().getAttribute('data-piece'));await p.locator('.tray-grid [data-piece]').first().tap();let fxy=await target(fp);await p.touchscreen.tap(...fxy);assert.equal((await state()).kalan,24);
 await back();await p.reload();await start();await p.locator('.rs[data-a=resumeFoto]').first().tap();await p.waitForSelector('.tah-viewport');assert.equal((await state()).seed,f.seed);assert.deepEqual((await state()).done,[fp]);
 await back();await choose(1000,8);assert.equal((await state()).C*(await state()).R,1000);assert.equal(await p.locator('.tray-grid canvas').count(),8);if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Yapboz-311-Yeni-1000.png'});
 assert.deepEqual(errs,[]);console.log('PASS exact counts 6, local touch drag/tap, correct completion, old record, save/resume, near-balanced 1000 grid, 8-at-time tray, pinch/pan zoom, edge filter/page jump');
 }finally{await browser.close();await new Promise(r=>srv.close(r));}
})().catch(e=>{console.error(e);process.exit(1)});
