// worker.js /testci: yalnız hesaplı (misafir değil) Play testçisi bir kez sayılır; çevrimiçi yalnız son 3 dk; jetonsuz POST reddedilir.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

async function workerYukle() {
  const hedef = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "arena-worker-tc-")), "worker.mjs");
  fs.copyFileSync(path.join(__dirname, "..", "worker.js"), hedef);
  return (await import("file://" + hedef)).default;
}
function ortam() {
  const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  return {
    FIREBASE_API_KEY: "test-anahtar",
    FIREBASE_SERVICE_ACCOUNT: JSON.stringify({
      client_email: "test@example.iam.gserviceaccount.com",
      private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
      token_uri: "https://oauth2.googleapis.com/token"
    })
  };
}
function sahteSunucu(db) {
  const yazilan = [];
  globalThis.fetch = async (url, opt = {}) => {
    const u = String(url);
    const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });
    if (u.startsWith("https://identitytoolkit.googleapis.com/")) return json({ users: [{ localId: JSON.parse(opt.body).idToken }] });
    if (u.startsWith("https://oauth2.googleapis.com/token")) return json({ access_token: "erisim", expires_in: 3600 });
    if (u.startsWith("https://www.googleapis.com/")) return json({}, 404);
    const [yolKismi, sorgu] = u.split(".app/")[1].split("?");
    const yol = decodeURIComponent(yolKismi.replace(/\.json$/, ""));
    const al = (p) => p.split("/").reduce((o, k) => (o == null ? undefined : o[k]), db);
    if (!opt.method || opt.method === "GET") {
      const v = al(yol) ?? null;
      if (sorgu === "shallow=true" && v && typeof v === "object") return json(Object.fromEntries(Object.keys(v).map(k => [k, true])));
      return json(v);
    }
    if (opt.method === "PATCH") {
      const hedef = yol.split("/").reduce((o, k) => (o[k] = o[k] || {}), db);
      for (const [k, v] of Object.entries(JSON.parse(opt.body))) {
        const p = k.split("/"), son = p.pop(), o = p.reduce((x, y) => (x[y] = x[y] || {}), hedef);
        if (v === null) delete o[son]; else o[son] = v;
      }
      yazilan.push("PATCH " + yol); return json(null);
    }
    if (opt.method === "PUT") {
      const parca = yol.split("/"), son = parca.pop();
      parca.reduce((o, k) => (o[k] = o[k] || {}), db)[son] = JSON.parse(opt.body);
      yazilan.push(yol); return json(null);
    }
    return json({}, 500);
  };
  return yazilan;
}
const istek = (method, tok) => new Request("https://arena-bildirim.example/testci", {
  method, headers: Object.assign({ "Content-Type": "application/json" }, tok ? { Authorization: "Bearer " + tok } : {}),
  body: method === "POST" ? "{}" : undefined
});

const jeton = (uid, saglayici) => {
  const b = o => Buffer.from(JSON.stringify(o)).toString("base64url");
  return b({ alg: "none" }) + "." + b({ sub: uid, firebase: { sign_in_provider: saglayici } }) + ".x";
};

test("yalnız hesaplı testçi bir kez sayılır; misafir sayılmaz; eski kayıtlar users/g'den tamamlanır", async () => {
  const w = await workerYukle(), env = ortam(), simdi = Date.now();
  const db = { apps: { arena: {
    testciler: { eskiHesap1: { t: 1 }, eskiMisafir: { t: 1 }, eskiSilik: { t: 1 } },
    online: { taze01: simdi - 30000, bayat01: simdi - 10 * 60000, cokEski: simdi - 60 * 60000, eskiSurum: true },
    users: { eskiHesap1: { g: true }, eskiMisafir: { g: false }, c3xxxx: {} } } } };
  const yazilan = sahteSunucu(db);
  globalThis.fetch = (f => async (url, opt = {}) => {
    const u = String(url);
    if (u.startsWith("https://identitytoolkit.googleapis.com/")) {
      const t = JSON.parse(opt.body).idToken;
      return new Response(JSON.stringify({ users: [{ localId: JSON.parse(Buffer.from(t.split(".")[1], "base64url")).sub }] }), { status: 200 });
    }
    return f(url, opt);
  })(globalThis.fetch);
  let r = await (await w.fetch(istek("GET"), env)).json();
  assert.deepStrictEqual(r, { sayi: 1, online: 1, toplam: 3 });
  assert.deepStrictEqual(Object.keys(db.apps.arena.online).sort(), ["bayat01", "taze01"]);
  assert.strictEqual(db.apps.arena.testciler.eskiMisafir.g, false);
  assert.strictEqual(db.apps.arena.testciler.eskiSilik.g, false);  // users kaydı yok: sayılmaz
  r = await (await w.fetch(istek("POST", jeton("misafir123", "anonymous")), env)).json();
  assert.deepStrictEqual([r.sayi, r.yeni, r.sayildi], [1, false, false]);
  assert.strictEqual(db.apps.arena.testciler.misafir123, undefined);
  r = await (await w.fetch(istek("POST", jeton("yeniHesap1", "google.com")), env)).json();
  assert.deepStrictEqual([r.sayi, r.yeni, r.sayildi], [2, true, true]);
  r = await (await w.fetch(istek("POST", jeton("yeniHesap1", "google.com")), env)).json();
  assert.deepStrictEqual([r.sayi, r.yeni], [2, false]);
  r = await (await w.fetch(istek("POST", jeton("eskiMisafir", "phone")), env)).json();
  assert.deepStrictEqual([r.sayi, r.yeni], [3, false]);
  assert.ok(yazilan.includes("apps/arena/testciler/yeniHesap1"));
});

test("jetonsuz POST reddedilir, boş liste 0 verir", async () => {
  const w = await workerYukle(), env = ortam();
  sahteSunucu({});
  assert.strictEqual((await w.fetch(istek("POST"), env)).status, 401);
  assert.deepStrictEqual(await (await w.fetch(istek("GET"), env)).json(), { sayi: 0, online: 0, toplam: 0 });
});
