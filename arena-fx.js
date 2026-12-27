/* ARENA FX — zengin ses (WebAudio), yüksek çözünürlüklü parçacık/konfeti ve animasyonlu zafer afişi.
   Bağımsız dosya: mevcut oyun kodlarına dokunmaz, sınıf değişikliklerini izleyerek tepki verir. */
(function(){"use strict";
if(window.ArenaFX)return;
var AC=null,out=null,last={};
function sfxOn(){try{if(window.Arena3D&&Arena3D.settings)return Arena3D.settings().sfxOn;return localStorage.getItem("arenaSfx")!=="off";}catch(e){return true;}}
function ctx(){if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();var comp=AC.createDynamicsCompressor();out=AC.createGain();out.gain.value=.9;out.connect(comp);comp.connect(AC.destination);}
 if(AC.state==="suspended")AC.resume();return AC;}
function tone(f,d,type,v,t0,to){var a=ctx();if(!a)return;var t=a.currentTime+(t0||0),o=a.createOscillator(),g=a.createGain();
 o.type=type||"sine";o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
 g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(v||.06,t+.012);g.gain.exponentialRampToValueAtTime(1e-4,t+d);
 o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.03);}
function noise(d,v,t0,hp){var a=ctx();if(!a)return;var n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),x=b.getChannelData(0);
 for(var i=0;i<n;i++)x[i]=(Math.random()*2-1)*(1-i/n);var s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
 s.buffer=b;f.type="highpass";f.frequency.value=hp||800;g.gain.value=v||.05;s.connect(f);f.connect(g);g.connect(out);s.start(a.currentTime+(t0||0));}
var S={
 select:function(){tone(300,.09,"sine",.07,0,720);},
 clink:function(){var k=Math.random()*200;tone(1500+k,.14,"sine",.045);tone(2300+k,.09,"sine",.02,.012);},
 pour:function(){noise(.22,.035,0,1500);tone(420,.2,"sine",.02,0,640);},
 cork:function(){tone(190,.1,"square",.04,0,90);noise(.05,.05,0,400);tone(880,.18,"triangle",.04,.06);},
 sparkle:function(){[1568,2093,2637].forEach(function(f,i){tone(f,.12,"sine",.03,i*.05);});},
 deal:function(){noise(.07,.06,0,2500);},
 dice:function(){for(var i=0;i<5;i++)noise(.04,.05,i*.07,1800);},
 chip:function(){tone(2400,.06,"triangle",.04);tone(3100,.05,"triangle",.025,.03);},
 win:function(){[523,659,784,1047,1319].forEach(function(f,i){tone(f,.34,"triangle",.06,i*.09);tone(f/2,.4,"sine",.03,i*.09);});tone(1568,.7,"sine",.05,.5);},
 error:function(){tone(170,.2,"sawtooth",.04,0,110);}
};
function play(n){if(!sfxOn())return;try{S[n]&&S[n]();}catch(e){}}
function throttle(k,ms){var t=Date.now();if(last[k]&&t-last[k]<ms)return false;last[k]=t;return true;}

/* ---- Parçacıklar: cihaz piksel oranında (en çok 3x) keskin canvas ---- */
var cv=null,cx=null,P=[],run=false,dpr=1;
function canvas(){if(cv)return cv;cv=document.createElement("canvas");cv.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000";
 document.body.appendChild(cv);cx=cv.getContext("2d");resize();window.addEventListener("resize",resize);return cv;}
function resize(){if(!cv)return;dpr=Math.min(window.devicePixelRatio||1,3);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;}
function star(c,r,rot){c.beginPath();for(var i=0;i<10;i++){var a=rot+i*Math.PI/5,q=i%2?r*.45:r;c.lineTo(Math.cos(a)*q,Math.sin(a)*q);}c.closePath();c.fill();}
function reduced(){return !!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);}
function burst(x,y,n,cols,o){if(reduced())return;o=o||{};canvas();for(var i=0;i<n;i++){var a=Math.random()*6.283,s=(o.speed||5)*(.3+Math.random());
 P.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.up||0),g:o.g==null?.18:o.g,r:(o.size||5)*(.5+Math.random()),c:cols[i%cols.length],l:0,m:o.life||60+Math.random()*30,rot:Math.random()*6,vr:(Math.random()-.5)*.3,st:o.star?1:0});}
 if(!run){run=true;requestAnimationFrame(tick);}}
function tick(){cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);cx.scale(dpr,dpr);
 P=P.filter(function(p){p.l++;p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;if(p.l>p.m)return false;
  cx.globalAlpha=Math.max(0,1-p.l/p.m);cx.fillStyle=p.c;cx.shadowColor=p.c;cx.shadowBlur=8;
  cx.save();cx.translate(p.x,p.y);if(p.st)star(cx,p.r*1.6,p.rot);else{cx.rotate(p.rot);cx.fillRect(-p.r,-p.r*.5,p.r*2,p.r);}cx.restore();return true;});
 if(P.length)requestAnimationFrame(tick);else{run=false;cx.clearRect(0,0,cv.width,cv.height);}}
var GOLD=["#ffd45e","#fff0ae","#ffb02e","#ffffff"],RAIN=["#ff4d6d","#ffd45e","#4dd2ff","#7dff9b","#c58bff","#ff9a3d"];

/* ---- Sade, Türkçe zafer bildirimi: oyun kendi sonuç kartını gösteriyorsa ikinci kart yok. ---- */
function css(){if(document.getElementById("arenaFxCss"))return;var s=document.createElement("style");s.id="arenaFxCss";
 s.textContent=`@keyframes afxEnter{from{opacity:0;transform:translate(-50%,-8px) scale(.98)}to{opacity:1;transform:translate(-50%,0) scale(1)}}@keyframes afxExit{to{opacity:0;transform:translate(-50%,-6px)}}@keyframes afxCheck{from{stroke-dashoffset:30}to{stroke-dashoffset:0}}
 .afx-banner{position:fixed;left:50%;top:max(85px,16%,env(safe-area-inset-top));z-index:2147483001;display:flex;align-items:center;gap:13px;max-width:calc(100% - 26px);padding:13px 20px 13px 14px;box-sizing:border-box;border-radius:19px;background:linear-gradient(145deg,#2b414c,#1b2b36);border:1px solid #60877e;box-shadow:0 9px 28px #0008;color:#f4fbfa;font:850 20px/1.15 system-ui,sans-serif;letter-spacing:-.025em;pointer-events:none;animation:afxEnter .28s ease-out both,afxExit .22s 1.1s forwards}
 .afx-banner-symbol{width:43px;height:43px;flex:none;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 30% 20%,#39877d,#1d5550);box-shadow:0 0 0 3px #83e7c91c}
 .afx-banner-symbol svg{width:31px;height:31px;stroke:#b6fbe6;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.afx-banner-symbol path{stroke-width:3.5;stroke-dasharray:30;animation:afxCheck .28s .08s ease-out both}
 .afx-banner-copy{display:grid;gap:3px}.afx-banner-copy small{font:700 10px/1 system-ui,sans-serif;letter-spacing:.12em;color:#a0d9cd}
 #arenaMiniGames .mg-sort-tube{transition:transform .2s cubic-bezier(.2,.9,.3,1.3),filter .2s}#arenaMiniGames .mg-ball{will-change:transform}
 #arenaMiniGames .mg-btn:active,#arena-table-modal button:active{transform:scale(.94)}
 @media(max-height:500px){.afx-banner{top:10px;padding:8px 16px 8px 10px;font-size:17px}.afx-banner-symbol{width:33px;height:33px}.afx-banner-symbol svg{width:25px;height:25px}}
 @media(prefers-reduced-motion:reduce){.afx-banner,.afx-banner-symbol path{animation:none!important}}
 `;
 document.head.appendChild(s);}
var bannerNode=null,bannerTimer=0;
function clearBanner(){clearTimeout(bannerTimer);if(bannerNode)bannerNode.remove();bannerNode=null;}
function banner(txt){css();clearBanner();var b=document.createElement("div");b.className="afx-banner";b.setAttribute("role","status");b.setAttribute("aria-live","polite");
 b.innerHTML='<span class="afx-banner-symbol" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="13"/><path d="m10 16 4 4 8-9"/></svg></span><span class="afx-banner-copy"><small>BAŞARI</small><span></span></span>';
 b.querySelector(".afx-banner-copy span").textContent=txt||"Tebrikler!";document.body.appendChild(b);bannerNode=b;bannerTimer=setTimeout(function(){clearBanner();},1420);}
function ownedPanel(){var e=document.querySelector("#arenaMiniGames.open .mg-sort-win");return !!(e&&e.isConnected&&e.getClientRects().length);}
function win(options){options=options||{};if(options.owned||ownedPanel())clearBanner();if(!throttle("win",2500))return;try{dispatchEvent(new CustomEvent("arena:win"));}catch(e){}play("win");
 if(!options.owned&&!ownedPanel())banner("Tebrikler!");
 if(navigator.vibrate&&!reduced())try{navigator.vibrate([30,40,60]);}catch(e){}}
window.addEventListener("arena:home",clearBanner);
document.addEventListener("anasayfa",clearBanner, true);

/* ---- Mevcut oyunlara bağlanma (DOM değişikliklerini izle) ---- */
function center(el){var r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2];}
new MutationObserver(function(list){list.forEach(function(m){
 if(m.type==="attributes"){var t=m.target;if(!t.classList)return;
  if(t.classList.contains("sort-land")&&throttle("land",70)){play("clink");var c=center(t);burst(c[0],c[1]+10,6,GOLD,{speed:2.5,size:2.5,life:28,g:.05});}
  else if(t.classList.contains("sel")&&t.classList.contains("mg-sort-tube")&&throttle("sel",80))play("select");
  else if(t.classList.contains("hint")&&throttle("hint",300))play("sparkle");}
 else m.addedNodes.forEach(function(n){if(n.nodeType!==1)return;
  if(n.matches&&(n.matches(".mg-sort-win")||n.querySelector&&n.querySelector(".mg-sort-win")))win({owned:true});
  else if(n.classList&&n.classList.contains("sort-fx")&&throttle("fx",120))play("pour");});});
}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});

/* ---- Dokunma: altın kıvılcım + masa oyunlarında kart/zar/fiş sesi ---- */
document.addEventListener("pointerdown",function(e){var t=e.target.closest&&e.target.closest("button,.mg-btn,[data-mg],.at-btn,.aw-card,[data-game]");if(!t)return;
 ctx();if(!t.closest(".mg-sort-screen"))burst(e.clientX,e.clientY,7,GOLD,{speed:3,size:3,life:26,g:.08,star:1}); // Renk oyunlarında topların üstüne yıldız saçılmasın (topu bulanık gösteriyordu)
 if(t.closest("#arena-table-modal")){var s=(t.textContent||"").toLowerCase();play(/zar|roll/.test(s)?"dice":/bahis|bet|raise|call|fiş|chip/.test(s)?"chip":"deal");}},true);

/* ---- Tüm oyunlarda kazanma: görünür kazanma mesajı çıkınca konfeti + zafer sesi (24 Kasım 2026) ---- */
var ZAFER=/kazand[ıi]n|tebrikler|yeni rekor|tamamlad[ıi]n|b[üu]y[üu]k [öo]d[üu]l|elini bitirdin|kelimeyi .* buldun/i;
var ZAFER_SEC=".mg-msg,.mg-big,.zq-sonuc h3,.ok-sonuc h3,.cs-sonuc h3,#at-result,#at-status,.dm-result,#sBaslik,.ppS,#ppSBaslik,.at-status";
var sonZafer="",sonZaferT=0;
function zaferKontrol(){if(ownedPanel())return;var t=Date.now();if(t-sonZaferT<2500)return;var els=document.querySelectorAll(ZAFER_SEC);
 for(var i=0;i<els.length;i++){var e=els[i];if(!e.isConnected||!e.getClientRects().length||getComputedStyle(e).visibility==="hidden"||(!e.offsetParent&&getComputedStyle(e).position!=="fixed"))continue;var x=(e.textContent||"").trim();
  if(x&&ZAFER.test(x)&&!/bot .*kazand|rakip .*kazand|kazandı$/i.test(x)){var k=x.slice(0,80);if(k===sonZafer&&t-sonZaferT<15000)return;sonZafer=k;sonZaferT=t;win();return;}}}
var zT=0;new MutationObserver(function(){clearTimeout(zT);zT=setTimeout(zaferKontrol,120);}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
window.ArenaFX={play:play,burst:burst,banner:banner,win:win};
})();
