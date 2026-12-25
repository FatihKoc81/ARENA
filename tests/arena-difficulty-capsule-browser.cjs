// Exact ARENA WebView assets in real Chromium. Local files only; no network or ads.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), http = require('node:http');
const root = path.resolve(process.env.ARENA_WEB_ROOT || '.');
const mime = {'.js':'application/javascript','.mjs':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg','.jpg':'image/jpeg'};
const server = http.createServer(async(req,res)=>{try{const {pathname}=new URL(req.url,'http://localhost'); const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':decodeURIComponent(pathname)));if(!f.startsWith(root+path.sep))throw Error('invalid path');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(await fs.readFile(f));}catch{res.writeHead(404);res.end('local fixture unavailable')}});
(async()=>{await new Promise((resolve,reject)=>{server.on('error',reject);server.listen(0,'127.0.0.1',resolve)});let b;try{
 const base='http://127.0.0.1:'+server.address().port;
 b=await chromium.launch({...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),headless:true,args:['--disable-background-networking','--disable-component-update','--no-sandbox']});
 let known, total=0;
 for(const width of [270,320,360,430]) {
  const c=await b.newContext({viewport:{width,height:Math.round(width*20/9)},isMobile:true,deviceScaleFactor:1,hasTouch:true});
  await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  const page=await c.newPage();await page.goto(base+(process.env.ARENA_ENTRY||'/index.html'),{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>!!window.ArenaOyunGiris&&!!window.ArenaZorluk&&!!window.ArenaHub?.defs&&!!document.querySelector('#azHome [data-az-oyun]'),{timeout:30000});
  await page.evaluate(()=>window.ArenaAuth?.kapat());
  // Real user entry route and trusted mobile taps (not a synthetic component).
  await page.locator('#azHome [data-az-oyun="mangala"]').first().evaluate(el=>el.click());
  await page.locator('#ogEkran.ac .zr-sec').waitFor({state:'visible'});
  for(let level=1;level<=4;level++){await page.locator('#ogEkran .zr-b[data-zr="'+level+'"]').tap();assert.equal(await page.evaluate(()=>window.ArenaZorluk.al('mangala')),level);}
  if(process.env.ARENA_CAPTURE_DIR)await page.screenshot({path:path.join(process.env.ARENA_CAPTURE_DIR,`difficulty-mangala-${width}.png`)});
  await page.evaluate(()=>window.ArenaOyunGiris.kapat());
  // Exercise every registered shared game, including the currently visible home cards,
  // via its real entry event; non-visible legacy definitions use the same public shared route.
  const result=await page.evaluate(width=>{
   const labels=['Kolay','Orta','Zor','Çok zor'],home=Array.from(document.querySelectorAll('#azHome [data-az-oyun]'),x=>x.dataset.azOyun),eligible=id=>window.ArenaOyunGiris.var(id)&&window.ArenaZorluk.var(id);
   const games=[...new Set([...home,...Object.keys(window.ArenaHub.defs)])].filter(eligible);
   let total=0;const visible=[],registered=[],checks=[];
   const good=(test,info)=>{if(!test)throw Error(info)};
   const close=()=>window.ArenaOyunGiris.kapat();
   const box=e=>{const {left,right,top,bottom,width,height}=e.getBoundingClientRect();return {left,right,top,bottom,width,height}};
   for(const id of games){
    const card=[...document.querySelectorAll('#azHome [data-az-oyun]')].find(x=>x.dataset.azOyun===id);
    if(card)card.click();
    if(document.querySelector('#ogEkran.ac .zr-sec'))visible.push(id);else{good(window.ArenaOyunGiris.ac(id),'shared entry '+id);registered.push(id);}
    for(const scale of [1,1.5,2]) {
     const s=document.createElement('style');s.textContent=`#ogEkran .zr-b{font-size:${Math.min(width*.033,14)*scale}px!important}`;if(scale!==1)document.head.append(s);
     for(let level=1;level<=4;level++){
      const where=`${width}px ${id} ${scale}x L${level}`;
      document.querySelector('#ogEkran .zr-b[data-zr="'+level+'"]').click();
      good(window.ArenaZorluk.al(id)===level,where+' stored selection');
      const wrap=document.querySelector('#ogEkran .og-zr'),group=wrap?.querySelector('.zr-sec');good(group,where+' capsule missing');
      const g=box(group),w=box(wrap),screen=box(document.querySelector('#ogEkran')),buttons=[...group.querySelectorAll('.zr-b')];
      good(buttons.map(x=>x.textContent).join('|')===labels.join('|'),where+' labels');
      good(Math.abs(w.width-g.width)<=1&&g.left>=screen.left-1&&g.right<=screen.right+1,where+' capsule not contained');
      good(group.scrollWidth<=group.clientWidth+1,where+' horizontal capsule overflow');
      let previous=g.left;for(const [i,b] of buttons.entries()){
       const r=box(b);good(r.left>=previous-1&&r.right<=g.right-3&&r.left>=g.left+3&&r.top>=g.top+3&&r.bottom<=g.bottom-3,where+' button outside card '+b.textContent);
       good(Math.abs(r.width-box(buttons[0]).width)<=1,where+' uneven buttons');good(b.scrollWidth<=b.clientWidth+1,where+' button overflow');
       good(b.classList.contains('on')===(i+1===level)&&b.getAttribute('aria-checked')===String(i+1===level),where+' selection state');
       const range=document.createRange();range.selectNodeContents(b);const pieces=[...range.getClientRects()];good(pieces.length,where+' text missing');
       if(scale===1&&i===3)good(pieces.length===1,where+' normal label wraps');
       for(const p of pieces)good(p.left>=r.left-.75&&p.right<=r.right+.75&&p.top>=r.top-.75&&p.bottom<=r.bottom+.75,where+' visible text outside button '+b.textContent);
       previous=r.right;
      }
      good(getComputedStyle(buttons[level-1]).backgroundColor!=='rgba(0, 0, 0, 0)',where+' active fill missing');total++;
     }s.remove();
    }close();
   }
   return {games,visible,registered,total};
  },width);
  assert(result.games.includes('mangala')&&result.games.includes('bilardo'));
  if(!known){known=result.games;console.log('Actual home routes:',result.visible.join(', '));console.log('Registered additional shared routes:',result.registered.join(', '));}else assert.deepEqual(result.games,known);
  console.log(`PASS ${width}×${Math.round(width*20/9)}: ${result.total} four-option states`);total+=result.total;await c.close();
 }
 console.log(`PASS ${total} capsule, text, active selector and stored-state checks on ${known.length} registered games, 4 mobile widths, 3 font scales (100/150/200%).`);
 }finally{if(b)await b.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
