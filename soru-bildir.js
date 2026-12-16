/* soru-bildir.js — "Soruyu bildir" düğmesi ve sunucu yardımcısı (2026-12-17).
   Rakip incelemesi: Türk bilgi yarışmalarının puanını en çok hatalı sorular düşürüyor. Oyuncu soruyu bir dokunuşla
   bildirir; bildirim Cloudflare Worker üzerinden Firebase'e (apps/arena/soruBildirim) yazılır, oradan okunur.
   - window.ArenaSunucu.gonder(olay, veri): Worker'a giriş jetonuyla istek, Promise<json>
   - window.ArenaSoruBildir.ac(soru, bitince): bildirim penceresi. soru = {metin, siklar, dogru, no, oyun}
   - Bilgi Kulesi ekranına (#oyun) soru panosunun köşesine "⚑" düğmesi eklenir; süre pencere açıkken durur.
   Testler: tests/soru-bildir.test.js */
(function (W) {
  "use strict";
  var URL_ = "https://arena-bildirim.fatihkoc7.workers.dev/send";
  var NEDENLER = [
    ["cevap_yanlis", "Doğru cevap yanlış"],
    ["birden_cok", "Birden çok doğru şık var"],
    ["yazim", "Soru ya da şıklarda yazım hatası"],
    ["eski", "Bilgi güncel değil"],
    ["diger", "Başka bir sorun"]
  ];
  var bildirilen = {};

  function gonder(olay, veri) {
    var fb = W.firebase;
    try {
      var u = fb && fb.apps && fb.apps.length && fb.auth().currentUser;
      if (!u) return Promise.reject(new Error("giris"));
      return u.getIdToken().then(function (tok) {
        var govde = Object.assign({}, veri || {}, { eventType: olay });
        return fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + tok }, body: JSON.stringify(govde) });
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) { var e = new Error(d && d.error || ("HTTP " + r.status)); e.durum = r.status; throw e; } return d; });
      });
    } catch (e) { return Promise.reject(e); }
  }

  function bildirim(m) {
    try {
      var t = document.createElement("div");
      t.className = "sb-toast"; t.textContent = m;
      document.body.appendChild(t);
      setTimeout(function () { t.remove(); }, 2600);
    } catch (e) {}
  }

  function anahtar(s) { return String(s && s.metin || "").slice(0, 80); }

  function ac(soru, bitince) {
    bitince = typeof bitince === "function" ? bitince : function () {};
    if (!soru || !soru.metin) { bitince(); return; }
    if (bildirilen[anahtar(soru)]) { bildirim("Bu soruyu zaten bildirdin, teşekkürler."); bitince(); return; }
    var E = W.Ekonomi;
    if (!E || typeof E.sor !== "function") { bitince(); return; }
    var ops = NEDENLER.map(function (n) {
      return { t: n[1], f: function () { yolla(soru, n[0]); bitince(); } };
    });
    ops.push({ t: "Vazgeç", c: "gri", f: bitince });
    E.sor("⚑ Soruyu bildir", "Bu soruda ne yanlış? Bildirimin incelenip soru düzeltilecek.", ops);
  }

  function yolla(soru, neden) {
    bildirilen[anahtar(soru)] = true;
    gonder("soru_bildir", {
      neden: neden,
      metin: String(soru.metin).slice(0, 300),
      siklar: (soru.siklar || []).slice(0, 4).map(function (x) { return String(x).slice(0, 120); }),
      dogru: typeof soru.dogru === "number" ? soru.dogru : -1,
      no: typeof soru.no === "number" ? soru.no : -1,
      oyun: soru.oyun || "milyoner"
    }).then(function () { bildirim("Teşekkürler, soru incelenecek."); })
      .catch(function (e) {
        delete bildirilen[anahtar(soru)];
        bildirim(e && e.durum === 429 ? "Bugünlük bildirim sınırına ulaştın." : "Bildirim gönderilemedi. İnternet bağlantını kontrol et.");
      });
  }

  // Bilgi Kulesi ekranı: soru panosunun sağ üst köşesine düğme
  function dugmeKur() {
    var oyun = document.getElementById("oyun");
    var pano = oyun && oyun.querySelector(".ya-pano");
    if (!pano || pano.querySelector(".sb-dugme")) return;
    if (getComputedStyle(pano).position === "static") pano.style.position = "relative";
    var b = document.createElement("button");
    b.type = "button"; b.className = "sb-dugme"; b.textContent = "⚑"; b.title = "Soruyu bildir";
    b.setAttribute("aria-label", "Soruyu bildir");
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var s = typeof W.ArenaAktifSoru === "function" ? W.ArenaAktifSoru() : null;
      if (!s) return;
      var devam = typeof W.ArenaSureDuraklat === "function" ? W.ArenaSureDuraklat() : function () {};
      ac(s, devam);
    });
    pano.appendChild(b);
  }

  var st = document.createElement("style");
  st.textContent =
    ".sb-dugme{position:absolute;top:6px;right:6px;z-index:5;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.35);" +
    "background:rgba(10,14,40,.55);color:#ffd27a;font:700 16px system-ui,sans-serif;line-height:1;padding:0;cursor:pointer}" +
    ".sb-dugme:active{transform:scale(.94)}" +
    ".sb-toast{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483001;max-width:88vw;" +
    "background:rgba(25,38,65,.96);border:1px solid #527bb0;color:#fff;border-radius:12px;padding:9px 14px;font:600 13px system-ui,sans-serif;text-align:center;pointer-events:none}";
  (document.head || document.documentElement).appendChild(st);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", dugmeKur); else dugmeKur();

  W.ArenaSunucu = { gonder: gonder };
  W.ArenaSoruBildir = { ac: ac, NEDENLER: NEDENLER.map(function (n) { return n[0]; }) };
})(typeof window !== "undefined" ? window : globalThis);
