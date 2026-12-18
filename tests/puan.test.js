const test = require("node:test"), assert = require("node:assert");
const fs = require("fs"), vm = require("vm"), path = require("path");
function yukle() {
  const depo = {};
  const window = { localStorage: { getItem: k => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v); } } };
  window.window = window;
  const ctx = vm.createContext({ window, localStorage: window.localStorage, Date });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "puan.js"), "utf8"), ctx);
  return window.Puan;
}
test("puan: kendi puanı olmayan oyunda zafer lig puanına yazılır, ikinci algı sayılmaz", () => {
  const P = yukle(); let dinlenen = 0; P.degisti(() => dinlenen++);
  assert.equal(P.zafer("tankBattleCity"), true);
  assert.equal(P.toplam(), 20);
  assert.equal(P.zafer("tankBattleCity"), false); // arena:win + yazı taraması aynı zafer
  assert.equal(P.zafer("okey"), false);           // okey kendi puanını veriyor
  assert.equal(dinlenen, 1);
});
test("puan: oyun az önce kendi puanını verdiyse zafer eklenmez; katılım eli 5 puan", () => {
  const P = yukle();
  P.ekle("okey"); assert.equal(P.toplam(), 35);
  assert.equal(P.zafer("satranc"), false);
  P.katilim(); assert.equal(P.toplam(), 40);
});
test("puan: sunucudaki büyük el sayısıyla birleşir, dinleyici çağırmaz", () => {
  const P = yukle(); let d = 0; P.degisti(() => d++);
  P.ekle("poker");
  assert.equal(P.birlestir({ poker: 3, okey: 2, bilinmeyen: 9 }), true);
  assert.equal(P.elSayisi("poker"), 3); assert.equal(P.elSayisi("okey"), 2); assert.equal(P.elSayisi("bilinmeyen"), 0);
  assert.equal(P.birlestir({ poker: 1 }), false);
  assert.equal(d, 1);
});
test("puan: Sudoku Pro zaferi zorlukla çarpılır, genel zafer algısı ikinci kez saymaz", () => {
  const P = yukle();
  P.ekle("miniSudoku", 2); assert.equal(P.toplam(), 50);
  assert.equal(P.zafer("miniSudoku"), false);
  assert.equal(P.toplam(), 50);
});
