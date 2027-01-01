/* Oyuncu eşleştirme önceliği (sahip 2026-12-19): "genel puandan ziyade oyunda aldıkları puanlar, levelleri ya da çip
   miktarları birbirine yakın olan oyuncuları eşleştir". Her oyuncunun profili ilana yazılır: { o: bu oyundaki puanı,
   s: seviyesi, c: altını (çip) }. Hemen oyna, açık ilanlar arasından profile en yakın olanı seçer; ilk saniyelerde
   yalnız yakın olanları kabul eder, süre ilerledikçe aralığı genişletir. Saf hesaplar test edilir (tests/eslesme.test.js). */
(function (W) {
  "use strict";
  if (W.ArenaEslesme) return;
  var KEY = "arenaOyunPuan";

  function oku() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function yaz(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  // Bu oyundaki puan: oyun sonlarından tutulan sayaç + Puan tablosunda kendi satırı olan oyunların puanı
  function oyunPuani(oyun) {
    var p = oku()[oyun] | 0;
    try { if (W.Puan && W.Puan.oyunPuani) p += W.Puan.oyunPuani(oyun) | 0; } catch (e) {}
    return p;
  }
  function seviye() { try { return Math.max(1, Number(JSON.parse(localStorage.getItem("arenaMobileProgress") || "{}").seviye) || 1); } catch (e) { return 1; } }
  function cip() { try { return W.Ekonomi && W.Ekonomi.altin ? Math.max(0, Number(W.Ekonomi.altin()) || 0) : 0; } catch (e) { return 0; } }
  function profil(oyun) { return { o: oyunPuani(oyun), s: seviye(), c: cip() }; }

  // 0 = aynı; oyun puanı en ağır, sonra seviye, sonra çip
  function mesafe(a, b) {
    a = a || {}; b = b || {};
    var lg = function (x, k) { return Math.log(Math.max(0, Number(x) || 0) + k) / Math.LN2; };
    var d = Math.abs(lg(a.o, 16) - lg(b.o, 16)) * 1.0;
    d += Math.abs((Number(a.s) || 1) - (Number(b.s) || 1)) / 8;
    d += Math.abs(lg(a.c, 128) - lg(b.c, 128)) * 0.35;
    return d;
  }
  // Kabul aralığı: 0–5 sn yakın, 5–10 sn orta, sonra herkes
  function sinir(gecenMs) { return gecenMs < 5000 ? 1.5 : gecenMs < 10000 ? 3 : Infinity; }
  // adaylar: [{kod, p, t}] → en yakın, aralık içindeyse; eşitlikte eski ilan
  function sec(adaylar, ben, gecenMs) {
    var en = null, ed = Infinity, lim = sinir(gecenMs || 0);
    (adaylar || []).forEach(function (x) {
      var d = x && x.p ? mesafe(ben, x.p) : lim === Infinity ? 99 : Infinity;
      if (d > lim) return;
      if (d < ed || (d === ed && en && (x.t || 0) < (en.t || 0))) { en = x; ed = d; }
    });
    return en;
  }
  // Oyun sonu (puan.js Puan.oyunSonu) bu oyunun puanını da büyütür
  function bagla() {
    var P = W.Puan; if (!P || !P.oyunSonu || P.oyunSonu.__es) return;
    var asil = P.oyunSonu;
    P.oyunSonu = function (id, sonuc, bonus) {
      try {
        if (id) { var o = oku(); o[id] = (o[id] | 0) + (sonuc === "kazandi" || sonuc === true ? 20 : 5) + Math.max(0, Math.min(30, Math.round(Number(bonus) || 0))); yaz(o); }
      } catch (e) {}
      return asil.apply(this, arguments);
    };
    P.oyunSonu.__es = 1;
  }
  if (typeof document !== "undefined") { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bagla); else bagla(); }
  W.ArenaEslesme = { profil: profil, mesafe: mesafe, sec: sec, sinir: sinir, oyunPuani: oyunPuani };
})(typeof window !== "undefined" ? window : globalThis);
