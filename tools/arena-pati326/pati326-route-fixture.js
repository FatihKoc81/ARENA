// Disposable native WebView fixture; only test device, no network.
// The terrain route is traversed with actual input and game physics; enemy AI is
// excluded from route timings so these are minimums, not natural human completion times.
window.__pati326Run=function(n,run){
 const p=window.__pati(),need=(b,m)=>{if(!b)throw Error('stage '+(n+1)+': '+m)};
 const map=p.bolumUret(n),enemies=map.varlik.length,route=map.rota,goal=map.arena?map.arena.x0*16+16:map.bayrakX;
 need(map.genis>=600&&map.genis<=1000&&map.kontroller.length===3,'geometry');
 p.basla(n);p.adimla(135);
 const clear=()=>{let a=p.varlik();for(let i=a.length-1;i>=0;i--)if(a[i].t!=='boss')a.splice(i,1)};
 clear();p.tus.sag=true;p.tus.sol=false;p.tus.kos=run;p.tus.zipla=false;
 let jump=0,prev=0,stuck=0,frame=0,respawn=false;
 for(;frame<24000&&p.oyuncu().x+p.oyuncu().w<goal&&!p.durum().olum;frame++){
  let o=p.oyuncu(),next=route.find(q=>q.kind!=='run'&&q.to*16+16>o.x+o.w&&q.from*16>=o.x-2);
  if(jump>0){p.tus.zipla=true;jump--}else{p.tus.zipla=false;if(o.yer&&!o.zipBasili&&next&&next.from*16-(o.x+o.w)<=(run?20:12)&&next.from*16-(o.x+o.w)>=-2){jump=38;p.tus.zipla=true}}
  p.adimla(1);
  if(n===0&&!respawn&&p.durum().kontrolSon===map.kontroller[0]){
   // Force one fall AFTER genuinely crossing first checkpoint. Validate actual death/life/respawn path.
   const life=p.durum().can,cp=p.durum().kontrolSon;o.y=300;p.adimla(153);
   need(p.durum().can===life-1&&Math.abs(p.oyuncu().x-cp)<20&&p.durum().kontrolSon===cp,'checkpoint respawn');
   p.tus.zipla=false;p.adimla(135);clear();respawn=true;jump=0;prev=p.oyuncu().x;stuck=0;continue;
  }
  if(o.x>prev+.01){stuck=0;prev=o.x}else if(++stuck>100)break;
 }
 need(!p.durum().olum&&stuck<=100&&frame<24000,'route failed x='+p.oyuncu().x+' goal='+goal);
 need(p.durum().kontrolSon===map.kontroller[2],'all checkpoints crossed');
 p.tus.zipla=false;p.tus.sag=false;p.tus.kos=false;
 let bossHits=0;
 if(map.arena){
  // Verify all five genuine boss collision/gate paths separately from traversal timing.
  // Fixture isolates stomp collision by positioning the player above the living boss and
  // granting damage-immunity to avoid unrelated enemy projectiles; no direct HP or gate edits.
  p.tus.sag=true;p.tus.kos=true;p.adimla(32);p.tus.sag=false;p.tus.kos=false;
  const b=p.varlik().find(v=>v.t==='boss');need(b&&p.arenaBilgi().kilit,'boss gate not locked');
  const hp=b.hpMax;need(hp===3+(n>>2),'boss progression');
  for(let j=0;j<80&&b.canli;j++){
   let o=p.oyuncu();o.koruma=300;o.yildiz=0;p.tus.zipla=false;p.tus.sol=false;p.tus.sag=false;
   if(b.koruma>0){p.isinla(p.arenaBilgi().x0*16+3*16,162);p.adimla(b.koruma+1);continue}
   const before=b.hp;p.isinla(b.x+6,b.y-o.h-1);o.vy=3;p.adimla(2);
   if(b.hp<before)bossHits++;
  }
  need(!b.canli&&p.arenaBilgi().bitti&&bossHits>=hp,'boss collision/gate');
  p.isinla((p.arenaBilgi().x1-3)*16,162);p.tus.sag=true;p.tus.kos=true;
  for(let j=0;j<140&&!p.durum().bitti;j++)p.adimla(1);
  p.tus.sag=false;p.tus.kos=false;need(p.durum().bitti,'boss finish inaccessible');
 }
 // A route may stop a few pixels before finish activation; advance by actual input.
 p.tus.sag=true;p.tus.kos=run;for(let i=0;i<20&&!p.durum().bitti;i++)p.adimla(1);p.tus.sag=false;p.tus.kos=false;
 need(p.durum().bitti,'finish flag activation');
 for(let i=0;i<1600&&p.durum().durum!=='sonuc';i++)p.adimla(1);
 need(p.durum().durum==='sonuc','finish results');
 const k=JSON.parse(window.__patiFrame().localStorage.getItem('arena_super_pati')||'{}');
 need(k.acik>=Math.min(20,n+2),'unlock not saved');
 if(n<19){p.adimla(65);p.sonucGec();need(p.durum().bolum===n+1,'next stage');}
 return {stage:n+1,width:map.genis,enemies,seconds:Math.round(frame/6)/10,checkpoints:3,respawn,bossHits,unlock:k.acik};
};
