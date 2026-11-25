// Dini İmtihan: 50 bölüm x 15 soru, seriler ve zorluk sırası (tools/dini-seriler.py ile üretilen dini-sorular.js)
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "dini-sorular.js"), "utf8") + ";this.S=DINI_SORULAR;this.R=DINI_SERILER;", ctx);
const S = ctx.S, R = ctx.R;

test("havuz ve seri biçimi", () => {
  assert.strictEqual(R.havuz, S.length);
  assert.ok(R.seviye >= 50, "en az 50 bölüm");
  assert.strictEqual(R.soru, 15);
  assert.ok(R.seri.length >= 4);
  for (const q of S) {
    assert.strictEqual(typeof q[0], "string");
    assert.strictEqual(q[1].length, 4);
    assert.strictEqual(new Set(q[1]).size, 4);
    assert.ok(q[2] >= 0 && q[2] < 4);
    assert.ok(q[3] >= 1 && q[3] <= 10);
  }
  assert.strictEqual(new Set(S.map(q => q[0])).size, S.length, "aynı soru iki kez yok");
});

test("bölüm içinde ve bölümler arasında zorluk düşmez, bir seride soru tekrarı yok", () => {
  for (const seri of R.seri) {
    assert.strictEqual(seri.length, R.seviye);
    const gorulen = new Set();
    seri.forEach((bolum, L) => {
      assert.strictEqual(bolum.length, 15);
      const z = bolum.map(i => S[i][3]);
      assert.deepStrictEqual(z, z.slice().sort((a, b) => a - b));
      if (L) bolum.forEach((i, N) => assert.ok(S[i][3] >= S[seri[L - 1][N]][3]));
      bolum.forEach(i => { assert.ok(!gorulen.has(i)); gorulen.add(i); });
    });
  }
});

test("komşu serilerde (yanlış cevap / yeniden başlama) aynı bölümde aynı soru çıkmaz", () => {
  const n = R.seri.length;
  for (let s = 0; s < n; s++) for (let d = 1; d <= 3; d++) {
    const t = (s + d) % n;
    for (let L = 0; L < R.seviye; L++) {
      const a = new Set(R.seri[s][L]);
      assert.ok(!R.seri[t][L].some(i => a.has(i)), "seri " + s + "/" + t + " bölüm " + (L + 1));
    }
  }
});
