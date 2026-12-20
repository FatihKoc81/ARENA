const test = require("node:test");
const assert = require("node:assert");
const M = require("../aslan-balon-motor.js");

function izgara(satirlar) { return satirlar.map((s, r) => { const a = new Array(M.satirBoy(r)).fill(null); s.forEach((v, c) => { if (v != null) a[c] = v; }); return a; }); }

test("komşular: çift ve tek satır", () => {
  assert.deepStrictEqual(M.komsular(0, 0).sort(), [[0, 1], [1, 0]].sort());
  assert.strictEqual(M.komsular(2, 5).length, 6);
  assert.strictEqual(M.komsular(1, 9).length, 5); // tek satır son hücre
});

test("üç aynı renk patlar, sarkan düşer", () => {
  const g = izgara([[0, 0, 1], [null, 2], [null, 2]]);
  M.koy(g, 0, 3, null);
  // (0,0),(0,1) kırmızı; (1,0) yerine kırmızı koy → üçlü
  M.koy(g, 1, 0, 0);
  const s = M.coz(g, 1, 0, "normal");
  assert.strictEqual(s.patla.length, 3);
  // (0,2) mavi tavanda kalır; (1,1) yeşil (0,2)'ye bağlı mı? (1,1) komşuları (0,1),(0,2) → bağlı, kalır
  assert.strictEqual(M.al(g, 0, 2), 1);
});

test("iki renk patlamaz", () => {
  const g = izgara([[0, 1]]); M.koy(g, 1, 0, 0);
  const s = M.coz(g, 1, 0, "normal"); assert.strictEqual(s.patla.length, 0); assert.strictEqual(M.sayi(g), 3);
});

test("bomba 2 halka = 19 hücre", () => { assert.strictEqual(M.halka(5, 5, 2).length, 19); });

test("prizma değdiği tüm renkleri patlatır", () => {
  const g = izgara([[0, 0, 1, 1], [2, null, 3]]);
  M.koy(g, 1, 1, 4); // prizma yerine renk 4 koyup prizma olarak çöz
  const s = M.coz(g, 1, 1, "prizma");
  assert.ok(s.patla.length >= 5);
});

test("altın aslan yanındaki patlamayla gider", () => {
  const g = izgara([[0, 0, M.ALTIN]]); M.koy(g, 1, 1, 0);
  const s = M.coz(g, 1, 1, "normal");
  assert.ok(s.patla.some(p => p[2] === M.ALTIN));
});

test("atış yolu tavanda durur ve duvardan seker", () => {
  const g = [];
  const y = M.yol(g, 11, 20, -Math.PI / 2, false);
  assert.deepStrictEqual(y.hucre, [0, 5]);
  const y2 = M.yol(g, 11, 20, -Math.PI / 2 - 0.9, false);
  assert.ok(y2.yol.length >= 3, "en az bir sekme");
});

test("atış dolu ızgarada boş komşuya yerleşir", () => {
  const b = M.bolum(1); const g = b.izgara;
  for (let a = -2.8; a <= -0.35; a += 0.05) {
    const y = M.yol(g, 11, 40, a, false);
    assert.ok(y.hucre, "hücre bulundu " + a);
    assert.strictEqual(M.al(g, y.hucre[0], y.hucre[1]), null);
  }
});

test("bölümler: 1. bölüm videodaki gibi 39 atış, ters üçgen, 2 gizli satır, altın aslan", () => {
  const b = M.bolum(1);
  assert.strictEqual(b.atis, 39); assert.strictEqual(b.gizli, 2); assert.strictEqual(b.renk, 3);
  assert.strictEqual(b.izgara[2].filter(v => v != null).length, 11);
  assert.strictEqual(b.izgara[8].filter(v => v != null).length, 5);
  assert.ok(b.izgara.some(s => s.includes(M.ALTIN)));
  for (let n = 1; n <= M.TOPLAM_BOLUM; n++) { const x = M.bolum(n); assert.ok(M.sayi(x.izgara) > 10, "bölüm " + n); assert.strictEqual(M.sarkanlar(x.izgara).length, 0); assert.ok(x.atis > 10); }
});

test("puan ve seri", () => { assert.strictEqual(M.puan(3, 0, 1), 500); assert.strictEqual(M.puan(3, 0, 3), 1500); assert.strictEqual(M.puan(0, 0, 2), 0); });
