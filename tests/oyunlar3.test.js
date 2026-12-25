// arena-oyunlar3.js kuralları: Raf Eşleştir, Otobüs, Halkalar.
const test = require("node:test");
const assert = require("node:assert");
const K = require("../arena-oyunlar3.js");

test("Raf: her ürün 3'ün katı, 3 aynı ürün silinir, arka sıra öne gelir", () => {
  for (let sev = 1; sev <= 8; sev++) {
    const r = K.RF.uret(sev), say = {};
    r.forEach(x => [x.on].concat(x.arka).forEach(s => s.forEach(u => { if (u != null) say[u] = (say[u] || 0) + 1; })));
    Object.values(say).forEach(n => assert.strictEqual(n % 3, 0));
  }
  const raflar = [{ on: [1, 1, null], arka: [[2, 2, 2]] }, { on: [1, null, null], arka: [] }];
  assert.ok(K.RF.tasi(raflar, 1, 0, 0));
  assert.deepStrictEqual(raflar[0].on, [null, null, null]); // arka üçlü de otomatik silinir
  assert.ok(K.RF.bitti(raflar));
});
test("Otobüs: üretilen park çözülebilir, yolcu sayısı koltuk sayısına eşit", () => {
  for (let n = 0; n < 15; n++) {
    const st = K.OT.uret(1 + (n % 6));
    assert.strictEqual(st.yolcu.length, st.arabalar.length * 4);
    const kalan = st.arabalar.slice();
    while (kalan.some(Boolean)) { const j = kalan.findIndex((a, i) => a && K.OT.yolBos(kalan, i, 6)); assert.ok(j >= 0); kalan[j] = null; }
  }
  const st = { arabalar: [{ bas: 5, kuyruk: 4, yon: [0, 1], renk: 0 }], cep: [], yolcu: [0, 0, 0, 0] };
  assert.ok(K.OT.cikar(st, 0));
  assert.strictEqual(st.yolcu.length, 0); assert.strictEqual(st.cep.length, 0);
  assert.strictEqual(K.OT.durum(st), "kazandi");
});
test("Halkalar: çözüm geçerli, karıştırılmış tahta çözülmüş değil", () => {
  for (let n = 0; n < 20; n++) {
    const o = K.HL.uret(4, 4, 3);
    assert.ok(K.HL.cozuldu(o.coz, 4, 4));
    assert.ok(!K.HL.cozuldu(o.h, 4, 4) || o.h.every(x => x.every(v => v === x[0])));
  }
});
test("Raf: sürükle-bırak belirli yuvaya koyar, sıkışma algılanır", () => {
  const r = [{ on: [1, null, 2], arka: [] }, { on: [3, null, null], arka: [] }];
  assert.strictEqual(K.RF.koy(r, 0, 0, 1, 2), 2);
  assert.deepStrictEqual(r[1].on, [3, null, 1]);
  assert.strictEqual(K.RF.koy(r, 1, 0, 1, 1), -1);
  assert.strictEqual(K.RF.koy(r, 0, 2, 1, 2), 1); // dolu yuva → ilk boş yuva
  const t = [{ on: [5, 5, 5], arka: [] }, { on: [1, 2, 3], arka: [] }];
  assert.deepStrictEqual(K.RF.eslesen(t), [0]);
  assert.ok(!K.RF.sikisti(t));
  assert.ok(K.RF.sikisti([{ on: [1, 2, 3], arka: [] }, { on: [3, 2, 1], arka: [] }]));
});
test("Raf: ön sıra taşımayla boşalınca arka sıra öne gelir", () => {
  const r = [{ on: [4, null, null], arka: [[1, 2, 3]] }, { on: [null, null, null], arka: [] }];
  assert.strictEqual(K.RF.koy(r, 0, 0, 1, 0), 0);
  assert.deepStrictEqual(r[0].on, [1, 2, 3]); assert.strictEqual(r[0].arka.length, 0);
});
function rfSeed(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
function stockCount(raflar) { return raflar.flatMap(x => [x.on, ...x.arka]).flat().filter(u => u != null).length; }
test("Raf: arka stoklu her seviye deterministik çözülür ve tüm raflar kalıcı kapanır", () => {
  for (let sev = 1; sev <= 40; sev++) for (let seed = 1; seed <= 100; seed++) {
    const plan = [], r = K.RF.uret(sev, rfSeed(seed), plan), say = {};
    assert.strictEqual(r.length, K.RF.boyut(sev).S);
    assert.ok(r.every(x => x.arka.length >= 1 && x.on.length === 3 && !x.kapali && x.on.some(u => u != null)));
    assert.strictEqual(K.RF.eslesen(r).length, 0);
    assert.strictEqual(r.flatMap(x => x.on).filter(x => x == null).length, 6);
    r.flatMap(x => [x.on, ...x.arka]).flat().forEach(u => { if (u != null) say[u] = (say[u] || 0) + 1; });
    Object.values(say).forEach(n => assert.strictEqual(n % 3, 0));
    let prev = stockCount(r);
    for (const m of plan) {
      const closed = r.map(x => !!x.kapali), p = r[m.kr].on.indexOf(m.u);
      assert.ok(p >= 0, "planned stock available");
      assert.ok(K.RF.tasi(r, m.kr, p, m.hr));
      assert.strictEqual(stockCount(r), prev - 3, "only matched triple removed");
      prev -= 3;
      r.forEach((x,i) => {
        if (closed[i]) assert.ok(x.kapali, "closed shelf never reopens");
        if (x.kapali) assert.ok(x.on.every(u => u == null) && !x.arka.length);
      });
      assert.ok(!K.RF.sikisti(r));
    }
    assert.ok(K.RF.bitti(r));
    assert.ok(r.every(x => x.kapali));
    assert.strictEqual(stockCount(r), 0);
  }
});
test("Raf: arka stok tükenmeden kapatma; son ürünü taşıyınca da kapat; iki boş raf kalmasın", () => {
  const r = [{ on: [7,7,null], arka: [[8,8,null]] }, { on: [7,null,null], arka: [[8,null,null]] }];
  assert.ok(K.RF.tasi(r,1,0,0)); 
  assert.deepStrictEqual(r[0].on,[8,8,null]); assert.deepStrictEqual(r[1].on,[8,null,null]);
  assert.ok(r.every(x => !x.kapali)); assert.strictEqual(stockCount(r),3);
  assert.ok(K.RF.tasi(r,1,0,0)); assert.ok(r.every(x => x.kapali)); assert.ok(K.RF.bitti(r));
  assert.strictEqual(K.RF.koy(r,1,0,0,0),-1);
  const p = [{on:[1,null,null],arka:[]},{on:[2,null,null],arka:[]}];
  assert.ok(K.RF.tasi(p,0,0,1)); assert.ok(p[0].kapali); assert.strictEqual(stockCount(p),2);
  assert.strictEqual(K.RF.koy(p,1,0,0,0),-1);
  assert.ok(K.RF.sikisti([{on:[1,2,3],arka:[]},{on:[null,null,null],arka:[],kapali:true},{on:[4,5,6],arka:[]}]));
});
test("Raf: arka sıradaki hazır üçlü zincirleme temizlenir; kapalı kasa animasyonu yeniden başlamaz", () => {
  const r = [{on:[1,1,1],arka:[[2,2,2],[3,null,null]]},{on:[3,3,null],arka:[]}];
  assert.strictEqual(K.RF.temizle(r),2); assert.deepStrictEqual(r[0].on,[3,null,null]); assert.ok(!r[0].kapali);
  assert.ok(K.RF.tasi(r,0,0,1)); assert.ok(K.RF.bitti(r));
  const src = require("node:fs").readFileSync(require.resolve("../arena-oyunlar3.js"),"utf8");
  assert.ok(!/animation:rfoKasa/.test(src));
  assert.ok(src.includes('class="sira arka" aria-hidden="true"'));
});
test("Halka Çöz: takılı halka döner, serbest halka çıkar, ipucuyla her tahta biter", () => {
  const o = { R: 1, C: 2, h: [{ a: 0, r: 0 }, { a: 0, r: 1 }] };
  assert.ok(K.HC.takili(o, 0, 1));
  assert.strictEqual(K.HC.dokun(o, 0), "dondu"); // açıklık sağa (komşuya) döndü
  assert.ok(K.HC.serbest(o, 0));
  assert.strictEqual(K.HC.dokun(o, 0), "cikti");
  assert.strictEqual(K.HC.kalan(o), 1);
  for (let n = 0; n < 40; n++) {
    const b = K.HC.uret(4 + (n % 6), 4 + (n % 4), 6);
    let adim = 0;
    while (K.HC.kalan(b) && adim++ < 5000) { const ip = K.HC.ipucu(b); assert.ok(ip); K.HC.dokun(b, ip.i); }
    assert.strictEqual(K.HC.kalan(b), 0);
  }
});
test("Halkalar petek: kelepçe tutan halka dönmez; hedef dönünce kelepçe sıyrılır; her seviye biter", () => {
  // 1. seviye (sahip 2026-12-19 ekran görüntüsü): yeşil turuncuyu, kırmızı yeşili kavrar
  const o = K.HX.uret(1, 7);
  const [tur, yes, kir] = [0, 1, 2];
  assert.ok(K.HX.kilitli(o, kir), "kırmızı dönmemeli");
  assert.ok(K.HX.kilitli(o, yes), "yeşil dönmemeli");
  assert.ok(!K.HX.kilitli(o, tur), "turuncu döner");
  assert.strictEqual(K.HX.dokun(o, kir), "kilitli");
  assert.strictEqual(o.h[kir].a, 5, "kilitli halkanın açıklığı değişmez");
  assert.strictEqual(K.HX.dondur(o, tur, 1), 1, "turuncunun açıklığı kelepçeye gelince yeşil bırakılır");
  assert.ok(K.HX.serbest(o, tur));
  assert.strictEqual(K.HX.dokun(o, tur), "cikti");
  assert.ok(!K.HX.kilitli(o, yes) && K.HX.kilitli(o, kir), "sonra yeşil döner, kırmızı hâlâ dönmez");
  assert.strictEqual(K.HX.dondur(o, yes, 3), 1);
  assert.strictEqual(K.HX.dokun(o, yes), "cikti");
  assert.ok(K.HX.serbest(o, kir));
  assert.strictEqual(K.HX.dokun(o, kir), "cikti");
  assert.strictEqual(K.HX.kalan(o), 0);
  for (let sev = 1; sev <= 40; sev++) {
    const b = K.HX.uret(sev, 7);
    assert.ok(K.HX.bagli(b.h.map(x => [x.q, x.r])));
    b.kl.forEach(c => { if (c.on) { assert.notStrictEqual(b.h[c.t].a, c.y, "kelepçe baştan açıkta durmaz"); assert.notStrictEqual(b.h[c.s].a, c.u); } });
    let adim = 0;
    while (K.HX.kalan(b) && adim++ < 20000) {
      const ip = K.HX.ipucu(b); assert.ok(ip, "seviye " + sev + " ipucu");
      assert.ok(!K.HX.kilitli(b, ip.i));
      while (b.h[ip.i] && b.h[ip.i].a !== ip.a) assert.notStrictEqual(K.HX.dokun(b, ip.i), "kilitli");
      if (b.h[ip.i]) K.HX.dokun(b, ip.i);
      b.h.forEach((x, j) => { if (x && K.HX.serbest(b, j)) b.h[j] = null; });
    }
    assert.strictEqual(K.HX.kalan(b), 0, "seviye " + sev);
  }
});

test("Halkalar video seviyeleri (sahip 2026-12-20): ilk dört seviye kelepçeli ve çözülebilir; kapalı şekiller hiç tutulmaz", () => {
  for (let sev = 1; sev <= 4; sev++) {
    const b = K.HX.elle(sev);
    assert.ok(b && b.h.length >= 2, "seviye " + sev);
    assert.ok(!b.h.some((x, j) => K.HX.serbest(b, j)), "baştan serbest halka yok");
    b.kl.forEach(c => {
      assert.ok(K.HX.YON.some(y => b.h[c.s].q + y[0] === b.h[c.t].q && b.h[c.s].r + y[1] === b.h[c.t].r), "kelepçe komşu halkalar arasında");
      assert.strictEqual(b.h[c.s].q + K.HX.YON[c.u][0], b.h[c.t].q);
      assert.strictEqual(b.h[c.s].r + K.HX.YON[c.u][1], b.h[c.t].r);
      assert.notStrictEqual(b.h[c.t].a, c.y, "açıklık baştan kelepçede değil");
      if (b.h[c.s].f === "c") assert.notStrictEqual(b.h[c.s].a, c.u);
      assert.strictEqual(b.h[c.t].f, "c", "kare/altıgen hiç tutulmaz");
    });
    let adim = 0;
    while (K.HX.kalan(b) && adim++ < 500) {
      const ip = K.HX.ipucu(b); assert.ok(ip, "seviye " + sev + " ipucu");
      while (b.h[ip.i] && b.h[ip.i].a !== ip.a) K.HX.dondur(b, ip.i, 1);
      b.h.forEach((x, j) => { if (x && K.HX.serbest(b, j)) b.h[j] = null; });
    }
    assert.strictEqual(K.HX.kalan(b), 0, "seviye " + sev + " biter");
  }
  assert.strictEqual(K.HX.elle(5), null);
});
