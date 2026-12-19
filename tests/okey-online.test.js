// Online okey kural motoru (masa-gercek.js: uygula/dagit) — DOM'suz sahte ortamda tam eller oynatılır.
const assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const kok = path.join(__dirname, "..");
const bos = () => {};
const ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: bos, Math, JSON, Date, Promise, history: {}, location: { pathname: "/", search: "" }, localStorage: { getItem: () => null } };
ctx.window = ctx; ctx.document = { addEventListener: bos, getElementById: () => null, querySelectorAll: () => [], createElement: () => ({ style: {} }), head: { appendChild: bos }, body: { appendChild: bos } };
ctx.addEventListener = bos; ctx.ArenaMasaOyunlari = { ac: bos, lobby: bos, close: bos };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(kok, "masa-cozucu.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(kok, "masa-gercek.js"), "utf8"), ctx);
const M = ctx.ArenaGercekMasa, U = M._uygula;
assert.ok(M && U && M._dagit, "online api yok");
const say = (S) => S.d.length + S.el.flat().length + S.at.flat().length + 1 + (S.bitenTas ? 1 : 0);
let biten = 0;
for (let e = 0; e < 40; e++) {
  let S = M._dagit(["a", "", "", ""], ["A", "B", "C", "D"], e % 4, e + 1, null);
  assert.strictEqual(say(S), 106); assert.strictEqual(S.el[S.bas].length, 15); assert.strictEqual(S.d.length, 48);
  assert.strictEqual(U(S, { tip: "at", k: (S.bas + 1) % 4, id: S.el[(S.bas + 1) % 4][0] }), null, "sırası olmayan atamaz");
  assert.strictEqual(U(S, { tip: "cek", k: S.bas }), null, "ilk oyuncu taş çekmez");
  for (let n = 0; !S.bitti && n < 400; n++) {
    S = U(S, { tip: "oto", k: S.sira, akil: true, t: S.t });
    assert.ok(S, "oto hamle reddedildi");
    assert.strictEqual(say(S), 106, "taş kayboldu");
    if (!S.bitti) assert.strictEqual(S.el[S.sira].length, 14);
  }
  assert.ok(S.bitti); if (S.kaz >= 0) { biten++; assert.ok(S.top[S.kaz] >= 1); }
}
let S = M._dagit(["a", "b", "", ""], ["A", "B", "x", "y"], 0, 1, null);
const S2 = U(S, { tip: "at", k: 0, id: S.el[0][0], zaman: S.t + 5 });
assert.strictEqual(U(S2, { tip: "oto", k: 1, t: S.t }), null, "eski süreyle otomatik hamle olmamalı");
const S3 = U(S2, { tip: "cek", k: 1, y: true });
assert.ok(S3 && S3.el[1].indexOf(S.el[0][0]) >= 0, "soldakinin taşını alma");
assert.strictEqual(U(S3, { tip: "bitir", k: 1, id: S3.el[1][0] }), null, "bitmemiş el bitirilemez");
assert.ok(U(S, { tip: "koltuk", k: 2, uid: "c", ad: "C", eski: "" }), "boş koltuğa oturma");
assert.strictEqual(U(S, { tip: "koltuk", k: 1, uid: "c", ad: "C", eski: "" }), null, "dolu koltuk alınamaz");
console.log("okey-online: 40 el oynandı,", biten, "el bitirildi — tamam");
// bot doldurma kuralı (sahip 2026-12-18, 2026-12-19): 1 oyuncu 15 sn → 3 bot, 2 oyuncu 10 sn → 2 bot, 3 oyuncu 30 sn → 1 bot, 4 oyuncu hemen
const BP = M._botPlani;
assert.strictEqual(BP(0, 4), null, "kimse oturmadan bot gelmez");
assert.deepStrictEqual(JSON.parse(JSON.stringify(BP(1, 4))), { sn: 15, bot: 3 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(BP(2, 4))), { sn: 10, bot: 2 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(BP(3, 4))), { sn: 30, bot: 1 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(BP(4, 4))), { sn: 0, bot: 0 });
console.log("okey-online: bot doldurma kuralı — tamam");
