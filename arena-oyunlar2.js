/* ARENA yeni oyunlar (sahip 2026-11-28, Play Store örneklerinin oynanışı; görünüm ARENA'nın kendi tarzı):
   checkers = Türk daması (düz/yan gider), satranc, solitaire (Klondike), blokbulmaca (8×8 ahşap blok),
   okbulmaca (oklu labirent), xox (3×3 / 5×5 / 7×7, bot ya da iki kişi).
   ArenaMiniOyunlar'ı sarar (arcade-eklentisi.js ile aynı yöntem); kurallar saf fonksiyonlar, testler tests/oyunlar2.test.js. */
(function (G) {
  "use strict";
  var W = typeof window !== "undefined" ? window : G;

  // ================================================================== TÜRK DAMASI
  // tahta: 64 hücre, '.', 'w' beyaz taş, 'b' siyah taş, 'W'/'B' dama. Beyaz aşağıdan yukarı (satır azalır).
  var TD = {
    yeni: function () { var b = []; for (var i = 0; i < 64; i++) { var r = i >> 3; b.push(r === 1 || r === 2 ? "b" : r === 5 || r === 6 ? "w" : "."); } return b; },
    renk: function (p) { return p === "w" || p === "W" ? "w" : p === "b" || p === "B" ? "b" : ""; },
    // bir taraf için tüm yasal hamleler: [{yol:[başlangıç, ..., bitiş], al:[alınan hücreler]}]; alma zorunlu ve en çok alan seçilir
    hamleler: function (b, taraf) {
      var alma = [], duz = [];
      for (var i = 0; i < 64; i++) if (TD.renk(b[i]) === taraf) {
        TD._al(b, i, b[i], [i], [], null, alma);
        TD._duz(b, i, duz);
      }
      if (alma.length) {
        var en = 0; alma.forEach(function (m) { if (m.al.length > en) en = m.al.length; });
        return alma.filter(function (m) { return m.al.length === en; });
      }
      return duz;
    },
    _yonler: function (p) { return p === "w" ? [[-1, 0], [0, -1], [0, 1]] : p === "b" ? [[1, 0], [0, -1], [0, 1]] : [[-1, 0], [1, 0], [0, -1], [0, 1]]; },
    _duz: function (b, i, out) {
      var p = b[i], r = i >> 3, c = i & 7, dama = p === "W" || p === "B";
      TD._yonler(p).forEach(function (d) {
        var rr = r + d[0], cc = c + d[1];
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === ".") { out.push({ yol: [i, rr * 8 + cc], al: [] }); if (!dama) break; rr += d[0]; cc += d[1]; }
      });
    },
    _al: function (b, i, p, yol, al, onceki, out) {
      var r = i >> 3, c = i & 7, dama = p === "W" || p === "B", buldu = false, taraf = TD.renk(p);
      TD._yonler(p).forEach(function (d) {
        if (onceki && d[0] === -onceki[0] && d[1] === -onceki[1]) return; // dama 180° dönemez
        var rr = r + d[0], cc = c + d[1];
        if (dama) while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === ".") { rr += d[0]; cc += d[1]; }
        if (rr < 0 || rr > 7 || cc < 0 || cc > 7) return;
        var k = rr * 8 + cc, kp = b[k];
        if (!kp || kp === "." || TD.renk(kp) === taraf) return;
        var r2 = rr + d[0], c2 = cc + d[1];
        while (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && b[r2 * 8 + c2] === ".") {
          var h = r2 * 8 + c2, nb = b.slice(); nb[i] = "."; nb[k] = "."; nb[h] = p; // alınan taş hemen kalkar
          buldu = true;
          TD._al(nb, h, p, yol.concat([h]), al.concat([k]), d, out);
          if (!dama) break;
          r2 += d[0]; c2 += d[1];
        }
      });
      if (!buldu && al.length) out.push({ yol: yol, al: al });
    },
    oyna: function (b, m) {
      var nb = b.slice(), p = nb[m.yol[0]];
      nb[m.yol[0]] = "."; m.al.forEach(function (k) { nb[k] = "."; });
      var son = m.yol[m.yol.length - 1];
      if (p === "w" && son < 8) p = "W"; if (p === "b" && son >= 56) p = "B";
      nb[son] = p; return nb;
    },
    deger: function (b) { var v = 0; b.forEach(function (p) { v += p === "b" ? 1 : p === "B" ? 3.5 : p === "w" ? -1 : p === "W" ? -3.5 : 0; }); return v; },
    bot: function (b, taraf, derin) {
      derin = derin || 3;
      function ara(bb, t, d, a, z) {
        var ms = TD.hamleler(bb, t);
        if (!ms.length) return t === "b" ? -99 : 99;
        if (!d) return TD.deger(bb);
        var en = t === "b" ? -1e9 : 1e9;
        for (var j = 0; j < ms.length; j++) {
          var v = ara(TD.oyna(bb, ms[j]), t === "b" ? "w" : "b", d - 1, a, z);
          if (t === "b") { if (v > en) en = v; if (en > a) a = en; } else { if (v < en) en = v; if (en < z) z = en; }
          if (a >= z) break;
        }
        return en;
      }
      var ms = TD.hamleler(b, taraf); if (!ms.length) return null;
      var en = null, ev = taraf === "b" ? -1e9 : 1e9;
      ms.forEach(function (m) { var v = ara(TD.oyna(b, m), taraf === "b" ? "w" : "b", derin - 1, -1e9, 1e9) + Math.random() * 0.01; if (taraf === "b" ? v > ev : v < ev) { ev = v; en = m; } });
      return en;
    }
  };

  // ================================================================== SATRANÇ
  // tahta 64 hücre: 'PNBRQK' beyaz, 'pnbrqk' siyah, '.' boş; satır 0 = siyahın arka sırası.
  var SZ = {
    yeni: function () { return { b: "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR".split(""), s: "w", rok: "KQkq", ep: -1 }; },
    beyaz: function (p) { return p >= "A" && p <= "Z"; },
    taraf: function (p) { return p === "." ? "" : SZ.beyaz(p) ? "w" : "b"; },
    _ham: function (st, t, saldiriIcin) {
      var b = st.b, out = [];
      function ekle(f, to, terfi) { out.push({ f: f, t: to, terfi: terfi || "" }); }
      for (var i = 0; i < 64; i++) {
        var p = b[i]; if (SZ.taraf(p) !== t) continue;
        var r = i >> 3, c = i & 7, u = p.toLowerCase();
        var kay = function (dirs, tek) {
          dirs.forEach(function (d) { var rr = r + d[0], cc = c + d[1]; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { var k = rr * 8 + cc, q = b[k]; if (q === ".") ekle(i, k); else { if (SZ.taraf(q) !== t) ekle(i, k); break; } if (tek) break; rr += d[0]; cc += d[1]; } });
        };
        if (u === "p") {
          var y = t === "w" ? -1 : 1, bas = t === "w" ? 6 : 1, son = t === "w" ? 0 : 7, rr = r + y;
          if (rr >= 0 && rr < 8) {
            if (!saldiriIcin && b[rr * 8 + c] === ".") { ekle(i, rr * 8 + c, rr === son ? "q" : ""); if (r === bas && b[(r + 2 * y) * 8 + c] === ".") ekle(i, (r + 2 * y) * 8 + c); }
            [-1, 1].forEach(function (dc) { var cc = c + dc; if (cc < 0 || cc > 7) return; var k = rr * 8 + cc; if (saldiriIcin || (b[k] !== "." && SZ.taraf(b[k]) !== t) || k === st.ep) ekle(i, k, rr === son ? "q" : ""); });
          }
        } else if (u === "n") kay([[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], true);
        else if (u === "b") kay([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
        else if (u === "r") kay([[1, 0], [-1, 0], [0, 1], [0, -1]]);
        else if (u === "q") kay([[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]);
        else if (u === "k") {
          kay([[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]], true);
          if (!saldiriIcin) {
            var sat = t === "w" ? 7 : 0, ks = t === "w" ? "K" : "k", qs = t === "w" ? "Q" : "q";
            if (i === sat * 8 + 4 && !SZ.tehdit(st, i, t)) {
              if (st.rok.indexOf(ks) >= 0 && b[sat * 8 + 5] === "." && b[sat * 8 + 6] === "." && !SZ.tehdit(st, sat * 8 + 5, t)) ekle(i, sat * 8 + 6);
              if (st.rok.indexOf(qs) >= 0 && b[sat * 8 + 3] === "." && b[sat * 8 + 2] === "." && b[sat * 8 + 1] === "." && !SZ.tehdit(st, sat * 8 + 3, t)) ekle(i, sat * 8 + 2);
            }
          }
        }
      }
      return out;
    },
    tehdit: function (st, kare, t) { var o = t === "w" ? "b" : "w"; return SZ._ham(st, o, true).some(function (m) { return m.t === kare; }); },
    sah: function (st, t) { var k = st.b.indexOf(t === "w" ? "K" : "k"); return k >= 0 && SZ.tehdit(st, k, t); },
    oyna: function (st, m) {
      var b = st.b.slice(), p = b[m.f], u = p.toLowerCase(), t = SZ.taraf(p), rok = st.rok, ep = -1;
      if (u === "p" && m.t === st.ep) b[m.t + (t === "w" ? 8 : -8)] = ".";
      if (u === "p" && Math.abs(m.t - m.f) === 16) ep = (m.t + m.f) / 2;
      if (u === "k" && Math.abs(m.t - m.f) === 2) { var r0 = m.f >> 3; if (m.t > m.f) { b[r0 * 8 + 5] = b[r0 * 8 + 7]; b[r0 * 8 + 7] = "."; } else { b[r0 * 8 + 3] = b[r0 * 8]; b[r0 * 8] = "."; } }
      b[m.t] = m.terfi ? (t === "w" ? m.terfi.toUpperCase() : m.terfi) : p; b[m.f] = ".";
      if (u === "k") rok = rok.replace(t === "w" ? /[KQ]/g : /[kq]/g, "");
      [[56, "Q"], [63, "K"], [0, "q"], [7, "k"]].forEach(function (x) { if (m.f === x[0] || m.t === x[0]) rok = rok.replace(x[1], ""); });
      return { b: b, s: t === "w" ? "b" : "w", rok: rok, ep: ep };
    },
    hamleler: function (st) { return SZ._ham(st, st.s, false).filter(function (m) { return !SZ.sah(SZ.oyna(st, m), st.s); }); },
    durum: function (st) { if (SZ.hamleler(st).length) return SZ.sah(st, st.s) ? "sah" : ""; return SZ.sah(st, st.s) ? "mat" : "pat"; },
    V: { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 },
    deger: function (b) { var v = 0; for (var i = 0; i < 64; i++) { var p = b[i]; if (p === ".") continue; var u = p.toLowerCase(), x = SZ.V[u], c = i & 7, r = i >> 3; if (u === "p" || u === "n") x += (3.5 - Math.abs(3.5 - c)) * 4 + (3.5 - Math.abs(3.5 - r)) * 3; v += SZ.beyaz(p) ? -x : x; } return v; },
    bot: function (st, derin) {
      derin = derin || 2;
      function ara(s, d, a, z) {
        var ms = SZ.hamleler(s);
        if (!ms.length) return SZ.sah(s, s.s) ? (s.s === "b" ? -1e5 : 1e5) : 0;
        if (!d) return SZ.deger(s.b);
        ms.sort(function (x, y) { return (s.b[y.t] !== "." ? 1 : 0) - (s.b[x.t] !== "." ? 1 : 0); });
        var en = s.s === "b" ? -1e9 : 1e9;
        for (var j = 0; j < ms.length; j++) { var v = ara(SZ.oyna(s, ms[j]), d - 1, a, z); if (s.s === "b") { if (v > en) en = v; if (en > a) a = en; } else { if (v < en) en = v; if (en < z) z = en; } if (a >= z) break; }
        return en;
      }
      var ms = SZ.hamleler(st), en = null, ev = st.s === "b" ? -1e9 : 1e9;
      ms.forEach(function (m) { var v = ara(SZ.oyna(st, m), derin - 1, -1e9, 1e9) + Math.random() * 5; if (st.s === "b" ? v > ev : v < ev) { ev = v; en = m; } });
      return en;
    }
  };

  // ================================================================== SOLITAIRE (Klondike, tek kart çekme)
  var RENK = ["♠", "♥", "♦", "♣"], DEG = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  var SL = {
    yeni: function (rnd) {
      rnd = rnd || Math.random; var d = [];
      for (var s = 0; s < 4; s++) for (var v = 1; v <= 13; v++) d.push({ s: s, v: v, a: false });
      for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
      var tab = []; for (var c = 0; c < 7; c++) { tab.push(d.splice(0, c + 1)); tab[c][c].a = true; }
      return { tab: tab, temel: [[], [], [], []], deste: d, acik: [], hamle: 0 };
    },
    kirmizi: function (k) { return k.s === 1 || k.s === 2; },
    temeleUyar: function (st, k) { var t = st.temel[k.s]; return t.length ? t[t.length - 1].v === k.v - 1 : k.v === 1; },
    sutunaUyar: function (sut, k) { if (!sut.length) return k.v === 13; var u = sut[sut.length - 1]; return u.a && u.v === k.v + 1 && SL.kirmizi(u) !== SL.kirmizi(k); },
    cek: function (st) { if (st.deste.length) { var k = st.deste.pop(); k.a = true; st.acik.push(k); } else { st.deste = st.acik.reverse().map(function (k) { return { s: k.s, v: k.v, a: false }; }); st.acik = []; } st.hamle++; },
    // kaynak: {yer:'acik'} | {yer:'tab', c, i} | {yer:'temel', s}; en iyi hedefe otomatik taşır, olmazsa false
    tasi: function (st, kay) {
      var kartlar;
      if (kay.yer === "acik") { if (!st.acik.length) return false; kartlar = [st.acik[st.acik.length - 1]]; }
      else if (kay.yer === "temel") { var tt = st.temel[kay.s]; if (!tt.length) return false; kartlar = [tt[tt.length - 1]]; }
      else { var sut = st.tab[kay.c]; if (!sut[kay.i] || !sut[kay.i].a) return false; kartlar = sut.slice(kay.i); }
      var k0 = kartlar[0], hedef = null;
      if (kartlar.length === 1 && kay.yer !== "temel" && SL.temeleUyar(st, k0)) hedef = { yer: "temel" };
      else for (var c = 0; c < 7 && !hedef; c++) { if (kay.yer === "tab" && c === kay.c) continue; if (SL.sutunaUyar(st.tab[c], k0) && !(k0.v === 13 && kay.yer === "tab" && kay.i === 0)) hedef = { yer: "tab", c: c }; }
      if (!hedef) return false;
      if (kay.yer === "acik") st.acik.pop(); else if (kay.yer === "temel") st.temel[kay.s].pop(); else { st.tab[kay.c].splice(kay.i); var s2 = st.tab[kay.c]; if (s2.length) s2[s2.length - 1].a = true; }
      if (hedef.yer === "temel") st.temel[k0.s].push(k0); else Array.prototype.push.apply(st.tab[hedef.c], kartlar);
      st.hamle++; return true;
    },
    bitti: function (st) { return st.temel.every(function (t) { return t.length === 13; }); }
  };

  // ================================================================== AHŞAP BLOK (8×8)
  var BL_P = [[[0, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [1, 0], [1, 1]],
    [[0, 0], [1, 0], [1, 1]], [[0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]],
    [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 1], [1, 1], [2, 1], [2, 0]], [[0, 0], [0, 1], [0, 2], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 1], [1, 1], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]]];
  var BL = {
    N: 8,
    parca: function (rnd) { return BL_P[Math.floor((rnd || Math.random)() * BL_P.length)]; },
    sigar: function (b, p, r, c) { return p.every(function (x) { var rr = r + x[0], cc = c + x[1]; return rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && !b[rr * 8 + cc]; }); },
    koy: function (b, p, r, c) {
      var nb = b.slice(); p.forEach(function (x) { nb[(r + x[0]) * 8 + c + x[1]] = 1; });
      var sil = {}, sat = 0;
      for (var i = 0; i < 8; i++) {
        var tamS = true, tamC = true;
        for (var j = 0; j < 8; j++) { if (!nb[i * 8 + j]) tamS = false; if (!nb[j * 8 + i]) tamC = false; }
        if (tamS) { sat++; for (j = 0; j < 8; j++) sil[i * 8 + j] = 1; }
        if (tamC) { sat++; for (j = 0; j < 8; j++) sil[j * 8 + i] = 1; }
      }
      Object.keys(sil).forEach(function (k) { nb[k] = 0; });
      return { b: nb, silinen: sat, puan: p.length + sat * 10 * sat };
    },
    yerVar: function (b, p) { for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) if (BL.sigar(b, p, r, c)) return true; return false; }
  };

  // ================================================================== OK BULMACA
  // ok: hücre dizisi (kuyruktan başa), baş yönü son iki hücreden. Oka dokununca baş yönünde kenara kadar yol boşsa çıkar.
  var OK = {
    yon: function (ok, N) { var a = ok[ok.length - 2], b = ok[ok.length - 1]; return [Math.floor(b / N) - Math.floor(a / N), (b % N) - (a % N)]; },
    yolBos: function (oklar, idx, N) {
      var ok = oklar[idx], d = OK.yon(ok, N), bas = ok[ok.length - 1], r = Math.floor(bas / N) + d[0], c = (bas % N) + d[1], dolu = {};
      oklar.forEach(function (o, j) { if (o && j !== idx) o.forEach(function (h) { dolu[h] = 1; }); });
      while (r >= 0 && r < N && c >= 0 && c < N) { if (dolu[r * N + c]) return false; r += d[0]; c += d[1]; }
      return true;
    },
    uret: function (N, adet, rnd) {
      rnd = rnd || Math.random; var dolu = {}, oklar = [], deneme = 0;
      while (oklar.length < adet && deneme++ < adet * 40) {
        var bos = []; for (var i = 0; i < N * N; i++) if (!dolu[i]) bos.push(i);
        if (!bos.length) break;
        var h = bos[Math.floor(rnd() * bos.length)], yol = [h], boy = 2 + Math.floor(rnd() * 5), yerel = {}; yerel[h] = 1;
        var yonD = [[0, 1], [1, 0], [0, -1], [-1, 0]][Math.floor(rnd() * 4)];
        for (var k = 1; k < boy; k++) {
          if (rnd() < 0.35) yonD = [[0, 1], [1, 0], [0, -1], [-1, 0]][Math.floor(rnd() * 4)];
          var son = yol[yol.length - 1], r = Math.floor(son / N) + yonD[0], c = (son % N) + yonD[1], n = r * N + c;
          if (r < 0 || r >= N || c < 0 || c >= N || dolu[n] || yerel[n]) break;
          yol.push(n); yerel[n] = 1;
        }
        if (yol.length < 2) continue;
        yol.forEach(function (x) { dolu[x] = 1; }); oklar.push(yol);
      }
      // çözülebilir yap: çıkabilenleri sırayla çıkar; takılırsa takılı okları seviyeden at
      var kalan = oklar.slice(), sira = 0;
      while (kalan.some(Boolean)) {
        var cikti = false;
        for (var j = 0; j < kalan.length; j++) if (kalan[j] && OK.yolBos(kalan, j, N)) { kalan[j] = null; cikti = true; sira++; }
        if (!cikti) { for (j = 0; j < kalan.length; j++) if (kalan[j]) { oklar[j] = null; kalan[j] = null; break; } }
      }
      return oklar.filter(Boolean);
    }
  };

  // ================================================================== XOX (N×N, K'lı sıra)
  var XO = {
    kazanan: function (b, N, K) {
      var Y = [[0, 1], [1, 0], [1, 1], [1, -1]];
      for (var i = 0; i < N * N; i++) { var p = b[i]; if (!p) continue; var r = Math.floor(i / N), c = i % N;
        for (var d = 0; d < 4; d++) { var hat = [i], rr = r, cc = c; for (var k = 1; k < K; k++) { rr += Y[d][0]; cc += Y[d][1]; if (rr < 0 || rr >= N || cc < 0 || cc >= N || b[rr * N + cc] !== p) break; hat.push(rr * N + cc); } if (hat.length === K) return { p: p, hat: hat }; } }
      return b.every(Boolean) ? { p: "=", hat: [] } : null;
    },
    bot: function (b, N, K, ben) {
      var o = ben === "O" ? "X" : "O", bos = []; for (var i = 0; i < b.length; i++) if (!b[i]) bos.push(i);
      if (N === 3) {
        var mm = function (bb, t) { var w = XO.kazanan(bb, N, K); if (w) return w.p === ben ? 1 : w.p === o ? -1 : 0; var en = t === ben ? -2 : 2; for (var j = 0; j < 9; j++) if (!bb[j]) { bb[j] = t; var v = mm(bb, t === "X" ? "O" : "X"); bb[j] = ""; en = t === ben ? Math.max(en, v) : Math.min(en, v); } return en; };
        var en = -2, sec = bos[0]; bos.forEach(function (j) { var bb = b.slice(); bb[j] = ben; var v = mm(bb, o) + Math.random() * 0.1; if (v > en) { en = v; sec = j; } }); return sec;
      }
      for (var t = 0; t < 2; t++) { var kim = t ? o : ben; for (var j = 0; j < bos.length; j++) { var bb = b.slice(); bb[bos[j]] = kim; if (XO.kazanan(bb, N, K) && XO.kazanan(bb, N, K).p === kim) return bos[j]; } }
      var puan = function (j) { var r = Math.floor(j / N), c = j % N, s = 0; for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { var rr = r + dr, cc = c + dc; if ((dr || dc) && rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc]) s += b[rr * N + cc] === ben ? 2 : 1.5; } return s - Math.abs(r - N / 2 + .5) * .2 - Math.abs(c - N / 2 + .5) * .2 + Math.random() * .3; };
      return bos.sort(function (a, c) { return puan(c) - puan(a); })[0];
    }
  };

  var Kural = { TD: TD, SZ: SZ, SL: SL, BL: BL, OK: OK, XO: XO };
  if (typeof module !== "undefined" && module.exports) { module.exports = Kural; return; }
  W.ArenaOyunlar2 = Kural;

  // ================================================================== ARAYÜZ
  var old = W.ArenaMiniOyunlar;
  var BILGI = {
    checkers: { ad: "Dama", alt: "Türk daması: taşlar düz ve yana gider." },
    satranc: { ad: "Satranç", alt: "Bota karşı klasik satranç." },
    solitaire: { ad: "Solitaire", alt: "Kartları sırala, dört desteyi tamamla." },
    blokbulmaca: { ad: "Ahşap Blok", alt: "Blokları yerleştir, satır ve sütunları temizle." },
    okbulmaca: { ad: "Ok Bulmaca", alt: "Yolu açık oka dokun, tahtayı temizle." },
    xox: { ad: "XOX", alt: "Üçlü, dörtlü ya da beşli sırala." }
  };
  var root = null, id = "", s = null;
  function css() {
    if (document.getElementById("ao2Css")) return;
    var st = document.createElement("style"); st.id = "ao2Css";
    st.textContent = [
      "#ao2{position:fixed;inset:0;z-index:100130;display:flex;flex-direction:column;color:#fff;font-family:system-ui,-apple-system,Roboto,sans-serif;background:radial-gradient(ellipse at 50% -5%,#315a91 0%,#142c52 38%,#07152c 72%,#030a18 100%);-webkit-tap-highlight-color:transparent;user-select:none}",
      "#ao2 *{box-sizing:border-box}#ao2 button{font:inherit;color:inherit;cursor:pointer}",
      "#ao2 .h{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 10px) 12px 12px;background:linear-gradient(180deg,#1a3a68,#0a1c38);border-bottom:1px solid #29466f;flex:none}",
      "#ao2 .geri{width:44px;height:44px;border:1px solid #436ba5;border-radius:13px;background:#13294b;font-size:22px}",
      "#ao2 .h div{text-align:center;min-width:0}#ao2 .h b{display:block;font-size:clamp(17px,5vw,21px);font-weight:950}#ao2 .h small{display:block;margin-top:3px;color:#b9ccef;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      "#ao2 .g{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:safe center;padding:12px 10px calc(env(safe-area-inset-bottom) + 16px);gap:10px}",
      "#ao2 .ao-bar{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}#ao2 .ao-bar span{padding:7px 13px;border-radius:999px;background:#0a1630cc;border:1px solid #2c4a8a;font-weight:800;font-size:14px}",
      "#ao2 .ao-msg{width:100%;font-weight:800;color:#dfe8ff;text-align:center;min-height:22px}",
      "#ao2 .bt{min-width:120px;padding:12px 18px;border:1px solid #9cc2ff;border-radius:16px;background:linear-gradient(145deg,#3a7bff,#1d4fc4);font-weight:900;box-shadow:0 6px 16px #0006}#ao2 .bt.alt{background:linear-gradient(145deg,#7a46d8,#4a238f);border-color:#c9a8ff}",
      "#ao2 .ao-sec{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}#ao2 .ao-sec button{padding:9px 14px;border-radius:14px;border:1px solid #2c4a8a;background:#0e1f47;font-weight:800}#ao2 .ao-sec button.on{background:linear-gradient(145deg,#3a7bff,#1d4fc4);border-color:#9cc2ff}",
      // tahta (dama / satranç)
      "#ao2 .tah{display:grid;grid-template-columns:repeat(8,1fr);width:min(96vw,440px);aspect-ratio:1;border:6px solid #5b3312;border-radius:10px;box-shadow:0 12px 30px #000a;overflow:hidden}",
      "#ao2 .tah button{border:0;padding:0;position:relative;display:grid;place-items:center;aspect-ratio:1}#ao2 .tah .a{background:#f0dcb4}#ao2 .tah .k{background:#b5824e}",
      "#ao2 .tah .sec1{box-shadow:inset 0 0 0 4px #ffd34d}#ao2 .tah .hed::after{content:'';width:30%;height:30%;border-radius:50%;background:#2fbf5acc}#ao2 .tah .son{box-shadow:inset 0 0 0 3px #3a7bffaa}#ao2 .tah .sah{background:#e8393a!important}",
      "#ao2 .tas{width:82%;height:82%;border-radius:50%;box-shadow:inset 0 -5px 0 #0004,inset 0 0 0 5px #ffffff22,0 3px 6px #0007;display:grid;place-items:center;font-size:clamp(14px,5vw,22px)}#ao2 .tas.w{background:radial-gradient(circle at 40% 35%,#fff6dc,#e2c48d)}#ao2 .tas.b{background:radial-gradient(circle at 40% 35%,#8a4b26,#4a210c);color:#ffd34d}",
      "#ao2 .tas.w::before,#ao2 .tas.b::before{content:'';position:absolute;width:44%;height:44%;border-radius:50%;border:3px solid #0002}",
      "#ao2 .tash{font-size:clamp(26px,9.5vw,44px);line-height:1}#ao2 .tash.w{color:#fff;text-shadow:0 0 2px #000,0 2px 3px #000a}#ao2 .tash.b{color:#1a1a1a;text-shadow:0 0 2px #fff8}",
      // solitaire
      "#ao2 .sol{width:min(98vw,460px);display:flex;flex-direction:column;gap:10px}#ao2 .sol .ust,#ao2 .sol .alt{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}",
      "#ao2 .kart{position:relative;aspect-ratio:5/7;border-radius:7px;border:1px solid #0003;background:#fff;color:#111;font-weight:900;font-size:clamp(11px,3.6vw,16px);padding:2px 3px;text-align:left;line-height:1;box-shadow:0 2px 4px #0005}",
      "#ao2 .kart.r{color:#d0242f}#ao2 .kart i{position:absolute;right:3px;bottom:2px;font-style:normal;font-size:clamp(16px,6vw,26px)}#ao2 .kart.kapali{background:repeating-linear-gradient(45deg,#2a56b8 0 5px,#1d3f8f 5px 10px);border:2px solid #fff}",
      "#ao2 .yuva{aspect-ratio:5/7;border-radius:7px;border:2px dashed #ffffff40;display:grid;place-items:center;color:#ffffff60;font-size:20px;background:none}",
      "#ao2 .sut{position:relative;min-height:calc((min(98vw,460px) - 24px) / 7 * 1.4)}#ao2 .sut .kart{position:absolute;left:0;right:0}",
      // blok
      "#ao2 .blk{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;width:min(94vw,400px);aspect-ratio:1;padding:6px;border-radius:14px;background:#4a2a12;box-shadow:inset 0 0 0 3px #7a4a22,0 12px 30px #000a}",
      "#ao2 .blk button{border:0;border-radius:5px;background:#2f1a0b;padding:0}#ao2 .blk .d{background:linear-gradient(145deg,#f0a85a,#c06a26);box-shadow:inset 0 -3px 0 #0003,inset 0 2px 0 #fff4}#ao2 .blk .on{background:#f0a85a66}",
      "#ao2 .tep{display:flex;gap:12px;justify-content:center;align-items:center;min-height:96px}#ao2 .tep button{border:2px solid transparent;border-radius:12px;background:#ffffff0d;padding:6px}#ao2 .tep button.on{border-color:#ffd34d;background:#ffd34d22}",
      "#ao2 .mini{display:grid;gap:2px}#ao2 .mini i{width:16px;height:16px;border-radius:3px;background:linear-gradient(145deg,#f0a85a,#c06a26)}#ao2 .mini i.b{background:none}",
      // ok
      "#ao2 .oktah{width:min(94vw,420px);aspect-ratio:1;background:#f7f8ff;border-radius:16px;box-shadow:0 12px 30px #000a}",
      "#ao2 .kalp{color:#ff4a5c;font-size:22px;letter-spacing:2px}"
    ].join("\n");
    document.head.appendChild(st);
  }
  function kur() {
    css();
    if (!root) { root = document.createElement("div"); root.id = "ao2"; document.body.appendChild(root); root.addEventListener("click", tik); }
    root.style.display = "flex";
  }
  function kapat() {
    if (root) root.style.display = "none"; id = ""; s = null;
    try { if (old && old.kapat) old.kapat(); } catch (e) {}
  }
  function ciz(govde) {
    var b = BILGI[id];
    root.innerHTML = '<div class="h"><button class="geri" data-a="kapat" aria-label="Geri">←</button><div><b>' + b.ad + "</b><small>" + b.alt + '</small></div><span></span></div><div class="g">' + govde + "</div>";
  }
  function tik(e) {
    var t = e.target.closest("[data-a]"); if (!t || !root.contains(t)) return;
    var a = t.dataset.a, i = Number(t.dataset.i);
    if (a === "kapat") { kapat(); return; }
    var f = EYLEM[id]; if (f) f(a, i, t, e);
  }

  // ---------------------------------------------------------------- Dama arayüzü
  function damaYeni() { s = { b: TD.yeni(), sira: "w", sec: -1, son: [], bitti: false, msg: "Sen beyazsın (aşağıda). Alma zorunlu, en çok alan hamle seçilir." }; }
  function damaCiz() {
    var ms = s.bitti || s.sira !== "w" ? [] : TD.hamleler(s.b, "w"), oynar = {}, hedef = {};
    ms.forEach(function (m) { oynar[m.yol[0]] = 1; if (m.yol[0] === s.sec) hedef[m.yol[m.yol.length - 1]] = 1; });
    var h = '<div class="ao-bar"><span>⚪ Sen: ' + s.b.filter(function (p) { return TD.renk(p) === "w"; }).length + "</span><span>🟤 Bot: " + s.b.filter(function (p) { return TD.renk(p) === "b"; }).length + '</span></div><div class="tah">';
    for (var i = 0; i < 64; i++) {
      var p = s.b[i], r = i >> 3, c = i & 7, cls = (r + c) % 2 ? "k" : "a";
      if (i === s.sec) cls += " sec1"; if (hedef[i]) cls += " hed"; if (s.son.indexOf(i) >= 0) cls += " son";
      h += '<button class="' + cls + '" data-a="d" data-i="' + i + '">' + (p === "." ? "" : '<span class="tas ' + TD.renk(p) + '">' + (p === "W" || p === "B" ? "♛" : "") + "</span>") + "</button>";
    }
    ciz(h + '</div><div class="ao-msg">' + s.msg + '</div><button class="bt alt" data-a="yeni">Yeni oyun</button>');
  }
  function damaBot() {
    setTimeout(function () {
      if (id !== "checkers" || !s || s.bitti) return;
      var m = TD.bot(s.b, "b", 4);
      if (!m) { s.bitti = true; s.msg = "🏆 Kazandın!"; damaCiz(); return; }
      s.b = TD.oyna(s.b, m); s.son = m.yol.concat(m.al); s.sira = "w";
      if (!TD.hamleler(s.b, "w").length) { s.bitti = true; s.msg = "Bot kazandı."; } else s.msg = m.al.length ? "Bot " + m.al.length + " taş aldı. Sıra sende." : "Sıra sende.";
      damaCiz();
    }, 450);
  }
  var EYLEM = {};
  EYLEM.checkers = function (a, i) {
    if (a === "yeni") { damaYeni(); damaCiz(); return; }
    if (a !== "d" || s.bitti || s.sira !== "w") return;
    var ms = TD.hamleler(s.b, "w");
    if (s.sec >= 0) {
      var m = ms.filter(function (x) { return x.yol[0] === s.sec && x.yol[x.yol.length - 1] === i; })[0];
      if (m) {
        s.b = TD.oyna(s.b, m); s.son = m.yol.concat(m.al); s.sec = -1; s.sira = "b";
        if (!TD.hamleler(s.b, "b").length) { s.bitti = true; s.msg = "🏆 Kazandın!"; } else { s.msg = "Bot düşünüyor…"; damaBot(); }
        damaCiz(); return;
      }
    }
    if (ms.some(function (x) { return x.yol[0] === i; })) { s.sec = i; s.msg = "Gideceği kareye dokun."; }
    else if (TD.renk(s.b[i]) === "w" && ms.length && ms[0].al.length) { s.sec = -1; s.msg = "Alma zorunlu: alabilen taşla oyna."; }
    else s.sec = -1;
    damaCiz();
  };

  // ---------------------------------------------------------------- Satranç arayüzü
  var SIM = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };
  function szYeni() { s = { st: SZ.yeni(), sec: -1, son: [], bitti: false, msg: "Sen beyazsın. Taşına, sonra gideceği kareye dokun.", zor: s && s.zor || 2 }; }
  function szCiz() {
    var ms = s.bitti || s.st.s !== "w" ? [] : SZ.hamleler(s.st), hed = {}; ms.forEach(function (m) { if (m.f === s.sec) hed[m.t] = 1; });
    var sahK = SZ.sah(s.st, s.st.s) ? s.st.b.indexOf(s.st.s === "w" ? "K" : "k") : -1;
    var h = '<div class="ao-sec">' + [1, 2, 3].map(function (z) { return '<button data-a="zor" data-i="' + z + '" class="' + (s.zor === z ? "on" : "") + '">' + ["", "Kolay", "Orta", "Zor"][z] + "</button>"; }).join("") + '</div><div class="tah">';
    for (var i = 0; i < 64; i++) {
      var p = s.st.b[i], r = i >> 3, c = i & 7, cls = (r + c) % 2 ? "k" : "a";
      if (i === s.sec) cls += " sec1"; if (hed[i]) cls += " hed"; if (s.son.indexOf(i) >= 0) cls += " son"; if (i === sahK) cls += " sah";
      h += '<button class="' + cls + '" data-a="s" data-i="' + i + '">' + (p === "." ? "" : '<span class="tash ' + SZ.taraf(p) + '">' + SIM[p.toUpperCase()] + "</span>") + "</button>";
    }
    ciz(h + '</div><div class="ao-msg">' + s.msg + '</div><button class="bt alt" data-a="yeni">Yeni oyun</button>');
  }
  function szSonuc() {
    var d = SZ.durum(s.st);
    if (d === "mat") { s.bitti = true; s.msg = s.st.s === "b" ? "🏆 Şah mat! Kazandın." : "Şah mat. Bot kazandı."; }
    else if (d === "pat") { s.bitti = true; s.msg = "Pat: berabere."; }
    else if (d === "sah") s.msg = s.st.s === "w" ? "Şah! Şahını koru." : "Şah çektin!";
    return s.bitti;
  }
  EYLEM.satranc = function (a, i) {
    if (a === "yeni") { szYeni(); szCiz(); return; }
    if (a === "zor") { s.zor = i; szCiz(); return; }
    if (a !== "s" || s.bitti || s.st.s !== "w") return;
    var ms = SZ.hamleler(s.st);
    if (s.sec >= 0) {
      var m = ms.filter(function (x) { return x.f === s.sec && x.t === i; })[0];
      if (m) {
        s.st = SZ.oyna(s.st, m); s.son = [m.f, m.t]; s.sec = -1; s.msg = "Bot düşünüyor…";
        if (!szSonuc()) { szCiz(); setTimeout(function () { if (id !== "satranc" || s.bitti) return; var bm = SZ.bot(s.st, s.zor); if (bm) { s.st = SZ.oyna(s.st, bm); s.son = [bm.f, bm.t]; } s.msg = "Sıra sende."; szSonuc(); szCiz(); }, 60); return; }
        szCiz(); return;
      }
    }
    s.sec = SZ.taraf(s.st.b[i]) === "w" ? i : -1; szCiz();
  };

  // ---------------------------------------------------------------- Solitaire arayüzü
  function kartH(k, ek) { if (!k.a) return '<button class="kart kapali" ' + (ek || "") + "></button>"; return '<button class="kart' + (k.s === 1 || k.s === 2 ? " r" : "") + '" ' + (ek || "") + ">" + DEG[k.v - 1] + RENK[k.s] + "<i>" + RENK[k.s] + "</i></button>"; }
  function slYeni() { s = { st: SL.yeni(), gecmis: [], msg: "Karta dokun: uygun yere kendisi gider." }; }
  function slKayit() { s.gecmis.push(JSON.stringify(s.st)); if (s.gecmis.length > 60) s.gecmis.shift(); }
  function slCiz() {
    var st = s.st, h = '<div class="ao-bar"><span>Hamle: ' + st.hamle + "</span><span>Temel: " + st.temel.reduce(function (t, x) { return t + x.length; }, 0) + '/52</span></div><div class="sol"><div class="ust">';
    for (var t = 0; t < 4; t++) { var tt = st.temel[t]; h += tt.length ? kartH(tt[tt.length - 1], 'data-a="temel" data-i="' + t + '"') : '<div class="yuva">' + RENK[t] + "</div>"; }
    h += "<span></span>" + (st.acik.length ? kartH(st.acik[st.acik.length - 1], 'data-a="acik"') : '<div class="yuva"></div>');
    h += st.deste.length ? '<button class="kart kapali" data-a="cek"></button>' : '<button class="yuva" data-a="cek">↻</button>';
    h += '</div><div class="alt">';
    var kw = "((min(98vw,460px) - 24px) / 7)";
    st.tab.forEach(function (sut, c) {
      var y = 0, ic = "";
      sut.forEach(function (k, i) { ic += kartH(k, 'data-a="tab" data-i="' + c + '" data-k="' + i + '" style="top:' + y + 'px"'); y += k.a ? 22 : 9; });
      h += '<div class="sut" style="height:calc(' + kw + " * 1.4 + " + y + 'px)">' + (sut.length ? ic : '<button class="yuva" style="width:100%"></button>') + "</div>";
    });
    ciz(h + '</div></div><div class="ao-msg">' + s.msg + '</div><div class="ao-sec"><button data-a="geri">↶ Geri al</button><button data-a="yeni">Yeni oyun</button></div>');
  }
  EYLEM.solitaire = function (a, i, el) {
    if (a === "yeni") { slYeni(); slCiz(); return; }
    if (a === "geri") { if (s.gecmis.length) s.st = JSON.parse(s.gecmis.pop()); slCiz(); return; }
    slKayit();
    var ok = true;
    if (a === "cek") SL.cek(s.st);
    else if (a === "acik") ok = SL.tasi(s.st, { yer: "acik" });
    else if (a === "temel") ok = SL.tasi(s.st, { yer: "temel", s: i });
    else if (a === "tab") ok = SL.tasi(s.st, { yer: "tab", c: i, i: Number(el.dataset.k) });
    if (!ok) { s.gecmis.pop(); s.msg = "Bu kart için uygun yer yok."; } else s.msg = SL.bitti(s.st) ? "🏆 Tebrikler! Tüm kartları yerleştirdin." : "";
    slCiz();
  };

  // ---------------------------------------------------------------- Ahşap Blok arayüzü
  function blYeni() { s = { b: Array(64).fill(0), tep: [BL.parca(), BL.parca(), BL.parca()], sec: 0, puan: 0, rekor: Number(oku("arenaBlokRekor") || 0), bitti: false, msg: "Parçayı seç, sonra tahtada sol üst köşesini koyacağın kareye dokun." }; }
  function oku(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function miniP(p) { var R = 0, C = 0; p.forEach(function (x) { R = Math.max(R, x[0] + 1); C = Math.max(C, x[1] + 1); }); var h = '<span class="mini" style="grid-template-columns:repeat(' + C + ',16px)">'; for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) h += '<i class="' + (p.some(function (x) { return x[0] === r && x[1] === c; }) ? "" : "b") + '"></i>'; return h + "</span>"; }
  function blCiz() {
    var h = '<div class="ao-bar"><span>Puan: ' + s.puan + "</span><span>🏆 " + s.rekor + '</span></div><div class="blk">';
    for (var i = 0; i < 64; i++) h += '<button class="' + (s.b[i] ? "d" : "") + '" data-a="k" data-i="' + i + '"></button>';
    h += '</div><div class="tep">' + s.tep.map(function (p, j) { return p ? '<button class="' + (s.sec === j ? "on" : "") + '" data-a="p" data-i="' + j + '">' + miniP(p) + "</button>" : '<span style="width:40px"></span>'; }).join("") + "</div>";
    ciz(h + '<div class="ao-msg">' + s.msg + '</div><button class="bt alt" data-a="yeni">Yeni oyun</button>');
  }
  EYLEM.blokbulmaca = function (a, i) {
    if (a === "yeni") { blYeni(); blCiz(); return; }
    if (s.bitti) return;
    if (a === "p") { s.sec = i; blCiz(); return; }
    if (a !== "k") return;
    var p = s.tep[s.sec]; if (!p) return;
    var r = i >> 3, c = i & 7;
    if (!BL.sigar(s.b, p, r, c)) { s.msg = "Buraya sığmıyor."; blCiz(); return; }
    var x = BL.koy(s.b, p, r, c); s.b = x.b; s.puan += x.puan; s.tep[s.sec] = null;
    s.msg = x.silinen ? (x.silinen > 1 ? "Kombo! " : "Harika! ") + x.silinen + " sıra temizlendi." : "";
    if (!s.tep.some(Boolean)) s.tep = [BL.parca(), BL.parca(), BL.parca()];
    s.sec = s.tep.findIndex(Boolean);
    if (s.puan > s.rekor) { s.rekor = s.puan; yaz("arenaBlokRekor", String(s.puan)); }
    if (!s.tep.some(function (q) { return q && BL.yerVar(s.b, q); })) { s.bitti = true; s.msg = "Yer kalmadı! Puan: " + s.puan; }
    blCiz();
  };

  // ---------------------------------------------------------------- Ok Bulmaca arayüzü
  function okYeni(sev) { sev = sev || Number(oku("arenaOkSeviye") || 1); var N = Math.min(16, 6 + Math.floor(sev / 2)); s = { sev: sev, N: N, oklar: OK.uret(N, Math.round(N * N / 4.2)), can: 3, bitti: false, titre: -1, msg: "Önü açık olan oka dokun: ok tahtadan çıkar." }; }
  function okCiz() {
    var N = s.N, u = 100 / N, svg = '<svg class="oktah" viewBox="0 0 100 100">';
    s.oklar.forEach(function (ok, j) {
      if (!ok) return;
      var pts = ok.map(function (h) { return ((h % N) + .5) * u + "," + (Math.floor(h / N) + .5) * u; }).join(" "), d = OK.yon(ok, N), bas = ok[ok.length - 1];
      var x = ((bas % N) + .5) * u, y = (Math.floor(bas / N) + .5) * u, a = u * .38, renk = j === s.titre ? "#e8393a" : "#12163a";
      var uc = (x + d[1] * a * .9) + "," + (y + d[0] * a * .9) + " " + (x - d[1] * a * .2 + d[0] * a * .55) + "," + (y - d[0] * a * .2 + d[1] * a * .55) + " " + (x - d[1] * a * .2 - d[0] * a * .55) + "," + (y - d[0] * a * .2 - d[1] * a * .55);
      svg += '<g data-a="ok" data-i="' + j + '" style="cursor:pointer"><polyline points="' + pts + '" fill="none" stroke="transparent" stroke-width="' + u * .9 + '" stroke-linecap="round" stroke-linejoin="round"/><polyline points="' + pts + '" fill="none" stroke="' + renk + '" stroke-width="' + u * .16 + '" stroke-linecap="round" stroke-linejoin="round"/><polygon points="' + uc + '" fill="' + renk + '"/></g>';
    });
    svg += "</svg>";
    var kalan = s.oklar.filter(Boolean).length;
    ciz('<div class="ao-bar"><span>Seviye ' + s.sev + '</span><span class="kalp">' + "♥".repeat(s.can) + "♡".repeat(3 - s.can) + "</span><span>Kalan: " + kalan + "</span></div>" + svg + '<div class="ao-msg">' + s.msg + '</div><div class="ao-sec"><button data-a="yeni">↻ Baştan</button>' + (s.bitti && s.can > 0 ? '<button class="on" data-a="sonraki">Sonraki seviye</button>' : "") + "</div>");
  }
  EYLEM.okbulmaca = function (a, i) {
    if (a === "yeni") { okYeni(s.sev); okCiz(); return; }
    if (a === "sonraki") { yaz("arenaOkSeviye", String(s.sev + 1)); okYeni(s.sev + 1); okCiz(); return; }
    if (a !== "ok" || s.bitti || !s.oklar[i]) return;
    if (OK.yolBos(s.oklar, i, s.N)) { s.oklar[i] = null; s.titre = -1; s.msg = ""; if (!s.oklar.some(Boolean)) { s.bitti = true; s.msg = "🏆 Tahta temiz!"; } }
    else { s.can--; s.titre = i; s.msg = "Önü kapalı!"; if (s.can <= 0) { s.bitti = true; s.msg = "Canın bitti. Baştan dene."; } }
    okCiz();
  };

  // ---------------------------------------------------------------- XOX arayüzü
  var XO_M = { 3: 3, 5: 4, 7: 5 };
  function xoYeni(N, iki) { N = N || (s && s.N) || 3; s = { N: N, K: XO_M[N], b: Array(N * N).fill(""), sira: "X", iki: iki != null ? iki : !!(s && s.iki), bitti: false, hat: [], msg: "" }; s.msg = s.iki ? "X başlar." : "Sen X'sin."; }
  function xoCiz() {
    var N = s.N, h = '<div class="ao-sec">' + [3, 5, 7].map(function (n) { return '<button data-a="boy" data-i="' + n + '" class="' + (s.N === n ? "on" : "") + '">' + n + "×" + n + "</button>"; }).join("") +
      '</div><div class="ao-sec"><button data-a="mod" data-i="0" class="' + (!s.iki ? "on" : "") + '">👤 vs 🤖</button><button data-a="mod" data-i="1" class="' + (s.iki ? "on" : "") + '">👤 vs 👤</button></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(' + N + ',1fr);gap:' + (N > 3 ? 4 : 8) + 'px;width:min(92vw,400px);aspect-ratio:1;padding:8px;border-radius:18px;border:2px solid #6aa7ff;box-shadow:0 0 22px #3a7bff88,inset 0 0 22px #3a7bff44;background:#0a1238">';
    for (var i = 0; i < N * N; i++) {
      var v = s.b[i], on = s.hat.indexOf(i) >= 0;
      h += '<button data-a="x" data-i="' + i + '" style="border:1px solid #3a5bb8;border-radius:' + (N > 3 ? 6 : 12) + 'px;background:' + (on ? "#1f7a45" : "#0e1a4a") + ';font:900 ' + (N === 3 ? "clamp(44px,15vw,72px)" : N === 5 ? "clamp(24px,8vw,40px)" : "clamp(17px,5.6vw,28px)") + "/1 system-ui;color:" + (v === "X" ? "#ff4fd8" : "#4fd1ff") + ";text-shadow:0 0 10px currentColor;padding:0;aspect-ratio:1\">" + v + "</button>";
    }
    ciz(h + '</div><div class="ao-msg">' + (s.N > 3 ? s.K + " taşı sırala. " : "") + s.msg + '</div><button class="bt alt" data-a="yeni">Yeni maç</button>');
  }
  function xoBitti() { var w = XO.kazanan(s.b, s.N, s.K); if (!w) return false; s.bitti = true; s.hat = w.hat; s.msg = w.p === "=" ? "Berabere!" : s.iki ? w.p + " kazandı!" : w.p === "X" ? "🏆 Kazandın!" : "Bot kazandı."; return true; }
  EYLEM.xox = function (a, i) {
    if (a === "yeni") { xoYeni(); xoCiz(); return; }
    if (a === "boy") { xoYeni(i); xoCiz(); return; }
    if (a === "mod") { xoYeni(s.N, i === 1); xoCiz(); return; }
    if (a !== "x" || s.bitti || s.b[i] || (!s.iki && s.sira !== "X")) return;
    s.b[i] = s.sira;
    if (xoBitti()) { xoCiz(); return; }
    s.sira = s.sira === "X" ? "O" : "X";
    if (s.iki) { s.msg = "Sıra: " + s.sira; xoCiz(); return; }
    s.msg = "Bot oynuyor…"; xoCiz();
    setTimeout(function () { if (id !== "xox" || s.bitti) return; s.b[XO.bot(s.b, s.N, s.K, "O")] = "O"; if (!xoBitti()) { s.sira = "X"; s.msg = "Sıra sende."; } xoCiz(); }, 350);
  };

  var AC = {
    checkers: function () { damaYeni(); damaCiz(); }, satranc: function () { s = null; szYeni(); szCiz(); }, solitaire: function () { slYeni(); slCiz(); },
    blokbulmaca: function () { blYeni(); blCiz(); }, okbulmaca: function () { okYeni(); okCiz(); }, xox: function () { s = null; xoYeni(3, false); xoCiz(); }
  };
  function ac(k) { if (!AC[k]) return false; kur(); id = k; AC[k](); try { W.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: k } })); } catch (e) {} return true; }
  W.ArenaMiniOyunlar = Object.assign({}, old || {}, {
    ac: function (k) { if (AC[k]) return ac(k); return old && old.ac ? old.ac(k) : false; },
    varMi: function (k) { return !!AC[k] || !!(old && old.varMi && old.varMi(k)); },
    kapat: function () { if (id) kapat(); else if (old && old.kapat) old.kapat(); },
    liste: function () { return Object.keys(AC).concat(old && old.liste ? old.liste() : []); }
  });
  document.addEventListener("anasayfa", function () { if (id) kapat(); });
  // başka modüllerin (arena-oyunlar3.js) aynı ekranı kullanması için
  Kural.ekle = function (k, bilgi, acF, eylemF) { BILGI[k] = bilgi; AC[k] = function () { s = null; acF(); }; EYLEM[k] = eylemF; };
  Kural.ciz = function (g) { ciz(g); };
  Kural.aktif = function () { return id; };
  Kural.kok = function () { return root; };
})(typeof window !== "undefined" ? window : globalThis);
