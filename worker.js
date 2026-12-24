import {serveBilling} from "./arena-billing-server.mjs";
import {billingIdentity,bearerBillingToken} from "./arena-billing-auth.mjs";
import {isLiveBillingPath,liveBillingEnabled,serveLiveBilling,runLiveBillingReconciliation} from "./arena-billing-live-routes.mjs";

const PROJECT_ID = "arena-mobile-1453";
const DATABASE_URL = "https://arena-mobile-1453-default-rtdb.europe-west1.firebasedatabase.app";
const APP_NODE = "arena";

const ALLOWED_ORIGINS = new Set([
  "https://fatihkoc81.github.io",
  "https://arenagame.com.tr",
  "https://www.arenagame.com.tr",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost"
]);

let cachedAccessToken = null;
let cachedAccessTokenExpiry = 0;

const MESSAGES = {
  invite: ["⚔️ ARENA düello daveti", "Bir oyuncu seni düelloya çağırıyor."],
  invite_accepted: ["✅ Düello davetin kabul edildi", "Rakibin düelloyu kabul etti. ARENA'ya katıl!"],
  request: ["📨 ARENA oyun isteği", "Bir oyuncu seni 48 saat geçerli oyun isteğine çağırıyor."],
  request_accepted: ["✅ Oyun isteğin kabul edildi", "Oyuncu isteğini kabul etti."],
  request_start: ["▶️ ARENA oyunu başlıyor", "Rakibin oyunu başlattı. Katıl!"],
  match: ["⚔️ Meydan Oku eşleşmesi", "Bir rakiple eşleştirildin. Oyuna katıl!"],
  tournament_join: ["🏆 Turnuvana oyuncu katıldı", "Turnuvana yeni bir oyuncu katıldı."],
  tournament_start: ["🏆 Turnuva başladı", "Turnuvanın ilk maçları hazır. ARENA'ya gir!"],
  tournament_match: ["🏆 Turnuva maçın hazır", "Rakibinle maçın hazır. ARENA'ya katıl!"],
  tournament_champion: ["🏆 Turnuva tamamlandı", "Turnuvanın şampiyonu belli oldu."],
  duel_result: ["🏁 Düello tamamlandı", "Düello sonucu belli oldu. Sonucunu görmek için ARENA'yı aç."]
};

function corsHeaders(origin) {
  const allowed = !origin || ALLOWED_ORIGINS.has(origin)
    ? (origin || "*")
    : "https://arenagame.com.tr";

  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function reply(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(origin)
    }
  });
}

function b64url(input) {
  const bytes = typeof input === "string"
    ? new TextEncoder().encode(input)
    : new Uint8Array(input);

  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function pemBytes(pem) {
  // Telefondan kopyalanan anahtarda "\n" düz metin kalabilir, satır sonu/boşluk bozulabilir: yalnız base64 harfleri kalır
  const clean = String(pem)
    .replace(/\\n/g, "\n")
    .replace(/-----(BEGIN|END) [A-Z ]*PRIVATE KEY-----/g, "")
    .replace(/[^A-Za-z0-9+/=]/g, "")
    .replace(/=+(?=[A-Za-z0-9+/])/g, "");

  const binary = atob(clean);
  const out = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }

  // DER SEQUENCE uzunluğu okunur; kopyalamada anahtarın sonuna eklenen fazla baytlar atılır
  if (out[0] === 0x30 && out[1] & 0x80) {
    const n = out[1] & 0x7f;
    let len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + out[2 + i];
    const total = 2 + n + len;
    if (total < out.length) return out.slice(0, total).buffer;
  }
  return out.buffer;
}

async function serviceAccessToken(env) {
  const now = Math.floor(Date.now() / 1000);

  if (cachedAccessToken && cachedAccessTokenExpiry > now + 60) {
    return cachedAccessToken;
  }

  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);

  const header = b64url(JSON.stringify({
    alg: "RS256",
    typ: "JWT"
  }));

  const payload = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/firebase.messaging",
    aud: sa.token_uri || "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3500
  }));

  const unsigned = header + "." + payload;

  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemBytes(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned)
  );

  const assertion = unsigned + "." + b64url(signature);

  const tokenResponse = await fetch(
    sa.token_uri || "https://oauth2.googleapis.com/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion
      })
    }
  );

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error("Google servis yetkilendirmesi başarısız");
  }

  cachedAccessToken = tokenData.access_token;
  cachedAccessTokenExpiry = now + (tokenData.expires_in || 3500);

  return cachedAccessToken;
}

// Firebase ID jetonu yerelde doğrulanır (Google securetoken anahtarları, RS256): Worker'daki FIREBASE_API_KEY
// yanlış/kısıtlı olsa bile arkadaşlık ve oyun istekleri "Firebase oturumu doğrulanamadı" hatasına düşmez.
// Jeton JWT değilse veya anahtarlar alınamazsa Identity Toolkit lookup (ortam anahtarı, sonra web anahtarı) denenir.
const WEB_API_KEY = "AIzaSyDMpwjW6V9RscX91l0lQHZPgwrgZQnPor4";
const JWK_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let cachedJwks = null;
let cachedJwksExpiry = 0;

function b64urlBytes(s) {
  s = String(s).replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function googleJwks() {
  const now = Date.now();
  if (cachedJwks && now < cachedJwksExpiry) return cachedJwks;
  const r = await fetch(JWK_URL);
  if (!r.ok) throw new Error("JWK alınamadı");
  const d = await r.json();
  if (!d || !Array.isArray(d.keys)) throw new Error("JWK geçersiz");
  const m = /max-age=(\d+)/.exec(r.headers.get("Cache-Control") || "");
  cachedJwks = d.keys;
  cachedJwksExpiry = now + Math.min(Number(m ? m[1] : 3600), 21600) * 1000;
  return cachedJwks;
}

// Dönüş: uid | null (jeton geçersiz) | undefined (JWT değil / anahtar alınamadı → lookup denensin)
async function verifyIdTokenJwt(idToken) {
  const parts = String(idToken).split(".");
  if (parts.length !== 3) return undefined;
  let header, payload;
  try {
    header = JSON.parse(new TextDecoder().decode(b64urlBytes(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(b64urlBytes(parts[1])));
  } catch (e) { return undefined; }
  if (!header || header.alg !== "RS256" || !header.kid) return undefined;
  let keys;
  try { keys = await googleJwks(); } catch (e) { return undefined; }
  const jwk = keys.find(k => k.kid === header.kid);
  if (!jwk) return undefined;
  const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]),
    new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!ok) return null;
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== PROJECT_ID || payload.iss !== "https://securetoken.google.com/" + PROJECT_ID) return null;
  if (!(payload.exp > now - 300) || !(payload.iat < now + 300)) return null;
  if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 128) return null;
  return payload.sub;
}

async function lookupUid(idToken, key) {
  if (!key) return null;
  const r = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(key),
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Referer: "https://arenagame.com.tr/" },
      body: JSON.stringify({ idToken })
    }
  );
  const d = await r.json().catch(() => ({}));
  return r.ok && d.users && d.users[0] && d.users[0].localId ? d.users[0].localId : null;
}

async function verifyFirebaseUser(idToken, env) {
  const jwt = await verifyIdTokenJwt(idToken).catch(() => undefined);
  if (typeof jwt === "string") return jwt;
  if (jwt === undefined) {
    const uid = await lookupUid(idToken, env.FIREBASE_API_KEY).catch(() => null) ||
      (env.FIREBASE_API_KEY !== WEB_API_KEY ? await lookupUid(idToken, WEB_API_KEY).catch(() => null) : null);
    if (uid) return uid;
  }
  throw new Error("Firebase oturumu doğrulanamadı");
}

async function dbGet(path, accessToken) {
  const url = DATABASE_URL + "/" +
    path.split("/").map(encodeURIComponent).join("/") + ".json";

  const r = await fetch(url, {
    headers: {
      Authorization: "Bearer " + accessToken
    }
  });

  if (!r.ok) {
    const detail = await r.text().catch(() => "");
    throw new Error(
      "Firebase verisi okunamadı (HTTP " +
      r.status + "): " + detail.slice(0, 500)
    );
  }

  return r.json();
}

async function allowedEvent(type, eventId, matchKey, fromUid, toUid, accessToken) {
  const root = "apps/" + APP_NODE + "/";

  if (type === "invite") {
    const v = await dbGet(
      root + "invites/" + toUid + "/" + eventId,
      accessToken
    );

    return !!v && v.from === fromUid && v.durum === "bekliyor";
  }

  if (type === "invite_accepted") {
    const v = await dbGet(
      root + "invites/" + fromUid + "/" + eventId,
      accessToken
    );

    // Oda oyunlarında kabul eden odayı kurmaz (kurucu daveti gönderen), bu yüzden oda kodu henüz olmayabilir
    return !!v && v.from === toUid && v.durum === "kabul";
  }

  if (type === "request" || type === "request_accepted" || type === "request_start") {
    const v = await dbGet(root + "istekler/" + eventId, accessToken);

    if (!v) return false;

    if (type === "request") {
      return v.from === fromUid && v.to === toUid && v.durum === "bekliyor";
    }

    if (type === "request_accepted") {
      return v.from === toUid && v.to === fromUid && v.durum === "kabul";
    }

    return v.from === fromUid && v.to === toUid &&
      v.durum === "basla" && !!(v.duel || v.oda);
  }

  if (type === "match" || type === "duel_result") {
    const d = await dbGet(root + "duels/" + eventId, accessToken);

    if (!d || !(
      (d.a === fromUid && d.b === toUid) ||
      (d.b === fromUid && d.a === toUid)
    )) {
      return false;
    }

    if (type === "match") return true;

    return !!d.kazanan && d.kazanan.uid === fromUid;
  }

  if (type === "tournament_join" || type === "tournament_start") {
    const t = await dbGet(root + "turnuva/" + eventId, accessToken);

    if (!t || !t.oyuncular ||
        !t.oyuncular[fromUid] || !t.oyuncular[toUid]) {
      return false;
    }

    if (type === "tournament_join") {
      return t.durum === "bekliyor" && t.olusturan === toUid;
    }

    return t.durum === "basladi";
  }

  if (type === "tournament_match") {
    if (!matchKey || !/^(y1|y2|f)$/.test(matchKey)) return false;

    const t = await dbGet(root + "turnuva/" + eventId, accessToken);
    const m = t && t.maclar && t.maclar[matchKey];

    return !!m && m.duel &&
      ((m.a === fromUid && m.b === toUid) ||
       (m.b === fromUid && m.a === toUid));
  }

  if (type === "tournament_champion") {
    const t = await dbGet(root + "turnuva/" + eventId, accessToken);

    return !!t && t.durum === "bitti" &&
      t.sampiyon === fromUid &&
      !!t.oyuncular && !!t.oyuncular[toUid];
  }

  return false;
}

// ---------- Oda davetleri (oyun-odasi.js / canli-salon.js) ----------
// Oda kurucusu ya da üyesi "Herkese davet" deyince diğer ARENA telefonlarına sesli bildirim gider.
// Bildirim metni yalnızca sunucudaki oda verisinden ve aşağıdaki sabit oyun adlarından kurulur.
const ROOM_GAMES = {
  tavla: "Tavla", okey: "Okey", yuzbir: "101", batak: "Batak", poker: "Poker",
  milyoner: "Trilyoner", diniMilyoner: "Dini İmtihan", hizliKarar: "Hızlı Karar", genelKultur: "Genel Kültür",
  passaparola: "LexiLoop", kelime: "Harf Alayım", wordle: "Kelime Dedektifi", rotasyon: "Harf Rotası",
  wordScramble: "Harf Karmaşası", miniSudoku: "Sudoku", nonogram: "Piksel Bulmaca", game2048: "Sayı Birleştir",
  minesweeper: "Mayın Avcısı", memory: "Eşleştirme Ustası", islem: "İşlem Oyunu", mathSprint: "Zihin Sprinti",
  checkers: "Dama", connectFour: "Dörtlü", ticTacToe: "SOS", snake: "Neon Yılan", reflexTap: "Refleks Arenası",
  carJam: "Car Jam", colorSort: "Renk Tüpleri", liquidSort: "Renk Akışı", ballSort: "Renk Küreleri",
  matchTriple: "Match Triple", colorHunt: "Ton Avı", colorMemory: "Renk Hafızası"
};
const ROOM_INVITE_GAP_MS = 60 * 1000;
const ROOM_INVITE_MAX_TOKENS = 500;

function plainName(v) {
  return String(v || "Bir oyuncu").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 24) || "Bir oyuncu";
}

async function dbWrite(method, path, value, accessToken) {
  const url = DATABASE_URL + "/" + path.split("/").map(encodeURIComponent).join("/") + ".json";
  const r = await fetch(url, {
    method,
    headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
    body: method === "DELETE" ? undefined : JSON.stringify(value)
  });
  if (!r.ok) throw new Error("Firebase yazılamadı (HTTP " + r.status + ")");
}

async function sendRoomInvite(token, room, code, senderName, accessToken) {
  const game = ROOM_GAMES[room.oyun] || "ARENA";
  const r = await fetch(
    "https://fcm.googleapis.com/v1/projects/" + PROJECT_ID + "/messages:send",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: {
          token,
          notification: {
            title: "🎮 Oda daveti: " + game,
            body: senderName + " seni " + game + " odasına çağırıyor. Oda kodu: " + code + " · Dokun, katıl."
          },
          data: { eventType: "room_invite", kod: code, oyun: String(room.oyun || ""), ad: senderName },
          android: {
            priority: "HIGH",
            ttl: "900s",
            collapse_key: "oda-" + code,
            notification: {
              channel_id: "arena_davet",
              sound: "default",
              default_sound: true,
              default_vibrate_timings: true,
              notification_priority: "PRIORITY_MAX",
              visibility: "PUBLIC",
              tag: "oda-" + code
            }
          },
          webpush: {
            fcmOptions: { link: "https://arenagame.com.tr/#oda=" + code },
            notification: { icon: "https://arenagame.com.tr/icon-192.png", badge: "https://arenagame.com.tr/icon-192.png", requireInteraction: true }
          }
        }
      })
    }
  );
  let data = {};
  try { data = await r.json(); } catch (_) {}
  return { ok: r.ok, status: r.status, data };
}

async function handleRoomInvite(input, senderUid, env, origin) {
  const code = String(input.eventId || "").toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(code)) return reply({ error: "Geçersiz oda kodu" }, 400, origin);

  const accessToken = await serviceAccessToken(env);
  const roomPath = "apps/" + APP_NODE + "/salon/oda/" + code;
  const room = await dbGet(roomPath, accessToken);
  if (!room || !room.uye || !room.uye[senderUid]) {
    return reply({ error: "Bu odanın üyesi değilsin" }, 403, origin);
  }
  if (room.durum === "bitti" && room.tip !== "yaris") {
    return reply({ error: "Oda kapalı" }, 403, origin);
  }
  const now = Date.now();
  if (room.davetT && now - Number(room.davetT) < ROOM_INVITE_GAP_MS) {
    return reply({ error: "Davet az önce gönderildi" }, 429, origin);
  }
  await dbWrite("PUT", roomPath + "/davetT", now, accessToken);

  const members = new Set(Object.keys(room.uye));
  const all = await dbGet("apps/" + APP_NODE + "/fcm", accessToken);
  const targets = [];
  const seen = new Set();
  if (all && typeof all === "object") {
    for (const [uid, saved] of Object.entries(all)) {
      if (members.has(uid)) continue;
      const list = typeof saved === "string" ? [["", saved]] : (saved && typeof saved === "object" ? Object.entries(saved) : []);
      for (const [dev, tok] of list) {
        if (typeof tok !== "string" || tok.length <= 20 || seen.has(tok)) continue;
        seen.add(tok);
        targets.push({ uid, dev, tok });
      }
    }
  }
  targets.reverse();                       // en son kaydolan cihazlar önce
  const chosen = targets.slice(0, ROOM_INVITE_MAX_TOKENS);
  const senderName = plainName(room.uye[senderUid].ad);

  let sent = 0, failed = 0;
  const stale = [];
  for (let i = 0; i < chosen.length; i += 50) {
    const batch = chosen.slice(i, i + 50);
    const res = await Promise.all(batch.map(t => sendRoomInvite(t.tok, room, code, senderName, accessToken).catch(() => ({ ok: false, status: 0 }))));
    res.forEach((x, j) => {
      if (x.ok) { sent++; return; }
      failed++;
      const st = x.data && x.data.error && x.data.error.status;
      if (x.status === 404 || st === "NOT_FOUND" || st === "UNREGISTERED") stale.push(batch[j]);
    });
  }
  // Artık geçersiz olan (uygulaması silinmiş) cihaz kayıtlarını temizle
  await Promise.all(stale.slice(0, 100).map(t =>
    dbWrite("DELETE", "apps/" + APP_NODE + "/fcm/" + t.uid + (t.dev ? "/" + t.dev : ""), null, accessToken).catch(() => {})
  ));

  return reply({ ok: true, sent, failed, cleaned: stale.length }, 200, origin);
}

// ---------------------------------------------------------------- arkadaşlar
// apps/<APP>/arkadas/<uid>/<arkadasUid> = { ad, foto, t }. İstemcinin bu düğüme kuralı yoktur (okuyamaz, yazamaz);
// yalnız bu sunucu yazar: aynı odada bulunan oyuncular karşılıklı arkadaş olur, kullanıcı adıyla da eklenebilir.
const FRIEND_EVENTS = new Set(["friend_list", "friend_room", "friend_add", "friend_remove", "friend_request", "friend_accept", "friend_reject"]);
const FRIEND_MAX = 100;
const FRIEND_INVITE_GAP_MS = 20 * 1000;
const UID_RE = /^[A-Za-z0-9_-]{6,128}$/;

function plainPhoto(v) {
  const u = String(v || "");
  return /^https:\/\/[^\s"'<>]{1,500}$/.test(u) ? u : "";
}

function friendEntry(name, photo, now) {
  const e = { ad: plainName(name), t: now };
  const f = plainPhoto(photo);
  if (f) e.foto = f;
  return e;
}

async function handleFriends(type, input, me, env, origin) {
  const accessToken = await serviceAccessToken(env);
  const root = "apps/" + APP_NODE + "/";
  const now = Date.now();

  if (type === "friend_list") {
    // Tüm online düğümü okunmaz (büyüdükçe Worker CPU sınırını aşıyordu): yalnız arkadaşların kendi kaydı
    const list = await dbGet(root + "arkadas/" + me, accessToken);
    const ent = Object.entries(list && typeof list === "object" ? list : {})
      .filter(([uid, v]) => UID_RE.test(uid) && v && typeof v === "object")
      .sort((a, b) => (Number(b[1].t) || 0) - (Number(a[1].t) || 0)).slice(0, FRIEND_MAX);
    const onl = await Promise.all(ent.map(([uid]) =>
      fetch(DATABASE_URL + "/" + (root + "online/" + uid).split("/").map(encodeURIComponent).join("/") + ".json?shallow=true",
        { headers: { Authorization: "Bearer " + accessToken } }).then(r => r.ok ? r.json() : null).catch(() => null)));
    const on = {};
    ent.forEach(([uid], i) => { if (onl[i] != null) on[uid] = true; });
    const friends = ent
      .map(([uid, v]) => ({ uid, ad: plainName(v.ad), foto: plainPhoto(v.foto), t: Number(v.t) || 0, online: !!on[uid] }))
      .sort((a, b) => (b.online - a.online) || (b.t - a.t))
      .slice(0, FRIEND_MAX);
    const req = await dbGet(root + "arkadasIstek/" + me, accessToken).catch(() => null);
    const requests = Object.entries(req && typeof req === "object" ? req : {})
      .filter(([uid, v]) => UID_RE.test(uid) && v && typeof v === "object")
      .map(([uid, v]) => ({ uid, ad: plainName(v.ad), t: Number(v.t) || 0 }))
      .sort((a, b) => b.t - a.t).slice(0, 50);
    return reply({ ok: true, friends, requests }, 200, origin);
  }

  // Kullanıcı adıyla ekleme de bir arkadaşlık isteğidir: karşı taraf kabul edince arkadaş olunur
  if (type === "friend_add") {
    const name = String(input.eventId || "").trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z][a-z0-9_]{2,17}$/.test(name)) return reply({ error: "Kullanıcı adı geçersiz" }, 400, origin);
    const target = await dbGet("adlar/" + name, accessToken);
    if (typeof target !== "string" || !UID_RE.test(target)) return reply({ error: "Bu kullanıcı adıyla biri yok" }, 404, origin);
    if (target === me) return reply({ error: "Kendini ekleyemezsin" }, 400, origin);
    type = "friend_request";
    input = { to: target, ad: name };
  }

  // Sıralamadan arkadaşlık isteği: apps/<APP>/arkadasIstek/<alıcı>/<gönderen> = { ad, t }; kabul edilince karşılıklı arkadaş.
  if (type === "friend_request" || type === "friend_accept" || type === "friend_reject") {
    const to = String(input.to || "");
    if (!UID_RE.test(to) || to === me) return reply({ error: "Geçersiz oyuncu" }, 400, origin);
    if (type === "friend_reject") {
      await dbWrite("DELETE", root + "arkadasIstek/" + me + "/" + to, null, accessToken);
      return reply({ ok: true }, 200, origin);
    }
    const [already, incoming, tName, myName] = await Promise.all([
      dbGet(root + "arkadas/" + me + "/" + to, accessToken).catch(() => null),
      dbGet(root + "arkadasIstek/" + me + "/" + to, accessToken).catch(() => null),
      dbGet(root + "users/" + to + "/ad", accessToken).catch(() => null),
      dbGet(root + "users/" + me + "/ad", accessToken).catch(() => null)
    ]);
    if (already) return reply({ ok: true, friend: true }, 200, origin);
    if (type === "friend_accept" && !incoming) return reply({ error: "İstek bulunamadı" }, 404, origin);
    if (incoming) {
      // Karşı taraf zaten istek atmışsa (ya da kabul): karşılıklı arkadaş olurlar
      const patch = {};
      patch["arkadas/" + me + "/" + to] = friendEntry(tName || incoming.ad || "Oyuncu", "", now);
      patch["arkadas/" + to + "/" + me] = friendEntry(myName || "Oyuncu", "", now);
      patch["arkadasIstek/" + me + "/" + to] = null;
      patch["arkadasIstek/" + to + "/" + me] = null;
      await dbWrite("PATCH", root.replace(/\/$/, ""), patch, accessToken);
      // İsteği atan tarafa haber: dokununca arkadaş listesi açılır
      const ad = plainName(myName || "Bir oyuncu");
      await pushToUser(to, "✅ " + ad + " arkadaşlık isteğini kabul etti", "Dokun, arkadaşlarını gör ve davet et.", "friend_accepted", accessToken,
        { data: { eventId: me, kimden: me, ad } }).catch(() => null);
      return reply({ ok: true, friend: true, accepted: true }, 200, origin);
    }
    // Lig/sıralamadaki oyuncunun profil adı (users/<uid>/ad) olmayabilir: lig adı ya da istemcinin gördüğü ad kullanılır
    let hedefAd = tName;
    if (hedefAd == null) {
      const fcmVar = await dbGet(root + "fcm/" + to, accessToken).catch(() => null);
      const verilen = typeof input.ad === "string" ? plainName(input.ad) : "";
      if (!fcmVar && !verilen) return reply({ error: "Oyuncu bulunamadı" }, 404, origin);
      hedefAd = verilen || "Oyuncu";
    }
    const prev = await dbGet(root + "arkadasIstek/" + to + "/" + me, accessToken).catch(() => null);
    if (prev && now - (Number(prev.t) || 0) < FRIEND_INVITE_GAP_MS) return reply({ ok: true, sent: 0, pending: true }, 200, origin);
    await dbWrite("PUT", root + "arkadasIstek/" + to + "/" + me, { ad: plainName(myName || "Oyuncu"), t: now }, accessToken);
    const myAd = plainName(myName || "Bir oyuncu");
    const res = await pushToUser(to, "👥 Arkadaşlık isteği", myAd + " seni arkadaş olarak eklemek istiyor. Dokun, kabul et ya da reddet.", "friend_request", accessToken,
      { data: { eventId: me, kimden: me, ad: myAd } }).catch(() => ({ sent: 0 }));
    return reply({ ok: true, sent: res.sent, pending: true }, 200, origin);
  }

  // Aynı odada oynamak artık kendiliğinden arkadaş yapmaz (sahip kararı 2026-12-03: istek → kabul → arkadaş)
  if (type === "friend_room") return reply({ ok: true, added: 0 }, 200, origin);

  // friend_remove
  const to = String(input.to || "");
  if (!UID_RE.test(to)) return reply({ error: "Geçersiz oyuncu" }, 400, origin);
  const patch = {};
  patch[me + "/" + to] = null;
  patch[to + "/" + me] = null;
  await dbWrite("PATCH", root + "arkadas", patch, accessToken);
  return reply({ ok: true }, 200, origin);
}

// Tek bir arkadaşa oda daveti: aynı sesli bildirim (arena_davet kanalı); dokununca kodla odaya girer.
async function handleFriendInvite(input, sender, env, origin) {
  const code = String(input.eventId || "").toUpperCase();
  const to = String(input.to || "");
  if (!/^[A-Z0-9]{5}$/.test(code)) return reply({ error: "Geçersiz oda kodu" }, 400, origin);
  if (!UID_RE.test(to) || to === sender) return reply({ error: "Geçersiz alıcı" }, 400, origin);

  const accessToken = await serviceAccessToken(env);
  const root = "apps/" + APP_NODE + "/";
  const roomPath = root + "salon/oda/" + code;
  const [room, friend] = await Promise.all([
    dbGet(roomPath, accessToken),
    dbGet(root + "arkadas/" + sender + "/" + to, accessToken)
  ]);
  if (!room || !room.uye || !room.uye[sender]) return reply({ error: "Bu odanın üyesi değilsin" }, 403, origin);
  if (room.durum === "bitti" && room.tip !== "yaris") return reply({ error: "Oda kapalı" }, 403, origin);
  if (!friend) return reply({ error: "Bu oyuncu arkadaş listende değil" }, 403, origin);
  if (room.uye[to]) return reply({ ok: true, sent: 0, already: true }, 200, origin);
  const now = Date.now();
  const last = room.davetKime && Number(room.davetKime[to]);
  if (last && now - last < FRIEND_INVITE_GAP_MS) return reply({ error: "Davet az önce gönderildi" }, 429, origin);
  await dbWrite("PUT", roomPath + "/davetKime/" + to, now, accessToken);

  const saved = await dbGet(root + "fcm/" + to, accessToken);
  const list = typeof saved === "string" ? [["", saved]] : (saved && typeof saved === "object" ? Object.entries(saved) : []);
  const seen = new Set();
  const targets = [];
  for (const [dev, tok] of list) {
    if (typeof tok !== "string" || tok.length <= 20 || seen.has(tok)) continue;
    seen.add(tok); targets.push({ dev, tok });
  }
  const chosen = targets.slice(-10);
  const senderName = plainName(room.uye[sender].ad);
  const res = await Promise.all(chosen.map(t => sendRoomInvite(t.tok, room, code, senderName, accessToken).catch(() => ({ ok: false, status: 0 }))));
  let sent = 0;
  const stale = [];
  res.forEach((x, j) => {
    if (x.ok) { sent++; return; }
    const st = x.data && x.data.error && x.data.error.status;
    if (x.status === 404 || st === "NOT_FOUND" || st === "UNREGISTERED") stale.push(chosen[j]);
  });
  await Promise.all(stale.map(t =>
    dbWrite("DELETE", root + "fcm/" + to + (t.dev ? "/" + t.dev : ""), null, accessToken).catch(() => {})
  ));
  return reply({ ok: true, sent, failed: chosen.length - sent, devices: chosen.length }, 200, origin);
}

// Oyun daveti / isteği: sesli ve titreşimli kanal (arena_davet), bildirime dokununca doğrudan oyuna girilir.
// ---------------------------------------------------------------- soru bildirimi ve günün yarışması (2026-12-17)
// Oyuncu hatalı soruyu bildirir: apps/arena/soruBildirim/<soru>/<uid>. İstemci bu düğüme yazamaz ve okuyamaz;
// kayıtları Firebase konsolundan sahibi okur. Aynı oyuncu aynı soruyu bir kez bildirir (üzerine yazılır),
// günde en fazla SORU_BILDIR_GUN bildirim.
const SORU_NEDEN = new Set(["cevap_yanlis", "birden_cok", "yazim", "eski", "diger"]);
const SORU_BILDIR_GUN = 30;
const GUN_RE = /^\d{4}-\d{2}-\d{2}$/;
const SET_RE = /^[a-z0-9]{4,16}$/;
const GUNLUK_SORU = 10;
const GUNLUK_MAX_PUAN = GUNLUK_SORU * 200;

function istanbulGun(ms) { return new Date(ms + 3 * 3600 * 1000).toISOString().slice(0, 10); }
function kisaMetin(v, n) { return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n); }
function metinOzeti(t) { let h = 5381; for (const ch of String(t)) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36); }

async function handleSoruBildir(input, me, env, origin) {
  const neden = String(input.neden || "");
  if (!SORU_NEDEN.has(neden)) return reply({ error: "Geçersiz neden" }, 400, origin);
  const metin = kisaMetin(input.metin, 300);
  if (!metin) return reply({ error: "Soru metni yok" }, 400, origin);
  const siklar = Array.isArray(input.siklar) ? input.siklar.slice(0, 4).map((x) => kisaMetin(x, 120)) : [];
  const dogru = Number.isInteger(input.dogru) && input.dogru >= 0 && input.dogru < 4 ? input.dogru : -1;
  const no = Number.isInteger(input.no) && input.no >= 0 && input.no < 1e6 ? input.no : -1;
  const oyun = /^[A-Za-z0-9_-]{1,32}$/.test(String(input.oyun || "")) ? String(input.oyun) : "milyoner";
  const accessToken = await serviceAccessToken(env);
  const root = "apps/" + APP_NODE + "/";
  const now = Date.now(), gun = istanbulGun(now);
  const say = await dbGet(root + "soruBildirimSay/" + me, accessToken).catch(() => null);
  const n = say && say.gun === gun ? Number(say.n) || 0 : 0;
  if (n >= SORU_BILDIR_GUN) return reply({ error: "Bugünlük bildirim sınırı doldu" }, 429, origin);
  const anahtar = "m" + metinOzeti(metin);
  await dbWrite("PUT", root + "soruBildirim/" + anahtar + "/" + me, { neden, metin, siklar, dogru, no, oyun, t: now }, accessToken);
  await dbWrite("PUT", root + "soruBildirimSay/" + me, { gun, n: n + 1 }, accessToken);
  return reply({ ok: true }, 200, origin);
}

// Günün yarışması: herkes aynı gün aynı 10 soruyu çözer. Skor bir kez yazılır: apps/arena/gunluk/<gün>/<set>/<uid>.
// set: istemcinin seçtiği soru dizisinin özeti; farklı soru havuzlu sürümler ayrı listede yarışır.
function gunGecerli(gun, now) { return gun === istanbulGun(now) || gun === istanbulGun(now - 2 * 3600 * 1000); }

async function handleGunlukSkor(input, me, env, origin) {
  const gun = String(input.gun || ""), set = String(input.set || "");
  const now = Date.now();
  if (!GUN_RE.test(gun) || !gunGecerli(gun, now) || !SET_RE.test(set)) return reply({ error: "Geçersiz gün" }, 400, origin);
  const dogruSay = Number(input.dogru), puan = Number(input.puan), sure = Number(input.sure);
  if (!Number.isInteger(dogruSay) || dogruSay < 0 || dogruSay > GUNLUK_SORU ||
      !Number.isInteger(puan) || puan < 0 || puan > GUNLUK_MAX_PUAN || puan > dogruSay * 200 ||
      !Number.isInteger(sure) || sure < 0 || sure > 3600) return reply({ error: "Geçersiz skor" }, 400, origin);
  const accessToken = await serviceAccessToken(env);
  const yol = "apps/" + APP_NODE + "/gunluk/" + gun + "/" + set + "/" + me;
  const var0 = await dbGet(yol, accessToken).catch(() => null);
  if (var0) return reply({ ok: true, zaten: true }, 200, origin);
  await dbWrite("PUT", yol, { ad: plainName(input.ad), puan, dogru: dogruSay, sure, t: now }, accessToken);
  return reply({ ok: true }, 200, origin);
}

async function handleGunlukListe(input, me, env, origin) {
  const gun = String(input.gun || ""), set = String(input.set || "");
  if (!GUN_RE.test(gun) || !SET_RE.test(set)) return reply({ error: "Geçersiz gün" }, 400, origin);
  const accessToken = await serviceAccessToken(env);
  const hepsi = await dbGet("apps/" + APP_NODE + "/gunluk/" + gun + "/" + set, accessToken).catch(() => null);
  const liste = Object.entries(hepsi && typeof hepsi === "object" ? hepsi : {})
    .filter(([uid, v]) => UID_RE.test(uid) && v && typeof v === "object")
    .map(([uid, v]) => ({ uid, ad: plainName(v.ad), puan: Number(v.puan) || 0, sure: Number(v.sure) || 0 }))
    .sort((a, b) => (b.puan - a.puan) || (a.sure - b.sure));
  const sira = liste.findIndex((x) => x.uid === me);
  return reply({
    ok: true, toplam: liste.length, sira: sira >= 0 ? sira + 1 : 0,
    ilk: liste.slice(0, 10).map((x) => ({ ad: x.ad, puan: x.puan, sure: x.sure, ben: x.uid === me }))
  }, 200, origin);
}

const OZEL_OLAYLAR = new Map([["soru_bildir", handleSoruBildir], ["gunluk_skor", handleGunlukSkor], ["gunluk_liste", handleGunlukListe]]);

const GAME_EVENTS = new Set(["invite", "invite_accepted", "request", "request_accepted", "request_start", "match"]);

async function gameMessage(type, eventId, fromUid, toUid, accessToken) {
  const root = "apps/" + APP_NODE + "/";
  let v = null;
  if (type === "invite") v = await dbGet(root + "invites/" + toUid + "/" + eventId, accessToken).catch(() => null);
  else if (type === "invite_accepted") v = await dbGet(root + "invites/" + fromUid + "/" + eventId, accessToken).catch(() => null);
  else if (type.startsWith("request")) v = await dbGet(root + "istekler/" + eventId, accessToken).catch(() => null);
  else v = await dbGet(root + "duels/" + eventId, accessToken).catch(() => null);
  v = v && typeof v === "object" ? v : {};
  const fromName = plainName(
    type === "request_accepted" ? v.toAd :
    type === "invite_accepted" ? await dbGet(root + "users/" + fromUid + "/ad", accessToken).catch(() => "") :
    type === "match" ? (v.ad && v.ad[fromUid]) : v.fromAd
  ) || "Bir oyuncu";
  const game = v.oyunAd ? plainName(v.oyunAd) : "";
  const g = game ? game + " " : "";
  const t = {
    // Başlık kısa (Samsung'un tek satırlık açılır bildiriminde kesilmesin), ayrıntı gövdede
    invite: ["⚔️ Düello daveti" + (game ? ": " + game : ""), fromName + " seni " + g + "düellosuna çağırıyor. Dokun, kabul et."],
    invite_accepted: ["✅ Davet kabul edildi", fromName + " " + g + "davetini kabul etti. Dokun, oyuna gir."],
    request: ["🎮 Oyun isteği" + (game ? ": " + game : ""), fromName + " seni " + (game ? game + " oynamaya" : "oyuna") + " çağırıyor. Dokun, kabul et."],
    request_accepted: ["✅ İstek kabul edildi", fromName + " " + (game ? game + " " : "") + "isteğini kabul etti. Dokun, oyunu başlat."],
    request_start: ["▶️ Oyun başladı" + (game ? ": " + game : ""), fromName + " oyunu başlattı. Dokun, katıl."],
    match: ["⚔️ Meydan Oku", fromName + " ile eşleştin. Dokun, oyuna gir."]
  }[type];
  return { title: t[0], body: t[1], data: { eventType: type, eventId: String(eventId), kimden: String(fromUid), oyun: String(v.oyun || ""), ad: fromName } };
}

// Bir oyuncunun TÜM kayıtlı telefonlarına gönderir (en çok 50); ölü kayıtları (silinmiş uygulama, eski jeton) siler.
// Önceden yalnız ilk 10 kayda gidiyordu: eski kayıtlar biriktiğinde güncel telefon dışarıda kalıyordu.
const PUSH_MAX_DEVICES = 50;
async function pushToUser(uid, title, body, eventType, accessToken, extra) {
  const path = "apps/" + APP_NODE + "/fcm/" + uid;
  const saved = await dbGet(path, accessToken).catch(() => null);
  const list = typeof saved === "string" ? [["", saved]] : (saved && typeof saved === "object" ? Object.entries(saved) : []);
  const seen = new Set(), targets = [];
  for (const [dev, tok] of list) {
    if (typeof tok !== "string" || tok.length <= 20 || seen.has(tok)) continue;
    seen.add(tok); targets.push({ dev, tok });
  }
  const chosen = targets.slice(-PUSH_MAX_DEVICES);
  const res = await Promise.all(chosen.map(t => sendToToken(t.tok, title, body, eventType, accessToken, extra).catch(() => ({ ok: false, status: 0 }))));
  let sent = 0;
  const stale = [];
  res.forEach((x, j) => {
    if (x && x.ok) { sent++; return; }
    const err = x && x.data && x.data.error;
    const st = err && err.status;
    const kod = JSON.stringify((err && err.details) || "");
    // Yalnız FCM'nin "bu jeton artık yok" dediği kayıtlar silinir (mesaj hatası telefon kaydını silmez)
    if (x && (x.status === 404 || st === "NOT_FOUND" || st === "UNREGISTERED" || /UNREGISTERED/.test(kod))) stale.push(chosen[j]);
  });
  await Promise.all(stale.map(t => dbWrite("DELETE", path + (t.dev ? "/" + t.dev : ""), null, accessToken).catch(() => {})));
  return { devices: chosen.length, sent, removed: stale.length };
}

async function sendToToken(token, title, body, eventType, accessToken, extra) {
  const r = await fetch(
    "https://fcm.googleapis.com/v1/projects/" +
    PROJECT_ID + "/messages:send",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: {
          token,
          notification: { title, body },
          data: Object.assign({
            eventType: String(eventType),
            url: "https://arenagame.com.tr/"
          }, extra && extra.data ? extra.data : {}),
          webpush: {
            fcmOptions: {
              link: "https://arenagame.com.tr/#b=" + encodeURIComponent(String(eventType) + "|" +
                String((extra && extra.data && extra.data.eventId) || "") + "|" + String((extra && extra.data && extra.data.kimden) || ""))
            },
            notification: {
              icon: "https://arenagame.com.tr/icon-192.png",
              badge: "https://arenagame.com.tr/icon-192.png"
            }
          },
          android: {
            priority: "HIGH",
            ttl: "900s",
            // Her bildirim sesli ve titreşimli (arena_davet kanalı), sahip kararı 2026-12-02
            notification: {
              channel_id: "arena_davet",
              sound: "default",
              default_sound: true,
              default_vibrate_timings: true,
              notification_priority: "PRIORITY_MAX",
              visibility: "PUBLIC",
              tag: String(eventType) + "-" + String((extra && extra.data && extra.data.eventId) || "")
            }
          }
        }
      })
    }
  );

  const raw = await r.text();
  let data;

  try {
    data = raw ? JSON.parse(raw) : {};
  } catch (_) {
    data = { raw: raw.slice(0, 500) };
  }

  return {
    ok: r.ok,
    status: r.status,
    data
  };
}

// ---------------------------------------------------------------- sesli cevap (Milyoner / Dini İmtihan)
// Workers AI ücretsiz günlük kotası: Whisper large-v3-turbo (konuşma → yazı) ve küçük bir dil modeli
// (yazı → şık, yalnız telefon kendi eşleştiremezse). Oturum gerekmez: misafir oyuncular da kullanır.
const STT_MODEL = "@cf/openai/whisper-large-v3-turbo";
const PICK_MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";
const STT_MAX_B64 = 1400000; // ~1 MB WAV ≈ 30 s, 16 kHz mono
// Whisper'ın sessizlikte uydurduğu altyazı kalıpları
const STT_HAYAL = /altyaz[ıi]|abone ol|izledi[gğ]iniz i[cç]in|te[sş]ekk[uü]rler\.?$|m\.?\s?k\.?$|amara\.org|subtitle/i;

function sttTemizle(text) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (!t || STT_HAYAL.test(t)) return "";
  // ön bilginin (initial_prompt) geri okunması: "Bilgi yarışması cevabı. A şıkkı, B şıkkı…"
  if (/bilgi yar[ıi][sş]mas[ıi]/i.test(t) || (t.match(/ş[ıi]kk[ıi]/gi) || []).length >= 3) return "";
  return t.slice(0, 300);
}

function secenekListesi(x) {
  return (Array.isArray(x) ? x : []).slice(0, 4).map(s => String(s == null ? "" : s).replace(/\s+/g, " ").slice(0, 120));
}

async function handleStt(request, env, origin) {
  if (!env.AI) return reply({ error: "stt_unavailable" }, 503, origin);
  const input = await request.json();
  const audio = typeof input.audio === "string" ? input.audio : "";
  if (!audio || audio.length > STT_MAX_B64 || !/^[A-Za-z0-9+/=]+$/.test(audio.slice(0, 200))) {
    return reply({ error: "bad_audio" }, 400, origin);
  }
  const secenek = secenekListesi(input.secenekler);
  const harf = ["A", "B", "C", "D"];
  // Şıkları ön bilgi olarak vermek Whisper'ın yuvarlanmış kelimeleri doğru yazmasını sağlar.
  const prompt = "Bilgi yarışması cevabı. A şıkkı, B şıkkı, C şıkkı, D şıkkı. " +
    secenek.map((s, i) => s ? harf[i] + ") " + s + "." : "").join(" ");
  const t0 = Date.now();
  const r = await env.AI.run(STT_MODEL, {
    audio,
    language: "tr",
    task: "transcribe",
    initial_prompt: prompt.slice(0, 600),
    vad_filter: true
  });
  return reply({ text: sttTemizle(r && r.text), ms: Date.now() - t0 }, 200, origin);
}

async function handlePick(request, env, origin) {
  if (!env.AI) return reply({ error: "stt_unavailable" }, 503, origin);
  const input = await request.json();
  const text = String(input.text || "").replace(/\s+/g, " ").trim().slice(0, 200);
  const secenek = secenekListesi(input.secenekler);
  if (!text || secenek.length < 2) return reply({ index: -1 }, 200, origin);
  const harf = ["A", "B", "C", "D"];
  const r = await env.AI.run(PICK_MODEL, {
    messages: [
      { role: "system", content: "Bir Türkçe bilgi yarışmasında oyuncunun sesli cevabı yazıya döküldü; yazı hatalı, eksik ya da yuvarlanmış olabilir. Oyuncunun hangi şıkkı seçtiğini bul. Yalnızca tek harf yaz: A, B, C ya da D. Oyuncu bir şık seçmiyorsa (soru soruyor, düşünüyor, alakasız konuşuyor) yalnızca YOK yaz." },
      { role: "user", content: secenek.map((s, i) => harf[i] + ") " + s).join("\n") + "\n\nOyuncunun sözü: \"" + text + "\"" }
    ],
    max_tokens: 4,
    temperature: 0
  });
  const cevap = String((r && r.response) || "").trim().toUpperCase();
  const m = cevap.match(/^[^A-ZÇĞİÖŞÜ]*([ABCD])\b/);
  const index = m && !/^YOK/.test(cevap) ? harf.indexOf(m[1]) : -1;
  return reply({ index: index < secenek.length ? index : -1 }, 200, origin);
}


// Kapalı test sayacı (sahip isteği 2026-12-18, düzeltme 2026-12-19): Google Play'den kurulup açılan her hesap bir kez yazılır.
// Play Console'daki "testçi" sayısı API'de yok. Yalnız Google/telefon gibi hesaplı girişler sayılır (g: true);
// misafir (anonim) hesaplar sayılmaz, çünkü her yeniden kurulumda yeni kimlik alıp aynı kişiyi tekrar sayıyorlardı.
const TESTCI_YOL = "apps/" + APP_NODE + "/testciler";
const ONLINE_TAZE_MS = 3 * 60 * 1000;      // istemci 60 sn'de bir zaman damgası yazar; 3 dk'dan eskisi çevrimiçi sayılmaz
const ONLINE_SIL_MS = 30 * 60 * 1000;      // 30 dk'dan eski kayıtlar (ve eski sürümlerin bıraktığı "true") temizlenir
const TESTCI_TAMAMLA = 30;                 // bir istekte en çok bu kadar eski kaydın hesap durumu users/{uid}/g'den tamamlanır
async function anahtarSayisi(yol, accessToken) {
  const r = await fetch(DATABASE_URL + "/" + yol + ".json?shallow=true", { headers: { Authorization: "Bearer " + accessToken } });
  if (!r.ok) throw new Error("Sayı okunamadı (HTTP " + r.status + ")");
  const v = await r.json();
  return v && typeof v === "object" ? Object.keys(v).length : 0;
}
const nesne = v => (v && typeof v === "object" ? v : {});
async function testciSayisi(at) {
  const liste = nesne(await dbGet(TESTCI_YOL, at));
  const eksik = Object.keys(liste).filter(uid => UID_RE.test(uid) && typeof nesne(liste[uid]).g !== "boolean").slice(0, TESTCI_TAMAMLA);
  if (eksik.length) {
    const g = await Promise.all(eksik.map(uid => dbGet("apps/" + APP_NODE + "/users/" + uid + "/g", at).catch(() => undefined)));
    const yama = {};
    eksik.forEach((uid, i) => { if (g[i] !== undefined) { const h = g[i] === true; liste[uid] = Object.assign({}, nesne(liste[uid]), { g: h }); yama[uid + "/g"] = h; } });
    if (Object.keys(yama).length) await dbWrite("PATCH", TESTCI_YOL, yama, at).catch(() => {});
  }
  return Object.values(liste).filter(v => nesne(v).g === true).length;
}
// Zil paneli: şu an çevrimiçi (online/{uid} = son görülme zamanı, son 3 dk) ve toplam kullanıcı (users/{uid}).
async function onlineSayisi(at) {
  const yol = "apps/" + APP_NODE + "/online";
  const liste = nesne(await dbGet(yol, at)), simdi = Date.now(), sil = {};
  let n = 0;
  for (const [uid, v] of Object.entries(liste)) {
    const t = Number(v);
    if (typeof v === "number" && t > simdi - ONLINE_TAZE_MS) n++;
    else if (typeof v !== "number" || t < simdi - ONLINE_SIL_MS) sil[uid] = null;
  }
  if (Object.keys(sil).length) await dbWrite("PATCH", yol, sil, at).catch(() => {});
  return n;
}
async function sayilar(at) {
  const kok = "apps/" + APP_NODE + "/";
  const [sayi, online, toplam] = await Promise.all([testciSayisi(at), onlineSayisi(at), anahtarSayisi(kok + "users", at)]);
  return { sayi, online, toplam };
}
// Jetondaki giriş türü (doğrulamadan sonra okunur); yoksa users/{uid}/g.
function jetonSaglayici(idToken) {
  try {
    const p = JSON.parse(new TextDecoder().decode(b64urlBytes(String(idToken).split(".")[1])));
    const s = p && p.firebase && p.firebase.sign_in_provider;
    return typeof s === "string" ? s : null;
  } catch (e) { return null; }
}
async function handleTestci(request, env, origin) {
  if (!env.FIREBASE_SERVICE_ACCOUNT) return reply({ error: "Worker secrets missing" }, 500, origin);
  if (request.method === "GET") {
    const at = await serviceAccessToken(env);
    return reply(await sayilar(at), 200, origin);
  }
  const auth = request.headers.get("Authorization") || "";
  const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!idToken) return reply({ error: "Missing Firebase token" }, 401, origin);
  let uid;
  try { uid = await verifyFirebaseUser(idToken, env); } catch (e) { return reply({ error: "Unauthorized" }, 401, origin); }
  if (!UID_RE.test(String(uid || ""))) return reply({ error: "Bad uid" }, 400, origin);
  const at = await serviceAccessToken(env);
  const saglayici = jetonSaglayici(idToken);
  const hesapli = saglayici ? saglayici !== "anonymous" : (await dbGet("apps/" + APP_NODE + "/users/" + uid + "/g", at).catch(() => null)) === true;
  let yeni = false;
  if (hesapli) {
    const eski = await dbGet(TESTCI_YOL + "/" + uid, at);
    if (!eski) { await dbWrite("PUT", TESTCI_YOL + "/" + uid, { t: Date.now(), g: true }, at); yeni = true; }
    else if (nesne(eski).g !== true) await dbWrite("PATCH", TESTCI_YOL + "/" + uid, { g: true }, at);
  }
  return reply({ sayi: await testciSayisi(at), yeni, sayildi: hesapli }, 200, origin);
}

// Sesli sohbet (tüm oda oyunları) için kısa ömürlü TURN (aktarım sunucusu) bilgileri. Sağlayıcı Worker gizli
// değişkenleriyle seçilir; hiçbiri yoksa boş liste döner ve uygulama yalnız STUN ile doğrudan bağlanır (ücretsiz).
//  1) Cloudflare Realtime TURN: TURN_KEY_ID + TURN_KEY_API_TOKEN
//  2) Sabit bilgiler (ör. ExpressTURN): TURN_URLS (virgülle), TURN_USERNAME, TURN_CREDENTIAL
async function handleTurn(request, env, origin) {
  const auth = request.headers.get("Authorization") || "";
  const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!idToken) return reply({ error: "Missing Firebase token" }, 401, origin);
  try { await verifyFirebaseUser(idToken, env); } catch (e) { return reply({ error: "Unauthorized" }, 401, origin); }
  if (env.TURN_KEY_ID && env.TURN_KEY_API_TOKEN) {
    try {
      const r = await fetch("https://rtc.live.cloudflare.com/v1/turn/keys/" + encodeURIComponent(env.TURN_KEY_ID) + "/credentials/generate-ice-servers", {
        method: "POST",
        headers: { Authorization: "Bearer " + env.TURN_KEY_API_TOKEN, "Content-Type": "application/json" },
        body: JSON.stringify({ ttl: 10800 })
      });
      const d = await r.json().catch(() => ({}));
      const list = Array.isArray(d.iceServers) ? d.iceServers : (d.iceServers ? [d.iceServers] : []);
      if (r.ok && list.length) return reply({ iceServers: list, configured: true, provider: "cloudflare" }, 200, origin);
    } catch (e) {}
  }
  if (env.TURN_URLS && env.TURN_USERNAME && env.TURN_CREDENTIAL) {
    const urls = String(env.TURN_URLS).split(",").map(x => x.trim()).filter(Boolean);
    return reply({ iceServers: [{ urls, username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL }], configured: true, provider: "static" }, 200, origin);
  }
  return reply({ iceServers: [], configured: false }, 200, origin);
}

function billingReply(data,status,origin){
  return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Pragma":"no-cache",...corsHeaders(origin)}});
}
async function verifiedBillingAccount(request,env){
  const token=bearerBillingToken(request);
  if(!token)return null;
  return billingIdentity(token,{verifySignedToken:verifyIdTokenJwt,apiKey:env.FIREBASE_API_KEY,projectId:PROJECT_ID});
}
export default {
  async scheduled(event,env,ctx){
    // No scheduled billing access or external calls when source defaults off.
    if(!liveBillingEnabled(env)||env.ARENA_PLAY_BILLING_LIVE_RECONCILIATION_ENABLED!=="true")return;
    ctx.waitUntil((async()=>{try{
      const r=await runLiveBillingReconciliation(env,{dbAccessToken:await serviceAccessToken(env),databaseUrl:DATABASE_URL});
      if(!r?.ok)console.warn("arena_live_reconciliation_unavailable");
    }catch{console.warn("arena_live_reconciliation_unavailable");}})());
  },
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(origin)
      });
    }

    const url = new URL(request.url);

    if(isLiveBillingPath(url.pathname)){
      if(origin&&!ALLOWED_ORIGINS.has(origin))return billingReply({error:"origin_not_allowed"},403,origin);
      if(url.pathname==="/billing/live/v1/rtdn")return billingReply({error:"not_found"},404,origin);
      if(!liveBillingEnabled(env))return billingReply({error:"live_billing_disabled"},503,origin);
      const account=await verifiedBillingAccount(request,env);
      if(!account)return billingReply({error:"billing_login_required"},401,origin);
      try{
        const r=await serveLiveBilling(request,env,{uid:account.uid,dbAccessToken:await serviceAccessToken(env),databaseUrl:DATABASE_URL});
        return billingReply(r.result,r.status,origin);
      }catch{return billingReply({error:"live_billing_unavailable"},503,origin);}
    }
    if (url.pathname === "/billing/config" || url.pathname === "/billing/verify" || url.pathname === "/billing/balance" || url.pathname === "/billing/spend" || ["/billing/v2/config","/billing/v2/balance","/billing/v2/verify","/billing/v2/spend","/billing/v2/subscription","/billing/v2/preflight"].includes(url.pathname) || url.pathname.startsWith("/billing/v2/solo/")) {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return billingReply({error:"Origin not allowed"},403,origin);
      if (env.ARENA_PLAY_BILLING_LICENSE_TEST !== "true") return billingReply({error:"billing_not_enabled"},503,origin);
      const account=await verifiedBillingAccount(request,env);
      if (!account) return billingReply({error:"billing_login_required"},401,origin);
      try {
        const uid=account.uid;
        if (!(env.ARENA_PLAY_BILLING_LICENSE_UIDS||"").split(",").map(x=>x.trim()).includes(uid))
          return billingReply({error:"license_tester_required"},403,origin);
        const r=await serveBilling(request,env,{uid,dbAccessToken:await serviceAccessToken(env),databaseUrl:DATABASE_URL});
        return billingReply(r.result,r.status,origin);
      } catch {return billingReply({error:"billing_unavailable"},502,origin);}
    }

    // Teşhis: sırlar, Google servis yetkisi ve veritabanı okuması (değer döndürmez, yalnız durum)
    if (request.method === "GET" && url.pathname === "/durum") {
      const d = { secrets: !!(env.FIREBASE_SERVICE_ACCOUNT && env.FIREBASE_API_KEY), service: false, db: false, fcm: false };
      try {
        const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || "{}");
        d.saProject = String(sa.project_id || ""); d.projectMatch = sa.project_id === PROJECT_ID;
        d.saEmailDomain = String(sa.client_email || "").split("@")[1] || "";
      } catch (e) { d.saParse = false; }
      try {
        const at = await serviceAccessToken(env); d.service = true;
        const r = await fetch(DATABASE_URL + "/apps/" + APP_NODE + "/fcm.json?shallow=true", { headers: { Authorization: "Bearer " + at } });
        d.db = r.ok; d.dbStatus = r.status;
        if (!r.ok) d.dbBody = (await r.text().catch(() => "")).slice(0, 160);
        // FCM yetkisi: geçersiz jetona validate_only gönderimi; 400 = yetki tamam, 401/403 = yetki yok
        const f = await fetch("https://fcm.googleapis.com/v1/projects/" + PROJECT_ID + "/messages:send", {
          method: "POST", headers: { Authorization: "Bearer " + at, "Content-Type": "application/json" },
          body: JSON.stringify({ validate_only: true, message: { token: "durum-test", notification: { title: "t" } } })
        });
        d.fcmStatus = f.status; d.fcm = f.status === 400 || f.ok;
      } catch (e) { d.error = String(e && e.message || e).slice(0, 120); }
      return reply(d, 200, origin);
    }

    if (request.method === "GET" && url.pathname === "/") {
      return reply({ ok: true, service: "ARENA push gateway" }, 200, origin);
    }

    if (request.method === "POST" && (url.pathname === "/stt" || url.pathname === "/sec")) {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "Origin not allowed" }, 403, origin);
      try {
        return url.pathname === "/stt" ? await handleStt(request, env, origin) : await handlePick(request, env, origin);
      } catch (e) {
        return reply({ error: "stt_failed" }, 502, origin);
      }
    }

    if ((request.method === "GET" || request.method === "POST") && url.pathname === "/testci") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "Origin not allowed" }, 403, origin);
      try { return await handleTestci(request, env, origin); } catch (e) { return reply({ error: "testci_failed" }, 502, origin); }
    }

    if (request.method === "POST" && url.pathname === "/turn") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return reply({ error: "Origin not allowed" }, 403, origin);
      return await handleTurn(request, env, origin);
    }

    if (request.method !== "POST" || url.pathname !== "/send") {
      return reply({ error: "Not found" }, 404, origin);
    }

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return reply({ error: "Origin not allowed" }, 403, origin);
    }

    try {
      const auth = request.headers.get("Authorization") || "";
      const idToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";

      if (!idToken) {
        return reply({ error: "Missing Firebase token" }, 401, origin);
      }

      const input = await request.json();

      if (String(input.eventType || "") === "room_invite") {
        if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) {
          return reply({ error: "Worker secrets missing" }, 500, origin);
        }
        const inviter = await verifyFirebaseUser(idToken, env);
        // to = arkadaşın uid'i: yalnız ona; to yok ya da "*": herkese davet
        if (input.to && input.to !== "*") return await handleFriendInvite(input, inviter, env, origin);
        return await handleRoomInvite(input, inviter, env, origin);
      }

      if (String(input.eventType || "") === "push_test") {
        if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) return reply({ error: "Worker secrets missing" }, 500, origin);
        const me = await verifyFirebaseUser(idToken, env);
        const at = await serviceAccessToken(env);
        const r = await pushToUser(me, "🔔 ARENA bildirim testi", "Bu bildirimi görüyorsan ve ses geldiyse bildirimler çalışıyor.", "push_test", at,
          { data: { eventId: "test" } });
        return reply({ ok: true, devices: r.devices, sent: r.sent, removed: r.removed }, 200, origin);
      }

      const ozel = OZEL_OLAYLAR.get(String(input.eventType || ""));
      if (ozel) {
        if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) return reply({ error: "Worker secrets missing" }, 500, origin);
        const me = await verifyFirebaseUser(idToken, env);
        return await ozel(input, me, env, origin);
      }

      if (FRIEND_EVENTS.has(String(input.eventType || ""))) {
        if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) {
          return reply({ error: "Worker secrets missing" }, 500, origin);
        }
        const me = await verifyFirebaseUser(idToken, env);
        return await handleFriends(String(input.eventType), input, me, env, origin);
      }

      const to = String(input.to || "");
      const eventId = String(input.eventId || "");
      const eventType = String(input.eventType || "");
      const matchKey = String(input.matchKey || "");

      if (!/^[A-Za-z0-9_-]{1,128}$/.test(to) ||
          !/^[A-Za-z0-9_-]{1,128}$/.test(eventId)) {
        return reply({ error: "Invalid recipient or event" }, 400, origin);
      }

      if (!MESSAGES[eventType]) {
        return reply({ error: "Unknown event type" }, 400, origin);
      }

      if (!env.FIREBASE_SERVICE_ACCOUNT || !env.FIREBASE_API_KEY) {
        return reply({ error: "Worker secrets missing" }, 500, origin);
      }

      const senderUid = await verifyFirebaseUser(idToken, env);

      if (senderUid === to) {
        return reply({ error: "Self notification is not allowed" }, 400, origin);
      }

      const accessToken = await serviceAccessToken(env);

      if (!(await allowedEvent(
        eventType, eventId, matchKey, senderUid, to, accessToken
      ))) {
        return reply({ error: "Event not authorized" }, 403, origin);
      }

      const gm = GAME_EVENTS.has(eventType) ? await gameMessage(eventType, eventId, senderUid, to, accessToken) : null;
      const r = await pushToUser(to,
        gm ? gm.title : MESSAGES[eventType][0],
        gm ? gm.body : MESSAGES[eventType][1],
        eventType, accessToken,
        gm ? { data: gm.data } : { data: { eventId, kimden: senderUid } });
      return reply({ ok: r.sent > 0, sent: r.sent, failed: r.devices - r.sent, devices: r.devices, removed: r.removed,
        message: r.devices ? undefined : "Alıcının kayıtlı bildirim cihazı yok" }, 200, origin);

    } catch (e) {
      return reply({
        error: e && e.message ? e.message : "Push failed"
      }, 500, origin);
    }
  }
};
