const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const web=path.resolve(process.env.ARENA_NEW_ROOT||path.join(__dirname,'..'));
const fixture='<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="ana"></div><script src="/mini-oyunlar.js"></script><script src="/arena-oyunlar2.js"></script><script src="/zorluk.js"></script><script src="/sudoku-pro.js"></script><script src="/oyun-giris-art.js"></script><script src="/oyun-giris.js"></script><script>window.ArenaHub={defs:{miniSudoku:{name:"Sudoku",icon:"🟩",desc:"1000 bölüm"}},launchGame:function(id){return ArenaMiniOyunlar.ac(id)},goHome:function(){ArenaMiniOyunlar.kapat()}};</script></body></html>';
const srv=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');if(u.pathname==='/fixture'){res.setHeader('Content-Type','text/html');return res.end(fixture)}
 const f=path.resolve(web,'.'+u.pathname);if(!f.startsWith(web+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end('missing')}
 res.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':f.endsWith('.svg')?'image/svg+xml':f.endsWith('.webp')?'image/webp':'application/octet-stream');fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(19184,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});
 try{
 const ctx=await browser.newContext({viewport:{width:400,height:850},hasTouch:true,isMobile:true});
 await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('http://127.0.0.1:19184/fixture');
 await p.evaluate(()=>{window.scoreCalls=[];window.seriesCalls=[];window.Puan={ekle(...a){scoreCalls.push(a)}};window.ArenaSeri={kazandi(...a){seriesCalls.push(a)}};});
 async function start(){assert.equal(await p.evaluate(()=>ArenaOyunGiris.ac('miniSudoku')),true);await p.locator('[data-zr="1"]').click();await p.getByText('Hemen Oyna',{exact:true}).click();await p.waitForSelector('.sdp-grid .sdp-c');}
 async function state(){return p.evaluate(()=>ArenaSudoku.durum());}
 async function fill(i,v){await p.locator('.sdp-c[data-i="'+i+'"]').tap();await p.locator('[data-sd=rakam][data-n="'+v+'"]').tap();}
 function empties(s){return s.tahta.flatMap((v,i)=>v?[]:[i]);}
 await start();let s=await state(),blank=empties(s);
 assert.ok(blank.length>=10);for(let i of blank.slice(0,-10))await fill(i,s.cozum[i]);
 assert.equal(empties(await state()).length,10);assert.equal(await p.locator('.sdp-auto').count(),0);
 let i=blank.at(-10),wrong=s.cozum[i]===1?2:1;
 // pick an incorrect digit that still has a visible keypad, avoiding completed digit.
 let cur=await state();wrong=[1,2,3,4,5,6,7,8,9].find(v=>v!==s.cozum[i]&&cur.tahta.filter(x=>x===v).length<9);
 await fill(i,wrong);assert.equal((await state()).hata,1);assert.equal(empties(await state()).length,10);assert.equal(await p.locator('.sdp-auto').count(),0);
 await fill(i,s.cozum[i]);await p.getByText('Otomatik tamamlanıyor…',{exact:true}).waitFor();
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Sudoku-309-Otomatik.png'});
 await p.locator('.sdp-meta [data-sd=duraklat]').tap();let paused=empties(await state()).length;await p.waitForTimeout(500);assert.equal(empties(await state()).length,paused);
 await p.locator('.sdp-grid [data-sd=duraklat]').tap();
 await p.locator('.sdp-auto button[data-sd=otoIptal]').tap();assert.equal(await p.locator('.sdp-auto').count(),0);let left=empties(await state()).length;await p.waitForTimeout(500);assert.equal(empties(await state()).length,left);
 s=await state();i=empties(s)[0];await fill(i,s.cozum[i]);await p.getByText('Otomatik tamamlanıyor…',{exact:true}).waitFor();
 await p.locator('.sdp-check').waitFor();if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Sudoku-309-Tamamlandi.png'});
 await p.getByText('Tebrikler!',{exact:true}).waitFor();s=await state();assert.equal(s.bitti,true);assert.equal(s.kaybetti,false);assert.deepEqual(s.tahta,s.cozum);assert.equal(s.hata,1);
 assert.deepEqual(await p.evaluate(()=>[scoreCalls,seriesCalls]),[[["miniSudoku",1]],[["miniSudoku"]]]);
 const finalScore=s.puan;await p.waitForTimeout(900);assert.equal((await state()).puan,finalScore);assert.equal(await p.evaluate(()=>localStorage.getItem("arenaSudokuLevel")),"2");
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/Sudoku-309-Sonuc.png'});
 await p.getByText('Yeni Oyun',{exact:true}).tap();await p.locator('[data-sd=ayarlar]').tap();await p.locator('[data-sd=otoAyar]').tap();assert.equal(await p.evaluate(()=>localStorage.getItem("arenaSudokuOtoTamamla_v1")),"0");await p.getByText('Kapat',{exact:true}).tap();
 s=await state();blank=empties(s);for(let j of blank.slice(0,-9))await fill(j,s.cozum[j]);assert.equal(empties(await state()).length,9);await p.waitForTimeout(500);assert.equal(await p.locator('.sdp-auto').count(),0);assert.equal(empties(await state()).length,9);
 await p.locator('[data-sd=ayarlar]').tap();await p.locator('[data-sd=otoAyar]').tap();assert.equal(await p.evaluate(()=>localStorage.getItem("arenaSudokuOtoTamamla_v1")),"1");await p.getByText('Kapat',{exact:true}).tap();
 i=empties(await state())[0];await fill(i,s.cozum[i]);await p.getByText('Otomatik tamamlanıyor…',{exact:true}).waitFor();await p.locator('.sdp-top [data-sd=geri]').tap();await p.waitForTimeout(2300);
 assert.equal(await p.evaluate(()=>scoreCalls.length),1);assert.equal(await p.evaluate(()=>seriesCalls.length),1);
 assert.deepEqual(errs,[]);console.log('PASS Sudoku actual entry, 9 threshold, wrong input not filled, auto pause/cancel/resume then exact normal score/reward, setting off/on, leave before completion no false reward');
 }finally{await browser.close();await new Promise(r=>srv.close(r));}
})().catch(e=>{console.error(e);process.exit(1)});
