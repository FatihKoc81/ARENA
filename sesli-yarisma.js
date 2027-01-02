// sesli-yarisma.js — Milyoner ve Dini İmtihan için ortak sesli soru/cevap altyapısı.
//  ArenaSesli.oku(soru, secenekler, profil)  → soruyu ve A/B/C/D şıklarını Türkçe okur (Promise, bitince çözülür)
//  ArenaSesli.soyle(metin, profil)           → kısa geri bildirim okur ("Doğru cevap!")
//  ArenaSesli.dinle(secenekler)              → mikrofonu açar, söylenen şıkkın indeksini döndürür (Promise<number>)
//  ArenaSesli.durdur()                       → okumayı ve dinlemeyi keser
// Okuma: APK'da yerel TTS (tts-bridge.js → window.ArenaTTS), tarayıcıda Web Speech API.
// Dinleme: önce Whisper (mikrofon kaydı → arena-bildirim worker /stt → Workers AI whisper-large-v3-turbo, ücretsiz kota);
//  kısık ya da yuvarlanmış sözü de anlar. Telefon şıkkı eşleştiremezse worker /sec küçük bir dil modeline sorar.
//  Whisper kullanılamazsa (internet yok, kota, mikrofon izni): APK'da @capacitor-community/speech-recognition
//  (Android SpeechRecognizer), tarayıcıda webkitSpeechRecognition.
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
  var turkceUyariVerildi = false;
  function sesEksik() {
    if (turkceUyariVerildi) return;
    turkceUyariVerildi = true;
    bildir("Türkçe ses kullanılamıyor. Cihazının metin okuma ayarlarından Türkçe ses paketini kontrol et.");
  }
  function webSesMotoru() {
    return window.speechSynthesis && typeof SpeechSynthesisUtterance !== "undefined" ? window.speechSynthesis : null;
  }
  function webTurkceSesler(motor) {
    return (motor.getVoices() || []).filter(function (v) { return /^tr([-_]|$)/i.test(v.lang || ""); });
  }
  function webSesleriBekle(motor) {
    var hazir = webTurkceSesler(motor);
    if (hazir.length || (motor.getVoices() || []).length || !motor.addEventListener) return Promise.resolve(hazir);
    return new Promise(function (ok) {
      var t = setTimeout(bitir, 1200);
      function bitir() { clearTimeout(t); motor.removeEventListener("voiceschanged", bitir); ok(webTurkceSesler(motor)); }
      motor.addEventListener("voiceschanged", bitir);
    });
  }
  async function webSoyle(metin, profil, j) {
    var motor = webSesMotoru();
    if (!motor) { sesEksik(); return; }
    var tr = await webSesleriBekle(motor);
    if (j !== jeton || arkaPlan()) return;
    if (!tr.length) { sesEksik(); return; }
    var kalite = function (v) { return (/natural|neural|online|premium|google/i.test(v.name) ? 0 : 10) + (v.localService ? 1 : 0); };
    tr.sort(function (a, b) { return kalite(a) - kalite(b) || String(a.name).localeCompare(String(b.name)); });
    var erkekAd = /\bmale\b|erkek|\bman\b|ahmet|mehmet|yusuf|burak|tolga|kerem|emre/i;
    var secilen = (profil === "male" ? tr.find(function (v) { return erkekAd.test(v.name); })
      : tr.find(function (v) { return !erkekAd.test(v.name); })) || tr[0];
    return new Promise(function (bitti) {
      var u = new SpeechSynthesisUtterance(metin);
      u.lang = secilen.lang.replace(/_/g, "-"); u.rate = 0.85; u.pitch = 1; u.volume = 1;
      u.voice = secilen;
      u.onend = bitti;
      u.onerror = function (e) { if(j === jeton && !/^(canceled|interrupted)$/.test(e.error)) sesEksik(); bitti(); };
      motor.speak(u);
    });
  }
  // Okuma parça parça yapılır (soru, sonra her şık ayrı): hangi parçanın okunduğu bilinir, böylece
  // mikrofonun hoparlörden duyduğu okuma yankısı oyuncunun sözünden ayrılabilir (yankiAyikla).
  // okuma.no = şu an okunan parça, okuma.bas[k] = k. parçanın kelime listesindeki başlangıcı.
  var okuma = { aktif: false, parcalar: [], kelime: [], bas: [0], no: -1, bitis: 0 };
  function tekSoyle(metin, profil, j) {
    if (j !== jeton || arkaPlan()) return Promise.resolve();
    if (window.ArenaTTS && typeof window.ArenaTTS.speak === "function") {
      return Promise.resolve().then(function () { return window.ArenaTTS.speak(metin, profil); })
        .then(function (tamam) { if (tamam === false && j === jeton) sesEksik(); })
        .catch(function () { if (j === jeton) sesEksik(); });
    }
    // Android WebView'da köprü yoksa Web Speech'e düşme; o da telefonun varsayılanını kullanabilir.
    if (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === "android") {
      sesEksik(); return Promise.resolve();
    }
    return webSoyle(metin, profil, j);
  }
  // birlikte: mikrofon açık kalsın (soru okunurken de cevap dinlenir)
  function soyleParcali(parcalar, profil, birlikte) {
    var j = ++jeton;
    if (okuma.aktif) { okuma.aktif = false; okuma.bitis = Date.now(); }
    if (!birlikte) dinlemeyiKes();
    var o = { aktif: true, parcalar: parcalar, kelime: [], bas: [], no: 0, bitis: 0 };
    parcalar.forEach(function (p) { o.bas.push(o.kelime.length); o.kelime = o.kelime.concat(kelimeler(p)); });
    o.bas.push(o.kelime.length);
    okuma = o;
    var dur = window.ArenaTTS && typeof window.ArenaTTS.speak === "function"
      ? Promise.resolve().then(function () { return window.ArenaTTS.stop(); }).catch(function () {})
      : Promise.resolve().then(function () { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} });
    var k = 0;
    function sonraki() {
      if (j !== jeton || k >= parcalar.length) return;
      o.no = k;
      return tekSoyle(parcalar[k++], profil, j).then(sonraki);
    }
    if (birlikte && cevapAcik() && whisperUygun() && typeof navigator !== "undefined" && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      // mikrofon okumadan önce açılır: açılırken Android ses yolunu değiştiriyor, okumanın başı kayboluyordu
      var yeniMik = !mik;
      dur = Promise.all([dur, mikAc().then(function () { if (yeniMik) return new Promise(function (r) { setTimeout(r, 450); }); }).catch(function () {})]);
    }
    return dur.then(sonraki).catch(function () {}).then(function () { o.aktif = false; o.bitis = Date.now(); });
  }
  function soyle(metin, profil, birlikte) { return soyleParcali([String(metin || "")], profil, birlikte); }
  function okumaParcalari(soru, secenekler) {
    var m = "Soru. " + String(soru || "").replace(/\s+/g, " ").trim();
    if (!/[.?!]$/.test(m)) m += ".";
    var p = [m];
    (secenekler || []).forEach(function (s, i) { if (s != null && s !== "") p.push(String(s).replace(/\s+/g, " ").trim().replace(/[.?!]*$/, ".")); });
    return p;
  }
  function okumaMetni(soru, secenekler) { return okumaParcalari(soru, secenekler).join(" "); }
  function oku(soru, secenekler, profil, birlikte) { return soyleParcali(okumaParcalari(soru, secenekler), profil, birlikte); }
  function okunuyorMu() { return okuma.aktif || Date.now() - okuma.bitis < 700; }

  // ---------------------------------------------------------------- dinleme ve eşleştirme
  function normal(s) {
    return String(s || "").toLocaleLowerCase("tr-TR").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  }
  // Tanıyıcının harfleri yazış biçimleri: "a", "aa", "be", "bee", "bey", "ce", "se", "cee", "de", "dee"…
  var HARF_SOZ = { a: 0, aa: 0, be: 1, b: 1, bi: 1, bee: 1, bey: 1, ce: 2, c: 2, ci: 2, se: 2, cee: 2, cey: 2, de: 3, d: 3, di: 3, dee: 3, dey: 3 };
  var SAYI = { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, yuz: 100 };
  var SIRA_SOZ = { birinci: 0, ilk: 0, bir: 0, ikinci: 1, iki: 1, ucuncu: 2, uc: 2, dorduncu: 3, son: 3, dort: 3 };
  var DOLGU = /\b(cevap|cevabim|cevabi|benim|sikki|siki|sikkini|sik|secenegi|secenek|diyorum|derim|olsun|lutfen|kesin|kesinlikle|bence|galiba|sanirim|evet|tamam|yani|hmm|bir dakika|seciyorum|secerim|sectim|sec|isaretle|olacak|olmali|herhalde|diyelim|dir|yi|yu|ye|ya|e|i|u|hm|ee|ii)\b/g;
  // Yazım/yuvarlama farkına dayanıklı benzerlik (0–1), ör. "pasifk okyanus" ~ "pasifik okyanusu"
  function benzerlik(a, b) {
    if (a === b) return 1;
    var n = a.length, m = b.length; if (!n || !m) return 0;
    var d = [], i, j;
    for (j = 0; j <= m; j++) d[j] = j;
    for (i = 1; i <= n; i++) {
      var onceki = d[0]; d[0] = i;
      for (j = 1; j <= m; j++) { var t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, onceki + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); onceki = t; }
    }
    return 1 - d[m] / Math.max(n, m);
  }
  // Söylenen cümleden şık indeksini bulur; anlaşılamazsa -1.
  function eslestir(adaylar, secenekler) {
    var se = (secenekler || []).map(function (o, i) { return { i: i, n: normal(o) }; }).filter(function (o) { return o.n; });
    for (var k = 0; k < adaylar.length; k++) {
      var t = normal(adaylar[k]); if (!t) continue;
      // "a", "be şıkkı", "cevap c", "c seçeneği", "dördüncü"
      var temiz = t.replace(DOLGU, " ").replace(/\s+/g, " ").trim();
      // önce şıkkın kendisi (ör. seçenek "1" iken "bir" sıra sözcüğü sanılmasın)
      var tam = se.filter(function (o) { return o.n === temiz || o.n === t; });
      if (tam.length === 1) return tam[0].i;
      if (SAYI.hasOwnProperty(temiz)) { var sy = se.filter(function (o) { return o.n === String(SAYI[temiz]); }); if (sy.length === 1) return sy[0].i; }
      var m = t.match(/(?:^|\s)(a|aa|be|b|bee|bey|ce|c|cee|se|de|d|dee)\s+(sikki|siki|sik|secenegi)\b/); if (m) return HARF_SOZ[m[1]];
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
      // bulanık: söylenen ile şık (ya da şıkkın bir kelimesi) yazımca çok yakınsa
      if (temiz.length >= 3) {
        var bp = se.map(function (o) {
          var en = benzerlik(temiz, o.n);
          o.n.split(" ").forEach(function (x) { if (x.length > 3) en = Math.max(en, benzerlik(temiz, x) - 0.04); });
          return { i: o.i, p: en };
        }).sort(function (a, b) { return b.p - a.p; });
        if (bp[0] && bp[0].p >= 0.72 && (!bp[1] || bp[0].p - bp[1].p >= 0.12)) return bp[0].i;
      }
    }
    return -1;
  }

  // ---------------------------------------------------------------- yankı ayıklama
  // Okuma sürerken mikrofon hoparlörü de duyar; tanıyıcının yazdığı cümle "okuma yankısı + oyuncunun sözü" olur.
  // Cümledeki kelimeler okunan metinle sırayla hizalanır: okunmuş metindeki sıraya uyan kelimeler yankıdır,
  // uymayanlar (ör. okuma C şıkkındayken söylenen "be" ya da "Ankara") oyuncunundur.
  var HARF_KANON = { a: "#a", aa: "#a", b: "#b", be: "#b", bi: "#b", bee: "#b", bey: "#b", c: "#c", ce: "#c", ci: "#c", se: "#c", cee: "#c", cey: "#c", d: "#d", de: "#d", di: "#d", dee: "#d", dey: "#d", siki: "sikki", sik: "sikki", sikk: "sikki" };
  function kelimeler(s) { return normal(s).split(" ").filter(Boolean).map(function (w) { return HARF_KANON[w] || w; }); }
  function benzer(a, b) {
    if (a === b) return true;
    if (a.charAt(0) === "#" || b.charAt(0) === "#") return false;
    var n = Math.min(a.length, b.length);
    return n >= 4 && a.slice(0, n) === b.slice(0, n);
  }
  // metin: tanıyıcının cümlesi; R: okunan metnin kelimeleri; bas/son: hizalamanın arandığı aralık
  // (oturum başladığında okunan parçanın başı → şu an okunan parçanın sonu). Oyuncuya ait kelimeleri döndürür.
  // onek: yalnız baştaki yankı ayıklanır (oyuncu okumayı kesti: kayıt okumanın son kelimeleriyle başlar, ardından
  // oyuncunun sözü gelir; "B şıkkı" okunmuş olsa da oyuncunun "B şıkkı"sı silinmez).
  function yankiAyikla(metin, R, bas, son, onek) {
    var ham = normal(metin).split(" ").filter(Boolean), pos = bas, kalan = [];
    ham.forEach(function (w) {
      if (onek && kalan.length) { kalan.push(w); return; }
      var k = HARF_KANON[w] || w, bulundu = -1;
      for (var j = pos; j < son; j++) if (benzer(k, R[j])) { bulundu = j; break; }
      if (bulundu >= 0) pos = bulundu + 1; else kalan.push(w);
    });
    return kalan.join(" ");
  }
  // Okuma bilgisi olmayan durumlar için basit sezgi: okumanın parçası gibi duran sonuçlar
  // (uzun cümle, "Soru." ile başlayan, "X şıkkı ..." kalıbı) cevap sayılmaz.
  function yankiMi(metin) {
    var n = normal(metin); if (!n) return true;
    var k = n.split(" ");
    if (k.length > 3) return true;
    if (k[0] === "soru") return true;
    if (k.length >= 3 && /\bsikki\b/.test(n)) return true;
    return false;
  }

  // ---------------------------------------------------------------- canlı dinleme oturumu
  function hata(kod, mesaj) { var e = new Error(mesaj); e.kod = kod; return e; }
  var aktifOturum = null;
  function dinlemeyiKes() {
    if (aktifOturum) { var a = aktifOturum; aktifOturum = null; try { a.kapat(); } catch (e) {} }
    try { if (webTanima) { webTanima.onend = null; webTanima.abort ? webTanima.abort() : webTanima.stop(); } } catch (e) {}
    webTanima = null;
    if (yerelDinliyor) { var p = yerelEklenti("SpeechRecognition"); try { if (p && p.stop) p.stop().catch(function () {}); } catch (e) {} yerelDinliyor = false; }
  }
  function yerelIzin(p) {
    return Promise.resolve(p.available ? p.available() : { available: true }).then(function (r) {
      if (r && r.available === false) throw hata("desteklenmiyor", "Bu cihazda konuşma tanıma servisi yok. Google uygulamasını güncelleyip tekrar dene.");
      return p.checkPermissions ? p.checkPermissions() : { speechRecognition: "granted" };
    }).then(function (izin) {
      if (izin && izin.speechRecognition === "granted") return izin;
      return p.requestPermissions();
    }).then(function (izin) {
      if (izin && izin.speechRecognition && izin.speechRecognition !== "granted") throw hata("izin", "Mikrofon izni verilmedi. Ayarlar → Uygulamalar → ARENA → İzinler bölümünden mikrofona izin ver.");
    });
  }
  // Android: kısmi sonuçlar (partialResults) olay olarak gelir, oyuncunun sözü cümle bitmeden işlenir.
  // Eklenti hata/sessizlik bildirmediği için bir bekçi zamanlayıcısı oturumu kapatır.
  function yerelOturum(p, cb) {
    var kapali = false, tutamaklar = [], bekci = null, sonT = null, durdu = false;
    function temizle() {
      kapali = true; clearTimeout(bekci); clearTimeout(sonT);
      tutamaklar.forEach(function (h) { Promise.resolve(h).then(function (x) { if (x && x.remove) return x.remove(); }).catch(function () {}); });
      tutamaklar = [];
    }
    function bitir(e) {
      if (kapali) return; temizle();
      yerelDinliyor = false; try { if (p.stop) p.stop().catch(function () {}); } catch (x) {}
      cb.bitti(e);
    }
    function bekciKur(ms) { clearTimeout(bekci); bekci = setTimeout(function () { bitir(hata("sessiz", "Bir şey duyamadım.")); }, ms); }
    var dinleyici = typeof p.addListener === "function";
    yerelIzin(p).then(function () {
      if (kapali || !dinleyici) return;
      return Promise.all([
        p.addListener("partialResults", function (d) {
          if (kapali) return;
          var m = (d && d.matches) || []; if (!m.length) return;
          bekciKur(durdu ? 1200 : 7000);
          cb.sonuc(m, durdu);
          if (durdu && !kapali) bitir(hata("anlasilmadi", "Anlaşılamadı."));
        }),
        p.addListener("listeningState", function (d) {
          if (kapali) return;
          if (d && d.status === "stopped") { durdu = true; clearTimeout(sonT); sonT = setTimeout(function () { bitir(hata("sessiz", "Bir şey duyamadım.")); }, 1300); }
          else bekciKur(9000);
        })
      ]).then(function (h) { if (kapali) h.forEach(function (x) { if (x && x.remove) x.remove(); }); else tutamaklar = h; });
    }).then(function () {
      if (kapali) return;
      yerelDinliyor = true;
      if (!dinleyici) { // eski eklenti: tek seferlik sonuç
        return p.start({ language: "tr-TR", maxResults: 5, prompt: "Cevabını söyle", partialResults: false, popup: false }).then(function (r) {
          if (kapali) return; var m = (r && r.matches) || [];
          if (m.length) cb.sonuc(m, true);
          bitir(hata(m.length ? "anlasilmadi" : "sessiz", "Ses algılanamadı. Tekrar dene."));
        });
      }
      bekciKur(7000);
      return p.start({ language: "tr-TR", maxResults: 5, partialResults: true, popup: false });
    }).catch(function (e) { bitir(e && e.kod ? e : hata("anlasilmadi", "Ses algılanamadı. Tekrar dene.")); });
    return { kapat: function () { if (kapali) return; temizle(); yerelDinliyor = false; try { if (p.stop) p.stop().catch(function () {}); } catch (x) {} } };
  }
  // Tarayıcı: interimResults ile ara sonuçlar da gelir.
  function webOturum(cb) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setTimeout(function () { cb.bitti(hata("desteklenmiyor", "Bu cihaz sesli cevabı desteklemiyor.")); }, 0); return { kapat: function () {} }; }
    var r = new SR(), kapali = false; webTanima = r;
    function bitir(e) { if (kapali) return; kapali = true; if (webTanima === r) webTanima = null; cb.bitti(e); }
    r.lang = "tr-TR"; r.continuous = false; r.interimResults = true; r.maxAlternatives = 5;
    r.onresult = function (e) {
      if (kapali) return;
      var res = e.results[e.results.length - 1] || [];
      var m = Array.prototype.map.call(res, function (x) { return x.transcript; }).filter(Boolean);
      if (m.length) cb.sonuc(m, res.isFinal !== false);
    };
    r.onerror = function (e) { var izin = e && /not-allowed|service-not-allowed/.test(e.error); bitir(hata(izin ? "izin" : (e && e.error === "no-speech" ? "sessiz" : "anlasilmadi"), izin ? "Mikrofon izni verilmedi." : "Ses algılanamadı. Tekrar dene.")); };
    r.onend = function () { bitir(hata("sessiz", "Bir şey duyamadım. Tekrar dene.")); };
    try { r.start(); } catch (x) { setTimeout(function () { bitir(hata("anlasilmadi", "Mikrofon başlatılamadı.")); }, 0); }
    return { kapat: function () { if (kapali) return; kapali = true; if (webTanima === r) webTanima = null; try { r.onend = null; r.abort ? r.abort() : r.stop(); } catch (x) {} } };
  }

  // ---------------------------------------------------------------- Whisper (kayıt → worker → yazı)
  var STT_URL = "https://arena-bildirim.fatihkoc7.workers.dev";
  var whisperKapaliKadar = 0, mik = null, mikBirakT = null;
  function whisperUygun() {
    if (Date.now() < whisperKapaliKadar) return false;
    if (window.ARENA_WHISPER === false) return false;
    var md = typeof navigator !== "undefined" && navigator.mediaDevices;
    return !!(md && md.getUserMedia && (window.AudioContext || window.webkitAudioContext) && typeof fetch === "function");
  }
  function whisperKapat(ms) { whisperKapaliKadar = Date.now() + ms; }
  // Mikrofon sorular arasında açık kalır (her soruda yeniden açmak ilk heceyi kaçırır); boşta 20 sn sonra kapanır.
  function mikAc() {
    clearTimeout(mikBirakT);
    if (mik) return mik.hazir;
    var m = { stream: null, ctx: null, kaynak: null };
    m.hazir = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
      .then(function (st) {
        if (mik !== m) { st.getTracks().forEach(function (t) { t.stop(); }); throw hata("iptal", "iptal"); }
        var AC = window.AudioContext || window.webkitAudioContext;
        m.stream = st; m.ctx = new AC(); m.kaynak = m.ctx.createMediaStreamSource(st);
        return Promise.resolve(m.ctx.resume && m.ctx.resume()).catch(function () {}).then(function () { return m; });
      });
    mik = m;
    m.hazir.catch(function () { if (mik === m) mik = null; });
    return m.hazir;
  }
  function mikBirak() {
    clearTimeout(mikBirakT);
    var m = mik; mik = null; if (!m) return;
    try { if (m.stream) m.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    try { if (m.ctx && m.ctx.close) m.ctx.close(); } catch (e) {}
  }
  function mikBosta() { clearTimeout(mikBirakT); mikBirakT = setTimeout(mikBirak, 90000); } // sorular arasında açık kalsın (ses yolu okuma ortasında değişmesin)
  function wavB64(parcalar, oran) {
    var top = 0; parcalar.forEach(function (p) { top += p.length; });
    var adim = oran / 16000, n = Math.floor(top / adim), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    function yaz(o, t) { for (var k = 0; k < t.length; k++) v.setUint8(o + k, t.charCodeAt(k)); }
    yaz(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); yaz(8, "WAVE"); yaz(12, "fmt "); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); yaz(36, "data"); v.setUint32(40, n * 2, true);
    var hepsi = new Float32Array(top), o = 0; parcalar.forEach(function (p) { hepsi.set(p, o); o += p.length; });
    // ses seviyesi düşükse yükselt (kısık konuşma): tepe 0.9'a çekilir, en fazla 8 kat
    var tepe = 0; for (var q = 0; q < hepsi.length; q++) { var a = Math.abs(hepsi[q]); if (a > tepe) tepe = a; }
    var kazanc = tepe > 0 ? Math.min(8, 0.9 / tepe) : 1;
    for (var i = 0; i < n; i++) {
      var bas = Math.floor(i * adim), son = Math.min(top, Math.floor((i + 1) * adim)), t = 0;
      for (var j = bas; j < son; j++) t += hepsi[j];
      var x = Math.max(-1, Math.min(1, (t / Math.max(1, son - bas)) * kazanc));
      v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
    }
    var b = new Uint8Array(buf), s = "";
    for (var k = 0; k < b.length; k += 0x8000) s += String.fromCharCode.apply(null, b.subarray(k, k + 0x8000));
    return btoa(s);
  }
  function sttIste(yol, govde, ms) {
    var ac = typeof AbortController === "function" ? new AbortController() : null;
    var t = setTimeout(function () { if (ac) ac.abort(); }, ms);
    return fetch(STT_URL + yol, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde), signal: ac ? ac.signal : undefined })
      .then(function (r) { if (!r.ok) throw hata("stt", "HTTP " + r.status); return r.json(); })
      .then(function (j) { clearTimeout(t); return j; }, function (e) { clearTimeout(t); throw e; });
  }
  // Yazıdan şık: yalnız telefon eşleştiremediğinde; hata olursa -1.
  function sikYorumla(metin, secenekler) {
    if (!metin || Date.now() < whisperKapaliKadar) return Promise.resolve(-1);
    return sttIste("/sec", { text: metin, secenekler: secenekler }, 4000)
      .then(function (j) { var i = j && typeof j.index === "number" ? j.index : -1; return i >= 0 && i < (secenekler || []).length ? i : -1; })
      .catch(function () { return -1; });
  }
  // Tek söz dinler: ses seviyesiyle konuşmanın başı/sonu bulunur (gürültüye göre ayarlı eşik, kısık sese duyarlı),
  // konuşma bitince (0,65 sn sessizlik) kayıt Whisper'a gider. cb.sonuc(metinler, true, "whisper") / cb.bitti(hata).
  // Whisper'a ulaşılamazsa yedek() telefonun kendi tanıyıcısını açar.
  function whisperOturum(cb, yedek) {
    var kapali = false, isleyici = null, m0 = null, yedekH = null;
    function birak() { if (isleyici) { try { isleyici.onaudioprocess = null; isleyici.disconnect(); if (m0) m0.kaynak.disconnect(isleyici); } catch (e) {} isleyici = null; } }
    function bitir(e) { if (kapali) return; kapali = true; birak(); mikBosta(); cb.bitti(e); }
    function yedegeGec() {
      if (kapali) return; birak(); mikBirak();
      yedekH = yedek(); // yedek oturum aynı cb ile devam eder
    }
    mikAc().then(function (m) {
      if (kapali) return;
      m0 = m;
      var oran = m.ctx.sampleRate || 48000, BOY = 2048, parcaMs = BOY / oran * 1000;
      var onceki = [], kayit = [], gurultu = -1, konusuyor = false, ustteSay = 0, sessizMs = 0, sesMs = 0, gecen = 0;
      var ONCE = Math.ceil(400 / parcaMs);
      // Okuma sürerken hoparlörün kendi sesi kayda/Whisper'a gitmez (eskiden 8 sn'ye kadar okumayı kaydediyor, cevap
      // beklerken mikrofonu bırakıyordu). Ses düzeyinden "araya girme" denendi (2026-11-28) ama sahibin telefonunda
      // mikrofon hoparlörü oyuncu kadar yüksek duyuyor: okumanın vurgulu yerleri araya girme sanıldı. Kaldırıldı.
      var okuyorMu = function () { try { return !!(cb.okunuyor && cb.okunuyor()); } catch (e) { return false; } };
      // Sahip 2026-11-28 "biz onu duyarken o da bizi duysun": okuma sürerken kayıt kesilmez; ~2,6 sn'de bir son 3 sn
      // Whisper'a gider (ara sonuç). Okunan cümlenin kelimeleri cevapDinle'de yankı olarak ayıklanır, kalan söz şıkla
      // eşleşirse cevap sayılır. Mikrofon okumadan önce açıldığı için Android ses yolu okuma ortasında değişmez.
      var okParca = [], okSure = 0, araUcus = 0, ARA_PENCERE = Math.ceil(3000 / parcaMs), ARA_ORTAK = Math.ceil(400 / parcaMs);
      var araGonder = function (parcalar) {
        araUcus++;
        sttIste("/stt", { audio: wavB64(parcalar, oran), secenekler: cb.secenekler ? cb.secenekler() : [] }, 9000).then(function (j) {
          araUcus--; if (kapali) return;
          var metin = String((j && j.text) || "").trim();
          if (metin) cb.sonuc([metin], true, "whisper", true);
        }).catch(function () { araUcus--; });
      };
      isleyici = m.ctx.createScriptProcessor(BOY, 1, 1);
      isleyici.onaudioprocess = function (ev) {
        if (kapali) return;
        var d = new Float32Array(ev.inputBuffer.getChannelData(0)), t = 0;
        for (var i = 0; i < d.length; i++) t += d[i] * d[i];
        var rms = Math.sqrt(t / d.length); gecen += parcaMs;
        if (gurultu < 0) gurultu = rms;
        var okurken = !konusuyor && okuyorMu();
        if (okurken) {
          gecen = 0; // okuma sürerken "bir şey duyamadım" sayacı işlemez
          okParca.push(d); okSure += parcaMs;
          if (okSure >= 2600) {
            var pencere = okParca.slice(-ARA_PENCERE);
            okParca = okParca.slice(-ARA_ORTAK); okSure = okParca.length * parcaMs;
            if (araUcus < 2) araGonder(pencere);
          }
          onceki.push(d); if (onceki.length > ONCE) onceki.shift();
          return;
        }
        if (okParca.length) {
          // okuma bitti: son kalan parça da gönderilir (cevap okumanın son anında söylenmiş olabilir)
          if (okSure > 700 && araUcus < 2) araGonder(okParca);
          okParca = []; okSure = 0;
        }
        if (!konusuyor) gurultu = rms < gurultu ? gurultu * 0.7 + rms * 0.3 : gurultu * 0.97 + rms * 0.03;
        var esik = Math.max(0.004, Math.min(0.05, gurultu * 2.4));
        if (!konusuyor) {
          onceki.push(d); if (onceki.length > ONCE) onceki.shift();
          ustteSay = rms > esik ? ustteSay + 1 : 0;
          if (ustteSay >= 2) { konusuyor = true; kayit = onceki.slice(); onceki = []; sesMs = ustteSay * parcaMs; sessizMs = 0; }
          else if (gecen > 9000) bitir(hata("sessiz", "Bir şey duyamadım."));
          return;
        }
        kayit.push(d);
        if (rms > esik * 0.8) { sesMs += parcaMs; sessizMs = 0; } else sessizMs += parcaMs;
        var sure = kayit.length * parcaMs;
        if ((sessizMs >= 650 && sesMs >= 180) || sure >= 8000) gonder(kayit, oran);
        else if (sessizMs >= 650) { konusuyor = false; ustteSay = 0; kayit = []; } // kısa çıt: konuşma sayılmaz
      };
      m.kaynak.connect(isleyici); isleyici.connect(m.ctx.destination);
    }).catch(function (e) {
      if (kapali) return;
      if (e && e.kod === "iptal") return;
      // izin yok / mikrofon açılamadı: bu oturumda Whisper denenmez, telefonun tanıyıcısı kullanılır
      whisperKapat(10 * 60000); yedegeGec();
    });
    function gonder(parcalar, oran) {
      birak();
      var t0 = Date.now(), b64 = wavB64(parcalar, oran);
      try { if (cb.bekliyor) cb.bekliyor(); } catch (e) {}
      sttIste("/stt", { audio: b64, secenekler: cb.secenekler ? cb.secenekler() : [] }, 9000).then(function (j) {
        if (kapali) return;
        var metin = String((j && j.text) || "").trim();
        if (metin) cb.sonuc([metin], true, "whisper");
        bitir(hata(metin ? "anlasilmadi" : "sessiz", metin ? "Anlaşılamadı." : "Bir şey duyamadım."));
      }).catch(function () {
        if (kapali) return;
        whisperKapat(3 * 60000);
        // kaydedilen söz kaybolmasın diye kullanıcıya tekrar söyletmek gerekir; yedek tanıyıcı hemen açılır
        bildir("Sesli cevap sunucusuna ulaşılamadı, telefonun tanıyıcısıyla dinliyorum. Tekrar söyle.");
        yedegeGec();
        if (window.ARENA_STT_LOG) window.ARENA_STT_LOG("hata", Date.now() - t0);
      });
    }
    return { kapat: function () { if (yedekH) { yedekH.kapat(); return; } if (kapali) return; kapali = true; birak(); mikBosta(); } };
  }
  function telefonOturumu(cb) {
    var p = yerelEklenti("SpeechRecognition");
    return p ? yerelOturum(p, cb) : webOturum(cb);
  }
  function oturumAc(cb) {
    dinlemeyiKes();
    var h = acAsil(cb);
    aktifOturum = h;
    return h;
  }
  function acAsil(cb) { return whisperUygun() ? whisperOturum(cb, function () { return telefonOturumu(cb); }) : telefonOturumu(cb); }
  function anlasilmadi(adaylar) {
    return hata("anlasilmadi", "Şıkkı anlayamadım" + (adaylar[0] ? " (“" + adaylar[0] + "”)" : "") + ". “A”, “be şıkkı” ya da cevabın kendisini söyle.");
  }
  // Tek seferlik dinleme: söylenen şıkkın indeksini döndürür.
  function dinle(secenekler) {
    jeton++;
    try { if (window.ArenaTTS) window.ArenaTTS.stop(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    return new Promise(function (ok, red) {
      var son = [], h = oturumAc({
        secenekler: function () { return secenekler; },
        sonuc: function (m, final) { son = m; if (!final) return; var i = eslestir(m, secenekler); if (i >= 0) { h.kapat(); ok(i); } },
        bitti: function (e) { var i = eslestir(son, secenekler); if (i >= 0) ok(i); else red(son.length ? anlasilmadi(son) : e); }
      });
    });
  }
  // Oyuncu okuma sırasında konuşmaya başladı: yalnız okuma susar, dinleme sürer.
  function okumayiKes() {
    if (!okuma.aktif) return;
    jeton++;
    okuma.kesildi = true; okuma.aktif = false; okuma.bitis = Date.now();
    try { if (window.ArenaTTS) window.ArenaTTS.stop(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function durdur() {
    jeton++;
    dinlemeNo++;
    dinlemeyiKes();
    mikBirak();
    if (okuma.aktif) { okuma.aktif = false; okuma.bitis = Date.now(); }
    try { if (window.ArenaTTS) window.ArenaTTS.stop(); } catch (e) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }
  // Uygulama arka plana geçince ses dursun ve arka planda yeni okuma başlamasın
  // (oyun sayacı arka planda sürüp sonraki soruyu okutuyordu). Capacitor "pause"/"resume" olaylarını document'a,
  // App eklentisi appStateChange'i verir; WebView her zaman visibilitychange göndermez.
  var arkada = false;
  function arkaPlan() { return arkada || document.hidden === true; }
  function arkayaGec() { arkada = true; durdur(); }
  function oneGel() { arkada = false; }
  document.addEventListener("visibilitychange", function () { if (document.hidden) arkayaGec(); else oneGel(); });
  document.addEventListener("pause", arkayaGec, false);
  document.addEventListener("resume", oneGel, false);
  if (typeof window.addEventListener === "function") { window.addEventListener("pagehide", arkayaGec); window.addEventListener("pageshow", oneGel); }
  try {
    var App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (App && App.addListener) App.addListener("appStateChange", function (d) { if (d && d.isActive === false) arkayaGec(); else oneGel(); });
  } catch (e) {}
  // Erkek sesi gerçekten var mı? (Telefon jokeri yalnızca varsa erkek kişi listeler; isim ve ses uyuşsun.)
  function erkekSesVar() {
    if (window.ArenaTTS && typeof window.ArenaTTS.speak === "function") return !!window.ArenaTTS.erkekVar;
    try {
      return (window.speechSynthesis.getVoices() || []).some(function (v) {
        return /^tr([-_]|$)/i.test(v.lang) && /\bmale\b|erkek|\bman\b|ahmet|mehmet|yusuf|burak|tolga|kerem|emre/i.test(v.name);
      });
    } catch (e) { return false; }
  }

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
  var ARA_BEKLE = 380, ARA_BEKLE_OKURKEN = 520; // ara sonuç bu kadar değişmeden kalırsa cevap sayılır
  function cevapAcik() { try { return localStorage.getItem(CEVAP_ANAHTAR) !== "0"; } catch (e) { return true; } }
  function cevapAyarla(acik) { try { localStorage.setItem(CEVAP_ANAHTAR, acik ? "1" : "0"); } catch (e) {} }
  // Mikrofonu açar, söyleneni şıkka çevirip o.cevapla(i) çağırır. Soru ve şıklar okunurken de dinler:
  // oyuncu okumanın bitmesini beklemeden cevabını söyleyebilir, ara sonuç (cümle bitmeden) değerlendirilir.
  //  o.secenekler() → şık metinleri, o.gecerli() → hâlâ aynı soru ve cevap bekleniyor mu,
  //  o.okunuyor() → soru şu an okunuyor mu (okuma sürerken sessizlik/yankı tekrar hakkı harcamaz),
  //  o.elendi(i) → şık elenmiş mi, o.durum("dinliyor" | "hazir"), o.tekrar → okuma bittikten sonra kaç kez yeniden dinlesin (varsayılan 2)
  function cevapDinle(o) {
    var no = ++dinlemeNo, kalan = o.tekrar == null ? 2 : o.tekrar;
    var durum = function (d) { try { if (o.durum) o.durum(d); } catch (e) {} };
    var disOkuma = function () { try { return !!(o.okunuyor && o.okunuyor()); } catch (e) { return false; } };
    var okunuyor = function () { return disOkuma() || okunuyorMu(); };
    function yeniden(ms) { setTimeout(bir, ms); }
    function bir() {
      if (no !== dinlemeNo) return;
      if (!o.gecerli()) { durum("hazir"); return; }
      // okuma sürerken mikrofon kapalı: düğme "Cevapla" der (basınca okuma susar, dinleme başlar); açılınca "Dinliyor…"
      durum("dinliyor"); // okuma sürerken de dinler
      var ok0 = okuma;
      // Okuma sürüyorsa yankı, oturumun başladığı anda okunan parçanın başından itibaren hizalanır.
      // Okuma bittikten sonra açılan oturum hoparlörü duymaz: yankı ayıklanmaz (ör. "Pasifik" D okunduktan hemen sonra).
      var yakin = ok0.aktif, bas0 = ok0.aktif ? ok0.bas[Math.max(0, ok0.no)] : 0;
      var aday = -1, adayT = null, sonDuyulan = [], elenmis = false, bitti = false, h = null, yorumda = false;
      // Yankı bağlamı: hangi okumanın hangi aralığıyla hizalanacak (okuma yoksa null)
      function baglam() {
        var ok = okuma;
        if (ok.kesildi && Date.now() - ok.bitis < 6000) return { R: ok.kelime, bas: ok.bas[Math.max(0, ok.no)], son: ok.bas[Math.max(0, ok.no) + 1], onek: true };
        if (ok !== ok0) { // oturum sürerken yeni okuma başladı
          if (!ok.aktif && Date.now() - ok.bitis > 1500) return null;
          return { R: ok.kelime, bas: ok.aktif ? ok.bas[Math.max(0, ok.no - 1)] : 0, son: ok.aktif ? ok.bas[ok.no + 1] : ok.kelime.length };
        }
        if (!ok.kelime.length || !yakin) return null; // okuma yok ya da bu oturumdan çok önce bitmişti
        // okuma sürerken yalnız şu an ve bir önceki okunan parça yankı sayılır (oyuncu daha önce okunan şıkkı söyleyebilir)
        return { R: ok.kelime, bas: ok.aktif ? Math.max(bas0, ok.bas[Math.max(0, ok.no - 1)]) : bas0, son: ok.aktif ? ok.bas[ok.no + 1] : ok.kelime.length };
      }
      function kabul(i) {
        if (bitti || no !== dinlemeNo) return;
        bitti = true; clearTimeout(adayT);
        if (h) h.kapat(); if (aktifOturum === h) aktifOturum = null;
        if (!o.gecerli()) { durum("hazir"); return; }
        durum("hazir");
        o.cevapla(i);
      }
      function sonuc(adaylar, final, kaynak, ara) {
        if (bitti || no !== dinlemeNo || yorumda) return;
        if (!o.gecerli()) { bitti = true; if (h) h.kapat(); durum("hazir"); return; }
        var b = baglam(), okurken = okunuyor() && !(okuma.kesildi && Date.now() - okuma.bitis < 6000); // okumayı oyuncu kestiyse söz yankı değildir
        var oyuncu = adaylar.map(function (a) {
          var t = b ? yankiAyikla(a, b.R, b.bas, b.son, b.onek) : a;
          if (okurken && (b ? t.split(" ").length > 3 : yankiMi(t))) return ""; // okuma sürerken uzun kalıntı yankıdır
          return t;
        }).filter(function (t) { return normal(t); });
        if (!oyuncu.length) { if (final && !ara) oturumBitti(null); return; }
        sonDuyulan = oyuncu;
        var i = eslestir(oyuncu, o.secenekler());
        if (i >= 0 && o.elendi && o.elendi(i)) { elenmis = true; i = -1; }
        if (i < 0 && final && !ara && kaynak === "whisper" && !elenmis && !okurken && /[a-z]/.test(normal(oyuncu[0]))) {
          // Telefon eşleştiremedi: sözü dil modeline yorumlat ("şu okyanus olan, büyük olan…" gibi)
          yorumda = true; aday = -1; clearTimeout(adayT);
          sikYorumla(oyuncu[0], o.secenekler()).then(function (j) {
            yorumda = false;
            if (bitti || no !== dinlemeNo) return;
            if (j >= 0 && o.elendi && o.elendi(j)) { elenmis = true; j = -1; }
            if (j >= 0) kabul(j); else oturumBitti(null);
          });
          return;
        }
        if (i < 0) { aday = -1; clearTimeout(adayT); if (final && !ara) oturumBitti(null); return; }
        if (final || i === aday) { kabul(i); return; }
        aday = i; clearTimeout(adayT);
        adayT = setTimeout(function () { kabul(i); }, okurken ? ARA_BEKLE_OKURKEN : ARA_BEKLE);
      }
      function oturumBitti(e) {
        if (bitti || no !== dinlemeNo || yorumda) return;
        if (aday >= 0) { kabul(aday); return; }
        bitti = true; clearTimeout(adayT);
        if (h) h.kapat(); if (aktifOturum === h) aktifOturum = null;
        if (!o.gecerli()) { durum("hazir"); return; }
        var kod = e && e.kod;
        if (kod === "izin" || kod === "desteklenmiyor") { durum("hazir"); bildir(e.message); return; }
        var mesaj = elenmis ? "Bu şık elendi, başka bir şık söyle." : sonDuyulan.length ? anlasilmadi(sonDuyulan).message : "";
        if (okunuyor()) { if (mesaj) bildir(mesaj); yeniden(60); return; }
        if (kalan-- > 0) { if (mesaj) bildir(mesaj); yeniden(elenmis ? 120 : 250); return; }
        durum("hazir");
        bildir(mesaj || "Ses algılanamadı. “Cevapla”ya basıp tekrar dene.");
      }
      h = oturumAc({ sonuc: sonuc, bitti: oturumBitti, secenekler: function () { return o.secenekler(); }, okunuyor: okunuyor, basladi: function () { if (no === dinlemeNo && !bitti) durum("dinliyor"); } });
    }
    bir();
    return no;
  }
  function cevapDinlemeKes() { dinlemeNo++; dinlemeyiKes(); }

  window.ArenaSesli = { okumayiKes: okumayiKes, erkekSesVar: erkekSesVar, arkaPlan: arkaPlan, cevapAcik: cevapAcik, cevapAyarla: cevapAyarla, cevapDinle: cevapDinle, cevapDinlemeKes: cevapDinlemeKes, bildir: bildir, benzerlik: benzerlik, wavB64: wavB64, whisperUygun: whisperUygun, oku: oku, soyle: soyle, soyleParcali: soyleParcali, dinle: dinle, durdur: durdur, eslestir: eslestir, yankiMi: yankiMi, yankiAyikla: yankiAyikla, kelimeler: kelimeler, okumaMetni: okumaMetni, okumaParcalari: okumaParcalari, okunuyorMu: okunuyorMu, HARF: HARF };
  if (typeof module !== "undefined" && module.exports) module.exports = window.ArenaSesli;
})();
