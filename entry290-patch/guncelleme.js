/* ARENA güncelleme kartı (APEX'teki "APEX GÜNCELLEMESİ" kartıyla aynı görünüm):
   lacivert kart, mavi çerçeve, 24px köşe; mavi "İNDİR VE KUR", gri "ŞİMDİ DEĞİL".
   APK içinde açılışta en son sürümü (GitHub Release vN) yüklü sürümle (versionCode) karşılaştırır,
   yenisi varsa kartı kendiliğinden gösterir. Menüdeki "ARENA Güncelle" de bu kartı açar. */
(function (kok) {
  "use strict";
  var APK_ADRES = "https://github.com/FatihKoc81/Arena/releases/latest/download/Arena.apk";
  var SON_SURUM = "https://api.github.com/repos/FatihKoc81/Arena/releases/latest";
  // ARENA Test (ayrı uygulama, sahip 2026-12-20): güncellemeyi kendi "arena-test" sürümünden alır
  if (kok.ARENA_TEST) {
    APK_ADRES = ""; // Test URL selected only from verified release feed
    SON_SURUM = "https://api.github.com/repos/FatihKoc81/Arena/releases/tags/arena-test";
  }
  var ERTELE_ANAHTAR = "arena_guncelleme_ertelendi";
  // github.com'a bağlanılamazsa (bazı ağlarda zaman aşımı) APK GitHub API üzerinden indirilir
  var yedekAdres = "";

  // "v227" → 227; anlaşılmazsa 0
  function surumNo(etiket) {
    var m = /(\d+)/.exec(String(etiket || ""));
    return m ? parseInt(m[1], 10) : 0;
  }
  // yeni etiketler v1.0.N; karşılaştırma sürüm notundaki versionCode ile (eski vN etiketlerinde etiketteki sayı)
  function kodu(etiket, not) {
    var m = /versionCode=(\d+)/.exec(String(not || ""));
    if (m) return parseInt(m[1], 10);
    return /^v?\d+$/.test(String(etiket || "")) ? surumNo(etiket) : 0;
  }
  function yeniMi(son, yuklu) {
    return surumNo(son) > 0 && surumNo(yuklu) > 0 && surumNo(son) > surumNo(yuklu);
  }
  function metin(surum) {
    return surum ? (kok.ARENA_TEST ? "ARENA Test " : "ARENA ") + surum + " sürümü indirilsin ve kurulsun mu?"
                 : "ARENA'nın en son sürümü indirilsin ve kurulsun mu?";
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { surumNo: surumNo, yeniMi: yeniMi, metin: metin, kodu: kodu };
  }
  if (!kok.document || !kok.document.createElement) return;
  var document = kok.document;

  var CSS =
    "#arGuncKatman{position:fixed;inset:0;z-index:300000;display:none;align-items:center;justify-content:center;" +
    "padding:20px;background:#000a}" +
    "#arGuncKatman.acik{display:flex}" +
    "#arGuncKart{box-sizing:border-box;width:min(400px,100%);padding:26px 22px 22px;border:2px solid #2f7be5;" +
    "border-radius:24px;background:#0b1528;box-shadow:0 18px 48px #000c;color:#c9d3e6;" +
    "font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
    "#arGuncKart h2{margin:0 0 12px;color:#fff;font-size:21px;font-weight:900;letter-spacing:.3px}" +
    "#arGuncKart p{margin:0 0 22px;font-size:16px;line-height:1.45;color:#c9d3e6}" +
    "#arGuncKart button{display:block;width:100%;min-height:54px;margin:0;border-radius:18px;background:transparent;" +
    "font:800 16px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;letter-spacing:.4px;cursor:pointer}" +
    "#arGuncKart .ar-gunc-kur{border:2px solid #2f7be5;color:#4ea0ff}" +
    "#arGuncKart .ar-gunc-sonra{margin-top:12px;border:2px solid #4d5a70;color:#c9d3e6}" +
    "#arGuncKart button:active{transform:scale(.985);background:#ffffff0d}" +
    "#arGuncKart button[disabled]{opacity:.85}" +
    "#arGuncKart .ar-gunc-cubuk{display:none;height:8px;margin:-8px 0 18px;border-radius:99px;background:#1b2a47;overflow:hidden}" +
    "#arGuncKart .ar-gunc-cubuk.acik{display:block}" +
    "#arGuncKart .ar-gunc-cubuk i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#2f7be5,#4ea0ff);transition:width .25s}";

  var katman = null, sonEtiket = "";
  function kur() {
    if (katman) return;
    var s = document.createElement("style"); s.id = "arGuncStil"; s.textContent = CSS;
    document.head.appendChild(s);
    katman = document.createElement("div"); katman.id = "arGuncKatman";
    katman.innerHTML =
      '<div id="arGuncKart" role="dialog" aria-modal="true" aria-labelledby="arGuncBaslik">' +
      '<h2 id="arGuncBaslik">ARENA GÜNCELLEMESİ</h2><p id="arGuncMetin"></p>' +
      '<div class="ar-gunc-cubuk" aria-hidden="true"><i></i></div>' +
      '<button type="button" class="ar-gunc-kur">İNDİR VE KUR</button>' +
      '<button type="button" class="ar-gunc-sonra">ŞİMDİ DEĞİL</button></div>';
    document.body.appendChild(katman);
    katman.addEventListener("click", function (e) {
      if (e.target === katman || e.target.closest(".ar-gunc-sonra")) { ertele(); kapat(); return; }
      var kb = e.target.closest(".ar-gunc-kur");
      if (kb) { if (kb.textContent === "KUR") kurTekrar(kb); else indir(kb); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") kapat(); });
  }
  function kapat() { if (katman) katman.classList.remove("acik"); }
  function ertele() { try { if (sonEtiket) localStorage.setItem(ERTELE_ANAHTAR, sonEtiket); } catch (e) {} }
  function goster(etiket) {
    kur();
    sonEtiket = etiket || "";
    var b = katman.querySelector(".ar-gunc-kur");
    b.disabled = false; b.textContent = "İNDİR VE KUR";
    cubuk(null);
    document.getElementById("arGuncMetin").textContent = metin(etiket);
    katman.classList.add("acik");
  }

  function eklenti() {
    var C = kok.Capacitor;
    return C && C.Plugins && C.Plugins.ArenaUpdater &&
      typeof C.Plugins.ArenaUpdater.startDownload === "function" ? C.Plugins.ArenaUpdater : null;
  }
  function yaziYaz(m) { document.getElementById("arGuncMetin").textContent = m; }
  function cubuk(yuzde) {
    var c = katman.querySelector(".ar-gunc-cubuk");
    c.classList.toggle("acik", yuzde !== null);
    c.firstChild.style.width = (yuzde === null ? 0 : Math.max(0, Math.min(100, yuzde))) + "%";
  }
  var izinBekliyor = false, dinleyici = null;
  // F-TRADE gibi: uygulama içinde %0→%100 indir, bitince kurulum ekranını aç
  function indir(btn) {
    if(kok.ARENA_TEST===true){ if(!APK_ADRES || btn.disabled)return; kapat(); kok.location.assign(APK_ADRES); return; }
    var up = eklenti();
    if (!up) { kapat(); kok.location.assign(APK_ADRES); return; }
    btn.disabled = true;
    if (typeof up.downloadAndInstall !== "function") { // eski APK: indirme yöneticisi
      btn.textContent = "İNDİRİLİYOR…";
      up.startDownload({ url: APK_ADRES }).then(function () {
        yaziYaz("Yeni APK indiriliyor. İndirme bitince Android bildirimine dokunup kurulumu onaylayın.");
        setTimeout(kapat, 3500);
      }).catch(hata);
      return;
    }
    btn.textContent = "İNDİRİLİYOR %0"; cubuk(0); yaziYaz("ARENA indiriliyor, uygulamadan çıkma.");
    try {
      if (dinleyici && dinleyici.remove) dinleyici.remove();
      var d = up.addListener("guncellemeIlerleme", function (e) {
        var y = e && e.yuzde;
        if (y >= 0) { btn.textContent = "İNDİRİLİYOR %" + y; cubuk(y); }
        else btn.textContent = "İNDİRİLİYOR… " + Math.round(((e && e.inen) || 0) / 1048576) + " MB";
      });
      Promise.resolve(d).then(function (x) { dinleyici = x; });
    } catch (e) {}
    up.downloadAndInstall({ url: APK_ADRES, yedekler: yedekAdres ? [yedekAdres] : [] }).then(function (r) {
      cubuk(100);
      if (r && r.durum === "izin") {
        izinBekliyor = true;
        btn.disabled = false; btn.textContent = "KUR";
        yaziYaz("İndirme tamam (%100). Açılan ekranda \"Bu kaynaktan izin ver\"i aç ve geri dön; kurulum kendiliğinden başlar.");
      } else {
        btn.disabled = false; btn.textContent = "KUR";
        yaziYaz("İndirme tamam (%100). Kurulum ekranında \"Güncelle\"ye dokun.");
      }
    }).catch(hata);
    function hata(err) {
      btn.disabled = false; btn.textContent = "İNDİR VE KUR"; cubuk(null);
      var m = String(err && err.message ? err.message : err);
      yaziYaz(/failed to connect|timed? ?out|unable to resolve|zaman/i.test(m)
        ? "GitHub'a bağlanılamadı (ağ yanıt vermedi). İnternet bağlantını kontrol et ya da Wi-Fi yerine mobil veriyle tekrar \"İNDİR VE KUR\"a dokun."
        : "Güncelleme başlatılamadı: " + m);
    }
  }
  // KUR: indirilen dosyayı yeniden indirmeden kur
  function kurTekrar(btn) {
    var up = eklenti();
    if (!up || typeof up.installDownloaded !== "function") return indir(btn);
    up.installDownloaded().then(function (r) {
      if (r && r.durum === "izin") { izinBekliyor = true; yaziYaz("Önce \"Bu kaynaktan izin ver\"i aç, sonra geri dön."); }
      else izinBekliyor = false;
    }).catch(function () { indir(btn); });
  }
  // İzin ekranından dönünce kurulumu kendiliğinden başlat
  document.addEventListener("visibilitychange", function () {
    if (document.hidden || !izinBekliyor || !katman) return;
    izinBekliyor = false;
    setTimeout(function () { kurTekrar(katman.querySelector(".ar-gunc-kur")); }, 400);
  });

  function sonSurum() {
    return fetch(SON_SURUM, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { var t = String(j.tag_name || "");
        (j.assets || []).forEach(function (a) { if (/\.apk$/i.test(a.name || "") && a.id) yedekAdres = "https://api.github.com/repos/FatihKoc81/Arena/releases/assets/" + a.id; });
        return { etiket: t, kod: kodu(t, j.body) }; });
  }
  function yukluSurum() {
    var C = kok.Capacitor, App = C && C.Plugins && C.Plugins.App;
    if (!App || typeof App.getInfo !== "function") return Promise.resolve("");
    return App.getInfo().then(function (i) { return String((i && i.build) || ""); }).catch(function () { return ""; });
  }

  // Test package update channel: never route to production or older APKs.
  if (kok.ARENA_TEST === true) {
    var TEST_LIST = "https://api.github.com/repos/FatihKoc81/ARENA/releases?per_page=100";
    var TEST_ROOT = "https://github.com/FatihKoc81/ARENA/releases/download/";
    var TEST_SIGNER = "3d3a3b511a1fff42b148b98ab5bdc31feb58a93e";
    function testSec(releases, installed) {
      if (!Array.isArray(releases) || !Number.isSafeInteger(installed) || installed <= 0) throw Error("Sürüm bilgisi alınamadı.");
      var candidates = releases.map(function (j) {
        var tag = String(j.tag_name || ""), body = String(j.body || "");
        if (j.draft || !j.prerelease || !/^arena-test-[a-z0-9-]+-\d+$/.test(tag)) return null;
        var m = /^versionCode=(\d+)$/m.exec(body), v = /^versionName=(1\.0\.\d+)$/m.exec(body), sum = /^sha256=([a-f0-9]{64})$/m.exec(body);
        if (!m || !v || !sum || !/^testPackage=com\.fatihkoc\.arena\.mobile\.test$/m.test(body) ||
            body.split("\n").indexOf("signerSHA1=" + TEST_SIGNER) < 0) return null;
        var code = Number(m[1]), url = TEST_ROOT + tag + "/ArenaTest.apk";
        var assets = (j.assets || []).filter(function (a) { return a.name === "ArenaTest.apk" && a.state === "uploaded" && String(a.browser_download_url).toLowerCase() === url.toLowerCase() &&
            (!a.digest || a.digest === "sha256:" + sum[1]); });
        if (!Number.isSafeInteger(code) || code <= installed || assets.length !== 1) return null;
        return { kod: code, surum: v[1], url: url };
      }).filter(Boolean).sort(function (a,b) { return b.kod-a.kod; });
      return candidates[0] || null;
    }
    // Embedded code pinned by this build's signed AndroidManifest and CI badging;
    // native App.getInfo remains the preferred source. Repack workflows must
    // advance this value with versionCode, just like the manifest.
    var TEST_BUILD = 1451;
    function testYukluSurum() {
      var C=kok.Capacitor;
      if(!C || !C.isNativePlatform || !C.isNativePlatform()) return Promise.reject(Error("Test APK gerekli."));
      var app=C.Plugins&&C.Plugins.App;
      if(!app || typeof app.getInfo!=="function")return Promise.resolve(TEST_BUILD);
      return Promise.race([
        Promise.resolve().then(function(){return app.getInfo();}).catch(function(){return null;}),
        new Promise(function(resolve){setTimeout(function(){resolve(null);},3000);})
      ]).then(function(i){
        if(i&&i.id&&i.id!=="com.fatihkoc.arena.mobile.test")throw Error("Yanlış uygulama paketi.");
        var n=Number(i&&i.build);
        return Number.isSafeInteger(n)&&n>0?Math.max(n,TEST_BUILD):TEST_BUILD;
      });
    }
    var request = 0;
    kok.arenaGuncellemeKarti = function () {
      var token = ++request;
      goster(""); APK_ADRES = ""; yedekAdres = "";
      var b = katman.querySelector(".ar-gunc-kur");
      b.disabled=true; b.removeAttribute("data-test-apk");
      yaziYaz("ARENA Test güncellemesi kontrol ediliyor…");
      return Promise.all([
        kok.fetch(TEST_LIST, {headers:{Accept:"application/vnd.github+json"},cache:"no-store"}).then(function(r){if(!r.ok)throw Error("HTTP "+r.status);return r.json();}),
        testYukluSurum()
      ]).then(function(s) {
        if (token!==request || !katman.classList.contains("acik")) return;
        var latest=testSec(s[0],Number(s[1]));
        if (!latest) { b.disabled=true; b.textContent="GÜNCEL"; yaziYaz("ARENA Test için daha yeni doğrulanmış sürüm yok."); return; }
        APK_ADRES=latest.url;
        b.setAttribute("data-test-apk",APK_ADRES);
        b.disabled=false; b.textContent="İNDİR VE KUR";
        yaziYaz("ARENA Test "+latest.surum+" sürümü hazır. İndirip Android kurulum ekranında Güncelle'ye dokun.");
      }).catch(function() {
        if(token!==request || !katman.classList.contains("acik"))return;
        APK_ADRES=""; b.removeAttribute("data-test-apk"); b.disabled=true; b.textContent="İNDİR VE KUR";
        yaziYaz("Test güncellemesi kontrol edilemedi. Kapatıp tekrar dene.");
      });
    };
    return;
  }

  // Google Play sürümü (window.ARENA_PLAY, tools/play-hazirla.js ekler): APK indirilmez, güncelleme Play'den gelir
  if (kok.ARENA_PLAY) {
    kok.arenaGuncellemeKarti = function () {
      kok.location.assign("https://play.google.com/store/apps/details?id=com.fatihkoc.arena.mobile");
    };
    return;
  }

  // Menüden: en son sürümü yazarak kartı aç (sürüm alınamazsa genel metinle)
  kok.arenaGuncellemeKarti = function () {
    goster("");
    sonSurum().then(function (x) { var t = x.etiket;
      if (katman && katman.classList.contains("acik") && !sonEtiket) {
        sonEtiket = t; document.getElementById("arGuncMetin").textContent = metin(t);
      }
    }).catch(function () {});
  };

  // APK açılışı: yeni sürüm varsa ve kullanıcı bu sürümü "Şimdi değil" ile ertelemediyse kartı göster
  function otomatikKontrol() {
    if (!eklenti()) return;
    Promise.all([sonSurum(), yukluSurum()]).then(function (s) {
      var son = s[0].etiket, yuklu = s[1], ertelenen = "";
      try { ertelenen = localStorage.getItem(ERTELE_ANAHTAR) || ""; } catch (e) {}
      if (yeniMi("v" + s[0].kod, yuklu) && ertelenen !== son) goster(son);
    }).catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(otomatikKontrol, 2500); });
  else setTimeout(otomatikKontrol, 2500);
})(typeof window !== "undefined" ? window : globalThis);
