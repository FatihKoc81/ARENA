const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const ROOT=process.env.ARENA_IP_NEW_ROOT||'/tmp/arena-ipustasi304',OLD=process.env.ARENA_IP_OLD_ROOT||'/tmp/arena-combined-302-apk/assets/public';
const out=process.env.ARENA_IP_OUTPUT||'/tmp/arena-ipustasi304';
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),name=url.pathname;
  if(name==='/parent'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><button id="launch" onclick="ArenaTankBattleCity.ac(\'ipUstasi\')">Launch</button><script src="/tank-arena.js"></script></body></html>')}
  let old=name.startsWith('/old/'),f=old?name.slice(5):name.slice(1);
  if(!['ip-ustasi.html','ip-ustasi.js','tank-arena.js'].includes(f)){res.statusCode=404;return res.end()}
  res.setHeader('Content-Type',f.endsWith('.html')?'text/html; charset=utf-8':'application/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(old?OLD:ROOT,f)));
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BINARY||undefined,headless:true,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:432,height:960},deviceScaleFactor:1,hasTouch:false,isMobile:true});
  const errors=[];const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.goto(base+'/old/ip-ustasi.html?zl=2');await page.waitForFunction(()=>!!window.ArenaIpUstasi);await page.screenshot({path:path.join(out,'ip-ustasi-before.png')});
  const oldStart=await page.evaluate(()=>{const p=ArenaIpUstasi.buildLevel(187,4),pos=p.start.slice();p.solution.slice(0,2).forEach(([i,to])=>pos[i]=to);const rec={'4:186':13,'2:20':5};localStorage.setItem('arenaIpUstasi_v1',JSON.stringify({level:187,difficulty:4,pos,moves:2,history:[{pos:p.start.slice(),moves:0}],records:rec}));localStorage.setItem('arenaZorluk_ipUstasi','4');return{pos,target:p.target,records:rec}});
  await page.goto(base+'/parent');await page.click('#launch');const iframe=page.frameLocator('#arenaIframeLayer iframe');await iframe.locator('#level').waitFor();let frame=page.frames().find(f=>f.url().includes('/ip-ustasi.html'));await frame.waitForFunction(()=>!!window.ArenaIpUstasi);
  const migrated=await frame.evaluate(()=>ArenaIpUstasi.state());assert.equal(migrated.level,187);assert.equal(migrated.legacyLevel,187);assert.equal(migrated.difficulty,4);assert.deepEqual(migrated.pos,oldStart.pos);assert.deepEqual(migrated.target,oldStart.target);assert.deepEqual(migrated.records,oldStart.records);assert.equal(migrated.moves,2);assert.equal(migrated.historySize,1);
  // Reload through the real iframe wrapper: the same mid-level state survives.
  await frame.goto(frame.url());await frame.waitForFunction(()=>!!window.ArenaIpUstasi);assert.deepEqual(await frame.evaluate(()=>ArenaIpUstasi.state()),migrated);
  const solveUi=async f=>{for(let i=0;i<40;i++){if(await f.evaluate(()=>ArenaIpUstasi.state().won))break;await f.locator('#hint').click();const h=await f.evaluate(()=>ArenaIpUstasi.state().hint);assert(h);await f.locator('[data-socket="'+h.to+'"]').click();await f.waitForTimeout(155)}assert(await f.evaluate(()=>ArenaIpUstasi.state().won));await f.locator('#win').waitFor({state:'visible'});};
  await solveUi(frame);await frame.locator('#next').click();let next=await frame.evaluate(()=>ArenaIpUstasi.state());assert.equal(next.level,188);assert.equal(next.legacyLevel,null);assert.equal(next.difficulty,2);assert.equal(next.moves,0);assert.equal(next.records['4:186'],13);assert.equal(next.records['2:20'],5);assert.equal(await frame.evaluate(()=>localStorage.getItem('arenaZorluk_ipUstasi')),'4');
  console.log('PASS exact prior board/records/difficulty/history preserved, reload, solve using real hint+socket taps, next normal campaign without touching old preference');
  await frame.locator('#back').click();await page.waitForFunction(()=>!document.querySelector('#arenaIframeLayer'));
  await page.evaluate(()=>localStorage.removeItem('arenaIpUstasi_v1'));await page.click('#launch');frame=page.frames().find(f=>f.url().includes('/ip-ustasi.html'));if(!frame){await page.waitForFunction(()=>document.querySelector('#arenaIframeLayer iframe')?.contentWindow?.ArenaIpUstasi);frame=page.frames().find(f=>f.url().includes('/ip-ustasi.html'))}await frame.waitForFunction(()=>!!window.ArenaIpUstasi);
  const initial=await frame.evaluate(()=>ArenaIpUstasi.state());assert.equal(initial.level,1);assert.equal(initial.difficulty,2);assert.equal(initial.pos.length,8);assert.equal(initial.crossingCount,3);assert.equal(await frame.locator('#level').innerText(),'1 / 1000');await page.screenshot({path:path.join(out,'ip-ustasi-after-001.png')});
  // Drag an endpoint to a real empty hole, then undo. Verify state and counts, not just paint.
  await frame.locator('#hint').click();let h=await frame.evaluate(()=>ArenaIpUstasi.state().hint);
  let pin=await frame.locator('[data-pin="'+h.i+'"]').boundingBox(),socket=await frame.locator('[data-socket="'+h.to+'"]').boundingBox();assert(pin&&socket);
  await page.mouse.move(pin.x+pin.width/2,pin.y+pin.height/2);await page.mouse.down();await page.mouse.move(socket.x+socket.width/2,socket.y+socket.height/2,{steps:8});await page.waitForTimeout(50);await page.screenshot({path:path.join(out,'ip-ustasi-drag.png')});await page.mouse.up();await page.waitForTimeout(180);
  assert.equal(await frame.evaluate(()=>ArenaIpUstasi.state().moves),1);
  assert.equal(await frame.evaluate(i=>ArenaIpUstasi.state().pos[i],h.i),h.to);
  await frame.locator('#undo').click();assert.deepEqual(await frame.evaluate(()=>ArenaIpUstasi.state().pos),initial.pos);
  await frame.locator('#reset').click();assert.equal(await frame.evaluate(()=>ArenaIpUstasi.state().moves),0);
  console.log('PASS real drag, snap, hint, undo and reset from actual iframe entrance');
  // Independent proof of every level from real application API.
  const all=await frame.evaluate(()=>{const api=ArenaIpUstasi,results=[];function req(b,s){if(!b)throw Error(s)}function cover(p){const n=p.length/2,adj=Array(n).fill(0);for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(api.countCrossings([...p.slice(2*i,2*i+2),...p.slice(2*j,2*j+2)])){adj[i]|=1<<j;adj[j]|=1<<i}let independentMax=0;function rec(avail,k){if(!avail){independentMax=Math.max(independentMax,k);return}let v=31-Math.clz32(avail&-avail),rest=avail&~(1<<v);rec(rest&~adj[v],k+1);rec(rest,k)}rec((1<<n)-1,0);return n-independentMax}
    const t=performance.now();for(let z=1;z<=4;z++){let prev=[0,0,0],seen=new Set(),samples=[];for(let n=1;n<=1000;n++){const p=api.buildLevel(n,z);req(JSON.stringify(p)===JSON.stringify(api.buildLevel(n,z)),'nondeterministic '+n);req(p.count>=prev[0]&&p.crossings>=prev[1]&&p.minMoves>=prev[2],'difficulty fell '+z+'/'+n);req(p.start.length===p.count*2&&new Set(p.start).size===p.start.length&&new Set(p.target).size===p.target.length&&p.start.every(x=>Number.isInteger(x)&&x>=0&&x<28)&&p.target.every(x=>Number.isInteger(x)&&x>=0&&x<28),'positions');req(api.countCrossings(p.start)===p.crossings&&p.crossings>=2&&api.countCrossings(p.target)===0,'geometry');req(cover(p.start)===p.minMoves,'minimum cover proof');const key=p.start.join(',');req(!seen.has(key),'duplicate '+z+'/'+n);seen.add(key);let cur=p.start.slice();for(const [i,to] of p.solution){req(!cur.includes(to)&&i>=0&&i<cur.length,'illegal path');cur[i]=to}req(api.countCrossings(cur)===0&&JSON.stringify(cur)===JSON.stringify(p.target)&&p.limit>=p.solution.length,'solution');prev=[p.count,p.crossings,p.minMoves];if([1,100,500,1000].includes(n))samples.push({level:n,ropes:p.count,crossings:p.crossings,minMoves:p.minMoves,empty:p.free,witnessMoves:p.solution.length,starTarget:p.limit})}results.push({mode:z,count:seen.size,samples})}return {results,timeMs:Math.round(performance.now()-t)}});
  console.log('PASS all 4000 layouts: unique per mode, deterministic, geometric proof and legal move sequence, increasing ropes/crossings/independent min-cover bound',JSON.stringify(all));
  for(const n of [100,500,1000]){
    await frame.evaluate(n=>{const p=ArenaIpUstasi.buildLevel(n,2);localStorage.setItem('arenaIpUstasi_v1',JSON.stringify({schema:2,level:n,highestLevel:n,legacyHighestLevel:null,legacyLevel:null,difficulty:2,pos:p.start,moves:0,history:[],records:{'2:1':3}}))},n);
    await frame.goto(frame.url());await frame.waitForFunction(n=>ArenaIpUstasi.state().level===n,n);await page.screenshot({path:path.join(out,'ip-ustasi-after-'+String(n).padStart(3,'0')+'.png')});
  }
  await solveUi(frame);assert.equal(await frame.evaluate(()=>ArenaIpUstasi.state().level),1000);assert(await frame.locator('#next').isHidden());assert(await frame.locator('#next').isDisabled());assert.match(await frame.locator('#winText').innerText(),/1000 seviyeyi tamamladın/);await frame.goto(frame.url());await frame.waitForFunction(()=>ArenaIpUstasi.state().won&&ArenaIpUstasi.state().level===1000);assert(await frame.locator('#next').isHidden());
  console.log('PASS level1000 completion + reload, no level1001, old records retained');
  // Layout check: no clipped board at compact and landscape dimensions.
  await frame.locator('#replay').click();for(const v of [{width:360,height:640},{width:432,height:960},{width:960,height:432}]){await page.setViewportSize(v);await page.waitForTimeout(100);const boxes=await frame.evaluate(()=>[...document.querySelectorAll('header,.stats,.board-wrap,.feedback,.actions')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}));for(const [l,t,r,b] of boxes)assert(l>=-1&&t>=-1&&r<=v.width+1&&b<=v.height+1,JSON.stringify({v,boxes}));}
  assert.deepEqual(errors,[]);console.log('PASS compact portrait and landscape geometry; no uncaught errors');
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
