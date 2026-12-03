// Tanı: her kullanıcının kayıtlı bildirim cihazı sayısı (jeton yazdırılmaz). GitHub Actions'ta servis hesabıyla çalışır.
import crypto from "node:crypto";
const sa = JSON.parse(process.env.SA || "{}");
const DB = "https://arena-mobile-1453-default-rtdb.europe-west1.firebasedatabase.app/apps/arena/";
// worker.js pemBytes ile aynı temizlik: başlık/satır sonu/fazla bayt
function anahtar() {
  const t = String(sa.private_key || "").replace(/\\n/g, "\n").replace(/-----[^-]+-----/g, "").replace(/[^A-Za-z0-9+/=]/g, "");
  let der = Buffer.from(t, "base64");
  if (der[0] === 0x30 && der[1] === 0x82) der = der.subarray(0, 4 + der.readUInt16BE(2));
  return crypto.createPrivateKey({ key: der, format: "der", type: "pkcs8" });
}
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const un = b64({ alg: "RS256", typ: "JWT" }) + "." + b64({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 600 });
const jwt = un + "." + crypto.sign("RSA-SHA256", Buffer.from(un), anahtar()).toString("base64url");
const tok = (await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=" + jwt })).json()).access_token;
const get = async (p) => (await fetch(DB + p + ".json", { headers: { Authorization: "Bearer " + tok } })).json();
const fcm = (await get("fcm")) || {};
for (const [u, devs] of Object.entries(fcm)) {
  const ad = await get("users/" + u + "/ad");
  const d = Object.values(devs || {});
  const ts = d.map((x) => (x && (x.t || x.zaman || x.updated)) || 0).filter(Boolean).sort().pop();
  console.log(String(ad || "?").padEnd(24), u.slice(0, 6) + "…", "cihaz:", d.length, ts ? "son kayıt: " + new Date(ts).toISOString() : "");
}
