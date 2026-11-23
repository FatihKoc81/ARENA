// Sesli cevap eşleştirme testleri (tarayıcı API'leri olmadan)
const test = require("node:test");
const assert = require("node:assert");
global.window = {}; global.document = { addEventListener() {}, hidden: false };
const S = require("../sesli-yarisma.js");
const ok = ["Atlas Okyanusu", "Hint Okyanusu", "Arktik Okyanusu", "Pasifik Okyanusu"];

test("harf ile cevap", () => {
  assert.strictEqual(S.eslestir(["a"], ok), 0);
  assert.strictEqual(S.eslestir(["be şıkkı"], ok), 1);
  assert.strictEqual(S.eslestir(["Cevap C"], ok), 2);
  assert.strictEqual(S.eslestir(["D seçeneği"], ok), 3);
  assert.strictEqual(S.eslestir(["dördüncü"], ok), 3);
});
test("cevabın kendisiyle", () => {
  assert.strictEqual(S.eslestir(["pasifik okyanusu"], ok), 3);
  assert.strictEqual(S.eslestir(["pasifik"], ok), 3);
  assert.strictEqual(S.eslestir(["benim cevabım hint"], ok), 1);
});
test("Türkçe karakterler ve büyük harf", () => {
  const s = ["Oruç tutmak", "Hac yapmak", "Namaz kılmak", "Zekât vermek"];
  assert.strictEqual(S.eslestir(["ORUÇ TUTMAK"], s), 0);
  assert.strictEqual(S.eslestir(["zekat vermek"], s), 3);
  assert.strictEqual(S.eslestir(["namaz"], s), 2);
});
test("sayısal şıklar sıra sözcüğüyle karışmaz", () => {
  assert.strictEqual(S.eslestir(["8"], ["6", "8", "10", "16"]), 1);
  assert.strictEqual(S.eslestir(["bir"], ["3", "2", "1", "4"]), 2);
});
test("anlaşılmazsa -1, ilk anlamlı alternatif kullanılır", () => {
  assert.strictEqual(S.eslestir(["hava durumu nasıl"], ok), -1);
  assert.strictEqual(S.eslestir(["xyz", "hint okyanusu"], ok), 1);
});
test("okuma metni şıkları içerir", () => {
  const m = S.okumaMetni("Dünyanın en büyük okyanusu hangisidir?", ok);
  assert.match(m, /^Soru\. Dünyanın en büyük okyanusu hangisidir\? A şıkkı: Atlas Okyanusu\. B şıkkı/);
  assert.match(m, /D şıkkı: Pasifik Okyanusu\.$/);
});
