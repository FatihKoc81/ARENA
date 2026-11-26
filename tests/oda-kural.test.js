const test = require("node:test");
const assert = require("node:assert");
const K = require("../oda-kural.js");

test("XOX: sıra, geçersiz hamle ve kazanma", () => {
  let s = K.ticTacToe.yeni();
  assert.strictEqual(K.ticTacToe.hamle(s, 1, 0), null, "sırası olmayan oynayamaz");
  s = K.ticTacToe.hamle(s, 0, 0);
  assert.strictEqual(s.b[0], "X");
  assert.strictEqual(K.ticTacToe.hamle(s, 1, 0), null, "dolu kare");
  s = K.ticTacToe.hamle(s, 1, 3);
  s = K.ticTacToe.hamle(s, 0, 1);
  s = K.ticTacToe.hamle(s, 1, 4);
  s = K.ticTacToe.hamle(s, 0, 2);
  assert.strictEqual(s.kz, 0);
  assert.strictEqual(K.ticTacToe.hamle(s, 1, 8), null, "bitmiş oyunda hamle yok");
});

test("XOX: berabere", () => {
  let s = K.ticTacToe.yeni();
  [[0, 0], [1, 1], [0, 2], [1, 4], [0, 3], [1, 5], [0, 7], [1, 6], [0, 8]].forEach(([k, i]) => { s = K.ticTacToe.hamle(s, k, i); assert.ok(s); });
  assert.strictEqual(s.kz, 2);
});

test("Dörtlü: taş en alta düşer, dikey dörtlü kazanır, dolu sütun reddedilir", () => {
  let s = K.connectFour.yeni();
  s = K.connectFour.hamle(s, 0, 3);
  assert.strictEqual(s.b[5 * 7 + 3], "K");
  s = K.connectFour.hamle(s, 1, 4);
  s = K.connectFour.hamle(s, 0, 3);
  s = K.connectFour.hamle(s, 1, 4);
  s = K.connectFour.hamle(s, 0, 3);
  s = K.connectFour.hamle(s, 1, 4);
  s = K.connectFour.hamle(s, 0, 3);
  assert.strictEqual(s.kz, 0);
  let t = K.connectFour.yeni();
  for (let i = 0; i < 6; i++) t = K.connectFour.hamle(t, i % 2, 0);
  assert.strictEqual(K.connectFour.hamle(t, 0, 0), null);
});

test("Dama: başlangıç, alma zorunluluğu, art arda alma ve kazanma", () => {
  const D = K.checkers;
  let s = D.yeni();
  assert.strictEqual(D.say(s.b, 0), 12);
  assert.strictEqual(D.say(s.b, 1), 12);
  assert.strictEqual(D.yasal(s, 1).length, 0, "ilk hamle koltuk 0'ın");
  assert.ok(D.yasal(s, 0).length > 0);
  // Elle kurulan konum: kırmızı taş 45 (r5,c5), siyah 36 (r4,c4) ve 20 (r2,c4) → 45→27 alır, sonra 27→13 zinciri.
  const a = new Array(64).fill(".");
  a[45] = "r"; a[36] = "b"; a[20] = "b"; a[7] = "b";
  s = { b: a.join(""), sira: 0, kz: -1, n: 0, f: -1, son: null };
  const yasal = D.yasal(s, 0);
  assert.ok(yasal.every((m) => m.cap >= 0), "alma varsa yalnızca alma yasal");
  assert.strictEqual(D.hamle(s, 0, { from: 45, to: 38 }), null, "alma varken düz hamle reddedilir");
  s = D.hamle(s, 0, { from: 45, to: 27 });
  assert.strictEqual(s.sira, 0, "zincir sürüyor");
  assert.strictEqual(s.f, 27);
  s = D.hamle(s, 0, { from: 27, to: 13 });
  assert.strictEqual(s.f, -1);
  assert.strictEqual(s.sira, 1);
  assert.strictEqual(D.say(s.b, 1), 1);
  // siyahın son taşı alınınca kırmızı kazanır
  const b2 = new Array(64).fill(".");
  b2[28] = "r"; b2[21] = "b";
  let s2 = { b: b2.join(""), sira: 0, kz: -1, n: 0, f: -1, son: null };
  s2 = D.hamle(s2, 0, { from: 28, to: 14 });
  assert.strictEqual(s2.kz, 0);
});

test("Dama: son sıraya varan taş dama olur", () => {
  const D = K.checkers;
  const a = new Array(64).fill(".");
  a[10] = "r"; a[63] = "b";
  let s = { b: a.join(""), sira: 0, kz: -1, n: 0, f: -1, son: null };
  s = D.hamle(s, 0, { from: 10, to: 1 });
  assert.strictEqual(s.b[1], "R");
});

test("Tohumlu rastgele: aynı tohum aynı dizi", () => {
  const r1 = K.rastgele(12345), r2 = K.rastgele(12345), r3 = K.rastgele(999);
  const a = [r1(), r1(), r1()], b = [r2(), r2(), r2()];
  assert.deepStrictEqual(a, b);
  assert.notStrictEqual(a[0], r3());
  a.forEach((x) => assert.ok(x >= 0 && x < 1));
});

test("Yarış sıralaması: bitiren > puan > süre", () => {
  const s = K.sirala([
    { ad: "A", k: false, p: 900, s: 0 },
    { ad: "B", k: true, p: 100, s: 60000 },
    { ad: "C", k: true, p: 100, s: 30000 },
    { ad: "D", k: false, p: 950, s: 0 }
  ]);
  assert.deepStrictEqual(s.map((x) => x.ad), ["C", "B", "D", "A"]);
});

test("Yarış: tamamlamayanlar arasında süre ayırt etmez; eşitlik", () => {
  const a = { ad: "A", k: false, p: 50, s: 10000 }, b = { ad: "B", k: false, p: 50, s: 90000 };
  assert.ok(K.esit(a, b));
  assert.ok(!K.esit({ k: true, p: 0, s: 1000 }, { k: true, p: 0, s: 2000 }));
  assert.ok(!K.esit(a, { k: false, p: 40 }));
});
