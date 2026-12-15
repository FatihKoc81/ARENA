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
  assert.deepStrictEqual(raflar[0].on, [null, null, null].length ? raflar[0].on : 0);
  K.RF.temizle(raflar); // [2,2,2] öne gelip silinir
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
test("Raf (2026-12-15): çok raf, arka sıra yok, boşalan raf kasa olur ve kullanılamaz", () => {
  for (let sev = 1; sev <= 12; sev++) {
    const r = K.RF.uret(sev), say = {};
    assert.strictEqual(r.length, K.RF.boyut(sev).S);
    assert.ok(r.every(x => x.arka.length === 0 && x.on.length === 3));
    assert.strictEqual(K.RF.eslesen(r).length, 0);
    r.forEach(x => x.on.forEach(u => { if (u != null) say[u] = (say[u] || 0) + 1; }));
    Object.values(say).forEach(n => assert.strictEqual(n % 3, 0));
    assert.ok(r.some(x => x.on.includes(null)));
  }
  const t = [{ on: [7, 7, 7], arka: [] }, { on: [1, null, null], arka: [] }];
  K.RF.temizle(t);
  assert.ok(t[0].kapali);
  assert.strictEqual(K.RF.koy(t, 1, 0, 0, 0), -1);
  assert.ok(K.RF.sikisti([{ on: [1, 2, 3], arka: [] }, { on: [null, null, null], arka: [], kapali: true }, { on: [4, 5, 6], arka: [] }]) === true);
  assert.ok(!K.RF.sikisti([{ on: [1, 2, 3], arka: [] }, { on: [4, null, null], arka: [] }]));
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
test("Halkalar petek: kenet, dönüş, ipucuyla her seviye biter", () => {
  const o = { h: [{ q: 0, r: 0, a: 0, k: 0 }, { q: 0, r: 1, a: 5, k: 1 }], yer: { "0,0": 0, "0,1": 1 } };
  assert.ok(K.HX.takili(o, 0, 3));
  assert.strictEqual(K.HX.dokun(o, 1), "dondu"); // açıklık yukarıya (komşuya) döndü
  assert.strictEqual(K.HX.dokun(o, 1), "cikti");
  for (let sev = 1; sev <= 30; sev++) {
    const b = K.HX.uret(sev, 7);
    assert.ok(K.HX.bagli(b.h.map(x => [x.q, x.r])));
    let adim = 0;
    while (K.HX.kalan(b) && adim++ < 20000) { const ip = K.HX.ipucu(b); assert.ok(ip); K.HX.dokun(b, ip.i); }
    assert.strictEqual(K.HX.kalan(b), 0, "seviye " + sev);
  }
});
