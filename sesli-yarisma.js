// sesli-yarisma.js — Milyoner ve Dini İmtihan için ortak sesli soru/cevap altyapısı.
//  ArenaSesli.oku(soru, secenekler, profil)  → soruyu ve A/B/C/D şıklarını Türkçe okur (Promise, bitince çözülür)
//  ArenaSesli.soyle(metin, profil)           → kısa geri bildirim okur ("Doğru cevap!")
//  ArenaSesli.dinle(secenekler)              → mikrofonu açar, söylenen şıkkın indeksini döndürür (Promise<number>)
//  ArenaSesli.durdur()                       → okumayı ve dinlemeyi keser
// Okuma: APK'da yerel TTS (tts-bridge.js → window.ArenaTTS), tarayıcıda Web Speech API.
// Dinleme: APK'da @capacitor-community/speech-recognition (Android SpeechRecognizer); tarayıcıda webkitSpeechRecognition.
(function () {
  "use strict";
  if (window.ArenaSesli) return;
  var HARF = ["A", "B", "C", "D"];
  var jeton = 0, webTanima = null, yerelDinliyor = false;

  function yerelEklenti(ad) {
    try {
      var C = window.Capacitor;
      if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
      return (C.Plugins && C.Plugins[ad]) || (typeof C.registerPlugin === "function" ? C.registerPlugin(ad) : null);
    } catch (e) { return null; }
  }

  // ---------------------------------------------------------------- okuma
  function webSoyle(metin, profil, j) {
    return new Promise(function (bitti) {
      if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") { bitti(); return; }
      try {
        var sesler = window.speechSynthesis.getVoices() || [], tr = sesler.filter(function (v) { return /^tr([-_]|$)/i.test(v.lang); });
        if (profil === "male") tr.sort(function (a, b) { var m = /male|erkek|man|ahmet|mehmet|yusuf|burak/i; return (m.test(b.name) ? 1 : 0) - (m.test(a.name) ? 1 : 0); });
        var u = new SpeechSynthesisUtterance(metin);
        u.lang = "tr-TR"; u.rate = profil === "male" ? 0.9 : 0.95; u.pitch = profil === "male" ? 0.9 : 1; u.volume = 1;
        if (tr[0]) u.voice = tr[0];
        u.onend = u.onerror = function () { bitti(); };
        if (j !== jeton) { bitti(); return; }
        window.speechSynthesis.speak(u);
      } catch (e) { bitti(); }
    });
  }
  // birlikte: mikrofon açık kalsın (soru okunurken de cevap dinlenir)
  function soyle(metin, profil, birlikte) {
    var j = ++jeton;
    if (!birlikte) dinlemeyiKes();
    if (window.ArenaTTS && typeof window.ArenaTTS.speak === "function") {
      return Promise.resolve().then(function () { return window.ArenaTTS.stop(); }).catch(function () {})
        .then(function () { if (j !== jeton) return; return window.ArenaTTS.speak(metin, profil); })
        .catch(function () { if (j === jeton) return webSoyle(metin, profil, j); });
    }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    return webSoyle(metin, profil, j);
  }
  function okumaMetni(soru, secenekler) {
    var m = "Soru. " + String(soru || "").replace(/\s+/g, " ").trim();
    if (!/[.?!]$/.test(m)) m += ".";
    (secenekler || []).forEach(function (s, i) { if (s != null && s !== "") m += " " + HARF[i] + " şıkkı: " + s + "."; });
    return m;
  }
  function oku(soru, secenekler, profil, birlikte) { return soyle(okumaMetni(soru, secenekler), profil, birlikte); }

  // ---------------------------------------------------------------- dinleme ve eşleştirme
  function normal(s) {
    return String(s || "").toLocaleLowerCase("tr-TR").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  }
  var HARF_SOZ = { a: 0, be: 1, b: 1, bi: 1, ce: 2, c: 2, ci: 2, se: 2, de: 3, d: 3, di: 3 };
  var SAYI = { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, yuz: 100 };
  var SIRA_SOZ = { birinci: 0, ilk: 0, bir: 0, ikinci: 1, iki: 1, ucuncu: 2, uc: 2, dorduncu: 3, son: 3, dort: 3 };
  // Söylenen cümleden şık indeksini bulur; anlaşılamazsa -1.
  function eslestir(adaylar, secenekler) {
    var se = (secenekler || []).map(function (o, i) { return { i: i, n: normal(o) }; }).filter(function (o) { return o.n; });
    for (var k = 0; k < adaylar.length; k++) {
      var t = normal(adaylar[k]); if (!t) continue;
      // "a", "be şıkkı", "cevap c", "c seçeneği", "dördüncü"
      var temiz = t.replace(/\b(cevap|cevabim|cevabi|benim|sikki|sik|secenegi|secenek|diyorum|olsun|lutfen|kesin)\b/g, " ").replace(/\s+/g, " ").trim();
      // önce şıkkın kendisi (ör. seçenek "1" iken "bir" sıra sözcüğü sanılmasın)
      var tam = se.filter(function (o) { return o.n === temiz || o.n === t; });
      if (tam.length === 1) return tam[0].i;
      if (SAYI.hasOwnProperty(temiz)) { var sy = se.filter(function (o) { return o.n === String(SAYI[temiz]); }); if (sy.length === 1) return sy[0].i; }
      var m = t.match(/^(a|be|b|ce|c|de|d)\s+(sikki|sik|secenegi)\b/); if (m) return HARF_SOZ[m[1]];
      if (HARF_SOZ.hasOwnProperty(temiz)) return HARF_SOZ[temiz];
      if (SIRA_SOZ.hasOwnProperty(temiz)) return SIRA_SOZ[temiz];
      var icer = se.filter(function (o) { return o.n.length > 1 && (t.indexOf(o.n) >= 0 || (temiz.length > 2 && o.n.indexOf(temiz) >= 0)); });
      if (icer.length === 1) return icer[0].i;
      if (icer.length > 1) { icer.sort(function (a, b) { return b.n.length - a.n.length; }); if (icer[0].n.length > icer[1].n.length) return icer[0].i; }
      // kelime örtüşmesi (ör. "pasifik" → "Pasifik Okyanusu")
      var kel = temiz.split(" ").filter(function (w) { return w.length > 2; });
      if (kel.length) {
        var puan = se.map(function (o) { var ow = o.n.split(" "); return { i: o.i, p: kel.filter(function (w) { return ow.some(function (x) { return x === w || (w.length > 3 && x.indexOf(w) === 0); }); }).length }; });
        puan.sort(function (a, b) { return b.p - a.p; });
        if (puan[0] && puan[0].p > 0 && (!puan[1] || puan[0].p > puan[1].p)) return puan[0].i;
      }
    }
    return -1;
  }
  function hata(kod, mesaj) { var e = new Error(mesaj); e.kod = kod; return e; }
  function dinlemeyiKes() {
    try { if (webTanima) { webTanima.onend = null; webTanima.abort ? webTanima.abort() : webTanima.stop(); } } catch (e) {}
    webTanima = null;
    if (yerelDinliyor) { var p = yerelEklenti("SpeechRecognition"); try { if (p && p.stop) p.stop().catch(function () {}); } catch (e) {} yerelDinliyor = false; }
  }
  function yerelDinle(p) {
    return Promise.resolve(p.available ? p.available() : { available: true }).then(function (r) {
      if (r && r.available === false) throw hata("desteklenmiyor", "Bu cihazda konuşma tanıma servisi yok. Google uygulamasını güncelleyip tekrar dene.");
      return p.checkPermissions ? p.checkPermissions() : { speechRecognition: "granted" };
    }).then(function (izin) {
      if (izin && izin.speechRecognition === "granted") return izin;
      return p.requestPermissions();
    }).then(function (izin) {
      if (izin && izin.speechRecognition && izin.speechRecognition !== "granted") throw hata("izin", "Mikrofon izni verilmedi. Ayarlar → Uygulamalar → ARENA → İzinler bölümünden mikrofona izin ver.");
      yerelDinliyor = true;
      return p.start({ language: "tr-TR", maxResults: 5, prompt: "Cevabını söyle", partialResults: false, popup: false });
    }).then(function (r) { yerelDinliyor = false; return (r && r.matches) || []; }, function (e) { yerelDinliyor = false; throw e && e.kod ? e : hata("anlasilmadi", "Ses algılanamadı. Tekrar dene."); });
  }
  function webDinle() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return Promise.reject(hata("desteklenmiyor", "Bu cihaz sesli cevabı desteklemiyor."));
    return new Promise(function (ok, red) {
      var r = new SR(), bitti = false; webTanima = r;
      r.lang = "tr-TR"; r.continuous = false; r.interimResults = false; r.maxAlternatives = 5;
      r.onresult = function (e) { bitti = true; ok(Array.prototype.map.call(e.results[0] || [], function (x) { return x.transcript; })); };
      r.onerror = function (e) { if (bitti) return; bitti = true; red(hata(e && /not-allowed|service-not-allowed/.test(e.error) ? "izin" : "anlasilmadi", e && /not-allowed/.test(e.error) ? "Mikrofon izni verilmedi." : "Ses algılanamadı. Tekrar dene.")); };
      r.onend = function () { if (webTanima === r) webTanima = null; if (!bitti) { bitti = true; red(hata("anlasilmadi", "Bir şey duyamadım. Tekrar dene.")); } };
      try { r.start(); } catch (e) { webTanima = null; red(hata("anlasilmadi", "Mikrofon başlatılamadı.")); }
    });
  }
  // Mikrofonu açar; söylenen cümleleri ve eşleşen şıkkı döndürür ({i, adaylar}, anlaşılmazsa i = -1).
  // birlikte: süren okumayı kesmez.
  function dinleAday(secenekler, birlikte) {
    if (!birlikte) {
      jeton++;
      try { if (window.ArenaTTS) window.ArenaTTS.stop(); } catch (e) {}
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    }
    dinlemeyiKes();
    var p = yerelEklenti("SpeechRecognition");
    return (p ? yerelDinle(p) : webDinle()).then(function (adaylar) { return { i: eslestir(adaylar, secenekler), adaylar: adaylar }; });
  }
  function anlasilmadi(adaylar) {
    return hata("anlasilmadi", "Şıkkı anlayamadım" + (adaylar[0] ? " (“" + adaylar[0] + "”)" : "") + ". “A”, “be şıkkı” ya da cevabın kendisini söyle.");
  }
  function dinle(secenekler) {
    return dinleAday(secenekler, false).then(function (r) { if (r.i < 0) throw anlasilmadi(r.adaylar); return r.i; });
  }
  // Soru okunurken mikrofon hoparlörden gelen okumayı da duyar. Okumanın parçası gibi duran sonuçlar
  // (uzun cümle, "Soru." ile başlayan, "X şıkkı ..." kalıbı) cevap sayılmaz; oyuncunun kısa cevabı ("be", "Jüpiter") sayılır.
  function yankiMi(metin) {
    var n = normal(metin); if (!n) return true;
    var k = n.split(" ");
    if (k.length > 3) return true;
    if (k[0] === "soru") return true;
    if (k.length >= 3 && /\bsikki\b/.test(n)) return true;
    return false;
  }
  function durdur() {
    jeton++;
    dinlemeNo++;
    dinlemeyiKes();
    try { if (window.ArenaTTS) window.ArenaTTS.stop(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }
  // Uygulama arka plana geçince ses dursun
  document.addEventListener("visibilitychange", function () { if (document.hidden) durdur(); });

  function bildir(m) {
    try {
      var e = document.getElementById("arenaSesliBildirim");
      if (!e) { e = document.createElement("div"); e.id = "arenaSesliBildirim"; e.setAttribute("role", "status"); e.style.cssText = "position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 86px);transform:translateX(-50%);z-index:100200;max-width:88vw;padding:11px 16px;border-radius:14px;background:#101a3cf2;border:1px solid #d9a93f;color:#fff;font:800 14px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 10px 24px #000a;transition:opacity .3s;pointer-events:none"; document.body.appendChild(e); }
      e.textContent = m; e.style.opacity = "1"; clearTimeout(e._t); e._t = setTimeout(function () { e.style.opacity = "0"; }, 3200);
    } catch (x) {}
  }
  // ---------------------------------------------------------------- sesli cevap (otomatik dinleme)
  // Ayar iki oyunda ortak: açılışta açık, oyuncu "Cevapla" düğmesiyle kapatır.
  var CEVAP_ANAHTAR = "arena_voice_answer", dinlemeNo = 0;
  function cevapAcik() { try { return localStorage.getItem(CEVAP_ANAHTAR) !== "0"; } catch (e) { return true; } }
  function cevapAyarla(acik) { try { localStorage.setItem(CEVAP_ANAHTAR, acik ? "1" : "0"); } catch (e) {} }
  // Mikrofonu açar, söyleneni şıkka çevirip o.cevapla(i) çağırır. Soru okunurken de dinler.
  //  o.secenekler() → şık metinleri, o.gecerli() → hâlâ aynı soru ve cevap bekleniyor mu,
  //  o.okunuyor() → soru şu an okunuyor mu (okuma sürerken sessizlik/yankı tekrar hakkı harcamaz),
  //  o.elendi(i) → şık elenmiş mi, o.durum("dinliyor" | "hazir"), o.tekrar → okuma bittikten sonra kaç kez yeniden dinlesin (varsayılan 2)
  function cevapDinle(o) {
    var no = ++dinlemeNo, kalan = o.tekrar == null ? 2 : o.tekrar;
    var durum = function (d) { try { if (o.durum) o.durum(d); } catch (e) {} };
    var okunuyor = function () { try { return !!(o.okunuyor && o.okunuyor()); } catch (e) { return false; } };
    function yeniden(ms) { setTimeout(bir, ms); }
    function bir() {
      if (no !== dinlemeNo) return;
      if (!o.gecerli()) { durum("hazir"); return; }
      durum("dinliyor");
      var okurken = okunuyor();
      dinleAday(o.secenekler(), true).then(function (r) {
        if (no !== dinlemeNo) return;
        if (!o.gecerli()) { durum("hazir"); return; }
        var yanki = (okurken || okunuyor()) && r.adaylar.length && yankiMi(r.adaylar[0]);
        if (yanki || r.i < 0) {
          if (okunuyor() || yanki) { yeniden(150); return; }
          if (kalan-- > 0) { bildir(anlasilmadi(r.adaylar).message); yeniden(350); return; }
          durum("hazir"); bildir(anlasilmadi(r.adaylar).message); return;
        }
        if (o.elendi && o.elendi(r.i)) { bildir("Bu şık elendi, başka bir şık söyle."); if (okunuyor() || kalan-- > 0) { yeniden(150); return; } durum("hazir"); return; }
        durum("hazir");
        o.cevapla(r.i);
      }, function (e) {
        if (no !== dinlemeNo) return;
        var kod = e && e.kod;
        if (kod === "anlasilmadi" && o.gecerli() && (okunuyor() || kalan-- > 0)) { yeniden(okunuyor() ? 150 : 350); return; }
        durum("hazir");
        if (o.gecerli()) bildir((e && e.message) || "Ses algılanamadı. “Cevapla”ya basıp tekrar dene.");
      });
    }
    bir();
    return no;
  }
  function cevapDinlemeKes() { dinlemeNo++; dinlemeyiKes(); }

  window.ArenaSesli = { cevapAcik: cevapAcik, cevapAyarla: cevapAyarla, cevapDinle: cevapDinle, cevapDinlemeKes: cevapDinlemeKes, bildir: bildir, oku: oku, soyle: soyle, dinle: dinle, durdur: durdur, eslestir: eslestir, yankiMi: yankiMi, okumaMetni: okumaMetni, HARF: HARF };
  if (typeof module !== "undefined" && module.exports) module.exports = window.ArenaSesli;
})();
