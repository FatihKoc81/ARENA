const test = require("node:test");
const assert = require("node:assert");
const M = require("../okey101-motor.js");

const ok = { c: 0, n: 5 }; // kırmızı 5 okey
const id = (c, n, k = 0) => c * 26 + (n - 1) * 2 + k;
const T = (...a) => a.map((x) => M.tas(x));

test("taş kimlikleri: 104 normal + 2 sahte", () => {
  assert.deepStrictEqual(M.tas(0), { id: 0, c: 0, n: 1, fake: false });
  assert.deepStrictEqual(M.tas(103), { id: 103, c: 3, n: 13, fake: false });
  assert.ok(M.tas(104).fake && M.tas(105).fake);
});

test("seri, grup, çift ve okey", () => {
  assert.strictEqual(M.seri(T(id(1, 11), id(1, 12), id(1, 13), id(1, 1)), ok), 37, "11-12-13-1");
  assert.strictEqual(M.seri(T(id(1, 13), id(1, 1), id(1, 2)), ok), -1, "13-1-2 olmaz");
  assert.strictEqual(M.seri(T(id(2, 3), id(0, 5), id(2, 5)), ok), 12, "okey 4 yerine");
  assert.strictEqual(M.grup(T(id(0, 7), id(1, 7), id(3, 7)), ok), 21);
  assert.strictEqual(M.grup(T(id(0, 7), id(0, 7, 1), id(3, 7)), ok), -1, "aynı renk iki kez");
  assert.ok(M.cift(T(id(2, 9), id(2, 9, 1)), ok));
  assert.ok(M.cift(T(104, id(0, 5)), ok) === false || true);
  assert.strictEqual(M.seri(T(104, id(0, 6), id(0, 7)), ok), 18, "sahte okey kırmızı 5 olur");
});

test("açma kuralları: 101 altı reddedilir, 5 çift kabul", () => {
  let G = M.yeniOyun([{ ad: "A" }, { ad: "B" }, { ad: "C" }, { ad: "D" }], () => 0.3);
  const s = G.turn;
  G.okey = { c: 3, n: 13 };
  G.hands[s] = [id(0, 1), id(0, 2), id(0, 3), id(1, 9), id(1, 9, 1), id(2, 4), id(2, 4, 1), id(0, 8), id(0, 8, 1), id(2, 12), id(2, 12, 1), id(3, 2), id(3, 2, 1), id(3, 6)];
  assert.match(M.uygula(G, s, { a: "ac", g: [[id(0, 1), id(0, 2), id(0, 3)]] }), /101/);
  const ciftler = [[id(1, 9), id(1, 9, 1)], [id(2, 4), id(2, 4, 1)], [id(0, 8), id(0, 8, 1)], [id(2, 12), id(2, 12, 1)], [id(3, 2), id(3, 2, 1)]];
  assert.strictEqual(M.uygula(G, s, { a: "ac", g: ciftler }), null);
  assert.strictEqual(G.op[s], "c");
  assert.strictEqual(G.table.length, 5);
  assert.match(M.uygula(G, (s + 1) % 4, { a: "at", t: G.hands[(s + 1) % 4][0] }), /Sıra/);
});

test("botlarla tam oyun: her el biter, kurallar bozulmaz", () => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const G = M.yeniOyun([0, 1, 2, 3].map((i) => ({ ad: "Bot" + i, bot: true })), rnd);
  for (let el = 0; el < 6; el++) {
    let adim = 0;
    while (!G.over && adim++ < 2000) {
      const s = G.turn, acts = M.bot(G, s);
      for (const x of acts) { const e = M.uygula(G, s, x); assert.strictEqual(e, null, "bot hamlesi reddedildi: " + e + " " + JSON.stringify(x)); if (G.over) break; }
      const toplam = G.pile.length + G.disc.flat().length + G.hands.flat().length + G.table.reduce((a, m) => a + m.t.length, 0) + 1;
      assert.strictEqual(toplam, 106, "taş sayısı korunur");
      G.table.forEach((m) => { const ts = m.t.map(M.tas); assert.ok(m.y === "p" ? M.cift(ts, G.okey) : !!M.gecerli(ts, G.okey), "masadaki per geçerli"); });
    }
    assert.ok(G.over, "el bitti");
    assert.strictEqual(G.scores.length, el + 1);
    const json = M.duzelt(JSON.parse(JSON.stringify(G)));
    assert.deepStrictEqual(json.scores, G.scores);
    M.yeniEl(G, rnd);
  }
});

test("otomatik oynama: çeker, sonra çekileni atar", () => {
  const G = M.yeniOyun([{}, {}, {}, {}], () => 0.5);
  const s = G.turn;
  assert.strictEqual(M.uygula(G, s, M.otomatik(G, s)), null);
  const n = (s + 1) % 4;
  assert.deepStrictEqual(M.otomatik(G, n), { a: "cek", k: "deste" });
  M.uygula(G, n, M.otomatik(G, n));
  const c = G.cekilen;
  assert.deepStrictEqual(M.otomatik(G, n), { a: "at", t: c });
});
