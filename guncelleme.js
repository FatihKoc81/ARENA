/* ARENA güncelleme kartı (APEX'teki "APEX GÜNCELLEMESİ" kartıyla aynı görünüm):
   lacivert kart, mavi çerçeve, 24px köşe; mavi "İNDİR VE KUR", gri "ŞİMDİ DEĞİL".
   APK içinde açılışta en son sürümü (GitHub Release vN) yüklü sürümle (versionCode) karşılaştırır,
   yenisi varsa kartı kendiliğinden gösterir. Menüdeki "ARENA Güncelle" de bu kartı açar. */
(function (kok) {
  "use strict";
  var APK_ADRES = "https://github.com/FatihKoc81/Arena/releases/latest/download/Arena.apk";
  var SON_SURUM = "https://api.github.com/repos/FatihKoc81/Arena/releases/latest";
  var ERTELE_ANAHTAR = "arena_guncelleme_ertelendi";

  // "v227" → 227; anlaşılmazsa 0
  function surumNo(etiket) {
    var m = /(\d+)/.exec(String(etiket || ""));
    return m ? parseInt(m[1], 10) : 0;
  }
  function yeniMi(son, yuklu) {
    return surumNo(son) > 0 && surumNo(yuklu) > 0 && surumNo(son) > surumNo(yuklu);
  }
  function metin(surum) {
    return surum ? "ARENA " + surum + " sürümü indirilsin ve kurulsun mu?"
                 : "ARENA'nın en son sürümü indirilsin ve kurulsun mu?";
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { surumNo: surumNo, yeniMi: yeniMi, metin: metin };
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
    "#arGuncKart button[disabled]{opacity:.6}";

  var katman = null, sonEtiket = "";
  function kur() {
    if (katman) return;
    var s = document.createElement("style"); s.id = "arGuncStil"; s.textContent = CSS;
    document.head.appendChild(s);
    katman = document.createElement("div"); katman.id = "arGuncKatman";
    katman.innerHTML =
      '<div id="arGuncKart" role="dialog" aria-modal="true" aria-labelledby="arGuncBaslik">' +
      '<h2 id="arGuncBaslik">ARENA GÜNCELLEMESİ</h2><p id="arGuncMetin"></p>' +
      '<button type="button" class="ar-gunc-kur">İNDİR VE KUR</button>' +
      '<button type="button" class="ar-gunc-sonra">ŞİMDİ DEĞİL</button></div>';
    document.body.appendChild(katman);
    katman.addEventListener("click", function (e) {
      if (e.target === katman || e.target.closest(".ar-gunc-sonra")) { ertele(); kapat(); return; }
      if (e.target.closest(".ar-gunc-kur")) indir(e.target.closest(".ar-gunc-kur"));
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
    document.getElementById("arGuncMetin").textContent = metin(etiket);
    katman.classList.add("acik");
  }

  function eklenti() {
    var C = kok.Capacitor;
    return C && C.Plugins && C.Plugins.ArenaUpdater &&
      typeof C.Plugins.ArenaUpdater.startDownload === "function" ? C.Plugins.ArenaUpdater : null;
  }
  function indir(btn) {
    var up = eklenti();
    if (!up) { kapat(); kok.location.assign(APK_ADRES); return; }
    btn.disabled = true; btn.textContent = "İNDİRİLİYOR…";
    up.startDownload({ url: APK_ADRES }).then(function () {
      document.getElementById("arGuncMetin").textContent =
        "Yeni APK indiriliyor. İndirme bitince Android bildirimine dokunup kurulumu onaylayın.";
      btn.textContent = "İNDİRİLİYOR";
      setTimeout(kapat, 3500);
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = "İNDİR VE KUR";
      document.getElementById("arGuncMetin").textContent =
        "Güncelleme başlatılamadı: " + (err && err.message ? err.message : err);
    });
  }

  function sonSurum() {
    return fetch(SON_SURUM, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { return String(j.tag_name || ""); });
  }
  function yukluSurum() {
    var C = kok.Capacitor, App = C && C.Plugins && C.Plugins.App;
    if (!App || typeof App.getInfo !== "function") return Promise.resolve("");
    return App.getInfo().then(function (i) { return String((i && i.build) || ""); }).catch(function () { return ""; });
  }

  // Menüden: en son sürümü yazarak kartı aç (sürüm alınamazsa genel metinle)
  kok.arenaGuncellemeKarti = function () {
    goster("");
    sonSurum().then(function (t) {
      if (katman && katman.classList.contains("acik") && !sonEtiket) {
        sonEtiket = t; document.getElementById("arGuncMetin").textContent = metin(t);
      }
    }).catch(function () {});
  };

  // APK açılışı: yeni sürüm varsa ve kullanıcı bu sürümü "Şimdi değil" ile ertelemediyse kartı göster
  function otomatikKontrol() {
    if (!eklenti()) return;
    Promise.all([sonSurum(), yukluSurum()]).then(function (s) {
      var son = s[0], yuklu = s[1], ertelenen = "";
      try { ertelenen = localStorage.getItem(ERTELE_ANAHTAR) || ""; } catch (e) {}
      if (yeniMi(son, yuklu) && ertelenen !== son) goster(son);
    }).catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(otomatikKontrol, 2500); });
  else setTimeout(otomatikKontrol, 2500);
})(typeof window !== "undefined" ? window : globalThis);
