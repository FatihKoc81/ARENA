// node --test tests/  → Okey / 101 taş çözücüsü testleri
const test = require("node:test");
const assert = require("node:assert");
const C = require("../masa-cozucu.js");
const R = ["red", "blue", "black", "yellow"];
let id = 0;
const T = (c, n) => ({ c, n, id: "t" + id++ });

test("seri, grup ve 12-13-1 ile biten el", () => {
  const ok = { c: "red", n: 5 };
  const h = [T("blue", 1), T("blue", 2), T("blue", 3), T("black", 7), T("yellow", 7), T("red", 7), T("black", 12), T("black", 13), T("black", 1),
    T("yellow", 9), T("yellow", 10), T("yellow", 11), T("yellow", 13), T("red", 5)];
  assert.strictEqual(C.okeyBitti(h, ok), "seri");
  h[12] = T("blue", 9);
  assert.strictEqual(C.okeyBitti(h, ok), false);
});

test("7 çift bitirir, sahte okey okeyin yerini tutar", () => {
  const p = []; for (let i = 1; i <= 7; i++) p.push(T("red", i), T("red", i));
  assert.strictEqual(C.okeyBitti(p, { c: "blue", n: 9 }), "cift");
  const v = C.gecerli([T("blue", 8), T("joker", 0), T("blue", 10)], { c: "blue", n: 9 });
  assert.ok(v && v.tur === "seri");
});

test("geçerli per kontrolü", () => {
  const ok = { c: "red", n: 5 };
  assert.deepStrictEqual(C.gecerli([T("black", 12), T("black", 13), T("black", 1)], ok).degerler, [12, 13, 1]);
  assert.strictEqual(C.gecerli([T("blue", 3), T("red", 3), T("blue", 3)], ok), null);
  assert.strictEqual(C.gecerli([T("blue", 13), T("blue", 1), T("blue", 2)], ok), null);
  assert.strictEqual(C.gecerli([T("blue", 3), T("red", 3), T("black", 3), T("yellow", 3)], ok).puan, 12);
});

test("rastgele kurulmuş bitmiş eller her zaman tanınır", () => {
  let fail = 0, kontrol = 0;
  for (let it = 0; it < 1500; it++) {
    const okey = { c: R[it % 4], n: 1 + (it % 13) };
    const h = [], used = {};
    let need = 14;
    const take = (c, n) => { const k = c + n; used[k] = (used[k] || 0) + 1; if (used[k] > 2) throw 0; h.push(T(c, n)); };
    try {
      while (need > 0) {
        let L = need <= 5 ? need : 3 + Math.floor(Math.random() * Math.min(3, need - 5));
        if (need - L > 0 && need - L < 3) L = need;
        if (Math.random() < 0.5 && L <= 4) { const n = 1 + Math.floor(Math.random() * 13); R.slice().sort(() => Math.random() - 0.5).slice(0, L).forEach(c => take(c, n)); }
        else { const c = R[Math.floor(Math.random() * 4)], s = 1 + Math.floor(Math.random() * (14 - L + 1)); for (let v = s; v < s + L; v++) take(c, v === 14 ? 1 : v); }
        need -= L;
      }
    } catch (e) { continue; }
    for (let k = Math.floor(Math.random() * 3); k > 0; k--) h[Math.floor(Math.random() * 14)] = T(okey.c, okey.n);
    kontrol++;
    if (!C.okeyBitti(h, okey)) fail++;
  }
  assert.ok(kontrol > 500);
  assert.strictEqual(fail, 0);
});

test("101 açılış puanı", () => {
  const ok = { c: "joker", n: 99 };
  const h = [T("red", 10), T("red", 11), T("red", 12), T("red", 13), T("blue", 10), T("blue", 11), T("blue", 12), T("black", 9), T("yellow", 9), T("blue", 9), T("black", 2)];
  assert.ok(C.coz(h, ok, "points").score >= 101);
});
