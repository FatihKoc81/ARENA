// Isolated ARENA Test-only, read-only entitlement service. No wallet/purchase/ad APIs.
// Deployment is intentionally absent from this repository candidate.
export const PROJECT = "arena-mobile-1453";
export const GOOGLE_KEYS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
export const ROUTE = "/v1/entitlement";
const ORIGINS = new Set(["https://localhost", "capacitor://localhost", "http://localhost"]);
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const KID = /^[A-Za-z0-9_-]{1,128}$/;
const TOKEN_PART = /^[A-Za-z0-9_-]+$/;
const SECOND = 1000, REPLY_TTL = 60 * SECOND, ADMIN_TTL = 86400 * SECOND;

function decode(part) {
  if (typeof part !== "string" || !TOKEN_PART.test(part) || part.length % 4 === 1) throw Error("encoding");
  const s = part.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "=".repeat((4 - s.length % 4) % 4));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
function jsonPart(part) {
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(decode(part)));
}
function reply(origin, status, data) {
  const headers = new Headers({
    "Cache-Control": "private, no-store, max-age=0",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff"
  });
  if (ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Authorization");
    headers.set("Access-Control-Max-Age", "60");
  }
  return new Response(status === 204 ? null : JSON.stringify(data), { status, headers });
}

export function createEntitlementWorker({ fetchPublicKeys = (...args) => fetch(...args), now = () => Date.now() } = {}) {
  let cachedKeys, keyExpiry = 0, keyRequest;
  async function googleKeys() {
    const stamp = now();
    if (cachedKeys && stamp < keyExpiry) return cachedKeys;
    if (keyRequest) return keyRequest;
    keyRequest = (async () => {
      const r = await fetchPublicKeys(GOOGLE_KEYS, { method: "GET", redirect: "error", signal: AbortSignal.timeout(5000) });
      if (!r.ok) throw Error("keys");
      const d = await r.json();
      if (!d || !Array.isArray(d.keys) || d.keys.length < 1 || d.keys.length > 30) throw Error("keys");
      const ttl = /(?:^|,\s*)max-age=(\d+)/i.exec(r.headers.get("Cache-Control") || "");
      cachedKeys = d.keys;
      keyExpiry = now() + Math.min(300000, Math.max(1000, Number(ttl?.[1] || 60) * SECOND));
      return cachedKeys;
    })();
    try { return await keyRequest; } finally { keyRequest = null; }
  }

  async function verifiedUid(auth) {
    if (typeof auth !== "string" || auth.length > 8192 || !auth.startsWith("Bearer ")) return null;
    const raw = auth.slice(7), parts = raw.split(".");
    if (parts.length !== 3 || parts.some(p => !TOKEN_PART.test(p))) return null;
    let h, p;
    try { h = jsonPart(parts[0]); p = jsonPart(parts[1]); } catch { return null; }
    // Never select a key URL from a JWT header. Claims are only a pre-filter before signature verification.
    const sec = Math.floor(now() / SECOND);
    if (!h || h.alg !== "RS256" || typeof h.kid !== "string" || !KID.test(h.kid) || h.crit !== undefined ||
        !p || p.aud !== PROJECT || p.iss !== "https://securetoken.google.com/" + PROJECT ||
        typeof p.sub !== "string" || !UID.test(p.sub) ||
        !Number.isSafeInteger(p.iat) || !Number.isSafeInteger(p.exp) || !Number.isSafeInteger(p.auth_time) ||
        p.iat < 0 || p.auth_time < 0 || p.iat > sec || p.exp <= sec || p.exp <= p.iat || p.exp - p.iat > 3660 ||
        p.auth_time > p.iat || p.auth_time > sec ||
        p.firebase?.tenant !== undefined || p.firebase?.sign_in_provider !== "google.com") return null;
    const keys = await googleKeys();
    const jwk = keys.find(k => k && k.kid === h.kid && k.kty === "RSA" &&
      (!k.alg || k.alg === "RS256") && (!k.use || k.use === "sig") &&
      typeof k.n === "string" && typeof k.e === "string" && TOKEN_PART.test(k.n) &&
      TOKEN_PART.test(k.e) && k.n.length >= 342);
    if (!jwk) return null;
    try {
      const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
      const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decode(parts[2]),
        new TextEncoder().encode(parts[0] + "." + parts[1]));
      // Re-evaluate expiry after the key read/signature operation.
      return ok && p.exp > Math.floor(now() / SECOND) ? p.sub : null;
    } catch { return null; }
  }

  return {
    async fetch(request, env) {
      const url = new URL(request.url), origin = request.headers.get("Origin");
      const res = (status, data) => reply(origin, status, data);
      if (url.pathname !== ROUTE || url.search) return res(404, { error: "not_found" });
      if (!ORIGINS.has(origin)) return res(403, { error: "origin_forbidden" });
      if (request.method === "OPTIONS") {
        const headers = (request.headers.get("Access-Control-Request-Headers") || "").toLowerCase();
        if (request.headers.get("Access-Control-Request-Method") !== "GET" ||
            headers.split(",").map(s => s.trim()).some(s => s !== "" && s !== "authorization")) {
          return res(405, { error: "method_forbidden" });
        }
        return res(204, null);
      }
      if (request.method !== "GET") return res(405, { error: "method_forbidden" });
      if (env.ARENA_AD_LAB_READONLY_ENABLED !== "true" || !env.ARENA_AD_LAB_RECORDS ||
          typeof env.ARENA_AD_LAB_RECORDS.get !== "function") return res(503, { error: "lab_not_enabled" });
      const allow = String(env.ARENA_AD_LAB_UIDS || "").split(",").map(s => s.trim());
      if (allow.length === 0 || allow.length > 20 || allow.some(s => !UID.test(s))) return res(503, { error: "lab_not_enabled" });

      let uid;
      try { uid = await verifiedUid(request.headers.get("Authorization")); }
      catch { return res(503, { error: "auth_keys_unavailable" }); }
      if (!uid) return res(401, { error: "authentication" });
      if (!allow.includes(uid)) return res(403, { error: "license_tester_required" });

      let record;
      try {
        // This is a separately populated operator-owned lab store. It is NEVER the live Firebase wallet.
        // Only get() is used; the service cannot create/modify entitlement records or reward users.
        record = await env.ARENA_AD_LAB_RECORDS.get("entitlement:" + uid, { type: "json" });
      } catch { return res(503, { error: "entitlement_unavailable" }); }
      const stamp = now();
      if (!record || record.schema !== 1 || record.uid !== uid || record.testOnly !== true ||
          record.mode !== "sample-only" || !["sample", "ad-free"].includes(record.policy) ||
          !Number.isSafeInteger(record.expiresAt) || record.expiresAt <= stamp ||
          record.expiresAt > stamp + ADMIN_TTL) return res(403, { error: "license_tester_required" });
      return res(200, {
        testOnly: true, mode: "sample-only", uid, policy: record.policy,
        expiresAt: Math.min(record.expiresAt, stamp + REPLY_TTL)
      });
    }
  };
}

export default createEntitlementWorker();
