/* ARENA yeni oyunlar 3. grup (sahip 2026-12-16 ekran kayıtları, "Bunları da ekle"; oynanış türü örnek, görünüm ARENA'nın):
   kuleZipla = Kule Zıpla (dönen kuleden aşağı zıpla), renkYolu = Renk Yolu (noktadan yıldıza, tüm kareleri doldur),
   kartParti = Kart Partisi (renk/sayı eşle, +2 / +4 / yön / engel kartları, 3 bota karşı), bilardo = 8 top bilardo (bota karşı),
   mangala = Mangala (Türk mangalası, bota karşı).
   Kurallar saf fonksiyonlar (Kural); testler tests/oyunlar4.test.js. */
(function (G) {
  "use strict";
  var W = typeof window !== "undefined" ? window : G;
  function rastgele(n) { return Math.floor(Math.random() * n); }
  function karistir(a, rnd) { rnd = rnd || Math.random; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ================================================================== KULE ZIPLA
  // Kat: 12 dilim; 0 boşluk, 1 zemin, 2 tehlike, 3 bitiş. İlk kat tehlikesiz, son kat bitiş.
  var KZ = {
    DILIM: 12,
    kat: function (i, sev, son) {
      var d = []; for (var k = 0; k < 12; k++) d.push(son ? 3 : 1);
      if (son) return d;
      var bas = rastgele(12), bos = sev < 3 ? 3 : 2 + rastgele(2);
      for (k = 0; k < bos; k++) d[(bas + k) % 12] = 0;
      if (i > 0) {
        var teh = Math.min(5, 1 + Math.floor(sev / 2) + rastgele(2)), dene = 0;
        while (teh > 0 && dene++ < 50) { var j = rastgele(12); if (d[j] === 1 && d[(j + 11) % 12] !== 0 && d[(j + 1) % 12] !== 0) { d[j] = 2; teh--; } }
      }
      return d;
    },
    seviye: function (sev) { var n = 14 + sev * 3, a = []; for (var i = 0; i < n; i++) a.push(KZ.kat(i, sev, i === n - 1)); return a; },
    dilim: function (aci) { var t = Math.PI * 2; aci = ((aci % t) + t) % t; return Math.floor(aci / (t / 12)) % 12; }
  };

  // ================================================================== RENK YOLU
  // Izgara R×C; dikdörtgenin Hamilton yolu ("backbite" ile karıştırılır), parçalara bölünür; baştaki/sondaki parça
  // atılarak düzensiz şekil çıkar. Her parça bir renk: başı nokta, sonu yıldız.
  var RY = {
    komsu: function (h, R, C) { var r = Math.floor(h / C), c = h % C, o = []; if (r > 0) o.push(h - C); if (r < R - 1) o.push(h + C); if (c > 0) o.push(h - 1); if (c < C - 1) o.push(h + 1); return o; },
    hamilton: function (R, C, rnd) {
      rnd = rnd || Math.random; var p = [];
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) p.push(r * C + (r % 2 ? C - 1 - c : c));
      var yer = {}; p.forEach(function (h, i) { yer[h] = i; });
      for (var n = 0; n < R * C * 30; n++) {
        if (rnd() < 0.5) p.reverse();
        var son = p[p.length - 1], ks = RY.komsu(son, R, C), k = ks[Math.floor(rnd() * ks.length)], j = p.indexOf(k);
        if (j < 0 || j === p.length - 2) continue;
        var ters = p.slice(j + 1).reverse(); p = p.slice(0, j + 1).concat(ters);
      }
      return p;
    },
    uret: function (sev, rnd) {
      rnd = rnd || Math.random;
      var R = Math.min(9, 4 + Math.floor(sev / 3)), C = Math.min(7, 3 + Math.floor((sev + 1) / 3)), renk = Math.min(6, 1 + Math.floor((sev + 1) / 2));
      var p = RY.hamilton(R, C, rnd), N = p.length;
      var at0 = Math.floor(rnd() * Math.min(5, N / 6)), at1 = Math.floor(rnd() * Math.min(5, N / 6));
      var kalan = p.slice(at0, N - at1), L = kalan.length;
      renk = Math.max(1, Math.min(renk, Math.floor(L / 3)));
      var kes = [0]; for (var i = 1; i < renk; i++) kes.push(Math.round(L * i / renk + (rnd() - .5) * L / renk * .5));
      kes.push(L); kes.sort(function (a, b) { return a - b; });
      var yollar = [];
      for (i = 0; i < renk; i++) { var y = kalan.slice(kes[i], kes[i + 1]); if (y.length >= 2) yollar.push(y); }
      return { R: R, C: C, hucre: kalan.slice().sort(function (a, b) { return a - b; }), cozum: yollar, uclar: yollar.map(function (y) { return [y[0], y[y.length - 1]]; }) };
    },
    // yollar: her renk için çizilen hücre dizisi. Hepsi baştan sona bağlı ve tüm hücreler dolu mu?
    bitti: function (bul, yollar) {
      var dolu = {};
      for (var k = 0; k < bul.uclar.length; k++) {
        var y = yollar[k] || []; if (y[0] !== bul.uclar[k][0] || y[y.length - 1] !== bul.uclar[k][1]) return false;
        for (var i = 0; i < y.length; i++) { if (dolu[y[i]]) return false; dolu[y[i]] = 1; if (i && RY.komsu(y[i], bul.R, bul.C).indexOf(y[i - 1]) < 0) return false; }
      }
      return bul.hucre.every(function (h) { return dolu[h]; });
    }
  };

  // ================================================================== KART PARTİSİ
  // Kart: {r: "k"|"s"|"y"|"m"|"x"(joker), t: "0".."9"|"engel"|"yon"|"+2"|"renk"|"+4"}
  var KP = {
    RENK: ["k", "s", "y", "m"],
    deste: function () {
      var d = [];
      KP.RENK.forEach(function (r) {
        d.push({ r: r, t: "0" });
        for (var n = 1; n <= 9; n++) { d.push({ r: r, t: String(n) }); d.push({ r: r, t: String(n) }); }
        ["engel", "yon", "+2"].forEach(function (t) { d.push({ r: r, t: t }); d.push({ r: r, t: t }); });
      });
      for (var i = 0; i < 4; i++) { d.push({ r: "x", t: "renk" }); d.push({ r: "x", t: "+4" }); }
      return karistir(d);
    },
    uyar: function (kart, ust, renk) { return kart.r === "x" || kart.r === renk || kart.t === ust.t; },
    // bot: önce aynı renk sayı/eylem, sonra aynı simge, joker en son; joker rengi = elinde en çok olan renk
    bot: function (el, ust, renk, sonrakiAz) {
      var uy = el.map(function (k, i) { return i; }).filter(function (i) { return KP.uyar(el[i], ust, renk); });
      if (!uy.length) return -1;
      function puan(i) { var k = el[i]; if (k.r === "x") return k.t === "+4" ? (sonrakiAz ? 50 : 5) : 3; var p = k.r === renk ? 20 : 12; if (k.t === "+2" || k.t === "engel") p += sonrakiAz ? 25 : 4; if (k.t === "yon") p += 2; if (/^\d$/.test(k.t)) p += Number(k.t) / 2; return p; }
      uy.sort(function (a, b) { return puan(b) - puan(a); });
      return uy[0];
    },
    enCokRenk: function (el) { var say = { k: 0, s: 0, y: 0, m: 0 }; el.forEach(function (k) { if (say[k.r] != null) say[k.r]++; }); return KP.RENK.slice().sort(function (a, b) { return say[b] - say[a]; })[0]; }
  };

  // ================================================================== MANGALA
  // b: 14 göz. 0-5 oyuncu kuyuları, 6 oyuncu hazinesi, 7-12 bot kuyuları, 13 bot hazinesi. o: 0 oyuncu, 1 bot.
  var MG = {
    yeni: function () { var b = []; for (var i = 0; i < 14; i++) b.push(i === 6 || i === 13 ? 0 : 4); return b; },
    hazine: function (o) { return o ? 13 : 6; },
    benim: function (i, o) { return o ? i >= 7 && i <= 12 : i >= 0 && i <= 5; },
    karsi: function (i) { return 12 - i; },
    yanBos: function (b, o) { for (var i = o ? 7 : 0, n = i + 6; i < n; i++) if (b[i]) return false; return true; },
    // { b, tekrar (aynı oyuncu yine oynar), son (son taşın düştüğü göz), bitti }
    oyna: function (b0, kuyu, o) {
      var b = b0.slice(), t = b[kuyu], rakipH = o ? 6 : 13, i = kuyu; b[kuyu] = 0;
      if (t === 1) { i = (kuyu + 1) % 14; b[i]++; }
      else { b[kuyu] = 1; t--; while (t > 0) { i = (i + 1) % 14; if (i === rakipH) continue; b[i]++; t--; } }
      var tekrar = i === MG.hazine(o);
      if (!tekrar && !MG.benim(i, o) && i !== rakipH && b[i] % 2 === 0) { b[MG.hazine(o)] += b[i]; b[i] = 0; }
      else if (!tekrar && MG.benim(i, o) && b[i] === 1 && b[MG.karsi(i)] > 0) { b[MG.hazine(o)] += 1 + b[MG.karsi(i)]; b[i] = 0; b[MG.karsi(i)] = 0; }
      var bitti = false;
      [o, 1 - o].forEach(function (x) {
        if (bitti || !MG.yanBos(b, x)) return;
        bitti = true; var y = 1 - x;
        for (var j = y ? 7 : 0, n = j + 6; j < n; j++) { b[MG.hazine(x)] += b[j]; b[j] = 0; }
      });
      return { b: b, tekrar: tekrar && !bitti, son: i, bitti: bitti };
    },
    hamleler: function (b, o) { var a = []; for (var i = o ? 7 : 0, n = i + 6; i < n; i++) if (b[i]) a.push(i); return a; },
    // bot (o=1) için minimax, puan = bot hazinesi − oyuncu hazinesi
    ara: function (b, o, d) {
      var hs = MG.hamleler(b, o);
      if (!d || !hs.length) return { p: b[13] - b[6], h: -1 };
      var en = { p: o ? -1e9 : 1e9, h: hs[0] };
      hs.forEach(function (h) {
        var r = MG.oyna(b, h, o), p;
        if (r.bitti) p = (r.b[13] - r.b[6]) * 100;
        else p = MG.ara(r.b, r.tekrar ? o : 1 - o, d - 1).p;
        if (o ? p > en.p : p < en.p) en = { p: p, h: h };
      });
      return en;
    },
    bot: function (b, derinlik) { return MG.ara(b, 1, derinlik || 5).h; }
  };


  // ================================================================== ÇEVRİMİÇİ (iki kişilik) MOTORLAR
  // Oyun Odası (oyun-odasi.js) sıra tabanlı odaları için saf kurallar: yeni() → durum, hamle(durum, koltuk, m) → yeni durum | null.
  // Durum Firebase'e olduğu gibi yazılır; hamle işlem (transaction) içinde çalışır, geçersizse null döner. Koltuk 0 başlar.
  // Bilardo fiziği burada saf fonksiyon (BLF); hem çevrimdışı oyun hem çevrimiçi vuruş aynı fiziği kullanır.
  var BLF = {
    W: 500, H: 900, R: 12, CEP: 25,
    renk: function (n) { return n === 0 ? "b" : n === 8 ? "s" : n < 8 ? "k" : "m"; },
    dizilis: function (rnd) {
      var W_ = BLF.W, H_ = BLF.H, R = BLF.R, top = [{ n: 0, x: W_ / 2, y: H_ * 0.76, vx: 0, vy: 0, cep: false }];
      var sira = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15], k = 0;
      var ort = sira.splice(4, 1)[0]; karistir(sira, rnd); sira.splice(4, 0, ort);
      for (var r = 0; r < 5; r++) for (var c = 0; c <= r; c++) top.push({ n: sira[k++], x: W_ / 2 + (c - r / 2) * R * 2.02, y: H_ * 0.25 - r * R * 1.76, vx: 0, vy: 0, cep: false });
      return top;
    },
    // h saniyelik bir fizik adımı. v: { ilk, cep: [], beyaz } vuruş kaydı (null olabilir)
    // Beyaz topta isteğe bağlı falso: b.sy (ileri/geri, ilk top temasında), b.sx (yan, ilk banda çarpınca), b.sd vuruş yönü.
    // olay(tür, hız) isteğe bağlı (ses için): "top" | "bant" | "cep".
    adim: function (T, h, v, olay) {
      var W_ = BLF.W, H_ = BLF.H, R = BLF.R, CEP = BLF.CEP, CP = BLF.CEPLER, i, j;
      function cebe(b) { if (olay) olay("cep", Math.hypot(b.vx, b.vy)); if (!v) return; if (b.n === 0) v.beyaz = true; else v.cep.push(b.n); }
      function bant(b) {
        if (olay) olay("bant", Math.hypot(b.vx, b.vy));
        if (b.n === 0 && b.sx && !b.sxk) { b.sxk = 1; var a = b.sx * 0.3, c = Math.cos(a), s = Math.sin(a), x = b.vx; b.vx = x * c - b.vy * s; b.vy = x * s + b.vy * c; }
      }
      T.forEach(function (b) {
        if (b.cep) return; var hz = Math.hypot(b.vx, b.vy); if (!hz) return;
        var nv = Math.max(0, hz - (140 + hz * 0.55) * h); b.vx *= nv / hz; b.vy *= nv / hz; if (nv < 4) { b.vx = 0; b.vy = 0; }
        b.x += b.vx * h; b.y += b.vy * h;
        for (var c = 0; c < 6; c++) { var p = CP[c]; if (Math.hypot(b.x - p[0], b.y - p[1]) < CEP) { b.cep = true; b.vx = b.vy = 0; cebe(b); return; } }
        var yakin = CP.some(function (p) { return Math.hypot(b.x - p[0], b.y - p[1]) < CEP * 1.7; });
        if (!yakin) {
          if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * .82; bant(b); } if (b.x > W_ - R) { b.x = W_ - R; b.vx = -Math.abs(b.vx) * .82; bant(b); }
          if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * .82; bant(b); } if (b.y > H_ - R) { b.y = H_ - R; b.vy = -Math.abs(b.vy) * .82; bant(b); }
        } else if (b.x < -R || b.x > W_ + R || b.y < -R || b.y > H_ + R) { b.cep = true; b.vx = b.vy = 0; cebe(b); }
      });
      for (i = 0; i < T.length; i++) for (j = i + 1; j < T.length; j++) {
        var a = T[i], b2 = T[j]; if (a.cep || b2.cep) continue;
        var dx = b2.x - a.x, dy = b2.y - a.y, d = Math.hypot(dx, dy); if (d >= R * 2 || d === 0) continue;
        var nx = dx / d, ny = dy / d, ust = (R * 2 - d) / 2;
        a.x -= nx * ust; a.y -= ny * ust; b2.x += nx * ust; b2.y += ny * ust;
        var rv = (a.vx - b2.vx) * nx + (a.vy - b2.vy) * ny; if (rv <= 0) continue;
        rv *= 0.97; a.vx -= rv * nx; a.vy -= rv * ny; b2.vx += rv * nx; b2.vy += rv * ny;
        if (olay) olay("top", rv);
        var cu = a.n === 0 ? a : b2.n === 0 ? b2 : null;
        if (cu && cu.sy && !cu.syk && cu.sd) { cu.syk = 1; cu.vx += cu.sd[0] * cu.sy * rv * 0.75; cu.vy += cu.sd[1] * cu.sy * rv * 0.75; }
        if (v && v.ilk == null) { if (a.n === 0) v.ilk = b2.n; else if (b2.n === 0) v.ilk = a.n; }
      }
    },
    durdu: function (T) { return T.every(function (x) { return x.cep || (!x.vx && !x.vy); }); },
    hiz: function (p) { return 220 + p * 2700; },   // tam güçte sert ve hızlı (sahip 2026-12-18: "çok yavaş vuruyor")
    yerAc: function (T, b) { for (var n = 0; n < 40; n++) { if (!T.some(function (x) { return x !== b && !x.cep && Math.hypot(x.x - b.x, x.y - b.y) < BLF.R * 2.1; })) return; b.y -= BLF.R; } },
    // Vuruşun sonucu (8 top kuralları). T vuruştan sonraki toplar, v vuruş kaydı, g [grup0, grup1] (null | "k" | "m"), o vuran.
    // { kazanan: -1 | o | 1-o, neden, sira, g, faul, msg }  (faulde beyaz top cebe girdiyse başlangıç noktasına konur)
    sonuc: function (T, v, g, o) {
      g = [g[0] || null, g[1] || null];
      var gr = g[o], foul = false, msg = "";
      var temiz = function (x) { return x && !T.some(function (b) { return !b.cep && BLF.renk(b.n) === x; }); };
      var temizdi = temiz(gr);
      if (v.beyaz) { foul = true; msg = "Beyaz top cebe girdi."; }
      else if (v.ilk == null) { foul = true; msg = "Hiçbir topa değmedi."; }
      else if (gr && BLF.renk(v.ilk) !== gr && !(v.ilk === 8 && temizdi)) { foul = true; msg = "Önce kendi topuna vurmalıydın."; }
      else if (!gr && v.ilk === 8) { foul = true; msg = "Önce siyaha vurulmaz."; }
      if (v.cep.indexOf(8) >= 0) {
        var kazandi = !foul && temizdi;
        return { kazanan: kazandi ? o : 1 - o, neden: kazandi ? "Siyahı soktu!" : "Siyah top erken girdi.", sira: o, g: g, faul: foul, msg: msg };
      }
      var renkli = v.cep.filter(function (n) { return n !== 8; }), yeni = false;
      if (!gr && renkli.length && !foul) { gr = BLF.renk(renkli[0]); g[o] = gr; g[1 - o] = gr === "k" ? "m" : "k"; yeni = true; }
      var devam = !foul && renkli.some(function (n) { return BLF.renk(n) === gr; });
      if (foul) { var b = T.filter(function (x) { return x.n === 0; })[0]; if (b && b.cep) { b.cep = false; b.x = BLF.W / 2; b.y = BLF.H * 0.76; b.vx = b.vy = 0; BLF.yerAc(T, b); } }
      return { kazanan: -1, sira: devam ? o : 1 - o, g: g, faul: foul, msg: foul ? "Faul: " + msg : (yeni ? "Gruplar belirlendi." : ""), grupYeni: yeni };
    },
    // Bir vuruşu sonuna kadar oynatır (sabit 1/600 sn adım): { T, v }
    falso: function (b, dx, dy, sx, sy) { b.sx = BLF.sinir(sx); b.sy = BLF.sinir(sy); b.sd = [dx, dy]; b.sxk = 0; b.syk = 0; },
    sinir: function (x) { x = Number(x) || 0; return x > 1 ? 1 : x < -1 ? -1 : x; },
    vur: function (top, dx, dy, p, sx, sy) {
      var T = top.map(function (b) { return { n: b.n | 0, x: +b.x, y: +b.y, vx: 0, vy: 0, cep: !!(b.c || b.cep) }; });
      var cue = T.filter(function (b) { return b.n === 0; })[0], v = { ilk: null, cep: [], beyaz: false }, hz = BLF.hiz(p);
      cue.vx = dx * hz; cue.vy = dy * hz; if (sx || sy) BLF.falso(cue, dx, dy, sx, sy);
      for (var s = 0; s < 24000 && !BLF.durdu(T); s++) BLF.adim(T, 1 / 600, v);
      T.forEach(function (b) { b.vx = b.vy = 0; });
      return { T: T, v: v };
    }
  };
  BLF.CEPLER = [[0, 0], [BLF.W, 0], [0, BLF.H / 2], [BLF.W, BLF.H / 2], [0, BLF.H], [BLF.W, BLF.H]];

  // Kart Partisi kartı iki harfle saklanır: renk (k s y m x) + tür (0-9, E engel, Y yön, P +2, R renk, F +4)
  var KP_KOD = { engel: "E", yon: "Y", "+2": "P", renk: "R", "+4": "F" }, KP_COZ = { E: "engel", Y: "yon", P: "+2", R: "renk", F: "+4" };
  function kpKod(k) { return k.r + (KP_KOD[k.t] || k.t); }
  function kpCoz(s) { s = String(s || ""); return { r: s.charAt(0), t: KP_COZ[s.charAt(1)] || s.charAt(1) }; }
  function kartlar(s) { var a = []; s = String(s || ""); for (var i = 0; i + 1 < s.length; i += 2) a.push(s.substr(i, 2)); return a; }

  var ON = {
    mangala: {
      yeni: function () { return { b: MG.yeni(), sira: 0, kz: -1, n: 0, son: -1, h: -1, t: 0 }; },
      hamle: function (st, k, m) {
        if (!st || !Array.isArray(st.b) || st.b.length !== 14 || st.kz !== -1 || st.sira !== k || (k !== 0 && k !== 1)) return null;
        m = Number(m);
        if (!(m >= 0 && m < 14) || Math.floor(m) !== m || !MG.benim(m, k) || !(Number(st.b[m]) > 0)) return null;
        var r = MG.oyna(st.b.map(function (x) { return Number(x) || 0; }), m, k);
        var y = { b: r.b, sira: r.tekrar ? k : 1 - k, kz: -1, n: (st.n | 0) + 1, son: r.son, h: m, t: r.tekrar ? 1 : 0 };
        if (r.bitti) y.kz = r.b[6] > r.b[13] ? 0 : r.b[13] > r.b[6] ? 1 : 2;
        return y;
      }
    },
    kartParti: {
      yeni: function () {
        var d = KP.deste().map(kpKod), e = ["", ""];
        for (var i = 0; i < 7; i++) for (var o = 0; o < 2; o++) e[o] += d.pop();
        var ust = d.pop(); while (ust.charAt(0) === "x") { d.unshift(ust); ust = d.pop(); }
        return { d: d.join(""), at: ust, e0: e[0], e1: e[1], renk: ust.charAt(0), sira: 0, kz: -1, n: 0, cekti: 0, son: "" };
      },
      el: function (st, o) { return kartlar(st && st["e" + o]); },
      kart: kpCoz,
      hamle: function (st, k, m) {
        if (!st || typeof st.at !== "string" || st.at.length < 2 || st.kz !== -1 || st.sira !== k || (k !== 0 && k !== 1) || !m) return null;
        var y = { d: st.d || "", at: st.at, e0: st.e0 || "", e1: st.e1 || "", renk: st.renk, sira: k, kz: -1, n: (st.n | 0) + 1, cekti: st.cekti ? 1 : 0, son: "" };
        var ust = kpCoz(y.at.slice(-2)), r = 1 - k;
        function cek(o, n) {
          var c = 0;
          for (var i = 0; i < n; i++) {
            if (!y.d.length) { var a = kartlar(y.at), tepe = a.pop(); if (!a.length) break; y.d = karistir(a).join(""); y.at = tepe; }
            y["e" + o] += y.d.slice(-2); y.d = y.d.slice(0, -2); c++;
          }
          return c;
        }
        if (m.t === "cek") {
          if (y.cekti) return null;
          var c = cek(k, 1), el = kartlar(y["e" + k]);
          if (c && KP.uyar(kpCoz(el[el.length - 1]), ust, y.renk)) { y.cekti = 1; y.son = k + ":cek"; }
          else { y.cekti = 0; y.sira = r; y.son = k + ":cekpas"; }
          return y;
        }
        if (m.t === "pas") { if (!y.cekti) return null; y.cekti = 0; y.sira = r; y.son = k + ":pas"; return y; }
        if (m.t !== "at") return null;
        var eller = kartlar(y["e" + k]), i = Number(m.i);
        if (!(i >= 0 && i < eller.length) || Math.floor(i) !== i) return null;
        var kod = eller[i], kc = kpCoz(kod);
        if (!KP.uyar(kc, ust, y.renk)) return null;
        if (kc.r === "x" && KP.RENK.indexOf(m.r) < 0) return null;
        eller.splice(i, 1); y["e" + k] = eller.join(""); y.at += kod; y.renk = kc.r === "x" ? m.r : kc.r; y.cekti = 0; y.son = k + ":at:" + kod;
        if (!eller.length) { y.kz = k; return y; }
        if (kc.t === "yon" || kc.t === "engel") y.sira = k;            // iki kişide yön kartı da rakibi pas geçirir
        else if (kc.t === "+2") { cek(r, 2); y.sira = k; }
        else if (kc.t === "+4") { cek(r, 4); y.sira = k; }
        else y.sira = r;
        return y;
      }
    },
    bilardo: {
      yeni: function () {
        return { top: BLF.dizilis().map(function (b) { return { n: b.n, x: Math.round(b.x * 100) / 100, y: Math.round(b.y * 100) / 100, c: 0 }; }), sira: 0, kz: -1, n: 0, g: ["", ""], msg: "", neden: "" };
      },
      hamle: function (st, k, m) {
        if (!st || !Array.isArray(st.top) || st.top.length !== 16 || st.kz !== -1 || st.sira !== k || (k !== 0 && k !== 1) || !m) return null;
        var dx = Number(m.dx), dy = Number(m.dy), p = Number(m.p), L = Math.hypot(dx, dy);
        if (!isFinite(L) || L < 0.5 || L > 1.5 || !(p >= 0.05 && p <= 1)) return null;
        dx /= L; dy /= L;
        var sx = BLF.sinir(m.sx), sy = BLF.sinir(m.sy); sx = Math.round(sx * 100) / 100; sy = Math.round(sy * 100) / 100;
        var sim = BLF.vur(st.top, dx, dy, p, sx, sy), g = st.g || [];
        var s = BLF.sonuc(sim.T, sim.v, [g[0] || null, g[1] || null], k);
        var y = {
          top: sim.T.map(function (b) { return { n: b.n, x: Math.round(b.x * 100) / 100, y: Math.round(b.y * 100) / 100, c: b.cep ? 1 : 0 }; }),
          sira: s.sira, kz: -1, n: (st.n | 0) + 1, g: [s.g[0] || "", s.g[1] || ""], msg: s.msg || "", neden: "",
          vur: { dx: dx, dy: dy, p: p, k: k, sx: sx, sy: sy }
        };
        if (s.kazanan >= 0) { y.kz = s.kazanan; y.neden = s.neden; }
        return y;
      }
    }
  };

  var Kural = { KZ: KZ, RY: RY, KP: KP, MG: MG, BLF: BLF, ON: ON, kpKod: kpKod, kartlar: kartlar };
  if (typeof module !== "undefined" && module.exports) { module.exports = Kural; return; }
  W.ArenaOyunlar4 = Kural;
  Kural.durum = function () { return { kz: kz, ry: ry, kp: kp, bl: bl, mg: mg }; };
  var A = W.ArenaOyunlar2; if (!A || !A.ekle) return;
  function oku(k, v) { try { var x = localStorage.getItem(k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } }
  function yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function aktif(k) { return A.aktif && A.aktif() === k; }
  function kok() { return A.kok ? A.kok() : document.getElementById("ao2"); }
  function govde() { var r = kok(); return r && r.querySelector(".g"); }
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function kisa(x, n) { x = String(x || "Oyuncu"); return x.length > n ? x.slice(0, n - 1) + "…" : x; }
  function tohumlu(t) { var a = (Number(t) >>> 0) || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

  // ---------------------------------------------------------------- çevrimiçi maç (Oyun Odası köprüsü) ve skor yarışı
  // onl: { oyun, b: { benK (-1 izleyici), adlar: [ad0, ad1] }, k: köprü { hamle(m, hata), rovans(), odaya() }, st: son durum, ekran, bekliyor }
  var onl = null;
  // yr: skor yarışı (Kule Zıpla, Renk Yolu): { oyun, rnd: ortak tohumlu rastgele, api: { ilerle, bitti, elendi }, cozulen }
  var yr = null;
  function onAcilis(id) {
    if (onl && onl.oyun === id && onl.bekliyor) { onl.bekliyor = false; onl.ekran = true; return true; }
    if (onl && onl.oyun === id) onl.ekran = false;
    return false;
  }
  function onAktif(id) { return !!(onl && onl.oyun === id && onl.ekran && aktif(id)); }
  function yrAktif(id) { return !!(yr && yr.oyun === id); }
  function onAd(k) { return onl && onl.b && onl.b.adlar ? onl.b.adlar[k] || "Oyuncu" : "Oyuncu"; }
  function onSonuc(st) {
    var bk = onl.b.benK, t = st.kz === 2 ? "🤝 Berabere" : bk < 0 ? "🏆 " + esc(kisa(onAd(st.kz), 16)) + " kazandı" : st.kz === bk ? "🏆 Kazandın!" : "😔 Kaybettin";
    return t + (st.terk ? " (rakip masadan ayrıldı)" : "");
  }
  function onSonButon() {
    return '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:8px 0">' + (onl.b.benK >= 0 ? '<button class="o4-btn" data-a="onRovans">🔁 Rövanş</button>' : "") + '<button class="o4-btn gri" data-a="onOda">Odaya dön</button></div>';
  }
  function onOrtak(a) { if (!onl) return false; if (a === "onRovans") { onl.k.rovans(); return true; } if (a === "onOda") { onl.k.odaya(); return true; } return false; }

  (function () {
    var st = document.createElement("style"); st.id = "ao4Css";
    st.textContent = [
      "#ao2 .o4-tuval{position:relative;flex:1;min-height:0;width:100%;align-self:stretch;touch-action:none}#ao2 .o4-tuval canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}",
      "#ao2 .g.o4{padding:0;gap:0;justify-content:flex-start}",
      "#ao2 .o4-ust{position:absolute;left:0;right:0;top:8px;display:flex;justify-content:center;gap:8px;pointer-events:none;z-index:2}#ao2 .o4-ust span{padding:6px 14px;border-radius:999px;background:#0a1630cc;border:1px solid #2c4a8a;font-weight:900;font-size:14px}",
      "#ao2 .o4-kat{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#0008;z-index:3;text-align:center;padding:20px}#ao2 .o4-kat b{font-size:28px;font-weight:950;color:#ffd34d;text-shadow:0 3px 0 #6b3d00}#ao2 .o4-kat p{margin:0;font-weight:700;color:#dfe8ff}",
      "#ao2 .o4-btn{min-width:150px;padding:12px 20px;border:0;border-radius:14px;background:linear-gradient(180deg,#ffd35a,#f0a51a);color:#3a2300!important;font-weight:950!important;font-size:17px;box-shadow:0 4px 0 #a86b00}#ao2 .o4-btn.gri{background:#25365e;color:#fff!important;box-shadow:0 4px 0 #111c33}",
      // Renk Yolu
      "#ao2 .ry-tah{position:relative;touch-action:none;margin:auto}#ao2 .ry-h{position:absolute;border-radius:14%;background:#454b5c;box-shadow:inset 0 -3px 0 #0003}#ao2 .ry-tah svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}",
      "#ao2 .ry-alt{display:flex;gap:10px;justify-content:center;padding:10px 0 calc(env(safe-area-inset-bottom) + 12px)}#ao2 .ry-alt button{width:56px;height:56px;border-radius:50%;border:0;background:#ec407a;font-size:24px;box-shadow:0 4px 0 #8c1747;position:relative}#ao2 .ry-alt button i{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:10px;background:#fff;color:#8c1747;font:900 12px/20px system-ui;font-style:normal}",
      "#ao2 .ry-ok{font-size:34px;font-weight:950;color:#ffd34d;text-shadow:0 3px 0 #6b3d00;letter-spacing:1px}",
      // Kart Partisi
      "#ao2 .kp{flex:1;width:100%;display:grid;grid-template-rows:auto 1fr auto;min-height:0;background:radial-gradient(ellipse at 50% 45%,#8a4a2c,#5a2c18 70%);padding:8px 6px calc(env(safe-area-inset-bottom) + 8px)}",
      "#ao2 .kp-ust{display:flex;justify-content:center}#ao2 .kp-orta{position:relative;display:grid;grid-template-columns:70px 1fr 70px;align-items:center;min-height:0}",
      "#ao2 .kp-bot{display:flex;flex-direction:column;align-items:center;gap:4px;font-weight:900;font-size:13px}#ao2 .kp-bot.sira b{color:#ffd34d;text-shadow:0 0 8px #ffd34d}#ao2 .kp-bot em{font-style:normal;padding:2px 8px;border-radius:9px;background:#0005;font-size:12px}",
      "#ao2 .kp-yig{display:flex;gap:2px}#ao2 .kp-yig.dik{flex-direction:column}#ao2 .kp-arka{width:22px;height:32px;border-radius:5px;background:repeating-linear-gradient(45deg,#3b3f4c 0 4px,#4a4f5e 4px 8px);border:2px solid #fff;margin:-0px}#ao2 .kp-yig .kp-arka+.kp-arka{margin-left:-14px}#ao2 .kp-yig.dik .kp-arka+.kp-arka{margin:-24px 0 0 0}",
      "#ao2 .kp-masa{position:relative;justify-self:center;width:min(62vw,250px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#a0603c,#6b3a22);box-shadow:inset 0 0 0 10px #0002,0 6px 20px #0006;display:flex;align-items:center;justify-content:center;gap:16px}",
      "#ao2 .kp-yon{position:absolute;inset:-14px;border-radius:50%;border:4px dashed #0003;animation:kpDon 6s linear infinite}#ao2 .kp-yon.ters{animation-direction:reverse}@keyframes kpDon{to{transform:rotate(360deg)}}",
      "#ao2 .kp-k{position:relative;width:62px;height:90px;border-radius:10px;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font:950 30px/1 system-ui;color:#fff;text-shadow:0 2px 0 #0004;box-shadow:0 3px 6px #0006;flex:none;padding:0}",
      "#ao2 .kp-k::before{content:'';position:absolute;inset:9px 7px;border-radius:50%/40%;background:#fff;opacity:.95;transform:rotate(-24deg)}#ao2 .kp-k span{position:relative}#ao2 .kp-k small{position:absolute;font-size:12px;top:3px;left:5px;text-shadow:none}",
      "#ao2 .kp-k.k{background:#e8453c}#ao2 .kp-k.s{background:#f5b82e}#ao2 .kp-k.y{background:#3fae4f}#ao2 .kp-k.m{background:#2f7be5}#ao2 .kp-k.x{background:conic-gradient(#e8453c 0 25%,#2f7be5 0 50%,#3fae4f 0 75%,#f5b82e 0)}",
      "#ao2 .kp-k.k span{color:#e8453c}#ao2 .kp-k.s span{color:#d99400}#ao2 .kp-k.y span{color:#2c8a3a}#ao2 .kp-k.m span{color:#2f6bd0}#ao2 .kp-k.x span{color:#222}",
      "#ao2 .kp-desteb{background:repeating-linear-gradient(45deg,#3b3f4c 0 6px,#4a4f5e 6px 12px)}#ao2 .kp-desteb::before{display:none}#ao2 .kp-desteb span{color:#fff;font-size:12px;text-align:center}",
      "#ao2 .kp-renk{position:absolute;top:-10px;right:-10px;width:26px;height:26px;border-radius:50%;border:3px solid #fff}",
      "#ao2 .kp-el{display:flex;justify-content:center;padding:14px 4px 0;overflow-x:auto;min-height:104px}#ao2 .kp-el .kp-k+.kp-k{margin-left:-24px}#ao2 .kp-el .kp-k.uy{transform:translateY(-12px)}#ao2 .kp-el .kp-k.sall{animation:kpSal .3s}@keyframes kpSal{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}",
      "#ao2 .kp-msg{text-align:center;font-weight:900;min-height:22px;color:#ffe7a8}#ao2 .kp-cek{margin:6px auto 0;display:block;padding:8px 26px;border-radius:12px;border:0;background:#2fae4f;font-weight:950;box-shadow:0 3px 0 #1b6e30}",
      "#ao2 .kp-sec{position:absolute;inset:0;z-index:4;background:#0009;display:flex;align-items:center;justify-content:center}#ao2 .kp-sec div{width:200px;height:200px;border-radius:50%;overflow:hidden;display:grid;grid-template-columns:1fr 1fr;border:5px solid #fff;box-shadow:0 0 30px #000}#ao2 .kp-sec button{border:0}",
      // Bilardo (sahip 2026-12-18 görseli "birebir": siyah-altın salon, lambalar, kırmızı çuha, altın-ahşap ray, krom köşeler)
      "#ao2.blx{background:#070504;overflow:hidden;padding:0}#ao2.blx .h{display:none}#ao2.blx .g{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}",
      "#ao2 .blx-b{position:absolute;top:max(4px,1.4vh);z-index:2;width:min(13vh,52px);height:min(13vh,52px);border-radius:50%;padding:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:11%;border:0;background:radial-gradient(circle at 50% 38%,#6a1010,#260404 72%);box-shadow:0 0 0 2px #2a1604,0 0 0 4px #e8b043,0 0 0 5.5px #6a4108,0 0 14px 4px #ffb84a55,0 4px 10px #000c;-webkit-tap-highlight-color:transparent}",
      "#ao2 .blx-menu{left:max(10px,2.4vw)}#ao2 .blx-menu i{display:block;width:46%;height:9%;border-radius:3px;background:linear-gradient(180deg,#fff3c4,#f2b632 55%,#a86d0c);box-shadow:0 1px 1px #0008}",
      "#ao2 .blx-falso{right:max(10px,2.4vw);background:radial-gradient(circle at 36% 30%,#fff,#f3f1ea 45%,#cbc7bc 82%,#a09b8f)}",
      "#ao2 .blx-falso i,#ao2 .blx-spt i{position:absolute;width:24%;height:24%;transform:translate(-50%,-50%);left:50%;top:50%;border-radius:50%;background:radial-gradient(circle,transparent 48%,#e3121b 52% 76%,transparent 80%);pointer-events:none}",
      "#ao2 .blx-pen{position:absolute;inset:0;z-index:4;background:#000b;display:flex;align-items:center;justify-content:center}",
      "#ao2 .blx-sp{flex-direction:column;gap:2vh;background:#0006;touch-action:none}#ao2 .blx-spt{position:relative;width:min(66vh,58vw);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 40% 32%,#fff 0,#fdfcf8 25%,#ecebe5 55%,#c9c6bd 82%,#9c988d 100%);box-shadow:0 14px 44px #000d,inset -14px -18px 40px #0002}",
      "#ao2 .blx-spt::before{content:\"\";position:absolute;left:22%;top:9%;width:42%;height:22%;border-radius:50%;background:radial-gradient(ellipse,#fff 0,#fff0 70%);transform:rotate(-24deg);opacity:.9}#ao2 .blx-spt i{width:15%;height:15%}",
      "#ao2 .blx-spo{padding:7px 18px;border-radius:999px;border:1.5px solid #e8b043;background:#140d06e6;color:#ffe7a8;font:800 13px system-ui,Roboto,sans-serif}",
      "#ao2 .blx-kutu{max-width:min(92%,440px);max-height:92%;overflow:auto;padding:14px 18px;border-radius:18px;background:linear-gradient(180deg,#1d140b,#090604);border:2px solid #e0a93a;box-shadow:0 0 24px #ffb84a44;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center}#ao2 .blx-kutu.blx-genis{max-width:min(94%,620px)}",
      "#ao2 .blx-kutu b{font:800 22px Georgia,'Times New Roman',serif;color:#ffd36a}#ao2 .blx-kutu p{margin:0;font-weight:700;color:#f1e4c8;font-size:13px}#ao2 .blx-kutu p.blx-k{font-weight:600;color:#c9b58e;font-size:12px}#ao2 .blx-kutu .ds{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}#ao2 .blx-kutu .o4-btn{min-width:110px;padding:10px 14px;font-size:15px}#ao2 .blx-kutu .o4-btn.gri{background:#2a1d10;border:1px solid #8a6420;box-shadow:0 4px 0 #120b04}",
      "#ao2 .blx-cu{min-width:84px;padding:10px 12px;border-radius:12px;border:2px solid #ffffff33;color:#fff;font-weight:900}#ao2 .blx-cu.on{border-color:#ffd34d;box-shadow:0 0 10px #ffd34d88}",
      "#ao2 .blx-ist{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}#ao2 .blx-ist button{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border-radius:12px;border:1.5px solid #ffffff1f;background:#0e0a06;color:#f3e3bf;font:800 12px system-ui,Roboto,sans-serif;text-align:left}#ao2 .blx-ist button.on{border-color:#ffd34d;box-shadow:0 0 12px #ffd34d77;background:#2a1c0a}#ao2 .blx-ist canvas{width:100%;height:22px;display:block}",
      // Mangala (sahip 2026-12-18 görseli "birebir böyle olsun": assets/mangala/zemin.webp 1870x841, taşlar/yazılar üstüne çizilir)
      "#ao2.mgx{background:#0a0b12 url(assets/mangala/zemin.webp) center/cover;overflow:hidden;padding:0}#ao2.mgx::before{content:\"\";position:absolute;inset:0;background:inherit;filter:blur(18px) brightness(.5);transform:scale(1.1)}",
      "#ao2.mgx .h{display:none}#ao2.mgx .g{position:relative;padding:0;overflow:hidden;justify-content:center;align-items:center}",
      "#ao2 .mgx-k{--w:min(calc(100vw - env(safe-area-inset-left) - env(safe-area-inset-right)),calc((100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * 2.2235));position:relative;width:var(--w);aspect-ratio:1870/841;flex:none;background:url(assets/mangala/zemin.webp) 0 0/100% 100%;container-type:inline-size;font-family:Georgia,\"Times New Roman\",serif;color:#fff}",
      "#ao2 .mgx-k>*{position:absolute}#ao2 .mgx-h{border:0;padding:0;background:transparent;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent}#ao2 .mgx-h:active{background:#ffffff22;box-shadow:0 0 0 2px #ffd34d88}",
      "#ao2 .mgx-ad{display:flex;align-items:center;justify-content:center;font:700 2.2cqw/1 Georgia,\"Times New Roman\",serif;letter-spacing:.03em;text-shadow:0 .16cqw .22cqw #000,0 0 .12cqw #000;white-space:nowrap;overflow:hidden;pointer-events:none}#ao2 .mgx-ad.uz{font-size:1.45cqw;letter-spacing:0}",
      "#ao2 .mgx-say{display:flex;align-items:center;justify-content:center;font:700 2.95cqw/1 Georgia,\"Times New Roman\",serif;color:#f6b52a;background:linear-gradient(180deg,#fff0a6 10%,#f7c13a 50%,#c47806 90%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 .14cqw .1cqw #000c);pointer-events:none}",
      "#ao2 .mgx-isik{pointer-events:none;border-radius:1.3cqw;opacity:0;transition:opacity .25s}#ao2 .mgx-isik.sira{opacity:1;animation:mgxIsik 1.6s ease-in-out infinite;box-shadow:0 0 1.3cqw #ffd34dcc,inset 0 0 .9cqw #ffd34d66}@keyframes mgxIsik{50%{opacity:.4}}",
      "#ao2 .mgx-s1{display:flex;align-items:center;justify-content:center;font:700 2.05cqw/1 Georgia,\"Times New Roman\",serif;color:#f7ead0;text-shadow:0 .14cqw .2cqw #000;white-space:nowrap;pointer-events:none}",
      "#ao2 .mgx-s2{display:flex;align-items:center;justify-content:center;font:400 1.62cqw/1.1 Georgia,\"Times New Roman\",serif;color:#f4efe6;text-align:center;text-shadow:0 .12cqw .2cqw #000;white-space:nowrap;overflow:hidden;pointer-events:none}",
      "#ao2 .mgx-q{border:0;padding:0;margin:0;background:transparent;border-radius:50%;-webkit-tap-highlight-color:transparent;transition:box-shadow .2s}#ao2 .mgx-q.oy{cursor:pointer;animation:mgxOy 1.5s ease-in-out infinite}@keyframes mgxOy{50%{box-shadow:0 0 0 .18cqw #ffd34dcc,0 0 1.2cqw #ffd34d99}}",
      "#ao2 .mgx-q.son{animation:mgxSon .7s}@keyframes mgxSon{40%{box-shadow:0 0 0 .2cqw #fff8,0 0 1.6cqw #ffe9a8}}#ao2 .mgx-q:active.oy{filter:brightness(1.25)}#ao2 .mgx-q:disabled{opacity:1;cursor:default}",
      "#ao2 .mgx-t{position:absolute;width:var(--s);aspect-ratio:1/.9;margin:calc(var(--s) * -.45) 0 0 calc(var(--s) * -.5);border-radius:50%;background:radial-gradient(ellipse at 36% 28%,#fffdf8 0 9%,#f7e2cf 26%,#e8bf9e 62%,#b98560 92%);box-shadow:0 .14cqw .22cqw #0009,inset -.12cqw -.18cqw .3cqw #8a5a3a66;pointer-events:none}",
      "#ao2 .mgx-n{position:absolute;left:50%;transform:translate(-50%,-50%);min-width:1.7cqw;padding:.12cqw .4cqw;border-radius:.8cqw;background:#1b0f06e6;border:.1cqw solid #d9a441;color:#ffd56a;font:800 .95cqw/1 system-ui,Roboto,sans-serif;text-align:center;pointer-events:none}",
      "#ao2 .mgx-hz{pointer-events:none}#ao2 .mgx-hz i{position:absolute}#ao2 .mgx-hn{top:-.6cqw}",
      "#ao2 .mgx-pen{left:31%;top:36%;width:38%;height:38%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1cqw;padding:1.2cqw;box-sizing:border-box;border-radius:1.4cqw;background:linear-gradient(180deg,#0d1a33f2,#060c1cf2);border:.2cqw solid #d9a441;box-shadow:0 0 0 .12cqw #5a3a0a,0 1cqw 3cqw #000c;text-align:center;z-index:3}",
      "#ao2 .mgx-pen b{font:700 2.3cqw/1.1 Georgia,\"Times New Roman\",serif;color:#ffd56a;text-shadow:0 .14cqw 0 #5a3000}#ao2 .mgx-pen p{margin:0;font:400 1.2cqw/1.35 Georgia,\"Times New Roman\",serif;color:#f1eadc}",
      "#ao2 .mgx-pen .ds{display:flex;gap:1cqw;flex-wrap:wrap;justify-content:center}#ao2 .mgx-btn{padding:.7cqw 1.6cqw;border-radius:.9cqw;border:.12cqw solid #ffe9a8;background:linear-gradient(180deg,#ffd35a,#e39a14);color:#3a2200;font:800 1.25cqw/1 system-ui,Roboto,sans-serif;box-shadow:0 .25cqw 0 #8a5a00}#ao2 .mgx-btn.gri{background:#1c2c52;color:#fff;border-color:#6b8cc7;box-shadow:0 .25cqw 0 #0a1430}"
    ].join("\n");
    document.head.appendChild(st);
  })();

  // ---------------------------------------------------------------- ortak tuval (canvas) kurucu
  function tuvalKur(id, ust) {
    A.ciz('<div class="o4-tuval">' + (ust || "") + "<canvas></canvas></div>");
    var g = govde(); if (g) g.classList.add("o4");
    var kap = kok().querySelector(".o4-tuval"), cv = kap.querySelector("canvas"), ctx = cv.getContext("2d");
    var t = { kap: kap, cv: cv, ctx: ctx, w: 0, h: 0 };
    t.boyut = function () { var r = kap.getBoundingClientRect(), d = Math.min(2, W.devicePixelRatio || 1); t.w = Math.max(1, r.width); t.h = Math.max(1, r.height); cv.width = Math.round(t.w * d); cv.height = Math.round(t.h * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    t.boyut();
    return t;
  }
  function katman(kap, html) { var k = kap.querySelector(".o4-kat"); if (k) k.remove(); if (!html) return; k = document.createElement("div"); k.className = "o4-kat"; k.innerHTML = html; kap.appendChild(k); }

  // ================================================================== KULE ZIPLA arayüzü
  var kz = null;
  var KZ_SP = 120, KZ_G = 2300, KZ_ZIP = 820, KZ_TOP = 13;
  function kzYeni(sev) {
    sev = sev || oku("arena_kz_sev", 1);
    if (yrAktif("kuleZipla")) sev = yr.sev || 1;
    var orj = Math.random, kat0;
    if (yrAktif("kuleZipla")) Math.random = yr.rnd;   // yarışta herkese aynı kule
    try { kat0 = KZ.seviye(sev); } finally { Math.random = orj; }
    var katlar = kat0.map(function (d, i) { return { y: i * KZ_SP, d: d, kir: 0, iz: [] }; });
    kz = kz || {};
    var t = kz.t;
    kz = { t: t, sev: sev, katlar: katlar, rot: Math.PI / 2 - (Math.PI * 2 / 12) * (katlar[0].d.indexOf(1) + .5), by: -KZ_TOP - 40, vy: 0, cam: -170, puan: kz.puan && kz.devam ? kz.puan : 0, gecis: 0, durum: "bekle", en: oku("arena_kz_en", 0), parca: [], son: 0 };
  }
  function kzBasla() {
    var t = tuvalKur("kuleZipla", '<div class="o4-ust"><span id="kzSev">Seviye 1</span><span id="kzPuan">0</span><span id="kzEn">En iyi 0</span></div>');
    kz.t = t; kzBilgi();
    if (yrAktif("kuleZipla")) katman(t.kap, "<b>Yarış başladı!</b><p>Herkese aynı kule. Ekrana dokun ve kuleyi döndür.<br>Kırmızıya değersen yarış senin için biter.</p><button class=\"o4-btn\" data-a=\"kzBasla\">Başla</button>");
    else katman(t.kap, "<b>Kule Zıpla</b><p>Kuleyi parmağınla sağa sola döndür.<br>Top boşluklardan aşağı düşsün, kırmızıya değmesin!</p><button class=\"o4-btn\" data-a=\"kzBasla\">Başla</button>");
    var son = null;
    t.cv.addEventListener("pointerdown", function (e) { son = e.clientX; try { t.cv.setPointerCapture(e.pointerId); } catch (x) {} if (kz.durum === "bekle" && !t.kap.querySelector(".o4-kat")) kz.durum = "oyun"; });
    t.cv.addEventListener("pointermove", function (e) { if (son == null) return; kz.rot += (e.clientX - son) * 0.012; son = e.clientX; });
    t.cv.addEventListener("pointerup", function () { son = null; });
    t.cv.addEventListener("pointercancel", function () { son = null; });
    kz.son = 0; requestAnimationFrame(kzDongu);
  }
  function kzBilgi() { if (yrAktif("kuleZipla") && kz) yr.api.ilerle(kz.puan); var r = kok(); if (!r) return; var a = r.querySelector("#kzSev"), b = r.querySelector("#kzPuan"), c = r.querySelector("#kzEn"); if (a) a.textContent = "Seviye " + kz.sev; if (b) b.textContent = kz.puan; if (c) c.textContent = "En iyi " + kz.en; }
  function kzDongu(z) {
    if (!aktif("kuleZipla") || !kz || !kz.t || !document.contains(kz.t.cv)) return;
    var dt = kz.son ? Math.min(0.033, (z - kz.son) / 1000) : 0.016; kz.son = z;
    if (kz.t.w !== kz.t.kap.clientWidth || kz.t.h !== kz.t.kap.clientHeight) kz.t.boyut();
    if (kz.durum === "oyun") kzAdim(dt);
    kz.parca = kz.parca.filter(function (p) { p.t += dt; return p.t < 0.6; });
    kzCiz();
    requestAnimationFrame(kzDongu);
  }
  function kzAdim(dt) {
    var alt = 4, h = dt / alt;
    for (var s = 0; s < alt; s++) {
      kz.vy = Math.min(1500, kz.vy + KZ_G * h);
      var ny = kz.by + kz.vy * h;
      if (kz.vy > 0) {
        for (var i = 0; i < kz.katlar.length; i++) {
          var k = kz.katlar[i]; if (k.kir || k.y < kz.by + KZ_TOP - 0.5) continue;
          if (ny + KZ_TOP < k.y) break;
          var dil = KZ.dilim(Math.PI / 2 - kz.rot), tur = k.d[dil];
          if (tur === 3) { ny = k.y - KZ_TOP; kz.vy = 0; kzSeviyeBitti(); return; }
          if (tur === 0) { kzKir(k, i); continue; }
          if (kz.gecis >= 3) { kzKir(k, i); kz.gecis = 0; ny = k.y - KZ_TOP; kz.vy = -KZ_ZIP; break; }
          if (tur === 2) { kz.by = k.y - KZ_TOP; kzBitti(); return; }
          ny = k.y - KZ_TOP; kz.vy = -KZ_ZIP; kz.gecis = 0;
          k.iz.push(dil); if (k.iz.length > 3) k.iz.shift();
          try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
          break;
        }
      }
      kz.by = ny;
    }
    var hedef = kz.by - kz.t.h * 0.3; if (hedef > kz.cam) kz.cam += (hedef - kz.cam) * Math.min(1, dt * 10);
  }
  function kzKir(k, i) {
    k.kir = 1; kz.gecis++; kz.puan += kz.gecis; kzBilgi();
    kz.parca.push({ y: k.y, d: k.d, rot: kz.rot, t: 0 });
  }
  function kzBitti() {
    kz.durum = "bitti"; if (kz.puan > kz.en) { kz.en = kz.puan; yaz("arena_kz_en", kz.en); } kzBilgi();
    try { if (navigator.vibrate) navigator.vibrate([30, 40, 60]); } catch (e) {}
    if (yrAktif("kuleZipla")) { var y = yr; katman(kz.t.kap, "<b>Kırmızıya değdin!</b><p>Yarış puanın: " + kz.puan + "</p>"); y.api.ilerle(kz.puan); yr = null; y.api.elendi(); return; }
    katman(kz.t.kap, "<b>Kırmızıya değdin!</b><p>Puan: " + kz.puan + " · En iyi: " + kz.en + '</p><button class="o4-btn" data-a="kzTekrar">Tekrar oyna</button>');
  }
  function kzSeviyeBitti() {
    kz.durum = "bitti"; kz.puan += 10; if (kz.puan > kz.en) { kz.en = kz.puan; yaz("arena_kz_en", kz.en); } if (yrAktif("kuleZipla")) yr.sev = kz.sev + 1; else yaz("arena_kz_sev", kz.sev + 1); kzBilgi();
    katman(kz.t.kap, "<b>Seviye " + kz.sev + " tamam!</b><p>Puan: " + kz.puan + '</p><button class="o4-btn" data-a="kzSonraki">Sonraki seviye</button>');
  }
  function kzCiz() {
    var c = kz.t.ctx, w = kz.t.w, h = kz.t.h, cx = w / 2, R = Math.min(w * 0.4, 200), ri = R * 0.24, ry = 0.36, T = 16;
    var bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#3a1f4f"); bg.addColorStop(1, "#7a3348"); c.fillStyle = bg; c.fillRect(0, 0, w, h);
    // direk
    var pg = c.createLinearGradient(cx - ri, 0, cx + ri, 0); pg.addColorStop(0, "#3d1f6b"); pg.addColorStop(.45, "#7b4bc4"); pg.addColorStop(1, "#2e1650");
    function direk(y0, y1) { c.fillStyle = pg; c.fillRect(cx - ri, y0, ri * 2, y1 - y0); }
    direk(0, h);
    var gorunen = kz.katlar.filter(function (k) { var sy = k.y - kz.cam; return !k.kir && sy > -80 && sy < h + 120; });
    for (var n = gorunen.length - 1; n >= 0; n--) {
      var k = gorunen[n], sy = k.y - kz.cam;
      kzKat(c, k.d, kz.rot, cx, sy, R, ri, ry, T, -1, k.iz);
      direk(sy - R * ry - 8, sy + T + 2);
      kzKat(c, k.d, kz.rot, cx, sy, R, ri, ry, T, 1, k.iz);
    }
    kz.parca.forEach(function (p) {
      c.save(); c.globalAlpha = 1 - p.t / 0.6; var sy = p.y - kz.cam + p.t * 60, s = 1 + p.t * 0.8;
      kzKat(c, p.d, p.rot, cx, sy, R * s, ri * s, ry, T, 0, []); c.restore();
    });
    // top
    var by = kz.by - kz.cam + R * ry * 0.62, bx = cx;
    c.fillStyle = "#0003"; c.beginPath(); c.ellipse(bx, by + KZ_TOP * 0.9, KZ_TOP * 0.9, 4, 0, 0, Math.PI * 2); c.fill();
    var tg = c.createRadialGradient(bx - 4, by - 5, 2, bx, by, KZ_TOP); var ates = kz.gecis >= 3;
    tg.addColorStop(0, ates ? "#fff3b0" : "#c8f7ff"); tg.addColorStop(1, ates ? "#ff5a1f" : "#1fb6d6");
    c.fillStyle = tg; c.beginPath(); c.arc(bx, by, KZ_TOP, 0, Math.PI * 2); c.fill();
    if (ates) { c.fillStyle = "#ff7a2a88"; c.beginPath(); c.ellipse(bx, by - 26, 9, 26, 0, 0, Math.PI * 2); c.fill(); }
  }
  // taraf: -1 arka yarı, 1 ön yarı, 0 hepsi
  function kzKat(c, d, rot, cx, sy, R, ri, ry, T, taraf, iz) {
    var A12 = Math.PI * 2 / 12;
    for (var k = 0; k < 12; k++) {
      if (!d[k]) continue;
      var a0 = k * A12 + rot, a1 = a0 + A12, orta = Math.sin(a0 + A12 / 2);
      if (taraf === -1 && orta >= 0) continue; if (taraf === 1 && orta < 0) continue;
      var renk = d[k] === 2 ? ["#ff5b3a", "#b8321c"] : d[k] === 3 ? ["#ffd34d", "#c48a10"] : ["#f6e3d6", "#c9aa98"];
      var adim = 5, i, a;
      if (orta > 0) { // ön yüz (yan duvar)
        c.fillStyle = renk[1]; c.beginPath();
        for (i = 0; i <= adim; i++) { a = a0 + (a1 - a0) * i / adim; c.lineTo(cx + Math.cos(a) * R, sy + Math.sin(a) * R * ry); }
        for (i = adim; i >= 0; i--) { a = a0 + (a1 - a0) * i / adim; c.lineTo(cx + Math.cos(a) * R, sy + Math.sin(a) * R * ry + T); }
        c.closePath(); c.fill();
      }
      c.fillStyle = renk[0]; c.beginPath();
      for (i = 0; i <= adim; i++) { a = a0 + (a1 - a0) * i / adim; c.lineTo(cx + Math.cos(a) * R, sy + Math.sin(a) * R * ry); }
      for (i = adim; i >= 0; i--) { a = a0 + (a1 - a0) * i / adim; c.lineTo(cx + Math.cos(a) * ri, sy + Math.sin(a) * ri * ry); }
      c.closePath(); c.fill();
      if (d[k] === 2) { c.fillStyle = "#ffd0b8"; for (i = 1; i < 4; i++) { a = a0 + (a1 - a0) * i / 4; var rr = (R + ri) / 2; c.beginPath(); c.arc(cx + Math.cos(a) * rr, sy + Math.sin(a) * rr * ry, 2.2, 0, 7); c.fill(); } }
      if (iz && iz.indexOf(k) >= 0) { a = a0 + A12 / 2; var r2 = (R + ri) / 2; c.fillStyle = "#38d6f0cc"; c.beginPath(); c.ellipse(cx + Math.cos(a) * r2, sy + Math.sin(a) * r2 * ry, 16, 6, 0, 0, Math.PI * 2); c.fill(); }
    }
  }
  A.ekle("kuleZipla", { ad: "Kule Zıpla", alt: "Kuleyi döndür, boşluktan düş, kırmızıdan kaç" }, function () { kz = null; kzYeni(); kzBasla(); }, function (a) {
    if (a === "kzTekrar" && yrAktif("kuleZipla")) return;
    if (a === "kzBasla") { katman(kz.t.kap, ""); kz.durum = "oyun"; return; }
    if (a === "kzTekrar") { var t = kz.t; kzYeni(kz.sev); kz.t = t; kz.puan = 0; kzBilgi(); katman(t.kap, ""); kz.durum = "oyun"; return; }
    if (a === "kzSonraki") { var t2 = kz.t, p = kz.puan; kzYeni(kz.sev + 1); kz.t = t2; kz.puan = p; kzBilgi(); katman(t2.kap, ""); kz.durum = "oyun"; }
  });

  // ================================================================== RENK YOLU arayüzü
  var RY_RENK = ["#a8d64a", "#4a90e2", "#f26b3a", "#f5b82e", "#9b6ad6", "#2ec4b6"];
  var ry = null;
  function ryYeni(sev) {
    var yar = yrAktif("renkYolu");
    sev = sev || (yar ? 1 : oku("arena_ry_sev", 1));
    var b = RY.uret(sev, yar ? yr.rnd : undefined);   // yarışta herkese aynı bölümler, aynı sırayla
    ry = { sev: sev, b: b, yol: b.uclar.map(function (u) { return [u[0]]; }), ip: oku("arena_ry_ip", 3), bitti: false, cizen: -1 };
  }
  function ryHucreRenk(h) { for (var k = 0; k < ry.yol.length; k++) if (ry.yol[k].indexOf(h) >= 0) return k; return -1; }
  function ryCiz() {
    var b = ry.b, R = b.R, C = b.C, g = govde();
    var ust = '<div class="ao-bar"><span>Seviye ' + ry.sev + '</span><button class="o4-btn gri" style="min-width:0;padding:6px 14px;font-size:14px" data-a="ryBas">↻</button></div>';
    A.ciz(ust + '<div class="ry-tah" id="ryTah"></div>' + (ry.bitti ? '<div class="ry-ok">MÜKEMMEL!</div><button class="o4-btn" data-a="rySon">Sonraki seviye</button>' : '<div class="ao-msg">Noktadan başla, yıldıza kadar çiz. Bütün kareler dolsun.</div>') +
      (yrAktif("renkYolu") ? '<div class="ao-msg">🏁 Yarış: çözdüğün bölüm ' + (yr.cozulen | 0) + "</div>" : '<div class="ry-alt"><button data-a="ryIpucu" aria-label="İpucu">💡<i>' + ry.ip + "</i></button></div>"));
    g = govde(); var tah = kok().querySelector("#ryTah");
    var en = Math.min(g.clientWidth - 30, 440), boy = Math.min(g.clientHeight - 200, 560), u = Math.floor(Math.min(en / C, boy / R));
    tah.style.width = u * C + "px"; tah.style.height = u * R + "px"; ry.u = u;
    var h = "";
    b.hucre.forEach(function (x) { h += '<div class="ry-h" data-h="' + x + '" style="left:' + ((x % C) * u + 2) + "px;top:" + (Math.floor(x / C) * u + 2) + "px;width:" + (u - 4) + "px;height:" + (u - 4) + 'px"></div>'; });
    tah.innerHTML = h + "<svg></svg>";
    ryYolCiz();
    tah.addEventListener("pointerdown", ryBas); tah.addEventListener("pointermove", ryHareket);
    tah.addEventListener("pointerup", ryBirak); tah.addEventListener("pointercancel", ryBirak);
  }
  function ryYolCiz() {
    var tah = kok().querySelector("#ryTah"); if (!tah) return;
    var u = ry.u, C = ry.b.C, s = "";
    function m(x) { return [(x % C + .5) * u, (Math.floor(x / C) + .5) * u]; }
    tah.querySelectorAll(".ry-h").forEach(function (el) { var k = ryHucreRenk(Number(el.dataset.h)); el.style.background = k >= 0 ? RY_RENK[k] + "aa" : ""; });
    ry.yol.forEach(function (y, k) {
      var r = RY_RENK[k % RY_RENK.length];
      if (y.length > 1) s += '<polyline points="' + y.map(function (x) { return m(x).join(","); }).join(" ") + '" fill="none" stroke="' + r + '" stroke-width="' + u * .42 + '" stroke-linecap="round" stroke-linejoin="round"/>';
      var a = m(ry.b.uclar[k][0]), z = m(ry.b.uclar[k][1]);
      s += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + u * .3 + '" fill="' + r + '"/><circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + u * .16 + '" fill="#0005"/>';
      s += '<circle cx="' + z[0] + '" cy="' + z[1] + '" r="' + u * .3 + '" fill="' + r + '"/>' + yildiz(z[0], z[1], u * .2);
    });
    tah.querySelector("svg").innerHTML = s;
  }
  function yildiz(x, y, r) { var p = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; p.push((x + Math.cos(a) * q).toFixed(1) + "," + (y + Math.sin(a) * q).toFixed(1)); } return '<polygon points="' + p.join(" ") + '" fill="#0006"/>'; }
  function ryNokta(e) { var tah = kok().querySelector("#ryTah"), r = tah.getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / ry.u), rr = Math.floor((e.clientY - r.top) / ry.u); if (c < 0 || rr < 0 || c >= ry.b.C || rr >= ry.b.R) return -1; var h = rr * ry.b.C + c; return ry.b.hucre.indexOf(h) >= 0 ? h : -1; }
  function ryBas(e) {
    if (ry.bitti) return; var h = ryNokta(e); if (h < 0) return;
    var k = -1;
    ry.b.uclar.forEach(function (u, j) { if (u[0] === h) k = j; });
    if (k >= 0) ry.yol[k] = [h];
    else { k = ryHucreRenk(h); if (k < 0) return; var y = ry.yol[k]; ry.yol[k] = y.slice(0, y.indexOf(h) + 1); }
    ry.cizen = k; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {}
    ryYolCiz();
  }
  function ryHareket(e) {
    if (ry.cizen < 0) return; var h = ryNokta(e); if (h < 0) return;
    var k = ry.cizen, y = ry.yol[k], son = y[y.length - 1];
    if (h === son) return;
    var i = y.indexOf(h); if (i >= 0) { ry.yol[k] = y.slice(0, i + 1); ryYolCiz(); return; }
    if (son === ry.b.uclar[k][1]) return;
    if (RY.komsu(son, ry.b.R, ry.b.C).indexOf(h) < 0) return;
    for (var j = 0; j < ry.b.uclar.length; j++) if (j !== k && (ry.b.uclar[j][0] === h || ry.b.uclar[j][1] === h)) return;
    if (ry.b.uclar[k][0] === h) return;
    var o = ryHucreRenk(h); if (o >= 0 && o !== k) ry.yol[o] = ry.yol[o].slice(0, ry.yol[o].indexOf(h));
    if (ry.yol[o] && !ry.yol[o].length) ry.yol[o] = [ry.b.uclar[o][0]];
    y.push(h); ryYolCiz();
  }
  function ryBirak() {
    if (ry.cizen < 0) return; ry.cizen = -1;
    if (RY.bitti(ry.b, ry.yol)) {
      ry.bitti = true;
      if (yrAktif("renkYolu")) { var y = yr; y.cozulen = (y.cozulen | 0) + 1; y.api.ilerle(y.cozulen); setTimeout(function () { if (aktif("renkYolu") && yr === y) { ryYeni(ry.sev + 1); ryCiz(); } }, 450); return; }
      yaz("arena_ry_sev", ry.sev + 1); setTimeout(function () { if (aktif("renkYolu")) ryCiz(); }, 250);
    }
  }
  A.ekle("renkYolu", { ad: "Renk Yolu", alt: "Noktayı yıldıza bağla, her kare dolsun" }, function () { ryYeni(); ryCiz(); }, function (a) {
    if (a === "ryBas") { ry.yol = ry.b.uclar.map(function (u) { return [u[0]]; }); ry.bitti = false; ryCiz(); return; }
    if (a === "rySon" && yrAktif("renkYolu")) return;
    if (a === "rySon") { ryYeni(ry.sev + 1); ryCiz(); return; }
    if (a === "ryIpucu") {
      if (ry.bitti || ry.ip <= 0 || yrAktif("renkYolu")) return;
      var k = -1; for (var j = 0; j < ry.yol.length; j++) if (ry.yol[j].join() !== ry.b.cozum[j].join()) { k = j; break; }
      if (k < 0) return;
      ry.ip--; yaz("arena_ry_ip", ry.ip);
      ry.b.cozum[k].forEach(function (h) { var o = ryHucreRenk(h); if (o >= 0 && o !== k) ry.yol[o] = ry.yol[o].slice(0, Math.max(1, ry.yol[o].indexOf(h))); });
      ry.yol[k] = ry.b.cozum[k].slice();
      if (RY.bitti(ry.b, ry.yol)) { ry.bitti = true; yaz("arena_ry_sev", ry.sev + 1); }
      ryCiz();
    }
  });

  // ================================================================== KART PARTİSİ arayüzü
  var KP_AD = ["Sen", "Ela", "Can", "Mert"], KP_RENK_AD = { k: "Kırmızı", s: "Sarı", y: "Yeşil", m: "Mavi" }, KP_RENK = { k: "#e8453c", s: "#f5b82e", y: "#3fae4f", m: "#2f7be5" };
  var kp = null;
  function kpYeni() {
    var d = KP.deste(), eller = [[], [], [], []];
    for (var i = 0; i < 7; i++) for (var o = 0; o < 4; o++) eller[o].push(d.pop());
    var ust = d.pop(); while (ust.r === "x") { d.unshift(ust); ust = d.pop(); }
    kp = { d: d, at: [ust], eller: eller, renk: ust.r, sira: 0, yon: 1, msg: "Sıra sende: aynı renk ya da aynı sayı/simge at.", secim: -1, bitti: false, cekti: false, sal: -1 };
    kpSirala();
  }
  function kpSirala() { var s = { k: 0, s: 1, y: 2, m: 3, x: 4 }; kp.eller[0].sort(function (a, b) { return s[a.r] - s[b.r] || (a.t < b.t ? -1 : a.t > b.t ? 1 : 0); }); }
  function kpUst() { return kp.at[kp.at.length - 1]; }
  function kpCek(o, n) { for (var i = 0; i < n; i++) { if (!kp.d.length) { var ust = kp.at.pop(); kp.d = karistir(kp.at); kp.at = [ust]; } if (!kp.d.length) return; kp.eller[o].push(kp.d.pop()); } if (o === 0) kpSirala(); }
  function kpSonraki(o, adim) { return ((o + kp.yon * (adim || 1)) % 4 + 4) % 4; }
  function kpYaz(k) { var t = k.t; return t === "engel" ? "⊘" : t === "yon" ? "⇄" : t === "renk" ? "★" : t; }
  function kpKart(k, cls, ek) { return '<button class="kp-k ' + k.r + (cls ? " " + cls : "") + '"' + (ek || "") + "><small>" + kpYaz(k) + "</small><span>" + kpYaz(k) + "</span></button>"; }
  function kpCiz() {
    var arka = function (n, dik) { var h = '<div class="kp-yig' + (dik ? " dik" : "") + '">'; for (var i = 0; i < Math.min(n, 9); i++) h += '<i class="kp-arka"></i>'; return h + "</div>"; };
    var bot = function (o, dik) { return '<div class="kp-bot' + (kp.sira === o && !kp.bitti ? " sira" : "") + '"><b>' + KP_AD[o] + "</b>" + arka(kp.eller[o].length, dik) + "<em>" + kp.eller[o].length + (kp.eller[o].length === 1 ? " · SON KART!" : "") + "</em></div>"; };
    var ust = kpUst(), uy = kp.sira === 0 && !kp.bitti;
    var h = '<div class="kp"><div class="kp-ust">' + bot(2) + '</div><div class="kp-orta">' + bot(1, true) +
      '<div class="kp-masa"><i class="kp-yon' + (kp.yon < 0 ? " ters" : "") + '"></i><button class="kp-k kp-desteb" data-a="kpCek"' + (uy ? "" : " disabled") + "><span>ÇEK<br>" + kp.d.length + "</span></button>" +
      '<div style="position:relative">' + kpKart(ust, "", " disabled") + '<i class="kp-renk" style="background:' + KP_RENK[kp.renk] + '"></i></div></div>' + bot(3, true) + "</div><div>" +
      '<div class="kp-msg">' + kp.msg + "</div>" + (kp.bitti ? '<button class="o4-btn" style="display:block;margin:6px auto" data-a="kpYeni">Yeni el</button>' : kp.cekti && uy ? '<button class="kp-cek" data-a="kpPas">Pas geç</button>' : "") +
      '<div class="kp-el">' + kp.eller[0].map(function (k, i) { return kpKart(k, (uy && KP.uyar(k, ust, kp.renk) ? "uy" : "") + (kp.sal === i ? " sall" : ""), ' data-a="kpAt" data-i="' + i + '"'); }).join("") + "</div></div></div>";
    if (kp.secim >= 0) h += '<div class="kp-sec"><div>' + KP.RENK.map(function (r) { return '<button data-a="kpRenk" data-i="' + KP.RENK.indexOf(r) + '" style="background:' + KP_RENK[r] + '" aria-label="' + KP_RENK_AD[r] + '"></button>'; }).join("") + "</div></div>";
    A.ciz(h); var g = govde(); if (g) g.classList.add("o4");
  }
  function kpOyna(o, i, renk) {
    var k = kp.eller[o].splice(i, 1)[0]; kp.at.push(k); kp.renk = k.r === "x" ? renk : k.r; kp.cekti = false;
    var ad = KP_AD[o], ek = "";
    if (!kp.eller[o].length) { kp.bitti = true; kp.msg = o === 0 ? "🏆 Kazandın! Elindeki tüm kartları bitirdin." : ad + " kazandı."; kpIstat(o === 0); kpCiz(); return; }
    var sonraki = kpSonraki(o);
    if (k.t === "yon") { kp.yon = -kp.yon; sonraki = kpSonraki(o); ek = " Yön değişti."; }
    if (k.t === "engel") { ek = " " + KP_AD[sonraki] + " pas geçti."; sonraki = kpSonraki(o, 2); }
    if (k.t === "+2") { kpCek(sonraki, 2); ek = " " + KP_AD[sonraki] + " 2 kart çekti."; sonraki = kpSonraki(o, 2); }
    if (k.t === "+4") { kpCek(sonraki, 4); ek = " " + KP_AD[sonraki] + " 4 kart çekti."; sonraki = kpSonraki(o, 2); }
    if (k.r === "x") ek += " Renk: " + KP_RENK_AD[kp.renk] + ".";
    kp.sira = sonraki;
    kp.msg = (o === 0 ? "Attın." : ad + " attı.") + ek + (kp.sira === 0 ? " Sıra sende." : "");
    kpCiz(); kpBotSira();
  }
  function kpIstat(k) { var s = oku("arena_kp_stat", { o: 0, k: 0 }); s.o++; if (k) s.k++; yaz("arena_kp_stat", s); }
  function kpBotSira() {
    if (kp.bitti || kp.sira === 0) return;
    setTimeout(function () {
      if (!aktif("kartParti") || kp.bitti || kp.sira === 0) return;
      var o = kp.sira, el = kp.eller[o], az = kp.eller[kpSonraki(o)].length <= 2;
      var i = KP.bot(el, kpUst(), kp.renk, az);
      if (i < 0) { kpCek(o, 1); i = KP.uyar(el[el.length - 1], kpUst(), kp.renk) ? el.length - 1 : -1; if (i < 0) { kp.sira = kpSonraki(o); kp.msg = KP_AD[o] + " kart çekti, pas." + (kp.sira === 0 ? " Sıra sende." : ""); kpCiz(); kpBotSira(); return; } }
      kpOyna(o, i, KP.enCokRenk(el.filter(function (x, j) { return j !== i; })) || "k");
    }, 850);
  }
  // ---- çevrimiçi (iki kişi): rakip üstte, deste ve atılan kart ortada, elin altta
  var kpSec = -1;
  function kpOnMesaj(st, bk) {
    var ben = bk < 0 ? 0 : bk, p = String(st.son || "").split(":"), kim = p[0] === "" ? -1 : Number(p[0]), m = "";
    var ad = function (k) { return k === bk ? "Sen" : esc(kisa(onAd(k), 14)); }, karsi = function (k) { return 1 - k === bk ? "sen" : esc(kisa(onAd(1 - k), 14)); };
    if (kim === 0 || kim === 1) {
      var f = function (o, u) { return ad(kim) + " " + (kim === bk ? u : o); };
      if (p[1] === "at") {
        var k = ON.kartParti.kart(p[2]); m = f(kpYaz(k) + " attı.", kpYaz(k) + " attın.");
        if (k.t === "engel" || k.t === "yon") m += " " + (1 - kim === bk ? "Sen pas geçtin." : karsi(kim) + " pas geçti.");
        if (k.t === "+2" || k.t === "+4") m += " " + (1 - kim === bk ? "Sen " + k.t.slice(1) + " kart çektin." : karsi(kim) + " " + k.t.slice(1) + " kart çekti.");
        if (k.r === "x") m += " Renk: " + KP_RENK_AD[st.renk] + ".";
      } else if (p[1] === "cek") m = f("kart çekti.", "kart çektin.");
      else if (p[1] === "pas") m = f("pas geçti.", "pas geçtin.");
      else if (p[1] === "cekpas") m = f("kart çekti, uyan yok: pas.", "kart çektin, uyan yok: pas.");
    }
    if (st.kz !== -1) return onSonuc(st);
    var sira = st.sira === ben && bk >= 0 ? (st.cekti ? "Çektiğin kart uyuyor: at ya da pas geç." : "Sıra sende.") : esc(kisa(onAd(st.sira), 14)) + " oynuyor…";
    return (m ? m + " " : "") + sira;
  }
  function kpOnCiz() {
    var st = onl.st, bk = onl.b.benK, ben = bk < 0 ? 0 : bk, K = ON.kartParti, sr = { k: 0, s: 1, y: 2, m: 3, x: 4 };
    var el = bk < 0 ? [] : K.el(st, ben).map(function (x, i) { return { k: K.kart(x), i: i }; });
    el.sort(function (a, b) { return sr[a.k.r] - sr[b.k.r] || (a.k.t < b.k.t ? -1 : a.k.t > b.k.t ? 1 : 0); });
    var rakN = K.el(st, 1 - ben).length, ust = K.kart(st.at.slice(-2)), bitti = st.kz !== -1, uy = !bitti && bk >= 0 && st.sira === bk;
    var arka = function (n) { var h = '<div class="kp-yig">'; for (var i = 0; i < Math.min(n, 9); i++) h += '<i class="kp-arka"></i>'; return h + "</div>"; };
    var h = '<div class="kp"><div class="kp-ust"><div class="kp-bot' + (!bitti && st.sira === 1 - ben ? " sira" : "") + '"><b>' + esc(kisa(onAd(1 - ben), 16)) + "</b>" + arka(rakN) + "<em>" + rakN + (rakN === 1 ? " · SON KART!" : "") + "</em></div></div>" +
      '<div class="kp-orta"><div></div><div class="kp-masa"><button class="kp-k kp-desteb" data-a="onKpCek"' + (uy && !st.cekti ? "" : " disabled") + "><span>ÇEK<br>" + Math.floor(String(st.d || "").length / 2) + "</span></button>" +
      '<div style="position:relative">' + kpKart(ust, "", " disabled") + '<i class="kp-renk" style="background:' + (KP_RENK[st.renk] || "#888") + '"></i></div></div><div></div></div><div>' +
      '<div class="kp-msg">' + kpOnMesaj(st, bk) + "</div>" + (bitti ? onSonButon() : uy && st.cekti ? '<button class="kp-cek" data-a="onKpPas">Pas geç</button>' : "") +
      '<div class="kp-el">' + (bk < 0 ? '<div class="kp-msg">İzliyorsun: ' + esc(kisa(onAd(0), 14)) + " " + K.el(st, 0).length + " kart, " + esc(kisa(onAd(1), 14)) + " " + rakN + " kart</div>" :
        el.map(function (x) { return kpKart(x.k, uy && KP.uyar(x.k, ust, st.renk) ? "uy" : "", ' data-a="onKpAt" data-i="' + x.i + '"'); }).join("")) + "</div></div></div>";
    if (kpSec >= 0 && uy) h += '<div class="kp-sec"><div>' + KP.RENK.map(function (r) { return '<button data-a="onKpRenk" data-i="' + KP.RENK.indexOf(r) + '" style="background:' + KP_RENK[r] + '" aria-label="' + KP_RENK_AD[r] + '"></button>'; }).join("") + "</div></div>";
    A.ciz(h); var g = govde(); if (g) g.classList.add("o4");
  }
  function kpOnEylem(a, i) {
    var st = onl.st, bk = onl.b.benK; if (bk < 0 || st.kz !== -1 || st.sira !== bk) return;
    if (a === "onKpCek") { if (!st.cekti) onl.k.hamle({ t: "cek" }); return; }
    if (a === "onKpPas") { if (st.cekti) onl.k.hamle({ t: "pas" }); return; }
    if (a === "onKpAt") {
      var kod = ON.kartParti.el(st, bk)[i]; if (!kod) return;
      var k = ON.kartParti.kart(kod);
      if (!KP.uyar(k, ON.kartParti.kart(st.at.slice(-2)), st.renk)) return;
      if (k.r === "x") { kpSec = i; kpOnCiz(); return; }
      onl.k.hamle({ t: "at", i: i }); return;
    }
    if (a === "onKpRenk") { var j = kpSec; kpSec = -1; kpOnCiz(); if (j >= 0 && KP.RENK[i]) onl.k.hamle({ t: "at", i: j, r: KP.RENK[i] }); }
  }
  A.ekle("kartParti", { ad: "Kart Partisi", alt: "Rengi ya da sayıyı eşle, kartlarını ilk sen bitir" }, function () { kpSec = -1; if (onAcilis("kartParti")) { kpOnCiz(); return; } kpYeni(); kpCiz(); }, function (a, i) {
    if (onOrtak(a)) return;
    if (onAktif("kartParti")) { kpOnEylem(a, i); return; }
    if (a === "kpYeni") { kpYeni(); kpCiz(); return; }
    if (kp.bitti || kp.sira !== 0) return;
    if (a === "kpAt") {
      var k = kp.eller[0][i]; if (!k) return;
      if (!KP.uyar(k, kpUst(), kp.renk)) { kp.sal = i; kp.msg = "Bu kart uymuyor: " + KP_RENK_AD[kp.renk] + " ya da " + kpYaz(kpUst()) + " at."; kpCiz(); kp.sal = -1; return; }
      if (k.r === "x") { kp.secim = i; kpCiz(); return; }
      kpOyna(0, i); return;
    }
    if (a === "kpRenk") { var j = kp.secim; kp.secim = -1; kpOyna(0, j, KP.RENK[i]); return; }
    if (a === "kpCek") {
      if (kp.cekti) return; kpCek(0, 1); kp.cekti = true;
      var yeni = kp.eller[0].some(function (x) { return KP.uyar(x, kpUst(), kp.renk); });
      kp.msg = yeni ? "Kart çektin. Uyan kartı at ya da pas geç." : "Kart çektin, uyan yok.";
      if (!yeni) { kp.cekti = false; kp.sira = kpSonraki(0); kp.msg += " Pas."; kpCiz(); kpBotSira(); return; }
      kpCiz(); return;
    }
    if (a === "kpPas") { kp.cekti = false; kp.sira = kpSonraki(0); kp.msg = "Pas geçtin."; kpCiz(); kpBotSira(); }
  });

  // ================================================================== BİLARDO (8 top) arayüzü
  // sahip 2026-12-18 ekran kaydı ("birebir böyle olsun"): oynanış ve ekran düzeni örnekteki gibi (yatay masa, sağda üçgen
  // diziliş, solda güç çubuğu, falso topu, sağda düşen toplar borusu, üstte oyuncu kartları); görünüm ARENA'nın kendi tasarımı.
  // Fizik dikey (BLF 500x900) kalır; ekranda 90° döndürülüp yatay çizilir: ekran X = H - y, ekran Y = x.
  var BL_W = BLF.W, BL_H = BLF.H, BL_R = BLF.R;
  var BL_CEPLER = BLF.CEPLER;
  var BL_RENK = ["#f4efe1", "#f2bb16", "#1d4ed0", "#df2a1f", "#6b2fa0", "#f2681c", "#14894a", "#8a1f22", "#151517"];
  // Çuha: 0 kırmızı (sahibin 2026-12-18 görseli); 1-2 eski seçimler aynı sırada kalır.
  var BL_CUHA = [["Kırmızı", "#d8191b", "#760606"], ["Yeşil", "#1f8f52", "#0c522c"], ["Bordo", "#a3202f", "#55101a"], ["Lacivert", "#2257b0", "#0f2c66"]];
  var BL_K = 52;   // ray + bant kalınlığı (fizik biriminde)
  // Istakalar (ARENA'nın özgün desenleri; yalnız görünüş, vuruşu etkilemez).
  // s şaft, g ön gövde, d desen (ok | elmas | nokta | zikzak | dalga), dr desen rengi, sa sargı, dip, h halka rengi
  var BL_ISTEKA = [
    { ad: "Klasik Akçaağaç", s: ["#f4dfae", "#c99c5e"], g: ["#7a2f12", "#3a1205"], d: "ok", dr: "#f4dfae", sa: ["#262626", "#080808"], dip: ["#5a210b", "#240a02"], h: "#e0b04a" },
    { ad: "Altın Saray", s: ["#f6e4b6", "#cfa564"], g: ["#1c1c1c", "#020202"], d: "elmas", dr: "#ffd36a", sa: ["#f2c45a", "#8a5c10"], dip: ["#1c1c1c", "#020202"], h: "#ffd36a" },
    { ad: "Kızıl Lale", s: ["#f3dcaa", "#c79a5c"], g: ["#c0141c", "#5a0406"], d: "ok", dr: "#ffcf5a", sa: ["#f4ecd8", "#b9ad8e"], dip: ["#a50f16", "#3e0204"], h: "#ffcf5a" },
    { ad: "Firuze", s: ["#f2dfb4", "#c59c62"], g: ["#19b3b0", "#075a5c"], d: "nokta", dr: "#ffd36a", sa: ["#14254d", "#060c1e"], dip: ["#139c9a", "#054446"], h: "#ffd36a" },
    { ad: "Gece Koru", s: ["#f0d9a6", "#bf9256"], g: ["#151010", "#000"], d: "dalga", dr: "#ff6a1a", sa: ["#3a0606", "#120000"], dip: ["#2a0505", "#050000"], h: "#ff8a2a" },
    { ad: "Gümüş Hilal", s: ["#f1e2c2", "#c4a571"], g: ["#e9eef4", "#8a95a3"], d: "zikzak", dr: "#1c3a7a", sa: ["#2a2f38", "#0b0d12"], dip: ["#cfd6df", "#6b7684"], h: "#dfe6ef" },
    { ad: "Zümrüt", s: ["#f2deb0", "#c49a5c"], g: ["#13834a", "#063b1f"], d: "elmas", dr: "#ffd36a", sa: ["#101010", "#000"], dip: ["#0f6e3c", "#042413"], h: "#ffd36a" },
    { ad: "Mor Saltanat", s: ["#f3dfb0", "#c79c5e"], g: ["#6a2aa8", "#2a0b4a"], d: "zikzak", dr: "#ffd36a", sa: ["#f2c45a", "#8a5c10"], dip: ["#5a1f92", "#1e0738"], h: "#ffd36a" }
  ];
  var BL_ODA = "İstanbul Gecesi", BL_XP = 500;
  var bl = null;
  function blYeni() {
    var t = bl && bl.t, top = BLF.dizilis();   // ön sıradaki ve ortadaki dışındakiler karışık, 8 ortada
    bl = { t: t, top: top, sira: 0, grup: [null, null], durum: "nisan", aim: null, guc: 0, falso: [0, 0], vurus: null, msg: "Sıra sende",
      skor: oku("arena_bl_skor", [0, 0]), bitti: false, dusen: [], anim: [], yon: {}, cuha: (oku("arena_bl_cuha", 0) | 0) % BL_CUHA.length, ses: oku("arena_bl_ses", 1) !== 0,
      isteka: Math.max(0, Math.min(BL_ISTEKA.length - 1, oku("arena_bl_isteka", 0) | 0)), acc: 0 };
    blNisanBaslat();
  }
  function blBenimAd() { try { var f = W.firebase, u = f && f.auth && f.auth().currentUser; if (u && u.displayName) return u.displayName; } catch (e) {} return "Sen"; }
  function blRenk(n) { return n === 0 ? "b" : n === 8 ? "s" : n < 8 ? "k" : "m"; }
  function blGrupAd(g) { return g === "k" ? "Düz renkli toplar" : "Çizgili toplar"; }
  // ---- ekran ↔ fizik
  function blE(x, y) { return { X: BL_H - y, Y: x }; }
  function blF(X, Y) { return { x: Y, y: BL_H - X }; }
  // Yerleşim (sahibin görseli): üstte oyuncu şeridi, ortada masa, solda lamba-amblem-ıstaka standı ve güç yuvası, sağda top rayı-lamba-üçgen
  function blDuzen() {
    var w = bl.t.w, h = bl.t.h, hud = Math.max(48, Math.min(76, h * 0.15));
    var TW = BL_H + BL_K * 2, TH = BL_W + BL_K * 2, yan = Math.max(92, w * 0.145);
    var y0 = hud + 4, y1 = h - Math.max(6, h * 0.035);
    var s = Math.max(0.1, Math.min((w - yan * 2) / TW, (y1 - y0) / TH));
    var mw = TW * s, mh = TH * s, mx = (w - mw) / 2, my = y0 + ((y1 - y0) - mh) / 2;
    var pw = Math.max(22, Math.min(34, w * 0.032)), tw = Math.max(20, Math.min(30, w * 0.03));
    var pb = { x: mx - pw - Math.max(10, w * 0.012), y: my + BL_K * s, w: pw, h: BL_W * s };
    var tb = { x: mx + mw + Math.max(5, w * 0.007), y: my + mh * 0.14, w: tw, h: mh * 0.86 - 2 };
    var sw = Math.max(30, Math.min(pb.x - 12, h * 0.36)), stand = { x: Math.max(4, (pb.x - sw) * 0.45), y: Math.max(hud + 8, h * 0.5), w: sw };
    stand.h = h - stand.y - 4;
    return { s: s, x: mx + BL_K * s, y: my + BL_K * s, hud: hud, pb: pb, tb: tb, mx: mx, my: my, mw: mw, mh: mh, stand: stand };
  }
  function blEkrana(x, y) { var o = bl.d, e = blE(x, y); return { x: o.x + e.X * o.s, y: o.y + e.Y * o.s }; }
  function blFizige(px, py) { var o = bl.d; return blF((px - o.x) / o.s, (py - o.y) / o.s); }
  // ---- ses (Web Audio, kısa sentez)
  var blAc = null, blSesSon = 0;
  function blSes(tur, hz) {
    if (!bl || !bl.ses) return; var n = performance.now(); if (tur === "top" && n - blSesSon < 25) return; blSesSon = n;
    try {
      if (!blAc) { var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return; blAc = new AC(); }
      if (blAc.state === "suspended") blAc.resume();
      var t = blAc.currentTime, g = blAc.createGain(), o = blAc.createOscillator(), v = Math.min(1, (hz || 300) / 1200);
      if (tur === "top") { o.type = "triangle"; o.frequency.setValueAtTime(2300, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.04); g.gain.setValueAtTime(0.05 + v * 0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06); }
      else if (tur === "bant") { o.type = "sine"; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.08); g.gain.setValueAtTime(0.04 + v * 0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); }
      else if (tur === "cep") { o.type = "sine"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.22); g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26); }
      else { o.type = "triangle"; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(400, t + 0.05); g.gain.setValueAtTime(0.06 + v * 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); }
      o.connect(g); g.connect(blAc.destination); o.start(t); o.stop(t + 0.3);
    } catch (e) {}
  }
  // ---- 3B görünümlü top: piksel piksel gölgelenmiş küre, numara kendi dönüşüyle yuvarlanır
  var BL_NO = {};
  function blNoDoku(n) {
    if (BL_NO[n]) return BL_NO[n];
    var S = 64, c = document.createElement("canvas"); c.width = c.height = S; var x = c.getContext("2d");
    x.fillStyle = "#fbf8ef"; x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, 7); x.fill();
    x.fillStyle = "#151515"; x.font = "900 " + (n > 9 ? 34 : 42) + "px Arial, system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(n, S / 2, S / 2 + 2);
    return (BL_NO[n] = x.getImageData(0, 0, S, S).data);
  }
  function blRgb(h) { var v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
  var BL_LX = -0.42, BL_LY = -0.56, BL_LZ = 0.71, BL_HX, BL_HY, BL_HZ;
  (function () { var hx = BL_LX, hy = BL_LY, hz = BL_LZ + 1, d = Math.hypot(hx, hy, hz); BL_HX = hx / d; BL_HY = hy / d; BL_HZ = hz / d; })();
  function blTopResim(n, M, D, eski) {
    var c = eski && eski.width === D ? eski : document.createElement("canvas"); c.width = c.height = D;
    var x = c.getContext("2d"), im = x.createImageData(D, D), px = im.data, r = D / 2;
    var taban = blRgb(BL_RENK[n === 0 ? 0 : n === 8 ? 8 : n > 8 ? n - 8 : n]), cizgili = n > 8, beyaz = [251, 248, 239], doku = n ? blNoDoku(n) : null;
    for (var j = 0; j < D; j++) for (var i = 0; i < D; i++) {
      var nx = (i + 0.5 - r) / r, ny = (j + 0.5 - r) / r, r2 = nx * nx + ny * ny, a = Math.max(0, Math.min(1, (1 - Math.sqrt(r2)) * r + 0.5));
      if (a <= 0) continue;
      if (r2 > 1) { var q = 1 / Math.sqrt(r2); nx *= q; ny *= q; r2 = 1; }
      var nz = Math.sqrt(1 - r2);
      // gövde koordinatı = Mᵀ · n
      var bx = M[0] * nx + M[1] * ny + M[2] * nz, by = M[3] * nx + M[4] * ny + M[5] * nz, bz = M[6] * nx + M[7] * ny + M[8] * nz, col = taban, u = -1, v = 0;
      if (n === 0) col = taban;
      else if (cizgili) {
        col = Math.abs(bz) < 0.5 ? taban : beyaz;
        if (bx > 0.83) { u = by; v = bz; } else if (bx < -0.83) { u = -by; v = bz; }
      } else if (bz > 0.8) { u = bx; v = by; }
      var R0 = col[0], G0 = col[1], B0 = col[2];
      if (u !== -1 && doku) {
        var tu = Math.max(0, Math.min(63, Math.floor((u / 0.6 * 0.5 + 0.5) * 64))), tv = Math.max(0, Math.min(63, Math.floor((v / 0.6 * 0.5 + 0.5) * 64))), k = (tv * 64 + tu) * 4;
        if (doku[k + 3] > 128) { R0 = doku[k]; G0 = doku[k + 1]; B0 = doku[k + 2]; }
      }
      var dif = Math.max(0, nx * BL_LX + ny * BL_LY + nz * BL_LZ), sp = Math.max(0, nx * BL_HX + ny * BL_HY + nz * BL_HZ);
      sp = Math.pow(sp, 48) * 0.95 + Math.pow(sp, 8) * 0.08;
      var sh = (0.34 + 0.78 * dif) * (0.78 + 0.22 * nz), o = (j * D + i) * 4;
      px[o] = Math.min(255, R0 * sh + sp * 255); px[o + 1] = Math.min(255, G0 * sh + sp * 255); px[o + 2] = Math.min(255, B0 * sh + sp * 255); px[o + 3] = a * 255;
    }
    x.putImageData(im, 0, 0);
    return c;
  }
  function blDondur(M, ax, ay, ang) {
    // Rodrigues: dünya ekseni (ax, ay, 0) etrafında ang kadar; M sütunları gövde eksenlerinin dünya karşılığı
    var c = Math.cos(ang), s = Math.sin(ang), t = 1 - c, R = [t * ax * ax + c, t * ax * ay, s * ay, t * ax * ay, t * ay * ay + c, -s * ax, -s * ay, s * ax, c];
    var N = []; for (var col = 0; col < 3; col++) for (var row = 0; row < 3; row++) N[col * 3 + row] = R[row * 3] * M[col * 3] + R[row * 3 + 1] * M[col * 3 + 1] + R[row * 3 + 2] * M[col * 3 + 2];
    // Gram-Schmidt ile kaymayı önle
    var l = Math.hypot(N[0], N[1], N[2]); N[0] /= l; N[1] /= l; N[2] /= l;
    var d = N[0] * N[3] + N[1] * N[4] + N[2] * N[5]; N[3] -= d * N[0]; N[4] -= d * N[1]; N[5] -= d * N[2]; l = Math.hypot(N[3], N[4], N[5]); N[3] /= l; N[4] /= l; N[5] /= l;
    N[6] = N[1] * N[5] - N[2] * N[4]; N[7] = N[2] * N[3] - N[0] * N[5]; N[8] = N[0] * N[4] - N[1] * N[3];
    return N;
  }
  function blYonIlk(n) {
    var a = (Math.random() - 0.5) * 0.9, c = Math.cos(a), s = Math.sin(a);
    // düz: numara yukarı bakar; çizgili: şerit ekrana dönük, numara görünür
    return n > 8 ? [0, 0, 1, c, s, 0, -s, c, 0] : [c, s, 0, -s, c, 0, 0, 0, 1];
  }
  function blTopGorsel(b) {
    var y = bl.yon[b.n]; if (!y) y = bl.yon[b.n] = { M: blYonIlk(b.n), x: b.x, y: b.y, c: null, D: 0, kirli: true };
    var dx = b.x - y.x, dy = b.y - y.y, d = Math.hypot(dx, dy);
    if (d > 0.01) { var e = { X: -dy / d, Y: dx / d }; y.M = blDondur(y.M, -e.Y, e.X, d / BL_R); y.x = b.x; y.y = b.y; y.kirli = true; }
    var D = Math.max(8, Math.round(BL_R * 2 * bl.d.s * bl.t.dpr));
    if (y.kirli || y.D !== D || !y.c) { y.c = blTopResim(b.n, y.M, D, y.c); y.D = D; y.kirli = false; }
    return y.c;
  }
  var BL_IKON = {};
  function blIkon(n, D) { var k = n + ":" + D; if (!BL_IKON[k]) BL_IKON[k] = blTopResim(n, n > 8 ? [0, 0, 1, 1, 0, 0, 0, 1, 0] : [1, 0, 0, 0, 1, 0, 0, 0, 1], D); return BL_IKON[k]; }
  // ---- süs çizimleri (taç, defne, lamba, amblem, stand, üçgen, siluet)
  function blAltinGr(c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "#fff1b8"); g.addColorStop(0.35, "#f6c443"); g.addColorStop(0.65, "#b77a12"); g.addColorStop(1, "#ffe08a"); return g; }
  function blKromGr(c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "#ffffff"); g.addColorStop(0.3, "#9aa1aa"); g.addColorStop(0.55, "#eef1f4"); g.addColorStop(0.8, "#5d636c"); g.addColorStop(1, "#c9ced5"); return g; }
  function blTac(c, x, y, w, fill, cizgi) {
    // taç: tabanı y'de, ortası x'te, genişliği w
    var h = w * 0.62;
    c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h * 0.55); c.lineTo(x - w * 0.27, y - h * 0.3); c.lineTo(x - w * 0.14, y - h * 0.82);
    c.lineTo(x, y - h * 0.42); c.lineTo(x + w * 0.14, y - h * 0.82); c.lineTo(x + w * 0.27, y - h * 0.3); c.lineTo(x + w / 2, y - h * 0.55); c.lineTo(x + w / 2, y); c.closePath();
    c.fillStyle = fill; c.fill(); if (cizgi) { c.strokeStyle = cizgi; c.lineWidth = Math.max(0.6, w * 0.03); c.stroke(); }
    [[-0.5, 0.55], [-0.14, 0.82], [0, 1], [0.14, 0.82], [0.5, 0.55]].forEach(function (p) { c.beginPath(); c.arc(x + p[0] * w, y - p[1] * h - w * 0.02, w * 0.055, 0, 7); c.fill(); });
    c.fillRect(x - w / 2, y, w, h * 0.14);
  }
  function blDefne(c, cx, cy, r, sol, boy, renk) {
    // yarım defne dalı: alttan yukarı, sol ya da sağ tarafta
    var yon = sol ? -1 : 1; c.fillStyle = renk;
    for (var i = 0; i < 9; i++) {
      var a = Math.PI / 2 + yon * (0.35 + i * 0.27), px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      c.save(); c.translate(px, py); c.rotate(a + yon * 1.25);
      c.beginPath(); c.ellipse(0, 0, boy * (1 - i * 0.04), boy * 0.38, 0, 0, 7); c.fill(); c.restore();
    }
  }
  function blLamba(c, x, h, buyuk) {
    var y = h * 0.24, sw = buyuk, sh = buyuk * 0.55;
    c.save(); c.globalCompositeOperation = "lighter";
    var g = c.createRadialGradient(x, y + sh * 0.3, 2, x, y + sh * 0.3, h * 0.42); g.addColorStop(0, "#ffcf7a66"); g.addColorStop(0.35, "#ff9a2a22"); g.addColorStop(1, "#0000");
    c.fillStyle = g; c.beginPath(); c.moveTo(x - sw * 0.45, y); c.lineTo(x - h * 0.3, h); c.lineTo(x + h * 0.3, h); c.lineTo(x + sw * 0.45, y); c.closePath(); c.fill();
    c.beginPath(); c.arc(x, y + sh * 0.3, h * 0.2, 0, 7); c.fill(); c.restore();
    c.strokeStyle = "#1c1712"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - sh); c.stroke();
    c.fillStyle = blAltinGr(c, x - 4, 0, x + 4, 0); c.fillRect(x - 3, y - sh - 4, 6, 6);
    var sg = c.createLinearGradient(x - sw / 2, 0, x + sw / 2, 0); sg.addColorStop(0, "#0b0b0b"); sg.addColorStop(0.45, "#4a4643"); sg.addColorStop(1, "#060606");
    c.fillStyle = sg; c.beginPath(); c.moveTo(x - sw * 0.16, y - sh); c.quadraticCurveTo(x - sw * 0.5, y - sh * 0.4, x - sw * 0.5, y); c.lineTo(x + sw * 0.5, y); c.quadraticCurveTo(x + sw * 0.5, y - sh * 0.4, x + sw * 0.16, y - sh); c.closePath(); c.fill();
    c.strokeStyle = blAltinGr(c, x - sw / 2, 0, x + sw / 2, 0); c.lineWidth = 2; c.beginPath(); c.moveTo(x - sw * 0.5, y); c.lineTo(x + sw * 0.5, y); c.stroke();
    var bg = c.createRadialGradient(x, y + 1, 1, x, y + 1, sw * 0.3); bg.addColorStop(0, "#fffbe8"); bg.addColorStop(0.5, "#ffd36a"); bg.addColorStop(1, "#ff9a2a00");
    c.fillStyle = bg; c.beginPath(); c.ellipse(x, y + 1, sw * 0.3, sw * 0.12, 0, 0, 7); c.fill();
  }
  function bl8Amblem(c, x, y, r, sade) {
    // taçlı, defneli "8" madalyonu
    var al = blAltinGr(c, x - r, y - r, x + r, y + r);
    if (!sade) { c.save(); c.shadowColor = "#ffb84a"; c.shadowBlur = r * 0.5; }
    blDefne(c, x, y + r * 0.05, r * 1.12, true, r * 0.2, al); blDefne(c, x, y + r * 0.05, r * 1.12, false, r * 0.2, al);
    c.fillStyle = al; c.beginPath(); c.arc(x, y, r * 0.82, 0, 7); c.fill();
    c.fillStyle = "#1a1208"; c.beginPath(); c.arc(x, y, r * 0.68, 0, 7); c.fill();
    c.fillStyle = al; c.font = "900 " + Math.round(r * 0.95) + "px Georgia, 'Times New Roman', serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("8", x, y + r * 0.06);
    blTac(c, x, y - r * 0.86, r * 0.9, al, "#6a4108");
    if (!sade) c.restore();
  }
  function blStandCiz(c, st) {
    var bw = st.w, bh = Math.min(st.h * 0.28, bw * 0.55), bx = st.x, by = st.y + st.h - bh;
    // ıstakalar (uçları yukarı)
    var L = st.h - bh * 0.4, sira = [bl.isteka, (bl.isteka + 1) % BL_ISTEKA.length, (bl.isteka + 2) % BL_ISTEKA.length];
    sira.forEach(function (k, i) {
      var cx = bx + bw * (0.24 + i * 0.22), egim = (i - 1) * 0.045;
      c.save(); c.translate(cx + Math.sin(egim) * L, by + bh * 0.35 - L); c.rotate(Math.PI / 2 - egim);
      blIstekaSekil(c, L, Math.max(1.2, bw * 0.018), Math.max(2.4, bw * 0.045), BL_ISTEKA[k]); c.restore();
    });
    // kutu
    var wg = c.createLinearGradient(0, by, 0, by + bh); wg.addColorStop(0, "#c97a32"); wg.addColorStop(0.25, "#8a4415"); wg.addColorStop(1, "#3e1806");
    c.fillStyle = wg; blYuvarlak(c, bx, by, bw, bh, bh * 0.12); c.fill();
    c.strokeStyle = blAltinGr(c, bx, by, bx + bw, by + bh); c.lineWidth = 1.5; c.stroke();
    c.fillStyle = "#ffffff22"; c.fillRect(bx + 3, by + 2, bw - 6, 2);
    bl8Amblem(c, bx + bw / 2, by + bh * 0.58, bh * 0.3, true);
    // tebeşir
    var tx = bx + bw * 0.82, ty = by - bw * 0.1, ts = bw * 0.1;
    c.fillStyle = "#2f7de0"; c.fillRect(tx - ts / 2, ty, ts, ts); c.fillStyle = "#7fb6ff"; c.fillRect(tx - ts / 2, ty, ts, ts * 0.25); c.fillStyle = "#e9e4d6"; c.fillRect(tx - ts / 2 - 2, ty + ts * 0.9, ts + 4, 2);
  }
  function blUcgenCiz(c, x, y, gen) {
    // y taban çizgisi; tahta üçgen içinde 15 top
    var h = gen * 0.86, D = gen / 6.2, dpr = bl.t.dpr;
    c.fillStyle = "#1a0d05"; c.fillRect(x - gen * 0.62, y, gen * 1.24, Math.max(4, gen * 0.08));
    c.fillStyle = blAltinGr(c, x - gen, y, x + gen, y); c.fillRect(x - gen * 0.62, y, gen * 1.24, 1.5);
    var sira = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15], k = 0;
    for (var r = 0; r < 5; r++) for (var i = 0; i <= r; i++) {
      var bx = x + (i - r / 2) * D * 1.02, by = y - h + D * 0.95 + r * D * 0.9;
      c.drawImage(blIkon(sira[k++], Math.max(6, Math.round(D * dpr))), bx - D / 2, by - D / 2, D, D);
    }
    c.lineJoin = "round"; c.strokeStyle = "#3a1a06"; c.lineWidth = Math.max(3, gen * 0.07); c.beginPath(); c.moveTo(x, y - h - 2); c.lineTo(x + gen / 2 + 2, y - 1); c.lineTo(x - gen / 2 - 2, y - 1); c.closePath(); c.stroke();
    c.strokeStyle = "#b8682a"; c.lineWidth = Math.max(1.5, gen * 0.035); c.stroke();
  }
  function blArkaCiz(c, w, h, o) {
    var g = c.createRadialGradient(w / 2, h * 0.55, 10, w / 2, h * 0.55, Math.max(w, h) * 0.75); g.addColorStop(0, "#3a2310"); g.addColorStop(0.45, "#140b05"); g.addColorStop(1, "#030201");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // kemerler (altın ışık çizgileri)
    c.save(); c.shadowColor = "#ffa53a"; c.lineCap = "round";
    [[0.47, 1.0, 2.4, 0.85], [0.5, 1.06, 1.2, 0.5], [0.555, 1.14, 3, 0.7], [0.59, 1.2, 1, 0.35]].forEach(function (k) {
      c.shadowBlur = 10 * k[3]; c.globalAlpha = k[3]; c.strokeStyle = blAltinGr(c, 0, 0, w, h); c.lineWidth = k[2];
      c.beginPath(); c.ellipse(w / 2, h * 1.08, w * k[0], h * k[1], 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
    });
    c.restore();
    // pırıltılar
    c.save(); c.globalCompositeOperation = "lighter";
    for (var i = 0; i < 70; i++) {
      var a = Math.PI * (1.04 + Math.random() * 0.92), rx = w * (0.46 + Math.random() * 0.14), ry = h * (1 + Math.random() * 0.2);
      var px = w / 2 + Math.cos(a) * rx, py = h * 1.08 + Math.sin(a) * ry, r = 0.6 + Math.random() * 1.6;
      var sg = c.createRadialGradient(px, py, 0, px, py, r * 3); sg.addColorStop(0, "#ffe3a0cc"); sg.addColorStop(1, "#ffb84a00"); c.fillStyle = sg; c.beginPath(); c.arc(px, py, r * 3, 0, 7); c.fill();
    }
    c.restore();
    // zemin (koyu mermer, altın yansıma)
    var zy = h * 0.9, zg = c.createLinearGradient(0, zy, 0, h); zg.addColorStop(0, "#0000"); zg.addColorStop(0.4, "#0a0705"); zg.addColorStop(1, "#151008");
    c.fillStyle = zg; c.fillRect(0, zy, w, h - zy);
    c.save(); c.globalAlpha = 0.18; c.strokeStyle = "#c99a4a"; c.lineWidth = 0.6;
    for (i = 0; i < 14; i++) { var x0 = Math.random() * w, y0 = zy + Math.random() * (h - zy); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + 30, y0 - 6, x0 + 60 + Math.random() * 60, y0 + Math.random() * 8); c.stroke(); }
    c.restore();
    // kenar kararması
    var vg = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.max(w, h) * 0.72); vg.addColorStop(0, "#0000"); vg.addColorStop(1, "#000a"); c.fillStyle = vg; c.fillRect(0, 0, w, h);
    // sol sütun: lamba, amblem, ıstaka standı; sağ sütun: lamba, oyuncu silueti, üçgen
    var sol = o.mx, sag = w - (o.mx + o.mw), lb = Math.max(26, Math.min(56, Math.min(sol, sag) * 0.42));
    blLamba(c, Math.max(lb * 0.6, Math.min(sol * 0.42, o.pb.x - lb * 0.55)), h, lb);
    blLamba(c, w - Math.max(lb * 0.6, sag * 0.36), h, lb);
    var ar = Math.max(12, Math.min((o.pb.x - 8) * 0.3, h * 0.07)), ay = Math.min(h * 0.41, o.stand.y - ar * 1.4);
    bl8Amblem(c, Math.max(ar * 1.3, Math.min(o.pb.x * 0.45, o.pb.x - ar * 1.4)), ay, ar);
    blStandCiz(c, o.stand);
    var sx0 = o.tb.x + o.tb.w + 6, rw = Math.max(30, Math.min(w - sx0 - 8, h * 0.3));
    blUcgenCiz(c, sx0 + (w - sx0) / 2, h * 0.9, rw);
  }
  // ---- masa (yalnız boyut / çuha / ıstaka değişince yeniden çizilir)
  function blMasaAnahtar() { var t = bl.t; return t.w + "x" + t.h + ":" + bl.cuha + ":" + t.dpr + ":" + bl.isteka; }
  function blMasaCiz() {
    var t = bl.t, o = bl.d, s = o.s, dpr = t.dpr, cv = bl.masaCv || (bl.masaCv = document.createElement("canvas"));
    cv.width = Math.round(t.w * dpr); cv.height = Math.round(t.h * dpr);
    var c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var w = t.w, h = t.h, cu = BL_CUHA[bl.cuha] || BL_CUHA[0], k;
    blArkaCiz(c, w, h, o);
    c.save(); c.translate(o.x, o.y); c.scale(s, s);
    var TW = BL_H, TH = BL_W, K = BL_K, R0 = 34;
    // gölge ve altın ışıma
    c.save(); c.shadowColor = "#000"; c.shadowBlur = 40 * s; c.shadowOffsetY = 14 * s; c.fillStyle = "#000"; blYuvarlak(c, -K, -K, TW + K * 2, TH + K * 2, R0); c.fill(); c.restore();
    c.save(); c.shadowColor = "#ffb84a"; c.shadowBlur = 18 * s; c.strokeStyle = "#ffcf7a"; c.lineWidth = 2; blYuvarlak(c, -K, -K, TW + K * 2, TH + K * 2, R0); c.stroke(); c.restore();
    // krom dış kenar, içinde ahşap ray
    c.fillStyle = blKromGr(c, 0, -K, 0, TH + K); blYuvarlak(c, -K, -K, TW + K * 2, TH + K * 2, R0); c.fill();
    var ah = c.createLinearGradient(0, -K, 0, TH + K); ah.addColorStop(0, "#d58a3c"); ah.addColorStop(0.05, "#9a4f17"); ah.addColorStop(0.5, "#7a3a10"); ah.addColorStop(0.95, "#9a4f17"); ah.addColorStop(1, "#5a2808");
    c.fillStyle = ah; blYuvarlak(c, -K + 4, -K + 4, TW + K * 2 - 8, TH + K * 2 - 8, R0 - 4); c.fill();
    c.save(); blYuvarlak(c, -K + 4, -K + 4, TW + K * 2 - 8, TH + K * 2 - 8, R0 - 4); c.clip();
    c.globalAlpha = 0.16; c.strokeStyle = "#ffd9a0"; c.lineWidth = 1.1;
    for (var d = 0; d < 34; d++) { var yy = -K + (d / 34) * (TH + K * 2); c.beginPath(); c.moveTo(-K, yy); for (var xx = -K; xx <= TW + K; xx += 30) c.lineTo(xx, yy + Math.sin(xx * 0.011 + d * 1.9) * 3.5); c.stroke(); }
    c.globalAlpha = 1; var ip = c.createLinearGradient(0, -K, 0, 0); ip.addColorStop(0, "#ffffff30"); ip.addColorStop(0.3, "#0000"); c.fillStyle = ip; c.fillRect(-K, -K, TW + K * 2, K * 0.5);
    c.restore();
    // nişan işaretleri: beyaz yıldız / altın elmas sırayla
    function yildiz(x, y, r) {
      c.save(); c.translate(x, y); c.shadowColor = "#fff"; c.shadowBlur = 6; c.fillStyle = "#fffdf4";
      c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, q = i % 2 ? r * 0.32 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.restore();
    }
    function elmas(x, y, r) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.shadowColor = "#ffb84a"; c.shadowBlur = 5; c.fillStyle = blAltinGr(c, -r, -r, r, r); c.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); c.restore(); }
    var my = -(K + 16) / 2 - 1;
    for (k = 0; k < 2; k++) for (var j = 1; j <= 5; j++) {
      var px = k * TW / 2 + (TW / 2) * j / 6, f = j % 2 ? yildiz : elmas;
      f(px, my, 7); f(px, TH - my, 7);
    }
    for (j = 1; j <= 5; j++) { var py = TH * j / 6, f2 = j % 2 ? yildiz : elmas; f2(my, py, 7); f2(TW - my, py, 7); }
    // çuha
    var cg = c.createRadialGradient(TW / 2, TH / 2, 20, TW / 2, TH / 2, TW * 0.6); cg.addColorStop(0, cu[1]); cg.addColorStop(0.7, cu[2]); cg.addColorStop(1, cu[2]);
    c.fillStyle = cu[2]; c.fillRect(-16, -16, TW + 32, TH + 32); c.fillStyle = cg; c.fillRect(0, 0, TW, TH);
    c.save(); c.beginPath(); c.rect(0, 0, TW, TH); c.clip(); c.globalAlpha = 0.05;
    for (k = 0; k < 2600; k++) { c.fillStyle = k % 2 ? "#fff" : "#000"; c.fillRect(Math.random() * TW, Math.random() * TH, 1.4, 1.4); }
    // çuha amblemi: çapraz ıstakalar, taç, halka içinde 8, defne
    c.globalAlpha = 1; c.translate(TW / 2, TH / 2 + 8);
    var gl = "rgba(0,0,0,0.17)", ac = "rgba(255,140,120,0.10)";
    [-0.72, 0.72].forEach(function (a) { c.save(); c.rotate(a); c.fillStyle = gl; c.fillRect(-4, -150, 8, 270); c.fillRect(-6, 95, 12, 50); c.restore(); });
    blDefne(c, 0, 4, 98, true, 17, gl); blDefne(c, 0, 4, 98, false, 17, gl);
    c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 74, 0, 7); c.fill();
    c.strokeStyle = ac; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 74, 0, 7); c.stroke();
    c.fillStyle = "rgba(0,0,0,0.12)"; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.fill(); c.strokeStyle = ac; c.lineWidth = 2; c.stroke();
    c.fillStyle = "rgba(0,0,0,0.2)"; c.font = "900 66px Georgia, 'Times New Roman', serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("8", 0, 4);
    c.strokeStyle = ac; c.lineWidth = 1.5; c.strokeText("8", 0, 4);
    blTac(c, 0, -80, 92, gl, ac);
    c.restore();
    // bantlar: burnu oyun alanının kenarında (0), arkası 16 birim dışarıda; cep ağızlarına doğru eğik
    function bantCiz(x0, y0, x1, y1, nx, ny) {
      var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, kal = 16, egim = 12;
      c.beginPath(); c.moveTo(x0 + ux * egim, y0 + uy * egim); c.lineTo(x1 - ux * egim, y1 - uy * egim); c.lineTo(x1 + nx * kal, y1 + ny * kal); c.lineTo(x0 + nx * kal, y0 + ny * kal); c.closePath();
      var bg = c.createLinearGradient(x0, y0, x0 + nx * kal, y0 + ny * kal); bg.addColorStop(0, cu[1]); bg.addColorStop(0.5, cu[2]); bg.addColorStop(0.85, "#2a0000"); bg.addColorStop(1, "#000"); c.fillStyle = bg; c.fill();
      c.strokeStyle = "#ffffff4a"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x0 + ux * egim, y0 + uy * egim); c.lineTo(x1 - ux * egim, y1 - uy * egim); c.stroke();
    }
    var ag = 22, og = 20;
    bantCiz(ag, 0, TW / 2 - og, 0, 0, -1); bantCiz(TW / 2 + og, 0, TW - ag, 0, 0, -1);
    bantCiz(TW - ag, TH, TW / 2 + og, TH, 0, 1); bantCiz(TW / 2 - og, TH, ag, TH, 0, 1);
    bantCiz(0, TH - ag, 0, ag, -1, 0); bantCiz(TW, ag, TW, TH - ag, 1, 0);
    // başlama çizgisi ve dizilim noktası
    var bx = BL_H - BL_H * 0.76; c.strokeStyle = "#ffd36a59"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx, TH); c.stroke();
    c.fillStyle = "#ffffff40"; c.beginPath(); c.arc(BL_H - BL_H * 0.25, TH / 2, 2.6, 0, 7); c.fill();
    // krom köşe ve orta cep başlıkları, perçinler
    function percin(x, y) { c.fillStyle = "#2b2f35"; c.beginPath(); c.arc(x, y, 4.2, 0, 7); c.fill(); c.fillStyle = blKromGr(c, x - 4, y - 4, x + 4, y + 4); c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); }
    function kose(cx, cy, sx, sy) {
      c.save(); c.translate(cx, cy); c.scale(sx, sy);
      c.beginPath(); c.moveTo(-K, -K + 14); c.quadraticCurveTo(-K, -K, -K + 14, -K); c.lineTo(K * 1.25, -K); c.lineTo(K * 0.45, -4); c.lineTo(10, -4); c.lineTo(-4, 10); c.lineTo(-4, K * 0.45); c.lineTo(-K, K * 1.25); c.closePath();
      c.fillStyle = blKromGr(c, -K, -K, K, K); c.fill(); c.strokeStyle = "#ffffffaa"; c.lineWidth = 1; c.stroke();
      c.restore();
      percin(cx + sx * K * 0.78, cy - sy * K * 0.62); percin(cx - sx * K * 0.62, cy + sy * K * 0.78);
    }
    kose(0, 0, 1, 1); kose(TW, 0, -1, 1); kose(0, TH, 1, -1); kose(TW, TH, -1, -1);
    [[TW / 2, 0, 1], [TW / 2, TH, -1]].forEach(function (p) {
      c.save(); c.translate(p[0], p[1]); c.scale(1, p[2]);
      c.beginPath(); c.moveTo(-K * 1.15, -K); c.lineTo(K * 1.15, -K); c.lineTo(K * 0.6, -2); c.lineTo(-K * 0.6, -2); c.closePath();
      c.fillStyle = blKromGr(c, -K, -K, K, 0); c.fill(); c.strokeStyle = "#ffffffaa"; c.lineWidth = 1; c.stroke(); c.restore();
      percin(p[0] - K * 0.8, p[1] - p[2] * K * 0.62); percin(p[0] + K * 0.8, p[1] - p[2] * K * 0.62);
    });
    // cepler
    var cepler = [[-7, -7, 23], [TW / 2, -17, 20], [TW + 7, -7, 23], [-7, TH + 7, 23], [TW / 2, TH + 17, 20], [TW + 7, TH + 7, 23]];
    cepler.forEach(function (p) {
      c.fillStyle = "#3a3f46"; c.beginPath(); c.arc(p[0], p[1], p[2] + 4, 0, 7); c.fill();
      c.fillStyle = blKromGr(c, p[0] - p[2], p[1] - p[2], p[0] + p[2], p[1] + p[2]); c.beginPath(); c.arc(p[0], p[1], p[2] + 2.4, 0, 7); c.fill();
      var pg = c.createRadialGradient(p[0], p[1] - 3, 2, p[0], p[1], p[2]); pg.addColorStop(0, "#000"); pg.addColorStop(0.8, "#050505"); pg.addColorStop(1, "#1e1e1e");
      c.fillStyle = pg; c.beginPath(); c.arc(p[0], p[1], p[2], 0, 7); c.fill();
    });
    c.restore();
    bl.cepE = cepler.map(function (p) { return { x: o.x + p[0] * s, y: o.y + p[1] * s }; });
    bl.masaKey = blMasaAnahtar();
  }
  // ---- kurulum ve dokunma
  function blBasla() {
    var t = tuvalKur("bilardo", '<button class="blx-b blx-menu" data-a="blAyar" aria-label="Menü"><i></i><i></i><i></i></button>' +
      '<button class="blx-b blx-falso" data-a="blFalso" aria-label="Vuruş noktası"><i></i></button>');
    var rk = kok(); if (rk) rk.classList.add("blx");
    bl.t = t; t.dpr = Math.min(2, W.devicePixelRatio || 1);
    var mod = null, bas = null;
    function nokta(e) { var r = t.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function sirada() { return bl.durum === "nisan" && bl.sira === 0 && !bl.bitti && !bl.izle && !bl.top[0].cep; }
    function yakala(e) { try { t.cv.setPointerCapture(e.pointerId); } catch (x) {} }
    t.cv.addEventListener("pointerdown", function (e) {
      if (!bl.d) return; var p = nokta(e), d = bl.d, st = d.stand; bas = p;
      if (p.x >= st.x - 6 && p.x <= st.x + st.w + 6 && p.y >= st.y && p.y <= st.y + st.h) { mod = "stand"; yakala(e); return; }
      if (!sirada()) return;
      if (p.x < d.mx - 2 && p.y > d.hud) { mod = "guc"; bl.guc = 0; }
      else if (p.y > d.hud * 0.85) { mod = "nisan"; blNisan(p, true); }
      else return;
      yakala(e);
    });
    t.cv.addEventListener("pointermove", function (e) {
      if (!mod) return; var p = nokta(e);
      if (mod === "stand") { if (sirada() && p.y - bas.y > 14) { mod = "guc"; bl.guc = 0; bas = { x: p.x, y: p.y - 14 }; } return; }
      if (!sirada()) return;
      if (mod === "guc") bl.guc = Math.max(0, Math.min(1, (p.y - bas.y) / (bl.d.pb.h * 0.72)));
      else blNisan(p, false);
    });
    function birak(e) {
      if (mod === "stand") { var p = nokta(e); mod = null; if (Math.hypot(p.x - bas.x, p.y - bas.y) < 14) blIstekaPanel(); return; }
      if (mod === "guc" && sirada() && bl.guc > 0.03) blAt(bl.aim.dx, bl.aim.dy, bl.guc, bl.falso[0], bl.falso[1], bl.on ? blOnVur : null);
      else if (mod === "guc") bl.guc = 0;
      mod = null;
    }
    t.cv.addEventListener("pointerup", birak);
    t.cv.addEventListener("pointercancel", function () { mod = null; bl.guc = 0; });
    bl.son = 0; blFalsoGoster(); requestAnimationFrame(blDongu);
  }
  // Nişan: dokunulan topa (yakınsa) tam ortasından, sürüklerken parmağın gösterdiği noktaya
  function blNisan(p, ilk) {
    var f = blFizige(p.x, p.y), b = bl.top[0];
    if (ilk) {
      var en = null;
      bl.top.forEach(function (x) { if (x.cep || !x.n) return; var d = Math.hypot(x.x - f.x, x.y - f.y); if (d < BL_R * 2.6 && (!en || d < en.d)) en = { d: d, x: x }; });
      if (en) f = { x: en.x.x, y: en.x.y };
    }
    var dx = f.x - b.x, dy = f.y - b.y, d = Math.hypot(dx, dy);
    if (d > BL_R * 0.8) bl.aim = { dx: dx / d, dy: dy / d };
  }
  function blNisanBaslat() {
    // ilk nişan: en yakın kendi topuna (yoksa herhangi bir topa)
    var b = bl.top[0]; if (b.cep) return; var en = null, g = bl.grup[0];
    bl.top.forEach(function (x) { if (x.cep || !x.n) return; if (g && blRenk(x.n) !== g && x.n !== 8) return; var d = Math.hypot(x.x - b.x, x.y - b.y); if (!en || d < en.d) en = { d: d, x: x }; });
    if (!en) bl.top.forEach(function (x) { if (x.cep || !x.n) return; var d = Math.hypot(x.x - b.x, x.y - b.y); if (!en || d < en.d) en = { d: d, x: x }; });
    if (en) bl.aim = { dx: (en.x.x - b.x) / en.d, dy: (en.x.y - b.y) / en.d }; else bl.aim = { dx: 0, dy: -1 };
  }
  // isteka vuruş canlandırması (geri çekilmiş isteka hızla öne gelir), sonra vuruş başlar
  function blAt(dx, dy, p, sx, sy, gonder) {
    bl.durum = "vurus"; bl.vurAnim = { t0: performance.now(), dx: dx, dy: dy, p: p, sx: sx, sy: sy };
    setTimeout(function () {
      if (!bl || bl.durum !== "vurus") return; bl.vurAnim = null; bl.guc = 0; blSes("vur", 200 + p * 900);
      if (gonder) { gonder({ dx: dx, dy: dy, p: p, sx: sx, sy: sy }); return; }
      blVur(dx, dy, p, sx, sy);
    }, 85);
  }
  function blVur(dx, dy, p, sx, sy) {
    var b = bl.top[0], v = BLF.hiz(p); b.vx = dx * v; b.vy = dy * v; BLF.falso(b, dx, dy, sx || 0, sy || 0);
    bl.durum = "hareket"; bl.vurus = { ilk: null, cep: [], beyaz: false, oyuncu: bl.sira };
  }
  function blSerit(txt) { bl.serit = { txt: txt, t0: performance.now() }; }
  // Sabit 1/600 sn fizik adımı (çevrimiçi hesapla aynı); düşük kare hızında ağır çekime düşmez
  var BL_ADIM = 1 / 600;
  function blDongu(z) {
    if (!aktif("bilardo") || !bl || !bl.t || !document.contains(bl.t.cv)) return;
    var dt = bl.son ? Math.min(0.1, (z - bl.son) / 1000) : 0.016; bl.son = z;
    if (bl.t.w !== bl.t.kap.clientWidth || bl.t.h !== bl.t.kap.clientHeight) { bl.t.boyut(); bl.t.dpr = Math.min(2, W.devicePixelRatio || 1); }
    if (bl.durum === "hareket") {
      bl.acc = (bl.acc || 0) + dt; var n = 0;
      while (bl.acc >= BL_ADIM && n < 90) { BLF.adim(bl.top, BL_ADIM, bl.vurus, blSes); bl.acc -= BL_ADIM; n++; if (BLF.durdu(bl.top)) break; }
      if (n >= 90) bl.acc = 0;
      if (BLF.durdu(bl.top)) { bl.acc = 0; blVurusBitti(); }
    }
    blCiz(); requestAnimationFrame(blDongu);
  }
  function blVurusBitti() {
    var cue = bl.top[0]; cue.sx = cue.sy = 0; cue.sd = null;
    if (bl.on) { blOnSon(); return; }
    var v = bl.vurus, o = v.oyuncu, r = BLF.sonuc(bl.top, v, bl.grup, o);
    if (r.kazanan >= 0) { blBitir(r.kazanan, r.neden); return; }
    bl.grup = r.g; bl.sira = r.sira; bl.durum = "nisan"; bl.vurus = null; bl.falso = [0, 0]; blFalsoGoster();
    if (r.faul) blSerit(r.msg.replace(/^Faul: /, "Faul! "));
    else if (r.grupYeni) blSerit(o === 0 ? blGrupAd(r.g[0]) + " senin!" : "Bot: " + blGrupAd(r.g[1]).toLowerCase());
    bl.msg = bl.sira === 0 ? "Sıra sende" : "Bot düşünüyor…";
    if (bl.sira === 0) blNisanBaslat();
    if (bl.sira === 1) setTimeout(blBot, 800);
  }
  function blBitir(kazanan, neden) {
    bl.bitti = true; bl.durum = "bitti"; bl.skor[kazanan]++; yaz("arena_bl_skor", bl.skor);
    bl.msg = kazanan === 0 ? "Kazandın!" : "Bot kazandı";
    katman(bl.t.kap, "<b>" + (kazanan === 0 ? "🏆 Kazandın!" : "Bot kazandı") + "</b><p>" + neden + "<br>Skor: Sen " + bl.skor[0] + " – " + bl.skor[1] + ' Bot</p><button class="o4-btn" data-a="blYeni">Yeni oyun</button>');
  }
  function blYolBos(x0, y0, x1, y1, haric) {
    return !bl.top.some(function (b) {
      if (b.cep || haric.indexOf(b) >= 0) return false;
      var dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((b.x - x0) * dx + (b.y - y0) * dy) / L)) : 0;
      return Math.hypot(x0 + dx * t - b.x, y0 + dy * t - b.y) < BL_R * 2;
    });
  }
  function blBot() {
    if (!aktif("bilardo") || bl.bitti || bl.sira !== 1 || bl.durum !== "nisan") return;
    var cue = bl.top[0], g = bl.grup[1], temiz = g && !bl.top.some(function (x) { return !x.cep && blRenk(x.n) === g; });
    var hedefler = bl.top.filter(function (x) { return !x.cep && x.n && (temiz ? x.n === 8 : g ? blRenk(x.n) === g : x.n !== 8); });
    var en = null;
    hedefler.forEach(function (b) {
      BL_CEPLER.forEach(function (p) {
        var px = p[0] - b.x, py = p[1] - b.y, pd = Math.hypot(px, py); px /= pd; py /= pd;
        var gx = b.x - px * BL_R * 2, gy = b.y - py * BL_R * 2, ax = gx - cue.x, ay = gy - cue.y, ad = Math.hypot(ax, ay); if (ad < 1) return;
        var cos = (ax * px + ay * py) / ad; if (cos < 0.25) return;
        if (!blYolBos(cue.x, cue.y, gx, gy, [cue, b]) || !blYolBos(b.x, b.y, p[0], p[1], [cue, b])) return;
        var puan = cos * 2 - (ad + pd) / 1400;
        if (!en || puan > en.puan) en = { puan: puan, dx: ax / ad, dy: ay / ad, mes: ad + pd };
      });
    });
    if (!en) { var hd = hedefler[0] || bl.top.filter(function (x) { return !x.cep && x.n; })[0]; if (!hd) return; var ax = hd.x - cue.x, ay = hd.y - cue.y, d = Math.hypot(ax, ay); en = { dx: ax / d, dy: ay / d, mes: 700 }; }
    var sap = (Math.random() - .5) * 0.035, c = Math.cos(sap), s = Math.sin(sap);
    var dx = en.dx * c - en.dy * s, dy = en.dx * s + en.dy * c, p = Math.max(0.14, Math.min(0.78, en.mes / 2000 + 0.1));
    // nişan yavaşça hedefe döner, isteka geri çekilir, vurur
    var bas = bl.aim || { dx: dx, dy: dy }, a0 = Math.atan2(bas.dy, bas.dx), a1 = Math.atan2(dy, dx), fark = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), t0 = performance.now();
    bl.botAnim = function (n) {
      var k = Math.min(1, (n - t0) / 700), e = k * k * (3 - 2 * k), a = a0 + fark * e; bl.aim = { dx: Math.cos(a), dy: Math.sin(a) };
      var k2 = Math.max(0, Math.min(1, (n - t0 - 800) / 450)); bl.guc = p * k2;
      if (n - t0 > 1350) { bl.botAnim = null; if (!aktif("bilardo") || bl.bitti || bl.sira !== 1) { bl.guc = 0; return; } bl.aim = { dx: dx, dy: dy }; blAt(dx, dy, p, 0, 0, null); }
    };
  }
  // ---- çizim
  function blIlkTemas(x, y, dx, dy) {
    var en = null;
    bl.top.forEach(function (b) {
      if (b.cep || b.n === 0) return;
      var fx = x - b.x, fy = y - b.y, bb = fx * dx + fy * dy, cc = fx * fx + fy * fy - 4 * BL_R * BL_R, d = bb * bb - cc; if (d < 0) return;
      var t = -bb - Math.sqrt(d); if (t > 0 && (!en || t < en.t)) en = { t: t, b: b };
    });
    return en;
  }
  function blBantTemas(x, y, dx, dy) {
    var t = 1e9, nx = 0, ny = 0, q;
    if (dx > 0) { q = (BL_W - BL_R - x) / dx; if (q < t) { t = q; nx = -1; ny = 0; } } if (dx < 0) { q = (BL_R - x) / dx; if (q < t) { t = q; nx = 1; ny = 0; } }
    if (dy > 0) { q = (BL_H - BL_R - y) / dy; if (q < t) { t = q; nx = 0; ny = -1; } } if (dy < 0) { q = (BL_R - y) / dy; if (q < t) { t = q; nx = 0; ny = 1; } }
    return { t: Math.max(0, t), nx: nx, ny: ny };
  }
  function blCizgi(c, a, b, w, renk) { var A_ = blEkrana(a.x, a.y), B_ = blEkrana(b.x, b.y); c.strokeStyle = renk; c.lineWidth = w; c.beginPath(); c.moveTo(A_.x, A_.y); c.lineTo(B_.x, B_.y); c.stroke(); }
  // Istaka şekli: +x yönünde, 0 uç, L dip; w0 uç yarı kalınlığı, w1 dip yarı kalınlığı
  function blIstekaSekil(c, L, w0, w1, df) {
    function k(a) { return w0 + (w1 - w0) * a; }
    function yol(a, b) { var wa = k(a), wb = k(b); c.beginPath(); c.moveTo(L * a, -wa); c.lineTo(L * b, -wb); c.lineTo(L * b, wb); c.lineTo(L * a, wa); c.closePath(); }
    function parca(a, b, r) { var wb = k(b), g = c.createLinearGradient(0, -wb, 0, wb); g.addColorStop(0, r[1]); g.addColorStop(0.3, r[0]); g.addColorStop(0.7, r[0]); g.addColorStop(1, r[1]); yol(a, b); c.fillStyle = g; c.fill(); }
    function halka(a, b) { parca(a, b, [df.h, "#5a3a08"]); }
    parca(0, 0.008, ["#3d7fd8", "#163a78"]);
    parca(0.008, 0.03, ["#fbf8ee", "#b9b29e"]);
    parca(0.03, 0.56, df.s);
    halka(0.56, 0.574);
    parca(0.574, 0.78, df.g);
    // ön gövde deseni
    var a = 0.574, b = 0.78, x0 = L * a, x1 = L * b, ww = k(0.68);
    c.save(); yol(a, b); c.clip(); c.fillStyle = df.dr; c.strokeStyle = df.dr;
    if (df.d === "ok") {
      c.beginPath(); c.moveTo(x1, -ww * 1.2); c.lineTo(x0 + (x1 - x0) * 0.22, 0); c.lineTo(x1, ww * 1.2); c.closePath(); c.globalAlpha = 0.9; c.fill();
      c.fillStyle = df.g[0]; c.beginPath(); c.moveTo(x1, -ww * 0.7); c.lineTo(x0 + (x1 - x0) * 0.42, 0); c.lineTo(x1, ww * 0.7); c.closePath(); c.fill();
    } else if (df.d === "elmas") {
      for (var i = 0; i < 5; i++) { var cx = x0 + (x1 - x0) * (0.12 + i * 0.19), r = ww * 0.75; c.beginPath(); c.moveTo(cx - r * 1.6, 0); c.lineTo(cx, -r); c.lineTo(cx + r * 1.6, 0); c.lineTo(cx, r); c.closePath(); c.fill(); }
    } else if (df.d === "nokta") {
      for (i = 0; i < 9; i++) { c.beginPath(); c.arc(x0 + (x1 - x0) * (0.06 + i * 0.11), (i % 2 ? 0.45 : -0.45) * ww, ww * 0.28, 0, 7); c.fill(); }
    } else if (df.d === "zikzak") {
      c.lineWidth = Math.max(0.8, ww * 0.35); c.beginPath(); for (i = 0; i <= 12; i++) c.lineTo(x0 + (x1 - x0) * i / 12, (i % 2 ? 1 : -1) * ww * 0.7); c.stroke();
    } else if (df.d === "dalga") {
      c.lineWidth = Math.max(0.7, ww * 0.28); for (var s = -1; s <= 1; s += 2) { c.beginPath(); for (i = 0; i <= 24; i++) { var t = i / 24; c.lineTo(x0 + (x1 - x0) * t, s * ww * (0.35 + 0.4 * Math.sin(t * 18))); } c.stroke(); }
    }
    c.restore();
    halka(0.78, 0.79);
    parca(0.79, 0.92, df.sa);
    c.save(); yol(0.79, 0.92); c.clip(); c.strokeStyle = "#ffffff1c"; c.lineWidth = 0.6;
    for (i = 0; i < 26; i++) { var xx = L * (0.79 + 0.13 * i / 26); c.beginPath(); c.moveTo(xx, -w1); c.lineTo(xx + w1, w1); c.stroke(); }
    c.restore();
    halka(0.92, 0.93);
    parca(0.93, 0.992, df.dip);
    parca(0.992, 1, ["#1a1a1a", "#000"]);
    // parlaklık şeridi
    c.strokeStyle = "#ffffff55"; c.lineWidth = Math.max(0.5, w0 * 0.35); c.beginPath(); c.moveTo(L * 0.03, -w0 * 0.45); c.lineTo(L, -w1 * 0.45); c.stroke();
  }
  function blIsteka(c, b, dx, dy, geri) {
    // istekanın ucu topun geri-yönünde; ekran yönüne çevir
    var s = bl.d.s, P = blEkrana(b.x, b.y), ux = -dy, uy = dx;   // fizik yönü → ekran yönü
    var L = 600 * s, bas = (BL_R + 4 + geri) * s, w0 = 2.6 * s, w1 = 7 * s;
    c.save(); c.translate(P.x, P.y); c.rotate(Math.atan2(uy, ux) + Math.PI);
    c.fillStyle = "#0007"; c.beginPath(); c.moveTo(bas + 4, w0 + 5); c.lineTo(bas + L + 4, w1 + 5); c.lineTo(bas + L + 4, -w1 + 5); c.lineTo(bas + 4, -w0 + 5); c.closePath(); c.fill();
    c.translate(bas, 0); blIstekaSekil(c, L, w0, w1, BL_ISTEKA[bl.isteka] || BL_ISTEKA[0]);
    c.restore();
  }
  function blCiz() {
    var t = bl.t, c = t.ctx, w = t.w, h = t.h;
    bl.d = blDuzen();
    if (bl.masaKey !== blMasaAnahtar() || !bl.masaCv) blMasaCiz();
    c.drawImage(bl.masaCv, 0, 0, w, h);
    var o = bl.d, s = o.s, n = performance.now();
    if (bl.botAnim) bl.botAnim(n);
    // cebe düşen toplar: kısa düşme canlandırması + boruya ekleme
    bl.top.forEach(function (b) {
      var y = bl.yon[b.n];
      if (b.cep && y && !y.dustu) {
        y.dustu = true; var P = blEkrana(b.x, b.y), en = null;
        bl.cepE.forEach(function (q) { var d = Math.hypot(q.x - P.x, q.y - P.y); if (!en || d < en.d) en = { d: d, q: q }; });
        bl.anim.push({ n: b.n, x: P.x, y: P.y, q: en ? en.q : P, t0: n });
        if (b.n && bl.dusen.indexOf(b.n) < 0) bl.dusen.push(b.n);
      }
      if (!b.cep && y && y.dustu) { y.dustu = false; y.x = b.x; y.y = b.y; }
    });
    // top gölgeleri
    bl.top.forEach(function (b) {
      if (b.cep) return; var P = blEkrana(b.x, b.y), r = BL_R * s;
      var g = c.createRadialGradient(P.x + r * 0.35, P.y + r * 0.45, r * 0.2, P.x + r * 0.35, P.y + r * 0.45, r * 1.25);
      g.addColorStop(0, "#000a"); g.addColorStop(1, "#0000"); c.fillStyle = g; c.beginPath(); c.arc(P.x + r * 0.35, P.y + r * 0.45, r * 1.25, 0, 7); c.fill();
    });
    // nişan yardımcı çizgileri
    var b0 = bl.top[0], aimVar = bl.aim && !b0.cep && !bl.bitti && (bl.durum === "nisan" || bl.durum === "vurus") && (bl.sira === 0 ? !bl.izle : !bl.on);
    if (aimVar) {
      var A_ = bl.aim, vur = blIlkTemas(b0.x, b0.y, A_.dx, A_.dy), bt = blBantTemas(b0.x, b0.y, A_.dx, A_.dy);
      c.lineCap = "round";
      if (vur && vur.t < bt.t) {
        var gx = b0.x + A_.dx * vur.t, gy = b0.y + A_.dy * vur.t, G = blEkrana(gx, gy);
        blCizgi(c, b0, { x: gx, y: gy }, 1.8, "#ffffffe6");
        c.strokeStyle = "#ffffffe6"; c.lineWidth = 1.6; c.beginPath(); c.arc(G.x, G.y, BL_R * s, 0, 7); c.stroke();
        var tx = vur.b.x - gx, ty = vur.b.y - gy, td = Math.hypot(tx, ty) || 1; tx /= td; ty /= td;
        var cosv = Math.max(0, tx * A_.dx + ty * A_.dy), uz = 30 + 110 * cosv;
        blCizgi(c, vur.b, { x: vur.b.x + tx * uz, y: vur.b.y + ty * uz }, 1.8, "#ffffffcc");
        // beyazın sapma yönü (teğet)
        var px = A_.dx - tx * cosv, py = A_.dy - ty * cosv, pd = Math.hypot(px, py);
        if (pd > 0.05) blCizgi(c, { x: gx, y: gy }, { x: gx + px / pd * (20 + 70 * pd), y: gy + py / pd * (20 + 70 * pd) }, 1.4, "#ffffff88");
        // hedef top kendi grubundan değilse çizgiler kırmızı daire ile uyarır
        var gr = bl.grup[bl.sira], yanlis = gr ? (blRenk(vur.b.n) !== gr && !(vur.b.n === 8 && !bl.top.some(function (x) { return !x.cep && blRenk(x.n) === gr; }))) : vur.b.n === 8;
        if (yanlis) { c.strokeStyle = "#ff4b4b"; c.lineWidth = 2; c.beginPath(); c.arc(G.x, G.y, BL_R * s * 0.55, 0, 7); c.moveTo(G.x - BL_R * s * 0.4, G.y - BL_R * s * 0.4); c.lineTo(G.x + BL_R * s * 0.4, G.y + BL_R * s * 0.4); c.stroke(); }
      } else {
        var wx = b0.x + A_.dx * bt.t, wy = b0.y + A_.dy * bt.t;
        blCizgi(c, b0, { x: wx, y: wy }, 1.8, "#ffffffe6");
        var rx = A_.dx, ry = A_.dy; if (bt.nx) rx = -rx; if (bt.ny) ry = -ry;
        blCizgi(c, { x: wx, y: wy }, { x: wx + rx * 80, y: wy + ry * 80 }, 1.4, "#ffffff77");
        var Wp = blEkrana(wx, wy); c.strokeStyle = "#ffffffcc"; c.lineWidth = 1.4; c.beginPath(); c.arc(Wp.x, Wp.y, BL_R * s, 0, 7); c.stroke();
      }
    }
    // toplar
    bl.top.forEach(function (b) {
      if (b.cep) return; var P = blEkrana(b.x, b.y), r = BL_R * s, im = blTopGorsel(b);
      c.drawImage(im, P.x - r, P.y - r, r * 2, r * 2);
    });
    // düşme canlandırması
    bl.anim = bl.anim.filter(function (a) {
      var k = (n - a.t0) / 280; if (k >= 1) return false; var e = k * k, r = BL_R * s * (1 - e * 0.55), x = a.x + (a.q.x - a.x) * e, y = a.y + (a.q.y - a.y) * e;
      c.globalAlpha = 1 - e * 0.7; c.drawImage(blIkon(a.n, Math.round(BL_R * 2 * s * t.dpr)), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; return true;
    });
    // isteka
    if (aimVar) {
      var geri = 8 + bl.guc * 120;
      if (bl.vurAnim) { var k = Math.min(1, (n - bl.vurAnim.t0) / 80); geri = (8 + bl.vurAnim.p * 120) * (1 - k * k) - 2; }
      blIsteka(c, b0, bl.aim.dx, bl.aim.dy, geri);
    }
    blGucCiz(c); blBoruCiz(c); blHudCiz(c);
    if (h > w * 1.1) { c.fillStyle = "#ffd34d"; c.font = "800 15px system-ui, Roboto, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("📱↻ Daha büyük masa için telefonu yan çevir", w / 2, o.y + BL_W * s + BL_K * s + 30); }
    // orta şerit mesajı
    if (bl.serit) {
      var sk = (n - bl.serit.t0) / 2200;
      if (sk >= 1) bl.serit = null;
      else {
        var al = sk < 0.12 ? sk / 0.12 : sk > 0.8 ? (1 - sk) / 0.2 : 1, sc = 0.9 + 0.1 * Math.min(1, sk / 0.12), fs = Math.max(18, Math.min(34, h * 0.075));
        c.save(); c.globalAlpha = al; c.translate(o.x + BL_H * s / 2, o.y + BL_W * s * 0.42); c.scale(sc, sc);
        c.font = "900 " + fs + "px system-ui, Roboto, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
        c.lineWidth = 6; c.strokeStyle = "#0a1428"; c.strokeText(bl.serit.txt, 0, 0); c.fillStyle = "#fff"; c.fillText(bl.serit.txt, 0, 0); c.restore();
      }
    }
  }
  // Güç yuvası: altın çerçeveli oluk, içinde seçili ıstaka; aşağı çekip bırakınca vurur
  function blGucCiz(c) {
    var p = bl.d.pb, x = p.x, y = p.y, hh = p.h, ww = p.w, sende = bl.sira === 0 && !bl.izle && !bl.bitti && bl.durum === "nisan", g = bl.guc;
    c.save(); c.globalAlpha = sende || g ? 1 : 0.5;
    c.fillStyle = "#0b0805ee"; blYuvarlak(c, x, y, ww, hh, ww / 2); c.fill();
    c.strokeStyle = blAltinGr(c, x, y, x + ww, y + hh); c.lineWidth = 2; c.stroke();
    var ix = x + ww * 0.22, iw = ww * 0.56, iy = y + 8, ih = hh - 16;
    c.fillStyle = "#020101"; blYuvarlak(c, ix, iy, iw, ih, iw / 2); c.fill();
    c.save(); blYuvarlak(c, ix, iy, iw, ih, iw / 2); c.clip();
    if (g > 0) { var gr = c.createLinearGradient(0, iy, 0, iy + ih); gr.addColorStop(0, "#ffe27a"); gr.addColorStop(0.55, "#ff9a1a"); gr.addColorStop(1, "#ff2b1a"); c.globalAlpha = 0.85; c.fillStyle = gr; c.fillRect(ix, iy, iw, ih * g); c.globalAlpha = 1; }
    c.translate(x + ww / 2, iy + 4 + ih * g * 0.82); c.rotate(Math.PI / 2);
    blIstekaSekil(c, ih * 1.3, Math.max(1, iw * 0.16), Math.max(2, iw * 0.4), BL_ISTEKA[bl.isteka] || BL_ISTEKA[0]);
    c.restore();
    c.fillStyle = "#ffe7a8"; c.font = "800 " + Math.round(Math.max(9, Math.min(12, ww * 0.4))) + "px system-ui, Roboto, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    if (g > 0) c.fillText(Math.round(g * 100) + "%", x + ww / 2, y - 9);
    else if (sende) { var k = (performance.now() % 1200) / 1200; c.globalAlpha = 0.4 + 0.6 * Math.sin(k * Math.PI); c.fillText("▼", x + ww / 2, y - 9 + k * 4); }
    c.restore();
  }
  // Düşen toplar rayı: masadan çıkıp aşağı inen krom boru
  function blBoruCiz(c) {
    var p = bl.d.tb, s = bl.d.s, W_ = p.w, cx = p.x + W_ / 2, y0 = p.y, y1 = p.y + p.h, gx = bl.d.mx + bl.d.mw - BL_K * s * 0.3, r = W_ * 0.9;
    c.save(); c.lineCap = "round"; c.lineJoin = "round";
    function yol() { c.beginPath(); c.moveTo(gx, y0); c.lineTo(cx - r, y0); c.arcTo(cx, y0, cx, y0 + r, r); c.lineTo(cx, y1 - W_ / 2); }
    [[W_, "#2a2e34"], [W_ * 0.84, "#dfe4ea"], [W_ * 0.62, "#6d747e"], [W_ * 0.5, "#06080b"]].forEach(function (k) { yol(); c.strokeStyle = k[1]; c.lineWidth = k[0]; c.stroke(); });
    c.strokeStyle = "#ffffff55"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - W_ * 0.36, y0 + r); c.lineTo(cx - W_ * 0.36, y1 - W_ / 2); c.stroke();
    // basamaklar
    c.strokeStyle = "#9aa3ad66"; c.lineWidth = 1;
    for (var yy = y0 + r + 6; yy < y1 - W_ * 0.6; yy += Math.max(10, p.h / 16)) { c.beginPath(); c.moveTo(cx - W_ / 2, yy); c.lineTo(cx - W_ * 0.27, yy); c.moveTo(cx + W_ * 0.27, yy); c.lineTo(cx + W_ / 2, yy); c.stroke(); }
    var D = Math.min(W_ * 0.74, (y1 - y0 - r) / 15.5), dpr = bl.t.dpr;
    bl.dusen.forEach(function (n, i) { var by = y1 - W_ / 2 - D / 2 - i * D; c.drawImage(blIkon(n, Math.max(6, Math.round(D * dpr))), cx - D / 2, by - D / 2, D, D); });
    c.restore();
  }
  // ---- üst şerit: oyuncu panelleri (ad, 7 top yuvası, puan kutusu, avatar), ortada oda adı ve XP
  var BL_AV = {};
  function blAvatar(tur, S) {
    var key = tur + ":" + S; if (BL_AV[key]) return BL_AV[key];
    var cv = document.createElement("canvas"); cv.width = cv.height = S; var c = cv.getContext("2d");
    if (tur === 0) {
      // İstanbul akşamı: gün batımı, Galata kulesi, kubbe ve minareler; köşede bayrak rozeti
      var g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, "#3a1530"); g.addColorStop(0.45, "#ff7a2a"); g.addColorStop(0.75, "#ffc65a"); g.addColorStop(1, "#ff8a2a"); c.fillStyle = g; c.fillRect(0, 0, S, S);
      var gs = c.createRadialGradient(S * 0.5, S * 0.72, 0, S * 0.5, S * 0.72, S * 0.4); gs.addColorStop(0, "#fff3c0"); gs.addColorStop(1, "#fff3c000"); c.fillStyle = gs; c.fillRect(0, 0, S, S);
      c.fillStyle = "#1b0c08";
      c.fillRect(0, S * 0.8, S, S * 0.2);
      c.fillRect(S * 0.42, S * 0.3, S * 0.16, S * 0.55); c.beginPath(); c.moveTo(S * 0.4, S * 0.31); c.lineTo(S * 0.5, S * 0.1); c.lineTo(S * 0.6, S * 0.31); c.closePath(); c.fill();
      c.fillRect(S * 0.4, S * 0.36, S * 0.2, S * 0.04);
      c.beginPath(); c.arc(S * 0.2, S * 0.74, S * 0.13, Math.PI, 0); c.fill(); c.fillRect(S * 0.07, S * 0.74, S * 0.26, S * 0.08);
      c.beginPath(); c.arc(S * 0.8, S * 0.76, S * 0.1, Math.PI, 0); c.fill(); c.fillRect(S * 0.68, S * 0.76, S * 0.24, S * 0.06);
      [0.05, 0.35, 0.66, 0.95].forEach(function (x) { c.fillRect(S * x - S * 0.012, S * 0.5, S * 0.024, S * 0.32); c.beginPath(); c.moveTo(S * x - S * 0.018, S * 0.51); c.lineTo(S * x, S * 0.44); c.lineTo(S * x + S * 0.018, S * 0.51); c.fill(); });
      c.fillStyle = "#ffd36a"; for (var i = 0; i < 9; i++) c.fillRect(S * (0.44 + (i % 3) * 0.045), S * (0.45 + Math.floor(i / 3) * 0.1), S * 0.02, S * 0.035);
      var bx = S * 0.8, by = S * 0.8, br = S * 0.17;
      c.fillStyle = "#fff"; c.beginPath(); c.arc(bx, by, br + 1.5, 0, 7); c.fill(); c.fillStyle = "#e30a17"; c.beginPath(); c.arc(bx, by, br, 0, 7); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(bx - br * 0.12, by, br * 0.5, 0, 7); c.fill(); c.fillStyle = "#e30a17"; c.beginPath(); c.arc(bx - br * 0.0, by, br * 0.4, 0, 7); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? br * 0.08 : br * 0.2; c.lineTo(bx + br * 0.5 + Math.cos(a) * q, by + Math.sin(a) * q); } c.closePath(); c.fill();
    } else {
      // kapüşonlu rakip
      var g2 = c.createRadialGradient(S * 0.5, S * 0.4, 2, S * 0.5, S * 0.5, S * 0.75); g2.addColorStop(0, "#6a6a70"); g2.addColorStop(1, "#121216"); c.fillStyle = g2; c.fillRect(0, 0, S, S);
      c.fillStyle = "#1c1c20"; c.beginPath(); c.moveTo(S * 0.06, S); c.quadraticCurveTo(S * 0.12, S * 0.6, S * 0.3, S * 0.5); c.quadraticCurveTo(S * 0.22, S * 0.12, S * 0.5, S * 0.1);
      c.quadraticCurveTo(S * 0.78, S * 0.12, S * 0.7, S * 0.5); c.quadraticCurveTo(S * 0.88, S * 0.6, S * 0.94, S); c.closePath(); c.fill();
      c.strokeStyle = "#8a8a94"; c.lineWidth = Math.max(1, S * 0.02); c.stroke();
      var yg = c.createLinearGradient(0, S * 0.3, 0, S * 0.72); yg.addColorStop(0, "#2a1d16"); yg.addColorStop(1, "#5a3c2c"); c.fillStyle = yg; c.beginPath(); c.ellipse(S * 0.5, S * 0.5, S * 0.14, S * 0.19, 0, 0, 7); c.fill();
      c.fillStyle = "#e9e2d8"; c.fillRect(S * 0.43, S * 0.47, S * 0.04, S * 0.015); c.fillRect(S * 0.53, S * 0.47, S * 0.04, S * 0.015);
    }
    return (BL_AV[key] = cv);
  }
  function blHudCiz(c) {
    var w = bl.t.w, H = bl.d.hud, n = performance.now(), dpr = bl.t.dpr;
    var ad = function (o) { return bl.ad ? bl.ad[o] : o ? "Bot" : blBenimAd(); };
    var avW = Math.min(w * 0.062, H * 0.94), avY = Math.max(2, (H - avW) * 0.4);
    var plW = Math.min(w * 0.17, H * 2.9), plH = Math.min(H * 0.66, plW * 0.3), plX = w / 2 - plW / 2, plY = Math.max(H * 0.22, H - plH - H * 0.1);
    var skW = Math.min(w * 0.05, avW * 0.85), skH = H * 0.42, gap = w * 0.008, kpW = w * 0.14, kpH = H * 0.42, kpY = H * 0.45;
    // oda adı plakası
    c.save();
    c.fillStyle = "#070605ee"; blYuvarlak(c, plX, plY, plW, plH, plH * 0.22); c.fill();
    c.strokeStyle = blAltinGr(c, plX, plY, plX + plW, plY + plH); c.lineWidth = 1.5; c.stroke();
    var al = blAltinGr(c, plX, plY, plX, plY + plH);
    blDefne(c, plX + plH * 0.5, plY + plH * 0.48, plH * 0.3, true, plH * 0.13, al); blDefne(c, plX + plW - plH * 0.5, plY + plH * 0.48, plH * 0.3, false, plH * 0.13, al);
    blTac(c, w / 2, plY + 1, plH * 0.5, blAltinGr(c, w / 2 - plH * 0.25, 0, w / 2 + plH * 0.25, 0), "#6a4108");
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = blAltinGr(c, 0, plY + plH * 0.15, 0, plY + plH * 0.5);
    var fz = Math.round(plH * 0.34); c.font = "800 " + fz + "px Georgia, 'Times New Roman', serif";
    var bos = plW - plH * 1.7, mw = c.measureText(BL_ODA).width; if (mw > bos) { fz = Math.max(8, Math.floor(fz * bos / mw)); c.font = "800 " + fz + "px Georgia, 'Times New Roman', serif"; }
    c.fillText(BL_ODA, w / 2, plY + plH * 0.36);
    c.fillStyle = "#fff"; c.font = "800 " + Math.round(plH * 0.27) + "px system-ui, Roboto, sans-serif"; c.fillText(BL_XP + " XP", w / 2, plY + plH * 0.74);
    c.restore();
    [0, 1].forEach(function (o) {
      var avX = o ? w / 2 + plW / 2 + gap : w / 2 - plW / 2 - gap - avW, skX = o ? avX + avW + gap : avX - gap - skW, kpX = o ? skX + skW + gap : skX - gap - kpW;
      var sira = bl.sira === o && !bl.bitti;
      c.save();
      // avatar çerçevesi
      if (sira) { c.shadowColor = o ? "#ff5ad0" : "#ffd34d"; c.shadowBlur = 10 + 8 * Math.sin(n / 260); }
      var fr = o ? (function () { var g = c.createLinearGradient(avX, avY, avX + avW, avY + avW); g.addColorStop(0, "#ff7ad9"); g.addColorStop(0.5, "#8a2bd0"); g.addColorStop(1, "#ff9ae6"); return g; })() : blAltinGr(c, avX, avY, avX + avW, avY + avW);
      c.fillStyle = fr; blYuvarlak(c, avX - 2, avY - 2, avW + 4, avW + 4, avW * 0.16); c.fill(); c.shadowBlur = 0;
      c.save(); blYuvarlak(c, avX + 1.5, avY + 1.5, avW - 3, avW - 3, avW * 0.12); c.clip(); c.drawImage(blAvatar(o, Math.round(avW * dpr)), avX + 1.5, avY + 1.5, avW - 3, avW - 3); c.restore();
      c.fillStyle = o ? "#ff5ad0" : "#e3262b"; c.save(); c.translate(avX + avW / 2, avY - 1); c.rotate(Math.PI / 4); c.fillRect(-avW * 0.07, -avW * 0.07, avW * 0.14, avW * 0.14); c.strokeStyle = "#fff8"; c.lineWidth = 1; c.strokeRect(-avW * 0.07, -avW * 0.07, avW * 0.14, avW * 0.14); c.restore();
      // puan kutusu (çevrimdışı: kazanılan maç; çevrimiçi: sokulan top)
      var g = bl.grup[o], puan = bl.on ? (g ? bl.top.filter(function (b) { return b.cep && b.n && b.n !== 8 && blRenk(b.n) === g; }).length : 0) : bl.skor[o];
      var sy = H * 0.5 - skH / 2 + H * 0.06, sg = c.createLinearGradient(0, sy, 0, sy + skH);
      if (o) { sg.addColorStop(0, "#ffffff"); sg.addColorStop(0.5, "#c9ced6"); sg.addColorStop(1, "#8d949e"); } else { sg.addColorStop(0, "#ffe27a"); sg.addColorStop(0.5, "#f6b51c"); sg.addColorStop(1, "#c27c06"); }
      c.fillStyle = "#000a"; blYuvarlak(c, skX - 1, sy - 1, skW + 2, skH + 2, skH * 0.2); c.fill();
      c.fillStyle = sg; blYuvarlak(c, skX, sy, skW, skH, skH * 0.2); c.fill();
      c.fillStyle = "#1a1206"; c.font = "900 " + Math.round(skH * 0.62) + "px system-ui, Roboto, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(puan), skX + skW / 2, sy + skH / 2 + 1);
      // ad
      var fs = Math.round(Math.max(9, Math.min(13, H * 0.21)));
      c.font = "800 " + fs + "px system-ui, Roboto, sans-serif"; c.textAlign = o ? "right" : "left"; c.fillStyle = sira ? "#ffd34d" : "#fff"; c.shadowColor = "#000"; c.shadowBlur = 3;
      c.fillText(kisa(ad(o), 14), o ? kpX + kpW - kpH * 0.4 : kpX + kpH * 0.4, kpY - fs * 0.75); c.shadowBlur = 0;
      // 7 top yuvası
      c.fillStyle = "#0a0806e6"; blYuvarlak(c, kpX, kpY, kpW, kpH, kpH / 2); c.fill();
      c.strokeStyle = blAltinGr(c, kpX, kpY, kpX + kpW, kpY + kpH); c.lineWidth = 1.6; c.stroke();
      var D = Math.min(kpH * 0.74, (kpW - kpH * 0.5) / 7.4), adm = (kpW - kpH * 0.5) / 7;
      for (var i = 0; i < 7; i++) {
        var nn = g === "k" ? i + 1 : g === "m" ? i + 9 : 0, bx = o ? kpX + kpW - kpH * 0.25 - adm * (i + 0.5) : kpX + kpH * 0.25 + adm * (i + 0.5), by = kpY + kpH / 2;
        var dustu = nn && bl.top.some(function (b) { return b.n === nn && b.cep; });
        if (!nn || dustu) { c.fillStyle = "#000"; c.beginPath(); c.arc(bx, by, D / 2, 0, 7); c.fill(); c.strokeStyle = "#ffffff30"; c.lineWidth = 1; c.stroke(); }
        else c.drawImage(blIkon(nn, Math.max(6, Math.round(D * dpr))), bx - D / 2, by - D / 2, D, D);
      }
      c.restore();
    });
  }
  // ---- vuruş noktası (falso), menü ve ıstaka seçimi
  var BL_FK = 0.84;   // işaret, topun kenarına kadar gidebilir
  function blFalsoGoster() {
    var r = kok(); if (!r || !bl) return;
    [".blx-falso i", ".blx-spt i"].forEach(function (q) { var i = r.querySelector(q); if (i) { i.style.left = (50 + bl.falso[0] * BL_FK * 50) + "%"; i.style.top = (50 - bl.falso[1] * BL_FK * 50) + "%"; } });
  }
  function blPanel(html, sinif) { var k = bl.t.kap.querySelector(".blx-pen"); if (k) k.remove(); if (!html) return; k = document.createElement("div"); k.className = "blx-pen" + (sinif ? " " + sinif : ""); k.innerHTML = html; bl.t.kap.appendChild(k); return k; }
  function blFalsoPanel() {
    var k = blPanel('<div class="blx-spt"><i></i></div><button class="blx-spo" data-a="blSifir">Ortala</button>', "blx-sp");
    var top = k.querySelector(".blx-spt"), tut = false;
    function sec(e) {
      var r = top.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2 * BL_FK), y = -(e.clientY - r.top - r.height / 2) / (r.height / 2 * BL_FK), d = Math.hypot(x, y);
      if (d > 1) { x /= d; y /= d; } bl.falso = [Math.round(x * 100) / 100, Math.round(y * 100) / 100]; blFalsoGoster();
    }
    k.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".blx-spo")) return;
      var r = top.getBoundingClientRect();
      if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) > r.width * 0.56) { blPanel(""); return; }
      tut = true; sec(e); try { k.setPointerCapture(e.pointerId); } catch (x) {}
    });
    k.addEventListener("pointermove", function (e) { if (tut) sec(e); });
    k.addEventListener("pointerup", function () { tut = false; });
    blFalsoGoster();
  }
  function blAyarPanel() {
    var cu = BL_CUHA.map(function (x, i) { return '<button class="blx-cu' + (bl.cuha === i ? " on" : "") + '" data-a="blCuha" data-i="' + i + '" style="background:radial-gradient(circle,' + x[1] + "," + x[2] + ')">' + x[0] + "</button>"; }).join("");
    blPanel('<div class="blx-kutu"><b>Menü</b><div class="ds"><button class="o4-btn" data-a="blKapa">Devam et</button>' +
      (bl.on ? '<button class="o4-btn gri" data-a="onOda">Odaya dön</button>' : '<button class="o4-btn gri" data-a="blYeni">Yeni oyun</button>') +
      '<button class="o4-btn gri" data-a="blIstekaAc">Istaka seç</button><button class="o4-btn gri" data-a="blSesAc">Ses: ' + (bl.ses ? "Açık" : "Kapalı") + '</button><button class="o4-btn gri" data-a="kapat">Çıkış</button></div>' +
      '<p>Çuha rengi</p><div class="ds">' + cu + '</div>' +
      '<p class="blx-k">Nişan: topa dokun ya da parmağını masada kaydır. Vuruş: soldaki ıstakayı aşağı çek ve bırak. Vuruş noktası: sağ üstteki beyaz top. Istaka: soldaki standa dokun. İlk soktuğun tür (düz renkli ya da çizgili) senin olur; önce kendi topuna vur, en son siyah 8\'i sok.</p></div>');
  }
  function blIstekaPanel() {
    var k = blPanel('<div class="blx-kutu blx-genis"><b>Istaka seç</b><div class="blx-ist">' + BL_ISTEKA.map(function (x, i) {
      return '<button class="' + (bl.isteka === i ? "on" : "") + '" data-a="blIstekaSec" data-i="' + i + '"><canvas></canvas><span>' + esc(x.ad) + "</span></button>";
    }).join("") + '</div><button class="o4-btn" data-a="blKapa">Tamam</button></div>');
    var dpr = Math.min(2, W.devicePixelRatio || 1);
    Array.prototype.forEach.call(k.querySelectorAll(".blx-ist canvas"), function (cv, i) {
      var w = Math.max(120, cv.clientWidth || 220), h = 22; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      var c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.translate(4, h / 2); blIstekaSekil(c, w - 8, 1.6, 4.6, BL_ISTEKA[i]);
    });
  }
  function blYuvarlak(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  // ---- çevrimiçi: vuruş { dx, dy, p, sx, sy } odaya yazılır; sonucu vuranın cihazı BLF ile hesaplar. Herkes önceki dizilişten
  // vuruşu canlandırır, bitince odadaki kesin dizilişe geçer.
  function blOnYukle(st) {
    var bk = onl.b.benK, ben = bk < 0 ? 0 : bk, g = st.g || [];
    bl.top = (st.top || []).map(function (b) { return { n: b.n | 0, x: +b.x, y: +b.y, vx: 0, vy: 0, cep: !!b.c }; });
    bl.dusen = bl.dusen.filter(function (n) { return bl.top.some(function (b) { return b.n === n && b.cep; }); });
    bl.top.forEach(function (b) { var y = bl.yon[b.n]; if (y) { y.x = b.x; y.y = b.y; y.dustu = b.cep; } if (b.cep && b.n && bl.dusen.indexOf(b.n) < 0) bl.dusen.push(b.n); });
    var gEski = bl.grup[0];
    bl.grup = [g[ben] || null, g[1 - ben] || null];
    if (!gEski && bl.grup[0] && bk >= 0) blSerit(blGrupAd(bl.grup[0]) + " senin!");
    else if (st.msg && /^Faul/.test(st.msg)) blSerit(st.msg.replace(/^Faul: /, "Faul! "));
    bl.ad = [bk < 0 ? kisa(onAd(0), 10) : "SEN", kisa(onAd(1 - ben), 10)];
    bl.izle = bk < 0; bl.sira = st.sira === ben ? 0 : 1; bl.bitti = st.kz !== -1; bl.durum = bl.bitti ? "bitti" : "nisan"; bl.vurus = null; bl.guc = 0;
    if (bl.sira === 0) blNisanBaslat();
    katman(bl.t.kap, bl.bitti ? "<b>" + onSonuc(st) + "</b><p>" + esc(st.neden || "") + "</p>" + onSonButon() : "");
  }
  function blOnVur(g) {
    bl.durum = "bekle"; blSerit("Vuruş gönderiliyor…");
    onl.k.hamle({ dx: g.dx, dy: g.dy, p: Math.max(0.07, Math.min(1, g.p)), sx: g.sx || 0, sy: g.sy || 0 }, function () { if (bl && bl.on && bl.durum === "bekle") { bl.durum = "nisan"; blSerit("Vuruş gönderilemedi"); } });
  }
  function blOnSon() { bl.vurus = null; bl.falso = [0, 0]; blFalsoGoster(); if (onl && onl.st) blOnYukle(onl.st); }
  function blOnGuncelle(st, once) {
    if (!bl || !bl.on || !bl.t) return;
    if (once && st.vur && (st.n | 0) === (once.n | 0) + 1 && once.top && bl.durum !== "hareket") {
      bl.top = once.top.map(function (b) { return { n: b.n | 0, x: +b.x, y: +b.y, vx: 0, vy: 0, cep: !!b.c }; });
      bl.top.forEach(function (b) { var y = bl.yon[b.n]; if (y) { y.x = b.x; y.y = b.y; y.dustu = b.cep; } });
      var cue = bl.top.filter(function (b) { return b.n === 0; })[0], hz = BLF.hiz(Number(st.vur.p) || 0.5);
      if (cue && !cue.cep) {
        katman(bl.t.kap, ""); bl.aim = { dx: st.vur.dx, dy: st.vur.dy };
        cue.vx = st.vur.dx * hz; cue.vy = st.vur.dy * hz; BLF.falso(cue, st.vur.dx, st.vur.dy, st.vur.sx || 0, st.vur.sy || 0);
        bl.durum = "hareket"; bl.vurus = { ilk: null, cep: [], beyaz: false, oyuncu: 0 }; bl.guc = 0; blSes("vur", 600); return;
      }
    }
    if (bl.durum === "hareket") return;   // canlandırma bitince son durum yüklenir
    blOnYukle(st);
  }
  A.ekle("bilardo", { ad: "Bilardo", alt: "8 top · kendi türünü sok, en son siyahı" }, function () {
    bl = null; mgYatay("landscape");
    if (onAcilis("bilardo")) { blYeni(); bl.on = true; blBasla(); blOnYukle(onl.st); return; }
    blYeni(); blBasla();
  }, function (a, i) {
    if (!bl) return;
    if (a === "blFalso") { if (bl.sira === 0 && !bl.bitti && !bl.izle) blFalsoPanel(); return; }
    if (a === "blAyar") { blAyarPanel(); return; }
    if (a === "blKapa") { blPanel(""); return; }
    if (a === "blIstekaAc") { blIstekaPanel(); return; }
    if (a === "blIstekaSec") { bl.isteka = Math.max(0, Math.min(BL_ISTEKA.length - 1, i | 0)); yaz("arena_bl_isteka", bl.isteka); bl.masaKey = ""; blPanel(""); blSerit(BL_ISTEKA[bl.isteka].ad); return; }
    if (a === "blSifir") { bl.falso = [0, 0]; blFalsoGoster(); return; }
    if (a === "blCuha") { bl.cuha = i | 0; yaz("arena_bl_cuha", bl.cuha); bl.masaKey = ""; blAyarPanel(); return; }
    if (a === "blSesAc") { bl.ses = !bl.ses; yaz("arena_bl_ses", bl.ses ? 1 : 0); blAyarPanel(); return; }
    if (onOrtak(a)) return;
    if (a === "blYeni" && bl.on) return;
    if (a === "blYeni") { var t = bl.t, cu = bl.cuha, sesv = bl.ses; blYeni(); bl.t = t; bl.cuha = cu; bl.ses = sesv; katman(t.kap, ""); blPanel(""); blFalsoGoster(); }
  });

  // ================================================================== MANGALA arayüzü
  var mg = null;
  function mgYeni() { mg = { b: MG.yeni(), sira: 0, son: -1, bitti: false, msg: "Sıra sende: mavi kuyulardan birine dokun.", skor: oku("arena_mg_skor", [0, 0]) }; }
  // Ekran: sahibin görseli (assets/mangala/zemin.webp, 1870x841) üstüne, görselin koordinatlarına göre yerleşir.
  // Üst sıra (kırmızı) soldan sağa bot kuyuları 12…7, alt sıra (mavi) oyuncu kuyuları 0…5; sağ hazine oyuncunun (6), sol hazine botun (13).
  function mgK(x, y, w, h) { return "left:" + (x / 18.7).toFixed(3) + "%;top:" + (y / 8.41).toFixed(3) + "%;width:" + (w / 18.7).toFixed(3) + "%;height:" + (h / 8.41).toFixed(3) + "%"; }
  var MGU = [586, 725, 865, 1010, 1148, 1287], MGA = [557, 710, 861, 1015, 1166, 1319];
  function mgTaslar(n, ust) {
    var g = Math.min(n, 20); if (!g) return "";
    var s = g <= 4 ? 2.05 : g <= 6 ? 1.8 : g <= 9 ? 1.6 : g <= 12 ? 1.4 : 1.2, kol = g <= 4 ? 2 : g <= 9 ? 3 : g <= 12 ? 4 : 5, sat = Math.ceil(g / kol), h = "";
    for (var i = 0; i < g; i++) {
      var r = Math.floor(i / kol), c = i % kol, bu = r === sat - 1 ? g - r * kol : kol;
      var x = (c - (bu - 1) / 2) * s * 0.98 + ((i * 37) % 5 - 2) * 0.04, y = (r - (sat - 1) / 2) * s * 0.78 + ((i * 53) % 5 - 2) * 0.03;
      h += '<i class="mgx-t" style="--s:' + s + "cqw;left:calc(50% + " + x.toFixed(2) + "cqw);top:calc(" + (ust ? 58 : 60) + "% + " + y.toFixed(2) + 'cqw)"></i>';
    }
    return h;
  }
  function mgHazine(n, sag) {
    var g = Math.min(n, 40), h = "";
    for (var i = 0; i < g; i++) {
      // alttan yukarı dolar; hazine çukuru eğik: soldakinin üstü sağa, sağdakinin üstü sola kayık
      var r = Math.floor(i / 4), c = i % 4, u = (r + 0.5) / 10, orta = sag ? 59 - u * 26 : 39 + u * 24;
      var x = orta + (c - 1.5) * (sag ? 16.6 : 15.5) + ((i * 29) % 3 - 1) * 0.8;
      h += '<i class="mgx-t" style="--s:1.2cqw;left:' + x.toFixed(1) + "%;top:" + (92 - u * 84).toFixed(1) + '%"></i>';
    }
    return h + (n ? '<span class="mgx-n mgx-hn">' + n + "</span>" : "");
  }
  function mgPen() {
    if (mg.pen === "kural") return '<div class="mgx-pen"><b>Mangala</b><p>Kendi mavi kuyularından birine dokun; taşlar sağa doğru birer birer dağıtılır.<br>Son taş hazinene düşerse yine sen oynarsın. Son taş rakibin kuyusunu çift yaparsa o taşlar senin olur.<br>Bir taraf boşalınca oyun biter; hazinesinde en çok taş olan kazanır.</p><div class="ds"><button class="mgx-btn" data-a="mgPen">Tamam</button></div></div>';
    if (mg.pen === "ayar") return '<div class="mgx-pen"><b>Ayarlar</b><div class="ds">' + (mg.on ? '<button class="mgx-btn" data-a="onOda">Odaya dön</button>' : '<button class="mgx-btn" data-a="mgYeni">Yeni oyun</button>') + '<button class="mgx-btn gri" data-a="mgPen">Kapat</button></div></div>';
    if (mg.bitti) return '<div class="mgx-pen"><b>' + mg.msg + "</b><p>Hazineler: " + mg.b[6] + " – " + mg.b[13] + "</p>" + (mg.on ? onSonButon() : '<div class="ds"><button class="mgx-btn" data-a="mgYeni">Yeni oyun</button></div>') + "</div>";
    return "";
  }
  function mgCiz() {
    var b = mg.b, uy = mg.sira === 0 && !mg.bitti, ad0 = mg.ad ? mg.ad[0] : "SEN", ad1 = mg.ad ? mg.ad[1] : "BOT";
    var h = '<div class="mgx-k">' +
      '<button class="mgx-h" style="' + mgK(40, 12, 96, 94) + '" data-a="kapat" aria-label="Geri"></button>' +
      '<button class="mgx-h" style="' + mgK(1636, 12, 92, 92) + '" data-a="mgPen" data-i="1" aria-label="Kurallar"></button>' +
      '<button class="mgx-h" style="' + mgK(1741, 12, 92, 92) + '" data-a="mgPen" data-i="2" aria-label="Ayarlar"></button>' +
      '<i class="mgx-isik' + (uy ? " sira" : "") + '" style="' + mgK(492, 212, 360, 78) + '"></i>' +
      '<i class="mgx-isik' + (mg.sira === 1 && !mg.bitti ? " sira" : "") + '" style="' + mgK(1012, 212, 360, 78) + '"></i>' +
      '<b class="mgx-ad' + (ad0.length > 6 ? " uz" : "") + '" style="' + mgK(622, 226, 128, 48) + '">' + ad0 + "</b>" +
      '<b class="mgx-say" style="' + mgK(752, 222, 78, 56) + '">' + mg.skor[0] + "</b>" +
      '<b class="mgx-ad' + (ad1.length > 6 ? " uz" : "") + '" style="' + mgK(1140, 226, 132, 48) + '">' + ad1 + "</b>" +
      '<b class="mgx-say" style="' + mgK(1272, 222, 78, 56) + '">' + mg.skor[1] + "</b>";
    for (var r = 0; r < 6; r++) {
      var k = 12 - r, s = r;
      h += '<div class="mgx-q' + (mg.son === k ? " son" : "") + '" style="' + mgK(MGU[r] - 62, 349, 124, 72) + '">' + mgTaslar(b[k], 1) + (b[k] ? '<span class="mgx-n" style="top:0">' + b[k] + "</span>" : "") + "</div>";
      h += '<button class="mgx-q' + (uy && b[s] ? " oy" : "") + (mg.son === s ? " son" : "") + '" style="' + mgK(MGA[r] - 68, 478, 136, 86) + '" data-a="mg" data-i="' + s + '"' + (uy && b[s] ? "" : " disabled") + ' aria-label="Kuyu ' + (s + 1) + ", " + b[s] + ' taş">' + mgTaslar(b[s], 0) + (b[s] ? '<span class="mgx-n" style="top:100%">' + b[s] + "</span>" : "") + "</button>";
    }
    h += '<div class="mgx-hz" style="' + mgK(345, 368, 145, 180) + '">' + mgHazine(b[13], 0) + "</div>";
    h += '<div class="mgx-hz" style="' + mgK(1385, 368, 135, 180) + '">' + mgHazine(b[6], 1) + "</div>";
    h += '<b class="mgx-s1" style="' + mgK(800, 697, 266, 44) + '">' + (mg.on && ad0 !== "SEN" ? ad0 : "Sen") + " " + b[6] + " – " + b[13] + " " + (mg.on ? ad1 : "Bot") + "</b>";
    h += '<span class="mgx-s2" style="' + mgK(640, 750, 590, 50) + '">' + mg.msg + "</span>" + mgPen() + "</div>";
    A.ciz(h); var g = govde(); if (g) g.classList.add("o4"); var rk = kok(); if (rk) rk.classList.add("mgx");
  }
  function mgYatay(yon) { try { var C = W.Capacitor, p = C && C.Plugins && C.Plugins.ScreenOrientation; if (!p && C && typeof C.registerPlugin === "function") p = C.registerPlugin("ScreenOrientation"); if (p && p.lock) { p.lock({ orientation: yon }).catch(function () {}); return; } } catch (e) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock(yon).catch(function () {}); } catch (e) {} }
  function mgOyna(kuyu, o) {
    var r = MG.oyna(mg.b, kuyu, o); mg.b = r.b; mg.son = r.son;
    if (r.bitti) {
      mg.bitti = true; var s = mg.b[6], b = mg.b[13], k = s > b ? 0 : s < b ? 1 : -1;
      if (k >= 0) { mg.skor[k]++; yaz("arena_mg_skor", mg.skor); }
      mg.msg = k === 0 ? "🏆 Kazandın!" : k === 1 ? "Bot kazandı." : "Berabere."; mgCiz(); return;
    }
    mg.sira = r.tekrar ? o : 1 - o;
    mg.msg = r.tekrar ? (o ? "Bot tekrar oynuyor…" : "Son taş hazineye düştü: yine sen oyna!") : mg.sira === 0 ? "Sıra sende: mavi kuyulardan birine dokun." : "Bot düşünüyor…";
    mgCiz();
    if (mg.sira === 1) setTimeout(function () { if (aktif("mangala") && !mg.bitti && mg.sira === 1) mgOyna(MG.bot(mg.b, 5), 1); }, 900);
  }
  // Çevrimiçi: tahta her oyuncuya kendi kuyuları altta (mavi) olacak şekilde döndürülür; gösterim göz d → gerçek göz (d + 7) % 14
  function mgOnCiz() {
    var st = onl.st, bk = onl.b.benK, ben = bk < 0 ? 0 : bk, b0 = st.b.map(function (x) { return Number(x) || 0; });
    var b = ben ? b0.slice(7).concat(b0.slice(0, 7)) : b0, sirada = st.kz === -1 && st.sira === ben, yine = st.t && st.n, msg;
    if (st.kz !== -1) msg = onSonuc(st);
    else if (sirada && bk >= 0) msg = yine ? "Son taş hazineye düştü: yine sen oyna!" : "Sıra sende: mavi kuyulardan birine dokun.";
    else msg = esc(kisa(onAd(st.sira), 16)) + (yine ? " yine oynuyor…" : " oynuyor…");
    mg = { b: b, sira: sirada && bk >= 0 ? 0 : 1, son: st.son >= 0 ? (ben ? (st.son + 7) % 14 : st.son) : -1, bitti: st.kz !== -1, msg: msg, skor: [b[6], b[13]],
      ad: [bk < 0 ? esc(kisa(onAd(0), 10)) : "SEN", esc(kisa(onAd(1 - ben), 10))], on: true, pen: mg && mg.on ? mg.pen : null };
    mgCiz();
  }
  A.ekle("mangala", { ad: "Mangala", alt: "Taşları dağıt, hazinende en çok taşı topla" }, function () { mgYatay("landscape"); if (onAcilis("mangala")) { mgOnCiz(); return; } mgYeni(); mgCiz(); }, function (a, i) {
    if (a === "mgPen") { if (mg) { mg.pen = i === 1 ? "kural" : i === 2 ? "ayar" : null; if (onAktif("mangala")) mgOnCiz(); else mgCiz(); } return; }
    if (onOrtak(a)) return;
    if (onAktif("mangala")) {
      var st = onl.st, bk = onl.b.benK;
      if (a !== "mg" || bk < 0 || st.kz !== -1 || st.sira !== bk) return;
      var g = bk ? (i + 7) % 14 : i;
      if (Number(st.b[g]) > 0) onl.k.hamle(g);
      return;
    }
    if (a === "mgYeni") { mgYeni(); mgCiz(); return; }
    if (a === "mg" && mg.sira === 0 && !mg.bitti && mg.b[i]) mgOyna(i, 0);
  });

  // ================================================================== Oyun Odası köprüsü
  var kapatYakalandi = false;
  function kapatYakala() {
    var r = kok(); if (!r || kapatYakalandi) return; kapatYakalandi = true;
    // Çevrimiçi maçta oyunun ← düğmesi oyunu kapatmaz, oda ekranını açar (oradan pes edip çıkılır ya da oyuna dönülür)
    r.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest('[data-a="kapat"]');
      if (!b || !onl || !onAktif(onl.oyun)) return;
      e.preventDefault(); e.stopPropagation(); onl.k.odaya();
    }, true);
  }
  function onCiz(once) {
    if (!onl || !onAktif(onl.oyun) || !onl.st) return;
    if (onl.oyun === "mangala") mgOnCiz();
    else if (onl.oyun === "kartParti") kpOnCiz();
    else if (onl.oyun === "bilardo") blOnGuncelle(onl.st, once);
  }
  Kural.online = {
    motor: ON,
    // Maç ekranını aç (ya da açıksa öne getir). bilgi: { benK, adlar }, kopru: { hamle(m, hata), rovans(), odaya() }
    ac: function (oyun, st, bilgi, kopru) {
      if (!ON[oyun] || !W.ArenaMiniOyunlar) return false;
      if (onl && onl.oyun === oyun && onAktif(oyun)) { onl.b = bilgi; onl.k = kopru; if (st) { var o = onl.st; onl.st = st; onCiz(o); } return true; }
      onl = { oyun: oyun, b: bilgi, k: kopru, st: st, ekran: false, bekliyor: true };
      W.ArenaMiniOyunlar.ac(oyun);
      if (onl) onl.bekliyor = false;
      kapatYakala();
      return true;
    },
    guncelle: function (oyun, st, bilgi) {
      if (!onl || onl.oyun !== oyun || !st) return;
      var once = onl.st; onl.st = st; if (bilgi) onl.b = bilgi;
      if (once && (once.n | 0) === (st.n | 0) && once.kz === st.kz && JSON.stringify(once) === JSON.stringify(st)) return;
      onCiz(once);
    },
    acik: function () { return !!(onl && onAktif(onl.oyun)); },
    // Maç sürerken oyun ekranını gizle (oda ekranı görünsün); ac() ile yeniden açılır
    gizle: function () { if (onl && onAktif(onl.oyun)) { onl.ekran = false; if (onl.oyun === "mangala") mgYatay("portrait"); if (W.ArenaMiniOyunlar) W.ArenaMiniOyunlar.kapat(); } },
    kapat: function () { var o = onl; onl = null; if (o && aktif(o.oyun) && o.ekran && W.ArenaMiniOyunlar) W.ArenaMiniOyunlar.kapat(); }
  };

  // ================================================================== Skor yarışı (Oyun Odası "herkes aynı anda"): Kule Zıpla, Renk Yolu
  // Aynı tohum: herkese aynı kule / aynı bölümler. Kule Zıpla puanı, Renk Yolu çözülen bölüm sayısı yarışır.
  var OY = W.ArenaOyunlari = W.ArenaOyunlari || {};
  ["kuleZipla", "renkYolu"].forEach(function (id) {
    OY[id] = {
      ad: id === "kuleZipla" ? "Kule Zıpla" : "Renk Yolu",
      baslat: function (d, api) { yr = { oyun: id, rnd: tohumlu(d && d.seed), api: api, cozulen: 0, sev: 1 }; if (W.ArenaMiniOyunlar) W.ArenaMiniOyunlar.ac(id); },
      dur: function () { if (yr && yr.oyun === id) yr = null; if (id === "kuleZipla" && kz && aktif(id)) kz.durum = "bitti"; if (id === "renkYolu" && ry && aktif(id)) { ry.bitti = true; ry.cizen = -1; } }
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
