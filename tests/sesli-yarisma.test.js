// Sesli cevap eşleştirme testleri (tarayıcı API'leri olmadan)
const test = require("node:test");
const assert = require("node:assert");
global.window = {}; global.document = { addEventListener() {}, hidden: false };
const S = require("../sesli-yarisma.js");
const ok = ["Atlas Okyanusu", "Hint Okyanusu", "Arktik Okyanusu", "Pasifik Okyanusu"];

test("harf ile cevap", () => {
  assert.strictEqual(S.eslestir(["a"], ok), 0);
  assert.strictEqual(S.eslestir(["be şıkkı"], ok), 1);
  assert.strictEqual(S.eslestir(["Cevap C"], ok), 2);
  assert.strictEqual(S.eslestir(["D seçeneği"], ok), 3);
  assert.strictEqual(S.eslestir(["dördüncü"], ok), 3);
});
test("cevabın kendisiyle", () => {
  assert.strictEqual(S.eslestir(["pasifik okyanusu"], ok), 3);
  assert.strictEqual(S.eslestir(["pasifik"], ok), 3);
  assert.strictEqual(S.eslestir(["benim cevabım hint"], ok), 1);
});
test("Türkçe karakterler ve büyük harf", () => {
  const s = ["Oruç tutmak", "Hac yapmak", "Namaz kılmak", "Zekât vermek"];
  assert.strictEqual(S.eslestir(["ORUÇ TUTMAK"], s), 0);
  assert.strictEqual(S.eslestir(["zekat vermek"], s), 3);
  assert.strictEqual(S.eslestir(["namaz"], s), 2);
});
test("sayısal şıklar sıra sözcüğüyle karışmaz", () => {
  assert.strictEqual(S.eslestir(["8"], ["6", "8", "10", "16"]), 1);
  assert.strictEqual(S.eslestir(["bir"], ["3", "2", "1", "4"]), 2);
});
test("anlaşılmazsa -1, ilk anlamlı alternatif kullanılır", () => {
  assert.strictEqual(S.eslestir(["hava durumu nasıl"], ok), -1);
  assert.strictEqual(S.eslestir(["xyz", "hint okyanusu"], ok), 1);
});
test("okuma metni şıkları içerir", () => {
  const m = S.okumaMetni("Dünyanın en büyük okyanusu hangisidir?", ok);
  assert.match(m, /^Soru\. Dünyanın en büyük okyanusu hangisidir\? A şıkkı: Atlas Okyanusu\. B şıkkı/);
  assert.match(m, /D şıkkı: Pasifik Okyanusu\.$/);
});

// Otomatik sesli cevap: anlaşılmazsa yeniden dinler, elenmiş şıkkı kabul etmez, kesilince eski sonuç yok sayılır
function sahteTanima() {
  const k = { sayi: 0, son: null };
  window.SpeechRecognition = function () { k.sayi++; k.son = this; this.start = () => {}; this.abort = this.stop = () => {}; };
  k.soyle = t => k.son.onresult({ results: [[{ transcript: t }]] });
  k.sus = () => k.son.onend();
  return k;
}
const bekle = ms => new Promise(r => setTimeout(r, ms));
test("cevap ayarı açılışta açık", () => {
  assert.strictEqual(S.cevapAcik(), true);
});
test("söylenen şık cevaplanır, durum dinliyor → hazır", async () => {
  const k = sahteTanima(), durumlar = []; let cevap = null;
  S.cevapDinle({ secenekler: () => ok, gecerli: () => cevap === null, durum: d => durumlar.push(d), cevapla: i => { cevap = i; } });
  k.soyle("pasifik okyanusu"); await bekle(5);
  assert.strictEqual(cevap, 3);
  assert.deepStrictEqual(durumlar, ["dinliyor", "hazir"]);
});
test("sessizlikte en fazla iki kez yeniden dinler", async () => {
  const k = sahteTanima(); let son = "";
  S.cevapDinle({ secenekler: () => ok, gecerli: () => true, durum: d => { son = d; }, cevapla: () => {} });
  for (let i = 0; i < 3; i++) { k.sus(); await bekle(400); }
  assert.strictEqual(k.sayi, 3);
  assert.strictEqual(son, "hazir");
});
test("elenmiş şık kabul edilmez", async () => {
  const k = sahteTanima(); let cevap = null;
  S.cevapDinle({ secenekler: () => ok, gecerli: () => true, elendi: i => i === 0, durum: () => {}, cevapla: i => { cevap = i; } });
  k.soyle("a"); await bekle(200);
  assert.strictEqual(cevap, null);
  assert.strictEqual(k.sayi, 2);
  k.soyle("be şıkkı"); await bekle(5);
  assert.strictEqual(cevap, 1);
});
test("dinleme kesilince gelen eski sonuç yok sayılır", async () => {
  const k = sahteTanima(); let cevap = null;
  S.cevapDinle({ secenekler: () => ok, gecerli: () => true, durum: () => {}, cevapla: i => { cevap = i; } });
  const eski = k.son; S.cevapDinlemeKes();
  eski.onresult({ results: [[{ transcript: "a" }]] }); await bekle(5);
  assert.strictEqual(cevap, null);
});

test("okuma sürerken: hoparlörden duyulan okuma cevap sayılmaz, kısa cevap sayılır", async () => {
  const k = sahteTanima(); let cevap = null, okunuyor = true, son = "";
  S.cevapDinle({ secenekler: () => ok, gecerli: () => cevap === null, okunuyor: () => okunuyor, durum: d => { son = d; }, cevapla: i => { cevap = i; } });
  assert.strictEqual(son, "dinliyor");
  k.soyle("soru dünyanın en büyük okyanusu hangisidir"); await bekle(200);
  assert.strictEqual(cevap, null);
  k.soyle("a şıkkı atlas okyanusu"); await bekle(200);
  assert.strictEqual(cevap, null);
  for (let i = 0; i < 5; i++) { k.sus(); await bekle(200); } // okuma sürerken sessizlik hakkı harcamaz
  assert.strictEqual(son, "dinliyor");
  k.soyle("pasifik"); await bekle(5);
  assert.strictEqual(cevap, 3);
});
test("yankı ayırt etme", () => {
  assert.strictEqual(S.yankiMi("be"), false);
  assert.strictEqual(S.yankiMi("be şıkkı"), false);
  assert.strictEqual(S.yankiMi("Pasifik Okyanusu"), false);
  assert.strictEqual(S.yankiMi("C şıkkı Dünya"), true);
  assert.strictEqual(S.yankiMi("Soru Güneş"), true);
  assert.strictEqual(S.yankiMi("güneş sisteminde kendi ekseni etrafında"), true);
});
