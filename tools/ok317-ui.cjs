const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.ARENA_NEW_ROOT||'.');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{let u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});try{
for(const [width,height] of [[360,800],[432,960]]){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.readyState==='complete'&&window.ArenaHub&&window.ArenaOyunGiris&&window.ArenaBulmacaEk&&document.querySelector('.az-izgara'),{},{timeout:30000});
 await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'ok317-fixture.js'),'utf8')});await p.waitForFunction(()=>window.__ok317?.ready||window.__ok317?.done,{},{timeout:30000});let result=await p.evaluate(()=>__ok317);if(result.error)throw Error(result.error);
 if(process.env.ARROWS_SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.ARROWS_SCREENSHOT_DIR,'arrows317-'+width+'x'+height+'.png')});
 const before=await p.locator('#bek .ok-kalan').textContent(),life=await p.locator('#bek .kalpler').innerHTML(),session=await p.context().newCDPSession(p);
 const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
 const x=width/2,y=height*.38;
 await touch('touchStart',[[x-35,y,1],[x+35,y,2]]);await touch('touchMove',[[x-72,y,1],[x+72,y,2]]);await touch('touchEnd',[]);
 assert.ok(Number((await p.locator('#bek .okalan svg').getAttribute('viewBox')).split(' ')[2])<10,'actual pinch');
 await touch('touchStart',[[x-72,y,3],[x+72,y,4]]);await touch('touchMove',[[x-25,y,3],[x+25,y,4]]);await touch('touchEnd',[]);
 assert.ok(Math.abs(Number((await p.locator('#bek .okalan svg').getAttribute('viewBox')).split(' ')[2])-12.2)<.001,'actual pinch reset');
 assert.equal(await p.locator('#bek .ok-kalan').textContent(),before);assert.equal(await p.locator('#bek .kalpler').innerHTML(),life);
 const spot=await p.evaluate(()=>{let i=ArenaBulmacaEk._okKampanya(1,25).solution[0],e=document.querySelector('.okg[data-i="'+i+'"] .cz'),pt=e.ownerSVGElement.createSVGPoint(),a=e.points.getItem(e.points.numberOfItems-2);pt.x=a.x;pt.y=a.y;let v=pt.matrixTransform(e.ownerSVGElement.getScreenCTM());return{x:v.x,y:v.y}});
 await p.touchscreen.tap(spot.x,spot.y);assert.equal(parseInt(await p.locator('#bek .ok-kalan').textContent()),parseInt(before)-1,'trusted real arrow tap');
 await p.locator('#bek [data-a=yeni]').tap();assert.equal(await p.locator('#bek .ok-kalan').textContent(),before);
 await p.evaluate(()=>{__ok317Run();});await p.waitForFunction(()=>__ok317.done,{},{timeout:50000});result=await p.evaluate(()=>__ok317);if(result.error)throw Error(result.error);assert.equal(result.passed.length,4);console.log('PASS original dense Arrows 317 '+width+'x'+height+' '+JSON.stringify(result.passed));await p.close();
}
}finally{await b.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exit(1)});
