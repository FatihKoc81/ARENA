// worker.js /turn: oturumsuz istek reddedilir; TURN anahtarı yoksa boş liste (uygulama STUN ile bağlanır); sabit TURN döner.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

async function workerYukle() {
  const hedef = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "arena-worker-turn-")), "worker.mjs");
  fs.copyFileSync(path.join(__dirname, "..", "worker.js"), hedef);
  return (await import("file://" + hedef)).default;
}
globalThis.fetch = async (url, opt = {}) => {
  const u = String(url);
  if (u.startsWith("https://identitytoolkit.googleapis.com/")) {
    const tok = JSON.parse(opt.body).idToken;
    return new Response(JSON.stringify(tok === "gecersiz" ? { error: { message: "INVALID_ID_TOKEN" } } : { users: [{ localId: tok }] }), { status: tok === "gecersiz" ? 400 : 200 });
  }
  return new Response("{}", { status: 404 });
};
const istek = (tok) => new Request("https://arena-bildirim.example/turn", {
  method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, tok ? { Authorization: "Bearer " + tok } : {}), body: "{}"
});

test("oturumsuz ya da geçersiz oturumla reddedilir", async () => {
  const w = await workerYukle(), env = { FIREBASE_API_KEY: "k" };
  assert.strictEqual((await w.fetch(istek(), env)).status, 401);
  assert.strictEqual((await w.fetch(istek("gecersiz"), env)).status, 401);
});

test("TURN tanımlı değilse boş liste, sabit TURN tanımlıysa onu döner", async () => {
  const w = await workerYukle();
  let r = await (await w.fetch(istek("oyuncu123"), { FIREBASE_API_KEY: "k" })).json();
  assert.deepStrictEqual(r.iceServers, []);
  assert.strictEqual(r.configured, false);
  r = await (await w.fetch(istek("oyuncu123"), { FIREBASE_API_KEY: "k", TURN_URLS: "turn:a:3478, turns:a:5349", TURN_USERNAME: "u", TURN_CREDENTIAL: "c" })).json();
  assert.deepStrictEqual(r.iceServers[0].urls, ["turn:a:3478", "turns:a:5349"]);
});
