// Sahip altını (2026-12-18): yalnız sahibin doğrulanmış hesabı bir kez 1.000.000 altına tamamlanır
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function calistir(u, onceki) {
  let cb = null, altin = 100;
  const depo = Object.assign({}, onceki || {});
  const ref = { on() {}, off() {}, once: () => Promise.resolve({ val: () => null, exists: () => false }), child() { return ref; }, set: () => Promise.resolve(), transaction: () => Promise.resolve() };
  const ctx = {
    console, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0,
    localStorage: { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v); }, removeItem: (k) => { delete depo[k]; } },
    document: { createElement: () => ({ style: {}, classList: { add() {}, remove() {}, contains() {} }, appendChild() {}, addEventListener() {} }), head: { appendChild() {} }, body: { appendChild() {} }, getElementById: () => null, addEventListener() {} },
    firebase: { apps: [1], auth: Object.assign(() => ({ currentUser: u, onAuthStateChanged(f) { cb = f; } }), {}), database: () => ({ ref: () => ref }) },
    Ekonomi: { UYG: "", altin: () => altin, ekle: (n) => { altin += n; }, ad: () => "x", adAyarla() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  try { vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "hesap.js"), "utf8"), ctx); } catch (e) {}
  assert.ok(cb, "onAuthStateChanged bağlanmalı");
  try { cb(u); } catch (e) {}
  return { altin, depo };
}

test("sahip hesabı 1.000.000 altına tamamlanır", () => {
  const r = calistir({ uid: "s1", email: "FatihKoc7@gmail.com", emailVerified: true });
  assert.strictEqual(r.altin, 1000000);
});
test("bir kez verilir: bayrak varsa değişmez", () => {
  const r = calistir({ uid: "s1", email: "fatihkoc7@gmail.com", emailVerified: true }, { arenaSahipAltin1M: "s1" });
  assert.strictEqual(r.altin, 100);
});
test("başka oyuncunun altını değişmez", () => {
  assert.strictEqual(calistir({ uid: "o1", email: "baska@gmail.com", emailVerified: true }).altin, 100);
  assert.strictEqual(calistir({ uid: "o2", email: "fatihkoc7@gmail.com", emailVerified: false }).altin, 100);
  assert.strictEqual(calistir({ uid: "o3", isAnonymous: true }).altin, 100);
});
