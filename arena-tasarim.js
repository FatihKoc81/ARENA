/* ARENA ana ekran — sahibinin onayladığı tasarım (2026-11-25).
   Görseller assets/tasarim/ içinde; yazılar ve sayılar gerçek verilerden gelir.
   Oyun açma, kategori, profil ve günlük görev mantığı menu.js (window.ArenaHub) üzerinden çalışır. */
(function(){
'use strict';
if(window.ArenaTasarim)return;
var H=window.ArenaHub,ana=document.getElementById('ana'),hub=document.getElementById('arenaHubHome');
if(!H||!ana||!hub){console.warn('ARENA tasarım: ana ekran bulunamadı');return;}
var A='assets/tasarim/';
function u(n){return 'calc('+n+'*var(--u))';}
function ux(n){return 'calc('+n+'*var(--ux))';}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

/* Kategori kartları: tasarımdaki 3×3 ızgara (tuval koordinatları). */
/* 4 kategori (2026-11-27): 2×2 ızgara, kategoriler4.webp ile aynı koordinatlar. */
var KAT=[
 {id:'bilgi',ad:'Bilgi<br>Oyunları'},{id:'kart',ad:'Taktik<br>Oyunları'},
 {id:'strateji',ad:'Strateji<br>Oyunları'},{id:'masa',ad:'Masa<br>Oyunları'}];
var KISA=[{k:'reward',ad:'Günlük<br>Ödül',x:[35,185]},{k:'tasks',ad:'Günlük<br>Görev',x:[215,358]},{k:'achievements',ad:'Başarılar',x:[388,530]},
 {k:'season',ad:'Sezon<br>Pass',x:[562,703]},{k:'market',ad:'Market',x:[734,878]},{k:'chest',ad:'Sandık',x:[905,1048]}];
var KISA_AD={reward:'Günlük Ödül',tasks:'Günlük Görevler',achievements:'Başarılar',season:'Sezon Pass',market:'Market',chest:'Sandık'};
var ONE=[{id:'milyoner',ad:'Trilyoner'},{id:'okey',ad:'Okey'},{id:'yuzbir',ad:'101 Okey'},{id:'canliSalon',ad:'Tavla'},{id:'miniSudoku',ad:'Sudoku'},{id:'satranc',ad:'Satranç'}];

function sayi(id){var c=H.cats.filter(function(x){return x.id===id;})[0];if(!c)return 0;try{return parseInt(H.categoryCount(c),10)||0;}catch(_){return 0;}}
function toplam(){return KAT.reduce(function(t,k){return t+sayi(k.id);},0);}

function slaytlar(){
 return [
  {b1:toplam()+' OYUN',b2:'TEK PLATFORMDA!',a1:'Bilgi • Taktik • Strateji',a2:'Masa Oyunları ve Daha Fazlası...',cta:'Tüm Oyunları Keşfet',git:'tum'},
  {b1:'CANLI SALON',b2:'ÇEVRİMİÇİ TAVLA',a1:'Oda kur, kodu paylaş, arkadaşınla',a2:'aynı masada oyna.',cta:'Masaya Otur',git:'canliSalon'},
  {b1:'TRİLYONER',b2:'15 SORU · BÜYÜK ÖDÜL',a1:'Jokerlerini akıllıca kullan,',a2:'zirveye sen çık.',cta:'Hemen Başla',git:'milyoner'}];
}

var root=document.createElement('div');root.id='azHome';
function build(){
 var h='';
 h+='<div class="az-hero-ust"></div>';h+='<img class="az-art az-hero" src="'+A+'hero2.webp?v=1" alt="ARENA Oyun Platformu" decoding="async" fetchpriority="high">';
 h+='<button class="az-hs-menu" data-az="menu" aria-label="Menü"></button>';
 h+='<button class="az-hs-bell" data-az="notifications" aria-label="Bildirimler"><span class="az-rozet" id="azRozet"></span></button>';
 h+='<button class="az-hs-gear" data-az="settings" aria-label="Ayarlar"></button>';
 h+='<img class="az-art az-profil" src="'+A+'profil.webp" alt="" decoding="async">';
 h+='<div id="arAvatar" data-az="profile"><span class="ar-guest-avatar">👤</span></div>';
 h+='<button class="az-hs-profil" data-az="profile" aria-label="Profil"></button>';
 h+='<div class="az-t az-ad"><span id="arPlayerName">Misafir</span><span class="az-yildiz">★</span><button id="arLoginState" data-az="login" type="button">Giriş yap</button></div>';
 h+='<div class="az-t" id="arLevel">Seviye 1</div><div class="az-t" id="arXp">0 / 1.000 XP</div><div class="az-xpbar"><i id="arXpBar"></i></div>';
 h+='<button class="az-hs-lig" data-az="league" aria-label="Altın Lig sıralaması"></button>';
 h+='<div class="az-t" id="arGold">100</div><div class="az-t" id="arLives">3 / 3</div>';
 h+='<button class="az-hs-altin" data-az="market" aria-label="Altın"></button><button class="az-hs-can" data-az="lives" aria-label="Can"></button>';
 h+='<img class="az-art az-kisayol" src="'+A+'kisayol.webp" alt="" decoding="async">';
 KISA.forEach(function(s){h+='<button class="az-short az-press" data-az="'+s.k+'" style="left:'+ux(s.x[0])+';width:'+ux(s.x[1]-s.x[0])+'"><span class="az-t">'+s.ad+'</span></button>';});
 h+='<div class="az-afis" role="region" aria-roledescription="carousel" aria-label="Öne çıkanlar"><div class="az-afis-ray" id="azRay"></div></div><div class="az-noktalar" id="azNokta"></div>';
 /* sahip 2026-12-16: kategori bölümü ana sayfadan tamamen kaldırıldı */
 h+='<img class="az-art az-onebaslik" src="'+A+'one-cikan-baslik.webp" alt="Öne Çıkan Oyunlar" decoding="async">';
 h+='<button class="az-hs-tumu" data-az="tum" aria-label="Tümünü gör"></button>';
 h+='<button class="az-ok az-ok-sol az-press" data-az="onceki" aria-label="Önceki"><img src="'+A+'ok-sol.webp" alt=""></button>';
 h+='<div class="az-one"><div class="az-one-ray" id="azOne">';
 ONE.forEach(function(o,i){h+='<button class="az-tile az-press" style="position:relative" data-az-oyun="'+o.id+'"><img src="'+A+'one-'+(i+1)+'.webp" alt="" decoding="async"><span class="az-t">'+esc(o.ad)+'</span></button>';});
 h+='</div></div>';
 h+='<button class="az-ok az-ok-sag az-press" data-az="sonraki" aria-label="Sonraki"><img src="'+A+'ok-sag.webp" alt=""></button>';
 h+='<img class="az-art az-gorev" src="'+A+'gorev.webp" alt="" decoding="async">';
 h+='<div class="az-t" id="azGorevMetin">3 farklı oyun oyna.</div><div class="az-t" id="azGorevSay">0 / 3</div><div class="az-gbar"><i id="azGorevBar"></i></div><div class="az-t" id="azGorevOdul">+150</div>';
 h+='<img class="az-art az-zemin" src="'+A+'zemin.webp" alt="" decoding="async">';
 root.innerHTML=h;
}

/* menu.js profil alanlarını kimlikleriyle günceller: eski (gizli) kopyalardan kimlikleri kaldır. */
['arAvatar','arPlayerName','arLoginState','arLevel','arXp','arXpBar','arGold','arLives'].forEach(function(id){
 var old=document.getElementById(id);if(old){old.removeAttribute('id');}
});
build();
ana.insertBefore(root,hub);

var nav=document.createElement('nav');nav.id='azNav';nav.setAttribute('aria-label','ARENA alt menü');
nav.innerHTML='<div class="az-nav-ic"><img src="'+A+'gezinme5.webp?v=20261223-nav" alt="" decoding="async">'+
 '<img data-az-nav-center="tip" src="'+A+'gezinme5.webp?v=20261223-nav" alt="" aria-hidden="true" decoding="async" style="clip-path:inset(24.342105% 25.370370% 73.684211% 64.074074%);transform:translateY(calc(4*var(--u)))">'+
 '<img data-az-nav-center="league" src="'+A+'gezinme5.webp?v=20261223-nav" alt="" aria-hidden="true" decoding="async" style="clip-path:inset(24.342105% 65.740741% 33.881579% 22.592593%);transform:translateY(calc(8*var(--u)));mask-image:linear-gradient(to bottom,transparent 24.013158%,black 24.671053%,black 65.460526%,transparent 66.118421%)">'+
 '<img data-az-nav-center="challenge" src="'+A+'gezinme5.webp?v=20261223-nav" alt="" aria-hidden="true" decoding="async" style="clip-path:inset(24.342105% 25.370370% 33.881579% 64.074074%);transform:translateY(calc(8*var(--u)));mask-image:linear-gradient(to bottom,transparent 24.013158%,black 24.671053%,black 65.460526%,transparent 66.118421%)">'+
 '<img data-az-nav-center="friends" src="'+A+'gezinme5.webp?v=20261223-nav" alt="" aria-hidden="true" decoding="async" style="clip-path:inset(24.671053% 5.277778% 33.881579% 81.018519%);transform:translateY(calc(8*var(--u)));mask-image:linear-gradient(to bottom,transparent 24.013158%,black 24.671053%,black 65.460526%,transparent 66.118421%)">'+
 '<img data-az-nav-icon="league" src="'+A+'gezinme5.webp?v=20261223-nav" alt="" aria-hidden="true" decoding="async" style="clip-path:inset(24.671053% 66.018519% 49.013158% 23.055556%);transform-origin:28.518519% 37.828947%;transform:translateY(calc(8*var(--u))) scale(1.14);-webkit-mask-image:linear-gradient(to right,transparent 23.055556%,black 23.333333%,black 33.703704%,transparent 33.981481%),linear-gradient(to bottom,transparent 24.671053%,black 25.657895%,black 50.000000%,transparent 50.986842%);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent 23.055556%,black 23.333333%,black 33.703704%,transparent 33.981481%),linear-gradient(to bottom,transparent 24.671053%,black 25.657895%,black 50.000000%,transparent 50.986842%);mask-composite:intersect">'+
 '<img data-az-nav-icon="challenge" src="'+A+'gezinme5.webp?v=20261223-nav" alt="" aria-hidden="true" decoding="async" style="clip-path:inset(24.671053% 26.296296% 48.355263% 64.722222%);transform-origin:69.212963% 38.157895%;transform:translateY(calc(8*var(--u))) scale(1.12);-webkit-mask-image:linear-gradient(to right,transparent 64.722222%,black 65.000000%,black 73.425926%,transparent 73.703704%),linear-gradient(to bottom,transparent 24.671053%,black 25.657895%,black 50.657895%,transparent 51.644737%);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent 64.722222%,black 65.000000%,black 73.425926%,transparent 73.703704%),linear-gradient(to bottom,transparent 24.671053%,black 25.657895%,black 50.657895%,transparent 51.644737%);mask-composite:intersect">'+
 '<img data-az-nav-icon="friends" src="'+A+'gezinme5.webp?v=20261223-nav" alt="" aria-hidden="true" decoding="async" style="clip-path:inset(25.986842% 7.037037% 49.671053% 82.777778%);transform-origin:87.870370% 38.157895%;transform:translateY(calc(8*var(--u))) scale(1.14);-webkit-mask-image:linear-gradient(to right,transparent 82.777778%,black 83.055556%,black 92.685185%,transparent 92.962963%),linear-gradient(to bottom,transparent 25.986842%,black 26.973684%,black 49.342105%,transparent 50.328947%);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent 82.777778%,black 83.055556%,black 92.685185%,transparent 92.962963%),linear-gradient(to bottom,transparent 25.986842%,black 26.973684%,black 49.342105%,transparent 50.328947%);mask-composite:intersect">'+

 '<button data-az-nav="home" aria-label="Ana Sayfa"></button><button data-az-nav="league" aria-label="Lig"></button>'+
 '<button class="az-oyna" data-az-nav="play" aria-label="Hemen Oyna"></button><button data-az-nav="challenge" aria-label="Meydan Oku"></button>'+
 '<button data-az-nav="friends" aria-label="Arkadaşlar"></button></div>';
document.body.appendChild(nav);

/* Durum: ana ekran mı, kategori listesi mi, oyun mu? */
var css=document.createElement('style');css.id='azKontrol';
css.textContent=
 'html.az-on #arenaNeonNav{display:none!important}'+
 'html.az-home body{padding-top:env(safe-area-inset-top)!important;padding-bottom:calc(304*var(--az-u) + env(safe-area-inset-bottom))!important;background:#04060d!important}'+
 'html.az-home body>h1{display:none!important}'+
 'html.az-home.az-on body #ana#ana{position:relative!important;inset:auto!important;top:auto!important;left:auto!important;right:auto!important;bottom:auto!important;transform:none!important;'+
 'width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;padding:0!important;max-width:none!important;margin:0!important;border:0!important;background:transparent!important;box-shadow:none!important;display:block!important}'+
 'html.az-home.az-on body #ana#ana>#arenaHubHome,html.az-home.az-on body #ana#ana>#arenaHubCategory{display:none!important}'+
 'html.az-nav.az-on:not(.az-home) body{padding-bottom:calc(304*var(--az-u) + env(safe-area-inset-bottom))!important}'+
 'html.az-on body #ana#ana #arenaHubHome#arenaHubHome>*:not(.ar-categories){display:none!important}';
document.head.appendChild(css);
document.documentElement.classList.add('az-on');

function panel(){return hub.querySelector('.ar-categories');}
function gorunur(el){return !!(el&&!el.hidden&&!el.classList.contains('hidden')&&el.getClientRects().length);}
var sonDurum='';
function senk(){
 var d=document.documentElement,anaAcik=!ana.classList.contains('hidden')&&getComputedStyle(ana).display!=='none';
 var p=panel(),katAcik=!!(p&&p.classList.contains('is-open')),view=document.getElementById('arenaHubCategory'),viewAcik=!!(view&&!view.hidden);
 var evde=anaAcik&&!katAcik&&!viewAcik&&!hub.hidden;
 var durum=(evde?'h':'')+(anaAcik?'n':'');
 if(durum===sonDurum)return;sonDurum=durum;
 d.classList.toggle('az-home',evde);d.classList.toggle('az-nav',anaAcik);
 if(evde){guncelle();}
}
var bekle=0;function planla(){if(bekle)return;bekle=requestAnimationFrame(function(){bekle=0;senk();});}
try{new MutationObserver(planla).observe(document.body,{attributes:true,subtree:true,attributeFilter:['class','hidden','style']});}catch(_){}
document.addEventListener('visibilitychange',planla);

/* Günlük görev: menu.js'in sayacı ile aynı kayıt (3 farklı oyun → +150 altın, menu.js verir). */
function gorev(){
 var t=new Date(),key='arenaDailyGames_'+t.getFullYear()+'-'+(t.getMonth()+1)+'-'+t.getDate(),data={games:[]};
 try{data=JSON.parse(localStorage.getItem(key)||'null')||data;}catch(_){}
 var n=Math.min(3,(data.games||[]).length),bitti=n>=3;
 var el=function(id){return document.getElementById(id);};
 el('azGorevSay').textContent=n+' / 3';
 el('azGorevBar').style.width=(n/3*100)+'%';
 el('azGorevMetin').textContent=bitti?'Görev tamamlandı, 150 altın kazandın!':'3 farklı oyun oyna.';
 var o=el('azGorevOdul');o.textContent=bitti?'✓ Alındı':'+150';o.classList.toggle('tamam',bitti);
}
function sayilar(){
 KAT.forEach(function(k){var s=root.querySelector('[data-az-say="'+k.id+'"]');if(s)s.textContent='('+sayi(k.id)+' Oyun)';});
 var b=root.querySelector('.az-slayt[data-i="0"] .az-b1');if(b)b.textContent=toplam()+' OYUN';
}
function temizle(){root.querySelectorAll('button').forEach(function(b){b.style.removeProperty('background');b.style.removeProperty('color');});}
window.addEventListener('load',function(){setTimeout(temizle,0);});
function guncelle(){try{temizle();sayilar();gorev();H.profile();izKur();izSigdir();}catch(e){console.warn('ARENA tasarım güncelleme:',e);}}

/* Afiş karuseli */
var ray=root.querySelector('#azRay'),nokta=root.querySelector('#azNokta'),sl=slaytlar(),aktif=0,zaman=0;
ray.innerHTML=sl.map(function(s,i){return '<div class="az-slayt" data-i="'+i+'"'+(i?' aria-hidden="true"':'')+'><img class="az-art" src="'+A+'afis.webp" alt="" decoding="async">'+
 '<span class="az-t az-baslik az-b1">'+esc(s.b1)+'</span><span class="az-t az-baslik az-b2'+(s.b2.length>15?' az-uzun':'')+'">'+esc(s.b2)+'</span>'+
 '<span class="az-t az-alt az-a1">'+esc(s.a1)+'</span><span class="az-t az-alt az-a2">'+esc(s.a2)+'</span>'+
 '<button class="az-cta az-press" data-az-git="'+s.git+'"'+(i?' tabindex="-1"':'')+'>'+esc(s.cta)+' ›</button></div>';}).join('');
nokta.innerHTML=sl.map(function(_,i){return '<button data-az-nokta="'+i+'" aria-label="'+(i+1)+'. afiş"'+(i?'':' class="on"')+'></button>';}).join('');
var azHareket=false;try{azHareket=window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(_){}
function git(i){aktif=(i+sl.length)%sl.length;ray.style.transform='translateX('+(-100*aktif)+'%)';
 nokta.querySelectorAll('button').forEach(function(b,j){b.classList.toggle('on',j===aktif);});
 ray.querySelectorAll('.az-slayt').forEach(function(s,j){s.setAttribute('aria-hidden',j===aktif?'false':'true');var c=s.querySelector('button');if(c)c.tabIndex=j===aktif?0:-1;});
 otomatik();}
function otomatik(){clearTimeout(zaman);if(azHareket)return;zaman=setTimeout(function(){if(document.documentElement.classList.contains('az-home')&&!document.hidden)git(aktif+1);else otomatik();},6000);}
otomatik();
(function(){var x0=null,y0=0,af=root.querySelector('.az-afis');
 af.addEventListener('touchstart',function(e){var t=e.touches[0];x0=t.clientX;y0=t.clientY;},{passive:true});
 af.addEventListener('touchend',function(e){if(x0===null)return;var t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){git(aktif+(dx<0?1:-1));af.dataset.kaydi='1';setTimeout(function(){delete af.dataset.kaydi;},350);}},{passive:true});})();

/* Öne çıkanlar: oklar listeyi döndürür. */
var one=root.querySelector('#azOne');
function dondur(yon){if(yon>0)one.appendChild(one.firstElementChild);else one.insertBefore(one.lastElementChild,one.firstElementChild);}

function eveDon(){var p=panel();if(p&&p.classList.contains('is-open'))H.restoreCategories();H.goHome();}
function oyna(id){try{localStorage.setItem('azSonOyun',id);}catch(_){}if(window.ArenaOyunGiris&&ArenaOyunGiris.var(id)&&ArenaOyunGiris.ac(id))return;/* sahip 2026-12-16: oyun giriş ekranı */H.launchGame(id);}
function sonOyun(){var id='milyoner';try{id=localStorage.getItem('azSonOyun')||id;}catch(_){}if(!H.defs[id])id='milyoner';return id;}
/* Can is a starting per-game capacity, never a second wallet or a paid grant. */
function canPaneli(){
 var E=window.Ekonomi, n=window.arenaCanSiniri();
 if(!E||typeof E.sor!=='function')return;
 var msg='<b>❤️ '+n+' / '+n+' başlangıç canı</b><br>'+(n===2?'Misafir: her yeni Trilyoner bölümünde 2 can. Google hesabıyla girişte 3 can.':'Google hesabı: her yeni Trilyoner bölümünde 3 can.')+
 '<br><br>Oyunda her yanlış cevap 1 can düşürür. Can bitince mevcut oyun içi devam seçenekleri açılır: 50 oyun altınıyla yeniden devam et veya uygun reklam gerçekten tamamlanırsa +1 can kazan. Üç bölüm tamamladığında sonraki bölüme +1 bonus can gelir. Burada bakiye veya ödeme değişmez.';
 var ops=[{t:'Trilyoner oyna',f:function(){oyna('milyoner');}}];
 if(n===2)ops.push({t:'Google ile giriş yap',f:function(){if(window.ArenaAuth&&window.ArenaAuth.ac)window.ArenaAuth.ac();else H.account();}});
 ops.push({t:'Kapat',c:'gri',f:function(){}});
 E.sor('Can ❤️',msg,ops);
}
function eylem(k){
 if(k==='menu'){if(typeof window.arenaOpenMenu==='function')window.arenaOpenMenu();return;}
 if(k==='settings')return window.ArenaGamepadSettings.open();if(k==='profile'||k==='login')return H.account();
 if(k==='notifications'){if(window.ArenaOda)return window.ArenaOda.davetler();return H.soon('Bildirimler');}
 if(k==='league')return H.league();
 if(k==='tum')return;
 if(k==='onceki')return dondur(-1);
 if(k==='sonraki')return dondur(1);
 if(k==='market'&&window.Ekonomi&&typeof Ekonomi.dukkan==='function')return Ekonomi.dukkan();
 if(k==='lives')return canPaneli();
 return H.soon(KISA_AD[k]||'ARENA');
}
root.addEventListener('click',function(e){
 var b=e.target.closest('button,[data-az]');if(!b||!root.contains(b))return;
 var af=root.querySelector('.az-afis');if(af.dataset.kaydi&&af.contains(b))return;
 e.preventDefault();
 if(b.dataset.azOyun)return oyna(b.dataset.azOyun);
 if(b.dataset.azNokta)return git(+b.dataset.azNokta);
 if(b.dataset.azGit){var g=b.dataset.azGit;return g==='tum'?window.scrollTo(0,0):oyna(g);}
 if(b.dataset.az)return eylem(b.dataset.az);
});
nav.addEventListener('click',function(e){
 var b=e.target.closest('[data-az-nav]');if(!b)return;e.preventDefault();var k=b.dataset.azNav;
 if(k==='home'){eveDon();window.scrollTo(0,0);return;}
 if(k==='games'){eveDon();window.scrollTo(0,0);return;}
 if(k==='play'){if(window.ArenaQuickMatch)return window.ArenaQuickMatch.play(b);return window.Ekonomi&&Ekonomi.sor?Ekonomi.sor('Hemen Oyna','Eşleşme verilerine şu anda ulaşılamıyor.',[{t:'Tamam',c:'gri',f:function(){}}]):alert('Eşleşme verilerine şu anda ulaşılamıyor.');}
 if(k==='league')return H.league();
 if(k==='challenge')return H.challenge();
 if(k==='friends'){if(window.ArenaArkadas)return window.ArenaArkadas.panel();if(window.ArenaOda)return window.ArenaOda.ac();return H.soon('Arkadaşlar');}
 if(k==='profile')return H.account();
});
window.addEventListener('arena:game-start',function(e){var id=e.detail&&e.detail.id;if(id&&H.defs[id]){try{localStorage.setItem('azSonOyun',id);}catch(_){}}setTimeout(gorev,0);});
window.addEventListener('arena:game-close',function(){setTimeout(guncelle,0);});
if(window.Puan&&typeof window.Puan.degisti==='function'){try{window.Puan.degisti(function(){H.profile();});}catch(_){}}


/* Sahip 2026-12-15 yeni tasarım: kategoriler yok; profil şeridinin altında 4×5 neon oyun kutuları, oklar ve noktalarla yan sayfalar. */
var IZ_SIRA=['bilardo','mangala','kuleZipla','passaparola','snake','tetrisPro','miniSudoku','okbulmaca','milyoner','colorSort','matchTriple','satranc','checkers','superPati','tankBattleCity','batak','canliSalon','okey','yuzbir','kartParti'];
var IZ_AD={snake:'Yılan Oyunu',milyoner:'Trilyoner',yuzbir:'101 Okey',canliSalon:'Tavla',miniSudoku:'Sudoku',matBulmaca:'Sayı Bulmaca',diniMilyoner:'Dini İmtihan',passaparola:'LexiLoop'};
var IZ_ONE={milyoner:1,okey:2,yuzbir:3,canliSalon:4,miniSudoku:5};
var IZ_KAT={bilgi:'knowledge',kart:'colors',strateji:'logic',masa:'table'};
var IZ_SVG=['kuleZipla','renkYolu','kartParti','bilardo','mangala','ballSort','batak','canliSalon','carJam','checkers','colorSort','connectFour','islem','kelime','kumblok','liquidSort','matchTriple','memory','minesweeper','miniSudoku','nonogram','okbulmaca','okey','passaparola','reflexTap','rotasyon','satranc','snake','solitaire','superPati','tankBattleCity','tetrisPro','wordle','yuzbir'];
var IZ_3D=['ballSort','batak','bilgiDuellosu','blokKaydir','canliSalon','carJam','checkers','colorSort','diniMilyoner','hizliKarar','islem','kelime','kumblok','liquidSort','matBulmaca','matchTriple','memory','milyoner','miniSudoku','okbulmaca','okey','passaparola','reflexTap','renkBlok','rotasyon','satranc','snake','solitaire','superPati','tankBattleCity','tetrisPro','yapboz','yuzbir'];
var IZ_REF={yuzbir:1,okey:1,blokKaydir:1,passaparola:1,rotasyon:1,islem:1,tankBattleCity:1,superPati:1,okbulmaca:1,solitaire:1,batak:1,checkers:1,satranc:1,yapboz:1,hizliKarar:1,milyoner:1,canliSalon:1,miniSudoku:1,tetrisPro:1,colorSort:1,memory:1,matchTriple:1,snake:1,matBulmaca:1};
var IZ_TAM={bilardo:1,mangala:1,kartParti:1};
var IZ_RENK=['mor','kirmizi','turuncu','kirmizi','kirmizi','mavi','mor','camgobegi','mor','turuncu','mor','camgobegi','mor','camgobegi','mor','kirmizi','camgobegi','mor','turuncu','mor'];
/* sahip 2026-12-18 tasarımı: her kutunun neon rengi ve görselden kesilen kutu resimleri (yazı şeridi canlı yazıyla örtülür) */
var IZ_RENK_ID={bilardo:'mor',mangala:'turuncu',kartParti:'mavi',snake:'yesil',tetrisPro:'turuncu',miniSudoku:'mavi',
 okbulmaca:'mavi',milyoner:'mor',colorSort:'mor',matchTriple:'turuncu',satranc:'mavi',checkers:'turuncu',superPati:'mavi',tankBattleCity:'turuncu',
 batak:'mor',canliSalon:'turuncu',okey:'mavi',yuzbir:'kirmizi'};
var IZ_KUTU=IZ_RENK_ID;/* ilk sayfadaki 20 oyunun hepsi */
var IZ_IKI={};
var IZ_SHARP={"kuleZipla":1,"hizliKarar":1,"passaparola":1,"rotasyon":1,"islem":1,"blokKaydir":1,"yapboz":1,"matBulmaca":1,"solitaire":1,"memory":1};
function izResim(id){
 if(["renkYolu","tetrisPro","blokKaydir","ipUstasi"].includes(id))return {src:"assets/game-art/oyun-"+id+".svg?v="+(id==="renkYolu"?"306":"294"),cls:"svg"};
 if(id==="okbulmaca")return {src:"assets/game-logo/okbulmaca.webp?v=291",cls:"svg"};
 if(IZ_SHARP[id])return {src:"assets/game-logo/"+id+".webp?v=292",cls:"ref"};
 if(IZ_KUTU[id])return {src:A+'kutu-'+id+'.webp?v=1',cls:'ref kutu'};
 if(IZ_TAM[id])return {src:'assets/kart-ref/'+id+'.webp?v=8',cls:'ref tam'};/* sahip 2026-12-16: yazısı görselin içinde olan hazır kartlar */
 if(IZ_REF[id])return {src:'assets/kart-ref/'+id+'.webp?v=7',cls:id==='snake'?'ref tam':'ref'};/* sahip 2026-12-16: kendi ana sayfa görselinden */
 if(IZ_3D.indexOf(id)>=0)return {src:'assets/kart3d/'+id+'.webp?v=5',cls:'uc'};
 if(IZ_SVG.indexOf(id)>=0)return {src:'assets/game-art/oyun-'+id+'.svg',cls:'svg'};
 var k=H.cats.filter(function(c){return c.games.indexOf(id)>=0;})[0];return {src:'assets/game-art/'+(IZ_KAT[k&&k.id]||'knowledge')+'.svg',cls:'svg'};
}
var izSayfa=0,izSayi=1,izListe=[];
function izKur(){
 var hepsi=[];try{hepsi=H.oyunlar?H.oyunlar():[];}catch(_){}
 var sira=IZ_SIRA.filter(function(k){return hepsi.indexOf(k)>=0;}).concat(hepsi.filter(function(k){return IZ_SIRA.indexOf(k)<0;}));
 var slideYeri=sira.indexOf('blokKaydir'),sudokuYeri=sira.indexOf('miniSudoku');if(slideYeri>=0&&sudokuYeri>=0){sira.splice(slideYeri,1);sira.splice(sira.indexOf('miniSudoku')+1,0,'blokKaydir');}
 if(sira.join()===izListe.join()&&root.querySelector('.az-izgara'))return;izListe=sira;
 izSayi=Math.max(1,Math.ceil(sira.length/20));if(izSayfa>=izSayi)izSayfa=izSayi-1;
 var h='<div class="az-iz-ray" style="transform:translateX('+(-100*izSayfa)+'%)">';
 for(var p=0;p<izSayi;p++){h+='<div class="az-iz-sayfa">';
  sira.slice(p*20,p*20+20).forEach(function(id,i){var r=izResim(id),ad=IZ_AD[id]||(H.defs[id]&&H.defs[id].name)||id;
   var tam=IZ_TAM[id]&&!IZ_KUTU[id],iki=IZ_IKI[id];
   h+='<button class="az-oyunk az-press k-'+(IZ_RENK_ID[id]||IZ_RENK[i%20])+(tam?' az-tam':'')+'" data-az-oyun="'+id+'" aria-label="'+esc(ad)+'"><i class="az-ok-res '+r.cls+'"><img src="'+r.src+'" alt="" loading="'+(p?'lazy':'eager')+'" decoding="async"></i><span class="az-etiket'+(iki?' iki':'')+'"><b>'+(iki||esc(ad))+'</b></span></button>';});
  h+='</div>';}
 h+='</div>';
 var iz=root.querySelector('.az-izgara');iz.innerHTML=h;
 var nk=root.querySelector('.az-iz-nokta');nk.innerHTML='';for(var j=0;j<izSayi;j++){var d=document.createElement('button');d.dataset.azIz=j;d.setAttribute('aria-label',(j+1)+'. sayfa');nk.appendChild(d);}
 izIsaret();
}
/* Uzun adlar tek satırda kalır: taşarsa yazı küçülür. */
function izSigdir(){
 root.querySelectorAll('.az-etiket:not(.iki)>b').forEach(function(b){
  var sp=b.parentNode;b.style.fontSize='';var w=sp.clientWidth;if(!w)return;
  var fs=parseFloat(getComputedStyle(b).fontSize)||16,n=0;
  while(b.scrollWidth>w-2&&n<12){fs*=0.93;b.style.fontSize=fs+'px';n++;}
 });
}
window.addEventListener('resize',function(){setTimeout(izSigdir,60);});
function izIsaret(){var r=root.querySelector('.az-iz-ray');if(r)r.style.transform='translateX('+(-100*izSayfa)+'%)';
 root.querySelectorAll('.az-iz-nokta button').forEach(function(b,j){b.classList.toggle('on',j===izSayfa);});
 var g=root.querySelector('[data-az="izGeri"]'),i2=root.querySelector('[data-az="izIleri"]');if(g)g.disabled=izSayfa<=0;if(i2)i2.disabled=izSayfa>=izSayi-1;}
function izGit(n){izSayfa=Math.max(0,Math.min(izSayi-1,n));izIsaret();}
(function(){var d=document.createElement('div');d.className='az-izgara';root.appendChild(d);
 var a=document.createElement('div');a.className='az-iz-alt';a.innerHTML='<button class="az-iz-ok az-press" data-az="izGeri" aria-label="Önceki sayfa">‹</button><div class="az-iz-nokta"></div><button class="az-iz-ok az-press" data-az="izIleri" aria-label="Sonraki sayfa">›</button>';root.appendChild(a);
 var x0=null,y0=0;d.addEventListener('touchstart',function(e){var t=e.touches[0];x0=t.clientX;y0=t.clientY;},{passive:true});
 d.addEventListener('touchend',function(e){if(x0===null)return;var t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2){izGit(izSayfa+(dx<0?1:-1));d.dataset.kaydi='1';setTimeout(function(){delete d.dataset.kaydi;},350);}},{passive:true});
 root.addEventListener('click',function(e){var b=e.target.closest('[data-az-iz],[data-az="izGeri"],[data-az="izIleri"]');if(!b)return;e.stopPropagation();e.preventDefault();
  if(b.dataset.azIz)izGit(+b.dataset.azIz);else izGit(izSayfa+(b.dataset.az==='izIleri'?1:-1));},true);
 root.addEventListener('click',function(e){if(d.dataset.kaydi&&d.contains(e.target)){e.stopPropagation();e.preventDefault();}},true);
})();
window.ArenaTasarim={izKur:izKur,izSigdir:izSigdir,guncelle:guncelle,senk:senk,toplam:toplam};
guncelle();senk();setTimeout(function(){guncelle();senk();},800);
})();
