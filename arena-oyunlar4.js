/* ARENA yeni oyunlar 3. grup (sahip 2026-12-16 ekran kayıtları, "Bunları da ekle"; oynanış türü örnek, görünüm ARENA'nın):
   kuleZipla = Helix Drop (dönen kuleden aşağı zıpla), renkYolu = Renk Yolu (noktadan yıldıza, tüm kareleri doldur),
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
    // Gentle initial challenge, then a smooth bounded hazard curve and a longer tower every level.
    // Preserve a contiguous gap of at least two sectors and a safe normal sector on each side.
    profil: function (sev, tier) {
      sev = Math.max(1, Math.floor(Number(sev) || 1)); tier = Math.max(.76, Math.min(1.42, Number(tier) || 1));
      var p = (sev - 1) * tier;
      return { kat: Math.min(600, Math.max(17, Math.floor(18 + p * 3 + (tier - 1) * 3))),
        dar: Math.min(.94, .18 * tier + .72 * (1 - Math.exp(-p / 8))),
        tehlike: Math.min(5, 1.8 + .2 * tier + 2.8 * (1 - Math.exp(-p / 11))) };
    },
    kat: function (i, sev, son, tier) {
      var d = []; for (var k = 0; k < 12; k++) d.push(son ? 3 : 1);
      if (son) return d;
      var profil = KZ.profil(sev, tier), bas = rastgele(12);
      // Balanced stagger gives the stage a steady difficulty profile without random sudden spikes.
      var q = ((i * 0.618033988749895) % 1), bos = i === 0 || q >= profil.dar ? 3 : 2;
      for (k = 0; k < bos; k++) d[(bas + k) % 12] = 0;
      if (i > 0) {
        var teh = Math.floor(profil.tehlike) + ((((i * 0.7548776662466927) % 1) < profil.tehlike % 1) ? 1 : 0), aday = [];
        for (k = 0; k < 12; k++) if (d[k] === 1 && d[(k + 11) % 12] !== 0 && d[(k + 1) % 12] !== 0) aday.push(k);
        while (teh-- > 0 && aday.length) d[aday.splice(rastgele(aday.length), 1)[0]] = 2;
      }
      return d;
    },
    seviye: function (sev, tier) { var n = KZ.profil(sev, tier).kat, a = []; for (var i = 0; i < n; i++) a.push(KZ.kat(i, sev, i === n - 1, tier)); return a; },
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
    // Solo campaign: independently seeded, generated lazily. The original uret(sev,rnd)
    // remains byte-compatible for old/new players racing together online.
    KAMPANYA: 1000,
    seviyeSayisi: function (sev) { return Math.max(1, Math.min(RY.KAMPANYA, Math.floor(Number(sev) || 1))); },
    kampanyaProfil: function (sev) {
      sev = RY.seviyeSayisi(sev);
      var evre = Math.floor((sev - 1) / 100), tablo = [
        [5,4,3],[5,5,3],[6,5,3],[6,6,4],[7,6,4],
        [7,7,5],[8,7,5],[8,8,6],[9,8,6],[10,8,6]
      ], a=tablo[evre];
      return { R:a[0], C:a[1], renk:a[2], evre:evre+1, zorluk:(sev-1)/(RY.KAMPANYA-1),
        asgari:4, secim:(sev-1)/(RY.KAMPANYA-1) };
    },
    _kampanyaRnd: function (sev, aday) {
      var x=(Math.imul(sev+1127,0x9e3779b1)^Math.imul(aday+73,0x85ebca6b)^0xa341316c)>>>0;
      return function () { x^=x<<13; x^=x>>>17; x^=x<<5; return (x>>>0)/4294967296; };
    },
    // Fast in-place backbite: reverse only the affected prefix/suffix of a
    // Hamilton path. Every operation preserves a single non-self-intersecting,
    // orthogonal cover of the complete grid. No search for unsolvable boards.
    _kampanyaHamilton: function (R, C, rnd, n) {
      var N=R*C,p=[],yer=new Array(N),komsu=new Array(N);
      for(var i=0;i<N;i++){
        var r=Math.floor(i/C),c=i%C,h=r*C+(r%2?C-1-c:c);
        p[i]=h;yer[h]=i;komsu[i]=RY.komsu(i,R,C);
      }
      for(i=0;i<n*N;i++){
        var bas=rnd()<.5, son=bas?p[0]:p[N-1],ks=komsu[son],j=yer[ks[Math.floor(rnd()*ks.length)]];
        var a=bas?0:j+1,b=bas?j-1:N-1;
        while(a<b){var t=p[a];p[a]=p[b];p[b]=t;yer[p[a]]=a;yer[p[b]]=b;a++;b--;}
      }
      return p;
    },
    // Independent difficulty metrics used for candidate ordering and tests:
    // count route turns and contacts between differently coloured routes,
    // plus excess detours beyond a straight Manhattan shortest path.
    kampanyaOlcu: function (bul) {
      var sahip=new Array(bul.R*bul.C).fill(-1),donus=0,adim=0,dolambac=0,temas=0,uzun=0;
      bul.cozum.forEach(function(y,k){
        uzun=Math.max(uzun,y.length);adim+=y.length-1;
        var a=y[0],z=y[y.length-1];
        dolambac+=y.length-1-Math.abs(Math.floor(a/bul.C)-Math.floor(z/bul.C))-Math.abs(a%bul.C-z%bul.C);
        for(var i=0;i<y.length;i++){
          sahip[y[i]]=k;
          if(i>1 && y[i]-y[i-1]!==y[i-1]-y[i-2])donus++;
        }
      });
      for(var h=0;h<sahip.length;h++){
        if(sahip[h]<0)continue;
        RY.komsu(h,bul.R,bul.C).forEach(function(k){if(k>h && sahip[k]>=0 && sahip[k]!==sahip[h])temas++;});
      }
      var puan=donus/Math.max(1,adim)+.25*dolambac/Math.max(1,adim)+.3*temas/Math.max(1,bul.hucre.length);
      return { donus:donus, adim:adim, dolambac:dolambac, temas:temas, enUzun:uzun, puan:puan };
    },
    _kampanyaSeviye: function (sev,tuz) {
      sev=RY.seviyeSayisi(sev);
      var pr=RY.kampanyaProfil(sev), adaylar=[],N=pr.R*pr.C;
      for(var a=0;a<8;a++){
        var rnd=RY._kampanyaRnd(sev,a+(tuz||0)*8),p=RY._kampanyaHamilton(pr.R,pr.C,rnd,6+Math.floor(pr.zorluk*10));
        // Give every colour a substantial route; distribute surplus with
        // increasingly varied lengths at high levels.
        var sayilar=new Array(pr.renk).fill(pr.asgari),arti=N-pr.renk*pr.asgari;
        var agirlik=sayilar.map(function(){return 1+pr.zorluk*rnd()*2;});
        while(arti-->0){
          var toplam=agirlik.reduce(function(t,v,k){return t+v/(1+sayilar[k]-pr.asgari);},0);
          var q=rnd()*toplam,k=0;
          for(;k<sayilar.length-1;k++){q-=agirlik[k]/(1+sayilar[k]-pr.asgari);if(q<=0)break;}
          sayilar[k]++;
        }
        var yollar=[],bas=0;
        sayilar.forEach(function(n){var y=p.slice(bas,bas+n);bas+=n;if(rnd()<.5)y.reverse();yollar.push(y);});
        var bul={R:pr.R,C:pr.C,hucre:Array.from({length:N},function(_,i){return i;}),cozum:yollar,
          uclar:yollar.map(function(y){return [y[0],y[y.length-1]];}),seviye:sev,evre:pr.evre};
        var olcu=RY.kampanyaOlcu(bul);
        adaylar.push({bul:bul,puan:olcu.puan});
      }
      adaylar.sort(function(a,b){return a.puan-b.puan;});
      // Select increasingly tangled layouts as the campaign advances (not
      // merely a label). The growing board dimensions remain the primary curve.
      return adaylar[Math.round(pr.secim*(adaylar.length-1))].bul;
    },
    // Only the few seed collisions found by the exhaustive campaign test
    // require a different seed family. This keeps every endpoint layout
    // distinct without preloading or generating the other 999 levels.
    kampanya: function(sev) {
      sev=RY.seviyeSayisi(sev);
      var tekrar={19:1,30:1,46:1,53:1,59:1,79:1,85:1,98:2,181:1};return RY._kampanyaSeviye(sev,tekrar[sev]||0);
    },
    // Validate saved partial paths independently, including endpoints, holes,
    // duplicate cells, orthogonal adjacency and no moves past the star.
    kampanyaYollarGecerli: function (bul,yollar) {
      if(!Array.isArray(yollar)||yollar.length!==bul.uclar.length)return false;
      var dolu=new Set(),hucre=new Set(bul.hucre),uclar=new Map();
      bul.uclar.forEach(function(u,k){uclar.set(u[0],k);uclar.set(u[1],k);});
      for(var k=0;k<yollar.length;k++){
        var y=yollar[k],u=bul.uclar[k];
        if(!Array.isArray(y)||!y.length||(y[0]!==u[0]&&y[0]!==u[1])||y.length>bul.hucre.length)return false;
        var hedef=y[0]===u[0]?u[1]:u[0];
        for(var i=0;i<y.length;i++){
          var h=y[i];
          if(!Number.isInteger(h)||!hucre.has(h)||dolu.has(h)||(uclar.has(h)&&uclar.get(h)!==k))return false;
          if(i&&RY.komsu(h,bul.R,bul.C).indexOf(y[i-1])<0)return false;
          if(h===hedef&&i!==y.length-1)return false;
          dolu.add(h);
        }
      }
      return true;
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
    // Dağıtmanın ara karelerini verir (alma hariç): [{ b, i (taşın düştüğü göz, avuçlamada -1), el (elde kalan) }]
    adimlar: function (b0, kuyu, o) {
      var b = b0.slice(), t = b[kuyu], rakipH = o ? 6 : 13, i = kuyu, a = [];
      b[kuyu] = 0; a.push({ b: b.slice(), i: -1, el: t });
      if (t === 1) { i = (kuyu + 1) % 14; b[i]++; a.push({ b: b.slice(), i: i, el: 0 }); return a; }
      b[kuyu] = 1; t--; a.push({ b: b.slice(), i: kuyu, el: t });
      while (t > 0) { i = (i + 1) % 14; if (i === rakipH) continue; b[i]++; t--; a.push({ b: b.slice(), i: i, el: t }); }
      return a;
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
    W: 500, H: 1125, R: 18, CEP: 34,   // masa oranı sahibin görseliyle aynı (2,25)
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
      function cebe(b, hz) { if (olay) olay("cep", hz); if (!v) return;
        if (b.n === 0) v.beyaz = true; else v.cep.push(b.n);
        // Only presentation metadata; the rules and online serialized result are unchanged.
        (v.pockets || (v.pockets = [])).push({ n: b.n, x: b.x, y: b.y, hz: hz });
      }
      function bant(b) {
        if (olay) olay("bant", Math.hypot(b.vx, b.vy));
        if (b.n === 0 && b.sx && !b.sxk) { b.sxk = 1; var a = b.sx * 0.3, c = Math.cos(a), s = Math.sin(a), x = b.vx; b.vx = x * c - b.vy * s; b.vy = x * s + b.vy * c; }
      }
      T.forEach(function (b) {
        if (b.cep) return; var hz = Math.hypot(b.vx, b.vy); if (!hz) return;
        var nv = Math.max(0, hz - (175 + hz * 0.55) * h); b.vx *= nv / hz; b.vy *= nv / hz; if (nv < 4) { b.vx = 0; b.vy = 0; }
        b.x += b.vx * h; b.y += b.vy * h;
        for (var c = 0; c < 6; c++) { var p = CP[c]; if (Math.hypot(b.x - p[0], b.y - p[1]) < CEP) { b.cep = true; var phz = Math.hypot(b.vx,b.vy); b.vx = b.vy = 0; cebe(b,phz); return; } }
        var yakin = CP.some(function (p) { return Math.hypot(b.x - p[0], b.y - p[1]) < CEP * 1.7; });
        if (!yakin) {
          if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * .82; bant(b); } if (b.x > W_ - R) { b.x = W_ - R; b.vx = -Math.abs(b.vx) * .82; bant(b); }
          if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * .82; bant(b); } if (b.y > H_ - R) { b.y = H_ - R; b.vy = -Math.abs(b.vy) * .82; bant(b); }
        } else if (b.x < -R || b.x > W_ + R || b.y < -R || b.y > H_ + R) { b.cep = true; var phz = Math.hypot(b.vx,b.vy); b.vx = b.vy = 0; cebe(b,phz); }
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
    hiz: function (p) { return 275 + p * 3400; },   // tam güçte sert ve hızlı (sahip 2026-12-18: "çok yavaş vuruyor")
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
  // yr: skor yarışı (Helix Drop, Renk Yolu): { oyun, rnd: ortak tohumlu rastgele, api: { ilerle, bitti, elendi }, cozulen }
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
      "#ao2.ryx{background:#020405;background-image:radial-gradient(ellipse at 18% 86%,#86152236 0%,transparent 45%),radial-gradient(ellipse at 75% 13%,#287e2630 0%,transparent 38%),radial-gradient(ellipse at 85% 66%,#80621519 0%,transparent 40%);color:#f5f7f8}#ao2.ryx>.h{display:none}#ao2.ryx>.g{display:flex;flex-direction:column;justify-content:space-between;align-items:stretch;gap:0;padding:0 max(12px,env(safe-area-inset-right)) 0 max(12px,env(safe-area-inset-left));overflow:hidden;position:relative}#ao2.ryx .ry-head{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;gap:8px;align-items:center;padding:calc(env(safe-area-inset-top) + 10px) 0 8px;flex:none}#ao2.ryx .ry-level{display:flex;align-items:baseline;gap:8px;justify-content:flex-start;flex-wrap:nowrap;min-width:0;color:#44df78;font:800 clamp(13px,4.2vw,20px)/1.15 system-ui;letter-spacing:-.3px}#ao2.ryx .ry-level>span{width:auto!important;max-width:none!important;flex:0 0 auto!important;white-space:nowrap!important}#ao2.ryx .ry-level small{color:#a9b1b1;font:600 clamp(11px,3.2vw,15px)/1 system-ui;white-space:nowrap}#ao2.ryx .ry-round{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid #a4afb0;border-radius:50%;background:#11191b80;color:#f5f7f8;font:600 26px/1 system-ui;box-shadow:none;padding:0}#ao2.ryx .ry-round svg{height:23px;width:23px}#ao2.ryx .ry-round:disabled{opacity:.28;cursor:default}#ao2.ryx .ry-round:active:not(:disabled){background:#263436;border-color:#f5f7f8}",
      "#ao2.ryx .ry-stage{flex:1 1 0;min-height:0;min-width:0;display:flex;justify-content:center;align-items:center;overflow:hidden}#ao2.ryx .ry-boardwrap{display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0;max-width:100%;margin:auto}#ao2.ryx .ry-stats{display:flex;justify-content:space-between;align-items:baseline;width:100%;gap:5px;color:#d6dedf;font:500 clamp(10px,2.65vw,14px)/1.25 system-ui;white-space:nowrap}#ao2.ryx .ry-stats b{color:#f8fafa;font-weight:750}#ao2.ryx .ry-tah{position:relative;touch-action:none;box-shadow:0 0 0 1px #425052;background:#030505;isolation:isolate;flex:none;user-select:none}#ao2.ryx .ry-h{position:absolute;border:0;border-right:1px solid #303b3d;border-bottom:1px solid #303b3d;border-radius:0;background:#070b0c;box-shadow:none;pointer-events:none}#ao2.ryx .ry-tah svg{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none}#ao2.ryx .ry-foot{flex:none;display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;justify-items:center;gap:8px;padding:8px 0 max(calc(env(safe-area-inset-bottom) + 16px),18px);width:100%}#ao2.ryx .ry-tool{display:flex;flex-direction:column;gap:5px;align-items:center;justify-content:center;min-width:0;border:0;background:none;padding:0;color:#d7dede;font:600 11px/1.1 system-ui}#ao2.ryx .ry-tool:disabled{opacity:.32}#ao2.ryx .ry-tool .ry-round{pointer-events:none}#ao2.ryx .ry-hintIcon{border-color:#eacc58;background:#27210d;color:#ffdf64;width:52px;height:52px;position:relative}#ao2.ryx .ry-hintCount{position:absolute;right:-4px;top:-5px;background:#e9c94c;color:#110e05;border-radius:20px;font:900 12px/1 system-ui;padding:3px 5px;box-shadow:0 0 0 2px #090b0b}#ao2.ryx .ry-note{text-align:center;color:#a9b5b6;font:600 12px/1.2 system-ui;min-height:16px;flex:none;margin:0 0 6px}#ao2.ryx .ry-overlay{position:absolute;inset:0;background:#000a;display:grid;place-items:center;z-index:20;padding:20px}#ao2.ryx .ry-panel{width:min(100%,340px);background:#0b1112;border:1px solid #536768;border-radius:12px;box-shadow:0 16px 55px #000e;overflow:hidden;text-align:center;color:#f2f7f6}#ao2.ryx .ry-panel h3{position:relative;background:#165d36;color:#f1fff6;font:800 19px/1.2 system-ui;margin:0;padding:14px 36px}#ao2.ryx .ry-panel p{padding:13px 14px 3px;font:500 15px/1.5 system-ui;color:#d6e1e0;margin:0}#ao2.ryx .ry-panel .ry-next,#ao2.ryx .ry-panel .ry-option{margin:10px auto;display:block;width:calc(100% - 32px);min-height:48px;border:1px solid #7a9291;background:#111d1f;border-radius:8px;color:#f7fbfa;font:750 16px/1.2 system-ui;padding:8px;box-shadow:none}#ao2.ryx .ry-panel .ry-next{background:#153d29;border-color:#5bd588}#ao2.ryx .ry-panel .ry-close{position:absolute;right:5px;top:5px;width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:#f3fff8;font:600 23px/1 system-ui}",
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
      // Bilardo (sahip 2026-12-18 görseli "birebir": assets/bilardo/zemin.webp 2400x1080, toplar/yazılar üstüne çizilir)
      "#ao2.blx{background:#070504;overflow:hidden;padding:0}#ao2.blx .h{display:none}#ao2.blx .g{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}",
      "#ao2 .blx-b{position:absolute;z-index:2;border:0;padding:0;border-radius:50%;background:transparent;-webkit-tap-highlight-color:transparent}#ao2 .blx-b:active{background:#ffd34d22}",
      "#ao2 .blx-back{position:absolute;z-index:6;display:grid;place-items:center;padding:0;line-height:1;border:2px solid #f5c76a;border-radius:50%;background:linear-gradient(150deg,#442b0d,#160d08);color:#ffe4a2;font-weight:900;box-shadow:0 1px 4px #0009;-webkit-tap-highlight-color:transparent}#ao2 .blx-back:active{background:#76501e}#ao2 .blx-back:focus-visible{outline:2px solid #fff;outline-offset:1px}",
      "#ao2 .blx-spt i{position:absolute;width:24%;height:24%;transform:translate(-50%,-50%);left:50%;top:50%;border-radius:50%;background:radial-gradient(circle,transparent 48%,#e3121b 52% 76%,transparent 80%);pointer-events:none}",
      "#ao2 .blx-pen{position:absolute;inset:0;z-index:4;background:#000b;display:flex;align-items:center;justify-content:center}",
      "#ao2 .blx-sp{flex-direction:column;gap:2vh;background:#0006;touch-action:none}#ao2 .blx-spt{position:relative;width:min(66vh,58vw);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 40% 32%,#fff 0,#fdfcf8 25%,#ecebe5 55%,#c9c6bd 82%,#9c988d 100%);box-shadow:0 14px 44px #000d,inset -14px -18px 40px #0002}",
      "#ao2 .blx-spt::before{content:\"\";position:absolute;left:22%;top:9%;width:42%;height:22%;border-radius:50%;background:radial-gradient(ellipse,#fff 0,#fff0 70%);transform:rotate(-24deg);opacity:.9}#ao2 .blx-spt i{width:15%;height:15%}",
       "#ao2 .blx-spo{padding:9px 18px;min-height:40px;border-radius:999px;border:1.5px solid #e0a93a;background:#140d06e6;color:#ffe7a8;font:800 13px system-ui,Roboto,sans-serif}#ao2 .blx-sp-bas{color:#fff;font:800 16px system-ui;filter:drop-shadow(0 2px 2px #000)}#ao2 .blx-sp-buttons{display:flex;gap:10px;justify-content:center}",
      "#ao2 .blx-kutu{max-width:min(92%,440px);max-height:92%;overflow:auto;padding:14px 18px;border-radius:18px;background:linear-gradient(180deg,#1d140b,#090604);border:2px solid #e0a93a;box-shadow:0 0 24px #ffb84a44;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center}#ao2 .blx-kutu.blx-genis{max-width:min(94%,620px)}",
      "#ao2 .blx-kutu b{font:800 22px Georgia,'Times New Roman',serif;color:#ffd36a}#ao2 .blx-kutu p{margin:0;font-weight:700;color:#f1e4c8;font-size:13px}#ao2 .blx-kutu p.blx-k{font-weight:600;color:#c9b58e;font-size:12px}#ao2 .blx-kutu .ds{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}#ao2 .blx-kutu .o4-btn{min-width:110px;padding:10px 14px;font-size:15px}#ao2 .blx-kutu .o4-btn.gri{background:#2a1d10;border:1px solid #8a6420;box-shadow:0 4px 0 #120b04}",
      "#ao2 .blx-cu{min-width:84px;padding:10px 12px;border-radius:12px;border:2px solid #ffffff33;color:#fff;font-weight:900}#ao2 .blx-cu.on{border-color:#ffd34d;box-shadow:0 0 10px #ffd34d88}",
      "#ao2 .blx-ist{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}#ao2 .blx-ist button{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border-radius:12px;border:1.5px solid #ffffff1f;background:#0e0a06;color:#f3e3bf;font:800 12px system-ui,Roboto,sans-serif;text-align:left}#ao2 .blx-ist button.on{border-color:#ffd34d;box-shadow:0 0 12px #ffd34d77;background:#2a1c0a}#ao2 .blx-ist canvas{width:100%;height:22px;display:block}",
      // Mangala (sahip 2026-12-18 görseli "birebir böyle olsun": assets/mangala/zemin.webp 1870x841, taşlar/yazılar üstüne çizilir)
      "#ao2.mgx{background:#0a0b12 url(assets/mangala/zemin.webp) center/cover;overflow:hidden;padding:0}#ao2.mgx::before{content:\"\";position:absolute;inset:0;background:inherit;filter:blur(18px) brightness(.5);transform:scale(1.1)}",
      "#ao2.mgx .h{display:none}#ao2.mgx .g{position:relative;padding:0;overflow:hidden;justify-content:center;align-items:center}",
      "#ao2 .mgx-k{--w:min(calc(100vw - env(safe-area-inset-left) - env(safe-area-inset-right)),calc((100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)) * 2.2235));position:relative;width:var(--w);aspect-ratio:1870/841;flex:none;background:url(assets/mangala/zemin.webp) 0 0/100% 100%;container-type:inline-size;font-family:Georgia,\"Times New Roman\",serif;color:#fff}",
      "#ao2 .mgx-k>*{position:absolute}#ao2 .mgx-h{border:0;padding:0;background:transparent;border-radius:50%;cursor:pointer;-webkit-tap-highlight-color:transparent}#ao2 .mgx-h:active{background:#ffffff22;box-shadow:0 0 0 2px #ffd34d88}",
      "#ao2 .mgx-ad{display:flex;align-items:center;justify-content:center;font:700 2.2cqw/1 Georgia,serif;text-align:center;text-shadow:0 .12cqw .18cqw #000;white-space:normal;overflow-wrap:anywhere;overflow:hidden;pointer-events:none;border-radius:.55cqw;background:linear-gradient(#6c241d,#351109);padding:0 .35cqw}#ao2 .mgx-ad.mgx-blue{background:linear-gradient(#234d82,#152744)}#ao2 .mgx-ad.uz{letter-spacing:0}",
      "#ao2 .mgx-say{display:flex;align-items:center;justify-content:center;font:700 2.95cqw/1 Georgia,\"Times New Roman\",serif;color:#f6b52a;background:linear-gradient(180deg,#fff0a6 10%,#f7c13a 50%,#c47806 90%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 .14cqw .1cqw #000c);pointer-events:none}",
      "#ao2 .mgx-isik{pointer-events:none;border-radius:1.3cqw;opacity:0;transition:opacity .25s}#ao2 .mgx-isik.sira{opacity:1;animation:mgxIsik 1.6s ease-in-out infinite;box-shadow:0 0 1.3cqw #ffd34dcc,inset 0 0 .9cqw #ffd34d66}@keyframes mgxIsik{50%{opacity:.4}}",
      "#ao2 .mgx-s1{display:flex;align-items:center;justify-content:center;font:700 2.05cqw/1 Georgia,serif;color:#f7ead0;text-shadow:0 .14cqw .2cqw #000;white-space:nowrap;pointer-events:none;border:.15cqw solid #c6a360;border-radius:1.1cqw;background:linear-gradient(#133b4a,#061a24);padding:0 .6cqw;overflow:hidden}",
      "#ao2 .mgx-s2{display:flex;align-items:center;justify-content:center;font:400 1.62cqw/1.1 Georgia,\"Times New Roman\",serif;color:#f4efe6;text-align:center;text-shadow:0 .12cqw .2cqw #000;white-space:normal;overflow:hidden;pointer-events:none}",
      "#ao2 .mgx-q{border:0;padding:0;margin:0;background:transparent;border-radius:50%;-webkit-tap-highlight-color:transparent;transition:box-shadow .2s}#ao2 .mgx-q.oy{cursor:pointer;animation:mgxOy 1.5s ease-in-out infinite}@keyframes mgxOy{50%{box-shadow:0 0 0 .18cqw #ffd34dcc,0 0 1.2cqw #ffd34d99}}",
      "#ao2 .mgx-q.son{animation:mgxSon .7s}@keyframes mgxSon{40%{box-shadow:0 0 0 .2cqw #fff8,0 0 1.6cqw #ffe9a8}}#ao2 .mgx-q:active.oy{filter:brightness(1.25)}#ao2 .mgx-q:disabled{opacity:1;cursor:default}",
      "#ao2 .mgx-t{position:absolute;width:var(--s);aspect-ratio:1/.9;margin:calc(var(--s) * -.45) 0 0 calc(var(--s) * -.5);border-radius:50%;background:radial-gradient(ellipse at 36% 28%,#fffdf8 0 9%,#f7e2cf 26%,#e8bf9e 62%,#b98560 92%);box-shadow:0 .14cqw .22cqw #0009,inset -.12cqw -.18cqw .3cqw #8a5a3a66;pointer-events:none}",
      "#ao2 .mgx-n{position:absolute;left:50%;transform:translate(-50%,-50%);min-width:1.7cqw;padding:.12cqw .4cqw;border-radius:.8cqw;background:#1b0f06e6;border:.1cqw solid #d9a441;color:#ffd56a;font:800 .95cqw/1 system-ui,Roboto,sans-serif;text-align:center;pointer-events:none}",
      "#ao2 .mgx-q.al{box-shadow:0 0 0 .2cqw #ffd34d,0 0 1.6cqw #ffd34dcc}#ao2 .mgx-q.dus,#ao2 .mgx-hz.dus{box-shadow:0 0 0 .14cqw #fff9,0 0 1.2cqw #ffe9a8aa}#ao2 .dus .mgx-t:last-of-type{animation:mgxDus .26s ease-out}@keyframes mgxDus{0%{transform:translateY(-1.8cqw) scale(1.3);opacity:.2}70%{transform:translateY(.15cqw)}100%{transform:none;opacity:1}}",
      "#ao2 .mgx-hz{pointer-events:none;border-radius:40%}#ao2 .mgx-hz i{position:absolute}#ao2 .mgx-hn{top:-.6cqw}",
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
    t.boyut = function () { var r = kap.getBoundingClientRect(); t.w = Math.max(1, r.width); t.h = Math.max(1, r.height); var d = id === "bilardo" ? Math.min(3, W.devicePixelRatio || 1, Math.sqrt(2300000/(t.w*t.h))) : Math.min(2, W.devicePixelRatio || 1); t.dpr=d; cv.width = Math.round(t.w * d); cv.height = Math.round(t.h * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    t.boyut();
    return t;
  }
  function katman(kap, html) { var k = kap.querySelector(".o4-kat"); if (k) k.remove(); if (!html) return; k = document.createElement("div"); k.className = "o4-kat"; k.innerHTML = html; kap.appendChild(k); }

  // ================================================================== KULE ZIPLA arayüzü
  var kz = null;
  var KZ_SP = 120, KZ_G = 2300, KZ_ZIP = 820, KZ_TOP = 13;
  // Zorluk (sahip 2026-12-19): zorluk.js; yoksa Orta
  function ZR(k, a) { return W.ArenaZorluk ? W.ArenaZorluk.k(k, a) : a[1]; }
  function ZS(k) { return !!(W.ArenaZorluk && W.ArenaZorluk.sapma(k)); }
  function kzYeni(sev) {
    sev = sev || oku("arena_kz_sev", 1);
    if (yrAktif("kuleZipla")) sev = yr.sev || 1;
    var orj = Math.random, kat0;
    if (yrAktif("kuleZipla")) Math.random = yr.rnd;   // yarışta herkese aynı kule
    try { kat0 = KZ.seviye(sev, yrAktif("kuleZipla") ? 1 : ZR("kuleZipla", [.76, 1, 1.22, 1.42])); } finally { Math.random = orj; }
    var katlar = kat0.map(function (d, i) { return { y: i * KZ_SP, d: d, kir: 0, iz: [] }; });
    kz = kz || {};
    var t = kz.t;
    kz = { t: t, sev: sev, katlar: katlar, rot: Math.PI / 2 - (Math.PI * 2 / 12) * (katlar[0].d.indexOf(1) + .5), by: -KZ_TOP - 40, vy: 0, cam: -170, puan: kz.puan && kz.devam ? kz.puan : 0, gecis: 0, durum: "bekle", en: oku("arena_kz_en", 0), parca: [], son: 0 };
  }
  function kzBasla() {
    var t = tuvalKur("kuleZipla", '<div class="o4-ust"><span id="kzSev">Seviye 1</span><span id="kzPuan">0</span><span id="kzEn">En iyi 0</span></div>');
    kz.t = t; kzBilgi();
    // Ortak lobiden gelen Hemen Oyna / oda başlangıcı tek açılış komutudur.
    kz.durum = "oyun";
    var son = null;
    t.cv.addEventListener("pointerdown", function (e) { son = e.clientX; try { t.cv.setPointerCapture(e.pointerId); } catch (x) {} if (kz.durum === "bekle" && !t.kap.querySelector(".o4-kat")) kz.durum = "oyun"; });
    t.cv.addEventListener("pointermove", function (e) { if (son == null) return; kz.rot -= (e.clientX - son) * 0.012; son = e.clientX; });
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
  A.ekle("kuleZipla", { ad: "Helix Drop", alt: "Kuleyi döndür, boşluktan düş, kırmızıdan kaç" }, function () { kz = null; kzYeni(); kzBasla(); }, function (a) {
    if (a === "kzTekrar" && yrAktif("kuleZipla")) return;
    if (a === "kzBasla") { katman(kz.t.kap, ""); kz.durum = "oyun"; return; }
    if (a === "kzTekrar") { var t = kz.t; kzYeni(kz.sev); kz.t = t; kz.puan = 0; kzBilgi(); katman(t.kap, ""); kz.durum = "oyun"; return; }
    if (a === "kzSonraki") { var t2 = kz.t, p = kz.puan; kzYeni(kz.sev + 1); kz.t = t2; kz.puan = p; kzBilgi(); katman(t2.kap, ""); kz.durum = "oyun"; }
  });

  // ================================================================== RENK YOLU arayüzü
  // Own clean dark grid; two equal endpoints, touch-first drawing, and Turkish controls.
  var RY_RENK = ["#2f6bff", "#ff4054", "#ffd342", "#17d777", "#ff8b36", "#b771ff"];
  var RY_ICON={
    back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m6-6-6 6 6 6"/></svg>',
    gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m10 3-.7 2.4-2 .9-2.3-1.1-2 3.5 1.9 1.5v2.6L3 14.3l2 3.5 2.3-1.1 2 .9.7 2.4h4l.7-2.4 2-.9 2.3 1.1 2-3.5-1.9-1.5v-2.6L21 8.8l-2-3.5-2.3 1.1-2-.9L14 3Z"/><circle cx="12" cy="11.5" r="2.8"/></svg>',
    undo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h6M4 11l4-4M4 11c3-5 11-5 14 0 3 5-1 9-6 9"/></svg>',
    reset:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10a8 8 0 0 0-14-5L3 8m0-5v5h5m-4 6a8 8 0 0 0 14 5l3-3m0 5v-5h-5"/></svg>',
    hint:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6m-5 3h4M8 15a6 6 0 1 1 8 0c-1 .8-1 1.5-1 2H9c0-.5 0-1.2-1-2Z"/><path d="M12 1v1M3 5l1 1m16 0 1-1M1 11h1m20 0h1"/></svg>'
  };
  var ry = null;
  function ryKopya(y){return y.map(function(p){return p.slice();});}
  function ryYon(u,y){return y[0]===u[0]?u[1]:u[0];}
  function ryBagli(k){var y=ry.yol[k],u=ry.b.uclar[k];return y.length>1&&y[y.length-1]===ryYon(u,y);}
  function ryDuzelt(){
    // Completed routes are canonical for the original solver/race protocol.
    ry.yol.forEach(function(y,k){if(ryBagli(k)&&y[0]===ry.b.uclar[k][1])y.reverse();});
  }
  function ryYeni(sev) {
    var yar=yrAktif("renkYolu"), kayit=Number(oku("arena_ry_sev",1));
    kayit=Number.isSafeInteger(kayit)&&kayit>0?kayit:1;
    sev=sev || (yar?1:kayit);
    var tamam=!yar && kayit>RY.KAMPANYA && sev>RY.KAMPANYA;
    if(!yar)sev=RY.seviyeSayisi(sev);
    var b=yar?RY.uret(sev,yr.rnd):RY.kampanya(sev);
    var yollar=b.uclar.map(function(u){return [u[0]];});
    var once=yar?null:oku("arena_ry_campaign_paths_v1",null),gecerli=once&&once.sev===sev&&RY.kampanyaYollarGecerli(b,once.yol);
    if(gecerli){yollar=once.yol;tamam=false;}
    else if(tamam)yollar=b.cozum.map(function(y){return y.slice();});
    var rekorlar=yar?{}:oku("arena_ry_best_v1",{})||{},en=Number(rekorlar[sev]),hamle=gecerli?Number(once.hamle):0;
    ry={sev:sev,b:b,yol:yollar,ip:oku("arena_ry_ip",3),bitti:tamam,cizen:-1,pid:null,
      hamle:Number.isSafeInteger(hamle)&&hamle>=0?hamle:0,rekor:Number.isSafeInteger(en)&&en>0?en:null,
      geri:[],once:null,ayar:false,etiket:!yar&&oku("arena_ry_labels_v1",false)===true};
    ryDuzelt();
  }
  function ryKaydet() {
    if(!ry||yrAktif("renkYolu"))return;
    if(!ry.bitti && RY.kampanyaYollarGecerli(ry.b,ry.yol))yaz("arena_ry_campaign_paths_v1",{sev:ry.sev,yol:ry.yol,hamle:ry.hamle});
  }
  function ryTamamla() {
    ry.bitti=true;ry.cizen=-1;ry.pid=null;
    if(yrAktif("renkYolu")){
      var y=yr;y.cozulen=(y.cozulen|0)+1;y.api.ilerle(y.cozulen);
      setTimeout(function(){if(aktif("renkYolu")&&yr===y){ryYeni(ry.sev+1);ryCiz();}},450);
      return;
    }
    if(ry.hamle>0&&(!ry.rekor||ry.hamle<ry.rekor)){
      ry.rekor=ry.hamle;var en=oku("arena_ry_best_v1",{})||{};en[ry.sev]=ry.rekor;yaz("arena_ry_best_v1",en);
    }
    var kayit=Number(oku("arena_ry_sev",1));
    var n=Math.max(ry.sev+1,Number.isSafeInteger(kayit)&&kayit>0?kayit:1);
    yaz("arena_ry_sev",n);yaz("arena_ry_campaign_paths_v1",null);
    setTimeout(function(){if(aktif("renkYolu"))ryCiz();},190);
  }
  function ryHucreRenk(h) { for (var k = 0; k < ry.yol.length; k++) if (ry.yol[k].indexOf(h) >= 0) return k; return -1; }
  function ryHafiza(){return {yol:ryKopya(ry.yol),hamle:ry.hamle};}
  function ryHamleKaydet(once){
    if(!once||JSON.stringify(once.yol)===JSON.stringify(ry.yol))return;
    ry.geri.push(once);if(ry.geri.length>64)ry.geri.shift();ry.hamle++;
  }
  function rySayac(){
    var root=kok(),bagli=0,n=0;if(!root)return;
    ry.yol.forEach(function(y,k){if(ryBagli(k))bagli++;if(y.length>1)n+=y.length;});
    var x=root.querySelector("#ryFlow"),h=root.querySelector("#ryMoves"),e=root.querySelector("#ryBest"),f=root.querySelector("#ryFill"),g=root.querySelector("[data-a=ryUndo]");
    if(x)x.textContent=bagli+"/"+ry.b.uclar.length;if(h)h.textContent=ry.hamle;if(e)e.textContent=ry.rekor||"—";
    if(f)f.textContent="%"+Math.min(100,Math.floor(100*n/ry.b.hucre.length));if(g)g.disabled=!ry.geri.length||ry.bitti;
  }
  var ryBoyutIzle=null;
  function ryCiz() {
    var b=ry.b,R=b.R,C=b.C,yar=yrAktif("renkYolu"),son=!yar&&ry.sev===RY.KAMPANYA;
    var ust='<div class="ry-head"><button class="ry-round" data-a="kapat" aria-label="Geri">'+RY_ICON.back+'</button><div class="ry-level"><span>Seviye '+ry.sev+(yar?'':' / '+RY.KAMPANYA)+'</span><small>'+C+'×'+R+'</small></div><button class="ry-round" data-a="ryAyar" aria-label="Oyun seçenekleri">'+RY_ICON.gear+'</button></div>';
    var board='<div class="ry-stage"><div class="ry-boardwrap"><div class="ry-stats"><span>Bağ: <b id="ryFlow">0/0</b></span><span>Hamle: <b id="ryMoves">0</b></span><span>Rekor: <b id="ryBest">—</b></span><span>Doluluk: <b id="ryFill">%0</b></span></div><div class="ry-tah" id="ryTah" role="application" aria-label="Renkleri birbirine bağla"></div></div></div>';
    var foot='<div class="ry-note">'+(yar?'Yarışta tamamlanan: '+(yr.cozulen|0):'Aynı renkleri bağla, bütün kareleri doldur.')+'</div><div class="ry-foot"><button class="ry-tool" data-a="ryUndo" aria-label="Geri al"><span class="ry-round">'+RY_ICON.undo+'</span><span>Geri al</span></button>'+
      (yar?'<span></span>':'<button class="ry-tool" data-a="ryIpucu" aria-label="İpucu"'+(ry.ip<=0||ry.bitti?' disabled':'')+'><span class="ry-round ry-hintIcon">'+RY_ICON.hint+'<i class="ry-hintCount">'+ry.ip+'</i></span><span>İpucu</span></button>')+
      '<button class="ry-tool ry-restart" data-a="ryBas" aria-label="Yeniden başlat"><span class="ry-round">'+RY_ICON.reset+'</span><span>Yenile</span></button></div>';
    var kat="";
    if(ry.ayar)kat='<div class="ry-overlay"><div class="ry-panel" role="dialog" aria-modal="true"><h3>Oyun seçenekleri<button class="ry-close" data-a="ryAyarKapat" aria-label="Kapat">×</button></h3><p>Bir renk noktasından diğerine sürükle. Yollar kesişmez ve bütün kareler dolmalı.</p><button class="ry-option" data-a="ryEtiket">Renk harfleri: '+(ry.etiket?'Açık':'Kapalı')+'</button><button class="ry-option" data-a="ryAyarKapat">Devam et</button></div></div>';
    else if(ry.bitti&&!yar)kat='<div class="ry-overlay"><div class="ry-panel" role="dialog" aria-modal="true"><h3>'+(son?'1000 BÖLÜM TAMAMLANDI!':'Bölüm tamamlandı!')+'</h3><p>'+(ry.hamle>0?'Bu bölümü <b>'+ry.hamle+' hamlede</b> bitirdin.':'İlerlemen kaydedildi.')+(ry.rekor?'<br>En iyi: '+ry.rekor+' hamle':'')+'</p><button class="ry-next" data-a="'+(son?'ryBas':'rySon')+'">'+(son?'Son bölümü tekrar oyna':'Sonraki seviye')+'</button></div></div>';
    A.ciz(ust+board+foot+kat);
    var root=kok();root.classList.add("ryx");
    var stage=root.querySelector(".ry-stage"),tah=root.querySelector("#ryTah"),wrap=root.querySelector(".ry-boardwrap");
    if(ryBoyutIzle){ryBoyutIzle.disconnect();ryBoyutIzle=null;}
    function boyut(){
      if(!tah.isConnected||!aktif("renkYolu"))return;
      var u=Math.max(1,Math.floor(Math.min((stage.clientWidth-2)/C,(stage.clientHeight-34)/R)));
      if(tah.dataset.u===String(u))return;
      tah.dataset.u=String(u);tah.style.width=u*C+"px";tah.style.height=u*R+"px";wrap.style.width=u*C+"px";ry.u=u;
      var h="";
      b.hucre.forEach(function(x){h+='<div class="ry-h" data-h="'+x+'" style="left:'+((x%C)*u)+'px;top:'+(Math.floor(x/C)*u)+'px;width:'+u+'px;height:'+u+'px"></div>';});
      tah.innerHTML=h+"<svg></svg>";ryYolCiz();
    }
    boyut();
    if(typeof ResizeObserver!=="undefined"){ryBoyutIzle=new ResizeObserver(boyut);ryBoyutIzle.observe(stage);}
    tah.addEventListener("pointerdown",ryBas);tah.addEventListener("pointermove",ryHareket);
    tah.addEventListener("pointerup",ryBirak);tah.addEventListener("pointercancel",ryBirak);tah.addEventListener("lostpointercapture",ryBirak);
    rySayac();
  }
  function ryYolCiz() {
    var tah=kok().querySelector("#ryTah");if(!tah)return;
    var u=ry.u,C=ry.b.C,s="",uc="";
    function m(x){return [(x%C+.5)*u,(Math.floor(x/C)+.5)*u];}
    tah.querySelectorAll(".ry-h").forEach(function(el){
      var k=ryHucreRenk(Number(el.dataset.h));
      el.style.background=k>=0&&ry.yol[k].length>1?RY_RENK[k%RY_RENK.length]+(ryBagli(k)?"36":"2a"):"#070b0c";
    });
    ry.yol.forEach(function(y,k){
      var r=RY_RENK[k%RY_RENK.length];
      if(y.length>1)s+='<polyline points="'+y.map(function(x){return m(x).join(",");}).join(" ")+'" fill="none" stroke="'+r+'" stroke-width="'+u*.39+'" stroke-linecap="round" stroke-linejoin="round"/>';
      if(ry.cizen===k){var z=m(y[y.length-1]);s+='<circle cx="'+z[0]+'" cy="'+z[1]+'" r="'+u*.48+'" fill="'+r+'" opacity=".22"/>';}
      ry.b.uclar[k].forEach(function(h){var a=m(h);uc+='<circle cx="'+a[0]+'" cy="'+a[1]+'" r="'+u*.33+'" fill="'+r+'"/>';if(ry.etiket)uc+='<text x="'+a[0]+'" y="'+(a[1]+u*.065)+'" text-anchor="middle" fill="#081013" font-family="system-ui,sans-serif" font-weight="900" font-size="'+u*.24+'">'+String.fromCharCode(65+k)+'</text>';});
    });
    tah.querySelector("svg").innerHTML=s+uc;rySayac();
  }
  function ryNokta(e){var tah=kok().querySelector("#ryTah"),r=tah.getBoundingClientRect(),c=Math.floor((e.clientX-r.left)/ry.u),rr=Math.floor((e.clientY-r.top)/ry.u);if(c<0||rr<0||c>=ry.b.C||rr>=ry.b.R)return -1;var h=rr*ry.b.C+c;return ry.b.hucre.indexOf(h)>=0?h:-1;}
  function ryBas(e){
    if(ry.bitti||ry.ayar||ry.cizen>=0)return;var h=ryNokta(e);if(h<0)return;
    var k=-1,uc=false;ry.b.uclar.forEach(function(u,j){if(u[0]===h||u[1]===h){k=j;uc=true;}});
    if(k<0)k=ryHucreRenk(h);if(k<0)return;
    ry.once=ryHafiza();ry.pid=e.pointerId;
    if(uc)ry.yol[k]=[h];else ry.yol[k]=ry.yol[k].slice(0,ry.yol[k].indexOf(h)+1);
    ry.cizen=k;try{e.currentTarget.setPointerCapture(e.pointerId);}catch(x){}ryYolCiz();
  }
  function ryAdim(h){
    var k=ry.cizen,y=ry.yol[k],son=y[y.length-1];if(h===son)return true;
    if(RY.komsu(son,ry.b.R,ry.b.C).indexOf(h)<0||ry.b.hucre.indexOf(h)<0)return false;
    var i=y.indexOf(h);if(i>=0){ry.yol[k]=y.slice(0,i+1);return true;}
    if(ryBagli(k))return false;
    for(var j=0;j<ry.b.uclar.length;j++)if(j!==k&&(ry.b.uclar[j][0]===h||ry.b.uclar[j][1]===h))return false;
    var o=ryHucreRenk(h);
    if(o>=0&&o!==k){var oy=ry.yol[o],bas=oy[0];ry.yol[o]=oy.slice(0,oy.indexOf(h));if(!ry.yol[o].length)ry.yol[o]=[bas];}
    y.push(h);return true;
  }
  function ryHareket(e){
    if(ry.cizen<0||e.pointerId!==ry.pid)return;
    var h=ryNokta(e);if(h<0)return;
    var y=ry.yol[ry.cizen],son=y[y.length-1],C=ry.b.C,adim=0;
    if(h===son)return;
    if(Math.floor(h/C)===Math.floor(son/C))adim=h>son?1:-1;
    else if(h%C===son%C)adim=h>son?C:-C;
    if(adim){for(var q=son+adim;q!==h+adim;q+=adim){if(!ryAdim(q))break;}}
    else if(!ryAdim(h))return;
    ryYolCiz();
  }
  function ryBirak(e){
    if(ry.cizen<0||(e&&e.pointerId!==ry.pid))return;
    ry.cizen=-1;ry.pid=null;ryDuzelt();ryHamleKaydet(ry.once);ry.once=null;ryYolCiz();
    if(RY.bitti(ry.b,ry.yol))ryTamamla();else ryKaydet();
  }
  A.ekle("renkYolu",{ad:"Renk Yolu",alt:"Aynı renkleri bağla, her kare dolsun"},function(){ryYeni();ryCiz();},function(a){
    if(a==="ryAyar"){if(!ry.bitti){ry.ayar=true;ryCiz();}return;}
    if(a==="ryAyarKapat"){ry.ayar=false;ryCiz();return;}
    if(a==="ryEtiket"){ry.etiket=!ry.etiket;if(!yrAktif("renkYolu"))yaz("arena_ry_labels_v1",ry.etiket);ryCiz();return;}
    if(a==="ryUndo"){if(ry.bitti||!ry.geri.length)return;var g=ry.geri.pop();ry.yol=g.yol;ry.hamle=g.hamle;ryKaydet();ryCiz();return;}
    if(a==="ryBas"){ry.yol=ry.b.uclar.map(function(u){return [u[0]];});ry.bitti=false;ry.cizen=-1;ry.pid=null;ry.hamle=0;ry.geri=[];ry.once=null;ry.ayar=false;ryKaydet();ryCiz();return;}
    if(a==="rySon"&&!yrAktif("renkYolu")){if(!ry.bitti||ry.sev>=RY.KAMPANYA)return;ryYeni(ry.sev+1);ryCiz();return;}
    if(a==="ryIpucu"){
      if(ry.bitti||ry.ip<=0||yrAktif("renkYolu"))return;
      var k=-1;for(var j=0;j<ry.yol.length;j++)if(ry.yol[j].join()!==ry.b.cozum[j].join()){k=j;break;}if(k<0)return;
      var once=ryHafiza();ry.ip--;yaz("arena_ry_ip",ry.ip);
      ry.b.cozum[k].forEach(function(h){var o=ryHucreRenk(h);if(o>=0&&o!==k)ry.yol[o]=ry.yol[o].slice(0,Math.max(1,ry.yol[o].indexOf(h)));});
      ry.yol[k]=ry.b.cozum[k].slice();ryDuzelt();ryHamleKaydet(once);
      if(RY.bitti(ry.b,ry.yol))ryTamamla();else ryKaydet();ryCiz();
    }
  });

  // ================================================================== KART PARTİSİ arayüzü
  var KP_AD = ["Sen", "Bot Ela", "Bot Can", "Bot Mert"], KP_RENK_AD = { k: "Kırmızı", s: "Sarı", y: "Yeşil", m: "Mavi" }, KP_RENK = { k: "#e8453c", s: "#f5b82e", y: "#3fae4f", m: "#2f7be5" };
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
      if (i >= 0 && ZS("kartParti")) { var uy = []; el.forEach(function (x, j) { if (KP.uyar(x, kpUst(), kp.renk)) uy.push(j); }); if (uy.length) i = uy[Math.floor(Math.random() * uy.length)]; }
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
  function blAltinGr(c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "#fff1b8"); g.addColorStop(0.35, "#f6c443"); g.addColorStop(0.65, "#b77a12"); g.addColorStop(1, "#ffe08a"); return g; }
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
      skor: oku("arena_bl_skor", [0, 0]), bitti: false, dusen: [], anim: [], rail: {}, railStart: 0, cepGoruldu: {}, input: "", yon: {}, cuha: (oku("arena_bl_cuha", 0) | 0) % BL_CUHA.length, ses: oku("arena_bl_ses", 1) !== 0,
      isteka: Math.max(0, Math.min(BL_ISTEKA.length - 1, oku("arena_bl_isteka", 0) | 0)), acc: 0 };
    blNisanBaslat();
  }
  function blBenimAd() { try { var f = W.firebase, u = f && f.auth && f.auth().currentUser; if (u && u.displayName) return u.displayName; } catch (e) {} return "Sen"; }
  function blRenk(n) { return n === 0 ? "b" : n === 8 ? "s" : n < 8 ? "k" : "m"; }
  function blGrupAd(g) { return g === "k" ? "Düz renkli toplar" : "Çizgili toplar"; }
  // ---- ekran ↔ fizik
  function blE(x, y) { return { X: BL_H - y, Y: x }; }
  function blF(X, Y) { return { x: Y, y: BL_H - X }; }
  // Yerleşim: sahibin görseli (assets/bilardo/zemin.webp, 2400x1080) ekrana sığdırılır; masa, toplar ve yazılar görselin
  // koordinatlarına göre üstüne çizilir. Görselde çuha (bant burunları arası) x 430..1977, y 250..937.
  var BLG = { W: 2400, H: 1080, fx0: 430, fx1: 1977, fy0: 250, fy1: 937,
    cep: [[408, 225], [1200, 214], [1992, 225], [408, 948], [1200, 960], [1988, 948]],
    menu: [162, 87, 63], falso: [2241, 87, 63], falsoTop: [2241, 88, 35], stand: [30, 515, 280, 525],
    kapsul: [[357, 57, 330, 66], [1714, 57, 330, 66]], puan: [[705, 50, 118, 65], [1576, 50, 120, 65]], ad: [[648, 30], [1772, 30]],
    avatar: [[837, 15, 146, 130], [1417, 15, 145, 130]], plaka: [1062, 38, 276, 92],
    boru: [2145, 380, 945, 38], guc: [265, 300, 600, 48] };
  var blZemin = null;
  function blZeminYukle() {
    if (blZemin) return; blZemin = new Image(); blZemin.decoding = "async";
    blZemin.onload = function () { blZemin.hazir = true; if (bl) bl.masaKey = ""; };
    blZemin.src = "assets/bilardo/zemin.webp";
  }
  function blDuzen() {
    var w = bl.t.w, h = bl.t.h, k = Math.min(w / BLG.W, h / BLG.H), gx = (w - BLG.W * k) / 2, gy = (h - BLG.H * k) / 2;
    var s = (BLG.fx1 - BLG.fx0) * k / BL_H;
    var g = function (x, y) { return { x: gx + x * k, y: gy + y * k }; };
    var st = BLG.stand, sp = g(st[0], st[1]);
    return { k: k, gx: gx, gy: gy, g: g, s: s, x: gx + BLG.fx0 * k, y: gy + BLG.fy0 * k, hud: gy + 150 * k, mx: gx + 345 * k,
      stand: { x: sp.x, y: sp.y, w: st[2] * k, h: st[3] * k } };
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
  // ---- zemin (yalnız boyut / çuha değişince yeniden çizilir)
  function blMasaAnahtar() { var t = bl.t; return t.w + "x" + t.h + ":" + t.dpr + ":" + (blZemin && blZemin.hazir ? 1 : 0); }
  function blMasaCiz() {
    var t = bl.t, o = bl.d, dpr = t.dpr, cv = bl.masaCv || (bl.masaCv = document.createElement("canvas"));
    cv.width = Math.round(t.w * dpr); cv.height = Math.round(t.h * dpr);
    var c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var w = t.w, h = t.h, k = o.k;
    c.fillStyle = "#050302"; c.fillRect(0, 0, w, h);
    if (blZemin && blZemin.hazir) {
      // kenar boşlukları görselin bulanık, karartılmış hâliyle dolar
      if (o.gx > 1 || o.gy > 1) {
        var kk = Math.max(w / BLG.W, h / BLG.H);
        c.save(); c.filter = "blur(14px) brightness(0.45)"; c.drawImage(blZemin, (w - BLG.W * kk) / 2, (h - BLG.H * kk) / 2, BLG.W * kk, BLG.H * kk); c.restore(); c.filter = "none";
      }
      c.drawImage(blZemin, o.gx, o.gy, BLG.W * k, BLG.H * k);
    } else {
      var g0 = o.g(BLG.fx0, BLG.fy0), g1 = o.g(BLG.fx1, BLG.fy1);
      c.fillStyle = "#5a2808"; c.fillRect(g0.x - 40 * k, g0.y - 40 * k, g1.x - g0.x + 80 * k, g1.y - g0.y + 80 * k);
      c.fillStyle = "#b81010"; c.fillRect(g0.x, g0.y, g1.x - g0.x, g1.y - g0.y);
    }
    bl.cepE = BLG.cep.map(function (p) { return o.g(p[0], p[1]); });
    bl.masaKey = blMasaAnahtar();
  }
  // HTML düğmeleri (menü, vuruş noktası) görseldeki yerlerinin üstüne oturur
  function blDugmeler() {
    var r = kok(), o = bl.d; if (!r || !o) return;
    [[".blx-menu", BLG.menu], [".blx-falso", BLG.falso]].forEach(function (q) {
      var b = r.querySelector(q[0]); if (!b) return; var p = o.g(q[1][0], q[1][1]), rr = q[1][2] * o.k * 1.15;
      b.style.left = (p.x - rr) + "px"; b.style.top = (p.y - rr) + "px"; b.style.width = b.style.height = rr * 2 + "px";
    });
    // Kapatma, menü ile ilk skor kapsülü arasındaki boşlukta; oyun masasını veya mevcut ikonları oynatma.
    var geri = r.querySelector(".blx-back"); if (geri) {
      var p = o.g(296, 87), rr = 52 * o.k;
      geri.style.left = (p.x - rr) + "px"; geri.style.top = (p.y - rr) + "px";
      geri.style.width = geri.style.height = rr * 2 + "px"; geri.style.fontSize = Math.max(15, rr * 1.25) + "px";
    }
  }
  // ---- kurulum ve dokunma
  function blBasla() {
    blZeminYukle();
    var t = tuvalKur("bilardo", '<button class="blx-back" data-a="kapat" aria-label="Geri">←</button>' +
      '<button class="blx-b blx-menu" data-a="blAyar" aria-label="Menü"></button>' +
      '<button class="blx-b blx-falso" data-a="blFalso" aria-label="Vuruş noktası"></button>');
    var rk = kok(); if (rk) rk.classList.add("blx");
    bl.t = t;
    var mod = null, bas = null, pid = null, dragged = false, edgeSign = 1;
    t.cv.style.touchAction = "none";
    function nokta(e) { var r = t.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function sirada() { return !!(bl && bl.t === t && aktif("bilardo") && bl.durum === "nisan" && bl.sira === 0 && !bl.bitti && !bl.izle && !bl.top[0].cep && !bl.t.kap.querySelector(".blx-pen")); }
    function yakala(e) { try { t.cv.setPointerCapture(e.pointerId); } catch (_) {} }
    // Open the spin chooser on the button's own completed touch rather
    // than relying on a delayed compatibility click after a canvas gesture.
    // Keyboard/gamepad clicks still use the existing action handler.
    var spinBtn=t.kap.querySelector(".blx-falso"),spinTap=null;
    spinBtn.addEventListener("pointerdown",function(e){if(e.isPrimary===false||!sirada())return;spinTap={pid:e.pointerId,x:e.clientX,y:e.clientY};});
    spinBtn.addEventListener("pointercancel",function(){spinTap=null;});
    spinBtn.addEventListener("pointerup",function(e){var a=spinTap;spinTap=null;if(!a||a.pid!==e.pointerId||Math.hypot(e.clientX-a.x,e.clientY-a.y)>16||!sirada())return;if(e.cancelable)e.preventDefault();e.stopPropagation();blFalsoPanel();});
    function modYaz(v) { mod = v; if (bl && bl.t === t) bl.input = v || ""; }
    function temizle() { var eskiPid = pid; pid = null; modYaz(null); dragged = false; if (eskiPid !== null) try { if (t.cv.hasPointerCapture(eskiPid)) t.cv.releasePointerCapture(eskiPid); } catch (_) {} }
    // Left meter owns its own broad hit-zone; the cue pull remains available.
    function metrede(p) { var d = bl.d, a = d.g(BLG.guc[0], BLG.guc[1]), m = Math.max(24, 74 * d.k); return Math.abs(p.x-a.x) <= m && p.y >= a.y-m && p.y <= a.y+BLG.guc[2]*d.k+m; }
    // The right-hand margin, including the very last visible pixel, is a
    // dedicated steering surface, never a power trigger. Choose the side of
    // the current cue once for this gesture; crossing angles cannot flip it.
    function sagKenar(p,d){return p.x>=d.x+BL_H*d.s+Math.max(2,BL_R*d.s*.6)||p.x>=t.w-Math.max(22,t.w*.035);}
    function kenarNisan(p,ilk){
      var q=blFizige(p.x,p.y),b=bl.top[0],dx=q.x-b.x,dy=q.y-b.y,len=Math.hypot(dx,dy);
      if(len<BL_R*.8)return;
      if(ilk)edgeSign=bl.aim&&dx*bl.aim.dx+dy*bl.aim.dy<0?-1:1;
      bl.aim={dx:edgeSign*dx/len,dy:edgeSign*dy/len};
    }
    function istekada(p) {
      if (!bl.aim) return false; var b = blEkrana(bl.top[0].x, bl.top[0].y), ux = bl.aim.dy, uy = -bl.aim.dx;
      var vx = p.x - b.x, vy = p.y - b.y, boy = vx * ux + vy * uy, yan = Math.abs(vx * -uy + vy * ux);
      return boy > BL_R * bl.d.s * 1.35 && boy < 880 * bl.d.s && yan < Math.max(12, BL_R * bl.d.s * 1.35);
    }
    function gucHesapla(p) {
      if (mod === "guc") return Math.max(0, Math.min(1, (p.y - bas.y) / (BLG.guc[2] * bl.d.k * 0.88)));
      var ux = bl.aim.dy, uy = -bl.aim.dx;
      return Math.max(0, Math.min(1, ((p.x - bas.x) * ux + (p.y - bas.y) * uy) / (190 * bl.d.s)));
    }
    t.cv.addEventListener("pointerdown", function (e) {
      if (pid !== null || e.isPrimary === false || (e.pointerType === "mouse" && e.button !== 0) || !bl || bl.t !== t || !bl.d) return;
      var p = nokta(e), d = bl.d, st = d.stand;
      if (sirada() && metrede(p)) { modYaz("guc"); bl.guc = 0; }
      else if (sirada() && sagKenar(p,d)) { modYaz("kenar"); kenarNisan(p,true); }
      else if (sirada() && istekada(p)) { modYaz("cek"); bl.guc = 0; }
      else if (p.x >= st.x && p.x <= st.x + st.w && p.y >= st.y && p.y <= st.y + st.h && bl.durum === "nisan") modYaz("stand");
      else if (sirada() && p.x >= d.x - BL_R*d.s*2 && p.x <= d.x+BL_H*d.s+BL_R*d.s*2 &&
               p.y >= d.y - BL_R*d.s*2 && p.y <= d.y+BL_W*d.s+BL_R*d.s*2) { modYaz("nisan"); blNisan(p, true); }
      else return;
      pid = e.pointerId; bas = p; dragged = false; yakala(e); if (e.cancelable) e.preventDefault();
    });
    t.cv.addEventListener("pointermove", function (e) {
      if (pid === null || e.pointerId !== pid || !mod || !bl || bl.t !== t) return;
      var p = nokta(e), seyahat = Math.hypot(p.x-bas.x,p.y-bas.y); if (seyahat > 3) dragged = true;
      if (mod === "stand") {
        if (sirada() && p.y - bas.y > 14) { modYaz("guc"); bl.guc = 0; bas = { x: p.x, y: p.y - 14 }; }
        return;
      }
      if (!sirada()) return;
      if (mod === "guc" || mod === "cek") bl.guc = gucHesapla(p);
      else if (mod === "kenar" && dragged) kenarNisan(p,false);
      else if (dragged) blNisan(p, false);
      if (e.cancelable) e.preventDefault();
    });
    function birak(e) {
      if (pid === null || e.pointerId !== pid || !mod) return;
      var eskiMod = mod, p = nokta(e), nisan = sirada(), g = 0;
      if (eskiMod === "stand" && !dragged && Math.hypot(p.x-bas.x,p.y-bas.y) < 14) { temizle(); if (bl && bl.t===t && bl.durum==="nisan") blIstekaPanel(); return; }
      if (nisan && (eskiMod === "guc" || eskiMod === "cek")) g = gucHesapla(p);
      if (nisan && eskiMod === "nisan" && dragged) blNisan(p,false);
      if (nisan && eskiMod === "kenar") kenarNisan(p,false);
      temizle();
      if (nisan && g >= 0.05 && bl.aim) {
        bl.guc = g; blAt(bl.aim.dx, bl.aim.dy, g, bl.falso[0], bl.falso[1], bl.on ? blOnVur : null);
      } else if (bl && bl.t === t && (eskiMod === "guc" || eskiMod === "cek")) bl.guc = 0;
      if(e.cancelable)e.preventDefault();
    }
    function iptal(e) { if (pid === null || (e && e.pointerId !== undefined && e.pointerId !== pid)) return; temizle(); if (bl && bl.t === t) bl.guc = 0; }
    t.cv.addEventListener("pointerup", birak); t.cv.addEventListener("pointercancel", iptal); t.cv.addEventListener("lostpointercapture", iptal);
    bl.son = 0;
    // Only this canvas owns this RAF chain. A rapid close/reopen cannot leave a second active physics loop.
    function kare(z) { if (bl && bl.t === t && aktif("bilardo") && document.contains(t.cv)) { blDongu(z); requestAnimationFrame(kare); } }
    requestAnimationFrame(kare);
  }
  // Nişan: dokunulan topa (yakınsa) tam ortasından, sürüklerken parmağın gösterdiği noktaya
  function blNisan(p, ilk) {
    var f = blFizige(p.x, p.y), b = bl.top[0];
    if (ilk) {
      var en = null;
      bl.top.forEach(function (x) { if (x.cep || !x.n) return; var d = Math.hypot(x.x - f.x, x.y - f.y); if (d < BL_R * 1.25 && (!en || d < en.d)) en = { d: d, x: x }; });
      if (en) f = { x: en.x.x, y: en.x.y };
    }
    var dx = f.x - b.x, dy = f.y - b.y, d = Math.hypot(dx, dy);
    if (d > BL_R * 0.8) bl.aim = { dx: dx / d, dy: dy / d };
  }
  function blNisanBaslat() {
    // ilk nişan: en yakın kendi topuna (yoksa herhangi bir topa)
    var b = bl.top[0]; if (b.cep) return; var en = null, g = bl.grup[0];
    bl.top.forEach(function (x) { if (x.cep || !x.n) return; if (g ? blRenk(x.n) !== g : x.n === 8) return; var d = Math.hypot(x.x - b.x, x.y - b.y); if (!en || d < en.d) en = { d: d, x: x }; });
    if (!en && g && !bl.top.some(function(x){return !x.cep && blRenk(x.n) === g;})) bl.top.forEach(function(x){if(!x.cep && x.n===8) en={d:Math.hypot(x.x-b.x,x.y-b.y),x:x};});
    if (!en) bl.top.forEach(function (x) { if (x.cep || !x.n) return; var d = Math.hypot(x.x - b.x, x.y - b.y); if (!en || d < en.d) en = { d: d, x: x }; });
    if (en && en.d > 0.001) bl.aim = { dx: (en.x.x - b.x) / en.d, dy: (en.x.y - b.y) / en.d }; else bl.aim = { dx: 0, dy: -1 };
  }
  // isteka vuruş canlandırması (geri çekilmiş isteka hızla öne gelir), sonra vuruş başlar
  function blAt(dx, dy, p, sx, sy, gonder) {
    if (!bl || bl.bitti || bl.durum !== "nisan") return;
    var mac = bl, L = Math.hypot(dx,dy); if (!isFinite(L) || L < 0.001) return; dx/=L; dy/=L;
    p = Math.max(0.05,Math.min(1,p)); sx = Math.round(BLF.sinir(sx)*100)/100; sy = Math.round(BLF.sinir(sy)*100)/100;
    bl.durum = "vurus"; bl.vurAnim = { t0: performance.now(), dx: dx, dy: dy, p: p, sx: sx, sy: sy };
    bl.falso = [0,0]; blFalsoGoster(); // next shot starts at center; current shot uses captured spin.
    setTimeout(function () {
      if (bl !== mac || !aktif("bilardo") || !document.contains(mac.t.cv) || bl.durum !== "vurus") return;
      bl.vurAnim = null; bl.guc = 0; blSes("vur", 200 + p * 900);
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
    if (Math.abs(bl.t.w - bl.t.kap.clientWidth) > .6 || Math.abs(bl.t.h - bl.t.kap.clientHeight) > .6) bl.t.boyut();
    if (bl.durum === "hareket") {
      bl.acc = (bl.acc || 0) + dt; var n = 0;
      while (bl.acc >= BL_ADIM && n < 90) { BLF.adim(bl.top, BL_ADIM, bl.vurus, blSes); bl.acc -= BL_ADIM; n++; if (BLF.durdu(bl.top)) break; }
      if (n >= 90) bl.acc = 0;
      blCepOlaylari(bl.vurus);
      if (BLF.durdu(bl.top)) { bl.acc = 0; blVurusBitti(); }
    }
    blCiz();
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
    if (bl.sira === 1) { var mac = bl; setTimeout(function(){if(bl===mac && aktif("bilardo"))blBot();}, 800); }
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
        var puan = cos * 2 - (ad + pd) / 1750;
        if (!en || puan > en.puan) en = { puan: puan, dx: ax / ad, dy: ay / ad, mes: ad + pd };
      });
    });
    if (!en) { var hd = hedefler[0] || bl.top.filter(function (x) { return !x.cep && x.n; })[0]; if (!hd) return; var ax = hd.x - cue.x, ay = hd.y - cue.y, d = Math.hypot(ax, ay); en = { dx: ax / d, dy: ay / d, mes: 700 }; }
    var sap = (Math.random() - .5) * ZR("bilardo", [0.16, 0.07, 0.035, 0.012]), c = Math.cos(sap), s = Math.sin(sap);
    var dx = en.dx * c - en.dy * s, dy = en.dx * s + en.dy * c, p = Math.max(0.14, Math.min(0.78, en.mes / 2500 + 0.1));
    // nişan yavaşça hedefe döner, isteka geri çekilir, vurur
    var bas = bl.aim || { dx: dx, dy: dy }, a0 = Math.atan2(bas.dy, bas.dx), a1 = Math.atan2(dy, dx), fark = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), t0 = performance.now();
    bl.botAnim = function (n) {
      var k = Math.min(1, (n - t0) / 700), e = k * k * (3 - 2 * k), a = a0 + fark * e; bl.aim = { dx: Math.cos(a), dy: Math.sin(a) };
      var k2 = Math.max(0, Math.min(1, (n - t0 - 800) / 450)); bl.guc = p * k2;
      if (n - t0 > 1350) { bl.botAnim = null; if (!aktif("bilardo") || bl.bitti || bl.sira !== 1) { bl.guc = 0; return; } bl.aim = { dx: dx, dy: dy }; blAt(dx, dy, p, 0, 0, null); }
    };
  }
  // ---- çizim
  function blIlkTemas(x, y, dx, dy, haric) {
    var en = null;
    bl.top.forEach(function (b) {
      if (b.cep || b.n === 0 || (haric && haric.indexOf(b.n)>=0)) return;
      var fx = x - b.x, fy = y - b.y, bb = fx * dx + fy * dy, cc = fx * fx + fy * fy - 4 * BL_R * BL_R, d = bb * bb - cc; if (d < 0 || bb >= 0) return;
      var t = Math.max(0, -bb - Math.sqrt(d)); if (!en || t < en.t) en = { t: t, b: b };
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
  function blKlavuzCizgi(c,a,b,w,renk) { blCizgi(c,a,b,w+Math.max(1.65,BL_R*bl.d.s*.24),"#10100e"); blCizgi(c,a,b,w,renk || "#fff"); }
  function blKlavuzUc(a, dx,dy, max,haric) {
    var bant=blBantTemas(a.x,a.y,dx,dy), top=blIlkTemas(a.x,a.y,dx,dy,haric), t=Math.max(0,Math.min(max,bant.t,top?top.t:Infinity));
    return {x:a.x+dx*t,y:a.y+dy*t};
  }
  function blKlavuz() {
    var b=bl.top[0], A_=bl.aim; if (!A_ || !b || b.cep) return null;
    var vur=blIlkTemas(b.x,b.y,A_.dx,A_.dy), bant=blBantTemas(b.x,b.y,A_.dx,A_.dy), t=vur&&vur.t<bant.t?vur.t:bant.t, uc={x:b.x+A_.dx*t,y:b.y+A_.dy*t};
    var k={bas:{x:b.x,y:b.y},uc:uc,hedef:null,yanlis:false,topUc:null,beyazUc:null};
    if (!vur || vur.t>=bant.t) return k;
    var B=vur.b, nx=B.x-uc.x, ny=B.y-uc.y, d=Math.hypot(nx,ny)||1; nx/=d; ny/=d;
    var cos=Math.max(0,A_.dx*nx+A_.dy*ny), tx=A_.dx-nx*cos, ty=A_.dy-ny*cos, td=Math.hypot(tx,ty);
    k.hedef=B.n; k.topBas={x:B.x,y:B.y}; k.topUc=blKlavuzUc(k.topBas,nx,ny,BL_R*(2.0+4.8*cos),[B.n]);
    if(td>0.04) k.beyazUc=blKlavuzUc(uc,tx/td,ty/td,BL_R*(1.8+5.0*td),[B.n]);
    var gr=bl.grup[bl.sira], temiz=gr&&!bl.top.some(function(x){return !x.cep&&blRenk(x.n)===gr;});
    k.yanlis=gr?(blRenk(B.n)!==gr&&!(B.n===8&&temiz)):B.n===8;
    return k;
  }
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
    var L = 730 * s, bas = (BL_R + 3 + geri) * s, w0 = 2.25 * s, w1 = 6.2 * s;
    c.save(); c.translate(P.x, P.y); c.rotate(Math.atan2(uy, ux) + Math.PI);
    c.fillStyle = "#0007"; c.beginPath(); c.moveTo(bas + 4, w0 + 5); c.lineTo(bas + L + 4, w1 + 5); c.lineTo(bas + L + 4, -w1 + 5); c.lineTo(bas + 4, -w0 + 5); c.closePath(); c.fill();
    c.translate(bas, 0); blIstekaSekil(c, L, w0, w1, BL_ISTEKA[bl.isteka] || BL_ISTEKA[0]);
    c.restore();
  }
  function blCiz() {
    var t = bl.t, c = t.ctx, w = t.w, h = t.h;
    bl.d = blDuzen(); if (bl.dugmeKey !== t.w + "x" + t.h) { bl.dugmeKey = t.w + "x" + t.h; blDugmeler(); }
    if (bl.masaKey !== blMasaAnahtar() || !bl.masaCv) blMasaCiz();
    c.drawImage(bl.masaCv, 0, 0, w, h);
    var o = bl.d, s = o.s, n = performance.now();
    if (bl.botAnim) bl.botAnim(n);
    // Pocket events are consumed in solver order, including two balls in one frame.
    blCepOlaylari(bl.vurus);
    bl.top.forEach(function(b){if(b.cep&&!bl.cepGoruldu[b.n]) blCepGor(b.n,b.x,b.y); if(!b.cep&&bl.cepGoruldu[b.n]) delete bl.cepGoruldu[b.n];});
    // top gölgeleri
    bl.top.forEach(function (b) {
      if (b.cep) return; var P = blEkrana(b.x, b.y), r = BL_R * s;
      var g = c.createRadialGradient(P.x + r * 0.35, P.y + r * 0.45, r * 0.2, P.x + r * 0.35, P.y + r * 0.45, r * 1.25);
      g.addColorStop(0, "#000a"); g.addColorStop(1, "#0000"); c.fillStyle = g; c.beginPath(); c.arc(P.x + r * 0.35, P.y + r * 0.45, r * 1.25, 0, 7); c.fill();
    });
    // Fine, double-stroked guide: nearest legal geometry, a full-size ghost
    // circle and separate object-ball/cue-ball travel directions.
    var b0=bl.top[0], aimVar=bl.aim&&!b0.cep&&!bl.bitti&&(bl.durum==="nisan"||bl.durum==="vurus")&&(bl.sira===0?!bl.izle:!bl.on);
    bl.kilavuz = aimVar ? blKlavuz() : null;
    if(bl.kilavuz){
      var K=bl.kilavuz, lw=Math.max(1.35,Math.min(2.35,BL_R*s*.27)), G=blEkrana(K.uc.x,K.uc.y), rr=BL_R*s;
      c.lineCap="round"; c.lineJoin="round";
      blKlavuzCizgi(c,K.bas,K.uc,lw,"#ffffff");
      if(K.topUc)blKlavuzCizgi(c,K.topBas,K.topUc,lw*.9,"#ffffff");
      if(K.beyazUc)blKlavuzCizgi(c,K.uc,K.beyazUc,lw*.9,"#ffffff");
      c.beginPath();c.arc(G.x,G.y,rr,0,7);c.lineWidth=lw+Math.max(1.65,rr*.24);c.strokeStyle="#10100e";c.stroke();c.lineWidth=lw;c.strokeStyle=K.yanlis?"#ff4149":"#ffffff";c.stroke();
      if(K.yanlis){c.lineWidth=Math.max(1.2,lw);c.strokeStyle="#ff4149";c.beginPath();c.moveTo(G.x-rr*.58,G.y+rr*.58);c.lineTo(G.x+rr*.58,G.y-rr*.58);c.stroke();}
    }
    // toplar
    bl.top.forEach(function (b) {
      if (b.cep) return; var P = blEkrana(b.x, b.y), r = BL_R * s, im = blTopGorsel(b);
      c.drawImage(im, P.x - r, P.y - r, r * 2, r * 2);
    });
    // Ball slips into the actual pocket, then disappears under the cloth.
    // Its separate return-track movement starts after this short fall.
    bl.anim = bl.anim.filter(function(a){
      var k=(n-a.t0)/240; if(k>=1)return false; var e=k*k,r=BL_R*s*(1-e*.62),P=blEkrana(a.x,a.y),q=bl.cepE&&bl.cepE[a.cp]||P;
      c.globalAlpha=1-e*.9;c.drawImage(blIkon(a.n,Math.max(6,Math.round(BL_R*2*s*t.dpr))),P.x+(q.x-P.x)*e-r,P.y+(q.y-P.y)*e-r,r*2,r*2);c.globalAlpha=1;return true;
    });
    // isteka
    if (aimVar) {
      var geri = 5 + bl.guc * 158;
      if (bl.vurAnim) { var k = Math.min(1, (n - bl.vurAnim.t0) / 80); geri = (5 + bl.vurAnim.p * 158) * (1 - k * k) - 2; }
      blIsteka(c, b0, bl.aim.dx, bl.aim.dy, geri);
    }
    blGucCiz(c); blBoruCiz(c); blHudCiz(c);
    if (h > w * 1.1) { c.fillStyle = "#ffd34d"; c.font = "800 15px system-ui, Roboto, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("📱↻ Daha büyük masa için telefonu yan çevir", w / 2, o.y + BL_W * s + 60 * o.k + 24); }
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
  // Visible left pull-down meter: idle marker, increasing yellow→orange→red
  // during a single captured drag. The guide/cue and meter use the same power.
  function blGucCiz(c) {
    var o=bl.d,k=o.k,g=Math.max(0,Math.min(1,bl.guc||0)),a=BLG.guc,p0=o.g(a[0],a[1]),hh=a[2]*k,ww=Math.max(14,a[3]*k),aktifGuc=bl.durum==="nisan"&&bl.sira===0&&!bl.bitti&&!bl.izle;
    c.save();c.globalAlpha=aktifGuc||g>0?1:.45;
    c.fillStyle="#080d17dd";blYuvarlak(c,p0.x-ww/2,p0.y,ww,hh,Math.min(ww/2,5*k));c.fill();
    c.lineWidth=Math.max(1.15,3*k);c.strokeStyle=blAltinGr(c,p0.x-ww,p0.y,p0.x+ww,p0.y+hh);c.stroke();
    var pad=Math.max(2,4*k),ih=hh-pad*2,iw=Math.max(3,ww-pad*2),top=p0.y+pad;
    c.save();blYuvarlak(c,p0.x-iw/2,top,iw,ih,Math.min(iw/2,3*k));c.clip();
    c.fillStyle="#3d301b";c.fillRect(p0.x-iw/2,top,iw,ih);
    var gr=c.createLinearGradient(0,top,0,top+ih);gr.addColorStop(0,"#fff45b");gr.addColorStop(.48,"#ffad15");gr.addColorStop(1,"#f12a23");
    if(g>0){c.fillStyle=gr;c.fillRect(p0.x-iw/2,top,iw,ih*g);}
    c.strokeStyle="#ffffff48";c.lineWidth=Math.max(.6,k);
    for(var i=1;i<10;i++){var y=top+ih*i/10;c.beginPath();c.moveTo(p0.x-iw/2,y);c.lineTo(p0.x+iw/2,y);c.stroke();}
    c.restore();
    var cy=top+ih*g,sz=Math.max(2.2,6*k);c.fillStyle="#fff2c6";blYuvarlak(c,p0.x-ww*.62,cy-sz/2,ww*1.24,sz,sz/2);c.fill();
    if(g>0){c.fillStyle="#fff1b8";c.font="800 "+Math.round(Math.max(11,30*k))+"px system-ui";c.textAlign="center";c.shadowColor="#000";c.shadowBlur=4;c.fillText(Math.round(g*100)+"%",p0.x,p0.y-15*k);}
    c.restore();
  }
  function blCepGor(no,x,y){
    if(!bl||bl.cepGoruldu[no])return;bl.cepGoruldu[no]=true;
    var cp=0,best=Infinity;
    // Match physics-space pockets to artwork pocket ordering (top-left, top-middle, top-right, bottom-left, bottom-middle, bottom-right).
    BL_CEPLER.forEach(function(p,i){var d=Math.hypot(x-p[0],y-p[1]);if(d<best){best=d;cp=[2,5,1,4,0,3][i];}});
    var n=performance.now();bl.anim.push({n:no,x:x,y:y,cp:cp,t0:n});
    if(no&&bl.dusen.indexOf(no)<0){bl.dusen.push(no);var start=Math.max(n+265,(bl.railStart||0)+125);bl.railStart=start;bl.rail[no]={start:start};}
  }
  function blCepOlaylari(v){if(!v||!v.pockets)return;var i=v.cepUI||0;for(;i<v.pockets.length;i++){var b=v.pockets[i];blCepGor(b.n,b.x,b.y);}v.cepUI=i;}
  // Hidden pocket transfer followed by visible downward rolling return track.
  // Rail snapshots entering/rejoining a room settle known balls but never invent a capture.
  function blBoruCiz(c) {
    var o=bl.d,b=BLG.boru,cx=o.g(b[0],0).x,y1=o.g(0,b[2]).y,y0=o.g(0,b[1]).y,D=Math.min(b[3]*o.k,(y1-y0)/15.2),dpr=bl.t.dpr,n=performance.now(),onceki=y1+D/2;
    bl.dusen.forEach(function(no,i){
      var hedef=y1-D/2-i*D,y=hedef,m=bl.rail[no],k=1;
      if(m){if(n<m.start)return;var sure=240+Math.max(0,(hedef-y0)/o.k)*1.05;k=Math.min(1,(n-m.start)/sure);var e=k*k*(3-2*k);y=y0+D*.5+(hedef-y0-D*.5)*e;y=Math.min(y,onceki-D);if(y<y0-D*.2)return;if(k>=1)delete bl.rail[no];}
      onceki=y;c.save();c.translate(cx,y);if(m && k<1)c.rotate((y-y0)/(D/2));c.drawImage(blIkon(no,Math.max(6,Math.round(D*dpr))),-D/2,-D/2,D,D);c.restore();
    });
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
    var o = bl.d, k = o.k, n = performance.now(), dpr = bl.t.dpr;
    var ad = function (q) { return bl.ad ? bl.ad[q] : q ? "Bot" : blBenimAd(); };
    function kutu(a) { var p = o.g(a[0], a[1]); return { x: p.x, y: p.y, w: a[2] * k, h: a[3] * k }; }
    // oda adı (görseldeki yazının yerine)
    var pl = kutu(BLG.plaka);
    c.save();
    var pg = c.createLinearGradient(0, pl.y, 0, pl.y + pl.h); pg.addColorStop(0, "#151210"); pg.addColorStop(1, "#060505");
    c.fillStyle = pg; blYuvarlak(c, pl.x, pl.y, pl.w, pl.h, 10 * k); c.fill();
    c.textAlign = "center"; c.textBaseline = "middle";
    var fz = Math.round(40 * k); c.font = "800 " + fz + "px Georgia, 'Times New Roman', serif";
    var mw = c.measureText(BL_ODA).width; if (mw > pl.w * 0.96) { fz = Math.floor(fz * pl.w * 0.96 / mw); c.font = "800 " + fz + "px Georgia, 'Times New Roman', serif"; }
    c.fillStyle = blAltinGr(c, 0, pl.y + pl.h * 0.1, 0, pl.y + pl.h * 0.55); c.shadowColor = "#000"; c.shadowBlur = 3;
    c.fillText(BL_ODA, pl.x + pl.w / 2, pl.y + pl.h * 0.33);
    c.fillStyle = "#fff"; c.font = "800 " + Math.round(32 * k) + "px system-ui, Roboto, sans-serif"; c.fillText(BL_XP + " XP", pl.x + pl.w / 2, pl.y + pl.h * 0.76);
    c.restore();
    [0, 1].forEach(function (q) {
      var g = bl.grup[q], sira = bl.sira === q && !bl.bitti;
      // sıra kimdeyse avatar çerçevesi parlar
      var av = kutu(BLG.avatar[q]);
      if (q === 1) { c.save(); blYuvarlak(c, av.x + 12 * k, av.y + 12 * k, av.w - 24 * k, av.h - 24 * k, 10 * k); c.clip(); c.drawImage(blAvatar(1, Math.round(av.w * dpr)), av.x + 12 * k, av.y + 10 * k, av.w - 24 * k, av.w - 24 * k); c.restore(); }
      if (sira) { c.save(); c.shadowColor = q ? "#ff5ad0" : "#ffd34d"; c.shadowBlur = 14 + 10 * Math.sin(n / 260); c.strokeStyle = q ? "#ff9ae6" : "#ffe27a"; c.lineWidth = Math.max(2, 5 * k); blYuvarlak(c, av.x + 2 * k, av.y + 2 * k, av.w - 4 * k, av.h - 4 * k, 16 * k); c.stroke(); c.restore(); }
      // puan kutusu (çevrimdışı: kazanılan maç; çevrimiçi: sokulan top)
      var pk = kutu(BLG.puan[q]), puan = g ? bl.top.filter(function (b) { return b.cep && b.n && b.n !== 8 && blRenk(b.n) === g; }).length : 0;
      var sg = c.createLinearGradient(0, pk.y, 0, pk.y + pk.h);
      if (q) { sg.addColorStop(0, "#ffffff"); sg.addColorStop(0.5, "#d3d7dd"); sg.addColorStop(1, "#9aa1aa"); } else { sg.addColorStop(0, "#ffd34a"); sg.addColorStop(0.5, "#f7a90c"); sg.addColorStop(1, "#d98a04"); }
      c.save(); c.fillStyle = sg; blYuvarlak(c, pk.x, pk.y, pk.w, pk.h, 10 * k); c.fill();
      c.fillStyle = "#1a1206"; c.font = "900 " + Math.round(46 * k) + "px system-ui, Roboto, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(puan), pk.x + pk.w / 2, pk.y + pk.h / 2 + 2 * k);
      // ad (görseldeki gizlenmiş yer)
      var ap = o.g(BLG.ad[q][0], BLG.ad[q][1]);
      c.font = "800 " + Math.round(Math.max(10, 30 * k)) + "px system-ui, Roboto, sans-serif"; c.fillStyle = sira ? "#ffd34d" : "#fff"; c.shadowColor = "#000"; c.shadowBlur = 4;
      c.fillText(kisa(ad(q), 14), ap.x, ap.y);
      c.restore();
      // 7 top yuvası (görseldeki kapsülün içine)
      var kp = kutu(BLG.kapsul[q]), ih = kp.h * 0.74, iy = kp.y + (kp.h - ih) / 2;
      c.save(); c.fillStyle = "#0a0806"; blYuvarlak(c, kp.x + 6 * k, iy, kp.w - 12 * k, ih, ih / 2); c.fill();
      var D = Math.min(ih * 0.86, (kp.w - 24 * k) / 7.3), adm = (kp.w - 24 * k) / 7;
      for (var i = 0; i < 7; i++) {
        var nn = g === "k" ? i + 1 : g === "m" ? i + 9 : 0, bx = q ? kp.x + kp.w - 12 * k - adm * (i + 0.5) : kp.x + 12 * k + adm * (i + 0.5), by = kp.y + kp.h / 2;
        var dustu = nn && bl.top.some(function (b) { return b.n === nn && b.cep; });
        if (!nn || dustu) { c.fillStyle = "#000"; c.beginPath(); c.arc(bx, by, D / 2, 0, 7); c.fill(); c.strokeStyle = "#9a9a9a88"; c.lineWidth = Math.max(1, 2.5 * k); c.stroke(); }
        else c.drawImage(blIkon(nn, Math.max(6, Math.round(D * dpr))), bx - D / 2, by - D / 2, D, D);
      }
      c.restore();
    });
    // sağ üstteki beyaz top: seçili vuruş noktası (kırmızı halka)
    var fb = o.g(BLG.falsoTop[0], BLG.falsoTop[1]), fr = BLG.falsoTop[2] * k;
    c.save(); var wg = c.createRadialGradient(fb.x - fr * 0.3, fb.y - fr * 0.35, fr * 0.1, fb.x, fb.y, fr);
    wg.addColorStop(0, "#fff"); wg.addColorStop(0.55, "#eeebe3"); wg.addColorStop(1, "#a9a499"); c.fillStyle = wg; c.beginPath(); c.arc(fb.x, fb.y, fr, 0, 7); c.fill();
    var mx = fb.x + bl.falso[0] * BL_FK * fr, my = fb.y - bl.falso[1] * BL_FK * fr;
    c.strokeStyle = "#e3121b"; c.lineWidth = Math.max(1.5, fr * 0.12); c.beginPath(); c.arc(mx, my, fr * 0.2, 0, 7); c.stroke(); c.restore();
  }
  // ---- vuruş noktası (falso), menü ve ıstaka seçimi
  var BL_FK = 0.84;   // işaret, topun kenarına kadar gidebilir
  function blFalsoGoster() {
    var r = kok(); if (!r || !bl) return;
    [".blx-spt i"].forEach(function (q) { var i = r.querySelector(q); if (i) { i.style.left = (50 + bl.falso[0] * BL_FK * 50) + "%"; i.style.top = (50 - bl.falso[1] * BL_FK * 50) + "%"; } });
  }
  function blPanel(html, sinif) { var k = bl.t.kap.querySelector(".blx-pen"); if (k) k.remove(); if (!html) return; k = document.createElement("div"); k.className = "blx-pen" + (sinif ? " " + sinif : ""); k.innerHTML = html; bl.t.kap.appendChild(k); return k; }
  function blFalsoPanel() {
    var k=blPanel('<div class="blx-sp-bas">Vuruş noktası (falso)</div><div class="blx-spt" role="slider" aria-label="Beyaz top vuruş noktası; dokunup bırakınca seçilir"><i></i></div><div class="blx-sp-buttons"><button class="blx-spo" data-a="blSifir">Ortala</button><button class="blx-spo" data-a="blKapa">Tamam</button></div>',"blx-sp");
    var top=k.querySelector(".blx-spt"),pid=null,once=null,mac=bl;
    k.querySelectorAll(".blx-spo").forEach(function(btn){function komut(e){if(e.type==="pointerup"&&e.isPrimary===false)return;e.stopPropagation();if(e.cancelable)e.preventDefault();if(btn.dataset.a==="blSifir")bl.falso=[0,0];blPanel("");}btn.addEventListener("pointerup",komut);btn.addEventListener("click",komut);});
    function sec(e){
      var r=top.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2*BL_FK),y=-(e.clientY-r.top-r.height/2)/(r.height/2*BL_FK),d=Math.hypot(x,y);
      if(d>1){x/=d;y/=d;}bl.falso=[Math.round(x*100)/100,Math.round(y*100)/100];blFalsoGoster();
    }
    k.addEventListener("pointerdown",function(e){if(e.isPrimary===false||pid!==null||bl!==mac||e.target.closest(".blx-spo"))return;
      if(e.cancelable)e.preventDefault();e.stopPropagation();
      var r=top.getBoundingClientRect();if(Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)>r.width*.56){blPanel("");return;}
      once=bl.falso.slice();pid=e.pointerId;sec(e);try{k.setPointerCapture(pid);}catch(_){}
    });
    k.addEventListener("pointermove",function(e){if(e.pointerId===pid&&bl===mac){sec(e);if(e.cancelable)e.preventDefault();e.stopPropagation();}});
    k.addEventListener("pointerup",function(e){if(e.pointerId===pid&&bl===mac){if(e.cancelable)e.preventDefault();e.stopPropagation();sec(e);pid=null;once=null;blPanel("");}});
    function iptal(e){if(e.pointerId===pid&&bl===mac){pid=null;if(once)bl.falso=once;once=null;blFalsoGoster();}}
    k.addEventListener("pointercancel",iptal);k.addEventListener("lostpointercapture",iptal);
    blFalsoGoster();
  }
  function blAyarPanel() {
    blPanel('<div class="blx-kutu"><b>Menü</b><div class="ds"><button class="o4-btn" data-a="blKapa">Devam et</button>' +
      (bl.on ? '<button class="o4-btn gri" data-a="onOda">Odaya dön</button>' : '<button class="o4-btn gri" data-a="blYeni">Yeni oyun</button>') +
      '<button class="o4-btn gri" data-a="blIstekaAc">Istaka seç</button><button class="o4-btn gri" data-a="blSesAc">Ses: ' + (bl.ses ? "Açık" : "Kapalı") + '</button><button class="o4-btn gri" data-a="kapat">Çıkış</button></div>' +
      '<p class="blx-k">Nişan: topa dokun ya da parmağını masada kaydır. Vuruş: beyaz topun arkasındaki ıstakayı geri çek ya da sol taraftan aşağı kaydır, sonra bırak. Vuruş noktası: sağ üstteki beyaz topu aç, falsoyu seçip bırak; panel kendiliğinden kapanır. Sağ kenarda parmağını kaydırarak ıstakayı çevir. Istaka: soldaki standa dokun. Oyun kolu: sol/sağ nişan, yukarı/aşağı veya omuzlar güç, A vur, X falso, Y sıfırla, START menü. İlk soktuğun tür (düz renkli ya da çizgili) senin olur; önce kendi topuna vur, en son siyah 8\'i sok.</p></div>');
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
    Object.keys(bl.rail).forEach(function(n){if(bl.dusen.indexOf(+n)<0)delete bl.rail[n];});
    bl.top.forEach(function (b) { var y = bl.yon[b.n]; if (y) { y.x = b.x; y.y = b.y; } if(b.cep)bl.cepGoruldu[b.n]=true;else delete bl.cepGoruldu[b.n];
      if (b.cep && b.n && bl.dusen.indexOf(b.n) < 0) bl.dusen.push(b.n); });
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
    var mac=bl; bl.durum = "bekle"; blSerit("Vuruş gönderiliyor…");
    onl.k.hamle({ dx: g.dx, dy: g.dy, p: Math.max(0.05, Math.min(1, g.p)), sx: g.sx || 0, sy: g.sy || 0 }, function () { if (bl === mac && bl.on && bl.durum === "bekle") { bl.durum = "nisan"; blSerit("Vuruş gönderilemedi"); } });
  }
  function blOnSon() { bl.vurus = null; bl.falso = [0, 0]; blFalsoGoster(); if (onl && onl.st) blOnYukle(onl.st); }
  function blOnGuncelle(st, once) {
    if (!bl || !bl.on || !bl.t) return;
    if (once && st.vur && (st.n | 0) === (once.n | 0) + 1 && once.top && bl.durum !== "hareket") {
      bl.top = once.top.map(function (b) { return { n: b.n | 0, x: +b.x, y: +b.y, vx: 0, vy: 0, cep: !!b.c }; });
      bl.top.forEach(function (b) { var y = bl.yon[b.n]; if (y) { y.x = b.x; y.y = b.y; } if(b.cep)bl.cepGoruldu[b.n]=true;else delete bl.cepGoruldu[b.n]; });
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
    if (a === "blFalso") { if (bl.durum === "nisan" && bl.sira === 0 && !bl.bitti && !bl.izle && !bl.t.kap.querySelector(".blx-pen")) blFalsoPanel(); return; }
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

  // Read-only gameplay diagnostics for touch/physics regression and help.
  W.ArenaBilardoDurum = function(){
    if(!bl || !aktif("bilardo") || !bl.t || !bl.d)return null;
    var t=bl.t,o=bl.d,r=t.cv.getBoundingClientRect(),m=o.g(BLG.guc[0],BLG.guc[1]);
    function ekran(x,y){var p=blEkrana(x,y);return {x:p.x+r.left,y:p.y+r.top};}
    var aim=bl.aim&&{dx:bl.aim.dx,dy:bl.aim.dy}, k=bl.kilavuz;
    return {durum:bl.durum,sira:bl.sira,bot:!bl.on,grup:bl.grup.slice(),guc:bl.guc,falso:bl.falso.slice(),input:bl.input,
      aim:aim,kilavuz:k?JSON.parse(JSON.stringify(k)):null,top:bl.top.map(function(b){return {n:b.n,x:b.x,y:b.y,vx:b.vx,vy:b.vy,cep:!!b.cep,screen:ekran(b.x,b.y)};}),
      scale:o.s,dpr:t.dpr,meter:{x:m.x+r.left,y:m.y+r.top,h:BLG.guc[2]*o.k,w:Math.max(14,BLG.guc[3]*o.k),hit:Math.max(24,74*o.k)},guideWidth: Math.max(1.35,Math.min(2.35,BL_R*o.s*.27)),field:{x:o.x+r.left,y:o.y+r.top,w:BL_H*o.s,h:BL_W*o.s},
      rail:bl.dusen.slice(),railMoving:Object.keys(bl.rail).map(Number),falling:bl.anim.map(function(x){return x.n;}),msg:bl.msg};
  };

  // Real standard pad controls use the same Bilardo aim, power, spin, and
  // authoritative shot functions as touch. Menus retain common focus handling.
  Kural.gamepad = function(ad,down){
    if(!bl||!aktif("bilardo")||!bl.t||bl.bitti)return false;
    var panel=bl.t.kap.querySelector(".blx-pen");
    if(panel){
      if(panel.classList.contains("blx-sp")){
        if(!down)return true;
        var x=bl.falso[0],y=bl.falso[1],ok=true;
        if(ad==="ArrowLeft")x-=.1;else if(ad==="ArrowRight")x+=.1;
        else if(ad==="ArrowUp")y+=.1;else if(ad==="ArrowDown")y-=.1;
        else if(ad==="X"||ad==="Y"){x=0;y=0;}
        else if(ad==="A"||ad==="B"||ad==="Start"||ad==="Select"){blPanel("");return true;}
        else ok=false;
        if(ok){var len=Math.hypot(x,y);if(len>1){x/=len;y/=len;}bl.falso=[Math.round(x*100)/100,Math.round(y*100)/100];blFalsoGoster();return true;}
      }
      if(down&&(ad==="B"||ad==="Select"||ad==="Start")){blPanel("");return true;}return false;
    }
    if(!down)return true;
    if(ad==="Start"){blAyarPanel();return true;}
    if(ad==="Select"||ad==="B"){if(bl.durum==="nisan"&&bl.guc>0){bl.guc=0;return true;}var b=bl.t.kap.querySelector('[data-a="kapat"]');if(b)b.click();return true;}
    if(bl.durum!=="nisan"||bl.sira!==0||bl.izle||!bl.aim||bl.input)return true;
    if(ad==="X"){blFalsoPanel();return true;}
    if(ad==="Y"){blNisanBaslat();bl.falso=[0,0];blFalsoGoster();return true;}
    if(ad==="ArrowLeft"||ad==="ArrowRight"){var t=(ad==="ArrowLeft"?-1:1)*.027,dx=bl.aim.dx,dy=bl.aim.dy;bl.aim={dx:dx*Math.cos(t)-dy*Math.sin(t),dy:dx*Math.sin(t)+dy*Math.cos(t)};return true;}
    if(ad==="ArrowUp"||ad==="RB"||ad==="RT"){bl.guc=Math.min(1,bl.guc+.055);return true;}
    if(ad==="ArrowDown"||ad==="LB"||ad==="LT"){bl.guc=Math.max(.05,bl.guc-.055);return true;}
    if(ad==="A"){blAt(bl.aim.dx,bl.aim.dy,bl.guc>=.05?bl.guc:.55,bl.falso[0],bl.falso[1],bl.on?blOnVur:null);return true;}
    return false;
  };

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
    if (mg.bitti && !mg.anim) return '<div class="mgx-pen"><b>' + esc(mg.msg) + "</b><p>Hazineler: " + mg.b[6] + " – " + mg.b[13] + "</p>" + (mg.on ? onSonButon() : '<div class="ds"><button class="mgx-btn" data-a="mgYeni">Yeni oyun</button></div>') + "</div>";
    return "";
  }
  function mgSinif(i) { return mg.anim ? (mg.al === i ? " al" : "") + (mg.dus === i ? " dus" : "") : mg.son === i ? " son" : ""; }
  // Avuçlanan taşlar yuvalara tek tek konur; oyuncu her taşın düştüğünü görür. Animasyon sürerken dokunuş kapalı.
  // gos: gerçek tahta → ekrandaki tahta, gi: gerçek göz → ekrandaki göz (çevrimiçide tahta döndürülür)
  var mgAn = null;
  function mgAnDur() { if (mgAn) clearTimeout(mgAn.t); mgAn = null; if (mg) mg.anim = false; }
  function mgDagit(b0, kuyu, o, gos, gi, bitince) {
    mgAnDur();
    var ad = MG.adimlar(b0, kuyu, o), n = 0, dt = ad.length > 14 ? 130 : 210, an = mgAn = {};
    mg.anim = true; mg.al = gi(kuyu); mg.son = -1;
    (function adim() {
      if (mgAn !== an) return;
      if (!aktif("mangala")) { mgAn = null; mg.anim = false; return; }
      if (n >= ad.length) { mgAn = null; mg.anim = false; bitince(); return; }
      var f = ad[n++]; mg.b = gos(f.b); mg.dus = f.i < 0 ? -1 : gi(f.i);
      if (mg.on) mg.skor = [mg.b[6], mg.b[13]];
      mg.msg = f.el ? "Elde " + f.el + " taş: tek tek dağıtılıyor…" : "Son taş düştü.";
      mgCiz(); an.t = setTimeout(adim, n === 1 ? 320 : n === ad.length ? 300 : dt);
    })();
  }
  function mgFit(g) {
    if (!g || !g.isConnected) return;
    g.querySelectorAll(".mgx-ad,.mgx-s1,.mgx-s2").forEach(function(x){
      x.style.fontSize=""; var z=parseFloat(getComputedStyle(x).fontSize);
      if(!z||!x.clientWidth)return;
      var min=Math.max(8,z*.50);
      while((x.scrollWidth>x.clientWidth||x.scrollHeight>x.clientHeight)&&z>min){z=Math.max(min,z-0.5);x.style.fontSize=z+"px";}
    });
  }
  function mgCiz() {
    var b = mg.b, uy = mg.sira === 0 && !mg.bitti && !mg.anim, ad0 = mg.ad ? mg.ad[0] : blBenimAd() || "SEN", ad1 = mg.ad ? mg.ad[1] : "BOT";
    var h = '<div class="mgx-k">' +
      '<button class="mgx-h" style="' + mgK(40, 12, 96, 94) + '" data-a="kapat" aria-label="Geri"></button>' +
      '<button class="mgx-h" style="' + mgK(1636, 12, 92, 92) + '" data-a="mgPen" data-i="1" aria-label="Kurallar"></button>' +
      '<button class="mgx-h" style="' + mgK(1741, 12, 92, 92) + '" data-a="mgPen" data-i="2" aria-label="Ayarlar"></button>' +
      '<i class="mgx-isik' + (uy ? " sira" : "") + '" style="' + mgK(492, 212, 360, 78) + '"></i>' +
      '<i class="mgx-isik' + (mg.sira === 1 && !mg.bitti ? " sira" : "") + '" style="' + mgK(1012, 212, 360, 78) + '"></i>' +
      '<b class="mgx-ad' + (ad0.length > 6 ? " uz" : "") + '" style="' + mgK(510, 221, 240, 58) + '">' + esc(ad0) + "</b>" +
      '<b class="mgx-say" style="' + mgK(752, 222, 78, 56) + '">' + mg.skor[0] + "</b>" +
      '<b class="mgx-ad mgx-blue' + (ad1.length > 6 ? " uz" : "") + '" style="' + mgK(1030, 221, 240, 58) + '">' + esc(ad1) + "</b>" +
      '<b class="mgx-say" style="' + mgK(1272, 222, 78, 56) + '">' + mg.skor[1] + "</b>";
    for (var r = 0; r < 6; r++) {
      var k = 12 - r, s = r;
      h += '<div class="mgx-q' + mgSinif(k) + '" style="' + mgK(MGU[r] - 62, 349, 124, 72) + '">' + mgTaslar(b[k], 1) + (b[k] ? '<span class="mgx-n" style="top:0">' + b[k] + "</span>" : "") + "</div>";
      h += '<button class="mgx-q' + (uy && b[s] ? " oy" : "") + mgSinif(s) + '" style="' + mgK(MGA[r] - 68, 478, 136, 86) + '" data-a="mg" data-i="' + s + '"' + (uy && b[s] ? "" : " disabled") + ' aria-label="Kuyu ' + (s + 1) + ", " + b[s] + ' taş">' + mgTaslar(b[s], 0) + (b[s] ? '<span class="mgx-n" style="top:100%">' + b[s] + "</span>" : "") + "</button>";
    }
    h += '<div class="mgx-hz' + mgSinif(13) + '" style="' + mgK(345, 368, 145, 180) + '">' + mgHazine(b[13], 0) + "</div>";
    h += '<div class="mgx-hz' + mgSinif(6) + '" style="' + mgK(1385, 368, 135, 180) + '">' + mgHazine(b[6], 1) + "</div>";
    h += '<b class="mgx-s1" style="' + mgK(515, 691, 840, 56) + '">' + esc(ad0) + " " + b[6] + " – " + b[13] + " " + esc(ad1) + "</b>";
    h += '<span class="mgx-s2" style="' + mgK(440, 750, 990, 54) + '">' + esc(mg.msg) + "</span>" + mgPen() + "</div>";
    A.ciz(h); var g = govde(); if (g) g.classList.add("o4"); var rk = kok(); if (rk) rk.classList.add("mgx"); var panel=g&&g.querySelector(".mgx-k");if(panel){mgFit(panel);if(typeof ResizeObserver!=="undefined"){var obs=new ResizeObserver(function(){if(panel.isConnected)mgFit(panel);else obs.disconnect();});obs.observe(panel);}}
  }
  function mgYatay(yon) { try { var C = W.Capacitor, p = C && C.Plugins && C.Plugins.ScreenOrientation; if (!p && C && typeof C.registerPlugin === "function") p = C.registerPlugin("ScreenOrientation"); if (p && p.lock) { p.lock({ orientation: yon }).catch(function () {}); return; } } catch (e) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock(yon).catch(function () {}); } catch (e) {} }
  function mgOyna(kuyu, o) {
    var b0 = mg.b, r = MG.oyna(b0, kuyu, o), bir = function (x) { return x; };
    mgDagit(b0, kuyu, o, bir, bir, function () { mgSonuc(r, o); });
  }
  function mgSonuc(r, o) {
    mg.b = r.b; mg.son = r.son;
    if (r.bitti) {
      mg.bitti = true; var s = mg.b[6], b = mg.b[13], k = s > b ? 0 : s < b ? 1 : -1;
      if (k >= 0) { mg.skor[k]++; yaz("arena_mg_skor", mg.skor); }
      mg.msg = k === 0 ? "🏆 Kazandın!" : k === 1 ? "Bot kazandı." : "Berabere."; mgCiz(); return;
    }
    mg.sira = r.tekrar ? o : 1 - o;
    mg.msg = r.tekrar ? (o ? "Bot tekrar oynuyor…" : "Son taş hazineye düştü: yine sen oyna!") : mg.sira === 0 ? "Sıra sende: mavi kuyulardan birine dokun." : "Bot düşünüyor…";
    mgCiz();
    if (mg.sira === 1) setTimeout(function () { if (aktif("mangala") && !mg.bitti && !mg.anim && mg.sira === 1) var mh = MG.bot(mg.b, ZR("mangala", [1, 3, 5, 7])); if (ZS("mangala")) { var mhs = MG.hamleler(mg.b, 1); if (mhs && mhs.length) mh = mhs[Math.floor(Math.random() * mhs.length)]; } mgOyna(mh, 1); }, 700);
  }
  // Çevrimiçi: tahta her oyuncuya kendi kuyuları altta (mavi) olacak şekilde döndürülür; gösterim göz d → gerçek göz (d + 7) % 14
  function mgOnCiz(once) {
    if (!once && mgAn && mg && mg.on) { mgCiz(); return; }
    mgAnDur();
    var st = onl.st, bk = onl.b.benK, ben = bk < 0 ? 0 : bk, b0 = st.b.map(function (x) { return Number(x) || 0; });
    var b = ben ? b0.slice(7).concat(b0.slice(0, 7)) : b0, sirada = st.kz === -1 && st.sira === ben, yine = st.t && st.n, msg;
    if (st.kz !== -1) msg = onSonuc(st);
    else if (sirada && bk >= 0) msg = yine ? "Son taş hazineye düştü: yine sen oyna!" : "Sıra sende: mavi kuyulardan birine dokun.";
    else msg = onAd(st.sira) + (yine ? " yine oynuyor…" : " oynuyor…");
    mg = { b: b, sira: sirada && bk >= 0 ? 0 : 1, son: st.son >= 0 ? (ben ? (st.son + 7) % 14 : st.son) : -1, bitti: st.kz !== -1, msg: msg, skor: [b[6], b[13]],
      ad: [onAd(ben), onAd(1 - ben)], on: true, pen: mg && mg.on ? mg.pen : null };
    // Yeni hamle geldiyse (önceki durumdan bir adım ileri) taşların dağılışını göster, sonra son durumu çiz
    var ob = once && Array.isArray(once.b) && once.b.length === 14 ? once.b.map(function (x) { return Number(x) || 0; }) : null, h = Number(st.h);
    if (ob && (st.n | 0) === (once.n | 0) + 1 && once.kz === -1 && h >= 0 && h < 14 && ob[h] > 0 && MG.benim(h, once.sira)) {
      var son = { b: mg.b, son: mg.son, msg: mg.msg, skor: mg.skor };
      mgDagit(ob, h, once.sira, function (x) { return ben ? x.slice(7).concat(x.slice(0, 7)) : x; }, function (g) { return ben ? (g + 7) % 14 : g; },
        function () { mg.b = son.b; mg.son = son.son; mg.msg = son.msg; mg.skor = son.skor; mgCiz(); });
      return;
    }
    mgCiz();
  }
  A.ekle("mangala", { ad: "Mangala", alt: "Taşları dağıt, hazinende en çok taşı topla" }, function () { mgYatay("landscape"); mgAnDur(); if (onAcilis("mangala")) { mgOnCiz(); return; } mgYeni(); mgCiz(); }, function (a, i) {
    if (a === "mgPen") { if (mg) { mg.pen = i === 1 ? "kural" : i === 2 ? "ayar" : null; if (onAktif("mangala")) mgOnCiz(); else mgCiz(); } return; }
    if (onOrtak(a)) return;
    if (onAktif("mangala")) {
      var st = onl.st, bk = onl.b.benK;
      if (a !== "mg" || (mg && mg.anim) || bk < 0 || st.kz !== -1 || st.sira !== bk) return;
      var g = bk ? (i + 7) % 14 : i;
      if (Number(st.b[g]) > 0) onl.k.hamle(g);
      return;
    }
    if (a === "mgYeni") { mgAnDur(); mgYeni(); mgCiz(); return; }
    if (a === "mg" && mg.sira === 0 && !mg.bitti && !mg.anim && mg.b[i]) mgOyna(i, 0);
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
    if (onl.oyun === "mangala") mgOnCiz(once);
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

  // ================================================================== Skor yarışı (Oyun Odası "herkes aynı anda"): Helix Drop, Renk Yolu
  // Aynı tohum: herkese aynı kule / aynı bölümler. Helix Drop puanı, Renk Yolu çözülen bölüm sayısı yarışır.
  var OY = W.ArenaOyunlari = W.ArenaOyunlari || {};
  ["kuleZipla", "renkYolu"].forEach(function (id) {
    OY[id] = {
      ad: id === "kuleZipla" ? "Helix Drop" : "Renk Yolu",
      baslat: function (d, api) { yr = { oyun: id, rnd: tohumlu(d && d.seed), api: api, cozulen: 0, sev: 1 }; if (W.ArenaMiniOyunlar) W.ArenaMiniOyunlar.ac(id); },
      dur: function () { if (yr && yr.oyun === id) yr = null; if (id === "kuleZipla" && kz && aktif(id)) kz.durum = "bitti"; if (id === "renkYolu" && ry && aktif(id)) { ry.bitti = true; ry.cizen = -1; } }
    };
  });
})(typeof window !== "undefined" ? window : globalThis);
