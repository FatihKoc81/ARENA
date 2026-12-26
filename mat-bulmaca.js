/* mat-bulmaca.js — Matematik Bulmaca (sahip 2026-12-15 videosu "Aynısını ekle Arenaya"): çapraz bulmaca gibi
   kesişen işlemler (a ○ b = c). Boş kareyi seç, alttaki sayılardan birine dokun; her işlem doğru olunca bulmaca biter.
   Zorluk Kolay/Orta/Zor/Uzman, süre, geri al, ipucu, rekor süre. Üretilen her bulmacanın tek çözümü vardır.
   Klavye/gamepad: oklar kare seçer, rakamlar sayı yazar (ya da Enter → sayı çubuğu, ←/→ seç, Enter koy),
   Backspace/X kareyi boşaltır, Escape/B geri. */
(function (W) {
  "use strict";

  // ---------- MOTOR (Node testleri de kullanır) ----------
  var ZORLUK = {
    Kolay: { esit: 5, maks: 30, ops: ["+", "-"], gizle: 0.45, en: 9, boy: 11, kat: 1 },
    Orta: { esit: 7, maks: 50, ops: ["+", "-", "×"], gizle: 0.55, en: 9, boy: 13, kat: 2 },
    Zor: { esit: 10, maks: 70, ops: ["+", "-", "×", "÷"], gizle: 0.65, en: 11, boy: 13, kat: 3 },
    Uzman: { esit: 13, maks: 99, ops: ["+", "-", "×", "÷"], gizle: 0.75, en: 11, boy: 15, kat: 4 }
  };
  var ZORLUKLAR = ["Kolay", "Orta", "Zor", "Uzman"];

  function rnd(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function hesap(a, op, b) {
    if (op === "+") return a + b; if (op === "-") return a - b; if (op === "×") return a * b;
    if (op === "÷") return b !== 0 && a % b === 0 ? a / b : NaN; return NaN;
  }
  function bolenler(n) { var l = []; for (var d = 2; d * 2 <= n; d++) if (n % d === 0) l.push(d); return l; }

  // k: sabit değerin yeri (0 = a, 1 = b, 2 = sonuç). Uygun bir [a, b, c] üretir ya da null.
  function denklem(r, op, k, v, M) {
    var a, b, c, i;
    for (i = 0; i < 12; i++) {
      if (op === "+") {
        if (k === 2) { if (v < 2) return null; a = rnd(r, 1, v - 1); b = v - a; c = v; }
        else { var o = rnd(r, 1, Math.max(1, M - v)); if (k === 0) { a = v; b = o; } else { a = o; b = v; } c = a + b; }
      } else if (op === "-") {
        if (k === 0) { if (v < 2) return null; b = rnd(r, 1, v - 1); a = v; c = a - b; }
        else { var o2 = rnd(r, 1, Math.max(1, M - v)); if (k === 1) { b = v; c = o2; } else { c = v; b = o2; } a = b + c; }
      } else if (op === "×") {
        if (k === 2) { var bl = bolenler(v); if (!bl.length) return null; a = bl[rnd(r, 0, bl.length - 1)]; b = v / a; c = v; }
        else { var f = rnd(r, 2, 9); if (k === 0) { a = v; b = f; } else { a = f; b = v; } c = a * b; }
      } else {
        if (k === 0) { var bl2 = bolenler(v); if (!bl2.length) return null; b = bl2[rnd(r, 0, bl2.length - 1)]; a = v; c = v / b; }
        else { var g = rnd(r, 2, 9); if (k === 1) { b = v; c = g; } else { c = v; b = g; } a = b * c; }
      }
      if (a >= 1 && b >= 1 && c >= 1 && a <= M && b <= M && c <= M && hesap(a, op, b) === c) return [a, b, c];
    }
    return null;
  }

  function anahtar(r, c) { return r + "," + c; }

  // Izgaraya kesişen denklemler yerleştirir. Dönüş: { hucre: {"r,c": {t, v}}, esit: [{h:[5 anahtar], op}] }
  function izgaraUret(z, r) {
    var A = ZORLUK[z], en_iyi = null;
    for (var deneme = 0; deneme < 40; deneme++) {
      var hucre = {}, esit = [], dolu = 0;
      var op0 = A.ops[rnd(r, 0, A.ops.length - 1)], ilk = null;
      for (var t = 0; t < 20 && !ilk; t++) ilk = denklem(r, op0, 2, rnd(r, 4, A.maks), A.maks);
      if (!ilk) continue;
      koy(hucre, esit, 0, 0, 0, 1, ilk, op0);
      for (var adim = 0; adim < 400 && esit.length < A.esit; adim++) {
        var e = esit[rnd(r, 0, esit.length - 1)], ki = [0, 2, 4][rnd(r, 0, 2)], k = anahtar.apply(null, e.h[ki].split(",").map(Number));
        var p = e.h[ki].split(",").map(Number), yatay = e.dc === 1;
        var dr = yatay ? 1 : 0, dc = yatay ? 0 : 1, yer = [0, 2, 4][rnd(r, 0, 2)];
        var r0 = p[0] - dr * yer, c0 = p[1] - dc * yer;
        if (!uygun(hucre, r0, c0, dr, dc, yer, A)) continue;
        var op = A.ops[rnd(r, 0, A.ops.length - 1)], d = denklem(r, op, yer / 2, hucre[k].v, A.maks);
        if (!d) continue;
        koy(hucre, esit, r0, c0, dr, dc, d, op);
      }
      dolu = esit.length;
      if (!en_iyi || dolu > en_iyi.esit.length) en_iyi = { hucre: hucre, esit: esit };
      if (dolu >= A.esit) break;
    }
    return normalle(en_iyi);
  }
  function koy(hucre, esit, r0, c0, dr, dc, d, op) {
    var icerik = [{ t: "n", v: d[0] }, { t: "o", v: op }, { t: "n", v: d[1] }, { t: "o", v: "=" }, { t: "n", v: d[2] }], h = [];
    for (var i = 0; i < 5; i++) { var k = anahtar(r0 + dr * i, c0 + dc * i); if (!hucre[k]) hucre[k] = icerik[i]; h.push(k); }
    esit.push({ h: h, op: op, dr: dr, dc: dc });
  }
  function sinir(hucre) {
    var r1 = 1e9, r2 = -1e9, c1 = 1e9, c2 = -1e9;
    Object.keys(hucre).forEach(function (k) { var p = k.split(",").map(Number); r1 = Math.min(r1, p[0]); r2 = Math.max(r2, p[0]); c1 = Math.min(c1, p[1]); c2 = Math.max(c2, p[1]); });
    return { r1: r1, r2: r2, c1: c1, c2: c2 };
  }
  function uygun(hucre, r0, c0, dr, dc, yer, A) {
    var b = sinir(hucre);
    var rr1 = Math.min(b.r1, r0), rr2 = Math.max(b.r2, r0 + dr * 4), cc1 = Math.min(b.c1, c0), cc2 = Math.max(b.c2, c0 + dc * 4);
    if (rr2 - rr1 + 1 > A.boy || cc2 - cc1 + 1 > A.en) return false;
    if (hucre[anahtar(r0 - dr, c0 - dc)] || hucre[anahtar(r0 + dr * 5, c0 + dc * 5)]) return false;
    for (var i = 0; i < 5; i++) {
      var r = r0 + dr * i, c = c0 + dc * i;
      if (i === yer) continue;
      if (hucre[anahtar(r, c)]) return false;
      if (hucre[anahtar(r + dc, c + dr)] || hucre[anahtar(r - dc, c - dr)]) return false; // yan komşular boş olmalı
    }
    return true;
  }
  function normalle(g) {
    var b = sinir(g.hucre), h = {}, m = function (k) { var p = k.split(",").map(Number); return anahtar(p[0] - b.r1, p[1] - b.c1); };
    Object.keys(g.hucre).forEach(function (k) { h[m(k)] = g.hucre[k]; });
    return { hucre: h, esit: g.esit.map(function (e) { return { h: e.h.map(m), op: e.op }; }), sat: b.r2 - b.r1 + 1, sut: b.c2 - b.c1 + 1 };
  }

  // Çözüm sayısı (en çok `sinirSay`); gizli kareler havuzdaki sayılarla dolmalı ve her denklem tutmalı.
  function cozumSay(g, gizli, havuz, sinirSay, dugumSiniri) {
    var deger = {}, say = 0, dugum = 0, kalan = {};
    Object.keys(g.hucre).forEach(function (k) { if (g.hucre[k].t === "n" && gizli.indexOf(k) < 0) deger[k] = g.hucre[k].v; });
    havuz.forEach(function (v) { kalan[v] = (kalan[v] || 0) + 1; });
    var kesitler = {}; g.esit.forEach(function (e) { [0, 2, 4].forEach(function (i) { (kesitler[e.h[i]] = kesitler[e.h[i]] || []).push(e); }); });
    function tutar(e) {
      var a = deger[e.h[0]], b = deger[e.h[2]], c = deger[e.h[4]];
      if (a === undefined || b === undefined || c === undefined) return true;
      return hesap(a, e.op, b) === c;
    }
    function zorunlu(e) { // iki bilinen varsa üçüncünün değeri
      var a = deger[e.h[0]], b = deger[e.h[2]], c = deger[e.h[4]], op = e.op;
      if (a !== undefined && b !== undefined && c === undefined) return [e.h[4], hesap(a, op, b)];
      if (a !== undefined && c !== undefined && b === undefined) { var x = op === "+" ? c - a : op === "-" ? a - c : op === "×" ? (a ? c / a : NaN) : (c ? a / c : NaN); return [e.h[2], x]; }
      if (b !== undefined && c !== undefined && a === undefined) { var y = op === "+" ? c - b : op === "-" ? c + b : op === "×" ? (b ? c / b : NaN) : c * b; return [e.h[0], y]; }
      return null;
    }
    function ara(bos) {
      if (say >= sinirSay || ++dugum > dugumSiniri) return;
      if (!bos.length) { say++; return; }
      var sec = -1, zv = null;
      for (var i = 0; i < bos.length && sec < 0; i++) {
        var es = kesitler[bos[i]] || [];
        for (var j = 0; j < es.length; j++) { var z = zorunlu(es[j]); if (z && z[0] === bos[i]) { sec = i; zv = z[1]; break; } }
      }
      if (sec < 0) sec = 0;
      var k = bos[sec], geri = bos.slice(0, sec).concat(bos.slice(sec + 1));
      var adaylar = zv !== null ? [zv] : Object.keys(kalan).map(Number);
      for (var a = 0; a < adaylar.length; a++) {
        var v = adaylar[a];
        if (!(kalan[v] > 0)) continue;
        deger[k] = v; kalan[v]--;
        if ((kesitler[k] || []).every(tutar)) ara(geri);
        kalan[v]++; delete deger[k];
        if (say >= sinirSay) return;
      }
    }
    ara(gizli.slice());
    return dugum > dugumSiniri ? -1 : say;
  }

  function yeniBulmaca(z, r) {
    r = r || Math.random; z = ZORLUK[z] ? z : "Kolay";
    var A = ZORLUK[z], g = izgaraUret(z, r);
    var sayilar = Object.keys(g.hucre).filter(function (k) { return g.hucre[k].t === "n"; });
    for (var i = sayilar.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = sayilar[i]; sayilar[i] = sayilar[j]; sayilar[j] = t; }
    var gizli = sayilar.slice(0, Math.max(3, Math.round(sayilar.length * A.gizle)));
    // Her denklemde en az bir sayı görünsün ki başlangıç noktası olsun (Kolay/Orta)
    if (z === "Kolay" || z === "Orta") g.esit.forEach(function (e) { var hepsi = [0, 2, 4].every(function (x) { return gizli.indexOf(e.h[x]) >= 0; }); if (hepsi) gizli.splice(gizli.indexOf(e.h[2 * rnd(r, 0, 2)]), 1); });
    while (gizli.length > 2) {
      var havuz = gizli.map(function (k) { return g.hucre[k].v; });
      if (cozumSay(g, gizli, havuz, 2, 60000) === 1) break;
      gizli.pop(); // tek çözüm değilse bir kareyi aç
    }
    var cozum = {}; gizli.forEach(function (k) { cozum[k] = g.hucre[k].v; });
    return {
      zorluk: z, sat: g.sat, sut: g.sut, hucre: g.hucre, esit: g.esit, cozum: cozum,
      gizli: gizli.slice().sort(function (a, b) { var p = a.split(",").map(Number), q = b.split(",").map(Number); return p[0] - q[0] || p[1] - q[1]; }),
      havuz: gizli.map(function (k, i) { return { id: i, v: g.hucre[k].v, yer: null }; }).sort(function (a, b) { return a.v - b.v; }),
      konan: {}, gecmis: [], ipucu: 0
    };
  }
  function koyTas(st, k, tasId) {
    if (!(k in st.cozum)) return false;
    var t = st.havuz.filter(function (x) { return x.id === tasId; })[0]; if (!t || t.yer) return false;
    var eski = st.konan[k];
    if (eski !== undefined) cikar(st, k, true);
    t.yer = k; st.konan[k] = t.id; st.gecmis.push({ tur: "koy", k: k, id: t.id, eski: eski });
    return true;
  }
  function cikar(st, k, ic) {
    var id = st.konan[k]; if (id === undefined) return false;
    var t = st.havuz.filter(function (x) { return x.id === id; })[0]; if (t) t.yer = null;
    delete st.konan[k]; if (!ic) st.gecmis.push({ tur: "cik", k: k, id: id });
    return true;
  }
  function geriAl(st) {
    var h = st.gecmis.pop(); if (!h) return false;
    if (h.tur === "koy") { cikar(st, h.k, true); if (h.eski !== undefined) { var t = st.havuz.filter(function (x) { return x.id === h.eski; })[0]; if (t && !t.yer) { t.yer = h.k; st.konan[h.k] = h.eski; } } }
    else { var u = st.havuz.filter(function (x) { return x.id === h.id; })[0]; if (u && !u.yer && st.konan[h.k] === undefined) { u.yer = h.k; st.konan[h.k] = h.id; } }
    return true;
  }
  function deger(st, k) {
    if (!(k in st.cozum)) return st.hucre[k].v;
    var id = st.konan[k]; if (id === undefined) return undefined;
    return st.havuz.filter(function (x) { return x.id === id; })[0].v;
  }
  function esitDurum(st, e) { // "bos" | "dogru" | "yanlis"
    var a = deger(st, e.h[0]), b = deger(st, e.h[2]), c = deger(st, e.h[4]);
    if (a === undefined || b === undefined || c === undefined) return "bos";
    return hesap(a, e.op, b) === c ? "dogru" : "yanlis";
  }
  function bitti(st) { return st.gizli.every(function (k) { return st.konan[k] !== undefined; }) && st.esit.every(function (e) { return esitDurum(st, e) === "dogru"; }); }
  function ipucuVer(st, k) { // seçili (ya da ilk yanlış/boş) kareye doğru sayıyı koyar
    var aday = k && k in st.cozum && deger(st, k) !== st.cozum[k] ? k : st.gizli.filter(function (x) { return deger(st, x) !== st.cozum[x]; })[0];
    if (!aday) return null;
    var v = st.cozum[aday];
    var t = st.havuz.filter(function (x) { return x.v === v && !x.yer; })[0];
    if (!t) { // o sayı yanlış bir kareye konmuş: oradan al
      var yanlis = st.gizli.filter(function (x) { return x !== aday && st.konan[x] !== undefined && deger(st, x) === v && st.cozum[x] !== v; })[0];
      if (yanlis === undefined) return null; cikar(st, yanlis); t = st.havuz.filter(function (x) { return x.v === v && !x.yer; })[0];
    }
    koyTas(st, aday, t.id); st.ipucu++;
    return aday;
  }


  // ---------- ÖDÜL, SEVİYE, GÜNLÜK GÖREV ----------
  var GOREVLER = [
    { id: "d", ad: "Denklemi Tamamla", hedef: 100 },
    { id: "m", ad: "Günlük Meydan Okuma", hedef: 1 },
    { id: "s", ad: "Herhangi Bir Seviye", hedef: 10 }
  ];
  var SANDIK = 100; // üç görev bitince sandık: altın
  function gunAnahtar(t) { t = t || new Date(); return t.getFullYear() + "-" + (t.getMonth() + 1) + "-" + t.getDate(); }
  function gunTohum(gun) { var h = 2166136261; for (var i = 0; i < gun.length; i++) { h ^= gun.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h || 1; }
  function tohumRng(seed) { var x = seed >>> 0; return function () { x = (x + 0x6D2B79F5) >>> 0; var t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gunluk(g, gun) { return g && g.gun === gun ? g : { gun: gun, d: 0, m: 0, s: 0, sandik: false }; }
  function gunlukIlerle(g, esit, meydan) {
    var y = { gun: g.gun, d: Math.min(GOREVLER[0].hedef, g.d + esit), m: Math.min(1, g.m + (meydan ? 1 : 0)), s: Math.min(GOREVLER[2].hedef, g.s + 1), sandik: g.sandik };
    return y;
  }
  function gunlukTamam(g) { return GOREVLER.filter(function (t) { return g[t.id] >= t.hedef; }).length; }
  function xpKazanc(z, esit) { var k = (ZORLUK[z] || ZORLUK.Kolay).kat; return Math.round(esit * 10 * (1 + (k - 1) * 0.5)); }
  function altinKazanc(z) { return 10 * (ZORLUK[z] || ZORLUK.Kolay).kat; }
  function seviyeIhtiyac(lv) { return 200 + (lv - 1) * 100; }
  function xpEkle(p, xp) { // p: {lv, xp} → yeni durum + atlanan seviye sayısı
    var lv = p.lv || 1, x = (p.xp || 0) + xp, atla = 0;
    while (x >= seviyeIhtiyac(lv)) { x -= seviyeIhtiyac(lv); lv++; atla++; }
    return { lv: lv, xp: x, atla: atla };
  }

  var Motor = { ZORLUK: ZORLUK, ZORLUKLAR: ZORLUKLAR, hesap: hesap, denklem: denklem, yeniBulmaca: yeniBulmaca, cozumSay: cozumSay,
    koyTas: koyTas, cikar: cikar, geriAl: geriAl, deger: deger, esitDurum: esitDurum, bitti: bitti, ipucuVer: ipucuVer,
    GOREVLER: GOREVLER, SANDIK: SANDIK, gunAnahtar: gunAnahtar, gunTohum: gunTohum, tohumRng: tohumRng, gunluk: gunluk, gunlukIlerle: gunlukIlerle, gunlukTamam: gunlukTamam,
    xpKazanc: xpKazanc, altinKazanc: altinKazanc, seviyeIhtiyac: seviyeIhtiyac, xpEkle: xpEkle };
  if (typeof module !== "undefined" && module.exports) { module.exports = Motor; return; }

  // ---------- EKRAN ----------
  var D = W.document, prev = W.ArenaMiniOyunlar, root = null, st = null, sec = null, odak = "izgara", havuzSec = 0, sure = 0, zam = null, yaziTampon = "", yaziZam = null, IPUCU = 3;
  function oku(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : x; } catch (e) { return v; } }
  function yaz(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function sn(s) { var m = Math.floor(s / 60), x = s % 60; return (m < 10 ? "0" : "") + m + ":" + (x < 10 ? "0" : "") + x; }

  var CSS = [
    "#mbk{position:fixed;inset:0;z-index:100157;display:flex;flex-direction:column;overflow:hidden;-webkit-user-select:none;user-select:none;color:#1d2433;font-family:system-ui,-apple-system,Roboto,sans-serif;background:#eef1fb;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}",
    "#mbk *{box-sizing:border-box}#mbk button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;border:0;background:none}",
    "#mbk .ust{display:flex;align-items:center;gap:6px;padding:10px 12px;flex:none}#mbk .ust .bos{flex:1}#mbk .ib{width:42px;height:42px;border-radius:50%;font-size:22px;color:#4a5370;display:flex;align-items:center;justify-content:center}#mbk .ib:active{background:#dfe4f4}",
    "#mbk .bilgi{display:flex;justify-content:space-between;padding:4px 14px;font-size:13px;color:#56607a;background:#fff;flex:none}",
    "#mbk .alan{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:#fff;padding:8px}",
    "#mbk .izg{display:grid;gap:2px}#mbk .h{display:flex;align-items:center;justify-content:center;font-weight:700;border-radius:3px;position:relative}",
    "#mbk .h.n{background:#fff;border:1.5px solid #1d2433;color:#1d2433}#mbk .h.o{background:#fdf0d2;color:#1d2433}",
    "#mbk .h.g{background:#fdf0d2;border:1.5px solid #e3c98f}#mbk .h.g.f{background:#e8f8ee;border-color:#2c9a55;color:#1f8a4a}#mbk .h.g.y{background:#ffe9ea;border-color:#e0404c;color:#d12f3c}",
    "#mbk .h.g.s{box-shadow:0 0 0 3px #ff8a3d;z-index:1}#mbk .h.ok{background:#e8f8ee;border-color:#2c9a55}#mbk .h.ip::after{content:'💡';position:absolute;top:-6px;right:-5px;font-size:9px}",
    "#mbk .havuz{flex:none;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:12px 10px;background:#fff;border-top:1px solid #e2e6f2;min-height:70px;align-content:flex-start}",
    "#mbk .tas{min-width:42px;height:42px;padding:0 6px;border-radius:6px;border:1.5px solid #2c9a55!important;background:#e8f8ee!important;color:#1f8a4a!important;font-size:20px!important;font-weight:800!important}",
    "#mbk .tas.k{visibility:hidden}#mbk .tas.s{box-shadow:0 0 0 3px #ff8a3d}#mbk .tas:active{transform:scale(.94)}",
    "#mbk .tas,#mbk .h.g{touch-action:none}#mbk .tas.kaynak,#mbk .h.g.kaynak{opacity:.35}#mbk .h.g.hd{box-shadow:0 0 0 3px #3a62ff;background:#e5ebff}",
    "#mbk .surukle{position:fixed;left:0;top:0;z-index:40;pointer-events:none;min-width:46px;height:46px;padding:0 6px;border-radius:8px;border:2px solid #2c9a55;background:#e8f8ee;color:#1f8a4a;font-size:22px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px #0004;transform-origin:center}",
    "#mbk .alt{flex:none;display:flex;align-items:center;gap:10px;padding:8px 16px 12px;background:#e7ebf7}#mbk .alt .bos{flex:1}",
    "#mbk .ipb{position:relative;font-size:26px}#mbk .ipb small{position:absolute;right:-4px;bottom:-2px;background:#3a62ff;color:#fff;border-radius:9px;font-size:11px;padding:1px 5px;font-weight:800}",
    "#mbk .acilis{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;background:linear-gradient(#1f3fd1,#0b1f7a);color:#fff}",
    "#mbk .acilis h2{margin:0;font-size:30px;color:#ffd84d;text-shadow:0 3px 0 #7a5a00}#mbk .acilis p{margin:0 0 6px;opacity:.85;text-align:center;font-size:14px}",
    "#mbk .zb{width:min(80vw,320px);padding:14px 16px;border-radius:16px!important;background:#ffffff1c!important;border:2px solid #ffffff44!important;color:#fff!important;display:flex;justify-content:space-between;align-items:center;font-size:18px!important;font-weight:800!important}",
    "#mbk .zb small{font-weight:600;font-size:12px;opacity:.8;text-align:right}#mbk .zb:focus{outline:3px solid #ffd84d}",
    "#mbk .son{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;background:linear-gradient(#1f3fd1,#0b1f7a);color:#fff}",
    "#mbk .son h2{margin:0;font-size:34px;color:#ffd84d;text-shadow:0 3px 0 #7a5a00}#mbk .son .tac{font-size:44px;margin-bottom:-14px}",
    "#mbk .son .mini{background:#fff;border-radius:12px;padding:8px;border:3px solid #ffd84d}#mbk .son .mini .izg{gap:1px}",
    "#mbk .tablo{width:min(84vw,330px);background:#ffffff18;border-radius:12px;padding:6px 14px}#mbk .tablo div{display:flex;justify-content:space-between;padding:6px 0;font-size:15px}#mbk .tablo div+div{border-top:1px solid #ffffff22}",
    "#mbk .yo{width:min(84vw,330px);padding:13px;border-radius:26px!important;background:#fff!important;color:#2347d6!important;font-weight:800!important;font-size:18px!important}#mbk .as{color:#fff!important;font-weight:700!important;padding:8px}",
    "#mbk .yo:focus,#mbk .as:focus{outline:3px solid #ffd84d}#mbk .odul{color:#ffd84d;font-weight:800}",
    "#mbk .serit{display:flex;align-items:center;gap:8px;width:100%;max-width:420px;padding:0 4px}#mbk .lvr{width:34px;height:34px;flex:none;border-radius:50%;background:radial-gradient(#5a7bff,#2140c8);border:3px solid #c9d4ff;color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:15px}",
    "#mbk .xpp{flex:1;position:relative;height:26px;border-radius:14px;background:#fff;padding:3px;box-shadow:0 2px 8px #0003}#mbk .xpp i{display:block;height:100%;border-radius:11px;background:linear-gradient(90deg,#3a62ff,#6f8dff);transition:width .5s}",
    "#mbk .xpp span{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:#fff;font-weight:900;font-size:13px;text-shadow:0 1px 2px #0006}#mbk .xpp em{position:absolute;right:12px;top:50%;transform:translateY(-50%);font-style:normal;font-size:12px;font-weight:700;color:#2a3150}",
    "#mbk .alt2{flex:none;display:flex;align-items:center;gap:4px;background:#fff;color:#2a3150;border-radius:16px;padding:3px 12px 3px 4px;font-weight:900;font-size:15px;box-shadow:0 2px 8px #0003}#mbk .alt2 .cn{font-size:20px}#mbk .alt2.pop{animation:mbkp .3s}",
    "#mbk .xpust{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 8px);z-index:6;transition:transform .35s,opacity .35s}#mbk .xpust.gizli{transform:translateY(-70px);opacity:0}",
    "#mbk .xpar{position:absolute;right:16px;top:-22px;color:#2f6bff;font-weight:900;font-size:20px;animation:mbkup 1.1s forwards}@keyframes mbkup{from{opacity:0;transform:translateY(10px)}20%{opacity:1}to{opacity:0;transform:translateY(-16px)}}",
    "#mbk .ucan{position:fixed;z-index:30;left:0;top:0;font-size:26px;pointer-events:none;transition:transform .7s cubic-bezier(.5,-0.2,.6,1),opacity .2s;filter:drop-shadow(0 2px 2px #0005)}",
    "#mbk .knf{position:absolute;top:-12px;width:8px;height:14px;z-index:7;pointer-events:none;animation:mbkknf linear forwards}@keyframes mbkknf{to{transform:translate(var(--x),105vh) rotate(720deg)}}",
    "#mbk .gbad{position:relative;width:58px;flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;color:#fff!important}#mbk .gbad .gi{width:50px;height:50px;border-radius:50%;background:conic-gradient(#3ddc6f var(--p,0%),#ffffff33 0);display:flex;align-items:center;justify-content:center;position:relative}",
    "#mbk .gbad .gi::before{content:'';position:absolute;inset:4px;border-radius:50%;background:#2b56e8}#mbk .gbad .gi span{position:relative;font-size:22px;line-height:1}#mbk .gbad .gi b{position:absolute;bottom:6px;font-size:10px;font-weight:900;background:#2140c8;border-radius:6px;padding:0 3px}",
    "#mbk .gbad small{font-size:10px;font-weight:800;background:#0b1f7a;border-radius:8px;padding:1px 5px;font-variant-numeric:tabular-nums}#mbk .gbad.nok::after{content:'';position:absolute;top:0;right:6px;width:10px;height:10px;border-radius:50%;background:#ff3d4f;border:2px solid #fff}",
    "#mbk .minis{position:relative;display:flex;align-items:center;justify-content:center;width:100%}#mbk .minis .gbad{position:absolute;left:4px;bottom:0}",
    "#mbk .katman{position:absolute;inset:0;z-index:8;background:#000b;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;animation:mbkfade .25s}@keyframes mbkfade{from{opacity:0}}",
    "#mbk .odl h3{margin:0;font-size:30px;color:#ffc93d;text-shadow:0 2px 0 #6b4a00}#mbk .yigin{position:relative;width:200px;height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}",
    "#mbk .yigin::before{content:'';position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(#ffd84d33 0 10deg,transparent 10deg 20deg);-webkit-mask:radial-gradient(#000 30%,transparent 70%);mask:radial-gradient(#000 30%,transparent 70%);animation:mbkdon 8s linear infinite}@keyframes mbkdon{to{transform:rotate(360deg)}}",
    "#mbk .yigin b{position:relative;font-size:34px;font-weight:900;color:#fff}#mbk .yigin .cn{position:relative;font-size:64px;filter:drop-shadow(0 4px 6px #0008)}",
    "#mbk .talep{white-space:nowrap;padding:12px 30px;border-radius:26px!important;background:linear-gradient(#4a7bff,#2f5ae8)!important;color:#fff!important;font-weight:900!important;font-size:18px!important;box-shadow:0 4px 0 #1b3aa8}#mbk .devam{color:#fff!important;font-weight:700!important;padding:8px 20px}",
    "#mbk .talep:focus,#mbk .devam:focus,#mbk .sec1:focus{outline:3px solid #ffd84d}",
    "#mbk .gnl{justify-content:flex-end;padding-bottom:22vh}#mbk .gkart{width:min(94vw,380px);background:#fff;color:#1d2433;border-radius:16px;padding:12px;box-shadow:0 8px 30px #0008;animation:mbkfade .25s}",
    "#mbk .gbas{white-space:nowrap;display:flex;align-items:center;gap:8px;font-weight:800;font-size:16px;margin-bottom:10px}#mbk .gbas .bos{flex:1}#mbk .gbar{width:70px;height:8px;border-radius:4px;background:#e3e7f2;overflow:hidden}#mbk .gbar i{display:block;height:100%;background:#3ddc6f;transition:width .6s}",
    "#mbk .gbas small{font-size:12px;color:#56607a}#mbk .snd{font-size:26px;line-height:1;filter:grayscale(.6);opacity:.7}#mbk .snd.hazir{filter:none;opacity:1;animation:mbkp .8s infinite}#mbk .snd.acik{filter:none;opacity:.4}",
    "#mbk .gler{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#mbk .gl{background:#f1f3f9;border-radius:12px;padding:10px 4px;text-align:center}#mbk .gl b{display:block;font-size:20px;font-weight:900}#mbk .gl b i{font-style:normal;color:#22b357;font-size:16px}",
    "#mbk .gl small{display:block;font-size:11px;color:#56607a;margin-top:4px;line-height:1.2}#mbk .gl.ok{background:#e3f7ea}#mbk .gl.ok b{color:#1f8a4a}#mbk .gipucu{font-size:11px;color:#56607a;text-align:center;margin-top:8px}",
    "#mbk .altsec{justify-content:flex-end;padding:0}#mbk .sheet{width:100%;max-width:520px;background:#fff;color:#1d2433;border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));animation:mbksh .25s}@keyframes mbksh{from{transform:translateY(100%)}}",
    "#mbk .sheet h3{margin:0 0 8px;text-align:center;font-size:20px}#mbk .sec1{display:flex;align-items:center;gap:12px;width:100%;padding:12px 6px;font-size:17px!important;font-weight:600!important;color:#1d2433!important;border-radius:10px!important}#mbk .sec1:active{background:#eef1fb!important}#mbk .sec1 small{margin-left:auto;color:#56607a;font-size:12px}",
    "#mbk .acust{display:flex;align-items:center;gap:8px;width:min(92vw,380px);margin-bottom:6px}#mbk .zb.gm{background:linear-gradient(90deg,#ff9b2e55,#ffd84d33)!important;border-color:#ffd84d!important}",
    "@keyframes mbkp{0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}}#mbk .h.ok{animation:mbkp .35s}",
    /* Sahip 2026-12-16 görselleri: lacivert + altın tema */
    "#mbk{background:radial-gradient(ellipse at 50% 0%,#1c4bb8 0%,#0b2a78 35%,#071a4e 75%,#051238);color:#fff}",
    "#mbk .ust{background:none;padding:12px 16px 8px}#mbk .ib{width:56px;height:56px;color:#fff;background:radial-gradient(circle at 50% 35%,#1d4fb8,#0b2565);box-shadow:0 0 0 2.5px #2f78ff,0 0 14px #2f78ff88,inset 0 2px 6px #ffffff22}#mbk .ib svg{width:28px;height:28px}#mbk .ib:active{background:#163f99}",
    "#mbk .bilgi{background:none;color:#fff;font-weight:800;font-size:17px;padding:16px 22px 6px;margin:0 8px;border-radius:22px 22px 0 0;background:linear-gradient(#0e2c74,#0b2463);box-shadow:inset 0 2px 0 #2f78ff55}",
    "#mbk .alan{background:linear-gradient(#0b2463,#0a1f57);margin:0 8px;border-radius:0 0 22px 22px;box-shadow:inset 0 -2px 0 #2f78ff33,0 6px 20px #0006}",
    "#mbk .izg{gap:3px}#mbk .h{border-radius:5px;font-weight:900;box-shadow:inset 0 2px 0 #ffffff88,inset 0 -3px 0 #0002,0 2px 3px #0005}",
    "#mbk .h.n{background:linear-gradient(#f9e6bd,#efd29a);border:0;color:#1a1a1a}#mbk .h.o{background:linear-gradient(#ffd98a,#f2bf55);color:#1a1a1a}",
    "#mbk .h.g{background:linear-gradient(#f9e6bd,#efd29a);border:0}#mbk .h.g.f{background:linear-gradient(#f9e6bd,#efd29a);color:#1d8a3a}#mbk .h.g.y{background:linear-gradient(#ffd3d3,#f5aaaa);color:#c0202c}",
    "#mbk .h.m,#mbk .h.g.m,#mbk .h.ok{background:linear-gradient(#d5f7e3,#b4ebcb);border:0}#mbk .h.n.m,#mbk .h.o.m{color:#132018}#mbk .h.g.m{color:#1d8a3a}",
    "#mbk .h.g.s{box-shadow:0 0 0 3px #ffb02e,0 0 12px #ffb02e}",
    "#mbk .havuz{background:linear-gradient(#0e2c74,#0b2463);border:0;margin:12px 12px 0;border-radius:22px;padding:18px 12px;box-shadow:inset 0 0 0 2px #2f78ff33,0 6px 18px #0006;gap:6px}",
    "#mbk .tas{min-width:54px;height:54px;border:0!important;border-radius:6px;background:linear-gradient(#e3fbee,#c3efd5)!important;color:#1d8a3a!important;font-size:28px!important;font-weight:900!important;box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 #0002,0 3px 4px #0006}",
    "#mbk .alt{background:none;padding:14px 22px 18px}#mbk .ipb{width:62px;height:62px;font-size:34px}#mbk .ipb small{right:50%;transform:translateX(50%);bottom:-10px;background:#0b2463;box-shadow:0 0 0 2px #2f78ff;font-size:13px;padding:1px 8px}",
    "#mbk .acilis.yeni{justify-content:flex-start;gap:10px;padding:0 18px 20px;background:none;position:relative;overflow:hidden}",
    "#mbk .acilis.yeni::before,#mbk .acilis.yeni::after{content:'';position:absolute;left:-10%;width:120%;height:60px;border-radius:50%;pointer-events:none}#mbk .acilis.yeni::before{top:120px;border-bottom:4px solid #f4c24a;box-shadow:0 6px 16px -6px #ffd86a}#mbk .acilis.yeni::after{bottom:30px;border-top:4px solid #f4c24a;box-shadow:0 -6px 16px -6px #ffd86a}",
    "#mbk .mb-bas{position:relative;width:100%;height:150px;flex:none;display:flex;align-items:center;justify-content:center}#mbk .mb-geri{position:absolute;left:10px;top:42px}",
    "#mbk .mb-hes{position:relative;width:180px;height:110px}#mbk .mb-hes .hs{position:absolute;left:10px;top:4px;font-size:84px;filter:drop-shadow(0 6px 8px #0008)}#mbk .mb-hes .op{position:absolute;font-size:44px;font-weight:900;color:#ffc93a;text-shadow:0 3px 0 #a86a00,0 0 12px #ffcf4a88}",
    "#mbk .mb-hes .o1{left:118px;top:-4px}#mbk .mb-hes .o2{left:162px;top:-4px}#mbk .mb-hes .o3{left:118px;top:44px}#mbk .mb-hes .o4{left:162px;top:44px}",
    "#mbk .acust{width:min(94vw,420px);margin:8px 0 4px}#mbk .gbad .gi{width:66px;height:66px}#mbk .gbad .gi::before{background:radial-gradient(#2b62e0,#1a3fb0);box-shadow:0 0 0 3px #4a8bff}#mbk .gbad .gi span{font-size:30px}#mbk .gbad{width:76px}#mbk .gbad small{font-size:13px;padding:2px 8px;background:#061a4a}",
    "#mbk .lvr{width:44px;height:44px;background:radial-gradient(#1d4fb8,#0b2565);border-color:#2f78ff;font-size:20px;box-shadow:0 0 10px #2f78ff88}#mbk .xpp{height:34px;background:linear-gradient(#fff,#d9dde8)}#mbk .xpp span{color:#c8ccd8;text-shadow:none;font-size:15px}#mbk .xpp em{font-size:15px;font-weight:900;color:#1a1f33}",
    "#mbk .alt2{background:#0b2463;color:#fff;border:2.5px solid #2f78ff;box-shadow:0 0 12px #2f78ff77;font-size:20px;padding:4px 14px 4px 5px}#mbk .alt2 .cn{font-size:26px}",
    "#mbk .mb-logo{position:relative;padding-top:56px;text-align:center}#mbk .mb-logo .lo{position:absolute;font-weight:900;color:#ffc93a;text-shadow:0 3px 0 #a86a00;font-size:42px}#mbk .mb-logo .l1{left:32%;top:20px}#mbk .mb-logo .l2{left:48%;top:0}#mbk .mb-logo .l3{left:62%;top:14px}",
    "#mbk .mb-logo::before{content:'';position:absolute;left:50%;top:6px;width:150px;height:150px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(circle at 50% 40%,#3a7cff55,#0000 70%);box-shadow:inset 0 2px 0 #ffffff22}",
    "#mbk .acilis.yeni h2{position:relative;font-size:clamp(30px,9.5vw,46px);font-style:italic;font-weight:900;letter-spacing:-.5px;background:linear-gradient(#fff6b0,#ffd23a 45%,#f39a12);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 3px 0 #6a3a00) drop-shadow(0 0 8px #0008);white-space:nowrap}",
    "#mbk .acilis.yeni>p{font-size:16px;line-height:1.45;opacity:.95;margin:4px 8px 10px;max-width:400px}",
    "#mbk .acilis.yeni .zb{width:min(92vw,400px);min-height:66px;border-radius:33px!important;background:linear-gradient(#1a4fc8,#0d2f8a)!important;border:2.5px solid #3b8bff!important;box-shadow:0 0 14px #2f78ff88,inset 0 2px 0 #ffffff33;justify-content:flex-start;gap:14px;font-size:26px!important;padding:8px 18px 8px 22px}",
    "#mbk .acilis.yeni .zb .zad{flex:1;text-align:left}#mbk .acilis.yeni .zb small{font-size:15px;font-weight:800;opacity:1;color:#5a3a00;background:linear-gradient(#ffe48a,#e9b23a);border-radius:16px;padding:5px 16px;box-shadow:inset 0 1px 0 #fff8,0 2px 3px #0005}",
    "#mbk .cub{display:flex;align-items:flex-end;gap:3px;height:30px}#mbk .cub i{width:8px;border-radius:2px;background:#ffffff33}#mbk .cub i:nth-child(1){height:45%}#mbk .cub i:nth-child(2){height:70%}#mbk .cub i:nth-child(3){height:100%}",
    "#mbk .zr0 .cub i:nth-child(-n+2){background:#4ad04a}#mbk .zr0 .cub i:nth-child(3){background:#2f9a3a}#mbk .zr1 .cub i{background:#ffc42e}#mbk .zr2 .cub i{background:#ff9a1e}#mbk .zr3 .cub i{background:#ff2d2d}",
    "#mbk .acilis.yeni .zb.gm{min-height:96px;border-radius:26px!important;background:linear-gradient(#1b2f86,#141f63)!important;border:3px solid #ffc93a!important;box-shadow:0 0 18px #ffc93a99,inset 0 2px 0 #ffffff22;font-size:24px!important}",
    "#mbk .zb.gm small{background:none!important;box-shadow:none!important;color:#ffd24a!important;font-size:16px!important;border-left:2px solid #ffffff33;border-radius:0!important;padding:0 0 0 14px!important;text-align:center}#mbk .zb.gm .gmad{flex:1;text-align:left;line-height:1.15}",
    "#mbk .tkv{width:60px;height:62px;flex:none;border-radius:10px;background:#fff;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 3px 4px #0006}#mbk .tkv i{background:#e5343a;color:#fff;font-style:normal;font-size:12px;font-weight:900;padding:2px 0}#mbk .tkv b{flex:1;color:#111;font-size:30px;display:flex;align-items:center;justify-content:center}",
    "#mbk .acilis.yeni .zb:focus{outline:3px solid #ffd84d}",
    "#mbk .acilis.yeni{overflow-y:auto;gap:8px}#mbk .acilis.yeni>*{position:relative;z-index:1;flex:none}#mbk .acilis.yeni::after{bottom:-34px;z-index:0}#mbk .acilis.yeni::before{top:96px}",
    "#mbk .mb-bas{height:118px}#mbk .mb-geri{top:30px}#mbk .mb-hes{transform:scale(.85)}#mbk .mb-logo{padding-top:44px}#mbk .acilis.yeni>p{font-size:15px;margin:0 8px 6px}",
    "#mbk .acilis.yeni .zb{min-height:58px;font-size:24px!important}#mbk .acilis.yeni .zb.gm{min-height:82px;font-size:21px!important}#mbk .zb.gm small{font-size:14px!important}",
    "@media (max-height:760px){#mbk .mb-bas{height:92px}#mbk .mb-hes{transform:scale(.7)}#mbk .acilis.yeni::before{top:74px}#mbk .mb-logo{padding-top:30px}#mbk .acilis.yeni .zb{min-height:52px}}"
  ].join("\n");
  var MB_GERI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>';
  var MB_YENI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 4v4h-4"/></svg>';
  var MB_AYAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5l1.6 2.6 3-.7.7 3 2.6 1.6-1.4 2.9 1.4 2.9-2.6 1.6-.7 3-3-.7L12 21.5l-1.6-2.6-3 .7-.7-3-2.6-1.6 1.4-2.9-1.4-2.9 2.6-1.6.7-3 3 .7z" stroke-linejoin="round"/></svg>';
  var MB_GERIAL = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 5 2 11l7 6v-4c5 0 9 1.5 12 6-1-6-5-10-12-10.5z"/></svg>';
  var MB_SIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M8 5h12v14H8l-6-7z"/><path d="M11.5 9l5 6M16.5 9l-5 6"/></svg>';
  function css() { if (D.getElementById("mbk-css")) return; var s = D.createElement("style"); s.id = "mbk-css"; s.textContent = CSS; D.head.appendChild(s); }
  function acik() { return !!root && root.style.display !== "none"; }

  var PK = "arenaMatBulmacaProfil", GK = "arenaMatBulmacaGunluk", YUZ = { Kolay: "😊", Orta: "😐", Zor: "😣", Uzman: "😵" }, saatZam = null;
  function profil() { try { var p = JSON.parse(oku(PK, "null")); if (p && p.lv) return p; } catch (e) {} return { lv: 1, xp: 0 }; }
  function gunlukOku() { var g = null; try { g = JSON.parse(oku(GK, "null")); } catch (e) {} return Motor.gunluk(g, Motor.gunAnahtar()); }
  function altinNe() { try { if (W.Ekonomi && W.Ekonomi.altin) return W.Ekonomi.altin(); } catch (e) {} return Number(oku("arenaMatBulmacaAltin", 0)) || 0; }
  function altinEkle(n) { try { if (W.Ekonomi && W.Ekonomi.ekle) { W.Ekonomi.ekle(n); return; } } catch (e) {} yaz("arenaMatBulmacaAltin", altinNe() + n); }
  function kalan() { var t = new Date(), y = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1), s = Math.max(0, Math.floor((y - t) / 1000)), h = Math.floor(s / 3600); return (h < 10 ? "0" : "") + h + ":" + sn(s % 3600); }
  function seritHtml(p, xpGoster) {
    var ih = Motor.seviyeIhtiyac(p.lv);
    return '<div class="serit"><span class="lvr">' + p.lv + '</span><div class="xpp"><i style="width:' + Math.round(100 * p.xp / ih) + '%"></i><span>Lv.' + p.lv + "</span><em>" + p.xp + "/" + ih + "</em></div>" + (xpGoster === false ? "" : '<span class="alt2"><span class="cn">🪙</span><b>' + altinNe() + "</b></span>") + "</div>";
  }
  function rozetHtml() {
    var g = gunlukOku(), t = Motor.gunlukTamam(g);
    return '<button class="gbad' + (t === 3 && !g.sandik ? " nok" : "") + '" data-a="gorev" aria-label="Günlük görevler" style="--p:' + Math.round(t / 3 * 100) + '%"><span class="gi"><span>📋</span><b>' + t + '/3</b></span><small class="gsay">' + kalan() + "</small></button>";
  }
  function saatBaslat() { if (saatZam) return; saatZam = setInterval(function () { if (!root) return; var k = kalan(); root.querySelectorAll(".gsay").forEach(function (e) { e.textContent = k; }); }, 1000); }
  function merkez(el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function ucur(a, b, icerik, gecik, bitince) { // a, b: [x, y]
    var e = D.createElement("div"); e.className = "ucan"; e.textContent = icerik; root.appendChild(e);
    e.style.transform = "translate(" + (a[0] - 13) + "px," + (a[1] - 16) + "px) scale(.6)";
    setTimeout(function () { e.style.transform = "translate(" + (b[0] - 13) + "px," + (b[1] - 16) + "px) scale(1)"; }, 30 + gecik);
    setTimeout(function () { e.remove(); if (bitince) bitince(); }, 760 + gecik);
  }
  function konfeti() {
    var R = ["#ff4d5e", "#ffb02e", "#ffe14d", "#3ddc6f", "#2ec5ff", "#b65cff", "#ff6bc6"];
    for (var i = 0; i < 46; i++) {
      var k = D.createElement("i"); k.className = "knf";
      k.style.left = Math.random() * 100 + "%"; k.style.background = R[i % R.length]; k.style.setProperty("--x", (Math.random() * 120 - 60) + "px");
      k.style.animationDuration = (1.2 + Math.random() * 1.2) + "s"; k.style.animationDelay = Math.random() * 0.4 + "s";
      root.appendChild(k); setTimeout(k.remove.bind(k), 3000);
    }
  }
  function xpYaz(kap, p) { var ih = Motor.seviyeIhtiyac(p.lv); kap.querySelector(".lvr").textContent = p.lv; kap.querySelector(".xpp span").textContent = "Lv." + p.lv; kap.querySelector(".xpp em").textContent = p.xp + "/" + ih; kap.querySelector(".xpp i").style.width = Math.round(100 * Math.min(1, p.xp / ih)) + "%"; }
  function altinYaz(n) { root.querySelectorAll(".alt2 b").forEach(function (e) { e.textContent = n; e.parentNode.classList.remove("pop"); void e.offsetWidth; e.parentNode.classList.add("pop"); }); }

  function ac(direct) {
    css();
    if (!root) { root = D.createElement("div"); root.id = "mbk"; D.body.appendChild(root); }
    root.style.display = "flex";
    root.onclick = tikla;
    root.onpointerdown = tutBasla;
    if(direct){var z=W.ArenaZorluk&&W.ArenaZorluk.al?ZORLUKLAR[W.ArenaZorluk.al("matBulmaca")-1]:oku("arenaMatBulmacaZorluk","Kolay");basla(ZORLUKLAR.indexOf(z)>=0?z:"Kolay",false);}else acilis(); saatBaslat();
    W.addEventListener("resize", boyut);
    try { W.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: "matBulmaca" } })); } catch (e) {}
    return true;
  }
  function kapat() {
    tutIptal();durdur(); if (saatZam) clearInterval(saatZam); saatZam = null; if (root) { root.style.display = "none"; root.innerHTML = ""; } st = null;
    W.removeEventListener("resize", boyut);
    try { if (W.ArenaDunyayaDon) W.ArenaDunyayaDon(); } catch (e) {}
  }
  function durdur() { if (zam) clearInterval(zam); zam = null; }

  function acilis() {
    tutIptal();durdur(); st = null;
    var h = '<div class="acilis yeni"><div class="mb-bas"><button class="ib mb-geri" data-a="geri" aria-label="Geri">' + MB_GERI + '</button><div class="mb-hes"><span class="hs">🧮</span><span class="op o1">+</span><span class="op o2">−</span><span class="op o3">×</span><span class="op o4">÷</span></div></div><div class="acust">' + rozetHtml() + seritHtml(profil()) + '</div><div class="mb-logo"><span class="lo l1">×</span><span class="lo l2">×</span><span class="lo l3">÷</span><h2>Matematik Bulmaca</h2></div><p>İşlemler bulmaca gibi kesişir. Boş kareleri alttaki sayılarla doldur, her işlem doğru olsun.</p>';
    var gm = gunlukOku().m >= 1;
    h += '<button class="zb gm" data-a="meydan"><span class="tkv"><i>' + ["OCA", "ŞUB", "MAR", "NİS", "MAY", "HAZ", "TEM", "AĞU", "EYL", "EKİ", "KAS", "ARA"][new Date().getMonth()] + "</i><b>" + new Date().getDate() + '</b></span><span class="gmad">Günlük<br>Meydan Okuma</span><small>' + (gm ? "✓ Bugün<br>çözüldü" : "Bugünün<br>bulmacası<br>· 2× XP") + "</small></button>";
    ZORLUKLAR.forEach(function (z) {
      var rek = Number(oku("arenaMatBulmacaRekor_" + z, 0)) || 0, cz = Number(oku("arenaMatBulmacaSay_" + z, 0)) || 0;
      h += '<button class="zb zr' + ZORLUKLAR.indexOf(z) + '" data-a="basla" data-z="' + z + '"><span class="cub"><i></i><i></i><i></i></span><span class="zad">' + z + '</span><small>' + (cz ? cz + " çözüldü" : "Yeni") + (rek ? "<br>🏆 " + sn(rek) : "") + "</small></button>";
    });
    root.innerHTML = h + "</div>";
    var ilk = root.querySelector(".zb[data-z='" + oku("arenaMatBulmacaZorluk", "Kolay") + "']") || root.querySelector(".zb");
    try { ilk.focus({ preventScroll: true }); } catch (e) {}
  }

  function basla(z, meydan) {
    tutIptal();durdur();
    if (!meydan) yaz("arenaMatBulmacaZorluk", z);
    st = meydan ? Motor.yeniBulmaca("Orta", Motor.tohumRng(Motor.gunTohum(Motor.gunAnahtar()))) : Motor.yeniBulmaca(z);
    st.meydan = !!meydan; z = st.zorluk; sure = 0; odak = "izgara"; havuzSec = 0;
    sec = ilkBos();
    root.innerHTML = '<div class="ust"><button class="ib" data-a="geri" aria-label="Geri">' + MB_GERI + '</button><button class="ib" data-a="yenile" aria-label="Yeni bulmaca">' + MB_YENI + '</button><span class="bos"></span><button class="ib" data-a="menu" aria-label="Zorluk">' + MB_AYAR + '</button></div>' +
      '<div class="bilgi"><span class="zr"></span><span class="sr">00:00</span></div><div class="alan"><div class="izg"></div></div><div class="havuz"></div>' +
      '<div class="alt"><button class="ib" data-a="geriAl" aria-label="Geri al">' + MB_GERIAL + '</button><button class="ib" data-a="sil" aria-label="Kareyi boşalt">' + MB_SIL + '</button><span class="bos"></span><button class="ib ipb" data-a="ipucu" aria-label="İpucu">💡<small></small></button></div>';
    root.querySelector(".zr").textContent = st.meydan ? "📅 Günlük Meydan Okuma" : z;
    zam = setInterval(function () { if (!st || st.bitti || D.hidden) return; sure++; var e = root.querySelector(".sr"); if (e) e.textContent = sn(sure); }, 1000);
    ciz(); boyut();
  }
  function ilkBos(sonra) {
    if (!st) return null;
    var l = st.gizli, i0 = sonra ? l.indexOf(sonra) + 1 : 0;
    for (var i = 0; i < l.length; i++) { var k = l[(i0 + i) % l.length]; if (st.konan[k] === undefined) return k; }
    return null;
  }
  function boyut() {
    if (!st || !root) return; var alan = root.querySelector(".alan"), izg = root.querySelector(".alan .izg"); if (!alan || !izg) return;
    var w = alan.clientWidth - 16, h = alan.clientHeight - 16, s = Math.floor(Math.min((w - (st.sut - 1) * 2) / st.sut, (h - (st.sat - 1) * 2) / st.sat, 58));
    izg.style.gridTemplateColumns = "repeat(" + st.sut + "," + s + "px)"; izg.style.gridTemplateRows = "repeat(" + st.sat + "," + s + "px)";
    izg.style.fontSize = Math.max(11, Math.round(s * (st.sut > 9 ? 0.5 : 0.55))) + "px";
  }
  function izgaraHtml(mini) {
    var dogru = {}, yanlis = {};
    st.esit.forEach(function (e) { var d = Motor.esitDurum(st, e); [0, 2, 4].forEach(function (i) { if (d === "dogru") dogru[e.h[i]] = 1; else if (d === "yanlis") yanlis[e.h[i]] = 1; }); });
    var tam = {}; st.esit.forEach(function (e) { if (Motor.esitDurum(st, e) === "dogru") e.h.forEach(function (q) { tam[q] = 1; }); });
    var h = "";
    for (var r = 0; r < st.sat; r++) for (var c = 0; c < st.sut; c++) {
      var k = r + "," + c, x = st.hucre[k], yer = 'style="grid-row:' + (r + 1) + ";grid-column:" + (c + 1) + '"';
      if (!x) continue;
      var mm = tam[k] ? " m" : "";
      if (x.t === "o") { h += '<div class="h o' + mm + '" ' + yer + ">" + x.v + "</div>"; continue; }
      if (!(k in st.cozum)) { h += '<div class="h n' + mm + '" ' + yer + ">" + x.v + "</div>"; continue; }
      var v = Motor.deger(st, k), cl = "h g" + mm + (v !== undefined ? (yanlis[k] && !dogru[k] ? " y" : " f") : "") + (!mini && k === sec && odak === "izgara" ? " s" : "") + (!mini && k === sec && odak === "havuz" ? " s" : "");
      h += '<div class="' + cl + '" ' + yer + (mini ? "" : ' data-k="' + k + '"') + ">" + (v !== undefined ? v : "") + "</div>";
    }
    return h;
  }
  function ciz() {
    if (!st || !root) return; var izg = root.querySelector(".alan .izg"); if (!izg) return;
    izg.innerHTML = izgaraHtml(false);
    var hv = root.querySelector(".havuz"), bos = st.havuz.filter(function (t) { return !t.yer; });
    if (havuzSec >= bos.length) havuzSec = Math.max(0, bos.length - 1);
    hv.innerHTML = st.havuz.map(function (t) { var i = bos.indexOf(t); return '<button class="tas' + (t.yer ? " k" : "") + (odak === "havuz" && i === havuzSec ? " s" : "") + '" data-t="' + t.id + '">' + t.v + "</button>"; }).join("");
    root.querySelector(".ipb small").textContent = Math.max(0, IPUCU - st.ipucu);
  }
  function kontrol() {
    if (!Motor.bitti(st)) return;
    st.bitti = true; durdur(); odak = "izgara"; sec = null; ciz();
    var z = st.zorluk, kat = Motor.ZORLUK[z].kat, rk = "arenaMatBulmacaRekor_" + z, rek = Number(oku(rk, 0)) || 0, yeni = !st.meydan && (!rek || sure < rek);
    if (yeni) yaz(rk, sure);
    yaz("arenaMatBulmacaSay_" + z, (Number(oku("arenaMatBulmacaSay_" + z, 0)) || 0) + 1);
    try { if (W.Puan) W.Puan.ekle("matBulmaca", kat); } catch (e) {}
    var g0 = gunlukOku(), ilkMeydan = st.meydan && g0.m < 1, g1 = Motor.gunlukIlerle(g0, st.esit.length, ilkMeydan);
    yaz(GK, JSON.stringify(g1));
    var xp = Motor.xpKazanc(z, st.esit.length) * (st.meydan ? 2 : 1), p0 = profil(), p1 = Motor.xpEkle(p0, xp);
    yaz(PK, JSON.stringify({ lv: p1.lv, xp: p1.xp }));
    var odul = Motor.altinKazanc(z) + (ilkMeydan ? 20 : 0) + p1.atla * 50;
    st.son = { yeni: yeni, xp: xp, p0: p0, p1: p1, g0: g0, g1: g1, odul: odul };
    // 1) konfeti, "=" kareleri altına dönüşüp seviye çubuğuna uçar
    konfeti();
    var ust = D.createElement("div"); ust.className = "xpust gizli"; ust.innerHTML = seritHtml(p0, false); root.appendChild(ust);
    setTimeout(function () { ust.classList.remove("gizli"); }, 20);
    var esitler = Array.prototype.filter.call(root.querySelectorAll(".alan .h.o"), function (e) { return e.textContent === "="; }), n = esitler.length, gel = 0;
    var hedef = function () { return merkez(ust.querySelector(".xpp")); };
    esitler.forEach(function (e, i) {
      setTimeout(function () {
        var a = merkez(e); e.style.visibility = "hidden";
        ucur(a, hedef(), "🪙", 0, function () {
          gel++; var ara = Motor.xpEkle(p0, Math.round(xp * gel / n));
          xpYaz(ust, { lv: ara.lv, xp: ara.xp });
          if (gel === n) { var f = D.createElement("b"); f.className = "xpar"; f.textContent = "+" + xp; ust.appendChild(f); }
        });
      }, 350 + i * 80);
    });
    setTimeout(function () { ust.remove(); sonGoster(); }, 350 + n * 80 + 1300);
  }
  function sonGoster() {
    if (!st || !root) return; var s0 = st.son, z = st.zorluk;
    var mini = Math.max(9, Math.min(20, Math.floor(190 / Math.max(st.sut, st.sat))));
    var d = D.createElement("div"); d.className = "son";
    d.innerHTML = seritHtml({ lv: s0.p1.lv, xp: s0.p1.xp }) + '<div class="tac">👑</div><h2>Tebrikler!</h2><div class="minis">' + rozetHtml() + '<div class="mini"><div class="izg" style="grid-template-columns:repeat(' + st.sut + "," + mini + "px);grid-template-rows:repeat(" + st.sat + "," + mini + "px);font-size:" + Math.round(mini * 0.55) + 'px">' + izgaraHtml(true) + "</div></div></div>" +
      '<div class="tablo"><div><span>Zorluk</span><b>' + (st.meydan ? "📅 Meydan Okuma" : z) + "</b></div><div><span>Zaman</span><b>" + sn(sure) + (s0.yeni ? " 🏆" : "") + "</b></div></div>" +
      '<button class="yo" data-a="yeniSec">Yeni Oyun</button><button class="as" data-a="acilis">Ana Sayfa</button>';
    root.appendChild(d);
    if (s0.p1.atla) { var f = D.createElement("b"); f.className = "xpar"; f.style.cssText = "right:auto;left:50%;top:40px;transform:translateX(-50%)"; f.textContent = "Seviye " + s0.p1.lv + "!"; d.appendChild(f); }
    setTimeout(odulGoster, 650);
  }
  function odulGoster() {
    var d = root && root.querySelector(".son"); if (!d || !st) return;
    var k = D.createElement("div"); k.className = "katman odl";
    var reklamVar = !!(W.Ekonomi && W.Ekonomi.reklam);
    k.innerHTML = "<h3>Ödülleri Al</h3><div class=\"yigin\"><b>+" + st.son.odul + '</b><span class="cn">🪙</span></div>' + (reklamVar ? '<button class="talep" data-a="talep">📺 Talep et x3</button>' : "") + '<button class="devam" data-a="devam">Devam Et</button>';
    d.appendChild(k);
    try { k.querySelector("button").focus({ preventScroll: true }); } catch (e) {}
  }
  function topla(n) {
    var k = root.querySelector(".odl"); if (!k || k.dataset.bitti) return; k.dataset.bitti = "1";
    k.querySelectorAll("button").forEach(function (b) { b.style.visibility = "hidden"; });
    var a = merkez(k.querySelector(".yigin .cn")), hd = root.querySelector(".son .alt2"), b = hd ? merkez(hd) : [W.innerWidth / 2, 30], once = altinNe(), adet = 8, gel = 0;
    k.querySelector(".yigin b").textContent = "+" + n;
    altinEkle(n);
    for (var i = 0; i < adet; i++) ucur([a[0] + (Math.random() * 40 - 20), a[1] + (Math.random() * 30 - 15)], b, "🪙", i * 70, function () { gel++; altinYaz(Math.round(once + n * gel / adet)); });
    setTimeout(function () { k.remove(); gorevGoster(st && st.son ? st.son.g0 : null, true); }, adet * 70 + 950);
  }
  function gorevGoster(g0, oto) {
    var d = root.querySelector(".son") || root.querySelector(".acilis"); if (!d) return;
    var eski = root.querySelector(".gnl"); if (eski) eski.remove();
    var g = gunlukOku(), t = Motor.gunlukTamam(g), hazir = t === 3 && !g.sandik;
    var k = D.createElement("div"); k.className = "katman gnl"; k.setAttribute("data-a", "gkapat");
    k.innerHTML = '<div class="gkart"><div class="gbas"><span>📋</span><span>Günlük Görevler</span><span class="bos"></span><small>' + kalan() + '</small><div class="gbar"><i style="width:' + Math.round((g0 ? Motor.gunlukTamam(g0) : t) / 3 * 100) + '%"></i></div><small>' + t + '/3</small><button class="snd' + (hazir ? " hazir" : g.sandik ? " acik" : "") + '" data-a="sandik" aria-label="Sandık">🎁</button></div><div class="gler">' +
      Motor.GOREVLER.map(function (gr) { var v0 = g0 ? g0[gr.id] : g[gr.id], v = g[gr.id]; return '<div class="gl' + (v >= gr.hedef ? " ok" : "") + '" data-g="' + gr.id + '"><b><span>' + v0 + "</span>/" + gr.hedef + (v > v0 ? "<i>↑</i>" : "") + "</b><small>" + gr.ad + "</small></div>"; }).join("") +
      '</div><div class="gipucu">' + (hazir ? "Sandığı aç: +" + Motor.SANDIK + " 🪙" : g.sandik ? "Bugünün sandığı açıldı. Yarın yeni görevler!" : "3 görevi bitir, sandığı aç: +" + Motor.SANDIK + " 🪙") + "</div></div>";
    d.appendChild(k);
    if (g0) setTimeout(function () {
      Motor.GOREVLER.forEach(function (gr) { var e = k.querySelector('.gl[data-g="' + gr.id + '"]'), v0 = g0[gr.id], v = g[gr.id], adim = 0; if (!e || v === v0) return; var s = e.querySelector("span"); var iv = setInterval(function () { adim++; s.textContent = Math.round(v0 + (v - v0) * adim / 12); if (adim >= 12) clearInterval(iv); }, 45); });
      k.querySelector(".gbar i").style.width = Math.round(t / 3 * 100) + "%";
    }, 300);
    if (oto && !hazir) setTimeout(function () { if (k.parentNode) k.remove(); }, 3200);
  }
  function sandikAc() {
    var g = gunlukOku(); if (Motor.gunlukTamam(g) < 3 || g.sandik) return;
    g.sandik = true; yaz(GK, JSON.stringify(g));
    var b = root.querySelector(".gnl .snd"), hd = root.querySelector(".alt2"), once = altinNe(), gel = 0;
    altinEkle(Motor.SANDIK);
    if (b && hd) for (var i = 0; i < 10; i++) ucur(merkez(b), merkez(hd), "🪙", i * 60, function () { gel++; altinYaz(Math.round(once + Motor.SANDIK * gel / 10)); });
    else altinYaz(once + Motor.SANDIK);
    setTimeout(function () { gorevGoster(null, false); root.querySelectorAll(".gbad").forEach(function (e) { e.classList.remove("nok"); }); }, 900);
  }
  function yeniSec() {
    var d = root.querySelector(".son") || root; var k = D.createElement("div"); k.className = "katman altsec"; k.setAttribute("data-a", "skapat");
    var gm = gunlukOku().m >= 1;
    k.innerHTML = '<div class="sheet"><h3>Yeni Oyun</h3>' + ZORLUKLAR.map(function (z) { return '<button class="sec1" data-a="basla" data-z="' + z + '"><span>' + YUZ[z] + "</span>" + z + "</button>"; }).join("") +
      '<button class="sec1" data-a="meydan"><span>📅</span>Günlük Meydan Okuma<small>' + (gm ? "✓ çözüldü" : "2× XP") + "</small></button></div>";
    d.appendChild(k);
    var f = k.querySelector('.sec1[data-z="' + (st ? st.zorluk : "Kolay") + '"]') || k.querySelector(".sec1"); try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function koyDeger(v) { // klavye: sayıya karşılık gelen boş taşı seçili kareye koy
    var t = st.havuz.filter(function (x) { return !x.yer && x.v === v; })[0];
    if (t) tasKoy(t.id);
  }
  function tasKoy(id) {
    if (!st || st.bitti) return;
    if (!sec || !(sec in st.cozum)) sec = ilkBos();
    if (!sec) return;
    if (Motor.koyTas(st, sec, id)) { var s0 = sec; sec = ilkBos(s0) || s0; }
    ciz(); kontrol();
  }
  // Sürükle-bırak (sahip 2026-12-15 "Kaydırma olmuyor"): taşı kareye kaydır; konmuş sayıyı başka kareye taşı ya da dışarı at
  var tut = null, yut = false;
  function tutIptal(){if(!tut)return;var x=tut;tut=null;W.removeEventListener("pointermove",tutHareket);W.removeEventListener("pointerup",tutBitir);W.removeEventListener("pointercancel",tutBitir);if(x.g)x.g.remove();if(x.el)x.el.classList.remove("kaynak");if(x.hd)x.hd.classList.remove("hd");yut=false;}
  function tutBasla(e) {
    if (!st || st.bitti || tut || (e.button !== undefined && e.button > 0)) return;
    var t = e.target.closest(".tas:not(.k)"), h = t ? null : e.target.closest(".h.g[data-k]");
    if (!t && !(h && st.konan[h.getAttribute("data-k")] !== undefined)) return;
    tut = { el: t || h, tas: t ? Number(t.getAttribute("data-t")) : null, k: h ? h.getAttribute("data-k") : null, x: e.clientX, y: e.clientY, g: null, hd: null, id: e.pointerId,round:st };
    W.addEventListener("pointermove", tutHareket, { passive: false }); W.addEventListener("pointerup", tutBitir); W.addEventListener("pointercancel", tutBitir);
  }
  function hucreAlti(x, y) { var e = D.elementFromPoint(x, y); return e && e.closest ? e.closest("#mbk .alan .h.g[data-k]") : null; }
  function tutHareket(e) {
    if (!tut || e.pointerId !== tut.id) return;if(!st||st!==tut.round||st.bitti||!acik()){tutIptal();return;}
    if (!tut.g) {
      if (Math.abs(e.clientX - tut.x) + Math.abs(e.clientY - tut.y) < 10) return;
      tut.g = D.createElement("div"); tut.g.className = "surukle"; tut.g.textContent = tut.el.textContent; root.appendChild(tut.g); tut.el.classList.add("kaynak");
    }
    e.preventDefault();
    tut.g.style.transform = "translate(" + (e.clientX - 23) + "px," + (e.clientY - 60) + "px) scale(1.1)";
    var h = hucreAlti(e.clientX, e.clientY - 37);
    if (h !== tut.hd) { if (tut.hd) tut.hd.classList.remove("hd"); tut.hd = h; if (h) h.classList.add("hd"); }
  }
  function tutBitir(e) {
    if (!tut || (e.pointerId !== undefined && e.pointerId !== tut.id)) return;
    W.removeEventListener("pointermove", tutHareket); W.removeEventListener("pointerup", tutBitir); W.removeEventListener("pointercancel", tutBitir);
    var t = tut; tut = null;
    if (!t.g) return; // kaydırma yok: normal dokunuş (click) çalışır
    yut = true; setTimeout(function () { yut = false; }, 350);
    t.g.remove(); t.el.classList.remove("kaynak"); if (t.hd) t.hd.classList.remove("hd");
    if(!st||st!==t.round||st.bitti||!acik())return;if(e.type==="pointercancel"){ciz();return;}
    var hk = t.hd ? t.hd.getAttribute("data-k") : null;
    odak = "izgara";
    if (t.tas !== null) { if (hk) { sec = hk; tasKoy(t.tas); return; } }
    else if (hk !== t.k) {
      var id = st.konan[t.k]; Motor.cikar(st, t.k);
      if (hk) { sec = hk; tasKoy(id); return; }
      sec = t.k;
    }
    ciz(); kontrol();
  }
  function tikla(e) {
    if (yut) { yut = false; return; }
    var b = e.target.closest("[data-a],[data-k],[data-t]"); if (!b || !root.contains(b)) return;
    var a = b.getAttribute("data-a");
    if (a === "geri") return kapat();
    if (a === "basla") return basla(b.getAttribute("data-z"));
    if (a === "meydan") return basla("Orta", true);
    if (a === "gorev") return gorevGoster(null, false);
    if (a === "gkapat") { if (e.target === b) b.remove(); return; }
    if (a === "skapat") { if (e.target === b) b.remove(); return; }
    if (a === "sandik") return sandikAc();
    if (a === "yeniSec") return yeniSec();
    if (a === "devam") return topla(st && st.son ? st.son.odul : 0);
    if (a === "talep") {
      if (!st || !st.son) return; var n = st.son.odul; root.style.zIndex = "99990";
      try { W.Ekonomi.reklam("odul", function (ok) { root.style.zIndex = ""; topla(ok ? n * 3 : n); }); } catch (x) { root.style.zIndex = ""; topla(n); }
      return;
    }
    if (a === "acilis" || a === "menu") return acilis();
    if (a === "tekrar" || a === "yenile") return basla(st ? st.zorluk : oku("arenaMatBulmacaZorluk", "Kolay"));
    if (!st || st.bitti) return;
    if (a === "geriAl") { Motor.geriAl(st); ciz(); return; }
    if (a === "sil") { if (sec) Motor.cikar(st, sec); ciz(); return; }
    if (a === "ipucu") { if (st.ipucu >= IPUCU) return; var k = Motor.ipucuVer(st, sec); if (k) sec = ilkBos(k) || k; ciz(); kontrol(); return; }
    var hk = b.getAttribute("data-k");
    if (hk) { odak = "izgara"; if (hk === sec && st.konan[hk] !== undefined) Motor.cikar(st, hk); sec = hk; ciz(); return; }
    var t = b.getAttribute("data-t"); if (t !== null) { odak = "izgara"; tasKoy(Number(t)); }
  }
  function komsu(dr, dc) { // seçili kareden ok yönündeki en yakın gizli kare
    if (!sec) { sec = ilkBos() || st.gizli[0]; return; }
    var p = sec.split(",").map(Number), en = null, ed = 1e9;
    st.gizli.forEach(function (k) {
      if (k === sec) return; var q = k.split(",").map(Number), y = q[0] - p[0], x = q[1] - p[1];
      var ileri = dr ? y * dr : x * dc, yan = dr ? Math.abs(x) : Math.abs(y);
      if (ileri <= 0) return; var d = ileri + yan * 2.5; if (d < ed) { ed = d; en = k; }
    });
    if (en) sec = en;
  }
  D.addEventListener("keydown", function (e) {
    if (!acik()) return; var k = e.key, kul = true;
    if (k === "Escape" || k === "GoBack" || k === "BrowserBack") {
      e.preventDefault(); e.stopPropagation();
      var ky = root.querySelector(".gnl,.altsec");
      if (ky) ky.remove(); else if (root.querySelector(".odl")) topla(st && st.son ? st.son.odul : 0);
      else if (st && odak === "havuz") { odak = "izgara"; ciz(); } else if (st && !st.bitti) acilis(); else if (st && st.bitti) acilis(); else kapat();
      return;
    }
    if (!st || st.bitti || root.querySelector(".son")) {
      if (k === "ArrowDown" || k === "ArrowUp") { var kat = root.querySelector(".gnl,.altsec,.odl") || root, bl = Array.prototype.slice.call(kat.querySelectorAll("button[data-a]:not([data-a=geri])")), i = bl.indexOf(D.activeElement); var n = bl[(i + (k === "ArrowDown" ? 1 : bl.length - 1)) % bl.length]; if (n) n.focus(); e.preventDefault(); e.stopPropagation(); }
      else if (k === "Enter" || k === " ") { var f = root.contains(D.activeElement) && D.activeElement.matches("button") ? D.activeElement : (root.querySelector(".gnl,.altsec,.odl") || root).querySelector("button[data-a=basla],button.yo,button.talep,button.devam,button.sec1,button.snd"); if (f) { e.preventDefault(); e.stopPropagation(); f.click(); } }
      return;
    }
    var bos = st.havuz.filter(function (t) { return !t.yer; });
    if (odak === "havuz") {
      if (k === "ArrowLeft") havuzSec = Math.max(0, havuzSec - 1);
      else if (k === "ArrowRight") havuzSec = Math.min(bos.length - 1, havuzSec + 1);
      else if (k === "ArrowUp") odak = "izgara";
      else if (k === "Enter" || k === " ") { odak = "izgara"; if (bos[havuzSec]) { tasKoy(bos[havuzSec].id); e.preventDefault(); e.stopPropagation(); return; } }
      else kul = false;
    } else if (k === "ArrowLeft") komsu(0, -1); else if (k === "ArrowRight") komsu(0, 1); else if (k === "ArrowUp") komsu(-1, 0); else if (k === "ArrowDown") komsu(1, 0);
    else if (k === "Enter" || k === " ") { odak = "havuz"; havuzSec = 0; }
    else if (k === "Backspace" || k === "Delete" || k === "x" || k === "X") { if (sec) Motor.cikar(st, sec); }
    else if (k === "z" || k === "Z" || k === "u" || k === "U") Motor.geriAl(st);
    else if (k === "h" || k === "H" || k === "y" || k === "Y") { if (st.ipucu < IPUCU) { var ik = Motor.ipucuVer(st, sec); if (ik) sec = ilkBos(ik) || ik; } }
    else if (/^[0-9]$/.test(k)) {
      yaziTampon += k; clearTimeout(yaziZam);
      var v = Number(yaziTampon), uzun = st.havuz.some(function (t) { return !t.yer && String(t.v).indexOf(yaziTampon) === 0 && t.v !== v; });
      if (!uzun) { yaziTampon = ""; koyDeger(v); } else yaziZam = setTimeout(function () { var x = Number(yaziTampon); yaziTampon = ""; koyDeger(x); }, 700);
      e.preventDefault(); e.stopPropagation(); return;
    } else kul = false;
    if (kul) { e.preventDefault(); e.stopPropagation(); ciz(); kontrol(); }
  }, true);

  W.ArenaMatBulmaca = { ac: ac, kapat: kapat, acik: acik, motor: Motor, durum: function () { return st; } };
  W.ArenaMiniOyunlar = Object.assign({}, prev || {}, {
    ac: function (k) { if (k === "matBulmaca") return ac(true); return prev && prev.ac ? prev.ac(k) : false; },
    varMi: function (k) { return k === "matBulmaca" || !!(prev && prev.varMi && prev.varMi(k)); },
    kapat: function () { if (acik()) kapat(); else if (prev && prev.kapat) prev.kapat(); },
    liste: function () { var l = prev && prev.liste ? prev.liste() : []; return l.indexOf("matBulmaca") < 0 ? l.concat("matBulmaca") : l; }
  });
  D.addEventListener("anasayfa", function () { if (acik()) { durdur(); root.style.display = "none"; st = null; } });
})(typeof window !== "undefined" ? window : {});
