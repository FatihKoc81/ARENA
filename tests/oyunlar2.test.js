// Yeni oyun kuralları (arena-oyunlar2.js): Türk daması, satranç, solitaire, blok, ok bulmaca, XOX.
const test = require("node:test");
const assert = require("node:assert");
const K = require("../arena-oyunlar2.js");
const bos = () => Array(64).fill(".");

test("Türk daması: taş düz/yana gider, çapraz gitmez; geri gitmez", () => {
  const b = bos(); b[4 * 8 + 3] = "w";
  const hedef = K.TD.hamleler(b, "w").map(m => m.yol[1]).sort((a, c) => a - c);
  assert.deepStrictEqual(hedef, [3 * 8 + 3, 4 * 8 + 2, 4 * 8 + 4]);
});
test("Türk daması: alma zorunlu ve en çok alan seçilir, alınan taş hemen kalkar", () => {
  const b = bos(); b[6 * 8 + 0] = "w"; b[5 * 8 + 0] = "b"; b[3 * 8 + 0] = "b"; b[6 * 8 + 5] = "w"; b[6 * 8 + 6] = "b";
  const ms = K.TD.hamleler(b, "w");
  assert.strictEqual(ms.length, 1);
  assert.deepStrictEqual(ms[0].al, [5 * 8, 3 * 8]);
  const nb = K.TD.oyna(b, ms[0]);
  assert.strictEqual(nb[2 * 8], "w"); assert.strictEqual(nb[5 * 8], "."); assert.strictEqual(nb[3 * 8], ".");
});
test("Türk daması: son sıraya varan dama olur, dama uzun gider", () => {
  const b = bos(); b[1 * 8 + 4] = "w";
  const nb = K.TD.oyna(b, { yol: [12, 4], al: [] });
  assert.strictEqual(nb[4], "W");
  assert.ok(K.TD.hamleler(nb, "w").some(m => m.yol[1] === 7 * 8 + 4));
  const st = K.TD.yeni(); assert.ok(K.TD.bot(st, "b", 3));
  assert.strictEqual(st.filter(p => p === "w").length, 16); assert.strictEqual(st.filter(p => p === "b").length, 16);
  assert.strictEqual(st[8], "b"); assert.strictEqual(st[0], "."); assert.strictEqual(st[40], "w"); assert.strictEqual(st[56], ".");
  assert.ok(K.TD.hamleler(st, "w").length > 0);
});
test("Satranç: açılışta 20 hamle, aptal matı tanır, rok", () => {
  let s = K.SZ.yeni();
  assert.strictEqual(K.SZ.hamleler(s).length, 20);
  const hm = (f, t) => { const m = K.SZ.hamleler(s).find(x => x.f === f && x.t === t); assert.ok(m, f + "→" + t); s = K.SZ.oyna(s, m); };
  const k = n => "abcdefgh".indexOf(n[0]) + (8 - Number(n[1])) * 8;
  hm(k("f2"), k("f3")); hm(k("e7"), k("e5")); hm(k("g2"), k("g4")); hm(k("d8"), k("h4"));
  assert.strictEqual(K.SZ.durum(s), "mat");
  s = K.SZ.yeni(); s.b[k("f1")] = "."; s.b[k("g1")] = ".";
  assert.ok(K.SZ.hamleler(s).some(m => m.f === k("e1") && m.t === k("g1")));
  s = K.SZ.oyna(s, { f: k("e1"), t: k("g1"), terfi: "" });
  assert.strictEqual(s.b[k("f1")], "R");
  assert.ok(K.SZ.bot(K.SZ.yeni(), 2));
});
test("Solitaire: 7 sütun, 24 kart deste, temele as gider", () => {
  const st = K.SL.yeni(() => 0.5);
  assert.deepStrictEqual(st.tab.map(s => s.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.strictEqual(st.deste.length, 24);
  st.acik.push({ s: 2, v: 1, a: true });
  assert.ok(K.SL.tasi(st, { yer: "acik" }));
  assert.strictEqual(st.temel[2].length, 1);
});
test("Blok: dolu satır silinir", () => {
  const b = Array(64).fill(0); for (let c = 0; c < 6; c++) b[c] = 1;
  const x = K.BL.koy(b, [[0, 0], [0, 1]], 0, 6);
  assert.strictEqual(x.silinen, 1); assert.ok(x.b.slice(0, 8).every(v => !v));
});
test("Ok bulmaca: üretilen seviye çözülebilir", () => {
  for (let n = 0; n < 20; n++) {
    let ok = K.OK.uret(8, 14), kalan = ok.slice(), d = 0;
    while (kalan.some(Boolean) && d++ < 200) { const j = kalan.findIndex((o, i) => o && K.OK.yolBos(kalan, i, 8)); assert.ok(j >= 0, "takıldı"); kalan[j] = null; }
  }
});
test("XOX: kazanan bulunur, 3×3 bot kaybetmez", () => {
  assert.strictEqual(K.XO.kazanan(["X", "X", "X", "", "", "", "", "", ""], 3, 3).p, "X");
  const b = ["X", "X", "", "", "O", "", "", "", ""];
  assert.strictEqual(K.XO.bot(b, 3, 3, "O"), 2);
});
test("Blok 10×11: dolu sütun (11 kare) silinir, satır 10 karede silinir", () => {
  const W = 10, H = 11, b = Array(W * H).fill(0);
  for (let r = 1; r < H; r++) b[r * W + 3] = 1;
  const x = K.BL.koy(b, [[0, 0]], 0, 3, W, H);
  assert.strictEqual(x.silinen, 1); assert.ok(x.b.every(v => !v));
  const b2 = Array(W * H).fill(0); for (let c = 0; c < 8; c++) b2[5 * W + c] = 1;
  assert.strictEqual(K.BL.koy(b2, [[0, 0], [0, 1]], 5, 8, W, H).silinen, 1);
  assert.ok(!K.BL.sigar(b2, [[0, 0], [0, 1]], 5, 9, W, H));
});
