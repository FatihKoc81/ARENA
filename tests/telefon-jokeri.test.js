// Telefon jokeri: isimler, %85 doğruluk, değişen söyleyiş
const test = require("node:test");
const assert = require("node:assert");
global.window = {}; global.document = { addEventListener() {} };
const T = require("../telefon-jokeri.js");

function tohumlu(s) { return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

test("3 farklı Türk ismi, ünvanlı, en az bir kadın ve bir erkek", () => {
  for (let k = 1; k < 50; k++) {
    const l = T.isimler(3, tohumlu(k));
    assert.strictEqual(l.length, 3);
    assert.strictEqual(new Set(l.map(x => x.ilk)).size, 3);
    assert.ok(l.some(x => x.erkek) && l.some(x => !x.erkek));
    l.forEach(x => { assert.match(x.ad, /^\S+ \S+$/); assert.ok(x.unvan); assert.strictEqual(x.bas.length, 2); });
  }
});
test("önerilen şık yaklaşık %85 doğru, yanlışsa elenmemiş bir şık", () => {
  const r = tohumlu(7); let dogru = 0; const N = 20000;
  for (let k = 0; k < N; k++) { const i = T.oneri(2, [0, 1, 2, 3], r); assert.ok(i >= 0 && i <= 3); if (i === 2) dogru++; }
  const oran = dogru / N;
  assert.ok(oran > 0.83 && oran < 0.87, "oran " + oran);
  for (let k = 0; k < 500; k++) assert.ok([1, 2].includes(T.oneri(2, [1, 2], r))); // 50:50 sonrası
});
test("cümle şıkkı ve harfi söyler, art arda aynı kalıp gelmez", () => {
  const s = ["Atlas Okyanusu", "Hint Okyanusu", "Arktik Okyanusu", "Pasifik Okyanusu"], r = tohumlu(3), gorulen = new Set();
  let onceki = "";
  for (let k = 0; k < 200; k++) {
    const c = T.cumle(3, s, r);
    assert.ok(c.includes("Pasifik Okyanusu") && /\bD\b/.test(c), c);
    assert.ok(!/\{[LM]\}/.test(c));
    const kalip = T.KALIP.findIndex(x => c.endsWith(x.replace("{L}", "D").replace("{M}", "Pasifik Okyanusu").replace("{L}", "D").replace("{M}", "Pasifik Okyanusu")));
    if (kalip >= 0) { assert.notStrictEqual(String(kalip), onceki); onceki = String(kalip); }
    gorulen.add(c);
  }
  assert.ok(gorulen.size > 20, "çeşit " + gorulen.size);
});
test("3 kişide 2 erkek 1 kadın; ünvan cinsiyete uyar", () => {
  for (let k = 1; k < 60; k++) {
    const l = T.isimler(3, tohumlu(k));
    assert.strictEqual(l.filter(x => x.erkek).length, 2);
    l.forEach(x => {
      if (!x.erkek) assert.ok(!/oğlu/.test(x.unvan), x.ad + " " + x.unvan);
      else assert.ok(!/kızı/.test(x.unvan), x.ad + " " + x.unvan);
    });
  }
});
