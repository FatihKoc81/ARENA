/* ARENA yeni oyunlar 2. grup (sahip 2026-11-28, Play Store örneklerinin oynanışı; görünüm ARENA'nın kendi tarzı):
   matchTriple = Raf Eşleştir (raftaki aynı 3 ürünü yan yana getir), carJam = Otobüs (arabaları park yerinden çıkar,
   aynı renkli yolcuları bindir), halkalar (halkaları döndür, renkleri birleştir).
   Kurallar saf fonksiyonlar; testler tests/oyunlar3.test.js. */
(function (G) {
  "use strict";
  var W = typeof window !== "undefined" ? window : G;
  function karistir(a, rnd) { rnd = rnd || Math.random; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ================================================================== RAF EŞLEŞTİR
  // raf = { on: [x,x,x] (null boş), arka: [[...3], ...] }. Ürün başka rafın boş yerine taşınır; ön sırada 3 aynı ürün silinir,
  // ön sıra boşalınca arkadaki sıra öne gelir.
  // Raf ürünleri (sahip 2026-12-15 videosu: oyuncak, meyve, çiçek, içecek… çeşit çeşit): 0-15 çizim, gerisi emoji
  var URUN2 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, "🧸", "🦆", "🥑", "🍇", "🍌", "🍦", "🍩", "🧁", "🍓", "🍉", "🍍", "🥕", "🌽", "🌷", "🌻", "🪴", "🎁", "🎈", "🚀", "🎒", "🐰", "🍯", "🍫", "🍭", "⚽", "🧃", "☕", "🍒", "🥥", "🧀"];
  var URUN = ["🥤", "🧃", "🍎", "🍌", "🍇", "🍪", "🧁", "🍩", "🥕", "🍋", "🍓", "🧀", "🥛", "🍫", "🍭", "🧸"];
  // Market ürünleri (sahip 2026-11-30, Play Store'daki raf oyunları gibi): şişe, kutu, kavanoz… çizimle, 3B ışıklı.
  // Her tür = biçim + renk; aynı biçimin türleri renkten ayrılır.
  var RENKU = { kir: ["#ff8a80", "#e53935", "#8e1b18"], mav: ["#82c4ff", "#1e88e5", "#0d3f7a"], sar: ["#fff59d", "#fbc02d", "#a77800"], tur: ["#ffcc80", "#fb8c00", "#a04f00"],
    cam: ["#a5f3ff", "#00acc1", "#005f6b"], pem: ["#ffb3cf", "#ec407a", "#8c1747"], mor: ["#d9a7ff", "#8e24aa", "#4a0f5e"], yes: ["#b9f6a6", "#43a047", "#1b5e20"] };
  var URUN_T = [[0, "kir"], [1, "mav"], [2, "sar"], [3, "tur"], [4, "cam"], [5, "pem"], [6, "mor"], [7, "yes"], [0, "yes"], [1, "kir"], [2, "mav"], [3, "mor"], [4, "kir"], [5, "sar"], [6, "tur"], [7, "pem"]];
  function urunSvg(i) {
    var t = URUN_T[i % URUN_T.length], c = RENKU[t[1]], g = "url(#ru" + i + ")", id = "ru" + i,
      d = '<defs><linearGradient id="' + id + '" x1="0" x2="1"><stop offset="0" stop-color="' + c[1] + '"/><stop offset=".28" stop-color="' + c[0] + '"/><stop offset=".55" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs>',
      L = '<rect x="10" y="38" width="20" height="13" rx="3" fill="#fff" opacity=".9"/><circle cx="20" cy="44.5" r="4" fill="' + c[1] + '"/>', b;
    switch (t[0]) {
      case 0: b = '<path d="M16 4h8v6c0 4 8 6 8 14v34q0 4-4 4H12q-4 0-4-4V24c0-8 8-10 8-14z" fill="' + g + '"/><rect x="15" y="1" width="10" height="6" rx="1.5" fill="' + c[2] + '"/>' + L; break; // şişe
      case 1: b = '<rect x="6" y="12" width="28" height="50" rx="4" fill="' + g + '"/><ellipse cx="20" cy="13" rx="14" ry="3.5" fill="#d9dde3"/><ellipse cx="20" cy="13" rx="9" ry="2" fill="#aab1bb"/><rect x="6" y="30" width="28" height="18" fill="#fff" opacity=".85"/><text x="20" y="43" font-size="10" font-weight="900" text-anchor="middle" fill="' + c[2] + '" font-family="sans-serif">' + (i < 8 ? "COLA" : "SODA") + "</text>"; break; // kutu içecek
      case 2: b = '<rect x="4" y="6" width="32" height="56" rx="2.5" fill="' + g + '"/><rect x="4" y="6" width="32" height="7" fill="' + c[2] + '" opacity=".55"/><circle cx="20" cy="36" r="9" fill="#fff" opacity=".9"/><circle cx="20" cy="36" r="5" fill="' + c[1] + '"/><rect x="9" y="17" width="22" height="5" rx="2" fill="#fff" opacity=".8"/>'; break; // gevrek kutusu
      case 3: b = '<rect x="5" y="24" width="30" height="38" rx="8" fill="' + g + '"/><rect x="7" y="16" width="26" height="10" rx="3" fill="' + c[2] + '"/><rect x="7" y="16" width="26" height="3" rx="1.5" fill="#fff" opacity=".35"/><rect x="9" y="36" width="22" height="14" rx="3" fill="#fff" opacity=".9"/><circle cx="20" cy="43" r="4" fill="' + c[1] + '"/>'; break; // kavanoz
      case 4: b = '<path d="M8 22l12-12 12 12v38q0 2-2 2H10q-2 0-2-2z" fill="' + g + '"/><path d="M8 22l12-12 12 12z" fill="#fff" opacity=".55"/><rect x="17" y="6" width="6" height="6" rx="1" fill="' + c[2] + '"/>' + L; break; // süt kutusu
      case 5: b = '<rect x="9" y="22" width="22" height="40" rx="9" fill="' + g + '"/><rect x="16" y="12" width="8" height="11" fill="#eceff1"/><path d="M14 8h16v5H14z" fill="#cfd8dc"/><rect x="26" y="8" width="8" height="3" rx="1.5" fill="#cfd8dc"/>' + L; break; // şampuan
      case 6: b = '<path d="M5 10l3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3v50l-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3z" fill="' + g + '"/><ellipse cx="20" cy="35" rx="11" ry="8" fill="#fff" opacity=".9"/><text x="20" y="38.5" font-size="9" font-weight="900" text-anchor="middle" fill="' + c[2] + '" font-family="sans-serif">CİPS</text>'; break; // cips
      default: b = '<path d="M7 18h26l-4 44H11z" fill="' + g + '"/><rect x="5" y="14" width="30" height="6" rx="3" fill="#f5f5f5"/><path d="M8 14q12-10 24 0z" fill="#fafafa" opacity=".9"/><rect x="22" y="0" width="3" height="12" rx="1.5" transform="rotate(12 23 6)" fill="' + c[2] + '"/>' + L; // bardak
    }
    return '<svg viewBox="0 0 40 64" aria-hidden="true">' + d + b + "</svg>";
  }
  var RF = {
    // Sahip 2026-12-15 videosu: ekranı dolduran çok raflı dolap, her rafta 3 ürün, arka sıra yok; boşalan raf "TÜKENDİ" kasası olur.
    boyut: function (seviye) { var S = Math.min(15, 9 + 3 * seviye), C = 3; return { S: S - S % C, C: C }; }, // sahip 2026-12-16 videosu: hep 3 sütun, büyük raflar
    uret: function (seviye, rnd) {
      rnd = rnd || Math.random;
      var S = RF.boyut(seviye).S, bos = S >= 24 ? 9 : 6, tur = (3 * S - bos) / 3, kume = [];
      var cesit = karistir(URUN2.map(function (_, i) { return i; }), rnd);
      for (var t = 0; t < tur; t++) for (var k = 0; k < 3; k++) kume.push(cesit[t % cesit.length]);
      for (var d = 0; d < 50; d++) {
        var yuva = karistir(kume.concat(new Array(bos).fill(null)), rnd), raflar = [];
        for (var r = 0; r < S; r++) raflar.push({ on: yuva.slice(r * 3, r * 3 + 3), arka: [] });
        if (!RF.eslesen(raflar).length && !RF.sikisti(raflar)) return raflar;
      }
      return raflar;
    },
    tasi: function (raflar, kr, kp, hr) {
      var u = raflar[kr].on[kp]; if (u == null || kr === hr || raflar[hr].kapali) return false;
      var bos = raflar[hr].on.indexOf(null); if (bos < 0) return false;
      raflar[kr].on[kp] = null; raflar[hr].on[bos] = u;
      RF.temizle(raflar); return true;
    },
    // sürükle-bırak: ürünü hedef rafın belirli boş yuvasına koyar (yuva doluysa ilk boş yuva); eşleşmeyi silmez
    koy: function (raflar, kr, kp, hr, hp) {
      var u = raflar[kr].on[kp]; if (u == null || kr === hr || raflar[hr].kapali) return -1;
      var h = raflar[hr].on; if (hp == null || h[hp] != null) hp = h.indexOf(null); if (hp < 0) return -1;
      raflar[kr].on[kp] = null; h[hp] = u; RF.oneAl(raflar[kr]); return hp;
    },
    // ön sıra boşalınca arka sıra öne gelir (eşleşmeden de)
    oneAl: function (x) { var g = false; while (x.on.every(function (v) { return v == null; }) && x.arka.length) { x.on = x.arka.shift(); g = true; } return g; },
    eslesen: function (raflar) { var o = []; raflar.forEach(function (x, i) { if (x.on[0] != null && x.on[0] === x.on[1] && x.on[1] === x.on[2]) o.push(i); }); return o; },
    sikisti: function (raflar) { return !RF.eslesen(raflar).length && raflar.every(function (x) { return x.kapali || x.on.indexOf(null) < 0; }); },
    temizle: function (raflar) {
      var sil = 0;
      raflar.forEach(function (x) {
        if (x.on[0] != null && x.on[0] === x.on[1] && x.on[1] === x.on[2]) { x.on = [null, null, null]; sil++; if (!x.arka.length) x.kapali = true; }
        while (x.on.every(function (v) { return v == null; }) && x.arka.length) x.on = x.arka.shift();
      });
      return sil;
    },
    bitti: function (raflar) { return raflar.every(function (x) { return x.on.every(function (v) { return v == null; }) && !x.arka.length; }); }
  };

  // ================================================================== OTOBÜS (araba park)
  // N×N park alanı; araba 2 hücre, baş yönünde kenara kadar yol boşsa çıkar ve bekleme cebine (5 yer) girer.
  // Kuyruktaki yolcular (renk) öndeki sırayla cepte aynı renk arabaya biner (4 koltuk); dolan araba gider.
  var OT = {
    N: 6, CEP: 5, KOLTUK: 4,
    yolBos: function (arabalar, idx, N) {
      var a = arabalar[idx], d = a.yon, r = Math.floor(a.bas / N) + d[0], c = (a.bas % N) + d[1], dolu = {};
      arabalar.forEach(function (o, j) { if (o && j !== idx) { dolu[o.bas] = 1; dolu[o.kuyruk] = 1; } });
      while (r >= 0 && r < N && c >= 0 && c < N) { if (dolu[r * N + c]) return false; r += d[0]; c += d[1]; }
      return true;
    },
    uret: function (seviye, rnd) {
      rnd = rnd || Math.random;
      var N = OT.N, renk = Math.min(6, 3 + Math.floor(seviye / 2)), dolu = {}, arabalar = [], hedef = Math.min(16, 7 + seviye), deneme = 0;
      var Y = [[0, 1], [1, 0], [0, -1], [-1, 0]];
      while (arabalar.length < hedef && deneme++ < 400) {
        var k = Math.floor(rnd() * N * N), d = Y[Math.floor(rnd() * 4)], r = Math.floor(k / N) - d[0], c = (k % N) - d[1];
        if (r < 0 || r >= N || c < 0 || c >= N) continue;
        var kuyruk = r * N + c; if (dolu[k] || dolu[kuyruk]) continue;
        dolu[k] = dolu[kuyruk] = 1; arabalar.push({ bas: k, kuyruk: kuyruk, yon: d, renk: arabalar.length % renk });
      }
      // çözülebilirlik: çıkamayanları at
      var kalan = arabalar.slice();
      while (kalan.some(Boolean)) {
        var cikti = false;
        for (var j = 0; j < kalan.length; j++) if (kalan[j] && OT.yolBos(kalan, j, N)) { kalan[j] = null; cikti = true; }
        if (!cikti) for (j = 0; j < kalan.length; j++) if (kalan[j]) { arabalar[j] = null; kalan[j] = null; break; }
      }
      arabalar = arabalar.filter(Boolean);
      var yolcu = []; arabalar.forEach(function (a) { for (var i = 0; i < OT.KOLTUK; i++) yolcu.push(a.renk); });
      // yolcuları ikili-dörtlü öbeklerle karıştır (oynanabilir kalsın)
      var obek = []; for (var i = 0; i < yolcu.length; i += 2) obek.push(yolcu.slice(i, i + 2));
      yolcu = [].concat.apply([], karistir(obek, rnd));
      return { arabalar: arabalar, cep: [], yolcu: yolcu, renkSay: renk };
    },
    bindir: function (st) {
      var bindi = 0;
      while (st.yolcu.length) {
        var y = st.yolcu[0], a = st.cep.filter(function (x) { return x.renk === y && x.dolu < OT.KOLTUK; })[0];
        if (!a) break;
        a.dolu++; st.yolcu.shift(); bindi++;
        if (a.dolu >= OT.KOLTUK) st.cep.splice(st.cep.indexOf(a), 1);
      }
      return bindi;
    },
    cikar: function (st, idx) {
      if (!st.arabalar[idx] || st.cep.length >= OT.CEP || !OT.yolBos(st.arabalar, idx, OT.N)) return false;
      st.cep.push({ renk: st.arabalar[idx].renk, dolu: 0 }); st.arabalar[idx] = null;
      OT.bindir(st); return true;
    },
    durum: function (st) {
      if (!st.yolcu.length && !st.arabalar.some(Boolean)) return "kazandi";
      if (st.cep.length >= OT.CEP && !st.cep.some(function (a) { return a.renk === st.yolcu[0]; })) return "kaybetti";
      return "";
    }
  };

  // ================================================================== HALKALAR
  // R×C halka; her halkanın 4 kapısı (K, D, G, B) renkli ya da boş. Komşu halkaların bakan kapıları aynı olmalı.
  // Dokununca halka saat yönünde 90° döner. Çözülmüş tahta üretilir, sonra halkalar rastgele döndürülür.
  var HL = {
    uret: function (R, C, renkSay, rnd) {
      rnd = rnd || Math.random;
      var h = []; for (var i = 0; i < R * C; i++) h.push([0, 0, 0, 0]);
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
        var i2 = r * C + c;
        if (c < C - 1 && rnd() < 0.7) { var k = 1 + Math.floor(rnd() * renkSay); h[i2][1] = k; h[i2 + 1][3] = k; }
        if (r < R - 1 && rnd() < 0.7) { var k2 = 1 + Math.floor(rnd() * renkSay); h[i2][2] = k2; h[i2 + C][0] = k2; }
      }
      var coz = h.map(function (x) { return x.slice(); });
      h.forEach(function (x, j) { var n = Math.floor(rnd() * 4); if (x.every(function (v, q) { return v === x[(q + 1) % 4]; })) n = 0; for (var t = 0; t < n; t++) HL.cevir(h, j); });
      if (HL.cozuldu(h, R, C)) { for (var j = 0; j < h.length; j++) if (!h[j].every(function (v, q) { return v === h[j][(q + 1) % 4]; })) { HL.cevir(h, j); break; } }
      return { h: h, R: R, C: C, coz: coz };
    },
    cevir: function (h, i) { var x = h[i]; h[i] = [x[3], x[0], x[1], x[2]]; },
    cozuldu: function (h, R, C) {
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
        var x = h[r * C + c];
        if ((c === C - 1 ? 0 : h[r * C + c + 1][3]) !== x[1]) return false;
        if ((r === R - 1 ? 0 : h[(r + 1) * C + c][0]) !== x[2]) return false;
        if (c === 0 && x[3]) return false; if (r === 0 && x[0]) return false;
      }
      return true;
    }
  };


  // ================================================================== HALKA ÇÖZ (sahip 2026-12-15 resmi: iç içe takılı renkli açık halkalar)
  // R×C halka, her birinin bir açıklığı var (0 yukarı, 1 sağ, 2 aşağı, 3 sol). Komşu iki halka, ikisinin de açıklığı
  // birbirine bakmıyorsa takılıdır. Halkaya dokun: hiçbir komşuya takılı değilse çıkar (puan), takılıysa 90° döner.
  var HC = {
    YON: [[-1, 0], [0, 1], [1, 0], [0, -1]],
    uret: function (R, C, renkSay, rnd) {
      rnd = rnd || Math.random;
      var h = [];
      for (var i = 0; i < R * C; i++) h.push({ a: Math.floor(rnd() * 4), r: Math.floor(rnd() * renkSay) });
      return { h: h, R: R, C: C };
    },
    komsu: function (o, i, q) { var r = Math.floor(i / o.C) + HC.YON[q][0], c = (i % o.C) + HC.YON[q][1]; if (r < 0 || c < 0 || r >= o.R || c >= o.C) return -1; var j = r * o.C + c; return o.h[j] ? j : -1; },
    takili: function (o, i, q) { var j = HC.komsu(o, i, q); return j >= 0 && o.h[i].a !== q && o.h[j].a !== (q + 2) % 4; },
    serbest: function (o, i) { if (!o.h[i]) return false; for (var q = 0; q < 4; q++) if (HC.takili(o, i, q)) return false; return true; },
    dokun: function (o, i) { // "cikti" | "dondu" | ""
      if (!o.h[i]) return "";
      if (HC.serbest(o, i)) { o.h[i] = null; return "cikti"; }
      o.h[i].a = (o.h[i].a + 1) % 4; return "dondu";
    },
    kalan: function (o) { return o.h.filter(Boolean).length; },
    // ipucu → { i, a }: i halkasını a yönüne çevir. Önce kendi dönüşüyle serbest kalabilen halka; yoksa tek takıldığı
    // komşusunun açıklığını ona çevirmek. Kenardaki halkalar her zaman böyle çözülür, bulmaca hep biter.
    ipucu: function (o) {
      var bir = null, i, t, q;
      for (i = 0; i < o.h.length; i++) {
        if (!o.h[i]) continue;
        for (t = 0; t < 4; t++) {
          var H = [];
          for (q = 0; q < 4; q++) { var j = HC.komsu(o, i, q); if (j >= 0 && t !== q && o.h[j].a !== (q + 2) % 4) H.push([j, (q + 2) % 4]); }
          if (!H.length) return { i: i, a: t };
          if (H.length === 1 && !bir) bir = { i: H[0][0], a: H[0][1] };
        }
      }
      return bir;
    }
  };

  // ================================================================== HALKALAR · petek (sahip 2026-12-15 ikinci resmi; 2026-12-19 kilit kuralı)
  // Halkalar petek ızgarada (eksenel q,r). Yönler: 0 yukarı, 1 sağ-yukarı, 2 sağ-aşağı, 3 aşağı, 4 sol-aşağı, 5 sol-yukarı.
  // Sahip 2026-12-19: türün asıl kuralı (kelepçeli açık halkalar). Her kelepçe bir halkaya (sahibi) aittir ve komşu
  // halkayı (hedef) kavrar. Kelepçesi bir halkayı kavrayan halka DÖNEMEZ. Hedef halka döndürülürken açıklığı kelepçenin
  // durduğu yere gelince kelepçe halkadan sıyrılır. Hiç kelepçe bağı kalmayan halka tahtadan çıkar.
  // Örnek (1. seviye): yeşil turuncuyu, kırmızı yeşili kavrar → önce turuncu döner ve çıkar, sonra yeşil, en son kırmızı.
  // Kelepçe kaydı: { s: sahip, t: hedef, y: hedefin sahibe bakan yönü, u: sahibin hedefe bakan yönü, rel: u - sahip.a, on }
  var HX = {
    YON: [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]],
    sekil: function (sev, rnd) { // seviyeye göre hücre listesi
      rnd = rnd || Math.random;
      if (sev <= 1) return [[0, -1], [0, 0], [-1, 1]];
      var R = sev <= 3 ? 1 : sev <= 12 ? 2 : 3, h = [];
      for (var q = -R; q <= R; q++) for (var r = -R; r <= R; r++) if (Math.abs(q + r) <= R) h.push([q, r]);
      var at = sev === 2 ? 3 : sev === 3 ? 1 : R === 2 ? Math.max(0, 9 - sev) : Math.max(4, 16 - sev), alt = sev <= 3 ? 4 : 5;
      // simetrik çıkarma: hücre ve sağ-sol aynası (q,r) ↔ (-q, r+q) birlikte gider, şekil hep dengeli görünür
      for (var k = 0, d = 0; k < at && d < 300; d++) {
        var c = h[Math.floor(rnd() * h.length)];
        if (!c[0] && !c[1]) continue; // merkez kalır
        var ay = [-c[0], c[1] + c[0]];
        var kalan = h.filter(function (x) { return !(x[0] === c[0] && x[1] === c[1]) && !(x[0] === ay[0] && x[1] === ay[1]); });
        if (kalan.length >= alt && HX.bagli(kalan)) { k += h.length - kalan.length; h = kalan; }
      }
      return h;
    },
    bagli: function (h) {
      if (!h.length) return true;
      var gor = { }, yig = [h[0]], say = 0, var_ = {};
      h.forEach(function (c) { var_[c[0] + "," + c[1]] = 1; });
      gor[h[0][0] + "," + h[0][1]] = 1;
      while (yig.length) { var c = yig.pop(); say++; HX.YON.forEach(function (y) { var k = (c[0] + y[0]) + "," + (c[1] + y[1]); if (var_[k] && !gor[k]) { gor[k] = 1; yig.push([c[0] + y[0], c[1] + y[1]]); } }); }
      return say === h.length;
    },
    uret: function (sev, renkSay, rnd) {
      rnd = rnd || Math.random;
      var hc = HX.sekil(sev, rnd), yer = {}, n = hc.length;
      var h = hc.map(function (c, i) { yer[c[0] + "," + c[1]] = i; return { q: c[0], r: c[1], a: 0, k: Math.floor(rnd() * renkSay) }; });
      // renkler: komşu halkalar aynı renk olmasın
      h.forEach(function (x, i) { for (var d = 0; d < 20; d++) { var ayni = HX.YON.some(function (y) { var j = yer[(x.q + y[0]) + "," + (x.r + y[1])]; return j !== undefined && j < i && h[j].k === x.k; }); if (!ayni) break; x.k = Math.floor(rnd() * renkSay); } });
      var kl = [], der = h.map(function () { return 0; });
      if (sev <= 1) { // ekran görüntüsündeki ilk seviye: turuncu üstte, yeşil ortada, kırmızı sol-aşağıda
        h[0].k = 2; h[0].a = 2; h[1].k = 5; h[1].a = 1; h[2].k = 4; h[2].a = 5;
        kl = [{ s: 1, t: 0, y: 3, u: 0 }, { s: 2, t: 1, y: 4, u: 1 }];
      } else {
        // bağlar: rastgele ağaç + seviyeyle artan birkaç ek bağ; yönleri rastgele sıradan (sıra büyük olan sahip) → döngü yok, her tahta çözülür
        var sira = karistir(h.map(function (_, i) { return i; }), rnd), rk = []; sira.forEach(function (i, s) { rk[i] = s; });
        var ek = Math.min(12, Math.floor(sev / 2)), kenar = [];
        h.forEach(function (x, i) { for (var y = 0; y < 3; y++) { var j = yer[(x.q + HX.YON[y][0]) + "," + (x.r + HX.YON[y][1])]; if (j !== undefined) kenar.push([i, y, j]); } });
        karistir(kenar, rnd);
        var ana = h.map(function (_, i) { return i; }), kok = function (i) { while (ana[i] !== i) i = ana[i] = ana[ana[i]]; return i; };
        kenar.forEach(function (e) {
          var a = kok(e[0]), b = kok(e[2]), al = a !== b;
          if (!al && !(ek > 0 && der[e[0]] < 4 && der[e[2]] < 4)) return;
          if (al) ana[a] = b; else ek--;
          der[e[0]]++; der[e[2]]++;
          var s = rk[e[0]] > rk[e[2]] ? e[0] : e[2], t = s === e[0] ? e[2] : e[0], u = s === e[0] ? e[1] : (e[1] + 3) % 6;
          kl.push({ s: s, t: t, y: (u + 3) % 6, u: u });
        });
        // açıklık hiçbir bağın yönüne bakmasın (kelepçe hemen düşmesin, sap halkanın gövdesine otursun)
        h.forEach(function (x, i) {
          var dolu = {}; kl.forEach(function (c) { if (c.s === i) dolu[c.u] = 1; if (c.t === i) dolu[c.y] = 1; });
          var bos = [0, 1, 2, 3, 4, 5].filter(function (y) { return !dolu[y]; });
          if (bos.length) { x.a = bos[Math.floor(rnd() * bos.length)]; return; }
          // altı yönü de bağlı (çok seyrek): açıklık bir gelen kelepçeye bakar, o kelepçe baştan açık sayılır
          var gel = kl.filter(function (c) { return c.t === i; }), c0 = gel[0] || kl.filter(function (c) { return c.s === i; })[0];
          x.a = c0.t === i ? c0.y : c0.u; if (c0.t === i) c0.bos = 1;
        });
      }
      kl.forEach(function (c) { c.rel = (c.u - h[c.s].a + 6) % 6; c.on = !c.bos; delete c.bos; });
      return { h: h, yer: yer, kl: kl };
    },
    aktif: function (o, c) { return c.on && !!o.h[c.s] && !!o.h[c.t]; },
    // kelepçesi bir halkayı kavrayan halka dönemez
    kilitli: function (o, i) { return !!o.h[i] && o.kl.some(function (c) { return c.s === i && HX.aktif(o, c); }); },
    serbest: function (o, i) { return !!o.h[i] && !o.kl.some(function (c) { return (c.s === i || c.t === i) && HX.aktif(o, c); }); },
    // i halkasını adim × 60° döndür (+ saat yönü). Açıklık her ara konumdan geçer; kelepçe yerine gelen açıklık o kelepçeyi bırakır.
    dondur: function (o, i, adim) {
      var x = o.h[i]; if (!x || HX.kilitli(o, i)) return -1;
      var bir = adim < 0 ? -1 : 1, say = 0;
      for (var n = 0; n < Math.abs(adim); n++) {
        x.a = (x.a + bir + 6) % 6;
        o.kl.forEach(function (c) { if (c.t === i && HX.aktif(o, c) && c.y === x.a) { c.on = false; say++; } });
      }
      return say;
    },
    dokun: function (o, i) { // "cikti" | "dondu" | "kilitli" | ""
      if (!o.h[i]) return "";
      if (HX.serbest(o, i)) { o.h[i] = null; return "cikti"; }
      return HX.dondur(o, i, 1) < 0 ? "kilitli" : "dondu";
    },
    kalan: function (o) { return o.h.filter(Boolean).length; },
    // ipucu → { i, a }: dönebilen (kelepçesi kimseyi kavramayan) ve üstünde kelepçe olan halkayı, saat yönünde en yakın kelepçenin yerine çevir.
    ipucu: function (o) {
      var en = null;
      for (var i = 0; i < o.h.length; i++) {
        var x = o.h[i]; if (!x) continue;
        if (HX.serbest(o, i)) return { i: i, a: x.a };
        if (HX.kilitli(o, i)) continue;
        o.kl.forEach(function (c) { if (c.t === i && HX.aktif(o, c)) { var d = (c.y - x.a + 6) % 6; if (!en || d < en.d) en = { d: d, i: i, a: c.y }; } });
      }
      return en && { i: en.i, a: en.a };
    }
  };
  var Kural = { RF: RF, OT: OT, HL: HL, HC: HC, HX: HX, URUN: URUN, URUN2: URUN2 };
  if (typeof module !== "undefined" && module.exports) { module.exports = Kural; return; }
  W.ArenaOyunlar3 = Kural;
  var A = W.ArenaOyunlar2; if (!A || !A.ekle) return;
  function oku(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  (function () {
    var st = document.createElement("style"); st.id = "ao3Css";
    st.textContent = [
      // Sahip 2026-12-15 tasarımı: lacivert mağaza sahnesi, altın başlık + defne, bilgi şeridi, Seviye / altın süre / Hamle hapları,
      // ışıklı ahşap dolap (her gözde tavan lambası), turuncu "Baştan".
      "#ao2:has(.rfo)>.h{display:none}#ao2 .g:has(.rfo){padding:0;justify-content:stretch;overflow:hidden}",
      "#ao2 .rfo{flex:1;width:100%;min-height:0;position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(6px,1.4vh,12px);padding:calc(env(safe-area-inset-top) + 8px) 10px calc(env(safe-area-inset-bottom) + 12px);background:radial-gradient(ellipse 60% 34% at 50% 30%,#ffd27a22,transparent 70%),radial-gradient(ellipse at 50% 0%,#24345e 0%,#141d3a 45%,#0b1024 100%);overflow:hidden}",
      "#ao2 .rfo::before{content:'';position:absolute;left:0;right:0;bottom:0;height:22%;background:linear-gradient(180deg,#0e1430,#080b18);border-top:1px solid #2a3560;pointer-events:none}",
      "#ao2 .rfo>*{position:relative;z-index:1}#ao2 .rfo .rfo-bitki{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 2px);z-index:0;font-size:clamp(46px,15vw,84px);filter:drop-shadow(0 6px 8px #000a);pointer-events:none}#ao2 .rfo .rfo-bitki.sol{left:-6px}#ao2 .rfo .rfo-bitki.sag{right:-6px;transform:scaleX(-1)}",
      "#ao2 .rfo-bas{width:min(100%,520px);display:grid;grid-template-columns:48px minmax(0,1fr) 48px;align-items:center}",
      "#ao2 .rfo-geri,#ao2 .rfo-soru{width:46px;height:46px;display:grid;place-items:center;padding:0;border:2px solid #7a86d8;background:linear-gradient(180deg,#3b3f8a,#1f2257);box-shadow:0 0 12px #6f7cff66,inset 0 2px 0 #fff3,0 4px 0 #0c0e2e;color:#fff}",
      "#ao2 .rfo-geri{border-radius:14px}#ao2 .rfo-soru{border-radius:50%;font-weight:950;font-size:24px}#ao2 .rfo-geri svg{width:24px;height:24px}",
      "#ao2 .rfo-baslik{display:flex;flex-direction:column;align-items:center;min-width:0}#ao2 .rfo-magaza{width:clamp(38px,11vw,54px);height:auto;margin-bottom:-4px;filter:drop-shadow(0 3px 6px #000a)}",
      "#ao2 .rfo-ad{display:flex;align-items:center;gap:2px}#ao2 .rfo-ad svg{width:clamp(18px,5vw,26px);height:auto;flex:none}#ao2 .rfo-ad svg.sag{transform:scaleX(-1)}",
      "#ao2 .rfo-ad b{font-size:clamp(25px,8vw,40px);font-weight:950;line-height:1.05;white-space:nowrap;background:linear-gradient(180deg,#fff8dc 0%,#ffe08a 40%,#e2a33a 70%,#fff1c0 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #6b3a0c) drop-shadow(0 4px 6px #000b)}",
      "#ao2 .rfo-bilgi{width:min(100%,480px);padding:7px 14px;border-radius:999px;text-align:center;font-weight:700;font-size:clamp(12.5px,3.6vw,15px);color:#eef1ff;background:linear-gradient(180deg,#1c2654,#121a3e);border:1.5px solid #4d5fb8;box-shadow:0 0 10px #4d5fb855;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      "#ao2 .rfo-ust{width:min(100%,520px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}",
      "#ao2 .rfo-ust>span{display:flex;align-items:center;gap:6px;min-width:0;padding:7px 12px 7px 8px;border-radius:999px;background:linear-gradient(180deg,#232a5c,#151a40);border:1.5px solid #5262c0;box-shadow:0 0 10px #4d5fb844;color:#fff;font-weight:900;font-size:clamp(13px,3.8vw,16px);white-space:nowrap}#ao2 .rfo-ust>span:last-child{justify-self:end}#ao2 .rfo-ust>span:first-child{justify-self:start}",
      "#ao2 .rfo-ust>span i{font-style:normal;font-size:1.3em;line-height:1}",
      "#ao2 .rfo-sure{display:flex;align-items:center;gap:6px;min-width:clamp(104px,30vw,150px);justify-content:center;padding:6px 16px;border-radius:999px;background:linear-gradient(180deg,#4a2a10,#2b1606);border:2.5px solid #f2b24a;box-shadow:0 0 16px #ffae3a88,inset 0 2px 0 #fff3;color:#fff4d8;font-weight:950;font-size:clamp(20px,6.4vw,28px);font-variant-numeric:tabular-nums}#ao2 .rfo-sure i{font-style:normal;font-size:.85em}#ao2 .rfo-sure.az{color:#ff5a5a;border-color:#ff5a5a;animation:rfoNab .8s infinite}",
      "#ao2 .dolap{position:relative;display:grid;gap:clamp(3px,1vw,6px);padding:clamp(6px,2vw,12px);border-radius:16px;background:linear-gradient(180deg,#c47a3c,#9a5522 40%,#7a3f16);border:2px solid #e0a061;box-shadow:inset 0 2px 0 #ffd3a055,inset 0 -3px 0 #5a2a0c,0 0 30px #ff9a3a33,0 18px 36px #000d}",
      "#ao2 .raf{position:relative;min-width:0;min-height:0;container-type:size;border-radius:5px;background:radial-gradient(ellipse 70% 55% at 50% 4%,#ffcf8a55,transparent 70%),linear-gradient(180deg,#2a1608 0%,#3d2210 55%,#6a3c17 100%);box-shadow:inset 0 0 0 2px #7a4419,inset 0 6px 10px -3px #000c,inset 3px 0 6px -2px #000a,inset -3px 0 6px -2px #000a;overflow:hidden}",
      "#ao2 .raf::before{content:'';position:absolute;top:3%;left:36%;right:36%;height:5%;min-height:3px;border-radius:0 0 50% 50%;background:#fff4d0;box-shadow:0 0 6px 2px #ffd27a,0 0 18px 4px #ffb84d88;z-index:4}",
      "#ao2 .raf::after{content:'';position:absolute;left:0;right:0;bottom:0;height:11%;background:linear-gradient(180deg,#f4b874,#c9813f 45%,#8a4a1a);box-shadow:0 -3px 6px #ffb05a55,0 -1px 0 #ffd9a6;z-index:3}",
      "#ao2 .raf.hedef{box-shadow:inset 0 0 0 3px #7cff6b,inset 0 6px 10px -3px #000c}",
      "#ao2 .raf.kasa{display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(180deg,#e9b87e 0 22%,#d89f62 22% 24%),#e2ad72;box-shadow:inset 0 0 0 2px #c58a4e,inset 0 0 12px #9a5d2a88;animation:rfoKasa .4s ease-out}",
      "#ao2 .raf.kasa::after{display:none}#ao2 .raf.kasa span{display:flex;align-items:center;gap:3px;padding:3% 7%;border:max(2px,1.6cqw) solid #d43b33;border-radius:999px;color:#d43b33;font-weight:950;font-size:min(14cqw,26cqh);letter-spacing:.5px;transform:rotate(-6deg);background:#fff2}",
      "#ao2 .raf.kasa small{font-size:.8em}@keyframes rfoKasa{0%{transform:scale(.6);opacity:0}100%{transform:none;opacity:1}}",
      "#ao2 .urun i.em{font-style:normal;font-size:min(30cqw,62cqh);line-height:1;display:block}#ao2 .rfo-ucan i.em{font-style:normal}",
      "#ao2 .rfo-kombo{height:18px;margin:-4px 0;color:#fff;font-weight:950;text-shadow:0 2px 0 #7a3d17,0 0 8px #ff8a00}",
      "#ao2 .dolap-alan{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;container-type:size}",
      "#ao2 .raf .sira{position:absolute;left:5%;right:5%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end}",
      "#ao2 .raf .sira.on{z-index:2;bottom:11%;height:78%;left:3%;right:3%}",
      "#ao2 .raf .sira.arka{z-index:1;bottom:26%;height:62%;left:12%;right:12%;filter:brightness(.38) saturate(.6);pointer-events:none}",
      "#ao2 .urun{display:flex;align-items:flex-end;justify-content:center;height:100%;min-width:0;font-size:min(29cqw,56cqh);line-height:1;touch-action:none;position:relative}",
      "#ao2 .sira.arka .urun{font-size:min(24cqw,44cqh)}",
      "#ao2 .urun svg{height:96%;width:auto;max-width:100%;display:block}#ao2 .rfo-ucan svg{width:1em;height:1.6em;display:block}",
      "#ao2 .urun b{display:flex;align-items:flex-end;justify-content:center;height:100%;width:100%;font-weight:400;filter:drop-shadow(0 3px 2px #0008);transform-origin:50% 100%;transition:transform .12s}",
      "#ao2 .urun.sec b{transform:translateY(-14%) scale(1.12);filter:drop-shadow(0 0 6px #ffe36b) drop-shadow(0 4px 3px #0008)}",
      "#ao2 .urun.tasindi b{visibility:hidden}",
      "#ao2 .urun.gel b{animation:rfoGel .32s ease-out}#ao2 .sira.on.one b{animation:rfoOne .35s ease-out}",
      "#ao2 .urun.pat b{animation:rfoPat .38s ease-in forwards}",
      "#ao2 .rfo-ucan{position:fixed;z-index:100200;pointer-events:none;font-size:clamp(30px,11vw,54px);line-height:1;transform:translate(-50%,-70%) scale(1.15);filter:drop-shadow(0 8px 6px #0009)}",
      ".rfo-yildiz{position:fixed;z-index:100200;pointer-events:none;font-size:22px;animation:rfoYil .6s ease-out forwards}",
      "#ao2 .rfo-alt{display:flex;justify-content:center;padding-top:2px}#ao2 .rfo-alt button{display:flex;align-items:center;gap:12px;min-width:min(62vw,280px);justify-content:center;padding:clamp(10px,2vh,15px) 30px;border-radius:999px;border:2.5px solid #ffd08a;background:linear-gradient(180deg,#f7a43c,#d86a12 55%,#a8480a);color:#fff;font-weight:950;font-size:clamp(22px,6.6vw,30px);text-shadow:0 2px 0 #7a3208;box-shadow:0 0 22px #ff9a2e99,inset 0 2px 0 #ffe2b0,0 5px 0 #6e2a04}#ao2 .rfo-alt button svg{width:1em;height:1em}",
      "#ao2 .rfo-yardim{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:#000a}#ao2 .rfo-yardim div{width:min(86vw,340px);padding:18px 18px 16px;border-radius:20px;background:linear-gradient(180deg,#232a5c,#141a40);border:2px solid #5262c0;box-shadow:0 0 24px #4d5fb877;color:#eef1ff;font-weight:700;line-height:1.45}#ao2 .rfo-yardim b{display:block;font-size:20px;margin-bottom:6px;color:#ffe08a}#ao2 .rfo-yardim button{margin-top:12px;width:100%;padding:11px;border:0;border-radius:14px;background:linear-gradient(180deg,#f7a43c,#d86a12);color:#fff;font-weight:950}",
      "#ao2 .rfo-son{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:#0008}#ao2 .rfo-son div{width:min(84vw,320px);padding:20px;border-radius:22px;text-align:center;background:linear-gradient(180deg,#fff6df,#ffd99a);border:4px solid #7a3d17;color:#5a2a0e;box-shadow:0 18px 40px #000a}",
      "#ao2 .rfo-son b{display:block;font-size:24px;font-weight:950}#ao2 .rfo-son i{display:block;font-style:normal;font-size:38px;letter-spacing:4px;margin:8px 0}#ao2 .rfo-son p{margin:6px 0 14px;font-weight:700}",
      "#ao2 .rfo-son button{padding:12px 20px;border:0;border-radius:16px;background:linear-gradient(180deg,#59d65b,#2a9a33);color:#fff;font-weight:950;font-size:17px;box-shadow:0 4px 0 #1d6b23}",
      "@keyframes rfoGel{0%{transform:scale(1.3)}100%{transform:none}}@keyframes rfoOne{0%{transform:translateY(-12%) scale(.86);filter:brightness(.4)}100%{transform:none}}",
      "@keyframes rfoPat{0%{transform:scale(1)}40%{transform:scale(1.35) translateY(-10%)}100%{transform:scale(0) translateY(-40%);opacity:0}}",
      ".rfo-yildiz.rfo-uc{font-size:28px;animation:rfoUc .7s cubic-bezier(.45,0,.75,.6) forwards}@keyframes rfoUc{0%{transform:scale(.6)}20%{transform:scale(1.35)}100%{transform:translate(var(--x),var(--y)) scale(.7);opacity:.85}}",
      "@keyframes rfoYil{0%{transform:translate(0,0) scale(.4);opacity:1}100%{transform:translate(var(--x),var(--y)) scale(1);opacity:0}}@keyframes rfoNab{50%{transform:scale(1.08)}}",
      "@media (prefers-reduced-motion:reduce){#ao2 .urun b,.rfo-yildiz,#ao2 .rfo-sure.az{animation:none!important;transition:none}}",
      "#ao2 .park{display:grid;gap:4px;width:min(92vw,400px);aspect-ratio:1;padding:8px;border-radius:16px;background:#3b4250;box-shadow:inset 0 0 0 3px #5a6274}",
      "#ao2 .park button{border:0;border-radius:9px;padding:0;color:#fff;font-weight:900;font-size:clamp(16px,5vw,24px);box-shadow:inset 0 -4px 0 #0004,inset 0 2px 0 #fff5}",
      "#ao2 .park button.salla{animation:ao3s .3s}@keyframes ao3s{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}",
      "#ao2 .cep{display:flex;gap:6px}#ao2 .cep span{width:56px;height:38px;border-radius:9px;border:2px dashed #ffffff55;display:grid;place-items:center;font-size:12px;font-weight:900}",
      "#ao2 .kuyruk{display:flex;gap:3px;flex-wrap:wrap;justify-content:center;max-width:min(94vw,420px)}#ao2 .kuyruk i{width:14px;height:22px;border-radius:7px 7px 4px 4px}",
      "#ao2 .halka{width:min(94vw,420px);background:#fff8e6;border-radius:18px;box-shadow:0 12px 30px #000a}",
    ].join("\n");
    document.head.appendChild(st);
  })();
  var RNK = ["#e84b45", "#2698e8", "#35bb82", "#f2b83f", "#a66be0", "#f078b4"];

  // ---------------------------------------------------------------- Raf Eşleştir
  // Görünüm market rafı türündeki oyunlar gibi (sahip 2026-11-30): ekranı dolduran ahşap dolap, raflarda büyük ürünler,
  // arka sıra koyu görünür; ürün parmakla sürüklenip başka rafın boş yerine bırakılır (dokun-dokun da çalışır),
  // aynı 3 ürün patlar, arka sıra öne gelir; süre, kombo ve yıldız.
  var rf = null, rfSaat = 0, rfSur = null;
  function rfSure(sev) { return 40 + 12 * RF.boyut(sev).S; }
  function rfUrun(i) { var x = URUN2[i]; return typeof x === "number" ? urunSvg(x) : '<i class="em">' + x + "</i>"; }
  // Zorluk (sahip 2026-12-19): zorluk.js; yoksa Orta
  function ZR(k, a) { return W.ArenaZorluk ? W.ArenaZorluk.k(k, a) : a[1]; }
  function rfYeni(sev) {
    sev = sev || Number(oku("arenaRafSeviye") || 1);
    rf = { sev: sev, raflar: RF.uret(sev), sec: null, hamle: 0, kalan: Math.round(rfSure(sev) * ZR("matchTriple", [1.5, 1, 0.75, 0.55])), top: Math.round(rfSure(sev) * ZR("matchTriple", [1.5, 1, 0.75, 0.55])), kombo: 0, sonEs: 0, son: "", kilit: false, gel: null, one: {} };
    rfZaman();
  }
  function rfZaman() {
    clearInterval(rfSaat);
    rfSaat = setInterval(function () {
      var el = document.querySelector("#ao2 .rfo-sure"), sn = el && el.querySelector(".sn");
      if (!rf || !el || !document.querySelector("#ao2 .rfo") || document.getElementById("ao2").style.display === "none") { clearInterval(rfSaat); return; }
      if (rf.son || rf.yardim) return;
      rf.kalan--; sn.textContent = rfSaatYaz(rf.kalan); el.classList.toggle("az", rf.kalan <= 10);
      if (rf.kalan <= 0) { rf.son = "sure"; rfCiz(); }
    }, 1000);
  }
  function rfSaatYaz(n) { n = Math.max(0, n); return Math.floor(n / 60) + ":" + ("0" + (n % 60)).slice(-2); }
  // dolap ekranı doldurur: 3 sütun, raf oranı en/boy 1:1.05, alanın eni ya da boyu hangisi yetiyorsa
  // dolap ekranı doldurur: C sütun, raf en/boy 1:0.78
  function rfBoyut() { var C = RF.boyut(rf.sev).C, R = Math.ceil(rf.raflar.length / C), k = 0.78; var en = "min(100cqw,calc(100cqh * " + C + " / " + (R * k).toFixed(2) + "),620px)"; return "width:" + en + ";height:calc(" + en + " * " + (R * k / C).toFixed(3) + ");grid-template-columns:repeat(" + C + ",minmax(0,1fr));grid-template-rows:repeat(" + R + ",minmax(0,1fr))"; }
  var RF_MAGAZA = '<svg class="rfo-magaza" viewBox="0 0 64 52" aria-hidden="true"><rect x="6" y="14" width="52" height="34" rx="4" fill="#2b3566" stroke="#ffd27a" stroke-width="2"/><rect x="12" y="24" width="18" height="20" rx="2" fill="#1e88e5"/><rect x="34" y="24" width="18" height="20" rx="2" fill="#43a047"/><rect x="12" y="27" width="18" height="5" fill="#fff" opacity=".85"/><rect x="34" y="27" width="18" height="5" fill="#fff" opacity=".85"/><rect x="8" y="44" width="48" height="4" rx="1" fill="#e5ad70"/>' +
    [0, 1, 2, 3, 4].map(function (k) { return '<path d="M' + (4 + k * 11.2) + ' 4h11.2v12a5.6 5.6 0 0 1-11.2 0z" fill="' + (k % 2 ? "#fff" : "#e53935") + '"/>'; }).join("") + '<rect x="3" y="2" width="58" height="4" rx="2" fill="#c62828"/></svg>';
  function rfDefne(c) {
    var h = '<svg class="' + c + '" viewBox="0 0 30 60" aria-hidden="true"><defs><linearGradient id="rfDf' + c + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#e0a630"/><stop offset="1" stop-color="#8a5a10"/></linearGradient></defs><path d="M24 57C8 46 4 28 13 4" fill="none" stroke="url(#rfDf' + c + ')" stroke-width="2.2" stroke-linecap="round"/>';
    for (var k = 0; k < 6; k++) { var t = k / 6, x = 22 - 14 * Math.sin(t * 2.2), y = 53 - t * 48, a = -40 - t * 60; h += '<ellipse cx="' + (x - 4).toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="5" ry="2" transform="rotate(' + a.toFixed(0) + " " + (x - 4).toFixed(1) + " " + y.toFixed(1) + ')" fill="url(#rfDf' + c + ')"/><ellipse cx="' + (x + 3).toFixed(1) + '" cy="' + (y - 2).toFixed(1) + '" rx="5" ry="2" transform="rotate(' + (a + 70).toFixed(0) + " " + (x + 3).toFixed(1) + " " + (y - 2).toFixed(1) + ')" fill="url(#rfDf' + c + ')"/>'; }
    return h + "</svg>";
  }
  function rfYildiz() { var o = rf.kalan / rf.top; return o > 0.5 ? 3 : o > 0.25 ? 2 : 1; }
  function rfCiz() {
    var h = '<div class="rfo"><i class="rfo-bitki sol" aria-hidden="true">🪴</i><i class="rfo-bitki sag" aria-hidden="true">🪴</i>' +
      '<div class="rfo-bas"><button class="rfo-geri" data-a="kapat" aria-label="Geri"><svg viewBox="0 0 24 24"><path d="M20 12H6m6-7-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<div class="rfo-baslik">' + RF_MAGAZA + '<div class="rfo-ad">' + rfDefne("") + "<b>Raf Eşleştir</b>" + rfDefne("sag") + '</div></div><button class="rfo-soru" data-a="yardim" aria-label="Nasıl oynanır">?</button></div>' +
      '<div class="rfo-bilgi">Ürünleri sürükle, aynı 3 ürünü aynı rafa diz.</div>' +
      '<div class="rfo-ust"><span><i>⭐</i>Seviye ' + rf.sev + '</span><div class="rfo-sure' + (rf.kalan <= 10 ? " az" : "") + '"><i>⏱️</i><span class="sn">' + rfSaatYaz(rf.kalan) + "</span></div><span><i>💎</i>Hamle " + rf.hamle + "</span></div>" +
      '<div class="rfo-kombo">' + (rf.kombo > 1 ? "KOMBO x" + rf.kombo : "") + '</div><div class="dolap-alan"><div class="dolap" style="' + rfBoyut() + '">';
    rf.raflar.forEach(function (x, r) {
      if (x.kapali) { h += '<div class="raf kasa" data-raf="' + r + '"><span>TÜKENDİ<small>✕</small></span></div>'; return; }
      h += '<div class="raf" data-raf="' + r + '">';
      h += '<div class="sira on' + (rf.one[r] ? " one" : "") + '">';
      x.on.forEach(function (u, p) {
        var c = "urun" + (rf.sec && rf.sec[0] === r && rf.sec[1] === p ? " sec" : "") + (rf.gel && rf.gel[0] === r && rf.gel[1] === p ? " gel" : "");
        h += '<span class="' + c + '" data-r="' + r + '" data-p="' + p + '">' + (u != null ? "<b>" + rfUrun(u) + "</b>" : "") + "</span>";
      });
      h += "</div></div>";
    });
    h += '</div></div><div class="rfo-alt"><button data-a="yeni"><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.05-4.95" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M18 3v5h-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>Baştan</button></div>';
    if (rf.yardim) h += '<div class="rfo-yardim"><div><b>Nasıl oynanır?</b>Bir ürünü parmağınla tutup başka rafın boş yerine sürükle (ya da önce ürüne, sonra boş yere dokun). Aynı rafa aynı 3 ürünü dizince ürünler satılır, raf "TÜKENDİ" olur. Süre bitmeden tüm rafları boşalt; hızlı eşleştirmeler kombo ve ek süre verir.<button data-a="yardimKapat">Anladım</button></div></div>';
    if (rf.son === "kazandi") { var y = rfYildiz(); h += '<div class="rfo-son"><div><b>Seviye ' + rf.sev + ' tamam!</b><i>' + "⭐".repeat(y) + "☆".repeat(3 - y) + "</i><p>" + rf.hamle + " hamle · " + (rf.top - rf.kalan) + ' sn</p><button data-a="sonraki">Sonraki seviye ›</button></div></div>'; }
    else if (rf.son) h += '<div class="rfo-son"><div><b>' + (rf.son === "sure" ? "Süre doldu!" : "Hamle kalmadı!") + "</b><p>Raflarda boş yer kalmadı ya da süre bitti. Yeniden dene.</p><button data-a=\"yeni\">Tekrar dene</button></div></div>";
    A.ciz(h + "</div>");
    rf.gel = null; rf.one = {};
  }
  function rfUcYildiz(x, y) {
    var h = document.querySelector("#ao2 .rfo-ust span"); if (!h) return;
    var hb = h.getBoundingClientRect(), z = document.createElement("span"); z.className = "rfo-yildiz rfo-uc"; z.textContent = "⭐";
    z.style.left = (x - 14) + "px"; z.style.top = (y - 14) + "px";
    z.style.setProperty("--x", Math.round(hb.left + 22 - x) + "px"); z.style.setProperty("--y", Math.round(hb.top + hb.height / 2 - y) + "px");
    document.body.appendChild(z); setTimeout(z.remove.bind(z), 750);
  }
  // sahip 2026-12-16 videosu "Böyle akıcı olsun": konan ürün parmaktan / eski yerinden yeni yuvasına kayar
  var rfKayXY = null;
  function rfKay(r, p, x, y) {
    var u = document.querySelector('#ao2 .urun[data-r="' + r + '"][data-p="' + p + '"] b'); if (!u || x == null) return;
    var b = u.getBoundingClientRect(), dx = x - (b.left + b.width / 2), dy = y - (b.top + b.height / 2);
    if (Math.abs(dx) + Math.abs(dy) < 4) return;
    u.style.animation = "none"; u.style.transition = "none"; u.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.12)"; u.style.zIndex = "5";
    u.getBoundingClientRect();
    u.style.transition = "transform .2s cubic-bezier(.2,.8,.3,1.15)"; u.style.transform = "none";
    setTimeout(function () { u.style.zIndex = ""; u.style.transition = ""; }, 240);
  }
  function rfPatlat(r) {
    var raf = document.querySelector('#ao2 .raf[data-raf="' + r + '"]'); if (!raf) return;
    raf.querySelectorAll(".sira.on .urun").forEach(function (u) { u.classList.add("pat"); });
    var b = raf.getBoundingClientRect(), kok = document.getElementById("ao2");
    rfUcYildiz(b.left + b.width / 2, b.top + b.height / 2);
    for (var k = 0; k < 7; k++) {
      var y = document.createElement("span"); y.className = "rfo-yildiz"; y.textContent = k % 2 ? "✨" : "⭐";
      var a = Math.PI * 2 * k / 7; y.style.left = (b.left + b.width / 2 - 11) + "px"; y.style.top = (b.top + b.height / 2 - 11) + "px";
      y.style.setProperty("--x", Math.round(Math.cos(a) * 60) + "px"); y.style.setProperty("--y", Math.round(Math.sin(a) * 50) + "px");
      document.body.appendChild(y); setTimeout(y.remove.bind(y), 650);
    }
  }
  function rfBirak(kr, kp, hr, hp) {
    var kxy = rfKayXY; rfKayXY = null;
    if (!kxy) { var ke = document.querySelector('#ao2 .urun[data-r="' + kr + '"][data-p="' + kp + '"] b'); if (ke) { var kb = ke.getBoundingClientRect(); kxy = [kb.left + kb.width / 2, kb.top + kb.height / 2]; } }
    var arkaVar = rf.raflar[kr].arka.length, yer = RF.koy(rf.raflar, kr, kp, hr, hp); if (yer < 0) return false;
    if (rf.raflar[kr].arka.length < arkaVar) rf.one[kr] = 1;
    rf.hamle++; rf.sec = null; rf.gel = kxy ? null : [hr, yer];
    rfCiz(); if (kxy) rfKay(hr, yer, kxy[0], kxy[1]);
    var es = RF.eslesen(rf.raflar);
    if (!es.length) { if (RF.sikisti(rf.raflar)) { rf.son = "sikisti"; rfCiz(); } return true; }
    var simdi = Date.now(); rf.kombo = simdi - rf.sonEs < 6000 ? rf.kombo + 1 : 1; rf.sonEs = simdi;
    if (rf.kombo > 1) rf.kalan += 2;
    rf.kilit = true; setTimeout(function () { es.forEach(rfPatlat); }, kxy ? 200 : 0);
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
    setTimeout(function () {
      if (!rf) return;
      es.forEach(function (r) { if (rf.raflar[r].arka.length) rf.one[r] = 1; });
      RF.temizle(rf.raflar); rf.kilit = false;
      if (RF.bitti(rf.raflar)) { rf.son = "kazandi"; var y = rfYildiz(); yaz("arenaRafSeviye", String(rf.sev + 1)); try { var e0 = JSON.parse(oku("arenaRafYildiz") || "{}"); e0[rf.sev] = Math.max(e0[rf.sev] || 0, y); yaz("arenaRafYildiz", JSON.stringify(e0)); } catch (e) {} }
      else if (RF.sikisti(rf.raflar)) rf.son = "sikisti";
      rfCiz();
    }, kxy ? 580 : 380);
    return true;
  }
  // sürükleme: ürünü parmak altında taşı, bırakılan rafın en yakın boş yuvasına koy; az hareket = dokunma (seç / bırak)
  function rfYuva(raf, x) {
    var r = Number(raf.dataset.raf), on = rf.raflar[r].on, en = null, ed = 1e9;
    raf.querySelectorAll(".sira.on .urun").forEach(function (u, p) { if (on[p] != null) return; var b = u.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - x); if (d < ed) { ed = d; en = p; } });
    return en;
  }
  document.addEventListener("pointerdown", function (e) {
    if (!rf || rf.son || rf.kilit) return;
    var u = e.target.closest && e.target.closest("#ao2 .rfo .sira.on .urun"); if (!u) return;
    var r = Number(u.dataset.r), p = Number(u.dataset.p);
    if (rf.raflar[r].on[p] == null) { rfSur = { bos: [r, p] }; return; }
    rfSur = { r: r, p: p, x: e.clientX, y: e.clientY, el: u, ucan: null };
    e.preventDefault();
  }, { passive: false });
  document.addEventListener("pointermove", function (e) {
    if (!rfSur || rfSur.bos) return;
    if (!rfSur.ucan) {
      if (Math.abs(e.clientX - rfSur.x) + Math.abs(e.clientY - rfSur.y) < 10) return;
      var f = document.createElement("div"); f.className = "rfo-ucan"; f.innerHTML = rfUrun(rf.raflar[rfSur.r].on[rfSur.p]);
      document.getElementById("ao2").appendChild(f); rfSur.ucan = f; rfSur.el.classList.add("tasindi"); rf.sec = null;
      document.querySelectorAll("#ao2 .urun.sec").forEach(function (x) { x.classList.remove("sec"); });
    }
    // sahip 2026-12-16 videosu: telefonda uçan ürün parmaktan kayık/görünmez kalıyordu (kapsayıcı fixed konumu kaydırıyor); ilk karede ölçülüp düzeltilir
    if (rfSur.dx == null) { rfSur.ucan.style.left = e.clientX + "px"; rfSur.ucan.style.top = e.clientY + "px"; var rb = rfSur.ucan.getBoundingClientRect(); rfSur.dx = e.clientX - (rb.left + rb.width / 2); rfSur.dy = (e.clientY - rb.height * 0.2) - (rb.top + rb.height / 2); }
    rfSur.ucan.style.left = (e.clientX + rfSur.dx) + "px"; rfSur.ucan.style.top = (e.clientY + rfSur.dy) + "px";
    document.querySelectorAll("#ao2 .raf.hedef").forEach(function (x) { x.classList.remove("hedef"); });
    var alt = document.elementFromPoint(e.clientX, e.clientY), raf = alt && alt.closest && alt.closest("#ao2 .raf");
    if (raf && Number(raf.dataset.raf) !== rfSur.r && !rf.raflar[Number(raf.dataset.raf)].kapali && rf.raflar[Number(raf.dataset.raf)].on.indexOf(null) >= 0) raf.classList.add("hedef");
  });
  function rfBitir(e) {
    var d = rfSur; rfSur = null; if (!d || !rf || rf.son || rf.kilit) return;
    if (d.bos) { // boş yuvaya dokunuldu: seçili ürün oraya
      if (rf.sec && rf.sec[0] !== d.bos[0]) rfBirak(rf.sec[0], rf.sec[1], d.bos[0], d.bos[1]);
      return;
    }
    if (d.ucan) {
      var ub = d.ucan.getBoundingClientRect(); rfKayXY = [ub.left + ub.width / 2, ub.top + ub.height / 2];
      d.ucan.remove();
      var alt = document.elementFromPoint(e.clientX, e.clientY), raf = alt && alt.closest && alt.closest("#ao2 .raf");
      if (raf && Number(raf.dataset.raf) !== d.r && rfBirak(d.r, d.p, Number(raf.dataset.raf), rfYuva(raf, e.clientX))) return;
      rfKayXY = null; rfCiz(); return;
    }
    // dokunma: seç; seçiliyken başka raftaki dolu ürüne dokunmak o rafa koymayı dener
    if (rf.sec && rf.sec[0] !== d.r) { if (rfBirak(rf.sec[0], rf.sec[1], d.r, null)) return; rf.sec = [d.r, d.p]; }
    else rf.sec = rf.sec && rf.sec[0] === d.r && rf.sec[1] === d.p ? null : [d.r, d.p];
    rfCiz();
  }
  document.addEventListener("pointerup", rfBitir);
  document.addEventListener("pointercancel", function () { if (rfSur && rfSur.ucan) { rfSur.ucan.remove(); rfSur = null; rfCiz(); } rfSur = null; });
  A.ekle("matchTriple", { ad: "Raf Eşleştir", alt: "Ürünleri sürükle, aynı 3 ürünü aynı rafa diz." }, function () { rfYeni(); rfCiz(); }, function (a) {
    if (a === "yardim") { rf.yardim = true; rfCiz(); return; }
    if (a === "yardimKapat") { rf.yardim = false; rfCiz(); return; }
    if (a === "yeni") { rfYeni(rf.sev); rfCiz(); return; }
    if (a === "sonraki") { rfYeni(rf.sev + 1); rfCiz(); }
  });

  // ---------------------------------------------------------------- Otobüs
  var ot = null;
  function otYeni(sev) { sev = sev || Number(oku("arenaOtobusSeviye") || 1); ot = { sev: sev, st: OT.uret(sev), salla: -1, msg: "Önü açık arabaya dokun: çıkar, aynı renk yolcular biner." }; }
  function otCiz() {
    var N = OT.N, st = ot.st, h = '<div class="ao-bar"><span>Seviye ' + ot.sev + "</span><span>Yolcu: " + st.yolcu.length + '</span></div><div class="kuyruk">' +
      st.yolcu.slice(0, 32).map(function (y) { return '<i style="background:' + RNK[y] + '"></i>'; }).join("") + (st.yolcu.length > 32 ? " …" : "") + '</div><div class="cep">';
    for (var c = 0; c < OT.CEP; c++) { var a = st.cep[c]; h += a ? '<span style="background:' + RNK[a.renk] + ';border:0">' + "●".repeat(a.dolu) + "○".repeat(OT.KOLTUK - a.dolu) + "</span>" : "<span>P</span>"; }
    h += '</div><div class="park" style="grid-template-columns:repeat(' + N + ',1fr);grid-template-rows:repeat(' + N + ',1fr)">';
    var ok = { "0,1": "→", "0,-1": "←", "1,0": "↓", "-1,0": "↑" };
    st.arabalar.forEach(function (a, j) {
      if (!a) return;
      var r1 = Math.floor(a.bas / N), c1 = a.bas % N, r2 = Math.floor(a.kuyruk / N), c2 = a.kuyruk % N;
      h += '<button data-a="car" data-i="' + j + '" class="' + (ot.salla === j ? "salla" : "") + '" style="grid-row:' + (Math.min(r1, r2) + 1) + "/" + (Math.max(r1, r2) + 2) + ";grid-column:" + (Math.min(c1, c2) + 1) + "/" + (Math.max(c1, c2) + 2) + ";background:" + RNK[a.renk] + '">' + ok[a.yon.join(",")] + "</button>";
    });
    A.ciz(h + '</div><div class="ao-msg">' + ot.msg + '</div><div class="ao-sec"><button data-a="yeni">↻ Baştan</button>' + (OT.durum(st) === "kazandi" ? '<button class="on" data-a="sonraki">Sonraki seviye</button>' : "") + "</div>");
  }
  A.ekle("carJam", { ad: "Otobüs", alt: "Arabaları çıkar, yolcuları bindir." }, function () { otYeni(); otCiz(); }, function (a, i) {
    if (a === "yeni") { otYeni(ot.sev); otCiz(); return; }
    if (a === "sonraki") { yaz("arenaOtobusSeviye", String(ot.sev + 1)); otYeni(ot.sev + 1); otCiz(); return; }
    if (a !== "car" || OT.durum(ot.st)) return;
    if (ot.st.cep.length >= OT.CEP) { ot.msg = "Park cebi dolu!"; otCiz(); return; }
    if (!OT.cikar(ot.st, i)) { ot.salla = i; ot.msg = "Önü kapalı!"; otCiz(); ot.salla = -1; return; }
    var d = OT.durum(ot.st); ot.msg = d === "kazandi" ? "🏆 Tüm yolcular bindi!" : d === "kaybetti" ? "Cep doldu, sıradaki yolcuya araba yok. Baştan dene." : "";
    otCiz();
  });

  // ---------------------------------------------------------------- Halkalar (sahip 2026-12-15 ikinci resmi: krem kağıt zemin, petek
  // dizilişli kalın renkli halkalar, kenetlerde kare kelepçe; üstte Seviye / puan hapı / çark, altta roket ve çekiç)
  var HX_RENK = [["#33b99c", "#1f8f74", "#136650"], ["#36aee6", "#1a8cc6", "#106592"], ["#ff9233", "#e8730c", "#a84f06"], ["#9a55ee", "#7a2fd6", "#561c9e"],
    ["#ea4a5f", "#c92f45", "#8e1d2e"], ["#55c43c", "#36a024", "#237016"], ["#4f72ec", "#2a4fd0", "#1b3596"]];
  var hl = null;
  function hlYeni(sev) {
    sev = sev || Number(oku("arenaHalkaSeviye") || 1);
    hl = { sev: sev, oy: hlUret(sev), puan: 0, hamle: 0, kombo: 0, sonC: 0, bitti: false, gecmis: [], ara: { roket: 3, cekic: sev >= 3 ? 2 : 0 }, ipH: 2, mod: "", ipucu: -1, cikan: [], ayar: false, sars: -1, not: "" };
  }
  function hlKlon(o) { return { h: o.h.map(function (x) { return x ? { q: x.q, r: x.r, a: x.a, k: x.k } : null; }), yer: o.yer, kl: o.kl.map(function (c) { return { s: c.s, t: c.t, y: c.y, u: c.u, rel: c.rel, on: c.on }; }) }; }
  // ipucuyla çözüm: kaç dokunuş (her dokunuş 60°) sürdüğü
  function hlCozum(o) {
    var k = hlKlon(o), m = 0, c;
    while (HX.kalan(k) && m < 400) {
      var ip = HX.ipucu(k); if (!ip) return 1e9;
      while (k.h[ip.i] && k.h[ip.i].a !== ip.a && m < 400) { HX.dondur(k, ip.i, 1); m++; }
      if (k.h[ip.i] && HX.serbest(k, ip.i)) k.h[ip.i] = null;
      do { c = 0; k.h.forEach(function (x, j) { if (x && HX.serbest(k, j)) { k.h[j] = null; c++; } }); } while (c);
    }
    return HX.kalan(k) ? 1e9 : m;
  }
  // Seviyeye uygun zorluk: birkaç aday tahta üretilir, çözüm uzunluğu ölçülür, hedefe en yakını seçilir.
  function hlUret(sev) {
    var zs = sev <= 1 ? 1 : Math.max(2, sev + ZR("halkalar", [-2, 0, 2, 4]));
    if (zs <= 1) return HX.uret(1, 7);
    var hedef = Math.min(60, 4 + Math.round(sev * 1.6)), en = null, fark = 1e9;
    for (var d = 0; d < 40; d++) {
      var o = HX.uret(zs, 7);
      if (o.h.some(function (x, j) { return HX.serbest(o, j); })) continue;
      var m = hlCozum(o); if (m >= 1e9) continue;
      var f = Math.abs(m - hedef); if (f < fark) { fark = f; en = o; } if (f <= 1) break;
    }
    return en || HX.uret(zs, 7);
  }
  function hlKopya() { return { h: hl.oy.h.map(function (x) { return x ? { q: x.q, r: x.r, a: x.a, k: x.k } : null; }), kl: hl.oy.kl.map(function (c) { return c.on; }), puan: hl.puan, hamle: hl.hamle }; }
  var HD = 100, HR = 38, BOS = 0.98;
  function hlXY(x) { return [0.866 * x.q * HD, (x.r + x.q / 2) * HD]; }
  function hlAci(a) { return (a * 60 - 90) * Math.PI / 180; }
  function hlYay(x, y, rad, a0, a1) { var p = function (a) { return [(x + rad * Math.cos(a)).toFixed(1), (y + rad * Math.sin(a)).toFixed(1)]; }, s0 = p(a0), s1 = p(a1); return "M" + s0[0] + " " + s0[1] + " A" + rad + " " + rad + " 0 1 1 " + s1[0] + " " + s1[1]; }
  function hlHalka(x, y, a, k, ek) {
    var ac = hlAci(a), rk = HX_RENK[k], yol = hlYay(x, y, HR, ac + BOS, ac - BOS + Math.PI * 2 - 0.0001);
    return '<path d="' + yol + '" fill="none" stroke="#5a3a1a22" stroke-width="15" stroke-linecap="round" transform="translate(2 4)"/>' +
      '<path d="' + yol + '" fill="none" stroke="' + rk[2] + '" stroke-width="14" stroke-linecap="round"/>' +
      '<path d="' + yol + '" fill="none" stroke="' + rk[1] + '" stroke-width="10.5" stroke-linecap="round"' + (ek || "") + '/>' +
      '<path d="' + hlYay(x, y, HR - 2.2, ac + BOS + 0.08, ac - BOS + Math.PI * 2 - 0.08) + '" fill="none" stroke="' + rk[0] + '" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>';
  }
  // Kelepçe: sahibin renginde kare yuva + sap. (cx,cy) yuvanın merkezi, don derece cinsinden sapın yönü (sahipten yuvaya).
  function hlKelepce(sx, sy, cx, cy, don, rk, cls) {
    return '<g class="hx-kl' + (cls || "") + '"><line x1="' + sx.toFixed(1) + '" y1="' + sy.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + cy.toFixed(1) + '" stroke="' + rk[2] + '" stroke-width="7.5" stroke-linecap="round"/>' +
      '<line x1="' + sx.toFixed(1) + '" y1="' + sy.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + cy.toFixed(1) + '" stroke="' + rk[1] + '" stroke-width="4.6" stroke-linecap="round"/>' +
      '<g transform="translate(' + cx.toFixed(1) + " " + cy.toFixed(1) + ") rotate(" + don.toFixed(1) + ")" + (cls === " bos" ? " scale(.62)" : "") + '"><rect x="-10" y="-10.5" width="20" height="21" rx="4.5" fill="' + rk[1] + '" stroke="' + rk[2] + '" stroke-width="2.2"/><rect x="-6.5" y="-8" width="13" height="5" rx="2.5" fill="' + rk[0] + '" opacity=".75" transform="rotate(90)"/></g></g>';
  }
  function hlCiz() {
    var o = hl.oy, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, halkalar = "", kenet = "";
    o.h.forEach(function (x) { if (!x) return; var p = hlXY(x); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    hl.cikan.forEach(function (k) { var p = hlXY(k); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    if (x0 > x1) { x0 = y0 = 0; x1 = y1 = 0; }
    var m = HR + 14;
    for (var i = 0; i < o.h.length; i++) {
      var x = o.h[i]; if (!x) continue;
      var p = hlXY(x), bos = "";
      // bıraktığı kelepçe sahibin halkasında kısa bir tırnak olarak kalır ve halkayla birlikte döner
      o.kl.forEach(function (c) {
        if (c.s !== i || HX.aktif(o, c)) return;
        var ac = hlAci(x.a + c.rel), ux = Math.cos(ac), uy = Math.sin(ac);
        bos += hlKelepce(p[0] + ux * HR, p[1] + uy * HR, p[0] + ux * (HR + 6), p[1] + uy * (HR + 6), ac * 180 / Math.PI, HX_RENK[x.k], " bos");
      });
      halkalar += '<g data-a="h" data-i="' + i + '" class="hx-h' + (hl.ipucu === i ? " ip" : "") + (hl.sars === i ? " sars" : "") + (hl.mod === "cekic" ? " kir" : "") + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (HR + 10) + '" fill="transparent"/>' + hlHalka(p[0], p[1], x.a, x.k) + bos + "</g>";
    }
    // kavrayan kelepçeler: sap sahibin halkasından çıkar, yuva hedef halkanın üstüne oturur (hedef dönerken yay yuvanın altından kayar)
    o.kl.forEach(function (c) {
      if (!HX.aktif(o, c)) return;
      var ps = hlXY(o.h[c.s]), pt = hlXY(o.h[c.t]), ac = hlAci(c.u), ux = Math.cos(ac), uy = Math.sin(ac);
      kenet += hlKelepce(ps[0] + ux * HR, ps[1] + uy * HR, pt[0] - ux * HR, pt[1] - uy * HR, ac * 180 / Math.PI, HX_RENK[o.h[c.s].k], hl.sars === c.s ? " uyar" : "");
    });
    hl.sars = -1;
    var cik = "";
    hl.cikan.forEach(function (k) { var p = hlXY(k), ac = hlAci(k.a); cik += '<g class="hx-cik" style="--dx:' + Math.round(Math.cos(ac) * 170) + "px;--dy:" + Math.round(Math.sin(ac) * 170) + 'px">' + hlHalka(p[0], p[1], k.a, k.k) + "</g>"; });
    hl.cikan = [];
    var svg = '<svg class="hx-tah" viewBox="' + (x0 - m) + " " + (y0 - m) + " " + (x1 - x0 + 2 * m) + " " + (y1 - y0 + 2 * m) + '">' + halkalar + kenet + cik + "</svg>";
    var ARA = [["roket", "🚀"], ["cekic", "🔨"]];
    var h = '<div class="hx"><div class="hx-ust"><button class="hx-geri" data-a="kapat" aria-label="Geri"><svg viewBox="0 0 24 24"><path d="M15.5 4.5 8 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="hx-puan"><small>Seviye ' + hl.sev + '</small>' + hl.puan + '</div><button class="hx-cark" data-a="ayar" aria-label="Ayarlar"><svg viewBox="0 0 24 24"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zm8.3 5-2-.4a6.6 6.6 0 0 1-.6 1.5l1.2 1.7-1.7 1.7-1.7-1.2c-.5.3-1 .5-1.5.6l-.4 2h-2.4l-.4-2a6.6 6.6 0 0 1-1.5-.6l-1.7 1.2-1.7-1.7 1.2-1.7c-.3-.5-.5-1-.6-1.5l-2-.4v-2.4l2-.4c.1-.5.3-1 .6-1.5L5.7 7.4l1.7-1.7 1.7 1.2c.5-.3 1-.5 1.5-.6l.4-2h2.4l.4 2c.5.1 1 .3 1.5.6l1.7-1.2 1.7 1.7-1.2 1.7c.3.5.5 1 .6 1.5l2 .4z" fill="currentColor"/></svg></button></div>' +
      (hl.ayar ? '<div class="hx-menu"><button data-a="geriAl">↶ Geri al</button><button data-a="ipucu"' + (hl.ipH ? "" : " disabled") + '>💡 İpucu (' + hl.ipH + ')</button><button data-a="yeni">↻ Baştan</button><button data-a="kapat">✕ Çık</button></div>' : "") +
      '<div class="hx-not">' + (hl.mod === "cekic" ? "Kırılacak halkaya dokun" : hl.not ? hl.not : hl.kombo > 1 ? "KOMBO x" + hl.kombo : hl.sev === 1 && !hl.hamle ? "Kelepçesi başka halkayı tutmayan halkayı çevir" : "") + '</div><div class="hx-alan">' + svg + '</div><div class="hx-ara">' +
      ARA.map(function (x) { var n = hl.ara[x[0]]; return '<button class="hx-ab' + (hl.mod === x[0] ? " on" : "") + '" data-a="' + x[0] + '"' + (n ? "" : " disabled") + "><span>" + x[1] + "</span>" + (n ? "<i>" + n + "</i>" : '<i class="kilit"><svg viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0 1 10 0v2h1v10H6V10zm2 0h6V8a3 3 0 0 0-6 0z" fill="#fff"/></svg></i>') + "</button>"; }).join("") + "</div>";
    if (hl.bitti) h += '<div class="hx-son"><div><b>Seviye ' + hl.sev + ' tamamlandı!</b><p>Puan: ' + hl.puan + " · " + hl.hamle + ' hamle</p><button data-a="sonraki">Sonraki seviye ›</button></div></div>';
    A.ciz(h + "</div>");
  }
  function hlCikar(i, ekstra) {
    var x = hl.oy.h[i]; hl.cikan.push({ q: x.q, r: x.r, a: x.a, k: x.k }); hl.oy.h[i] = null;
    var simdi = Date.now(); hl.kombo = simdi - hl.sonC < 2500 ? hl.kombo + 1 : 1; hl.sonC = simdi;
    hl.puan += (ekstra || 40) * Math.min(5, hl.kombo);
  }
  // sahip 2026-12-16 "Halkalar çalışmıyor": dönen halka kenetten kurtulunca kendiliğinden fırlar; ardından serbest kalan komşular da zincirleme çıkar.
  function hlZincir() { var c; do { c = 0; hl.oy.h.forEach(function (x, j) { if (x && HX.serbest(hl.oy, j)) { hlCikar(j); c++; } }); } while (c); }
  function hlKontrol() {
    if (HX.kalan(hl.oy)) return;
    hl.bitti = true; yaz("arenaHalkaSeviye", String(hl.sev + 1));
    var en = Number(oku("arenaHalkaRekor") || 0); if (hl.puan > en) yaz("arenaHalkaRekor", String(hl.puan));
    try { if (W.Ekonomi && W.Ekonomi.ekle) W.Ekonomi.ekle(5 + hl.sev); } catch (e) {}
  }
  (function () {
    var st = document.createElement("style"); st.id = "ao3HcCss";
    st.textContent = [
      "#ao2:has(.hx)>.h{display:none}#ao2 .g:has(.hx){padding:0;justify-content:stretch;overflow:hidden}",
      "#ao2 .hx{flex:1;width:100%;min-height:0;display:flex;flex-direction:column;align-items:center;position:relative;color:#8a4a22;padding:calc(env(safe-area-inset-top) + 10px) 14px calc(env(safe-area-inset-bottom) + 18px);background:radial-gradient(circle at 20% 30%,#ffffff55 0 1px,transparent 2px) 0 0/23px 29px,radial-gradient(circle at 70% 60%,#d9c2a033 0 1px,transparent 2px) 0 0/31px 37px,linear-gradient(180deg,#f6eadb,#f8eddd 50%,#f5e7d4)}",
      "#ao2 .hx-ust{width:min(100%,520px);display:grid;grid-template-columns:72px 1fr 72px;align-items:center}",
      "#ao2 .hx-sev{display:flex;flex-direction:column;align-items:center;font-weight:900;font-size:clamp(16px,4.6vw,20px);color:#a2643c;line-height:1.15}#ao2 .hx-sev b{font-size:clamp(20px,5.8vw,26px);color:#7a3f1c}",
      "#ao2 .hx-geri{width:clamp(46px,13vw,56px);height:clamp(46px,13vw,56px);display:grid;place-items:center;padding:0;border:0;border-radius:12px;background:linear-gradient(180deg,#fff9f0,#f3e2cb);box-shadow:0 3px 0 #d9b994,0 4px 8px #a0704022;color:#a2643c}#ao2 .hx-geri svg{width:60%;height:60%}#ao2 .hx-puan small{display:block;font-size:13px;color:#a2643c;line-height:1}",
      "#ao2 .hx-puan{justify-self:center;min-width:clamp(150px,52%,240px);padding:6px 0;text-align:center;border-radius:999px;background:linear-gradient(180deg,#f8dcc0,#f5d3b2);box-shadow:inset 0 2px 4px #c9956a33,0 1px 0 #fff8;font-weight:950;font-size:clamp(30px,9vw,40px);color:#7a3f1c}",
      "#ao2 .hx-cark{justify-self:end;width:clamp(46px,13vw,56px);height:clamp(46px,13vw,56px);display:grid;place-items:center;padding:0;border:0;border-radius:12px;background:linear-gradient(180deg,#fff9f0,#f3e2cb);box-shadow:0 3px 0 #d9b994,0 5px 10px #b07a4a44;color:#8a4a22}#ao2 .hx-cark svg{width:62%;height:62%}",
      "#ao2 .hx-menu{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px}#ao2 .hx-menu button{padding:8px 13px;border-radius:12px;border:0;background:#fff7ec;box-shadow:0 3px 0 #d9b994;color:#7a3f1c;font-weight:800}#ao2 .hx-menu button:disabled{opacity:.45}",
      "#ao2 .hx-not{height:22px;margin-top:6px;font-weight:900;color:#c0582a;text-align:center;font-size:clamp(13px,3.8vw,16px)}",
      "#ao2 .hx-h.sars{animation:hxSars .38s ease-in-out}@keyframes hxSars{20%{transform:translateX(-4px)}40%{transform:translateX(4px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}",
      "#ao2 .hx-kl.uyar{animation:hxUyar .5s ease-in-out 2}@keyframes hxUyar{50%{filter:brightness(1.5) drop-shadow(0 0 5px #fff)}}#ao2 .hx-kl{pointer-events:none}",
      "#ao2 .hx-alan{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;padding:2vh 0}",
      "#ao2 .hx-tah{width:100%;height:100%;max-width:560px;overflow:visible;touch-action:none}#ao2 .hx-h{cursor:pointer}#ao2 .hx-h.ip{animation:hxIp .7s infinite}#ao2 .hx-h.kir:active{opacity:.6}",
      "#ao2 .hx-cik{animation:hxCik .5s ease-in forwards}@keyframes hxCik{to{transform:translate(var(--dx),var(--dy));opacity:0}}@keyframes hxIp{50%{opacity:.35}}",
      "#ao2 .hx-ara{display:flex;gap:clamp(48px,16vw,80px);justify-content:center}",
      "#ao2 .hx-ab{position:relative;width:clamp(64px,17vw,76px);height:clamp(64px,17vw,76px);display:grid;place-items:center;padding:0;border-radius:18px;border:3.5px solid #f5b25c;background:linear-gradient(180deg,#fff8ec,#fbe8cf);box-shadow:0 4px 0 #e3a554,0 7px 12px #b07a4a44;font-size:clamp(32px,9vw,40px)}",
      "#ao2 .hx-ab span{filter:drop-shadow(0 2px 1px #0003)}",
      "#ao2 .hx-ab i{position:absolute;top:-9px;right:-9px;width:28px;height:28px;border-radius:50%;background:#e8344f;color:#fff;font-style:normal;font-weight:900;font-size:16px;display:grid;place-items:center;border:2.5px solid #fff}#ao2 .hx-ab i.kilit{background:#8f8f8f}#ao2 .hx-ab i.kilit svg{width:60%;height:60%}",
      "#ao2 .hx-ab.on{border-color:#e8344f;box-shadow:0 4px 0 #b8243a,0 0 16px #e8344f88}#ao2 .hx-ab:disabled{opacity:1}#ao2 .hx-ab:disabled span{filter:grayscale(.2)}",
      "#ao2 .hx-son{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:#5a3a1a66}#ao2 .hx-son div{width:min(84vw,320px);padding:22px;border-radius:22px;text-align:center;background:#fff7ec;border:3px solid #f5b25c;box-shadow:0 6px 0 #e3a554}",
      "#ao2 .hx-son b{display:block;font-size:23px;color:#7a3f1c}#ao2 .hx-son p{font-weight:800}#ao2 .hx-son button{padding:12px 22px;border:3px solid #fff;border-radius:16px;background:linear-gradient(180deg,#5fd33a,#3cae1c);color:#fff;font-weight:950;font-size:17px;box-shadow:0 4px 0 #2a8a12}"
    ].join("\n");
    document.head.appendChild(st);
  })();
  // sahip 2026-12-16 "Bu halkaları tutup çeviremiyorum": halka parmakla tutulup döndürülür, bırakınca en yakın 60° konuma oturur.
  var hlSur = null, hlYut = 0;
  function hlMerkez(g) { var c = g.querySelector("circle"), r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function hlAciF(m, e) { return Math.atan2(e.clientY - m[1], e.clientX - m[0]) * 180 / Math.PI; }
  document.addEventListener("pointerdown", function (e) {
    var g = e.target.closest && e.target.closest("#ao2 .hx-h"); if (!g || !hl || hl.bitti || hl.mod) return;
    var i = Number(g.dataset.i); if (!hl.oy.h[i]) return;
    var m = hlMerkez(g), c = g.querySelector("circle");
    hlSur = { g: g, i: i, m: m, a0: hlAciF(m, e), d: 0, on: false, kil: HX.kilitli(hl.oy, i), cx: c.getAttribute("cx"), cy: c.getAttribute("cy"), x: e.clientX, y: e.clientY };
  }, true);
  document.addEventListener("pointermove", function (e) {
    if (!hlSur) return;
    var d = hlAciF(hlSur.m, e) - hlSur.a0; d = ((d + 540) % 360) - 180;
    hlSur.d = hlSur.top !== undefined ? hlSur.top + (((d - hlSur.son + 540) % 360) - 180) : d; hlSur.top = hlSur.d; hlSur.son = d;
    if (!hlSur.on && (Math.abs(hlSur.d) > 12 || Math.hypot(e.clientX - hlSur.x, e.clientY - hlSur.y) > 14)) hlSur.on = true;
    // kilitli halka kelepçesine dayanır: yalnız birkaç derece kıpırdar
    var g = hlSur.kil ? Math.max(-6, Math.min(6, hlSur.d)) : hlSur.d;
    if (hlSur.on) { e.preventDefault(); hlSur.g.setAttribute("transform", "rotate(" + g.toFixed(1) + " " + hlSur.cx + " " + hlSur.cy + ")"); }
  }, { passive: false, capture: true });
  function hlKilitUyar(i) { hl.sars = i; hl.not = "Bu halka dönmez: kelepçesi başka halkayı tutuyor"; try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) {} }
  function hlBirak() {
    var s = hlSur; hlSur = null; if (!s || !s.on) return;
    hlYut = Date.now() + 400;
    var adim = Math.round(s.d / 60), x = hl.oy.h[s.i];
    if (!x) return;
    hl.not = "";
    if (s.kil) { s.g.removeAttribute("transform"); hlKilitUyar(s.i); hlCiz(); return; }
    if (!adim) { s.g.removeAttribute("transform"); return; }
    hl.gecmis.push(hlKopya()); if (hl.gecmis.length > 60) hl.gecmis.shift();
    HX.dondur(hl.oy, s.i, adim); hl.hamle++; hl.ipucu = -1;
    hlZincir(); hlKontrol(); hlCiz();
  }
  document.addEventListener("pointerup", hlBirak, true);
  document.addEventListener("pointercancel", hlBirak, true);
  A.ekle("halkalar", { ad: "Halkalar", alt: "Halkayı çevir. Kelepçesi başka halkayı tutan halka dönmez." }, function () { hlYeni(); hlCiz(); }, function (a, i) {
    if (a === "ayar") { hl.ayar = !hl.ayar; hlCiz(); return; }
    if (a === "yeni") { hlYeni(hl.sev); hlCiz(); return; }
    if (a === "sonraki") { hlYeni(hl.sev + 1); hlCiz(); return; }
    if (hl.bitti) return;
    hl.not = "";
    if (a === "geriAl") { var g = hl.gecmis.pop(); if (g) { hl.oy.h = g.h; g.kl.forEach(function (on, n) { hl.oy.kl[n].on = on; }); hl.puan = g.puan; hl.hamle = g.hamle; hl.kombo = 0; } hl.ipucu = -1; hlCiz(); return; }
    if (a === "cekic") { if (hl.ara.cekic) hl.mod = hl.mod === "cekic" ? "" : "cekic"; hlCiz(); return; }
    if (a === "ipucu") { if (!hl.ipH) return; hl.ipH--; var ip = HX.ipucu(hl.oy); hl.ipucu = ip ? ip.i : -1; hl.ayar = false; hlCiz(); return; }
    if (a === "roket") {
      if (!hl.ara.roket) return; hl.ara.roket--; hl.gecmis.push(hlKopya());
      var dolu = []; hl.oy.h.forEach(function (x, j) { if (x) dolu.push(j); });
      karistir(dolu).slice(0, 3).forEach(function (j) { hlCikar(j, 20); });
      hl.ipucu = -1; hlZincir(); hlKontrol(); hlCiz(); return;
    }
    if (a !== "h" || !hl.oy.h[i] || Date.now() < hlYut) return;
    if (!hl.mod && HX.kilitli(hl.oy, i)) { hlKilitUyar(i); hlCiz(); return; }
    hl.gecmis.push(hlKopya()); if (hl.gecmis.length > 60) hl.gecmis.shift();
    hl.ipucu = -1;
    if (hl.mod === "cekic") { hl.mod = ""; hl.ara.cekic--; hlCikar(i, 20); }
    else if (HX.serbest(hl.oy, i)) { hl.hamle++; hlCikar(i); }
    else { HX.dondur(hl.oy, i, 1); hl.hamle++; }
    hlZincir(); hlKontrol(); hlCiz();
  });

})(typeof window !== "undefined" ? window : globalThis);
