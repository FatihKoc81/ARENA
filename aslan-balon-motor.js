/* Aslan Balon — DOM'suz oyun motoru (ızgara, eşleşme, düşen balonlar, atış yolu, bölüm üretimi).
   Birim: balon yarıçapı R = 1. Sütun sayısı 11 (tek satırlar 10 balon, R kadar sağa kayık).
   Satır r'nin merkez y'si r*RH (RH = √3); tavan y = 0. Testi: tests/aslan-balon-motor.test.js */
(function (kok) {
  "use strict";
  var COLS = 11, RH = Math.sqrt(3), W = COLS * 2; // oyun alanı genişliği (R birimi)
  var RENK_SAY = 5, ALTIN = 9; // ALTIN: altın aslan balonu (renksiz, yanındaki patlamayla gider)

  function satirBoy(r) { return (r & 1) ? COLS - 1 : COLS; }
  function merkez(r, c) { return { x: 1 + c * 2 + ((r & 1) ? 1 : 0), y: r * RH }; }
  function gecerli(g, r, c) { return r >= 0 && c >= 0 && c < satirBoy(r); }
  function al(g, r, c) { return (r >= 0 && r < g.length && g[r]) ? (g[r][c] == null ? null : g[r][c]) : null; }
  function koy(g, r, c, v) { while (g.length <= r) g.push(new Array(satirBoy(g.length)).fill(null)); g[r][c] = v; }
  function komsular(r, c) {
    var d = (r & 1) ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
    var o = [];
    for (var i = 0; i < 6; i++) { var rr = r + d[i][0], cc = c + d[i][1]; if (rr >= 0 && cc >= 0 && cc < satirBoy(rr)) o.push([rr, cc]); }
    return o;
  }
  function anahtar(r, c) { return r * 16 + c; }
  function bos(g) { for (var r = 0; r < g.length; r++) for (var c = 0; c < g[r].length; c++) if (g[r][c] != null) return false; return true; }
  function sayi(g) { var n = 0; for (var r = 0; r < g.length; r++) for (var c = 0; c < g[r].length; c++) if (g[r][c] != null) n++; return n; }
  function enAlt(g) { for (var r = g.length - 1; r >= 0; r--) for (var c = 0; c < g[r].length; c++) if (g[r][c] != null) return r; return -1; }
  function renkler(g) { var s = {}; for (var r = 0; r < g.length; r++) for (var c = 0; c < g[r].length; c++) { var v = g[r][c]; if (v != null && v < RENK_SAY) s[v] = 1; } return Object.keys(s).map(Number); }

  // Aynı renkli bağlı küme
  function kume(g, r, c) {
    var v = al(g, r, c); if (v == null || v >= RENK_SAY) return [];
    var gor = {}, yig = [[r, c]], o = []; gor[anahtar(r, c)] = 1;
    while (yig.length) {
      var p = yig.pop(); o.push(p);
      komsular(p[0], p[1]).forEach(function (n) { var k = anahtar(n[0], n[1]); if (!gor[k] && al(g, n[0], n[1]) === v) { gor[k] = 1; yig.push(n); } });
    }
    return o;
  }
  // Tavana (satır 0) bağlı olmayan balonlar
  function sarkanlar(g) {
    var gor = {}, yig = [];
    if (g[0]) for (var c = 0; c < g[0].length; c++) if (g[0][c] != null) { gor[anahtar(0, c)] = 1; yig.push([0, c]); }
    while (yig.length) {
      var p = yig.pop();
      komsular(p[0], p[1]).forEach(function (n) { var k = anahtar(n[0], n[1]); if (!gor[k] && al(g, n[0], n[1]) != null) { gor[k] = 1; yig.push(n); } });
    }
    var o = [];
    for (var r = 0; r < g.length; r++) for (var cc = 0; cc < g[r].length; cc++) if (g[r][cc] != null && !gor[anahtar(r, cc)]) o.push([r, cc]);
    return o;
  }
  function halka(r, c, n) { // n halka içindeki hücreler (n=2 → 19 hücre)
    var gor = {}, kat = [[r, c]], o = [[r, c]]; gor[anahtar(r, c)] = 1;
    for (var i = 0; i < n; i++) {
      var yeni = [];
      kat.forEach(function (p) { komsular(p[0], p[1]).forEach(function (q) { var k = anahtar(q[0], q[1]); if (!gor[k]) { gor[k] = 1; yeni.push(q); o.push(q); } }); });
      kat = yeni;
    }
    return o;
  }

  // Yerleştirilen balonun sonucu. tur: 'normal' | 'bomba' | 'prizma'
  function coz(g, r, c, tur) {
    var patla = [], gor = {};
    function ekle(p) { var k = anahtar(p[0], p[1]); if (!gor[k] && al(g, p[0], p[1]) != null) { gor[k] = 1; patla.push([p[0], p[1], al(g, p[0], p[1])]); } }
    if (tur === "bomba") { halka(r, c, 2).forEach(ekle); }
    else if (tur === "prizma") {
      ekle([r, c]);
      komsular(r, c).forEach(function (n) { var v = al(g, n[0], n[1]); if (v == null) return; if (v === ALTIN) ekle(n); else kume(g, n[0], n[1]).forEach(ekle); });
    } else {
      var k = kume(g, r, c);
      if (k.length >= 3) k.forEach(ekle);
    }
    // patlayan kümeye değen altın aslanlar da gider
    if (patla.length && tur !== "bomba") patla.slice().forEach(function (p) { komsular(p[0], p[1]).forEach(function (n) { if (al(g, n[0], n[1]) === ALTIN) ekle(n); }); });
    patla.forEach(function (p) { g[p[0]][p[1]] = null; });
    var dus = [];
    if (patla.length) sarkanlar(g).forEach(function (p) { dus.push([p[0], p[1], g[p[0]][p[1]]]); g[p[0]][p[1]] = null; });
    kirp(g);
    return { patla: patla, dus: dus };
  }
  function kirp(g) { while (g.length && g[g.length - 1].every(function (v) { return v == null; })) g.pop(); }
  // Belirli hücreleri sil (alev topu / lazer), sonra sarkanlar düşer
  function sil(g, hucreler) {
    var patla = [];
    hucreler.forEach(function (p) { var v = al(g, p[0], p[1]); if (v != null) { patla.push([p[0], p[1], v]); g[p[0]][p[1]] = null; } });
    var dus = [];
    if (patla.length) sarkanlar(g).forEach(function (p) { dus.push([p[0], p[1], g[p[0]][p[1]]]); g[p[0]][p[1]] = null; });
    kirp(g);
    return { patla: patla, dus: dus };
  }

  // Noktaya en yakın boş hücre (aday listesinden)
  function enYakinBos(g, x, y, adaylar) {
    var en = null, ed = 1e9;
    adaylar.forEach(function (p) { if (!gecerli(g, p[0], p[1]) || al(g, p[0], p[1]) != null) return; var m = merkez(p[0], p[1]), d = (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y); if (d < ed) { ed = d; en = p; } });
    return en;
  }
  function hucreAt(x, y) { var r = Math.max(0, Math.round(y / RH)), c = Math.round((x - 1 - ((r & 1) ? 1 : 0)) / 2); return [r, Math.max(0, Math.min(satirBoy(r) - 1, c))]; }

  /* Atış yolu. x0,y0 başlangıç; aci radyan (yukarı = -π/2). gec: true ise (alev/lazer) balonlardan geçer, tavanda biter.
     Dönüş: { yol: [{x,y}...] (sekme noktaları + son nokta), hucre: [r,c] | null, gecilen: [[r,c]...] } */
  function yol(g, x0, y0, aci, gec) {
    var dx = Math.cos(aci), dy = Math.sin(aci), x = x0, y = y0, adim = 0.2, pts = [{ x: x, y: y }], gecilen = [], gor = {};
    var sinir = 1.76; // çarpışma mesafesi (2R'den biraz az: aralıklardan geçebilsin)
    for (var i = 0; i < 4000; i++) {
      x += dx * adim; y += dy * adim;
      if (x < 1) { x = 2 - x; dx = -dx; pts.push({ x: 1, y: y }); }
      else if (x > W - 1) { x = 2 * (W - 1) - x; dx = -dx; pts.push({ x: W - 1, y: y }); }
      if (y <= 0) {
        if (gec) { pts.push({ x: x, y: 0 }); return { yol: pts, hucre: null, gecilen: gecilen }; }
        var rr = [];
        for (var c = 0; c < COLS; c++) rr.push([0, c]);
        var h = enYakinBos(g, x, 0, rr);
        pts.push({ x: x, y: Math.max(y, 0) });
        return { yol: pts, hucre: h, gecilen: gecilen };
      }
      var r0 = Math.max(0, Math.floor(y / RH) - 1), r1 = Math.min(g.length - 1, Math.ceil(y / RH) + 1), carp = null;
      for (var r = r0; r <= r1; r++) {
        var satir = g[r]; if (!satir) continue;
        for (var cc = 0; cc < satir.length; cc++) {
          if (satir[cc] == null) continue;
          var m = merkez(r, cc), d2 = (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y);
          if (gec) { if (d2 < 3.2) { var k = anahtar(r, cc); if (!gor[k]) { gor[k] = 1; gecilen.push([r, cc]); } } }
          else if (d2 < sinir * sinir) carp = carp || [r, cc];
        }
      }
      if (carp) {
        var ad = komsular(carp[0], carp[1]).concat([hucreAt(x, y)]);
        // yakındaki tüm balonların boş komşuları da aday (köşe vuruşları)
        for (var r2 = r0; r2 <= r1; r2++) { var s2 = g[r2]; if (!s2) continue; for (var c2 = 0; c2 < s2.length; c2++) if (s2[c2] != null) { var m2 = merkez(r2, c2); if ((m2.x - x) * (m2.x - x) + (m2.y - y) * (m2.y - y) < 9) ad = ad.concat(komsular(r2, c2)); } }
        var hh = enYakinBos(g, x, y, ad);
        pts.push({ x: x, y: y });
        return { yol: pts, hucre: hh, gecilen: gecilen };
      }
    }
    pts.push({ x: x, y: y });
    return { yol: pts, hucre: null, gecilen: gecilen };
  }

  // --- Bölüm üretimi (500 bölüm, tohumlu) ---
  function rng(t) { var a = t >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var z = Math.imul(a ^ (a >>> 15), 1 | a); z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }; }
  var TOPLAM_BOLUM = 500;
  function bolum(n) {
    n = Math.max(1, Math.min(TOPLAM_BOLUM, n | 0));
    var R = rng(n * 7919 + 13), k = n <= 8 ? 3 : n <= 30 ? 4 : 5;
    var gizli = n === 1 ? 2 : Math.min(10, 2 + Math.floor(n / 12));
    var desen = n === 1 ? 0 : (n * 7 + 3) % 6, gorunur = n === 1 ? 7 : 7 + Math.min(3, Math.floor(n / 25)), g = [];
    for (var r = 0; r < gizli + gorunur; r++) {
      var satir = new Array(satirBoy(r)).fill(null), q = r - gizli, L = satir.length;
      for (var c = 0; c < L; c++) {
        var dolu = true;
        if (q >= 0) {
          if (desen === 0) dolu = c >= Math.floor(q / 2) && c < L - Math.floor(q / 2) - ((r & 1) ? 0 : 0) && q < 7; // ters üçgen
          else if (desen === 1) dolu = true; // tam blok
          else if (desen === 2) dolu = q < 2 || c < 4 || c > L - 5; // iki kule
          else if (desen === 3) { var orta = (L - 1) / 2, gen = q < gorunur / 2 ? 2 + q : 2 + (gorunur - q); dolu = Math.abs(c - orta) <= gen; } // elmas
          else if (desen === 4) dolu = ((q >> 1) & 1) ? c >= 2 : c <= L - 3; // zikzak
          else dolu = !((q % 3 === 2) && (c % 3 === 1)); // delikli
        }
        if (!dolu) continue;
        var v = null, sol = c > 0 ? satir[c - 1] : null, ust = r > 0 && g[r - 1] ? g[r - 1][Math.min(c, g[r - 1].length - 1)] : null;
        var p = R();
        if (p < 0.38 && sol != null && sol < RENK_SAY) v = sol; else if (p < 0.62 && ust != null && ust < RENK_SAY) v = ust; else v = Math.floor(R() * k);
        satir[c] = v;
      }
      g.push(satir);
    }
    // tavana bağlı olmayanları temizle (desenlerde boşluk kalırsa)
    sarkanlar(g).forEach(function (pp) { g[pp[0]][pp[1]] = null; });
    // altın aslan: 1. bölümde ve her 3 bölümde bir, görünen alanın ortasında
    if (n === 1 || n % 3 === 1) { var ar = gizli + 2, ac = Math.floor(satirBoy(ar) / 2); if (g[ar] && g[ar][ac] != null) g[ar][ac] = ALTIN; }
    kirp(g);
    var top = sayi(g), atis = n === 1 ? 39 : Math.ceil(top / (2.55 - Math.min(0.75, n / 260))) + 4;
    return { no: n, izgara: g, renk: k, atis: atis, gizli: gizli, yildiz: [Math.round(top * 12) * 10, Math.round(top * 26) * 10, Math.round(top * 42) * 10] };
  }
  // Sıradaki balon rengi: ızgarada kalan renklerden
  function siradaki(g, rand, k) { var rr = renkler(g); if (!rr.length) rr = []; if (!rr.length) for (var i = 0; i < (k || 3); i++) rr.push(i); return rr[Math.floor(rand() * rr.length)]; }
  // Puan: patlayan × 150 + 50, düşen × 200; seri çarpanı
  function puan(patlayan, dusen, seri) { var p = (patlayan > 0 ? patlayan * 150 + 50 : 0) + dusen * 200; return p * Math.max(1, Math.min(5, seri)); }

  var API = { COLS: COLS, RH: RH, W: W, RENK_SAY: RENK_SAY, ALTIN: ALTIN, TOPLAM_BOLUM: TOPLAM_BOLUM, satirBoy: satirBoy, merkez: merkez, komsular: komsular, al: al, koy: koy, bos: bos, sayi: sayi, enAlt: enAlt, renkler: renkler, kume: kume, sarkanlar: sarkanlar, halka: halka, coz: coz, sil: sil, yol: yol, bolum: bolum, siradaki: siradaki, puan: puan, rng: rng, hucreAt: hucreAt };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else kok.AslanBalonMotor = API;
})(typeof window !== "undefined" ? window : this);
