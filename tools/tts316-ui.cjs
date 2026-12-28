const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.ARENA_NEW_ROOT||'.');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{let u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});try{
for(const [width,height] of [[360,800],[432,960],[960,540]]){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.readyState==='complete'&&window.ArenaTTS);
 await p.evaluate(()=>{window.__v={open:0,refresh:0,web:0,yes:false};Object.defineProperty(window,'Capacitor',{configurable:true,value:{isNativePlatform:()=>true,Plugins:{ArenaSes:{konus:async()=>({tamam:__v.yes}),sesler:async()=>({sesler:[]}),dur:async()=>{},paketiAc:async()=>{__v.open++},yenile:async()=>{__v.refresh++;return {sesler:__v.yes?[{ad:'tr-fixture',kurulu:true}]:[]}}}}}});if(window.speechSynthesis)window.speechSynthesis.speak=()=>__v.web++;ArenaTTS.speak('Türkçe soru.');});
 const card=p.locator('#arena-turkce-ses-yardim'),install=card.getByRole('button',{name:/Türkçe ses paketini yükle/});await install.waitFor();assert.equal(await p.evaluate(()=>__v.open),0);
 let r=await install.boundingBox();assert.ok(r.width>=180&&r.height>=44&&r.x>=0&&r.y>=0&&r.x+r.width<=width&&r.y+r.height<=height);
 let c=await card.boundingBox();assert.ok(c.y>=0&&c.y+c.height<=height+1&&c.x>=0&&c.x+c.width<=width+1,JSON.stringify(c));
 if(process.env.TTS_SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.TTS_SCREENSHOT_DIR,`tts-${width}x${height}.png`)});
 await install.tap();await p.waitForFunction(()=>__v.open===1);await p.evaluate(()=>{__v.yes=true;window.dispatchEvent(new Event('focus'))});await p.waitForFunction(()=>__v.refresh>=1);
 await card.getByRole('button',{name:'Tekrar dene'}).tap();await p.waitForFunction(()=>__v.refresh>=2&&!document.querySelector('#arena-turkce-ses-yardim'));assert.equal(await p.evaluate(()=>__v.web),0);console.log('PASS TTS warning/install/return/retry on actual packaged entry '+width+'x'+height);await p.close();
}
}finally{await b.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exit(1)});
