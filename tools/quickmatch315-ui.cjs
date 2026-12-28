const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.ARENA_NEW_ROOT||'.'),local=process.env.ARENA_QUICKMATCH_LOCAL==='1';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{let u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+u.pathname);
 if(local&&['/arena-tasarim.js','/arena-quickmatch.js'].includes(u.pathname))p=path.join(__dirname,u.pathname.slice(1));
 if(!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();
 res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');
 if(local&&u.pathname==='/index.html')return res.end(fs.readFileSync(p,'utf8').replace('<script src="arena-tasarim.js','<script src="arena-quickmatch.js"></script><script src="arena-tasarim.js'));
 fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY||undefined,args:['--no-sandbox']});
 try {
 const p=await b.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await p.goto(origin+'/index.html',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>document.readyState==='complete'&&window.ArenaHub&&window.ArenaQuickMatch&&document.querySelector('[data-az-nav=play]')&&document.documentElement.classList.contains('az-home'),{},{timeout:30000});
 await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'quickmatch315-fixture.js'),'utf8')});
 await p.evaluate(()=>{
  let fixture=__quickmatchFixture();
  window.__matchMock={...fixture,online:true,joined:[],messages:[],reads:[],auth:{currentUser:{uid:'self'}}};
  const m=window.__matchMock;
  function snap(v){return{val:()=>v}}
  function ref(key){
   const value=()=>{m.reads.push(key);if(m.fail&&key.includes('/salon/'))return Promise.reject(Error('denied'));
    if(key==='.info/connected')return m.online;
    if(key==='.info/serverTimeOffset')return 0;
    if(key.endsWith('/salon/ilan'))return m.list;
    if(key.includes('/salon/ilan/'))return m.list[key.split('/').pop()]||null;
    if(key.includes('/salon/oda/'))return m.rooms[key.split('/').pop()]||null;
    throw Error(key);
   };
   return {child:k=>ref(key+'/'+k),orderByChild:()=>ref(key),startAt:()=>ref(key),get:async()=>snap(await value()),once:async()=>snap(await value()),on:(type,cb)=>{Promise.resolve(value()).then(v=>cb(snap(v)))},off:()=>{}};
  }
  window.firebase={apps:[{}],auth:()=>m.auth,database:()=>({ref})};
  window.ArenaOda.katil=code=>m.joined.push(code);
  window.Ekonomi.sor=(title,text)=>m.messages.push(text);
  localStorage.setItem('azSonOyun','miniSudoku');
 });
 await p.locator('[data-az-nav=play]').tap();
 await p.waitForFunction(()=>__matchMock.joined.length===1);
 assert.equal(await p.evaluate(()=>__matchMock.joined[0]),'A0021');
 assert.ok(await p.evaluate(()=>__matchMock.reads.some(k=>k.endsWith('/salon/oda/A0021'))));
 // repeated tap while debounced
 await p.locator('[data-az-nav=play]').tap();
 await p.waitForTimeout(1200);
 assert.equal(await p.evaluate(()=>__matchMock.joined.length),1);
 await p.evaluate(()=>{__matchMock.list={};__matchMock.rooms={};});
 await p.locator('[data-az-nav=play]').tap();
 await p.waitForFunction(()=>__matchMock.messages.some(x=>x.includes('oyuncu yok')));
 await p.waitForTimeout(1200);
 await p.evaluate(()=>{__matchMock.fail=true;});
 await p.locator('[data-az-nav=play]').tap();
 await p.waitForFunction(()=>__matchMock.messages.some(x=>x.includes('ulaşılamıyor')));
 assert.equal(await p.evaluate(()=>__matchMock.joined.length),1);
 console.log('PASS actual home Hemen Oyna touch, rank route, no Sudoku, debounce, empty and read error');
 }finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
