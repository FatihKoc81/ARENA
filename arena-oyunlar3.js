/* ARENA yeni oyunlar 2. grup (sahip 2026-11-28, Play Store örneklerinin oynanışı; görünüm ARENA'nın kendi tarzı):
   matchTriple = Raf Eşleştir (raftaki aynı 3 ürünü yan yana getir), carJam = Otobüs (arabaları park yerinden çıkar,
   aynı renkli yolcuları bindir), halkalar (halkaları döndür, renkleri birleştir), kumblok (renkli kum blokları, aynı
   renk soldan sağa uzanınca silinir). Kurallar saf fonksiyonlar; testler tests/oyunlar3.test.js. */
(function (G) {
  "use strict";
  var W = typeof window !== "undefined" ? window : G;
  function karistir(a, rnd) { rnd = rnd || Math.random; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ================================================================== RAF EŞLEŞTİR
  // raf = { on: [x,x,x] (null boş), arka: [[...3], ...] }. Ürün başka rafın boş yerine taşınır; ön sırada 3 aynı ürün silinir,
  // ön sıra boşalınca arkadaki sıra öne gelir.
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
    uret: function (seviye, rnd) {
      rnd = rnd || Math.random;
      var tur = Math.min(URUN.length, 5 + seviye), raf = Math.min(15, 3 * Math.ceil((6 + Math.ceil(seviye / 1.5)) / 3)), kume = [];
      for (var t = 0; t < tur; t++) for (var k = 0; k < 3; k++) kume.push(t);
      if (seviye > 3) for (t = 0; t < Math.min(tur, seviye - 3); t++) for (k = 0; k < 3; k++) kume.push(t);
      karistir(kume, rnd);
      var raflar = []; for (var r = 0; r < raf; r++) raflar.push({ on: [null, null, null], arka: [] });
      // ön sıralar: her rafta 2 ürün (oynanacak boşluk kalsın), kalanlar arka sıralara
      var j = 0;
      raflar.forEach(function (x) { for (var p = 0; p < 2 && j < kume.length; p++) x.on[p] = kume[j++]; });
      var r2 = 0;
      while (j < kume.length) { var x = raflar[r2 % raf], sira = [kume[j++], j < kume.length ? kume[j++] : null, j < kume.length ? kume[j++] : null]; x.arka.push(sira); r2++; }
      raflar.forEach(function (x) { karistir(x.on, rnd); });
      return raflar;
    },
    tasi: function (raflar, kr, kp, hr) {
      var u = raflar[kr].on[kp]; if (u == null || kr === hr) return false;
      var bos = raflar[hr].on.indexOf(null); if (bos < 0) return false;
      raflar[kr].on[kp] = null; raflar[hr].on[bos] = u;
      RF.temizle(raflar); return true;
    },
    // sürükle-bırak: ürünü hedef rafın belirli boş yuvasına koyar (yuva doluysa ilk boş yuva); eşleşmeyi silmez
    koy: function (raflar, kr, kp, hr, hp) {
      var u = raflar[kr].on[kp]; if (u == null || kr === hr) return -1;
      var h = raflar[hr].on; if (hp == null || h[hp] != null) hp = h.indexOf(null); if (hp < 0) return -1;
      raflar[kr].on[kp] = null; h[hp] = u; RF.oneAl(raflar[kr]); return hp;
    },
    // ön sıra boşalınca arka sıra öne gelir (eşleşmeden de)
    oneAl: function (x) { var g = false; while (x.on.every(function (v) { return v == null; }) && x.arka.length) { x.on = x.arka.shift(); g = true; } return g; },
    eslesen: function (raflar) { var o = []; raflar.forEach(function (x, i) { if (x.on[0] != null && x.on[0] === x.on[1] && x.on[1] === x.on[2]) o.push(i); }); return o; },
    sikisti: function (raflar) { return !RF.eslesen(raflar).length && raflar.every(function (x) { return x.on.indexOf(null) < 0; }); },
    temizle: function (raflar) {
      var sil = 0;
      raflar.forEach(function (x) {
        if (x.on[0] != null && x.on[0] === x.on[1] && x.on[1] === x.on[2]) { x.on = [null, null, null]; sil++; }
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

  // ================================================================== KUM BLOK
  // K×Y kum hücresi (0 boş, 1..4 renk). Parça hücreleri tepeden bırakılır; kum düşer, yana kayar.
  // Bir renk sol kenardan sağ kenara (8 komşulukla) değerse o renkli bağlı kum silinir.
  var KM = {
    K: 36, Y: 54, BIRIM: 4,
    PARCA: [[[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [1, 1], [1, 2]], [[0, 2], [1, 0], [1, 1], [1, 2]], [[0, 1], [1, 0], [1, 1], [1, 2]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0]]],
    yeni: function () { return new Uint8Array(KM.K * KM.Y); },
    birak: function (g, parca, renk, sutun) {
      var B = KM.BIRIM, en = 0; parca.forEach(function (p) { en = Math.max(en, p[1] + 1); });
      var c0 = Math.max(0, Math.min(KM.K - en * B, sutun - Math.floor(en * B / 2))), dolu = false;
      parca.forEach(function (p) { for (var dy = 0; dy < B; dy++) for (var dx = 0; dx < B; dx++) { var r = p[0] * B + dy, c = c0 + p[1] * B + dx, i = r * KM.K + c; if (g[i]) dolu = true; g[i] = renk; } });
      return !dolu;
    },
    adim: function (g, rnd) {
      rnd = rnd || Math.random; var K = KM.K, oyna = false;
      for (var r = KM.Y - 2; r >= 0; r--) {
        var sag = rnd() < 0.5;
        for (var q = 0; q < K; q++) {
          var c = sag ? q : K - 1 - q, i = r * K + c, v = g[i]; if (!v) continue;
          var a = i + K;
          if (!g[a]) { g[a] = v; g[i] = 0; oyna = true; continue; }
          var d1 = c > 0 && !g[a - 1], d2 = c < K - 1 && !g[a + 1];
          if (d1 && d2) { if (rnd() < 0.5) d2 = false; else d1 = false; }
          if (d1) { g[a - 1] = v; g[i] = 0; oyna = true; } else if (d2) { g[a + 1] = v; g[i] = 0; oyna = true; }
        }
      }
      return oyna;
    },
    sil: function (g) {
      var K = KM.K, Y = KM.Y, gor = new Uint8Array(K * Y), top = 0;
      for (var r0 = 0; r0 < Y; r0++) {
        var b = r0 * K; if (!g[b] || gor[b]) continue;
        var renk = g[b], yig = [b], grup = [], sag = false; gor[b] = 1;
        while (yig.length) {
          var i = yig.pop(), r = Math.floor(i / K), c = i % K; grup.push(i); if (c === K - 1) sag = true;
          for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
            var rr = r + dr, cc = c + dc; if ((!dr && !dc) || rr < 0 || rr >= Y || cc < 0 || cc >= K) continue;
            var j = rr * K + cc; if (!gor[j] && g[j] === renk) { gor[j] = 1; yig.push(j); }
          }
        }
        if (sag) { grup.forEach(function (j) { g[j] = 0; }); top += grup.length; }
      }
      return top;
    },
    tasti: function (g) { for (var i = 0; i < KM.K * KM.BIRIM * 2; i++) if (g[i]) return true; return false; }
  };

  var Kural = { RF: RF, OT: OT, HL: HL, KM: KM, URUN: URUN };
  if (typeof module !== "undefined" && module.exports) { module.exports = Kural; return; }
  W.ArenaOyunlar3 = Kural;
  var A = W.ArenaOyunlar2; if (!A || !A.ekle) return;
  function oku(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  (function () {
    var st = document.createElement("style"); st.id = "ao3Css";
    st.textContent = [
      "#ao2 .g:has(.rfo){padding:0;justify-content:stretch;overflow:hidden}",
      "#ao2 .rfo{flex:1;width:100%;min-height:0;display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 6px calc(env(safe-area-inset-bottom) + 8px);background:radial-gradient(ellipse at 50% 30%,#6b4128 0%,#4a2a17 55%,#2c180c 100%)}",
      "#ao2 .rfo-ust{width:min(100%,470px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px}",
      "#ao2 .rfo-ust span{justify-self:start;padding:6px 12px;border-radius:999px;background:#2c180ccc;border:2px solid #ffd27a;color:#fff3cf;font-weight:900;font-size:14px;white-space:nowrap}#ao2 .rfo-ust span:last-child{justify-self:end}",
      "#ao2 .rfo-sure{min-width:92px;text-align:center;padding:5px 14px;border-radius:14px;background:linear-gradient(180deg,#fff,#ffe9b8);border:3px solid #7a3d17;color:#5a2a0e;font-weight:950;font-size:20px;box-shadow:0 4px 0 #5a2a0e}#ao2 .rfo-sure.az{color:#d0242f;animation:rfoNab .8s infinite}",
      "#ao2 .rfo-kombo{height:20px;color:#fff;font-weight:950;text-shadow:0 2px 0 #7a3d17,0 0 8px #ff8a00}",
      "#ao2 .dolap-alan{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;container-type:size}",
      "#ao2 .dolap{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;padding:7px;border-radius:10px;background:#d9a066;box-shadow:inset 0 0 0 2px #f6d2a2,0 0 0 3px #8a5226,0 16px 34px #000b}",
      "#ao2 .raf{position:relative;min-width:0;min-height:0;container-type:size;background:linear-gradient(180deg,#8f5a2f 0%,#b9804c 30%,#d6a26b 100%);box-shadow:inset 0 0 0 3px #e7b47c,inset 0 7px 9px -3px #3a1d0a;overflow:hidden}",
      "#ao2 .raf::after{content:'';position:absolute;left:3px;right:3px;bottom:0;height:11%;background:linear-gradient(180deg,#ffe2b8,#eab176 45%,#b57339);box-shadow:0 -3px 5px #0004;z-index:3}",
      "#ao2 .raf.hedef{box-shadow:inset 0 0 0 3px #7cff6b,inset 0 7px 9px -3px #3a1d0a}",
      "#ao2 .raf .sira{position:absolute;left:5%;right:5%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end}",
      "#ao2 .raf .sira.on{z-index:2;bottom:10%;height:82%}",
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
      "#ao2 .rfo-yildiz{position:fixed;z-index:100200;pointer-events:none;font-size:22px;animation:rfoYil .6s ease-out forwards}",
      "#ao2 .rfo-alt{display:flex;gap:8px;justify-content:center}#ao2 .rfo-alt button{padding:9px 16px;border-radius:14px;border:2px solid #ffd27a;background:#5a2a0e;color:#fff3cf;font-weight:900}",
      "#ao2 .rfo-son{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:#0008}#ao2 .rfo-son div{width:min(84vw,320px);padding:20px;border-radius:22px;text-align:center;background:linear-gradient(180deg,#fff6df,#ffd99a);border:4px solid #7a3d17;color:#5a2a0e;box-shadow:0 18px 40px #000a}",
      "#ao2 .rfo-son b{display:block;font-size:24px;font-weight:950}#ao2 .rfo-son i{display:block;font-style:normal;font-size:38px;letter-spacing:4px;margin:8px 0}#ao2 .rfo-son p{margin:6px 0 14px;font-weight:700}",
      "#ao2 .rfo-son button{padding:12px 20px;border:0;border-radius:16px;background:linear-gradient(180deg,#59d65b,#2a9a33);color:#fff;font-weight:950;font-size:17px;box-shadow:0 4px 0 #1d6b23}",
      "@keyframes rfoGel{0%{transform:scale(1.3)}100%{transform:none}}@keyframes rfoOne{0%{transform:translateY(-12%) scale(.86);filter:brightness(.4)}100%{transform:none}}",
      "@keyframes rfoPat{0%{transform:scale(1)}40%{transform:scale(1.35) translateY(-10%)}100%{transform:scale(0) translateY(-40%);opacity:0}}",
      "@keyframes rfoYil{0%{transform:translate(0,0) scale(.4);opacity:1}100%{transform:translate(var(--x),var(--y)) scale(1);opacity:0}}@keyframes rfoNab{50%{transform:scale(1.08)}}",
      "@media (prefers-reduced-motion:reduce){#ao2 .urun b,#ao2 .rfo-yildiz,#ao2 .rfo-sure.az{animation:none!important;transition:none}}",
      "#ao2 .park{display:grid;gap:4px;width:min(92vw,400px);aspect-ratio:1;padding:8px;border-radius:16px;background:#3b4250;box-shadow:inset 0 0 0 3px #5a6274}",
      "#ao2 .park button{border:0;border-radius:9px;padding:0;color:#fff;font-weight:900;font-size:clamp(16px,5vw,24px);box-shadow:inset 0 -4px 0 #0004,inset 0 2px 0 #fff5}",
      "#ao2 .park button.salla{animation:ao3s .3s}@keyframes ao3s{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}",
      "#ao2 .cep{display:flex;gap:6px}#ao2 .cep span{width:56px;height:38px;border-radius:9px;border:2px dashed #ffffff55;display:grid;place-items:center;font-size:12px;font-weight:900}",
      "#ao2 .kuyruk{display:flex;gap:3px;flex-wrap:wrap;justify-content:center;max-width:min(94vw,420px)}#ao2 .kuyruk i{width:14px;height:22px;border-radius:7px 7px 4px 4px}",
      "#ao2 .halka{width:min(94vw,420px);background:#fff8e6;border-radius:18px;box-shadow:0 12px 30px #000a}",
      "#ao2 .kum{width:min(92vw,380px);aspect-ratio:36/54;border-radius:12px;background:#2a1606;box-shadow:inset 0 0 0 4px #7a4a22,0 12px 30px #000a;image-rendering:pixelated;touch-action:none}"
    ].join("\n");
    document.head.appendChild(st);
  })();
  var RNK = ["#e84b45", "#2698e8", "#35bb82", "#f2b83f", "#a66be0", "#f078b4"];

  // ---------------------------------------------------------------- Raf Eşleştir
  // Görünüm market rafı türündeki oyunlar gibi (sahip 2026-11-30): ekranı dolduran ahşap dolap, raflarda büyük ürünler,
  // arka sıra koyu görünür; ürün parmakla sürüklenip başka rafın boş yerine bırakılır (dokun-dokun da çalışır),
  // aynı 3 ürün patlar, arka sıra öne gelir; süre, kombo ve yıldız.
  var rf = null, rfSaat = 0, rfSur = null;
  function rfSure(sev) { return 50 + 9 * Math.min(URUN.length, 5 + sev) + (sev > 3 ? 6 * Math.min(16, sev - 3) : 0); }
  function rfYeni(sev) {
    sev = sev || Number(oku("arenaRafSeviye") || 1);
    rf = { sev: sev, raflar: RF.uret(sev), sec: null, hamle: 0, kalan: rfSure(sev), top: rfSure(sev), kombo: 0, sonEs: 0, son: "", kilit: false, gel: null, one: {} };
    rfZaman();
  }
  function rfZaman() {
    clearInterval(rfSaat);
    rfSaat = setInterval(function () {
      var el = document.querySelector("#ao2 .rfo-sure");
      if (!rf || !el || !document.querySelector("#ao2 .rfo") || document.getElementById("ao2").style.display === "none") { clearInterval(rfSaat); return; }
      if (rf.son) return;
      rf.kalan--; el.textContent = rfSaatYaz(rf.kalan); el.classList.toggle("az", rf.kalan <= 10);
      if (rf.kalan <= 0) { rf.son = "sure"; rfCiz(); }
    }, 1000);
  }
  function rfSaatYaz(n) { n = Math.max(0, n); return "⏱ " + Math.floor(n / 60) + ":" + ("0" + (n % 60)).slice(-2); }
  // dolap ekranı doldurur: 3 sütun, raf oranı en/boy 1:1.05, alanın eni ya da boyu hangisi yetiyorsa
  function rfBoyut() { var R = Math.ceil(rf.raflar.length / 3); var en = "min(100cqw,calc(100cqh * 3 / " + (R * 0.92).toFixed(2) + "),520px)"; return "width:" + en + ";height:min(100cqh,calc(" + en + " * " + (R * 1.08 / 3).toFixed(3) + "));grid-template-rows:repeat(" + R + ",minmax(0,1fr))"; }
  function rfYildiz() { var o = rf.kalan / rf.top; return o > 0.5 ? 3 : o > 0.25 ? 2 : 1; }
  function rfCiz() {
    var h = '<div class="rfo"><div class="rfo-ust"><span>Seviye ' + rf.sev + '</span><div class="rfo-sure' + (rf.kalan <= 10 ? " az" : "") + '">' + rfSaatYaz(rf.kalan) + "</div><span>Hamle " + rf.hamle + "</span></div>" +
      '<div class="rfo-kombo">' + (rf.kombo > 1 ? "KOMBO x" + rf.kombo : "") + '</div><div class="dolap-alan"><div class="dolap" style="' + rfBoyut() + '">';
    rf.raflar.forEach(function (x, r) {
      var arka = x.arka[0] || [];
      h += '<div class="raf" data-raf="' + r + '"><div class="sira arka">' + [0, 1, 2].map(function (p) { return '<span class="urun">' + (arka[p] != null ? "<b>" + urunSvg(arka[p]) + "</b>" : "") + "</span>"; }).join("") + "</div>";
      h += '<div class="sira on' + (rf.one[r] ? " one" : "") + '">';
      x.on.forEach(function (u, p) {
        var c = "urun" + (rf.sec && rf.sec[0] === r && rf.sec[1] === p ? " sec" : "") + (rf.gel && rf.gel[0] === r && rf.gel[1] === p ? " gel" : "");
        h += '<span class="' + c + '" data-r="' + r + '" data-p="' + p + '">' + (u != null ? "<b>" + urunSvg(u) + "</b>" : "") + "</span>";
      });
      h += "</div></div>";
    });
    h += '</div></div><div class="rfo-alt"><button data-a="yeni">↻ Baştan</button></div>';
    if (rf.son === "kazandi") { var y = rfYildiz(); h += '<div class="rfo-son"><div><b>Seviye ' + rf.sev + ' tamam!</b><i>' + "⭐".repeat(y) + "☆".repeat(3 - y) + "</i><p>" + rf.hamle + " hamle · " + (rf.top - rf.kalan) + ' sn</p><button data-a="sonraki">Sonraki seviye ›</button></div></div>'; }
    else if (rf.son) h += '<div class="rfo-son"><div><b>' + (rf.son === "sure" ? "Süre doldu!" : "Hamle kalmadı!") + "</b><p>Raflarda boş yer kalmadı ya da süre bitti. Yeniden dene.</p><button data-a=\"yeni\">Tekrar dene</button></div></div>";
    A.ciz(h + "</div>");
    rf.gel = null; rf.one = {};
  }
  function rfPatlat(r) {
    var raf = document.querySelector('#ao2 .raf[data-raf="' + r + '"]'); if (!raf) return;
    raf.querySelectorAll(".sira.on .urun").forEach(function (u) { u.classList.add("pat"); });
    var b = raf.getBoundingClientRect(), kok = document.getElementById("ao2");
    for (var k = 0; k < 7; k++) {
      var y = document.createElement("span"); y.className = "rfo-yildiz"; y.textContent = k % 2 ? "✨" : "⭐";
      var a = Math.PI * 2 * k / 7; y.style.left = (b.left + b.width / 2 - 11) + "px"; y.style.top = (b.top + b.height / 2 - 11) + "px";
      y.style.setProperty("--x", Math.round(Math.cos(a) * 60) + "px"); y.style.setProperty("--y", Math.round(Math.sin(a) * 50) + "px");
      kok.appendChild(y); setTimeout(y.remove.bind(y), 650);
    }
  }
  function rfBirak(kr, kp, hr, hp) {
    var arkaVar = rf.raflar[kr].arka.length, yer = RF.koy(rf.raflar, kr, kp, hr, hp); if (yer < 0) return false;
    if (rf.raflar[kr].arka.length < arkaVar) rf.one[kr] = 1;
    rf.hamle++; rf.sec = null; rf.gel = [hr, yer];
    rfCiz();
    var es = RF.eslesen(rf.raflar);
    if (!es.length) { if (RF.sikisti(rf.raflar)) { rf.son = "sikisti"; rfCiz(); } return true; }
    var simdi = Date.now(); rf.kombo = simdi - rf.sonEs < 6000 ? rf.kombo + 1 : 1; rf.sonEs = simdi;
    if (rf.kombo > 1) rf.kalan += 2;
    rf.kilit = true; es.forEach(rfPatlat);
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
    setTimeout(function () {
      if (!rf) return;
      es.forEach(function (r) { if (rf.raflar[r].arka.length) rf.one[r] = 1; });
      RF.temizle(rf.raflar); rf.kilit = false;
      if (RF.bitti(rf.raflar)) { rf.son = "kazandi"; var y = rfYildiz(); yaz("arenaRafSeviye", String(rf.sev + 1)); try { var e0 = JSON.parse(oku("arenaRafYildiz") || "{}"); e0[rf.sev] = Math.max(e0[rf.sev] || 0, y); yaz("arenaRafYildiz", JSON.stringify(e0)); } catch (e) {} }
      else if (RF.sikisti(rf.raflar)) rf.son = "sikisti";
      rfCiz();
    }, 380);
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
      var f = document.createElement("div"); f.className = "rfo-ucan"; f.innerHTML = urunSvg(rf.raflar[rfSur.r].on[rfSur.p]);
      document.getElementById("ao2").appendChild(f); rfSur.ucan = f; rfSur.el.classList.add("tasindi"); rf.sec = null;
      document.querySelectorAll("#ao2 .urun.sec").forEach(function (x) { x.classList.remove("sec"); });
    }
    rfSur.ucan.style.left = e.clientX + "px"; rfSur.ucan.style.top = e.clientY + "px";
    document.querySelectorAll("#ao2 .raf.hedef").forEach(function (x) { x.classList.remove("hedef"); });
    var alt = document.elementFromPoint(e.clientX, e.clientY), raf = alt && alt.closest && alt.closest("#ao2 .raf");
    if (raf && Number(raf.dataset.raf) !== rfSur.r && rf.raflar[Number(raf.dataset.raf)].on.indexOf(null) >= 0) raf.classList.add("hedef");
  });
  function rfBitir(e) {
    var d = rfSur; rfSur = null; if (!d || !rf || rf.son || rf.kilit) return;
    if (d.bos) { // boş yuvaya dokunuldu: seçili ürün oraya
      if (rf.sec && rf.sec[0] !== d.bos[0]) rfBirak(rf.sec[0], rf.sec[1], d.bos[0], d.bos[1]);
      return;
    }
    if (d.ucan) {
      d.ucan.remove();
      var alt = document.elementFromPoint(e.clientX, e.clientY), raf = alt && alt.closest && alt.closest("#ao2 .raf");
      if (raf && Number(raf.dataset.raf) !== d.r && rfBirak(d.r, d.p, Number(raf.dataset.raf), rfYuva(raf, e.clientX))) return;
      rfCiz(); return;
    }
    // dokunma: seç; seçiliyken başka raftaki dolu ürüne dokunmak o rafa koymayı dener
    if (rf.sec && rf.sec[0] !== d.r) { if (rfBirak(rf.sec[0], rf.sec[1], d.r, null)) return; rf.sec = [d.r, d.p]; }
    else rf.sec = rf.sec && rf.sec[0] === d.r && rf.sec[1] === d.p ? null : [d.r, d.p];
    rfCiz();
  }
  document.addEventListener("pointerup", rfBitir);
  document.addEventListener("pointercancel", function () { if (rfSur && rfSur.ucan) { rfSur.ucan.remove(); rfSur = null; rfCiz(); } rfSur = null; });
  A.ekle("matchTriple", { ad: "Raf Eşleştir", alt: "Ürünleri sürükle, aynı 3 ürünü aynı rafa diz." }, function () { rfYeni(); rfCiz(); }, function (a) {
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

  // ---------------------------------------------------------------- Halkalar
  var hl = null;
  function hlYeni(sev) { sev = sev || Number(oku("arenaHalkaSeviye") || 1); var R = Math.min(7, 3 + Math.floor(sev / 2)), C = Math.min(6, 3 + Math.floor((sev - 1) / 2)); hl = { sev: sev, oy: HL.uret(R, C, Math.min(5, 2 + Math.floor(sev / 2))), hamle: 0, bitti: false, msg: "Halkaya dokun: döner. Komşu renkleri birleştir." }; }
  function hlCiz() {
    var o = hl.oy, R = o.R, C = o.C, u = 100, w = C * u, hh = R * u, svg = '<svg class="halka" viewBox="0 0 ' + w + " " + hh + '">';
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      var x = c * u + u / 2, y = r * u + u / 2, k = o.h[r * C + c], rad = 26;
      svg += '<g data-a="h" data-i="' + (r * C + c) + '" style="cursor:pointer"><rect x="' + (c * u) + '" y="' + (r * u) + '" width="' + u + '" height="' + u + '" fill="transparent"/>';
      svg += '<circle cx="' + x + '" cy="' + y + '" r="' + rad + '" fill="none" stroke="#e5d8bd" stroke-width="10"/>';
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (d, q) {
        if (!k[q]) return;
        var renk = RNK[k[q] - 1], a0 = (q * 90 - 90 - 40) * Math.PI / 180, a1 = (q * 90 - 90 + 40) * Math.PI / 180;
        svg += '<path d="M' + (x + rad * Math.cos(a0)) + " " + (y + rad * Math.sin(a0)) + " A" + rad + " " + rad + " 0 0 1 " + (x + rad * Math.cos(a1)) + " " + (y + rad * Math.sin(a1)) + '" fill="none" stroke="' + renk + '" stroke-width="12" stroke-linecap="round"/>';
        svg += '<line x1="' + (x + d[0] * rad) + '" y1="' + (y + d[1] * rad) + '" x2="' + (x + d[0] * u / 2) + '" y2="' + (y + d[1] * u / 2) + '" stroke="' + renk + '" stroke-width="12" stroke-linecap="round"/>';
      });
      svg += "</g>";
    }
    A.ciz('<div class="ao-bar"><span>Seviye ' + hl.sev + "</span><span>Hamle: " + hl.hamle + "</span></div>" + svg + '</svg><div class="ao-msg">' + hl.msg + '</div><div class="ao-sec"><button data-a="yeni">↻ Yeni</button>' + (hl.bitti ? '<button class="on" data-a="sonraki">Sonraki seviye</button>' : "") + "</div>");
  }
  A.ekle("halkalar", { ad: "Halkalar", alt: "Halkaları döndür, renkleri birleştir." }, function () { hlYeni(); hlCiz(); }, function (a, i) {
    if (a === "yeni") { hlYeni(hl.sev); hlCiz(); return; }
    if (a === "sonraki") { yaz("arenaHalkaSeviye", String(hl.sev + 1)); hlYeni(hl.sev + 1); hlCiz(); return; }
    if (a !== "h" || hl.bitti) return;
    HL.cevir(hl.oy.h, i); hl.hamle++;
    if (HL.cozuldu(hl.oy.h, hl.oy.R, hl.oy.C)) { hl.bitti = true; hl.msg = "🏆 Bütün halkalar birleşti!"; } else hl.msg = "";
    hlCiz();
  });

  // ---------------------------------------------------------------- Kum Blok
  var km = null, kmAnim = 0;
  var KR = [[226, 76, 60], [52, 140, 230], [70, 190, 110], [245, 190, 60]];
  function kmParca() { return { p: KM.PARCA[Math.floor(Math.random() * KM.PARCA.length)], r: 1 + Math.floor(Math.random() * 4) }; }
  function kmYeni() { km = { g: KM.yeni(), tep: [kmParca(), kmParca(), kmParca()], sec: 0, puan: 0, rekor: Number(oku("arenaKumRekor") || 0), bitti: false, akiyor: false, msg: "Parçayı seç, sonra tahtada bırakmak istediğin yere dokun." }; }
  function kmMini(x) { var R = 0, C = 0; x.p.forEach(function (q) { R = Math.max(R, q[0] + 1); C = Math.max(C, q[1] + 1); }); var h = '<span class="mini" style="grid-template-columns:repeat(' + C + ',14px)">'; for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) h += '<i style="width:14px;height:14px;' + (x.p.some(function (q) { return q[0] === r && q[1] === c; }) ? "background:rgb(" + KR[x.r - 1].join(",") + ")" : "background:none") + '"></i>'; return h + "</span>"; }
  function kmCiz() {
    A.ciz('<div class="ao-bar"><span>Puan: ' + km.puan + "</span><span>🏆 " + km.rekor + '</span></div><canvas class="kum" width="' + KM.K + '" height="' + KM.Y + '" data-a="kum"></canvas><div class="tep">' +
      km.tep.map(function (x, j) { return x ? '<button class="' + (km.sec === j ? "on" : "") + '" data-a="p" data-i="' + j + '">' + kmMini(x) + "</button>" : '<span style="width:40px"></span>'; }).join("") +
      '</div><div class="ao-msg">' + km.msg + '</div><button class="bt alt" data-a="yeni">Yeni oyun</button>');
    kmBoya();
  }
  function kmBoya() {
    var root = A.kok(), cv = root && root.querySelector("canvas.kum"); if (!cv) return;
    var cx = cv.getContext("2d"), im = cx.createImageData(KM.K, KM.Y);
    for (var i = 0; i < km.g.length; i++) {
      var v = km.g[i], o = i * 4;
      if (!v) { im.data[o] = 42; im.data[o + 1] = 22; im.data[o + 2] = 6; im.data[o + 3] = 255; continue; }
      var k = KR[v - 1], n = ((i * 2654435761) >>> 24) % 30 - 15;
      im.data[o] = Math.max(0, Math.min(255, k[0] + n)); im.data[o + 1] = Math.max(0, Math.min(255, k[1] + n)); im.data[o + 2] = Math.max(0, Math.min(255, k[2] + n)); im.data[o + 3] = 255;
    }
    cx.putImageData(im, 0, 0);
  }
  function kmAk() {
    if (kmAnim) return;
    var adim = 0;
    (function dongu() {
      if (A.aktif() !== "kumblok" || !km) { kmAnim = 0; return; }
      var oyna = false; for (var t = 0; t < 2; t++) oyna = KM.adim(km.g) || oyna;
      adim++;
      if (!oyna || adim > 400) {
        var s = KM.sil(km.g);
        if (s) { km.puan += s; km.msg = "Harika! " + s + " kum silindi."; if (km.puan > km.rekor) { km.rekor = km.puan; yaz("arenaKumRekor", String(km.puan)); } kmAnim = requestAnimationFrame(dongu); kmCiz(); return; }
        kmAnim = 0;
        if (KM.tasti(km.g)) { km.bitti = true; km.msg = "Kum taştı! Puan: " + km.puan; }
        kmCiz(); return;
      }
      kmBoya(); kmAnim = requestAnimationFrame(dongu);
    })();
  }
  A.ekle("kumblok", { ad: "Kum Blok", alt: "Aynı renk kumu soldan sağa ulaştır." }, function () { kmYeni(); kmCiz(); }, function (a, i, el, ev) {
    if (a === "yeni") { kmYeni(); kmCiz(); return; }
    if (km.bitti) return;
    if (a === "p") { km.sec = i; kmCiz(); return; }
    if (a !== "kum" || kmAnim) return;
    var x = km.tep[km.sec]; if (!x) return;
    var rect = el.getBoundingClientRect(), sut = Math.floor(((ev && ev.clientX != null ? ev.clientX : rect.left + rect.width / 2) - rect.left) / rect.width * KM.K);
    KM.birak(km.g, x.p, x.r, sut); km.puan += x.p.length; km.tep[km.sec] = null; km.msg = "";
    if (!km.tep.some(Boolean)) km.tep = [kmParca(), kmParca(), kmParca()];
    km.sec = km.tep.findIndex(Boolean); kmCiz(); kmAk();
  });
})(typeof window !== "undefined" ? window : globalThis);
