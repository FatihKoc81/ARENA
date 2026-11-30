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
  var RF = {
    uret: function (seviye, rnd) {
      rnd = rnd || Math.random;
      var tur = Math.min(URUN.length, 4 + seviye), raf = Math.min(12, 4 + Math.ceil(seviye / 1.5)), kume = [];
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
      "#ao2 .raflar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:min(96vw,430px)}",
      "#ao2 .raf{position:relative;min-width:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:6px 5px 10px;border-radius:10px;background:linear-gradient(180deg,#8a5a2e,#5b3312);box-shadow:inset 0 -6px 0 #3a1f0a,0 4px 10px #0007}",
      "#ao2 .raf .arka{position:absolute;inset:6px 5px 10px;display:grid;grid-template-columns:repeat(3,1fr);opacity:.28;filter:grayscale(.6);pointer-events:none;font-size:clamp(22px,7vw,32px);place-items:center}",
      "#ao2 .raf button{position:relative;border:0;background:none;padding:0;min-width:0;aspect-ratio:.8;font-size:clamp(20px,6.4vw,30px);border-radius:8px}",
      "#ao2 .raf button.sec{background:#ffd34d55;box-shadow:0 0 0 2px #ffd34d}",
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
  var rf = null;
  function rfYeni(sev) { sev = sev || Number(oku("arenaRafSeviye") || 1); rf = { sev: sev, raflar: RF.uret(sev), sec: null, hamle: 0, msg: "Ürüne, sonra boş yeri olan rafa dokun. Aynı 3 ürün yan yana gelince silinir.", bitti: false }; }
  function rfCiz() {
    var h = '<div class="ao-bar"><span>Seviye ' + rf.sev + "</span><span>Hamle: " + rf.hamle + '</span></div><div class="raflar">';
    rf.raflar.forEach(function (x, r) {
      var arka = x.arka[0] || [];
      h += '<div class="raf"><div class="arka">' + [0, 1, 2].map(function (p) { return "<span>" + (arka[p] != null ? URUN[arka[p]] : "") + "</span>"; }).join("") + "</div>";
      x.on.forEach(function (u, p) { var s = rf.sec && rf.sec[0] === r && rf.sec[1] === p; h += '<button data-a="u" data-i="' + r + '" data-p="' + p + '" class="' + (s ? "sec" : "") + '">' + (u != null ? URUN[u] : "") + "</button>"; });
      h += "</div>";
    });
    A.ciz(h + '</div><div class="ao-msg">' + rf.msg + '</div><div class="ao-sec"><button data-a="yeni">↻ Baştan</button>' + (rf.bitti ? '<button class="on" data-a="sonraki">Sonraki seviye</button>' : "") + "</div>");
  }
  A.ekle("matchTriple", { ad: "Raf Eşleştir", alt: "Aynı 3 ürünü aynı rafa diz." }, function () { rfYeni(); rfCiz(); }, function (a, i, el) {
    if (a === "yeni") { rfYeni(rf.sev); rfCiz(); return; }
    if (a === "sonraki") { yaz("arenaRafSeviye", String(rf.sev + 1)); rfYeni(rf.sev + 1); rfCiz(); return; }
    if (a !== "u" || rf.bitti) return;
    var p = Number(el.dataset.p), x = rf.raflar[i];
    if (rf.sec && rf.sec[0] !== i) {
      if (RF.tasi(rf.raflar, rf.sec[0], rf.sec[1], i)) { rf.hamle++; rf.msg = ""; if (RF.bitti(rf.raflar)) { rf.bitti = true; rf.msg = "🏆 Raflar temiz! " + rf.hamle + " hamle."; } }
      else rf.msg = "Bu rafta yer yok.";
      rf.sec = null; rfCiz(); return;
    }
    rf.sec = x.on[p] != null && !(rf.sec && rf.sec[0] === i && rf.sec[1] === p) ? [i, p] : null; rfCiz();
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
