/* ARENA çok oyunculu odalar için DOM'suz sıra tabanlı kural motoru (XOX, Dörtlü, Dama).
   Durum düz nesnedir ve Firebase'e olduğu gibi yazılır: { b: tahta dizgesi, sira: 0|1, kz: -1 sürüyor | 0 | 1 | 2 berabere, n: hamle sayısı, f: zorunlu taş (dama), son: son hamle }.
   Koltuk 0 her oyunda ilk başlar (XOX'ta X, Dörtlü'de kırmızı, Dama'da kırmızı/aşağıdan yukarı).
   hamle(...) geçersiz hamlede null döndürür; Firebase işleminde (transaction) bu yüzden iki cihaz aynı anda yazsa da tahta bozulmaz.
   Testler: tests/oda-kural.test.js */
(function (global) {
  "use strict";

  function kopya(st) { return { b: st.b, sira: st.sira, kz: st.kz, n: st.n | 0, f: st.f == null ? -1 : st.f, son: st.son == null ? null : st.son }; }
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
  function damaYasal(b, kim, zorunlu) {
    var a = typeof b === "string" ? b.split("") : b;
    if (zorunlu >= 0) return damaTasHamleleri(a, zorunlu, kim, true);
    var al = [], i;
    for (i = 0; i < 64; i++) if (taraf(a[i]) === kim) al = al.concat(damaTasHamleleri(a, i, kim, true));
    if (al.length) return al;
    var hm = [];
    for (i = 0; i < 64; i++) if (taraf(a[i]) === kim) hm = hm.concat(damaTasHamleleri(a, i, kim, false));
    return hm;
  }
  var dama = {
    ad: "Dama", berabereSiniri: 200,
    yeni: function () {
      var a = [];
      for (var i = 0; i < 64; i++) { var r = Math.floor(i / 8), c = i % 8; a.push((r + c) % 2 === 1 ? (r < 3 ? "b" : (r > 4 ? "r" : ".")) : "."); }
      return { b: a.join(""), sira: 0, kz: -1, n: 0, f: -1, son: null };
    },
    taraf: taraf,
    yasal: function (st, koltuk) {
      if (!gecerliDurum(st, 64) || st.kz !== -1 || st.sira !== koltuk) return [];
      return damaYasal(st.b, koltuk, st.f == null ? -1 : st.f);
    },
    say: function (b, kim) { var n = 0; for (var i = 0; i < 64; i++) if (taraf(b[i]) === kim) n++; return n; },
    hamle: function (st, koltuk, m) {
      if (!m) return null;
      var from = Number(m.from), to = Number(m.to);
      var uygun = dama.yasal(st, koltuk).filter(function (x) { return x.from === from && x.to === to; })[0];
      if (!uygun) return null;
      var y = kopya(st), a = y.b.split(""), p = a[from];
      a[from] = "."; a[to] = uygun.promote ? (p === "r" ? "R" : (p === "b" ? "B" : p)) : p;
      if (uygun.cap >= 0) a[uygun.cap] = ".";
      y.b = a.join(""); y.n++; y.son = { from: from, to: to };
      var zincir = uygun.cap >= 0 ? damaTasHamleleri(a, to, koltuk, true) : [];
      if (zincir.length) { y.f = to; return y; }            // art arda alma: sıra aynı oyuncuda
      y.f = -1;
      var rakip = 1 - koltuk;
      if (!dama.say(y.b, rakip) || !damaYasal(y.b, rakip, -1).length) y.kz = koltuk;
      else if (y.n >= dama.berabereSiniri) y.kz = 2;
      else y.sira = rakip;
      return y;
    }
  };

  var K = {
    ticTacToe: xox, connectFour: dort, checkers: dama,
    varMi: function (oyun) { return oyun === "ticTacToe" || oyun === "connectFour" || oyun === "checkers"; },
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
