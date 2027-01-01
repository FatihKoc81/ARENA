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
    // Her satır 3 yuva; arkadaki stok ön sıra tamamen boşalınca öne gelir.
    boyut: function (seviye) { var S = Math.min(15, 9 + 3 * seviye), C = 3; return { S: S - S % C, C: C }; },
    uret: function (seviye, rnd, cozum) {
      rnd = rnd || Math.random;
      var S = RF.boyut(seviye).S, raflar = [], turler = karistir(URUN2.map(function (_, i) { return i; }), rnd), t = 0;
      for (var r = 0; r < S; r++) raflar.push({ on: [null, null, null], arka: [] });
      // İki çözüm zinciri: her katmanda altı boş yuva, her tür tam üç kez.
      // Zincirin sonundaki çift, bir önceki raftan gelen ürünle tamamlanır.
      // Öndeki katman çözüldükçe arka katman çıkar; başlangıçta boş veya
      // kendiliğinden eşleşmiş raf yok. Katmanlar bağımsızca karıştırılır.
      var katman = seviye >= 4 ? 3 : 2;
      for (var l = 0; l < katman; l++) {
        var order = karistir(raflar.map(function (_, i) { return i; }), rnd);
        var cut = Math.floor(S / 2) + (rnd() < .5 ? -1 : 1);
        [order.slice(0, cut), order.slice(cut)].forEach(function (group) {
          var ids = [];
          for (var i = 1; i < group.length; i++) ids.push(turler[t++ % turler.length]);
          group.forEach(function (r, i) {
            var row = i === 0 ? [ids[0], null, null] : [ids[i - 1], ids[i - 1], i < group.length - 1 ? ids[i] : null];
            karistir(row, rnd);
            if (l === 0) raflar[r].on = row; else raflar[r].arka.push(row);
          });
          if (cozum) for (var i = group.length - 2; i >= 0; i--) cozum.push({ kr: group[i], hr: group[i + 1], u: ids[i] });
        });
      }
      return raflar;
    },
    tasi: function (raflar, kr, kp, hr) {
      if (RF.koy(raflar, kr, kp, hr, null) < 0) return false;
      RF.temizle(raflar); return true;
    },
    // Sürükle-bırak seçilen boş yuvaya (doluysa ilk boş yuvaya); eşleşme animasyonundan önce silmez.
    koy: function (raflar, kr, kp, hr, hp) {
      var a = raflar[kr], b = raflar[hr];
      if (!a || !b || a.kapali || b.kapali || kr === hr || kp < 0 || kp > 2) return -1;
      var u = a.on[kp]; if (u == null) return -1;
      var h = b.on; if (hp == null || hp < 0 || hp > 2 || h[hp] != null) hp = h.indexOf(null); if (hp < 0) return -1;
      a.on[kp] = null; h[hp] = u; RF.oneAl(a); return hp;
    },
    // Boş ön sıra varsa arka stok öne gelir; hiç stok kalmadıysa kapak
    // kalıcı olarak kapanır. Taşıma ile boşalan raf da aynı kurala tabidir.
    oneAl: function (x) {
      var g = false;
      if (x.kapali) return false;
      while (x.on.every(function (v) { return v == null; }) && x.arka.length) { x.on = x.arka.shift(); g = true; }
      if (x.on.every(function (v) { return v == null; }) && !x.arka.length) x.kapali = true;
      return g;
    },
    eslesen: function (raflar) { var o = []; raflar.forEach(function (x, i) { if (!x.kapali && x.on[0] != null && x.on[0] === x.on[1] && x.on[1] === x.on[2]) o.push(i); }); return o; },
    sikisti: function (raflar) { return !RF.bitti(raflar) && !RF.eslesen(raflar).length && raflar.every(function (x) { return x.kapali || x.on.indexOf(null) < 0; }); },
    temizle: function (raflar) {
      var sil = 0, es;
      raflar.forEach(RF.oneAl);
      while ((es = RF.eslesen(raflar)).length) {
        es.forEach(function (r) { raflar[r].on = [null, null, null]; sil++; RF.oneAl(raflar[r]); });
      }
      return sil;
    },
    bitti: function (raflar) { return raflar.every(function (x) { return x.kapali && x.on.every(function (v) { return v == null; }) && !x.arka.length; }); }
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
  // Sahip 2026-12-20 videosu: ilk dört seviye elle (videodaki dizilişler). f: "c" açık halka, "kare", "alti" (kapalı şekil, yalnız kelepçe sahibi).
  // Renk sırası (arayüz): 0 pembe, 1 camgöbeği, 2 kırmızı, 3 mavi, 4 sarı, 5 yeşil, 6 turuncu, 7 mor.
  HX.ELLE = [null,
    { h: [[0, 0, 5, 0, "c"], [1, 0, 1, 1, "c"]], kl: [[0, 1, 2]] },
    { h: [[0, 0, 0, 2, "c"], [1, 0, 0, 3, "c"], [1, 1, 1, 4, "c"]], kl: [[0, 1, 2], [1, 2, 3]] },
    { h: [[0, 0, 0, 3, "kare"], [0, 1, 1, 0, "c"], [0, 2, 4, 5, "c"], [1, 2, 0, 6, "alti"]], kl: [[0, 1, 3], [1, 2, 3], [3, 2, 5]] },
    { h: [[-1, 1, 0, 7, "kare"], [0, 0, 0, 2, "c"], [1, 0, 1, 5, "c"], [0, 1, 4, 4, "c"], [1, 1, 0, 1, "alti"], [-1, 2, 3, 3, "c"]],
      kl: [[0, 1, 1], [0, 3, 2], [0, 5, 3], [1, 2, 2], [2, 3, 4], [4, 3, 5]] }
  ];
  // kl: [sahip, hedef, sahibin hedefe bakan yönü]
  HX.elle = function (sev) {
    var t = HX.ELLE[sev]; if (!t) return null;
    var yer = {}, h = t.h.map(function (x, i) { yer[x[0] + "," + x[1]] = i; return { q: x[0], r: x[1], a: x[2], k: x[3], f: x[4] }; });
    var kl = t.kl.map(function (c) { return { s: c[0], t: c[1], u: c[2], y: (c[2] + 3) % 6 }; });
    kl.forEach(function (c) { c.rel = (c.u - h[c.s].a + 6) % 6; c.on = true; });
    return { h: h, yer: yer, kl: kl };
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
      "#ao2 .raf.kasa{display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(180deg,#e9b87e 0 22%,#d89f62 22% 24%),#e2ad72;box-shadow:inset 0 0 0 2px #c58a4e,inset 0 0 12px #9a5d2a88;animation:none;opacity:1;transform:none}",
      "#ao2 .raf.kasa::before,#ao2 .raf.kasa::after{display:none}#ao2 .raf.kasa span{display:flex;align-items:center;gap:3px;padding:3% 7%;border:max(2px,1.6cqw) solid #d43b33;border-radius:999px;color:#d43b33;font-weight:950;font-size:min(14cqw,26cqh);letter-spacing:.5px;transform:rotate(-6deg);background:#fff2}",
      "#ao2 .raf.kasa small{font-size:.8em}",
      "#ao2 .urun i.em{font-style:normal;font-size:min(30cqw,62cqh);line-height:1;display:block}#ao2 .rfo-ucan i.em{font-style:normal}",
      "#ao2 .rfo-kombo{height:18px;margin:-4px 0;color:#fff;font-weight:950;text-shadow:0 2px 0 #7a3d17,0 0 8px #ff8a00}",
      "#ao2 .dolap-alan{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;container-type:size}",
      "#ao2 .raf .sira{position:absolute;left:5%;right:5%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end}",
      "#ao2 .raf .sira.on{z-index:2;bottom:11%;height:78%;left:3%;right:3%}",
      "#ao2 .raf .sira.arka{z-index:1;bottom:30%;height:52%;left:12%;right:12%;filter:brightness(.64) saturate(.78);opacity:.78;pointer-events:none}",
      "#ao2 .urun{display:flex;align-items:flex-end;justify-content:center;height:100%;min-width:0;font-size:min(29cqw,56cqh);line-height:1;touch-action:none;position:relative}",
      "#ao2 .sira.arka .urun{font-size:min(22cqw,38cqh)}#ao2 .sira.arka .urun i.em{font-size:min(22cqw,38cqh)}",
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
      "#ao2 .rfo:has(.rfo-son) .rfo-bas,#ao2 .rfo:has(.rfo-yardim) .rfo-bas{z-index:21}",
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
      var arka = x.arka[0];
      if (arka) h += '<div class="sira arka" aria-hidden="true">' + arka.map(function (u) { return '<span class="urun">' + (u != null ? "<b>" + rfUrun(u) + "</b>" : "") + "</span>"; }).join("") + "</div>";
      h += '<div class="sira on' + (rf.one[r] ? " one" : "") + '">';
      x.on.forEach(function (u, p) {
        var c = "urun" + (rf.sec && rf.sec[0] === r && rf.sec[1] === p ? " sec" : "") + (rf.gel && rf.gel[0] === r && rf.gel[1] === p ? " gel" : "");
        h += '<span class="' + c + '" data-r="' + r + '" data-p="' + p + '">' + (u != null ? "<b>" + rfUrun(u) + "</b>" : "") + "</span>";
      });
      h += "</div></div>";
    });
    h += '</div></div><div class="rfo-alt"><button data-a="yeni"><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.05-4.95" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M18 3v5h-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>Baştan</button></div>';
    if (rf.yardim) h += '<div class="rfo-yardim"><div><b>Nasıl oynanır?</b>Bir ürünü parmağınla tutup başka rafın boş yerine sürükle (ya da önce ürüne, sonra boş yere dokun). Aynı rafa aynı 3 ürünü dizince ürünler satılır; varsa arka stok öne gelir. Bütün stok bitince raf kalıcı olarak "TÜKENDİ" olur. Süre bitmeden tüm rafları boşalt; hızlı eşleştirmeler kombo ve ek süre verir.<button data-a="yardimKapat">Anladım</button></div></div>';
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
    rf.kilit = true; var round=rf;
    function roundActive(){var el=document.querySelector("#ao2 .rfo"), host=document.getElementById("ao2");return rf===round && !round.son && !!el && !!host && host.style.display!=="none";}
    setTimeout(function () { if(roundActive())es.forEach(rfPatlat); }, kxy ? 200 : 0);
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
    setTimeout(function () {
      if (!roundActive()) return;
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

  // ---------------------------------------------------------------- Halkalar (sahip 2026-12-20 videosu: "Bizdeki halkalar oyununu birebir bu şekilde getir")
  // Lacivert zemin. Üstte altın hapı, SEVİYE 0N, mor çark, 03:00 geri sayım; altında renkli kapaklı cam kavanozlar (0/1).
  // Parlak tüp halkalar (açık C, kare, altıgen); her birinin bir ucu boş cam. Halkalar renkli kelepçeyle birbirine takılı.
  // Halka parmakla döndürülür; açıklığı kelepçeye gelince kelepçeden kayar, kelepçe düşer. Bağı kalmayan halkanın sıvısı
  // kendi kavanozuna akar, kavanoz dolunca sıradan çıkar. Altta güçlendirici çubuğu (4., 7., 9. seviyede açılır).
  // Kazanınca yıldız + altın (AL / 2X Altın ödüllü reklam), sonra seviye yolu ve OYNA. Kurallar yukarıdaki HX.
  var HL_RENK = [["#ff9ad6", "#ff2f9e", "#a10f66"], ["#a6f2ff", "#1fc7f2", "#08779c"], ["#ff9aa0", "#f0283a", "#930f1b"], ["#9ab8ff", "#2f5cf0", "#182f94"],
    ["#fff3a6", "#ffd21a", "#a88200"], ["#b0ffa8", "#2edf3a", "#138519"], ["#ffc796", "#ff7a1a", "#a84604"], ["#dcb0ff", "#9a3cf0", "#561896"]];
  var HL_SURE = 180, HL_R = 39, HL_B = 28, HL_CAM = 95, HL_OVGU = ["Harika!", "Süper!", "Şahane!", "Şıp!"];
  var HL_GUC = [
    { k: "fisek", sev: 4, ad: "HAVAİ FİŞEK", not: "Kullanmak için <b>HAVAİ FİŞEĞE</b> dokun!", ic: '<svg viewBox="0 0 40 40"><path d="M27 6c4 0 7 3 7 7L22 27l-9-9z" fill="#f4f4f8"/><path d="M27 6c4 0 7 3 7 7l-3 3-7-7z" fill="#e8344f"/><path d="M17 14l9 9-3 3-9-9zM21 10l9 9-2 2-9-9z" fill="#e8344f"/><path d="M13 18l9 9-5 2-6-6z" fill="#7a5cf0"/><path d="M11 23l6 6-7 5-4-4z" fill="#ffb21a"/><circle cx="28" cy="12" r="2.6" fill="#7fd6ff"/></svg>' },
    { k: "saat", sev: 7, ad: "ZAMAN", not: "<b>ZAMAN</b> güçlendiricisi süreye 60 saniye ekler.", ic: '<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="13" fill="#ffd21a" stroke="#b07a00" stroke-width="3"/><circle cx="20" cy="22" r="9" fill="#fff8d6"/><path d="M20 15v7l5 3" stroke="#7a4a00" stroke-width="2.6" fill="none" stroke-linecap="round"/><rect x="16" y="4" width="8" height="5" rx="2" fill="#b07a00"/></svg>' },
    { k: "cekic", sev: 9, ad: "ÇEKİÇ", not: "<b>ÇEKİCE</b> dokun, sonra kırılacak halkaya dokun.", ic: '<svg viewBox="0 0 40 40"><rect x="17" y="15" width="6" height="22" rx="3" fill="#b8742e" transform="rotate(-35 20 26)"/><rect x="8" y="6" width="22" height="11" rx="3" fill="#9aa4b8" stroke="#5a6478" stroke-width="2" transform="rotate(-35 20 12)"/></svg>' }
  ];
  var hl = null, hlSaat = 0, hlSur = null, hlAC = null;
  function hlOkuJ(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } }
  function hlYazJ(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function hlSes(t) {
    if (hlOkuJ("arenaHalka2Ses", true) === false) return;
    try {
      hlAC = hlAC || new (W.AudioContext || W.webkitAudioContext)(); if (hlAC.state === "suspended") hlAC.resume();
      var z = hlAC.currentTime, nota = { kay: [[880, 1320, 0.07, "triangle"]], dus: [[520, 260, 0.12, "triangle"]], akis: [[300, 760, 0.28, "sine"]], kav: [[620, 1240, 0.12, "sine"]],
        kilit: [[170, 150, 0.12, "square"]], kazan: [[523, 523, 0.14, "triangle"], [659, 659, 0.14, "triangle"], [784, 784, 0.14, "triangle"], [1046, 1046, 0.3, "triangle"]], tik: [[1200, 1000, 0.04, "square"]] }[t] || [];
      nota.forEach(function (n, j) {
        var o = hlAC.createOscillator(), g = hlAC.createGain(), b = z + j * 0.11;
        o.type = n[3]; o.frequency.setValueAtTime(n[0], b); o.frequency.exponentialRampToValueAtTime(n[1], b + n[2]);
        g.gain.setValueAtTime(t === "tik" ? 0.04 : 0.13, b); g.gain.exponentialRampToValueAtTime(0.001, b + n[2] + 0.05);
        o.connect(g); g.connect(hlAC.destination); o.start(b); o.stop(b + n[2] + 0.06);
      });
    } catch (e) {}
  }
  function hlTit(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  // ipucuyla çözüm: kaç 60° adım sürdüğü (zorluk ölçüsü)
  function hlCozum(o) {
    var k = { h: o.h.map(function (x) { return x ? { q: x.q, r: x.r, a: x.a, k: x.k } : null; }), yer: o.yer, kl: o.kl.map(function (c) { return { s: c.s, t: c.t, y: c.y, u: c.u, rel: c.rel, on: c.on }; }) }, m = 0, c;
    while (HX.kalan(k) && m < 400) {
      var ip = HX.ipucu(k); if (!ip) return 1e9;
      while (k.h[ip.i] && k.h[ip.i].a !== ip.a && m < 400) { HX.dondur(k, ip.i, 1); m++; }
      if (k.h[ip.i] && HX.serbest(k, ip.i)) k.h[ip.i] = null;
      do { c = 0; k.h.forEach(function (x, j) { if (x && HX.serbest(k, j)) { k.h[j] = null; c++; } }); } while (c);
    }
    return HX.kalan(k) ? 1e9 : m;
  }
  // 5. seviyeden sonrası: petek tahta üretilir, birkaç adaydan seviyeye uygun zorlukta olanı seçilir
  function hlUret(sev) {
    var zs = Math.max(2, sev + ZR("halkalar", [-2, 0, 1, 2])), hedef = Math.min(60, 4 + Math.round(sev * 1.6)), en = null, fark = 1e9;
    for (var d = 0; d < 40; d++) {
      var o = HX.uret(zs, 8);
      if (o.h.some(function (x, j) { return HX.serbest(o, j); })) continue;
      var m = hlCozum(o); if (m >= 1e9) continue;
      var f = Math.abs(m - hedef); if (f < fark) { fark = f; en = o; } if (f <= 1) break;
    }
    return en || HX.uret(zs, 8);
  }
  function hlTahta(sev) {
    var o = HX.elle(sev);
    if (!o) {
      o = hlUret(Math.min(14, sev - 2));
      // yalnız kelepçe tutan (hiç tutulmayan) halkaların bir kısmı videodaki gibi kare ya da altıgen olur
      var hedef = {}, sahip = {}, n = 0; o.kl.forEach(function (c) { hedef[c.t] = 1; sahip[c.s] = 1; });
      o.h.forEach(function (x, i) { x.f = sahip[i] && !hedef[i] && Math.random() < 0.5 ? (n++ % 2 ? "kare" : "alti") : "c"; });
    }
    o.h.forEach(function (x) { x.d = x.f === "c" ? x.a * 60 - 120 : 0; });
    return o;
  }
  function hlYeni(sev) {
    sev = sev || Number(oku("arenaHalka2Seviye") || 1);
    var o = hlTahta(sev), kv = [], say = {};
    o.h.forEach(function (x) { if (!(x.k in say)) { say[x.k] = 0; kv.push(x.k); } say[x.k]++; });
    hl = { sev: sev, oy: o, kv: kv.map(function (k) { return { k: k, n: say[k], d: 0 }; }), sn: HL_SURE, bitti: false, ekran: "oyun", ayar: false, mod: "",
      ipucu: sev === 1 ? "Halkayı çevir, açıklığı kelepçeden kayıp çıksın" : "", vb: null, ilk: o.h.length, cikan: 0, el: {} };
  }
  // ---------------------------------------------------------------- çizim
  function hlXY(x) { return [(x.q + x.r / 2) * 100, x.r * 86.6]; }
  function hlYay(r, a0, a1) {
    var R = Math.PI / 180, p = function (a) { return (r * Math.cos(a * R)).toFixed(2) + " " + (r * Math.sin(a * R)).toFixed(2); };
    return "M" + p(a0) + " A" + r + " " + r + " 0 " + (a1 - a0 > 180 ? 1 : 0) + " 1 " + p(a1);
  }
  function hlCok(n, s) { return n.map(function (p) { return (p[0] * s).toFixed(1) + " " + (p[1] * s).toFixed(1); }); }
  // yerel çizim: açıklık 0° yönünde; cam (boş) bölüm açıklığın bir yanında, gerisi renkli sıvı
  function hlSekil(x) {
    var rk = HL_RENK[x.k], cam, dolu, ic;
    if (x.f === "kare" || x.f === "alti") {
      var v = x.f === "kare" ? [[-27.5, -27.5], [27.5, -27.5], [27.5, 27.5], [-27.5, 27.5]] : [[-19.5, -33.8], [19.5, -33.8], [39, 0], [19.5, 33.8], [-19.5, 33.8], [-39, 0]];
      cam = "M" + hlCok(v, 1).join(" L") + " Z";
      var d = v.slice(1).concat([v[0]]);
      dolu = "M" + hlCok(d, 1).join(" L"); ic = "M" + hlCok(d, 0.925).join(" L");
    } else {
      cam = hlYay(HL_R, HL_B, 360 - HL_B); dolu = hlYay(HL_R, HL_B + HL_CAM, 360 - HL_B); ic = hlYay(HL_R - 2.8, HL_B + HL_CAM + 2, 360 - HL_B - 1);
    }
    return '<path class="hc0" d="' + cam + '" style="stroke:' + rk[2] + '"/><path class="hc1" d="' + cam + '" style="stroke:' + rk[0] + '"/>' +
      '<g class="hsv"><path class="ht0" d="' + dolu + '" stroke="' + rk[2] + '"/><path class="ht1" d="' + dolu + '" stroke="' + rk[1] + '"/>' +
      '<path class="ht4" d="' + dolu + '" stroke="' + rk[0] + '"/><path class="ht2" d="' + ic + '" stroke="' + rk[0] + '"/><path class="ht3" d="' + ic + '"/></g>' +
      '<path class="hc2" d="' + cam + '"/>';
  }
  function hlKlipSvg(c, ek) {
    var o = hl.oy, ps = hlXY(o.h[c.s]), pt = hlXY(o.h[c.t]), rk = HL_RENK[o.h[c.s].k];
    return '<g class="hz-k' + (ek || "") + '" data-n="' + o.kl.indexOf(c) + '" transform="translate(' + ((ps[0] + pt[0]) / 2).toFixed(1) + " " + ((ps[1] + pt[1]) / 2).toFixed(1) + ") rotate(" + (c.u * 60 - 120) + ')"><g>' +
      '<rect x="-11.5" y="-8.5" width="23" height="17" rx="3.5" fill="' + rk[1] + '" stroke="' + rk[2] + '" stroke-width="1.8"/>' +
      '<rect x="-11.5" y="-8.5" width="4" height="17" rx="2" fill="' + rk[2] + '" opacity=".55"/><rect x="7.5" y="-8.5" width="4" height="17" rx="2" fill="' + rk[2] + '" opacity=".55"/>' +
      '<rect x="-8" y="-6.4" width="16" height="4" rx="2" fill="' + rk[0] + '" opacity=".9"/><rect x="-5" y="-5.6" width="6" height="1.6" rx=".8" fill="#fff" opacity=".8"/></g></g>';
  }
  function hlKavSvg(v) {
    var rk = HL_RENK[v.k];
    return '<div class="hz-j' + (v.d >= v.n ? " tam" : "") + '" data-k="' + v.k + '"><svg viewBox="0 0 40 46"><rect x="7" y="12" width="26" height="30" rx="7" fill="#c8d2ff" fill-opacity=".14" stroke="#dfe6ff" stroke-opacity=".6" stroke-width="1.6"/>' +
      '<rect class="sv" x="9" y="14" width="22" height="26" rx="5.5" fill="' + rk[1] + '" style="transform:scaleY(' + (v.d / v.n) + ')"/><rect class="sv2" x="11" y="15" width="4" height="22" rx="2" fill="#fff" opacity=".45"/>' +
      '<rect x="9" y="4" width="22" height="9" rx="2.5" fill="' + rk[1] + '" stroke="' + rk[2] + '" stroke-width="1.4"/><rect x="11" y="5.5" width="18" height="2.4" rx="1.2" fill="' + rk[0] + '"/>' +
      '<path d="M12 18v16" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/></svg><b>' + v.d + "/" + v.n + "</b></div>";
  }
  function hlGucOku() { return hlOkuJ("arenaHalka2Guc", {}); }
  function hlGucSvg() {
    var g = hlGucOku();
    return HL_GUC.map(function (x) {
      if (hl.sev < x.sev) return '<button class="hz-g kilit" data-a="hzgk" data-i="' + x.sev + '"><b>' + x.sev + "</b><small>Seviye</small></button>";
      var n = g[x.k] || 0;
      return '<button class="hz-g' + (hl.mod === x.k ? " on" : "") + '" data-a="hzg_' + x.k + '">' + x.ic + "<i>" + (n || "+") + "</i></button>";
    }).join("");
  }
  function hlSure() { var s = Math.max(0, hl.sn); return ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + (s % 60)).slice(-2); }
  function hlAltin() { try { return W.Ekonomi && W.Ekonomi.altin ? W.Ekonomi.altin() : Number(oku("cemberAltin") || 0); } catch (e) { return 0; } }
  var HL_CARK = '<svg viewBox="0 0 24 24"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zm8.3 5-2-.4a6.6 6.6 0 0 1-.6 1.5l1.2 1.7-1.7 1.7-1.7-1.2c-.5.3-1 .5-1.5.6l-.4 2h-2.4l-.4-2a6.6 6.6 0 0 1-1.5-.6l-1.7 1.2-1.7-1.7 1.2-1.7c-.3-.5-.5-1-.6-1.5l-2-.4v-2.4l2-.4c.1-.5.3-1 .6-1.5L5.7 7.4l1.7-1.7 1.7 1.2c.5-.3 1-.5 1.5-.6l.4-2h2.4l.4 2c.5.1 1 .3 1.5.6l1.7-1.2 1.7 1.7-1.2 1.7c.3.5.5 1 .6 1.5l2 .4z" fill="currentColor"/></svg>';
  var HL_SAAT = '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="9" fill="#ffd21a" stroke="#b07a00" stroke-width="2"/><circle cx="12" cy="13" r="6.2" fill="#fff6cf"/><path d="M12 9v4l3 2" stroke="#8a5a00" stroke-width="1.8" fill="none" stroke-linecap="round"/><rect x="9.5" y="1.5" width="5" height="3" rx="1.2" fill="#b07a00"/></svg>';
  function hlUst() {
    return '<div class="hz-ust"><button class="hz-geri" data-a="kapat" aria-label="Geri">‹</button><div class="hz-orta"><div class="hz-sev">SEVİYE ' + String(hl.sev).padStart(2,"0") + '</div><div class="hz-para"><i class="hz-ap"></i><b>' + hlAltin() + '</b></div></div><button class="hz-cark" data-a="hzayar" aria-label="Ayarlar">' + HL_CARK + "</button></div>";
  }
  // Oyun ekranı bir kez kurulur; döndürme, akış ve kavanozlar yerinde güncellenir (telefonda akıcı kalsın)
  function hlCiz() {
    var o = hl.oy, hal = "";
    o.h.forEach(function (x, i) {
      if (!x) return; var p = hlXY(x);
      hal += '<g class="hz-h" data-i="' + i + '" transform="translate(' + p[0] + " " + p[1] + ')"><g class="hz-gol" transform="translate(0 2) rotate(' + x.d.toFixed(1) + ')">' + hlSekil(x).replace(/class="h[ct]\d"/g, function (m) { return m === 'class="hc0"' ? 'class="hg"' : 'class="hgx"'; }) +
        '</g><g class="hz-don" transform="rotate(' + x.d.toFixed(1) + ')">' + hlSekil(x) + "</g></g>";
    });
    var kl = ""; o.kl.forEach(function (c) { if (HX.aktif(o, c)) kl += hlKlipSvg(c); });
    var h = '<div class="hz">' + hlUst() + '<div class="hz-sure">' + HL_SAAT + "<b>" + hlSure() + '</b></div><div class="hz-kav">' + hl.kv.filter(function (v) { return v.d < v.n; }).map(hlKavSvg).join("") + "</div>" +
      '<div class="hz-alan"><svg class="hz-tah" preserveAspectRatio="xMidYMid meet"><g class="hz-hal">' + hal + '</g><g class="hz-kl">' + kl + '</g><g class="hz-fx"></g></svg></div>' +
      '<div class="hz-alt"><div class="hz-ip"' + (hl.ipucu ? "" : ' hidden') + ">" + hl.ipucu + '</div><div class="hz-gb">' + hlGucSvg() + "</div></div>" +
      '<svg class="hz-akis"></svg><div class="hz-ovl"></div></div>';
    A.ciz(h);
    var k = A.kok();
    hl.el = { k: k, hz: k.querySelector(".hz"), svg: k.querySelector(".hz-tah"), kl: k.querySelector(".hz-kl"), fx: k.querySelector(".hz-fx"), akis: k.querySelector(".hz-akis"), ovl: k.querySelector(".hz-ovl"),
      sure: k.querySelector(".hz-sure b"), kav: k.querySelector(".hz-kav"), ip: k.querySelector(".hz-ip"), gb: k.querySelector(".hz-gb") };
    hlSigdir(false);
    hlSvgOlay();
    hlSaatKur();
  }
  function hlGrup(i) { return hl.el.svg && hl.el.svg.querySelector('.hz-h[data-i="' + i + '"]'); }
  function hlDonYaz(i, d) {
    var g = hlGrup(i); if (!g) return;
    g.querySelector(".hz-don").setAttribute("transform", "rotate(" + d.toFixed(1) + ")");
    g.querySelector(".hz-gol").setAttribute("transform", "translate(0 2) rotate(" + d.toFixed(1) + ")");
  }
  // kalan halkalara göre görüş alanı; halka çıktıkça tahta yaklaşır (videodaki gibi)
  function hlSigdir(anim) {
    var o = hl.oy, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    o.h.forEach(function (x) { if (!x) return; var p = hlXY(x); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    if (x0 > x1) return;
    var m = 66, w = Math.max(320, x1 - x0 + 2 * m), h = Math.max(300, y1 - y0 + 2 * m), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hed = [cx - w / 2, cy - h / 2, w, h];
    var svg = hl.el.svg; if (!svg) return;
    var bas = hl.vb || hed, t0 = 0;
    if (!anim || !hl.vb) { hl.vb = hed; svg.setAttribute("viewBox", hed.map(function (v) { return v.toFixed(1); }).join(" ")); return; }
    function adim(t) {
      if (!t0) t0 = t; var f = Math.min(1, (t - t0) / 420), e = 1 - Math.pow(1 - f, 3);
      var v = bas.map(function (b, j) { return b + (hed[j] - b) * e; }); hl.vb = v;
      if (svg.isConnected) svg.setAttribute("viewBox", v.map(function (q) { return q.toFixed(1); }).join(" "));
      if (f < 1 && svg.isConnected) requestAnimationFrame(adim);
    }
    requestAnimationFrame(adim);
  }
  function hlSaatKur() {
    if (hlSaat) clearInterval(hlSaat);
    hlSaat = setInterval(function () {
      if (!hl || A.aktif() !== "halkalar") { clearInterval(hlSaat); hlSaat = 0; return; }
      if (hl.ekran !== "oyun" || hl.ayar || hl.bitti || document.hidden) return;
      hl.sn--; if (hl.el.sure) { hl.el.sure.textContent = hlSure(); hl.el.sure.parentNode.classList.toggle("az", hl.sn <= 20); }
      if (hl.sn <= 10 && hl.sn > 0) hlSes("tik");
      if (hl.sn <= 0) hlSureBitti();
    }, 1000);
  }
  // ---------------------------------------------------------------- oynanış
  function hlNokta(e) { var svg = hl.el.svg, p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  function hlEnYakin(p) {
    var en = -1, ed = 1e9;
    hl.oy.h.forEach(function (x, i) { if (!x) return; var c = hlXY(x), d = Math.hypot(p.x - c[0], p.y - c[1]); if (d < ed) { ed = d; en = i; } });
    return ed < 78 ? en : -1;
  }
  // i halkasını bir adım (±60°) ilerlet; sıyrılan kelepçeler düşer, serbest kalanlar kavanoza akar
  function hlAdim(i, bir) {
    var o = hl.oy, once = o.kl.map(function (c) { return HX.aktif(o, c); });
    HX.dondur(o, i, bir);
    var dus = o.kl.filter(function (c, n) { return once[n] && !HX.aktif(o, c); });
    if (!dus.length) return false;
    dus.forEach(hlKlipDus); hlSes("kay"); hlTit(18);
    if (hl.ipucu && hl.sev === 1) { hl.ipucu = ""; if (hl.el.ip) hl.el.ip.hidden = true; }
    hlZincir();
    return true;
  }
  function hlKlipDus(c) {
    var n = hl.oy.kl.indexOf(c), el = hl.el.kl.querySelector('.hz-k[data-n="' + n + '"]'); if (!el) return;
    var yon = Math.random() < 0.5 ? -1 : 1;
    el.firstChild.animate([{ transform: "translate(0,0) rotate(0deg)", opacity: 1 }, { transform: "translate(" + yon * 26 + "px,-14px) rotate(" + yon * 60 + "deg)", opacity: 1, offset: 0.3 },
      { transform: "translate(" + yon * 44 + "px,90px) rotate(" + yon * 200 + "deg)", opacity: 0 }], { duration: 650, easing: "ease-in" });
    setTimeout(function () { el.remove(); }, 640);
    setTimeout(function () { hlSes("dus"); }, 200);
  }
  function hlZincir() {
    var o = hl.oy, sira = 0, c;
    do { c = 0; o.h.forEach(function (x, j) { if (x && HX.serbest(o, j)) { hlCikar(j, sira++ * 160); c++; } }); } while (c);
  }
  function hlEkranXY(x) {
    var svg = hl.el.svg, m = svg.getScreenCTM(), p = svg.createSVGPoint(), c = hlXY(x); p.x = c[0]; p.y = c[1]; var q = p.matrixTransform(m);
    return { x: q.x, y: q.y, s: m.a };
  }
  // halka serbest: sıvı şerit hâlinde kavanoza akar, halka boş cam olarak kalıp söner
  function hlCikar(j, gec) {
    var x = hl.oy.h[j]; if (!x) return; hl.oy.h[j] = null; hl.cikan++;
    if (hlSur && hlSur.i === j) hlSur = null;
    var g = hlGrup(j), kok = hl.el.hz.getBoundingClientRect(), es = hlEkranXY(x), v = hl.kv.filter(function (q) { return q.k === x.k; })[0];
    if (g) g.classList.add("cik");
    setTimeout(function () {
      if (!g || !g.isConnected) return;
      g.classList.add("bos"); hlSes("akis");
      var jar = hl.el.kav.querySelector('.hz-j[data-k="' + x.k + '"]'), jr = jar ? jar.getBoundingClientRect() : { left: kok.width / 2, top: 0, width: 0, height: 0 };
      var sx = es.x - kok.left, sy = es.y - kok.top - HL_R * es.s * 0.8, ex = jr.left + jr.width / 2 - kok.left, ey = jr.top + jr.height * 0.25 - kok.top;
      var yol = "M" + sx.toFixed(1) + " " + sy.toFixed(1) + " C" + (sx + (ex - sx) * 0.1).toFixed(1) + " " + (sy - 160).toFixed(1) + " " + (ex + (sx - ex) * 0.25).toFixed(1) + " " + (ey + 140).toFixed(1) + " " + ex.toFixed(1) + " " + ey.toFixed(1);
      var rk = HL_RENK[x.k], ns = "http://www.w3.org/2000/svg", grp = document.createElementNS(ns, "g");
      [[rk[2], 10], [rk[1], 7.5], [rk[0], 2.6]].forEach(function (s) {
        var p = document.createElementNS(ns, "path"); p.setAttribute("d", yol); p.setAttribute("fill", "none"); p.setAttribute("stroke", s[0]); p.setAttribute("stroke-width", s[1]); p.setAttribute("stroke-linecap", "round"); grp.appendChild(p);
      });
      hl.el.akis.appendChild(grp);
      var L = grp.firstChild.getTotalLength();
      Array.prototype.forEach.call(grp.childNodes, function (p) {
        p.style.strokeDasharray = L + " " + L;
        p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0, offset: 0.55 }, { strokeDashoffset: -L }], { duration: 900, easing: "ease-in-out", fill: "forwards" });
      });
      hlOvgu(sx, sy + HL_R * es.s * 0.8);
      setTimeout(function () { grp.remove(); }, 920);
      setTimeout(function () { hlKavDol(v); }, 560);
      setTimeout(function () { g.classList.add("git"); }, 700);
      setTimeout(function () { g.remove(); hlSigdir(true); hlBitis(); }, 1050);
    }, (gec || 0) + 120);
  }
  function hlOvgu(x, y) {
    var d = document.createElement("div"); d.className = "hz-ovgu"; d.textContent = HL_OVGU[Math.floor(Math.random() * HL_OVGU.length)];
    d.style.left = x + "px"; d.style.top = y + "px"; hl.el.hz.appendChild(d); setTimeout(function () { d.remove(); }, 1200);
  }
  function hlKavDol(v) {
    if (!v) return; v.d = Math.min(v.n, v.d + 1); hlSes("kav");
    var j = hl.el.kav && hl.el.kav.querySelector('.hz-j[data-k="' + v.k + '"]'); if (!j) return;
    j.querySelector(".sv").style.transform = "scaleY(" + (v.d / v.n) + ")"; j.querySelector("b").textContent = v.d + "/" + v.n;
    j.classList.remove("zip"); void j.offsetWidth; j.classList.add("zip");
    for (var n = 0; n < 8; n++) { var s = document.createElement("i"); s.className = "kv"; s.style.setProperty("--a", (n * 45) + "deg"); s.style.background = HL_RENK[v.k][n % 2 ? 0 : 1]; j.appendChild(s); }
    if (v.d >= v.n) { j.classList.add("tam"); setTimeout(function () { j.classList.add("gider"); }, 800); setTimeout(function () { j.remove(); }, 1200); }
  }
  function hlBitis() {
    if (hl.bitti || HX.kalan(hl.oy)) return;
    hl.bitti = true;
    setTimeout(hlKazan, 650);
  }
  function hlSvgOlay() {
    var svg = hl.el.svg;
    svg.addEventListener("pointerdown", function (e) {
      if (!hl || hl.ekran !== "oyun" || hl.ayar || hl.bitti) return;
      var p = hlNokta(e), i = hlEnYakin(p); if (i < 0) return;
      var x = hl.oy.h[i];
      if (hl.mod === "cekic") { hlCekic(i); return; }
      var c = hlXY(x);
      hlSur = { i: i, cx: c[0], cy: c[1], a0: Math.atan2(p.y - c[1], p.x - c[0]) * 180 / Math.PI, top: 0, d0: x.d, st: 0, kil: HX.kilitli(hl.oy, i), on: false, x: e.clientX, y: e.clientY, pid: e.pointerId };
      try { svg.setPointerCapture(e.pointerId); } catch (er) {}
    });
    svg.addEventListener("pointermove", function (e) {
      var s = hlSur; if (!s || e.pointerId !== s.pid || !hl.oy.h[s.i]) return;
      var p = hlNokta(e), a = Math.atan2(p.y - s.cy, p.x - s.cx) * 180 / Math.PI, d = ((a - s.a0 + 540) % 360) - 180;
      s.top += d; s.a0 = a;
      if (!s.on && (Math.abs(s.top) > 5 || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10)) s.on = true;
      if (!s.on) return;
      e.preventDefault();
      if (s.kil) { hlDonYaz(s.i, s.d0 + Math.max(-7, Math.min(7, s.top * 0.25))); return; }
      var x = hl.oy.h[s.i]; x.d = s.d0 + s.top; hlDonYaz(s.i, x.d);
      var hed = Math.round(s.top / 60);
      while (hlSur === s && s.st !== hed && hl.oy.h[s.i]) { var b = hed > s.st ? 1 : -1; s.st += b; hlAdim(s.i, b); }
    });
    function birak(e) {
      var s = hlSur; if (!s || (e && e.pointerId !== s.pid)) return; hlSur = null;
      var x = hl.oy.h[s.i]; if (!x) return;
      if (s.kil) { hlDonYaz(s.i, x.d); hlKilit(s.i); return; }
      if (!s.on) hlCevir(s.i, 60);
    }
    svg.addEventListener("pointerup", birak); svg.addEventListener("pointercancel", birak);
  }
  // dokununca 60° döner (kayarak)
  function hlCevir(i, der) {
    var x = hl.oy.h[i]; if (!x || x.f !== "c" || hl.dnr) return;
    hl.dnr = true; var bas = x.d, t0 = 0, st = 0;
    function k(t) {
      var y = hl.oy.h[i]; if (!y) { hl.dnr = false; return; }
      if (!t0) t0 = t; var f = Math.min(1, (t - t0) / 240), e = 1 - Math.pow(1 - f, 2);
      y.d = bas + der * e; hlDonYaz(i, y.d);
      var hed = Math.round(der * e / 60); while (st !== hed && hl.oy.h[i]) { var b = hed > st ? 1 : -1; st += b; hlAdim(i, b); }
      if (f < 1 && hl.oy.h[i]) requestAnimationFrame(k); else hl.dnr = false;
    }
    requestAnimationFrame(k);
  }
  function hlKilit(i) {
    hlSes("kilit"); hlTit(40);
    var x = hl.oy.h[i], t0 = 0; if (x) requestAnimationFrame(function k(t) { if (!t0) t0 = t; var f = (t - t0) / 320; if (f >= 1 || !hl.oy.h[i]) { hlDonYaz(i, x.d); return; } hlDonYaz(i, x.d + Math.sin(f * Math.PI * 4) * 5 * (1 - f)); requestAnimationFrame(k); });
    hl.oy.kl.forEach(function (c, n) { if (c.s === i && HX.aktif(hl.oy, c)) { var k = hl.el.kl.querySelector('.hz-k[data-n="' + n + '"]'); if (k) { k.classList.remove("uyar"); void k.getBBox(); k.classList.add("uyar"); } } });
  }
  // ---------------------------------------------------------------- güçlendiriciler
  function hlGucAzalt(k) { var g = hlGucOku(); g[k] = Math.max(0, (g[k] || 0) - 1); hlYazJ("arenaHalka2Guc", g); }
  function hlGucYenile() { if (hl.el.gb) hl.el.gb.innerHTML = hlGucSvg(); }
  function hlGucBas(k) {
    var g = hlGucOku();
    if (!(g[k] > 0)) {
      // bitince ödüllü reklamla bir tane daha (ARENA'nın kendi reklam düzeni)
      hl.ayar = true;
      try { W.Ekonomi.reklam("odul", function (ok) { hl.ayar = false; if (ok) { var q = hlGucOku(); q[k] = (q[k] || 0) + 1; hlYazJ("arenaHalka2Guc", q); hlGucYenile(); } }); } catch (e) { hl.ayar = false; }
      return;
    }
    if (hl.ipucu && /güçlendirici|HAVAİ|ZAMAN|ÇEKİ/.test(hl.ipucu)) { hl.ipucu = ""; hl.el.ip.hidden = true; }
    if (k === "saat") { hlGucAzalt(k); hl.sn += 60; hl.el.sure.textContent = hlSure(); hl.el.sure.parentNode.classList.add("ekle"); setTimeout(function () { hl.el.sure.parentNode.classList.remove("ekle"); }, 700); hlSes("kav"); hlGucYenile(); return; }
    if (k === "cekic") { hl.mod = hl.mod === "cekic" ? "" : "cekic"; hlGucYenile(); return; }
    if (k === "fisek") {
      var o = hl.oy, hed = -1, ip = HX.ipucu(o);
      if (ip) hed = ip.i;
      if (hed < 0) return;
      hlGucAzalt(k); hlGucYenile();
      var bt = hl.el.gb.querySelector('[data-a="hzg_fisek"]'), kok = hl.el.hz.getBoundingClientRect(), br = bt.getBoundingClientRect(), es = hlEkranXY(o.h[hed]);
      var r = document.createElement("div"); r.className = "hz-roket"; r.innerHTML = HL_GUC[0].ic; hl.el.hz.appendChild(r);
      var sx = br.left + br.width / 2 - kok.left, sy = br.top - kok.top, ex = es.x - kok.left, ey = es.y - kok.top;
      r.animate([{ transform: "translate(" + sx + "px," + sy + "px) translate(-50%,-50%) rotate(-45deg)" }, { transform: "translate(" + ex + "px," + ey + "px) translate(-50%,-50%) rotate(-45deg)" }], { duration: 560, easing: "ease-in", fill: "forwards" });
      setTimeout(function () {
        r.remove(); var p = document.createElement("div"); p.className = "hz-patla"; p.style.left = ex + "px"; p.style.top = ey + "px"; hl.el.hz.appendChild(p); setTimeout(function () { p.remove(); }, 900);
        hlSes("kav"); hlTit(30);
        if (!o.h[hed]) return;
        var dus = o.kl.filter(function (c) { return HX.aktif(o, c) && (c.t === hed); });
        dus.forEach(function (c) { c.on = false; hlKlipDus(c); });
        hlZincir();
      }, 560);
    }
  }
  function hlCekic(i) {
    var o = hl.oy; hl.mod = ""; hlGucAzalt("cekic"); hlGucYenile(); hlSes("kilit"); hlTit(50);
    o.kl.forEach(function (c) { if (HX.aktif(o, c) && (c.s === i || c.t === i)) { c.on = false; hlKlipDus(c); } });
    hlCikar(i, 0); hlZincir();
  }
  // ---------------------------------------------------------------- perdeler: ayar, kazandın, süre doldu, seviye yolu, yeni güçlendirici
  function hlPerde(h, cls) { hl.el.ovl.className = "hz-ovl on " + (cls || ""); hl.el.ovl.innerHTML = '<button type="button" class="hz-modal-back hz-geri" data-a="kapat" aria-label="Geri">‹</button>' + h; }
  function hlPerdeKapa() { hl.el.ovl.className = "hz-ovl"; hl.el.ovl.innerHTML = ""; }
  function hlAyar() {
    hl.ayar = true; var ses = hlOkuJ("arenaHalka2Ses", true) !== false;
    hlPerde('<div class="hz-kutu"><h3>AYARLAR</h3><button data-a="hzses">' + (ses ? "🔊 Ses: Açık" : "🔈 Ses: Kapalı") + '</button><button data-a="hzbastan">↻ Seviyeyi baştan başlat</button><button data-a="kapat">✕ Oyundan çık</button><button class="yes" data-a="hzdevam">Devam et</button></div>');
  }
  function hlKonfeti() {
    var s = ""; for (var n = 0; n < 36; n++) s += '<i style="left:' + Math.round(Math.random() * 100) + "%;background:" + HL_RENK[n % 8][1] + ";animation-delay:" + (Math.random() * 1.2).toFixed(2) + "s;animation-duration:" + (1.8 + Math.random() * 1.6).toFixed(2) + 's"></i>';
    return '<div class="hz-konf">' + s + "</div>";
  }
  var HL_ALTINLAR = '<div class="hz-yigin"><i></i><i></i><i></i><i></i><b></b></div>';
  function hlKazan() {
    hl.ekran = "kazan"; hlSes("kazan");
    var y = hl.sn >= 150 ? 3 : hl.sn >= 100 ? 2 : 1, alt = 8 + 3 * hl.ilk + 4 * y; hl.odul = alt;
    var en = Number(oku("arenaHalka2Rekor") || 0); if (hl.sev > en) yaz("arenaHalka2Rekor", String(hl.sev));
    yaz("arenaHalka2Seviye", String(hl.sev + 1));
    var yil = ""; for (var n = 0; n < 3; n++) yil += '<span class="hz-yil' + (n < y ? " on" : "") + '" style="animation-delay:' + (0.25 + n * 0.22) + 's">★</span>';
    hlPerde(hlKonfeti() + '<div class="hz-kaz"><div class="hz-isik"></div><h2>SEVİYE TAMAM!</h2><div class="hz-yils">' + yil + '</div><div class="hz-ks">' + HL_SAAT + hlSure() + "</div>" + HL_ALTINLAR +
      "<p>" + alt + ' Altın!</p><div class="hz-bt"><button class="yes" data-a="hzal">AL</button><button class="tur" data-a="hzal2">🎬 2X Altın</button></div></div>', "kaz");
  }
  function hlAl(kat) {
    if (hl.alindi) return; hl.alindi = true;
    try { if (W.Ekonomi && W.Ekonomi.ekle) W.Ekonomi.ekle(hl.odul * kat); } catch (e) {}
    var sonraki = hl.sev + 1;
    var git = function () { hlYol(sonraki); };
    if (kat === 1 && hl.sev >= 3) { try { W.Ekonomi.reklam("gecis", git); return; } catch (e) {} }
    git();
  }
  function hlSureBitti() {
    hl.ekran = "sure"; hlSes("kilit");
    hlPerde('<div class="hz-kutu"><h3>SÜRE DOLDU!</h3><p>' + HX.kalan(hl.oy) + ' halka kaldı.</p><button class="tur" data-a="hzsure">🎬 +60 saniye</button><button class="yes" data-a="hzbastan">↻ Tekrar dene</button><button data-a="kapat">✕ Çık</button></div>');
  }
  // seviye yolu (videodaki harita): bitenler yeşil + yıldız, sıradaki turuncu, ilerisi gri; altta OYNA
  function hlYol(sev) {
    hl = hl || {}; hl.ekran = "yol"; hl.sev = sev;
    var dug = ""; for (var n = sev + 2; n >= Math.max(1, sev - 2); n--) dug += '<div class="hz-d ' + (n < sev ? "bit" : n === sev ? "simdi" : "") + '">' + (n < sev ? '<small>★★★</small>' : "") + "<b>" + n + "</b></div>";
    var h = '<div class="hz hz-yol"><div class="hz-ust"><button class="hz-geri" data-a="kapat" aria-label="Geri">‹</button><div class="hz-para"><i class="hz-ap"></i><b>' + hlAltin() + '</b></div><span></span></div>' +
      '<div class="hz-yd">' + dug + '</div><button class="hz-oyna" data-a="hzoyna">OYNA<small>Seviye ' + sev + "</small></button></div>";
    A.ciz(h); hl.el = {};
  }
  function hlOyna(sev) {
    hlYeni(sev); hlCiz();
    var g = hlGucOku();
    // seviyesine gelince her güçlendiriciden 2 hediye
    HL_GUC.forEach(function (x) { if (hl.sev >= x.sev && !g["ac_" + x.k]) { g["ac_" + x.k] = 1; g[x.k] = (g[x.k] || 0) + 2; } }); hlYazJ("arenaHalka2Guc", g); hlGucYenile();
    var yeni = HL_GUC.filter(function (x) { return x.sev === hl.sev && !g["gor_" + x.k]; })[0];
    if (yeni) {
      g["gor_" + yeni.k] = 1; hlYazJ("arenaHalka2Guc", g); hl.ekran = "guc";
      hl.yeniGuc = yeni;
      hlPerde('<div class="hz-guc" data-a="hzgdevam"><h2>YENİ GÜÇLENDİRİCİ AÇILDI</h2><div class="hz-isik"></div><div class="hz-gi">' + yeni.ic + "</div><b>" + yeni.ad + '</b><small>DEVAM ETMEK İÇİN DOKUN</small></div>', "guc");
    }
  }
  (function () {
    var st = document.createElement("style"); st.id = "ao3HzCss";
    var F = "font-family:'Lilita One','Baloo 2','Arial Black',system-ui,sans-serif;font-weight:900;";
    st.textContent = [
      "#ao2:has(.hz)>.h{display:none}#ao2 .g:has(.hz){padding:0;justify-content:stretch;overflow:hidden}",
      "#ao2 .hz{flex:1;width:100%;min-height:0;display:flex;flex-direction:column;align-items:center;position:relative;overflow:hidden;padding:calc(env(safe-area-inset-top) + 8px) 12px calc(env(safe-area-inset-bottom) + 12px);background:radial-gradient(ellipse 90% 60% at 50% 45%,#2f2e58 0%,#2a2950 60%,#232245 100%);color:#fff;" + F + "}",
      "#ao2 .hz-ust{width:min(100%,520px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}",
      "#ao2 .hz-para{justify-self:start;display:flex;align-items:center;gap:6px;min-width:84px;height:32px;padding:0 14px 0 4px;border-radius:999px;background:#1d1c3d;box-shadow:inset 0 2px 3px #0006}#ao2 .hz-para b{font-size:18px;letter-spacing:.5px}",
      "#ao2 .hz-ap{width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3a0,#ffc61a 45%,#d99000 75%);box-shadow:inset 0 0 0 2.5px #e8a400,inset 0 0 0 5px #ffd84a;flex:none}",
      "#ao2 .hz-sev{font-size:clamp(24px,7vw,30px);letter-spacing:1px;text-shadow:0 3px 0 #17163a,0 0 1px #000}",
      "#ao2 .hz-cark{justify-self:end;width:40px;height:40px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:radial-gradient(circle at 40% 30%,#a58bff,#7a55f0 60%,#5a36c8);box-shadow:0 3px 0 #3d2394;color:#fff}#ao2 .hz-cark svg{width:64%;height:64%}",
      "#ao2 .hz-sure{display:flex;align-items:center;gap:5px;margin-top:4px;font-size:17px;text-shadow:0 2px 0 #17163a}#ao2 .hz-sure svg{width:22px;height:22px}#ao2 .hz-sure.az b{color:#ff5a6a}#ao2 .hz-sure.ekle{animation:hzZip .6s}",
      "#ao2 .hz-kav{display:flex;justify-content:center;gap:clamp(4px,1.6vw,10px);margin-top:8px;min-height:64px;flex-wrap:nowrap;max-width:100%}",
      "#ao2 .hz-j{position:relative;width:clamp(34px,10vw,44px);display:flex;flex-direction:column;align-items:center;transition:width .35s,opacity .35s,margin .35s}#ao2 .hz-j svg{width:100%;overflow:visible}",
      "#ao2 .hz-j .sv{transform-box:fill-box;transform-origin:50% 100%;transition:transform .45s ease-out}",
      "#ao2 .hz-j b{margin-top:-2px;min-width:34px;padding:1px 6px;border-radius:999px;background:#25204e;border:1.5px solid #6c5ad8;font-size:11px;text-align:center;line-height:1.3}",
      "#ao2 .hz-j.zip{animation:hzZip .45s}#ao2 .hz-j.gider{width:0;opacity:0;margin:0 -4px}@keyframes hzZip{40%{transform:scale(1.18)}70%{transform:scale(.95)}}",
      "#ao2 .hz-j .kv{position:absolute;left:50%;top:30%;width:5px;height:5px;border-radius:50%;animation:hzKv .7s ease-out forwards}@keyframes hzKv{to{transform:rotate(var(--a)) translateY(-30px);opacity:0}}",
      "#ao2 .hz-alan{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}",
      "#ao2 .hz-tah{width:100%;height:100%;max-width:640px;overflow:visible;touch-action:none}",
      "#ao2 .hz-tah path{fill:none;stroke-linecap:round;stroke-linejoin:round}",
      "#ao2 .hz-tah .hg{stroke:#000;stroke-opacity:.22;stroke-width:15}#ao2 .hz-tah .hgx{display:none}",
      "#ao2 .hz-tah .hc0{stroke:#aab4dc;stroke-opacity:.34;stroke-width:15}#ao2 .hz-tah .hc1{stroke:#e9eeff;stroke-opacity:.16;stroke-width:9}#ao2 .hz-tah .hc2{stroke:#fff;stroke-opacity:.2;stroke-width:2.2;stroke-dasharray:30 18}",
      "#ao2 .hz-tah .ht0{stroke-width:15}#ao2 .hz-tah .ht1{stroke-width:11.5}#ao2 .hz-tah .ht4{stroke-width:5;stroke-dasharray:16 26;stroke-opacity:.38}#ao2 .hz-tah .ht2{stroke-width:3.4;stroke-opacity:.9}#ao2 .hz-tah .ht3{stroke:#fff;stroke-width:1.5;stroke-opacity:.75;stroke-dasharray:22 14}",
      "#ao2 .hz-h .hsv{transition:opacity .55s}#ao2 .hz-h.bos .hsv{opacity:0}#ao2 .hz-h{transition:opacity .35s}#ao2 .hz-h.git{opacity:0}",
      "#ao2 .hz-k{pointer-events:none}#ao2 .hz-k.uyar>g{animation:hzUyar .45s 2}@keyframes hzUyar{50%{filter:brightness(1.6)}}",
      "#ao2 .hz-akis{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:3}",
      "#ao2 .hz-ovgu{position:absolute;z-index:4;transform:translate(-50%,-50%);pointer-events:none;font-size:30px;color:#ffd21a;text-shadow:0 3px 0 #8a5a00,0 0 8px #0008;animation:hzOv 1.2s ease-out forwards}@keyframes hzOv{0%{transform:translate(-50%,-30%) scale(.4);opacity:0}20%{transform:translate(-50%,-60%) scale(1.15);opacity:1}70%{opacity:1}100%{transform:translate(-50%,-110%) scale(1);opacity:0}}",
      "#ao2 .hz-alt{width:min(100%,520px);display:flex;flex-direction:column;align-items:center;gap:8px}",
      "#ao2 .hz-ip{align-self:flex-start;max-width:min(78%,320px);padding:8px 14px;border-radius:10px;background:#fff7e8;border:3px solid #f2b27a;box-shadow:0 3px 0 #c8784a;color:#7a3214;font-size:14px;text-align:center;line-height:1.25}#ao2 .hz-ip b{color:#ff3d7f}",
      "#ao2 .hz-gb{display:flex;gap:12px;padding:10px 16px;border-radius:20px;background:linear-gradient(180deg,#5d4ac8,#4935a8);box-shadow:inset 0 2px 0 #7c6ae0,0 4px 0 #2c1f74}",
      "#ao2 .hz-g{position:relative;width:54px;height:54px;padding:0;border:0;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,#f4f1ff,#cfc8f2);box-shadow:0 3px 0 #8a7cd0}#ao2 .hz-g svg{width:78%;height:78%}",
      "#ao2 .hz-g.kilit{background:linear-gradient(180deg,#a7a6b8,#87869c);box-shadow:0 3px 0 #5a5970;color:#fff}#ao2 .hz-g.kilit b{font-size:22px;line-height:1}#ao2 .hz-g.kilit small{font-size:10px}",
      "#ao2 .hz-g i{position:absolute;right:-6px;top:-6px;min-width:22px;height:22px;padding:0 4px;border-radius:11px;background:#e8344f;border:2px solid #fff;font-style:normal;font-size:13px;display:grid;place-items:center}#ao2 .hz-g.on{box-shadow:0 0 0 3px #ffd21a,0 3px 0 #8a7cd0}",
      "#ao2 .hz-roket{position:absolute;left:0;top:0;z-index:5;width:46px;height:46px;pointer-events:none}#ao2 .hz-patla{position:absolute;z-index:5;width:20px;height:20px;margin:-10px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,#fff 0,#ffd21a 30%,#ff7a1a55 60%,transparent 70%);animation:hzPat .85s ease-out forwards}@keyframes hzPat{to{transform:scale(9);opacity:0}}",
      "#ao2 .hz-ovl{display:none}#ao2 .hz-ovl.on{display:grid;place-items:center;position:absolute;inset:0;z-index:8;background:#0b0a1ecc}#ao2 .hz-ovl.on>.hz-modal-back{position:absolute;z-index:12;left:max(12px,env(safe-area-inset-left));top:calc(env(safe-area-inset-top) + 12px);pointer-events:auto}#ao2 .hz-ovl.kaz,#ao2 .hz-ovl.guc{background:radial-gradient(circle at 50% 45%,#2a2850,#0b0a1e 70%)}",
      "#ao2 .hz-kutu{width:min(86vw,330px);padding:20px;border-radius:22px;background:linear-gradient(180deg,#4f3fc0,#3a2a98);box-shadow:inset 0 2px 0 #7a68e8,0 6px 0 #22175e;display:flex;flex-direction:column;gap:10px;text-align:center}#ao2 .hz-kutu h3{margin:0 0 4px;font-size:26px;letter-spacing:1px}#ao2 .hz-kutu p{margin:0;font-family:system-ui;font-weight:700}",
      "#ao2 .hz-kutu button,#ao2 .hz-bt button{padding:12px;border:0;border-radius:14px;background:#2a1f72;color:#fff;font-size:17px;" + F + "box-shadow:0 3px 0 #170f4a}#ao2 button.yes{background:linear-gradient(180deg,#5fe23c,#2fb41c);box-shadow:0 4px 0 #1d7a10}#ao2 button.tur{background:linear-gradient(180deg,#ffa24a,#f2721a);box-shadow:0 4px 0 #a84604}",
      "#ao2 .hz-kaz{position:relative;width:min(92vw,380px);display:flex;flex-direction:column;align-items:center;gap:8px}#ao2 .hz-kaz>*{position:relative}",
      "#ao2 .hz-kaz h2,#ao2 .hz-guc h2{margin:0;font-size:clamp(34px,10vw,44px);color:#ffe9b0;text-align:center;line-height:1.05;text-shadow:0 3px 0 #b8521a,0 5px 0 #6a2a08,0 0 18px #ff8a2a66;animation:hzBas .5s cubic-bezier(.2,1.6,.4,1)}@keyframes hzBas{from{transform:scale(.3);opacity:0}}",
      "#ao2 .hz-isik{position:absolute!important;left:50%;top:50%;width:520px;height:520px;margin:-260px;background:repeating-conic-gradient(#ffffff10 0 10deg,transparent 10deg 22deg);border-radius:50%;-webkit-mask:radial-gradient(circle,#000 20%,transparent 65%);mask:radial-gradient(circle,#000 20%,transparent 65%);animation:hzDon 14s linear infinite;pointer-events:none}@keyframes hzDon{to{transform:rotate(360deg)}}",
      "#ao2 .hz-yils{display:flex;gap:6px;align-items:flex-end}#ao2 .hz-yil{font-size:56px;color:#3a3860;line-height:1;text-shadow:0 3px 0 #1a1838}#ao2 .hz-yil:nth-child(2){font-size:70px}#ao2 .hz-yil.on{color:#ffd21a;text-shadow:0 3px 0 #c07a00,0 0 14px #ffd21a88;animation:hzBas .45s cubic-bezier(.2,1.6,.4,1) both}",
      "#ao2 .hz-ks{display:flex;align-items:center;gap:5px;font-size:18px}#ao2 .hz-ks svg{width:22px}#ao2 .hz-kaz p{margin:0;font-size:26px;text-shadow:0 3px 0 #17163a}",
      "#ao2 .hz-yigin{position:relative;width:110px;height:92px}#ao2 .hz-yigin i{position:absolute;left:10px;width:64px;height:18px;border-radius:50%;background:linear-gradient(180deg,#ffe066,#e0a000);box-shadow:0 3px 0 #a87400}#ao2 .hz-yigin i:nth-child(1){top:62px}#ao2 .hz-yigin i:nth-child(2){top:50px}#ao2 .hz-yigin i:nth-child(3){top:38px}#ao2 .hz-yigin i:nth-child(4){top:26px}",
      "#ao2 .hz-yigin b{position:absolute;right:2px;top:22px;width:62px;height:62px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff3a0,#ffc61a 50%,#d48a00);box-shadow:inset 0 0 0 4px #e8a400,inset 0 0 0 8px #ffd84a,0 4px 8px #0006}#ao2 .hz-yigin b:after{content:'★';position:absolute;inset:0;display:grid;place-items:center;font-size:30px;color:#e8a400}",
      "#ao2 .hz-bt{display:flex;gap:10px;margin-top:6px}#ao2 .hz-bt button{min-width:128px;font-size:20px}",
      "#ao2 .hz-konf{position:absolute;inset:0;pointer-events:none;overflow:hidden}#ao2 .hz-konf i{position:absolute;top:-12px;width:7px;height:12px;border-radius:2px;animation:hzKonf linear infinite}@keyframes hzKonf{to{transform:translateY(105vh) rotate(720deg)}}",
      "#ao2 .hz-guc{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px;width:100%;height:100%;justify-content:center}#ao2 .hz-gi{position:relative;width:150px;height:150px;animation:hzBas .6s cubic-bezier(.2,1.6,.4,1)}#ao2 .hz-guc b{font-size:24px}#ao2 .hz-guc small{position:absolute;bottom:12%;font-size:18px;letter-spacing:1px;animation:hzYan 1.2s infinite}@keyframes hzYan{50%{opacity:.35}}",
      "#ao2 .hz-yol{background:linear-gradient(180deg,#6a52e0,#4d36b8 60%,#3d2aa0)}#ao2 .hz-geri{justify-self:start;width:40px;height:40px;border:0;border-radius:12px;background:#2d1f80;color:#fff;font-size:28px;line-height:1;padding:0}",
      "#ao2 .hz-yol .hz-ust{grid-template-columns:auto 1fr auto}#ao2 .hz-yol .hz-para{justify-self:center}",
      "#ao2 .hz-yd{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;position:relative}#ao2 .hz-yd:before{content:'';position:absolute;top:10%;bottom:10%;left:50%;width:8px;margin-left:-4px;border-radius:4px;background:#3a2890}",
      "#ao2 .hz-d{position:relative;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 40% 30%,#8a80c8,#5a4fa0);box-shadow:0 4px 0 #2d2470;font-size:22px;color:#c8c0ff}",
      "#ao2 .hz-d.bit{background:radial-gradient(circle at 40% 30%,#8af06a,#2fb41c);box-shadow:0 4px 0 #1d7a10;color:#fff}#ao2 .hz-d.simdi{width:70px;height:70px;font-size:30px;background:radial-gradient(circle at 40% 30%,#ffc66a,#f2721a);box-shadow:0 5px 0 #a84604,0 0 0 6px #ffd21a55;color:#fff;animation:hzZip 1.4s infinite}",
      "#ao2 .hz-d small{position:absolute;top:-20px;color:#ffd21a;font-size:13px;letter-spacing:1px;white-space:nowrap}",
      "#ao2 .hz-oyna{width:min(80vw,300px);padding:12px 0 8px;border:0;border-radius:18px;background:linear-gradient(180deg,#6ae844,#2fb41c);box-shadow:0 5px 0 #1d7a10;color:#fff;font-size:34px;line-height:1;" + F + "text-shadow:0 2px 0 #1d7a10}#ao2 .hz-oyna small{display:block;font-size:14px;margin-top:3px}"
    ].join("\n");
    st.textContent += "\n" + "\n#ao2 .hz:not(.hz-yol){padding:0 12px calc(env(safe-area-inset-bottom) + 10px);background:radial-gradient(ellipse at 50% 42%,#fff9eb,#fff1d9 70%,#f6e1bc);color:#633313}\n#ao2 .hz:not(.hz-yol)>.hz-ust{width:calc(100% + 24px);max-width:none;box-sizing:border-box;grid-template-columns:44px minmax(0,1fr) 44px;gap:7px;padding:calc(env(safe-area-inset-top) + 8px) 12px 9px;background:linear-gradient(#ffda48,#f6ac1a);box-shadow:0 3px 0 #db8b10,0 5px 12px #9c5a2729;border-radius:0 0 22px 22px}\n#ao2 .hz:not(.hz-yol) .hz-orta{min-width:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px}\n#ao2 .hz:not(.hz-yol) .hz-sev{font-size:clamp(17px,5vw,24px);line-height:1.08;white-space:nowrap;letter-spacing:.3px;color:#703a08;text-shadow:0 1px #ffe777}\n#ao2 .hz:not(.hz-yol) .hz-para{justify-self:center;min-width:0;max-width:100%;width:max-content;height:28px;gap:5px;padding:2px 11px 2px 5px;box-sizing:border-box;background:#fff5ce;box-shadow:inset 0 1px 1px #cb811b55,0 1px #fff;color:#70430d}\n#ao2 .hz:not(.hz-yol) .hz-para b{font-size:clamp(11px,4.1vw,17px);font-variant-numeric:tabular-nums;letter-spacing:0;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n#ao2 .hz:not(.hz-yol) .hz-ap{width:20px;height:20px}\n#ao2 .hz:not(.hz-yol) .hz-geri,#ao2 .hz:not(.hz-yol) .hz-cark{width:42px;height:42px;border-radius:13px;background:linear-gradient(#fff5b0,#ffc531);box-shadow:0 3px 0 #ca830e,inset 0 1px #fff5c9;color:#7a470e}\n#ao2 .hz:not(.hz-yol) .hz-geri{display:grid;place-items:center;font-size:34px;line-height:1;padding-bottom:4px}\n#ao2 .hz:not(.hz-yol) .hz-sure{margin-top:11px;color:#875014;text-shadow:none;font-size:17px}\n#ao2 .hz:not(.hz-yol) .hz-kav{margin-top:5px;min-height:52px;width:min(100%,470px);gap:clamp(2px,1.5vw,7px)}\n#ao2 .hz:not(.hz-yol) .hz-kav .hz-j{flex:0 1 44px;min-width:0;width:10%;max-width:44px}\n#ao2 .hz:not(.hz-yol) .hz-kav .hz-j.gider{flex-basis:0}\n#ao2 .hz:not(.hz-yol) .hz-j b{min-width:0;width:100%;max-width:34px;padding:1px 3px;background:#fff9e9;border-color:#e7b66a;color:#754213;font-size:10px}\n#ao2 .hz:not(.hz-yol) .hz-alan{padding:2px 0 0;box-sizing:border-box}\n#ao2 .hz:not(.hz-yol) .hz-tah .hg{stroke:#9e6f38;stroke-width:12;stroke-opacity:.12}\n#ao2 .hz:not(.hz-yol) .hz-tah .hc0{stroke-width:14;stroke-opacity:.76}\n#ao2 .hz:not(.hz-yol) .hz-tah .hc1{stroke-width:10.8;stroke-opacity:.85}\n#ao2 .hz:not(.hz-yol) .hz-tah .hc2{stroke-width:2.4;stroke-opacity:.46;stroke-dasharray:30 20}\n#ao2 .hz:not(.hz-yol) .hz-tah .ht0{stroke-width:14}\n#ao2 .hz:not(.hz-yol) .hz-tah .ht1{stroke-width:10.8}\n#ao2 .hz:not(.hz-yol) .hz-gb{gap:clamp(8px,3.6vw,16px);padding:10px 16px 12px;background:linear-gradient(#ffde78,#ffc247);box-shadow:inset 0 2px #fff0bb,0 4px 0 #d39527;border:1px solid #daa23c}\n#ao2 .hz:not(.hz-yol) .hz-g{background:linear-gradient(#fff8db,#ffebad);box-shadow:0 3px 0 #c99a51;color:#64370b}\n#ao2 .hz:not(.hz-yol) .hz-g.kilit{background:linear-gradient(#e4d4b7,#cbb89b);box-shadow:0 3px 0 #a38b6b;color:#765d40}\n#ao2 .hz:not(.hz-yol) .hz-ovl.on{color:#fff}\n#ao2 .hz:not(.hz-yol) .hz-ovgu{color:#ff9919;text-shadow:0 2px 0 #874500,0 0 4px #fff}\n";
    document.head.appendChild(st);
  })();
  A.ekle("halkalar", { ad: "Halkalar", alt: "Halkayı çevir, açıklığı kelepçeden kayıp çıksın." }, function () { hlOyna(); }, function (a, i) {
    if (!hl) return;
    if (a === "hzayar") { if (hl.ekran === "oyun" && !hl.bitti) hlAyar(); return; }
    if (a === "hzdevam") { hl.ayar = false; hlPerdeKapa(); return; }
    if (a === "hzses") { hlYazJ("arenaHalka2Ses", hlOkuJ("arenaHalka2Ses", true) === false); hlAyar(); return; }
    if (a === "hzbastan") { hlOyna(hl.sev); return; }
    if (a === "hzal") { hlAl(1); return; }
    if (a === "hzal2") { try { W.Ekonomi.reklam("odul", function (ok) { hlAl(ok ? 2 : 1); }); } catch (e) { hlAl(1); } return; }
    if (a === "hzoyna") { hlOyna(hl.sev); return; }
    if (a === "hzsure") { try { W.Ekonomi.reklam("odul", function (ok) { if (ok) { hl.sn = 60; hl.el.sure.textContent = hlSure(); hl.ekran = "oyun"; hlPerdeKapa(); } }); } catch (e) {} return; }
    if (a === "hzgdevam") { var y = hl.yeniGuc; hl.ekran = "oyun"; hlPerdeKapa(); if (y) { hl.ipucu = y.not; hl.el.ip.innerHTML = y.not; hl.el.ip.hidden = false; } return; }
    if (a === "hzgk") { var d = document.createElement("div"); d.className = "hz-ovgu"; d.style.cssText = "left:50%;bottom:120px;top:auto;font-size:18px;color:#fff"; d.textContent = i + ". seviyede açılır"; hl.el.hz.appendChild(d); setTimeout(function () { d.remove(); }, 1200); return; }
    if (/^hzg_/.test(a) && hl.ekran === "oyun" && !hl.bitti && !hl.ayar) { hlGucBas(a.slice(4)); return; }
  });
  // test/geliştirici için: durumu dışarıdan okumak
  W.ArenaHalkalar = { durum: function () { return hl; }, oyna: function (s) { hlOyna(s); } };

})(typeof window !== "undefined" ? window : globalThis);
