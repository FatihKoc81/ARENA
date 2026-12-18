// ads.js: AdMob eklentisi 6.x olay adları ve hata kodlarının anlaşılır yazılması.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const R = require("../ads.js");

test("olay adları eklenti 6.x ile aynı (geçiş reklamı kapanışı yakalanır)", () => {
  const pkg = path.join(__dirname, "..", "node_modules", "@capacitor-community", "admob", "dist", "esm");
  const beklenen = {
    gecis: ["interstitialAdLoaded", "interstitialAdDismissed", "interstitialAdFailedToLoad", "interstitialAdFailedToShow"],
    odul: ["onRewardedVideoAdLoaded", "onRewardedVideoAdReward", "onRewardedVideoAdDismissed", "onRewardedVideoAdFailedToLoad", "onRewardedVideoAdFailedToShow"]
  };
  for (const tur of Object.keys(beklenen)) {
    const adlar = Object.values(R.OLAY[tur]);
    for (const a of beklenen[tur]) assert.ok(adlar.includes(a), tur + " " + a);
    assert.ok(!adlar.some((a) => /^onInterstitial/.test(a)), "eski olay adı kalmamalı");
  }
  if (fs.existsSync(pkg)) { // eklenti kuruluysa kendi listesiyle de karşılaştır
    const g = fs.readFileSync(path.join(pkg, "interstitial", "interstitial-ad-plugin-events.enum.js"), "utf8");
    for (const a of Object.values(R.OLAY.gecis)) assert.ok(g.includes('"' + a + '"'), a);
  }
});

test("hata kodu anlaşılır yazılır, kod korunur", () => {
  assert.match(R.hataAcikla({ code: 3, message: "No fill." }), /reklam göndermiyor.*kod 3, No fill/);
  assert.match(R.hataAcikla({ code: 1, message: "Invalid request" }), /geçersiz istek.*kod 1/);
  assert.match(R.hataAcikla({ code: "2" }), /internet.*kod 2/);
  assert.strictEqual(R.hataAcikla({ message: "Publisher data not found" }), "Publisher data not found");
  assert.strictEqual(R.hataAcikla(null), "");
  assert.match(R.hataAcikla({ code: 77, message: "x" }), /x \(kod 77\)/);
});

test("market düğmesi 'yakında' yerine dükkânı açar", () => {
  const m = fs.readFileSync(path.join(__dirname, "..", "menu.js"), "utf8");
  assert.ok(m.includes("if(k==='market'&&window.Ekonomi&&Ekonomi.dukkan)return Ekonomi.dukkan();"));
  const e = fs.readFileSync(path.join(__dirname, "..", "ekonomi.js"), "utf8");
  assert.ok(e.includes('sor("Market 🏪"'));
  assert.ok(/bozdur: bozdur/.test(e));
});
