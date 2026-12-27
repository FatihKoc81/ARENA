const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const web=path.resolve(process.env.ARENA_NEW_ROOT||path.join(__dirname,'..'));
const fixture='<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="ana"></div><script src="/mini-oyunlar.js"></script><script src="/arena-oyunlar2.js"></script><script src="/zorluk.js"></script><script src="/bulmaca-ek.js"></script><script src="/oyun-giris-art.js"></script><script src="/oyun-giris.js"></script><script>window.ArenaHub={defs:{okbulmaca:{name:"Ok Labirenti",icon:"🟩",desc:"1000 bölüm"}},launchGame:function(id){return ArenaMiniOyunlar.ac(id)},goHome:function(){ArenaMiniOyunlar.kapat()}};</script></body></html>';
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(u.pathname==='/fixture'){res.setHeader('Content-Type','text/html');return res.end(fixture)}
 const f=path.resolve(web,'.'+u.pathname);if(!f.startsWith(web+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end('missing')}
 res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.webp')?'image/webp':'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(19183,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});
 try{
 const ctx=await browser.newContext({viewport:{width:400,height:850},hasTouch:true,isMobile:true});
 await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://127.0.0.1:19183/fixture');
 await p.evaluate(()=>{localStorage.setItem('arenaZorluk_okbulmaca','2');localStorage.setItem('arenaOkLabSeviye','7');});
 async function start(m){assert.equal(await p.evaluate(()=>ArenaOyunGiris.ac('okbulmaca')),true);await p.locator('[data-zr="'+m+'"]').click();await p.getByText('Hemen Oyna',{exact:true}).click();await p.waitForSelector('#bek.ok .ok-seviye');}
 async function stage(m,l){return p.evaluate(({m,l})=>ArenaBulmacaEk._okKampanya(m,l),{m,l});}
 async function tap(i){const a=await p.evaluate(i=>{let e=document.querySelector('.okg[data-i="'+i+'"] .cz');let s=e.ownerSVGElement,v=e.points.getItem(e.points.numberOfItems-2);let pt=s.createSVGPoint();pt.x=v.x;pt.y=v.y;let dst=pt.matrixTransform(s.getScreenCTM());return [dst.x,dst.y];},i);await p.touchscreen.tap(...a);}
 async function prog(m){return p.evaluate(m=>ArenaBulmacaEk.okProgress(m),m);}
 await start(2); assert.equal((await prog(2)).level,7);assert.match(await p.locator('.ok-seviye').innerText(),/Orta · Seviye 7/);
 let b=await stage(2,7), count=b.oklar.length;assert.equal(await p.locator('.okg').count(),count);
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Ok-Labirenti-308-Orta.png'});
 let blocked=-1,remaining=new Int32Array(b.C*b.R).fill(-1);b.oklar.forEach((path,i)=>path.forEach(q=>remaining[q]=i));
 for(let i=0;i<count;i++){let path=b.oklar[i],a=path.at(-2),z=path.at(-1),dx=z%b.C-a%b.C,dy=Math.floor(z/b.C)-Math.floor(a/b.C); for(let x=z%b.C+dx,y=Math.floor(z/b.C)+dy;x>=0&&x<b.C&&y>=0&&y<b.R;x+=dx,y+=dy)if(remaining[y*b.C+x]>=0){blocked=i;break;}if(blocked>=0)break;}
 assert.ok(blocked>=0);await tap(blocked);assert.equal(await p.locator('.okg.hata').count(),1);assert.match(await p.locator('.kalpler').innerHTML(),/♥♥<i>♥/);
 await p.locator('[data-a=zoom-in]').click();let view=await p.locator('.okalan svg').getAttribute('viewBox');assert.ok(Number(view.split(' ')[2])<b.C);
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Ok-Labirenti-308-Yakin.png'});
 await p.locator('[data-a=zoom-reset]').click();assert.ok(Math.abs(Number((await p.locator('.okalan svg').getAttribute('viewBox')).split(' ')[2])-(b.C+.2))<.001);
 const cd=await ctx.newCDPSession(p);
 const beforePinch=await p.locator('.kalpler').innerHTML(),beforeCount=await p.locator('.ok-kalan').innerText();
 const touch=(type,points)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
 await touch('touchStart',[[160,420,1],[240,420,2]]);
 await touch('touchMove',[[125,420,1],[275,420,2]]);
 await touch('touchMove',[[100,420,1],[300,420,2]]);
 await touch('touchEnd',[]);
 const pinchBox=(await p.locator('.okalan svg').getAttribute('viewBox')).split(' ').map(Number);
 assert.ok(pinchBox[2]<b.C,'pinch actually zoomed');
 await touch('touchStart',[[200,420,3]]);await touch('touchMove',[[150,425,3]]);await touch('touchEnd',[]);
 const panBox=(await p.locator('.okalan svg').getAttribute('viewBox')).split(' ').map(Number);
 assert.notEqual(panBox[0],pinchBox[0],'one finger pans zoomed stage');
 assert.equal(await p.locator('.kalpler').innerHTML(),beforePinch);assert.equal(await p.locator('.ok-kalan').innerText(),beforeCount);
 await p.locator('[data-a=zoom-reset]').click();await cd.detach();await p.waitForTimeout(700);
 await tap(b.solution[0]);assert.equal(await p.locator('.okg.git').count(),1);
 assert.equal(await p.locator('.ok-kalan').innerText(),(count-1)+' ok kaldı');
 await p.reload();await start(2);assert.equal(await p.locator('.okg').count(),count-1);assert.match(await p.locator('.kalpler').innerHTML(),/♥♥<i>♥/);
 for(const i of b.solution.slice(1))await tap(i);
 await p.getByText('Sonraki seviye ▶',{exact:true}).waitFor();assert.equal((await prog(2)).level,8);await p.getByText('Sonraki seviye ▶',{exact:true}).click();assert.match(await p.locator('.ok-seviye').innerText(),/Seviye 8/);
 await p.reload();await start(1);assert.equal((await prog(1)).level,1);assert.equal((await prog(2)).level,8);assert.match(await p.locator('.kalpler').innerHTML(),/♥♥♥♥♥/);
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Ok-Labirenti-308-Kolay.png'});
 await p.reload();await start(4);assert.equal((await prog(4)).level,1);assert.match(await p.locator('.kalpler').innerHTML(),/♥<i><\/i>/);
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Ok-Labirenti-308-Cok-Zor.png'});
 const hard=await stage(4,1),easy=await stage(1,1);assert.ok(hard.C*hard.R>easy.C*easy.R&&hard.oklar.length>easy.oklar.length);
 await p.evaluate(()=>localStorage.setItem('arenaOkLabSeviye_v2_1','1000'));await p.reload();await start(1);let final=await stage(1,1000);for(let i of final.solution)await tap(i);
 await p.getByText('1000 bölüm tamamlandı!').waitFor();assert.equal((await prog(1)).completed,true);assert.equal((await prog(1)).highest,1000);await p.reload();await start(1);await p.getByText('Son bölümü tekrar oyna').click();assert.equal((await prog(1)).completed,true);assert.match(await p.locator('.ok-seviye').innerText(),/Seviye 1000/);
 assert.equal((await prog(2)).level,8);assert.equal((await prog(4)).level,1);
 assert.deepEqual(errs,[]);console.log('PASS UI actual entry, independent mode progress, legal/blocked pointer actions, zoom, migration, reload partial saves, next stages, final completion/replay.');
 }finally{await browser.close();await new Promise(r=>srv.close(r));}
})().catch(e=>{console.error(e);process.exit(1)});
