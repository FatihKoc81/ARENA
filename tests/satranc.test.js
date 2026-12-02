// satranc.js: bulmacalar tek hamlede mat, FEN, hamle adı, terfi seçimi.
const test = require("node:test");
const assert = require("node:assert");
const S = require("../satranc.js");
const { SZ } = require("../arena-oyunlar2.js");
test("FEN başlangıç dizilişini verir", () => { assert.deepStrictEqual(S.fen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq").b, SZ.yeni().b); });
test("her bulmaca tek hamlede mat", () => { S.BULMACA.forEach((b) => { const st = S.fen(b.f); assert.strictEqual(SZ.durum(st), "", b.ad); assert.ok(S.matHamle(st), b.ad); }); });
test("hamle adı ve kare", () => { const st = SZ.yeni(); const m = S.sec(SZ.hamleler(st), 52, 36); assert.strictEqual(S.hamleAd(st, m), "e2-e4"); assert.strictEqual(S.kareAd(0), "a8"); });
test("terfide vezir seçilir", () => { const st = S.fen("7k/P7/8/8/8/8/8/K7 w"); const m = S.sec(SZ.hamleler(st), 8, 0); assert.ok(m && (!m.terfi || m.terfi.toLowerCase() === "q")); });
