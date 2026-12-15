const test = require("node:test"), assert = require("node:assert");
const S = require("../gunluk-seri.js");
test("seri: ilk gün 1, ertesi gün +1, aynı gün sayılmaz, gün kaçınca 1", () => {
  const d1 = new Date(2026, 11, 15), d2 = new Date(2026, 11, 16), d4 = new Date(2026, 11, 18);
  const a = S.ilerle(null, d1); assert.equal(a.n, 1);
  assert.equal(S.ilerle(a, d1), null);
  const b = S.ilerle(a, d2); assert.equal(b.n, 2);
  assert.equal(S.ilerle(b, d4).n, 1);
  assert.equal(S.ilerle({ son: "2026-12-31", n: 4 }, new Date(2027, 0, 1)).n, 5);
});
test("seri şeridi: 7 gün, bugün işaretli, 3/5 hediye, 7 büyük", () => {
  const s = S.serit(1, new Date(2026, 11, 16)); // Çarşamba
  assert.equal(s.length, 7); assert.equal(s[0].ad, "Çar"); assert.ok(s[0].bugun && s[0].alindi && !s[1].alindi);
  assert.deepEqual(s.map(g => g.tur), ["palamut", "palamut", "hediye", "palamut", "hediye", "palamut", "buyuk"]);
  const s9 = S.serit(9, new Date(2026, 11, 16)); assert.ok(s9[1].bugun); assert.equal(s9[1].ad, "Çar");
});
