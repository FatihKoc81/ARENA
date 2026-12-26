/* ARENA reference design rebuild */
(function(){
'use strict';
const ana=document.getElementById('ana'),title=document.querySelector('body>h1');
if(!ana||ana.dataset.arenaReference==='1')return;ana.dataset.arenaReference='1';
const cats=[
{id:'bilgi',name:'Bilgi Oyunları',icon:'🧠',desc:'Bilgini sına, zirveye çık',count:'',color:'violet',games:['gununYarismasi','milyoner','hizliKarar','genelKultur','passaparola','rotasyon','wordScramble','islem'],planned:[]},
{id:'kart',name:'Taktik Oyunları',icon:'🎯',desc:'Refleks, hız, renk ve eşleştirme',count:'',color:'blue',games:['snake','colorSort','matchTriple','colorHunt','colorMemory','kuleZipla','renkYolu','bilardo'],planned:[]},
{id:'strateji',name:'Strateji Oyunları',icon:'♞',desc:'Hamleni düşün, kelimeyi bul, bulmacayı çöz',count:'',color:'red',games:['tankBattleCity','superPati','tetrisPro','satranc','ticTacToe','kelime','miniSudoku','game2048','blokbulmaca','okbulmaca','blokKaydir','yapboz','matBulmaca','halkalar','solitaire','memory','mathSprint','mangala','kartParti'],planned:[]},
{id:'masa',name:'Masa Oyunları',icon:'🎲',desc:'Okey, 101, Tavla ve Batak masaları',count:'',color:'cyan',games:['okey','yuzbir','canliSalon','batak','checkers'],planned:[]},
];
const defs={
tankBattleCity:{name:'Tank Savaşı',icon:'🛡️',desc:'Üssünü koru, tankları vur · 2 kişi online',re:/__arena_tank_battle_city__/i},
gununYarismasi:{name:'Günün Yarışması',icon:'📅',desc:'Herkese aynı 10 soru, günlük sıralama',re:/__arena_gunun_yarismasi__/i},
tetrisPro:{name:'Blok Ustası',icon:'💎',desc:'9 parça, mücevher bloklar, 5 mod',re:/__arena_blok_ustasi__/i},
superPati:{name:'Süper Pati',icon:'🐾',desc:'5 bölge · 20 bölüm · boss · gamepad',re:/__arena_super_pati__/i},
kuleZipla:{name:'Kule Zıpla',icon:'🌀',desc:'Kuleyi döndür, boşluktan düş',re:/__arena_kz_never__/i},
renkYolu:{name:'Renk Yolu',icon:'🟩',desc:'Noktayı yıldıza bağla, her kare dolsun',re:/__arena_ry_never__/i},
kartParti:{name:'Kart Partisi',icon:'🃏',desc:'Rengi ya da sayıyı eşle, kartlarını bitir',re:/__arena_kp_never__/i},
bilardo:{name:'Bilardo',icon:'🎱',desc:'8 top bilardo, bota karşı',re:/__arena_bl_never__/i},
mangala:{name:'Mangala',icon:'🥚',desc:'Türk mangalası, bota karşı',re:/__arena_mg_never__/i},
okey:{name:'Okey',icon:'🀄',desc:'Dört kişilik masada taşlarını diz, botlara karşı oyna',re:/__arena_okey_never__/i},
yuzbir:{name:'101',icon:'🎴',desc:'Gerçek 101 masasında per aç, rakiplerle yarış',re:/__arena_101_never__/i},
batak:{name:'Batak',icon:'♠️',desc:'İhaleni al, elleri topla',re:/__arena_batak_never__/i},
milyoner:{name:'Trilyoner',icon:'🏆',desc:'Büyük ödül için soruları doğru cevapla',re:/milyoner|trilyoner|bilgi kulesi|oyuna başla/i},
passaparola:{name:'LexiLoop',icon:'🔤',desc:'Harf harf cevapla, süreye karşı yarış',re:/pass.?aparola|lexiloop/i},
kelime:{name:'Harf Alayım',icon:'⚔️',desc:'Harfleri aç, kelimeleri bul ve zamana karşı yarış',re:/kelime oyunu|lexiduel/i},
rotasyon:{name:'Harf Rotası',icon:'🧩',desc:'Harfleri birleştir, kelimeleri keşfet',re:/rotasyon/i},
islem:{name:'İşlem Oyunu',icon:'➗',desc:'Sayılarla hedefe ulaş',re:/[iİ]şlem oyunu|🔢 [iİ]şlem/i},
wordScramble:{name:'Harf Karmaşası',icon:'🔤',desc:'Karışık harflerden kelimeyi bul',re:/__arena_extra_word__/i},
wordle:{name:'Kelime Dedektifi',icon:'🟩',desc:'Altı denemede beş harfli kelimeyi bul',re:/__arena_wordle__/i},
snake:{name:'Neon Yılan',icon:'🐍',desc:'Yemleri topla, büyü, duvarlara çarpma',re:/__arena_snake__/i},
checkers:{name:'Dama',icon:'⚫',desc:'Türk daması: taşlar düz ve yana gider',re:/__arena_checkers__/i},
hizliKarar:{name:'Hızlı Karar',icon:'⏱️',desc:'Sınırlı sürede doğru cevabı bul',re:/__arena_hizli_karar__/i},
genelKultur:{name:'Genel Kültür',icon:'🌍',desc:'Tüm konulardan seçme sorular',re:/__arena_genel_kultur__/i},
canliSalon:{name:'Canlı Salon · Tavla',icon:'🎙️',desc:'Arkadaşlarınla farklı şehirlerden sesli, çevrimiçi tavla',re:/__arena_canli_salon__/i},
miniSudoku:{name:'Sudoku Pro',icon:'🔢',desc:'1–9 rakamlarıyla klasik Sudoku çöz',re:/__arena_extra_sudoku__/i},
nonogram:{name:'Piksel Bulmaca',icon:'🧩',desc:'Satır ve sütun ipuçlarıyla resmi çöz',re:/__arena_nonogram__/i},
mathSprint:{name:'Zihin Sprinti',icon:'➗',desc:'30 saniyede işlemleri çöz',re:/__arena_extra_math__/i},
game2048:{name:'Sayı Birleştir',icon:'🔢',desc:'Sayıyı sütuna bırak, aynıları birleştir',re:/__arena_extra_2048__/i},
halkalar:{name:'Halkalar',icon:'⭕',desc:'Halkayı çevir, kelepçeden kurtar, kavanozu doldur',re:/__arena_halka__/i},

satranc:{name:'Satranç',icon:'♞',desc:'Bota karşı ya da online klasik satranç',re:/__arena_satranc__/i},
xox:{name:'XOX',icon:'❌',desc:'3×3, 5×5, 7×7 · bot ya da iki kişi',re:/__arena_xox__/i},
blokbulmaca:{name:'Ahşap Blok',icon:'🟫',desc:'Blokları yerleştir, sıraları temizle',re:/__arena_blok__/i},
okbulmaca:{name:'Ok Labirenti',icon:'➡️',desc:'Önü açık oka dokun, labirenti temizle · 3 can',re:/__arena_ok__/i},matBulmaca:{name:'Matematik Bulmaca',icon:'🧮',desc:'Kesişen işlemleri sayılarla tamamla · 4 zorluk',re:/__arena_matbulmaca__/i},yapboz:{name:'Yapboz',icon:'🧩',desc:'Gerçek yapboz parçaları · 12-108 parça · kendi fotoğrafın',re:/__arena_yapboz__/i},blokKaydir:{name:'Blok Kaydır',icon:'🟥',desc:'Tahta blokları kaydır, kırmızıyı çıkışa ulaştır',re:/__arena_blokkaydir__/i},
solitaire:{name:'Solitaire',icon:'🃏',desc:'Klasik kart sıralama',re:/__arena_solitaire__/i},
ticTacToe:{name:'SOS',icon:'🆘',desc:'S ya da O koy, SOS yap, puanı topla',re:/__arena_extra_xo__/i},
connectFour:{name:'Dörtlü Düello',icon:'🔴',desc:'Dört taşı yan yana getir',re:/__arena_extra_c4__/i},
minesweeper:{name:'Mayın Avcısı',icon:'💣',desc:'Sayı ipuçlarıyla mayınları bul',re:/__arena_extra_mines__/i},
colorSort:{name:'Renk Tüpleri',icon:'🧪',desc:'200 giderek zorlaşan seviyede parlak topları ayır',re:/__arena_extra_color__/i},
matchTriple:{name:'Raf Eşleştir',icon:'🛒',desc:'Aynı 3 ürünü aynı rafa diz',re:/__arena_match_triple__/i},
colorMemory:{name:'Renk Hafızası',icon:'🧠',desc:'Renk dizisini ezberle · 20 seviye',re:/__arena_extra_cmemory__/i},colorHunt:{name:'Ton Avı',icon:'🎨',desc:'Farklı renk tonunu bul · 20 seviye',re:/__arena_extra_chunt__/i},
memory:{name:'Eşleştirme Ustası',icon:'🧠',desc:'Aynı sembolleri eşleştir',re:/__arena_extra_memory__/i},

};
const st=document.createElement('style');st.id='arenaReferenceDesign';st.textContent=`
body{background:#020713!important;color:#f7f9ff!important;padding:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 8px) 0 calc(94px + env(safe-area-inset-bottom))!important;display:block!important;min-height:100dvh!important}
html.menu-kilit,html.menu-kilit body{height:auto!important;min-height:100%!important;overflow-y:auto!important;position:relative!important;top:auto!important;left:auto!important;right:auto!important}
body>h1{height:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;background:linear-gradient(180deg,#06142b,#030918)!important;border-bottom:1px solid #14345f!important;box-shadow:0 5px 24px #087bff30!important;display:flex!important;align-items:center!important;justify-content:center!important}
body>h1 .hl{display:none!important}
body>h1 .arena-logo{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:.9;font:1000 clamp(27px,7vw,37px)/.9 Georgia,serif;letter-spacing:1px;color:#fff;text-shadow:0 2px 0 #76521b,0 0 13px #3d9dff}
body>h1 .arena-logo:before{content:'♛';position:absolute;top:-2px;font-size:15px;color:#ffd34f;text-shadow:0 0 10px #ffb300}
body>h1 .arena-logo:after{content:'OYUN PLATFORMU';font:700 8px/1.4 system-ui,sans-serif;letter-spacing:2px;color:#d7e7ff;margin-top:4px;text-shadow:none}
body>h1 .arena-wreath{position:absolute;top:0;font:26px/1 Georgia,serif;color:#f5c84d;text-shadow:0 0 9px #ffae00}
body>h1 .arena-wreath.left{right:calc(100% + 8px)}body>h1 .arena-wreath.right{left:calc(100% + 8px);transform:scaleX(-1)}
#ana{display:block!important;position:relative!important;width:100%!important;max-width:720px!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important;overscroll-behavior:auto!important;margin:0 auto!important;padding:2px 12px 24px!important;border:0!important;border-radius:0!important;background:linear-gradient(180deg,#061329 0%,#030917 100%)!important;box-shadow:none!important;text-align:left!important}
#ana.hidden{display:none!important}#ana>#seviye,#ana>.btn,#ana>.pill,#ana>.ek-bar,#ana>.arKart{display:none!important}
#arenaHubHome,#arenaHubCategory{width:100%;padding:0 0 12px}
.ar-top{display:none!important;grid-template-columns:58px minmax(0,1fr) 58px;align-items:center;gap:8px;margin:0 0 10px}
.ar-top-btn{height:54px;width:54px;border-radius:18px;border:1px solid #315b91;background:linear-gradient(145deg,#122c52,#08172f);color:white;font-size:25px;box-shadow:inset 0 1px #ffffff20,0 5px 14px #0008}.ar-top-btn:last-child{justify-self:end}
.ar-brand{font:900 clamp(25px,7vw,34px)/1 system-ui,sans-serif;letter-spacing:1px;text-align:center;color:#fff;text-shadow:0 0 14px #168bff}.ar-brand small{display:block;font-size:9px;letter-spacing:3px;color:#a9c9ff;margin-top:5px}
.ar-profile{display:grid;grid-template-columns:58px minmax(0,1fr) 120px;align-items:center;gap:6px;padding:6px 7px;margin-bottom:8px;border:1px solid #2b5b91;border-radius:17px;background:linear-gradient(105deg,#102a51,#071831 62%,#10284d);box-shadow:0 0 18px #168bff2a,inset 0 1px #ffffff20}
.ar-avatar{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;overflow:hidden;border:3px solid #ffce4a;background:linear-gradient(145deg,#f4d46a,#9d6014);box-shadow:0 0 12px #ffbd3c88;font-size:34px;color:#fff}.ar-avatar img{width:100%;height:100%;object-fit:cover}
.ar-player{min-width:0}.ar-player-name{font-size:clamp(14px,4vw,19px);font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ar-level-line{display:flex;align-items:center;gap:7px;margin-top:6px}.ar-level-pill{padding:5px 9px;border-radius:12px;background:linear-gradient(90deg,#1688d8,#3045c5);font-size:12px;font-weight:900;white-space:nowrap}.ar-xp{font-size:10px;color:#dbe8ff;white-space:nowrap}.ar-xpbar{height:7px;margin-top:5px;border-radius:10px;background:#17294b;overflow:hidden}.ar-xpbar i{display:block;height:100%;width:35%;background:linear-gradient(90deg,#21c6ff,#9d55ff);border-radius:10px}
.ar-wallet{display:grid;gap:6px}.ar-wallet-row{display:flex;align-items:center;justify-content:space-between;gap:5px;padding:5px 7px;border:1px solid #31598a;border-radius:12px;background:#07152e;font-size:13px;font-weight:850;white-space:nowrap}.ar-wallet-row b{font-size:19px}
.ar-shortcuts{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin:0 0 9px}.ar-short{min-width:0;min-height:58px;padding:5px 1px;border:1px solid #315d98;border-radius:15px;background:linear-gradient(155deg,#17345e,#07152d);box-shadow:inset 0 1px #ffffff20,0 4px 12px #0008;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;text-align:center;font-size:clamp(8px,2.5vw,11px);font-weight:800;line-height:1.12}.ar-short i{font-style:normal;font-size:clamp(19px,5vw,24px);line-height:1}
.ar-section-title{display:flex;align-items:center;justify-content:space-between;margin:9px 3px 6px;color:#fff;font-size:clamp(17px,5vw,21px);font-weight:900}.ar-section-title small{font-size:10px;color:#a9c9f7;font-weight:700}
.ar-categories{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.ar-cat{position:relative;isolation:isolate;display:grid;grid-template-columns:78px minmax(0,1fr);align-items:center;gap:5px;min-height:82px;padding:7px 7px;border:2px solid var(--edge);border-radius:21px;color:#fff;text-align:left;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:inset 0 1px 0 #ffffff45,0 0 16px var(--glow);overflow:hidden}
.ar-cat:before{content:'';position:absolute;z-index:-1;right:-22px;top:-32px;width:115px;height:115px;border-radius:50%;background:#ffffff12}.ar-cat:after{content:'';position:absolute;z-index:-1;inset:0;background:linear-gradient(135deg,#ffffff12,transparent 50%,#0002)}
.ar-cat-icon{display:grid;place-items:center;font-size:clamp(34px,9vw,48px);filter:drop-shadow(0 5px 4px #000b)}.ar-cat-copy strong{display:block;font-size:clamp(13px,3.7vw,17px);font-weight:950;line-height:1.12}.ar-cat-copy small{display:block;margin-top:5px;font-size:clamp(9px,2.8vw,12px);line-height:1.2;color:#f0f5ff}
.ar-cat.violet{--c1:#8e28db;--c2:#321064;--edge:#db79ff;--glow:#b348ff55}.ar-cat.blue{--c1:#087bd7;--c2:#082b70;--edge:#31c7ff;--glow:#00aaff55}.ar-cat.green{--c1:#06b76a;--c2:#064333;--edge:#35ff91;--glow:#00ff7755}.ar-cat.orange{--c1:#ee8b08;--c2:#74300b;--edge:#ffc02d;--glow:#ff9a0055}.ar-cat.pink{--c1:#e22c7b;--c2:#65143e;--edge:#ff65b1;--glow:#ff2d9155}.ar-cat.cyan{--c1:#05b6b6;--c2:#064657;--edge:#38f5ed;--glow:#00d9e655}
.ar-daily{display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:6px;margin:9px 0 0;padding:8px 9px;min-height:62px;border:1px solid #596bd1;border-radius:16px;background:linear-gradient(100deg,#172d68,#34205e);box-shadow:0 0 14px #6557d044}
.ar-daily-target{font-size:34px;text-align:center}.ar-daily-copy strong{display:block;font-size:14px}.ar-daily-copy small{display:block;color:#d9e5ff;font-size:10px;margin-top:3px}.ar-progress{height:7px;border-radius:10px;background:#06122d;overflow:hidden;margin-top:8px}.ar-progress i{display:block;width:66%;height:100%;background:linear-gradient(90deg,#2bdc37,#7df52b);border-radius:10px}.ar-daily-reward{padding:7px 9px;border:2px solid #f9c443;border-radius:13px;background:linear-gradient(#573a09,#1b1631);color:#ffe27a;font-size:14px;font-weight:950;white-space:nowrap}
.ar-featured{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;padding:2px 0 8px}.ar-feature{min-width:0;padding:0;background:none;color:#fff;text-align:center;font-size:clamp(8px,2.7vw,11px);font-weight:850;line-height:1.15}.ar-feature i{display:grid;place-items:center;height:clamp(52px,14vw,68px);margin-bottom:6px;border:2px solid #5876b4;border-radius:17px;background:linear-gradient(145deg,#193d73,#251343);box-shadow:0 0 12px #168bff3b;font-size:clamp(24px,6vw,32px);font-style:normal}
#arenaHubCategory{padding:5px 0 22px}.ar-back{min-height:55px;padding:10px 18px;margin:0 0 14px;border:1px solid #4775ad;border-radius:15px;background:linear-gradient(145deg,#173d70,#0b1d3b);color:#fff;font-size:17px;font-weight:900}.ar-cat-head{display:flex;align-items:center;gap:13px;min-height:100px;padding:13px;margin-bottom:14px;border:1px solid #2b5d9b;border-radius:18px;background:linear-gradient(110deg,#17345f,#111d40)}.ar-cat-head i{font-style:normal;font-size:42px}.ar-cat-head strong{font-size:22px}.ar-cat-head small{display:block;margin-top:5px;color:#b6c9e9;font-size:14px}
.ar-game-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ar-game-card{display:flex;min-height:125px;flex-direction:column;justify-content:space-between;padding:13px 11px;border:1px solid #3b6094;border-radius:18px;background:linear-gradient(145deg,#18365f,#0a1731);color:#fff;text-align:left}.ar-game-card i{font-style:normal;font-size:34px}.ar-game-card strong{font-size:15px;line-height:1.2}.ar-game-card small{display:block;margin-top:5px;color:#b6c9e9;font-size:12px}.ar-game-card.soon{opacity:.68;border-style:dashed}.ar-game-card.soon small{color:#f4c66b}
#arenaNeonNav{position:fixed;left:9px;right:9px;bottom:calc(7px + env(safe-area-inset-bottom));z-index:10050;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px;padding:6px 4px 5px;border:1px solid #314d83;border-radius:23px;background:linear-gradient(180deg,rgba(16,29,58,.98),rgba(4,10,25,.99));box-shadow:0 -5px 22px #000b,0 0 16px #176bca35;backdrop-filter:blur(12px)}
#arenaNeonNav button{min-width:0;min-height:67px;padding:4px 1px;border:0;border-radius:15px;background:transparent;color:#e0eaff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:clamp(8px,2.5vw,11px);line-height:1.1;font-weight:800;white-space:nowrap}#arenaNeonNav button i{font-style:normal;font-size:27px;line-height:1}#arenaNeonNav button.active{background:linear-gradient(145deg,#5523a0,#171b50);box-shadow:inset 0 0 15px #c18aff55;color:#fff}
body:has(#ana.hidden) #arenaNeonNav{display:none!important}.ek-dock,.apk-btn,#altSatir,#arenaAltFooter{display:none!important}
@media(max-width:390px){.ar-profile{grid-template-columns:66px minmax(0,1fr) 120px;gap:6px;padding:8px}.ar-avatar{width:62px;height:62px}.ar-wallet-row{font-size:11px;padding:5px}.ar-cat{grid-template-columns:78px minmax(0,1fr);min-height:119px;padding:8px 6px}.ar-cat-icon{font-size:45px}.ar-cat-copy strong{font-size:15px}.ar-cat-copy small{font-size:10px}.ar-daily{grid-template-columns:52px minmax(0,1fr) auto;padding:9px}.ar-daily-target{font-size:36px}.ar-daily-reward{font-size:14px;padding:6px}}
@media(max-width:350px){.ar-short{font-size:7px}.ar-cat{grid-template-columns:65px minmax(0,1fr);min-height:110px}.ar-cat-icon{font-size:39px}}
`;document.head.appendChild(st);
const arenaCardTune=document.createElement('style');arenaCardTune.textContent='#arenaHubHome .ar-inline-game-list .ar-dini-card{transform:translateY(18px)!important;margin-bottom:18px!important}';document.head.appendChild(arenaCardTune);

const fit=document.createElement('style');
fit.id='arenaReferenceFit';
fit.textContent=`
body{padding-top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;padding-bottom:calc(60px + env(safe-area-inset-bottom))!important;background:#020713!important}
#ana{padding:0 6px 12px!important;max-width:720px!important;overflow:visible!important}
body>h1{background-image:url("arena-header.webp")!important;background-size:100% 100%!important;background-position:center!important;background-repeat:no-repeat!important;background-color:#020b21!important}
body>h1 .arena-logo{display:none!important}
body>h1 .ar-header-hotspot{position:absolute;top:10%;height:80%;padding:0;border:0;background:transparent;z-index:52;min-height:0!important;cursor:pointer}
body>h1 .ar-header-hotspot.left{left:1%;width:12%}
body>h1 .ar-header-hotspot.bell{right:11%;width:9%}
body>h1 .ar-header-hotspot.gear{right:1%;width:9%}
#arenaHubHome .ar-profile{grid-template-columns:100px minmax(0,1fr) 92px 158px!important;gap:7px!important;padding:0 7px!important;margin:0 0 14px!important;height:100px!important;min-height:100px!important;border-radius:18px!important}
#arenaHubHome .ar-avatar{width:96px!important;height:96px!important;display:block!important;overflow:visible!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}
#arenaHubHome .ar-avatar img{width:100%!important;height:100%!important;object-fit:contain!important}
#arenaHubHome .ar-league{display:grid!important;place-items:center!important;width:92px!important;height:94px!important}
#arenaHubHome .ar-league img{display:block!important;width:92px!important;height:90px!important;object-fit:contain!important}
#arenaHubHome .ar-player-name{font-size:clamp(15px,4vw,20px)!important}
#arenaHubHome .ar-level-line{gap:7px!important;margin-top:6px!important}
#arenaHubHome .ar-level-pill{padding:5px 9px!important;font-size:12px!important}
#arenaHubHome .ar-xp{font-size:10px!important}
#arenaHubHome .ar-xpbar{height:7px!important;margin-top:5px!important}
#arenaHubHome .ar-wallet{gap:6px!important}
#arenaHubHome .ar-wallet-row{height:42px!important;min-height:42px!important;padding:4px 8px!important;font-size:13px!important;line-height:1!important;border-radius:13px!important;gap:5px!important}
#arenaHubHome .ar-wallet-row b{font-size:19px!important;line-height:1!important}
#arenaHubHome .ar-shortcuts{gap:7px!important;margin:0 0 22px!important}
#arenaHubHome .ar-short{min-height:100px!important;height:100px!important;padding:8px 2px!important;gap:6px!important;font-size:11px!important;border-radius:18px!important}
#arenaHubHome .ar-short i{font-size:30px!important}
#arenaHubHome #arCategoryTitle{display:none!important}
#arenaHubHome .ar-categories{gap:12px!important;margin-top:0!important}
#arenaHubHome .ar-cat{grid-template-columns:112px minmax(0,1fr)!important;min-height:137px!important;height:137px!important;padding:8px 9px!important;gap:6px!important;border-radius:21px!important}
#arenaHubHome .ar-cat-icon{width:108px!important;height:118px!important;display:block!important;font-size:0!important;background-size:600% 300%!important;background-repeat:no-repeat!important}
#arenaHubHome .ar-cat-copy strong{font-size:clamp(16px,4.4vw,21px)!important;line-height:1.12!important}
#arenaHubHome .ar-cat-copy small{font-size:13px!important;margin-top:7px!important}
#arenaHubHome .ar-daily{grid-template-columns:84px minmax(0,1fr) 112px!important;min-height:92px!important;height:92px!important;margin-top:18px!important;padding:8px 12px!important;gap:8px!important;border-radius:17px!important}
#arenaHubHome .ar-daily-target{font-size:58px!important}
#arenaHubHome .ar-daily-copy strong{font-size:18px!important}
#arenaHubHome .ar-daily-copy small{font-size:14px!important;margin-top:4px!important}
#arenaHubHome .ar-progress{height:9px!important;margin-top:8px!important}
#arenaHubHome .ar-daily-reward{padding:7px 8px!important;font-size:17px!important;border-radius:13px!important}
#arenaHubHome .ar-section-title:has(+.ar-featured){margin:14px 3px 10px!important;font-size:20px!important}
#arenaHubHome .ar-featured{gap:8px!important;padding:0 0 4px!important}
#arenaHubHome .ar-feature{font-size:12px!important;line-height:1.15!important}
#arenaHubHome .ar-feature i{height:92px!important;margin-bottom:7px!important;border-radius:17px!important;font-size:0!important;background-size:600% 300%!important;background-repeat:no-repeat!important;border:0!important;box-shadow:none!important}
#arenaNeonNav{left:9px!important;right:9px!important;bottom:calc(5px + env(safe-area-inset-bottom))!important;padding:6px 4px 5px!important;gap:3px!important;border-radius:22px!important}
#arenaNeonNav button{min-height:100px!important;height:100px!important;padding:5px 1px!important;gap:5px!important;font-size:clamp(9px,2.7vw,12px)!important}
#arenaNeonNav button i{font-size:32px!important}
@media(max-width:390px){
#arenaHubHome .ar-profile{grid-template-columns:52px minmax(0,1fr) 48px 84px!important;gap:4px!important;padding:1px 4px!important;margin-bottom:8px!important;height:54px!important;min-height:54px!important}
#arenaHubHome .ar-avatar{width:52px!important;height:52px!important}
#arenaHubHome .ar-league{width:48px!important;height:52px!important}
#arenaHubHome .ar-league img{width:48px!important;height:50px!important}
#arenaHubHome .ar-player-name{font-size:10px!important}
#arenaHubHome .ar-level-line{gap:4px!important;margin-top:3px!important}
#arenaHubHome .ar-level-pill{font-size:9px!important;padding:2px 5px!important}
#arenaHubHome .ar-xp{font-size:8px!important}
#arenaHubHome .ar-xpbar{height:4px!important;margin-top:3px!important}
#arenaHubHome .ar-wallet{gap:3px!important}
#arenaHubHome .ar-wallet-row{height:22px!important;min-height:22px!important;padding:1px 3px!important;font-size:8px!important;line-height:1!important;border-radius:8px!important;gap:2px!important}
#arenaHubHome .ar-wallet-row b{font-size:11px!important}
#arenaHubHome .ar-shortcuts{gap:4px!important;margin-bottom:12px!important}
#arenaHubHome .ar-short{min-height:52px!important;height:52px!important;padding:3px 1px!important;gap:3px!important;font-size:8px!important}
#arenaHubHome .ar-short i{font-size:20px!important}
#arenaHubHome .ar-categories{gap:6px!important}
#arenaHubHome .ar-cat{grid-template-columns:58px minmax(0,1fr)!important;height:72px!important;min-height:72px!important;padding:4px!important;gap:3px!important;border-radius:12px!important}
#arenaHubHome .ar-cat-icon{width:56px!important;height:64px!important}
#arenaHubHome .ar-cat-copy strong{font-size:13px!important;line-height:1.1!important}
#arenaHubHome .ar-cat-copy small{font-size:10px!important;margin-top:3px!important}
#arenaHubHome .ar-daily{grid-template-columns:42px minmax(0,1fr) 58px!important;min-height:48px!important;height:48px!important;margin-top:10px!important;padding:4px 5px!important;gap:3px!important}
#arenaHubHome .ar-daily-target{font-size:30px!important}
#arenaHubHome .ar-daily-copy strong{font-size:11px!important}
#arenaHubHome .ar-daily-copy small{font-size:8px!important;margin-top:2px!important}
#arenaHubHome .ar-progress{height:5px!important;margin-top:4px!important}
#arenaHubHome .ar-daily-reward{padding:4px!important;font-size:10px!important;border-radius:8px!important}
#arenaHubHome .ar-section-title:has(+.ar-featured){font-size:13px!important;margin:8px 2px 6px!important}
#arenaHubHome .ar-featured{gap:4px!important;padding:0 0 3px!important}
#arenaHubHome .ar-feature i{height:48px!important;margin-bottom:3px!important;border-radius:9px!important}
#arenaHubHome .ar-feature{font-size:8px!important;line-height:1.05!important}
#arenaNeonNav{left:5px!important;right:5px!important;bottom:calc(3px + env(safe-area-inset-bottom))!important;padding:3px 2px!important;gap:1px!important}
#arenaNeonNav button{height:54px!important;min-height:54px!important;padding:2px 0!important;gap:2px!important;font-size:9px!important}
#arenaNeonNav button i{font-size:20px!important}
}
`;
document.head.appendChild(fit);

const unlock=document.createElement('style');
unlock.textContent='html.menu-kilit,html.menu-kilit body{height:auto!important;min-height:100%!important;overflow-y:auto!important;overflow-x:hidden!important;position:relative!important;top:auto!important;left:auto!important;right:auto!important}';
window.addEventListener('load',()=>document.head.appendChild(unlock),{once:true});



/* Reference icon sprite: six category icons + six featured game icons */
const artStyle=document.createElement('style');
artStyle.id='arenaReferenceSprite';
artStyle.textContent=`
#arenaHubHome .ar-cat-icon{background-image:url("arena-reference.webp")!important;background-size:600% 300%!important;background-repeat:no-repeat!important}
#arenaHubHome .ar-feature i{background-image:none!important;background-size:auto!important;background-repeat:no-repeat!important}
`;
document.head.appendChild(artStyle);

/* Three final category accents; first five continue using the approved sprite artwork. */
const eightCategoriesStyle=document.createElement('style');
eightCategoriesStyle.textContent=`
#arenaHubHome .ar-cat.indigo{--c1:#5852d9;--c2:#1c225b;--edge:#8d8bff;--glow:#6461ff55}
#arenaHubHome .ar-cat.red{--c1:#ed4b4b;--c2:#681b32;--edge:#ff8888;--glow:#ff4f6555}
#arenaHubHome .ar-cat.cyan{--c1:#078d9b;--c2:#073447;--edge:#38e4ed;--glow:#18d6dc55}
#arenaHubHome .ar-cat:nth-child(n+6) .ar-cat-icon{background-image:none!important;text-align:center!important}
`;
document.head.appendChild(eightCategoriesStyle);


/* APK home screen: fill the usable device height without hiding Android system bars. */
const fullPage=document.createElement('style');
fullPage.id='arenaApkFullPage';
fullPage.textContent=`
html,body{min-height:100%!important}
body{min-height:100dvh!important;min-height:100svh!important;box-sizing:border-box!important}
#ana{display:flex!important;flex-direction:column!important;min-height:calc(100dvh - var(--bas-yuk,58px) - 60px - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;min-height:calc(100svh - var(--bas-yuk,58px) - 60px - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important}
#arenaHubHome{display:flex!important;flex:1 0 auto!important;flex-direction:column!important;justify-content:space-between!important;min-height:inherit!important;padding-top:2px!important;padding-bottom:12px!important;gap:0!important}
#arenaHubHome .ar-profile{flex:none!important;margin-bottom:0!important}
#arenaHubHome .ar-shortcuts{flex:none!important;margin-top:0!important;margin-bottom:0!important}
#arenaHubHome .ar-categories{flex:none!important}
#arenaHubHome .ar-daily{flex:none!important;margin-top:0!important}
#arenaHubHome .ar-section-title{flex:none!important;margin-top:0!important;margin-bottom:0!important}
#arenaHubHome .ar-featured{flex:none!important;margin-top:0!important;padding-bottom:0!important}
#arenaNeonNav{bottom:calc(3px + env(safe-area-inset-bottom))!important}
@media(max-height:760px){
 #arenaHubHome{justify-content:flex-start!important;gap:8px!important}
 #arenaHubHome .ar-profile{margin-bottom:0!important}
 #arenaHubHome .ar-shortcuts{margin-bottom:0!important}
 #arenaHubHome .ar-daily{margin-top:0!important}
}
`;
document.head.appendChild(fullPage);
const arenaHomePolish=document.createElement('style');arenaHomePolish.id='arenaHomePolish';arenaHomePolish.textContent=`
#arenaHubHome .ar-cat{min-height:88px;border-radius:19px;transition:transform .16s ease,filter .16s ease;}
#arenaHubHome .ar-cat:active,#arenaHubHome .ar-feature:active,#arenaHubHome .ar-short:active{transform:scale(.97);filter:brightness(1.16)}
#arenaHubHome .ar-cat-copy small{font-weight:800;letter-spacing:.15px}
#arenaHubHome .ar-daily{cursor:default;position:relative;overflow:hidden}
#arenaHubHome .ar-progress i{transition:width .35s ease}
#arenaHubHome .ar-feature i{border-radius:16px;background:linear-gradient(145deg,#1c477e,#21134b);border-color:#5c8bd0;box-shadow:0 5px 14px #0007,inset 0 1px #ffffff25}
#arenaHubHome .ar-section-title{letter-spacing:.15px;text-shadow:0 2px 8px #0009}
#arenaHubHome .ar-profile{box-shadow:0 5px 18px #0005,0 0 15px #168bff22,inset 0 1px #ffffff22}
#arenaHubHome .ar-wallet-row{min-height:29px}
#arenaHubHome .ar-short{min-height:62px}
@media(max-width:360px){#arenaHubHome .ar-cat{grid-template-columns:62px minmax(0,1fr);min-height:78px;padding:6px}#arenaHubHome .ar-cat-icon{font-size:34px}#arenaHubHome .ar-short{font-size:8px}}
`;document.head.appendChild(arenaHomePolish);
/* Compact home grid: show all nine category tiles above the fixed bottom navigation on phones. */
const arenaAllCategoriesFit=document.createElement('style');
arenaAllCategoriesFit.id='arenaAllCategoriesFit';
arenaAllCategoriesFit.textContent=`
@media(max-width:390px) and (max-height:900px){
 #arenaHubHome{justify-content:flex-start!important;gap:5px!important;padding-top:2px!important;padding-bottom:4px!important}
 #arenaHubHome .ar-profile{height:50px!important;min-height:50px!important;margin:0!important}
 #arenaHubHome .ar-avatar{width:48px!important;height:48px!important}
 #arenaHubHome .ar-league{height:48px!important}
 #arenaHubHome .ar-league img{height:46px!important}
 #arenaHubHome .ar-shortcuts{height:48px!important;min-height:48px!important;margin:0!important;gap:4px!important}
 #arenaHubHome .ar-short{height:48px!important;min-height:48px!important;padding:2px 1px!important;gap:2px!important;font-size:7px!important}
 #arenaHubHome .ar-short i{font-size:18px!important}
 #arenaHubHome .ar-categories{grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-auto-rows:56px!important;gap:5px!important;margin:0!important}
 #arenaHubHome .ar-cat{height:56px!important;min-height:56px!important;max-height:56px!important;grid-template-columns:43px minmax(0,1fr)!important;padding:3px 5px!important;gap:3px!important;border-radius:11px!important;border-width:1px!important}
 #arenaHubHome .ar-cat-icon{width:41px!important;height:48px!important}
 #arenaHubHome .ar-cat-copy strong{font-size:11px!important;line-height:1.05!important}
 #arenaHubHome .ar-cat-copy small{font-size:8px!important;line-height:1.05!important;margin-top:2px!important}
 #arenaNeonNav{bottom:calc(2px + env(safe-area-inset-bottom))!important}
 #arenaNeonNav button{height:50px!important;min-height:50px!important;font-size:8px!important;gap:1px!important}
 #arenaNeonNav button i{font-size:19px!important}
}
`;
document.head.appendChild(arenaAllCategoriesFit);






if(title){title.innerHTML='<button class="ar-header-hotspot left" data-header-hotspot="menu" aria-label="Menü"></button><button class="ar-header-hotspot home" data-header-hotspot="home" aria-label="Ana sayfaya dön"></button><button class="ar-header-hotspot bell" data-header-hotspot="notifications" aria-label="Bildirimler"></button><button class="ar-header-hotspot gear" data-header-hotspot="settings" aria-label="Ayarlar"></button>';title.setAttribute('role','group');title.setAttribute('aria-label','ARENA üst menü');}
/* Web ve APK aynı ana sayfa bileşenlerini kullanır. */
(function(){
  let nativeApp=false;
  try{
    nativeApp=!!(window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform());
    if(!nativeApp&&window.Capacitor&&typeof window.Capacitor.getPlatform==='function')nativeApp=window.Capacitor.getPlatform()!=='web';
    if(!nativeApp&&window.AndroidBridge)nativeApp=true;
  }catch(_){}
  document.documentElement.classList.toggle('arena-native-app',nativeApp);
  document.documentElement.classList.toggle('arena-web-app',!nativeApp);
})();

const found={};
const home=document.createElement('div');home.id='arenaHubHome';
const view=document.createElement('div');view.id='arenaHubCategory';view.hidden=true;
function catHtml(){return '<div class="ac-izgara">'+cats.map(c=>'<button type="button" class="ac-kat ac-'+c.id+'" data-category="'+c.id+'"><i class="ac-ikon" style="background-image:url(assets/kategori/'+c.id+'.webp)"></i><span class="ac-yazi"><b>'+c.name+'</b><small>'+categoryCount(c)+'</small></span><span class="ac-ok">›</span></button>').join('')+'</div>';}
(function(){if(document.getElementById('arenaKategoriKartlari'))return;const k={bilgi:['#9b3ff0','#4b1c9a','#c98bff'],kelime:['#1c86f0','#0b3f9a','#5cc0ff'],masa:['#18b06a','#0a5f3b','#4dffa6'],sudoku:['#f0941c','#93470a','#ffc451'],bulmaca:['#e0408a','#7d1748','#ff79b8'],renk:['#15b1b1','#0a5a66','#55f2ee'],dikkat:['#6153e6','#2b2390','#a596ff'],refleks:['#e24a4a','#7f1a2c','#ff8585'],diger:['#e0408a','#7d1748','#ff79b8']};let css='html body #ana #arenaHubHome>.ar-categories.ac-yeni.ac-yeni,html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.ac-yeni.ac-yeni{display:block!important;flex:1 1 auto!important;height:auto!important;min-height:0!important;max-height:none!important;grid-template-rows:none!important;grid-template-columns:none!important;overflow-x:hidden!important;overflow-y:auto!important;padding:0 1px!important;background:none!important;border:0!important;box-shadow:none!important}'+
'#arenaHubHome .ac-izgara{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:6px 0 2px}'+
'#arenaHubHome .ac-kat{position:relative;display:flex;align-items:center;gap:8px;min-height:clamp(96px,27vw,132px);padding:8px 10px 8px 8px;border-radius:16px;overflow:hidden;color:#fff;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;transition:transform .12s,filter .12s}'+
'#arenaHubHome .ac-kat:active{transform:scale(.97);filter:brightness(1.12)}'+
'#arenaHubHome .ac-kat:after{content:"";position:absolute;right:-18%;top:-40%;width:70%;height:180%;border-radius:50%;background:radial-gradient(circle,#ffffff1f,transparent 65%);pointer-events:none}'+
'#arenaHubHome .ac-ikon{flex:0 0 auto;width:clamp(50px,15vw,72px);height:clamp(50px,15vw,72px);background-size:contain;background-position:center;background-repeat:no-repeat;filter:drop-shadow(0 4px 5px #0007);-webkit-mask-image:radial-gradient(circle,#000 60%,transparent 72%);mask-image:radial-gradient(circle,#000 60%,transparent 72%)}'+
'#arenaHubHome .ac-yazi{flex:1;min-width:0;position:relative;z-index:1}'+
'#arenaHubHome .ac-yazi b{display:block;font:900 clamp(14px,4.1vw,20px)/1.12 system-ui,sans-serif;text-shadow:0 2px 3px #0008}'+
'#arenaHubHome .ac-yazi small{display:block;margin-top:3px;font:800 clamp(10.5px,2.9vw,13px)/1.25 system-ui,sans-serif;color:#ffffffe6;text-shadow:0 1px 2px #0008}'+
'@media (orientation:landscape) and (max-height:620px){html body #ana #arenaHubHome:has(.ac-yeni),html.arena-home-fixed body #ana #arenaHubHome:has(.ac-yeni){overflow-y:auto!important;-webkit-overflow-scrolling:touch}html body #ana #arenaHubHome>.ar-categories.ac-yeni.ac-yeni,html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.ac-yeni.ac-yeni{flex:0 0 auto!important;overflow:visible!important}#arenaHubHome .ac-izgara{grid-template-columns:repeat(4,minmax(0,1fr))}#arenaHubHome .ac-kat{min-height:58px}#arenaHubHome .ac-ikon{width:42px;height:42px}#arenaHubHome .ac-yazi b{font-size:15px}}'+
'@media (prefers-reduced-motion:no-preference){#arenaHubHome .ac-kat{animation:acGel .45s cubic-bezier(.2,1.2,.4,1) both}#arenaHubHome .ac-kat:nth-child(2){animation-delay:.05s}#arenaHubHome .ac-kat:nth-child(3){animation-delay:.1s}#arenaHubHome .ac-kat:nth-child(4){animation-delay:.15s}#arenaHubHome .ac-kat:nth-child(5){animation-delay:.2s}#arenaHubHome .ac-kat:nth-child(6){animation-delay:.25s}#arenaHubHome .ac-kat:before{content:"";position:absolute;top:0;bottom:0;left:-60%;width:40%;background:linear-gradient(100deg,transparent,#ffffff38,transparent);transform:skewX(-20deg);animation:acParilti 6s ease-in-out infinite;pointer-events:none}#arenaHubHome .ac-kat:nth-child(2n):before{animation-delay:1.5s}#arenaHubHome .ac-kat:nth-child(3n):before{animation-delay:3s}#arenaHubHome .ac-ikon{animation:acYuz 3.6s ease-in-out infinite}}'+
'@keyframes acGel{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}@keyframes acParilti{0%,70%{left:-60%}100%{left:130%}}@keyframes acYuz{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}'+
'#arenaHubHome .ac-ok{flex:0 0 auto;position:relative;z-index:1;width:22px;height:22px;font-size:14px!important;border-radius:50%;border:2px solid #ffffffd9;display:grid;place-items:center;font:900 17px/1 system-ui;padding-bottom:2px;box-sizing:border-box}';
Object.keys(k).forEach(id=>{const c=k[id];css+='#arenaHubHome .ac-'+id+'{background:linear-gradient(135deg,'+c[0]+','+c[1]+');border:2px solid '+c[2]+';box-shadow:0 0 0 1px #0006 inset,0 6px 16px #0008,0 0 12px '+c[2]+'40}'+'#arenaHubHome .ac-'+id+' .ac-ikon{background-color:transparent}';});
const st=document.createElement('style');st.id='arenaKategoriKartlari';st.textContent=css;document.head.appendChild(st);})();
function categoryCount(c){if(c.id==='bilgi'&&window.ArenaZihinMeydani)return c.games.length+' Oyun';try{if(typeof findGames==='function')findGames();}catch(_){}const ready=c.games.filter(k=>!!found[k]||(k==='canliSalon'&&!!window.ArenaCanliSalon)||(k==='bilgiDuellosu'&&!!window.Arena)||(!!window.ArenaZihinMeydani&&window.ArenaZihinMeydani.varMi(k))||(['okey','yuzbir','batak'].includes(k)&&!!(window.ArenaMasaOyunlari&&window.ArenaMasaOyunlari.ac))||!!(window.ArenaMiniOyunlar&&window.ArenaMiniOyunlar.varMi&&window.ArenaMiniOyunlar.varMi(k))||!!(window.ArenaTankBattleCity&&window.ArenaTankBattleCity.varMi&&window.ArenaTankBattleCity.varMi(k))).length,coming=c.planned.length;return ready?ready+' Oyun'+(coming?' · '+coming+' yakında':''):(coming?'Yakında · '+coming+' oyun':'Yakında');}
home.innerHTML='<div class="ar-top"><button class="ar-top-btn" data-action="menu">☷</button><div class="ar-brand">ARENA<small>OYUN PLATFORMU</small></div><button class="ar-top-btn" data-action="settings">⚙</button></div>'+
'<div class="ar-profile"><div class="ar-avatar" id="arAvatar" data-action="profile"><span class="ar-guest-avatar">👤</span></div><div class="ar-player" data-action="profile"><div class="ar-player-name" id="arPlayerName">Misafir</div><div class="ar-level-line"><span class="ar-level-pill" id="arLevel">Seviye 1</span><span class="ar-xp" id="arXp">0 XP</span></div><div class="ar-xpbar"><i id="arXpBar"></i></div><button class="ar-login-state" id="arLoginState" data-action="profile" type="button">Google ile giriş yap</button></div><div class="ar-league"><img src="arena-league.webp" alt="Altın Lig"></div><div class="ar-wallet"><div class="ar-wallet-row"><span>🪙</span><b id="arGold">100</b><span>＋</span></div><div class="ar-wallet-row"><span>❤️</span><b id="arLives">3 / 3</b><span>＋</span></div></div></div>'+
'<div class="ar-shortcuts"><button class="ar-short" data-action="reward"><i>🎁</i>Günlük Ödül</button><button class="ar-short" data-action="tasks"><i>📋</i>Günlük Görev</button><button class="ar-short" data-action="achievements"><i>🏆</i>Başarılar</button><button class="ar-short" data-action="season"><i>🗓️</i>Sezon</button><button class="ar-short ar-short-market" data-action="market"><i>🏪</i>Market</button></div>'+
'<div class="ar-categories ac-yeni">'+catHtml()+'</div>'+
'<div class="ar-daily"><span class="ar-daily-target">🎯</span><span class="ar-daily-copy"><strong>Günün Görevi</strong><small>3 farklı oyun oyna.</small><span class="ar-progress"><i></i></span></span><span class="ar-daily-reward">🪙 +150</span></div>'+
'<div class="ar-section-title">🔥 Öne Çıkan Oyunlar</div><div class="ar-featured"><button class="ar-feature" data-feature="milyoner"><i>🏆</i><span class="ar-feature-label">Trilyoner</span></button><button class="ar-feature" data-feature="passaparola"><i>🔤</i><span class="ar-feature-label">LexiLoop</span></button><button class="ar-feature" data-feature="kelime"><i>🧩</i><span class="ar-feature-label">Harfler</span></button><button class="ar-feature" data-feature="rotasyon"><i>🔠</i><span class="ar-feature-label">Rotasyon</span></button><button class="ar-feature" data-feature="islem"><i>➗</i><span class="ar-feature-label">İşlem</span></button><button class="ar-feature" data-feature="okey"><i>🀄</i><span class="ar-feature-label">Okey</span></button></div>';
ana.insertBefore(home,ana.firstChild);ana.appendChild(view);document.documentElement.classList.add('arena-home-fixed');

home.querySelectorAll('.ar-cat-icon').forEach((el,i)=>{const art=['knowledge','words','table','logic','numbers','colors','memory','reflex'][i]||'knowledge';el.textContent='';el.style.setProperty('background-image','url(assets/game-art/'+art+'.svg)','important');el.style.setProperty('background-position','center','important');el.style.setProperty('background-size','contain','important');el.style.setProperty('background-repeat','no-repeat','important');el.style.setProperty('font-size','0','important');el.style.setProperty('display','block','important');});
home.querySelectorAll('.ar-feature i').forEach(el=>{el.style.setProperty('background-image','none','important');el.style.setProperty('background-position','center','important');});

function findGames(){const candidates=Array.from(ana.querySelectorAll('button')).filter(b=>!home.contains(b)&&!view.contains(b)&&!b.closest('#azHome'));Object.keys(defs).forEach(id=>{if(found[id]&&document.contains(found[id]))return;const d=defs[id],b=candidates.find(x=>d.re.test((x.id==='basla'?'Milyoner ':'')+(x.textContent||'').replace(/\s+/g,' ')));if(b){found[id]=b;b.classList.add('arena-original-game');}});}
const hide=document.createElement('style');hide.textContent='#ana .arena-original-game{position:absolute!important;left:-10000px!important;top:auto!important;width:1px!important;height:1px!important;overflow:hidden!important;opacity:0!important;pointer-events:none!important}';document.head.appendChild(hide);
function profile(authUser){try{const E=window.Ekonomi,P=window.Puan,current=window.firebase&&firebase.auth?firebase.auth().currentUser:null,u=authUser&&typeof authUser.uid==='string'?authUser:current,signed=!!(u&&!u.isAnonymous),google=u&&u.providerData?u.providerData.find(p=>p.providerId==='google.com'):null,display=signed?(u.displayName||(google&&google.displayName)||(u.email?u.email.split('@')[0]:'Üyemiz')):'Misafir',gold=E&&E.altin?E.altin():100,total=P&&P.toplam?P.toplam():0;let level=1;try{level=Math.max(1,Number(JSON.parse(localStorage.getItem('arenaMobileProgress')||'{}').seviye)||1);}catch(_){}const el=id=>document.getElementById(id);if(el('arPlayerName'))el('arPlayerName').textContent=signed?display:'Misafir';if(el('arLoginState')){el('arLoginState').textContent='Giriş yap';el('arLoginState').style.display=signed?'none':'inline-block';}if(el('arLevel'))el('arLevel').textContent='Seviye '+level;if(el('arXp'))el('arXp').textContent=total.toLocaleString('tr-TR')+' / '+(level*1000).toLocaleString('tr-TR')+' XP';if(el('arGold'))el('arGold').textContent=Number(gold).toLocaleString('tr-TR');if(el('arLives')&&typeof window.arenaCanSiniri==='function'){const n=window.arenaCanSiniri(u);el('arLives').textContent=n+' / '+n;}if(el('arXpBar'))el('arXpBar').style.width=(total%1000)/10+'%';const av=el('arAvatar');if(av){const initial=signed?String(display).trim().charAt(0).toLocaleUpperCase('tr'):'👤';const photo=signed&&((google&&google.photoURL)||u.photoURL);if(photo){let img=av.querySelector('img');if(!img){av.innerHTML='';img=document.createElement('img');img.alt='Profil fotoğrafı';img.referrerPolicy='no-referrer';img.decoding='async';img.onerror=function(){av.innerHTML='<span class="ar-guest-avatar">'+initial+'</span>';};av.appendChild(img);}if(img.getAttribute('src')!==photo)img.src=photo;}else{av.innerHTML='<span class="ar-guest-avatar">'+initial+'</span>';}}}catch(e){console.warn('ARENA profil güncellemesi:',e);}}
function navActive(key){const n=document.getElementById('arenaNeonNav');if(n)n.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.nav===key));}
let oyunKat=null;/* sahip 2026-12-13: oyundan çıkınca ana sayfaya değil, oyunun açıldığı kategori sayfasına dön */
function goHome(){const donKat=oyunKat;oyunKat=null;try{const op=home.querySelector('.ar-categories.is-open');if(op&&(!donKat||op.dataset.openCategory!==donKat))restoreCategories();}catch(_){}document.documentElement.classList.add('arena-home-fixed');view.hidden=true;home.hidden=false;ana.classList.remove('hidden');document.querySelectorAll('section.kart').forEach(s=>s.classList.add('hidden'));try{document.dispatchEvent(new Event('anasayfa'));}catch(_){}try{if(typeof menu==='function')menu();}catch(_){}navActive('home');if(donKat){try{const op=home.querySelector('.ar-categories.is-open');if(!op||op.dataset.openCategory!==donKat)category(donKat,false);}catch(_){}navActive('games');}ana.scrollTop=0;window.scrollTo(0,0);}
home.addEventListener('click',function(e){
  const back=e.target.closest('[data-category-back]');
  if(!back)return;
  e.preventDefault();e.stopImmediatePropagation();
  restoreCategories();
 },true);
function restoreCategories(){
 const panel=home.querySelector('.ar-categories');if(!panel)return;
 panel.classList.remove('is-open');delete panel.dataset.openCategory;
 panel.classList.add('ac-yeni');panel.innerHTML=catHtml();
 panel.querySelectorAll('.ar-cat-icon').forEach((el,i)=>{
   if(i>=6){el.textContent=i===6?'👁️':'⚡';return;}
   const positions=['0% 0%','20% 0%','40% 0%','60% 0%','80% 0%','100% 0%'];
   el.textContent='';
   el.style.setProperty('background-position',positions[i]||'0% 0%','important');
   el.style.setProperty('background-size','600% 300%','important');
   el.style.setProperty('background-repeat','no-repeat','important');
 });
 navActive('home');
 try{history.replaceState({arenaHome:true},'',location.pathname+location.search);}catch(_){}
}
// Sahip 2026-12-13: 3 sütunlu vitrin; ekrana sığmayan oyunlar dikey kaymadan sağa-sola sayfalarda (alt ok + nokta).
function vitrinSayfala(panel){const list=panel.querySelector('.akv-liste'),pager=panel.querySelector('.akv-pager');if(!list||!pager)return;
 const kartlar=Array.from(list.children).filter(e=>e.classList.contains('ar-game-card'));let sayfa=0,sayi=1,N=kartlar.length||1;
 function kur(){if(!list.isConnected||!list.clientWidth||!list.clientHeight)return;const cs=getComputedStyle(list),W=list.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),g=8,cw=(W-2*g)/3;let ch=Math.round(cw*1.06);
  pager.hidden=true;list.classList.remove('akv-cok');let H=list.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);let R=Math.max(1,Math.floor((H+g)/(ch+g)));
  // Sahip 2026-12-13 "3x4 olsun": sayfa başına sabit 3 sütun × 4 satır; yer azsa kartlar biraz basıklaşır.
  if(kartlar.length>R*3&&R<4)R=4;
  if(kartlar.length>R*3){pager.hidden=false;const pt=pager.getBoundingClientRect().top,alt=list.getBoundingClientRect().bottom-parseFloat(cs.paddingBottom);pager.hidden=true;if(alt>pt-6)H-=alt-pt+6;R=4}if(R>4)R=4;if(kartlar.length>R*3||R===4){const ch2=Math.floor((H-(R-1)*g)/R);if(ch2<ch)ch=Math.max(Math.round(cw*.78),ch2)}N=R*3;sayi=Math.max(1,Math.ceil(kartlar.length/N));
  const satir=Math.min(R,Math.ceil(kartlar.length/3));list.style.setProperty('--akv-cw',cw+'px');list.style.setProperty('--akv-ch',ch+'px');list.style.setProperty('--akv-r',satir);
  kartlar.forEach((k,i)=>{const p=Math.floor(i/N),j=i%N;k.style.setProperty('grid-column',String(p*3+j%3+1),'important');k.style.setProperty('grid-row',String(Math.floor(j/3)+1),'important');k.classList.toggle('akv-ilk',j%3===0)});
  list.classList.toggle('akv-cok',sayi>1);list.classList.add('akv-hazir');pager.hidden=sayi<2;const nok=pager.querySelector('span');nok.innerHTML='';for(let i=0;i<sayi;i++){const d=document.createElement('i');d.addEventListener('click',()=>git(i));nok.appendChild(d)}if(sayfa>=sayi)sayfa=sayi-1;isaretle();list.scrollLeft=sayfa*(W+g)}
 function isaretle(){pager.querySelectorAll('span i').forEach((d,i)=>d.classList.toggle('on',i===sayfa));pager.querySelector('[data-akv="-1"]').disabled=sayfa<=0;pager.querySelector('[data-akv="1"]').disabled=sayfa>=sayi-1}
 function git(i){sayfa=Math.max(0,Math.min(sayi-1,i));const g=8,cs=getComputedStyle(list),W=list.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);list.scrollTo({left:sayfa*(W+g),behavior:'smooth'});isaretle()}
 pager.querySelectorAll('[data-akv]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();git(sayfa+Number(b.dataset.akv))}));
 // Parmakla sağa-sola kaydırma: WebView'da yerel kaydırmaya güvenmeden kendi algılayıcımız (yatay hareket > 40px → sayfa değişir).
 let tx=0,ty=0,tAktif=false,kaydi=false;
 list.addEventListener('touchstart',e=>{if(sayi<2||e.touches.length!==1)return;tx=e.touches[0].clientX;ty=e.touches[0].clientY;tAktif=true;kaydi=false},{passive:true});
 list.addEventListener('touchmove',e=>{if(!tAktif)return;const dx=e.touches[0].clientX-tx,dy=e.touches[0].clientY-ty;if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){kaydi=true;if(e.cancelable)e.preventDefault()}},{passive:false});
 list.addEventListener('touchend',e=>{if(!tAktif)return;tAktif=false;const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2){kaydi=true;git(sayfa+(dx<0?1:-1))}});
 list.addEventListener('click',e=>{if(kaydi){e.preventDefault();e.stopPropagation();kaydi=false}},true);
 let zt=0;list.addEventListener('scroll',()=>{clearTimeout(zt);zt=setTimeout(()=>{const cs=getComputedStyle(list),W=list.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);const i=Math.round(list.scrollLeft/(W+8));if(i!==sayfa){sayfa=i;isaretle()}},90)},{passive:true});
 (function dene(n){kur();if(!list.classList.contains('akv-hazir')&&n<90)requestAnimationFrame(()=>dene(n+1))})(0);setTimeout(kur,300);/* Sahip 2026-12-15: oyundan dönünce kartlar küçük kalıyordu (liste daralmışken ölçülmüştü); liste boyu değişince yeniden diz. */try{let rw=0,rh=0;new ResizeObserver(()=>{if(!list.isConnected)return;if(list.clientWidth!==rw||list.clientHeight!==rh){rw=list.clientWidth;rh=list.clientHeight;kur()}}).observe(list)}catch(_){}if(!window.__akvBoyut){window.__akvBoyut=true;window.addEventListener('resize',()=>{const p=document.querySelector('#arenaHubHome .ar-categories.is-open');if(p&&p.__akvKur)p.__akvKur()})}panel.__akvKur=kur}
function canli(k){return !!(found[k]||(k==='canliSalon'&&window.ArenaCanliSalon)||(k==='bilgiDuellosu'&&window.Arena)||(window.ArenaZihinMeydani&&window.ArenaZihinMeydani.varMi(k))||(['okey','yuzbir','batak'].includes(k)&&window.ArenaMasaOyunlari)||(window.ArenaMiniOyunlar&&window.ArenaMiniOyunlar.varMi(k))||(window.ArenaTankBattleCity&&window.ArenaTankBattleCity.varMi(k)));}
/* Sahip 2026-12-15: kategoriler kalktı, ana sayfa bütün oyunları sayfa sayfa gösterir. */
function oyunlar(){findGames();const g=[];cats.forEach(c=>c.games.forEach(k=>{if(!g.includes(k)&&defs[k]&&canli(k))g.push(k)}));return g;}
function category(id,push){
 const c=cats.find(x=>x.id===id);if(!c)return;
 findGames();
 const panel=home.querySelector('.ar-categories');if(!panel)return;
 const live=c.games.filter(canli).map(k=>({id:k,...defs[k]}));
 const categoryArt={bilgi:'knowledge',kelime:'words',masa:'table',sudoku:'logic',sayi:'numbers',renk:'colors',dikkat:'memory',refleks:'reflex',zeka:'logic',klasik:'numbers',kart:'table',strateji:'logic',aksiyon:'reflex',diger:'colors'}[id]||'knowledge';
 const gameArt={passaparola:'words',kelime:'words',wordle:'words',rotasyon:'words',wordScramble:'words',miniSudoku:'logic',nonogram:'logic',game2048:'logic',minesweeper:'logic',memory:'numbers',islem:'numbers',matBulmaca:'numbers',mathSprint:'numbers',snake:'reflex',reflexTap:'reflex',carJam:'reflex',colorSort:'colors',liquidSort:'colors',ballSort:'colors',matchTriple:'colors',colorHunt:'colors',colorMemory:'colors'};
 // Sahip 2026-11-28: her oyunun kendi simgesi (tools/oyun-simgeleri.py → assets/game-art/oyun-<id>.svg).
 const OYUN_SIMGE=new Set(['tankBattleCity','superPati','tetrisPro','halkalar','kumblok','satranc','blokbulmaca','okbulmaca','blokKaydir','yapboz','halkalar','solitaire','okey','yuzbir','canliSalon','batak','checkers','connectFour','ticTacToe','passaparola','kelime','wordle','rotasyon','wordScramble','miniSudoku','game2048','memory','islem','mathSprint','snake','reflexTap','colorSort','matchTriple','colorHunt','colorMemory']);
 if(!document.getElementById('arKategoriSimetri')){const st=document.createElement('style');st.id='arKategoriSimetri';
  // Sahip 2026-11-28 "Oyunları yukarı alma. Simetrik olsun. Tüm kategoriler için": kartlar başlık ile alt menü arasında dikeyde ortalanır; sığmazsa üstten kayar (safe).
  st.textContent='html body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list.ar-inline-game-list{flex:1 1 auto!important;min-height:0!important;align-content:safe center!important;overflow-y:auto!important;padding-bottom:calc(var(--ar-alt-menu,118px) + env(safe-area-inset-bottom))!important;scroll-padding-bottom:calc(var(--ar-alt-menu,118px) + env(safe-area-inset-bottom))}';
  /* sahip 2026-11-28: son sıradaki kartlar alt menünün arkasında yarıda kalıyordu; liste alt menü kadar boşlukla biter */
  st.textContent+='html body #ana #arenaHubHome>.ar-categories.is-open>.zm{padding-bottom:calc(var(--ar-alt-menu,118px) + env(safe-area-inset-bottom))!important}';
  /* sahip 2026-12-13: kartlarda simge üstten, açıklama alttan kesiliyordu; kart içeriğe göre uzar, açıklama en çok 2 satır */
  st.textContent+='html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list.ar-inline-game-list{grid-auto-rows:auto!important;align-items:stretch!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-game-card{height:auto!important;min-height:132px!important;max-height:none!important;justify-content:flex-start!important;align-content:start!important;overflow:hidden!important;padding:12px!important;gap:6px!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-game-card>i{margin:0!important;flex:none!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-game-card small{display:-webkit-box!important;-webkit-box-orient:vertical!important;-webkit-line-clamp:2!important;overflow:hidden!important;overflow-wrap:normal!important;word-break:normal!important}';
  st.textContent+='html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin{display:flex!important;flex-direction:column!important;justify-content:flex-end!important;align-items:stretch!important;position:relative!important;height:auto!important;min-height:178px!important;max-height:none!important;padding:10px 12px 9px!important;gap:0!important;overflow:hidden!important;isolation:isolate!important;border:2px solid var(--kr)!important;border-radius:20px!important;background:radial-gradient(120% 75% at 62% 28%,color-mix(in srgb,var(--kr) 38%,transparent),transparent 62%),linear-gradient(165deg,#173262 0%,#0b1636 58%,#070d22 100%)!important;box-shadow:0 0 14px color-mix(in srgb,var(--kr) 55%,transparent),inset 0 0 18px color-mix(in srgb,var(--kr) 22%,transparent)!important;text-align:left!important;transition:transform .15s ease!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin:active{transform:scale(.97)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-sahne{position:absolute!important;inset:0 0 0 0!important;z-index:-1!important;display:block!important;pointer-events:none!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-sahne img{position:absolute!important;left:50%!important;top:4px!important;width:62%!important;max-width:150px!important;height:auto!important;transform:translateX(-30%) rotate(-6deg)!important;opacity:.92!important;filter:drop-shadow(0 8px 14px rgba(0,0,0,.6)) drop-shadow(0 0 16px color-mix(in srgb,var(--kr) 60%,transparent))!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-sahne::after{content:""!important;position:absolute!important;inset:0!important;background:linear-gradient(180deg,transparent 30%,rgba(6,11,30,.78) 62%,rgba(5,9,26,.96) 100%)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>i.ar-game-art{position:absolute!important;left:8px!important;top:8px!important;display:grid!important;place-items:center!important;width:40px!important;height:40px!important;min-width:0!important;margin:0!important;padding:3px!important;box-sizing:border-box!important;border-radius:11px!important;background:rgba(8,16,40,.85)!important;border:1px solid color-mix(in srgb,var(--kr) 70%,#fff 0%)!important;box-shadow:0 3px 8px rgba(0,0,0,.5)!important;z-index:2!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>i.ar-game-art img{width:100%!important;height:100%!important;object-fit:contain!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>span{display:block!important;position:relative!important;z-index:1!important;width:auto!important;min-width:0!important;padding-right:0!important;overflow:visible!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin strong{display:block!important;font-size:clamp(16px,4.6vw,20px)!important;line-height:1.1!important;font-weight:900!important;color:#fff!important;text-shadow:0 2px 0 rgba(0,0,0,.65),0 0 10px rgba(0,0,0,.6)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin small{display:-webkit-box!important;-webkit-box-orient:vertical!important;-webkit-line-clamp:2!important;overflow:hidden!important;margin-top:3px!important;padding-right:40px!important;font-size:clamp(11px,3.1vw,13px)!important;line-height:1.2!important;color:#e8eefc!important;text-shadow:0 1px 2px #000!important;overflow-wrap:normal!important;word-break:normal!important;white-space:normal!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-oyna{position:absolute!important;right:9px!important;bottom:22px!important;z-index:2!important;width:34px!important;height:34px!important;border-radius:50%!important;background:radial-gradient(circle at 35% 30%,#2a3f78,#0a1536)!important;border:2px solid var(--kr)!important;box-shadow:0 0 10px color-mix(in srgb,var(--kr) 70%,transparent)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-oyna::before{content:""!important;position:absolute!important;left:12px!important;top:9px!important;border-style:solid!important;border-width:7px 0 7px 12px!important;border-color:transparent transparent transparent #ffc21a!important;filter:drop-shadow(0 0 3px #ff9d00)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-alt{display:flex!important;align-items:center!important;gap:7px!important;position:relative!important;z-index:1!important;margin-top:6px!important;text-decoration:none!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-alt b{font-size:13px!important;line-height:1!important;color:#ffd23a!important;text-shadow:0 0 6px #ffae00!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-alt s{display:block!important;flex:0 1 62%!important;height:3px!important;border-radius:3px!important;text-decoration:none!important;background:linear-gradient(90deg,var(--kr),color-mix(in srgb,var(--kr) 25%,transparent))!important;box-shadow:0 0 6px var(--kr)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin .oo-cip{top:8px!important;right:8px!important;z-index:3!important}';
  st.textContent+='html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-sahne.akv-3d img{left:0!important;top:0!important;width:100%!important;max-width:none!important;height:100%!important;object-fit:cover!important;object-position:center 30%!important;transform:none!important;opacity:1!important;filter:saturate(1.1)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-sahne.akv-3d::after{background:linear-gradient(180deg,rgba(0,0,0,0) 38%,rgba(6,10,30,.55) 58%,rgba(5,9,26,.92) 82%,rgba(5,9,26,.97) 100%)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin{min-height:190px!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>i.ar-game-art{width:44px!important;height:44px!important;border:2px solid var(--kr)!important;box-shadow:0 3px 10px rgba(0,0,0,.6),0 0 8px color-mix(in srgb,var(--kr) 60%,transparent)!important}';
  st.textContent+='html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list.akv-liste.akv-liste:not(.akv-hazir){visibility:hidden!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list.akv-liste.akv-liste{display:grid!important;grid-template-columns:none!important;grid-auto-flow:column!important;grid-auto-columns:var(--akv-cw,31%)!important;grid-template-rows:repeat(var(--akv-r,4),var(--akv-ch,120px))!important;grid-auto-rows:var(--akv-ch,120px)!important;gap:8px!important;align-content:center!important;justify-content:start!important;overflow-x:hidden!important;overflow-y:hidden!important;scrollbar-width:none!important;padding-left:10px!important;padding-right:10px!important;scroll-padding-left:10px!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list.akv-liste.akv-liste::-webkit-scrollbar{display:none}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list.akv-liste.akv-liste.akv-cok{clip-path:inset(-20px 10px -20px 10px);overflow-x:hidden!important;touch-action:pan-y!important;}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list.akv-liste.akv-liste.akv-cok>.akv-ilk{scroll-snap-align:start!important;scroll-snap-stop:always!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin{width:auto!important;height:var(--akv-ch,120px)!important;min-height:0!important;max-height:none!important;padding:6px 7px 6px!important;border-radius:16px!important;border-width:2px!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>i.ar-game-art{display:none!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin small{display:none!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>span{padding-right:0!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin strong{font-size:clamp(12px,3.6vw,17px)!important;line-height:1.08!important;letter-spacing:-.2px!important;white-space:normal!important;display:-webkit-box!important;-webkit-box-orient:vertical!important;-webkit-line-clamp:2!important;overflow:hidden!important;text-shadow:0 2px 0 #000,0 0 8px #000!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-sahne.akv-3d img{object-position:center 28%!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-sahne.akv-3d::after{background:linear-gradient(180deg,rgba(0,0,0,0) 46%,rgba(6,10,30,.6) 70%,rgba(5,9,26,.95) 100%)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-oyna{width:clamp(26px,7.6vw,34px)!important;height:clamp(26px,7.6vw,34px)!important;right:6px!important;bottom:6px!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-oyna::before{left:38%!important;top:50%!important;transform:translateY(-50%)!important;border-width:clamp(5px,1.6vw,7px) 0 clamp(5px,1.6vw,7px) clamp(8px,2.5vw,12px)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-alt{margin-top:4px!important;padding-right:clamp(30px,8.6vw,40px)!important;gap:5px!important;min-height:clamp(26px,7.6vw,34px)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-alt b{font-size:clamp(13px,3.8vw,17px)!important;filter:drop-shadow(0 0 4px #ffae00)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin>.akv-alt s{flex:1 1 auto!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.ar-kart-vitrin.ar-kart-vitrin .oo-cip{top:5px!important;right:5px!important;height:19px!important;padding:0 6px!important;font-size:10px!important;gap:2px!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.akv-pager{position:fixed!important;left:0;right:0;bottom:calc(var(--ar-alt-menu,118px) + env(safe-area-inset-bottom) + 4px);z-index:30;display:flex;align-items:center;justify-content:center;gap:16px;pointer-events:none}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.akv-pager[hidden]{display:none!important}.akv-pager button{pointer-events:auto;width:46px;height:34px;border-radius:17px;border:2px solid #3f6fd8;background:linear-gradient(180deg,#1c2f7a,#0c1640);color:#fff;font:900 22px/1 system-ui;box-shadow:0 0 10px #2f6bff66}.akv-pager button:disabled{opacity:.35}.akv-pager span{display:flex;gap:8px;pointer-events:auto}.akv-pager span i{width:9px;height:9px;border-radius:50%;background:#8a97c9;cursor:pointer}.akv-pager span i.on{background:#ffc21a;box-shadow:0 0 8px #ffb000;transform:scale(1.25)}';
  document.head.appendChild(st);}
 // Sahip 2026-12-13: masa hariç tüm kategorilerde vitrin kartı (renkli parlak çerçeve, büyük sahne görseli, köşe simgesi, oynat düğmesi, yıldız + çizgi).
 const vitrin=id!=='masa',KRENK=['#3ee06a','#ffb627','#a65bff','#2f9bff'];
 // Sahip 2026-12-13 "3 boyutlu olsun": her oyunun 3B sahne görseli (tools/kart3d-studio.js → assets/kart3d/<id>.webp).
 const KART3D=new Set(["ballSort", "blokKaydir", "blokbulmaca", "carJam", "colorHunt", "colorMemory", "colorSort", "game2048", "halkalar", "islem", "kelime", "kumblok", "liquidSort", "matchTriple", "mathSprint", "memory", "miniSudoku", "okbulmaca", "passaparola", "reflexTap", "renkBlok", "rotasyon", "satranc", "snake", "solitaire", "superPati", "tankBattleCity", "tetrisPro", "ticTacToe", "wordScramble", "yapboz"]);
 // Açılış hızı: kategori kartlarının 3B görselleri ana sayfa açıldıktan sonra boşta sırayla önbelleğe alınır, kategori açılınca beklenmez
 if(!window.__kart3dOnYukle)(function(){window.__kart3dOnYukle=1;const sira=Array.from(KART3D);let i=0;const bosta=window.requestIdleCallback||function(f){return setTimeout(f,200);};function sonraki(){if(i>=sira.length)return;const im=new Image();im.decoding='async';im.onload=im.onerror=function(){bosta(sonraki);};im.src='assets/kart3d/'+sira[i++]+'.webp?v=3';}function basla(){setTimeout(function(){bosta(sonraki);},1500);}if(document.readyState==='complete')basla();else window.addEventListener('load',basla,{once:true});})();
 const cards=live.map((g,n)=>{const src='assets/game-art/'+(OYUN_SIMGE.has(g.id)?'oyun-'+g.id:(gameArt[g.id]||categoryArt))+'.svg';
  if(!vitrin)return '<button class="ar-game-card'+(g.id==='diniMilyoner'?' ar-dini-card':'')+'" data-launch="'+g.id+'"><i class="ar-game-art"><img loading="eager" decoding="async" src="'+src+'" alt=""></i><span><strong>'+g.name+'</strong><small>'+g.desc+'</small></span></button>';
  const r=KRENK[n===0?0:1+((n-1)%3)];
  return '<button class="ar-game-card ar-kart-vitrin'+(g.id==='diniMilyoner'?' ar-dini-card':'')+'" style="--kr:'+r+'" data-launch="'+g.id+'"><b class="akv-sahne'+(KART3D.has(g.id)?' akv-3d':'')+'" aria-hidden="true"><img loading="eager" decoding="async" src="'+(KART3D.has(g.id)?'assets/kart3d/'+g.id+'.webp?v=3':src)+'" alt=""></b><i class="ar-game-art"><img loading="eager" decoding="async" src="'+src+'" alt=""></i><span><strong>'+g.name+'</strong><small>'+g.desc+'</small></span><em class="akv-oyna" aria-hidden="true"></em><u class="akv-alt" aria-hidden="true"><b>🏆</b><s></s></u></button>';}).join('');
 const planned=c.planned.map(n=>'<div class="ar-game-card soon"><i>🔒</i><span><strong>'+n+'</strong><small>Yakında eklenecek</small></span></div>').join('');
 panel.classList.add('is-open');panel.classList.remove('ac-yeni');panel.dataset.openCategory=id;
 const zihin=id==='bilgi'&&window.ArenaZihinMeydani;
 const head='<div class="ar-inline-category-head"><button type="button" class="ar-inline-back" data-category-back aria-label="Kategorilere dön">←</button><span>'+c.icon+' '+c.name+'</span></div>';
 // Sahip 2026-11-28: Bilgi Oyunları'nın üst şeridi Strateji Oyunları'ndakiyle aynı (banner yerine ortak başlık).
 panel.innerHTML=zihin?head+window.ArenaZihinMeydani.html():head+'<div class="ar-inline-game-list'+(vitrin?' akv-liste':'')+'">'+(cards+planned)+'</div>'+(vitrin?'<nav class="akv-pager" hidden><button type="button" data-akv="-1" aria-label="Önceki sayfa">‹</button><span></span><button type="button" data-akv="1" aria-label="Sonraki sayfa">›</button></nav>':'');
 if(vitrin&&!zihin)vitrinSayfala(panel);
panel.querySelectorAll('[data-launch]').forEach(function(card){
   card.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();girisAc(card.dataset.launch);});
 });
 view.hidden=true;home.hidden=false;document.documentElement.classList.add('arena-home-fixed');navActive('games');
 if(push)try{history.pushState({arenaCategory:id},'','#kategori-'+id);}catch(_){}
}
/* sahip 2026-12-19: kartlardan açılan oyunlar önce oyun girişi (zorluk + Hemen Oyna / Oda Kur) */
function girisAc(id){try{if(window.ArenaOyunGiris&&window.ArenaOyunGiris.var(id)&&window.ArenaOyunGiris.ac(id))return;}catch(_){}launchGame(id);}
function launchGame(id){if(!defs[id])return false;let opened=false;oyunKat=null;/* sahip 2026-12-16: her oyundan çıkınca ana sayfa (kategori değil) */try{if(['okey','yuzbir','batak','canliSalon'].includes(id)&&window.ArenaSalonLobi){/* sahip 2026-12-16: masa oyunları önce Oyun Salonu lobisi */opened=window.ArenaSalonLobi.ac(id)!==false;}else if(id==='milyoner'){const game=document.getElementById('oyun'),start=document.getElementById('basla');if(typeof window.ArenaLaunchMilyoner==='function')opened=window.ArenaLaunchMilyoner()===true;if(!opened&&typeof window.guvenliBaslat==='function'){window.guvenliBaslat();opened=!!(game&&!game.classList.contains('hidden'));}if(!opened&&start){start.click();opened=!!(game&&!game.classList.contains('hidden'));}if(!opened&&game){opened=getComputedStyle(game).display!=='none'&&getComputedStyle(game).visibility!=='hidden';}}else if(window.ArenaTankBattleCity&&window.ArenaTankBattleCity.varMi(id)){opened=window.ArenaTankBattleCity.ac(id)!==false;}else if(window.ArenaZihinMeydani&&window.ArenaZihinMeydani.varMi(id)){opened=window.ArenaZihinMeydani.ac(id)!==false;}else if(id==='bilgiDuellosu'&&window.Arena&&typeof window.Arena.meydanOku==='function'){window.Arena.meydanOku();opened=true;}else if(id==='canliSalon'&&window.ArenaCanliSalon){opened=window.ArenaCanliSalon.ac()!==false;}else if(['okey','yuzbir','batak'].includes(id)&&window.ArenaMasaOyunlari&&typeof window.ArenaMasaOyunlari.ac==='function'){window.ArenaMasaOyunlari.ac(id);opened=true;}else if(window.ArenaMiniOyunlar&&window.ArenaMiniOyunlar.varMi(id)){opened=window.ArenaMiniOyunlar.ac(id)!==false;}else{findGames();let b=found[id];if(!b||!document.contains(b)){const d=defs[id];if(d){b=Array.from(ana.querySelectorAll('button')).find(x=>!home.contains(x)&&!view.contains(x)&&d.re.test((x.id==='basla'?'Milyoner ':'')+(x.textContent||'').replace(/\\s+/g,' ')));if(b)found[id]=b;}}if(b&&typeof b.click==='function'&&!b.disabled){b.click();opened=true;}}}catch(err){console.error('ARENA oyun başlatma hatası:',id,err);}if(opened){/* Bilgi Düellosu yalnız Meydan Oku penceresini açar: ana sayfa düzeni kalmalı (sahip 2026-11-28 ekran kaydı: sayfa bozuluyordu) */if(id!=='bilgiDuellosu')document.documentElement.classList.remove('arena-home-fixed');try{window.dispatchEvent(new CustomEvent('arena:game-start',{detail:{id:id}}));}catch(_){}return;}document.documentElement.classList.add('arena-home-fixed');soon('Bu oyun şu anda açılamadı: '+(defs[id]?.name||id));}window.ArenaOyunAc=launchGame;
function dailyMission(){const el=document.querySelector('#arenaHubHome .ar-daily');if(!el)return;let key='arenaDailyGames_'+new Date().getFullYear()+'-'+(new Date().getMonth()+1)+'-'+new Date().getDate(),data={games:[],claimed:false};try{data=JSON.parse(localStorage.getItem(key)||'null')||data;}catch(_){}const count=Math.min(3,(data.games||[]).length),small=el.querySelector('.ar-daily-copy small'),bar=el.querySelector('.ar-progress i'),reward=el.querySelector('.ar-daily-reward');if(small)small.textContent=count>=3?'Görev tamamlandı! Günlük ödülünü kazandın.':count+'/3 farklı oyun oynadın.';if(bar)bar.style.width=(count/3*100)+'%';if(reward)reward.textContent=count>=3?'✓ Tamamlandı':'🪙 +150';}
window.addEventListener('arena:game-start',e=>{const id=e.detail&&e.detail.id;if(!id)return;let key='arenaDailyGames_'+new Date().getFullYear()+'-'+(new Date().getMonth()+1)+'-'+new Date().getDate(),data={games:[],claimed:false};try{data=JSON.parse(localStorage.getItem(key)||'null')||data;}catch(_){}data.games=Array.from(new Set([...(data.games||[]),id]));if(data.games.length>=3&&!data.claimed){data.claimed=true;try{if(window.Ekonomi&&Ekonomi.ekle){Ekonomi.ekle(150);profile();}}catch(_){}}try{localStorage.setItem(key,JSON.stringify(data));}catch(_){}dailyMission();});
function league(){if(window.Arena&&Arena.ac)Arena.ac('siralama');else alert('Lig sıralaması yüklenemedi.');}
function challenge(){if(window.Arena&&Arena.meydanOku)Arena.meydanOku();else alert('Meydan Oku bölümü yüklenemedi.');}
function account(){if(window.Hesap&&Hesap.ac)Hesap.ac();else if(window.ArenaAuth&&ArenaAuth.ac)ArenaAuth.ac();else alert('Profil bölümü yüklenemedi.');}
function soon(n){if(window.Ekonomi&&Ekonomi.sor)Ekonomi.sor(n,'Bu bölüm sonraki geliştirme aşamasında açılacak.',[{t:'Tamam',c:'gri'}]);else alert(n+' bölümü yakında açılacak.');}
window.ArenaHub={cats:cats,defs:defs,oyunlar:oyunlar,category:category,restoreCategories:restoreCategories,launchGame:launchGame,goHome:goHome,league:league,challenge:challenge,account:account,soon:soon,profile:profile,categoryCount:categoryCount,navActive:navActive};
home.addEventListener('click',e=>{const back=e.target.closest('[data-category-back]');if(back){e.preventDefault();restoreCategories();return;}const launch=e.target.closest('[data-launch]');if(launch){e.preventDefault();girisAc(launch.dataset.launch);return;}const c=e.target.closest('[data-category]');if(c){category(c.dataset.category,true);return;}const a=e.target.closest('[data-action]');if(a){const k=a.dataset.action;if(k==='update'){if(window.arenaGuncellemeKarti)window.arenaGuncellemeKarti();else window.location.assign('https://github.com/FatihKoc81/Arena/releases/latest/download/Arena.apk');return;}if(k==='allgames'){navActive('games');return;}if(k==='league')return league();if(k==='friends')return window.ArenaArkadas?ArenaArkadas.panel():soon('Arkadaşlar');if(k==='menu')return arenaOpenMenu();if(k==='settings'||k==='profile'||k==='login')return account();if(k==='market'&&window.Ekonomi&&Ekonomi.dukkan)return Ekonomi.dukkan();const names={reward:'Günlük Ödül',tasks:'Günlük Görevler',achievements:'Başarılar',season:'Sezon',market:window.ARENA_PLAY?'Market':'Market / Altın Satın Al'};return soon(names[k]||'ARENA');}const f=e.target.closest('[data-feature]');if(f){launchGame(f.dataset.feature);}});
view.addEventListener('click',e=>{const b=e.target.closest('.ar-back');if(b){e.preventDefault();view.hidden=true;home.hidden=false;document.documentElement.classList.add('arena-home-fixed');navActive('home');ana.scrollTop=0;try{history.replaceState({arenaHome:true},'',location.pathname+location.search);}catch(_){}return;}const l=e.target.closest('[data-launch]');if(l)girisAc(l.dataset.launch);});
if(!document.getElementById('arenaNeonNav')){const nav=document.createElement('nav');nav.id='arenaNeonNav';nav.innerHTML='<button class="active" data-nav="home"><i>⌂</i>Ana Sayfa</button><button data-nav="games"><i>🎮</i>Oyunlar</button><button data-nav="league"><i>🥇</i>Lig</button><button data-nav="challenge"><i>⚔️</i>Meydan Oku</button><button data-nav="friends"><i>👥</i>Arkadaşlar</button><button data-nav="profile"><i>♟</i>Profil</button>';document.body.appendChild(nav);nav.addEventListener('click',e=>{const b=e.target.closest('[data-nav]');if(!b)return;const k=b.dataset.nav;if(k==='home'){oyunKat=null;return goHome();}if(k==='games'){document.documentElement.classList.add('arena-home-fixed');view.hidden=true;home.hidden=false;navActive('games');return;}navActive(k);if(k==='league')league();else if(k==='challenge')challenge();else if(k==='friends'){if(window.ArenaArkadas)ArenaArkadas.panel();else soon('Arkadaşlar');}else account();});}
if(title)title.addEventListener('click',e=>{const hs=e.target.closest('[data-header-hotspot]');if(hs){e.preventDefault();e.stopImmediatePropagation();const k=hs.dataset.headerHotspot;if(k==='home'){oyunKat=null;goHome();}else if(k==='settings')account();else if(k==='notifications'){if(window.ArenaOda&&ArenaOda.davetler)ArenaOda.davetler();else soon('Bildirimler');}else if(k==='menu')arenaOpenMenu();return;}e.preventDefault();e.stopImmediatePropagation();oyunKat=null;goHome();},true);
home.querySelector('.ar-brand').addEventListener('click',()=>{oyunKat=null;goHome();});
findGames();new MutationObserver(findGames).observe(ana,{childList:true,subtree:true});
window.addEventListener('load',()=>{findGames();profile();dailyMission();});window.addEventListener('focus',profile);
(function bindProfileAuth(){let tries=0;function bind(){if(!window.firebase||!firebase.apps||!firebase.apps.length||!firebase.auth){if(tries++<100)setTimeout(bind,200);return;}try{firebase.auth().onAuthStateChanged(u=>profile(u));}catch(e){console.warn('ARENA profil oturumu:',e);}}bind();})();window.addEventListener('arena:game-close',function(){
  /* The table game owns a full-screen fixed layer. When it closes, restore
     ARENA's fixed home geometry without destroying the category the player came from. */
  document.documentElement.classList.add('arena-home-fixed');
  const panel=home.querySelector('.ar-categories');
  navActive(panel&&panel.classList.contains('is-open')?'games':'home');
  profile();
  ana.scrollTop=0;
  window.scrollTo(0,0);
});
window.addEventListener('arena:home',goHome);
// Sahip 2026-11-28: oyunun "Ana Menü" düğmesi (LexiDuel, LexiLoop…) #ana'yı yeniden gösteriyor ama ana sayfa düzenini
// (arena-home-fixed) geri koymuyordu; açık kategori sayfası bozuk görünüyordu. #ana görünür olunca düzen geri gelir.
window.arenaAnaSayfa=goHome;
// Sahip 2026-12-13: telefon yan dönünce ana sayfa / kategori sayfası da dönüyordu. Ana sayfa dikeye kilitli;
// oyun açıkken serbest (masa oyunları kendi yatay kilidini koyar, onlara dokunulmaz).
(function(){const MASA=['okey','yuzbir','batak','canliSalon','tankBattleCity','superPati','solitaire','mangala','bilardo'];let sonOyun='';
 function ek(){try{const C=window.Capacitor;if(!C)return null;let p=C.Plugins&&C.Plugins.ScreenOrientation;if(!p&&typeof C.registerPlugin==='function')p=C.registerPlugin('ScreenOrientation');return p||null;}catch(_){return null;}}
 function dikey(){const p=ek();try{if(p&&p.lock){p.lock({orientation:'portrait'}).catch(()=>{});return;}}catch(_){}try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('portrait').catch(()=>{});}catch(_){}}
 function serbest(){const p=ek();try{if(p&&p.unlock){p.unlock().catch(()=>{});return;}}catch(_){}try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock();}catch(_){}}
 window.addEventListener('arena:game-start',e=>{sonOyun=(e.detail&&e.detail.id)||'';});
 let durum=null;function bak(){const r=document.documentElement,anaGor=!ana.classList.contains('hidden')&&!ana.hidden,ev=r.classList.contains('arena-home-fixed')&&anaGor;
  if(ev&&window.ArenaMasaAcik&&window.ArenaMasaAcik()){durum=null;}else if(ev&&durum!=='dikey'){durum='dikey';dikey();}else if(!ev&&durum!=='serbest'){durum='serbest';if(!MASA.includes(sonOyun))dikey();/* sahip 2026-12-15: dikey oyunlar yana dönmesin */}}
 try{new MutationObserver(()=>setTimeout(bak,0)).observe(document.documentElement,{attributes:true,attributeFilter:['class']});new MutationObserver(()=>setTimeout(bak,0)).observe(ana,{attributes:true,attributeFilter:['class','hidden']});}catch(_){}
 bak();setTimeout(bak,800);document.addEventListener('visibilitychange',()=>{if(!document.hidden){durum=null;bak();}});})();
// alt menünün gerçek yüksekliği (liste sonunda o kadar boşluk bırakılır)
setInterval(()=>{try{let h=0;['azNav','arenaNeonNav'].forEach(x=>{const n=document.getElementById(x);if(n&&getComputedStyle(n).display!=='none'){const t=n.getBoundingClientRect().top;if(t>0&&t<innerHeight)h=Math.max(h,innerHeight-t);}});document.documentElement.style.setProperty('--ar-alt-menu',Math.max(24,Math.min(260,Math.round(h)+12))+'px');}catch(_){}},700);
// Sahip 2026-11-28 "üstte ARENA varsa tıklayınca ana sayfaya götürsün": Harf Rotası'nın ⚡ARENA⚡ yazısı ve
// Milyoner / Dini İmtihan'ın ARENA logosu ana sayfaya döner (önce oyun kendi kapanışını yapar).
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('#cmBack,.ya-bas .ya-logo');if(!t)return;e.preventDefault();e.stopImmediatePropagation();
 try{if(t.id==='cmBack'){const cm=document.getElementById('cm');if(cm)cm.style.display='none';}}catch(_){}
 try{const dm=t.closest('#arenaDiniMillion');if(dm){const h=dm.querySelector('[data-dm="home"]');if(h)h.click();}}catch(_){}
 goHome();},true);
// Bindirme (overlay) oyunlar kapanınca ana sayfa düzeni geri gelmiyordu (launchGame arena-home-fixed'i kaldırıyor):
// ekranın ortasında artık #ana görünüyorsa düzen geri konur.
setInterval(()=>{const r=document.documentElement;if(r.classList.contains('arena-home-fixed')||ana.classList.contains('hidden')||ana.hidden)return;
 const el=document.elementFromPoint(innerWidth/2,innerHeight/2);if(!el||ana.contains(el)||el===document.body||el===r)r.classList.add('arena-home-fixed');},400);
try{new MutationObserver(()=>{if(!ana.classList.contains('hidden')&&!ana.hidden&&!document.documentElement.classList.contains('arena-home-fixed'))document.documentElement.classList.add('arena-home-fixed');}).observe(ana,{attributes:true,attributeFilter:['class','hidden']});}catch(_){}window.addEventListener('anasayfa',goHome);window.addEventListener('popstate',e=>{const panel=home.querySelector('.ar-categories');if(panel&&panel.classList.contains('is-open')){restoreCategories();}else if(!view.hidden)goHome();});if(window.Puan&&Puan.degisti)Puan.degisti(profile);setTimeout(profile,300);setTimeout(profile,1200);
/* Unified responsive home layout: identical on web and APK. */
const unifiedHome=document.createElement('style');
unifiedHome.id='arenaUnifiedResponsiveHome';
unifiedHome.textContent=`
html.arena-web-app #arenaHubHome .ar-section-title,
html.arena-native-app #arenaHubHome .ar-section-title{display:flex!important}
html.arena-web-app #arenaHubHome .ar-featured,
html.arena-native-app #arenaHubHome .ar-featured{display:grid!important}
body{padding-bottom:calc(86px + env(safe-area-inset-bottom))!important}
#ana{display:block!important;min-height:0!important;height:auto!important;padding:0 7px 16px!important;overflow:visible!important}
#arenaHubHome{display:flex!important;flex:0 0 auto!important;flex-direction:column!important;justify-content:flex-start!important;align-items:stretch!important;gap:12px!important;min-height:0!important;height:auto!important;padding:4px 0 16px!important}
#arenaHubHome .ar-profile{display:grid!important;grid-template-columns:clamp(54px,15vw,64px) minmax(0,1fr) clamp(48px,14vw,58px) clamp(88px,26vw,112px)!important;align-items:center!important;gap:6px!important;width:100%!important;height:auto!important;min-height:80px!important;margin:0!important;padding:6px 8px!important;box-sizing:border-box!important;overflow:visible!important}
#arenaHubHome .ar-avatar{display:grid!important;place-items:center!important;width:clamp(52px,15vw,60px)!important;height:clamp(52px,15vw,60px)!important;min-width:0!important;min-height:0!important;align-self:center!important;justify-self:center!important;overflow:hidden!important;border:3px solid #ffd35a!important;border-radius:50%!important;background:linear-gradient(145deg,#f6d878,#9b5a16)!important;box-shadow:0 0 10px #ffcc4e88,inset 0 1px #fff8!important;box-sizing:border-box!important}
#arenaHubHome .ar-avatar img{display:block!important;width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;object-fit:cover!important;object-position:center!important;border-radius:50%!important}
#arenaHubHome .ar-player{min-width:0!important;align-self:center!important}
#arenaHubHome .ar-player-name{font-size:clamp(12px,3.6vw,17px)!important;line-height:1.15!important}
#arenaHubHome .ar-level-line{display:flex!important;flex-wrap:wrap!important;gap:5px!important;margin-top:5px!important}
#arenaHubHome .ar-level-pill{font-size:11px!important;padding:4px 7px!important}
#arenaHubHome .ar-xp{font-size:10px!important}
#arenaHubHome .ar-xpbar{height:5px!important;margin-top:5px!important}
#arenaHubHome .ar-league{display:grid!important;place-items:center!important;width:100%!important;height:58px!important;min-width:0!important}
#arenaHubHome .ar-league img{display:block!important;width:100%!important;height:56px!important;object-fit:contain!important}
#arenaHubHome .ar-wallet{display:grid!important;grid-template-columns:1fr!important;gap:5px!important;min-width:0!important}
#arenaHubHome .ar-wallet-row{display:flex!important;align-items:center!important;justify-content:space-between!important;min-width:0!important;height:31px!important;min-height:31px!important;padding:3px 6px!important;font-size:11px!important;line-height:1!important;gap:3px!important;border-radius:10px!important}
#arenaHubHome .ar-wallet-row b{font-size:15px!important;line-height:1!important}
#arenaHubHome .ar-shortcuts{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:5px!important;margin:0!important}
#arenaHubHome .ar-short{display:flex!important;align-items:center!important;justify-content:center!important;min-width:0!important;width:100%!important;height:68px!important;min-height:68px!important;padding:4px 1px!important;gap:4px!important;font-size:clamp(8px,2.5vw,10px)!important;line-height:1.08!important;white-space:normal!important}
#arenaHubHome .ar-short i{font-size:clamp(19px,5.4vw,25px)!important;line-height:1!important}
#arenaHubHome .ar-categories{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important;margin:0!important}
#arenaHubHome .ar-cat{display:grid!important;grid-template-columns:clamp(54px,16vw,70px) minmax(0,1fr)!important;align-items:center!important;gap:6px!important;width:100%!important;height:clamp(72px,20vw,82px)!important;min-height:clamp(72px,20vw,82px)!important;padding:6px 8px!important;border-radius:16px!important;box-sizing:border-box!important}
#arenaHubHome .ar-cat-icon{display:block!important;width:100%!important;height:clamp(52px,15vw,66px)!important;min-width:0!important;min-height:0!important;font-size:0!important;background-size:600% 300%!important;background-repeat:no-repeat!important}
#arenaHubHome .ar-cat-copy{min-width:0!important}
#arenaHubHome .ar-cat-copy strong{display:block!important;font-size:clamp(13px,3.7vw,17px)!important;line-height:1.12!important;overflow-wrap:anywhere!important}
#arenaHubHome .ar-cat-copy small{display:block!important;font-size:clamp(10px,2.9vw,12px)!important;margin-top:4px!important}
#arenaHubHome .ar-daily{display:grid!important;grid-template-columns:48px minmax(0,1fr) auto!important;align-items:center!important;gap:7px!important;width:100%!important;height:auto!important;min-height:66px!important;margin:0!important;padding:8px 9px!important;box-sizing:border-box!important}
#arenaHubHome .ar-daily-target{font-size:36px!important}
#arenaHubHome .ar-daily-copy{min-width:0!important}
#arenaHubHome .ar-daily-copy strong{font-size:14px!important}
#arenaHubHome .ar-daily-copy small{font-size:11px!important}
#arenaHubHome .ar-daily-reward{padding:6px 8px!important;font-size:13px!important}
#arenaHubHome .ar-section-title{display:flex!important;align-items:center!important;justify-content:space-between!important;margin:2px 2px 0!important;font-size:clamp(16px,4.5vw,20px)!important}
#arenaHubHome .ar-section-title small{font-size:11px!important}
#arenaHubHome .ar-featured{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:6px!important;width:100%!important;margin:0!important;padding:0 0 4px!important}
#arenaHubHome .ar-feature{display:block!important;min-width:0!important;padding:0!important;font-size:clamp(8px,2.5vw,10px)!important;line-height:1.12!important}
#arenaHubHome .ar-feature i{display:grid!important;place-items:center!important;width:100%!important;height:clamp(42px,13vw,54px)!important;margin:0 0 4px!important;border:1px solid #527db8!important;border-radius:12px!important;background:linear-gradient(145deg,#173d70,#211342)!important;background-image:none!important;box-shadow:inset 0 1px #ffffff24,0 4px 10px #0008!important;font-size:clamp(22px,6vw,27px)!important;font-style:normal!important}
#arenaHubCategory{padding:2px 0 18px!important}
#arenaNeonNav{left:7px!important;right:7px!important;bottom:calc(4px + env(safe-area-inset-bottom))!important;display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:2px!important;padding:4px 3px!important;border-radius:21px!important;box-sizing:border-box!important}
#arenaNeonNav button{display:flex!important;align-items:center!important;justify-content:center!important;min-width:0!important;width:100%!important;height:62px!important;min-height:62px!important;padding:3px 1px!important;gap:3px!important;font-size:clamp(8px,2.5vw,10px)!important}
#arenaNeonNav button i{font-size:clamp(19px,5.5vw,24px)!important;line-height:1!important}
#arena-table-modal{box-sizing:border-box!important;gap:8px!important}
#arena-table-modal .at-head{position:sticky!important;top:0!important;z-index:3!important;background:#07152df2!important;backdrop-filter:blur(10px)!important;border-radius:12px!important}
#arena-table-modal .at-panel{box-shadow:inset 0 1px #ffffff12,0 7px 18px #0005!important}
#arena-table-modal .at-hand{display:flex!important;flex-wrap:nowrap!important;justify-content:flex-start!important;overflow-x:auto!important;overflow-y:visible!important;padding:10px 4px 14px!important;scrollbar-width:thin!important;touch-action:pan-x!important}
#arena-table-modal .at-tile,#arena-table-modal .at-card{flex:0 0 auto!important;touch-action:manipulation!important;user-select:none!important;-webkit-user-select:none!important}
#arena-table-modal .at-game,#arena-table-modal .at-btn{transition:transform .14s ease,filter .14s ease!important}
#arena-table-modal .at-game:active,#arena-table-modal .at-btn:active{transform:scale(.97)!important;filter:brightness(1.15)!important}
@media(max-width:360px){
 #arenaHubHome{gap:9px!important}
 #arenaHubHome .ar-profile{grid-template-columns:52px minmax(0,1fr) 46px 84px!important;gap:4px!important;padding:5px 5px!important}
 #arenaHubHome .ar-avatar{width:50px!important;height:50px!important}
 #arenaHubHome .ar-player-name{font-size:12px!important}
 #arenaHubHome .ar-wallet-row{height:29px!important;min-height:29px!important;font-size:10px!important}
 #arenaHubHome .ar-wallet-row b{font-size:13px!important}
 #arenaHubHome .ar-cat{grid-template-columns:52px minmax(0,1fr)!important;height:70px!important;min-height:70px!important;padding:5px!important}
 #arenaHubHome .ar-cat-icon{height:52px!important}
 #arenaHubHome .ar-daily{grid-template-columns:40px minmax(0,1fr) auto!important;gap:5px!important}
 #arenaHubHome .ar-daily-target{font-size:30px!important}
 #arenaHubHome .ar-daily-reward{font-size:11px!important;padding:5px!important}
 #arenaNeonNav button{height:58px!important;min-height:58px!important}
}
`;
document.head.appendChild(unifiedHome);


/* One reference-matched design across browser, PWA and APK. */
const arenaReferenceFinal=document.createElement('style');
arenaReferenceFinal.id='arenaReferenceFinal';
arenaReferenceFinal.textContent=`
html,body{width:100%!important;min-height:100%!important;overflow-x:hidden!important;background:#020919!important;color:#fff!important}
body{box-sizing:border-box!important;padding-top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;padding-bottom:calc(82px + env(safe-area-inset-bottom))!important;background:radial-gradient(ellipse at 50% 34%,#061b3b 0%,#020b1f 55%,#010713 100%)!important}
body>h1{height:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;background-image:url("arena-header.webp")!important;background-size:100% 100%!important;background-position:center!important;background-repeat:no-repeat!important;background-color:#020b21!important;border:0!important;box-shadow:0 4px 18px #001b4b88!important}
body>h1 .hl,body>h1 .arena-logo{display:none!important}
body>h1 .ar-header-hotspot{position:absolute!important;top:10%!important;height:80%!important;padding:0!important;border:0!important;background:transparent!important;z-index:52!important;min-height:0!important;cursor:pointer!important}
body>h1 .ar-header-hotspot.left{left:1%!important;width:12%!important}
body>h1 .ar-header-hotspot.bell{right:11%!important;width:9%!important}
body>h1 .ar-header-hotspot.gear{right:1%!important;width:9%!important}
#ana{display:block!important;position:relative!important;width:100%!important;max-width:720px!important;min-width:0!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important;margin:0 auto!important;padding:0 6px 20px!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;text-align:left!important}
#ana.hidden{display:none!important}
#ana>#seviye,#ana>.btn,#ana>.pill,#ana>.ek-bar,#ana>.arKart{display:none!important}
#arenaHubHome{display:block!important;width:100%!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important;padding:0 0 16px!important;margin:0!important}
#arenaHubHome .ar-profile{display:grid!important;grid-template-columns:56px minmax(0,1fr) 54px 90px!important;align-items:center!important;gap:5px!important;width:100%!important;height:auto!important;min-height:62px!important;box-sizing:border-box!important;padding:3px 6px!important;margin:0 0 10px!important;border:1px solid #315a99!important;border-radius:17px!important;background:linear-gradient(105deg,#102c59 0%,#07172f 58%,#10284f 100%)!important;box-shadow:0 0 16px #168bff2a,inset 0 1px #ffffff20!important}
#arenaHubHome .ar-avatar{position:relative!important;width:52px!important;height:52px!important;min-width:52px!important;display:block!important;overflow:hidden!important;border:3px solid #ffd154!important;border-radius:50%!important;background:#182b4d!important;box-shadow:0 0 10px #ffbd3c88!important;box-sizing:border-box!important}
#arenaHubHome .ar-avatar img{display:block!important;width:100%!important;height:100%!important;object-fit:cover!important;object-position:center!important;border-radius:50%!important}
#arenaHubHome .ar-avatar:after{content:'🇹🇷';position:absolute;right:-3px;bottom:-3px;width:17px;height:17px;display:grid;place-items:center;border:1px solid #e7c45b;border-radius:50%;background:#b31c2f;font-size:10px;line-height:1;box-shadow:0 1px 4px #0009}
#arenaHubHome .ar-player{min-width:0!important}
#arenaHubHome .ar-player-name{font-size:clamp(13px,3.8vw,18px)!important;font-weight:900!important;line-height:1.15!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}
#arenaHubHome .ar-level-line{display:flex!important;align-items:center!important;gap:6px!important;margin-top:5px!important;min-width:0!important}
#arenaHubHome .ar-level-pill{padding:4px 7px!important;border-radius:10px!important;background:linear-gradient(90deg,#087fe8,#3b50c8)!important;font-size:10px!important;font-weight:900!important}
#arenaHubHome .ar-xp{font-size:9px!important;color:#e5edff!important;white-space:nowrap!important}
#arenaHubHome .ar-xpbar{height:5px!important;margin-top:4px!important;border-radius:8px!important;background:#18284b!important;overflow:hidden!important}
#arenaHubHome .ar-xpbar i{height:100%!important;border-radius:8px!important;background:linear-gradient(90deg,#a66bff,#55dcff)!important;box-shadow:0 0 5px rgba(85,220,255,.45)!important}
#arenaHubHome .ar-league{display:grid!important;place-items:center!important;width:52px!important;height:54px!important;min-width:0!important;overflow:hidden!important}
#arenaHubHome .ar-league img{display:block!important;width:52px!important;height:52px!important;max-width:100%!important;object-fit:contain!important}
#arenaHubHome .ar-wallet{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:4px!important;min-width:0!important}
#arenaHubHome .ar-wallet-row{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:3px!important;width:100%!important;height:25px!important;min-height:25px!important;box-sizing:border-box!important;padding:2px 5px!important;border:1px solid #33598d!important;border-radius:10px!important;background:#06152f!important;font-size:10px!important;font-weight:850!important;line-height:1!important}
#arenaHubHome .ar-wallet-row b{font-size:14px!important;line-height:1!important}
#arenaHubHome .ar-wallet-row span:last-child{color:#fff!important;font-size:15px!important}
#arenaHubHome .ar-shortcuts{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:6px!important;width:100%!important;margin:0 0 12px!important;padding:0!important}
#arenaHubHome .ar-short{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important;min-width:0!important;width:100%!important;height:54px!important;min-height:54px!important;box-sizing:border-box!important;padding:4px 1px!important;border:1px solid #355e9d!important;border-radius:15px!important;background:linear-gradient(155deg,#172e58,#07152d)!important;box-shadow:inset 0 1px #ffffff24,0 4px 10px #0007!important;color:#fff!important;text-align:center!important;font-size:clamp(8px,2.35vw,10px)!important;font-weight:850!important;line-height:1.08!important;white-space:normal!important}
#arenaHubHome .ar-short i{font-style:normal!important;font-size:23px!important;line-height:1!important}
#arenaHubHome .ar-categories{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important;width:100%!important;margin:0!important;padding:0!important}
#arenaHubHome .ar-cat{position:relative!important;isolation:isolate!important;display:grid!important;grid-template-columns:62px minmax(0,1fr) 22px!important;align-items:center!important;gap:4px!important;width:100%!important;height:72px!important;min-height:72px!important;box-sizing:border-box!important;padding:5px 7px!important;border:2px solid var(--edge)!important;border-radius:19px!important;color:#fff!important;text-align:left!important;background:linear-gradient(135deg,var(--c1),var(--c2))!important;box-shadow:inset 0 1px 0 #ffffff45,0 0 13px var(--glow)!important;overflow:hidden!important;transition:transform .15s ease,filter .15s ease!important}
#arenaHubHome .ar-cat:before{content:''!important;position:absolute!important;z-index:-1!important;right:-18px!important;top:-28px!important;width:100px!important;height:100px!important;border-radius:50%!important;background:#ffffff13!important}
#arenaHubHome .ar-cat:after{content:''!important;position:absolute!important;z-index:-1!important;inset:0!important;background:linear-gradient(135deg,#ffffff12,transparent 52%,#0002)!important}
#arenaHubHome .ar-cat.violet{--c1:#9128d9;--c2:#35105f;--edge:#d77aff;--glow:#bb45ff55}
#arenaHubHome .ar-cat.blue{--c1:#087bdc;--c2:#092c70;--edge:#31c7ff;--glow:#00aaff55}
#arenaHubHome .ar-cat.green{--c1:#07b968;--c2:#064331;--edge:#35ff91;--glow:#00ff7755}
#arenaHubHome .ar-cat.orange{--c1:#f28b08;--c2:#71300b;--edge:#ffc02d;--glow:#ff9a0055}
#arenaHubHome .ar-cat.pink{--c1:#df2878;--c2:#64143c;--edge:#ff65b1;--glow:#ff2d9155}
#arenaHubHome .ar-cat.cyan{--c1:#05b6b6;--c2:#064657;--edge:#38f5ed;--glow:#00d9e655}
#arenaHubHome .ar-cat.indigo{--c1:#554fd3;--c2:#1c225b;--edge:#938fff;--glow:#6461ff55}
#arenaHubHome .ar-cat.red{--c1:#e94248;--c2:#641a32;--edge:#ff8888;--glow:#ff4f6555}
#arenaHubHome .ar-cat-icon{display:block!important;width:60px!important;height:60px!important;background-image:url("arena-reference.webp")!important;background-size:600% 300%!important;background-repeat:no-repeat!important;background-position:center!important;font-size:0!important;filter:drop-shadow(0 4px 4px #000b)!important}
#arenaHubHome .ar-cat:nth-child(n+6) .ar-cat-icon{background-image:url("arena-reference.webp")!important}
#arenaHubHome .ar-cat-copy{display:block!important;min-width:0!important}
#arenaHubHome .ar-cat-copy strong{display:block!important;font-size:clamp(12px,3.55vw,16px)!important;font-weight:950!important;line-height:1.08!important;overflow-wrap:anywhere!important}
#arenaHubHome .ar-cat-copy small{display:block!important;margin-top:5px!important;font-size:clamp(9px,2.6vw,11px)!important;line-height:1.1!important;color:#f0f5ff!important;font-weight:600!important}
#arenaHubHome .ar-cat-arrow{display:grid!important;place-items:center!important;width:21px!important;height:21px!important;border:1px solid #ffffff75!important;border-radius:50%!important;background:#ffffff16!important;font:900 21px/1 system-ui!important;color:#fff!important}
#arenaHubHome .ar-daily{display:grid!important;grid-template-columns:48px minmax(0,1fr) auto!important;align-items:center!important;gap:6px!important;width:100%!important;min-height:60px!important;height:auto!important;box-sizing:border-box!important;margin:12px 0 0!important;padding:7px 9px!important;border:1px solid #586bc9!important;border-radius:17px!important;background:linear-gradient(100deg,#182d67,#30205b)!important;box-shadow:0 0 13px #6557d044!important}
#arenaHubHome .ar-daily-target{font-size:35px!important;text-align:center!important}
#arenaHubHome .ar-daily-copy{min-width:0!important}
#arenaHubHome .ar-daily-copy strong{display:block!important;font-size:14px!important;font-weight:900!important}
#arenaHubHome .ar-daily-copy small{display:block!important;margin-top:3px!important;color:#d9e5ff!important;font-size:10px!important;line-height:1.15!important}
#arenaHubHome .ar-progress{height:7px!important;margin-top:7px!important;border-radius:10px!important;background:#06122d!important;overflow:hidden!important}
#arenaHubHome .ar-progress i{display:block!important;height:100%!important;border-radius:10px!important;background:linear-gradient(90deg,#2bdc37,#7df52b)!important;transition:width .3s ease!important}
#arenaHubHome .ar-daily-reward{padding:7px 9px!important;border:2px solid #f9c443!important;border-radius:13px!important;background:linear-gradient(#573a09,#1b1631)!important;color:#ffe27a!important;font-size:13px!important;font-weight:950!important;white-space:nowrap!important}
#arenaHubHome .ar-section-title{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;margin:12px 3px 7px!important;color:#fff!important;font-size:clamp(16px,4.8vw,20px)!important;font-weight:950!important;letter-spacing:.1px!important;text-shadow:0 2px 8px #0009!important}
#arenaHubHome .ar-section-title small{font-size:10px!important;color:#c1d6ff!important;font-weight:800!important}
#arenaHubHome .ar-featured{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:5px!important;padding:0 0 12px!important;margin:0!important}
#arenaHubHome .ar-feature{display:block!important;min-width:0!important;padding:0!important;background:transparent!important;color:#fff!important;text-align:center!important;font-size:clamp(8px,2.7vw,10px)!important;font-weight:900!important;line-height:1.12!important}
#arenaHubHome .ar-feature i{display:grid!important;place-items:center!important;width:100%!important;height:clamp(48px,14vw,58px)!important;margin:0 0 5px!important;border:2px solid #5876b4!important;border-radius:14px!important;background:linear-gradient(145deg,#193d73,#251343)!important;box-shadow:0 4px 12px #0007,inset 0 1px #ffffff25!important;font-size:clamp(20px,5.5vw,27px)!important;font-style:normal!important}
#arenaNeonNav{position:fixed!important;left:6px!important;right:6px!important;bottom:calc(4px + env(safe-area-inset-bottom))!important;z-index:10050!important;display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:2px!important;padding:5px 3px!important;border:1px solid #314d83!important;border-radius:22px!important;background:linear-gradient(180deg,rgba(16,29,58,.98),rgba(4,10,25,.99))!important;box-shadow:0 -5px 22px #000b,0 0 16px #176bca35!important;backdrop-filter:blur(12px)!important}
#arenaNeonNav button{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important;min-width:0!important;min-height:60px!important;height:60px!important;padding:3px 1px!important;border:0!important;border-radius:14px!important;background:transparent!important;color:#e0eaff!important;font-size:clamp(8px,2.6vw,10px)!important;line-height:1.05!important;font-weight:850!important;white-space:nowrap!important}
#arenaNeonNav button i{font-style:normal!important;font-size:26px!important;line-height:1!important}
#arenaNeonNav button.active{background:linear-gradient(145deg,#5523a0,#171b50)!important;box-shadow:inset 0 0 15px #c18aff55!important;color:#fff!important}
body:has(#ana.hidden) #arenaNeonNav{display:none!important}
#arenaHubHome .ar-cat:active,#arenaHubHome .ar-feature:active,#arenaHubHome .ar-short:active{transform:scale(.975)!important;filter:brightness(1.14)!important}
@media(min-width:600px){
#arenaHubHome .ar-profile{grid-template-columns:88px minmax(0,1fr) 78px 136px!important;min-height:88px!important;padding:4px 10px!important}
#arenaHubHome .ar-avatar{width:78px!important;height:78px!important}
#arenaHubHome .ar-league{width:74px!important;height:78px!important}
#arenaHubHome .ar-league img{width:74px!important;height:74px!important}
#arenaHubHome .ar-wallet-row{height:34px!important;min-height:34px!important;font-size:13px!important}
#arenaHubHome .ar-wallet-row b{font-size:18px!important}
#arenaHubHome .ar-short{height:84px!important;min-height:84px!important;font-size:12px!important}
#arenaHubHome .ar-short i{font-size:32px!important}
#arenaHubHome .ar-cat{height:126px!important;min-height:126px!important;grid-template-columns:102px minmax(0,1fr) 30px!important;padding:8px 12px!important;gap:8px!important;border-radius:24px!important}
#arenaHubHome .ar-cat-icon{width:96px!important;height:104px!important}
#arenaHubHome .ar-cat-copy strong{font-size:clamp(18px,3.5vw,24px)!important}
#arenaHubHome .ar-cat-copy small{font-size:15px!important;margin-top:8px!important}
#arenaHubHome .ar-cat-arrow{width:32px!important;height:32px!important;font-size:27px!important}
#arenaHubHome .ar-daily{min-height:90px!important;grid-template-columns:76px minmax(0,1fr) auto!important;padding:10px 14px!important}
#arenaHubHome .ar-daily-target{font-size:52px!important}
#arenaHubHome .ar-daily-copy strong{font-size:19px!important}
#arenaHubHome .ar-daily-copy small{font-size:14px!important}
#arenaHubHome .ar-daily-reward{font-size:17px!important;padding:9px 13px!important}
#arenaHubHome .ar-feature i{height:90px!important;border-radius:18px!important;font-size:34px!important}
#arenaHubHome .ar-feature{font-size:12px!important}
#arenaNeonNav button{height:82px!important;min-height:82px!important;font-size:12px!important}
#arenaNeonNav button i{font-size:34px!important}
}
@media(max-width:350px){
#arenaHubHome .ar-profile{grid-template-columns:49px minmax(0,1fr) 42px 78px!important;gap:3px!important}
#arenaHubHome .ar-avatar{width:46px!important;height:46px!important;min-width:46px!important}
#arenaHubHome .ar-league,#arenaHubHome .ar-league img{width:42px!important;height:46px!important}
#arenaHubHome .ar-cat{grid-template-columns:54px minmax(0,1fr) 18px!important;padding:4px!important}
#arenaHubHome .ar-cat-icon{width:52px!important;height:54px!important}
#arenaHubHome .ar-cat-copy strong{font-size:11px!important}
#arenaHubHome .ar-cat-arrow{width:18px!important;height:18px!important;font-size:16px!important}
}
`;
document.head.appendChild(arenaReferenceFinal);

})();
/* Shared home polish — deliberately identical in browser, PWA and native app. */
(function(){
  var s=document.createElement('style');s.id='arenaSameHomeAccountFix';s.textContent=`
  html,body{overflow-x:hidden!important;overflow-y:auto!important}
  body{padding-bottom:calc(150px + env(safe-area-inset-bottom))!important}
  #ana{height:auto!important;min-height:0!important;overflow:visible!important}
  #arenaHubHome{height:auto!important;min-height:0!important;justify-content:flex-start!important;gap:12px!important;padding-bottom:118px!important}
  #arenaHubHome .ar-section-title{display:flex!important}
  #arenaHubHome .ar-featured{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;padding-bottom:22px!important;margin-bottom:64px!important}
  #arenaHubHome .ar-feature{min-height:76px!important;display:block!important;overflow:visible!important}
  #arenaHubHome .ar-feature i{display:grid!important;place-items:center!important;height:clamp(54px,14vw,66px)!important;margin-bottom:6px!important}
  #arenaHubHome .ar-profile,#arenaHubHome .ar-player{cursor:pointer!important}
  #arenaHubHome .ar-login-state{display:inline-flex;align-items:center;justify-content:flex-start;max-width:100%;margin:5px 0 0;padding:0;border:0;background:transparent;color:#80cfff;font:800 10px/1.1 system-ui,sans-serif;text-align:left;cursor:pointer;white-space:nowrap}
  #arenaHubHome .ar-login-state:before{content:'●';font-size:8px;color:#27d78a;margin-right:5px}
  #arenaHubHome .ar-avatar .ar-guest-avatar{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;font:900 30px/1 system-ui,sans-serif;color:#fff;background:linear-gradient(145deg,#294b79,#101d38)}
  #arenaHubHome .ar-cat:nth-child(n+7) .ar-cat-icon{background-image:none!important;font-size:42px!important}
  #arenaHubHome .ar-cat-copy small{white-space:normal!important;line-height:1.05!important}
  #arenaNeonNav{bottom:calc(4px + env(safe-area-inset-bottom))!important}
  html.arena-web-app #arenaHubHome .ar-section-title,
  html.arena-native-app #arenaHubHome .ar-section-title{display:flex!important}
  html.arena-web-app #arenaHubHome .ar-featured,
  html.arena-native-app #arenaHubHome .ar-featured{display:grid!important}
  @media(max-width:360px){
    #arenaHubHome .ar-profile{grid-template-columns:48px minmax(0,1fr) 40px 76px!important;gap:3px!important}
    #arenaHubHome .ar-avatar{width:46px!important;height:46px!important;min-width:46px!important}
    #arenaHubHome .ar-league,#arenaHubHome .ar-league img{width:40px!important;height:44px!important}
    #arenaHubHome .ar-login-state{font-size:9px!important}
  }
  `;document.head.appendChild(s);

/* Final account clarity and shared layout polish */
const accountPolish=document.createElement('style');
accountPolish.id='arenaAccountPolish';
accountPolish.textContent=`
#arenaHubHome .ar-profile{overflow:visible!important;align-items:center!important}
#arenaHubHome .ar-avatar{position:relative!important;overflow:hidden!important;isolation:isolate!important;flex:none!important}
#arenaHubHome .ar-avatar img{position:relative!important;z-index:1!important;width:100%!important;height:100%!important;object-fit:cover!important;border-radius:50%!important}
#arenaHubHome .ar-guest-avatar{display:grid!important;place-items:center!important;width:100%!important;height:100%!important;border-radius:50%!important;background:linear-gradient(145deg,#244b7d,#0b1833)!important;color:#dbeafe!important;font-size:28px!important}
#arenaHubHome .ar-login-state{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:auto!important;min-height:20px!important;margin-top:5px!important;padding:3px 8px!important;border:1px solid #6daaff!important;border-radius:9px!important;background:linear-gradient(90deg,#087fe8,#354ac4)!important;color:#fff!important;font-size:10px!important;font-weight:850!important;line-height:1.1!important}
#arenaHubHome .ar-login-state[style*="display: none"]{display:none!important}
#arenaHubHome .ar-player{min-width:0!important}
#arenaHubHome .ar-player-name{overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}
#arenaHubHome .ar-featured{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important}
#arenaHubHome .ar-feature{min-width:0!important;overflow:hidden!important}
#arenaHubHome .ar-feature i{width:100%!important;box-sizing:border-box!important}
#arenaNeonNav{padding-bottom:calc(5px + env(safe-area-inset-bottom))!important}
body{padding-bottom:calc(88px + env(safe-area-inset-bottom))!important}
`;
document.head.appendChild(accountPolish);


(function(){
var st=document.createElement('style');st.id='arenaRuntimeRecovery';st.textContent=`
#arenaHubHome .ar-avatar{position:relative!important;width:54px!important;height:54px!important;min-width:54px!important;max-width:54px!important;overflow:hidden!important;border-radius:50%!important;box-sizing:border-box!important;transform:none!important}
#arenaHubHome .ar-avatar:before,#arenaHubHome .ar-avatar:after{content:none!important;display:none!important}
#arenaHubHome .ar-avatar img{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover!important;border-radius:50%!important}
#arenaHubHome .ar-guest-avatar{position:absolute!important;inset:0!important;display:grid!important;place-items:center!important;width:100%!important;height:100%!important;border-radius:50%!important}
#arenaHubHome .ar-update-cta{display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;min-height:38px!important;box-sizing:border-box!important;margin:0 0 10px!important;padding:8px 12px!important;border:1px solid #e9bd49!important;border-radius:12px!important;background:linear-gradient(100deg,#163b70,#3b2764)!important;color:#ffe18a!important;font:900 13px/1.2 system-ui,sans-serif!important;text-decoration:none!important;box-shadow:0 0 12px #e6b53a35,inset 0 1px #ffffff35!important}
#arenaHubHome .ar-update-cta:active{transform:scale(.985)!important}
`;document.head.appendChild(st);
})();

})();

/* 2026-11-08: fixed, fitted home layout shared by PWA and APK */
(function(){
  const fixedHome=document.createElement('style');
  fixedHome.id='arenaFixedHomeFinal';
  fixedHome.textContent=`
  html.arena-home-fixed,html.arena-home-fixed body{
    width:100%!important;height:100%!important;min-height:100%!important;
    overflow:hidden!important;overscroll-behavior:none!important;
  }
  html.arena-home-fixed body{
    height:100dvh!important;min-height:100dvh!important;box-sizing:border-box!important;
    padding:calc(var(--bas-yuk,58px) + env(safe-area-inset-top)) 0 calc(70px + env(safe-area-inset-bottom))!important;
    touch-action:manipulation!important;
  }
  html.arena-home-fixed #ana{
    display:block!important;width:100%!important;height:100%!important;min-height:0!important;
    max-height:none!important;overflow:hidden!important;margin:0 auto!important;
    padding:0 7px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed #arenaHubHome{
    display:grid!important;grid-template-rows:auto auto minmax(0,1fr) auto auto auto!important;
    align-content:stretch!important;justify-content:initial!important;align-items:stretch!important;
    width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
    gap:clamp(3px,.65vh,6px)!important;padding:4px 0 2px!important;overflow:hidden!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-profile{
    display:grid!important;grid-template-columns:46px minmax(0,1fr) 42px 74px!important;
    align-items:center!important;gap:4px!important;width:100%!important;height:auto!important;
    min-height:54px!important;margin:0!important;padding:4px 6px!important;
    box-sizing:border-box!important;overflow:hidden!important;border-radius:14px!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-avatar{
    display:grid!important;place-items:center!important;position:relative!important;
    width:42px!important;height:42px!important;min-width:42px!important;max-width:42px!important;
    min-height:42px!important;overflow:hidden!important;border:1px solid #547eaa!important;
    border-radius:50%!important;background:linear-gradient(145deg,#294b79,#101d38)!important;
    box-shadow:0 0 7px #168bff45!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-avatar:before,
  html.arena-home-fixed #arenaHubHome .ar-avatar:after{content:none!important;display:none!important}
  html.arena-home-fixed #arenaHubHome .ar-avatar img{
    display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;
    object-fit:cover!important;object-position:center!important;border-radius:50%!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-guest-avatar{position:absolute!important;inset:0!important;display:grid!important;place-items:center!important;width:100%!important;height:100%!important;font-size:24px!important;border-radius:50%!important}
  html.arena-home-fixed #arenaHubHome .ar-player{min-width:0!important}
  html.arena-home-fixed #arenaHubHome .ar-player-name{font-size:clamp(11px,3.4vw,14px)!important;line-height:1.1!important}
  html.arena-home-fixed #arenaHubHome .ar-level-line{display:flex!important;flex-wrap:nowrap!important;gap:4px!important;margin-top:3px!important}
  html.arena-home-fixed #arenaHubHome .ar-level-pill{padding:3px 6px!important;font-size:9px!important}
  html.arena-home-fixed #arenaHubHome .ar-xp{font-size:8px!important;white-space:nowrap!important}
  html.arena-home-fixed #arenaHubHome .ar-xpbar{height:4px!important;margin-top:3px!important}
  html.arena-home-fixed #arenaHubHome .ar-login-state{min-height:17px!important;margin-top:3px!important;padding:2px 6px!important;font-size:8px!important;border-radius:7px!important}
  html.arena-home-fixed #arenaHubHome .ar-league{display:grid!important;place-items:center!important;width:42px!important;height:44px!important;min-width:42px!important;overflow:hidden!important}
  html.arena-home-fixed #arenaHubHome .ar-league img{display:block!important;width:42px!important;height:42px!important;object-fit:contain!important}
  html.arena-home-fixed #arenaHubHome .ar-wallet{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:3px!important;min-width:0!important}
  html.arena-home-fixed #arenaHubHome .ar-wallet-row{height:22px!important;min-height:22px!important;padding:2px 4px!important;font-size:9px!important;border-radius:8px!important;gap:2px!important}
  html.arena-home-fixed #arenaHubHome .ar-wallet-row b{font-size:12px!important}
  html.arena-home-fixed #arenaHubHome .ar-shortcuts{
    display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;
    gap:4px!important;width:100%!important;height:47px!important;min-height:47px!important;margin:0!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-short{
    display:flex!important;flex-direction:column!important;justify-content:center!important;align-items:center!important;
    width:100%!important;height:47px!important;min-height:47px!important;padding:3px 1px!important;
    gap:2px!important;border-radius:11px!important;font-size:clamp(7px,2.25vw,9px)!important;line-height:1.05!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-short i{font-size:19px!important;line-height:1!important}
  html.arena-home-fixed #arenaHubHome .ar-categories{
    display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
    grid-template-rows:repeat(4,minmax(50px,1fr))!important;align-content:stretch!important;
    gap:5px!important;width:100%!important;height:100%!important;min-height:0!important;margin:0!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-cat{
    display:grid!important;grid-template-columns:clamp(42px,13vw,54px) minmax(0,1fr) 16px!important;
    align-items:center!important;gap:3px!important;width:100%!important;height:100%!important;min-height:0!important;
    max-height:none!important;padding:4px 5px!important;border-radius:13px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-cat-icon{
    display:block!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;
    font-size:0!important;background-size:600% 300%!important;background-repeat:no-repeat!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-cat-copy{display:block!important;min-width:0!important}
  html.arena-home-fixed #arenaHubHome .ar-cat-copy strong{font-size:clamp(10px,3.35vw,14px)!important;line-height:1.08!important;overflow-wrap:anywhere!important}
  html.arena-home-fixed #arenaHubHome .ar-cat-copy small{font-size:clamp(8px,2.5vw,10px)!important;line-height:1.05!important;margin-top:3px!important;white-space:normal!important}
  html.arena-home-fixed #arenaHubHome .ar-cat-arrow{width:16px!important;height:16px!important;font-size:15px!important}
  html.arena-home-fixed #arenaHubHome .ar-daily{
    display:grid!important;grid-template-columns:37px minmax(0,1fr) auto!important;align-items:center!important;
    width:100%!important;height:45px!important;min-height:45px!important;margin:0!important;padding:4px 6px!important;
    gap:4px!important;border-radius:12px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-daily-target{font-size:27px!important}
  html.arena-home-fixed #arenaHubHome .ar-daily-copy strong{font-size:11px!important}
  html.arena-home-fixed #arenaHubHome .ar-daily-copy small{font-size:8px!important;margin-top:1px!important}
  html.arena-home-fixed #arenaHubHome .ar-progress{height:4px!important;margin-top:3px!important}
  html.arena-home-fixed #arenaHubHome .ar-daily-reward{padding:4px 6px!important;font-size:10px!important;border-radius:8px!important}
  html.arena-home-fixed #arenaHubHome .ar-section-title{
    display:flex!important;align-items:center!important;justify-content:space-between!important;
    min-height:18px!important;margin:0 2px!important;font-size:13px!important;line-height:1.1!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-section-title small{font-size:8px!important}
  html.arena-home-fixed #arenaHubHome .ar-featured{
    display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;align-items:start!important;
    width:100%!important;min-height:0!important;gap:4px!important;margin:0!important;padding:0!important;
    overflow:hidden!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-feature{
    display:block!important;min-width:0!important;min-height:0!important;padding:0!important;
    font-size:clamp(7px,2.2vw,9px)!important;line-height:1.05!important;overflow:hidden!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-feature i{
    display:grid!important;place-items:center!important;width:100%!important;height:clamp(34px,5.5vh,46px)!important;
    margin:0 0 3px!important;border-radius:10px!important;font-size:clamp(18px,5vw,24px)!important;
    border:1px solid #5876b4!important;box-shadow:0 3px 8px #0007!important;
  }
  html.arena-home-fixed #arenaNeonNav{
    position:fixed!important;left:6px!important;right:6px!important;bottom:calc(3px + env(safe-area-inset-bottom))!important;
    height:64px!important;min-height:64px!important;padding:3px 2px!important;gap:1px!important;
    border-radius:17px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed #arenaNeonNav button{
    height:56px!important;min-height:56px!important;padding:2px 0!important;gap:2px!important;
    font-size:clamp(7px,2.2vw,9px)!important;line-height:1!important;
  }
  html.arena-home-fixed #arenaNeonNav button i{font-size:21px!important}
  body>h1 .ar-header-update{
    position:absolute!important;left:calc(12% + 7px)!important;
    top:calc(env(safe-area-inset-top) + (var(--bas-yuk,58px) - 29px)/2)!important;
    z-index:53!important;display:grid!important;place-items:center!important;
    width:28px!important;height:28px!important;min-height:28px!important;padding:0!important;
    border:1px solid #4a8ac7!important;border-radius:9px!important;
    background:linear-gradient(145deg,#173b68,#08182f)!important;color:#e7f6ff!important;
    box-shadow:0 2px 8px #0008,inset 0 1px #ffffff28!important;
    font:900 20px/1 system-ui,sans-serif!important;
  }
  body>h1 .ar-header-update:active{transform:scale(.93)!important;background:#1d5790!important}
  @media(max-height:720px){
    html.arena-home-fixed #arenaHubHome{gap:3px!important;padding-top:2px!important}
    html.arena-home-fixed #arenaHubHome .ar-profile{min-height:48px!important;padding:2px 5px!important}
    html.arena-home-fixed #arenaHubHome .ar-avatar{width:38px!important;height:38px!important;min-width:38px!important;max-width:38px!important;min-height:38px!important}
    html.arena-home-fixed #arenaHubHome .ar-shortcuts,
    html.arena-home-fixed #arenaHubHome .ar-short{height:42px!important;min-height:42px!important}
    html.arena-home-fixed #arenaHubHome .ar-short i{font-size:17px!important}
    html.arena-home-fixed #arenaHubHome .ar-categories{grid-template-rows:repeat(4,minmax(43px,1fr))!important;gap:4px!important}
    html.arena-home-fixed #arenaHubHome .ar-daily{height:41px!important;min-height:41px!important}
    html.arena-home-fixed #arenaHubHome .ar-feature i{height:34px!important}
    html.arena-home-fixed #arenaNeonNav{height:58px!important;min-height:58px!important}
    html.arena-home-fixed #arenaNeonNav button{height:50px!important;min-height:50px!important}
  }
  @media(max-width:350px){
    html.arena-home-fixed #arenaHubHome .ar-profile{grid-template-columns:40px minmax(0,1fr) 36px 68px!important;gap:3px!important}
    html.arena-home-fixed #arenaHubHome .ar-avatar{width:38px!important;height:38px!important;min-width:38px!important;max-width:38px!important}
    html.arena-home-fixed #arenaHubHome .ar-league,
    html.arena-home-fixed #arenaHubHome .ar-league img{width:36px!important;height:38px!important;min-width:36px!important}
    html.arena-home-fixed #arenaHubHome .ar-wallet-row{font-size:8px!important}
    html.arena-home-fixed #arenaHubHome .ar-wallet-row b{font-size:11px!important}
    html.arena-home-fixed #arenaHubHome .ar-cat{grid-template-columns:38px minmax(0,1fr) 14px!important;padding:3px!important}
    html.arena-home-fixed #arenaHubHome .ar-cat-copy strong{font-size:10px!important}
  }
  `;
  document.head.appendChild(fixedHome);
})();


/* Home viewport fill + remove stray gold arc */
(function(){
  const s=document.createElement('style');
  s.id='arenaHomeViewportBalance';
  s.textContent=`
  html.arena-home-fixed body{
    position:fixed!important;inset:0!important;width:100%!important;height:100dvh!important;
    min-height:0!important;overflow:hidden!important;box-sizing:border-box!important;
    padding:0!important;margin:0!important;
  }
  html.arena-home-fixed #ana{
    position:fixed!important;
    top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;
    bottom:calc(70px + env(safe-area-inset-bottom))!important;
    left:0!important;right:0!important;width:100%!important;height:auto!important;
    min-height:0!important;max-height:none!important;overflow:hidden!important;
    margin:0 auto!important;padding:4px 7px 5px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed #arenaHubHome{
    display:grid!important;
    grid-template-rows:auto auto minmax(0,1fr) auto auto minmax(94px,.62fr)!important;
    grid-template-columns:minmax(0,1fr)!important;
    align-content:stretch!important;align-items:stretch!important;justify-content:stretch!important;
    width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
    gap:clamp(3px,.55vh,6px)!important;padding:0!important;margin:0!important;overflow:hidden!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-profile,
  html.arena-home-fixed #arenaHubHome .ar-profile::before,
  html.arena-home-fixed #arenaHubHome .ar-profile::after{
    transform:none!important;animation:none!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-profile::before,
  html.arena-home-fixed #arenaHubHome .ar-profile::after{content:none!important;display:none!important}
  html.arena-home-fixed #arenaHubHome .ar-avatar{
    width:42px!important;height:42px!important;min-width:42px!important;max-width:42px!important;
    min-height:42px!important;max-height:42px!important;position:relative!important;
    inset:auto!important;transform:none!important;overflow:hidden!important;
    border:1px solid #547eaa!important;border-radius:50%!important;
    background:linear-gradient(145deg,#294b79,#101d38)!important;
    box-shadow:0 0 7px #168bff45!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-avatar::before,
  html.arena-home-fixed #arenaHubHome .ar-avatar::after{content:none!important;display:none!important}
  html.arena-home-fixed #arenaHubHome .ar-featured{
    display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;
    grid-template-rows:minmax(0,1fr)!important;align-items:stretch!important;align-content:stretch!important;
    justify-items:stretch!important;align-self:stretch!important;
    width:100%!important;height:100%!important;min-height:94px!important;max-height:none!important;
    gap:5px!important;margin:0!important;padding:0 0 2px!important;overflow:hidden!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-feature{
    display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important;
    min-width:0!important;min-height:0!important;height:100%!important;overflow:hidden!important;
    padding:0!important;font-size:clamp(8px,2.3vw,10px)!important;line-height:1.08!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-feature i{
    display:grid!important;place-items:center!important;flex:1 1 auto!important;
    width:100%!important;height:auto!important;min-height:68px!important;max-height:none!important;
    margin:0 0 4px!important;border-radius:12px!important;font-size:clamp(20px,5vw,28px)!important;
    background:linear-gradient(145deg,#193d73,#251343)!important;
    border:1px solid #5876b4!important;box-shadow:0 4px 10px #0007!important;
  }
  html.arena-home-fixed #arenaHubHome .ar-feature br{display:none!important}
  @media(max-height:760px){
    html.arena-home-fixed #arenaHubHome{
      grid-template-rows:auto auto minmax(0,1fr) auto auto minmax(82px,.48fr)!important;
    }
    html.arena-home-fixed #arenaHubHome .ar-feature i{min-height:58px!important}
  }
  @media(max-width:350px){
    html.arena-home-fixed #arenaHubHome .ar-feature{font-size:7px!important}
    html.arena-home-fixed #arenaHubHome .ar-feature i{min-height:54px!important}
  }
  `;
  document.head.appendChild(s);
})();


/* Increase category card height by reallocating home viewport space */
(function(){
 const s=document.createElement('style');
 s.id='arenaCategoryHeightBoost';
 s.textContent=`
 html.arena-home-fixed #arenaHubHome{
   grid-template-rows:auto auto minmax(0,1fr) auto auto minmax(76px,.34fr)!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-categories{
   grid-template-rows:repeat(4,minmax(58px,1fr))!important;
   gap:6px!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat{
   min-height:0!important;
   padding:6px 7px!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-icon{
   min-height:0!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-featured{
   min-height:76px!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-feature i{
   min-height:50px!important;
 }
 @media(max-height:760px){
   html.arena-home-fixed #arenaHubHome{
     grid-template-rows:auto auto minmax(0,1fr) auto auto minmax(68px,.25fr)!important;
   }
   html.arena-home-fixed #arenaHubHome .ar-categories{
     grid-template-rows:repeat(4,minmax(54px,1fr))!important;
   }
   html.arena-home-fixed #arenaHubHome .ar-feature i{min-height:44px!important}
 }
 `;
 document.head.appendChild(s);
})();


/* Reference-balanced home composition: equal columns, full cards, visible featured row */
(function(){
 const s=document.createElement('style');
 s.id='arenaReferenceSymmetry';
 s.textContent=`
 html.arena-home-fixed #ana{
   top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;
   bottom:calc(76px + env(safe-area-inset-bottom))!important;
   padding:6px 7px 5px!important;
 }
 html.arena-home-fixed #arenaHubHome{
   display:grid!important;
   grid-template-columns:minmax(0,1fr)!important;
   grid-template-rows:clamp(76px,9vh,94px) clamp(66px,8vh,82px) minmax(0,1fr) clamp(62px,8vh,78px) 25px clamp(100px,14vh,132px)!important;
   align-content:stretch!important;align-items:stretch!important;justify-content:stretch!important;
   gap:clamp(5px,.7vh,8px)!important;
   width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
   margin:0!important;padding:0!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-profile{
   grid-template-columns:clamp(54px,13vw,72px) minmax(0,1fr) clamp(48px,12vw,64px) clamp(88px,23vw,116px)!important;
   gap:clamp(4px,1vw,8px)!important;width:100%!important;height:100%!important;min-height:0!important;
   margin:0!important;padding:5px 8px!important;box-sizing:border-box!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-avatar{
   width:clamp(50px,12vw,66px)!important;height:clamp(50px,12vw,66px)!important;
   min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-player-name{font-size:clamp(13px,3.6vw,18px)!important}
 html.arena-home-fixed #arenaHubHome .ar-level-pill{font-size:clamp(9px,2.5vw,12px)!important}
 html.arena-home-fixed #arenaHubHome .ar-xp{font-size:clamp(8px,2.3vw,11px)!important}
 html.arena-home-fixed #arenaHubHome .ar-league,
 html.arena-home-fixed #arenaHubHome .ar-league img{width:100%!important;height:100%!important;max-width:64px!important;max-height:68px!important}
 html.arena-home-fixed #arenaHubHome .ar-wallet{gap:4px!important}
 html.arena-home-fixed #arenaHubHome .ar-wallet-row{height:clamp(26px,4vh,36px)!important;min-height:0!important;font-size:clamp(10px,2.8vw,14px)!important}
 html.arena-home-fixed #arenaHubHome .ar-wallet-row b{font-size:clamp(13px,3.8vw,19px)!important}
 html.arena-home-fixed #arenaHubHome .ar-shortcuts{
   grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:clamp(4px,1vw,8px)!important;
   height:100%!important;min-height:0!important;margin:0!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-short{
   width:100%!important;height:100%!important;min-height:0!important;padding:4px 2px!important;
   gap:3px!important;border-radius:14px!important;font-size:clamp(8px,2.5vw,11px)!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-short i{font-size:clamp(20px,5vw,29px)!important}
 html.arena-home-fixed #arenaHubHome .ar-categories{
   grid-template-columns:repeat(2,minmax(0,1fr))!important;
   grid-template-rows:repeat(4,minmax(0,1fr))!important;
   align-content:stretch!important;align-items:stretch!important;
   gap:clamp(7px,1.2vh,11px)!important;
   width:100%!important;height:100%!important;min-height:0!important;margin:0!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat{
   grid-template-columns:clamp(52px,15vw,82px) minmax(0,1fr) clamp(18px,5vw,28px)!important;
   width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;
   gap:clamp(4px,1vw,8px)!important;padding:6px clamp(6px,1.5vw,12px)!important;
   border-radius:clamp(14px,3vw,21px)!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-icon{
   width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;
   background-size:600% 300%!important;background-repeat:no-repeat!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-copy{min-width:0!important}
 html.arena-home-fixed #arenaHubHome .ar-cat-copy strong{
   display:block!important;font-size:clamp(12px,3.6vw,19px)!important;
   line-height:1.1!important;overflow-wrap:anywhere!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-copy small{
   display:block!important;font-size:clamp(9px,2.7vw,13px)!important;
   line-height:1.12!important;margin-top:4px!important;white-space:normal!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-arrow{
   width:clamp(18px,5vw,28px)!important;height:clamp(18px,5vw,28px)!important;
   font-size:clamp(16px,4vw,23px)!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-daily{
   grid-template-columns:clamp(40px,10vw,66px) minmax(0,1fr) auto!important;
   width:100%!important;height:100%!important;min-height:0!important;margin:0!important;
   padding:5px clamp(7px,1.5vw,12px)!important;gap:6px!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-daily-target{font-size:clamp(28px,7vw,46px)!important}
 html.arena-home-fixed #arenaHubHome .ar-daily-copy strong{font-size:clamp(11px,3.3vw,17px)!important}
 html.arena-home-fixed #arenaHubHome .ar-daily-copy small{font-size:clamp(8px,2.5vw,12px)!important}
 html.arena-home-fixed #arenaHubHome .ar-daily-reward{font-size:clamp(10px,3vw,15px)!important;padding:5px 8px!important}
 html.arena-home-fixed #arenaHubHome .ar-section-title{
   display:flex!important;align-items:center!important;justify-content:space-between!important;
   min-height:0!important;height:100%!important;margin:0 3px!important;font-size:clamp(14px,4vw,19px)!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-section-title small{font-size:clamp(8px,2.5vw,11px)!important}
 html.arena-home-fixed #arenaHubHome .ar-featured{
   display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;
   grid-template-rows:minmax(0,1fr)!important;align-items:stretch!important;
   width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;
   gap:clamp(4px,1vw,8px)!important;margin:0!important;padding:0 0 2px!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-feature{
   display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important;
   min-width:0!important;min-height:0!important;height:100%!important;padding:0!important;
   font-size:clamp(8px,2.4vw,11px)!important;line-height:1.08!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-feature i{
   display:grid!important;place-items:center!important;flex:1 1 auto!important;
   width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;
   margin:0 0 4px!important;border-radius:clamp(10px,2.5vw,16px)!important;
   font-size:clamp(20px,5.5vw,31px)!important;background-size:cover!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-feature br{display:none!important}
 @media(max-height:760px){
   html.arena-home-fixed #arenaHubHome{
     grid-template-rows:68px 60px minmax(0,1fr) 56px 22px 92px!important;
     gap:4px!important;
   }
   html.arena-home-fixed #arenaHubHome .ar-categories{gap:5px!important}
   html.arena-home-fixed #arenaHubHome .ar-cat-copy strong{font-size:clamp(11px,3.2vw,16px)!important}
   html.arena-home-fixed #arenaHubHome .ar-feature{font-size:8px!important}
 }
 @media(max-width:360px){
   html.arena-home-fixed #arenaHubHome .ar-cat{
     grid-template-columns:42px minmax(0,1fr) 17px!important;padding:4px!important;
   }
 }
 `;
 document.head.appendChild(s);
})();


/* Give the eight category buttons more vertical room */
(function(){
 const s=document.createElement('style');
 s.id='arenaCategoryHeightFinal';
 s.textContent=`
 html.arena-home-fixed #arenaHubHome{
   grid-template-rows:
     clamp(72px,8.5vh,88px)
     clamp(56px,6.5vh,70px)
     minmax(0,1fr)
     clamp(52px,6.2vh,64px)
     22px
     clamp(76px,10vh,96px)!important;
   gap:clamp(4px,.55vh,6px)!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-categories{
   grid-template-rows:repeat(4,minmax(0,1fr))!important;
   gap:clamp(7px,1vh,10px)!important;
   min-height:0!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat{
   height:100%!important;
   min-height:0!important;
   padding:7px clamp(7px,1.7vw,13px)!important;
 }
 @media(max-height:760px){
   html.arena-home-fixed #arenaHubHome{
     grid-template-rows:62px 52px minmax(0,1fr) 48px 20px 72px!important;
     gap:4px!important;
   }
   html.arena-home-fixed #arenaHubHome .ar-categories{
     grid-template-rows:repeat(4,minmax(0,1fr))!important;
     gap:5px!important;
   }
 }
 `;
 document.head.appendChild(s);
})();


/* Further vertical emphasis on category tiles; keep all other home sections visible */
(function(){
 const s=document.createElement('style');
 s.id='arenaCategoryHeightNext';
 s.textContent=`
 html.arena-home-fixed #arenaHubHome{
   grid-template-rows:
     clamp(66px,7.8vh,80px)
     clamp(50px,5.8vh,62px)
     minmax(0,1fr)
     clamp(48px,5.8vh,58px)
     20px
     clamp(68px,8.5vh,82px)!important;
   gap:clamp(4px,.5vh,6px)!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-categories{
   grid-template-rows:repeat(4,minmax(0,1fr))!important;
   gap:clamp(6px,.9vh,9px)!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat{
   min-height:0!important;height:100%!important;
   padding:7px clamp(7px,1.7vw,13px)!important;
 }
 @media(max-height:760px){
   html.arena-home-fixed #arenaHubHome{
     grid-template-rows:58px 48px minmax(0,1fr) 44px 18px 64px!important;
     gap:4px!important;
   }
   html.arena-home-fixed #arenaHubHome .ar-categories{
     grid-template-rows:repeat(4,minmax(0,1fr))!important;
     gap:5px!important;
   }
 }
 `;
 document.head.appendChild(s);
})();


/* Correct seven direct home rows: the category grid is row 4, not row 3.
   Earlier six-row templates left categories in an implicit auto row, so height changes had no effect. */
(function(){
 const s=document.createElement('style');
 s.id='arenaCategoryGridRowFix';
 s.textContent=`
 html.arena-home-fixed #arenaHubHome{
   display:grid!important;
   grid-template-columns:minmax(0,1fr)!important;
   grid-template-rows:
     auto
     clamp(66px,8vh,76px)
     clamp(54px,6.5vh,62px)
     minmax(0,1fr)
     clamp(52px,6.2vh,60px)
     24px
     clamp(72px,9vh,84px)!important;
   align-content:stretch!important;
   align-items:stretch!important;
   gap:clamp(4px,.55vh,6px)!important;
   height:100%!important;min-height:0!important;max-height:100%!important;
   overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome>.ar-top,
 html.arena-home-fixed #arenaHubHome>.ar-profile,
 html.arena-home-fixed #arenaHubHome>.ar-shortcuts,
 html.arena-home-fixed #arenaHubHome>.ar-categories,
 html.arena-home-fixed #arenaHubHome>.ar-daily,
 html.arena-home-fixed #arenaHubHome>.ar-section-title,
 html.arena-home-fixed #arenaHubHome>.ar-featured{
   min-height:0!important;max-height:100%!important;margin-top:0!important;margin-bottom:0!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-categories{
   display:grid!important;
   grid-template-columns:repeat(2,minmax(0,1fr))!important;
   grid-template-rows:repeat(4,minmax(0,1fr))!important;
   align-content:stretch!important;align-items:stretch!important;
   width:100%!important;height:100%!important;min-height:0!important;
   gap:clamp(6px,.8vh,9px)!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat{
   display:grid!important;width:100%!important;height:100%!important;
   min-height:0!important;max-height:none!important;
   grid-template-columns:clamp(48px,14vw,70px) minmax(0,1fr) 22px!important;
   align-items:center!important;gap:clamp(4px,1vw,7px)!important;
   padding:6px clamp(6px,1.5vw,10px)!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-icon{
   width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;
   background-size:600% 300%!important;background-repeat:no-repeat!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-copy strong{
   font-size:clamp(12px,3.5vw,17px)!important;line-height:1.08!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-copy small{
   font-size:clamp(9px,2.6vw,12px)!important;line-height:1.1!important;margin-top:4px!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-daily{
   height:100%!important;min-height:0!important;margin:0!important;padding:4px 7px!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-section-title{
   height:100%!important;min-height:0!important;margin:0 3px!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-featured{
   display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;
   grid-template-rows:minmax(0,1fr)!important;width:100%!important;height:100%!important;
   min-height:0!important;max-height:100%!important;overflow:hidden!important;margin:0!important;padding:0 0 2px!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-feature{height:100%!important;min-height:0!important;overflow:hidden!important}
 html.arena-home-fixed #arenaHubHome .ar-feature i{height:auto!important;min-height:0!important;flex:1 1 auto!important}
 @media(max-height:760px){
   html.arena-home-fixed #arenaHubHome{
     grid-template-rows:auto 60px 50px minmax(0,1fr) 48px 21px 68px!important;
     gap:4px!important;
   }
   html.arena-home-fixed #arenaHubHome .ar-categories{gap:5px!important}
 }
 `;
 document.head.appendChild(s);
})();


(function(){
 const s=document.createElement('style');
 s.id='arenaHomeExplicitGridRows';
 s.textContent=`
 html.arena-home-fixed #ana{
   position:fixed!important;top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;
   bottom:calc(70px + env(safe-area-inset-bottom))!important;left:0!important;right:0!important;
   width:100%!important;height:auto!important;min-height:0!important;max-height:none!important;
   overflow:hidden!important;margin:0 auto!important;padding:5px 7px 4px!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed #arenaHubHome{
   display:grid!important;grid-template-columns:minmax(0,1fr)!important;
   grid-template-rows:auto auto clamp(58px,8vh,76px) minmax(0,1fr) 72px 26px clamp(94px,13vh,116px)!important;
   align-content:stretch!important;align-items:stretch!important;justify-content:stretch!important;
   width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
   gap:clamp(4px,.65vh,7px)!important;margin:0!important;padding:0!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome>.ar-top{grid-row:1!important;min-height:0!important;margin:0!important}
 html.arena-home-fixed #arenaHubHome>.ar-profile{
   grid-row:2!important;align-self:stretch!important;height:100%!important;min-height:0!important;margin:0!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed #arenaHubHome>.ar-shortcuts{
   grid-row:3!important;align-self:stretch!important;height:100%!important;min-height:0!important;margin:0!important;
 }
 html.arena-home-fixed #arenaHubHome>.ar-categories{
   grid-row:4!important;align-self:stretch!important;display:grid!important;
   grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-template-rows:repeat(4,minmax(0,1fr))!important;
   width:100%!important;height:100%!important;min-height:0!important;gap:clamp(6px,.9vh,9px)!important;
   margin:0!important;padding:0!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome>.ar-categories>.ar-cat{
   display:grid!important;align-self:stretch!important;width:100%!important;height:100%!important;
   min-height:0!important;max-height:none!important;
   grid-template-columns:clamp(46px,13vw,66px) minmax(0,1fr) 20px!important;
   align-items:center!important;gap:clamp(4px,1vw,7px)!important;
   padding:6px clamp(6px,1.5vw,10px)!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-icon{
   width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;
   background-size:600% 300%!important;background-repeat:no-repeat!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-cat-copy{min-width:0!important}
 html.arena-home-fixed #arenaHubHome .ar-cat-copy strong{font-size:clamp(12px,3.5vw,17px)!important;line-height:1.08!important}
 html.arena-home-fixed #arenaHubHome .ar-cat-copy small{margin-top:4px!important;font-size:clamp(9px,2.6vw,12px)!important;line-height:1.1!important}
 html.arena-home-fixed #arenaHubHome>.ar-daily{
   grid-row:5!important;align-self:center!important;display:grid!important;width:100%!important;
   height:72px!important;min-height:72px!important;max-height:72px!important;
   margin:0!important;padding:5px 8px!important;box-sizing:border-box!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome>.ar-section-title{
   grid-row:6!important;align-self:stretch!important;display:flex!important;height:100%!important;min-height:0!important;margin:0 3px!important;
 }
 html.arena-home-fixed #arenaHubHome>.ar-featured{
   grid-row:7!important;align-self:stretch!important;display:grid!important;
   grid-template-columns:repeat(6,minmax(0,1fr))!important;grid-template-rows:minmax(0,1fr)!important;
   width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
   margin:0!important;padding:0 0 2px!important;gap:clamp(4px,1vw,7px)!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-feature{
   display:flex!important;flex-direction:column!important;justify-content:flex-start!important;
   height:100%!important;min-height:0!important;overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-feature i{flex:1 1 auto!important;height:auto!important;min-height:0!important;width:100%!important}
 @media(max-height:720px){
   html.arena-home-fixed #arenaHubHome{grid-template-rows:auto auto 52px minmax(0,1fr) 62px 22px 82px!important;gap:4px!important}
   html.arena-home-fixed #arenaHubHome>.ar-daily{height:62px!important;min-height:62px!important;max-height:62px!important}
   html.arena-home-fixed #arenaHubHome .ar-categories{gap:5px!important}
 }
 `;
 document.head.appendChild(s);
})();


/* Category detail stays inside the existing category slot; no page movement or button scaling */
(function(){
 const s=document.createElement('style');s.id='arenaInlineCategoryNoScroll';
 s.textContent=`
 html.arena-home-fixed,html.arena-home-fixed body{overflow:hidden!important;overscroll-behavior:none!important}
 html.arena-home-fixed #ana{overflow:hidden!important;overscroll-behavior:none!important}
 html.arena-home-fixed #arenaHubHome .ar-cat,
 html.arena-home-fixed #arenaHubHome .ar-cat:active,
 html.arena-home-fixed #arenaHubHome .ar-short,
 html.arena-home-fixed #arenaHubHome .ar-short:active{
   transform:none!important;scale:1!important;transition:none!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-categories.is-open{
   display:grid!important;grid-template-columns:minmax(0,1fr)!important;
   grid-template-rows:clamp(34px,5vh,42px) minmax(0,1fr)!important;
   gap:5px!important;overflow:hidden!important;min-height:0!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-inline-category-head{
   display:flex!important;align-items:center!important;gap:9px!important;
   min-width:0!important;height:100%!important;padding:2px 5px!important;
   color:#fff!important;font-size:clamp(13px,3.7vw,17px)!important;font-weight:900!important;
   border:1px solid #345b91!important;border-radius:11px!important;
   background:linear-gradient(100deg,#172f5b,#101a3b)!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-inline-back{
   display:grid!important;place-items:center!important;flex:0 0 30px!important;
   width:30px!important;height:28px!important;padding:0!important;
   border:1px solid #527bb0!important;border-radius:8px!important;
   color:#fff!important;background:#102b52!important;font-size:19px!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-inline-game-list{
   display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
   grid-auto-rows:minmax(0,1fr)!important;align-content:stretch!important;
   gap:clamp(5px,.8vh,8px)!important;min-height:0!important;height:100%!important;
   overflow:hidden!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-inline-game-list .ar-game-card{
   display:flex!important;flex-direction:row!important;align-items:center!important;
   justify-content:flex-start!important;gap:8px!important;width:100%!important;
   min-width:0!important;min-height:0!important;height:100%!important;
   padding:6px 8px!important;overflow:hidden!important;
   border:1px solid #3b6094!important;border-radius:12px!important;
   background:linear-gradient(145deg,#18365f,#0a1731)!important;
   color:#fff!important;text-align:left!important;transform:none!important;
   box-sizing:border-box!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-inline-game-list .ar-game-card i{
   flex:0 0 32px!important;width:32px!important;font-size:26px!important;
   font-style:normal!important;text-align:center!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-inline-game-list .ar-game-card span{display:block!important;min-width:0!important}
 html.arena-home-fixed #arenaHubHome .ar-inline-game-list .ar-game-card strong{
   display:block!important;font-size:clamp(10px,3vw,14px)!important;line-height:1.1!important;
   overflow-wrap:anywhere!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-inline-game-list .ar-game-card small{
   display:block!important;margin-top:3px!important;font-size:clamp(8px,2.2vw,10px)!important;
   line-height:1.1!important;color:#b6c9e9!important;
 }
 html.arena-home-fixed #arenaHubHome .ar-inline-game-list .ar-game-card.soon{opacity:.7!important;border-style:dashed!important}
 `;
 document.head.appendChild(s);
})();


/* Final visual consistency: featured-game tiles share one neutral navy treatment;
   update control is vertically centered and the same height as the hamburger hit area. */
(function(){
 const s=document.createElement('style');s.id='arenaFeaturedUniformAndHeaderAlign';
 s.textContent=`
 #arenaHubHome .ar-feature{background:transparent!important;background-image:none!important}
 #arenaHubHome .ar-feature i,
 #arenaHubHome .ar-feature:nth-child(1) i,
 #arenaHubHome .ar-feature:nth-child(2) i,
 #arenaHubHome .ar-feature:nth-child(3) i,
 #arenaHubHome .ar-feature:nth-child(4) i,
 #arenaHubHome .ar-feature:nth-child(5) i,
 #arenaHubHome .ar-feature:nth-child(6) i{
   background:#07152d!important;
   background-image:linear-gradient(155deg,#142b50 0%,#09172e 55%,#050d20 100%)!important;
   background-color:#07152d!important;
   border:1px solid #527db8!important;
   border-radius:14px!important;
   box-shadow:inset 0 1px #ffffff20,0 4px 10px #0008!important;
 }
 body>h1 .ar-header-update{
   left:calc(12% + 7px)!important;
   top:calc(env(safe-area-inset-top) + var(--bas-yuk,58px)/2)!important;
   transform:translateY(-50%)!important;
   width:52px!important;height:52px!important;min-height:52px!important;
   border-radius:14px!important;padding:0!important;
   display:grid!important;place-items:center!important;
   font-size:27px!important;line-height:1!important;
 }
 body>h1 .ar-header-update:active{transform:translateY(-50%)!important}
 `;
 document.head.appendChild(s);
})();


/* Menü içinden güncelleme; ana ekranda bağımsız indirme düğmesi gösterilmez. */
(function(){
 const css=document.createElement('style');
 css.id='arenaMenuUpdateAndOverflowFix';
 css.textContent=`
 body>h1 .ar-header-update{display:none!important}
 #arenaHubHome .ar-profile::before,#arenaHubHome .ar-profile::after,
 #arenaHubHome .ar-avatar::before,#arenaHubHome .ar-avatar::after{content:none!important;display:none!important}
 #arenaHubHome .ar-avatar{overflow:hidden!important;outline:0!important;box-shadow:none!important}
 #arenaHubHome .ar-feature,
 #arenaHubHome .ar-feature:nth-child(1),#arenaHubHome .ar-feature:nth-child(2),
 #arenaHubHome .ar-feature:nth-child(3),#arenaHubHome .ar-feature:nth-child(4),
 #arenaHubHome .ar-feature:nth-child(5),#arenaHubHome .ar-feature:nth-child(6){
   background:transparent!important;background-color:transparent!important;background-image:none!important;
   box-shadow:none!important;border:0!important;
 }
 #arenaHubHome .ar-feature i,
 #arenaHubHome .ar-feature:nth-child(1) i,#arenaHubHome .ar-feature:nth-child(2) i,
 #arenaHubHome .ar-feature:nth-child(3) i,#arenaHubHome .ar-feature:nth-child(4) i,
 #arenaHubHome .ar-feature:nth-child(5) i,#arenaHubHome .ar-feature:nth-child(6) i{
   background:#07152d!important;
   background-image:linear-gradient(155deg,#142b50 0%,#09172e 55%,#050d20 100%)!important;
   background-color:#07152d!important;
   border:1px solid #527db8!important;border-radius:14px!important;
   box-shadow:inset 0 1px #ffffff20,0 4px 10px #0008!important;
 }
 #arenaMenuUpdateLayer{position:fixed;inset:0;z-index:200000;display:none;align-items:flex-start;justify-content:flex-start;padding:calc(env(safe-area-inset-top) + 68px) 14px 20px;background:#0009}
 #arenaMenuUpdateLayer.open{display:flex}
 #arenaMenuUpdatePanel{width:min(310px,86vw);padding:14px;border:1px solid #42669d;border-radius:18px;background:linear-gradient(155deg,#142b50,#050d20);box-shadow:0 14px 38px #000b}
 #arenaMenuUpdatePanel strong{display:block;color:#fff;font-size:16px;margin:2px 4px 12px}
 #arenaMenuUpdatePanel button{width:100%;min-height:48px;border:1px solid #e4b64b;border-radius:13px;background:linear-gradient(120deg,#573b0a,#241a0a);color:#ffe28a;font-size:15px;font-weight:900}
 #arenaMenuUpdatePanel .arena-menu-close{margin-top:8px;border-color:#42618f;background:#0b1931;color:#dce8ff}
 `;
 document.head.appendChild(css);
 const layer=document.createElement('div');layer.id='arenaMenuUpdateLayer';
 layer.innerHTML='<div id="arenaMenuUpdatePanel" role="dialog" aria-label="Menü"><strong>ARENA MENÜ</strong><button type="button" data-ar-menu-market>🏪 Market</button><button type="button" data-ar-menu-update>↓ ARENA Güncelle</button><button type="button" class="arena-menu-close" data-ar-menu-close>Kapat</button></div>';
 document.body.appendChild(layer);
 window.arenaOpenMenu=function(){layer.classList.add('open');};
 layer.addEventListener('click',function(e){
   if(e.target===layer||e.target.closest('[data-ar-menu-close]')){layer.classList.remove('open');return;}
   if(e.target.closest('[data-ar-menu-market]')){layer.classList.remove('open');if(window.Ekonomi&&typeof Ekonomi.dukkan==='function')window.Ekonomi.dukkan();return;}
   if(e.target.closest('[data-ar-menu-update]')){
     layer.classList.remove('open');
     if(window.arenaGuncellemeKarti){window.arenaGuncellemeKarti();return;}
     const a=document.createElement('a');a.href='https://github.com/FatihKoc81/Arena/releases/latest/download/Arena.apk';a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();
   }
 });
 document.addEventListener('keydown',function(e){if(e.key==='Escape')layer.classList.remove('open');});
})();


/* FINAL CLEANUP: clip header overflow and force uniform featured tiles */
(function(){
 const css=document.createElement('style');
 css.id='arenaFinalHeaderAndFeaturedCleanup';
 css.textContent=`
 /* Header artwork/decorations must stay inside the header band. */
 body>h1{
   position:relative!important;
   overflow:hidden!important;
   clip-path:inset(0)!important;
   isolation:isolate!important;
 }
 body>h1::before,body>h1::after{content:none!important;display:none!important}
 /* Remove any leftover decorative arc bleeding from the old header/profile layer. */
 #ana::before,#ana::after,
 #arenaHubHome::before,#arenaHubHome::after,
 #arenaHubHome>.ar-profile::before,#arenaHubHome>.ar-profile::after,
 #arenaHubHome .ar-avatar::before,#arenaHubHome .ar-avatar::after{
   content:none!important;display:none!important;background:none!important;box-shadow:none!important;
 }
 #arenaHubHome .ar-profile{position:relative!important;isolation:isolate!important}
 #arenaHubHome .ar-avatar{overflow:hidden!important;outline:0!important;box-shadow:none!important}
 /* All featured cards use the same navy tile; never inherit game-specific colors. */
 #arenaHubHome .ar-feature,
 #arenaHubHome .ar-feature:nth-child(n){
   background:transparent!important;background-color:transparent!important;background-image:none!important;
   border:0!important;box-shadow:none!important;
 }
 #arenaHubHome .ar-feature::before,#arenaHubHome .ar-feature::after,
 #arenaHubHome .ar-feature i::before,#arenaHubHome .ar-feature i::after{
   content:none!important;display:none!important;background:none!important;box-shadow:none!important;
 }
 #arenaHubHome .ar-feature i,
 #arenaHubHome .ar-feature:nth-child(n) i{
   background:#09172e!important;
   background-image:linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%)!important;
   background-color:#09172e!important;
   border:1px solid #527db8!important;
   border-radius:14px!important;
   box-shadow:inset 0 1px #ffffff20,0 4px 10px #0008!important;
 }
 `;
 document.head.appendChild(css);
 function normalizeFeatured(){
   document.querySelectorAll('#arenaHubHome .ar-feature').forEach(function(card){
     card.style.setProperty('background','transparent','important');
     card.style.setProperty('background-image','none','important');
     card.style.setProperty('background-color','transparent','important');
     card.style.setProperty('border','0','important');
     card.style.setProperty('box-shadow','none','important');
     const tile=card.querySelector('i');
     if(tile){
       tile.style.setProperty('background','linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%)','important');
       tile.style.setProperty('background-image','linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%)','important');
       tile.style.setProperty('background-color','#09172e','important');
       tile.style.setProperty('border','1px solid #527db8','important');
       tile.style.setProperty('box-shadow','inset 0 1px #ffffff20,0 4px 10px #0008','important');
     }
   });
 }
 normalizeFeatured();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',normalizeFeatured,{once:true});
})();

/* Four upper quick actions after duplicate League/Friends shortcuts are removed. */
(function(){
 const css=document.createElement('style');
 css.id='arenaFourUpperShortcuts';
 css.textContent=`
 #arenaHubHome .ar-shortcuts{
   display:grid!important;
   grid-template-columns:repeat(4,minmax(0,1fr))!important;
   gap:7px!important;
 }
 #arenaHubHome .ar-short{width:100%!important;min-width:0!important}
 `;
 document.head.appendChild(css);
})();


/* Precise cleanup from screenshot: remove the false left patch, hide the header's lower arc, and strip all feature-card color bleed. */
(function(){
 const css=document.createElement('style');
 css.id='arenaScreenshotCleanup';
 css.textContent=`
 /* Hide only the curved lower border of the header artwork, edge to edge.
    No small rectangle at the left: that was the previous incorrect patch. */
 body>h1{position:relative!important;overflow:hidden!important;isolation:isolate!important}
 body>h1::after{
   content:''!important;display:block!important;position:absolute!important;
   left:0!important;right:0!important;bottom:0!important;width:100%!important;height:9px!important;
   background:#020b21!important;pointer-events:none!important;z-index:999!important;
 }
 /* Featured card buttons and their text area must never carry game colors. */
 #arenaHubHome .ar-feature,
 #arenaHubHome .ar-feature[data-feature],
 #arenaHubHome .ar-feature:nth-child(n){
   display:flex!important;flex-direction:column!important;align-items:stretch!important;
   background:transparent!important;background-color:transparent!important;background-image:none!important;
   border:0!important;box-shadow:none!important;outline:0!important;
   overflow:hidden!important;clip-path:inset(0 round 0)!important;
 }
 #arenaHubHome .ar-feature::before,#arenaHubHome .ar-feature::after,
 #arenaHubHome .ar-feature i::before,#arenaHubHome .ar-feature i::after{
   content:none!important;display:none!important;background:none!important;box-shadow:none!important;
 }
 #arenaHubHome .ar-feature i{
   flex:1 1 auto!important;min-height:0!important;max-height:none!important;
   width:100%!important;margin:0 0 4px!important;overflow:hidden!important;
   background:#09172e!important;
   background-image:linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%)!important;
   background-color:#09172e!important;
   border:1px solid #527db8!important;border-radius:14px!important;
   box-shadow:inset 0 1px #ffffff20,0 4px 10px #0008!important;
 }
 `;
 document.head.appendChild(css);
 document.querySelectorAll('#arenaHubHome .ar-feature').forEach(function(card){
   card.style.setProperty('background','transparent','important');
   card.style.setProperty('background-color','transparent','important');
   card.style.setProperty('background-image','none','important');
   card.style.setProperty('border','0','important');
   card.style.setProperty('box-shadow','none','important');
 });
})();


/* FINAL FIX: featured game labels and card wrappers must not inherit category colors. */
(function(){
  const style = document.createElement('style');
  style.id = 'arenaFeaturedNoColorBleedFinal';
  style.textContent = `
    #arenaHubHome .ar-feature,
    #arenaHubHome .ar-feature[data-feature],
    #arenaHubHome .ar-feature:nth-child(n) {
      background: transparent !important;
      background-color: transparent !important;
      background-image: none !important;
      border: 0 !important;
      box-shadow: none !important;
      outline: 0 !important;
      filter: none !important;
      overflow: hidden !important;
    }
    #arenaHubHome .ar-feature::before,
    #arenaHubHome .ar-feature::after,
    #arenaHubHome .ar-feature > *:not(i)::before,
    #arenaHubHome .ar-feature > *:not(i)::after {
      content: none !important;
      display: none !important;
    }
    #arenaHubHome .ar-feature > *:not(i) {
      background: transparent !important;
      background-color: transparent !important;
      background-image: none !important;
      border: 0 !important;
      box-shadow: none !important;
    }
    #arenaHubHome .ar-feature > i {
      background: linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%) !important;
      background-color: #09172e !important;
      background-image: linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%) !important;
      background-size: 100% 100% !important;
      background-position: center !important;
      background-repeat: no-repeat !important;
      border: 1px solid #527db8 !important;
      border-radius: 14px !important;
      box-shadow: inset 0 1px #ffffff20, 0 4px 10px #0008 !important;
      overflow: hidden !important;
    }
  `;
  document.head.appendChild(style);

  function clearFeatureColorBleed(){
    document.querySelectorAll('#arenaHubHome .ar-feature').forEach(function(card){
      ['background','background-color','background-image','border','box-shadow','outline','filter'].forEach(function(prop){
        card.style.setProperty(prop, prop === 'background' ? 'transparent' : (prop === 'background-image' ? 'none' : (prop === 'background-color' ? 'transparent' : (prop === 'border' ? '0' : (prop === 'box-shadow' ? 'none' : (prop === 'outline' ? '0' : 'none'))))), 'important');
      });
      card.querySelectorAll(':scope > *:not(i)').forEach(function(label){
        label.style.setProperty('background','transparent','important');
        label.style.setProperty('background-image','none','important');
        label.style.setProperty('background-color','transparent','important');
        label.style.setProperty('box-shadow','none','important');
        label.style.setProperty('border','0','important');
      });
      const tile = card.querySelector(':scope > i');
      if(tile){
        tile.style.setProperty('background','linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%)','important');
        tile.style.setProperty('background-image','linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%)','important');
        tile.style.setProperty('background-color','#09172e','important');
        tile.style.setProperty('background-size','100% 100%','important');
        tile.style.setProperty('background-position','center','important');
        tile.style.setProperty('background-repeat','no-repeat','important');
        tile.style.setProperty('border','1px solid #527db8','important');
        tile.style.setProperty('box-shadow','inset 0 1px #ffffff20,0 4px 10px #0008','important');
      }
    });
  }
  clearFeatureColorBleed();
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded',clearFeatureColorBleed,{once:true});
  }
})();


/* Final featured row cleanup: labels have their own transparent layer. */
(function(){
  const css=document.createElement('style');
  css.id='arenaFeaturedLabelsTransparentFinal';
  css.textContent=`
    #arenaHubHome .ar-feature,
    #arenaHubHome .ar-feature[data-feature],
    #arenaHubHome .ar-feature:nth-child(n){
      background:transparent!important;background-color:transparent!important;
      background-image:none!important;border:0!important;box-shadow:none!important;
      outline:0!important;filter:none!important;
    }
    #arenaHubHome .ar-feature::before,
    #arenaHubHome .ar-feature::after,
    #arenaHubHome .ar-feature-label::before,
    #arenaHubHome .ar-feature-label::after{content:none!important;display:none!important}
    #arenaHubHome .ar-feature > i{
      background:linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%)!important;
      background-color:#09172e!important;background-image:linear-gradient(155deg,#142b50 0%,#09172e 58%,#050d20 100%)!important;
      border:1px solid #527db8!important;border-radius:14px!important;
      box-shadow:inset 0 1px #ffffff20,0 4px 10px #0008!important;
    }
    #arenaHubHome .ar-feature > .ar-feature-label{
      display:block!important;width:100%!important;min-height:0!important;
      padding:0!important;margin:0!important;
      color:#fff!important;background:transparent!important;background-color:transparent!important;
      background-image:none!important;border:0!important;box-shadow:none!important;
      text-align:center!important;line-height:1.12!important;
    }
  `;
  document.head.appendChild(css);
  document.querySelectorAll('#arenaHubHome .ar-feature').forEach(function(card){
    card.style.setProperty('background','transparent','important');
    card.style.setProperty('background-color','transparent','important');
    card.style.setProperty('background-image','none','important');
    card.style.setProperty('border','0','important');
    card.style.setProperty('box-shadow','none','important');
    const label=card.querySelector('.ar-feature-label');
    if(label){
      label.style.setProperty('background','transparent','important');
      label.style.setProperty('background-color','transparent','important');
      label.style.setProperty('background-image','none','important');
      label.style.setProperty('border','0','important');
      label.style.setProperty('box-shadow','none','important');
    }
  });
})();


/* Hard reset featured game text strips and force a fresh menu stylesheet execution. */
(function(){
  const css=document.createElement('style');
  css.id='arenaFeaturedStripHardReset';
  css.textContent=`
    #arenaHubHome .ar-feature > .ar-feature-label,
    #arenaHubHome .ar-feature > .ar-feature-label *{
      background:transparent!important;
      background-color:transparent!important;
      background-image:none!important;
      border:0!important;
      box-shadow:none!important;
      outline:0!important;
      filter:none!important;
    }
    #arenaHubHome .ar-feature > .ar-feature-label{
      display:block!important;
      width:100%!important;
      padding:0!important;
      margin:0!important;
      color:#fff!important;
      text-align:center!important;
    }
    #arenaHubHome .ar-feature{
      background:transparent!important;
      background-color:transparent!important;
      background-image:none!important;
      border:0!important;
      box-shadow:none!important;
    }
  `;
  document.head.appendChild(css);
  function reset(){
    document.querySelectorAll('#arenaHubHome .ar-feature').forEach(function(card){
      const label=card.querySelector(':scope > .ar-feature-label');
      if(label){
        ['background','background-color','background-image','border','box-shadow','outline','filter'].forEach(function(p){
          label.style.setProperty(p,p==='background'||p==='background-color'?'transparent':(p==='background-image'?'none':'0'),'important');
        });
      }
      ['background','background-color','background-image','border','box-shadow'].forEach(function(p){
        card.style.setProperty(p,p==='background'||p==='background-color'?'transparent':(p==='background-image'?'none':'0'),'important');
      });
    });
  }
  reset();
  document.addEventListener('DOMContentLoaded',reset,{once:true});
})();


/* Definitive featured cards: paint the WHOLE button navy, including the caption area. */
(function(){
  const css=document.createElement('style');
  css.id='arenaFeaturedWholeCardNavy';
  css.textContent=`
    #arenaHubHome .ar-feature,
    #arenaHubHome .ar-feature[data-feature],
    #arenaHubHome .ar-feature:nth-child(n){
      background:#09172e!important;
      background-color:#09172e!important;
      background-image:linear-gradient(180deg,#142b50 0%,#0b1b36 52%,#071329 100%)!important;
      border:1px solid #527db8!important;
      border-radius:14px!important;
      box-shadow:inset 0 1px #ffffff20,0 4px 10px #0008!important;
      overflow:hidden!important;
      color:#fff!important;
      padding:0 0 4px!important;
      box-sizing:border-box!important;
    }
    #arenaHubHome .ar-feature > i{
      background:transparent!important;
      background-color:transparent!important;
      background-image:none!important;
      border:0!important;
      border-radius:0!important;
      box-shadow:none!important;
      margin:0!important;
    }
    #arenaHubHome .ar-feature > .ar-feature-label,
    #arenaHubHome .ar-feature > *:not(i){
      display:block!important;
      background:transparent!important;
      background-color:transparent!important;
      background-image:none!important;
      border:0!important;
      box-shadow:none!important;
      color:#fff!important;
      padding:0 1px!important;
      margin:0!important;
      position:relative!important;
      z-index:1!important;
    }
  `;
  document.head.appendChild(css);
  function paintWholeCards(){
    document.querySelectorAll('#arenaHubHome .ar-feature').forEach(function(card){
      card.style.setProperty('background','#09172e','important');
      card.style.setProperty('background-color','#09172e','important');
      card.style.setProperty('background-image','linear-gradient(180deg,#142b50 0%,#0b1b36 52%,#071329 100%)','important');
      card.style.setProperty('border','1px solid #527db8','important');
      card.style.setProperty('border-radius','14px','important');
      card.style.setProperty('box-shadow','inset 0 1px #ffffff20,0 4px 10px #0008','important');
      const label=card.querySelector(':scope > .ar-feature-label');
      if(label){
        ['background','background-color','background-image','border','box-shadow'].forEach(function(p){
          label.style.setProperty(p,'transparent','important');
        });
      }
    });
  }
  paintWholeCards();
  document.addEventListener('DOMContentLoaded',paintWholeCards,{once:true});
})();


/* Remove game-specific color bands from the featured-game caption strips. */
(function(){
  const css=document.createElement('style');
  css.id='arenaFeaturedCaptionBandRemoval';
  css.textContent=`
    #arenaHubHome .ar-feature[data-feature] > .ar-feature-label,
    #arenaHubHome .ar-feature[data-feature] > span.ar-feature-label,
    #arenaHubHome .ar-feature[data-feature] > *:not(i){
      background:#09172e!important;
      background-color:#09172e!important;
      background-image:none!important;
      border:0!important;
      box-shadow:none!important;
      outline:0!important;
      filter:none!important;
      color:#fff!important;
      border-radius:0!important;
      -webkit-background-clip:padding-box!important;
      background-clip:padding-box!important;
    }
    #arenaHubHome .ar-feature[data-feature]{
      background:linear-gradient(180deg,#142b50 0%,#0b1b36 52%,#071329 100%)!important;
      background-color:#09172e!important;
      background-image:linear-gradient(180deg,#142b50 0%,#0b1b36 52%,#071329 100%)!important;
      border:1px solid #527db8!important;
      border-radius:14px!important;
      box-shadow:inset 0 1px #ffffff20,0 4px 10px #0008!important;
    }
  `;
  document.head.appendChild(css);
  function removeCaptionBands(){
    document.querySelectorAll('#arenaHubHome .ar-feature[data-feature]').forEach(function(card){
      const label=card.querySelector(':scope > .ar-feature-label');
      if(label){
        label.style.setProperty('background','#09172e','important');
        label.style.setProperty('background-color','#09172e','important');
        label.style.setProperty('background-image','none','important');
        label.style.setProperty('border','0','important');
        label.style.setProperty('box-shadow','none','important');
        label.style.setProperty('filter','none','important');
        label.style.setProperty('color','#fff','important');
      }
    });
  }
  removeCaptionBands();
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',removeCaptionBands,{once:true});
  const root=document.getElementById('arenaHubHome');
  if(root&&window.MutationObserver){
    new MutationObserver(removeCaptionBands).observe(root,{childList:true,subtree:true});
  }
})();


/* Last-resort layout fix: remove the caption box itself so no colored strip can render. */
(function(){
  const s=document.createElement('style');
  s.id='arenaFeaturedCaptionDisplayContents';
  s.textContent=`
    html body #arenaHubHome .ar-feature,
    html body #arenaHubHome .ar-feature[data-feature]{
      display:flex!important;flex-direction:column!important;align-items:center!important;
      justify-content:flex-start!important;gap:0!important;
      background:#09172e!important;background-color:#09172e!important;
      background-image:linear-gradient(180deg,#142b50 0%,#09172e 100%)!important;
      border:1px solid #527db8!important;border-radius:14px!important;
      box-shadow:inset 0 1px #ffffff20,0 4px 10px #0008!important;
      overflow:hidden!important;padding:0 0 3px!important;
    }
    html body #arenaHubHome .ar-feature > .ar-feature-label{
      display:contents!important;
      background:none!important;background-color:transparent!important;background-image:none!important;
      border:0!important;box-shadow:none!important;padding:0!important;margin:0!important;
    }
    html body #arenaHubHome .ar-feature > i{
      display:grid!important;place-items:center!important;flex:1 1 auto!important;
      width:100%!important;min-height:0!important;margin:0!important;
      background:transparent!important;background-color:transparent!important;background-image:none!important;
      border:0!important;border-radius:0!important;box-shadow:none!important;
    }
    html body #arenaHubHome .ar-feature::before,
    html body #arenaHubHome .ar-feature::after,
    html body #arenaHubHome .ar-feature-label::before,
    html body #arenaHubHome .ar-feature-label::after{content:none!important;display:none!important}
  `;
  document.head.appendChild(s);
})();


/* FINAL OVERRIDE: strip game-tinted backgrounds from every featured caption node. */
(function(){
  const css=document.createElement('style');
  css.id='arenaFeaturedCaptionNoTintUltimate';
  css.textContent=`
    html body #arenaHubHome .ar-featured > .ar-feature,
    html body #arenaHubHome .ar-featured > .ar-feature[data-feature]{
      background:#09172e!important;
      background-color:#09172e!important;
      background-image:linear-gradient(180deg,#142b50 0%,#09172e 100%)!important;
      border:1px solid #527db8!important;
      box-shadow:inset 0 1px #ffffff20,0 4px 10px #0008!important;
      overflow:hidden!important;
    }
    html body #arenaHubHome .ar-featured > .ar-feature > .ar-feature-label,
    html body #arenaHubHome .ar-featured > .ar-feature > .ar-feature-label *,
    html body #arenaHubHome .ar-featured > .ar-feature > *:not(i){
      display:block!important;
      background:transparent!important;
      background-color:transparent!important;
      background-image:none!important;
      border:0!important;
      box-shadow:none!important;
      outline:0!important;
      filter:none!important;
      color:#fff!important;
      border-radius:0!important;
      -webkit-text-fill-color:#fff!important;
    }
    html body #arenaHubHome .ar-featured > .ar-feature > i{
      background:transparent!important;background-color:transparent!important;
      background-image:none!important;border:0!important;box-shadow:none!important;
    }
    html body #arenaHubHome .ar-featured > .ar-feature::before,
    html body #arenaHubHome .ar-featured > .ar-feature::after,
    html body #arenaHubHome .ar-featured > .ar-feature *::before,
    html body #arenaHubHome .ar-featured > .ar-feature *::after{
      content:none!important;display:none!important;background:none!important;box-shadow:none!important;
    }
  `;
  document.head.appendChild(css);
  function clean(){
    document.querySelectorAll('#arenaHubHome .ar-featured > .ar-feature').forEach(card=>{
      card.style.setProperty('background','#09172e','important');
      card.style.setProperty('background-image','linear-gradient(180deg,#142b50 0%,#09172e 100%)','important');
      card.querySelectorAll('.ar-feature-label,.ar-feature-label *,span:not(.ar-feature-label),b,strong').forEach(el=>{
        ['background','background-color','background-image','border','box-shadow','outline','filter'].forEach(p=>
          el.style.setProperty(p,(p==='background'||p==='background-color')?'transparent':(p==='background-image'?'none':'0'),'important'));
      });
    });
  }
  clean();
  const root=document.getElementById('arenaHubHome');
  if(root&&window.MutationObserver)new MutationObserver(clean).observe(root,{subtree:true,childList:true});

/* Five-column shortcut row: balanced sizing for the new Premium and Market entries. */
(function(){
 const css=document.createElement('style');
 css.id='arenaFiveShortcutLayout';
 css.textContent=`
  #arenaHubHome .ar-shortcuts{
    display:grid!important;
    grid-template-columns:repeat(5,minmax(0,1fr))!important;
    gap:7px!important;
    margin:0 0 12px!important;
    width:100%!important;
  }
  #arenaHubHome .ar-short{
    min-width:0!important;
    min-height:84px!important;
    height:84px!important;
    padding:7px 2px!important;
    gap:7px!important;
    border-radius:16px!important;
    font-size:clamp(9px,2.65vw,12px)!important;
    line-height:1.12!important;
    white-space:normal!important;
    overflow:hidden!important;
  }
  #arenaHubHome .ar-short i{
    display:block!important;
    font-style:normal!important;
    font-size:clamp(24px,6vw,30px)!important;
    line-height:1!important;
  }
  #arenaHubHome .ar-short-premium{
    border-color:#9c70f5!important;
    background:linear-gradient(150deg,#38216e,#111b3e)!important;
    box-shadow:inset 0 1px #ffffff30,0 0 12px #9b65ff35!important;
  }
  #arenaHubHome .ar-short-market{
    border-color:#e5ad37!important;
    background:linear-gradient(150deg,#68470d,#18203a)!important;
    box-shadow:inset 0 1px #ffffff30,0 0 12px #e8ae3540!important;
  }
  @media(max-width:390px){
    #arenaHubHome .ar-short{min-height:78px!important;height:78px!important;font-size:9px!important}
    #arenaHubHome .ar-short i{font-size:24px!important}
  }
 `;
 document.head.appendChild(css);
})();
})();


/* Final layout refinement: five equal shortcuts, focused category view and centered featured heading. */
(function(){
 const style=document.createElement('style');
 style.id='arenaFinalCategoryAndShortcutLayout';
 style.textContent=`
  /* Five shortcuts occupy the full row evenly, including narrow phones. */
  html body #arenaHubHome .ar-shortcuts,\n  html.arena-home-fixed body #arenaHubHome .ar-shortcuts{
    display:grid!important;
    grid-template-columns:repeat(5,minmax(0,1fr))!important;
    gap:clamp(4px,1.1vw,8px)!important;
    width:100%!important;
    margin:0 0 10px!important;
  }
  html body #arenaHubHome .ar-short{
    width:100%!important;min-width:0!important;max-width:none!important;
    height:clamp(76px,10vh,94px)!important;min-height:0!important;
    box-sizing:border-box!important;padding:6px 1px!important;
    gap:5px!important;border-radius:15px!important;
    font-size:clamp(8px,2.6vw,12px)!important;line-height:1.12!important;
    white-space:normal!important;overflow-wrap:anywhere!important;
  }
  html body #arenaHubHome .ar-short i{
    font-size:clamp(21px,5.8vw,29px)!important;line-height:1!important;
  }
  html body #arenaHubHome .ar-short small{
    font-size:clamp(7px,2vw,9px)!important;line-height:1!important;
  }
  /* Category mode becomes one clean, dedicated game-selection screen. */
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open){
    grid-template-rows:clamp(76px,9vh,94px) clamp(66px,8vh,82px) minmax(0,1fr)!important;
    gap:clamp(5px,.7vh,8px)!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-daily,
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-section-title,
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-featured{
    display:none!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-categories.is-open{
    display:grid!important;
    grid-template-columns:minmax(0,1fr)!important;
    grid-template-rows:62px minmax(0,1fr)!important;
    gap:10px!important;width:100%!important;height:100%!important;
    min-height:0!important;margin:0!important;padding:0!important;
    overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head{
    position:relative!important;display:flex!important;
    align-items:center!important;justify-content:center!important;
    width:100%!important;height:62px!important;min-height:62px!important;
    box-sizing:border-box!important;padding:5px 48px!important;
    text-align:center!important;text-transform:uppercase!important;
    font-size:clamp(19px,5.2vw,26px)!important;font-weight:950!important;
    letter-spacing:.5px!important;line-height:1.1!important;
    border:1px solid #345b91!important;border-radius:15px!important;
    background:linear-gradient(100deg,#172f5b,#101a3b)!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head span{
    display:block!important;width:100%!important;text-align:center!important;
    white-space:normal!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-back{
    position:absolute!important;left:9px!important;top:50%!important;
    transform:translateY(-50%)!important;z-index:2!important;
    width:42px!important;height:42px!important;min-height:42px!important;
    flex:0 0 42px!important;border-radius:11px!important;
    font-size:23px!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list{
    display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
    grid-auto-rows:minmax(104px,1fr)!important;align-content:start!important;
    align-items:stretch!important;gap:10px!important;
    width:100%!important;height:100%!important;min-height:0!important;
    overflow-y:auto!important;overflow-x:hidden!important;
    padding:0 0 8px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card{
    display:flex!important;flex-direction:row!important;align-items:center!important;
    justify-content:flex-start!important;gap:10px!important;
    width:100%!important;min-width:0!important;min-height:104px!important;
    height:100%!important;padding:10px!important;box-sizing:border-box!important;
    border-radius:16px!important;text-align:left!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card i{
    flex:0 0 42px!important;width:42px!important;font-size:34px!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card strong{
    font-size:clamp(12px,3.6vw,16px)!important;line-height:1.15!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card small{
    font-size:clamp(9px,2.7vw,12px)!important;line-height:1.2!important;
  }
  /* The featured-games title is centered; no "Tümünü Gör" action. */
  html body #arenaHubHome>.ar-section-title:has(+.ar-featured){
    display:flex!important;justify-content:center!important;
    align-items:center!important;text-align:center!important;
    width:100%!important;margin-left:0!important;margin-right:0!important;
  }
  html body #arenaHubHome>.ar-section-title:has(+.ar-featured) small{display:none!important}
  @media(max-width:390px){
    html body #arenaHubHome .ar-short{font-size:8px!important;padding-left:0!important;padding-right:0!important}
    html.arena-home-fixed body #arenaHubHome .ar-inline-category-head{font-size:20px!important}
    html.arena-home-fixed body #arenaHubHome .ar-inline-game-list{gap:7px!important}
    html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card{padding:7px!important;gap:6px!important}
  }
 `;
 document.head.appendChild(style);

/* FINAL SCREEN COMPOSITION: full-width shortcuts and a dedicated category game screen. */
(function(){
 const css=document.createElement('style');
 css.id='arenaCategoryScreenFinal20261108';
 css.textContent=`
  html body #arenaHubHome .ar-shortcuts{
    grid-template-columns:repeat(5,minmax(0,1fr))!important;
    gap:clamp(5px,1.2vw,9px)!important;width:100%!important;margin:0 0 12px!important;
  }
  html body #arenaHubHome .ar-short{
    width:100%!important;max-width:none!important;min-width:0!important;
    height:clamp(88px,11vh,102px)!important;min-height:0!important;
    padding:8px 3px!important;box-sizing:border-box!important;
    font-size:clamp(10px,2.9vw,13px)!important;line-height:1.16!important;
    gap:7px!important;border-radius:17px!important;
  }
  html body #arenaHubHome .ar-short i{font-size:clamp(27px,6.8vw,34px)!important}
  html body #arenaHubHome .ar-short small{font-size:clamp(8px,2.2vw,10px)!important}
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open){grid-template-rows:auto auto minmax(0,1fr)!important;gap:clamp(6px,.8vh,10px)!important}
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-daily,
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-section-title,
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-featured{display:none!important}
  html.arena-home-fixed body #arenaHubHome .ar-categories.is-open{
    display:grid!important;grid-template-columns:minmax(0,1fr)!important;
    grid-template-rows:60px minmax(0,1fr)!important;gap:10px!important;
    width:100%!important;height:100%!important;min-height:0!important;
    margin:0!important;padding:0!important;overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head{
    position:relative!important;display:flex!important;align-items:center!important;justify-content:center!important;
    width:100%!important;height:60px!important;min-height:60px!important;padding:5px 55px!important;
    box-sizing:border-box!important;text-align:center!important;text-transform:uppercase!important;
    font-size:clamp(19px,5.2vw,25px)!important;font-weight:950!important;letter-spacing:.5px!important;line-height:1.1!important;
    border:1px solid #416ba7!important;border-radius:15px!important;background:linear-gradient(100deg,#172f5b,#101a3b)!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head>span{
    display:block!important;position:static!important;transform:none!important;width:100%!important;
    text-align:center!important;text-transform:uppercase!important;white-space:normal!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-back{
    position:absolute!important;left:9px!important;top:50%!important;transform:translateY(-50%)!important;z-index:3!important;
    width:42px!important;height:42px!important;min-height:42px!important;flex:0 0 42px!important;border-radius:11px!important;font-size:23px!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list{
    display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
    grid-auto-rows:minmax(112px,1fr)!important;align-content:start!important;align-items:stretch!important;
    gap:10px!important;width:100%!important;height:100%!important;min-height:0!important;
    overflow-y:auto!important;overflow-x:hidden!important;padding:0 0 8px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card{
    display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;
    gap:10px!important;width:100%!important;min-width:0!important;min-height:112px!important;height:auto!important;
    padding:10px!important;box-sizing:border-box!important;border-radius:16px!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card i{flex:0 0 42px!important;width:42px!important;font-size:34px!important}
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card strong{font-size:clamp(13px,3.7vw,16px)!important;line-height:1.15!important}
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card small{font-size:clamp(10px,2.8vw,12px)!important;line-height:1.2!important}
  html body #arenaHubHome>.ar-section-title:has(+.ar-featured){
    display:flex!important;justify-content:center!important;align-items:center!important;width:100%!important;
    margin-left:0!important;margin-right:0!important;text-align:center!important;
  }
  html body #arenaHubHome>.ar-section-title:has(+.ar-featured) small{display:none!important}
  @media(max-width:390px){
    html body #arenaHubHome .ar-shortcuts{gap:4px!important}
    html body #arenaHubHome .ar-short{height:84px!important;font-size:9px!important;padding:5px 1px!important}
    html body #arenaHubHome .ar-short i{font-size:25px!important}
    html.arena-home-fixed body #arenaHubHome .ar-inline-category-head{height:54px!important;min-height:54px!important;font-size:19px!important}
    html.arena-home-fixed body #arenaHubHome .ar-categories.is-open{grid-template-rows:54px minmax(0,1fr)!important}
    html.arena-home-fixed body #arenaHubHome .ar-inline-game-list{gap:7px!important;grid-auto-rows:minmax(100px,1fr)!important}
    html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card{min-height:100px!important;padding:7px!important;gap:6px!important}
    html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card i{flex-basis:36px!important;width:36px!important;font-size:29px!important}
  }
 `;
 document.head.appendChild(css);
})();

/* Keep the shortcut strip fixed while the selected category uses the remaining space. */
(function(){
 const css=document.createElement('style');
 css.id='arenaFixedShortcutCategoryFill';
 css.textContent=`
  html body #arenaHubHome .ar-shortcuts{
    height:clamp(86px,10vh,96px)!important;
    min-height:clamp(86px,10vh,96px)!important;
    max-height:clamp(86px,10vh,96px)!important;
    align-self:start!important;box-sizing:border-box!important;
    margin:0!important;overflow:hidden!important;
  }
  html body #arenaHubHome .ar-short{
    height:100%!important;min-height:0!important;max-height:100%!important;
    align-self:stretch!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open){
    display:grid!important;
    grid-template-rows:auto clamp(86px,10vh,96px) minmax(0,1fr)!important;
    grid-auto-rows:0!important;
    gap:clamp(6px,.8vh,10px)!important;
    align-content:stretch!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-daily,
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-section-title,
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-featured{
    display:none!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-categories.is-open{
    grid-row:3!important;align-self:stretch!important;
    display:grid!important;grid-template-columns:minmax(0,1fr)!important;
    grid-template-rows:58px minmax(0,1fr)!important;
    gap:clamp(8px,1.2vh,12px)!important;
    width:100%!important;height:100%!important;min-height:0!important;
    margin:0!important;padding:0 2px 2px!important;
    overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list{
    display:grid!important;
    grid-template-columns:repeat(2,minmax(0,1fr))!important;
    grid-auto-rows:minmax(0,1fr)!important;
    align-content:stretch!important;align-items:stretch!important;
    justify-content:stretch!important;justify-items:stretch!important;
    gap:clamp(10px,1.5vh,16px)!important;
    width:100%!important;height:100%!important;min-height:0!important;
    overflow-y:auto!important;overflow-x:hidden!important;
    padding:0 0 3px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list .ar-game-card{
    width:100%!important;height:100%!important;min-height:0!important;
    align-self:stretch!important;justify-self:stretch!important;
    box-sizing:border-box!important;
  }
  @media(max-width:390px){
    html body #arenaHubHome .ar-shortcuts,
    html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open){
      --arena-short-height:82px;
    }
    html body #arenaHubHome .ar-shortcuts{
      height:82px!important;min-height:82px!important;max-height:82px!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open){
      grid-template-rows:auto 82px minmax(0,1fr)!important;
    }
  }
 `;
 document.head.appendChild(css);
})();
})();


/* HOTFIX 2026-11-08: category layout must never create a side rail. */
(function(){
 const fix=document.createElement('style');
 fix.id='arenaCategoryNoSideRailHotfix';
 fix.textContent=`
  html.arena-home-fixed body #ana{
    display:block!important;position:fixed!important;
    top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;
    bottom:calc(70px + env(safe-area-inset-bottom))!important;
    left:0!important;right:0!important;width:100%!important;
    max-width:none!important;height:auto!important;min-height:0!important;max-height:none!important;
    margin:0!important;padding:4px 7px 5px!important;overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open){
    display:grid!important;grid-template-columns:minmax(0,1fr)!important;
    grid-template-rows:auto auto minmax(0,1fr)!important;
    grid-auto-columns:minmax(0,1fr)!important;grid-auto-flow:row!important;
    align-items:stretch!important;align-content:stretch!important;justify-content:stretch!important;
    width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-height:100%!important;
    gap:8px!important;padding:2px 0 0!important;margin:0!important;overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-profile{
    grid-column:1!important;grid-row:1!important;width:100%!important;min-width:0!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-shortcuts{
    grid-column:1!important;grid-row:2!important;display:grid!important;
    grid-template-columns:repeat(5,minmax(0,1fr))!important;width:100%!important;min-width:0!important;
    height:clamp(76px,10vh,90px)!important;min-height:clamp(76px,10vh,90px)!important;max-height:clamp(76px,10vh,90px)!important;
    margin:0!important;gap:5px!important;overflow:hidden!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-shortcuts>.ar-short{
    width:100%!important;min-width:0!important;height:100%!important;min-height:0!important;max-height:100%!important;
    padding:5px 2px!important;font-size:clamp(9px,2.7vw,12px)!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-categories.is-open{
    grid-column:1!important;grid-row:3!important;display:grid!important;
    grid-template-columns:minmax(0,1fr)!important;grid-template-rows:58px minmax(0,1fr)!important;
    width:100%!important;min-width:0!important;height:100%!important;min-height:0!important;
    margin:0!important;padding:0 0 2px!important;gap:9px!important;overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-daily,
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-section-title,
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-featured{display:none!important}
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head{
    width:100%!important;height:58px!important;min-height:58px!important;
    display:flex!important;align-items:center!important;justify-content:center!important;
    text-align:center!important;font-size:clamp(18px,5vw,24px)!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list{
    width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;
    display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
    grid-auto-rows:minmax(108px,1fr)!important;align-content:start!important;align-items:stretch!important;
    gap:10px!important;overflow-y:auto!important;overflow-x:hidden!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list>.ar-game-card{
    width:100%!important;min-width:0!important;min-height:108px!important;height:auto!important;
  }
  @media(max-width:390px){
    html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-shortcuts{
      height:72px!important;min-height:72px!important;max-height:72px!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open)>.ar-categories.is-open{
      grid-template-rows:52px minmax(0,1fr)!important;
    }
  }
 `;
 document.head.appendChild(fix);
})();

/* 2026-11-09: lock the profile and shortcut rows in both home and category views. */
(function(){
 const lock=document.createElement('style');
 lock.id='arenaLockTopRowsAndCategoryBack';
 lock.textContent=`
  html.arena-home-fixed body #arenaHubHome{
    grid-template-rows:60px 82px minmax(0,1fr) 45px 18px minmax(94px,.62fr)!important;
    gap:clamp(3px,.55vh,6px)!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open){
    grid-template-rows:60px 82px minmax(0,1fr)!important;
    grid-auto-rows:initial!important;
    gap:clamp(3px,.55vh,6px)!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-profile{
    grid-column:1!important;grid-row:1!important;
    height:60px!important;min-height:60px!important;max-height:60px!important;
    align-self:start!important;flex:none!important;transform:none!important;animation:none!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{
    grid-column:1!important;grid-row:2!important;
    display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;
    width:100%!important;height:82px!important;min-height:82px!important;max-height:82px!important;
    margin:0!important;align-self:start!important;transform:none!important;animation:none!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
    height:100%!important;min-height:0!important;max-height:100%!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-categories.is-open{
    grid-column:1!important;grid-row:3!important;min-height:0!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-back{
    z-index:20!important;pointer-events:auto!important;touch-action:manipulation!important;cursor:pointer!important;
  }
  @media(max-width:390px){
    html.arena-home-fixed body #arenaHubHome{
      grid-template-rows:60px 82px minmax(0,1fr) 41px 18px minmax(82px,.48fr)!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(.ar-categories.is-open){
      grid-template-rows:60px 82px minmax(0,1fr)!important;
    }
  }
 `;
 document.head.appendChild(lock);
})();


/* HOTFIX 2026-11-09: restore normal home grid and preserve top rows in category view. */
(function(){
 const fix=document.createElement('style');
 fix.id='arenaRestoreHomeGrid20261109';
 fix.textContent=`
  /* Keep the established page design, but undo the broken six/seven-row sizing. */
  html.arena-home-fixed body #ana{
    display:block!important;position:fixed!important;
    top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;
    bottom:calc(70px + env(safe-area-inset-bottom))!important;
    left:0!important;right:0!important;width:100%!important;max-width:720px!important;
    height:auto!important;min-height:0!important;max-height:none!important;
    margin:0 auto!important;padding:5px 7px 5px!important;
    overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome{
    display:grid!important;grid-template-columns:minmax(0,1fr)!important;
    grid-template-rows:80px 72px minmax(0,1fr) 72px 26px 88px!important;
    grid-auto-rows:initial!important;grid-auto-flow:row!important;
    align-content:stretch!important;align-items:stretch!important;justify-content:stretch!important;
    width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
    gap:6px!important;margin:0!important;padding:0!important;overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-top{display:none!important}
  html.arena-home-fixed body #arenaHubHome>.ar-profile{
    grid-column:1!important;grid-row:1!important;display:grid!important;
    width:100%!important;height:80px!important;min-height:80px!important;max-height:80px!important;
    margin:0!important;align-self:stretch!important;overflow:hidden!important;
    grid-template-columns:clamp(54px,15vw,64px) minmax(0,1fr) clamp(48px,14vw,58px) clamp(88px,26vw,112px)!important;
    box-sizing:border-box!important;transform:none!important;animation:none!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{
    grid-column:1!important;grid-row:2!important;display:grid!important;
    grid-template-columns:repeat(5,minmax(0,1fr))!important;
    width:100%!important;height:72px!important;min-height:72px!important;max-height:72px!important;
    margin:0!important;gap:5px!important;overflow:hidden!important;align-self:stretch!important;
    transform:none!important;animation:none!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
    width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
    padding:4px 1px!important;box-sizing:border-box!important;transform:none!important;animation:none!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-categories{
    grid-column:1!important;grid-row:3!important;display:grid!important;
    grid-template-columns:repeat(2,minmax(0,1fr))!important;
    grid-template-rows:repeat(4,minmax(0,1fr))!important;
    width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
    margin:0!important;padding:0!important;gap:7px!important;overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-categories:not(.is-open)>.ar-cat{
    display:grid!important;grid-column:auto!important;grid-row:auto!important;
    width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;
    grid-template-columns:clamp(48px,14vw,68px) minmax(0,1fr) 20px!important;
    align-items:center!important;gap:5px!important;padding:5px 7px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-daily{
    grid-column:1!important;grid-row:4!important;display:grid!important;
    width:100%!important;height:72px!important;min-height:72px!important;max-height:72px!important;
    margin:0!important;padding:6px 8px!important;box-sizing:border-box!important;overflow:hidden!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-section-title{
    grid-column:1!important;grid-row:5!important;display:flex!important;
    width:100%!important;height:26px!important;min-height:26px!important;max-height:26px!important;
    margin:0!important;align-items:center!important;justify-content:center!important;
  }
  html.arena-home-fixed body #arenaHubHome>.ar-featured{
    grid-column:1!important;grid-row:6!important;display:grid!important;
    grid-template-columns:repeat(6,minmax(0,1fr))!important;grid-template-rows:minmax(0,1fr)!important;
    width:100%!important;height:88px!important;min-height:88px!important;max-height:88px!important;
    margin:0!important;padding:0 0 2px!important;gap:5px!important;overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-feature{height:100%!important;min-height:0!important;overflow:hidden!important}
  html.arena-home-fixed body #arenaHubHome .ar-feature i{height:auto!important;min-height:0!important;flex:1 1 auto!important}
  /* Category mode: profile and shortcut rows retain exactly the same positions and dimensions. */
  html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open){
    grid-template-rows:80px 72px minmax(0,1fr)!important;
    gap:6px!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-profile{grid-row:1!important}
  html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-shortcuts{grid-row:2!important}
  html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-categories.is-open{
    grid-column:1!important;grid-row:3!important;display:grid!important;
    grid-template-columns:minmax(0,1fr)!important;grid-template-rows:54px minmax(0,1fr)!important;
    width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
    margin:0!important;padding:0 0 2px!important;gap:8px!important;overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-daily,
  html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-section-title,
  html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-featured{display:none!important}
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head{
    display:grid!important;grid-template-columns:54px minmax(0,1fr)!important;
    align-items:center!important;justify-content:stretch!important;gap:8px!important;
    width:100%!important;height:54px!important;min-height:54px!important;
    padding:3px 8px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head>span{
    text-align:center!important;font-size:clamp(18px,5vw,23px)!important;font-weight:950!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-back{
    display:grid!important;place-items:center!important;width:48px!important;height:46px!important;
    min-height:46px!important;margin:0!important;padding:0!important;z-index:100!important;
    pointer-events:auto!important;touch-action:manipulation!important;cursor:pointer!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list{
    display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
    grid-auto-rows:minmax(108px,1fr)!important;align-content:start!important;align-items:stretch!important;
    gap:10px!important;width:100%!important;height:100%!important;min-height:0!important;
    overflow-y:auto!important;overflow-x:hidden!important;padding:0 0 3px!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-game-list>.ar-game-card{
    display:flex!important;width:100%!important;min-width:0!important;min-height:108px!important;height:auto!important;
  }
  @media(max-height:720px){
    html.arena-home-fixed body #arenaHubHome{grid-template-rows:74px 64px minmax(0,1fr) 62px 22px 76px!important;gap:4px!important}
    html.arena-home-fixed body #arenaHubHome>.ar-profile{height:74px!important;min-height:74px!important;max-height:74px!important}
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{height:64px!important;min-height:64px!important;max-height:64px!important}
    html.arena-home-fixed body #arenaHubHome>.ar-daily{height:62px!important;min-height:62px!important;max-height:62px!important}
    html.arena-home-fixed body #arenaHubHome>.ar-section-title{height:22px!important;min-height:22px!important;max-height:22px!important}
    html.arena-home-fixed body #arenaHubHome>.ar-featured{height:76px!important;min-height:76px!important;max-height:76px!important}
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open){grid-template-rows:74px 64px minmax(0,1fr)!important}
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-profile{height:74px!important;min-height:74px!important;max-height:74px!important}
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-shortcuts{height:64px!important;min-height:64px!important;max-height:64px!important}
  }
 `;
 document.head.appendChild(fix);
})();

/* Reliable in-app and Android/browser back handling for an open category. */
(function(){
 function categoryIsOpen(){
   const panel=document.querySelector('#arenaHubHome .ar-categories');
   return !!(panel&&panel.classList.contains('is-open'));
 }
 function closeCategory(){
   if(!categoryIsOpen()||(window.arenaOyunUstte&&window.arenaOyunUstte()))return false;
   const back=document.querySelector('#arenaHubHome [data-category-back]');
   if(back){back.click();return true;}
   return false;
 }
 window.addEventListener('popstate',function(){if(categoryIsOpen())closeCategory();},true);
 document.addEventListener('keydown',function(e){
   if((e.key==='Escape'||e.key==='Backspace')&&categoryIsOpen()&&!(window.arenaOyunUstte&&window.arenaOyunUstte())){
     e.preventDefault();e.stopPropagation();closeCategory();
   }
 },true);
})();


/* 2026-11-09: category heading flow fix; keep back button in its grid column. */
(function(){
 const style=document.createElement('style');
 style.id='arenaCategoryHeadingFlowFix20261109';
 style.textContent=`
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head{
    display:grid!important;
    grid-template-columns:52px minmax(0,1fr)!important;
    grid-template-rows:minmax(0,1fr)!important;
    align-items:center!important;justify-content:stretch!important;
    gap:8px!important;width:100%!important;
    height:54px!important;min-height:54px!important;
    padding:3px 9px!important;box-sizing:border-box!important;
    overflow:hidden!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head>.ar-inline-back{
    position:relative!important;inset:auto!important;
    transform:none!important;grid-column:1!important;grid-row:1!important;
    display:grid!important;place-items:center!important;
    width:46px!important;height:44px!important;min-height:44px!important;
    max-height:44px!important;margin:0!important;padding:0!important;
    flex:none!important;align-self:center!important;justify-self:start!important;
    z-index:5!important;pointer-events:auto!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head>span{
    position:relative!important;inset:auto!important;transform:none!important;
    display:block!important;grid-column:2!important;grid-row:1!important;
    width:100%!important;min-width:0!important;margin:0!important;padding:0!important;
    text-align:center!important;white-space:normal!important;
    overflow-wrap:anywhere!important;line-height:1.1!important;
    font-size:clamp(16px,4.6vw,22px)!important;
  }
  @media(max-width:390px){
    html.arena-home-fixed body #arenaHubHome .ar-inline-category-head{grid-template-columns:48px minmax(0,1fr)!important;gap:5px!important}
    html.arena-home-fixed body #arenaHubHome .ar-inline-category-head>.ar-inline-back{width:42px!important;height:42px!important;min-height:42px!important;max-height:42px!important}
    html.arena-home-fixed body #arenaHubHome .ar-inline-category-head>span{font-size:clamp(15px,4.4vw,19px)!important}
  }
 `;
 document.head.appendChild(style);
})();


/* 2026-11-09: absolute title lane prevents category-name clipping. */
(function(){
 const style=document.createElement('style');
 style.id='arenaCategoryTitleLaneFix20261109';
 style.textContent=`
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head{
    position:relative!important;display:block!important;
    width:100%!important;height:54px!important;min-height:54px!important;
    padding:0!important;overflow:hidden!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head>.ar-inline-back{
    position:absolute!important;left:8px!important;right:auto!important;
    top:50%!important;bottom:auto!important;transform:translateY(-50%)!important;
    display:grid!important;place-items:center!important;
    width:42px!important;height:42px!important;min-height:42px!important;
    max-height:42px!important;margin:0!important;padding:0!important;
    z-index:4!important;pointer-events:auto!important;
  }
  html.arena-home-fixed body #arenaHubHome .ar-inline-category-head>span{
    position:absolute!important;left:58px!important;right:8px!important;
    top:0!important;bottom:0!important;transform:none!important;
    display:flex!important;align-items:center!important;justify-content:center!important;
    width:auto!important;height:auto!important;min-width:0!important;
    margin:0!important;padding:0 3px!important;box-sizing:border-box!important;
    text-align:center!important;text-transform:uppercase!important;
    white-space:normal!important;overflow-wrap:break-word!important;
    word-break:normal!important;line-height:1.08!important;
    font-size:clamp(15px,4.4vw,21px)!important;font-weight:950!important;
  }
  @media(max-width:390px){
    html.arena-home-fixed body #arenaHubHome .ar-inline-category-head>span{
      left:54px!important;right:5px!important;font-size:clamp(14px,4.1vw,18px)!important;
    }
  }
 `;
 document.head.appendChild(style);
})();


/* 2026-11-09 FINAL FIX: pin profile + shortcuts; stable shortcut icons; reliable category back. */
(function(){
  if(document.getElementById('arenaPinnedHeaderAndBackFix')) return;
  const style=document.createElement('style');
  style.id='arenaPinnedHeaderAndBackFix';
  style.textContent=`
    html.arena-home-fixed body #arenaHubHome>.ar-profile{
      position:fixed!important;
      top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 5px)!important;
      left:50%!important;right:auto!important;
      transform:translateX(-50%)!important;
      width:min(calc(100vw - 14px),706px)!important;
      height:80px!important;min-height:80px!important;max-height:80px!important;
      margin:0!important;flex:none!important;align-self:auto!important;
      z-index:10020!important;box-sizing:border-box!important;
      transition:none!important;animation:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{
      position:fixed!important;
      top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 91px)!important;
      left:50%!important;right:auto!important;
      transform:translateX(-50%)!important;
      width:min(calc(100vw - 14px),706px)!important;
      height:72px!important;min-height:72px!important;max-height:72px!important;
      margin:0!important;flex:none!important;align-self:auto!important;
      z-index:10020!important;box-sizing:border-box!important;
      transition:none!important;animation:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
      width:100%!important;height:72px!important;min-height:72px!important;max-height:72px!important;
      margin:0!important;padding:4px 1px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      transition:none!important;animation:none!important;will-change:auto!important;
      touch-action:manipulation!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short:active,
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short:focus,
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short:focus-visible{
      transform:none!important;filter:none!important;outline:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short>i{
      display:block!important;position:static!important;flex:none!important;
      width:auto!important;height:auto!important;margin:0!important;padding:0!important;
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      transition:none!important;animation:none!important;will-change:auto!important;
      line-height:1!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-profile,
    html.arena-home-fixed body #arenaHubHome>.ar-profile *{
      transition:none!important;animation:none!important;
    }
    @media(max-height:720px){
      html.arena-home-fixed body #arenaHubHome>.ar-profile{
        top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 5px)!important;
        height:74px!important;min-height:74px!important;max-height:74px!important;
      }
      html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{
        top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 85px)!important;
        height:64px!important;min-height:64px!important;max-height:64px!important;
      }
      html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
        height:64px!important;min-height:64px!important;max-height:64px!important;
      }
    }
  `;
  document.head.appendChild(style);

  let closingCategory=false;
  function categoryOpen(){
    const p=document.querySelector('#arenaHubHome>.ar-categories');
    return !!(p&&p.classList.contains('is-open'));
  }
  /* Bir oyun ekranı (Milyoner, Dini İmtihan) kategorinin üstünde açıksa geri tuşu önce oyunu kapatsın; görünmeyen kategori basışı yutmasın. */
  function gameOnTop(){
    const ana=document.getElementById('ana');
    if((ana&&ana.classList.contains('hidden'))||document.querySelector('#arenaDiniMillion.open'))return true;
    /* sahip 2026-12-16: kategoriden açılan katman oyunlar (Ahşap Blok, Ok Labirenti, Raf Eşleştir, Tank...) ana sayfayı gizlemez; geri tuşu kategoriyi kapatıp oyunu açık bırakıyordu */
    return ['arenaMiniGames','ao2','arenaIframeLayer','arenaTankLayer','bek','szp','ypz','zmOyun','mbk','kk','agm','cm','o1k','arenaArcade','arenaSalon','arena-table-modal'].some(function(i){const e=document.getElementById(i);if(!e||e.hidden)return false;if(i==='arenaMiniGames'&&!e.classList.contains('open'))return false;const c=getComputedStyle(e);return c.display!=='none'&&c.visibility!=='hidden'&&e.getBoundingClientRect().height>50;});
  }
  window.arenaOyunUstte=gameOnTop;
  function closeCategory(e){
    if(closingCategory||!categoryOpen()||gameOnTop()) return false;
    if(e){e.preventDefault();e.stopImmediatePropagation();}
    const b=document.querySelector('#arenaHubHome [data-category-back]');
    if(b){
      closingCategory=true;
      try{b.click();}finally{closingCategory=false;}
    }
    try{history.replaceState({arenaHome:true},'',location.pathname+location.search);}catch(_){}
    return true;
  }
  /* Capture before any older delegated handlers or transparent overlays. */
  document.addEventListener('click',function(e){
    const b=e.target&&e.target.closest&&e.target.closest('#arenaHubHome [data-category-back]');
    if(b) closeCategory(e);
  },true);
  window.addEventListener('popstate',function(e){closeCategory(e);},true);
  document.addEventListener('backbutton',function(e){closeCategory(e);},true);
  window.addEventListener('backbutton',function(e){closeCategory(e);},true);
  document.addEventListener('keydown',function(e){
    if((e.key==='Escape'||e.key==='Backspace')&&closeCategory(e)) return;
  },true);
  /* Capacitor Android hardware-back event, when the App plugin is present. */
  try{
    const app=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.App;
    if(app&&typeof app.addListener==='function'){
      app.addListener('backButton',function(){closeCategory();});
    }
  }catch(_){}
})();








/* 2026-11-09: SCREENSHOT FIX — keep the top rows IN GRID FLOW.
   The previous absolute-position override removed them from the grid and
   caused the shortcut strip to drift/overlap the category cards. */
(function(){
  if(document.getElementById('arenaScreenshotGridFlowFix20261109')) return;
  const style=document.createElement('style');
  style.id='arenaScreenshotGridFlowFix20261109';
  style.textContent=`
    html.arena-home-fixed body #ana{
      display:block!important;
      position:fixed!important;
      top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;
      right:0!important;bottom:calc(70px + env(safe-area-inset-bottom))!important;left:0!important;
      width:100%!important;max-width:720px!important;height:auto!important;
      min-height:0!important;max-height:none!important;
      margin:0 auto!important;padding:5px 7px!important;
      overflow:hidden!important;box-sizing:border-box!important;
    }
    html.arena-home-fixed body #arenaHubHome{
      position:relative!important;
      display:grid!important;
      grid-template-columns:minmax(0,1fr)!important;
      grid-template-rows:80px 68px minmax(0,1fr) 72px 26px 88px!important;
      grid-auto-rows:initial!important;grid-auto-flow:row!important;
      align-content:stretch!important;align-items:stretch!important;
      justify-content:stretch!important;
      width:100%!important;height:100%!important;
      min-width:0!important;min-height:0!important;max-height:100%!important;
      margin:0!important;padding:0!important;gap:6px!important;
      overflow:hidden!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    /* Cancel every prior fixed/absolute positioning rule: both rows now
       occupy permanent grid tracks and cannot overlap or drift. */
    html.arena-home-fixed body #arenaHubHome>.ar-profile{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:1!important;
      display:grid!important;width:calc(100% - 12px)!important;
      max-width:calc(100% - 12px)!important;min-width:0!important;justify-self:center!important;
      height:80px!important;min-height:80px!important;max-height:80px!important;
      margin:0!important;align-self:stretch!important;justify-self:center!important;
      box-sizing:border-box!important;transform:none!important;translate:none!important;
      rotate:none!important;scale:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:2!important;
      display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;
      width:100%!important;max-width:100%!important;min-width:0!important;
      height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:0!important;gap:5px!important;
      align-self:stretch!important;justify-self:stretch!important;
      box-sizing:border-box!important;overflow:hidden!important;
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
      position:relative!important;display:flex!important;
      width:100%!important;min-width:0!important;max-width:100%!important;
      height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:4px 1px!important;box-sizing:border-box!important;
      font-size:10px!important;line-height:1.1!important;gap:3px!important;
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      animation:none!important;transition:none!important;flex:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short>i{
      display:grid!important;place-items:center!important;position:static!important;
      width:auto!important;min-width:0!important;max-width:100%!important;
      height:auto!important;min-height:0!important;max-height:none!important;
      margin:0!important;padding:0!important;flex:none!important;
      font-size:22px!important;line-height:28px!important;
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-categories{
      grid-column:1!important;grid-row:3!important;
      width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
      margin:0!important;padding:0!important;box-sizing:border-box!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open){
      grid-template-rows:80px 68px minmax(0,1fr)!important;
      gap:6px!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-profile{grid-row:1!important}
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-shortcuts{grid-row:2!important}
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-categories.is-open{
      grid-column:1!important;grid-row:3!important;
      width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-daily,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-section-title,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-featured{display:none!important}
    html.arena-home-fixed body #arenaHubHome .ar-profile,
    html.arena-home-fixed body #arenaHubHome .ar-profile *,
    html.arena-home-fixed body #arenaHubHome .ar-shortcuts,
    html.arena-home-fixed body #arenaHubHome .ar-shortcuts *,
    html.arena-home-fixed body #arenaHubHome .ar-cat,
    html.arena-home-fixed body #arenaHubHome .ar-daily,
    html.arena-home-fixed body #arenaHubHome .ar-feature{
      animation:none!important;transition:none!important;will-change:auto!important;
    }
    html.arena-home-fixed body #arenaHubHome .ar-short:active,
    html.arena-home-fixed body #arenaHubHome .ar-short:focus,
    html.arena-home-fixed body #arenaHubHome .ar-cat:active,
    html.arena-home-fixed body #arenaHubHome .ar-cat:focus{
      transform:none!important;translate:none!important;scale:none!important;
      filter:none!important;animation:none!important;transition:none!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-09: remove press-scale/transition motion from every home tile. */
(function(){
  if(document.getElementById('arenaZeroPressMotion20261109')) return;
  const style=document.createElement('style');
  style.id='arenaZeroPressMotion20261109';
  style.textContent=`
    #arenaHubHome,
    #arenaHubHome .ar-profile,
    #arenaHubHome .ar-shortcuts,
    #arenaHubHome .ar-short,
    #arenaHubHome .ar-short i,
    #arenaHubHome .ar-cat,
    #arenaHubHome .ar-cat *,
    #arenaHubHome .ar-daily,
    #arenaHubHome .ar-featured,
    #arenaHubHome .ar-feature,
    #arenaHubHome .ar-feature *,
    #arenaHubHome .ar-categories,
    #arenaHubHome .ar-inline-category-head,
    #arenaHubHome .ar-inline-game-list,
    #arenaHubHome .ar-game-card{
      animation:none!important;transition:none!important;will-change:auto!important;
    }
    #arenaHubHome .ar-cat:active,
    #arenaHubHome .ar-feature:active,
    #arenaHubHome .ar-short:active,
    #arenaHubHome .ar-game-card:active,
    #arenaHubHome .ar-cat:focus,
    #arenaHubHome .ar-feature:focus,
    #arenaHubHome .ar-short:focus,
    #arenaHubHome .ar-game-card:focus{
      transform:none!important;translate:none!important;rotate:none!important;
      scale:none!important;filter:none!important;animation:none!important;transition:none!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-09: hard stop all visual transitions inside the home surface.
   Video review shows a transient double-render while category content swaps. */
(function(){
  if(document.getElementById('arenaHardStopHomeMotion20261109')) return;
  const style=document.createElement('style');
  style.id='arenaHardStopHomeMotion20261109';
  style.textContent=`
    #arenaHubHome,
    #arenaHubHome *,
    #arenaHubHome *::before,
    #arenaHubHome *::after{
      animation:none!important;
      transition-property:none!important;
      transition-duration:0s!important;
      transition-delay:0s!important;
      scroll-behavior:auto!important;
      -webkit-tap-highlight-color:transparent!important;
    }
    #arenaHubHome .ar-cat:active,
    #arenaHubHome .ar-feature:active,
    #arenaHubHome .ar-short:active,
    #arenaHubHome .ar-game-card:active{
      transform:none!important;
      -webkit-transform:none!important;
      filter:none!important;
      opacity:1!important;
    }
    #arenaHubHome .ar-categories,
    #arenaHubHome .ar-categories.is-open,
    #arenaHubHome .ar-inline-game-list{
      animation:none!important;
      transition:none!important;
    }
    ::view-transition-group(*),
    ::view-transition-old(*),
    ::view-transition-new(*){
      animation:none!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-09: LOCK HEADER-TO-PROFILE GAP.
   Measure the rendered ARENA header once, then use that exact pixel height
   for both the fixed header and the fixed #ana viewport origin. */
(function(){
  if(document.getElementById('arenaHeaderProfileGapLock20261109')) return;
  const root=document.documentElement;
  const header=document.querySelector('body>h1');
  if(!header) return;
  function lockArenaHeaderHeight(){
    let headerHeight=Math.round(header.getBoundingClientRect().height);
    if(!Number.isFinite(headerHeight)||headerHeight<1){
      const base=parseFloat(getComputedStyle(root).getPropertyValue('--bas-yuk'))||58;
      headerHeight=Math.round(base);
    }
    /* Freeze the first real header measurement. Never let ResizeObserver,
       category rendering, or viewport micro-resizes move the home origin. */
    /* Do not freeze this early measurement inline: the shared CSS variable below includes safe-area inset and is used by both header and content. */
  }
  lockArenaHeaderHeight();
  /* Intentionally no ResizeObserver/window-resize remeasurement here. */
  const style=document.createElement('style');
  style.id='arenaHeaderProfileGapLock20261109';
  style.textContent=`
    html.arena-home-fixed body>h1{
      position:fixed!important;
      top:0!important;left:0!important;right:0!important;
      height:var(--arena-header-fixed-height,58px)!important;
      min-height:var(--arena-header-fixed-height,58px)!important;
      max-height:var(--arena-header-fixed-height,58px)!important;
      margin:0!important;padding:0!important;
      box-sizing:border-box!important;flex:none!important;
      z-index:10030!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana{
      position:fixed!important;
      top:var(--arena-header-fixed-height,58px)!important;
      bottom:calc(70px + env(safe-area-inset-bottom))!important;
      left:0!important;right:0!important;
      width:100%!important;max-width:720px!important;
      height:auto!important;min-height:0!important;max-height:none!important;
      margin:0 auto!important;
      padding:8px 7px 5px!important;
      box-sizing:border-box!important;
      overflow:hidden!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome{
      margin:0!important;padding:0!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-09: KEEP PROFILE + SHORTCUT ROWS IDENTICAL WHEN A CATEGORY OPENS.
   Category selection may only replace the category area; it must not resize,
   reposition, or animate either of the two rows above it. */
(function(){
  if(document.getElementById('arenaTopRowsStayFixed20261109')) return;
  const style=document.createElement('style');
  style.id='arenaTopRowsStayFixed20261109';
  style.textContent=`
    html.arena-home-fixed body #arenaHubHome{
      display:grid!important;
      grid-template-columns:minmax(0,1fr)!important;
      grid-template-rows:80px 68px minmax(0,1fr) 72px 26px 88px!important;
      grid-auto-rows:initial!important;
      align-content:stretch!important;
      align-items:stretch!important;
      gap:6px!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-profile,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-profile{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:1!important;
      width:calc(100% - 12px)!important;max-width:calc(100% - 12px)!important;
      height:80px!important;min-height:80px!important;max-height:80px!important;
      margin:0 auto!important;align-self:stretch!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
      box-sizing:border-box!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-shortcuts{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:2!important;
      display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;
      width:100%!important;max-width:100%!important;min-width:0!important;
      height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:0!important;gap:5px!important;
      align-self:stretch!important;justify-self:stretch!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
      box-sizing:border-box!important;overflow:hidden!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
      display:flex!important;width:100%!important;min-width:0!important;max-width:100%!important;
      height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:4px 1px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open){
      grid-template-rows:80px 68px minmax(0,1fr)!important;
      gap:6px!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-categories.is-open{
      grid-column:1!important;grid-row:3!important;
      width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
      margin:0!important;padding:0!important;align-self:stretch!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-daily,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-section-title,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-featured{
      display:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-profile,
    html.arena-home-fixed body #arenaHubHome>.ar-profile *,
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts,
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts *,
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short:active,
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short:focus{
      animation:none!important;transition:none!important;will-change:auto!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-09: HARD PIN PROFILE ROW TO THE ARENA HEADER GRID.
   The profile is anchored to the stable home origin; category rendering can
   only replace the content row below the shortcut strip. */
(function(){
  if(document.getElementById('arenaProfileAbsoluteAnchor20261109')) return;
  const style=document.createElement('style');
  style.id='arenaProfileAbsoluteAnchor20261109';
  style.textContent=`
    html.arena-home-fixed body #ana{
      top:var(--arena-header-fixed-height,58px)!important;
      padding:8px 7px 5px!important;box-sizing:border-box!important;
    }
    html.arena-home-fixed body #arenaHubHome{
      position:relative!important;top:0!important;left:0!important;margin:0!important;
      transform:none!important;translate:none!important;scale:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-profile,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-profile{
      position:absolute!important;top:0!important;left:6px!important;right:6px!important;
      inset-block-start:0!important;inset-inline:6px!important;
      grid-column:1!important;grid-row:1!important;
      width:auto!important;max-width:none!important;
      height:80px!important;min-height:80px!important;max-height:80px!important;
      margin:0!important;transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-shortcuts{
      grid-column:1!important;grid-row:2!important;
      transform:none!important;translate:none!important;scale:none!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: FINAL PROFILE Y-ANCHOR FIX.
   The test recorder showed the profile alternating between y=66 and y=68
   while the header stayed at 58px. Keep the home viewport origin and its
   top inset invariant in both category and home states. */
(function(){
  if(document.getElementById('arenaProfileYAnchor20261110')) return;
  const style=document.createElement('style');
  style.id='arenaProfileYAnchor20261110';
  style.textContent=`
    html.arena-home-fixed body #ana{
      top:var(--arena-header-fixed-height,58px)!important;
      padding-top:8px!important;
      box-sizing:border-box!important;
    }
    html.arena-home-fixed body #arenaHubHome{
      position:relative!important;
      top:0!important;
      margin-top:0!important;
      padding-top:0!important;
      transform:none!important;
      translate:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-profile,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-profile{
      position:absolute!important;
      top:0!important;
      inset-block-start:0!important;
      margin-top:0!important;
      transform:none!important;
      translate:none!important;
      animation:none!important;
      transition:none!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: STABLE HEADER/PROFILE ANCHOR + IMMUTABLE TOP ROWS. */
(function(){
  if(document.getElementById('arenaStableTopGeometry20261110')) return;
  const style=document.createElement('style');
  style.id='arenaStableTopGeometry20261110';
  style.textContent=`
    /* The header uses one deterministic height; never follow transient RO measurements. */
    html.arena-home-fixed{
      --arena-header-fixed-height:calc(var(--bas-yuk,58px) + env(safe-area-inset-top))!important;
    }
    html.arena-home-fixed body>h1{
      position:fixed!important;top:0!important;left:0!important;right:0!important;
      width:100%!important;
      height:var(--arena-header-fixed-height)!important;
      min-height:var(--arena-header-fixed-height)!important;
      max-height:var(--arena-header-fixed-height)!important;
      margin:0!important;padding:0!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana{
      position:fixed!important;
      top:var(--arena-header-fixed-height)!important;
      bottom:calc(70px + env(safe-area-inset-bottom))!important;
      left:0!important;right:0!important;width:100%!important;max-width:720px!important;
      height:auto!important;min-height:0!important;max-height:none!important;
      margin:0 auto!important;padding:8px 7px 5px!important;
      box-sizing:border-box!important;overflow:hidden!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome{
      position:relative!important;top:0!important;left:0!important;
      display:grid!important;grid-template-columns:minmax(0,1fr)!important;
      grid-template-rows:80px 68px minmax(0,1fr) 72px 26px 88px!important;
      grid-auto-rows:initial!important;grid-auto-flow:row!important;
      align-content:stretch!important;align-items:stretch!important;
      width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
      margin:0!important;padding:0!important;gap:6px!important;overflow:hidden!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    /* Profile is anchored to header-bottom + exactly 8px. */
    html.arena-home-fixed body #arenaHubHome>.ar-profile{
      position:absolute!important;top:0!important;left:6px!important;right:6px!important;
      inset:0 6px auto!important;grid-column:1!important;grid-row:1!important;
      width:auto!important;height:80px!important;min-height:80px!important;max-height:80px!important;
      margin:0!important;padding:5px 8px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      animation:none!important;transition:none!important;will-change:auto!important;
    }
    /* Shortcut strip always occupies the same second track in both views. */
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{
      position:relative!important;inset:auto!important;grid-column:1!important;grid-row:2!important;
      display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;
      width:100%!important;height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:0!important;gap:5px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      animation:none!important;transition:none!important;will-change:auto!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
      display:flex!important;align-items:center!important;justify-content:center!important;
      width:100%!important;height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:4px 1px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      animation:none!important;transition:none!important;will-change:auto!important;
      touch-action:manipulation!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short *,
    html.arena-home-fixed body #arenaHubHome>.ar-profile *{
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      animation:none!important;transition:none!important;will-change:auto!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-categories{
      grid-column:1!important;grid-row:3!important;display:grid!important;
      grid-template-columns:repeat(2,minmax(0,1fr))!important;
      grid-template-rows:repeat(4,minmax(0,1fr))!important;
      width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
      margin:0!important;padding:0!important;gap:7px!important;overflow:hidden!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open){
      grid-template-rows:80px 68px minmax(0,1fr)!important;
      gap:6px!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-profile{
      position:absolute!important;top:0!important;left:6px!important;right:6px!important;
      grid-column:1!important;grid-row:1!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-shortcuts{
      grid-column:1!important;grid-row:2!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-categories.is-open{
      grid-column:1!important;grid-row:3!important;width:100%!important;height:100%!important;
      min-height:0!important;max-height:100%!important;margin:0!important;padding:0!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-daily,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-section-title,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-featured{display:none!important}
    html.arena-home-fixed body #arenaHubHome .ar-cat,
    html.arena-home-fixed body #arenaHubHome .ar-cat:active,
    html.arena-home-fixed body #arenaHubHome .ar-short:active,
    html.arena-home-fixed body #arenaHubHome .ar-short:focus,
    html.arena-home-fixed body #arenaHubHome .ar-short:focus-visible{
      transform:none!important;translate:none!important;rotate:none!important;scale:none!important;
      filter:none!important;animation:none!important;transition:none!important;outline:none!important;
    }
    html.arena-home-fixed body #arenaHubHome,
    html.arena-home-fixed body #arenaHubHome *,
    html.arena-home-fixed body #arenaHubHome *::before,
    html.arena-home-fixed body #arenaHubHome *::after{
      animation:none!important;transition-property:none!important;
      transition-duration:0s!important;transition-delay:0s!important;
      scroll-behavior:auto!important;will-change:auto!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: HARD HOME GEOMETRY LOCK.
   Header height is measured once above; all home rows stay in fixed tracks.
   Category changes replace only the category track, never the profile/header. */
(function(){
  if(document.getElementById('arenaHardLayoutLock20261110')) return;
  const style=document.createElement('style');
  style.id='arenaHardLayoutLock20261110';
  style.textContent=`
    html.arena-home-fixed body>h1{
      position:fixed!important;inset:0 0 auto 0!important;
      height:var(--arena-header-fixed-height,58px)!important;
      min-height:var(--arena-header-fixed-height,58px)!important;
      max-height:var(--arena-header-fixed-height,58px)!important;
      margin:0!important;padding:0!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana{
      position:fixed!important;
      top:var(--arena-header-fixed-height,58px)!important;
      bottom:calc(70px + env(safe-area-inset-bottom))!important;
      left:0!important;right:0!important;width:100%!important;max-width:720px!important;
      height:auto!important;min-height:0!important;max-height:none!important;
      margin:0 auto!important;padding:8px 7px 5px!important;box-sizing:border-box!important;
      overflow:hidden!important;transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome{
      position:relative!important;inset:auto!important;
      display:grid!important;grid-template-columns:minmax(0,1fr)!important;
      grid-template-rows:80px 68px minmax(0,1fr) 72px 26px 88px!important;
      grid-auto-flow:row!important;grid-auto-rows:initial!important;
      width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
      margin:0!important;padding:0!important;gap:6px!important;overflow:hidden!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-profile{
      position:absolute!important;top:0!important;left:6px!important;right:6px!important;
      width:auto!important;height:80px!important;min-height:80px!important;max-height:80px!important;
      margin:0!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{
      position:relative!important;grid-column:1!important;grid-row:2!important;
      display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;
      width:100%!important;height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:0!important;gap:5px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
      width:100%!important;height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:4px 1px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-categories{
      grid-column:1!important;grid-row:3!important;min-height:0!important;height:100%!important;
      margin:0!important;overflow:hidden!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open){
      grid-template-rows:80px 68px minmax(0,1fr)!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-categories.is-open{
      grid-column:1!important;grid-row:3!important;width:100%!important;height:100%!important;
      min-height:0!important;max-height:100%!important;margin:0!important;padding:0!important;
    }
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-daily,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-section-title,
    html.arena-home-fixed body #arenaHubHome:has(>.ar-categories.is-open)>.ar-featured{display:none!important}
    html.arena-home-fixed body #arenaHubHome>.ar-profile,
    html.arena-home-fixed body #arenaHubHome>.ar-profile *,
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts,
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts *,
    html.arena-home-fixed body #arenaHubHome>.ar-categories,
    html.arena-home-fixed body #arenaHubHome>.ar-categories *{
      animation:none!important;transition:none!important;will-change:auto!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: ABSOLUTE SHORTCUT ROW ANCHOR. */
(function(){
  if(document.getElementById('arenaShortcutAbsoluteAnchor20261110')) return;
  const style=document.createElement('style');
  style.id='arenaShortcutAbsoluteAnchor20261110';
  style.textContent=`
    html.arena-home-fixed body #arenaHubHome{
      position:relative!important;
    }
    /* Profile stays at the fixed home origin; shortcuts sit 6px below its 80px track. */
    html.arena-home-fixed body #arenaHubHome>.ar-profile{
      position:absolute!important;top:0!important;left:6px!important;right:6px!important;
      height:80px!important;min-height:80px!important;max-height:80px!important;
      margin:0!important;transform:none!important;translate:none!important;scale:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{
      position:absolute!important;top:86px!important;left:7px!important;right:7px!important;
      width:auto!important;height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:0!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
      position:relative!important;top:0!important;align-self:stretch!important;
      width:100%!important;height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: FINAL PIXEL-LOCK — fixed header baseline and shortcut geometry. */
(function(){
  if(document.getElementById('arenaFinalPixelLock20261110'))return;
  const style=document.createElement('style');
  style.id='arenaFinalPixelLock20261110';
  style.textContent=`
    html.arena-home-fixed{--arena-header-fixed-height:calc(58px + env(safe-area-inset-top))!important}
    html.arena-home-fixed body>h1{
      position:fixed!important;top:0!important;left:0!important;right:0!important;
      height:var(--arena-header-fixed-height)!important;
      min-height:var(--arena-header-fixed-height)!important;max-height:var(--arena-header-fixed-height)!important;
      margin:0!important;padding:0!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana{
      position:fixed!important;top:var(--arena-header-fixed-height)!important;
      bottom:calc(70px + env(safe-area-inset-bottom))!important;
      left:0!important;right:0!important;width:100%!important;max-width:720px!important;
      margin:0 auto!important;padding:8px 7px 5px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome{
      position:relative!important;top:0!important;margin:0!important;padding:0!important;
      width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-profile{
      position:absolute!important;top:0!important;left:6px!important;right:6px!important;
      height:80px!important;min-height:80px!important;max-height:80px!important;
      margin:0!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts{
      position:absolute!important;top:86px!important;left:7px!important;right:7px!important;
      display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;
      width:auto!important;height:68px!important;min-height:68px!important;max-height:68px!important;
      margin:0!important;padding:0!important;gap:5px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts>.ar-short{
      position:relative!important;top:0!important;left:auto!important;right:auto!important;
      width:100%!important;height:68px!important;min-height:68px!important;max-height:68px!important;
      min-width:0!important;margin:0!important;padding:4px 1px!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #arenaHubHome>.ar-profile *,
    html.arena-home-fixed body #arenaHubHome>.ar-shortcuts *{
      animation:none!important;transition:none!important;transform:none!important;
      translate:none!important;scale:none!important;will-change:auto!important;
    }
  `;
  document.head.appendChild(style);
})();



/* 2026-11-10: FINAL FLOW LAYOUT FIX — no absolute overlap between profile, shortcuts and categories. */
(function(){
  if(document.getElementById('arenaFinalFlowLayout20261110'))return;
  const style=document.createElement('style');
  style.id='arenaFinalFlowLayout20261110';
  style.textContent=`
    /* Keep the header fixed, but put every home section back into real layout flow. */
    html.arena-home-fixed body #ana{
      top:var(--arena-header-fixed-height,calc(58px + env(safe-area-inset-top)))!important;
      padding:8px 7px 5px!important;
      box-sizing:border-box!important;
      overflow:hidden!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome{
      display:grid!important;
      grid-template-columns:minmax(0,1fr)!important;
      grid-template-rows:auto auto minmax(0,1fr) auto auto auto!important;
      grid-auto-flow:row!important;
      align-content:stretch!important;
      align-items:stretch!important;
      gap:8px!important;
      position:relative!important;
      inset:auto!important;
      width:100%!important;height:100%!important;
      min-height:0!important;max-height:100%!important;
      margin:0!important;padding:0!important;
      overflow:hidden!important;
      transform:none!important;translate:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome > .ar-profile{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:1!important;
      display:grid!important;
      width:100%!important;height:100px!important;
      min-height:100px!important;max-height:100px!important;
      margin:0!important;
      box-sizing:border-box!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome > .ar-shortcuts{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:2!important;
      display:grid!important;
      grid-template-columns:repeat(5,minmax(0,1fr))!important;
      width:100%!important;height:100px!important;
      min-height:100px!important;max-height:100px!important;
      margin:0!important;padding:0!important;gap:7px!important;
      box-sizing:border-box!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome > .ar-shortcuts > .ar-short{
      position:relative!important;inset:auto!important;
      display:flex!important;align-items:center!important;justify-content:center!important;
      width:100%!important;height:100px!important;
      min-width:0!important;min-height:100px!important;max-height:100px!important;
      margin:0!important;padding:8px 2px!important;
      box-sizing:border-box!important;
      transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome > .ar-categories{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:3!important;
      display:grid!important;
      width:100%!important;height:100%!important;
      min-height:0!important;max-height:100%!important;
      margin:0!important;padding:0!important;
      overflow:hidden!important;
      transform:none!important;translate:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome:has(> .ar-categories.is-open){
      grid-template-rows:auto auto minmax(0,1fr)!important;
      gap:8px!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome:has(> .ar-categories.is-open) > .ar-categories.is-open{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:3!important;
      width:100%!important;height:100%!important;
      min-height:0!important;max-height:100%!important;
      margin:0!important;padding:0!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome:has(> .ar-categories.is-open) > .ar-daily,
    html.arena-home-fixed body #ana #arenaHubHome:has(> .ar-categories.is-open) > .ar-section-title,
    html.arena-home-fixed body #ana #arenaHubHome:has(> .ar-categories.is-open) > .ar-featured{
      display:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome > .ar-profile,
    html.arena-home-fixed body #ana #arenaHubHome > .ar-shortcuts,
    html.arena-home-fixed body #ana #arenaHubHome > .ar-shortcuts > .ar-short,
    html.arena-home-fixed body #ana #arenaHubHome > .ar-profile *,
    html.arena-home-fixed body #ana #arenaHubHome > .ar-shortcuts *{
      animation:none!important;transition:none!important;will-change:auto!important;
    }
  `;
  document.head.appendChild(style);
})();



/* 2026-11-10: HEADER-TO-PROFILE GAP LOCK — exactly 8px. */
(function(){
  if(document.getElementById('arenaHeaderProfileGapLock20261110'))return;
  const style=document.createElement('style');
  style.id='arenaHeaderProfileGapLock20261110';
  style.textContent=`
    html.arena-home-fixed{
      --arena-header-fixed-height:calc(58px + env(safe-area-inset-top))!important;
      --arena-header-profile-gap:8px!important;
    }
    html.arena-home-fixed body>h1{
      position:fixed!important;top:0!important;left:0!important;right:0!important;
      height:var(--arena-header-fixed-height)!important;
      min-height:var(--arena-header-fixed-height)!important;
      max-height:var(--arena-header-fixed-height)!important;
      margin:0!important;padding:0!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana{
      position:fixed!important;
      top:var(--arena-header-fixed-height)!important;
      padding-top:var(--arena-header-profile-gap)!important;
      box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome > .ar-profile{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:1!important;
      margin-top:0!important;margin-bottom:0!important;
      transform:none!important;translate:none!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: FINAL HEADER/PROFILE SPACING LOCK — 10px.
   Preserve the already-stable profile-to-shortcuts grid gap (8px). */
(function(){
  if(document.getElementById('arenaHeaderProfileGapFinal20261110'))return;
  const style=document.createElement('style');
  style.id='arenaHeaderProfileGapFinal20261110';
  style.textContent=`
    html.arena-home-fixed{
      --arena-header-fixed-height:calc(58px + env(safe-area-inset-top))!important;
      --arena-header-profile-gap:10px!important;
    }
    html.arena-home-fixed body>h1{
      position:fixed!important;top:0!important;left:0!important;right:0!important;
      height:var(--arena-header-fixed-height)!important;
      min-height:var(--arena-header-fixed-height)!important;
      max-height:var(--arena-header-fixed-height)!important;
      margin:0!important;padding:0!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana{
      position:fixed!important;
      top:var(--arena-header-fixed-height)!important;
      padding-top:var(--arena-header-profile-gap)!important;
      box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome{
      gap:8px!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-profile{
      position:relative!important;inset:auto!important;
      grid-column:1!important;grid-row:1!important;
      margin:0!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts{
      grid-column:1!important;grid-row:2!important;
      margin-top:0!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: MATCH SHORTCUTS TO DAILY TASK HEIGHT. */
(function(){
  if(document.getElementById('arenaShortcutDailyEqualHeight20261110'))return;
  const style=document.createElement('style');
  style.id='arenaShortcutDailyEqualHeight20261110';
  style.textContent=`
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts,
    html.arena-home-fixed body #ana #arenaHubHome>.ar-daily{
      height:62px!important;
      min-height:62px!important;
      max-height:62px!important;
      margin-top:0!important;
      margin-bottom:0!important;
      box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short{
      height:100%!important;
      min-height:0!important;
      max-height:100%!important;
      box-sizing:border-box!important;
    }
    @media(max-height:720px){
      html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts,
      html.arena-home-fixed body #ana #arenaHubHome>.ar-daily{
        height:62px!important;min-height:62px!important;max-height:62px!important;
      }
    }
    @media(max-width:390px){
      html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts,
      html.arena-home-fixed body #ana #arenaHubHome>.ar-daily{
        height:48px!important;min-height:48px!important;max-height:48px!important;
      }
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: HEADER HOME HIT AREA + SHORTCUT TYPOGRAPHY LOCK */
(function(){
  if(document.getElementById('arenaHeaderHomeAndShortcutTextLock20261110'))return;
  var style=document.createElement('style');
  style.id='arenaHeaderHomeAndShortcutTextLock20261110';
  style.textContent=`
    body>h1 .ar-header-hotspot.home{
      left:24%!important;right:24%!important;width:52%!important;
      top:8%!important;height:84%!important;z-index:53!important;
      display:block!important;cursor:pointer!important;
      -webkit-tap-highlight-color:transparent!important;
    }
    #arenaHubHome .ar-shortcuts>.ar-short{
      box-sizing:border-box!important;
      font-family:system-ui,-apple-system,"Segoe UI",sans-serif!important;
      font-size:9px!important;font-weight:850!important;
      line-height:1.05!important;letter-spacing:0!important;
      font-kerning:none!important;font-synthesis:none!important;
      font-variant-ligatures:none!important;
      -webkit-text-size-adjust:100%!important;text-size-adjust:100%!important;
      white-space:normal!important;overflow-wrap:normal!important;
      word-break:normal!important;
      transform:none!important;scale:none!important;
      transition:none!important;animation:none!important;
      will-change:auto!important;
    }
    #arenaHubHome .ar-shortcuts>.ar-short>i{
      flex:0 0 auto!important;
      font-size:22px!important;line-height:1!important;
      font-weight:400!important;transform:none!important;
      transition:none!important;animation:none!important;
    }
    #arenaHubHome .ar-shortcuts>.ar-short:active,
    #arenaHubHome .ar-shortcuts>.ar-short:focus,
    #arenaHubHome .ar-shortcuts>.ar-short:focus-visible{
      transform:none!important;scale:none!important;
      filter:none!important;outline-offset:2px!important;
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: CATEGORY READABILITY + VERTICAL SPACE REBALANCE */
(function(){
  if(document.getElementById('arenaCategoryReadabilityBalance20261110'))return;
  var style=document.createElement('style');
  style.id='arenaCategoryReadabilityBalance20261110';
  style.textContent=`
    /* Remove excess separation below the daily mission and before featured games. */
    #arenaHubHome .ar-daily{
      margin-bottom:0!important;
    }
    #arenaHubHome .ar-section-title:has(+.ar-featured){
      margin-top:3px!important;
      margin-bottom:4px!important;
    }
    #arenaHubHome{
      row-gap:7px!important;
    }
    /* Give category cards more room so every line stays inside its frame. */
    #arenaHubHome .ar-categories{
      row-gap:10px!important;
      column-gap:9px!important;
    }
    #arenaHubHome .ar-categories:not(.is-open)>.ar-cat{
      height:clamp(92px,14.5vw,116px)!important;
      min-height:clamp(92px,14.5vw,116px)!important;
      padding:8px 10px!important;
      box-sizing:border-box!important;
      align-items:center!important;
    }
    #arenaHubHome .ar-cat-copy{
      min-width:0!important;
      overflow:visible!important;
    }
    #arenaHubHome .ar-cat-copy strong{
      color:#fff!important;
      font-size:clamp(14px,3.9vw,19px)!important;
      font-weight:950!important;
      line-height:1.16!important;
      letter-spacing:.1px!important;
      text-shadow:0 1px 2px #000b,0 0 5px #0005!important;
      overflow-wrap:normal!important;
      word-break:normal!important;
    }
    #arenaHubHome .ar-cat-copy small{
      color:#fff!important;
      font-size:clamp(11px,3vw,14px)!important;
      font-weight:800!important;
      line-height:1.2!important;
      margin-top:5px!important;
      text-shadow:0 1px 2px #000c!important;
      overflow-wrap:anywhere!important;
    }
    #arenaHubHome .ar-cat-arrow{
      color:#fff!important;
      border-color:#ffffffb5!important;
      text-shadow:0 1px 2px #000!important;
    }
    @media(max-width:390px){
      #arenaHubHome .ar-categories:not(.is-open)>.ar-cat{
        height:clamp(90px,24vw,108px)!important;
        min-height:clamp(90px,24vw,108px)!important;
        padding:7px 7px!important;
      }
      #arenaHubHome .ar-cat-copy strong{font-size:clamp(13px,3.8vw,16px)!important}
      #arenaHubHome .ar-cat-copy small{font-size:clamp(10px,2.9vw,12px)!important}
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-10: FINAL STABLE HOME ANCHORS + THREE-PRESS EXIT GUARD */
(function(){
  if(document.getElementById('arenaFinalStableAnchors20261110'))return;
  const style=document.createElement('style');
  style.id='arenaFinalStableAnchors20261110';
  style.textContent=`
    html.arena-home-fixed body>h1{
      height:calc(58px + env(safe-area-inset-top))!important;
      min-height:calc(58px + env(safe-area-inset-top))!important;
      max-height:calc(58px + env(safe-area-inset-top))!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana{
      top:calc(58px + env(safe-area-inset-top))!important;
      padding-top:10px!important;
      overflow-x:hidden!important;overflow-y:auto!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome{
      display:grid!important;grid-template-columns:minmax(0,1fr)!important;
      grid-template-rows:100px 62px auto!important;
      align-content:start!important;align-items:stretch!important;
      gap:8px!important;height:auto!important;min-height:0!important;
      overflow:visible!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-profile{
      grid-row:1!important;position:relative!important;inset:auto!important;
      width:100%!important;height:100px!important;min-height:100px!important;max-height:100px!important;
      margin:0!important;transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts{
      grid-row:2!important;position:relative!important;inset:auto!important;
      display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;
      width:100%!important;height:62px!important;min-height:62px!important;max-height:62px!important;
      margin:0!important;padding:0!important;gap:7px!important;
      transform:none!important;translate:none!important;animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short{
      width:100%!important;height:62px!important;min-height:62px!important;max-height:62px!important;
      margin:0!important;transform:none!important;translate:none!important;scale:none!important;
      animation:none!important;transition:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-profile *,
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts *{
      animation:none!important;transition:none!important;transform:none!important;translate:none!important;scale:none!important;
    }
    @media(max-width:390px){
      html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts,
      html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short{
        height:54px!important;min-height:54px!important;max-height:54px!important;
      }
    }
  `;
  document.head.appendChild(style);
})();

(function(){
  if(window.__arenaThreeBackExit20261110)return;
  window.__arenaThreeBackExit20261110=true;
  let presses=0,timer=0,guard=false;
  function message(text){
    let n=document.getElementById('arena-back-exit-note');
    if(!n){n=document.createElement('div');n.id='arena-back-exit-note';n.style.cssText='position:fixed;z-index:2147483646;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:12px 18px;border:1px solid #4c83c8;border-radius:14px;background:#071832;color:#fff;font:700 14px system-ui;box-shadow:0 5px 20px #0009;text-align:center;pointer-events:none';document.body.appendChild(n)}
    n.textContent=text;n.style.display='block';
    clearTimeout(n._hide);n._hide=setTimeout(()=>n.style.display='none',1700);
  }
  function reset(){presses=0;clearTimeout(timer)}
  function back(){
    if(guard)return;
    guard=true;
    presses++;
    if(presses===1){message('Çıkmak için geri tuşuna 2 kez daha basın.');}
    else if(presses===2){message('Çıkmak için 1 kez daha basın.');}
    else {reset();message('ARENA’dan çıkılıyor…');setTimeout(()=>{try{window.close()}catch(e){};if(history.length>1)history.go(-1)},180);}
    clearTimeout(timer);timer=setTimeout(reset,2200);
    history.pushState({arenaBackGuard:true,presses},'',location.href);
    setTimeout(()=>guard=false,80);
  }
  history.pushState({arenaBackGuard:true},'',location.href);
  window.addEventListener('popstate',function(){
    if(guard)return;
    back();
  });
  window.addEventListener('keydown',function(e){
    if(e.key==='Escape'||e.key==='Backspace'){
      const t=e.target;
      if(t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable))return;
      e.preventDefault();back();
    }
  },true);
})();


/* 2026-11-10: CATEGORY DETAIL LAYOUT FIX.
   The open category panel was still a two-column home grid, placing the heading
   in column one and the games list in column two. Make the detail view a full-width
   vertical flow while preserving the fixed profile/shortcut rows. */
(function(){
  if(document.getElementById('arenaCategoryDetailFullWidthFix20261110'))return;
  var css=document.createElement('style');
  css.id='arenaCategoryDetailFullWidthFix20261110';
  css.textContent=`
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
      display:flex!important;flex-direction:column!important;align-items:stretch!important;
      justify-content:flex-start!important;gap:10px!important;
      grid-template-columns:minmax(0,1fr)!important;
      grid-template-rows:auto minmax(0,1fr)!important;
      width:100%!important;min-width:0!important;height:auto!important;min-height:0!important;
      max-height:none!important;overflow:visible!important;
      margin:0!important;padding:0!important;box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
      display:flex!important;flex:0 0 auto!important;align-self:stretch!important;
      position:relative!important;inset:auto!important;
      width:100%!important;min-width:0!important;min-height:48px!important;
      margin:0!important;padding:0 8px!important;box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
      display:grid!important;position:relative!important;inset:auto!important;
      flex:1 1 auto!important;align-self:stretch!important;
      grid-template-columns:repeat(2,minmax(0,1fr))!important;
      grid-auto-rows:minmax(112px,auto)!important;align-content:start!important;align-items:stretch!important;
      width:100%!important;min-width:0!important;height:auto!important;min-height:0!important;
      max-height:none!important;overflow-x:hidden!important;overflow-y:auto!important;
      gap:10px!important;margin:0!important;padding:0 0 12px!important;box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{
      display:flex!important;position:relative!important;inset:auto!important;
      width:100%!important;min-width:0!important;min-height:112px!important;height:auto!important;
      grid-column:auto!important;grid-row:auto!important;align-self:stretch!important;
      box-sizing:border-box!important;
    }
    @media(max-width:390px){
      html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
        grid-template-columns:minmax(0,1fr)!important;
        grid-auto-rows:minmax(112px,auto)!important;
      }
    }
  `;
  document.head.appendChild(css);
})();


/* 2026-11-10: CATEGORY DETAIL FULL-WIDTH PATCH.
   Prevent the category header and game cards from being laid out as sibling
   columns by older fixed-home grid rules. Keep the detail view in one column
   and let the game cards use the available viewport width. */
(function(){
  if(document.getElementById('arenaCategoryDetailViewportPatch20261110'))return;
  const style=document.createElement('style');
  style.id='arenaCategoryDetailViewportPatch20261110';
  style.textContent=`
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
      display:flex!important;
      flex:0 0 auto!important;
      flex-direction:column!important;
      align-items:stretch!important;
      justify-content:flex-start!important;
      grid-column:1 / -1!important;
      grid-row:3!important;
      position:relative!important;
      inset:auto!important;
      width:100%!important;
      min-width:0!important;
      max-width:100%!important;
      height:auto!important;
      min-height:0!important;
      max-height:none!important;
      margin:0!important;
      padding:0!important;
      overflow:visible!important;
      box-sizing:border-box!important;
      transform:none!important;
      translate:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
      display:flex!important;
      position:relative!important;
      inset:auto!important;
      flex:0 0 auto!important;
      align-self:stretch!important;
      width:100%!important;
      min-width:0!important;
      max-width:100%!important;
      min-height:56px!important;
      height:auto!important;
      margin:0 0 10px!important;
      padding:8px 12px!important;
      box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
      display:grid!important;
      position:relative!important;
      inset:auto!important;
      flex:0 0 auto!important;
      align-self:stretch!important;
      grid-template-columns:repeat(2,minmax(0,1fr))!important;
      grid-auto-rows:minmax(112px,auto)!important;
      align-content:start!important;
      align-items:stretch!important;
      justify-content:stretch!important;
      width:100%!important;
      min-width:0!important;
      max-width:100%!important;
      height:auto!important;
      min-height:0!important;
      max-height:none!important;
      margin:0!important;
      padding:0 0 16px!important;
      gap:10px!important;
      overflow-x:hidden!important;
      overflow-y:visible!important;
      box-sizing:border-box!important;
      transform:none!important;
      translate:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{
      display:flex!important;
      position:relative!important;
      inset:auto!important;
      flex-direction:row!important;
      align-items:center!important;
      justify-content:flex-start!important;
      width:100%!important;
      min-width:0!important;
      max-width:100%!important;
      min-height:112px!important;
      height:auto!important;
      margin:0!important;
      padding:10px!important;
      grid-column:auto!important;
      box-sizing:border-box!important;
      overflow:hidden!important;
    }
    @media(max-width:420px){
      html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
        grid-template-columns:minmax(0,1fr)!important;
      }
    }
  `;
  document.head.appendChild(style);
})();

/* ARENA category game cards: same compact two-column footprint as category tiles. */
(function(){if(document.getElementById('arenaCategoryTwoColumnPatch'))return;var s=document.createElement('style');s.id='arenaCategoryTwoColumnPatch';s.textContent='html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-auto-rows:126px!important;gap:9px!important;width:100%!important;max-width:100%!important;overflow:visible!important;align-content:start!important;align-items:stretch!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:center!important;gap:6px!important;width:100%!important;min-width:0!important;max-width:100%!important;height:126px!important;min-height:126px!important;box-sizing:border-box!important;padding:10px!important;border:2px solid #42679c!important;border-radius:19px!important;background:linear-gradient(145deg,#18365f,#0a1731)!important;overflow:hidden!important;text-align:left!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card i{display:block!important;flex:none!important;width:auto!important;height:auto!important;font-size:clamp(28px,8vw,40px)!important;line-height:1!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card span{display:block!important;width:100%!important;min-width:0!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card strong{display:block!important;font-size:clamp(13px,3.8vw,17px)!important;line-height:1.12!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card small{display:block!important;margin-top:4px!important;font-size:clamp(10px,2.8vw,12px)!important;line-height:1.2!important}';document.head.appendChild(s);})();


/* 2026-11-15: ARENA HOME VISUAL REFINEMENT
   Final responsive pass: readable shortcuts, breathing room, legible category cards,
   and a tighter daily-mission/featured-games rhythm. Does not change game logic. */
(function(){
  if(document.getElementById('arenaHomeVisualRefinement20261115'))return;
  var style=document.createElement('style');
  style.id='arenaHomeVisualRefinement20261115';
  style.textContent=`
    html.arena-home-fixed body #ana #arenaHubHome{
      grid-template-rows:100px auto auto auto auto auto!important;
      row-gap:10px!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts{
      grid-row:2!important;
      display:grid!important;
      grid-template-columns:repeat(5,minmax(0,1fr))!important;
      height:auto!important;min-height:74px!important;max-height:none!important;
      gap:7px!important;margin:0!important;padding:0!important;
      align-items:stretch!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short{
      display:flex!important;flex-direction:column!important;
      align-items:center!important;justify-content:center!important;
      width:100%!important;height:auto!important;min-height:74px!important;max-height:none!important;
      padding:7px 4px!important;gap:5px!important;
      border:1px solid #3d70ad!important;border-radius:16px!important;
      background:linear-gradient(155deg,#193d6d 0%,#0a1b36 100%)!important;
      box-shadow:inset 0 1px 0 #ffffff25,0 5px 12px #0006!important;
      color:#fff!important;font-size:clamp(9px,2.7vw,11px)!important;
      font-weight:850!important;line-height:1.18!important;
      white-space:normal!important;overflow:visible!important;text-align:center!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short i{
      display:block!important;font-size:25px!important;line-height:1!important;
      margin:0!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories:not(.is-open){
      display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
      gap:9px!important;margin:0!important;padding:0!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories:not(.is-open)>.ar-cat{
      display:grid!important;grid-template-columns:clamp(48px,14vw,62px) minmax(0,1fr)!important;
      align-items:center!important;gap:7px!important;
      width:100%!important;height:auto!important;min-height:104px!important;
      padding:9px 8px!important;border-radius:18px!important;
      box-shadow:inset 0 1px 0 #ffffff40,0 5px 14px #0005,0 0 12px var(--glow)!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories:not(.is-open)>.ar-cat .ar-cat-icon{
      width:auto!important;height:auto!important;min-width:0!important;
      display:grid!important;place-items:center!important;
      font-size:clamp(30px,8vw,42px)!important;line-height:1!important;
      background-image:none!important;filter:drop-shadow(0 3px 3px #0008)!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories:not(.is-open)>.ar-cat .ar-cat-copy{
      min-width:0!important;overflow:visible!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories:not(.is-open)>.ar-cat .ar-cat-copy strong{
      display:block!important;color:#fff!important;
      font-size:clamp(12px,3.5vw,16px)!important;line-height:1.15!important;
      font-weight:950!important;white-space:normal!important;overflow-wrap:anywhere!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories:not(.is-open)>.ar-cat .ar-cat-copy small{
      display:block!important;margin-top:5px!important;color:#f1f6ff!important;
      font-size:clamp(10px,2.8vw,12px)!important;line-height:1.2!important;
      font-weight:750!important;white-space:normal!important;overflow-wrap:anywhere!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome .ar-daily{
      display:grid!important;grid-template-columns:48px minmax(0,1fr) auto!important;
      align-items:center!important;gap:9px!important;
      min-height:76px!important;height:auto!important;margin:0!important;
      padding:10px 12px!important;border-radius:18px!important;
      border:1px solid #6879d9!important;
      background:linear-gradient(110deg,#182f69,#302052)!important;
      box-shadow:inset 0 1px 0 #ffffff20,0 5px 14px #0005!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome .ar-daily-target{font-size:36px!important}
    html.arena-home-fixed body #ana #arenaHubHome .ar-daily-copy strong{
      color:#fff!important;font-size:15px!important;line-height:1.2!important
    }
    html.arena-home-fixed body #ana #arenaHubHome .ar-daily-copy small{
      color:#e4ecff!important;font-size:11px!important;line-height:1.25!important
    }
    html.arena-home-fixed body #ana #arenaHubHome .ar-daily-reward{
      padding:8px 10px!important;font-size:13px!important;border-radius:12px!important
    }
    html.arena-home-fixed body #ana #arenaHubHome .ar-section-title:has(+.ar-featured){
      margin:0 2px -3px!important;font-size:18px!important;line-height:1.2!important
    }
    html.arena-home-fixed body #ana #arenaHubHome .ar-featured{
      display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;
      gap:6px!important;margin:0!important;padding:0 0 8px!important
    }
    html.arena-home-fixed body #ana #arenaHubHome .ar-feature{
      min-width:0!important;font-size:clamp(9px,2.6vw,11px)!important;
      line-height:1.15!important;white-space:normal!important
    }
    html.arena-home-fixed body #ana #arenaHubHome .ar-feature i{
      height:clamp(48px,14vw,62px)!important;margin-bottom:5px!important;
      border-radius:14px!important
    }
    @media(max-width:390px){
      html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts,
      html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short{
        height:auto!important;min-height:68px!important;max-height:none!important
      }
      html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short{
        padding:6px 2px!important;font-size:9px!important
      }
      html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short i{font-size:23px!important}
      html.arena-home-fixed body #ana #arenaHubHome>.ar-categories:not(.is-open)>.ar-cat{
        min-height:96px!important;grid-template-columns:44px minmax(0,1fr)!important;
        padding:7px 6px!important;gap:5px!important
      }
      html.arena-home-fixed body #ana #arenaHubHome>.ar-categories:not(.is-open)>.ar-cat .ar-cat-icon{font-size:29px!important}
      html.arena-home-fixed body #ana #arenaHubHome .ar-daily{
        grid-template-columns:38px minmax(0,1fr) auto!important;min-height:68px!important;
        gap:6px!important;padding:8px!important
      }
      html.arena-home-fixed body #ana #arenaHubHome .ar-daily-target{font-size:30px!important}
      html.arena-home-fixed body #ana #arenaHubHome .ar-daily-copy strong{font-size:13px!important}
      html.arena-home-fixed body #ana #arenaHubHome .ar-daily-copy small{font-size:10px!important}
      html.arena-home-fixed body #ana #arenaHubHome .ar-daily-reward{font-size:11px!important;padding:6px!important}
      html.arena-home-fixed body #ana #arenaHubHome .ar-featured{gap:4px!important}
      html.arena-home-fixed body #ana #arenaHubHome .ar-feature i{height:48px!important}
    }
    @media(prefers-reduced-motion:no-preference){
      html.arena-home-fixed body #ana #arenaHubHome .ar-cat,
      html.arena-home-fixed body #ana #arenaHubHome .ar-short,
      html.arena-home-fixed body #ana #arenaHubHome .ar-feature{transition:transform .16s ease,filter .16s ease!important}
      html.arena-home-fixed body #ana #arenaHubHome .ar-cat:active,
      html.arena-home-fixed body #ana #arenaHubHome .ar-short:active,
      html.arena-home-fixed body #ana #arenaHubHome .ar-feature:active{transform:scale(.975)!important;filter:brightness(1.12)!important}
    }
  `;
  document.head.appendChild(style);
})();


/* 2026-11-15: FIXED HOME VIEWPORT + IMMUTABLE SHORTCUT STRIP */
(function(){
  if(document.getElementById('arenaFixedViewportAndShortcutStrip20261115'))return;
  var style=document.createElement('style');
  style.id='arenaFixedViewportAndShortcutStrip20261115';
  style.textContent=`
    html.arena-home-fixed,html.arena-home-fixed body{
      height:100%!important;min-height:100%!important;max-height:100%!important;
      overflow:hidden!important;overscroll-behavior:none!important;
    }
    html.arena-home-fixed body{
      position:fixed!important;inset:0!important;width:100%!important;
      touch-action:pan-x!important;
    }
    html.arena-home-fixed body #ana{
      overflow:hidden!important;overscroll-behavior:none!important;
      touch-action:pan-x!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts{
      position:relative!important;z-index:4!important;
      flex:0 0 74px!important;min-height:74px!important;
      height:74px!important;max-height:74px!important;
      grid-row:2!important;align-self:stretch!important;
      transform:none!important;translate:none!important;
      animation:none!important;transition:none!important;
      contain:layout paint!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short{
      flex:1 1 0!important;min-width:0!important;
      height:74px!important;min-height:74px!important;max-height:74px!important;
      transform:none!important;translate:none!important;
      animation:none!important;transition:none!important;
      box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts>.ar-short i{
      flex:0 0 auto!important;line-height:1!important;
      font-size:25px!important;transform:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
      display:flex!important;flex:1 1 auto!important;flex-direction:column!important;
      min-height:0!important;max-height:100%!important;
      overflow:hidden!important;overscroll-behavior:contain!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
      flex:1 1 auto!important;min-height:0!important;
      max-height:100%!important;overflow-x:hidden!important;overflow-y:auto!important;
      overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important;
      touch-action:pan-y!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
      flex:0 0 56px!important;min-height:56px!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts,
    html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts *{
      transition-property:color,background-color,border-color,box-shadow!important;
    }
    #arenaNeonNav{overscroll-behavior:none!important}
  `;
  document.head.appendChild(style);
})();

/* FIX: category header and game grid must use the full panel width. */
(function(){
 if(document.getElementById('arenaCategoryGridLayoutFix'))return;
 const s=document.createElement('style');s.id='arenaCategoryGridLayoutFix';
 s.textContent=`
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;width:100%!important;min-width:0!important;min-height:0!important;max-height:100%!important;overflow:hidden!important;gap:8px!important}
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{display:flex!important;flex:0 0 56px!important;width:100%!important;min-width:0!important;margin:0!important}
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{display:grid!important;flex:1 1 auto!important;width:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-auto-rows:minmax(112px,auto)!important;gap:9px!important;overflow-x:hidden!important;overflow-y:auto!important;align-content:start!important;box-sizing:border-box!important}
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{display:flex!important;width:100%!important;min-width:0!important;min-height:112px!important;height:auto!important;box-sizing:border-box!important}
 @media(max-width:340px){html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important}}
 `;
 document.head.appendChild(s);
})();


/* 2026-11-15: MOBILE CATEGORY GRID — enforce full-width two-column cards.
   Older max-width rules collapsed the list to one column and flex sizing
   could leave the category panel narrower than its parent. */
(function(){
  if(document.getElementById('arenaMobileCategoryGridFinal20261115'))return;
  var s=document.createElement('style');
  s.id='arenaMobileCategoryGridFinal20261115';
  s.textContent=`
    html.arena-home-fixed body #ana #arenaHubHome{
      display:flex!important;flex-direction:column!important;align-items:stretch!important;
      width:100%!important;min-width:0!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
      display:flex!important;flex:0 0 auto!important;flex-direction:column!important;
      align-self:stretch!important;grid-column:1 / -1!important;grid-row:auto!important;
      width:100%!important;min-width:0!important;max-width:100%!important;
      height:auto!important;min-height:0!important;max-height:none!important;
      overflow:visible!important;box-sizing:border-box!important;
      transform:none!important;translate:none!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
      display:flex!important;flex:0 0 auto!important;align-self:stretch!important;
      width:100%!important;min-width:0!important;max-width:100%!important;
      box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
      display:grid!important;flex:0 0 auto!important;align-self:stretch!important;
      grid-template-columns:repeat(2,minmax(0,1fr))!important;
      grid-auto-rows:minmax(108px,auto)!important;gap:9px!important;
      width:100%!important;min-width:0!important;max-width:100%!important;
      height:auto!important;min-height:0!important;max-height:none!important;
      overflow:visible!important;align-content:start!important;align-items:stretch!important;
      box-sizing:border-box!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{
      display:flex!important;flex-direction:row!important;align-items:center!important;
      justify-content:flex-start!important;gap:8px!important;
      width:100%!important;min-width:0!important;max-width:100%!important;
      min-height:108px!important;height:auto!important;margin:0!important;
      padding:8px!important;box-sizing:border-box!important;overflow:hidden!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card>i{
      display:grid!important;place-items:center!important;flex:0 0 42px!important;
      width:42px!important;height:48px!important;font-size:32px!important;line-height:1!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card>span{
      display:block!important;flex:1 1 auto!important;min-width:0!important;width:auto!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card strong{
      display:block!important;font-size:clamp(12px,3.5vw,16px)!important;line-height:1.15!important;
      overflow-wrap:anywhere!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card small{
      display:block!important;font-size:clamp(9px,2.6vw,11px)!important;line-height:1.2!important;
      margin-top:4px!important;white-space:normal!important;
    }
    @media(max-width:340px){
      html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
        grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important;
      }
      html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{
        gap:5px!important;padding:6px!important;
      }
      html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card>i{
        flex-basis:32px!important;width:32px!important;font-size:26px!important;
      }
    }
  `;
  document.head.appendChild(s);
})();


/* 2026-11-15: SINGLE SOURCE OF TRUTH FOR CATEGORY LAYOUT.
   Override legacy fixed-grid rules at the end of the stylesheet. */
(function(){
 if(document.getElementById('arenaCategoryLayoutSingleSource20261115'))return;
 var s=document.createElement('style');s.id='arenaCategoryLayoutSingleSource20261115';
 s.textContent=`
 html.arena-home-fixed body #ana{width:100%!important;max-width:none!important;min-width:0!important;box-sizing:border-box!important;overflow-x:hidden!important}
 html.arena-home-fixed body #ana #arenaHubHome{
   display:grid!important;grid-template-columns:minmax(0,1fr)!important;
   grid-auto-flow:row!important;align-items:stretch!important;justify-items:stretch!important;
   width:100%!important;max-width:none!important;min-width:0!important;
   height:auto!important;min-height:0!important;overflow:visible!important;
   box-sizing:border-box!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-profile,
 html.arena-home-fixed body #ana #arenaHubHome>.ar-shortcuts,
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories{
   grid-column:1!important;justify-self:stretch!important;width:100%!important;
   min-width:0!important;max-width:none!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories:not(.is-open){
   display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
   grid-auto-flow:row!important;gap:9px!important;align-items:stretch!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
   display:flex!important;flex-direction:column!important;align-items:stretch!important;
   justify-content:flex-start!important;position:relative!important;inset:auto!important;
   grid-column:1!important;width:100%!important;min-width:0!important;max-width:none!important;
   height:auto!important;min-height:0!important;max-height:none!important;
   overflow:visible!important;padding:0!important;margin:0!important;gap:9px!important;
   transform:none!important;translate:none!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
   display:flex!important;flex:0 0 auto!important;position:relative!important;inset:auto!important;
   width:100%!important;min-width:0!important;max-width:none!important;
   min-height:54px!important;margin:0!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
   display:grid!important;position:relative!important;inset:auto!important;
   flex:0 0 auto!important;align-self:stretch!important;
   grid-template-columns:repeat(2,minmax(0,1fr))!important;
   grid-auto-rows:minmax(112px,auto)!important;grid-auto-flow:row!important;
   width:100%!important;min-width:0!important;max-width:none!important;
   height:auto!important;min-height:0!important;max-height:none!important;
   gap:9px!important;overflow:visible!important;align-content:start!important;
   box-sizing:border-box!important;transform:none!important;translate:none!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{
   display:flex!important;position:relative!important;inset:auto!important;
   flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;
   grid-column:auto!important;grid-row:auto!important;
   width:100%!important;min-width:0!important;max-width:none!important;
   min-height:112px!important;height:auto!important;margin:0!important;
   box-sizing:border-box!important;overflow:hidden!important;
 }
 @media(max-width:360px){
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{gap:6px!important;grid-auto-rows:minmax(100px,auto)!important}
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{min-height:100px!important;padding:6px!important;gap:5px!important}
 }
 `;
 document.head.appendChild(s);
})();


/* 2026-11-15: FINAL FIX — Milyoner/category cards were being squeezed and
   pushed to the right by conflicting legacy grid/flex rules. */
(function(){
 if(document.getElementById('arenaMilyonerCategoryWidthFix20261115'))return;
 var style=document.createElement('style');
 style.id='arenaMilyonerCategoryWidthFix20261115';
 style.textContent=`
  html.arena-home-fixed body #ana #arenaHubHome{
    display:flex!important;flex-direction:column!important;align-items:stretch!important;
    justify-content:flex-start!important;width:100%!important;max-width:none!important;
    min-width:0!important;box-sizing:border-box!important;
  }
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
    display:flex!important;flex:1 1 auto!important;flex-direction:column!important;
    align-items:stretch!important;justify-content:flex-start!important;
    position:static!important;inset:auto!important;float:none!important;
    width:100%!important;max-width:none!important;min-width:0!important;
    height:auto!important;min-height:0!important;max-height:none!important;
    margin:0!important;padding:0!important;gap:10px!important;
    overflow:visible!important;transform:none!important;translate:none!important;
    box-sizing:border-box!important;
  }
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
    display:flex!important;flex:0 0 auto!important;align-items:center!important;
    align-self:stretch!important;position:static!important;inset:auto!important;
    width:100%!important;max-width:none!important;min-width:0!important;
    min-height:54px!important;margin:0!important;padding:0!important;
    box-sizing:border-box!important;transform:none!important;translate:none!important;
  }
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
    display:grid!important;position:static!important;float:none!important;
    flex:0 0 auto!important;align-self:stretch!important;justify-self:stretch!important;
    grid-template-columns:minmax(0,1fr)!important;grid-auto-flow:row!important;
    grid-auto-rows:auto!important;align-content:start!important;align-items:stretch!important;
    width:100%!important;max-width:none!important;min-width:0!important;
    height:auto!important;min-height:0!important;max-height:none!important;
    margin:0!important;padding:0!important;gap:10px!important;
    overflow:visible!important;transform:none!important;translate:none!important;
    box-sizing:border-box!important;
  }
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{
    display:grid!important;position:static!important;float:none!important;
    grid-column:1!important;grid-row:auto!important;
    grid-template-columns:58px minmax(0,1fr)!important;
    align-items:center!important;justify-content:stretch!important;
    justify-self:stretch!important;align-self:stretch!important;
    width:100%!important;max-width:none!important;min-width:0!important;
    height:auto!important;min-height:104px!important;margin:0!important;
    padding:12px 14px!important;gap:10px!important;box-sizing:border-box!important;
    overflow:hidden!important;transform:none!important;translate:none!important;
    border-radius:18px!important;text-align:left!important;
  }
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card>i{
    display:grid!important;place-items:center!important;
    width:54px!important;height:54px!important;min-width:54px!important;
    margin:0!important;font-size:38px!important;line-height:1!important;
  }
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card>span{
    display:block!important;width:auto!important;min-width:0!important;
    flex:1 1 auto!important;overflow-wrap:anywhere!important;
  }
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card strong{
    display:block!important;font-size:17px!important;line-height:1.15!important;
    white-space:normal!important;overflow-wrap:anywhere!important;
  }
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card small{
    display:block!important;margin-top:5px!important;font-size:13px!important;
    line-height:1.25!important;white-space:normal!important;overflow-wrap:anywhere!important;
  }
  html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card.soon{
    opacity:.68!important;
  }
 `;
 document.head.appendChild(style);
})();

/* 2026-11-15: final Milyoner category full-width layout override. */
(function(){if(document.getElementById('arenaMilyonerFullWidthLayout20261115'))return;var style=document.createElement('style');style.id='arenaMilyonerFullWidthLayout20261115';style.textContent="html.arena-home-fixed body #ana #arenaHubHome{display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important;width:100%!important;max-width:none!important;min-width:0!important;height:100%!important;min-height:0!important;box-sizing:border-box!important;overflow:hidden!important}\nhtml.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important;position:relative!important;inset:auto!important;float:none!important;width:100%!important;max-width:none!important;min-width:0!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;gap:10px!important;overflow-y:auto!important;overflow-x:hidden!important;transform:none!important;translate:none!important;box-sizing:border-box!important}\nhtml.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{display:flex!important;flex:0 0 54px!important;align-self:stretch!important;align-items:center!important;position:relative!important;inset:auto!important;width:100%!important;max-width:none!important;min-width:0!important;height:54px!important;min-height:54px!important;margin:0!important;box-sizing:border-box!important}\nhtml.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{display:grid!important;position:relative!important;inset:auto!important;float:none!important;flex:0 0 auto!important;align-self:stretch!important;justify-self:stretch!important;grid-template-columns:minmax(0,1fr)!important;grid-auto-flow:row!important;grid-auto-rows:minmax(112px,auto)!important;align-content:start!important;align-items:stretch!important;width:100%!important;max-width:none!important;min-width:0!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;gap:10px!important;overflow:visible!important;transform:none!important;translate:none!important;box-sizing:border-box!important}\nhtml.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{display:grid!important;position:relative!important;inset:auto!important;float:none!important;grid-column:1!important;grid-row:auto!important;grid-template-columns:58px minmax(0,1fr)!important;grid-template-rows:auto!important;align-items:center!important;justify-content:stretch!important;justify-self:stretch!important;align-self:stretch!important;flex:none!important;width:100%!important;max-width:none!important;min-width:0!important;height:auto!important;min-height:112px!important;max-height:none!important;margin:0!important;padding:12px 14px!important;gap:10px!important;box-sizing:border-box!important;overflow:hidden!important;transform:none!important;translate:none!important;text-align:left!important}\nhtml.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card>i{display:grid!important;place-items:center!important;flex:none!important;width:54px!important;height:54px!important;min-width:54px!important;margin:0!important;font-size:38px!important;line-height:1!important}\nhtml.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card>span{display:block!important;flex:none!important;width:auto!important;min-width:0!important;max-width:100%!important;overflow-wrap:anywhere!important}\nhtml.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card strong{display:block!important;font-size:17px!important;line-height:1.15!important;white-space:normal!important;overflow-wrap:anywhere!important}\nhtml.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card small{display:block!important;margin-top:5px!important;font-size:13px!important;line-height:1.25!important;white-space:normal!important;overflow-wrap:anywhere!important}\n@media(max-width:390px){html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{grid-template-columns:minmax(0,1fr)!important}html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{min-height:108px!important;padding:10px 12px!important}}";document.head.appendChild(style);})();

/* 2026-11-15: category panel width + reliable back hit area. */
(function(){
 if(document.getElementById('arenaCategoryFullWidthBackFix20261115'))return;
 var st=document.createElement('style');st.id='arenaCategoryFullWidthBackFix20261115';
 st.textContent=`
 html.arena-home-fixed body #ana #arenaHubHome{
   display:flex!important;flex-direction:column!important;align-items:stretch!important;
   justify-content:flex-start!important;grid-template-columns:minmax(0,1fr)!important;
   width:100%!important;max-width:none!important;min-width:0!important;
   height:100%!important;min-height:0!important;overflow:hidden!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
   display:flex!important;flex-direction:column!important;align-items:stretch!important;
   justify-content:flex-start!important;position:relative!important;inset:auto!important;
   flex:1 1 0!important;grid-column:1!important;grid-row:auto!important;
   width:100%!important;max-width:none!important;min-width:0!important;
   height:100%!important;min-height:0!important;max-height:none!important;
   margin:0!important;padding:0!important;gap:8px!important;
   overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
   display:flex!important;flex:0 0 54px!important;position:relative!important;
   align-items:center!important;justify-content:flex-start!important;
   width:100%!important;max-width:none!important;min-width:0!important;
   height:54px!important;min-height:54px!important;margin:0!important;padding:0 8px!important;
   box-sizing:border-box!important;overflow:visible!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head>.ar-inline-back{
   position:relative!important;display:grid!important;place-items:center!important;
   flex:0 0 46px!important;width:46px!important;height:46px!important;
   min-width:46px!important;min-height:46px!important;margin:0 8px 0 0!important;
   padding:0!important;border:1px solid #41699e!important;border-radius:12px!important;
   background:linear-gradient(145deg,#19345e,#0a1831)!important;color:#fff!important;
   font-size:27px!important;line-height:1!important;z-index:9999!important;
   opacity:1!important;visibility:visible!important;pointer-events:auto!important;
   touch-action:manipulation!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head>span{
   display:block!important;flex:1 1 auto!important;min-width:0!important;
   width:auto!important;margin:0!important;text-align:left!important;
   white-space:normal!important;font-size:clamp(18px,5vw,24px)!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
   display:grid!important;position:relative!important;flex:0 0 auto!important;
   grid-template-columns:minmax(0,1fr)!important;grid-auto-flow:row!important;
   grid-auto-rows:auto!important;align-content:start!important;align-items:stretch!important;
   justify-self:stretch!important;align-self:stretch!important;
   width:100%!important;max-width:none!important;min-width:0!important;
   height:auto!important;min-height:0!important;max-height:none!important;
   margin:0!important;padding:0 2px 16px!important;gap:10px!important;
   overflow:visible!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{
   display:grid!important;grid-column:1!important;grid-row:auto!important;
   grid-template-columns:58px minmax(0,1fr)!important;align-items:center!important;
   width:100%!important;max-width:none!important;min-width:0!important;
   min-height:108px!important;height:auto!important;margin:0!important;
   padding:12px 14px!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card>span{min-width:0!important;width:auto!important}
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card strong,
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card small{white-space:normal!important;overflow-wrap:anywhere!important}
 `;
 document.head.appendChild(st);
})();

/* final category layout correction: two columns, fixed viewport, no scrolling */
(function(){if(document.getElementById('arenaFinalCategoryLayoutGuard'))return;
var st=document.createElement('style');st.id='arenaFinalCategoryLayoutGuard';
st.textContent=`
html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
 position:fixed!important;left:7px!important;right:7px!important;
 top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 171px)!important;
 bottom:calc(88px + env(safe-area-inset-bottom))!important;
 width:auto!important;height:auto!important;max-height:none!important;min-height:0!important;
 margin:0!important;padding:0!important;z-index:10030!important;
 display:flex!important;flex-direction:column!important;align-items:stretch!important;
 overflow:hidden!important;box-sizing:border-box!important;
}
html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
 flex:0 0 48px!important;height:48px!important;min-height:48px!important;width:100%!important;
 margin:0 0 7px!important;padding:0 5px!important;display:flex!important;align-items:center!important;
}
html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
 display:grid!important;position:relative!important;
 grid-template-columns:repeat(2,minmax(0,1fr))!important;
 grid-template-rows:repeat(4,minmax(0,1fr))!important;
 grid-auto-flow:row!important;grid-auto-rows:minmax(0,1fr)!important;
 align-content:stretch!important;align-items:stretch!important;justify-items:stretch!important;
 flex:1 1 0!important;width:100%!important;height:0!important;min-height:0!important;
 max-height:100%!important;max-width:none!important;margin:0!important;padding:0 1px 2px!important;
 gap:8px!important;overflow:hidden!important;box-sizing:border-box!important;
}
html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{
 display:flex!important;grid-column:auto!important;grid-row:auto!important;
 flex-direction:column!important;align-items:flex-start!important;justify-content:center!important;
 gap:4px!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;
 max-width:none!important;margin:0!important;padding:8px!important;box-sizing:border-box!important;
 overflow:hidden!important;border:1px solid #4c78b8!important;border-radius:17px!important;
 background:linear-gradient(150deg,#234b7c,#102b50 55%,#07152d)!important;
 box-shadow:inset 0 1px 0 #ffffff45,0 7px 15px #0008!important;
}
html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card>span{
 display:block!important;width:100%!important;min-width:0!important;overflow:hidden!important
}
html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-art{
 display:grid!important;place-items:center!important;flex:0 0 auto!important;
 width:clamp(38px,10vw,56px)!important;height:clamp(38px,10vw,56px)!important;
}
html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-art img{
 display:block!important;width:100%!important;height:100%!important;object-fit:contain!important
}
html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card strong{
 display:block!important;font-size:clamp(11px,3.3vw,15px)!important;line-height:1.12!important;
 white-space:normal!important;overflow-wrap:anywhere!important
}
html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card small{
 display:-webkit-box!important;-webkit-line-clamp:2!important;-webkit-box-orient:vertical!important;
 overflow:hidden!important;font-size:clamp(8px,2.3vw,10px)!important;line-height:1.15!important;
}
html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card.soon{
 align-items:center!important;justify-content:center!important;border-style:dashed!important;opacity:.68!important
}
html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head>.ar-inline-back{
 z-index:100000!important;pointer-events:auto!important;touch-action:manipulation!important
}
html.arena-home-fixed,html.arena-home-fixed body{overflow:hidden!important;overscroll-behavior:none!important}
@media(max-height:720px){
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
 top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 158px)!important;
 bottom:calc(82px + env(safe-area-inset-bottom))!important
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
 flex-basis:42px!important;height:42px!important;min-height:42px!important
 }
 html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list{gap:5px!important}
 html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card{padding:5px!important}
}
`;
document.head.appendChild(st);})();
 
/* ARENA premium artwork + locked two-column category screen */
(function(){
 if(document.getElementById('arenaPremiumCategoryScreen'))return;
 var st=document.createElement('style');st.id='arenaPremiumCategoryScreen';
 st.textContent=`
 #arenaHubHome .ar-cat{position:relative!important;isolation:isolate!important;overflow:hidden!important;background:linear-gradient(145deg,#142f58,#08142b 62%,#040a18)!important;border:1px solid #4d78b5!important;box-shadow:inset 0 1px 0 #ffffff40,inset 0 -12px 24px #0007,0 8px 18px #0008,0 0 16px #2c8bff22!important}
 #arenaHubHome .ar-cat:before{content:'';position:absolute;inset:-25% auto auto -15%;width:75%;height:90%;border-radius:50%;background:radial-gradient(ellipse,#68caff25,transparent 70%);z-index:-1}
 #arenaHubHome .ar-cat-icon{filter:drop-shadow(0 7px 8px #000b)!important}
 #arenaHubHome .ar-cat-copy strong{text-shadow:0 2px 8px #000!important}
 #arenaHubHome .ar-cat:nth-child(3){border-color:#4be6a2!important}
 #arenaHubHome .ar-cat:nth-child(6){border-color:#44e9e2!important}
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
   position:fixed!important;left:7px!important;right:7px!important;
   top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 171px)!important;
   bottom:calc(88px + env(safe-area-inset-bottom))!important;
   width:auto!important;height:auto!important;max-height:none!important;min-height:0!important;
   margin:0!important;padding:0!important;z-index:10030!important;
   display:flex!important;flex-direction:column!important;align-items:stretch!important;
   overflow:hidden!important;box-sizing:border-box!important;background:transparent!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{
   flex:0 0 48px!important;height:48px!important;min-height:48px!important;
   width:100%!important;margin:0 0 7px!important;padding:0 5px!important;
   display:flex!important;align-items:center!important;overflow:visible!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list{
   display:grid!important;position:relative!important;
   grid-template-columns:repeat(2,minmax(0,1fr))!important;
   grid-template-rows:repeat(4,minmax(0,1fr))!important;
   grid-auto-flow:row!important;grid-auto-rows:minmax(0,1fr)!important;
   align-content:stretch!important;align-items:stretch!important;justify-items:stretch!important;
   flex:1 1 0!important;width:100%!important;height:100%!important;
   min-height:0!important;max-height:100%!important;max-width:none!important;
   margin:0!important;padding:0 1px 2px!important;gap:8px!important;
   overflow:hidden!important;box-sizing:border-box!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card{
   display:flex!important;flex-direction:column!important;align-items:flex-start!important;
   justify-content:center!important;gap:4px!important;width:100%!important;height:100%!important;
   min-width:0!important;min-height:0!important;max-width:none!important;margin:0!important;
   padding:8px!important;border:1px solid #4c78b8!important;border-radius:17px!important;
   background:linear-gradient(150deg,#234b7c 0%,#102b50 42%,#07152d 100%)!important;
   box-shadow:inset 0 1px 0 #ffffff45,inset 0 -9px 18px #0006,0 7px 15px #0008!important;
   overflow:hidden!important;box-sizing:border-box!important;position:relative!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card:before{
   content:'';position:absolute;inset:0 0 auto;height:45%;background:linear-gradient(180deg,#ffffff12,transparent);pointer-events:none
 }
 html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-art{
   display:grid!important;place-items:center!important;flex:0 0 auto!important;
   width:clamp(42px,12vw,62px)!important;height:clamp(42px,12vw,62px)!important;
   margin:0!important;padding:2px!important;border-radius:13px!important;
   background:radial-gradient(circle at 30% 20%,#7edcff55,#14345e 70%)!important;
   box-shadow:inset 0 1px 0 #ffffff55,0 5px 12px #0008!important;
 }
 html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-art img{
   display:block!important;width:100%!important;height:100%!important;object-fit:contain!important;
   filter:drop-shadow(0 4px 5px #0009)!important
 }
 html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card span{display:block!important;width:100%!important;min-width:0!important;overflow:hidden!important}
 html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card strong{
   display:block!important;font-size:clamp(11px,3.3vw,15px)!important;line-height:1.12!important;
   white-space:normal!important;overflow-wrap:anywhere!important
 }
 html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card small{
   display:-webkit-box!important;-webkit-line-clamp:2!important;-webkit-box-orient:vertical!important;
   overflow:hidden!important;margin-top:3px!important;font-size:clamp(8px,2.3vw,10px)!important;
   line-height:1.15!important;color:#c4d8f4!important
 }
 html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card.soon{
   align-items:center!important;justify-content:center!important;border-style:dashed!important;opacity:.68!important
 }
 html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card.soon i{font-size:26px!important}
 html.arena-home-fixed,html.arena-home-fixed body{overflow:hidden!important;overscroll-behavior:none!important}
 html.arena-home-fixed body #ana{overflow:hidden!important}
 @media(max-height:720px){
   html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 158px)!important;bottom:calc(82px + env(safe-area-inset-bottom))!important}
   html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head{flex-basis:42px!important;height:42px!important;min-height:42px!important}
   html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list{gap:5px!important}
   html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-art{width:38px!important;height:38px!important}
   html.arena-home-fixed body #ana #arenaHubHome .ar-inline-game-list .ar-game-card{padding:5px!important}
 }
 `;
 document.head.appendChild(st);
})();

/* 2026-11-15: hide home quick shortcuts while a category is open. */
(function(){
  if(document.getElementById('arenaCategoryHideShortcuts20261115'))return;
  var st=document.createElement('style');
  st.id='arenaCategoryHideShortcuts20261115';
  st.textContent=`
    html.arena-home-fixed body #ana #arenaHubHome:has(>.ar-categories.is-open)>.ar-shortcuts{
      display:none!important;visibility:hidden!important;
      height:0!important;min-height:0!important;max-height:0!important;
      margin:0!important;padding:0!important;overflow:hidden!important;
    }
    html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
      top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 107px)!important;
    }
    @media(max-height:720px){
      html.arena-home-fixed body #ana #arenaHubHome>.ar-categories.is-open{
        top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 94px)!important;
      }
    }
  `;
  document.head.appendChild(st);
})();

/* Tüm kategoriler (Zihin Meydanı ile aynı düzen, 2026-11-26): sabit 4 satır yerine gereken kadar
   satır; kartlar kalan alanda dikey ortalanır, aralar eşit; tek kalan son kart ortada durur. */
(function(){
 const css=document.createElement('style');
 css.id='arenaKategoriSimetri';
 css.textContent=`
 html body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list.ar-inline-game-list{
   grid-template-rows:none!important;grid-auto-rows:minmax(118px,168px)!important;
   align-content:safe center!important;align-items:stretch!important;
   row-gap:clamp(12px,2.4vh,22px)!important;column-gap:10px!important;
   padding:6px 1px 10px!important;overflow-y:auto!important;overflow-x:hidden!important;
 }
 /* Kategori başlığı: geri düğmesi solda, başlık (simge + ad) şeridin tam ortasında; ikisi de dikey ortada */
 html body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head.ar-inline-category-head{
   display:grid!important;grid-template-columns:48px minmax(0,1fr) 48px!important;align-items:center!important;
   justify-items:center!important;column-gap:6px!important;padding:0 6px!important;box-sizing:border-box!important;
   height:56px!important;min-height:56px!important;flex:0 0 56px!important;position:relative!important;
 }
 html body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head.ar-inline-category-head>.ar-inline-back{
   grid-column:1!important;grid-row:1!important;position:static!important;transform:none!important;margin:0!important;
   width:44px!important;height:44px!important;min-height:44px!important;display:grid!important;place-items:center!important;
   align-self:center!important;justify-self:start!important;padding:0!important;line-height:1!important;
 }
 html body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-category-head.ar-inline-category-head>span{
   grid-column:2!important;grid-row:1!important;position:static!important;transform:none!important;margin:0!important;
   width:auto!important;max-width:100%!important;display:flex!important;align-items:center!important;justify-content:center!important;
   gap:8px!important;text-align:center!important;line-height:1.1!important;white-space:nowrap!important;overflow:hidden!important;
   text-overflow:ellipsis!important;align-self:center!important;justify-self:center!important;padding:0!important;
 }
 html body #ana #arenaHubHome>.ar-categories.is-open>.ar-inline-game-list>.ar-game-card:last-child:nth-child(odd){
   grid-column:1 / -1!important;justify-self:center!important;width:calc((100% - 10px) / 2)!important;
 }
 `;
 document.head.appendChild(css);
})();
