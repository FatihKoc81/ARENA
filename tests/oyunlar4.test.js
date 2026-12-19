const test = require("node:test");
const assert = require("node:assert");
const { KZ, RY, KP, MG } = require("../arena-oyunlar4.js");

test("Kule Zıpla: her katta boşluk var, ilk kat tehlikesiz, son kat bitiş", () => {
  for (let sev = 1; sev < 8; sev++) {
    const k = KZ.seviye(sev);
    assert.ok(k[k.length - 1].every((x) => x === 3));
    assert.ok(!k[0].includes(2));
    k.slice(0, -1).forEach((d) => { assert.ok(d.includes(0)); assert.ok(d.includes(1)); });
  }
  assert.strictEqual(KZ.dilim(0), 0);
  assert.strictEqual(KZ.dilim(-0.01), 11);
});

test("Renk Yolu: üretilen bulmacanın çözümü geçerli, yanlış yol kabul edilmez", () => {
  for (let sev = 1; sev < 15; sev++) {
    const b = RY.uret(sev);
    assert.ok(RY.bitti(b, b.cozum), "seviye " + sev);
    const kotu = b.cozum.map((y) => y.slice());
    kotu[0] = kotu[0].slice(0, -1).concat([]);
    assert.ok(!RY.bitti(b, kotu));
  }
});

test("Kart Partisi: deste 108 kart, uyma kuralı", () => {
  assert.strictEqual(KP.deste().length, 108);
  const ust = { r: "k", t: "5" };
  assert.ok(KP.uyar({ r: "k", t: "2" }, ust, "k"));
  assert.ok(KP.uyar({ r: "m", t: "5" }, ust, "k"));
  assert.ok(KP.uyar({ r: "x", t: "+4" }, ust, "k"));
  assert.ok(!KP.uyar({ r: "m", t: "2" }, ust, "k"));
  assert.strictEqual(KP.bot([{ r: "m", t: "2" }], ust, "k"), -1);
  assert.strictEqual(KP.bot([{ r: "x", t: "renk" }, { r: "k", t: "9" }], ust, "k"), 1);
});

test("Mangala: dağıtma, hazineye düşünce tekrar, çift alma, boş kuyu", () => {
  const b = MG.yeni();
  let r = MG.oyna(b, 2, 0); // 4 taş: 2,3,4,5'e birer; son 5. kuyu
  assert.deepStrictEqual(r.b.slice(0, 7), [4, 4, 1, 5, 5, 5, 0]);
  r = MG.oyna(b, 3, 0); // 3,4,5,6 → son hazine
  assert.ok(r.tekrar); assert.strictEqual(r.b[6], 1);
  // rakip kuyusunu çift yapma
  const c = MG.yeni(); c[5] = 3; c[7] = 1; // 5,6,7 → 7'de 2 taş: alınır
  r = MG.oyna(c, 5, 0); assert.strictEqual(r.b[7], 0); assert.strictEqual(r.b[6], 1 + 2);
  // tek taş bir sonraki kuyuya geçer; boş kuyuya düşünce karşıyı alır
  const d = MG.yeni(); d[0] = 1; d[1] = 0; d[11] = 5;
  r = MG.oyna(d, 0, 0); assert.strictEqual(r.b[1], 0); assert.strictEqual(r.b[11], 0); assert.strictEqual(r.b[6], 6);
  // taşlar korunur
  const t = MG.oyna(MG.yeni(), 8, 1).b.reduce((a, x) => a + x, 0); assert.strictEqual(t, 48);
  assert.ok(MG.hamleler(MG.yeni(), 1).includes(MG.bot(MG.yeni(), 3)));
});

test("Mangala: dağıtma adımları taşları tek tek koyar ve oyna() ile aynı yere varır", () => {
  [[MG.yeni(), 2, 0], [MG.yeni(), 9, 1], (() => { const b = MG.yeni(); b[4] = 15; return [b, 4, 0]; })(), (() => { const b = MG.yeni(); b[0] = 1; return [b, 0, 0]; })()].forEach(([b, k, o]) => {
    const a = MG.adimlar(b, k, o), r = MG.oyna(b, k, o);
    assert.strictEqual(a[0].b[k], 0); assert.strictEqual(a[0].el, b[k]);
    for (let i = 1; i < a.length; i++) {
      assert.strictEqual(a[i].b.reduce((x, y) => x + y, 0) - a[i - 1].b.reduce((x, y) => x + y, 0), 1);
      assert.strictEqual(a[i].el, a[i - 1].el - 1);
      assert.notStrictEqual(a[i].i, o ? 6 : 13);
    }
    assert.strictEqual(a[a.length - 1].el, 0); assert.strictEqual(a[a.length - 1].i, r.son);
  });
});

// ---- Çevrimiçi iki kişilik motorlar (Oyun Odası)
const { ON, kpKod, kartlar } = require("../arena-oyunlar4.js");

test("ON.mangala: sıra, geçersiz hamle, tekrar ve bitiş", () => {
  const M = ON.mangala;
  const st = M.yeni();
  assert.strictEqual(st.sira, 0); assert.strictEqual(st.kz, -1);
  assert.strictEqual(M.hamle(st, 1, 7), null, "sırası olmayan oynayamaz");
  assert.strictEqual(M.hamle(st, 0, 7), null, "rakip kuyusu seçilemez");
  assert.strictEqual(M.hamle(st, 0, 6), null, "hazine seçilemez");
  const y = M.hamle(st, 0, 0);       // 4 taş: 0..3 → son taş 3'e
  assert.ok(y); assert.strictEqual(y.n, 1); assert.strictEqual(y.sira, 1);
  // oyun sonuna kadar rastgele oyna; kz doğru hazinelere göre olmalı
  let s = M.yeni(), adim = 0;
  while (s.kz === -1 && adim++ < 500) {
    const k = s.sira, gozler = [];
    for (let i = 0; i < 14; i++) if (M.hamle(s, k, i)) gozler.push(i);
    assert.ok(gozler.length, "oynanacak göz olmalı");
    s = M.hamle(s, k, gozler[adim % gozler.length]);
  }
  assert.notStrictEqual(s.kz, -1, "oyun bitmeli");
  const beklenen = s.b[6] > s.b[13] ? 0 : s.b[13] > s.b[6] ? 1 : 2;
  assert.strictEqual(s.kz, beklenen);
  assert.strictEqual(M.hamle(s, s.sira, 0), null, "bitmiş oyunda hamle yok");
});

test("ON.kartParti: dağıtım, çek/pas, +2 ve engel", () => {
  const K = ON.kartParti;
  const st = K.yeni();
  assert.strictEqual(K.el(st, 0).length, 7); assert.strictEqual(K.el(st, 1).length, 7);
  assert.notStrictEqual(st.at.charAt(0), "x", "ilk kart joker olmaz");
  assert.strictEqual(K.hamle(st, 1, { t: "cek" }), null, "sıra 0'da");
  assert.strictEqual(K.hamle(st, 0, { t: "pas" }), null, "çekmeden pas yok");
  const c = K.hamle(st, 0, { t: "cek" });
  assert.strictEqual(K.el(c, 0).length, 8);
  if (c.cekti) { assert.strictEqual(c.sira, 0); assert.strictEqual(K.hamle(c, 0, { t: "cek" }), null); const p = K.hamle(c, 0, { t: "pas" }); assert.strictEqual(p.sira, 1); }
  else assert.strictEqual(c.sira, 1);
  // elle kurulmuş durum: 0'ın elinde kırmızı +2 ve kırmızı engel, üstte kırmızı 5
  const ozel = { d: kpKod({ r: "k", t: "1" }).repeat(10), at: kpKod({ r: "k", t: "5" }), e0: kpKod({ r: "k", t: "+2" }) + kpKod({ r: "k", t: "engel" }) + kpKod({ r: "m", t: "3" }), e1: kpKod({ r: "s", t: "2" }), renk: "k", sira: 0, kz: -1, n: 0, cekti: 0, son: "" };
  const a = K.hamle(ozel, 0, { t: "at", i: 0 });
  assert.strictEqual(K.el(a, 1).length, 3, "+2 rakibe 2 kart çektirir");
  assert.strictEqual(a.sira, 0, "+2 sonrası sıra yine atanda");
  const b = K.hamle(a, 0, { t: "at", i: 0 });
  assert.strictEqual(b.sira, 0, "engel rakibi pas geçirir");
  assert.strictEqual(K.hamle(b, 0, { t: "at", i: 0 }), null, "uymayan kart atılamaz (mavi 3 kırmızı üstüne)");
  // joker renk seçmeden atılamaz, son kart atınca kazanılır
  const j = { d: "", at: kpKod({ r: "k", t: "5" }), e0: kpKod({ r: "x", t: "renk" }), e1: kpKod({ r: "s", t: "2" }), renk: "k", sira: 0, kz: -1, n: 0, cekti: 0, son: "" };
  assert.strictEqual(K.hamle(j, 0, { t: "at", i: 0 }), null);
  const kz = K.hamle(j, 0, { t: "at", i: 0, r: "y" });
  assert.strictEqual(kz.kz, 0); assert.strictEqual(kz.renk, "y");
  assert.deepStrictEqual(kartlar(kpKod({ r: "m", t: "+4" }) + kpKod({ r: "s", t: "9" })).length, 2);
});

test("ON.bilardo: açılış vuruşu, geçersiz vuruş ve sıra", () => {
  const B = ON.bilardo;
  const st = B.yeni();
  assert.strictEqual(st.top.length, 16); assert.strictEqual(st.sira, 0);
  assert.strictEqual(B.hamle(st, 1, { dx: 0, dy: -1, p: 0.5 }), null, "sırası olmayan vuramaz");
  assert.strictEqual(B.hamle(st, 0, { dx: 0, dy: 0, p: 0.5 }), null, "yönsüz vuruş yok");
  assert.strictEqual(B.hamle(st, 0, { dx: 0, dy: -1, p: 3 }), null, "güç 0..1");
  const y = B.hamle(st, 0, { dx: 0, dy: -1, p: 0.8 });
  assert.ok(y); assert.strictEqual(y.n, 1); assert.ok(y.vur);
  assert.ok(y.top.some((b, i) => b.x !== st.top[i].x || b.y !== st.top[i].y), "toplar hareket etmeli");
  assert.ok(y.sira === 0 || y.sira === 1);
  y.top.forEach((b) => { assert.ok(b.c || (b.x >= 0 && b.x <= 500 && b.y >= 0 && b.y <= 1125), "top masada ya da cepte"); });
  // aynı vuruş aynı sonucu verir (iki cihaz aynı fiziği hesaplar)
  assert.deepStrictEqual(B.hamle(st, 0, { dx: 0, dy: -1, p: 0.8 }).top, y.top);
});

test("BLF: tam güçte vuruş sert ve hızlı, güç arttıkça hız artar", () => {
  const { BLF } = require("../arena-oyunlar4.js");
  assert.ok(BLF.hiz(1) >= 3500, "tam güç en az 3500 birim/sn");
  assert.ok(BLF.hiz(0.05) < BLF.hiz(0.5) && BLF.hiz(0.5) < BLF.hiz(1));
  const st = require("../arena-oyunlar4.js").ON.bilardo.yeni();
  const r = BLF.vur(st.top, 0, -1, 1, 0, 0);
  assert.ok(r.v.ilk != null, "açılışta beyaz topa değer");
});

