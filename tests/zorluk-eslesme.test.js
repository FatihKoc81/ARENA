// Zorluk seviyeleri (zorluk.js) ve yakın seviyeli eşleştirme (eslesme.js) — sahip 2026-12-19
const assert = require("assert");
global.window = global;
global.localStorage = { d: {}, getItem(k) { return k in this.d ? this.d[k] : null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
global.CustomEvent = function (t, o) { this.type = t; this.detail = o && o.detail; };
global.dispatchEvent = () => true;
require("../zorluk.js");
require("../eslesme.js");
const Z = window.ArenaZorluk, E = window.ArenaEslesme;

// varsayılan Orta, 1..4 arası saklanır, geçersiz değer reddedilir
assert.strictEqual(Z.al("snake"), 2);
assert.strictEqual(Z.ayarla("snake", 4), 4);
assert.strictEqual(Z.al("snake"), 4);
assert.strictEqual(Z.ayarla("snake", 9), 4);
assert.strictEqual(Z.k("snake", [10, 20, 30, 40]), 40);
assert.deepStrictEqual(Z.ADLAR, ["Kolay", "Orta", "Zor", "Çok zor"]);
// bot hata olasılığı seviyeyle azalır; Çok zor hiç hata yapmaz
const h = [1, 2, 3, 4].map(function (n) { Z.ayarla("satranc", n); return Z.hata("satranc"); });
assert.ok(h[0] > h[1] && h[1] > h[2] && h[2] > h[3] && h[3] === 0, "hata olasılıkları azalan: " + h);
assert.strictEqual(Z.sapma("satranc", () => 0), false, "Çok zor asla sapmaz");
Z.ayarla("satranc", 1); assert.strictEqual(Z.sapma("satranc", () => 0.1), true);
// Sudoku / Matematik Bulmaca kendi anahtarıyla eşlenir
Z.ayarla("miniSudoku", 4); assert.strictEqual(localStorage.getItem("arenaSudokuZorluk"), "Uzman");
localStorage.setItem("arenaSudokuZorluk", "Kolay"); assert.strictEqual(Z.al("miniSudoku"), 1);
// seçici dört düğme üretir, seçili olan işaretli
Z.ayarla("xox", 3);
const html = Z.html("xox");
assert.strictEqual((html.match(/data-zr="/g) || []).length, 4);
assert.ok(/class="zr-b z3 on" data-zr="3"/.test(html));
// giriş ekranında seçici gösterilen oyunlar
["satranc", "checkers", "mangala", "okey", "batak", "yuzbir", "canliSalon", "snake", "miniSudoku", "colorSort"].forEach(function (k) { assert.ok(Z.var(k), k); });
assert.ok(!Z.var("gununYarismasi"), "Günün Yarışması herkes için aynı kalır");

// Eşleşme: oyun puanı yakın olan önce gelir (genel değil, bu oyundaki puan)
const ben = { o: 400, s: 10, c: 5000 };
const adaylar = [
  { kod: "AAAAA", p: { o: 5, s: 10, c: 5000 }, t: 1 },      // seviye/çip aynı ama oyun puanı çok farklı
  { kod: "BBBBB", p: { o: 380, s: 14, c: 7000 }, t: 2 },    // oyun puanı yakın
  { kod: "CCCCC", p: { o: 50000, s: 10, c: 5000 }, t: 3 }
];
assert.strictEqual(E.sec(adaylar, ben, 0).kod, "BBBBB");
// ilk saniyelerde uzak rakip kabul edilmez, süre ilerleyince kabul edilir
const uzak = [{ kod: "CCCCC", p: { o: 50000, s: 60, c: 9e6 }, t: 3 }];
assert.strictEqual(E.sec(uzak, ben, 1000), null);
assert.strictEqual(E.sec(uzak, ben, 12000).kod, "CCCCC");
// profil bilgisi olmayan eski ilan yalnız son aşamada seçilir
assert.strictEqual(E.sec([{ kod: "DDDDD", t: 1 }], ben, 1000), null);
assert.strictEqual(E.sec([{ kod: "DDDDD", t: 1 }], ben, 12000).kod, "DDDDD");
// mesafe simetrik, aynı profilde 0
assert.strictEqual(E.mesafe(ben, ben), 0);
assert.strictEqual(E.mesafe(ben, adaylar[1].p), E.mesafe(adaylar[1].p, ben));
// oyun sonu bu oyunun puanını büyütür
window.Puan = { oyunSonu: function () { return "asil"; }, oyunPuani: function () { return 0; } };
document = { readyState: "complete" };
delete window.ArenaEslesme; delete require.cache[require.resolve("../eslesme.js")];
require("../eslesme.js");
assert.strictEqual(window.Puan.oyunSonu("mangala", "kazandi", 10), "asil");
assert.strictEqual(window.ArenaEslesme.oyunPuani("mangala"), 30);
console.log("zorluk-eslesme: tamam");
