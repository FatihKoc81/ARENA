/* okey101-motor.js — 101 Okey kural motoru (DOM'suz). Hem botlara karşı oyunda hem çevrimiçi odada kurucu
   (host) bu motorla oynatır; durum tamamen JSON'dur (Firebase'e metin olarak yazılır).
   Taş kimliği: 0..103 normal (renk = id/26, sayı = (id%26)/2 + 1), 104-105 sahte okey.
   Koltuklar 0..3; sıra 0→1→2→3 (her oyuncu sağındakine atar). Oyuncu s, disc[s]'ye atar ve disc[(s+3)%4]'ten alır. */
(function (kok) {
  "use strict";

  function tas(id) { id = +id; if (id >= 104) return { id: id, c: -1, n: 0, fake: true }; return { id: id, c: Math.floor(id / 26), n: Math.floor((id % 26) / 2) + 1, fake: false }; }
  function wild(t, ok) { return !t.fake && t.c === ok.c && t.n === ok.n; }
  function eff(t, ok) { return t.fake ? { c: ok.c, n: ok.n } : { c: t.c, n: t.n }; }

  function seri(ts, ok) {
    var L = ts.length; if (L < 3) return -1; var col = null, first = -1;
    for (var i = 0; i < L; i++) { var t = ts[i]; if (wild(t, ok)) continue; var e = eff(t, ok); if (col === null) col = e.c; else if (e.c !== col) return -1; if (first < 0) first = i; }
    if (first < 0) return -1;
    var fn = eff(ts[first], ok).n, starts = [fn - first]; if (fn === 1) starts.push(14 - first);
    for (var k = 0; k < starts.length; k++) {
      var s = starts[k]; if (s < 1 || s + L - 1 > 14) continue; var iyi = true, p = 0;
      for (var j = 0; j < L; j++) { var v = s + j, x = ts[j]; if (!wild(x, ok)) { var n = eff(x, ok).n; if (!(n === v || (n === 1 && v === 14))) { iyi = false; break; } } p += v === 14 ? 1 : v; }
      if (iyi) return p;
    }
    return -1;
  }
  function grup(ts, ok) {
    var L = ts.length; if (L < 3 || L > 4) return -1; var n = null, real = 0, cs = {};
    for (var i = 0; i < L; i++) { var t = ts[i]; if (wild(t, ok)) continue; var e = eff(t, ok); real++; if (n === null) n = e.n; else if (e.n !== n) return -1; if (cs[e.c]) return -1; cs[e.c] = 1; }
    return real ? n * L : -1;
  }
  function cift(ts, ok) { if (ts.length !== 2) return false; if (wild(ts[0], ok) || wild(ts[1], ok)) return true; var a = eff(ts[0], ok), b = eff(ts[1], ok); return a.c === b.c && a.n === b.n; }
  function gecerli(ts, ok) { var r = seri(ts, ok), s = grup(ts, ok); if (r < 0 && s < 0) return null; return r >= s ? { y: "s", p: r } : { y: "g", p: s }; }
  function key(c, n) { return c * 14 + n; }

  // En yüksek puanlı per kümesi (bot ve "Seri Diz" için)
  function enIyiPerler(tiles, ok, rnd) {
    rnd = rnd || Math.random;
    var wl0 = tiles.filter(function (t) { return wild(t, ok); }), W = wl0.length, pool = {};
    tiles.forEach(function (t) { if (wild(t, ok)) return; var e = eff(t, ok), k = key(e.c, e.n); (pool[k] = pool[k] || []).push(t); });
    function has(c, v) { return !!pool[key(c, v === 14 ? 1 : v)]; }
    var cands = [];
    for (var c = 0; c < 4; c++) for (var s = 1; s <= 12; s++) {
      if (!has(c, s)) continue; var miss = 0, slots = [], pts = 0;
      for (var v = s; v <= 14 && v - s < 13; v++) {
        if (has(c, v)) slots.push({ c: c, n: v === 14 ? 1 : v }); else { miss++; if (miss > W) break; slots.push({ w: 1 }); }
        pts += v === 14 ? 1 : v;
        if (slots.length >= 3) cands.push({ slots: slots.slice(), pts: pts, wild: miss });
      }
    }
    for (var n = 1; n <= 13; n++) {
      var cs = [0, 1, 2, 3].filter(function (cc) { return !!pool[key(cc, n)]; });
      for (var m = 1; m < (1 << cs.length); m++) {
        var sub = cs.filter(function (cc, i) { return (m >> i) & 1; });
        for (var w = 0; w <= W; w++) { var L = sub.length + w; if (L < 3 || L > 4) continue; var sl = sub.map(function (cc) { return { c: cc, n: n }; }); for (var q = 0; q < w; q++) sl.push({ w: 1 }); cands.push({ slots: sl, pts: n * L, wild: w }); }
      }
    }
    function sec(order) {
      var cnt = {}; Object.keys(pool).forEach(function (k) { cnt[k] = pool[k].length; }); var ww = W, pts = 0, tc = 0, ch = [];
      order.forEach(function (cd) {
        if (cd.wild > ww) return; var need = {};
        cd.slots.forEach(function (x) { if (x.w) return; var k = key(x.c, x.n); need[k] = (need[k] || 0) + 1; });
        for (var k in need) if ((cnt[k] || 0) < need[k]) return;
        for (var k2 in need) cnt[k2] -= need[k2]; ww -= cd.wild; pts += cd.pts; tc += cd.slots.length; ch.push(cd);
      });
      return { pts: pts, ch: ch, tc: tc };
    }
    var orders = [cands.slice().sort(function (a, b) { return b.pts - a.pts; }),
      cands.slice().sort(function (a, b) { return (b.pts - b.wild * 14) - (a.pts - a.wild * 14); }),
      cands.slice().sort(function (a, b) { return b.slots.length - a.slots.length || b.pts - a.pts; })];
    for (var i = 0; i < 40; i++) orders.push(cands.map(function (cd) { return [cd, cd.pts * (0.55 + rnd() * 0.9)]; }).sort(function (a, b) { return b[1] - a[1]; }).map(function (x) { return x[0]; }));
    var best = { pts: 0, ch: [], tc: 0 };
    orders.forEach(function (o) { var r = sec(o); if (r.pts > best.pts || (r.pts === best.pts && r.tc > best.tc)) best = r; });
    var pc = {}; Object.keys(pool).forEach(function (k) { pc[k] = pool[k].slice(); }); var wl = wl0.slice();
    return { pts: best.pts, melds: best.ch.map(function (cd) { return cd.slots.map(function (x) { return x.w ? wl.pop() : pc[key(x.c, x.n)].pop(); }); }) };
  }
  function ciftler(tiles, ok) {
    var wl = tiles.filter(function (t) { return wild(t, ok); }), map = {}, pairs = [], rest = [];
    tiles.forEach(function (t) { if (wild(t, ok)) return; var e = eff(t, ok), k = key(e.c, e.n); (map[k] = map[k] || []).push(t); });
    Object.keys(map).forEach(function (k) { var a = map[k]; while (a.length >= 2) pairs.push([a.pop(), a.pop()]); if (a.length) rest.push(a[0]); });
    rest.sort(function (a, b) { return eff(b, ok).n - eff(a, ok).n; });
    while (wl.length && rest.length) pairs.push([rest.shift(), wl.pop()]);
    if (wl.length >= 2) pairs.push([wl.pop(), wl.pop()]);
    return { pairs: pairs, rest: rest.concat(wl) };
  }
  // Masadaki pere (taş kimlikleri) taş ekle; olursa yeni dizi, olmazsa null
  function ekle(m, t, ok) {
    if (m.y === "p") return null;
    var ts = m.t.map(tas);
    if (m.y === "g") { var a = ts.concat([t]); return grup(a, ok) > 0 ? m.t.concat([t.id]) : null; }
    if (seri(ts.concat([t]), ok) > 0) return m.t.concat([t.id]);
    if (seri([t].concat(ts), ok) > 0) return [t.id].concat(m.t);
    return null;
  }
  function elToplam(ids, ok) { return ids.reduce(function (a, id) { return a + eff(tas(id), ok).n; }, 0); }

  // ---------------------------------------------------------------- oyun durumu
  function karistir(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function yeniOyun(pl, rnd) { var G = { v: 1, pl: pl, scores: [], dealer: -1, el: 0, seq: 0 }; yeniEl(G, rnd); return G; }
  function yeniEl(G, rnd) {
    rnd = rnd || Math.random; var ids = []; for (var i = 0; i < 106; i++) ids.push(i); karistir(ids, rnd);
    var ii = 0; while (ids[ii] >= 104) ii++;
    var ind = ids.splice(ii, 1)[0], it = tas(ind);
    G.dealer = (G.dealer + 1) % 4; G.el = (G.el || 0) + 1; var st = G.dealer;
    G.hands = [0, 1, 2, 3].map(function (s) { return ids.splice(0, s === st ? 22 : 21); });
    G.pile = ids; G.disc = [[], [], [], []]; G.table = []; G.op = ["", "", "", ""];
    G.ind = ind; G.okey = { c: it.c, n: it.n === 13 ? 1 : it.n + 1 };
    G.turn = st; G.phase = "at"; G.over = null; G.last = { a: "dagit", s: st }; G.cekilen = -1; G.dl = 0; G.seq = (G.seq || 0) + 1;
    return G;
  }
  // JSON'dan / Firebase'den geleni düzelt (boş diziler kaybolabilir)
  function duzelt(G) {
    if (!G) return G;
    G.pile = G.pile || []; G.table = (G.table || []).filter(Boolean); G.scores = G.scores || [];
    G.disc = [0, 1, 2, 3].map(function (i) { return (G.disc && G.disc[i]) || []; });
    G.hands = [0, 1, 2, 3].map(function (i) { return (G.hands && G.hands[i]) || []; });
    G.op = [0, 1, 2, 3].map(function (i) { return (G.op && G.op[i]) || ""; });
    G.table.forEach(function (m) { m.t = m.t || []; });
    return G;
  }
  function bitir(G, w, okeyle) {
    var mult = okeyle ? 2 : 1, ok = G.okey;
    var row = [0, 1, 2, 3].map(function (i) {
      if (i === w) return -101 * mult;
      if (!G.op[i]) return 202 * mult;
      return elToplam(G.hands[i], ok) * (G.op[i] === "c" ? 2 : 1) * mult;
    });
    G.scores.push(row); G.over = { w: w, ok: !!okeyle, row: row }; G.seq++;
  }

  // Hamle uygula. Hata metni döner ya da null (başarılı).
  function uygula(G, s, x) {
    if (!G || G.over) return "El bitti";
    if (!x) return "Geçersiz hamle";
    if (G.turn !== s) return "Sıra sende değil";
    var H = G.hands[s], ok = G.okey;
    if (x.a === "cek") {
      if (G.phase !== "cek") return "Taşını çektin, şimdi bir taş at";
      var t;
      if (x.k === "yer") { var d = G.disc[(s + 3) % 4]; if (!d.length) return "Yerde alınacak taş yok"; t = d.pop(); }
      else { if (!G.pile.length) { bitir(G, -1, false); return null; } t = G.pile.pop(); }
      H.push(t); G.phase = "at"; G.cekilen = t; G.last = { s: s, a: "cek", k: x.k === "yer" ? "yer" : "deste", t: x.k === "yer" ? t : -1 }; G.seq++;
      return null;
    }
    if (G.phase !== "at") return "Önce taş çekmelisin";
    if (x.a === "at") {
      var i = H.indexOf(+x.t); if (i < 0) return "Bu taş elinde değil";
      H.splice(i, 1); G.disc[s].push(+x.t); G.last = { s: s, a: "at", t: +x.t }; G.seq++;
      if (!H.length) { bitir(G, s, wild(tas(x.t), ok)); return null; }
      G.turn = (s + 1) % 4; G.phase = "cek"; G.cekilen = -1;
      if (!G.pile.length) bitir(G, -1, false);
      return null;
    }
    if (x.a === "ac") {
      var gs = x.g; if (!Array.isArray(gs) || !gs.length) return "Masaya koyacak per yok";
      var gor = {}, say = 0;
      for (var a = 0; a < gs.length; a++) {
        if (!Array.isArray(gs[a]) || !gs[a].length) return "Geçersiz per";
        for (var b = 0; b < gs[a].length; b++) { var id = +gs[a][b]; if (gor[id] || H.indexOf(id) < 0) return "Geçersiz taş"; gor[id] = 1; say++; }
      }
      if (H.length - say < 1) return "Atmak için elinde en az 1 taş kalmalı";
      var T = gs.map(function (g) { return g.map(tas); }), V = T.map(function (g) { return g.length >= 3 ? gecerli(g, ok) : null; });
      var hepPer = V.every(Boolean), hepCift = T.every(function (g) { return cift(g, ok); });
      var pts = hepPer ? V.reduce(function (q, v) { return q + v.p; }, 0) : 0, op = G.op[s], yeni = !op;
      if (!op) {
        if (hepPer && pts >= 101) op = "r";
        else if (hepCift && T.length >= 5) op = "c";
        else return hepPer ? "Perlerin toplamı " + pts + ". Açmak için 101 gerekir (ya da 5 çift)." : "Açmak için 101 puanlık per ya da 5 çift gerekir.";
        G.op[s] = op;
      } else if (op === "r" && !hepPer) return "Geçerli per değil (en az 3 taş)";
      else if (op === "c" && !hepCift) return "Çift açtığın için masaya yalnız çift koyabilirsin";
      gs.forEach(function (g, k) {
        g.forEach(function (id) { H.splice(H.indexOf(+id), 1); });
        G.table.push({ o: s, t: g.map(Number), y: op === "c" ? "p" : V[k].y, z: G.seq + 1 });
      });
      G.last = { s: s, a: "ac", yeni: yeni, p: pts, n: gs.length, op: op }; G.seq++;
      return null;
    }
    if (x.a === "isle") {
      if (!G.op[s]) return "Taş işlemek için önce elini açmalısın";
      if (H.length < 2) return "Son taşı yere atarak bitirmelisin";
      var j = H.indexOf(+x.t); if (j < 0) return "Bu taş elinde değil";
      var tt = tas(x.t), list = x.m >= 0 && G.table[x.m] ? [x.m] : G.table.map(function (_, k) { return k; });
      for (var q = 0; q < list.length; q++) {
        var yeniT = ekle(G.table[list[q]], tt, ok);
        if (yeniT) { H.splice(j, 1); G.table[list[q]].t = yeniT; G.table[list[q]].z = G.seq + 1; G.last = { s: s, a: "isle", t: tt.id, m: list[q] }; G.seq++; return null; }
      }
      return "Bu taş oraya işlenemez";
    }
    return "Geçersiz hamle";
  }

  // ---------------------------------------------------------------- bot
  function sigdir(gs, uzun) { var out = [], u = 0; gs.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (g) { if (u + g.length <= uzun - 1) { out.push(g); u += g.length; } }); return out; }
  function botIster(G, s, top) {
    if (!top) return false; var ok = G.okey, h = G.hands[s].map(tas), op = G.op[s];
    if (wild(top, ok)) return true;
    if (op === "c") return ciftler(h.concat([top]), ok).pairs.length > ciftler(h, ok).pairs.length;
    if (op && G.table.some(function (m) { return !!ekle(m, top, ok); })) return true;
    var b0 = enIyiPerler(h, ok).pts, b1 = enIyiPerler(h.concat([top]), ok).pts;
    return op ? b1 - b0 >= 6 : (b1 >= 101 && b1 - b0 >= 5);
  }
  // hata: 0..1, zorluk için (sahip 2026-12-19) — bu olasılıkla atılacak taş rastgele seçilir
  function bot(G, s, hata) {
    var ok = G.okey;
    if (G.phase === "cek") {
      var d = G.disc[(s + 3) % 4], top = d.length ? tas(d[d.length - 1]) : null;
      return [{ a: "cek", k: botIster(G, s, top) ? "yer" : "deste" }];
    }
    var H = G.hands[s].map(tas), op = G.op[s], acts = [], masa = G.table.map(function (m) { return { o: m.o, t: m.t.slice(), y: m.y }; });
    function cikar(g) { g.forEach(function (t) { H.splice(H.indexOf(t), 1); }); }
    function koy(gs, y) { if (!gs.length) return; acts.push({ a: "ac", g: gs.map(function (g) { return g.map(function (t) { return t.id; }); }) }); gs.forEach(function (g) { cikar(g); masa.push({ o: s, t: g.map(function (t) { return t.id; }), y: y === "p" ? "p" : (gecerli(g, ok) || { y: "s" }).y }); }); }
    if (!op) {
      var bm = enIyiPerler(H, ok), gs = sigdir(bm.melds, H.length), pts = gs.reduce(function (a, g) { return a + ((gecerli(g, ok) || { p: 0 }).p); }, 0);
      if (pts >= 101) { koy(gs, "r"); op = "r"; }
      else { var ps = sigdir(ciftler(H, ok).pairs, H.length); if (ps.length >= 5) { koy(ps, "p"); op = "c"; } }
    } else if (op === "r") koy(sigdir(enIyiPerler(H, ok).melds, H.length), "r");
    else koy(sigdir(ciftler(H, ok).pairs, H.length), "p");
    if (op) {
      var degisti = true;
      while (degisti && H.length > 1) {
        degisti = false;
        for (var i = 0; i < H.length && H.length > 1; i++) {
          var t = H[i]; if (wild(t, ok) && H.length > 2) continue;
          for (var k = 0; k < masa.length; k++) { var y = ekle(masa[k], t, ok); if (y) { masa[k].t = y; acts.push({ a: "isle", t: t.id, m: k }); H.splice(i, 1); i--; degisti = true; break; } }
        }
      }
    }
    var at;
    if (H.length === 1) at = H[0];
    else {
      var tut = {};
      (op === "c" ? ciftler(H, ok).pairs : enIyiPerler(H, ok).melds).forEach(function (g) { g.forEach(function (t) { tut[t.id] = 1; }); });
      var aday = H.filter(function (t) { return !tut[t.id] && !wild(t, ok); }); if (!aday.length) aday = H.filter(function (t) { return !wild(t, ok); }); if (!aday.length) aday = H.slice();
      var puan = function (t) { var e = eff(t, ok), r = 0; aday.forEach(function (o) { if (o === t) return; var f = eff(o, ok), df = Math.abs(f.n - e.n); if (f.c === e.c && df <= 2) r += df === 1 ? 2 : 1; if (f.n === e.n && f.c !== e.c) r += 2; }); return r * 20 - e.n; };
      aday.sort(function (a, b) { return puan(a) - puan(b); }); at = aday[0];
      if (hata && Math.random() < hata) { var nw = H.filter(function (t) { return !wild(t, ok); }); if (nw.length) at = nw[Math.floor(Math.random() * nw.length)]; }
    }
    acts.push({ a: "at", t: at.id });
    return acts;
  }
  // Süre dolunca: çek, sonra çekileni (yoksa son taşı) at
  function otomatik(G, s) {
    if (G.phase === "cek") return { a: "cek", k: "deste" };
    var H = G.hands[s], ok = G.okey;
    if (H.indexOf(G.cekilen) >= 0) return { a: "at", t: G.cekilen };
    var ad = H.filter(function (id) { return !wild(tas(id), ok); });
    return { a: "at", t: (ad.length ? ad : H)[(ad.length ? ad : H).length - 1] };
  }

  var M = { tas: tas, wild: wild, eff: eff, seri: seri, grup: grup, cift: cift, gecerli: gecerli, enIyiPerler: enIyiPerler, ciftler: ciftler,
    ekle: ekle, elToplam: elToplam, yeniOyun: yeniOyun, yeniEl: yeniEl, duzelt: duzelt, uygula: uygula, bot: bot, otomatik: otomatik };
  if (typeof module !== "undefined" && module.exports) module.exports = M; else kok.Okey101Motor = M;
})(typeof window !== "undefined" ? window : this);
