// Çevrimiçi odalarda yalnızca hazır mesajlar: Play kullanıcı içeriği kuralı için serbest yazı kapalı.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const H = require("../hazir-mesaj.js");

const kok = path.join(__dirname, "..");
const oku = (f) => fs.readFileSync(path.join(kok, f), "utf8");

test("hazır ve sistem mesajları geçerli", () => {
  for (const m of H.SALON.concat(H.MASA, H.SISTEM)) assert.ok(H.gecerli(m), m);
  assert.ok(H.gecerli("  Selam 👋 "));
});

test("serbest metin ve tuhaf değerler geçersiz", () => {
  for (const m of ["merhaba", "Selam", "", "x".repeat(120), null, undefined, 5, {}, "__proto__", "constructor", "toString"]) {
    assert.strictEqual(H.gecerli(m), false, String(m));
  }
});

test("canli-salon.js serbest yazı kutusu içermiyor ve gelen mesajı süzüyor", () => {
  const s = oku("canli-salon.js");
  assert.ok(!/id="csMesaj"/.test(s), "csMesaj giriş kutusu kalmamalı");
  assert.ok(!/data-cs="gonder"/.test(s), "serbest Gönder düğmesi kalmamalı");
  assert.ok(/function mesajGeldi\(v\)\s*\{\s*if \(!oda \|\| !v\.m \|\| !hazirMi\(v\.m\)\) return;/.test(s), "gelen mesaj süzülmeli");
  assert.ok(/function mesajGonder\(m\)\s*\{[^}]*hazirMi\(m\)/.test(s), "giden mesaj süzülmeli");
});

test("masa-gercek.js serbest yazı kutusu içermiyor ve gelen mesajı süzüyor", () => {
  const s = oku("masa-gercek.js");
  assert.ok(!/id="agmMsg"/.test(s) && !/id=\\"agmMsg\\"/.test(s), "agmMsg giriş kutusu kalmamalı");
  assert.ok(!/onmsgyaz/.test(s), "serbest Gönder eylemi kalmamalı");
  assert.ok(/function mesajGeldi\(m\) \{ if \(!g \|\| !g\.online \|\| !ON\.S \|\| !hazirMi\(m && m\.m\)\) return;/.test(s), "gelen mesaj süzülmeli");
});

test("index.html hazir-mesaj.js'i oda modüllerinden önce yükler", () => {
  const s = oku("index.html");
  const h = s.indexOf("hazir-mesaj.js"), m = s.indexOf("masa-gercek.js"), c = s.indexOf("canli-salon.js");
  assert.ok(h > 0 && h < m && h < c);
});

test("modüller hazir-mesaj.js olmadan da yalnızca kendi listelerini kabul eder", () => {
  // window.ArenaHazirMesaj yoksa yedek kontrol HIZLI listesine bakar
  assert.ok(/ArenaHazirMesaj \? window\.ArenaHazirMesaj\.gecerli\(m\) : HIZLI\.indexOf/.test(oku("canli-salon.js")));
  assert.ok(/ArenaHazirMesaj \? window\.ArenaHazirMesaj\.gecerli\(m\) : HIZLI\.indexOf/.test(oku("masa-gercek.js")));
});
