/* ARENA çok oyunculu odalar için DOM'suz sıra tabanlı kural motoru (SOS, XOX, Dörtlü, Dama, Satranç).
   Durum düz nesnedir ve Firebase'e olduğu gibi yazılır: { b: tahta dizgesi, sira: 0|1, kz: -1 sürüyor | 0 | 1 | 2 berabere, n: hamle sayısı, f: zorunlu taş (dama), son: son hamle }.
   Koltuk 0 her oyunda ilk başlar (XOX'ta X, Dörtlü'de kırmızı, Dama'da kırmızı/aşağıdan yukarı).
   hamle(...) geçersiz hamlede null döndürür; Firebase işleminde (transaction) bu yüzden iki cihaz aynı anda yazsa da tahta bozulmaz.
   Testler: tests/oda-kural.test.js */
(function (global) {
  "use strict";

  function kopya(st) { var y = { b: st.b, sira: st.sira, kz: st.kz, n: st.n | 0, f: st.f == null ? -1 : st.f, son: st.son == null ? null : st.son }; if (st.s0 != null) { y.s0 = st.s0 | 0; y.s1 = st.s1 | 0; } if (st.yon) y.yon = st.yon; return y; }
  function gecerliDurum(st, uzunluk) { return !!st && typeof st.b === "string" && st.b.length === uzunluk && (st.sira === 0 || st.sira === 1); }

  // ---------------------------------------------------------------- XOX
  var XOX_HAT = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  var xox = {
    ad: "XOX", isaret: ["X", "O"],
    yeni: function () { return { b: ".........", sira: 0, kz: -1, n: 0, f: -1, son: -1 }; },
    kazanan: function (b) {
      for (var i = 0; i < XOX_HAT.length; i++) {
        var h = XOX_HAT[i], c = b[h[0]];
        if (c !== "." && c === b[h[1]] && c === b[h[2]]) return { kim: c === "X" ? 0 : 1, hat: h };
      }
      return null;
    },
    hamle: function (st, koltuk, i) {
      if (!gecerliDurum(st, 9) || st.kz !== -1 || st.sira !== koltuk) return null;
      i = Number(i);
      if (!(i >= 0 && i < 9) || Math.floor(i) !== i || st.b[i] !== ".") return null;
      var y = kopya(st), a = y.b.split("");
      a[i] = koltuk === 0 ? "X" : "O"; y.b = a.join(""); y.n++; y.son = i;
      var k = xox.kazanan(y.b);
      if (k) y.kz = k.kim; else if (y.b.indexOf(".") < 0) y.kz = 2; else y.sira = 1 - koltuk;
      return y;
    }
  };

  // ---------------------------------------------------------------- SOS (sahip 2026-11-28: XOX yerine SOS)
  // 6×6 tahta, b[r*6+c] '.', 'S' ya da 'O'. Sıradaki oyuncu boş kareye S ya da O koyar; yatay, dikey ya da çapraz
  // S-O-S oluşturursa her SOS için 1 puan alır ve tekrar oynar. Tahta dolunca çok puanlı kazanır.
  // Hamle tek sayı: kare*2 + (O ? 1 : 0). Durumda puanlar s0/s1.
  var SOS_N = 6, SOS_Y = [[0, 1], [1, 0], [1, 1], [1, -1]];
  function sosAt(b, r, c) { return r >= 0 && r < SOS_N && c >= 0 && c < SOS_N ? b[r * SOS_N + c] : ""; }
  var sos = {
    ad: "SOS", isaret: ["S", "O"], n: SOS_N,
    yeni: function () { return { b: new Array(SOS_N * SOS_N + 1).join("."), sira: 0, kz: -1, n: 0, f: -1, son: -1, s0: 0, s1: 0 }; },
    // b tahtasında i karesine harf konunca oluşan SOS hatları (her biri 3 karelik dizi)
    olusan: function (b, i, harf) {
      var r = Math.floor(i / SOS_N), c = i % SOS_N, hat = [];
      for (var d = 0; d < SOS_Y.length; d++) {
        var dr = SOS_Y[d][0], dc = SOS_Y[d][1];
        if (harf === "O") {
          if (sosAt(b, r - dr, c - dc) === "S" && sosAt(b, r + dr, c + dc) === "S") hat.push([(r - dr) * SOS_N + c - dc, i, (r + dr) * SOS_N + c + dc]);
        } else {
          for (var y = -1; y <= 1; y += 2) {
            if (sosAt(b, r + y * dr, c + y * dc) === "O" && sosAt(b, r + 2 * y * dr, c + 2 * y * dc) === "S") hat.push([i, (r + y * dr) * SOS_N + c + y * dc, (r + 2 * y * dr) * SOS_N + c + 2 * y * dc]);
          }
        }
      }
      return hat;
    },
    // tahtadaki bütün SOS hatları (vurgulamak için)
    hatlar: function (b) {
      var out = [];
      for (var i = 0; i < b.length; i++) if (b[i] === "O") {
        var r = Math.floor(i / SOS_N), c = i % SOS_N;
        for (var d = 0; d < SOS_Y.length; d++) {
          var dr = SOS_Y[d][0], dc = SOS_Y[d][1];
          if (sosAt(b, r - dr, c - dc) === "S" && sosAt(b, r + dr, c + dc) === "S") out.push([(r - dr) * SOS_N + c - dc, i, (r + dr) * SOS_N + c + dc]);
        }
      }
      return out;
    },
    kazanan: function (b) { return null; }, // eski arayüz uyumu: SOS'ta kazanan puanla belirlenir (st.kz)
    hamle: function (st, koltuk, m) {
      if (!gecerliDurum(st, SOS_N * SOS_N) || st.kz !== -1 || st.sira !== koltuk) return null;
      m = Number(m);
      if (!(m >= 0 && m < SOS_N * SOS_N * 2) || Math.floor(m) !== m) return null;
      var i = m >> 1, harf = m & 1 ? "O" : "S";
      if (st.b[i] !== ".") return null;
      var y = kopya(st), a = y.b.split("");
      if (y.s0 == null) { y.s0 = 0; y.s1 = 0; }
      var kazanc = sos.olusan(st.b, i, harf).length;
      a[i] = harf; y.b = a.join(""); y.n++; y.son = i;
      if (koltuk === 0) y.s0 += kazanc; else y.s1 += kazanc;
      if (y.b.indexOf(".") < 0) y.kz = y.s0 > y.s1 ? 0 : y.s1 > y.s0 ? 1 : 2;
      else if (!kazanc) y.sira = 1 - koltuk; // SOS yapan tekrar oynar
      return y;
    },
    // Bot: önce en çok SOS yapan hamle; yoksa rakibe SOS fırsatı bırakmayan rastgele hamle; o da yoksa rastgele.
    botHamle: function (b, rnd) {
      rnd = rnd || Math.random;
      var bos = [], en = 0, enIyi = [];
      for (var i = 0; i < b.length; i++) if (b[i] === ".") bos.push(i);
      bos.forEach(function (i) { ["S", "O"].forEach(function (h) { var k = sos.olusan(b, i, h).length; if (k > en) { en = k; enIyi = []; } if (k === en && k > 0) enIyi.push(i * 2 + (h === "O" ? 1 : 0)); }); });
      if (enIyi.length) return enIyi[Math.floor(rnd() * enIyi.length)];
      var guvenli = [];
      bos.forEach(function (i) { ["S", "O"].forEach(function (h) {
        var a = b.split(""); a[i] = h; var nb = a.join(""), firsat = false;
        for (var j = 0; j < nb.length && !firsat; j++) if (nb[j] === "." && (sos.olusan(nb, j, "S").length || sos.olusan(nb, j, "O").length)) firsat = true;
        if (!firsat) guvenli.push(i * 2 + (h === "O" ? 1 : 0));
      }); });
      var l = guvenli.length ? guvenli : bos.map(function (i) { return i * 2 + (rnd() < .5 ? 1 : 0); });
      return l[Math.floor(rnd() * l.length)];
    }
  };

  // ---------------------------------------------------------------- Dörtlü (7 sütun × 6 satır, b[r*7+c], r=0 en üst)
  var dort = {
    ad: "Dörtlü", sutun: 7, satir: 6,
    yeni: function () { return { b: new Array(43).join("."), sira: 0, kz: -1, n: 0, f: -1, son: -1 }; },
    dortluBul: function (b) {
      var Y = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (var r = 0; r < 6; r++) for (var c = 0; c < 7; c++) {
        var t = b[r * 7 + c]; if (t === ".") continue;
        for (var d = 0; d < Y.length; d++) {
          var hat = [r * 7 + c], rr = r, cc = c;
          for (var k = 1; k < 4; k++) {
            rr += Y[d][0]; cc += Y[d][1];
            if (rr < 0 || rr >= 6 || cc < 0 || cc >= 7 || b[rr * 7 + cc] !== t) break;
            hat.push(rr * 7 + cc);
          }
          if (hat.length === 4) return { kim: t === "K" ? 0 : 1, hat: hat };
        }
      }
      return null;
    },
    hamle: function (st, koltuk, sutun) {
      if (!gecerliDurum(st, 42) || st.kz !== -1 || st.sira !== koltuk) return null;
      sutun = Number(sutun);
      if (!(sutun >= 0 && sutun < 7) || Math.floor(sutun) !== sutun) return null;
      var a = st.b.split(""), yer = -1;
      for (var r = 5; r >= 0; r--) if (a[r * 7 + sutun] === ".") { yer = r * 7 + sutun; break; }
      if (yer < 0) return null;
      var y = kopya(st);
      a[yer] = koltuk === 0 ? "K" : "S"; y.b = a.join(""); y.n++; y.son = yer;
      var k = dort.dortluBul(y.b);
      if (k) y.kz = k.kim; else if (y.b.indexOf(".") < 0) y.kz = 2; else y.sira = 1 - koltuk;
      return y;
    }
  };

  // ---------------------------------------------------------------- Dama (ARENA "Dama Düellosu" kurallarıyla aynı:
  // çapraz ilerleme, alma zorunlu, art arda alma, son sıraya varan taş dama olur ve iki yöne gider).
  // Taşlar: r/R koltuk 0 (alttan yukarı), b/B koltuk 1 (üstten aşağı). "." boş.
  function taraf(p) { return p === "r" || p === "R" ? 0 : (p === "b" || p === "B" ? 1 : -1); }
  function damaTasHamleleri(a, from, kim, sadeceAlma) {
    var p = a[from], kral = p === "R" || p === "B", row = Math.floor(from / 8), col = from % 8, out = [];
    var ileri = kim === 0 ? -1 : 1, yonler = kral ? [-1, 1] : [ileri];
    for (var dr = -1; dr <= 1; dr += 2) for (var dc = -1; dc <= 1; dc += 2) {
      var orta = (row + dr) * 8 + (col + dc), lr = row + dr * 2, lc = col + dc * 2;
      if (lr < 0 || lr > 7 || lc < 0 || lc > 7) continue;
      var to = lr * 8 + lc;
      if (a[orta] !== "." && taraf(a[orta]) === 1 - kim && a[to] === ".") out.push({ from: from, to: to, cap: orta, promote: kim === 0 ? lr === 0 : lr === 7 });
    }
    if (sadeceAlma) return out;
    for (var d = 0; d < yonler.length; d++) for (var c2 = -1; c2 <= 1; c2 += 2) {
      var nr = row + yonler[d], nc = col + c2;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && a[nr * 8 + nc] === ".") out.push({ from: from, to: nr * 8 + nc, cap: -1, promote: kim === 0 ? nr === 0 : nr === 7 });
    }
    return out;
  }
  // ---------------------------------------------------------------- Türk daması (sahip 2026-11-28: "çapraz değil düz gitsin")
  // Taşlar ileri ve yana birer kare gider, geri gitmez; dama (R/B) dört yöne istediği kadar gider. Alma zorunlu ve en çok
  // taş alan dizi seçilmek zorunda; alınan taş hemen kalkar; dama alırken 180° dönemez. Hamle tek adım: art arda almada
  // sıra aynı oyuncuda kalır (st.f = taş, st.yon = son yön).
  function tdYonler(p) { return p === "r" ? [[-1, 0], [0, -1], [0, 1]] : p === "b" ? [[1, 0], [0, -1], [0, 1]] : [[-1, 0], [1, 0], [0, -1], [0, 1]]; }
  function tdAl(a, i, p, yol, al, onceki, out) {
    var r = Math.floor(i / 8), c = i % 8, kral = p === "R" || p === "B", buldu = false, kim = taraf(p);
    tdYonler(p).forEach(function (d) {
      if (onceki && d[0] === -onceki[0] && d[1] === -onceki[1]) return;
      var rr = r + d[0], cc = c + d[1];
      if (kral) while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && a[rr * 8 + cc] === ".") { rr += d[0]; cc += d[1]; }
      if (rr < 0 || rr > 7 || cc < 0 || cc > 7) return;
      var k = rr * 8 + cc; if (a[k] === "." || taraf(a[k]) === kim) return;
      var r2 = rr + d[0], c2 = cc + d[1];
      while (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && a[r2 * 8 + c2] === ".") {
        var h = r2 * 8 + c2, nb = a.slice(); nb[i] = "."; nb[k] = "."; nb[h] = p; buldu = true;
        tdAl(nb, h, p, yol.concat([h]), al.concat([k]), d, out);
        if (!kral) break; r2 += d[0]; c2 += d[1];
      }
    });
    if (!buldu && al.length) out.push({ yol: yol, al: al, yon0: null });
  }
  function damaYasal(b, kim, zorunlu, yon) {
    var a = typeof b === "string" ? b.split("") : b, diz = [], i;
    if (zorunlu >= 0) tdAl(a, zorunlu, a[zorunlu], [zorunlu], [], yon || null, diz);
    else for (i = 0; i < 64; i++) if (taraf(a[i]) === kim) tdAl(a, i, a[i], [i], [], null, diz);
    if (diz.length) {
      var en = 0; diz.forEach(function (x) { if (x.al.length > en) en = x.al.length; });
      var gor = {}, out = [];
      diz.forEach(function (x) { if (x.al.length !== en) return; var key = x.yol[0] + ":" + x.yol[1]; if (gor[key]) return; gor[key] = 1; out.push({ from: x.yol[0], to: x.yol[1], cap: x.al[0], kalan: en }); });
      return out;
    }
    if (zorunlu >= 0) return [];
    var hm = [];
    for (i = 0; i < 64; i++) if (taraf(a[i]) === kim) {
      var p = a[i], kral = p === "R" || p === "B", r = Math.floor(i / 8), c = i % 8;
      tdYonler(p).forEach(function (d) { var rr = r + d[0], cc = c + d[1]; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && a[rr * 8 + cc] === ".") { hm.push({ from: i, to: rr * 8 + cc, cap: -1, kalan: 0 }); if (!kral) break; rr += d[0]; cc += d[1]; } });
    }
    return hm;
  }
  var dama = {
    ad: "Dama", berabereSiniri: 200,
    yeni: function () {
      var a = [];
      for (var i = 0; i < 64; i++) { var r = Math.floor(i / 8); a.push(r === 1 || r === 2 ? "b" : (r === 5 || r === 6 ? "r" : ".")); }
      return { b: a.join(""), sira: 0, kz: -1, n: 0, f: -1, son: null };
    },
    taraf: taraf,
    yasal: function (st, koltuk) {
      if (!gecerliDurum(st, 64) || st.kz !== -1 || st.sira !== koltuk) return [];
      return damaYasal(st.b, koltuk, st.f == null ? -1 : st.f, st.yon);
    },
    say: function (b, kim) { var n = 0; for (var i = 0; i < 64; i++) if (taraf(b[i]) === kim) n++; return n; },
    hamle: function (st, koltuk, m) {
      if (!m) return null;
      var from = Number(m.from), to = Number(m.to);
      var uygun = dama.yasal(st, koltuk).filter(function (x) { return x.from === from && x.to === to; })[0];
      if (!uygun) return null;
      var y = kopya(st), a = y.b.split(""), p = a[from];
      a[from] = "."; a[to] = p;
      if (uygun.cap >= 0) a[uygun.cap] = ".";
      y.n++; y.son = { from: from, to: to };
      if (uygun.cap >= 0 && uygun.kalan > 1) {             // art arda alma: sıra aynı oyuncuda
        var dr = Math.sign(Math.floor(to / 8) - Math.floor(from / 8)), dc = Math.sign(to % 8 - from % 8);
        y.b = a.join(""); y.f = to; y.yon = [dr, dc]; return y;
      }
      var son = Math.floor(to / 8);
      if (p === "r" && son === 0) a[to] = "R"; if (p === "b" && son === 7) a[to] = "B";
      y.b = a.join(""); y.f = -1; delete y.yon;
      var rakip = 1 - koltuk;
      if (!dama.say(y.b, rakip) || !damaYasal(y.b, rakip, -1).length) y.kz = koltuk;
      else if (y.n >= dama.berabereSiniri) y.kz = 2;
      else y.sira = rakip;
      return y;
    }
  };

  // ---------------------------------------------------------------- Satranç (sahip 2026-12-03: "bütün oyunlar Tavla gibi online")
  // Kurallar ve hamle üretimi arena-oyunlar2.js (SZ) ile aynı. b: 64 karakter (büyük harf beyaz), koltuk 0 = beyaz (ilk),
  // koltuk 1 = siyah. rok "-" = hakkı yok, ep: geçerken alma karesi (-1 yok), y50: 50 hamle sayacı (yarım hamle).
  // Mat → hamleyi yapan kazanır; pat, 50 hamle kuralı, yetersiz taş ya da 400 yarım hamle → berabere.
  var SZ0 = null;
  function sz() {
    if (SZ0) return SZ0;
    if (typeof module !== "undefined" && module.exports) { try { SZ0 = require("./arena-oyunlar2.js").SZ; } catch (e) {} }
    else if (global.ArenaOyunlar2) SZ0 = global.ArenaOyunlar2.SZ;
    return SZ0;
  }
  function szDurum(st) { return { b: st.b.split(""), s: st.sira === 0 ? "w" : "b", rok: !st.rok || st.rok === "-" ? "" : st.rok, ep: st.ep == null ? -1 : Number(st.ep) }; }
  function yetersiz(b) {
    var x = b.replace(/[.Kk]/g, "");
    return x === "" || x === "N" || x === "n" || x === "B" || x === "b";
  }
  var satranc = {
    ad: "Satranç", isaret: ["Beyaz", "Siyah"], sinir: 400,
    yeni: function () { return { b: "rnbqkbnrpppppppp" + new Array(33).join(".") + "PPPPPPPPRNBQKBNR", sira: 0, kz: -1, n: 0, f: -1, son: null, rok: "KQkq", ep: -1, y50: 0 }; },
    taraf: function (p) { return p === "." || !p ? -1 : (p >= "A" && p <= "Z" ? 0 : 1); },
    yasal: function (st, koltuk) {
      var Z = sz();
      if (!Z || !gecerliDurum(st, 64) || st.kz !== -1 || st.sira !== koltuk) return [];
      return Z.hamleler(szDurum(st)).map(function (m) { return { from: m.f, to: m.t, terfi: m.terfi || "" }; });
    },
    sahta: function (st) { var Z = sz(); if (!Z || !gecerliDurum(st, 64)) return -1; var d = szDurum(st); return Z.sah(d, d.s) ? d.b.indexOf(d.s === "w" ? "K" : "k") : -1; },
    hamle: function (st, koltuk, m) {
      var Z = sz();
      if (!Z || !m || !gecerliDurum(st, 64) || st.kz !== -1 || st.sira !== koltuk) return null;
      var from = Number(m.from), to = Number(m.to), d = szDurum(st);
      var mv = Z.hamleler(d).filter(function (x) { return x.f === from && x.t === to; })[0];
      if (!mv) return null;
      var tas = d.b[from], yeme = d.b[to] !== "." || (tas.toLowerCase() === "p" && to === d.ep);
      var ns = Z.oyna(d, mv);
      var y = { b: ns.b.join(""), sira: 1 - koltuk, kz: -1, n: (st.n | 0) + 1, f: -1, son: { from: from, to: to }, rok: ns.rok || "-", ep: ns.ep, y50: yeme || tas.toLowerCase() === "p" ? 0 : (st.y50 | 0) + 1 };
      var dr = Z.durum(ns);
      if (dr === "mat") y.kz = koltuk;
      else if (dr === "pat" || y.y50 >= 100 || yetersiz(y.b) || y.n >= satranc.sinir) y.kz = 2;
      return y;
    }
  };

  var K = {
    ticTacToe: sos, xox: xox, connectFour: dort, checkers: dama, satranc: satranc, // ticTacToe kimliği artık SOS (eski kayıtlar/odalar bozulmasın diye kimlik aynı)
    varMi: function (oyun) { return oyun === "ticTacToe" || oyun === "xox" || oyun === "connectFour" || oyun === "checkers" || oyun === "satranc"; },
    // Paylaşılan tohumdan aynı rastgele diziyi üretir (yarış odalarında aynı bulmaca / aynı dağıtım için).
    rastgele: function (tohum) {
      var a = (Number(tohum) >>> 0) || 1;
      return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        var t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    // İki sonuç aynı mı (sıralamada ayırt edilemiyor mu)?
    esit: function (x, y) {
      if (!x || !y || !!x.k !== !!y.k || (Number(x.p) || 0) !== (Number(y.p) || 0)) return false;
      return !x.k || (x.s || 0) === (y.s || 0);
    },
    // Yarış sıralaması: oyunu kazanarak/tamamlayarak bitirenler önce, sonra puan (yüksek), sonra süre (kısa).
    sirala: function (liste) {
      return liste.slice().sort(function (x, y) {
        var kx = x.k ? 1 : 0, ky = y.k ? 1 : 0;
        if (kx !== ky) return ky - kx;
        var px = Number(x.p) || 0, py = Number(y.p) || 0;
        if (px !== py) return py - px;
        if (kx) {                                   // süre yalnızca görevi tamamlayanlar arasında ayırt eder
          var sx = x.s > 0 ? x.s : Infinity, sy = y.s > 0 ? y.s : Infinity;
          if (sx !== sy) return sx - sy;
        }
        return String(x.ad || "").localeCompare(String(y.ad || ""), "tr");
      });
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = K;
  global.ArenaOdaKural = K;
})(typeof window !== "undefined" ? window : globalThis);
