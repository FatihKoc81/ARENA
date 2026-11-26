// Uygulama arka plandayken soru okunmaz (Capacitor "pause" / visibilitychange)
const test = require("node:test");
const assert = require("node:assert");
const dinleyici = {};
global.document = { hidden: false, addEventListener(ad, f) { (dinleyici[ad] = dinleyici[ad] || []).push(f); }, getElementById() { return null; } };
const okunan = [];
global.window = { addEventListener() {}, ArenaTTS: { speak: async (m) => { okunan.push(m); }, stop: async () => {} } };
require("../sesli-yarisma.js");
const S = global.window.ArenaSesli;
test("önde okur, pause sonrası okumaz, resume sonrası yine okur", async () => {
  await S.soyle("bir");
  assert.deepStrictEqual(okunan, ["bir"]);
  dinleyici.pause.forEach(f => f());
  assert.ok(S.arkaPlan());
  await S.soyle("iki");
  assert.deepStrictEqual(okunan, ["bir"]);
  dinleyici.resume.forEach(f => f());
  await S.soyle("üç");
  assert.deepStrictEqual(okunan, ["bir", "üç"]);
});
test("erkek ses bilgisi ArenaTTS'ten gelir", () => {
  assert.strictEqual(S.erkekSesVar(), false);
  global.window.ArenaTTS.erkekVar = true;
  assert.strictEqual(S.erkekSesVar(), true);
});
