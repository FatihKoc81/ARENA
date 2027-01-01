// ekonomi.js: altın, premium, kullanıcı adı, reklam, mağaza ve diyalog penceresi. Tüm oyunlar bunu ortak kullanır.
// index.html'de oyun script'lerinden ÖNCE yüklenmelidir: <script src="ekonomi.js"></script>
(function () {
  var TEST = false;         // ÜRETİM GÜVENLİĞİ: test reklamı ve ücretsiz sahte satın alma kapalı.
  var ODUL_ALTIN = 30;      // mağazada reklam izleyince kazanılan altın
  var URUNLER = [           // fiyatlar örnektir
    { id: "altin100", t: "🪙 100 Altın", f: "₺29,99", n: 100 },
    { id: "altin550", t: "🪙 550 Altın", f: "₺129,99", n: 550 },
    { id: "altin1200", t: "🪙 1.200 Altın", f: "₺249,99", n: 1200 }
  ];
  // Google Play sürümünde ödeme bağlanana kadar (window.cemberSatinAl) satış düğmeleri hiç gösterilmez
  function satisAcik() { return !window.ARENA_PLAY; }
  var PREMIUM_URUN = { id: "premium", t: "👑 Premium Üyelik", f: "₺79,99/ay" };

  // Aynı alan adında birden fazla uygulama varsa (firtina/, arena/) kayıtlar ayrı tutulur
  var UYG = location.pathname.replace(/[^\/]*$/, "").replace(/[^a-z0-9]/gi, "").slice(0, 24);
  var altin = 100, premium = false, kullanici = "Oyuncu" + (1000 + Math.floor(Math.random() * 9000));
  try {
    var ga = localStorage.getItem(UYG + "cemberAltin"); if (ga !== null) altin = Math.max(0, parseInt(ga, 10) || 0);
    premium = !window.ARENA_PLAY && localStorage.getItem(UYG + "cemberPremium") === "1";
    var gu = localStorage.getItem(UYG + "cemberAd"); if (gu) kullanici = gu; else localStorage.setItem(UYG + "cemberAd", kullanici);
  } catch (e) {}

  var css = document.createElement("style");
  css.textContent =
    ".ek-ov{position:fixed;left:0;top:0;right:0;bottom:0;z-index:100000;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.6);font-family:system-ui,sans-serif}" +
    ".ek-ov.show{display:flex}" +
    ".ek-ov.ek-ad{z-index:100001;background:#000;flex-direction:column;color:#fff;text-align:center}" +
    ".ek-dlg{width:min(92%,420px);max-height:92vh;overflow:auto;background:linear-gradient(#fdf3d8,#fbeabc);border:2px solid #e3c04a;border-radius:20px;padding:18px 16px 16px;box-sizing:border-box;text-align:center;color:#5a3a12}" +
    ".ek-dlg h3{margin:4px 0 12px;font-size:24px;font-weight:800;color:#5a3a12}" +
    ".ek-msg{font-size:17px;font-weight:600;line-height:1.35}" +
    ".ek-opt{all:unset;display:block;box-sizing:border-box;width:100%;margin-top:10px;padding:14px 10px;border-radius:14px;font:800 17px system-ui,sans-serif;color:#fff;background:#2fb81a;box-shadow:0 3px 0 #17780a;text-align:center;cursor:pointer}" +
    ".ek-opt.gri{background:#8a8f99;box-shadow:0 3px 0 #5f636b}" +
    ".ek-opt.alt{background:#e0892b;box-shadow:0 3px 0 #a8641a}" +
    ".ek-opt[disabled]{opacity:.5}" +
    ".ek-chip{display:inline-block;background:rgba(0,0,0,.28);border-radius:999px;padding:2px 10px;margin-right:8px;font-size:15px}" +
    ".ek-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;box-sizing:border-box;padding:0 12px 12px;flex:none}" +
    ".ek-bar.in{padding:0;margin-top:12px}" +
    ".ek-bp{all:unset;display:block;box-sizing:border-box;background:rgba(10,24,64,.72);border:2px solid rgba(255,255,255,.35);border-radius:999px;padding:7px 12px;font:700 15px/1.2 system-ui,sans-serif;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;cursor:pointer}" +
    "div.ek-bp{cursor:default}" +
    ".ek-bp.ad{flex:1 1 auto;max-width:42%}" +
    ".ek-bp.g{border-color:#ffb300;color:#ffe27a}" +
    ".ek-bar.az .ek-bp{flex:1 1 0;max-width:none;text-align:center}" +
    ".ek-bar.az .ek-bp.ad{max-width:none}" +
    ".ek-dock{position:fixed;left:0;right:0;bottom:62px;z-index:50;display:none;gap:6px;box-sizing:border-box;padding:0 12px}" +
    ".ek-dock.show{display:flex}" +
    ".ek-dk{all:unset;box-sizing:border-box;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:6px 3px;background:rgba(10,24,64,.85);border:2px solid rgba(255,255,255,.3);border-radius:14px;color:#fff;font-family:system-ui,sans-serif;text-align:center;cursor:pointer}" +
    ".ek-dk b{display:block;max-width:100%;font-size:14px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".ek-dk i{display:block;max-width:100%;font-style:normal;font-size:10.5px;font-weight:600;opacity:.8;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".ek-dk.g{border-color:#ffb300;color:#ffe27a}" +
    ".ek-dk.p.on{border-color:#c79bff;color:#e6d2ff}" +
    "div.ek-dk{cursor:default}";
  document.head.appendChild(css);

  var ov = null, adEl = null, adT = null, barlar = [], docklar = [];
  function mk(c) { var d = document.createElement("div"); d.className = c; document.body.appendChild(d); return d; }
  function ensure() { if (!ov) { ov = mk("ek-ov"); adEl = mk("ek-ov ek-ad"); } }

  // Diyalog: ops = [{t:"metin" | h:"html", c:"gri"|"alt", f:fn}]. Düğmeye basılınca pencere kapanır, sonra f çalışır.
  var SOR_KILIT = 700;
  function sor(baslik, mesaj, ops) {
    ensure();
    var acilis = Date.now();
    ov.innerHTML = '<div class="ek-dlg"><h3></h3><div class="ek-msg"></div><div class="ek-o"></div></div>';
    ov.querySelector("h3").textContent = baslik;
    ov.querySelector(".ek-msg").innerHTML = mesaj;
    // uzun yazı pencereyi taşırıp kaydırmasın: yazı uzadıkça küçülür
    var mEl = ov.querySelector(".ek-msg"), uz = mEl.textContent.length;
    if (uz > 70) { mEl.style.fontSize = uz > 120 ? "13.5px" : uz > 95 ? "14.5px" : "15.5px"; mEl.style.lineHeight = "1.25"; }
    var kap = ov.querySelector(".ek-o");
    ops.forEach(function (o) {
      var b = document.createElement("button");
      b.className = "ek-opt " + (o.c || "");
      if (o.h) b.innerHTML = o.h; else b.textContent = o.t;
      // Pencere açıldıktan hemen sonraki dokunuş sayılmaz: cevap şıkkına basan parmak yanlışlıkla
      // "reklam izle" düğmesine basmasın (geri tuşunun yaptığı programlı tıklama etkilenmez).
      b.onclick = function (e) { if (e && e.isTrusted && Date.now() - acilis < SOR_KILIT) return; ov.classList.remove("show"); o.f(); };
      kap.appendChild(b);
    });
    ov.classList.add("show");
  }
  function sorKapat() { if (ov) ov.classList.remove("show"); }
  // GERİ TUŞU: açık pencereyi kapatır. true = bir şey kapandı / geri tuşu yutuldu.
  // Pencerede Vazgeç/Tamam/Kapat/İptal düğmesi varsa ona basılmış sayılır (kendi iptal işlevi çalışır).
  function geriKapat() {
    if (adEl && adEl.classList.contains("show")) return true; // test reklamı: kendi düğmesiyle kapanır
    if (!ov || !ov.classList.contains("show")) return false;
    var bt = Array.prototype.slice.call(ov.querySelectorAll(".ek-opt")).filter(function (b) { return /^(Vazgeç|Tamam|Kapat|İptal)$/.test(b.textContent.trim()); })[0];
    if (bt) { bt.click(); return true; }
    ov.classList.remove("show"); return true; // kararlı pencere (Canın bitti vb.): sadece kapat
  }
  function adKapat() { if (adT) { clearInterval(adT); adT = null; } if (adEl) adEl.classList.remove("show"); }
  function kapat() { sorKapat(); adKapat(); }

  // REKLAM: tur "gecis" (ara reklam) veya "odul" (ödüllü). cb(true) = reklam tamamlandı.
  // Gerçek reklam: window.cemberReklam(tur, cb) (APK'daki ads.js). Yoksa ve TEST açıksa 5 sn'lik test ekranı.
  // Geçiş reklamı sıklık sınırı (2026-12-17, rakip yorumlarındaki ana şikâyet): uygulama açıldıktan sonraki
  // ilk GECIS_ILK ms içinde ve bir önceki geçiş reklamından sonraki GECIS_ARA ms içinde geçiş reklamı gösterilmez.
  var GECIS_ILK = 90 * 1000, GECIS_ARA = 3 * 60 * 1000, acilisT = Date.now();
  function gecisSerbest(simdi) {
    var son = 0; try { son = parseInt(localStorage.getItem(UYG + "sonGecisReklam"), 10) || 0; } catch (e) {}
    if (son > simdi) son = 0; // saat geri alındıysa kilitlenmesin
    return simdi - acilisT >= GECIS_ILK && simdi - son >= GECIS_ARA;
  }
  function reklam(tur, cb) {
    if ((window.ARENA_PLAY ? !!window.ArenaBillingMarket?.adFree() : premium) && tur === "gecis") { cb(true); return; } // Premium: ara reklam yok
    if (tur === "gecis") {
      var simdi = Date.now();
      if (!gecisSerbest(simdi)) { cb(true); return; }
      try { localStorage.setItem(UYG + "sonGecisReklam", String(simdi)); } catch (e) {}
    }
    if (typeof window.cemberReklam === "function") { window.cemberReklam(tur, cb); return; }
    if (!TEST) { cb(tur === "gecis"); return; }
    ensure();
    var odul = tur === "odul", sn = 5;
    adEl.innerHTML = '<div style="font-size:13px;opacity:.6;letter-spacing:2px">REKLAM · TEST</div><div style="font-size:24px;font-weight:800;margin:16px 0 8px;padding:0 20px">Gerçek reklam buraya gelecek</div><div class="ek-s" style="font-size:54px;font-weight:800;margin:10px 0 24px"></div><button class="ek-opt gri ek-b" style="width:min(80%,300px)"></button>';
    adEl.classList.add("show");
    var s = adEl.querySelector(".ek-s"), b = adEl.querySelector(".ek-b");
    var yaz = function () {
      s.textContent = sn > 0 ? sn : "✓";
      b.textContent = sn > 0 ? (odul ? "Vazgeç" : "Bekleniyor…") : (odul ? "Ödülü al" : "Kapat");
      if (sn > 0 && !odul) b.setAttribute("disabled", ""); else b.removeAttribute("disabled");
    };
    if (adT) clearInterval(adT);
    adT = setInterval(function () { sn--; if (sn <= 0) { sn = 0; clearInterval(adT); adT = null; } yaz(); }, 1000);
    yaz();
    b.onclick = function () { if (sn > 0 && !odul) return; var ok = sn <= 0; adKapat(); cb(ok); };
  }

  // Elmas (sahip 2026-12-16 "Elmas da ekle"): Görevler ve Kasa'dan kazanılır, Kasa'da altına bozdurulur. Cihazda saklanır.
  var elmas = 10;
  try { var ge = localStorage.getItem(UYG + "arenaElmas"); if (ge !== null) elmas = Math.max(0, parseInt(ge, 10) || 0); else localStorage.setItem(UYG + "arenaElmas", elmas); } catch (e) {}
  function elmasEkle(n) {
    elmas = Math.max(0, elmas + n);
    try { localStorage.setItem(UYG + "arenaElmas", elmas); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("arena:elmas", { detail: { elmas: elmas } })); } catch (e) {}
  }
  var BOZ_ELMAS = 5, BOZ_ALTIN = 250; // salon-lobi.js Kasa ile aynı kur
  function bozdur() { if (elmas < BOZ_ELMAS) return false; elmasEkle(-BOZ_ELMAS); ekle(BOZ_ALTIN); return true; }
  function ekle(n) {
    altin = Math.max(0, altin + n);
    try { localStorage.setItem(UYG + "cemberAltin", altin); } catch (e) {}
    barYaz();
  }
  function satinAl(urun, ok) {
    if(window.ARENA_PLAY){if(window.ArenaBillingMarket?.available())window.ArenaBillingMarket.open(null);else dukkan(null,"Google Play satın alma şu anda kapalı.");return;}
    var bitir = function (b) { if (b) ok(); else dukkan(null, "Satın alma tamamlanmadı"); };
    if (typeof window.cemberSatinAl === "function") window.cemberSatinAl(urun.id, bitir); // gerçek ödeme: bunu bağla
    else dukkan(null, "Güvenli mağaza ödemesi henüz bağlanmadı. Ödeme alınmadı ve altın eklenmedi.");
  }
  function dukkan(geri, not) {
    var ops = [{ t: "📺 Google TEST reklamını göster · ödül yok", f: function () {
      if(window.arenaVisibleSampleTest){void window.arenaVisibleSampleTest().finally(function(){dukkan(geri);});}
      else dukkan(geri,"Google TEST reklamı bu platformda kullanılamıyor.");
    } }];
    // Elmas bozdurma (Kasa ile aynı kur): satın alma kapalıyken de market dolu ve işe yarar olsun
    ops.push({ t: "💎 " + BOZ_ELMAS + " elmas → 🪙 " + BOZ_ALTIN + " altın", c: elmas >= BOZ_ELMAS ? "" : "gri", f: function () {
      var r = bozdur(); dukkan(geri, r ? "+" + BOZ_ALTIN + " 🪙 eklendi" : "Yeterli elmas yok (💎 " + elmas + "/" + BOZ_ELMAS + ")");
    } });
    if (satisAcik()) URUNLER.forEach(function (u) {
      ops.push({ t: u.t + " · " + u.f, f: function () { satinAl(u, function () { ekle(u.n); dukkan(geri, "+" + u.n + " 🪙 eklendi"); }); } });
    });
    if (!premium && satisAcik()) ops.push({ t: PREMIUM_URUN.t + " · " + PREMIUM_URUN.f, c: "alt", f: function () {
      satinAl(PREMIUM_URUN, function () {
        premium = true; try { localStorage.setItem(UYG + "cemberPremium", "1"); } catch (e) {}
        barYaz(); dukkan(geri, "👑 Premium aktif!");
      });
    } });
    if(window.ARENA_CLOSED_BUILD){ops.push({t:"🛒 Market ürünleri · Önizleme",f:function(){var rows=["1.000 altın","3.000 altın","7.500 altın","20.000 altın","20 elmas","60 elmas","150 elmas","400 elmas","5 devam hakkı","15 devam hakkı","Premium","Ultra"];var html="<b>Ürün önizlemesi. Satın alma kapalı.</b><div style=\"max-height:42vh;overflow-y:auto;text-align:left\">"+rows.map(function(v){return "<div style=\"padding:5px;border-bottom:1px solid #455168\">"+v+" · Etkin değil</div>";}).join("")+"</div><p>Fiyatlar ve satın alma ancak Google Play doğrulamasıyla etkinleşir. Ultra sesli sohbet henüz kapalı.</p>";sor("Market ürünleri",html,[{t:"Kapat",c:"gri",f:function(){dukkan(geri);}}]);}});}
    // Separate authoritative Play paid wallet; never add purchased funds to the local game balance.
    if(window.ARENA_PLAY && window.ArenaBillingMarket?.available()) {
      ops.push({t:window.ArenaBillingMarket.label(),f:function(){window.ArenaBillingMarket.open(geri);}});
    }
    ops.push({ t: "Kapat", c: "gri", f: function () { if (geri) geri(); } });
    sor("Market 🏪", (not ? "<b>" + not + "</b><br>" : "") + "Bakiyen: 🪙 " + altin + " · 💎 " + elmas + (premium ? "<br>👑 Premium: ara reklam yok" : satisAcik() ? "<br>👑 Premium ile ara reklamsız oyna" : ""), ops);
  }

  // Alt çubuk: kullanıcı adı, altın, (isteğe bağlı) üçüncü bilgi. cls "in": kart içi (boşluksuz)
  function adDegistir() {
    // Firebase kurulu ise hesap/kullanıcı adı penceresi açılır (hesap.js)
    if (window.Hesap && window.Hesap.ac) { window.Hesap.ac(); return; }
    var v = null;
    try { v = prompt("Kullanıcı adın:", kullanici); } catch (e) {}
    v = (v || "").replace(/[<>&"]/g, "").trim().slice(0, 18);
    if (!v) return;
    adAyarla(v);
  }
  function adAyarla(v) {
    kullanici = v;
    try { localStorage.setItem(UYG + "cemberAd", kullanici); } catch (e) {}
    barYaz();
    if (typeof window.onEkonomiAd === "function") { try { window.onEkonomiAd(kullanici); } catch (e) {} } // arena.js: sıralamadaki adı güncelle
  }
  function yaz1(o) {
    var g = !o.az; // az: altın bu çubukta gösterilmez (alt bölümde ayrı gösterilir)
    o.el.innerHTML = '<button class="ek-bp ad"></button>' + (g ? '<button class="ek-bp g"></button>' : "") + (o.fn ? '<div class="ek-bp"></div>' : "");
    var bt = o.el.querySelectorAll("button");
    bt[0].textContent = "👤 " + kullanici + (premium ? " 👑" : ""); bt[0].onclick = adDegistir;
    if (g) { bt[1].textContent = "🪙 " + altin + " ＋"; bt[1].onclick = function () { dukkan(); }; }
    if (o.fn) o.el.querySelector("div.ek-bp").textContent = o.fn();
  }
  function barYaz() { barlar.forEach(yaz1); docklar.forEach(dockYaz); }
  function bar(parent, fn, cls, az) {
    var el = document.createElement("div"); el.className = "ek-bar " + (cls || "") + (az ? " az" : "");
    parent.appendChild(el);
    var o = { el: el, fn: fn, az: !!az }; barlar.push(o); yaz1(o);
    return el;
  }

  // Alt bölüm (ekranın altına sabit): altın + satın alma, premium, puan. el görünürken açılır.
  function premiumTikla() {
    if(window.ARENA_PLAY){if(window.ArenaBillingMarket?.available())window.ArenaBillingMarket.open(null);else sor("Premium","Google Play satın alma şu anda kapalı.",[{t:"Tamam",f:function(){}}]);return;}
    var tamam = [{ t: "Tamam", c: "gri", f: function () {} }];
    if (premium) { sor("👑 Premium", "Premium üyeliğin aktif: ara reklam yok.", tamam); return; }
    satinAl(PREMIUM_URUN, function () {
      premium = true; try { localStorage.setItem(UYG + "cemberPremium", "1"); } catch (e) {}
      barYaz(); sor("👑 Premium aktif!", "Ara reklamlar artık kapalı.", tamam);
    });
  }
  function dockYaz(o) {
    var b = o.el.querySelectorAll(".ek-dk");
    b[0].firstChild.textContent = "👤 " + kullanici; b[0].lastChild.textContent = o.sev ? o.sev() : "Adın";
    b[1].firstChild.textContent = "🪙 " + altin;
    var verifiedPremium=window.ARENA_PLAY?!!window.ArenaBillingMarket?.adFree():premium;
    b[2].firstChild.textContent = "👑"; b[2].lastChild.textContent = verifiedPremium ? "Premium ✓" : "Premium";
    b[2].classList.toggle("on", verifiedPremium);
    if (!satisAcik()) { b[1].lastChild.textContent = "Altın Kazan"; b[2].style.display=verifiedPremium||window.ArenaBillingMarket?.available()?"":"none"; }
    b[3].firstChild.textContent = "⭐ " + (o.puan ? o.puan() : 0).toLocaleString("tr-TR");
    b[3].lastChild.textContent = o.etiket ? o.etiket() : "Puan"; // örn. "Puan · #7" (sıralama)
  }
  // Ana sayfanın altı: ad + seviye, altın (satın alma), premium, puan. izle görünürken açılır.
  function dock(izle, puanFn, seviyeFn, etiketFn) {
    var el = document.createElement("div"); el.className = "ek-dock";
    el.innerHTML = '<button class="ek-dk"><b></b><i></i></button>' +
      '<button class="ek-dk g"><b></b><i>Altın Al</i></button>' +
      '<button class="ek-dk p"><b></b><i></i></button>' +
      '<button class="ek-dk s"><b></b><i>Puan</i></button>';
    document.body.appendChild(el);
    var bt = el.querySelectorAll("button");
    bt[0].onclick = adDegistir;
    bt[1].onclick = function () { dukkan(); };
    bt[2].onclick = premiumTikla;
    bt[3].onclick = function () { if (window.Arena && window.Arena.ac) window.Arena.ac("siralama"); }; // puan kutusu: sıralama ekranı
    var o = { el: el, puan: puanFn, sev: seviyeFn, etiket: etiketFn }; docklar.push(o); dockYaz(o);
    function g() { el.classList.toggle("show", !izle.classList.contains("hidden")); }
    new MutationObserver(g).observe(izle, { attributes: true, attributeFilter: ["class"] });
    g();
    return el;
  }

  window.Ekonomi = {
    UYG: UYG, reklam: reklam, sor: sor, sorKapat: sorKapat, geriKapat: geriKapat, kapat: kapat, dukkan: dukkan, ekle: ekle,
    ad: function () { return kullanici; }, adAyarla: adAyarla,
    altin: function () { return altin; }, elmas: function () { return elmas; }, elmasEkle: elmasEkle, bozdur: bozdur, premium: function () { return premium; }, bar: bar, dock: dock, barYaz: barYaz
  };

  // hesap.js (e-posta hesabı + benzersiz kullanıcı adı) sayfa yüklenince, arena.js'den SONRA eklenir
  function hesapYukle() { var sc = document.createElement("script"); sc.src = "hesap.js?v=20261218-sahipaltin"; document.head.appendChild(sc); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hesapYukle); else hesapYukle();
})();
