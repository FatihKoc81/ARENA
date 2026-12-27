const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const baseDir=path.resolve(process.env.ARENA_OLD_ROOT||'/tmp/arena307/web'),newDir=path.resolve(process.env.ARENA_NEW_ROOT||'/tmp/arena311/web'),out=process.env.SCREENSHOT_DIR||newDir;
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),old=u.pathname.startsWith('/old/'),name=u.pathname.split('/').pop();
 if(name==='fixture.html'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>body{margin:0;background:#101827}</style></head><body><script src="mini-oyunlar.js"></script><script src="arena-fx.js"></script></body></html>')}
 if(!['mini-oyunlar.js','arena-fx.js'].includes(name)){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type','application/javascript; charset=utf-8');res.end(fs.readFileSync(path.join(old?baseDir:name==='arena-fx.js'&&!fs.existsSync(path.join(newDir,name))?'/tmp/arena308/changes':newDir,name)));
});
const col=c=>c.find(k=>['r','g','b','y','p','o','c','m','w','l'].includes(k));
function move(b,i,j){if(i===j||!b[i].length||b[j].length>=4||b[j].length&&b[j].at(-1)!==b[i].at(-1))return null;
 const n=b.map(x=>x.slice()),c=n[i].at(-1);let count=0;while(n[i].at(-1)===c&&n[j].length<4)n[j].push(n[i].pop()),count++;
 return {b:n,count}}
function key(b){return b.map(x=>x.join('')).sort().join('|')}
function solve(b){const q=[{b,p:[]}],seen=new Set([key(b)]);for(let t=0;t<q.length&&t<100000;t++){let x=q[t];if(x.b.every(a=>!a.length||a.length===4&&a.every(v=>v===a[0])))return x.p;for(let i=0;i<b.length;i++)for(let j=0;j<b.length;j++){let y=move(x.b,i,j);if(!y)continue;const k=key(y.b);if(seen.has(k))continue;seen.add(k);q.push({b:y.b,p:[...x.p,[i,j]]})}}throw Error('solver exhausted '+q.length)}
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BINARY,args:['--no-sandbox']});try{
 const ctx=await browser.newContext({viewport:{width:432,height:960},isMobile:true,hasTouch:true}),page=await ctx.newPage(),errs=[];page.on('pageerror',e=>errs.push(String(e)));let cdp=await ctx.newCDPSession(page),lastDragMotion=0,lastDragRects=[];
 async function start(style,old=false,level=2){await page.goto(base+(old?'/old/':'/new/')+'fixture.html');await page.evaluate(({style,level})=>{localStorage.setItem('arenaSfx','off');localStorage.setItem('arenaSortLevel_colorSort',String(level));window.__sortStyle=style;window.wins=0;window.addEventListener('arena:win',()=>wins++);const random=Math.random;let seed=4;Math.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};try{if(!ArenaMiniOyunlar.ac('colorSort'))throw Error('entry failed')}finally{Math.random=random}},{style,level});await page.locator('.mg-sort-tube').first().waitFor();await page.waitForTimeout(100);}
 async function board(){return page.locator('.mg-sort-tube').evaluateAll(els=>els.map(e=>Array.from(e.querySelectorAll('.mg-ball,.mg-liquid:not(.empty)')).map(x=>x.className.split(' ').find(k=>['r','g','b','y','p','o','c','m','w','l'].includes(k)))))}
 const tube=i=>page.locator('.mg-sort-tube[data-i="'+i+'"]');
 async function tap(i,j){await tube(i).tap();await tube(j).tap();await page.waitForTimeout(80);}
 async function drag(i,j,{outside=false,cancel=false}={}){const a=await tube(i).boundingBox(),z=await tube(j).boundingBox(),p={x:a.x+a.width/2,y:a.y+a.height*.65},r=outside?{x:12,y:450}:{x:z.x+z.width/2,y:z.y+z.height*.65};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});let snapshots=[];
 for(let t=1;t<=6;t++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x+(r.x-p.x)*t/6,y:p.y+(r.y-p.y)*t/6}]});snapshots.push(await page.locator('.sort-drag-ghost').evaluateAll(els=>els.map(e=>{const a=e.getBoundingClientRect();return[a.x,a.y]})))}
 const t0=snapshots.find(x=>x.length>=2),t1=snapshots.at(-1);lastDragMotion=t0&&t1.length>=2?Math.abs((t0[0][0]-t0[1][0])-(t1[0][0]-t1[1][0]))+Math.abs((t0[0][1]-t0[1][1])-(t1[0][1]-t1[1][1])):0;
 if(t0&&t1.length>=2){for(let k=1;k<t0.length;k++){assert.ok(Math.abs((t0[k][0]-t0[0][0])-(t1[k][0]-t1[0][0]))<1.5&&Math.abs((t0[k][1]-t0[0][1])-(t1[k][1]-t1[0][1]))<1.5,'all held pieces translate together without trailing');}}
 lastDragRects=t1;const ghostCount=await page.locator('.sort-drag-ghost').count();if(cancel){await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});}else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(520);return ghostCount;}
 // Actual old result from real gameplay and screenshot.
 await start('kure',true);let b=await board(),p=solve(b);for(const [i,j] of p)await tap(i,j);await page.locator('.mg-sort-win').waitFor();await page.waitForTimeout(450);assert.match(await page.locator('.mg-sort-win').innerText(),/AMAZING!/);await page.screenshot({path:path.join(out,'transition-before.png')});console.log('PASS baseline actual old panel reproduced');
 for(const style of ['kure','somun','blok']){
  await start(style);await page.emulateMedia({reducedMotion:'no-preference'});
  // Find an actual legal multiple-piece move. If none, replay regenerated board (no test-only mutation).
  let multi=null,invalid=null,capacity=null;
  for(let tries=0;tries<18;tries++){b=await board();multi=null;invalid=null;capacity=null;for(let i=0;i<b.length;i++)for(let j=0;j<b.length;j++){if(i===j||!b[i].length)continue;const x=move(b,i,j);if(x&&x.count>1)multi=[i,j,x];if(!x&&b[j].length)invalid=[i,j];if(x&&x.count<3&&b[j].length&&b[i].filter(c=>c===b[i].at(-1)).length>x.count&&b[j].length+x.count===4)capacity=[i,j,x];}
    if(multi&&invalid)break;await page.locator('[data-mg="sort-retry"]').tap();}
  assert(multi&&invalid,style+' missing real multipiece move');const [i,j,x]=multi;
  const badBefore=await board();assert(await drag(invalid[0],invalid[1])>0);assert.deepEqual(await board(),badBefore);assert.equal(await page.evaluate(()=>ArenaMiniOyunlar.durum().moves),0);
  assert(await drag(i,j,{cancel:true})>0);assert.deepEqual(await board(),badBefore);
  const ghosts=await drag(i,j);assert(ghosts>=x.count&&ghosts>=2,style+' drag group count');assert(lastDragRects.length>=2&&Math.hypot(lastDragRects[0][0]-lastDragRects[1][0],lastDragRects[0][1]-lastDragRects[1][1])>3,style+' held group spacing');assert.deepEqual(await board(),x.b);assert.equal(await page.evaluate(()=>ArenaMiniOyunlar.durum().moves),1);assert.equal(await page.locator('.sort-drag-ghost').count(),0);
  await page.evaluate(()=>{window.__blockSynthUndo=e=>{if(e.detail>0&&e.target.closest('[data-mg=sort-undo]')){e.stopImmediatePropagation();e.preventDefault()}};window.addEventListener('click',window.__blockSynthUndo,true)});await page.locator('[data-mg="sort-undo"]').tap();await page.evaluate(()=>window.removeEventListener('click',window.__blockSynthUndo,true));assert.deepEqual(await board(),badBefore);assert.equal(await page.evaluate(()=>ArenaMiniOyunlar.durum().moves),0);
  if(capacity){const [a,z,m]=capacity;await drag(a,z);assert.deepEqual(await board(),m.b);await page.locator('[data-mg="sort-undo"]').tap();assert.deepEqual(await board(),badBefore);}
  await tap(i,j);assert.deepEqual(await board(),x.b);await page.locator('[data-mg="sort-undo"]').tap();assert.deepEqual(await board(),badBefore);
  // Solve actual board using legal tap inputs; check new level persists and overlay has no duplicates.
  p=solve(await board());for(const [a,z] of p)await tap(a,z);
  const card=page.locator('.mg-sort-win');await card.waitFor();await page.waitForTimeout(450);assert.equal(await page.locator('.mg-sort-win').count(),1);
  assert.match(await card.innerText(),/Seviye tamamlandı!/);assert.match(await card.innerText(),/Sonraki Seviye/);assert(!/AMAZING|NEXT|INCREDIBLE|AWESOME|MÜKEMMEL/i.test(await card.innerText()));
  assert.equal(await page.locator('.afx-banner,.sort-win-fx').count(),0);assert.equal(await page.evaluate(()=>wins),1);
  assert.equal(await page.evaluate(()=>localStorage.getItem('arenaSortLevel_colorSort')),'3');
  await page.screenshot({path:path.join(out,'transition-'+style+'.png')});
  await page.locator('[data-mg="sort-next"]').tap();assert.equal(await page.locator('.mg-sort-win').count(),0);assert.match(await page.locator('.mg-sort-level').innerText(),/SEVİYE 3/);assert.equal(await page.evaluate(()=>ArenaMiniOyunlar.durum().moves),0);
  console.log('PASS '+style+' group drag/cancel/invalid/capacity (where available), tap, undo, real solve, single Turkish transition + next');
 }
 // Pre-307 regular tap vs 310 tap vs drag: same deterministic real legal move.
 async function track(){await page.evaluate(()=>{window.animRecords=[];const original=Element.prototype.animate;Element.prototype.animate=function(frames,options){if(this.classList.contains('sort-ghost')&&options&&options.easing==='cubic-bezier(.38,.08,.5,1)'){const screen=this.closest('.mg-sort-screen'),r=screen.getBoundingClientRect();window.animRecords.push({frames:frames.map(x=>({transform:x.transform,offset:x.offset})),duration:options.duration,delay:options.delay,easing:options.easing,screen:{x:r.x,y:r.y}});}return original.call(this,frames,options)};});}
 async function tapMotion(old,style){await start(style,old);const b=await board(),m=move(b,2,3);assert(m&&m.count===2,JSON.stringify(b));await track();await tube(2).tap();await page.waitForTimeout(650);await tube(3).tap();await page.waitForTimeout(150);const rec=await page.evaluate(()=>animRecords);assert.equal(rec.length,2);assert.deepEqual(await board(),m.b);return rec}
 const legacyTap=await tapMotion(true,'kure'),newTap=await tapMotion(false,'kure');
 assert.deepEqual(newTap,legacyTap,'311 regular tap animation must match original 307 exactly');
 await start('kure');await track();const b0=await board(),m0=move(b0,2,3),a=await tube(2).boundingBox(),z=await tube(3).boundingBox(),p0={x:a.x+a.width/2,y:a.y+a.height*.65},q={x:z.x+z.width/2,y:z.y+12};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p0]});for(let k=1;k<=14;k++){const t=k/14;await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p0.x+(q.x-p0.x)*t,y:p0.y+(q.y-p0.y)*t-32*Math.sin(Math.PI*t)}]});await page.waitForTimeout(12)}await page.waitForTimeout(85);
 const held=await page.locator('.sort-drag-ghost').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y}}));assert.equal(held.length,2);await page.screenshot({path:path.join(out,'normal-drag-held.png')});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(120);const release=await page.evaluate(()=>animRecords);assert.equal(release.length,2);assert.deepEqual(await board(),m0.b);assert.equal(await page.evaluate(()=>ArenaMiniOyunlar.durum().moves),1);
 for(let k=0;k<2;k++){const old=legacyTap[k],drag=release[k];assert.equal(drag.delay,0);assert.equal(drag.easing,old.easing);assert.equal(drag.duration,260);assert.equal(drag.frames.length,3);assert.equal(drag.frames.at(-1).transform,old.frames.at(-1).transform);assert.equal(drag.frames[0].transform,'translate3d('+Math.round(held[k].x-drag.screen.x)+'px,'+Math.round(held[k].y-drag.screen.y)+'px,0)');}
 fs.writeFileSync(path.join(out,'animation-comparison.json'),JSON.stringify({legacyTap,newTap,drag:release},null,2));
 console.log('PASS 307 vs 311 normal tap keyframes/durations/options exactly identical; straight held group spacing preserved, exact first-video 260ms simultaneous settlement');
 // Exercise exact shared selector routes, one generic result per fresh page, and explicitly reject losses/hidden results.
 for(const selector of ['.mg-msg','.mg-big','.zq-sonuc h3','.ok-sonuc h3','.cs-sonuc h3','#at-result','#at-status','.dm-result','#sBaslik','.ppS','#ppSBaslik','.at-status']){
   await page.goto(base+'/new/fixture.html');await page.evaluate(()=>{localStorage.setItem('arenaSfx','off');window.wins=0;window.addEventListener('arena:win',()=>wins++)});
   await page.evaluate(sel=>{const parent=document.createElement('div');parent.style='position:fixed;inset:30% 10% auto;height:30px';let e=parent;if(sel.includes(' ')){const [pr,child]=sel.split(' ');parent.className=pr.slice(1);e=document.createElement(child);parent.appendChild(e)}else if(sel[0]==='#')e.id=sel.slice(1);else e.className=sel.slice(1);e.textContent='Tebrikler! Oyunu tamamladın.';document.body.appendChild(parent)},selector);
   await page.locator('.afx-banner').waitFor();assert.match(await page.locator('.afx-banner').innerText(),/Tebrikler!/);assert.equal(await page.evaluate(()=>wins),1);await page.evaluate(()=>window.dispatchEvent(new Event('arena:home')));assert.equal(await page.locator('.afx-banner').count(),0);
 }
 await page.goto(base+'/new/fixture.html');await page.evaluate(()=>{for(const [txt,hidden] of [['Bot kazandı.',false],['Rakip kazandı.',false],['Tebrikler!',true]]){const e=document.createElement('div');e.className='mg-msg';e.textContent=txt;if(hidden)e.hidden=true;document.body.appendChild(e)}});await page.waitForTimeout(300);assert.equal(await page.locator('.afx-banner').count(),0);
 await page.emulateMedia({reducedMotion:'reduce'});await start('kure');for(const [i,j] of solve(await board()))await tap(i,j);await page.locator('.mg-sort-win').waitFor();assert.equal(await page.locator('.mg-sort-win-card').evaluate(e=>getComputedStyle(e).animationName),'none');assert.equal(await page.locator('.afx-banner,.sort-win-fx').count(),0);
 for(const v of [{width:360,height:640},{width:960,height:432},{width:960,height:280},{width:432,height:960},{width:960,height:432},{width:320,height:568},{width:960,height:432}]){await page.setViewportSize(v);
    // CDP can acknowledge viewport change before Chromium has committed the new visualViewport; measure only once actual viewport reports expected dimensions.
    await page.waitForFunction(v=>{const r=document.querySelector(".mg-sort-win")?.getBoundingClientRect();return !!r&&Math.abs(innerWidth-v.width)<1&&Math.abs(innerHeight-v.height)<1&&(!visualViewport||Math.abs(visualViewport.height-v.height)<2)&&Math.abs(r.width-v.width)<2&&Math.abs(r.height-v.height)<2},v,{timeout:2000});
    const frames=await page.evaluate(async()=>{const frames=[];for(let i=0;i<5;i++){await new Promise(requestAnimationFrame);const card=document.querySelector('.mg-sort-win-card'),a=card.getBoundingClientRect(),o=document.querySelector('.mg-sort-win').getBoundingClientRect(),b=card.querySelector('button').getBoundingClientRect();frames.push({a:{x:a.x,y:a.y,w:a.width,h:a.height},o:{x:o.x,y:o.y,w:o.width,h:o.height},b:{x:b.x,y:b.y,w:b.width,h:b.height},scroll:card.scrollHeight>card.clientHeight});}return frames;});
    for(const f of frames){const r=f.a;assert(r.x>=-1&&r.y>=-1&&r.x+r.w<=v.width+1&&r.y+r.h<=v.height+1,JSON.stringify({v,f}));assert(f.o.h<=v.height+1&&f.o.y>=-1,JSON.stringify({v,f}));if(!f.scroll)assert(f.b.y>=-1&&f.b.y+f.b.h<=v.height+1,JSON.stringify({v,f}));}
    await page.locator('[data-mg="sort-next"]').scrollIntoViewIfNeeded();assert(await page.locator('[data-mg="sort-next"]').isVisible());const b=await page.locator('[data-mg="sort-next"]').boundingBox();assert(b&&b.y>=-1&&b.y+b.height<=v.height+1,JSON.stringify({v,b}));if(v.width===960&&v.height===432)await page.screenshot({path:path.join(out,'transition-landscape.png')});
  }
 assert.deepEqual(errs,[]);console.log('PASS all 12 existing generic success selectors, reject loss/hidden, close cleanup, reduced motion, 7 repeated viewport commits each 5 consecutive animation frames, next button within bounds, zero JS errors');
 }finally{await browser.close();server.close()}
}
main().catch(e=>{console.error(e);process.exit(1)});
