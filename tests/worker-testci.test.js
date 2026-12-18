// worker.js /testci: Play'den açan her hesap bir kez sayılır; GET sayıyı verir; jetonsuz POST reddedilir.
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

test("testçi bir kez sayılır, GET sayıyı verir", async () => {
  const w = await workerYukle(), env = ortam();
  const db = { apps: { arena: { testciler: { eskiHesap1: { t: 1 } }, online: { a1: true, b2: true }, users: { a1: {}, b2: {}, c3: {} } } } };
  const yazilan = sahteSunucu(db);
  let r = await (await w.fetch(istek("GET"), env)).json();
  assert.deepStrictEqual(r, { sayi: 1, online: 2, toplam: 3 });
  r = await (await w.fetch(istek("POST", "yeniHesap1"), env)).json();
  assert.deepStrictEqual([r.sayi, r.yeni], [2, true]);
  r = await (await w.fetch(istek("POST", "yeniHesap1"), env)).json();
  assert.deepStrictEqual([r.sayi, r.yeni], [2, false]);
  assert.deepStrictEqual(yazilan, ["apps/arena/testciler/yeniHesap1"]);
});

test("jetonsuz POST reddedilir, boş liste 0 verir", async () => {
  const w = await workerYukle(), env = ortam();
  sahteSunucu({});
  assert.strictEqual((await w.fetch(istek("POST"), env)).status, 401);
  assert.deepStrictEqual(await (await w.fetch(istek("GET"), env)).json(), { sayi: 0, online: 0, toplam: 0 });
});
