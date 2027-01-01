// telefon-jokeri.js — Trilyoner "Telefon" jokeri (2026-11-26, Çift Cevap'ın yerine).
// Rastgele 3 Türk ismi listelenir; biri seçilince numara çevrilir (tuş sesleri), "dııt… dııt" diye çalar,
// telefon açılır ve arkadaş her seferinde farklı bir cümleyle bir şık söyler. Söylediği şık %85 doğrudur.
//  ArenaTelefon.ac({ secenekler, dogru, acik, bitti(oneri) })  → arama ekranı; bitti(-1) vazgeçildi demektir
//  ArenaTelefon.isimler(n, rnd), .oneri(dogru, acik, rnd), .cumle(oneri, secenekler, rnd)  → test edilebilir saf işlevler
(function () {
  "use strict";
  if (window.ArenaTelefon) return;
  var HARF = ["A", "B", "C", "D"], DOGRULUK = 0.85;

  var ERKEK = ["Mehmet", "Ahmet", "Mustafa", "Ali", "Hüseyin", "Hasan", "İbrahim", "Murat", "Emre", "Burak", "Serkan", "Volkan", "Kemal", "Osman", "Yusuf", "Ömer", "Cem", "Can", "Barış", "Tolga", "Onur", "Kaan", "Erdem", "Selim", "Levent", "Tarık", "Halil", "Recep", "Uğur", "Oğuz"];
  var KADIN = ["Ayşe", "Fatma", "Emine", "Hatice", "Zeynep", "Elif", "Merve", "Esra", "Özlem", "Derya", "Gül", "Sibel", "Aslı", "Ebru", "Seda", "Burcu", "Hülya", "Nur", "Selin", "Ceren", "Melike", "Pınar", "Dilek", "Tuba", "Büşra", "Gizem", "Sevgi", "Yasemin", "Nilay", "Damla"];
  var SOYAD = ["Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Yıldız", "Yıldırım", "Öztürk", "Aydın", "Özdemir", "Arslan", "Doğan", "Kılıç", "Aslan", "Çetin", "Kara", "Koç", "Kurt", "Özkan", "Şimşek", "Polat", "Korkmaz", "Erdoğan", "Güneş", "Aksoy", "Tekin", "Bulut", "Avcı", "Taş", "Uçar"];
  var UNVAN = ["Lise arkadaşın", "Kuzenin", "Tarih öğretmeni", "Komşun", "İş arkadaşın", "Bilgi yarışması meraklısı", "Kitap kurdu dostun", "Üniversiteden arkadaşın", "Mahalleden arkadaşın", "Edebiyat öğretmeni", "Coğrafya öğretmeni", "Emekli öğretmen", "Bulmaca ustası", "Kütüphaneci arkadaşın"];
  var UNVAN_E = ["Teyzenin oğlu", "Amcanın oğlu", "Ağabeyinin arkadaşı"], UNVAN_K = ["Teyzenin kızı", "Amcanın kızı", "Ablanın arkadaşı"];

  var GIRIS = ["", "", "", "Alo! ", "Alo, efendim? Tamam, dinledim. ", "Hah, bunu biliyorum! ", "Alo, hemen söylüyorum. ", "Hmm, bir saniye… ", "Selam! Hiç beklemeden söyleyeyim. "];
  var KALIP = [
    "Bence cevap {L}, {M}.",
    "Ben doğru cevabın {L} şıkkı olduğunu düşünüyorum: {M}.",
    "Hiç düşünme, {M}! {L} şıkkı.",
    "Yüzde doksan eminim: {L}, {M}.",
    "Cevap {M}, yani {L} şıkkı.",
    "İçimden {L} geliyor. {M} diyorum.",
    "Çok emin değilim ama {M} derim. {L} şıkkı.",
    "Bunu geçenlerde okumuştum, {M}. {L} şıkkını işaretle.",
    "Kesinlikle {L}! {M}.",
    "Ben olsam {L} derdim, yani {M}.",
    "Aklıma ilk gelen {M}. Bence {L}.",
    "Şıklara bakınca {L} öne çıkıyor: {M}.",
    "{M}! Başka bir şey olamaz, {L} şıkkı.",
    "Bana kalırsa {L}. {M} olmalı."
  ];
  var sonKalip = -1;

  function rastgele(rnd) { return typeof rnd === "function" ? rnd : Math.random; }
  function sec(dizi, r) { return dizi[Math.floor(r() * dizi.length) % dizi.length]; }

  // Birbirinden farklı n kişi (ad + soyad, ünvan, cinsiyet): üçte ikisi erkek (3 kişide 2 erkek, 1 kadın), sıra karışık.
  // Ünvan cinsiyete uyar ("Teyzenin oğlu" yalnızca erkekte).
  function isimler(n, rnd) {
    var r = rastgele(rnd), liste = [], adlar = {}, unvanlar = {};
    n = n || 3;
    var erkekSay = Math.max(1, Math.min(n - 1, Math.round(n * 2 / 3))), cins = [];
    for (var c = 0; c < n; c++) cins.push(c < erkekSay);
    for (var x = cins.length - 1; x > 0; x--) { var y = Math.floor(r() * (x + 1)) % (x + 1), t = cins[x]; cins[x] = cins[y]; cins[y] = t; }
    for (var guvenlik = 0; liste.length < n && guvenlik < 300; guvenlik++) {
      var erkek = cins[liste.length];
      var ad = sec(erkek ? ERKEK : KADIN, r), soyad = sec(SOYAD, r), unvan = sec(UNVAN.concat(erkek ? UNVAN_E : UNVAN_K), r);
      if (adlar[ad] || unvanlar[unvan]) continue;
      adlar[ad] = unvanlar[unvan] = 1;
      liste.push({ ad: ad + " " + soyad, ilk: ad, unvan: unvan, erkek: erkek, bas: ad.charAt(0) + soyad.charAt(0) });
    }
    return liste;
  }
  // acik: elenmemiş şıkların indeksleri. %85 doğru şık, değilse açık yanlışlardan biri.
  function oneri(dogru, acik, rnd) {
    var r = rastgele(rnd), yanlis = (acik || [0, 1, 2, 3]).filter(function (i) { return i !== dogru; });
    if (!yanlis.length || r() < DOGRULUK) return dogru;
    return yanlis[Math.floor(r() * yanlis.length) % yanlis.length];
  }
  // Her seferinde söyleyiş değişir: aynı kalıp art arda gelmez
  function cumle(i, secenekler, rnd) {
    var r = rastgele(rnd), k = Math.floor(r() * KALIP.length) % KALIP.length;
    if (k === sonKalip) k = (k + 1) % KALIP.length;
    sonKalip = k;
    var m = String((secenekler || [])[i] == null ? "" : secenekler[i]).trim();
    return (sec(GIRIS, r) + KALIP[k]).replace(/\{L\}/g, HARF[i]).replace(/\{M\}/g, m);
  }

  // ---------------------------------------------------------------- sesler (Web Audio, dosya gerekmez)
  var ctx = null;
  function ses() {
    try {
      if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
      if (ctx.state === "suspended" && ctx.resume) ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  // Tüm telefon sesleri yumuşak bir "telefon hattı" süzgecinden geçer (sert, cızırtılı sinüs yerine)
  var hat = null;
  function cikis(c) {
    if (hat && hat.context === c) return hat;
    var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400; lp.Q.value = 0.5;
    var hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 280; hp.Q.value = 0.5;
    var kmp = c.createDynamicsCompressor(); kmp.threshold.value = -20; kmp.ratio.value = 3;
    lp.connect(hp); hp.connect(kmp); kmp.connect(c.destination);
    hat = lp; return hat;
  }
  // yumusak: sesin sonu kısa bir sönümle biter (tuş "tık"ı gibi)
  function ton(frekanslar, bas, sure, ses0, yumusak) {
    var c = ses(); if (!c) return;
    var g = c.createGain(), t = c.currentTime + bas, v = ses0 || 0.1, acilis = yumusak ? 0.006 : 0.04;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + acilis);
    if (yumusak) g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    else { g.gain.setValueAtTime(v, t + Math.max(acilis, sure - 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t + sure); }
    g.connect(cikis(c));
    frekanslar.forEach(function (f) { var o = c.createOscillator(); o.type = "sine"; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + sure + 0.02); });
  }
  var DTMF = { 0: [941, 1336], 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477] };
  // Numara çevirme: akıllı telefondaki gibi kısa, kısık tuş sesleri; düzenli ritim. Süreyi (sn) döndürür.
  function cevir() {
    var no = "05" + String(Math.floor(30 + Math.random() * 25)) + String(Math.floor(1000000 + Math.random() * 8999999)), t = 0;
    no.split("").forEach(function (d, i) { ton(DTMF[d], t, 0.11, 0.035, true); t += 0.16 + (i === 3 || i === 6 ? 0.12 : 0); });
    return t + 0.5;
  }
  // Çalma sesi: Türkiye/Avrupa hattı 425 Hz, 1 sn çalar 3 sn susar; yumuşak giriş-çıkış, kısık
  function cal(bas, kez) { for (var k = 0; k < kez; k++) ton([425], bas + k * 2.4, 1.0, 0.07); return bas + kez * 2.4 - 1.0; }
  // Telefon açılma: kısa "tık" + hat açılma hışırtısı
  function ac(bas) {
    var c = ses(); if (!c) return;
    var t = c.currentTime + bas, n = Math.floor(c.sampleRate * 0.18), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * (i < c.sampleRate * 0.012 ? 1 : 0.25);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.7; g.gain.value = 0.25;
    s.buffer = b; s.connect(f); f.connect(g); g.connect(cikis(c)); s.start(t);
  }
  function kapat(bas) { for (var k = 0; k < 3; k++) ton([425], bas + k * 0.32, 0.18, 0.06); }

  // ---------------------------------------------------------------- arayüz
  function stilEkle() {
    if (document.getElementById("arenaTelefonStil")) return;
    var st = document.createElement("style"); st.id = "arenaTelefonStil";
    st.textContent = [
      "#arenaTelefon{position:fixed;inset:0;z-index:100150;display:flex;align-items:center;justify-content:center;padding:16px;background:#020616d9;backdrop-filter:blur(3px);font-family:system-ui,sans-serif;color:#fff}",
      "#arenaTelefon .tj-kart{width:min(380px,100%);border-radius:22px;padding:20px 18px 18px;background:linear-gradient(180deg,#152a63,#0a1638);border:2px solid #d9a93f;box-shadow:0 18px 40px #000c,inset 0 1px 0 #ffffff22;text-align:center}",
      "#arenaTelefon h3{margin:0 0 4px;font-size:20px;color:#ffd77a;letter-spacing:.3px}",
      "#arenaTelefon .tj-alt{margin:0 0 14px;font-size:14px;opacity:.85}",
      "#arenaTelefon .tj-kisi{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 10px;padding:11px 12px;border-radius:16px;border:1px solid #d9a93f88;background:#0d1d49;color:#fff;font:inherit;text-align:left;cursor:pointer}",
      "#arenaTelefon .tj-kisi:active{transform:scale(.97);background:#163070}",
      "#arenaTelefon .tj-av{flex:none;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;font-weight:900;font-size:17px;color:#2a1800;background:linear-gradient(180deg,#ffe9a6,#d08a12)}",
      "#arenaTelefon .tj-av.k{background:linear-gradient(180deg,#ffd0e4,#d0607f);color:#3a0018}",
      "#arenaTelefon .tj-ad{display:block;font-weight:800;font-size:16px}#arenaTelefon .tj-un{display:block;font-size:12.5px;opacity:.75}",
      "#arenaTelefon .tj-ara{margin-left:auto;font-size:22px}",
      "#arenaTelefon .tj-vazgec{margin-top:4px;padding:10px 22px;border-radius:999px;border:1px solid #ffffff44;background:transparent;color:#fff;font:700 14px system-ui,sans-serif}",
      "#arenaTelefon .tj-buyuk{width:92px;height:92px;margin:6px auto 12px;font-size:32px}",
      "#arenaTelefon .tj-durum{min-height:20px;font-size:15px;color:#ffd77a;font-weight:700}",
      "#arenaTelefon .tj-sure{font-size:13px;opacity:.7;min-height:17px;margin-top:2px}",
      "#arenaTelefon .tj-balon{margin:14px 0 4px;padding:13px 14px;border-radius:16px 16px 16px 4px;background:#ffffff14;border:1px solid #ffffff22;font-size:16px;line-height:1.4;text-align:left;min-height:22px}",
      "#arenaTelefon .tj-balon:empty{display:none}",
      "#arenaTelefon .tj-cal .tj-av{animation:tjNabiz 1s ease-in-out infinite}",
      "@keyframes tjNabiz{0%,100%{box-shadow:0 0 0 0 #ffd77a88}50%{box-shadow:0 0 0 14px #ffd77a00}}",
      "#arenaTelefon .tj-tamam{margin-top:12px;padding:11px 28px;border-radius:999px;border:0;background:linear-gradient(180deg,#ffe28a,#d39a1d);color:#2a1800;font:900 15px system-ui,sans-serif}"
    ].join("\n");
    document.head.appendChild(st);
  }
  function yaz(el, metin) { el.textContent = metin; }
  function konus(metin, erkek) {
    var tahmini = Math.min(14000, 1500 + metin.length * 85);
    var bekle = new Promise(function (r) { setTimeout(r, tahmini); });
    if (!window.ArenaSesli || typeof window.ArenaSesli.soyle !== "function") return bekle;
    // ses çalışmazsa da yazı okunabilecek kadar ekranda kalsın
    var enAz = new Promise(function (r) { setTimeout(r, Math.min(6000, 1200 + metin.length * 45)); });
    // cümle cümle söylenir: araya doğal duraklar girer, diksiyon acele etmez
    var parcalar = String(metin).split(/(?<=[.!?…])\s+/).filter(Boolean), A = window.ArenaSesli;
    var soz = typeof A.soyleParcali === "function" ? A.soyleParcali(parcalar, erkek ? "male" : undefined) : A.soyle(metin, erkek ? "male" : undefined);
    return Promise.all([Promise.race([Promise.resolve(soz).catch(function () {}), bekle]), enAz]);
  }

  function aramaEkrani(o) {
    stilEkle();
    var eski = document.getElementById("arenaTelefon"); if (eski) eski.remove();
    var kok = document.createElement("div"); kok.id = "arenaTelefon"; kok.setAttribute("role", "dialog"); kok.setAttribute("aria-label", "Telefon jokeri");
    var kisiler = isimler(3);
    kok.innerHTML = '<div class="tj-kart"><h3>📞 Telefon Jokeri</h3><p class="tj-alt">Kimi aramak istersin?</p><div class="tj-liste"></div><button type="button" class="tj-vazgec">Vazgeç</button></div>';
    var liste = kok.querySelector(".tj-liste"), bitti = false;
    function son(i) { if (bitti) return; bitti = true; try { kok.remove(); } catch (e) {} if (o.bitti) o.bitti(i); }
    kisiler.forEach(function (k) {
      var b = document.createElement("button"); b.type = "button"; b.className = "tj-kisi";
      b.innerHTML = '<i class="tj-av' + (k.erkek ? "" : " k") + '"></i><span><b class="tj-ad"></b><small class="tj-un"></small></span><span class="tj-ara">📞</span>';
      b.querySelector(".tj-av").textContent = k.bas; b.querySelector(".tj-ad").textContent = k.ad; b.querySelector(".tj-un").textContent = k.unvan;
      b.onclick = function () { ara(k); };
      liste.appendChild(b);
    });
    kok.querySelector(".tj-vazgec").onclick = function () { son(-1); };
    document.body.appendChild(kok);

    function ara(k) {
      ses(); // ses bağlamı dokunuşla açılsın (mobil tarayıcı kuralı)
      var i = oneri(o.dogru, o.acik), metin = cumle(i, o.secenekler);
      if (o.secildi) try { o.secildi(i); } catch (e) {}
      var kart = kok.querySelector(".tj-kart");
      kart.className = "tj-kart tj-cal";
      kart.innerHTML = '<i class="tj-av tj-buyuk' + (k.erkek ? "" : " k") + '"></i><h3></h3><div class="tj-durum">Aranıyor…</div><div class="tj-sure"></div><div class="tj-balon"></div>';
      kart.querySelector(".tj-av").textContent = k.bas; yaz(kart.querySelector("h3"), k.ad);
      var durum = kart.querySelector(".tj-durum"), sure = kart.querySelector(".tj-sure"), balon = kart.querySelector(".tj-balon");
      var t1 = cevir(), kez = 2 + (Math.random() < 0.5 ? 1 : 0), t2 = cal(t1, kez);
      setTimeout(function () { if (!bitti) yaz(durum, "Çalıyor…"); }, t1 * 1000);
      setTimeout(function () {
        if (bitti) return;
        ac(0); kart.className = "tj-kart";
        yaz(durum, k.ilk + " bağlandı");
        var bas = Date.now(), sayac = setInterval(function () { var s = Math.floor((Date.now() - bas) / 1000); yaz(sure, "00:" + (s < 10 ? "0" : "") + s); }, 250);
        setTimeout(function () {
          if (bitti) { clearInterval(sayac); return; }
          yaz(balon, "“" + metin + "”");
          konus(metin, k.erkek).then(function () {
            clearInterval(sayac);
            if (bitti) return;
            kapat(0.15); yaz(durum, "Görüşme bitti");
            var tamam = document.createElement("button"); tamam.type = "button"; tamam.className = "tj-tamam"; tamam.textContent = "Tamam";
            tamam.onclick = function () { son(i); };
            kart.appendChild(tamam);
            setTimeout(function () { son(i); }, 2600);
          });
        }, 450);
      }, t2 * 1000);
    }
    return { kapat: function () { son(-1); } };
  }

  window.ArenaTelefon = { ac: aramaEkrani, isimler: isimler, oneri: oneri, cumle: cumle, KALIP: KALIP, DOGRULUK: DOGRULUK };
  if (typeof module !== "undefined" && module.exports) module.exports = window.ArenaTelefon;
})();
