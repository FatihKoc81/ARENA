const test = require("node:test");
const assert = require("node:assert");
const K = require("../oda-kural.js");

test("XOX: sıra, geçersiz hamle ve kazanma", () => {
  let s = K.xox.yeni();
  assert.strictEqual(K.xox.hamle(s, 1, 0), null, "sırası olmayan oynayamaz");
  s = K.xox.hamle(s, 0, 0);
  assert.strictEqual(s.b[0], "X");
  assert.strictEqual(K.xox.hamle(s, 1, 0), null, "dolu kare");
  s = K.xox.hamle(s, 1, 3);
  s = K.xox.hamle(s, 0, 1);
  s = K.xox.hamle(s, 1, 4);
  s = K.xox.hamle(s, 0, 2);
  assert.strictEqual(s.kz, 0);
  assert.strictEqual(K.xox.hamle(s, 1, 8), null, "bitmiş oyunda hamle yok");
});

test("XOX: berabere", () => {
  let s = K.xox.yeni();
  [[0, 0], [1, 1], [0, 2], [1, 4], [0, 3], [1, 5], [0, 7], [1, 6], [0, 8]].forEach(([k, i]) => { s = K.xox.hamle(s, k, i); assert.ok(s); });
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

test("Türk daması (çevrimiçi): düz gider, zorunlu ve en çok alma, art arda alma, kazanma", () => {
  const D = K.checkers;
  let s = D.yeni();
  assert.strictEqual(D.say(s.b, 0), 16); assert.strictEqual(D.say(s.b, 1), 16);
  assert.strictEqual(D.yasal(s, 1).length, 0, "ilk hamle koltuk 0'ın");
  assert.ok(D.yasal(s, 0).every(m => m.to === m.from - 8), "açılışta yalnız ileri");
  const a = new Array(64).fill(".");
  a[48] = "r"; a[40] = "b"; a[24] = "b"; a[53] = "r"; a[54] = "b"; a[7] = "b";
  s = { b: a.join(""), sira: 0, kz: -1, n: 0, f: -1, son: null };
  assert.deepStrictEqual(D.yasal(s, 0).map(m => [m.from, m.to]), [[48, 32]], "en çok alan dizi zorunlu");
  s = D.hamle(s, 0, { from: 48, to: 32 });
  assert.strictEqual(s.sira, 0); assert.strictEqual(s.f, 32); assert.strictEqual(s.b[40], ".", "alınan taş hemen kalkar");
  s = D.hamle(s, 0, { from: 32, to: 16 });
  assert.strictEqual(s.f, -1); assert.strictEqual(s.sira, 1);
  const b2 = new Array(64).fill("."); b2[28] = "r"; b2[20] = "b";
  let s2 = { b: b2.join(""), sira: 0, kz: -1, n: 0, f: -1, son: null };
  s2 = D.hamle(s2, 0, { from: 28, to: 12 });
  assert.strictEqual(s2.kz, 0);
});

test("Türk daması (çevrimiçi): son sıraya varan dama olur, dama uzun gider", () => {
  const D = K.checkers;
  const a = new Array(64).fill(".");
  a[10] = "r"; a[63] = "b";
  let s = { b: a.join(""), sira: 0, kz: -1, n: 0, f: -1, son: null };
  s = D.hamle(s, 0, { from: 10, to: 2 });
  assert.strictEqual(s.b[2], "R");
  s.sira = 0;
  assert.ok(D.yasal(s, 0).some(m => m.to === 58), "dama uzun gider");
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

// SOS (sahip 2026-11-28: XOX yerine SOS; kimlik ticTacToe kaldı)
test("SOS: S-O-S yapan puan alır ve tekrar oynar, tahta dolunca çok puanlı kazanır", () => {
  const S = K.ticTacToe; let s = S.yeni();
  assert.strictEqual(s.b.length, 36);
  assert.strictEqual(S.hamle(s, 1, 0), null, "sırası olmayan oynayamaz");
  s = S.hamle(s, 0, 0 * 2);          // S (0,0)
  s = S.hamle(s, 1, 6 * 2 + 1);      // O (1,0)
  s = S.hamle(s, 0, 1 * 2 + 1);      // O (0,1): SOS yok
  assert.strictEqual(s.sira, 1); assert.strictEqual(s.s0, 0);
  s = S.hamle(s, 1, 2 * 2);          // S (0,2) → S O S
  assert.strictEqual(s.s1, 1); assert.strictEqual(s.sira, 1, "SOS yapan tekrar oynar");
  assert.strictEqual(S.hamle(s, 1, 0), null, "dolu kare");
  assert.deepStrictEqual(S.hatlar(s.b), [[0, 1, 2]]);
  // bot oyunu sonuna kadar oynar, geçersiz hamle üretmez
  let g = S.yeni(), k = 0;
  while (g.kz === -1 && k < 200) { const y = S.hamle(g, g.sira, S.botHamle(g.b)); assert.ok(y); g = y; k++; }
  assert.ok(g.kz === 0 || g.kz === 1 || g.kz === 2);
  assert.strictEqual(g.b.indexOf("."), -1);
});
test("SOS botu: yapabildiği SOS'u kaçırmaz", () => {
  const S = K.ticTacToe, b = "SO" + ".".repeat(34);
  const m = S.botHamle(b, () => 0);
  assert.strictEqual(m, 2 * 2, "S'yi (0,2)'ye koymalı");
});

test("Satranç: çoban matı, sıra ve geçersiz hamle", () => {
  const S = K.satranc, kare = (a) => "abcdefgh".indexOf(a[0]) + (8 - Number(a[1])) * 8;
  assert.ok(K.varMi("satranc") && K.varMi("xox"));
  let s = S.yeni();
  assert.strictEqual(S.yasal(s, 0).length, 20);
  assert.strictEqual(S.hamle(s, 1, { from: kare("e7"), to: kare("e5") }), null, "sırası olmayan oynayamaz");
  assert.strictEqual(S.hamle(s, 0, { from: kare("e2"), to: kare("e5") }), null, "kural dışı");
  const dizi = [["e2", "e4"], ["e7", "e5"], ["f1", "c4"], ["b8", "c6"], ["d1", "h5"], ["g8", "f6"], ["h5", "f7"]];
  dizi.forEach(([f, t], i) => { s = S.hamle(JSON.parse(JSON.stringify(s)), i % 2, { from: kare(f), to: kare(t) }); assert.ok(s, f + t); });
  assert.strictEqual(s.kz, 0, "beyaz mat etti");
  assert.strictEqual(S.sahta(s), kare("e8"));
  assert.strictEqual(S.hamle(s, 1, { from: kare("e8"), to: kare("f7") }), null, "oyun bitti");
});

const kareS = (a) => "abcdefgh".indexOf(a[0]) + (8 - Number(a[1])) * 8;
function tahtaS(t, ek) {
  const b = new Array(64).fill(".");
  Object.keys(t).forEach((k) => { b[kareS(k)] = t[k]; });
  return Object.assign({ b: b.join(""), sira: 0, kz: -1, n: 0, f: -1, son: null, rok: "-", ep: -1, y50: 0 }, ek || {});
}

test("Satranç: rok, geçerken alma ve terfi", () => {
  const S = K.satranc;
  let y = S.hamle(tahtaS({ e1: "K", h1: "R", e8: "k" }, { rok: "K" }), 0, { from: kareS("e1"), to: kareS("g1") });
  assert.ok(y && y.b[kareS("g1")] === "K" && y.b[kareS("f1")] === "R" && y.rok === "-", "kısa rok");
  y = S.hamle(tahtaS({ e1: "K", e5: "P", d5: "p", e8: "k" }, { ep: kareS("d6") }), 0, { from: kareS("e5"), to: kareS("d6") });
  assert.ok(y && y.b[kareS("d6")] === "P" && y.b[kareS("d5")] === ".", "geçerken alma");
  y = S.hamle(tahtaS({ e1: "K", b7: "P", h8: "k" }), 0, { from: kareS("b7"), to: kareS("b8") });
  assert.ok(y && y.b[kareS("b8")] === "Q", "terfi vezir");
  assert.strictEqual(S.hamle(tahtaS({ e1: "K", e2: "R", e8: "r", h8: "k" }), 0, { from: kareS("e2"), to: kareS("d2") }), null, "açmaz: şahı açık bırakan hamle yok");
});

test("Satranç: pat ve yetersiz taş berabere", () => {
  const S = K.satranc;
  let y = S.hamle(tahtaS({ e1: "K", c4: "B", d5: "n", e8: "k" }), 0, { from: kareS("c4"), to: kareS("d5") });
  assert.ok(y); assert.strictEqual(y.kz, 2, "şah+fil × şah");
  y = S.hamle(tahtaS({ g6: "K", c7: "Q", h8: "k" }), 0, { from: kareS("c7"), to: kareS("f7") });
  assert.ok(y); assert.strictEqual(y.kz, 2, "pat");
});
