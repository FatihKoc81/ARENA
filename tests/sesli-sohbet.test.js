// sesli-sohbet.js: kimlerle ses bağlantısı kurulur, bağlantıyı kim başlatır, reklam sonucu kararı, ICE birleştirme.
const test = require("node:test");
const assert = require("node:assert");
const S = require("../sesli-sohbet.js");

test("yalnız hem odada hem seste olanlarla bağlanır, ben hariç, sıralı ve sınırlı", () => {
  const ses = { b: { o: "x1" }, a: { o: "x2" }, ben: { o: "x3" }, cikti: { o: "x4" }, bozuk: { m: true } };
  const uye = { a: {}, b: {}, ben: {}, bozuk: {} };
  assert.deepStrictEqual(S.eslesecekler("ben", ses, uye), ["a", "b"]);
  assert.deepStrictEqual(S.eslesecekler("ben", null, null), []);
  const cok = {}, u2 = {};
  for (let i = 0; i < 10; i++) { cok["k" + i] = { o: "o" + i }; u2["k" + i] = {}; }
  assert.strictEqual(S.eslesecekler("k0", cok, u2).length, S.MAKS - 1);
});

test("bağlantıyı uid'i küçük olan başlatır, iki taraf aynı anda başlatmaz", () => {
  assert.strictEqual(S.baslatanBenMi("abc", "abd"), true);
  assert.strictEqual(S.baslatanBenMi("abd", "abc"), false);
});

test("reklam: izlenince ya da yüklenemeyince açılır, yarıda kapatılınca açılmaz", () => {
  assert.strictEqual(S.reklamKarari(true, ""), "ac");
  assert.strictEqual(S.reklamKarari(false, "No fill"), "ac");
  assert.strictEqual(S.reklamKarari(false, ""), "red");
});

test("ICE: TURN önce, STUN her zaman var; aktarım tespiti", () => {
  const ice = S.iceBirlestir([{ urls: ["turn:turn.example:3478?transport=udp"], username: "u", credential: "c" }, null, {}]);
  assert.strictEqual(ice.length, 2);
  assert.ok(S.aktarimVar(ice));
  assert.ok(!S.aktarimVar(S.iceBirlestir(null)));
});
