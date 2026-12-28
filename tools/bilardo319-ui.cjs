const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.ARENA_NEW_ROOT);

const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{let u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+u.pathname);if((!p.startsWith(root+'/'))||!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});try{
let pocketObserved=false;
for(const [width,height] of [[800,360],[960,432]]){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});p.on('pageerror',e=>console.error('PAGE:',e.message));await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.readyState==='complete'&&window.ArenaHub&&window.ArenaBilardoDurum);
 await p.evaluate(()=>ArenaHub.launchGame('bilardo'));await p.waitForFunction(()=>ArenaBilardoDurum()?.kilavuz,{},{timeout:20000});
 const state=()=>p.evaluate(()=>ArenaBilardoDurum()),session=await p.context().newCDPSession(p),touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id=1])=>({x,y,id}))});
 let s=await state();console.log('initial', width,s.durum,s.meter,s.field,s.kilavuz);
 await p.screenshot({path:path.join(process.env.RUNNER_TEMP||require('os').tmpdir(),'bilardo-'+width+'x'+height+'.png')});
 const cue=s.top[0], ball=s.top.filter(x=>x.n&&!x.cep).sort((a,b)=>Math.hypot(a.x-cue.x,a.y-cue.y)-Math.hypot(b.x-cue.x,b.y-cue.y))[0]; 
 await p.touchscreen.tap(ball.screen.x,ball.screen.y);await p.waitForTimeout(80);s=await state();assert.equal(s.kilavuz.hedef,ball.n);assert.ok(s.kilavuz.topUc);
 await p.touchscreen.tap(s.field.x+s.field.w*.52,s.field.y+s.field.h*.12);await p.waitForTimeout(80);let other=await state();assert.notDeepEqual(other.aim,s.aim);await p.touchscreen.tap(cue.screen.x+s.field.w*.25*Math.cos(.05),cue.screen.y+s.field.w*.25*Math.sin(.05));
 await p.locator('.blx-falso').tap();let box=await p.locator('.blx-spt').boundingBox();assert.ok(box.width>height*.4);
 await touch('touchStart',[[box.x+box.width*.5,box.y+box.height*.5]]);await touch('touchMove',[[box.x+box.width*.73,box.y+box.height*.67]]);await touch('touchEnd',[]);s=await state();assert.ok(s.falso[0]>.15&&s.falso[1]<-.15,JSON.stringify(s.falso));await p.screenshot({path:path.join(process.env.RUNNER_TEMP||require('os').tmpdir(),'bilardo-spin-'+width+'.png')});
 await p.locator('[data-a=blKapa]').tap();await p.locator('.blx-sp').waitFor({state:'detached',timeout:3000});
 const mx=s.meter.x,my=s.meter.y+s.meter.h*.06, ey=my+s.meter.h*.8;
 await touch('touchStart',[[mx,my]]);await touch('touchMove',[[mx,ey]]);await p.waitForTimeout(100);s=await state();assert.ok(s.guc>.7&&s.input==='guc',JSON.stringify([s.guc,s.input]));await p.screenshot({path:path.join(process.env.RUNNER_TEMP||require('os').tmpdir(),'bilardo-power-'+width+'.png')});
 await touch('touchCancel',[]);await p.waitForTimeout(100);s=await state();assert.equal(s.guc,0);assert.equal(s.durum,'nisan');
 await touch('touchStart',[[mx,my]]);await touch('touchMove',[[mx,ey]]);await touch('touchEnd',[]);await p.waitForFunction(()=>ArenaBilardoDurum()?.durum==='hareket');s=await state();assert.equal(s.kilavuz,null);assert.deepEqual(s.falso,[0,0]);assert.ok(s.top.some(x=>Math.hypot(x.vx,x.vy)>0));
 let seenRail=false,seenMotion=false,seenBot=false,settled=false;for(let i=0;i<160;i++){await p.waitForTimeout(150);let q=await state();if(q.railMoving.length)seenRail=true;if(q.top.slice(1).some(x=>Math.hypot(x.vx,x.vy)>1))seenMotion=true;if(q.sira===1)seenBot=true;if(q.durum==='nisan'&&q.sira===0&&i>8){settled=true;break;}if(q.durum==='bitti'){settled=true;break;}}
 pocketObserved ||= seenRail;assert.ok(seenMotion,'actual collision transfer');assert.ok(settled,'shot and bot settle');console.log('PASS',width,JSON.stringify({seenRail,seenMotion,seenBot,settled,rail:(await state()).rail,grup:(await state()).grup}));await p.close();
}
assert.ok(pocketObserved,'a real pocket return animated in at least one tested layout');
}finally{await b.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exit(1)});
