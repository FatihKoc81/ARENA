// worker.js arkadaşlar: odadan karşılıklı arkadaşlık, kullanıcı adıyla ekleme, liste (çevrimiçi önce),
// yalnız arkadaşa sesli oda daveti (yetki, hız sınırı, bildirim içeriği). Gerçek Firebase/FCM çağrılmaz.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

async function workerYukle() {
  const hedef = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "arena-worker-ark-")), "worker.mjs");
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
  const yaz = (yol, v) => {
    const parca = yol.split("/").filter(Boolean), son = parca.pop();
    const ust = parca.reduce((o, k) => (o[k] = o[k] && typeof o[k] === "object" ? o[k] : {}), db);
    if (v === null) delete ust[son]; else ust[son] = v;
  };
  globalThis.fetch = async (url, opt = {}) => {
    const u = String(url);
    const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });
    if (u.startsWith("https://identitytoolkit.googleapis.com/")) return json({ users: [{ localId: JSON.parse(opt.body).idToken }] });
    if (u.startsWith("https://oauth2.googleapis.com/token")) return json({ access_token: "erisim", expires_in: 3600 });
    if (u.startsWith("https://fcm.googleapis.com/")) {
      const m = JSON.parse(opt.body).message; kayit.fcm.push(m);
      if (m.token.startsWith("olu-")) return json({ error: { status: "UNREGISTERED" } }, 404);
      return json({ name: "ok" });
    }
    const dbYol = decodeURIComponent(u.split(".app/")[1].split("?")[0].replace(/\.json$/, ""));
    const al = (p) => p.split("/").reduce((o, k) => (o == null ? undefined : o[k]), db);
    if (!opt.method || opt.method === "GET") return json(al(dbYol) ?? null);
    if (opt.method === "PUT") { yaz(dbYol, JSON.parse(opt.body)); kayit.yazilan.push(dbYol); return json(null); }
    if (opt.method === "PATCH") {
      const g = JSON.parse(opt.body);
      for (const [k, v] of Object.entries(g)) { yaz(dbYol + "/" + k, v); kayit.yazilan.push(dbYol + "/" + k); }
      return json(g);
    }
    if (opt.method === "DELETE") { yaz(dbYol, null); kayit.silinen.push(dbYol); return json(null); }
    return json({}, 500);
  };
  return kayit;
}

function istek(body, tok) {
  return new Request("https://arena-bildirim.example/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok, Origin: "capacitor://localhost" },
    body: JSON.stringify(body)
  });
}

function veritabani() {
  return {
    adlar: { ayse_k: "ayseUid123" },
    apps: { arena: {
      users: { ayseUid123: { ad: "Ayşe", puan: 5 }, fatihUid1: { ad: "Fatih", puan: 9 } },
      online: { aliUid4567: true },
      salon: { oda: {
        TAVLA: { kur: "fatihUid1", oyun: "tavla", durum: "bekliyor", uye: { fatihUid1: { ad: "Fatih", oturum: "x", foto: "https://lh3.example/f.jpg" }, aliUid4567: { ad: "Ali", oturum: "y" } } },
        BOSOD: { kur: "fatihUid1", oyun: "tavla", durum: "bekliyor", uye: { fatihUid1: { ad: "Fatih", oturum: "x" } } }
      } },
      fcm: {
        ayseUid123: { c1: "ayse-cihaz-jetonu-xxxxxxxxxxxxxxxx", c2: "olu-ayse-jetonu-xxxxxxxxxxxxxxxxxx" },
        aliUid4567: { c1: "ali-cihaz-jetonu-xxxxxxxxxxxxxxxxx" },
        yabanci999: { c1: "yabanci-jetonu-xxxxxxxxxxxxxxxxxxx" },
        fatihUid1: { c1: "fatih-cihaz-jetonu-xxxxxxxxxxxxxxx" }
      }
    } }
  };
}

test("aynı odada oynamak arkadaş yapmaz; kullanıcı adıyla ekleme istek gönderir, kabul edilince arkadaş olunur", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani(); const k = sahteSunucu(db);
  let r = await w.fetch(istek({ eventType: "friend_room", eventId: "TAVLA" }, "fatihUid1"), env);
  assert.equal(r.status, 200); assert.equal((await r.json()).added, 0);
  assert.ok(!(db.apps.arena.arkadas && db.apps.arena.arkadas.fatihUid1));
  r = await w.fetch(istek({ eventType: "friend_add", eventId: "@Ayse_K" }, "fatihUid1"), env);
  assert.equal(r.status, 200); assert.equal((await r.json()).pending, true);
  assert.ok(!(db.apps.arena.arkadas && db.apps.arena.arkadas.fatihUid1), "kabul edilmeden arkadaş olunmaz");
  assert.equal(db.apps.arena.arkadasIstek.ayseUid123.fatihUid1.ad, "Fatih");
  assert.ok(k.fcm.some(m => m.token.startsWith("ayse") && m.data.eventType === "friend_request" && m.data.kimden === "fatihUid1"));
  r = await w.fetch(istek({ eventType: "friend_add", eventId: "yokboyle" }, "fatihUid1"), env);
  assert.equal(r.status, 404);
  r = await w.fetch(istek({ eventType: "friend_accept", to: "fatihUid1" }, "ayseUid123"), env);
  assert.equal(r.status, 200);
  db.apps.arena.arkadas.fatihUid1.aliUid4567 = { ad: "Ali", t: 1 };
  r = await w.fetch(istek({ eventType: "friend_list" }, "fatihUid1"), env);
  const d = await r.json();
  assert.deepEqual(d.friends.map(f => [f.uid, f.online]), [["aliUid4567", true], ["ayseUid123", false]]);
  r = await w.fetch(istek({ eventType: "friend_remove", to: "ayseUid123" }, "fatihUid1"), env);
  assert.equal(r.status, 200);
  assert.ok(!db.apps.arena.arkadas.fatihUid1.ayseUid123 && !db.apps.arena.arkadas.ayseUid123.fatihUid1);
});

test("FCM'nin ayırdığı 'from' anahtarı bildirim verisinde kullanılmaz", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani(); const k = sahteSunucu(db);
  await w.fetch(istek({ eventType: "friend_request", to: "ayseUid123" }, "fatihUid1"), env);
  await w.fetch(istek({ eventType: "push_test" }, "fatihUid1"), env);
  assert.ok(k.fcm.length > 0);
  for (const m of k.fcm) assert.ok(!("from" in (m.data || {})), "data.from FCM'de yasak");
});

test("arkadaşa davet: yalnız onun telefonlarına sesli bildirim; arkadaş değilse reddedilir; hız sınırı", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani(); const k = sahteSunucu(db);
  db.apps.arena.arkadas = { fatihUid1: { ayseUid123: { ad: "Ayşe", t: 1 } }, ayseUid123: { fatihUid1: { ad: "Fatih", t: 1 } } };
  let r = await w.fetch(istek({ eventType: "room_invite", eventId: "BOSOD", to: "yabanci999" }, "fatihUid1"), env);
  assert.equal(r.status, 403);
  r = await w.fetch(istek({ eventType: "room_invite", eventId: "bosod", to: "ayseUid123" }, "fatihUid1"), env);
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.sent, 1); assert.equal(d.devices, 2);
  assert.deepEqual(k.fcm.map(m => m.token).sort(), ["ayse-cihaz-jetonu-xxxxxxxxxxxxxxxx", "olu-ayse-jetonu-xxxxxxxxxxxxxxxxxx"]);
  const m = k.fcm.find(x => x.token.startsWith("ayse"));
  assert.equal(m.data.eventType, "room_invite"); assert.equal(m.data.kod, "BOSOD"); assert.equal(m.data.oyun, "tavla");
  assert.equal(m.android.notification.channel_id, "arena_davet"); assert.equal(m.android.priority, "HIGH");
  assert.match(m.notification.body, /Fatih/); assert.match(m.notification.body, /BOSOD/);
  assert.ok(k.silinen.includes("apps/arena/fcm/ayseUid123/c2"), "ölü jeton silinir");
  assert.ok(!k.fcm.some(x => x.token.startsWith("yabanci") || x.token.startsWith("ali")), "başkasına gitmez");
  r = await w.fetch(istek({ eventType: "room_invite", eventId: "BOSOD", to: "ayseUid123" }, "fatihUid1"), env);
  assert.equal(r.status, 429);
  // odaya üye olmayan kişi davet gönderemez
  db.apps.arena.arkadas.yabanci999 = { ayseUid123: { ad: "Ayşe", t: 1 } };
  r = await w.fetch(istek({ eventType: "room_invite", eventId: "BOSOD", to: "ayseUid123" }, "yabanci999"), env);
  assert.equal(r.status, 403);
});

test("sıralamadan arkadaşlık isteği: bildirim, kabul → karşılıklı arkadaş; red siler; karşılıklı istek kendiliğinden kabul", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani(); const k = sahteSunucu(db);
  let r = await w.fetch(istek({ eventType: "friend_request", to: "ayseUid123" }, "fatihUid1"), env);
  assert.equal(r.status, 200); assert.equal((await r.json()).pending, true);
  assert.equal(db.apps.arena.arkadasIstek.ayseUid123.fatihUid1.ad, "Fatih");
  const fr = k.fcm.find(m => m.token.startsWith("ayse") && m.data.eventType === "friend_request");
  assert.ok(fr); assert.equal(fr.data.kimden, "fatihUid1"); assert.equal(fr.data.ad, "Fatih");
  assert.equal(fr.android.notification.channel_id, "arena_davet");
  assert.ok(fr.webpush.fcmOptions.link.includes("#b=" + encodeURIComponent("friend_request|fatihUid1|fatihUid1")));
  r = await w.fetch(istek({ eventType: "friend_list" }, "ayseUid123"), env);
  assert.deepEqual((await r.json()).requests.map(x => [x.uid, x.ad]), [["fatihUid1", "Fatih"]]);
  r = await w.fetch(istek({ eventType: "friend_accept", to: "aliUid4567" }, "ayseUid123"), env);
  assert.equal(r.status, 404);
  r = await w.fetch(istek({ eventType: "friend_accept", to: "fatihUid1" }, "ayseUid123"), env);
  assert.equal(r.status, 200);
  assert.equal(db.apps.arena.arkadas.ayseUid123.fatihUid1.ad, "Fatih");
  assert.equal(db.apps.arena.arkadas.fatihUid1.ayseUid123.ad, "Ayşe");
  assert.ok(!db.apps.arena.arkadasIstek.ayseUid123.fatihUid1);
  const fa = k.fcm.find(m => !m.token.startsWith("ayse") && m.data.eventType === "friend_accepted" && m.data.kimden === "ayseUid123");
  assert.ok(fa); assert.equal(fa.android.notification.channel_id, "arena_davet"); assert.equal(fa.android.notification.default_sound, true);
  r = await w.fetch(istek({ eventType: "friend_request", to: "fatihUid1" }, "fatihUid1"), env);
  assert.equal(r.status, 400);
  r = await w.fetch(istek({ eventType: "friend_request", to: "yokUid000" }, "fatihUid1"), env);
  assert.equal(r.status, 404);
  // red
  db.apps.arena.users.aliUid4567 = { ad: "Ali" };
  await w.fetch(istek({ eventType: "friend_request", to: "aliUid4567" }, "fatihUid1"), env);
  r = await w.fetch(istek({ eventType: "friend_reject", to: "fatihUid1" }, "aliUid4567"), env);
  assert.equal(r.status, 200); assert.ok(!db.apps.arena.arkadasIstek.aliUid4567.fatihUid1);
  // karşılıklı istek
  await w.fetch(istek({ eventType: "friend_request", to: "aliUid4567" }, "fatihUid1"), env);
  r = await w.fetch(istek({ eventType: "friend_request", to: "fatihUid1" }, "aliUid4567"), env);
  assert.equal((await r.json()).friend, true);
  assert.ok(db.apps.arena.arkadas.aliUid4567.fatihUid1 && db.apps.arena.arkadas.fatihUid1.aliUid4567);
});

test("oyun isteği bildirimi: sesli kanal, gönderenin adı ve oyun, dokununca oyuna girmek için eventId", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani(); const k = sahteSunucu(db);
  db.apps.arena.istekler = { fatihUid1_ayseUid123: { from: "fatihUid1", fromAd: "Fatih", to: "ayseUid123", toAd: "Ayşe", oyun: "milyoner", oyunAd: "Milyoner", durum: "bekliyor", t: 1, bitis: Date.now() + 1e7 } };
  const r = await w.fetch(istek({ eventType: "request", to: "ayseUid123", eventId: "fatihUid1_ayseUid123" }, "fatihUid1"), env);
  assert.equal(r.status, 200);
  const m = k.fcm.find(x => x.token.startsWith("ayse"));
  assert.equal(m.android.notification.channel_id, "arena_davet");
  assert.equal(m.android.notification.default_sound, true);
  assert.equal(m.data.eventType, "request"); assert.equal(m.data.eventId, "fatihUid1_ayseUid123"); assert.equal(m.data.oyun, "milyoner");
  assert.match(m.notification.title, /Milyoner/); assert.match(m.notification.body, /Fatih.*Milyoner/);
});

test("ligdeki profil adı olmayan oyuncuya arkadaşlık isteği gider; push_test kendi telefonlarına sesli bildirim atar", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani(); const k = sahteSunucu(db);
  db.apps.arena.fcm.ligUid99999 = { c1: "lig-cihaz-jetonu-xxxxxxxxxxxxxxxxx" };
  let r = await w.fetch(istek({ eventType: "friend_request", to: "ligUid99999", ad: "Ligci" }, "fatihUid1"), env);
  assert.equal(r.status, 200);
  assert.ok(k.fcm.some(m => m.token.startsWith("lig-") && m.data.eventType === "friend_request"));
  r = await w.fetch(istek({ eventType: "friend_request", to: "hicyokUid1" }, "fatihUid1"), env);
  assert.equal(r.status, 404);
  r = await w.fetch(istek({ eventType: "push_test" }, "fatihUid1"), env);
  const d = await r.json();
  assert.equal(d.devices, 1); assert.equal(d.sent, 1);
  const m = k.fcm.find(x => x.token.startsWith("fatih") && x.data.eventType === "push_test");
  assert.ok(m); assert.equal(m.android.notification.channel_id, "arena_davet");
});

test("çok sayıda eski kayıt: bildirim güncel telefona da gider, ölü kayıtlar silinir", async () => {
  const w = await workerYukle(), env = ortam(), db = veritabani(); const k = sahteSunucu(db);
  const f = {};
  for (let i = 0; i < 14; i++) f["a" + String(i).padStart(2, "0")] = "olu-eski-jeton-" + i + "-xxxxxxxxxxxxxxxx";
  f.z99 = "yeni-fatih-jetonu-xxxxxxxxxxxxxxxxx";
  db.apps.arena.fcm.fatihUid1 = f;
  const r = await w.fetch(istek({ eventType: "push_test" }, "fatihUid1"), env);
  const d = await r.json();
  assert.equal(d.devices, 15); assert.equal(d.sent, 1); assert.equal(d.removed, 14);
  assert.ok(k.fcm.some(m => m.token.startsWith("yeni-fatih")));
  assert.deepEqual(Object.keys(db.apps.arena.fcm.fatihUid1), ["z99"]);
});
