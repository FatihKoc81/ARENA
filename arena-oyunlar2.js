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
    // istenen (sürükle-bırak, sahip 2026-12-16): {yer:"temel"} | {yer:"tab", c}; verilirse yalnız oraya taşır
    tasi: function (st, kay, istenen) {
      var kartlar;
      if (kay.yer === "acik") { if (!st.acik.length) return false; kartlar = [st.acik[st.acik.length - 1]]; }
      else if (kay.yer === "temel") { var tt = st.temel[kay.s]; if (!tt.length) return false; kartlar = [tt[tt.length - 1]]; }
      else { var sut = st.tab[kay.c]; if (!sut[kay.i] || !sut[kay.i].a) return false; kartlar = sut.slice(kay.i); }
      var k0 = kartlar[0], hedef = null;
      if (istenen) {
        if (istenen.yer === "temel") { if (kartlar.length === 1 && kay.yer !== "temel" && SL.temeleUyar(st, k0)) hedef = { yer: "temel" }; }
        else if (istenen.yer === "tab" && st.tab[istenen.c] && !(kay.yer === "tab" && kay.c === istenen.c) && SL.sutunaUyar(st.tab[istenen.c], k0)) hedef = { yer: "tab", c: istenen.c };
      }
      else if (kartlar.length === 1 && kay.yer !== "temel" && SL.temeleUyar(st, k0)) hedef = { yer: "temel" };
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
  // tahta boyutu W×H (varsayılan 8×8; Ahşap Blok arayüzü 10×11 kullanır, sahip 2026-12-15 tasarımı)
  var BL = {
    N: 8, W: 10, H: 11,
    parca: function (rnd) { return BL_P[Math.floor((rnd || Math.random)() * BL_P.length)]; },
    sigar: function (b, p, r, c, W, H) { W = W || 8; H = H || W; return p.every(function (x) { var rr = r + x[0], cc = c + x[1]; return rr >= 0 && rr < H && cc >= 0 && cc < W && !b[rr * W + cc]; }); },
    koy: function (b, p, r, c, W, H) {
      W = W || 8; H = H || W;
      var nb = b.slice(); p.forEach(function (x) { nb[(r + x[0]) * W + c + x[1]] = 1; });
      var sil = {}, sat = 0, i, j;
      for (i = 0; i < H; i++) { var tamS = true; for (j = 0; j < W; j++) if (!nb[i * W + j]) tamS = false; if (tamS) { sat++; for (j = 0; j < W; j++) sil[i * W + j] = 1; } }
      for (i = 0; i < W; i++) { var tamC = true; for (j = 0; j < H; j++) if (!nb[j * W + i]) tamC = false; if (tamC) { sat++; for (j = 0; j < H; j++) sil[j * W + i] = 1; } }
      Object.keys(sil).forEach(function (k) { nb[k] = 0; });
      return { b: nb, silinen: sat, puan: p.length + sat * 10 * sat, sil: Object.keys(sil).map(Number) };
    },
    yerVar: function (b, p, W, H) { W = W || 8; H = H || W; for (var r = 0; r < H; r++) for (var c = 0; c < W; c++) if (BL.sigar(b, p, r, c, W, H)) return true; return false; }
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
      // solitaire (yatay, 2026-12-16)
      "#ao2:has(.sl2){padding:0}#ao2 .sl2{position:fixed;inset:0;display:flex;flex-direction:column;background:radial-gradient(ellipse 80% 70% at 50% 45%,#1e7a4a 0%,#0f5a34 55%,#073a22 100%);color:#fff;padding:0 calc(env(safe-area-inset-right) + 8px) 8px calc(env(safe-area-inset-left) + 8px);overflow:hidden}",
      "#ao2 .sl2::before{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(45deg,#ffffff05 0 2px,#0000 2px 5px),radial-gradient(ellipse at 50% 50%,#0000 60%,#0006 100%)}",
      "#ao2 .sl2-ust{position:relative;height:44px;flex:none;display:flex;align-items:center;gap:8px;min-width:0}#ao2 .sl2-ad{font-size:18px;font-weight:950;color:#ffd75e;text-shadow:0 2px 0 #0006;white-space:nowrap}",
      "#ao2 .sl2-btn{height:34px;min-width:38px;padding:0 10px;border-radius:11px;border:1.5px solid #ffffff55;background:#0b3d24cc;color:#fff;font-weight:900;font-size:15px;white-space:nowrap}#ao2 .sl2-yeni{background:linear-gradient(180deg,#ffd35a,#e39a14);border-color:#ffe9a8;color:#3a2200}",
      "#ao2 .sl2-cip{padding:5px 11px;border-radius:999px;background:#00000040;border:1px solid #ffffff30;font-size:13px;font-weight:700;white-space:nowrap}#ao2 .sl2-cip b{color:#ffd75e}",
      "#ao2 .sl2-msg{flex:1;min-width:0;text-align:center;font-size:13px;font-weight:700;color:#e8ffef;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      "#ao2 .sl2-masa{position:relative;flex:1;min-height:0;display:flex;justify-content:center;gap:calc(var(--gap) * 2);padding-top:8px}",
      "#ao2 .sl2-sol,#ao2 .sl2-sag{display:grid;gap:var(--gap);align-content:start}#ao2 .sl2-sag{grid-template-columns:repeat(2,var(--cw))}#ao2 .sl2-tab{display:grid;grid-template-columns:repeat(7,var(--cw));gap:var(--gap)}#ao2 .sl2-sut{position:relative}",
      "#ao2 .sl2-yer{position:relative;width:var(--cw);height:var(--ch)}#ao2 .sl2-yer small{position:absolute;right:-4px;bottom:-4px;padding:1px 6px;border-radius:9px;background:#000a;font-size:11px;font-weight:800}",
      "#ao2 .sl2-bos{width:var(--cw);height:var(--ch);border-radius:calc(var(--cw) * .1);border:2px solid #ffffff38;background:#00000026;box-shadow:inset 0 0 12px #0004;display:grid;place-items:center;color:#ffffff55;font-size:calc(var(--cw) * .42);font-weight:900;padding:0}#ao2 .sl2-temel.r{color:#ff8a8a88}#ao2 .sl2-don{font-size:calc(var(--cw) * .5);color:#ffffffaa}",
      "#ao2 .sk{position:relative;display:block;width:var(--cw);height:var(--ch);padding:0;border-radius:calc(var(--cw) * .1);border:1px solid #c9c2b0;background:linear-gradient(160deg,#ffffff 0%,#fbf8f0 60%,#efe9da 100%);color:#16181d;box-shadow:0 1px 0 #fff inset,0 2px 5px #0006,0 0 0 .5px #0003;overflow:hidden;font-family:Georgia,'Times New Roman',serif;transition:transform .12s}",
      "#ao2 .sl2-sut .sk{position:absolute;left:0}#ao2 .sk:active{transform:translateY(-2px)}#ao2 .sk.r{color:#d01f2e}",
      "#ao2 .sk-k{position:absolute;left:calc(var(--cw) * .06);top:calc(var(--cw) * .05);display:flex;flex-direction:column;align-items:center;line-height:.95;font-weight:700}#ao2 .sk-k b{font-size:var(--fs);font-weight:800;letter-spacing:-.04em}#ao2 .sk-k i{font-style:normal;font-size:calc(var(--fs) * .82)}",
      "#ao2 .sk-alt{left:auto;top:auto;right:calc(var(--cw) * .06);bottom:calc(var(--cw) * .05);transform:rotate(180deg)}",
      "#ao2 .sk-orta,#ao2 .sk-as{position:absolute;left:50%;top:56%;transform:translate(-50%,-50%);font-size:calc(var(--cw) * .52);line-height:1}#ao2 .sk-as{font-size:calc(var(--cw) * .72);filter:drop-shadow(0 1px 0 #0002)}",
      "#ao2 .sk-resim{position:absolute;left:22%;right:22%;top:17%;bottom:17%;border-radius:calc(var(--cw) * .05);border:1.5px solid currentColor;background:linear-gradient(180deg,#fff4d6,#f2d88f 50%,#e8c36a);box-shadow:inset 0 0 0 2px #fff8;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;overflow:hidden}",
      "#ao2 .sk-resim b{font-size:calc(var(--cw) * .3)}#ao2 .sk-resim em{font-style:normal;font-size:calc(var(--cw) * .3);color:#4a3410}#ao2 .sk-resim u{text-decoration:none;font-size:calc(var(--cw) * .2)}",
      "#ao2 .sk-arka{border:2px solid #f6f1e4;background:#fbf8f0;padding:calc(var(--cw) * .05)}#ao2 .sk-arka i{position:absolute;inset:calc(var(--cw) * .06);border-radius:calc(var(--cw) * .06);background:radial-gradient(circle at 50% 50%,#ffd75e 0 7%,#b8860b 8% 10%,#0000 11%),repeating-linear-gradient(45deg,#ffffff18 0 2px,#0000 2px 6px),repeating-linear-gradient(-45deg,#ffffff18 0 2px,#0000 2px 6px),linear-gradient(160deg,#c8263a,#7a0f1e);box-shadow:inset 0 0 0 2px #ffd75e88}",
      "#ao2 .sl2-sut .sk-arka{box-shadow:0 1px 3px #0007}",
      "#ao2 .sl2 .sk{touch-action:none}#ao2 .sl2-sut{min-height:var(--ch)}#ao2 .sl2-ucan{position:fixed;z-index:50;pointer-events:none;filter:drop-shadow(0 10px 10px #000a)}#ao2 .sl2-ucan .sk{transform:scale(1.04)}",
      // solitaire
      "#ao2 .sol{width:min(98vw,460px);display:flex;flex-direction:column;gap:10px}#ao2 .sol .ust,#ao2 .sol .alt{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}",
      "#ao2 .kart{position:relative;aspect-ratio:5/7;border-radius:7px;border:1px solid #0003;background:#fff;color:#111;font-weight:900;font-size:clamp(11px,3.6vw,16px);padding:2px 3px;text-align:left;line-height:1;box-shadow:0 2px 4px #0005}",
      "#ao2 .kart:not(.kapali){display:flex;align-items:flex-start;justify-content:flex-start}/* sahip 2026-12-16 \"Solitaire bozuk\": düğme yazıyı dikeyde ortalıyordu, üst üste açık kartların değeri görünmüyordu */#ao2 .kart.r{color:#d0242f}#ao2 .kart i{position:absolute;right:3px;bottom:2px;font-style:normal;font-size:clamp(16px,6vw,26px)}#ao2 .kart.kapali{background:repeating-linear-gradient(45deg,#2a56b8 0 5px,#1d3f8f 5px 10px);border:2px solid #fff}",
      "#ao2 .yuva{aspect-ratio:5/7;border-radius:7px;border:2px dashed #ffffff40;display:grid;place-items:center;color:#ffffff60;font-size:20px;background:none}",
      "#ao2 .sut{position:relative;min-height:calc((min(98vw,460px) - 24px) / 7 * 1.4)}#ao2 .sut .kart{position:absolute;left:0;right:0}",
      // blok
      // Ahşap Blok (sahip 2026-12-15 tasarımı)
      "#ao2:has(.ab)>.h{display:none}#ao2 .g:has(.ab){padding:0;justify-content:stretch;overflow:hidden}",
      "#ao2 .ab{flex:1;width:100%;min-height:0;position:relative;display:flex;flex-direction:column;align-items:center;gap:clamp(6px,1.2vh,12px);padding:calc(env(safe-area-inset-top) + 8px) 12px calc(env(safe-area-inset-bottom) + 12px);background:radial-gradient(ellipse 70% 30% at 50% 100%,#ff9a3a33,transparent 70%),radial-gradient(ellipse at 50% 0%,#1d3366 0%,#12214a 45%,#0a1230 100%);overflow:hidden}",
      "#ao2 .ab>*{position:relative;z-index:1}#ao2 .ab .ab-dek{position:absolute;z-index:0;bottom:calc(env(safe-area-inset-bottom) + 6px);width:clamp(60px,18vw,110px);height:clamp(60px,18vw,110px);pointer-events:none;background:linear-gradient(135deg,#f6b463,#d27a2a 60%,#9a4f14);border-radius:8px;box-shadow:inset 0 0 0 2px #ffd29a66,inset -8px -8px 0 #0002,0 8px 14px #0009;opacity:.9}#ao2 .ab .ab-dek::after{content:'🌿';position:absolute;font-size:clamp(30px,9vw,54px);top:-45%}#ao2 .ab .ab-dek.sol{left:-18px;transform:rotate(-8deg)}#ao2 .ab .ab-dek.sol::after{left:-10%}#ao2 .ab .ab-dek.sag{right:-18px;transform:rotate(8deg)}#ao2 .ab .ab-dek.sag::after{right:-10%;transform:scaleX(-1)}",
      "#ao2 .ab-ust{width:100%;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:start}#ao2 .ab-btn{width:clamp(44px,12vw,54px);height:clamp(44px,12vw,54px);display:grid;place-items:center;padding:0;margin-top:clamp(18px,5vw,34px);border-radius:14px;border:1.5px solid #4c7dff;background:linear-gradient(180deg,#1c2f63,#0f1b40);color:#fff;font-size:26px;box-shadow:0 0 12px #3a6bff66,inset 0 1px 0 #fff3}#ao2 .ab-btn svg{width:58%;height:58%}",
      "#ao2 .ab-baslik{display:flex;flex-direction:column;align-items:center}#ao2 .ab-kup{position:relative;width:clamp(80px,24vw,120px);height:clamp(42px,12vw,62px);margin-bottom:-8px}#ao2 .ab-kup i{position:absolute;width:36%;height:62%;border-radius:5px;background:linear-gradient(135deg,#ffc477,#e88a30 55%,#b25c16);box-shadow:inset 0 0 0 1.5px #ffe0b066,inset -4px -4px 0 #0002,0 4px 6px #0008}#ao2 .ab-kup .k1{left:6%;bottom:0}#ao2 .ab-kup .k2{left:34%;bottom:0}#ao2 .ab-kup .k3{left:62%;bottom:0;transform:rotate(6deg)}#ao2 .ab-kup .k4{left:30%;bottom:42%}",
      "#ao2 .ab-baslik b{position:relative;padding:4px clamp(16px,5vw,28px) 8px;border-radius:12px;background:linear-gradient(180deg,#8a4a1e,#5e2e10);border:2px solid #b8732e;box-shadow:inset 0 2px 0 #ffffff22,0 6px 12px #0009;font-size:clamp(28px,8.6vw,44px);font-weight:950;white-space:nowrap;color:#ffc66b;text-shadow:0 3px 0 #6a3208,0 0 10px #ff9a2e88}#ao2 .ab-baslik b i{position:absolute;font-style:normal;font-size:.7em;top:-36%}#ao2 .ab-baslik b .y1{left:-12%}#ao2 .ab-baslik b .y2{right:-12%;transform:scaleX(-1)}",
      "#ao2 .ab-bilgi{width:min(100%,520px);padding:6px 14px;border-radius:999px;text-align:center;font-weight:600;font-size:clamp(12.5px,3.6vw,16px);color:#eef3ff;background:#0e1a3e;border:1.5px solid #3b5fb8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      "#ao2 .ab-skor{width:min(100%,520px);display:grid;grid-template-columns:1fr 1fr;gap:clamp(12px,6vw,40px);padding:0 4%}#ao2 .ab-skor span{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;align-items:center;column-gap:10px;padding:6px 14px;border-radius:16px;background:linear-gradient(180deg,#1d3270,#111f4a);border:1.5px solid #4a86ff;box-shadow:0 0 12px #3a6bff66,inset 0 1px 0 #fff3}#ao2 .ab-skor span.r{border-color:#8a5cff;box-shadow:0 0 12px #8a5cff66}",
      "#ao2 .ab-skor i{grid-row:1/3;font-style:normal;font-size:clamp(26px,8vw,38px)}#ao2 .ab-skor small{text-align:center;font-weight:800;font-size:clamp(13px,3.8vw,17px);color:#fff}#ao2 .ab-skor b{text-align:center;font-weight:950;font-size:clamp(20px,6vw,28px);line-height:1;color:#fff}",
      "#ao2 .ab-alan{flex:1 1 auto;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;container-type:size}",
      "#ao2 .blk2{display:grid;gap:clamp(2px,.7vw,4px);width:min(100cqw,calc(100cqh * 10 / 11));aspect-ratio:10/11;padding:clamp(6px,2.2vw,14px);border-radius:clamp(14px,4vw,24px);background:linear-gradient(180deg,#5a2a10,#3e1c08);border:3px solid #ffa53a;box-shadow:0 0 18px #ff9a2e,0 0 36px #ff7a1a55,inset 0 0 0 3px #8a4a1a,inset 0 0 18px #000a;touch-action:none}",
      "#ao2 .blk2 button{border:0;padding:0;min-width:0;min-height:0;border-radius:18%;background:linear-gradient(180deg,#3a1a08,#4a240c);box-shadow:inset 0 2px 3px #000a,inset 0 -1px 0 #ffffff14}",
      "#ao2 .blk2 .d,#ao2 .ab-kutu .mini i:not(.b),#ao2 .ab-ucan .mini i:not(.b){background:linear-gradient(135deg,#ffc477 0%,#f0a04a 40%,#d27a2a 80%,#b25c16 100%);box-shadow:inset 0 0 0 1px #ffe0b088,inset -3px -3px 0 #0002,inset 2px 2px 0 #ffffff44,0 2px 3px #0007}",
      "#ao2 .blk2 .gol{background:#ffc47799;box-shadow:inset 0 0 0 2px #ffe0b0}#ao2 .blk2 .golx{background:#ff4a3a66;box-shadow:inset 0 0 0 2px #ff7a6a}#ao2 .blk2 .yeni{animation:abYeni .25s ease-out}#ao2 .blk2 .sil{animation:abSil .45s ease-out}",
      "@keyframes abYeni{0%{transform:scale(1.18);filter:brightness(1.4)}100%{transform:none}}@keyframes abSil{0%{background:#fff6c8;box-shadow:0 0 14px #ffd27a}100%{background:linear-gradient(180deg,#3a1a08,#4a240c)}}",
      "#ao2 .ab-tep{display:flex;gap:clamp(10px,4vw,24px);justify-content:center}#ao2 .ab-kutu{--mk:clamp(14px,4.4vw,26px);width:clamp(84px,24vw,130px);height:clamp(78px,11vh,118px);display:grid;place-items:center;border-radius:18px;background:linear-gradient(180deg,#1d3270,#111f4a);border:1.5px solid #4a86ff;box-shadow:0 0 10px #3a6bff55,inset 0 1px 0 #fff3}",
      "#ao2 .ab-kutu.on{border:2.5px solid #ffb02e;background:linear-gradient(180deg,#3a2a1a,#1a1208);box-shadow:0 0 18px #ffa53a,inset 0 0 12px #ff9a2e55}#ao2 .ab-kutu.sigmaz{opacity:.45}#ao2 .ab-kutu.tut button{opacity:.25}",
      "#ao2 .ab-kutu button{border:0;background:none;padding:6px;touch-action:none;width:100%;height:100%;display:grid;place-items:center}#ao2 .mini{display:grid;gap:3px}#ao2 .mini i{border-radius:4px}#ao2 .mini i.b{background:none!important;box-shadow:none!important}",
      "#ao2 .ab-ucan{position:fixed;left:0;top:0;z-index:100200;pointer-events:none;filter:drop-shadow(0 10px 8px #000a)}#ao2 .ab-ucan .mini{gap:var(--mg)}#ao2 .ab .mini i,#ao2 .ab-ucan .mini i{width:auto!important;height:auto!important;aspect-ratio:1}",
      "#ao2 .ab-msg{min-height:1.3em;font-weight:800;color:#ffd27a;text-shadow:0 0 8px #ff9a2e88;font-size:clamp(14px,4vw,18px)}",
      "#ao2 .ab-yeni{display:flex;align-items:center;justify-content:center;gap:16px;min-width:min(68vw,340px);padding:clamp(10px,1.8vh,15px) 28px;border-radius:999px;border:2.5px solid #c58bff;background:linear-gradient(180deg,#9a5cff,#6a2cd8 60%,#4a189a);color:#fff;font-weight:900;font-size:clamp(22px,6.6vw,30px);text-shadow:0 2px 0 #2a0a5a;box-shadow:0 0 22px #8f4cffaa,inset 0 2px 0 #e0c8ff}#ao2 .ab-yeni svg{width:.9em;height:.9em}",
      "#ao2 .ab-pen{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:#000a}#ao2 .ab-pen>div{width:min(86vw,340px);padding:20px;border-radius:22px;background:linear-gradient(180deg,#5a2a10,#3e1c08);border:2px solid #ffa53a;box-shadow:0 0 24px #ff9a2e88;color:#fff3dc;text-align:center}#ao2 .ab-pen b{display:block;font-size:22px;color:#ffc66b}#ao2 .ab-pen p{line-height:1.45;font-weight:600}#ao2 .ab-pen button{width:100%;padding:12px;border:0;border-radius:14px;background:linear-gradient(180deg,#9a5cff,#6a2cd8);color:#fff;font-weight:900;font-size:18px}",
      "#ao2 .blk{display:grid;grid-template-columns:repeat(8,1fr);gap:3px;width:min(94vw,400px);aspect-ratio:1;padding:6px;border-radius:14px;background:#4a2a12;box-shadow:inset 0 0 0 3px #7a4a22,0 12px 30px #000a}",
      "#ao2 .blk button{border:0;border-radius:5px;background:#2f1a0b;padding:0}#ao2 .blk .d{background:linear-gradient(145deg,#f0a85a,#c06a26);box-shadow:inset 0 -3px 0 #0003,inset 0 2px 0 #fff4}#ao2 .blk .on{background:#f0a85a66}",
      "#ao2 .tep{display:flex;gap:12px;justify-content:center;align-items:center;min-height:96px}#ao2 .tep button{border:2px solid transparent;border-radius:12px;background:#ffffff0d;padding:6px}#ao2 .tep button.on{border-color:#ffd34d;background:#ffd34d22}",
      "#ao2 .mini{display:grid;gap:2px}#ao2 .mini i{width:16px;height:16px;border-radius:3px;background:linear-gradient(145deg,#f0a85a,#c06a26)}#ao2 .mini i.b{background:none}",
      // ok
      "#ao2 .oktah{width:min(94vw,420px);aspect-ratio:1;background:#f7f8ff;border-radius:16px;box-shadow:0 12px 30px #000a}",
      "#ao2.dama{--bw:min(94vw,calc(100dvh - 400px),560px);background:linear-gradient(180deg,#0a1a3c 0%,#173467 22%,#1d3a6e 34%,#0d2244 44%,#071630 70%,#040c1c 100%);overflow:hidden;align-items:center;font-family:\"Trebuchet MS\",system-ui,Roboto,sans-serif}",
      "#ao2.dama>*:not(.dm-sahne):not(.dm-perde){position:relative;z-index:1}",
      "#ao2 .dm-sahne{position:absolute;inset:0;pointer-events:none;overflow:hidden}",
      "#ao2 .dm-yildiz{position:absolute;inset:0 0 60% 0;background-image:radial-gradient(1.4px 1.4px at 12% 8%,#fff,transparent),radial-gradient(1px 1px at 30% 14%,#fff,transparent),radial-gradient(1.2px 1.2px at 52% 5%,#fff,transparent),radial-gradient(1px 1px at 66% 18%,#fff,transparent),radial-gradient(1.4px 1.4px at 82% 9%,#fff,transparent),radial-gradient(1px 1px at 90% 26%,#fff,transparent),radial-gradient(1px 1px at 8% 30%,#fff,transparent),radial-gradient(1px 1px at 44% 24%,#fff,transparent);opacity:.8}",
      "#ao2 .dm-yildiz::after{content:\"\";position:absolute;left:-10%;right:-10%;top:12%;height:22%;background:radial-gradient(ellipse at 30% 50%,#3a5a8c66,transparent 60%),radial-gradient(ellipse at 75% 40%,#2c4a7a77,transparent 55%);filter:blur(6px)}",
      "#ao2 .dm-ay{position:absolute;left:14%;top:calc(env(safe-area-inset-top) + 62px);width:clamp(80px,19vw,140px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 30% 35%,#c6d6ee 0 9%,transparent 10%),radial-gradient(circle at 62% 28%,#b4c7e6 0 7%,transparent 8%),radial-gradient(circle at 55% 64%,#aabfe2 0 12%,transparent 13%),radial-gradient(circle at 26% 70%,#c0d1ec 0 6%,transparent 7%),radial-gradient(circle at 40% 40%,#ffffff,#dfe9f8 55%,#a9c0e4);box-shadow:0 0 30px #9cc4ff,0 0 80px #5f8fe0aa,0 0 140px #3a6ac066}",
      "#ao2 .dm-dag{position:absolute;left:0;width:60%;top:calc(env(safe-area-inset-top) + 190px);height:110px;opacity:.95}",
      "#ao2 .dm-kale{position:absolute;right:0;top:calc(env(safe-area-inset-top) + 70px);width:min(52vw,300px);height:auto;filter:drop-shadow(0 0 12px #ffb54a55)}",
      "#ao2 .dm-gol{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top) + 290px);bottom:0;background:linear-gradient(180deg,#14305c 0%,#0b1f40 30%,#06132a 100%)}",
      "#ao2 .dm-gol::before{content:\"\";position:absolute;left:0;right:0;top:0;height:3px;background:repeating-linear-gradient(90deg,#ffc95a 0 3px,transparent 3px 14px);filter:blur(1px);opacity:.8}",
      "#ao2 .dm-yansima{position:absolute;left:50%;width:44px;margin-left:-22px;top:calc(env(safe-area-inset-top) + 300px);bottom:0;background:repeating-linear-gradient(180deg,#ffb84a66 0 3px,transparent 3px 11px);filter:blur(2px);opacity:.6}",
      "#ao2 .dm-hali{position:absolute;left:18%;right:-10%;bottom:-20px;height:90px;transform:perspective(300px) rotateX(55deg);background:repeating-linear-gradient(90deg,#8a1414 0 12px,#c23a1a 12px 16px,#3a0a0a 16px 22px,#d8a040 22px 25px),#7a1010;border-top:5px solid #d8a040;opacity:.85}",
      "#ao2 .dm-fener{position:absolute;left:3%;bottom:4px;width:26px;height:40px;border-radius:8px 8px 4px 4px;background:radial-gradient(circle at 50% 60%,#fff3b0,#ffb030 40%,#7a3a08 75%);box-shadow:0 0 30px 12px #ffa23a66;border:2px solid #4a2a08}",
      "#ao2 .dm-ust{display:flex;align-items:center;gap:10px;width:100%;max-width:620px;padding:calc(env(safe-area-inset-top) + 10px) 14px 0}",
      "#ao2 .dm-ust span{flex:1}",
      "#ao2 .dm-okt{width:clamp(44px,12vw,54px);height:clamp(44px,12vw,54px);border:0;padding:3px;clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%);background:linear-gradient(145deg,#fff1a8,#d99a2b 45%,#7c4d0c);display:grid;place-items:center;filter:drop-shadow(0 4px 6px #000a)}",
      "#ao2 .dm-okt svg{width:100%;height:100%;padding:22%;clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%);background:radial-gradient(circle at 50% 30%,#3a2a1a,#160d06);color:#f6c54a;fill:#f6c54a}",
      "#ao2 .dm-okt:active{transform:scale(.94)}",
      "#ao2 .dm-bas{position:relative;display:flex;flex-direction:column;align-items:center;margin-top:-6px}",
      "#ao2 .dm-tac{width:clamp(72px,20vw,110px);height:auto;filter:drop-shadow(0 0 10px #ffcf5a88);margin-bottom:-8px}",
      "#ao2 .dm-ad{font:900 clamp(54px,17vw,92px)/1 Georgia,\"Times New Roman\",serif;letter-spacing:2px;background:linear-gradient(180deg,#fffbe0 0%,#ffe07a 35%,#e8a428 60%,#9a5c10 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:1.5px #5a3006;filter:drop-shadow(0 4px 0 #3a1e04) drop-shadow(0 0 14px #ffb84a77)}",
      "#ao2 .dm-serit{margin-top:-4px;padding:6px clamp(16px,6vw,34px);font-weight:900;font-size:clamp(14px,4.4vw,20px);letter-spacing:1px;color:#ffe9a8;background:linear-gradient(180deg,#d02a2a,#8c0c10);border:2px solid #f0bf4a;clip-path:polygon(6% 0,94% 0,100% 50%,94% 100%,6% 100%,0 50%);box-shadow:inset 0 0 10px #0006;text-shadow:0 2px 2px #0008}",
      "#ao2 .dm-defne{position:absolute;top:30px;left:calc(50% - clamp(150px,40vw,220px));width:clamp(44px,12vw,64px);height:auto;filter:drop-shadow(0 0 6px #ffcf5a66)}",
      "#ao2 .dm-defne.sag{left:auto;right:calc(50% - clamp(150px,40vw,220px));transform:scaleX(-1)}",
      "#ao2 .dm-alt{margin-top:10px;font-weight:700;font-size:clamp(14px,4vw,18px);color:#f3e2b8;text-shadow:0 2px 4px #000}",
      "#ao2 .dm-cizgi{width:min(70vw,320px);height:2px;margin:6px 0 8px;background:linear-gradient(90deg,transparent,#e8b23e,transparent);position:relative}",
      "#ao2 .dm-cizgi i{position:absolute;left:50%;top:-5px;width:10px;height:10px;margin-left:-5px;transform:rotate(45deg);border:2px solid #e8b23e;background:#2a1a0a}",
      "#ao2 .dm-vs{display:flex;align-items:center;justify-content:center;gap:8px;width:var(--bw);margin-bottom:10px}",
      "#ao2 .dm-kart{flex:1;display:flex;align-items:center;justify-content:space-around;gap:6px;padding:8px 14px;min-height:clamp(58px,15vw,78px);clip-path:polygon(7% 0,93% 0,100% 50%,93% 100%,7% 100%,0 50%);position:relative}",
      "#ao2 .dm-kart.sen{background:linear-gradient(180deg,#123a8a,#06163e);box-shadow:inset 0 0 0 2px #4ea0ff,inset 0 0 18px #2f7bff99}",
      "#ao2 .dm-kart.bot{background:linear-gradient(180deg,#8a1218,#3a0508);box-shadow:inset 0 0 0 2px #ff4a4a,inset 0 0 18px #ff2a2a99}",
      "#ao2 .dm-kart.sira.sen{box-shadow:inset 0 0 0 3px #8cc6ff,inset 0 0 26px #4ea0ff}#ao2 .dm-kart.sira.bot{box-shadow:inset 0 0 0 3px #ff8a8a,inset 0 0 26px #ff4a4a}",
      "#ao2 .dm-kart div{text-align:center;line-height:1}#ao2 .dm-kart small{display:block;font-weight:800;font-size:clamp(13px,3.8vw,17px)}#ao2 .dm-kart b{font-size:clamp(24px,7vw,34px);font-weight:900}",
      "#ao2 .dm-vsy{font:italic 900 clamp(24px,7vw,34px)/1 Georgia,serif;background:linear-gradient(180deg,#fff2a0,#e0a028 60%,#8a5410);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #3a1e04)}",
      "#ao2 .dm-cerceve{position:relative;width:var(--bw);padding:calc(var(--bw) * .045);border-radius:14px;background:linear-gradient(145deg,#fff0a0,#d8962a 25%,#8a520c 50%,#e8b040 75%,#7a4808);box-shadow:0 0 24px #ffb84a66,0 14px 34px #000c}",
      "#ao2 .dm-cerceve::before{content:\"\";position:absolute;inset:calc(var(--bw) * .012);border-radius:10px;background:repeating-linear-gradient(45deg,#8a0c10 0 6px,#5a0608 6px 9px,#b8862a 9px 10px,#5a0608 10px 13px);box-shadow:inset 0 0 0 2px #f0c04a}",
      "#ao2 .dm-kose{position:absolute;width:calc(var(--bw) * .08);height:calc(var(--bw) * .08);border:3px solid #fff0a0;z-index:2}",
      "#ao2 .dm-kose.k1{left:-3px;top:-3px;border-right:0;border-bottom:0;border-radius:10px 0 0 0}#ao2 .dm-kose.k2{right:-3px;top:-3px;border-left:0;border-bottom:0;border-radius:0 10px 0 0}#ao2 .dm-kose.k3{left:-3px;bottom:-3px;border-right:0;border-top:0;border-radius:0 0 0 10px}#ao2 .dm-kose.k4{right:-3px;bottom:-3px;border-left:0;border-top:0;border-radius:0 0 10px 0}",
      "#ao2 .dm-elmas{position:absolute;width:calc(var(--bw) * .045);height:calc(var(--bw) * .045);transform:rotate(45deg);background:radial-gradient(circle at 35% 35%,#ff9a8a,#d0141c 55%,#5a0408);border:2px solid #ffe08a;z-index:2;box-shadow:0 0 8px #ff3a3a}",
      "#ao2 .dm-elmas.e1{left:50%;top:calc(var(--bw) * -.012);margin-left:calc(var(--bw) * -.0225)}#ao2 .dm-elmas.e2{left:50%;bottom:calc(var(--bw) * -.012);margin-left:calc(var(--bw) * -.0225)}#ao2 .dm-elmas.e3{top:50%;left:calc(var(--bw) * -.012);margin-top:calc(var(--bw) * -.0225)}#ao2 .dm-elmas.e4{top:50%;right:calc(var(--bw) * -.012);margin-top:calc(var(--bw) * -.0225)}",
      "#ao2 .dm-tah{position:relative;display:grid;grid-template-columns:repeat(8,1fr);aspect-ratio:1;border:2px solid #f0c04a;box-shadow:0 0 0 2px #5a3006,inset 0 0 20px #0008}",
      "#ao2 .dm-tah button{position:relative;border:0;padding:0;aspect-ratio:1;display:grid;place-items:center}",
      "#ao2 .dm-tah .a{background:repeating-linear-gradient(100deg,#0000 0 7px,#c8935422 7px 9px),radial-gradient(ellipse at 40% 30%,#ffe9bf,#e9c48a 70%,#d8ab6c)}",
      "#ao2 .dm-tah .k{background:repeating-linear-gradient(80deg,#0000 0 6px,#3a140620 6px 8px),radial-gradient(ellipse at 45% 35%,#a5562a,#7c3816 70%,#5e2810)}",
      "#ao2 .dm-tah .sec1,#ao2 .dm-tah .hed{box-shadow:inset 0 0 0 3px #3aa0ff,inset 0 0 14px #3a8cff,0 0 14px #3a8cffcc;z-index:1}",
      "#ao2 .dm-tah .sec1{animation:dmNabiz 1.1s ease-in-out infinite}",
      "#ao2 .dm-tah .hed::after{content:\"\";position:absolute;inset:0;background:#2f7bff2a}",
      "#ao2 .dm-tah .son{box-shadow:inset 0 0 0 2px #ffd25a88}",
      "#ao2 .dm-tah .zor{box-shadow:inset 0 0 0 2px #ffd25a,inset 0 0 10px #ffb02a}",
      "@keyframes dmNabiz{50%{box-shadow:inset 0 0 0 3px #8cc8ff,inset 0 0 20px #3a8cff,0 0 22px #3a8cff}}",
      "#ao2 .dm-tas{position:relative;width:84%;height:84%;border-radius:50%;display:grid;place-items:center;transition:transform .15s}",
      "#ao2 .dm-tas.w{background:radial-gradient(circle at 50% 44%,#fffdf6 0 40%,#e8dcc4 41% 44%,#fffaf0 45% 58%,#e4d6bc 59% 64%,#f8f0e0 65%,#cbb894 100%);box-shadow:0 4px 0 #a89470,0 6px 8px #0009,inset 0 -2px 3px #0002}",
      "#ao2 .dm-tas.b{background:radial-gradient(circle at 50% 44%,#b0582c 0 40%,#6a2a10 41% 44%,#a44e24 45% 58%,#5e240c 59% 64%,#9a4620 65%,#4a1a06 100%);box-shadow:0 4px 0 #3a1404,0 6px 8px #0009,inset 0 2px 3px #ffffff30}",
      "#ao2 .dm-tas.dama b{font-size:clamp(14px,calc(var(--bw) * .055),30px);color:#f6c54a;text-shadow:0 1px 0 #5a3006,0 0 6px #ffcf5a}",
      "#ao2 .dm-tah .sec1 .dm-tas{transform:translateY(-3px) scale(1.04)}",
      "#ao2 .dm-tas.kucuk{width:clamp(42px,12vw,62px);height:clamp(34px,10vw,50px);flex:none}",
      "#ao2 .dm-msg{min-height:22px;margin:10px 12px 0;text-align:center;font-weight:800;font-size:clamp(13px,3.8vw,16px);color:#ffe9b0;text-shadow:0 2px 4px #000}",
      "#ao2 .dm-alt-bar{margin-top:auto;display:flex;align-items:center;justify-content:center;gap:8px;width:min(98vw,600px);padding:10px 8px calc(env(safe-area-inset-bottom) + 18px)}",
      "#ao2 .dm-btn{border:0;white-space:nowrap;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-weight:900;color:#fff;text-shadow:0 2px 2px #000a;filter:drop-shadow(0 5px 8px #000c)}",
      "#ao2 .dm-btn svg{width:clamp(22px,6vw,30px);height:clamp(22px,6vw,30px);fill:#f6c54a;color:#f6c54a}",
      "#ao2 .dm-btn.yan{flex:1;max-width:170px;min-height:clamp(64px,17vw,80px);border-radius:20px;background:linear-gradient(180deg,#2a1a0c,#120904);box-shadow:inset 0 0 0 2px #e8b23e,inset 0 0 0 4px #3a2208;font-size:clamp(14px,4vw,18px)}",
      "#ao2 .dm-btn.yan small{font-size:11px;color:#f6c54a;font-weight:800}",
      "#ao2 .dm-btn.yan:disabled{opacity:.5}",
      "#ao2 .dm-btn.yeni{flex:1.5;max-width:270px;min-height:clamp(70px,19vw,88px);flex-direction:row;gap:10px;font-size:clamp(20px,6vw,28px);clip-path:polygon(8% 0,92% 0,100% 50%,92% 100%,8% 100%,0 50%);background:linear-gradient(180deg,#e83a30,#a0141a 55%,#6a0a0e);box-shadow:inset 0 0 0 3px #f6c54a,inset 0 0 0 6px #6a0a0e,inset 0 0 24px #ff6a4a}",
      "#ao2 .dm-btn.yeni svg{width:clamp(28px,8vw,40px);height:clamp(28px,8vw,40px);filter:drop-shadow(0 2px 0 #6a3a06)}",
      "#ao2 .dm-btn:active{transform:scale(.96)}",
      "#ao2 .dm-perde{position:absolute;inset:0;z-index:5;background:#000a;display:grid;place-items:center;padding:20px}",
      "#ao2 .dm-pen{width:min(92vw,380px);padding:20px;border-radius:20px;background:linear-gradient(180deg,#2a1a0c,#120904);box-shadow:inset 0 0 0 2px #e8b23e,0 20px 40px #000;display:flex;flex-direction:column;gap:12px;color:#f3e2b8}",
      "#ao2 .dm-pen h3{margin:0;text-align:center;font:900 24px Georgia,serif;color:#f6c54a}",
      "#ao2 .dm-pen ul{margin:0;padding-left:20px;line-height:1.45}#ao2 .dm-pen p{margin:0;text-align:center;font-weight:800}",
      "#ao2 .dm-ist{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}#ao2 .dm-ist b{display:block;font-size:30px;color:#fff}#ao2 .dm-ist small{font-weight:800}",
      "#ao2 .dm-pbt{padding:12px;border-radius:14px;border:0;background:linear-gradient(180deg,#3a2410,#1e1006);box-shadow:inset 0 0 0 2px #b8862a;font-weight:900}",
      "#ao2 .dm-pbt.kapa{background:linear-gradient(180deg,#e83a30,#8a0c10);box-shadow:inset 0 0 0 2px #f6c54a}",
      "@media (min-aspect-ratio:1/1){#ao2.dama{--bw:min(52vw,calc(100dvh - 80px),620px);display:grid!important;grid-template-columns:minmax(0,1fr) var(--bw);grid-template-rows:auto auto auto auto auto auto 1fr;column-gap:3vw;justify-items:center;align-content:start;padding:0 3vw}#ao2.dama>*{grid-column:1}#ao2 .dm-ust{grid-column:1/3;max-width:none;padding-bottom:4px}#ao2 .dm-cerceve{grid-column:2;grid-row:2/8;align-self:start}#ao2 .dm-vs{width:100%;max-width:420px}#ao2 .dm-ad{font-size:min(9vw,15vh,80px)}#ao2 .dm-tac{width:min(10vw,15vh,90px)}#ao2 .dm-bas{margin-top:-40px}#ao2 .dm-alt-bar{width:100%;margin-top:6px;padding-bottom:calc(env(safe-area-inset-bottom) + 10px)}#ao2 .dm-defne{left:calc(50% - min(26vw,200px))}#ao2 .dm-defne.sag{right:calc(50% - min(26vw,200px))}#ao2 .dm-btn.yeni{font-size:min(2.6vw,22px)}#ao2 .dm-btn.yan,#ao2 .dm-btn.yeni{min-height:64px}}",
      "#ao2 .kalp{color:#ff4a5c;font-size:22px;letter-spacing:2px}",
      "#ao2 [data-a=d],#ao2 [data-a=s]{touch-action:none}#ao2 .ao-tut>*{opacity:.25}#ao2 .ao-hedef{box-shadow:inset 0 0 0 4px #ffd34d!important}",
      "#ao2 .ao-ucan{position:fixed;left:0;top:0;z-index:100300;pointer-events:none;display:flex;align-items:center;justify-content:center;transform:translate(-50%,-62%) scale(1.18);filter:drop-shadow(0 8px 8px #0008)}#ao2 .ao-ucan>*{width:100%;height:100%;display:flex;align-items:center;justify-content:center}"
    ].join("\n");
    document.head.appendChild(st);
  }
  function kur() {
    css();
    if (!root) { root = document.createElement("div"); root.id = "ao2"; document.body.appendChild(root); root.addEventListener("click", tik); }
    root.style.display = "flex";
  }
  function kapat() {
    var masa = id === "checkers" || id === "satranc";
    if (root) { root.style.display = "none"; root.className = ""; } id = ""; s = null; /* sahip 2026-12-16: .dama sınıfı display:grid!important ile Dama'yı kapanmaz bırakıyordu; sonra açılan masa oyunlarının üstünde kalıyordu */
    try { if (old && old.kapat) old.kapat(); } catch (e) {}
    try { if (masa && W.ArenaDunyayaDon) W.ArenaDunyayaDon(); } catch (e) {}
  }
  function ciz(govde) {
    var b = BILGI[id];
    root.innerHTML = '<div class="h"><button class="geri" data-a="kapat" aria-label="Geri">←</button><div><b>' + b.ad + "</b><small>" + b.alt + '</small></div><span></span></div><div class="g">' + govde + "</div>";
  }
  // sahip 2026-12-16 "Damada taşları tutup sürükleme olsun. Satrançta da.": taş parmakla tutulup gideceği kareye bırakılır.
  // Dokun-dokun yöntemi de çalışmaya devam eder (sürükleme aynı EYLEM'i iki kez çağırır: önce seç, sonra hedef).
  var tsur = null, tsurYut = 0;
  function tasHucre(x, y) { var el = document.elementFromPoint(x, y), c = el && el.closest && el.closest('[data-a="d"],[data-a="s"]'); return c && root.contains(c) ? c : null; }
  function tasBas(e) {
    if ((id !== "checkers" && id !== "satranc") || !s || s.bitti) return;
    var c = e.target.closest('[data-a="d"],[data-a="s"]'); if (!c || !root.contains(c) || !c.firstElementChild) return;
    tsur = { a: c.dataset.a, i: Number(c.dataset.i), x: e.clientX, y: e.clientY, html: c.innerHTML, w: c.getBoundingClientRect().width, el: null, hed: null, pid: e.pointerId };
  }
  function tasTasi(e) {
    var d = tsur; if (!d || e.pointerId !== d.pid) return;
    if (!d.el) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
      EYLEM[id](d.a, d.i);
      if (!s || s.sec !== d.i) { tsur = null; return; }
      var f = document.createElement("div"); f.className = "ao-ucan " + (id === "checkers" ? "dama-u" : "sz-u"); f.innerHTML = d.html;
      f.style.width = f.style.height = d.w + "px"; root.appendChild(f); d.el = f;
      var kay = root.querySelector('[data-a="' + d.a + '"][data-i="' + d.i + '"]'); if (kay) kay.classList.add("ao-tut");
    }
    e.preventDefault();
    d.el.style.left = e.clientX + "px"; d.el.style.top = e.clientY + "px";
    var h = tasHucre(e.clientX, e.clientY);
    if (h !== d.hed) { if (d.hed) d.hed.classList.remove("ao-hedef"); d.hed = h; if (h && Number(h.dataset.i) !== d.i) h.classList.add("ao-hedef"); }
  }
  function tasBirak(e) {
    var d = tsur; if (!d || (e && e.pointerId !== d.pid)) return; tsur = null;
    if (!d.el) return;
    d.el.remove(); tsurYut = Date.now();
    var h = e && e.type === "pointerup" ? tasHucre(e.clientX, e.clientY) : null, j = h ? Number(h.dataset.i) : -1;
    if (h && j !== d.i && s && s.sec === d.i) { EYLEM[id](d.a, j); }
    if (s && s.sec === d.i) { var kay = root && root.querySelector('[data-a="' + d.a + '"][data-i="' + d.i + '"]'); if (kay) kay.classList.remove("ao-tut"); if (d.hed) d.hed.classList.remove("ao-hedef"); }
  }
  document.addEventListener("pointerdown", function (e) { if (root && root.contains(e.target)) tasBas(e); }, true);
  document.addEventListener("pointermove", tasTasi, { passive: false });
  document.addEventListener("pointerup", tasBirak);
  document.addEventListener("pointercancel", tasBirak);
  function tik(e) {
    if (Date.now() - tsurYut < 400) return;
    var t = e.target.closest("[data-a]"); if (!t || !root.contains(t)) return;
    var a = t.dataset.a, i = Number(t.dataset.i);
    if (a === "kapat") { kapat(); return; }
    var f = EYLEM[id]; if (f) f(a, i, t, e);
  }

  // ---------------------------------------------------------------- Dama arayüzü (sahip 2026-12-02: gece göl manzaralı altın tasarım)
  var DZ = ["", "Kolay", "Orta", "Zor"], DZD = [0, 1, 3, 5];
  function dmOku(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } }
  function dmYaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function damaYeni() { s = { b: TD.yeni(), sira: "w", sec: -1, son: [], bitti: false, gec: [], zor: dmOku("arena_dama_zor", 2), ipucu: dmOku("arena_dama_ipucu", true), pen: "", msg: "Sen beyazsın. Alma zorunlu, en çok alan hamle seçilir." }; }
  function damaBitir(kazandi) {
    s.bitti = true; s.msg = kazandi ? "🏆 Kazandın!" : "Bot kazandı.";
    var st = dmOku("arena_dama_stat", { o: 0, k: 0, y: 0 }); st.o++; if (kazandi) st.k++; else st.y++; dmYaz("arena_dama_stat", st);
  }
  var DM_IK = {
    geri: '<svg viewBox="0 0 24 24"><path d="M20 12H6m6-7-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    stat: '<svg viewBox="0 0 24 24"><rect x="3" y="14" width="4" height="7" rx="1"/><rect x="10" y="9" width="4" height="12" rx="1"/><rect x="17" y="4" width="4" height="17" rx="1"/></svg>',
    soru: '<svg viewBox="0 0 24 24"><text x="12" y="19" text-anchor="middle" font-size="19" font-weight="900" font-family="Arial">?</text></svg>',
    ayar: '<svg viewBox="0 0 24 24"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm9 5v-3l-2.3-.5a7 7 0 0 0-.8-1.9l1.3-2-2.1-2.1-2 1.3a7 7 0 0 0-1.9-.8L12.7 2h-3l-.5 2.3a7 7 0 0 0-1.9.8l-2-1.3-2.1 2.1 1.3 2a7 7 0 0 0-.8 1.9L1.5 10.5v3l2.3.5c.2.7.4 1.3.8 1.9l-1.3 2 2.1 2.1 2-1.3c.6.4 1.2.6 1.9.8l.5 2.3h3l.5-2.3c.7-.2 1.3-.4 1.9-.8l2 1.3 2.1-2.1-1.3-2c.4-.6.6-1.2.8-1.9Z" fill-rule="evenodd"/></svg>',
    don: '<svg viewBox="0 0 24 24"><path d="M5 9a8 8 0 1 1 1.5 9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M2 4v6h6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    oyna: '<svg viewBox="0 0 24 24"><path d="M6 3.5v17l14-8.5z"/></svg>'
  };
  function dmDefne(sag) {
    var h = '<svg class="dm-defne' + (sag ? " sag" : "") + '" viewBox="0 0 60 120"><defs><linearGradient id="dmAl' + (sag ? 2 : 1) + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#e0a630"/><stop offset="1" stop-color="#8a5a10"/></linearGradient></defs><path d="M48 112C16 92 8 56 26 8" fill="none" stroke="url(#dmAl' + (sag ? 2 : 1) + ')" stroke-width="3"/>';
    for (var k = 0; k < 7; k++) { var t = k / 7, x = 46 - 30 * Math.sin(t * 2.2) , y = 108 - t * 100, a = -40 - t * 60; h += '<ellipse cx="' + (x - 7).toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="9" ry="3.6" transform="rotate(' + a.toFixed(0) + " " + (x - 7).toFixed(1) + " " + y.toFixed(1) + ')" fill="url(#dmAl' + (sag ? 2 : 1) + ')"/><ellipse cx="' + (x + 6).toFixed(1) + '" cy="' + (y - 4).toFixed(1) + '" rx="8" ry="3.2" transform="rotate(' + (a + 75).toFixed(0) + " " + (x + 6).toFixed(1) + " " + (y - 4).toFixed(1) + ')" fill="url(#dmAl' + (sag ? 2 : 1) + ')"/>'; }
    return h + "</svg>";
  }
  var DM_SAHNE = '<div class="dm-sahne" aria-hidden="true"><i class="dm-yildiz"></i><i class="dm-ay"></i>' +
    '<svg class="dm-dag" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 120V70l40-30 30 18 45-48 40 40 28-14 50 44 20-8V120Z" fill="#1b2f55"/><path d="M85 10l-14 20 9-3 6 8 8-12zM40 40l-10 10 7-1z" fill="#c9d6ee" opacity=".75"/><path d="M0 120V92l60-14 50 10 60-6 60 12V120Z" fill="#0c1a36"/></svg>' +
    '<svg class="dm-kale" viewBox="0 0 200 170" preserveAspectRatio="xMaxYMax meet"><path d="M150 8v54" stroke="#ccc" stroke-width="2"/><path d="M151 9c12-4 22 4 36 0v24c-14 4-24-4-36 0z" fill="#e30a17"/><circle cx="165" cy="21" r="6" fill="#fff"/><circle cx="167" cy="21" r="4.8" fill="#e30a17"/><path d="m173 21 4-1.4-2.5 3.4v-4l2.5 3.4z" fill="#fff"/>' +
    '<path d="M20 170V110l20-8 10 6V86h10v-6h8v6h8v-6h8v6h8v-6h8v6h10v22l12-6 14 6V60h8v-6h7v6h7v-6h7v6h8v110z" fill="#2a1d14"/><path d="M0 170c30-40 80-50 120-40s60-10 80-20v60z" fill="#121a24"/>' +
    '<g fill="#ffcf5a"><rect x="70" y="96" width="4" height="7"/><rect x="88" y="100" width="4" height="7"/><rect x="146" y="72" width="4" height="7"/><rect x="164" y="72" width="4" height="7"/><rect x="155" y="92" width="4" height="7"/><rect x="40" y="118" width="4" height="6"/><rect x="110" y="120" width="4" height="6"/><rect x="176" y="104" width="4" height="7"/></g></svg>' +
    '<i class="dm-gol"></i><i class="dm-yansima"></i><i class="dm-hali"></i><i class="dm-fener"></i></div>';
  function dmTas(p, k) { return '<span class="dm-tas ' + TD.renk(p) + (p === "W" || p === "B" ? " dama" : "") + (k ? " " + k : "") + '">' + (p === "W" || p === "B" ? "<b>♛</b>" : "") + "</span>"; }
  function damaCiz() {
    var ms = s.bitti || s.sira !== "w" ? [] : TD.hamleler(s.b, "w"), oynar = {}, hedef = {};
    ms.forEach(function (m) { oynar[m.yol[0]] = 1; if (m.yol[0] === s.sec) hedef[m.yol[m.yol.length - 1]] = 1; });
    var nw = s.b.filter(function (p) { return TD.renk(p) === "w"; }).length, nb = s.b.filter(function (p) { return TD.renk(p) === "b"; }).length;
    var h = DM_SAHNE + '<div class="dm-ust"><button class="dm-okt" data-a="kapat" aria-label="Geri">' + DM_IK.geri + '</button><span></span>' +
      '<button class="dm-okt" data-a="pen" data-i="1" aria-label="İstatistik">' + DM_IK.stat + '</button><button class="dm-okt" data-a="pen" data-i="2" aria-label="Kurallar">' + DM_IK.soru + '</button><button class="dm-okt" data-a="pen" data-i="3" aria-label="Ayarlar">' + DM_IK.ayar + "</button></div>" +
      '<div class="dm-bas">' + dmDefne(0) + dmDefne(1) + '<svg class="dm-tac" viewBox="0 0 100 52"><defs><linearGradient id="dmTc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset=".55" stop-color="#f0b43a"/><stop offset="1" stop-color="#9a6010"/></linearGradient></defs><path d="M10 44 4 14l22 16L50 4l24 26 22-16-6 30z" fill="url(#dmTc)" stroke="#6b3e06" stroke-width="1.5"/><rect x="10" y="42" width="80" height="8" rx="2" fill="url(#dmTc)" stroke="#6b3e06" stroke-width="1.5"/><circle cx="50" cy="4" r="4" fill="#fff3b0"/><circle cx="4" cy="14" r="3.5" fill="#fff3b0"/><circle cx="96" cy="14" r="3.5" fill="#fff3b0"/><path d="m50 24 6 8-6 8-6-8z" fill="#e3242b"/><circle cx="28" cy="36" r="3" fill="#2f7bff"/><circle cx="72" cy="36" r="3" fill="#2f7bff"/></svg>' +
      '<div class="dm-ad">DAMA</div><div class="dm-serit">☪ TÜRK DAMASI ☪</div></div><div class="dm-alt">Taşlar düz ve yana gider.</div><div class="dm-cizgi"><i></i></div>' +
      '<div class="dm-vs"><div class="dm-kart sen' + (s.sira === "w" && !s.bitti ? " sira" : "") + '">' + dmTas("w", "kucuk") + "<div><small>Sen</small><b>" + nw + '</b></div></div><b class="dm-vsy">VS</b><div class="dm-kart bot' + (s.sira === "b" && !s.bitti ? " sira" : "") + '">' + dmTas("b", "kucuk") + "<div><small>Bot</small><b>" + nb + "</b></div></div></div>" +
      '<div class="dm-cerceve"><i class="dm-kose k1"></i><i class="dm-kose k2"></i><i class="dm-kose k3"></i><i class="dm-kose k4"></i><i class="dm-elmas e1"></i><i class="dm-elmas e2"></i><i class="dm-elmas e3"></i><i class="dm-elmas e4"></i><div class="dm-tah">';
    for (var i = 0; i < 64; i++) {
      var p = s.b[i], r = i >> 3, c = i & 7, cls = (r + c) % 2 ? "k" : "a";
      if (i === s.sec) cls += " sec1"; if (hedef[i] && s.ipucu) cls += " hed"; else if (hedef[i]) cls += " hedg"; if (s.son.indexOf(i) >= 0 && i !== s.sec) cls += " son"; if (s.ipucu && s.sec < 0 && oynar[i] && ms[0] && ms[0].al.length) cls += " zor";
      h += '<button class="' + cls + '" data-a="d" data-i="' + i + '">' + (p === "." ? "" : dmTas(p)) + "</button>";
    }
    h += '</div></div><div class="dm-msg">' + s.msg + '</div><div class="dm-alt-bar"><button class="dm-btn yan" data-a="geri"' + (s.gec.length && s.sira === "w" ? "" : " disabled") + ">" + DM_IK.don + '<span>Geri Al</span></button><button class="dm-btn yeni" data-a="yeni">' + DM_IK.oyna + '<span>Yeni Oyun</span></button><button class="dm-btn yan" data-a="zorluk">' + DM_IK.stat + "<span>Zorluk</span><small>" + DZ[s.zor] + "</small></button></div>";
    if (s.pen) h += damaPencere();
    root.innerHTML = h;
  }
  function damaPencere() {
    var ic = "";
    if (s.pen === "1") {
      var st = dmOku("arena_dama_stat", { o: 0, k: 0, y: 0 });
      ic = "<h3>İstatistik</h3><div class=\"dm-ist\"><div><b>" + st.o + "</b><small>Oyun</small></div><div><b>" + st.k + "</b><small>Galibiyet</small></div><div><b>" + st.y + "</b><small>Mağlubiyet</small></div></div><p>Kazanma oranı: %" + (st.o ? Math.round(st.k * 100 / st.o) : 0) + '</p><button class="dm-pbt" data-a="sifir">Sıfırla</button>';
    } else if (s.pen === "2") {
      ic = "<h3>Türk Daması</h3><ul><li>Taşlar ileri ve yana birer kare gider; geri ve çapraz gidilmez.</li><li>Rakip taşın üstünden atlayarak alınır; alma zorunludur, en çok taş alan hamle oynanır.</li><li>Son sıraya ulaşan taş <b>dama</b> olur; dama düz çizgide istediği kadar gider ve alır.</li><li>Rakibin taşı ya da hamlesi kalmazsa oyun biter.</li></ul>";
    } else {
      ic = '<h3>Ayarlar</h3><button class="dm-pbt" data-a="ipucu">Hamle ipuçları: ' + (s.ipucu ? "Açık" : "Kapalı") + '</button><button class="dm-pbt" data-a="zorluk">Zorluk: ' + DZ[s.zor] + "</button>";
    }
    return '<div class="dm-perde" data-a="kpen"><div class="dm-pen" data-a="ic">' + ic + '<button class="dm-pbt kapa" data-a="kpen">Kapat</button></div></div>';
  }
  function damaBot() {
    setTimeout(function () {
      if (id !== "checkers" || !s || s.bitti || s.sira !== "b") return;
      var m = TD.bot(s.b, "b", DZD[s.zor] || 3);
      if (!m) { damaBitir(true); damaCiz(); return; }
      s.b = TD.oyna(s.b, m); s.son = m.yol.concat(m.al); s.sira = "w";
      if (!TD.hamleler(s.b, "w").length) damaBitir(false); else s.msg = m.al.length ? "Bot " + m.al.length + " taş aldı. Sıra sende." : "Sıra sende.";
      damaCiz();
    }, 500);
  }
  var EYLEM = {};
  EYLEM.checkers = function (a, i, t, e) {
    if (a === "ic") return;
    if (a === "kpen") { if (e && e.target.closest(".dm-pen") && !t.classList.contains("kapa")) return; s.pen = ""; damaCiz(); return; }
    if (a === "pen") { s.pen = String(i); damaCiz(); return; }
    if (a === "sifir") { dmYaz("arena_dama_stat", { o: 0, k: 0, y: 0 }); damaCiz(); return; }
    if (a === "ipucu") { s.ipucu = !s.ipucu; dmYaz("arena_dama_ipucu", s.ipucu); damaCiz(); return; }
    if (a === "zorluk") { s.zor = s.zor % 3 + 1; dmYaz("arena_dama_zor", s.zor); s.msg = "Zorluk: " + DZ[s.zor] + "."; damaCiz(); return; }
    if (a === "yeni") { var z = s.zor; damaYeni(); s.zor = z; damaCiz(); return; }
    if (a === "geri") {
      if (!s.gec.length || s.sira !== "w") return;
      var g = s.gec.pop(); s.b = g.b; s.son = g.son; s.sec = -1; s.bitti = false; s.msg = "Hamle geri alındı."; damaCiz(); return;
    }
    if (a !== "d" || s.bitti || s.sira !== "w") return;
    var ms = TD.hamleler(s.b, "w");
    if (s.sec >= 0) {
      var m = ms.filter(function (x) { return x.yol[0] === s.sec && x.yol[x.yol.length - 1] === i; })[0];
      if (m) {
        s.gec.push({ b: s.b, son: s.son }); if (s.gec.length > 60) s.gec.shift();
        s.b = TD.oyna(s.b, m); s.son = m.yol.concat(m.al); s.sec = -1; s.sira = "b";
        if (!TD.hamleler(s.b, "b").length) damaBitir(true); else { s.msg = m.al.length ? m.al.length + " taş aldın! Bot düşünüyor…" : "Bot düşünüyor…"; damaBot(); }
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
  // sahip 2026-12-16 "yatay ekran olsun, kağıtlar daha güzel olsun": yatay düzen (solda deste, ortada 7 sütun,
  // sağda 4 temel), boyutlar ekrana göre JS ile hesaplanır; kartlar köşe değeri + ortada büyük simge, resimli kartlar çerçeveli.
  var SLY = ["", "", "", "", "", "", "", "", "", "", "♞", "♛", "♚"];
  function kartH(k, ek) {
    if (!k.a) return '<button class="sk sk-arka" ' + (ek || "") + '><i></i></button>';
    var r = RENK[k.s], d = DEG[k.v - 1], rs = k.s === 1 || k.s === 2 ? " r" : "";
    var orta = k.v > 10 ? '<span class="sk-resim"><b>' + d + '</b><em>' + SLY[k.v - 1] + '</em><u>' + r + '</u></span>' : k.v === 1 ? '<span class="sk-as">' + r + '</span>' : '<span class="sk-orta">' + r + '</span>';
    return '<button class="sk' + rs + '" ' + (ek || "") + '><span class="sk-k"><b>' + d + '</b><i>' + r + '</i></span>' + orta + '<span class="sk-k sk-alt"><b>' + d + '</b><i>' + r + '</i></span></button>';
  }
  function slYeni() { s = { st: SL.yeni(), gecmis: [], msg: "Karta dokun: uygun yere kendisi gider." }; slYatay(); }
  function slKayit() { s.gecmis.push(JSON.stringify(s.st)); if (s.gecmis.length > 60) s.gecmis.shift(); }
  function slYonEk() { try { var C = W.Capacitor; if (!C) return null; var p = C.Plugins && C.Plugins.ScreenOrientation; if (!p && typeof C.registerPlugin === "function") p = C.registerPlugin("ScreenOrientation"); return p || null; } catch (e) { return null; } }
  function slYatay() { var p = slYonEk(); try { if (p && p.lock) { p.lock({ orientation: "landscape" }).catch(function () {}); return; } } catch (e) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {}); } catch (e) {} }
  var slBoyT = 0;
  W.addEventListener("resize", function () { if (id !== "solitaire" || !s || !s.st) return; clearTimeout(slBoyT); slBoyT = setTimeout(function () { if (id === "solitaire" && s && s.st) slCiz(); }, 120); });
  function slCiz() {
    var st = s.st, vw = W.innerWidth, vh = W.innerHeight;
    var ust = 44, pad = 8, gap = Math.max(5, Math.round(vw * 0.008));
    var alanH = vh - ust - pad * 2;
    // 10 kart genişliği: 1 deste sütunu + 7 sütun + 2 temel sütunu
    var cw = Math.floor(Math.min((vw - pad * 2 - 40 - gap * 11) / 10, (alanH - gap) / 2.8, 150));
    if (vh > vw) cw = Math.floor(Math.min((vw - pad * 2 - gap * 9) / 10, 90));
    var ch = Math.round(cw * 1.4), fs = Math.max(11, Math.round(cw * 0.25));
    var temel = st.temel.reduce(function (t, x) { return t + x.length; }, 0);
    var h = '<div class="sl2" style="--cw:' + cw + "px;--ch:" + ch + "px;--fs:" + fs + "px;--gap:" + gap + 'px">';
    h += '<div class="sl2-ust"><button class="sl2-btn" data-a="kapat" aria-label="Geri">←</button><b class="sl2-ad">♠ Solitaire</b><span class="sl2-cip">Hamle <b>' + st.hamle + '</b></span><span class="sl2-cip">Temel <b>' + temel + "/52</b></span><span class=\"sl2-msg\">" + (s.msg || "") + '</span><button class="sl2-btn sl2-gen" data-a="geri">↶ Geri al</button><button class="sl2-btn sl2-gen sl2-yeni" data-a="yeni">▶ Yeni oyun</button></div>';
    h += '<div class="sl2-masa"><div class="sl2-sol">';
    h += st.deste.length ? '<div class="sl2-yer">' + kartH({ a: 0 }, 'data-a="cek"') + '<small>' + st.deste.length + "</small></div>" : '<button class="sl2-bos sl2-don" data-a="cek">↻</button>';
    h += st.acik.length ? kartH(st.acik[st.acik.length - 1], 'data-a="acik"') : '<div class="sl2-bos"></div>';
    h += '</div><div class="sl2-tab">';
    var kalan = alanH - ch;
    st.tab.forEach(function (sut, c) {
      var kap = 0, ac = 0; sut.forEach(function (k) { if (k.a) ac++; else kap++; });
      var dk = Math.round(cw * 0.12), da = Math.round(cw * 0.34);
      var top = kap * dk + Math.max(0, ac - 1) * da;
      if (top > kalan && ac > 1) da = Math.max(Math.round(fs * 1.05), Math.floor((kalan - kap * dk) / (ac - 1)));
      var y = 0, ic = "";
      sut.forEach(function (k, i) { ic += kartH(k, 'data-a="tab" data-i="' + c + '" data-k="' + i + '" style="top:' + y + 'px;z-index:' + (i + 1) + '"'); y += k.a ? da : dk; });
      h += '<div class="sl2-sut" data-c="' + c + '">' + (sut.length ? ic : '<button class="sl2-bos" data-a="tab" data-i="' + c + '" data-k="0">K</button>') + "</div>";
    });
    h += '</div><div class="sl2-sag">';
    for (var t = 0; t < 4; t++) { var tt = st.temel[t]; h += tt.length ? kartH(tt[tt.length - 1], 'data-a="temel" data-i="' + t + '"') : '<div class="sl2-bos sl2-temel' + (t === 1 || t === 2 ? " r" : "") + '">' + RENK[t] + "</div>"; }
    h += "</div></div></div>";
    root.innerHTML = h;
    slSurKur();
  }
  // Sürükle-bırak (sahip 2026-12-16): açık karta basıp sürükle; parmağın altındaki sütuna ya da temel alanına bırakılır.
  // Kısa dokunuş eskisi gibi otomatik taşır (click). Sürüklemeden sonra gelen click yutulur.
  var slSur = null, slYut = 0, slSurVar = false;
  function slSurKur() {
    if (slSurVar || !root) return; slSurVar = true;
    root.addEventListener("pointerdown", function (e) {
      if (id !== "solitaire" || !s || !s.st || e.button > 0) return;
      var k = e.target.closest && e.target.closest(".sk"); if (!k || k.classList.contains("sk-arka") || !root.contains(k)) return;
      var a = k.dataset.a; if (a !== "acik" && a !== "temel" && a !== "tab") return;
      slSur = { el: k, a: a, i: Number(k.dataset.i), k: Number(k.dataset.k), x: e.clientX, y: e.clientY, pid: e.pointerId, ucan: null };
    }, true);
    root.addEventListener("pointermove", function (e) {
      if (!slSur || e.pointerId !== slSur.pid) return;
      var dx = e.clientX - slSur.x, dy = e.clientY - slSur.y;
      if (!slSur.ucan) {
        if (dx * dx + dy * dy < 64) return;
        var els = [slSur.el];
        if (slSur.a === "tab") els = Array.prototype.filter.call(root.querySelectorAll('.sl2-sut[data-c="' + slSur.i + '"] .sk'), function (x) { return Number(x.dataset.k) >= slSur.k; });
        var r0 = slSur.el.getBoundingClientRect(), u = document.createElement("div");
        u.className = "sl2-ucan"; u.style.left = r0.left + "px"; u.style.top = r0.top + "px";
        els.forEach(function (x) { var r = x.getBoundingClientRect(), c = x.cloneNode(true); c.style.position = "absolute"; c.style.left = "0px"; c.style.top = (r.top - r0.top) + "px"; c.style.zIndex = ""; u.appendChild(c); x.style.visibility = "hidden"; });
        root.querySelector(".sl2").appendChild(u); slSur.ucan = u; slSur.els = els;
        try { if (slSur.el.hasPointerCapture && slSur.el.hasPointerCapture(e.pointerId)) slSur.el.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      e.preventDefault();
      slSur.ucan.style.transform = "translate(" + dx + "px," + dy + "px)";
    }, { passive: false });
    function bitir(e) {
      if (!slSur || e.pointerId !== slSur.pid) return;
      var d = slSur; slSur = null; if (!d.ucan) return;
      slYut = Date.now();
      d.ucan.style.display = "none";
      var alt = document.elementFromPoint(e.clientX, e.clientY), hedef = null;
      d.ucan.remove(); d.els.forEach(function (x) { x.style.visibility = ""; });
      if (e.type === "pointerup" && alt && alt.closest) {
        var sut = alt.closest(".sl2-sut"), sag = alt.closest(".sl2-sag");
        if (sut) hedef = { yer: "tab", c: Number(sut.dataset.c) }; else if (sag) hedef = { yer: "temel" };
      }
      if (!hedef) return;
      var kay = d.a === "acik" ? { yer: "acik" } : d.a === "temel" ? { yer: "temel", s: d.i } : { yer: "tab", c: d.i, i: d.k };
      slKayit();
      if (SL.tasi(s.st, kay, hedef)) s.msg = SL.bitti(s.st) ? "🏆 Tebrikler! Tüm kartları yerleştirdin." : "";
      else { s.gecmis.pop(); s.msg = "Buraya konamaz."; }
      slCiz();
    }
    root.addEventListener("pointerup", bitir, true); root.addEventListener("pointercancel", bitir, true);
    root.addEventListener("click", function (e) { if (id === "solitaire" && Date.now() - slYut < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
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
  // Sahip 2026-12-15 ("böyle olsun, çalışsın"): 10×11 ahşap tahta, parçayı parmakla sürükleyip bırak (dokun-seç-dokun-koy da
  // çalışır), bırakılacak yer gölgeyle görünür, temizlenen sıralar parlar; Puan/Rekor kartları, mor "Yeni Oyun".
  var BW = BL.W, BH = BL.H;
  function blYeni() { s = { b: Array(BW * BH).fill(0), tep: [BL.parca(), BL.parca(), BL.parca()], sec: 0, puan: 0, rekor: Number(oku("arenaBlokRekor") || 0), bitti: false, sil: [], yeni: [], msg: "" }; }
  function oku(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function pBoy(p) { var R = 0, C = 0; p.forEach(function (x) { R = Math.max(R, x[0] + 1); C = Math.max(C, x[1] + 1); }); return [R, C]; }
  function miniP(p) { var z = pBoy(p), h = '<span class="mini" style="grid-template-columns:repeat(' + z[1] + ',var(--mk));grid-template-rows:repeat(' + z[0] + ',var(--mk))">'; for (var r = 0; r < z[0]; r++) for (var c = 0; c < z[1]; c++) h += '<i class="' + (p.some(function (x) { return x[0] === r && x[1] === c; }) ? "" : "b") + '"></i>'; return h + "</span>"; }
  var AB_KUP = '<span class="ab-kup" aria-hidden="true"><i class="k1"></i><i class="k2"></i><i class="k3"></i><i class="k4"></i></span>';
  function blCiz() {
    var h = '<div class="ab"><i class="ab-dek sol" aria-hidden="true"></i><i class="ab-dek sag" aria-hidden="true"></i>' +
      '<div class="ab-ust"><button class="ab-btn" data-a="kapat" aria-label="Geri"><svg viewBox="0 0 24 24"><path d="M20 12H6m6-7-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<div class="ab-baslik">' + AB_KUP + '<b><i class="y1">🌿</i>Ahşap Blok<i class="y2">🌿</i></b></div><button class="ab-btn" data-a="ayar" aria-label="Ayarlar">⚙</button></div>' +
      '<div class="ab-bilgi">Blokları yerleştir, satır ve sütunları temizle.</div>' +
      '<div class="ab-skor"><span class="p"><i>⭐</i><small>Puan</small><b>' + s.puan + '</b></span><span class="r"><i>🏆</i><small>Rekor</small><b>' + s.rekor + '</b></span></div>' +
      '<div class="ab-alan"><div class="blk2" style="grid-template-columns:repeat(' + BW + ',minmax(0,1fr));grid-template-rows:repeat(' + BH + ',minmax(0,1fr))">';
    for (var i = 0; i < BW * BH; i++) h += '<button class="' + (s.b[i] ? "d" : "") + (s.yeni.indexOf(i) >= 0 ? " yeni" : "") + (s.sil.indexOf(i) >= 0 ? " sil" : "") + '" data-a="k" data-i="' + i + '" aria-label="Kare"></button>';
    h += '</div></div><div class="ab-tep">' + s.tep.map(function (p, j) { return '<div class="ab-kutu' + (p && s.sec === j ? " on" : "") + (p && !BL.yerVar(s.b, p, BW, BH) ? " sigmaz" : "") + '">' + (p ? '<button data-a="p" data-i="' + j + '" aria-label="Parça">' + miniP(p) + "</button>" : "") + "</div>"; }).join("") + "</div>" +
      '<div class="ab-msg">' + (s.msg || "&nbsp;") + '</div><button class="ab-yeni" data-a="yeni"><svg viewBox="0 0 24 24"><path d="M6 3.5v17l14-8.5z" fill="currentColor"/></svg>Yeni Oyun</button>';
    if (s.ayar) h += '<div class="ab-pen"><div><b>Nasıl oynanır?</b><p>Alttaki parçalardan birini parmağınla tutup tahtaya sürükle ve bırak. İstersen önce parçaya, sonra tahtada sol üst köşesinin geleceği kareye dokun. Dolan satır ve sütunlar silinir; parçaların hiçbiri sığmazsa oyun biter.</p><button data-a="ayar">Kapat</button></div></div>';
    if (s.bitti) h += '<div class="ab-pen"><div><b>Yer kalmadı!</b><p>Puan: ' + s.puan + " · Rekor: " + s.rekor + '</p><button data-a="yeni">Yeni Oyun</button></div></div>';
    ciz(h + "</div>");
    s.yeni = []; s.sil = [];
  }
  function blKoy(j, r, c) {
    var p = s.tep[j]; if (!p || s.bitti) return false;
    if (!BL.sigar(s.b, p, r, c, BW, BH)) { s.msg = "Buraya sığmıyor."; blCiz(); return false; }
    var x = BL.koy(s.b, p, r, c, BW, BH); s.b = x.b; s.puan += x.puan; s.tep[j] = null; s.sil = x.sil;
    s.yeni = p.map(function (q) { return (r + q[0]) * BW + c + q[1]; }).filter(function (k) { return x.sil.indexOf(k) < 0; });
    s.msg = x.silinen ? (x.silinen > 1 ? "Kombo! " : "Harika! ") + x.silinen + " sıra temizlendi." : "";
    if (!s.tep.some(Boolean)) s.tep = [BL.parca(), BL.parca(), BL.parca()];
    s.sec = s.tep.findIndex(Boolean);
    if (s.puan > s.rekor) { s.rekor = s.puan; yaz("arenaBlokRekor", String(s.puan)); }
    if (!s.tep.some(function (q) { return q && BL.yerVar(s.b, q, BW, BH); })) { s.bitti = true; s.msg = "Yer kalmadı! Puan: " + s.puan; }
    try { if (navigator.vibrate) navigator.vibrate(x.silinen ? 30 : 10); } catch (e) {}
    blCiz(); return true;
  }
  EYLEM.blokbulmaca = function (a, i) {
    if (a === "yeni") { blYeni(); blCiz(); return; }
    if (a === "ayar") { s.ayar = !s.ayar; blCiz(); return; }
    if (s.bitti) return;
    if (a === "p") { if (abSur && abSur.oldu) return; s.sec = i; blCiz(); return; }
    if (a !== "k") return;
    if (abSur && abSur.oldu) return;
    blKoy(s.sec, Math.floor(i / BW), i % BW);
  };
  // sürükle-bırak: parça parmağın biraz üstünde taşınır; sol üst hücresinin altındaki kare hedeftir
  var abSur = null;
  function abHedef(e) {
    var tah = root.querySelector(".blk2"); if (!tah) return null;
    var tb = tah.getBoundingClientRect(), k = tah.querySelector("button").getBoundingClientRect(), adim = (tb.width - (k.left - tb.left) * 2) / BW;
    var fx = e.clientX - abSur.w / 2, fy = e.clientY - abSur.h - abSur.yuk;
    var c = Math.round((fx - k.left) / adim), r = Math.round((fy - k.top) / adim);
    return { r: r, c: c, x: fx, y: fy, adim: adim };
  }
  function abGolge(h) {
    root.querySelectorAll(".blk2 .gol,.blk2 .golx").forEach(function (x) { x.classList.remove("gol", "golx"); });
    if (!h) return; var p = s.tep[abSur.j], ok = BL.sigar(s.b, p, h.r, h.c, BW, BH), bs = root.querySelectorAll(".blk2 button");
    p.forEach(function (q) { var rr = h.r + q[0], cc = h.c + q[1]; if (rr >= 0 && rr < BH && cc >= 0 && cc < BW) bs[rr * BW + cc].classList.add(ok ? "gol" : "golx"); });
  }
  document.addEventListener("pointerdown", function (e) {
    if (id !== "blokbulmaca" || !s || s.bitti || !e.target.closest) return;
    var b = e.target.closest("#ao2 .ab-kutu button"); if (!b) return;
    abSur = { j: Number(b.dataset.i), x: e.clientX, y: e.clientY, el: null, oldu: false }; e.preventDefault();
  }, { passive: false });
  document.addEventListener("pointermove", function (e) {
    if (!abSur || id !== "blokbulmaca") return;
    if (!abSur.el) {
      if (Math.abs(e.clientX - abSur.x) + Math.abs(e.clientY - abSur.y) < 8) return;
      var tah = root.querySelector(".blk2 button"); if (!tah) return;
      var kb = tah.getBoundingClientRect(), z = pBoy(s.tep[abSur.j]), adim = kb.width * 1.12;
      var f = document.createElement("div"); f.className = "ab-ucan"; f.innerHTML = miniP(s.tep[abSur.j]); f.style.setProperty("--mk", kb.width + "px"); f.style.setProperty("--mg", (adim - kb.width) + "px");
      root.appendChild(f); abSur.el = f; abSur.oldu = true; abSur.w = z[1] * adim; abSur.h = z[0] * adim; abSur.yuk = Math.max(36, kb.width * 1.1);
      var kutu = root.querySelectorAll(".ab-kutu")[abSur.j]; if (kutu) kutu.classList.add("tut");
    }
    var h = abHedef(e); abSur.el.style.transform = "translate(" + Math.round(h.x) + "px," + Math.round(h.y) + "px)"; abGolge(h);
  });
  function abBirak(e) {
    var d = abSur; if (!d) return;
    if (!d.el) { abSur = null; return; } // dokunma: click olayı seçer / koyar
    var h = abHedef(e); d.el.remove(); abGolge(null);
    setTimeout(function () { abSur = null; }, 30);
    if (h && BL.sigar(s.b, s.tep[d.j], h.r, h.c, BW, BH)) blKoy(d.j, h.r, h.c); else blCiz();
  }
  document.addEventListener("pointerup", abBirak);
  document.addEventListener("pointercancel", function () { if (abSur && abSur.el) { abSur.el.remove(); blCiz(); } abSur = null; });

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
  function ac(k) { if (!AC[k]) return false; kur(); id = k; root.className = k === "checkers" ? "dama" : ""; AC[k](); try { W.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: k } })); } catch (e) {} return true; }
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
