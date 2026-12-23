// Reklam videosu için kayıt (yalnız CI): oyunun kendi ekranı, sanal saatle kare kare. IS, OUT, STRIDE
const { chromium } = require("playwright-core"), fs = require("fs");
const OUT = process.env.OUT||"/tmp/out", IS = process.env.IS, STRIDE = +(process.env.STRIDE||1), FPS = 30;
(async () => {
  const b = await chromium.launch({channel:"chrome", args:["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});
  const temiz = /^(t_|yazi)/.test(IS), c = await b.newContext({viewport:temiz?{width:360,height:640}:{width:405,height:720}, deviceScaleFactor:temiz?3:1080/405, isMobile:true, hasTouch:true});
  const p = await c.newPage(); p.setDefaultTimeout(90000); p.on("pageerror", e=>console.log("HATA", e.message)); p.on("console", m=>{ if (m.type()==="error") console.log("KONSOL", m.text().slice(0,200)); });
  await p.route(/workers\.dev/, q=>q.abort());
  // sanal saat: sanal() çağrılınca rAF, setTimeout ve performance.now yalnız biz ilerletince akar
  await p.addInitScript(() => { const P0 = performance.now.bind(performance), R0 = window.requestAnimationFrame.bind(window), C0 = window.cancelAnimationFrame.bind(window), T0 = window.setTimeout.bind(window), K0 = window.clearTimeout.bind(window);
    let V = null, q = [], z = [], id = 1e6; window.__T0 = T0;
    performance.now = () => V===null ? P0() : V; window.requestAnimationFrame = f => { if (V===null) return R0(f); q.push([++id,f]); return id; };
    window.cancelAnimationFrame = i => { if (i<1e6) return C0(i); q = q.filter(x=>x[0]!==i); };
    window.setTimeout = (f,t,...a) => { if (V===null) return T0(f,t,...a); z.push([++id,V+(t||0),f,a]); return id; }; window.clearTimeout = i => { if (i<1e6) return K0(i); z = z.filter(x=>x[0]!==i); };
    window.sanal = () => { V = P0(); }; window.gercek = () => { V = null; for (const [,,f,a] of z) T0(f,0,...a); for (const [,f] of q) R0(f); z=[]; q=[]; };
    window.ilerle = ms => { V += ms; const s = z.filter(x=>x[1]<=V); z = z.filter(x=>x[1]>V); for (const x of s) try { x[2](...x[3]); } catch(e) { console.log('zam '+e.message); } const r = q; q = []; for (const x of r) try { x[1](V); } catch(e) { console.log('kare '+e.message); } }; });
  await p.goto("http://localhost:8080/www/"); await p.waitForSelector("#adGir"); await p.fill("#adGir","Sefer Bey"); await p.click("#adTamam"); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ UI.modalKapat(); UI.git('baskent'); P.altin=9000; P.elmas=300; for (const k of ["ok","buyruk","sancak","mehter","deli","top","boru"]) P.kartlar[k]=P.kartlar[k]||{sv:1,kopya:0}; if (window.Sahne3D) Sahne3D.sabit=true;
    window.__ses=[]; window.__k=0; const s0=Ses.sfx; Ses.sfx=a=>{ __ses.push([__k,a]); try{ s0(a); }catch(e){} }; });
  const yaz = (ad,i,d)=>fs.writeFileSync(`${OUT}/${ad}_${String(i).padStart(5,"0")}.jpg`, d);
  const savas = async (ad,o) => { // o: {c:savaş ayarı, on:hazırlık sn, n:kare, kam, guc:[[kare,kart]], birlik:[..], oran}
    await p.evaluate(({o,temiz})=>{ sanal(); P.deste.guc=["ok","buyruk"]; if (o.birlik) P.deste.birlik=o.birlik;
      Savas.baslat({ad:o.ad||"Sefer", dusman:o.dusman||"Düşman", renk:"#7a3fa8", can:9000, guc:1.55, bizCanCarpan:9, bitti(){}, ...o.c}); if ((o.kam||0)!==Sahne3D.kamMod) Sahne3D.kamera();
      if (temiz) { const v=document.getElementById("cv3"); v.style.cssText="position:fixed;inset:0;width:100vw;height:100vh;z-index:9999;display:block"; document.body.appendChild(v); }
      let a=0,n=0; window.__sur=dt=>{ const g=Savas._g(); if (!g||g.bitti) return; a+=dt; g.enerji=g.maxE; if (a>(o.sik||.55)) { a=0; Savas._yol(n%3); Savas._cikar(P.deste.birlik[n++%P.deste.birlik.length]); } if (o.oran!=null && g.dCan>g.dMax*o.oran) g.dCan=g.dMax*o.oran; };
      const t=o.on||0; Sahne3D.cizme=true; for (let i=0;i<t*30;i++) { ilerle(1000/30); __sur(1/30); } Sahne3D.cizme=false; __ses.length=0; }, {o,temiz});
    for (let i=0;i<o.n;i++) { const guc=(o.guc||[]).filter(x=>x[0]===i).map(x=>x[1]), cek=i%STRIDE===0;
      const u = await p.evaluate(({i,guc,cek,temiz,son})=>{ __k=i; Sahne3D.cizme=!cek; const g=Savas._g(); if (g&&!g.bitti) { __sur(1/30); if (guc.length) { Savas._yol(1); g.bekle&&Object.keys(g.bekle).forEach(k=>g.bekle[k]=0); g.enerji=g.maxE; guc.forEach(k=>Savas._guc(k)); } if (son===i) g.dCan=0; } ilerle(1000/30); if (!cek) return null; const v=document.getElementById("cv3"); Sahne3D.yenile(); return v.toDataURL("image/jpeg",.95); }, {i,guc,cek,temiz,son:o.son});
      if (!cek) continue; const d=Buffer.from(u.split(",")[1],"base64");
      if (temiz) { yaz(ad,i/STRIDE,d); continue; }
      await p.evaluate(async u=>{ const c=document.getElementById("cv3"); let i=document.getElementById("rkI"); if (!i) { i=new Image(); i.id="rkI"; c.parentNode.insertBefore(i,c); } i.src=u; await i.decode(); i.style.cssText=c.style.cssText; c.style.visibility="hidden"; }, u);
      yaz(ad,i/STRIDE, await p.screenshot({type:"jpeg", quality:95, timeout:60000})); await p.evaluate(()=>{ document.getElementById("cv3").style.visibility=""; }); }
    fs.writeFileSync(`${OUT}/${ad}.json`, JSON.stringify(await p.evaluate(()=>__ses))); };
  const hep=["solak","yeniceri","akinci","deli","top","boru"], bek=n=>p.waitForTimeout(n), foto=async ad=>yaz(ad,0,await p.screenshot({type:"jpeg",quality:95,timeout:60000}));
  const isler = {
    async yazi(){ await p.setViewportSize({width:1400,height:900}); const L=JSON.parse(fs.readFileSync(process.env.YAZI)); 
      await p.evaluate(()=>{ document.head.insertAdjacentHTML("beforeend","<style>html,body{background:transparent!important}#yz{position:fixed;left:0;top:0;z-index:99999;padding:60px;white-space:nowrap;font-family:Alegreya,serif;font-weight:900;line-height:1.15}#yz span{display:inline-block;padding:.04em .06em}.altin span{letter-spacing:.02em;background:linear-gradient(180deg,#fff3c4 8%,#f3cf6b 42%,#b9791f 60%,#f6da86 92%);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #3a1c08) drop-shadow(0 0 16px rgba(0,0,0,.85)) drop-shadow(0 8px 26px rgba(0,0,0,.7))}.krem span{color:#fff2d6;filter:drop-shadow(0 2px 2px #000) drop-shadow(0 0 14px rgba(0,0,0,.9)) drop-shadow(0 0 30px rgba(0,0,0,.6))}</style>"); const d=document.createElement("div"); d.id="yz"; document.body.innerHTML=""; document.body.appendChild(d); });
      await p.evaluate(()=>document.fonts.load("900 40px Alegreya","İŞĞ")); console.log("font", await p.evaluate(()=>[...document.fonts].filter(f=>f.status==="loaded").map(f=>f.family+f.weight).join()));
      for (const [id,m,px,t] of L) { await p.evaluate(([m,px,t])=>{ const d=document.getElementById("yz"); d.className=t; d.style.fontSize=px/3+"px"; d.style.padding="20px"; d.innerHTML="<span></span>"; d.firstChild.textContent=m; },[m,px,t]); await p.locator("#yz").screenshot({path:`${OUT}/y_${id}.png`,omitBackground:true}); } },
    t_kusatma:()=>savas("t_kusatma",{c:{kale:1,yil:1453,renk:"#7a3fa8"},on:9,n:170,kam:0,birlik:hep,oran:.5,guc:[[20,"buyruk"],[95,"buyruk"]]}),
    t_kusatmayakin:()=>savas("t_kusatmayakin",{c:{kale:1,yil:1453,renk:"#7a3fa8"},on:8,n:130,kam:1,birlik:hep,oran:.4,guc:[[60,"ok"]]}),
    t_meydan:()=>savas("t_meydan",{c:{yil:1300,renk:"#3a6fb0"},on:6,n:140,kam:1,birlik:["deli","akinci","yeniceri","solak"],guc:[[40,"ok"]]}),
    t_deniz:()=>savas("t_deniz",{c:{deniz:1,yil:1500,renk:"#2f6fae"},on:6,n:130,kam:1,birlik:hep,oran:.6}),
    t_tank:()=>savas("t_tank",{c:{yil:1916,renk:"#5a6a3a",bizTip:8,dusTip:8,bizRenk:"#a5161d"},on:6,n:130,kam:0,birlik:["yeniceri","solak","deli","akinci"],guc:[[8,"buyruk"],[75,"ok"]]}),
    t_fuze:()=>savas("t_fuze",{c:{yil:1950,renk:"#5a6a3a",bizTip:8,dusTip:8,bizRenk:"#a5161d"},on:6,n:110,kam:0,birlik:["yeniceri","solak","deli","akinci"],guc:[[8,"buyruk"]]}),
    t_gece:()=>savas("t_gece",{c:{kale:1,vakit:"gece",yil:1500,renk:"#c0262d",dusTip:2,bizTip:3,bizRenk:"#c8952a"},on:7,n:120,kam:0,birlik:hep,oran:.6,guc:[[20,"buyruk"]]}),
    t_fil:()=>savas("t_fil",{c:{yil:1500,renk:"#3a6fb0",bizTip:5,bizRenk:"#8a2fa8",dusTip:7},on:6,n:120,kam:1,birlik:["boru","deli","solak"]}),
    t_zafer:()=>savas("t_zafer",{c:{kale:1,yil:1453,renk:"#7a3fa8"},on:9,n:120,kam:0,birlik:hep,oran:.2,son:12}),
    u_savas:()=>savas("u_savas",{ad:"İstanbul Kuşatması",dusman:"Bizans Surları",c:{kale:1,yil:1453,renk:"#7a3fa8"},on:7,n:110,kam:0,birlik:["yeniceri","solak","deli","top"],oran:.7,guc:[[30,"buyruk"]]}),
    async u_harita(){ await p.evaluate(()=>UI.git("saltanatAna")); await bek(300); await p.evaluate(()=>Saltanat.A.cihanGir()); await p.waitForSelector("#cKap canvas"); await bek(1500);
      await p.evaluate(async()=>{ const h=Saltanat.harita; await h.hazir; h.ilGit("w_istanbul",1.1,0); h.simdi(); await h.karolar(); h.simdi(); }); await foto("u_harita_a"); await bek(300);
      await p.evaluate(()=>{ sanal(); Saltanat.harita.ilGit("w_istanbul",3.2,4200); }); for (let i=0;i<130;i++) { await p.evaluate(()=>ilerle(1000/30)); if (i%STRIDE===0) { yaz("u_harita",i/STRIDE,await p.screenshot({type:"jpeg",quality:95,timeout:60000})); } } },
    async harita(){ await p.evaluate(()=>UI.git("saltanatAna")); await bek(300); await p.evaluate(()=>Saltanat.A.cihanGir()); await p.waitForSelector("#cKap canvas"); await bek(1500);
      await p.evaluate(async()=>{ await Saltanat.harita.hazir; const k=document.querySelector("#cKap"); k.style.cssText+=";position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:9999"; document.body.appendChild(k); });
      for (let i=0;i<9;i++) { const u=await p.evaluate(async i=>{ const h=Saltanat.harita, z=.34*Math.pow(1.3,i); h.ilGit("w_istanbul",z,0); h.simdi(); await h.karolar(); h.simdi(); const cs=[...document.querySelectorAll("#cKap canvas")], a=cs[0], o=document.createElement("canvas"); o.width=1080; o.height=1920; const x=o.getContext("2d"); cs.forEach(c=>x.drawImage(c,0,0,1080,1920)); return [o.toDataURL("image/jpeg",.95), JSON.stringify({i,z:h.gor().z,n:cs.length,w:a.width,h:a.height})]; },i); console.log(u[1]); fs.writeFileSync(`${OUT}/h_${i}.jpg`,Buffer.from(u[0].split(",")[1],"base64")); } },
    async foto(){ await p.evaluate(()=>UI.git("baskent")); await bek(900); await foto("f_baskent"); await p.evaluate(()=>UI.git("kartlar")); await bek(700); await foto("f_birlik"); await p.evaluate(()=>UI.git("kartlar","guc")); await bek(700); await foto("f_guc");
      await p.evaluate(()=>UI.git("baskent")); await bek(300); await p.click('[data-a="hizli"]'); await bek(600); await foto("f_cag"); await p.evaluate(()=>{UI.modalKapat(); return Saltanat.A.cihanGir();}); await bek(2500); await foto("f_dunya");
      for (const d of ["osmanli","japonya","mali","ingiltere","bizans"]) { await p.evaluate(d=>UI.git("cihanKisi",d),d); await bek(400); await p.waitForFunction(()=>!window.Yuz||!Yuz.bekleyen(),{},{timeout:120000}).catch(()=>{}); await foto("f_kisi_"+d); }
      await p.evaluate(()=>UI.git("karakterYarat","osmanli")); await bek(900); await p.fill("#kAd","Yörük Ali"); await foto("f_yarat"); await p.click('[data-a="kariyerOnay"]'); await bek(1500); await foto("f_oyun");
      for (const s of await p.evaluate(()=>[...document.querySelectorAll('[data-a^="sSekme:"]')].map(e=>e.dataset.a.slice(7)))) { await p.evaluate(x=>Saltanat.A.sSekme(x),s); await bek(900); await foto("f_oyun_"+s); }
      await p.evaluate(()=>UI.git("saltanatAna")); await bek(700); await foto("f_sunucu"); } };
  await isler[IS](); console.log("BITTI"); await b.close();
})().catch(e=>{ console.log("DUSTU", e.message.slice(0,500)); process.exit(1); });
