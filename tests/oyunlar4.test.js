const test = require("node:test");
const assert = require("node:assert");
const { KZ, RY, KP, MG } = require("../arena-oyunlar4.js");

test("Kule Zıpla: her katta boşluk var, ilk kat tehlikesiz, son kat bitiş", () => {
  for (let sev = 1; sev < 8; sev++) {
    const k = KZ.seviye(sev);
    assert.ok(k[k.length - 1].every((x) => x === 3));
    assert.ok(!k[0].includes(2));
    k.slice(0, -1).forEach((d) => { assert.ok(d.includes(0)); assert.ok(d.includes(1)); });
  }
  assert.strictEqual(KZ.dilim(0), 0);
  assert.strictEqual(KZ.dilim(-0.01), 11);
});

test("Renk Yolu: üretilen bulmacanın çözümü geçerli, yanlış yol kabul edilmez", () => {
  for (let sev = 1; sev < 15; sev++) {
    const b = RY.uret(sev);
    assert.ok(RY.bitti(b, b.cozum), "seviye " + sev);
    const kotu = b.cozum.map((y) => y.slice());
    kotu[0] = kotu[0].slice(0, -1).concat([]);
    assert.ok(!RY.bitti(b, kotu));
  }
});

test("Kart Partisi: deste 108 kart, uyma kuralı", () => {
  assert.strictEqual(KP.deste().length, 108);
  const ust = { r: "k", t: "5" };
  assert.ok(KP.uyar({ r: "k", t: "2" }, ust, "k"));
  assert.ok(KP.uyar({ r: "m", t: "5" }, ust, "k"));
  assert.ok(KP.uyar({ r: "x", t: "+4" }, ust, "k"));
  assert.ok(!KP.uyar({ r: "m", t: "2" }, ust, "k"));
  assert.strictEqual(KP.bot([{ r: "m", t: "2" }], ust, "k"), -1);
  assert.strictEqual(KP.bot([{ r: "x", t: "renk" }, { r: "k", t: "9" }], ust, "k"), 1);
});

test("Mangala: dağıtma, hazineye düşünce tekrar, çift alma, boş kuyu", () => {
  const b = MG.yeni();
  let r = MG.oyna(b, 2, 0); // 4 taş: 2,3,4,5'e birer; son 5. kuyu
  assert.deepStrictEqual(r.b.slice(0, 7), [4, 4, 1, 5, 5, 5, 0]);
  r = MG.oyna(b, 3, 0); // 3,4,5,6 → son hazine
  assert.ok(r.tekrar); assert.strictEqual(r.b[6], 1);
  // rakip kuyusunu çift yapma
  const c = MG.yeni(); c[5] = 3; c[7] = 1; // 5,6,7 → 7'de 2 taş: alınır
  r = MG.oyna(c, 5, 0); assert.strictEqual(r.b[7], 0); assert.strictEqual(r.b[6], 1 + 2);
  // tek taş bir sonraki kuyuya geçer; boş kuyuya düşünce karşıyı alır
  const d = MG.yeni(); d[0] = 1; d[1] = 0; d[11] = 5;
  r = MG.oyna(d, 0, 0); assert.strictEqual(r.b[1], 0); assert.strictEqual(r.b[11], 0); assert.strictEqual(r.b[6], 6);
  // taşlar korunur
  const t = MG.oyna(MG.yeni(), 8, 1).b.reduce((a, x) => a + x, 0); assert.strictEqual(t, 48);
  assert.ok(MG.hamleler(MG.yeni(), 1).includes(MG.bot(MG.yeni(), 3)));
});
