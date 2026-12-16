// Günün Yarışması: herkese aynı sorular, puan sınırı ve Worker skor/sıralama uçları; soru bildirimi; reklam sıklık sınırı.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const G = require("../gunun-yarismasi.js");

const kok = path.join(__dirname, "..");
const oku = (f) => fs.readFileSync(path.join(kok, f), "utf8");

function sahteHavuz(n) {
  const h = [];
  for (let i = 0; i < n; i++) h.push(["Soru " + i + "?", ["a" + i, "b" + i, "c" + i, "d" + i], i % 4]);
  return h;
}

test("aynı gün herkese aynı 10 farklı soru, başka gün farklı", () => {
  const h = sahteHavuz(3588);
  const a = G.gununSorulari(h, "2026-12-17"), b = G.gununSorulari(h, "2026-12-17"), c = G.gununSorulari(h, "2026-12-18");
  assert.strictEqual(a.length, 10);
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(a, c);
  assert.strictEqual(new Set(a).size, 10);
});

test("havuzun sonuna soru eklenince günün soruları değişmez", () => {
  const h = sahteHavuz(3600), h2 = h.concat(sahteHavuz(6400).map((q) => ["Yeni " + q[0], q[1], q[2]]));
  assert.deepStrictEqual(G.gununSorulari(h, "2026-12-20"), G.gununSorulari(h2, "2026-12-20"));
  assert.strictEqual(G.setOzeti(h, G.gununSorulari(h, "2026-12-20")), G.setOzeti(h2, G.gununSorulari(h2, "2026-12-20")));
});

test("set özeti worker biçimine uyar, hatalı sorular atlanır", () => {
  const h = sahteHavuz(50); h[3] = ["bozuk", ["a"], 0];
  const idx = G.gununSorulari(h, "2026-12-17");
  assert.ok(!idx.includes(3));
  assert.match(G.setOzeti(h, idx), /^[a-z0-9]{4,16}$/);
});

test("puan: doğru 100 + kalan saniye × 5, yanlış 0; en fazla 200", () => {
  assert.strictEqual(G.puanHesap(true, 20), 200);
  assert.strictEqual(G.puanHesap(true, 0), 100);
  assert.strictEqual(G.puanHesap(true, 99), 200);
  assert.strictEqual(G.puanHesap(false, 20), 0);
});

test("İstanbul günü UTC+3", () => {
  assert.strictEqual(G.istanbulGun(Date.UTC(2026, 11, 16, 21, 30)), "2026-12-17");
  assert.strictEqual(G.istanbulGun(Date.UTC(2026, 11, 16, 20, 30)), "2026-12-16");
});

test("menü ve sayfa Günün Yarışması ile soru bildirimini yükler", () => {
  const idx = oku("index.html");
  assert.ok(idx.includes("soru-bildir.js") && idx.includes("gunun-yarismasi.js"));
  assert.ok(idx.indexOf("soru-bildir.js") < idx.indexOf("gunun-yarismasi.js"));
  assert.ok(idx.indexOf("mini-oyunlar.js") < idx.indexOf("gunun-yarismasi.js"), "ArenaMiniOyunlar zincirinden sonra");
  assert.match(oku("menu.js"), /gununYarismasi:\{name:'Günün Yarışması'/);
  assert.match(idx, /window\.ArenaAktifSoru = function/);
});

test("reklam: geçiş reklamı sıklık sınırı ve pencere dokunma kilidi", () => {
  const e = oku("ekonomi.js");
  assert.match(e, /GECIS_ILK = 90 \* 1000, GECIS_ARA = 3 \* 60 \* 1000/);
  assert.match(e, /if \(!gecisSerbest\(simdi\)\) \{ cb\(true\); return; \}/);
  assert.match(e, /e\.isTrusted && Date\.now\(\) - acilis < SOR_KILIT/);
});

// ---------------------------------------------------------------- Worker
async function workerYukle() {
  const hedef = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "arena-worker-")), "worker.mjs");
  fs.copyFileSync(path.join(kok, "worker.js"), hedef);
  return (await import("file://" + hedef)).default;
}
function ortam() {
  const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  return {
    FIREBASE_API_KEY: "test-anahtar",
    FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: "t@example.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }), token_uri: "https://oauth2.googleapis.com/token" })
  };
}
function sahteSunucu(db) {
  const kayit = { yazilan: [] };
  globalThis.fetch = async (url, opt = {}) => {
    const u = String(url);
    const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });
    if (u.startsWith("https://identitytoolkit.googleapis.com/")) return json({ users: [{ localId: JSON.parse(opt.body).idToken }] });
    if (u.startsWith("https://oauth2.googleapis.com/token")) return json({ access_token: "erisim", expires_in: 3600 });
    const yol = decodeURIComponent(u.split(".app/")[1].replace(/\.json.*$/, ""));
    const al = (p) => p.split("/").reduce((o, k) => (o == null ? undefined : o[k]), db);
    if (!opt.method || opt.method === "GET") return json(al(yol) ?? null);
    if (opt.method === "PUT") {
      const parca = yol.split("/"), son = parca.pop();
      parca.reduce((o, k) => (o[k] = o[k] || {}), db)[son] = JSON.parse(opt.body);
      kayit.yazilan.push(yol); return json(null);
    }
    return json({}, 500);
  };
  return kayit;
}
function istek(body, tok) {
  return new Request("https://arena-bildirim.example/send", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok, Origin: "capacitor://localhost" }, body: JSON.stringify(body)
  });
}
const bugun = () => G.istanbulGun(Date.now());

test("worker: günlük skor bir kez yazılır, sıralama puana göre", async () => {
  const w = await workerYukle(), env = ortam(), db = {}; sahteSunucu(db);
  const gun = bugun();
  let r = await w.fetch(istek({ eventType: "gunluk_skor", gun, set: "abcd12", puan: 1500, dogru: 9, sure: 80, ad: "Fatih" }, "oyuncu1"), env);
  assert.strictEqual(r.status, 200);
  r = await w.fetch(istek({ eventType: "gunluk_skor", gun, set: "abcd12", puan: 1900, dogru: 10, sure: 70, ad: "Fatih" }, "oyuncu1"), env);
  assert.strictEqual((await r.json()).zaten, true, "ikinci deneme yazılmaz");
  await w.fetch(istek({ eventType: "gunluk_skor", gun, set: "abcd12", puan: 1700, dogru: 10, sure: 90, ad: "Ali" }, "oyuncu2"), env);
  r = await w.fetch(istek({ eventType: "gunluk_liste", gun, set: "abcd12" }, "oyuncu1"), env);
  const d = await r.json();
  assert.strictEqual(d.toplam, 2);
  assert.strictEqual(d.sira, 2);
  assert.deepStrictEqual(d.ilk.map((x) => x.ad), ["Ali", "Fatih"]);
  assert.strictEqual(d.ilk[1].ben, true);
  assert.ok(!JSON.stringify(d).includes("oyuncu2"), "başkalarının kimliği dönmez");
});

test("worker: imkânsız skor ve eski gün reddedilir", async () => {
  const w = await workerYukle(), env = ortam(); sahteSunucu({});
  for (const b of [{ puan: 2500, dogru: 10 }, { puan: 900, dogru: 4 }, { puan: 100, dogru: 11 }]) {
    const r = await w.fetch(istek(Object.assign({ eventType: "gunluk_skor", gun: bugun(), set: "abcd12", sure: 50 }, b), "x1234567"), env);
    assert.strictEqual(r.status, 400, JSON.stringify(b));
  }
  const r = await w.fetch(istek({ eventType: "gunluk_skor", gun: "2020-01-01", set: "abcd12", puan: 100, dogru: 1, sure: 5 }, "x1234567"), env);
  assert.strictEqual(r.status, 400);
});

test("worker: soru bildirimi kaydedilir, günlük sınır uygulanır, geçersiz neden reddedilir", async () => {
  const w = await workerYukle(), env = ortam(), db = {}, k = sahteSunucu(db);
  let r = await w.fetch(istek({ eventType: "soru_bildir", neden: "cevap_yanlis", metin: "Başkent neresi?", siklar: ["A", "B", "C", "D"], dogru: 1, no: 12 }, "oyuncu1"), env);
  assert.strictEqual(r.status, 200);
  assert.ok(k.yazilan.some((y) => /^apps\/arena\/soruBildirim\/m[a-z0-9]+\/oyuncu1$/.test(y)));
  r = await w.fetch(istek({ eventType: "soru_bildir", neden: "kotu", metin: "x" }, "oyuncu1"), env);
  assert.strictEqual(r.status, 400);
  db.apps.arena.soruBildirimSay.oyuncu1 = { gun: bugun(), n: 30 };
  r = await w.fetch(istek({ eventType: "soru_bildir", neden: "yazim", metin: "Başka soru" }, "oyuncu1"), env);
  assert.strictEqual(r.status, 429);
});

test("worker: nesne özelliği adındaki olay türü özel işleyiciye gitmez", async () => {
  const w = await workerYukle(), env = ortam(); sahteSunucu({});
  const r = await w.fetch(istek({ eventType: "constructor" }, "oyuncu1"), env);
  assert.notStrictEqual(r.status, 200);
});
