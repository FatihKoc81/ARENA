// Firebase kurallarında YALNIZCA hesap/$uid/.write satırını değiştirir (kullanıcı kendi hesap kaydını silebilsin).
// Canlı kuralları okur, tek satırı değiştirir, yayınlar, geri okuyup denetler; farklıysa eskisini geri yükler.
import crypto from "node:crypto";
import fs from "node:fs";
const URL_ = "https://arena-mobile-1453-default-rtdb.europe-west1.firebasedatabase.app/.settings/rules.json";
const ESKI = '"auth != null && auth.token.email != null && auth.uid === $uid && newData.exists()"';
const YENI = '"auth != null && auth.uid === $uid && (!newData.exists() || auth.token.email != null)"';
const sa = JSON.parse(process.env.SA || "{}");
if (!sa.private_key) throw new Error("Servis hesabı secret'ı yok");
// worker.js / fcm-durum.mjs ile aynı anahtar temizliği
const pem = String(sa.private_key).replace(/\\n/g, "\n").replace(/-----[^-]+-----/g, "").replace(/[^A-Za-z0-9+/=]/g, "");
let der = Buffer.from(pem, "base64"); if (der[0] === 0x30 && der[1] === 0x82) der = der.subarray(0, 4 + der.readUInt16BE(2));
const key = crypto.createPrivateKey({ key: der, format: "der", type: "pkcs8" });
const b = o => Buffer.from(JSON.stringify(o)).toString("base64url"), t = Math.floor(Date.now() / 1000);
const g = b({ alg: "RS256", typ: "JWT" }) + "." + b({ iss: sa.client_email, aud: "https://oauth2.googleapis.com/token", iat: t, exp: t + 600,
  scope: "https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email" });
const imza = crypto.sign("RSA-SHA256", Buffer.from(g), key).toString("base64url");
const tok = await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: g + "." + imza }) })).json();
if (!tok.access_token) throw new Error("Jeton alınamadı: " + tok.error);
const h = { Authorization: "Bearer " + tok.access_token };
const oku = async () => { const r = await fetch(URL_, { headers: h }); if (!r.ok) throw new Error("Kurallar okunamadı: HTTP " + r.status); return r.text(); };
const yaz = async s => { const r = await fetch(URL_, { method: "PUT", headers: { ...h, "Content-Type": "application/json" }, body: s }); return r.ok ? "" : "HTTP " + r.status + " " + (await r.text()).slice(0, 300); };
const canli = await oku();
fs.writeFileSync("kural-yedek.json", canli);
const depo = fs.readFileSync("database_rules.json", "utf8");
const duz = s => { try { return JSON.stringify(JSON.parse(s)); } catch { return s; } };
console.log("Canlı kurallar:", canli.length, "karakter; depoyla aynı mı:", duz(canli) === duz(depo), "; eski satır hariç aynı mı:", duz(canli.replace(ESKI, YENI)) === duz(depo));
if (canli.includes(YENI)) { console.log("Kural zaten yayında."); process.exit(0); }
if (canli.split(ESKI).length !== 2) throw new Error("Beklenen satır canlıda tam bir kez bulunamadı; hiçbir şey değiştirilmedi.");
if (process.env.YAYINLA !== "true") { console.log("Deneme: değişiklik yapılmadı."); process.exit(0); }
const yeni = canli.replace(ESKI, () => YENI), hata = await yaz(yeni);
if (hata) throw new Error("Yayınlanmadı, eski kurallar duruyor: " + hata);
if (duz(await oku()) !== duz(yeni)) { const g2 = await yaz(canli); throw new Error("Denetim tutmadı; yedek geri yüklendi " + (g2 || "(tamam)")); }
console.log("YAYINLANDI ve doğrulandı.");
