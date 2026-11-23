// tavla-motor.js — ARENA Canlı Salon için saf tavla (backgammon) kural motoru.
// DOM'a bağımlı değildir; tarayıcıda window.TavlaMotor, Node'da module.exports olarak kullanılır.
//
// Durum biçimi (Firebase'e olduğu gibi yazılır):
//   n     : 24 elemanlı dizi. +k = beyazın (oyuncu 0) k taşı, -k = siyahın (oyuncu 1) k taşı.
//           Beyaz 23 → 0 yönünde ilerler ve 0'ın altından toplar; siyah 0 → 23 yönünde ilerler.
//   bar   : [beyazKırık, siyahKırık]
//   off   : [beyazToplanan, siyahToplanan]
//   sira  : 0 | 1  (sıradaki oyuncu)
//   zar   : [a, b] | null  (atılmış zarlar; null ise sıradaki oyuncu zar atmalı)
//   kalan : kullanılmamış zar değerleri (çift gelirse 4 adet)
//   kazanan: -1 | 0 | 1,  mars: true ise kaybeden hiç taş toplayamadı (2 puan)
//   hamle : her geçerli değişiklikte artan sayaç (çakışma kontrolü için)
(function (kok) {
  "use strict";
  var BAR = -1, DIS = -2;

  function yeniOyun() {
    var n = new Array(24).fill(0);
    n[23] = 2; n[12] = 5; n[7] = 3; n[5] = 5;
    n[0] = -2; n[11] = -5; n[16] = -3; n[18] = -5;
    return { n: n, bar: [0, 0], off: [0, 0], sira: 0, zar: null, kalan: [], kazanan: -1, mars: false, hamle: 0, son: null };
  }
  function kopya(s) {
    return { n: s.n.slice(), bar: s.bar.slice(), off: s.off.slice(), sira: s.sira, zar: s.zar ? s.zar.slice() : null,
      kalan: (s.kalan || []).slice(), kazanan: s.kazanan == null ? -1 : s.kazanan, mars: !!s.mars, hamle: s.hamle | 0, son: s.son || null };
  }
  // Firebase boş dizileri silebilir / nesneye çevirebilir: güvenli biçimde normalleştir.
  function normal(s) {
    if (!s) return null;
    function dz(v, len) { var a = []; for (var i = 0; i < len; i++) a.push(v && v[i] != null ? Number(v[i]) : 0); return a; }
    var k = [];
    if (s.kalan) { if (Array.isArray(s.kalan)) k = s.kalan.filter(function (x) { return x != null; }).map(Number); else Object.keys(s.kalan).forEach(function (x) { k.push(Number(s.kalan[x])); }); }
    return { n: dz(s.n, 24), bar: dz(s.bar, 2), off: dz(s.off, 2), sira: s.sira | 0, zar: s.zar ? dz(s.zar, 2) : null, kalan: k,
      kazanan: s.kazanan == null ? -1 : Number(s.kazanan), mars: !!s.mars, hamle: s.hamle | 0, son: s.son || null };
  }
  function yon(p) { return p === 0 ? -1 : 1; }
  function benim(s, i, p) { return p === 0 ? s.n[i] > 0 : s.n[i] < 0; }
  function rakipSay(s, i, p) { return p === 0 ? Math.max(0, -s.n[i]) : Math.max(0, s.n[i]); }
  function evde(s, p) {
    if (s.bar[p] > 0) return false;
    for (var i = 0; i < 24; i++) {
      if (!benim(s, i, p)) continue;
      if (p === 0 && i > 5) return false;
      if (p === 1 && i < 18) return false;
    }
    return true;
  }
  // Tek zarla yapılabilecek ham hamleler (zar kullanım zorunluluğu hariç).
  function tekZar(s, p, d) {
    var m = [], dir = yon(p);
    if (s.bar[p] > 0) {
      var g = p === 0 ? 24 - d : d - 1;
      if (rakipSay(s, g, p) < 2) m.push({ from: BAR, to: g, die: d, hit: rakipSay(s, g, p) === 1 });
      return m;
    }
    var topla = evde(s, p);
    for (var i = 0; i < 24; i++) {
      if (!benim(s, i, p)) continue;
      var t = i + dir * d;
      if (t >= 0 && t < 24) {
        if (rakipSay(s, t, p) < 2) m.push({ from: i, to: t, die: d, hit: rakipSay(s, t, p) === 1 });
      } else if (topla) {
        var mesafe = p === 0 ? i + 1 : 24 - i;
        if (mesafe === d) m.push({ from: i, to: DIS, die: d, hit: false });
        else if (d > mesafe) {
          // Büyük zarla toplama: daha geride taş yoksa izin verilir.
          var geride = false;
          for (var j = 0; j < 24; j++) {
            if (!benim(s, j, p)) continue;
            var mj = p === 0 ? j + 1 : 24 - j;
            if (mj > mesafe) { geride = true; break; }
          }
          if (!geride) m.push({ from: i, to: DIS, die: d, hit: false });
        }
      }
    }
    return m;
  }
  function uygula(s, mv) {
    var p = s.sira, r = kopya(s), v = p === 0 ? 1 : -1;
    if (mv.from === BAR) r.bar[p]--; else r.n[mv.from] -= v;
    if (mv.to === DIS) r.off[p]++;
    else {
      if (rakipSay(r, mv.to, p) === 1) { r.n[mv.to] = 0; r.bar[1 - p]++; }
      r.n[mv.to] += v;
    }
    var k = r.kalan.indexOf(mv.die); if (k >= 0) r.kalan.splice(k, 1);
    r.hamle++;
    r.son = { from: mv.from, to: mv.to, p: p, hit: !!mv.hit };
    if (r.off[p] >= 15) { r.kazanan = p; r.mars = r.off[1 - p] === 0; r.kalan = []; }
    return r;
  }
  function farkliZarlar(k) { var o = []; k.forEach(function (d) { if (o.indexOf(d) < 0) o.push(d); }); return o; }
  // Bu durumdan itibaren kaç zar daha kullanılabilir (en fazla)?
  function enFazla(s, derin) {
    if (!s.kalan.length || s.kazanan >= 0) return 0;
    var best = 0, zl = farkliZarlar(s.kalan);
    for (var a = 0; a < zl.length; a++) {
      var ms = tekZar(s, s.sira, zl[a]);
      for (var b = 0; b < ms.length; b++) {
        var v = 1 + enFazla(uygula(s, ms[b]), derin + 1);
        if (v > best) best = v;
        if (best === s.kalan.length) return best;
      }
    }
    return best;
  }
  // Kurallara tam uygun tek adım hamleler: mümkün olan en çok zarı kullanmak zorunludur;
  // yalnız biri kullanılabiliyorsa büyük zar kullanılmalıdır.
  function gecerli(s) {
    if (!s || s.kazanan >= 0 || !s.zar || !s.kalan.length) return [];
    var maks = enFazla(s, 0);
    if (!maks) return [];
    var zl = farkliZarlar(s.kalan), out = [];
    zl.forEach(function (d) {
      tekZar(s, s.sira, d).forEach(function (m) {
        if (1 + enFazla(uygula(s, m), 1) === maks) out.push(m);
      });
    });
    if (maks === 1 && s.kalan.length === 2 && s.kalan[0] !== s.kalan[1]) {
      var buyuk = Math.max(s.kalan[0], s.kalan[1]);
      if (out.some(function (m) { return m.die === buyuk; })) out = out.filter(function (m) { return m.die === buyuk; });
    }
    return out;
  }
  function zarAt(s, a, b) {
    var r = kopya(s);
    r.zar = [a, b]; r.kalan = a === b ? [a, a, a, a] : [a, b]; r.hamle++; r.son = null;
    return r;
  }
  function siraGec(s) {
    var r = kopya(s);
    r.sira = 1 - r.sira; r.zar = null; r.kalan = []; r.hamle++;
    return r;
  }
  // Hamle dizisinin bitip bitmediği: kalan zar yoksa ya da hiçbir geçerli hamle kalmadıysa sıra geçer.
  function turBitti(s) { return s.kazanan >= 0 || (!!s.zar && gecerli(s).length === 0); }
  function pip(s, p) {
    var t = s.bar[p] * 25;
    for (var i = 0; i < 24; i++) if (benim(s, i, p)) t += Math.abs(s.n[i]) * (p === 0 ? i + 1 : 24 - i);
    return t;
  }
  // Basit ama makul bot: zar kullanan tüm dizileri dener, değerlendirme fonksiyonuna göre en iyisini seçer.
  function botDizisi(s) {
    var p = s.sira, enIyi = null, enPuan = -1e9;
    function deg(x) {
      var sc = 0, q = 1 - p;
      sc += (pip(x, q) - pip(x, p)) * 1.0;
      sc += x.off[p] * 6 + x.bar[q] * 12;
      for (var i = 0; i < 24; i++) {
        if (!benim(x, i, p)) continue;
        var c = Math.abs(x.n[i]);
        if (c >= 2) sc += (p === 0 ? (i <= 5 ? 5 : 2.5) : (i >= 18 ? 5 : 2.5));
        else {
          // açık taş: rakibin önünde ve menzilinde ise ceza
          var tehlike = 0;
          for (var j = 0; j < 24; j++) {
            if (!(q === 0 ? x.n[j] > 0 : x.n[j] < 0)) continue;
            var dist = q === 0 ? j - i : i - j;
            if (dist > 0 && dist <= 12) tehlike += dist <= 6 ? 2 : 1;
          }
          if (x.bar[q] > 0) tehlike += 2;
          sc -= tehlike * 1.6 * (p === 0 ? (24 - i) / 24 + 0.5 : (i + 1) / 24 + 0.5);
        }
      }
      if (x.kazanan === p) sc += 10000;
      return sc;
    }
    function ara(x, yol, n) {
      var g = gecerli(x);
      if (!g.length || n > 40) {
        var v = deg(x);
        if (v > enPuan) { enPuan = v; enIyi = yol.slice(); }
        return;
      }
      var gorulen = {};
      for (var i = 0; i < g.length; i++) {
        var k = g[i].from + ">" + g[i].to + ":" + g[i].die;
        if (gorulen[k]) continue; gorulen[k] = 1;
        yol.push(g[i]); ara(uygula(x, g[i]), yol, n + 1); yol.pop();
      }
    }
    ara(s, [], 0);
    return enIyi || [];
  }

  var API = { BAR: BAR, DIS: DIS, yeniOyun: yeniOyun, normal: normal, kopya: kopya, gecerli: gecerli, uygula: uygula,
    zarAt: zarAt, siraGec: siraGec, turBitti: turBitti, pip: pip, evde: evde, botDizisi: botDizisi };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else kok.TavlaMotor = API;
})(typeof window !== "undefined" ? window : this);
