const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.env.ARENA_WEB_ROOT||'.');
const baseline=process.env.ARENA_BASELINE;
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/fixture'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><script src="/arena-oyunlar2.js"></script><script src="/'+(u.searchParams.has('base')?baseline:'arena-oyunlar4.js')+'"></script>');}
 try{const f=path.resolve(root,'.'+u.pathname);assert(f.startsWith(root+path.sep));res.setHeader('Content-Type',f.endsWith('.webp')?'image/webp':'application/javascript; charset=utf-8');res.end(await fs.readFile(f));}catch{res.writeHead(404);res.end();}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 let b;
 try{b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-background-networking']});
  const page=await b.newPage({viewport:{width:934,height:420},deviceScaleFactor:1});
  await page.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  const names=['Fatih Koç','Atacakurt'];
  const init=async (old,ns=names,turn=1,bk=0)=>{
    await page.goto(origin+'/fixture'+(old?'?base':''));
    await page.evaluate(({ns,turn,bk})=>{
      const g=ArenaOyunlar4;
      const st=g.ON.mangala.yeni();st.b=[3,3,3,3,3,3,4,4,4,3,3,3,3,6];st.sira=turn;
      g.online.ac('mangala',st,{benK:bk,adlar:ns},{hamle:i=>window.tapped=i,odaya:()=>{},rovans:()=>{}});
    },{ns,turn,bk});
    await page.locator('.mgx-k').waitFor();
  };
  const board=()=>page.locator('.mgx-k,.mgx-q,.mgx-hz').evaluateAll(els=>els.map(el=>[...['x','y','width','height'].map(k=>el.getBoundingClientRect()[k]),el.getAttribute('style')]));
  const validate=async(ns, turn, bk)=>{
    const data=await page.locator('.mgx-fit').evaluateAll(els=>els.map(el=>{
       const t=el.firstElementChild;const a=el.getBoundingClientRect(),b=t.getBoundingClientRect();
       return {text:t.textContent,ok:b.left>=a.left-.1&&b.right<=a.right+.1&&b.top>=a.top-.1&&b.bottom<=a.bottom+.1,font:parseFloat(getComputedStyle(t).fontSize)};
    }));
    assert.equal(data.length,4);assert(data.every(x=>x.ok&&x.font>=5),JSON.stringify(data));
    assert.equal(data[0].text,ns[0]);assert.equal(data[1].text,ns[1]);
    assert.equal(data[2].text,(bk<0?ns[0]:'Sen')+' 4 – 6 '+ns[1]);
    assert(data[3].text.includes(turn===1?ns[1]:'Sıra sende'));
    assert.deepEqual(await page.locator('.mgx-say').allTextContents(),['4','6']);
    assert.equal(await page.locator('.mgx-ad-plate').count(),2);
    return data;
  };
  let oldBoard;if(baseline){await init(true);oldBoard=await board();}await init(false);
  if(oldBoard)assert.deepEqual(await board(),oldBoard);
  // The existing art and production board coordinate map must stay exactly aligned.
  const boxes=await page.locator('.mgx-k,.mgx-q,.mgx-hz').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height];}));
  const [x,y,w,h]=boxes.shift();
  assert(Math.abs(w/h-1870/841)<.01);
  const expected=[],upper=[586,725,865,1010,1148,1287],lower=[557,710,861,1015,1166,1319];
  for(let i=0;i<6;i++){expected.push([upper[i]-62,349,124,72],[lower[i]-68,478,136,86]);}
  expected.push([345,368,145,180],[1385,368,135,180]);assert.equal(boxes.length,expected.length);
  expected.forEach((a,i)=>{const e=[x+a[0]*w/1870,y+a[1]*h/841,a[2]*w/1870,a[3]*h/841];e.forEach((v,j)=>assert(Math.abs(v-boxes[i][j])<.2));});
  console.log('934×420',await validate(names,1,0));
  if(process.env.MANGALA_SCREENSHOT)await page.screenshot({path:process.env.MANGALA_SCREENSHOT});
  const long=['Çağrı İbrahim Kocaoğulları','Şükran Atacakurt Özdemiroğlu'];
  await init(false,long,1,-1);console.log('934×420 long',await validate(long,1,-1));
  await page.setViewportSize({width:760,height:342});await page.waitForTimeout(100);
  console.log('760×342 long',await validate(long,1,-1));
  await init(false,['Ali <&> Koç','Atacakurt'],0,0);await validate(['Ali <&> Koç','Atacakurt'],0,0);
  await page.locator('button.mgx-q[data-i="0"]').click();assert.equal(await page.evaluate(()=>window.tapped),0);
  // Offline bot entry remains functional, same exact game state.
  await page.evaluate(()=>{ArenaOyunlar4.online.kapat();ArenaMiniOyunlar.ac('mangala');});
  assert.deepEqual(await page.locator('.mgx-ad').allTextContents(),['SEN','BOT']);
  assert.equal(await page.locator('button.mgx-q:not(:disabled)').count(),6);
  assert.deepEqual(await page.evaluate(()=>ArenaOyunlar4.durum().mg.b),[4,4,4,4,4,4,0,4,4,4,4,4,4,0]);
  console.log('PASS: real online and offline Mangala DOM, long names, scores, exact unchanged board geometry, mobile resize and genuine click.');
 }finally{if(b)await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
