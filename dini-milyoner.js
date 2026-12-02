(function(){
"use strict";
if(window.ArenaDiniMilyoner)return;
const questions=[
["İslam'ın kutsal kitabı hangisidir?",["Tevrat","Zebur","Kur'an-ı Kerim","İncil"],2],
["İslam'ın şartı kaçtır?",["Üç","Dört","Beş","Altı"],2],
["İmanın şartı kaçtır?",["Dört","Beş","Altı","Yedi"],2],
["Müslümanların namaz kılarken yöneldiği kıble neresidir?",["Mescid-i Nebevî","Kâbe","Mescid-i Aksa","Kuba Mescidi"],1],
["Ramazan ayında yerine getirilen ibadet hangisidir?",["Hac","Oruç","Zekât","Kurban"],1],
["Kur'an-ı Kerim'in ilk suresi hangisidir?",["Bakara","İhlâs","Fâtiha","Yâsîn"],2],
["Kur'an-ı Kerim kaç sureden oluşur?",["110","112","114","116"],2],
["İlk vahyin geldiği mağaranın adı nedir?",["Sevr","Hira","Nur","Arafat"],1],
["Hicret hangi iki şehir arasında gerçekleşmiştir?",["Mekke-Medine","Medine-Taif","Mekke-Kudüs","Taif-Şam"],0],
["Günde kaç vakit farz namaz vardır?",["Üç","Dört","Beş","Altı"],2],
["Zekât, temel ihtiyaçlar ve borçlar dışında nisap miktarı mala sahip Müslümanlara genel olarak hangi oranda farzdır?",["%1","%2,5","%5","%10"],1],
["Hac ibadeti hangi hicrî ayda yerine getirilir?",["Muharrem","Recep","Ramazan","Zilhicce"],3],
["Kur'an-ı Kerim'de adı geçen ve kendisine kitap verilen peygamberlerden biri kimdir?",["Hz. Davud","Hz. Hârun","Hz. Yahya","Hz. Zekeriyya"],0],
["Bakara suresi hangi ayetle başlar?",["Elhamdülillahi rabbil âlemin","Bismillahirrahmanirrahim","Elif Lâm Mîm","Kul hüvallahu ehad"],2],
["Kur'an-ı Kerim'in en uzun suresi hangisidir?",["Âl-i İmrân","Nisâ","Mâide","Bakara"],3],
["Kadir Gecesi hangi ay içinde aranır?",["Şaban","Ramazan","Şevval","Muharrem"],1],
["İslam takviminin başlangıcı kabul edilen olay hangisidir?",["Bedir Savaşı","Hicret","Mekke'nin Fethi","Veda Haccı"],1],
["Cuma namazı hangi gün kılınır?",["Perşembe","Cuma","Cumartesi","Pazar"],1],
["Kur'an-ı Kerim'de adı en çok geçen peygamber kimdir?",["Hz. İbrahim","Hz. Musa","Hz. İsa","Hz. Nuh"],1],
["Abdestin farzlarından biri hangisidir?",["Ağız çalkalamak","Kulakları mesh etmek","Yüzü yıkamak","Boynu mesh etmek"],2],
["İslam'da farz olan yıllık mali ibadet hangisidir?",["Sadaka","Zekât","Fitre dışındaki nafile bağış","Adak"],1],
["Kâbe'nin bulunduğu şehir hangisidir?",["Medine","Kudüs","Mekke","Taif"],2],
["Kur'an-ı Kerim hangi dilde indirilmiştir?",["Farsça","İbranice","Arapça","Süryanice"],2],
["Uhud Savaşı hangi şehir yakınlarında gerçekleşmiştir?",["Mekke","Medine","Taif","Hayber"],1],
["İslam'da bayram namazı yılda kaç kez, iki dinî bayramda kılınır?",["Bir","İki","Üç","Dört"],1]

,[ "Peygamber Efendimize ilk vahiy hangi melek aracılığıyla getirilmiştir?", ["Cebrâil", "Mikâil", "İsrâfil", "Azrâil"], 0]
,[ "Kur'an-ı Kerim'in son suresi hangisidir?", ["Felak", "Nâs", "Kevser", "Nasr"], 1]
,[ "Kur'an-ı Kerim'in en kısa suresi hangisidir?", ["Asr", "İhlâs", "Kevser", "Kureyş"], 2]
,[ "İlk Müslüman kadın olarak bilinen kişi kimdir?", ["Hz. Âişe", "Hz. Hatice", "Hz. Fâtıma", "Hz. Hafsa"], 1]
,[ "Peygamberimizin doğduğu şehir hangisidir?", ["Medine", "Taif", "Mekke", "Kudüs"], 2]
,[ "Peygamberimizin hicret ettiği şehir hangisidir?", ["Şam", "Medine", "Kudüs", "Taif"], 1]
,[ "Bedir Savaşı hangi hicrî yılda gerçekleşmiştir?", ["1", "2", "3", "5"], 1]
,[ "Müslümanların kutsal kitabı Kur'an hangi ayda indirilmeye başlanmıştır?", ["Muharrem", "Recep", "Ramazan", "Şevval"], 2]
,[ "Kur'an-ı Kerim'de adı geçen peygamberlerden hangisi balığın karnında kalmasıyla bilinir?", ["Hz. Yunus", "Hz. Eyyûb", "Hz. İdris", "Hz. İlyas"], 0]
,[ "Hz. İbrahim'in oğlu olarak Kur'an'da adı geçen peygamber kimdir?", ["Hz. Yusuf", "Hz. İsmail", "Hz. Süleyman", "Hz. Zekeriyya"], 1]
,[ "Mescid-i Nebevî hangi şehirde bulunur?", ["Mekke", "Kudüs", "Medine", "Taif"], 2]
,[ "İslam'ın ilk kıblesi olarak bilinen mescit hangisidir?", ["Mescid-i Aksa", "Mescid-i Haram", "Mescid-i Nebevî", "Kuba Mescidi"], 0]
,[ "Oruç ibadeti hangi vakitte başlar?", ["Güneş doğunca", "İmsak vakti", "Öğle vakti", "İkindi vakti"], 1]
,[ "Ramazan Bayramı hangi hicrî ayın ilk gününde başlar?", ["Şevval", "Zilhicce", "Muharrem", "Recep"], 0]
,[ "Kurban Bayramı hangi hicrî ayda kutlanır?", ["Ramazan", "Şevval", "Zilhicce", "Safer"], 2]
,[ "Kur'an-ı Kerim'de adı geçen peygamberlerden hangisine Zebur verilmiştir?", ["Hz. Musa", "Hz. Davud", "Hz. İsa", "Hz. İbrahim"], 1]
,[ "Tevrat hangi peygambere verilmiştir?", ["Hz. İsa", "Hz. Davud", "Hz. Musa", "Hz. Muhammed"], 2]
,[ "İncil hangi peygambere verilmiştir?", ["Hz. İsa", "Hz. Musa", "Hz. Davud", "Hz. İbrahim"], 0]
,[ "Kur'an-ı Kerim'de adı geçen ilk insan ve peygamber kimdir?", ["Hz. Nuh", "Hz. Âdem", "Hz. İbrahim", "Hz. İdris"], 1]
,[ "İslam dininde günlük farz namazların toplam rekât sayısı kaçtır?", ["17", "20", "30", "40"], 0]
];
// 50 bölüm x 15 soru (Milyoner mantığı): dini-sorular.js'deki serilerden gelir. Yanlış cevapta ve bölüme
// yeniden girişte sıradaki seriye geçilir; her bölümün N. sorusu bir önceki bölümün N. sorusundan kolay değildir.
const DH=(typeof DINI_SORULAR!=="undefined"&&typeof DINI_SERILER!=="undefined"&&DINI_SERILER.havuz===DINI_SORULAR.length)?DINI_SORULAR:null;
const BOLUM_SAYISI=DH?DINI_SERILER.seviye:1,SERI_SAYISI=DH?DINI_SERILER.seri.length:1,IKEY="arenaDiniIlerleme";
let ilerleme={seviye:1,seri:0,acik:false};
try{const x=JSON.parse(localStorage.getItem(IKEY));if(x&&typeof x.seviye==="number"&&typeof x.seri==="number")ilerleme={seviye:Math.max(1,x.seviye|0),seri:Math.max(0,x.seri|0),acik:!!x.acik};}catch(e){}
function ikaydet(){try{localStorage.setItem(IKEY,JSON.stringify(ilerleme));}catch(e){}}
function bolumSorulari(){if(!DH)return shuffle(questions).slice(0,15);return DINI_SERILER.seri[ilerleme.seri%SERI_SAYISI][Math.min(ilerleme.seviye,BOLUM_SAYISI)-1].map(i=>DH[i]);}
function siklariKaristir(q){let opts=q[1].map((x,i)=>({x,ok:i===q[2]}));opts=shuffle(opts);return [q[0],opts.map(o=>o.x),opts.findIndex(o=>o.ok)];}
const prizes=["1.000","2.000","3.000","5.000","7.500","15.000","30.000","60.000","125.000","250.000","500.000","1.000.000","2.000.000","5.000.000","10.000.000"];
let root=null,state=null,timer=null,tts=(()=>{try{return localStorage.getItem('arena_question_voice')!=='0';}catch(e){return true;}})(),voiceToken=0,answerRecognition=null;
function stopVoice(){voiceToken++;try{if(window.ArenaSesli)window.ArenaSesli.durdur();}catch(e){}try{if(answerRecognition){answerRecognition.onend=null;answerRecognition.stop();answerRecognition=null;}}catch(e){}try{if(window.ArenaTTS)window.ArenaTTS.stop()}catch(e){}try{if(window.speechSynthesis)window.speechSynthesis.cancel()}catch(e){}}
async function speak(){
 if(!tts||!state||!state.deck[state.i])return;
 const token=++voiceToken,q=state.deck[state.i],letters=["A","B","C","D"];
 if(window.ArenaSesli){try{await window.ArenaSesli.oku(q[0],q[1].map((x,i)=>state.eliminated.includes(i)?null:x),"male",false);}catch(e){}return;}
 try{if(window.ArenaTTS&&typeof window.ArenaTTS.speakParts==="function"){await window.ArenaTTS.speakParts(q[0],[],"male");if(token!==voiceToken)stopVoice();return;}}
 catch(nativeError){console.warn("ARENA native TTS unavailable:",nativeError);}
 if(!("speechSynthesis"in window)||!("SpeechSynthesisUtterance"in window))return;
 try{
  window.speechSynthesis.cancel();
  const voices=window.speechSynthesis.getVoices()||[],tr=voices.find(v=>/^tr([-_]|$)/i.test(v.lang));
  const male=/male|erkek|man|baritone|ahmet|mehmet|yusuf|burak/i;const mv=voices.filter(v=>/^tr([-_]|$)/i.test(v.lang));mv.sort((a,b)=>(male.test(b.name+" "+b.voiceURI)?1:0)-(male.test(a.name+" "+a.voiceURI)?1:0));const say=text=>new Promise(resolve=>{const u=new SpeechSynthesisUtterance(text);u.lang="tr-TR";u.rate=.88;u.pitch=.88;u.volume=1;if(mv[0])u.voice=mv[0];u.onend=resolve;u.onerror=resolve;window.speechSynthesis.speak(u);});
  await say("Soru. "+q[0]);if(token!==voiceToken)return;
  
 }catch(e){console.warn("ARENA TTS:",e);}
}
// SESLİ CEVAP: kapalı (sahip 2026-12-02: cevaplar sesle verilmez, yalnız soru ve şıklar okunur). Eskiden: açılışta açık (ayar Milyoner ile ortak). Soru okunduktan sonra mikrofon kendiliğinden açılır; "Cevapla" ile kapatılır.
let sesliCevap=false,micDurum="hazir",akisNo=0,okuyor=false,okumaSon=0;
function micYaz(d){micDurum=d;const b=root&&root.querySelector(".dm-mic");if(!b)return;b.textContent=!sesliCevap?"🎙️ Kapalı":d==="dinliyor"?"🎙️ Dinliyor…":"🎙️ Cevapla";b.classList.toggle("dinliyor",sesliCevap&&d==="dinliyor");b.classList.toggle("ya-acik",sesliCevap);b.classList.toggle("ya-kapali",!sesliCevap);}
function dinlemeBaslat(elle){
 if(!window.ArenaSesli||!sesliCevap||!state||state.lock||!root||!root.classList.contains("open"))return;
 const s0=state,i0=state.i;
 window.ArenaSesli.cevapDinle({secenekler:()=>state.deck[state.i][1],gecerli:()=>state===s0&&state.i===i0&&!state.lock&&sesliCevap&&root.classList.contains("open"),elendi:i=>state.eliminated.includes(i),durum:micYaz,okunuyor:()=>okuyor||Date.now()-okumaSon<800,tekrar:elle?1:2,cevapla:i=>answer(i)});
}
// Soru okunurken mikrofon da açık: oyuncu okuma bitmeden cevabını söyleyebilir.
function sesliAkis(){const no=++akisNo,s0=state,i0=state.i;setTimeout(()=>{if(no!==akisNo||state!==s0||state.i!==i0||state.lock)return;if(tts){okuyor=true;Promise.resolve(speak()).catch(()=>{}).then(()=>{if(no===akisNo){okuyor=false;okumaSon=Date.now();}});}else okuyor=false;dinlemeBaslat();},300);}
function micBas(){
 if(!window.ArenaSesli){state.feedback="Sesli cevap bu cihazda kullanılamıyor.";renderFeedback();return;}
 if(!sesliCevap){sesliCevap=true;window.ArenaSesli.cevapAyarla(true);window.ArenaSesli.bildir("Sesli cevap açık: cevabını söyle.");dinlemeBaslat(true);return;}
 if(micDurum==="dinliyor"){sesliCevap=false;window.ArenaSesli.cevapAyarla(false);window.ArenaSesli.cevapDinlemeKes();micYaz("hazir");window.ArenaSesli.bildir("Sesli cevap kapatıldı. Açmak için “Cevapla”ya bas.");return;}
 try{window.ArenaSesli.okumayiKes();}catch(e){}dinlemeBaslat(true); // okurken basıldı: okuma susar, hemen dinler
}
// Uzun soru panoya sığana kadar yazıyı küçültür (en az %55), kısa soruda tam boy kalır.
function soruSigdir(){
 const el=root&&root.querySelector(".ya-soru");if(!el||!el.clientHeight)return;
 el.style.removeProperty("font-size");
 const taban=parseFloat(getComputedStyle(el).fontSize)||22;let fs=taban;
 const ic=el.querySelector(".ya-soru-ic")||el;
 const tasiyor=()=>ic.offsetHeight>el.clientHeight||ic.scrollWidth>el.clientWidth+1;
 while(tasiyor()&&fs>taban*.5){fs*=.94;el.style.setProperty("font-size",fs.toFixed(1)+"px","important");}
}
// Yazı tipi ve yerleşim ilk karelerde değişebildiği için birkaç kez daha ölçülür.
function soruSigdirZamanla(){soruSigdir();try{requestAnimationFrame(soruSigdir);}catch(e){}setTimeout(soruSigdir,150);setTimeout(soruSigdir,600);try{document.fonts&&document.fonts.ready.then(soruSigdir);}catch(e){}}
window.addEventListener("resize",()=>{if(root&&root.classList.contains("open"))soruSigdir();});
function shuffle(a){return a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);}
function mount(){if(root)return;let st=document.createElement("style");st.textContent=`
#arenaDiniMillion{position:fixed;inset:0;z-index:100100;display:none;flex-direction:column;overflow:auto;padding:calc(env(safe-area-inset-top) + 10px) 12px calc(env(safe-area-inset-bottom) + 12px);background:radial-gradient(ellipse at 50% 0%,#183b65,#071326 62%,#020711);color:#fff;font-family:system-ui,sans-serif}
#arenaDiniMillion.open{display:flex}.dm-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.dm-btn{border:1px solid #6998d7;border-radius:13px;padding:10px 13px;background:linear-gradient(145deg,#214e91,#0b2350);color:white;font-weight:850}.dm-brand{text-align:center;font-weight:950;letter-spacing:1px;color:#ffd36b}.dm-brand small{display:block;font-size:10px;color:#bcd5f6}.dm-progress{margin:12px auto;width:min(100%,700px);display:flex;justify-content:space-between;gap:5px;flex-wrap:wrap}.dm-step{font-size:10px;padding:5px 7px;border-radius:7px;background:#12294a;color:#8da9cc}.dm-step.current{background:#f0bd42;color:#17243b;font-weight:900}.dm-step.done{background:#176b50;color:#fff}.dm-table{width:min(100%,720px);margin:0 auto;padding:14px;border:2px solid #4f7bb9;border-radius:22px;background:linear-gradient(145deg,#102b55,#06162e);box-shadow:0 12px 35px #0008}.dm-top{display:flex;justify-content:space-between;align-items:center;color:#ffda83;font-weight:900}.dm-question{margin:18px 0;padding:18px 14px;border:2px solid #8ab8ff;border-radius:18px;background:linear-gradient(145deg,#173d78,#071b42);text-align:center;font-size:clamp(18px,4.8vw,25px);font-weight:850;line-height:1.4}.dm-answers{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dm-answer{min-height:58px;border:2px solid #396cae;border-radius:15px;background:linear-gradient(145deg,#183a6b,#0b1c3b);color:white;text-align:left;padding:10px;font-weight:750}.dm-answer.correct{background:#126b45;border-color:#5ee6a4}.dm-answer.wrong{background:#8c2434;border-color:#ff8290}.dm-answer:disabled{opacity:.65}.dm-tools{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:13px}.dm-tools [data-dm="read"]{flex:0 0 100%;max-width:118px;padding:6px 7px;font-size:11px;line-height:1.15;min-height:34px}.dm-btn:disabled{opacity:.38}.dm-feedback{width:min(100%,720px);margin:8px auto;text-align:center;color:#ffd879;font-weight:800;font-size:14px}.dm-result{text-align:center;padding:18px;font-size:20px;font-weight:900;color:#ffdc83}.dm-ladder{width:min(100%,720px);margin:12px auto;display:grid;grid-template-columns:repeat(5,1fr);gap:5px}.dm-ladder span{padding:6px 3px;border-radius:8px;text-align:center;background:#102442;color:#a9c5e8;font-size:11px}.dm-ladder span.on{background:#e8b943;color:#14243b;font-weight:950}.dm-ladder span.safe{border:1px solid #4ad49a}
@media(max-width:420px){.dm-answers{grid-template-columns:1fr}.dm-question{margin:12px 0;padding:14px}.dm-ladder{grid-template-columns:repeat(3,1fr)}}
`;document.head.appendChild(st);root=document.createElement("section");root.id="arenaDiniMillion";root.className="ya-sahne ya-cami";document.body.appendChild(root);root.addEventListener("click",e=>{let b=e.target.closest("[data-dm]");if(!b)return;let a=b.dataset.dm;if(a==="close"){stopVoice();clearInterval(timer);root.classList.remove("open");window.dispatchEvent(new Event("arena:game-close"));}if(a==="answer")answer(+b.dataset.i);if(a==="voice"){tts=!tts;try{localStorage.setItem("arena_question_voice",tts?"1":"0");}catch(e){}b.textContent=tts?"🔊 Sesli":"🔇 Sessiz";b.classList.toggle("ya-acik",tts);b.classList.toggle("ya-kapali",!tts);if(tts){if(window.ArenaSesli)window.ArenaSesli.cevapDinlemeKes();micYaz("hazir");sesliAkis();}else{akisNo++;okuyor=false;stopVoice();micYaz("hazir");dinlemeBaslat();}}if(a==="mic"){micBas();}if((a==="zil"||a==="ayar")&&window.ArenaYarismaUst){window.ArenaYarismaUst(a);}if(a==="gold"){if(window.Ekonomi&&Ekonomi.dukkan)Ekonomi.dukkan();}if(a==="half")half();if(a==="audience")audience();if(a==="double"){if(!state.used.double&&!state.lock){state.used.double=true;state.double=true;render();}}if(a==="new")start();if(a==="home"){root.classList.remove("open");stopVoice();clearInterval(timer);window.dispatchEvent(new Event("arena:home"));}});}
function render(msg){
 mount();clearInterval(timer);let q=state.deck[state.i];
 let ad=(window.Ekonomi&&typeof Ekonomi.ad==="function"?Ekonomi.ad():"Oyuncu")||"Oyuncu";
 let altin=(window.Ekonomi&&typeof Ekonomi.altin==="function"?Ekonomi.altin():null);
 ad=String(ad).replace(/[&<>"]/g,"");
 const SVG_MENU='<svg viewBox="0 0 24 24" fill="#fff"><rect x="3" y="5" width="18" height="2.6" rx="1.3"/><rect x="3" y="10.7" width="18" height="2.6" rx="1.3"/><rect x="3" y="16.4" width="18" height="2.6" rx="1.3"/></svg>';
 const SVG_ZIL='<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.8V3.5a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v5l-2 2v1h18v-1z"/></svg>';
 const SVG_AYAR='<svg viewBox="0 0 24 24" fill="#fff"><path d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L14.9 3h-4l-.4 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.4 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.9h4l.4-2.9a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM12.9 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>';
 root.innerHTML='<div class="ya-cerceve"><div class="ya-bas"><button type="button" class="ya-yuvarlak ya-menu" data-dm="home" aria-label="Ana sayfa">'+SVG_MENU+'</button><img class="ya-logo" src="assets/yarisma/logo.webp" alt="ARENA Oyun Platformu" decoding="async"><div class="ya-sag"><button type="button" class="ya-yuvarlak" data-dm="zil" aria-label="Bildirimler">'+SVG_ZIL+'<b class="ya-rozet"></b></button><button type="button" class="ya-yuvarlak" data-dm="ayar" aria-label="Ayarlar">'+SVG_AYAR+'</button></div></div>'+
 '<div class="dm-top ya-durum"><span>Seviye '+Math.min(ilerleme.seviye,BOLUM_SAYISI)+'</span><span>❤️ '+state.lives+'</span><span>Soru '+(state.i+1)+'/15</span></div>'+
 '<div class="dm-progressbar ya-ilerleme"><i style="width:'+((state.i)/15*100)+'%"></i></div>'+
 '<div class="ya-pano"><div class="ya-pano-resim"></div><div class="ya-pano-kutu"><div class="dm-question ya-soru"><span class="ya-soru-ic">'+(msg||q[0])+'</span></div><i class="ya-ayrac"></i></div></div>'+
 '<div class="dm-answers ya-siklar">'+q[1].map((x,i)=>'<button class="dm-answer ya-sik'+(state.eliminated.includes(i)?' ya-elendi':'')+'" data-dm="answer" data-i="'+i+'" '+(state.lock||state.eliminated.includes(i)?"disabled":"")+'><b class="ya-harf">'+"ABCD"[i]+')</b> <span class="ya-metin">'+x+'</span></button>').join("")+'</div>'+
 '<div class="dm-tools ya-jokerler"><button class="dm-btn ya-jok" data-dm="half" '+(state.used.half?"disabled":"")+'><i class="ya-ikon ya-i-yarim"></i>50:50</button><button class="dm-btn ya-jok ya-bronz" data-dm="audience" '+(state.used.audience?"disabled":"")+'><i class="ya-ikon ya-i-seyirci"></i>Seyirci</button><button class="dm-btn ya-jok" data-dm="double" '+(state.used.double?"disabled":"")+'><i class="ya-ikon ya-i-cift"></i>Çift Cevap</button></div>'+
 '<div class="dm-footer ya-alt"><button type="button" class="dm-pill gold ya-pil ya-altin" data-dm="gold">🪙 '+(altin==null?"Altın":Number(altin).toLocaleString("tr-TR"))+' +</button><div class="dm-pill ya-pil ya-oyuncu">👤 '+ad+'</div><button type="button" class="dm-pill dm-voice ya-pil '+(tts?"ya-acik":"ya-kapali")+'" data-dm="voice">'+(tts?"🔊 Sesli":"🔇 Sessiz")+'</button><button type="button" style="display:none" class="dm-pill dm-mic ya-pil" data-dm="mic">🎙️ Cevapla</button></div><div class="ya-susleme"></div></div>'+
 (state.feedback?'<div class="dm-feedback">'+state.feedback+'</div>':"");
 micYaz("hazir");if(window.ArenaYarismaRozet)window.ArenaYarismaRozet(root);
 root.classList.add("open");soruSigdirZamanla();if(!state.lock)sesliAkis();
}
function answer(i){
 if(state.lock||state.eliminated.includes(i))return;
 stopVoice();
 const q=state.deck[state.i],bs=root.querySelectorAll(".dm-answer");
 if(i===q[2]){
  state.lock=true;stopVoice();bs[q[2]].classList.add("correct");state.double=false;state.feedback="Doğru cevap!";
  renderFeedback();if(tts&&window.ArenaSesli)window.ArenaSesli.soyle("Doğru cevap!","male");
  if(state.i===14){const biten=ilerleme.seviye;ilerleme.seviye++;ilerleme.acik=false;ikaydet();const hepsi=ilerleme.seviye>BOLUM_SAYISI;setTimeout(()=>renderEnd(hepsi?"TEBRİKLER! DİNİ İMTİHAN'IN "+BOLUM_SAYISI+" BÖLÜMÜNÜN HEPSİNİ TAMAMLADIN! 10.000.000 puanlık büyük ödül.":"TEBRİKLER! "+biten+". BÖLÜMÜ TAMAMLADIN! 10.000.000 puanlık büyük ödül. Sıradaki: "+ilerleme.seviye+". bölüm.",hepsi?"Baştan oyna":"Sonraki bölüm"),750);return;}
  setTimeout(()=>{state.i++;state.lock=false;state.eliminated=[];state.feedback="";render();},tts?1300:850);return;
 }
 bs[i].classList.add("wrong");state.eliminated.push(i);stopVoice();
 if(state.double){state.double=false;state.feedback="İlk cevap yanlış. İkinci hakkını kullanabilirsin.";renderFeedback();setTimeout(()=>dinlemeBaslat(),600);return;}
 if(bs[q[2]])bs[q[2]].classList.add("correct");state.lock=true;stopVoice();state.lives--;state.feedback="Yanlış cevap. Doğru cevap: "+q[1][q[2]]+".";if(tts&&window.ArenaSesli)window.ArenaSesli.soyle("Yanlış. Doğru cevap "+"ABCD"[q[2]]+" şıkkı: "+q[1][q[2]]+".","male");
 ilerleme.seri=(ilerleme.seri+1)%SERI_SAYISI;
 if(state.lives<=0){ilerleme.acik=false;ikaydet();setTimeout(()=>renderEnd("Canların bitti. Güvenli ödülün: "+(state.i>=10?"250.000":state.i>=5?"7.500":"0")+" puan. "+ilerleme.seviye+". bölüme farklı sorularla yeniden başlayabilirsin.","Tekrar dene"),1000);return;}
 ikaydet();renderFeedback();
 const yeni=bolumSorulari().map(siklariKaristir),s0=state;
 setTimeout(()=>{if(state!==s0)return;state.deck=state.deck.slice(0,state.i).concat(yeni.slice(state.i));state.lock=false;state.eliminated=[];state.feedback="";render();},1200);
}
function renderFeedback(){const el=root.querySelector(".dm-feedback");if(el)el.textContent=state.feedback;else{const d=document.createElement("div");d.className="dm-feedback";d.textContent=state.feedback;root.appendChild(d);}}
function renderEnd(msg,yeniEtiket){clearInterval(timer);stopVoice();root.innerHTML='<div class="dm-brand" style="font-size:26px;margin:15vh 0 20px">🕌 DİNİ İMTİHAN</div><div class="dm-result">'+msg+'</div><div class="dm-tools"><button class="dm-btn" data-dm="new">'+(yeniEtiket||"Yeniden oyna")+'</button><button class="dm-btn" data-dm="home">Ana sayfa</button></div>';root.classList.add("open");}
function half(){if(state.used.half||state.lock)return;state.used.half=true;let q=state.deck[state.i],wrong=shuffle([0,1,2,3].filter(i=>i!==q[2]));state.eliminated.push(...wrong.slice(0,2));render();}
function audience(){if(state.used.audience||state.lock)return;state.used.audience=true;const q=state.deck[state.i],correct=55+Math.floor(Math.random()*31),others=shuffle([0,1,2,3].filter(i=>i!==q[2])),left=100-correct,p=[0,0,0,0];p[q[2]]=correct;let rest=left;others.forEach((ix,n)=>{const v=n===2?rest:Math.floor(Math.random()*(rest+1));p[ix]=v;rest-=v;});state.feedback="Seyirci oylaması: "+p.map((v,i)=>"ABCD"[i]+" %"+v).join(" · ");render();}
function start(){if(ilerleme.seviye>BOLUM_SAYISI){ilerleme.seviye=1;ilerleme.seri=(ilerleme.seri+1)%SERI_SAYISI;}else if(ilerleme.acik)ilerleme.seri=(ilerleme.seri+1)%SERI_SAYISI;ilerleme.acik=true;ikaydet();state={deck:bolumSorulari().map(siklariKaristir),i:0,lives:3,used:{half:false,audience:false,double:false},double:false,eliminated:[],feedback:"",lock:false};render();}
function open(){start();}
const btn=document.createElement("button");btn.type="button";btn.textContent="__ARENA_DINI_MILYONER__";btn.style.cssText="position:absolute!important;left:-10000px!important;width:1px!important;height:1px!important";btn.addEventListener("click",open);document.getElementById("ana").appendChild(btn);
window.ArenaDiniMilyoner={ac:open};
})();