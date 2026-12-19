// zihin-meydani.js — "Zihin Meydanı" kategorisi: tasarımdaki 7 kartlı görünüm + iki yeni bilgi oyunu.
//  - window.ArenaZihinMeydani.html()  : kategori açıldığında menu.js'nin gösterdiği kart ızgarası
//  - Hızlı Karar  : her soruya 8 saniye, 3 can; canlar bitene kadar seri yap
//  - Genel Kültür : Kolay / Orta / Zor seçip 10 soruluk tur
// Sorular sorular.js içindeki milyonerSorulari bankasından alınır (her seviyede 15 soru, kolaydan zora).
(function () {
  "use strict";
  if (window.ArenaZihinMeydani) return;

  var KARTLAR = [
    { id: "milyoner", ad: "Trilyoner", alt: "Genel kültür ve bilgi yarışması", resim: "milyoner", renk: "mor" },
    { id: "hizliKarar", ad: "Hızlı Karar", alt: "Sınırlı sürede doğru cevabı bul", resim: "hizli", renk: "kizil" },
    { id: "genelKultur", ad: "Genel Kültür", alt: "Tüm konulardan seçme sorular", resim: "genel", renk: "erguvan" }
  ];


  var CSS = [
    ".zm{padding:2px 0 14px}",
    "html body #ana #arenaHubHome>.ar-categories.is-open>.zm{display:block!important;flex:1 1 auto!important;min-height:0!important;overflow-x:hidden!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch}",
    // Kartlar ekranın kalan alanında dikey ortalanır (üstte yığılmaz), aralar eşit
    "html body #ana #arenaHubHome>.ar-categories.is-open>.zm{display:flex!important;flex-direction:column!important}",
    ".zm-grid .zm-kart,.zm-grid .zm-kapi{min-height:clamp(108px,30vw,165px)}",
    ".zm-grid{flex:1 1 auto;align-content:safe center;row-gap:clamp(14px,2.6vh,26px)!important;column-gap:12px!important;padding:6px 0 10px}",
    ".zm-ust{position:relative;margin:2px 0 10px}",
    ".zm-banner{display:block;width:100%;height:auto;aspect-ratio:1080/130;background:url(assets/zihin/banner-bilgi.webp) center/100% 100% no-repeat;border:0}",
    ".zm-geri{position:absolute;left:4px;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;border:2px solid #d9a93f;background:linear-gradient(145deg,#2a1d6b,#120c3a);color:#fff;font:900 20px/1 system-ui;display:grid;place-items:center;box-shadow:0 4px 10px #000a;cursor:pointer}",
    ".zm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
    ".zm-kart{position:relative;display:flex;align-items:center;min-height:clamp(96px,26vw,150px);padding:0;border-radius:18px;overflow:hidden;text-align:left;color:#fff;cursor:pointer;" +
      "border:2px solid #d9a93f;box-shadow:0 0 0 1px #5a3c0a inset,0 8px 20px #000a,0 0 14px #f5c14a22;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;transition:transform .12s,filter .12s;-webkit-tap-highlight-color:transparent}",
    ".zm-kart:active{transform:scale(.97);filter:brightness(1.12)}",
    ".zm-kart.mor{background:linear-gradient(110deg,#4a1d8f 0%,#2a1260 45%,#170b3d 100%)}",
    ".zm-kart.lacivert{background:linear-gradient(110deg,#123a8c 0%,#0d2462 45%,#08143c 100%)}",
    ".zm-kart.yesil{background:linear-gradient(110deg,#0f6a3a 0%,#0b4a2c 45%,#06301f 100%)}",
    ".zm-kart.erguvan{background:linear-gradient(110deg,#5a1a86 0%,#3a1366 45%,#1c0b3e 100%)}",
    ".zm-kart.kizil{background:linear-gradient(110deg,#7a1630 0%,#4a1448 45%,#1f0b38 100%)}",
    ".zm-kart:before{content:'';position:absolute;inset:0;background:radial-gradient(120% 90% at 100% 0,#ffffff1c,transparent 55%);pointer-events:none}",
    ".zm-res{position:absolute;left:0;top:0;bottom:0;width:44%;background-size:cover;background-position:center;-webkit-mask-image:linear-gradient(90deg,#000 62%,transparent);mask-image:linear-gradient(90deg,#000 62%,transparent)}",
    ".zm-yazi{position:relative;margin-left:41%;padding:8px 8px 8px 2px;min-width:0}",
    ".zm-yazi b{display:block;font:900 clamp(14px,3.9vw,22px)/1.1 system-ui,sans-serif;letter-spacing:-.2px;text-shadow:0 2px 0 #0008,0 0 10px #0006}",
    ".zm-yazi .oo-cip{position:static!important;display:inline-flex!important;height:20px!important;margin:0 0 5px!important;padding:0 7px!important;font-size:10px!important;box-shadow:none!important}",
    ".zm-yazi small{display:block;margin-top:4px;font-size:clamp(10.5px,2.8vw,14px);line-height:1.25;color:#e6ecff;text-shadow:0 1px 2px #000a}",
    ".zm-kapi{border-radius:18px;min-height:clamp(96px,26vw,150px);background:url(assets/zihin/kapi.webp) center/cover no-repeat;box-shadow:0 8px 20px #000a}",
    // Sahip 2026-12-13: Bilgi kartları da diğer kategorilerdeki vitrin kartı düzeninde.
    ".zm-grid .zm-kart.zm-vitrin{--kr:#a65bff;display:flex!important;flex-direction:column!important;justify-content:flex-end!important;align-items:stretch!important;min-height:178px!important;padding:10px 12px 9px!important;background:linear-gradient(165deg,#173262 0%,#0b1636 58%,#070d22 100%)!important;border:2px solid var(--kr)!important;border-radius:20px!important;box-shadow:0 0 14px color-mix(in srgb,var(--kr) 55%,transparent),inset 0 0 18px color-mix(in srgb,var(--kr) 22%,transparent)!important;isolation:isolate}",
    ".zm-grid .zm-kart.zm-vitrin.lacivert{--kr:#2f9bff}.zm-grid .zm-kart.zm-vitrin.yesil{--kr:#3ee06a}.zm-grid .zm-kart.zm-vitrin.erguvan{--kr:#c05bff}.zm-grid .zm-kart.zm-vitrin.kizil{--kr:#ff4d6a}",
    ".zm-grid .zm-kart.zm-vitrin:before{z-index:0}",
    ".zm-grid .zm-kart.zm-vitrin .zm-res{left:0!important;right:0!important;top:0!important;bottom:0!important;width:auto!important;z-index:-1;background-position:center 30%!important;-webkit-mask-image:none!important;mask-image:none!important}",
    ".zm-grid .zm-kart.zm-vitrin .zm-res:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,transparent 28%,rgba(6,11,30,.8) 60%,rgba(5,9,26,.97) 100%)}",
    ".zm-grid .zm-kart.zm-vitrin .zm-yazi{position:static!important;margin:0!important;padding:0!important;z-index:1}",
    ".zm-grid .zm-kart.zm-vitrin .zm-yazi b{position:relative;font-size:clamp(16px,4.6vw,20px)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".zm-grid .zm-kart.zm-vitrin .zm-yazi small{position:relative;display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin-top:3px!important;padding-right:40px;font-size:clamp(11px,3.1vw,13px)!important;line-height:1.2!important}",
    ".zm-grid .zm-kart.zm-vitrin .zm-yazi .oo-cip{position:absolute!important;top:8px!important;right:8px!important;height:26px!important;margin:0!important;padding:0 9px!important;font-size:12px!important;z-index:3!important}",
    ".zm-grid .zm-kart.zm-vitrin>.akv-oyna{position:absolute;right:9px;bottom:22px;z-index:2;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#2a3f78,#0a1536);border:2px solid var(--kr);box-shadow:0 0 10px color-mix(in srgb,var(--kr) 70%,transparent)}",
    ".zm-grid .zm-kart.zm-vitrin>.akv-oyna:before{content:'';position:absolute;left:12px;top:9px;border-style:solid;border-width:7px 0 7px 12px;border-color:transparent transparent transparent #ffc21a;filter:drop-shadow(0 0 3px #ff9d00)}",
    ".zm-grid .zm-kart.zm-vitrin>.akv-alt{position:relative;z-index:1;display:flex;align-items:center;gap:7px;margin-top:6px;text-decoration:none}",
    ".zm-grid .zm-kart.zm-vitrin>.akv-alt b{font-size:13px;line-height:1;color:#ffd23a;text-shadow:0 0 6px #ffae00}",
    ".zm-grid .zm-kart.zm-vitrin>.akv-alt s{display:block;flex:0 1 62%;height:3px;border-radius:3px;text-decoration:none;background:linear-gradient(90deg,var(--kr),color-mix(in srgb,var(--kr) 25%,transparent));box-shadow:0 0 6px var(--kr)}",
    ".zm-grid .zm-kapi{min-height:178px!important;border-radius:20px!important}",
    ".zm-grid.zm-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;column-gap:8px!important;row-gap:8px!important}",
    ".zm-grid.zm-grid .zm-kart.zm-vitrin{min-height:0!important;aspect-ratio:1/1.06;padding:6px 7px!important;border-radius:16px!important}",
    ".zm-grid.zm-grid .zm-kapi{min-height:0!important;aspect-ratio:1/1.06;border-radius:16px!important}",
    ".zm-grid.zm-grid .zm-kart.zm-vitrin .zm-yazi small{display:none!important}",
    ".zm-grid.zm-grid .zm-kart.zm-vitrin .zm-yazi b{font-size:clamp(12px,3.6vw,17px)!important;white-space:normal!important;display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.08!important}",
    ".zm-grid.zm-grid .zm-kart.zm-vitrin>.akv-oyna{width:clamp(26px,7.6vw,34px)!important;height:clamp(26px,7.6vw,34px)!important;right:6px!important;bottom:6px!important}",
    ".zm-grid.zm-grid .zm-kart.zm-vitrin>.akv-oyna:before{left:38%!important;top:50%!important;transform:translateY(-50%);border-width:clamp(5px,1.6vw,7px) 0 clamp(5px,1.6vw,7px) clamp(8px,2.5vw,12px)!important}",
    ".zm-grid.zm-grid .zm-kart.zm-vitrin>.akv-alt{margin-top:4px!important;padding-right:clamp(30px,8.6vw,40px);gap:5px!important;min-height:clamp(26px,7.6vw,34px)}",
    ".zm-grid.zm-grid .zm-kart.zm-vitrin>.akv-alt b{font-size:clamp(13px,3.8vw,17px)!important}",
    ".zm-grid.zm-grid .zm-kart.zm-vitrin>.akv-alt s{flex:1 1 auto!important}",
    ".zm-grid.zm-grid .zm-kart.zm-vitrin .zm-yazi .oo-cip{top:5px!important;right:5px!important;height:19px!important;padding:0 6px!important;font-size:10px!important}",
    "@media (prefers-reduced-motion:reduce){.zm-kart{transition:none}}",
    // ---- quiz ekranı
    "#zmOyun{position:fixed;inset:0;z-index:30400;display:none;flex-direction:column;color:#fff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
      "background:radial-gradient(120% 70% at 50% -5%,#3b1d7a 0,#141445 45%,#060a1f 100%);padding:calc(env(safe-area-inset-top) + 10px) 14px calc(env(safe-area-inset-bottom) + 14px);overflow:auto;-webkit-tap-highlight-color:transparent}",
    "#zmOyun.ac{display:flex}",
    // Sahip 2026-11-28 "çok yukarıda kalmış, ortala": başlık üstte kalır, altındaki içerik (resim kartı küçülmeden)
    // kalan yüksekliğin ortasına gelir; sığmazsa üstten başlar ve kayar.
    "#zmOyun>.zq-ust+*{margin-top:auto!important}#zmOyun>:last-child{margin-bottom:auto!important}#zmOyun>.zq-ust{flex:none}",
    "#zmOyun *{box-sizing:border-box}",
    ".zq-ust{display:flex;align-items:center;gap:10px;min-height:48px}",
    ".zq-ust h2{flex:1;margin:0;text-align:center;font:900 clamp(20px,5.6vw,28px)/1.1 Georgia,serif;color:#ffe08a;text-shadow:0 2px 0 #6b4b12,0 0 14px #ffb30055}",
    ".zq-btn-ikon{width:44px;height:44px;flex-shrink:0;border-radius:50%;border:2px solid #d9a93f;background:linear-gradient(145deg,#2a1d6b,#120c3a);color:#fff;font-size:19px;font-weight:900}",
    ".zq-res{width:min(100%,520px);margin:6px auto 0;aspect-ratio:16/7;border-radius:20px;border:2px solid #d9a93f;background-size:cover;background-position:center;box-shadow:0 10px 24px #000a}",
    ".zq-bar{display:flex;justify-content:space-between;gap:8px;width:min(100%,520px);margin:12px auto 0}",
    ".zq-cip{flex:1;text-align:center;padding:7px 8px;border-radius:999px;border:1px solid #d9a93f;background:#120c3acc;font-weight:900;font-size:14px;white-space:nowrap}",
    ".zq-sure{width:min(100%,520px);height:8px;margin:12px auto 0;border-radius:99px;background:#ffffff22;overflow:hidden}",
    ".zq-sure i{display:block;height:100%;width:100%;border-radius:99px;background:linear-gradient(90deg,#ffd25e,#ff7a3d);transform-origin:left center}",
    ".zq-soru{width:min(100%,520px);margin:14px auto 0;padding:16px 14px;border-radius:20px;border:2px solid #d9a93f;background:linear-gradient(160deg,#20185a,#0e0b35);text-align:center;font-weight:900;font-size:clamp(16px,4.6vw,21px);line-height:1.35;box-shadow:0 10px 24px #000a;min-height:92px;display:flex;align-items:center;justify-content:center}",
    ".zq-secenekler{display:flex;flex-direction:column;gap:9px;width:min(100%,520px);margin:12px auto 0}",
    ".zq-sec{display:flex;align-items:center;gap:10px;min-height:52px;padding:10px 16px;border-radius:999px;border:2px solid #5d7fd6;background:linear-gradient(145deg,#173a86,#0c1f52);color:#fff;font:800 16px/1.25 system-ui,sans-serif;text-align:left;cursor:pointer}",
    ".zq-sec b{color:#ffd25e;min-width:24px}",
    ".zq-sec.dogru{border-color:#5dffa8;background:linear-gradient(145deg,#139a63,#0a5a3b);box-shadow:0 0 18px #2dff9a66}",
    ".zq-sec.yanlis{border-color:#ff8a8a;background:linear-gradient(145deg,#c8374a,#7d1424)}",
    ".zq-sec:disabled{cursor:default}",
    ".zq-sonuc{width:min(100%,420px);margin:auto;text-align:center;padding:22px 18px;border-radius:24px;border:2px solid #f5cf62;background:linear-gradient(160deg,#2a1d6b,#0e0b35);box-shadow:0 18px 40px #000}",
    ".zq-sonuc .kupa{font-size:60px;filter:drop-shadow(0 6px 14px #ffb30088)}",
    ".zq-sonuc h3{margin:6px 0;font:900 28px/1.1 Georgia,serif;color:#ffe08a}",
    ".zq-sonuc p{margin:6px 0;color:#dfe6ff}",
    ".zq-buton{display:block;width:100%;min-height:52px;margin-top:10px;border-radius:16px;border:1px solid #f5cf62;background:linear-gradient(145deg,#f7d46b,#c18a1d 55%,#8a5a0c);color:#2b1800;font:900 16px system-ui,sans-serif;cursor:pointer}",
    ".zq-buton.ikinci{border-color:#6a8fe0;background:linear-gradient(145deg,#1d4a8c,#0d2550);color:#fff}",
    ".zq-zorluk{display:flex;flex-direction:column;gap:10px;width:min(100%,420px);margin:18px auto 0}",
    ".zq-zorluk p{text-align:center;color:#dfe6ff;margin:0 0 4px}"
  ].join("\n");

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function karistir(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function cssEkle() {
    if (document.getElementById("zmCss")) return;
    var st = document.createElement("style"); st.id = "zmCss"; st.textContent = CSS; document.head.appendChild(st);
  }

  function html() {
    cssEkle();
    // Üst şerit menu.js'deki ortak .ar-inline-category-head (Strateji Oyunları ile aynı).
    var h = '<div class="zm"><div class="zm-grid">';
    KARTLAR.forEach(function (k) {
      h += '<button type="button" class="zm-kart zm-vitrin ' + k.renk + '" data-launch="' + k.id + '"><span class="zm-res" style="background-image:url(assets/zihin/' + k.resim + '.webp)"></span>' +
        '<span class="zm-yazi"><b>' + esc(k.ad) + "</b><small>" + esc(k.alt) + '</small></span><em class="akv-oyna" aria-hidden="true"></em><u class="akv-alt" aria-hidden="true"><b>🏆</b><s></s></u></button>';
    });
    h += '<div class="zm-kapi" aria-hidden="true"></div></div></div>';
    return h;
  }

  // ---------------------------------------------------------------- soru bankası
  var banka = null;
  function soruBankasi() {
    if (banka) return banka;
    banka = [];
    try {
      var M = typeof milyonerSorulari !== "undefined" ? milyonerSorulari : window.milyonerSorulari;
      Object.keys(M || {}).forEach(function (sev) {
        (M[sev] || []).forEach(function (q, i) {
          if (q && q.soru && q.secenekler && q.secenekler.length === 4 && q.secenekler.indexOf(q.cevap) >= 0) banka.push({ soru: q.soru, secenekler: q.secenekler, cevap: q.cevap, zor: i });
        });
      });
    } catch (e) {}
    return banka;
  }
  var sonSorulan = [];
  function soruSec(adet, minZor, maxZor, iki) {
    var b = soruBankasi().filter(function (q) { return q.zor >= minZor && q.zor <= maxZor && sonSorulan.indexOf(q.soru) < 0; });
    if (b.length < adet) b = soruBankasi().filter(function (q) { return q.zor >= minZor && q.zor <= maxZor; });
    var secim = karistir(b.slice()).slice(0, adet);
    secim.forEach(function (q) { sonSorulan.push(q.soru); });
    if (sonSorulan.length > 400) sonSorulan = sonSorulan.slice(-400);
    return secim.map(function (q) {
      var sec = q.secenekler.slice();
      // sahip 2026-12-16: Hızlı Karar'da her zaman iki şık (doğru + rastgele bir yanlış)
      if (iki) { var yanlis = karistir(sec.filter(function (x) { return x !== q.cevap; })); sec = [q.cevap].concat(yanlis.slice(0, 1)); }
      return { soru: q.soru, secenekler: karistir(sec), cevap: q.cevap };
    });
  }
  function enIyi(k, v) {
    var a = "arenaZm_" + k;
    try { var e = Number(localStorage.getItem(a)) || 0; if (v != null && v > e) { localStorage.setItem(a, String(v)); return v; } return e; } catch (er) { return v || 0; }
  }
  function ses(tur) {
    try { if (localStorage.getItem("arenaSfx") === "off") return; } catch (e) {}
    try { if (window.Arena3D && window.Arena3D.sfx) window.Arena3D.sfx("zihin", tur); } catch (e) {}
  }
  function puanVer(id) { try { if (window.Puan) window.Puan.ekle(id); } catch (e) {} }

  // ---------------------------------------------------------------- oyun ekranı
  var root = null, oyun = null;
  function kur() {
    cssEkle();
    if (root) return;
    root = document.createElement("div"); root.id = "zmOyun"; root.setAttribute("role", "dialog");
    document.body.appendChild(root);
    root.addEventListener("click", tikla);
  }
  function ust(baslik) { return '<div class="zq-ust"><button class="zq-btn-ikon" data-zq="kapat" aria-label="Kapat">✕</button><h2>' + esc(baslik) + '</h2><span style="width:44px"></span></div>'; }
  function kapat() {
    if (oyun) { clearInterval(oyun.tik); clearTimeout(oyun.bekle); }
    oyun = null;
    if (root) root.classList.remove("ac");
    // Zihin Meydanı kategori görünümü altta açık kalır; oraya geri dönülür.
    document.documentElement.classList.add("arena-home-fixed");
  }

  function ac(id) {
    kur();
    if (!soruBankasi().length) return false;
    root.classList.add("ac");
    if (id === "hizliKarar") hizliBaslat();
    else if (window.ArenaZorluk) genelBaslat(window.ArenaZorluk.al("genelKultur") - 1); // zorluk giriş ekranında seçildi (sahip 2026-12-19)
    else genelSecim();
    return true;
  }

  // Hızlı Karar: 8 sn, 3 can
  function ZR(k, a) { return window.ArenaZorluk ? window.ArenaZorluk.k(k, a) : a[1]; }
  function hizliBaslat() {
    oyun = { tur: "hizliKarar", baslik: "Hızlı Karar", resim: "hizli", sorular: soruSec(120, 0, 9, true), i: 0, puan: 0, can: ZR("hizliKarar", [5, 3, 2, 1]), canMax: ZR("hizliKarar", [5, 3, 2, 1]), sure: ZR("hizliKarar", [11000, 8000, 6000, 4500]) };
    soruGoster();
  }
  // Genel Kültür: zorluk seçimi
  function genelSecim() {
    oyun = null;
    root.innerHTML = ust("Genel Kültür") + '<div class="zq-res" style="background-image:url(assets/zihin/genel.webp)"></div>' +
      '<div class="zq-zorluk"><p>Zorluk seç · 10 soru · en iyi: <b>' + enIyi("genelKultur") + "/10</b></p>" +
      '<button class="zq-buton ikinci" data-zq="zorluk" data-z="0">🌱 Kolay</button>' +
      '<button class="zq-buton ikinci" data-zq="zorluk" data-z="1">🔥 Orta</button>' +
      '<button class="zq-buton" data-zq="zorluk" data-z="2">👑 Zor</button></div>';
  }
  function genelBaslat(z) {
    var araliklar = [[0, 4], [5, 9], [10, 14], [12, 14]], a = araliklar[z] || araliklar[0];
    oyun = { tur: "genelKultur", baslik: "Genel Kültür", resim: "genel", sorular: soruSec(10, a[0], a[1]), i: 0, puan: 0, can: -1, sure: 0, z: z };
    soruGoster();
  }

  function soruGoster() {
    var o = oyun; if (!o) return;
    clearInterval(o.tik); clearTimeout(o.bekle);
    if (o.i >= o.sorular.length || o.can === 0) { bitir(); return; }
    var q = o.sorular[o.i], harf = ["A", "B", "C", "D"];
    var cip = o.tur === "hizliKarar"
      ? '<span class="zq-cip">' + "❤️".repeat(o.can) + "🖤".repeat(Math.max(0, (o.canMax || 3) - o.can)) + '</span><span class="zq-cip">⭐ ' + o.puan + '</span><span class="zq-cip">🏆 ' + enIyi("hizliKarar") + "</span>"
      : '<span class="zq-cip">Soru ' + (o.i + 1) + " / " + o.sorular.length + '</span><span class="zq-cip">✅ ' + o.puan + "</span>";
    root.innerHTML = ust(o.baslik) + '<div class="zq-res" style="background-image:url(assets/zihin/' + o.resim + '.webp)"></div>' +
      '<div class="zq-bar">' + cip + "</div>" + (o.sure ? '<div class="zq-sure"><i id="zqSure"></i></div>' : "") +
      '<div class="zq-soru">' + esc(q.soru) + '</div><div class="zq-secenekler">' +
      q.secenekler.map(function (s, k) { return '<button class="zq-sec" data-zq="cevap" data-k="' + k + '"><b>' + harf[k] + ")</b><span>" + esc(s) + "</span></button>"; }).join("") + "</div>";
    if (o.sure) {
      var bas = Date.now(), cubuk = root.querySelector("#zqSure");
      o.tik = setInterval(function () {
        var kalan = Math.max(0, 1 - (Date.now() - bas) / o.sure);
        if (cubuk) cubuk.style.transform = "scaleX(" + kalan + ")";
        if (kalan <= 0) { clearInterval(o.tik); cevapla(-1); }
      }, 50);
    }
  }
  function cevapla(k) {
    var o = oyun; if (!o || o.kilit) return;
    o.kilit = true; clearInterval(o.tik);
    var q = o.sorular[o.i], dogruK = q.secenekler.indexOf(q.cevap), dugmeler = root.querySelectorAll(".zq-sec");
    dugmeler.forEach(function (b) { b.disabled = true; });
    if (dugmeler[dogruK]) dugmeler[dogruK].classList.add("dogru");
    if (k === dogruK) { o.puan++; puanVer(o.tur); ses("success"); }
    else { if (k >= 0 && dugmeler[k]) dugmeler[k].classList.add("yanlis"); if (o.can > 0) o.can--; ses("error"); try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) {} }
    o.bekle = setTimeout(function () { if (oyun !== o) return; o.kilit = false; o.i++; soruGoster(); }, k === dogruK ? 750 : 1500);
  }
  function bitir() {
    var o = oyun; if (!o) return;
    var rekor = enIyi(o.tur), yeni = o.puan > rekor; enIyi(o.tur, o.puan);
    var metin = o.tur === "hizliKarar"
      ? "<p>Doğru cevap: <b>" + o.puan + "</b></p><p>En iyi serin: <b>" + Math.max(rekor, o.puan) + "</b></p>"
      : "<p><b>" + o.puan + " / " + o.sorular.length + "</b> doğru</p><p>En iyi: <b>" + Math.max(rekor, o.puan) + "/10</b></p>";
    root.innerHTML = ust(o.baslik) + '<div class="zq-sonuc"><div class="kupa">' + (yeni ? "🏆" : (o.puan ? "⭐" : "💪")) + "</div><h3>" + (yeni ? "Yeni rekor!" : "Oyun bitti") + "</h3>" + metin +
      '<button class="zq-buton" data-zq="tekrar">🔁 Tekrar oyna</button><button class="zq-buton ikinci" data-zq="kapat">Bilgi Oyunları\'na dön</button></div>';
    if (yeni) ses("win");
  }
  function tikla(e) {
    var b = e.target.closest("[data-zq]"); if (!b) return;
    var a = b.dataset.zq;
    if (a === "kapat") kapat();
    else if (a === "cevap") cevapla(Number(b.dataset.k));
    else if (a === "zorluk") genelBaslat(Number(b.dataset.z));
    else if (a === "tekrar") { var t = oyun && oyun.tur; if (t === "hizliKarar") hizliBaslat(); else if (oyun && oyun.z != null) genelBaslat(oyun.z); else genelSecim(); }
  }

  window.ArenaZihinMeydani = {
    html: html,
    ac: ac,
    kapat: kapat,
    varMi: function (id) { return id === "hizliKarar" || id === "genelKultur"; },
    acikMi: function () { return !!(root && root.classList.contains("ac")); }
  };
})();
