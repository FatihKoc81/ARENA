/* masa-cozucu.js — Okey ve 101 için taş çözücü (tarayıcı + Node testleri).
   Taş: {c:'red'|'blue'|'black'|'yellow'|'joker', n:1..13 (sahte okeyde 0), id}.
   okey: {c,n} — göstergenin bir üstü. Gerçek okey taşları joker (W) sayılır; sahte okey okeyin yerini tutar. */
(function (root) {
  "use strict";
  var RENK = ["red", "blue", "black", "yellow"];

  function normal(t, okey) {
    if (t.c === "joker") return { w: false, ci: RENK.indexOf(okey.c), n: okey.n, t: t };
    if (t.c === okey.c && t.n === okey.n) return { w: true, t: t };
    return { w: false, ci: RENK.indexOf(t.c), n: t.n, t: t };
  }
  function deger(v) { return v === 14 ? 1 : v; }

  /* Seri/grup çözücü. mod 'cover' (en çok taş) veya 'points' (en yüksek puan, 101 açılışı).
     Sonuç: {score, sets:[[tas...]], left:[tas...]} — sets içindeki taşlar dizilmiş sırada. */
  function coz(tiles, okey, mod) {
    mod = mod || "cover";
    var cnt = [], i, n;
    for (i = 0; i < 4; i++) { cnt.push([]); for (n = 0; n <= 14; n++) cnt[i].push(0); }
    var bucket = {}, wilds = [];
    tiles.forEach(function (t) {
      var x = normal(t, okey);
      if (x.w) { wilds.push(t); return; }
      cnt[x.ci][x.n]++;
      var k = x.ci + ":" + x.n; (bucket[k] = bucket[k] || []).push(t);
    });
    var memo = new Map();
    function key(w) { var s = ""; for (var a = 0; a < 4; a++) for (var b = 1; b <= 13; b++) s += cnt[a][b]; return s + "|" + w; }
    function dfs(w) {
      var ci = -1, n = 0;
      outer: for (var a = 0; a < 4; a++) for (var b = 1; b <= 13; b++) if (cnt[a][b] > 0) { ci = a; n = b; break outer; }
      if (ci < 0) return { score: 0, sets: [], w: w };
      var k = key(w);
      if (memo.has(k)) return memo.get(k);
      var best;
      /* 1) bu taşı kullanma */
      cnt[ci][n]--;
      var r0 = dfs(w);
      best = { score: r0.score, sets: r0.sets, w: r0.w };
      /* 2) grup: aynı sayı, farklı renk (sonraki renklerden) + joker */
      var diger = [];
      for (var c2 = ci + 1; c2 < 4; c2++) if (cnt[c2][n] > 0) diger.push(c2);
      var m = diger.length;
      for (var mask = 0; mask < (1 << m); mask++) {
        var sec = [];
        for (var q = 0; q < m; q++) if (mask & (1 << q)) sec.push(diger[q]);
        for (var kw = 0; kw <= w; kw++) {
          var boy = 1 + sec.length + kw;
          if (boy < 3 || boy > 4) continue;
          sec.forEach(function (c) { cnt[c][n]--; });
          var r = dfs(w - kw);
          sec.forEach(function (c) { cnt[c][n]++; });
          var sc = r.score + (mod === "points" ? n * boy : boy);
          if (sc > best.score) {
            var set = [[ci, n]].concat(sec.map(function (c) { return [c, n]; }));
            for (var z = 0; z < kw; z++) set.push(["W", n]);
            best = { score: sc, sets: r.sets.concat([set]), w: r.w };
          }
        }
      }
      /* 3) seri: bu taşın yer aldığı seriler. 1 hem başta (1) hem 13'ten sonra (14) olabilir. */
      var konumlar = n === 1 ? [1, 14] : [n];
      konumlar.forEach(function (p) {
        for (var s = p; s >= 1; s--) {
          /* p'nin altındaki elemanlar: p=14 ise gerçek taş (henüz işlenmedi) olabilir, değilse joker */
          var altW = 0, altReal = [];
          var ok = true;
          for (var v = s; v < p; v++) {
            if (p === 14 && v >= 2 && cnt[ci][v] > 0) altReal.push(v); else altW++;
          }
          if (altW > w) { if (p !== 14) break; else continue; }
          if (p - s > 12) break;
          altReal.forEach(function (v) { cnt[ci][v]--; });
          /* üst uzatma */
          var ustReal = [], ustW = 0;
          for (var e = p; e <= 14; e++) {
            if (e > p) {
              var vv = e;
              if (vv === 14) { if (s === 1 || p === 14) break; /* 1 iki kez olamaz */ }
              var realVar = vv <= 13 && cnt[ci][vv] > 0;
              if (realVar) { ustReal.push(vv); cnt[ci][vv]--; } else { ustW++; }
              if (altW + ustW > w) { if (realVar) { ustReal.pop(); cnt[ci][vv]++; } else ustW--; break; }
            }
            var len = e - s + 1;
            if (len > 13) break;
            if (len >= 3) {
              var r = dfs(w - altW - ustW);
              var pts = 0; for (var u = s; u <= e; u++) pts += deger(u);
              var sc = r.score + (mod === "points" ? pts : len);
              if (sc > best.score) {
                var set = [];
                for (var u2 = s; u2 <= e; u2++) {
                  if (u2 === p) set.push([ci, n]);
                  else if (u2 < p) set.push(altReal.indexOf(u2) >= 0 ? [ci, u2] : ["W", deger(u2)]);
                  else set.push(ustReal.indexOf(u2) >= 0 ? [ci, u2] : ["W", deger(u2)]);
                }
                best = { score: sc, sets: r.sets.concat([set]), w: r.w };
              }
            }
          }
          ustReal.forEach(function (v) { cnt[ci][v]++; });
          altReal.forEach(function (v) { cnt[ci][v]++; });
          if (!ok) break;
        }
      });
      cnt[ci][n]++;
      memo.set(k, best);
      return best;
    }
    var res = dfs(wilds.length);
    /* taşları gerçek nesnelere dönüştür */
    var havuz = {}; Object.keys(bucket).forEach(function (k) { havuz[k] = bucket[k].slice(); });
    var wh = wilds.slice();
    var sets = res.sets.map(function (set) {
      return set.map(function (x) {
        if (x[0] === "W") { var t = wh.pop(); return { t: t, v: x[1], w: true }; }
        return { t: havuz[x[0] + ":" + x[1]].pop(), v: x[1], w: false };
      });
    });
    /* kalan jokerleri uygun perlere ekle */
    var score = res.score;
    while (wh.length) {
      var eklendi = false;
      for (var si = 0; si < sets.length && !eklendi; si++) {
        var st = sets[si], grup = st.length > 1 && st[0].v === st[1].v && st.every(function (x) { return x.v === st[0].v; });
        if (grup && st.length < 4) { st.push({ t: wh.pop(), v: st[0].v, w: true }); eklendi = true; if (mod === "points") score += st[0].v; else score++; }
        else if (!grup && st.length < 13) {
          var son = st[st.length - 1].v, ilk = st[0].v;
          if (son < 13 || (son === 13 && ilk !== 1)) { var nv = son === 13 ? 1 : son + 1; st.push({ t: wh.pop(), v: nv, w: true }); eklendi = true; score += mod === "points" ? nv : 1; }
          else if (ilk > 1) { st.unshift({ t: wh.pop(), v: ilk - 1, w: true }); eklendi = true; score += mod === "points" ? ilk - 1 : 1; }
        }
      }
      if (!eklendi) break;
    }
    var kullanilan = new Set();
    sets.forEach(function (st) { st.forEach(function (x) { kullanilan.add(x.t.id); }); });
    return {
      score: score,
      sets: sets.map(function (st) { return st.map(function (x) { return x.t; }); }),
      values: sets.map(function (st) { return st.map(function (x) { return x.v; }); }),
      left: tiles.filter(function (t) { return !kullanilan.has(t.id); })
    };
  }

  /* Çift sayısı (aynı renk+sayı ikilisi; joker herhangi bir taşla çift olur). */
  function ciftler(tiles, okey) {
    var say = {}, w = [], ciftler = [], tekler = [];
    tiles.forEach(function (t) { var x = normal(t, okey); if (x.w) { w.push(t); return; } var k = x.ci + ":" + x.n; (say[k] = say[k] || []).push(t); });
    Object.keys(say).forEach(function (k) { var a = say[k]; while (a.length >= 2) ciftler.push([a.pop(), a.pop()]); if (a.length) tekler.push(a.pop()); });
    while (w.length && tekler.length) ciftler.push([tekler.pop(), w.pop()]);
    while (w.length >= 2) ciftler.push([w.pop(), w.pop()]);
    return { pairs: ciftler, left: tekler.concat(w) };
  }

  /* Tek bir dizinin (masadaki per ya da ıstakadaki grup) geçerliliği. */
  function gecerli(tiles, okey) {
    if (!tiles || tiles.length < 3 || tiles.length > 13) return null;
    var xs = tiles.map(function (t) { return normal(t, okey); });
    var real = xs.filter(function (x) { return !x.w; }), wc = xs.length - real.length;
    if (!real.length) return null;
    /* grup */
    if (xs.length <= 4 && real.every(function (x) { return x.n === real[0].n; })) {
      var renkler = new Set(real.map(function (x) { return x.ci; }));
      if (renkler.size === real.length) {
        return { tur: "grup", sira: real.map(function (x) { return x.t; }).concat(xs.filter(function (x) { return x.w; }).map(function (x) { return x.t; })), puan: real[0].n * xs.length, degerler: xs.map(function () { return real[0].n; }) };
      }
    }
    /* seri */
    if (!real.every(function (x) { return x.ci === real[0].ci; })) return null;
    var denemeler = [real.map(function (x) { return x.n; })];
    if (real.some(function (x) { return x.n === 1; })) denemeler.push(real.map(function (x) { return x.n === 1 ? 14 : x.n; }));
    var enIyi = null;
    denemeler.forEach(function (ns) {
      var sirali = ns.slice().sort(function (a, b) { return a - b; });
      for (var i = 1; i < sirali.length; i++) if (sirali[i] === sirali[i - 1]) return;
      var L = xs.length, lo = sirali[0], hi = sirali[sirali.length - 1];
      if (hi - lo + 1 > L) return;
      /* jokerleri önce üste, sonra alta koy (daha yüksek puan) */
      for (var s = Math.min(lo, 14 - L + 1); s >= Math.max(1, hi - L + 1); s--) {
        var e = s + L - 1;
        if (e > 14 || s < 1) continue;
        if (e === 14 && s === 1) continue;
        var pts = 0; for (var v = s; v <= e; v++) pts += deger(v);
        if (!enIyi || pts > enIyi.pts) enIyi = { s: s, e: e, ns: ns, pts: pts };
        break;
      }
    });
    if (!enIyi) return null;
    var sira = [], degerler = [], jokerler = xs.filter(function (x) { return x.w; }).map(function (x) { return x.t; });
    for (var v = enIyi.s; v <= enIyi.e; v++) {
      var idx = enIyi.ns.indexOf(v);
      if (idx >= 0) { sira.push(real[idx].t); } else sira.push(jokerler.pop());
      degerler.push(deger(v));
    }
    return { tur: "seri", sira: sira, puan: enIyi.pts, degerler: degerler };
  }
  function ciftMi(a, okey) {
    if (!a || a.length !== 2) return false;
    var x = normal(a[0], okey), y = normal(a[1], okey);
    return x.w || y.w || (x.ci === y.ci && x.n === y.n);
  }

  /* Okey bitti mi? 14 taşın tamamı perlere ayrılıyor ya da 7 çift. */
  function okeyBitti(tiles, okey) {
    if (tiles.length !== 14) return false;
    if (ciftler(tiles, okey).pairs.length >= 7) return "cift";
    return coz(tiles, okey, "cover").score >= 14 ? "seri" : false;
  }

  /* Bot değerlendirmesi: perlere giren taşlar + kalan taşların birbirine yakınlığı. */
  function puanla(tiles, okey, mod) {
    var r = coz(tiles, okey, mod === "points" ? "points" : "cover");
    var p = 0, L = r.left.map(function (t) { return normal(t, okey); });
    for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) {
      var a = L[i], b = L[j];
      if (a.w || b.w) { p += 3; continue; }
      if (a.ci === b.ci) { var d = Math.abs(a.n - b.n); if (d === 1 || d === 12) p += 4; else if (d === 2 || d === 11) p += 2; else if (d === 0) p += 1; }
      else if (a.n === b.n) p += 3;
    }
    var cf = ciftler(tiles, okey).pairs.length;
    var ana = mod === "points" ? r.score + p * 2 : r.score * 10 + p;
    if (mod !== "points" && cf >= 5) ana = Math.max(ana, cf * 21);
    return ana;
  }

  var API = { RENK: RENK, coz: coz, ciftler: ciftler, gecerli: gecerli, ciftMi: ciftMi, okeyBitti: okeyBitti, puanla: puanla, normal: normal };
  if (typeof module === "object" && module.exports) module.exports = API;
  else root.ArenaTasCozucu = API;
})(typeof window !== "undefined" ? window : this);
