// Whisper sesli cevap: worker /stt ve /sec (sahte Workers AI), telefondaki kayıt oturumu (sahte mikrofon),
// bulanık eşleştirme. Gerçek Cloudflare / mikrofon kullanılmaz.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

async function workerYukle() {
  const hedef = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "arena-worker-stt-")), "worker.mjs");
  fs.copyFileSync(path.join(__dirname, "..", "worker.js"), hedef);
  return (await import("file://" + hedef)).default;
}
const istek = (yol, govde, origin = "https://localhost") => new Request("https://arena-bildirim.example" + yol, {
  method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(govde)
});

test("worker /stt: Whisper'a Türkçe ve şıkları ön bilgi olarak verir", async () => {
  const w = await workerYukle(); let gelen = null;
  const env = { AI: { run: async (model, girdi) => { gelen = { model, girdi }; return { text: " Pasifik okyanusu. " }; } } };
  const r = await w.fetch(istek("/stt", { audio: "UklGRg==", secenekler: ["Atlas", "Hint", "Arktik", "Pasifik"] }), env);
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await r.json()).text, "Pasifik okyanusu.");
  assert.strictEqual(gelen.model, "@cf/openai/whisper-large-v3-turbo");
  assert.strictEqual(gelen.girdi.language, "tr");
  assert.match(gelen.girdi.initial_prompt, /D\) Pasifik\./);
});
test("worker /stt: sessizlik uydurması ve ön bilgi tekrarı boş döner, kötü ses 400, izinsiz köken 403", async () => {
  const w = await workerYukle();
  for (const uydurma of ["Altyazı M.K.", "İzlediğiniz için teşekkürler.", "Bilgi yarışması cevabı. A şıkkı, B şıkkı, C şıkkı."]) {
    const env = { AI: { run: async () => ({ text: uydurma }) } };
    assert.strictEqual((await (await w.fetch(istek("/stt", { audio: "UklGRg==" }), env)).json()).text, "");
  }
  const env = { AI: { run: async () => ({ text: "a" }) } };
  assert.strictEqual((await w.fetch(istek("/stt", { audio: "" }), env)).status, 400);
  assert.strictEqual((await w.fetch(istek("/stt", { audio: "UklGRg==" }, "https://kotu.example"), env)).status, 403);
  assert.strictEqual((await w.fetch(istek("/stt", { audio: "UklGRg==" }), {})).status, 503);
});
test("worker /sec: dil modelinin harfi indekse çevrilir, YOK → -1", async () => {
  const w = await workerYukle(); const ok = ["Atlas", "Hint", "Arktik", "Pasifik"];
  let cevap = "D", mesajlar = null;
  const env = { AI: { run: async (model, g) => { mesajlar = g.messages; return { response: cevap }; } } };
  assert.strictEqual((await (await w.fetch(istek("/sec", { text: "en büyüğü olan", secenekler: ok }), env)).json()).index, 3);
  assert.match(mesajlar[1].content, /D\) Pasifik/);
  cevap = "YOK";
  assert.strictEqual((await (await w.fetch(istek("/sec", { text: "bir dakika düşüneyim", secenekler: ok }), env)).json()).index, -1);
});

// ---------------------------------------------------------------- istemci
global.window = {}; global.document = { addEventListener() {}, hidden: false };
global.btoa = s => Buffer.from(s, "binary").toString("base64");
const S = require("../sesli-yarisma.js");
const ok = ["Atlas Okyanusu", "Hint Okyanusu", "Arktik Okyanusu", "Pasifik Okyanusu"];
const bekle = ms => new Promise(r => setTimeout(r, ms));

test("yuvarlanmış / ekli söyleyişler eşleşir", () => {
  assert.strictEqual(S.eslestir(["B'yi seçiyorum."], ok), 1);
  assert.strictEqual(S.eslestir(["C'dir herhalde"], ok), 2);
  assert.strictEqual(S.eslestir(["pasifk okyanus"], ok), 3);
  assert.strictEqual(S.eslestir(["Arktk"], ok), 2);
  assert.strictEqual(S.eslestir(["Zekat"], ["Oruç", "Hac", "Namaz", "Zekât"]), 3);
  assert.strictEqual(S.eslestir(["bilmiyorum"], ok), -1);
});
test("WAV: 16 kHz mono, kısık ses yükseltilir", () => {
  const b = Buffer.from(S.wavB64([new Float32Array(4800).fill(0.01)], 48000), "base64");
  assert.strictEqual(b.toString("ascii", 0, 4), "RIFF");
  assert.strictEqual(b.readUInt32LE(24), 16000);
  assert.strictEqual(b.readUInt32LE(40), 1600 * 2);
  const ornek = b.readInt16LE(44);
  assert.ok(ornek > 2500 && ornek < 2800, String(ornek)); // 0.01 → 0.08 (en fazla 8 kat)
});

// sahte mikrofon: ses seviyeleri sırayla verilir
function sahteMikrofon() {
  const k = { isleyici: null, durdu: 0 };
  Object.defineProperty(globalThis, "navigator", { configurable: true, writable: true, value: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() { k.durdu++; } }] }) } } });
  window.AudioContext = function () {
    this.sampleRate = 48000; // 2048 örnek ≈ 43 ms this.destination = {};
    this.resume = async () => {}; this.close = () => {};
    this.createMediaStreamSource = () => ({ connect() {}, disconnect() {} });
    this.createScriptProcessor = () => (k.isleyici = { connect() {}, disconnect() {}, onaudioprocess: null });
  };
  k.ver = (seviye, adet) => { for (let i = 0; i < adet; i++) if (k.isleyici && k.isleyici.onaudioprocess) k.isleyici.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(2048).fill(seviye) } }); };
  return k;
}
function sahteSunucu(yanit) {
  const k = { istekler: [] };
  global.fetch = async (url, opt) => {
    k.istekler.push({ url: String(url), govde: JSON.parse(opt.body) });
    const y = typeof yanit === "function" ? yanit(String(url), JSON.parse(opt.body)) : yanit;
    if (y instanceof Error) throw y;
    return { ok: true, json: async () => y };
  };
  return k;
}
test("kısık konuşma kaydedilir, Whisper'ın yazdığı şık işaretlenir", async () => {
  const m = sahteMikrofon(), sv = sahteSunucu({ text: "pasifik" }); let cevap = null;
  assert.strictEqual(S.whisperUygun(), true);
  S.cevapDinle({ secenekler: () => ok, gecerli: () => cevap === null, durum: () => {}, cevapla: i => { cevap = i; } });
  await bekle(5);
  m.ver(0.002, 5);   // ortam gürültüsü
  m.ver(0.012, 10);  // kısık söz (gürültünün ~6 katı), ~0,4 sn
  m.ver(0.002, 18);  // 0,65 sn+ sessizlik → gönder
  await bekle(10);
  assert.strictEqual(sv.istekler.length, 1);
  assert.match(sv.istekler[0].url, /\/stt$/);
  assert.deepStrictEqual(sv.istekler[0].govde.secenekler, ok);
  assert.strictEqual(cevap, 3);
  S.durdur();
});
test("telefon eşleştiremezse /sec dil modeline sorar", async () => {
  const m = sahteMikrofon();
  const sv = sahteSunucu(url => /\/stt$/.test(url) ? { text: "en geniş olan su" } : { index: 3 });
  let cevap = null;
  S.cevapDinle({ secenekler: () => ok, gecerli: () => cevap === null, durum: () => {}, cevapla: i => { cevap = i; } });
  await bekle(5); m.ver(0.002, 5); m.ver(0.02, 10); m.ver(0.002, 18); await bekle(10);
  assert.deepStrictEqual(sv.istekler.map(x => x.url.split("/").pop()), ["stt", "sec"]);
  assert.strictEqual(cevap, 3);
  S.durdur();
});
test("kısa çıtırtı konuşma sayılmaz", async () => {
  const m = sahteMikrofon(), sv = sahteSunucu({ text: "a" });
  S.cevapDinle({ secenekler: () => ok, gecerli: () => true, durum: () => {}, cevapla: () => {} });
  await bekle(5); m.ver(0.002, 5); m.ver(0.05, 2); m.ver(0.002, 20); await bekle(10);
  assert.strictEqual(sv.istekler.length, 0);
  S.durdur();
});
// Sahip 2026-11-28 "biz onu duyarken o da bizi duysun": okuma sürerken kayıt kesilmez, ~2,6 sn'lik parçalar Whisper'a
// gider; okunan cümlenin yankısı cevap sayılmaz, oyuncunun sözü sayılır.
test("okurken sürekli dinler: yankı cevap sayılmaz, oyuncunun sözü sayılır", async () => {
  const m = sahteMikrofon(); let n = 0;
  const sv = sahteSunucu(() => (++n === 1 ? { text: "Soru. Dünyanın en büyük okyanusu hangisidir?" } : { text: "Dünyanın en büyük be şıkkı" }));
  window.ArenaTTS = { speak: () => new Promise(() => {}), stop() {} };
  let cevap = null;
  S.oku("Dünyanın en büyük okyanusu hangisidir?", ok, "male", true); await bekle(600); // mikrofon okumadan önce açılır
  S.cevapDinle({ secenekler: () => ok, gecerli: () => cevap === null, durum: () => {}, cevapla: i => { cevap = i; } });
  await bekle(5);
  m.ver(0.03, 62); await bekle(10);                 // ~2,7 sn okuma → 1. parça (yalnız yankı)
  assert.strictEqual(sv.istekler.length, 1);
  assert.strictEqual(cevap, null, "okumanın kendisi cevap sayılmaz");
  m.ver(0.03, 62); await bekle(10);                 // 2. parça: yankı + oyuncunun "be şıkkı"
  assert.strictEqual(sv.istekler.length, 2);
  assert.strictEqual(cevap, 1);
  delete window.ArenaTTS; S.durdur(); await bekle(750);
});
test("sunucuya ulaşılamazsa telefonun tanıyıcısına geçer", async () => {
  const m = sahteMikrofon(); sahteSunucu(new Error("ağ yok"));
  let tanima = null; window.SpeechRecognition = function () { tanima = this; this.start = () => {}; this.abort = this.stop = () => {}; };
  let cevap = null;
  S.cevapDinle({ secenekler: () => ok, gecerli: () => cevap === null, durum: () => {}, cevapla: i => { cevap = i; } });
  await bekle(5); m.ver(0.002, 5); m.ver(0.03, 10); m.ver(0.002, 18); await bekle(10);
  assert.ok(tanima, "yedek tanıyıcı açılmadı");
  assert.strictEqual(S.whisperUygun(), false);
  tanima.onresult({ results: [[{ transcript: "hint" }]] }); await bekle(5);
  assert.strictEqual(cevap, 1);
  S.durdur();
});
