// worker.js: Firebase ID jetonu yerelde (RS256, securetoken JWK) doğrulanır; Identity Toolkit anahtarı bozuk olsa da
// arkadaşlık isteği gider. Sahte imza, yanlış proje ve süresi dolmuş jeton reddedilir. Gerçek Google çağrılmaz.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

async function workerYukle() {
  const hedef = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "arena-worker-jwt-")), "worker.mjs");
  fs.copyFileSync(path.join(__dirname, "..", "worker.js"), hedef);
  return (await import("file://" + hedef)).default;
}
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const anahtar = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const sahte = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
function jeton(p, k = anahtar.privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const govde = Object.assign({ aud: "arena-mobile-1453", iss: "https://securetoken.google.com/arena-mobile-1453", sub: "fatihUid1", iat: now - 10, exp: now + 3000 }, p);
  const ilk = b64({ alg: "RS256", kid: "k1", typ: "JWT" }) + "." + b64(govde);
  return ilk + "." + crypto.sign("sha256", Buffer.from(ilk), k).toString("base64url");
}
function kur(db, kayit) {
  const jwk = anahtar.publicKey.export({ format: "jwk" });
  globalThis.fetch = async (url, opt = {}) => {
    const u = String(url);
    const json = (v, status = 200, h = {}) => new Response(JSON.stringify(v), { status, headers: Object.assign({ "Content-Type": "application/json" }, h) });
    if (u.includes("/jwk/securetoken")) return json({ keys: [Object.assign({ kid: "k1", alg: "RS256", use: "sig" }, jwk)] }, 200, { "Cache-Control": "max-age=600" });
    if (u.startsWith("https://identitytoolkit.googleapis.com/")) { kayit.lookup++; return json({ error: { message: "API key not valid" } }, 400); }
    if (u.startsWith("https://oauth2.googleapis.com/token")) return json({ access_token: "erisim", expires_in: 3600 });
    if (u.startsWith("https://fcm.googleapis.com/")) return json({ name: "ok" });
    const yol = decodeURIComponent(u.split(".app/")[1].replace(/\.json$/, ""));
    if (!opt.method || opt.method === "GET") return json(yol.split("/").reduce((o, k) => (o == null ? undefined : o[k]), db) ?? null);
    kayit.yazilan.push(yol); return json(null);
  };
}
function ortam() {
  const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  return { FIREBASE_API_KEY: "bozuk-anahtar", FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: "t@example.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }), token_uri: "https://oauth2.googleapis.com/token" }) };
}
const istek = (tok) => new Request("https://arena-bildirim.example/send", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok, Origin: "capacitor://localhost" }, body: JSON.stringify({ eventType: "friend_request", to: "ayseUid123" }) });

test("geçerli ID jetonu bozuk API anahtarına rağmen kabul edilir; sahte/yanlış/süresi dolmuş reddedilir", async () => {
  const w = await workerYukle(), env = ortam(), kayit = { lookup: 0, yazilan: [] };
  kur({ apps: { arena: { users: { ayseUid123: { ad: "Ayşe" }, fatihUid1: { ad: "Fatih" } } } } }, kayit);
  let r = await w.fetch(istek(jeton({})), env);
  assert.equal(r.status, 200, await r.clone().text());
  assert.ok(kayit.yazilan.includes("apps/arena/arkadasIstek/ayseUid123/fatihUid1"));
  assert.equal(kayit.lookup, 0);
  for (const kotu of [jeton({}, sahte.privateKey), jeton({ aud: "baska-proje" }), jeton({ exp: Math.floor(Date.now() / 1000) - 3600 })]) {
    r = await w.fetch(istek(kotu), env);
    assert.notEqual(r.status, 200);
  }
  assert.equal(kayit.lookup, 0);
});
