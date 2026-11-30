// Güncelleme kartı: sürüm karşılaştırma ve metin
const test = require("node:test");
const assert = require("node:assert");
const G = require("../guncelleme.js");

test("vN etiketi sayıya çevrilir", () => {
  assert.strictEqual(G.surumNo("v227"), 227);
  assert.strictEqual(G.surumNo("228"), 228);
  assert.strictEqual(G.surumNo(""), 0);
});
test("yalnızca daha yeni sürümde kart çıkar", () => {
  assert.ok(G.yeniMi("v228", "227"));
  assert.ok(!G.yeniMi("v227", "227"));
  assert.ok(!G.yeniMi("v226", "227"));
  assert.ok(!G.yeniMi("v228", ""));   // yüklü sürüm bilinmiyorsa sorma
  assert.ok(!G.yeniMi("", "227"));
});
test("kart metni APEX'teki gibi", () => {
  assert.strictEqual(G.metin("v227"), "ARENA v227 sürümü indirilsin ve kurulsun mu?");
  assert.match(G.metin(""), /en son sürümü indirilsin ve kurulsun mu\?/);
});
test("v1.0.N etiketlerinde sürüm notundaki versionCode kullanılır", () => {
  assert.strictEqual(G.kodu("v1.0.3", "versionCode=1163"), 1163);
  assert.strictEqual(G.kodu("v1158", ""), 1158);
  assert.strictEqual(G.kodu("v1.0.3", ""), 0);
});
