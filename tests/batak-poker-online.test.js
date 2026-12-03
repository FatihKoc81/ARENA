// Online batak + poker kural motorları (masa-gercek.js) — DOM'suz sahte ortamda botlarla tam eller oynatılır.
const assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const kok = path.join(__dirname, "..");
const bos = () => {};
const ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: bos, Math, JSON, Date, Promise, Set, Array, history: {}, location: { pathname: "/", search: "" }, localStorage: { getItem: () => null } };
ctx.window = ctx; ctx.document = { addEventListener: bos, getElementById: () => null, querySelectorAll: () => [], createElement: () => ({ style: {} }), head: { appendChild: bos }, body: { appendChild: bos } };
ctx.addEventListener = bos; ctx.ArenaMasaOyunlari = { ac: bos, lobby: bos, close: bos };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(kok, "masa-cozucu.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(kok, "masa-gercek.js"), "utf8"), ctx);
const M = ctx.ArenaGercekMasa, B = M._batak, P = M._poker;
assert.ok(B && P, "online batak/poker api yok");

// ---- BATAK
let tamam = 0, yeniden = 0;
for (let e = 0; e < 60; e++) {
  let S = B.dagit(["a", "", "", ""], ["A", "B", "C", "D"], e % 4, e + 1, null);
  assert.strictEqual(S.el.flat().length, 52); assert.strictEqual(new Set(S.el.flat()).size, 52);
  assert.strictEqual(B.uygula(S, { tip: "ihale", k: (S.sira + 1) % 4, n: 5 }), null, "sırası olmayan ihale veremez");
  assert.strictEqual(B.uygula(S, { tip: "ihale", k: S.sira, n: 4 }), null, "5'ten küçük ihale olmaz");
  for (let n = 0; !S.bitti && n < 300; n++) {
    const Y = B.uygula(S, { tip: "oto", k: S.sira, akil: n % 3 !== 0 });
    assert.ok(Y, "bot hamlesi geçerli olmalı (" + S.asama + ")");
    if (Y.yeniden) yeniden++;
    if (Y.asama === "oyun" && !Y.yerTam && Y.yer.length) { const c = Y.yer[Y.yer.length - 1]; assert.ok(!Y.el[c.p].includes(c.c)); }
    const kart = Y.el.flat().length + (Y.yerTam ? 0 : Y.yer.length) + Y.aldi.reduce((s, x) => s + x, 0) * 4;
    assert.strictEqual(kart, 52, "kartlar korunmalı");
    S = JSON.parse(JSON.stringify(Y));
  }
  assert.ok(S.bitti, "el bitmeli"); tamam++;
  assert.strictEqual(S.aldi.reduce((s, x) => s + x, 0), 13);
  const alan = S.alan, beklenen = S.aldi[alan] >= S.enYuksek ? S.aldi[alan] : -S.enYuksek;
  assert.strictEqual(S.son[alan], beklenen, "ihale puanı");
  assert.strictEqual(B.uygula(S, { tip: "oto", k: 0, akil: true }), null, "biten elde hamle yok");
}
// takip zorunluluğu: yerdeki renge uymayan kart reddedilir
{
  const S = B.dagit(["a", "b", "c", "d"], ["A", "B", "C", "D"], 3, 1, null);
  Object.assign(S, { asama: "oyun", koz: "♠", alan: 0, enYuksek: 5, sira: 1, el: [["♥2"], ["♥A", "♣3"], ["♦4"], ["♦5"]], yer: [{ p: 0, c: "♥K" }], yerTam: false });
  assert.strictEqual(B.uygula(S, { tip: "kart", k: 1, id: "♣3" }), null, "renge uyulmalı");
  const Y = B.uygula(S, { tip: "kart", k: 1, id: "♥A" }); assert.ok(Y && Y.sira === 2);
}

// ---- POKER
for (let e = 0; e < 60; e++) {
  let S = P.dagit(["a", "", "", "", ""], ["A", "B", "C", "D", "E"], e % 5, e + 1, null);
  const top0 = S.p.reduce((s, o) => s + o.fis + o.katki, 0);
  assert.strictEqual(S.d.length + S.p.reduce((s, o) => s + o.el.length, 0), 52);
  assert.strictEqual(P.uygula(S, { tip: "karar", k: (S.sira + 1) % 5, a: "gor" }), null, "sırası olmayan oynayamaz");
  for (let el = 0; el < 4; el++) {
    for (let n = 0; !S.bitti && n < 200; n++) {
      const Y = P.uygula(S, { tip: "oto", k: S.sira, akil: n % 4 !== 0 });
      assert.ok(Y, "bot kararı geçerli olmalı");
      assert.strictEqual(Y.p.reduce((s, o) => s + o.fis + o.katki, 0), top0, "fişler korunmalı");
      S = JSON.parse(JSON.stringify(Y));
    }
    assert.ok(S.bitti, "el bitmeli"); assert.ok(S.son.kaz.length >= 1);
    assert.strictEqual(S.son.fark.reduce((s, x) => s + x, 0), 0, "pot dağıtımı sıfır toplamlı");
    if (S.goster) assert.strictEqual(S.masa.length, 5);
    const tum = S.p.map((o) => o.fis);
    if (tum.some((f) => f < 20000)) break; // yeniden alım toplamı değiştirir
    S = P.dagit(S.kolt, S.ad, (S.dagitan + 1) % 5, S.elNo + 1, tum);
  }
}
console.log("online batak/poker tamam:", tamam, "el, yeniden dağıtım:", yeniden);
// herkes pas → aynı el numarasıyla yeniden dağıtım
{
  let S = B.dagit(["a", "b", "c", "d"], ["A", "B", "C", "D"], 3, 7, [1, 2, 3, 4]);
  for (let i = 0; i < 4; i++) S = B.uygula(S, { tip: "ihale", k: S.sira, n: 0 });
  assert.ok(S.yeniden && S.elNo === 7 && S.dagitan === 0 && S.top[3] === 4 && S.asama === "ihale");
}

// poker fişi altına bağlı: insan koltuğu verilen fişle oturur, yetersizse eli izler; el ortasında koltuk devralınmaz
{
  let S = P.dagit(["a", "b", "", "", ""], ["A", "B", "C", "D", "E"], 0, 1, [{ f: 150000 }, { f: 5000 }, 1000000, 1000000, 1000000]);
  assert.strictEqual(S.p[0].fis + S.p[0].katki, 150000, "altınla oturur");
  assert.ok(S.p[1].disari && S.p[1].cekildi && !S.p[1].el.length, "yetersiz altın: izler");
  assert.strictEqual(S.p[1].katki, 0, "izleyen kör ödemez");
  assert.strictEqual(S.d.length + S.p.reduce((s, o) => s + o.el.length, 0), 52);
  assert.strictEqual(P.uygula(S, { tip: "koltuk", k: 2, uid: "c", ad: "C", eski: "" }), null, "el ortasında koltuk alınamaz");
  for (let n = 0; !S.bitti && n < 200; n++) S = P.uygula(S, { tip: "oto", k: S.sira, akil: true });
  assert.ok(S.bitti && S.son.fark[1] === 0);
  assert.ok(P.uygula(S, { tip: "koltuk", k: 2, uid: "c", ad: "C", eski: "" }), "el bitince oturulur");
}
