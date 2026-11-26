const test = require("node:test");
const assert = require("node:assert");
const M = require("../sudoku-pro.js");

function rng(seed) { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }
const ilkBos = (st) => st.tahta.findIndex((v) => !v);

test("üretilen bulmaca tek çözümlü ve çözümle uyumlu", () => {
  for (const z of M.ZORLUKLAR) {
    const st = M.yeniOyun(z, rng(7));
    assert.strictEqual(M.cozumSay(st.tahta, 2), 1);
    st.tahta.forEach((v, i) => { if (v) assert.strictEqual(v, st.cozum[i]); });
    assert.ok(st.tahta.filter((v) => !v).length >= 30, z);
  }
});

test("hücre puanı 250'den başlar, zamanla azalır, en az 50", () => {
  assert.strictEqual(M.hucrePuani(0), 250);
  assert.strictEqual(M.hucrePuani(21), 250);
  assert.strictEqual(M.hucrePuani(23), 248);
  assert.strictEqual(M.hucrePuani(37), 234);
  assert.strictEqual(M.hucrePuani(9999), 50);
});

test("doğru rakam puan verir, aynı hücre ikinci kez puan vermez", () => {
  const st = M.yeniOyun("Kolay", rng(3)), i = ilkBos(st);
  const o = M.yerlestir(st, i, st.cozum[i], 0);
  assert.strictEqual(o[0].tur, "dogru"); assert.strictEqual(st.puan, 250);
  M.geriAl(st); assert.strictEqual(st.tahta[i], 0);
  M.yerlestir(st, i, st.cozum[i], 0);
  assert.strictEqual(st.puan, 250);
});

test("yanlış rakam hata sayar, hücre boş kalır, 3 hatada oyun biter", () => {
  const st = M.yeniOyun("Kolay", rng(5)), i = ilkBos(st), yanlis = (st.cozum[i] % 9) + 1;
  for (let k = 1; k <= 3; k++) {
    const o = M.yerlestir(st, i, yanlis, 0);
    assert.strictEqual(o[0].tur, "yanlis"); assert.strictEqual(st.hata, k); assert.strictEqual(st.tahta[i], 0);
  }
  assert.ok(st.bitti && st.kaybetti);
  assert.deepStrictEqual(M.yerlestir(st, i, st.cozum[i], 0), []);
});

test("bir rakamın 9'u tamamlanınca +150 bonus, tahta bitince kazanır", () => {
  const st = M.yeniOyun("Kolay", rng(11));
  let bonus = 0, kazandi = false;
  for (let i = 0; i < 81; i++) if (!st.tahta[i]) M.yerlestir(st, i, st.cozum[i], 0).forEach((o) => { if (o.tur === "rakamBitti") bonus++; if (o.tur === "kazandi") kazandi = true; });
  assert.ok(bonus >= 1 && bonus <= 9); assert.ok(kazandi); assert.ok(st.bitti && !st.kaybetti);
});

test("Hızlı Kalem adayları yazar, tekrar basınca siler; doğru rakam komşu notları temizler", () => {
  const st = M.yeniOyun("Kolay", rng(13)), i = ilkBos(st);
  M.hizliKalem(st);
  const aday = M.adaylar(st.tahta, i).reduce((m, v) => m | (1 << (v - 1)), 0);
  assert.strictEqual(st.notlar[i], aday);
  M.yerlestir(st, i, st.cozum[i], 0);
  const bit = 1 << (st.cozum[i] - 1);
  for (let j = 0; j < 81; j++) if (M.komsuMu(i, j)) assert.strictEqual(st.notlar[j] & bit, 0);
  M.hizliKalem(st);
  assert.ok(st.notlar.every((n) => n === 0));
});

test("kalem notu açılıp kapanır, sil notu temizler; ipucu doğru rakamı puansız yazar", () => {
  const st = M.yeniOyun("Kolay", rng(17)), i = ilkBos(st);
  M.notDegistir(st, i, 2); assert.strictEqual(st.notlar[i], 2);
  M.notDegistir(st, i, 5); M.notDegistir(st, i, 2); assert.strictEqual(st.notlar[i], 16);
  assert.ok(M.sil(st, i)); assert.strictEqual(st.notlar[i], 0);
  const r = M.ipucu(st, i);
  assert.strictEqual(r.i, i); assert.strictEqual(st.tahta[i], st.cozum[i]);
  assert.strictEqual(r.olaylar[0].puan, 0);
});
