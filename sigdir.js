/* sigdir.js — "Hiçbir oyunda kayan ekran olmayacak" (sahip 2026-12-03).
   Oyun kabı (mini oyunlar .mg-main, ARENA oyunları #aoy .g …) dikeyde taşarsa, içindeki en büyük tahtayı/tuvali
   oranını koruyarak küçültür; kap sığana kadar tekrarlar. Ekran döner ya da içerik değişirse yeniden hesaplar. */
(function (W) {
  "use strict";
  var D = W.document, KAPLAR = ".mg-main,#aoy .g,.ao-govde,.g", bekliyor = false;
  function kaydiriyor(el) { var cs = W.getComputedStyle(el); return /(auto|scroll)/.test(cs.overflowY) && el.clientHeight > 120; }
  function gorunur(el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && W.getComputedStyle(el).display !== "none"; }
  function tahta(kap) {
    var en = null, ea = 0;
    Array.prototype.forEach.call(kap.querySelectorAll("canvas,svg,div,table,section"), function (n) {
      if (n.closest("button")) return;
      var r = n.getBoundingClientRect(); if (r.height < 140 || r.width < 140) return;
      var a = r.width * r.height; if (a >= ea * 0.92) { en = n; ea = a; } // eşit büyüklükte en içteki (asıl tahta)
    });
    return en;
  }
  function sigdir(kap) {
    if (!gorunur(kap) || !kaydiriyor(kap)) return;
    for (var k = 0; k < 8; k++) {
      var fazla = kap.scrollHeight - kap.clientHeight; if (fazla <= 2) return;
      var t = tahta(kap); if (!t) return;
      var r = t.getBoundingClientRect(), yeniH = Math.max(120, r.height - fazla - 6), oran = yeniH / r.height;
      if (oran >= 0.995) return;
      t.style.maxWidth = Math.floor(r.width * oran) + "px";
      t.style.maxHeight = Math.floor(yeniH) + "px";
      t.style.marginLeft = "auto"; t.style.marginRight = "auto";
      if (t.tagName === "CANVAS") { t.style.width = Math.floor(r.width * oran) + "px"; t.style.height = Math.floor(yeniH) + "px"; }
      t.setAttribute("data-sigdi", "1");
    }
  }
  function sifirla() {
    Array.prototype.forEach.call(D.querySelectorAll("[data-sigdi]"), function (t) { t.style.maxWidth = t.style.maxHeight = ""; if (t.tagName === "CANVAS") t.style.width = t.style.height = ""; t.removeAttribute("data-sigdi"); });
  }
  function hepsi() { bekliyor = false; Array.prototype.forEach.call(D.querySelectorAll(KAPLAR), sigdir); }
  function planla() { if (bekliyor) return; bekliyor = true; (W.requestAnimationFrame || setTimeout)(function () { setTimeout(hepsi, 30); }); }
  new MutationObserver(planla).observe(D.documentElement, { childList: true, subtree: true });
  W.addEventListener("resize", function () { sifirla(); planla(); });
  W.addEventListener("orientationchange", function () { sifirla(); planla(); });
  W.ArenaSigdir = { hepsi: hepsi, sigdir: sigdir };
})(window);
