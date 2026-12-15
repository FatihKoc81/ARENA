const test = require("node:test");
const assert = require("node:assert");
const M = require("../mat-bulmaca.js");

function rng(seed) { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }

test("her zorlukta geçerli, tek çözümlü bulmaca üretilir", () => {
  for (const z of M.ZORLUKLAR) for (let s = 1; s <= 6; s++) {
    const st = M.yeniBulmaca(z, rng(s * 31 + z.length));
    assert.ok(st.esit.length >= 3, z + " denklem sayısı " + st.esit.length);
    assert.ok(st.sut <= M.ZORLUK[z].en && st.sat <= M.ZORLUK[z].boy, z + " boyut");
    for (const e of st.esit) {
      const [a, , b, , c] = e.h.map((k) => st.hucre[k].v);
      assert.strictEqual(M.hesap(a, e.op, b), c, z + " denklem tutmalı");
      assert.strictEqual(st.hucre[e.h[3]].v, "=");
    }
    assert.ok(st.gizli.length >= 3, z + " gizli");
    assert.deepStrictEqual(st.havuz.map((t) => t.v).sort((a, b) => a - b), st.gizli.map((k) => st.cozum[k]).sort((a, b) => a - b));
    assert.strictEqual(M.cozumSay(st, st.gizli, st.havuz.map((t) => t.v), 2, 200000), 1, z + " tek çözüm");
  }
});

test("doğru taşlarla çözülür; geri al ve çıkar çalışır", () => {
  const st = M.yeniBulmaca("Orta", rng(5));
  const k0 = st.gizli[0];
  const yanlis = st.havuz.find((t) => t.v !== st.cozum[k0]);
  if (yanlis) { M.koyTas(st, k0, yanlis.id); assert.strictEqual(M.deger(st, k0), yanlis.v); M.geriAl(st); assert.strictEqual(M.deger(st, k0), undefined); }
  for (const k of st.gizli) {
    const t = st.havuz.find((x) => !x.yer && x.v === st.cozum[k]);
    assert.ok(M.koyTas(st, k, t.id));
  }
  assert.ok(M.bitti(st));
  M.cikar(st, st.gizli[0]); assert.ok(!M.bitti(st));
  M.geriAl(st); assert.ok(M.bitti(st));
});

test("ipucu yanlış konan sayıyı da düzeltir", () => {
  const st = M.yeniBulmaca("Kolay", rng(9));
  const [k0, k1] = st.gizli;
  const t = st.havuz.find((x) => x.v === st.cozum[k0]);
  if (st.cozum[k1] !== st.cozum[k0]) {
    M.koyTas(st, k1, t.id); // k0'ın sayısı k1'e konmuş
    assert.strictEqual(M.ipucuVer(st, k0), k0);
    assert.strictEqual(M.deger(st, k0), st.cozum[k0]);
    assert.strictEqual(st.ipucu, 1);
  }
  while (M.ipucuVer(st)) {}
  assert.ok(M.bitti(st));
});

test("denklem üretici sabit değeri doğru yere koyar", () => {
  const r = rng(3);
  for (const op of ["+", "-", "×", "÷"]) for (let k = 0; k < 3; k++) for (let v = 2; v <= 60; v += 7) {
    const d = M.denklem(r, op, k, v, 99);
    if (!d) continue;
    assert.strictEqual(d[k], v); assert.strictEqual(M.hesap(d[0], op, d[1]), d[2]);
  }
});

test("günlük görevler gün değişince sıfırlanır, hedefte durur", () => {
  let g = M.gunluk(null, "2026-12-15");
  assert.deepStrictEqual([g.d, g.m, g.s], [0, 0, 0]);
  g = M.gunlukIlerle(g, 7, false); g = M.gunlukIlerle(g, 7, true);
  assert.deepStrictEqual([g.d, g.m, g.s], [14, 1, 2]);
  for (let i = 0; i < 30; i++) g = M.gunlukIlerle(g, 10, true);
  assert.deepStrictEqual([g.d, g.m, g.s], [100, 1, 10]);
  assert.strictEqual(M.gunlukTamam(g), 3);
  assert.strictEqual(M.gunluk(g, "2026-12-15"), g);
  assert.strictEqual(M.gunluk(g, "2026-12-16").d, 0);
});

test("XP seviye atlatır, artan XP taşınır", () => {
  assert.strictEqual(M.xpKazanc("Kolay", 6), 60);
  assert.ok(M.xpKazanc("Uzman", 6) > M.xpKazanc("Kolay", 6));
  const p = M.xpEkle({ lv: 1, xp: 160 }, 60);
  assert.deepStrictEqual(p, { lv: 2, xp: 20, atla: 1 });
  assert.strictEqual(M.altinKazanc("Kolay"), 10);
});

test("günlük meydan okuma her gün aynı bulmacayı verir", () => {
  const a = M.yeniBulmaca("Orta", M.tohumRng(M.gunTohum("2026-12-15")));
  const b = M.yeniBulmaca("Orta", M.tohumRng(M.gunTohum("2026-12-15")));
  const c = M.yeniBulmaca("Orta", M.tohumRng(M.gunTohum("2026-12-16")));
  assert.deepStrictEqual(a.hucre, b.hucre); assert.deepStrictEqual(a.gizli, b.gizli);
  assert.notDeepStrictEqual(a.hucre, c.hucre);
});
