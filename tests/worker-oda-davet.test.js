// worker.js (Cloudflare bildirim sunucusu) oda daveti: yetki, hız sınırı, alıcı seçimi ve bildirim içeriği.
// Gerçek Firebase/FCM çağrılmaz; fetch taklit edilir.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

async function workerYukle() {
  const hedef = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "arena-worker-")), "worker.mjs");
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
  const kayit = { fcm: [], yazilan: [], silinen: [] };
  globalThis.fetch = async (url, opt = {}) => {
    const u = String(url);
    const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });
    if (u.startsWith("https://identitytoolkit.googleapis.com/")) {
      const tok = JSON.parse(opt.body).idToken;
      return tok === "gecersiz" ? json({ error: {} }, 400) : json({ users: [{ localId: tok }] });
    }
    if (u.startsWith("https://oauth2.googleapis.com/token")) return json({ access_token: "erisim", expires_in: 3600 });
    if (u.startsWith("https://fcm.googleapis.com/")) {
      const m = JSON.parse(opt.body).message;
      kayit.fcm.push(m);
      if (m.token === "olu-cihaz-jetonu-xxxxxxxxxxxxxxxx") return json({ error: { status: "NOT_FOUND" } }, 404);
      return json({ name: "ok" });
    }
    const dbYol = decodeURIComponent(u.split(".app/")[1].replace(/\.json$/, ""));
    const al = (p) => p.split("/").reduce((o, k) => (o == null ? undefined : o[k]), db);
    if (!opt.method || opt.method === "GET") return json(al(dbYol) ?? null);
    if (opt.method === "PUT") {
      const parca = dbYol.split("/"), son = parca.pop();
      parca.reduce((o, k) => (o[k] = o[k] || {}), db)[son] = JSON.parse(opt.body);
      kayit.yazilan.push(dbYol); return json(null);
    }
    if (opt.method === "DELETE") { kayit.silinen.push(dbYol); return json(null); }
    return json({}, 500);
  };
  return kayit;
}

function istek(body, tok = "kurucu") {
  return new Request("https://arena-bildirim.example/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok, Origin: "capacitor://localhost" },
    body: JSON.stringify(body)
  });
}

function veritabani() {
  return {
    apps: { arena: {
      salon: { oda: { ABCDE: { kur: "kurucu", oyun: "ticTacToe", tip: "sira", durum: "bekliyor", uye: { kurucu: { ad: "Fatih", oturum: "x" }, uye2: { ad: "Ali", oturum: "y" } } } } },
      fcm: {
        kurucu: { c1: "kurucu-cihaz-jetonu-xxxxxxxxxxxxx" },
        uye2: { c1: "uye2-cihaz-jetonu-xxxxxxxxxxxxxxxx" },
        diger: { c1: "diger-cihaz-jetonu-xxxxxxxxxxxxxxx", c2: "olu-cihaz-jetonu-xxxxxxxxxxxxxxxx" },
        eski: "eski-tek-jeton-xxxxxxxxxxxxxxxxxxxx"
      }
    } }
  };
}

test("oda daveti: odada olmayanlara sesli bildirim, kod metinde, dokununca odaya gir verisi", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani(), k = sahteSunucu(db);
  const r = await w.fetch(istek({ to: "*", eventType: "room_invite", eventId: "abcde" }), env);
  const d = await r.json();
  assert.strictEqual(r.status, 200, JSON.stringify(d));
  assert.strictEqual(d.sent, 2);
  assert.strictEqual(d.failed, 1);
  const jetonlar = k.fcm.map((m) => m.token).sort();
  assert.deepStrictEqual(jetonlar, ["diger-cihaz-jetonu-xxxxxxxxxxxxxxx", "eski-tek-jeton-xxxxxxxxxxxxxxxxxxxx", "olu-cihaz-jetonu-xxxxxxxxxxxxxxxx"]);
  const m = k.fcm[0];
  assert.match(m.notification.title, /SOS/); assert.match(m.notification.body, /Fatih seni SOS odasına çağırıyor/);
  assert.match(m.notification.body, /ABCDE/);
  assert.deepStrictEqual(m.data, { eventType: "room_invite", kod: "ABCDE", oyun: "ticTacToe", ad: "Fatih" });
  assert.strictEqual(m.android.notification.channel_id, "arena_davet");
  assert.strictEqual(m.android.notification.sound, "default");
  assert.strictEqual(m.android.priority, "HIGH");
  assert.ok(!m.android.notification.click_action, "click_action yok: dokununca uygulama açılır");
  assert.ok(k.yazilan.includes("apps/arena/salon/oda/ABCDE/davetT"));
  assert.deepStrictEqual(k.silinen, ["apps/arena/fcm/diger/c2"], "geçersiz cihaz kaydı temizlenir");
});

test("oda daveti: 60 sn içinde ikinci davet 429", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani();
  db.apps.arena.salon.oda.ABCDE.davetT = Date.now() - 5000;
  sahteSunucu(db);
  const r = await w.fetch(istek({ to: "*", eventType: "room_invite", eventId: "ABCDE" }), env);
  assert.strictEqual(r.status, 429);
});

test("oda daveti: odanın üyesi olmayan gönderemez, oda yoksa reddedilir", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani(), k = sahteSunucu(db);
  let r = await w.fetch(istek({ to: "*", eventType: "room_invite", eventId: "ABCDE" }, "yabanci"), env);
  assert.strictEqual(r.status, 403);
  r = await w.fetch(istek({ to: "*", eventType: "room_invite", eventId: "ZZZZZ" }), env);
  assert.strictEqual(r.status, 403);
  r = await w.fetch(istek({ to: "*", eventType: "room_invite", eventId: "AB" }), env);
  assert.strictEqual(r.status, 400);
  assert.strictEqual(k.fcm.length, 0);
});
