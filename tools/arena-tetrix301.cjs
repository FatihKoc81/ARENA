const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert'),{chromium}=require('playwright');
const base=process.env.ARENA_NEW_ROOT||path.resolve('arena301/integrated'),old=process.env.ARENA_OLD_ROOT||path.resolve('arena301/base/assets/public'),out=process.env.ARENA_QA_OUT||path.resolve('arena301/qa');
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const srv=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');let n=u.pathname.slice(1)||'index.html',dir=base;if(n.startsWith('old/')){n=n.slice(4);dir=old}let f=path.join(dir,n);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{fs.mkdirSync(out,{recursive:true});await new Promise(r=>srv.listen(0,r));const origin='http://127.0.0.1:'+srv.address().port,b=await chromium.launch({executablePath:fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined,args:['--no-sandbox']});
for(const size of [{width:393,height:873},{width:360,height:800},{width:450,height:1000}]){
 const ctx=await b.newContext({viewport:size,hasTouch:true,isMobile:true});await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 const p=await ctx.newPage();await p.goto(origin+'/old/blok-ustasi.html?direct=1');await p.waitForFunction(()=>window.__blok?.durum().H>1);await p.waitForTimeout(300);const prev=await p.evaluate(()=>{const s=__blok.durum();return {H:s.H,CW:s.CW,board:document.querySelector('#tahta').getBoundingClientRect().width}});
 await p.goto(origin);await p.locator('[data-az-oyun="tetrisPro"]').first().tap();await p.locator('#ogEkran [data-og=oyna]').tap();await p.locator('#arenaIframeLayer iframe').waitFor();const f=p.frames().find(x=>x.url().includes('blok-ustasi.html'));assert(f);await f.waitForFunction(()=>window.__blok?.durum().sayfa==='oyun');await p.waitForTimeout(400);
 const now=await f.evaluate(()=>{const s=__blok.durum(),r=id=>document.getElementById(id).getBoundingClientRect().toJSON();return{H:s.H,CW:s.CW,rows:s.alan.length,cols:s.alan[0].length,board:r('tahta'),box:r('tahtaKutu'),control:r('kontrol'),score:r('ist'),next:s.sira.length,spawn:s.parca.x}});
 assert.equal(now.rows,22);assert.equal(now.cols,12);assert(now.CW<prev.CW*.82);assert(now.board.width>=now.box.width-1);assert(Math.abs(now.CW/now.H-1)<.15,JSON.stringify(now));assert(now.board.y>=now.score.bottom&&now.board.bottom<=now.control.y+1);assert(now.next>=5);
 await p.screenshot({path:path.join(out,'tetrix-'+size.width+'-'+size.height+'.png')});
 const hold0=await f.evaluate(()=>__blok.durum().parca.t);await f.locator('#k-hold').tap();assert.equal(await f.evaluate(()=>__blok.durum().tutulan),hold0);
 await f.evaluate(()=>{const a=Array.from({length:22},()=>Array(12).fill(0));a[21].fill('T',0,8);__blok.set({alan:a,parca:{t:'I',r:0,x:8,y:10}})});
 const score=await f.evaluate(()=>__blok.durum().skor);await f.locator('#k-sert').tap();await f.waitForFunction(()=>__blok.durum().satir===1&&__blok.durum().parca);const after=await f.evaluate(()=>__blok.durum());assert(after.skor>score);assert(after.alan.every(row=>row.length===12));assert(after.alan.every(row=>!row.every(Boolean)));assert(after.alan[21].every(v=>!v));
 await f.evaluate(()=>{const a=Array.from({length:22},()=>Array(12).fill(0));a[2].fill('T');__blok.set({alan:a,parca:{t:'O',r:0,x:5,y:0}})});await f.locator('#k-sert').tap();await f.waitForFunction(()=>__blok.durum().bitti===true);
 await p.screenshot({path:path.join(out,'tetrix-gameover-'+size.width+'.png')});console.log('PASS solo full-width 12x20 real row/hold/gameover',size,{old:prev,new:now});await ctx.close()
}
await b.close();srv.close()
})().catch(e=>{console.error(e);process.exit(1)})
