// Batak otomatik oynama: aç-kapa durumu cihazda (localStorage) tutulur; oyun yokken kontrol güvenli.
const assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const kok = path.join(__dirname, "..");
const bos = () => {};
function yukle(deger) {
  const depo = {}; if (deger != null) depo.arenaBatakOto = deger;
  const ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: bos, Math, JSON, Date, Promise, Set, Array, history: {}, location: { pathname: "/", search: "" },
    localStorage: { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v); } } };
  ctx.window = ctx; ctx.document = { addEventListener: bos, getElementById: () => null, querySelectorAll: () => [], createElement: () => ({ style: {} }), head: { appendChild: bos }, body: { appendChild: bos } };
  ctx.addEventListener = bos; ctx.ArenaMasaOyunlari = { ac: bos, lobby: bos, close: bos };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(kok, "masa-cozucu.js"), "utf8"), ctx);
  vm.runInContext(fs.readFileSync(path.join(kok, "masa-gercek.js"), "utf8"), ctx);
  return ctx.ArenaGercekMasa._batak;
}
assert.strictEqual(yukle(null).otoAcik(), false, "varsayılan kapalı");
assert.strictEqual(yukle("1").otoAcik(), true, "açık hatırlanır");
assert.strictEqual(yukle("0").otoAcik(), false, "kapalı hatırlanır");
assert.doesNotThrow(() => yukle("1").otoKontrol(), "oyun yokken güvenli");
const src = fs.readFileSync(path.join(kok, "masa-gercek.js"), "utf8");
assert.ok(/data-g="oto"/.test(src), "masada aç-kapa düğmesi olmalı");
console.log("batak-oto: tamam");
