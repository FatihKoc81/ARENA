// node --test tests/  → tavla kural motoru testleri
const test = require("node:test");
const assert = require("node:assert");
const T = require("../tavla-motor.js");

function bos() { const s = T.yeniOyun(); s.n.fill(0); return s; }

test("başlangıç dizilişi 15'er taş", () => {
  const s = T.yeniOyun();
  assert.strictEqual(s.n.filter(x => x > 0).reduce((a, b) => a + b, 0), 15);
  assert.strictEqual(-s.n.filter(x => x < 0).reduce((a, b) => a + b, 0), 15);
  assert.strictEqual(T.pip(s, 0), 167);
  assert.strictEqual(T.pip(s, 1), 167);
});

test("zar atınca kalan zarlar; çiftte dört hamle", () => {
  let s = T.zarAt(T.yeniOyun(), 3, 5);
  assert.deepStrictEqual(s.kalan, [3, 5]);
  s = T.zarAt(T.yeniOyun(), 4, 4);
  assert.deepStrictEqual(s.kalan, [4, 4, 4, 4]);
});

test("iki rakip taşlı nokta kapalı, tek taş kırılır", () => {
  let s = bos(); s.n[10] = 1; s.n[7] = -2; s.n[6] = -1; s.n[0] = -12; s.n[20] = 14;
  s = T.zarAt(s, 3, 4);
  const g = T.gecerli(s);
  assert.ok(!g.some(m => m.from === 10 && m.to === 7), "kapalı noktaya gidilmemeli");
  const vur = g.find(m => m.from === 10 && m.to === 6);
  assert.ok(vur && vur.hit);
  const r = T.uygula(s, vur);
  assert.strictEqual(r.bar[1], 1);
  assert.strictEqual(r.n[6], 1);
});

test("kırık taş varken önce bardan girilmeli", () => {
  let s = T.yeniOyun(); s.n[23] = 1; s.bar[0] = 1;
  s = T.zarAt(s, 6, 1);
  const g = T.gecerli(s);
  assert.ok(g.length > 0);
  assert.ok(g.every(m => m.from === T.BAR));
});

test("girilemiyorsa hamle yok", () => {
  let s = bos(); s.bar[0] = 1; s.n[5] = 14;
  for (let i = 18; i < 24; i++) s.n[i] = -2;
  s.n[0] = -3;
  s = T.zarAt(s, 2, 5);
  assert.strictEqual(T.gecerli(s).length, 0);
  assert.ok(T.turBitti(s));
});

test("toplama: tam zar ve geride taş yoksa büyük zar", () => {
  let s = bos(); s.n[2] = 1; s.n[0] = 1; s.off[0] = 13; s.n[23] = -15;
  s = T.zarAt(s, 6, 1);
  const g = T.gecerli(s);
  assert.ok(g.some(m => m.from === 2 && m.to === T.DIS && m.die === 6));
  assert.ok(g.some(m => m.from === 0 && m.to === T.DIS && m.die === 1));
});

test("taşlar evde değilken toplanamaz", () => {
  let s = bos(); s.n[2] = 14; s.n[8] = 1; s.n[23] = -15;
  s = T.zarAt(s, 3, 3);
  // ilk hamle 8 -> 5 olmalı ki sonra toplanabilsin; toplama hamlesi ilk adımda yok
  assert.ok(!T.gecerli(s).some(m => m.to === T.DIS));
});

test("iki zar da kullanılabiliyorsa ikisini kullanmak zorunlu", () => {
  // Beyaz tek taş 12'de; 6 ile 6'ya gidebilir ama sonra 1 kullanılamaz (5 kapalı) — 1 sonra 6 ise kullanılabilir
  let s = bos(); s.n[12] = 1; s.n[6] = 14; s.n[5] = -2; s.n[23] = -13;
  // 12 -6-> 6 sonra 6 -1-> 5 kapalı; 6'dan diğer taşlar 1 ile 5'e gidemez. 12 -1-> 11 sonra 11 -6-> 5 kapalı ama 6'dan 6->0 mümkün
  s = T.zarAt(s, 6, 1);
  const g = T.gecerli(s);
  assert.ok(g.length > 0);
  for (const m of g) {
    const r = T.uygula(s, m);
    assert.ok(T.gecerli(r).length > 0, "seçilen hamleden sonra ikinci zar kullanılabilmeli: " + JSON.stringify(m));
  }
});

test("yalnız bir zar kullanılabiliyorsa büyük olan", () => {
  let s = bos(); s.n[10] = 1; s.n[23] = -15;
  // 10 -> 4 (6) veya 10 -> 8 (2) mümkün; 4'ten 2 ile 2'ye, 8'den 6 ile 2'ye gidilebilir, yani ikisi de kullanılır. Bunu kapatalım:
  s.n[2] = -2; s.n[23] = -13;
  s = T.zarAt(s, 6, 2);
  const g = T.gecerli(s);
  assert.ok(g.every(m => m.die === 6), JSON.stringify(g));
});

test("15 taş toplanınca kazanır, mars kontrolü", () => {
  let s = bos(); s.n[0] = 1; s.off[0] = 14; s.n[23] = -15;
  s = T.zarAt(s, 1, 2);
  const m = T.gecerli(s).find(x => x.to === T.DIS);
  const r = T.uygula(s, m);
  assert.strictEqual(r.kazanan, 0);
  assert.strictEqual(r.mars, true);
});

test("normal(): Firebase'den gelen eksik dizileri düzeltir", () => {
  const s = T.normal({ n: { 0: -2, 23: 2 }, sira: 1, kalan: { 0: 3 }, zar: [3, 4], hamle: 5 });
  assert.strictEqual(s.n.length, 24);
  assert.deepStrictEqual(s.bar, [0, 0]);
  assert.deepStrictEqual(s.kalan, [3]);
  assert.strictEqual(s.kazanan, -1);
});

test("bot ile bota karşı tam oyun biter ve taş sayısı korunur", () => {
  for (let oyun = 0; oyun < 20; oyun++) {
    let s = T.yeniOyun(), adim = 0;
    let seed = oyun * 7919 + 1;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return 1 + (seed % 6); };
    while (s.kazanan < 0 && adim++ < 2000) {
      s = T.zarAt(s, rnd(), rnd());
      for (const m of T.botDizisi(s)) s = T.uygula(s, m);
      assert.ok(T.turBitti(s));
      const w = s.n.filter(x => x > 0).reduce((a, b) => a + b, 0) + s.bar[0] + s.off[0];
      const b = -s.n.filter(x => x < 0).reduce((a, b) => a + b, 0) + s.bar[1] + s.off[1];
      assert.strictEqual(w, 15); assert.strictEqual(b, 15);
      if (s.kazanan < 0) s = T.siraGec(s);
    }
    assert.ok(s.kazanan >= 0, "oyun bitmeli");
  }
});
