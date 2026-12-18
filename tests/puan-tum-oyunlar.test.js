// Sahip 2026-12-18: puan her oyunda, her kullanıcı için artmalı (Yılan, Tank, Süper Pati 665'te kalıyordu).
const test = require("node:test"), assert = require("node:assert");
const fs = require("fs"), vm = require("vm"), path = require("path");
const KOK = path.join(__dirname, "..");
const oku = (f) => fs.readFileSync(path.join(KOK, f), "utf8");

function pencere() {
  const depo = {}, dinle = {};
  const window = {
    localStorage: { getItem: (k) => (k in depo ? depo[k] : null), setItem: (k, v) => { depo[k] = String(v); } },
    addEventListener: (t, f) => { (dinle[t] = dinle[t] || []).push(f); },
    removeEventListener: (t, f) => { dinle[t] = (dinle[t] || []).filter((x) => x !== f); },
    dispatchEvent: (e) => { (dinle[e.type] || []).slice().forEach((f) => f(e)); return true; },
  };
  window.window = window;
  return window;
}
function yukle() {
  const window = pencere(), saat = { t: 1e12 };
  const ctx = vm.createContext({ window, localStorage: window.localStorage, Date: { now: () => saat.t } });
  vm.runInContext(oku("puan.js"), ctx);
  const ac = (id) => window.dispatchEvent({ type: "arena:game-start", detail: { id } });
  const kapat = () => window.dispatchEvent({ type: "arena:home" });
  return { P: window.Puan, saat, ac, kapat, window };
}
const OYUNLAR = (() => {
  const ids = [...oku("menu.js").matchAll(/([A-Za-z0-9]+):\{name:'([^']+)'/g)].map((m) => [m[1], m[2]]);
  return ids;
})();

test("oyun listesi menu.js'ten okunuyor (Yılan, Tank, Süper Pati dahil)", () => {
  const ids = OYUNLAR.map((x) => x[0]);
  assert.ok(ids.length >= 40, "oyun sayısı " + ids.length);
  ["snake", "tankBattleCity", "superPati", "tetrisPro", "miniSudoku", "mangala", "bilardo", "batak", "okey", "yuzbir", "satranc", "milyoner"].forEach((id) => assert.ok(ids.includes(id), id));
});

for (const [id, ad] of OYUNLAR) {
  test("her oyun puan verir: " + ad + " (" + id + ") 1 dk oynanıp kapatılınca", () => {
    const { P, saat, ac, kapat } = yukle();
    ac(id); saat.t += 61000; kapat();
    assert.ok(P.toplam() >= 5, ad + " puanı " + P.toplam());
  });
}

test("oyunSonu: biten oyun 5, bölüm/zafer 20, kendi puanlı oyunda zafer tekrar sayılmaz, bonus en çok 30", () => {
  const { P, saat } = yukle();
  assert.equal(P.oyunSonu("snake", "bitti"), true); assert.equal(P.toplam(), 5);
  assert.equal(P.oyunSonu("snake", "bitti"), false); assert.equal(P.toplam(), 5); // aynı bitiş iki yoldan
  saat.t += 16000;
  assert.equal(P.oyunSonu("tankBattleCity", "bolum"), true); assert.equal(P.toplam(), 25);
  saat.t += 13000;
  assert.equal(P.oyunSonu("superPati", "kazandi"), true); assert.equal(P.toplam(), 45);
  saat.t += 13000;
  assert.equal(P.oyunSonu("okey", "kazandi"), false); assert.equal(P.toplam(), 45); // okey kendi puanını verir
  saat.t += 16000;
  P.oyunSonu("snake", "bitti", 999); assert.equal(P.toplam(), 45 + 5 + 30);
});

test("oyunSonu: oyun az önce kendi katılım/puanını verdiyse bitiş ikinci kez sayılmaz", () => {
  const { P, saat } = yukle();
  P.katilim(); saat.t += 1000;
  assert.equal(P.oyunSonu("batak", "bitti"), false);
  assert.equal(P.toplam(), 5);
});

test("yedek oturum puanı: puan yazılan oyunda ya da 1 dk'dan kısa oyunda verilmez", () => {
  const { P, saat, ac, kapat } = yukle();
  ac("snake"); saat.t += 30000; kapat(); assert.equal(P.toplam(), 0);
  ac("tankBattleCity"); saat.t += 10000; P.oyunSonu("tankBattleCity", "bolum"); saat.t += 60000; kapat();
  assert.equal(P.toplam(), 20);
  ac("satranc"); saat.t += 70000; ac("xox"); // başka oyuna geçince önceki oturum kapanır
  assert.equal(P.toplam(), 25);
});

test("puan sunucuya giden el listesinde yeni skor eli de var", () => {
  const { P } = yukle();
  P.oyunSonu("snake", "bitti", 4);
  assert.deepEqual(JSON.parse(JSON.stringify(P.eller())), { katilim: 1, skor: 4 });
  const Q = yukle().P; Q.birlestir(P.eller()); assert.equal(Q.toplam(), 9);
});

test("Tank / Süper Pati / Blok Ustası iframe'den gelen puan mesajı doğru oyuna yazılır", () => {
  const window = pencere(), cagri = [];
  function eleman() { const e = { style: {}, children: [], setAttribute() {}, addEventListener() {}, appendChild(c) { e.children.push(c); }, remove() {}, focus() {}, dataset: {} }; e.contentWindow = { focus() {}, postMessage() {} }; return e; }
  const document = { createElement: eleman, body: eleman(), addEventListener() {}, documentElement: { classList: { add() {}, remove() {} } }, hidden: false };
  window.Puan = { oyunSonu: (id, olay, bonus) => cagri.push([id, olay, bonus]) };
  const ctx = vm.createContext({ window, document, history: { pushState() {} }, screen: {}, setTimeout: () => 0, Event: function (t) { this.type = t; } });
  vm.runInContext(oku("tank-arena.js"), ctx);
  for (const id of ["tankBattleCity", "superPati", "tetrisPro"]) {
    window.ArenaTankBattleCity.ac(id);
    const katman = document.body.children[document.body.children.length - 1], frame = katman.children[0];
    window.dispatchEvent({ type: "message", data: { type: "arena-puan", olay: "bolum", bonus: 3 }, source: frame.contentWindow });
    window.dispatchEvent({ type: "message", data: { type: "arena-puan", olay: "bolum" }, source: {} }); // başka kaynak
    window.dispatchEvent({ type: "message", data: { type: "arena-puan", olay: "hile" }, source: frame.contentWindow });
    window.ArenaTankBattleCity.kapat();
  }
  assert.deepEqual(cagri, [["tankBattleCity", "bolum", 3], ["superPati", "bolum", 3], ["tetrisPro", "bolum", 3]]);
});

test("Tank Savaşı: bölüm geçişi ve oyun bitişi ARENA'ya bildirilir (yeniden başlatma bölüm sayılmaz)", () => {
  const s = oku("tank-savasi.html"), giden = [];
  const ap = s.match(/function arenaPuan\(.*\n/)[0], izle = s.match(/let apOver=.*\n/)[0], sar = s.match(/\{const _r=restart;.*\n/)[0];
  const c = vm.createContext({ parent: { postMessage: (m) => giden.push(m) }, setInterval: () => 0, started: false, over: false, kazandi: false, level: 1, mod: "tek", skor: [0, 0] });
  vm.runInContext("var restart=function(n){over=false;level=3};" + ap + izle + sar, c);
  const adim = (k) => { Object.assign(c, k); vm.runInContext("arenaPuanIzle()", c); };
  adim({}); adim({ started: true }); adim({ level: 2 });
  adim({ over: true, skor: [1500, 0] });
  vm.runInContext("restart(1)", c); adim({});
  adim({ over: true, kazandi: true });
  assert.deepEqual(giden.map((m) => [m.type, m.olay, m.bonus]), [["arena-puan", "bolum", 0], ["arena-puan", "bitti", 3], ["arena-puan", "kazandi", 3]]);
});

test("Süper Pati, Blok Ustası ve Yılan oyun sonunda puan bildirir", () => {
  const sp = oku("super-pati.html");
  assert.match(sp, /function bolumBitti\(\)\{arenaPuan\('bolum'\);/);
  assert.match(sp, /function oyunBitti\(\)\{arenaPuan\('bitti',puan\/1000\);/);
  assert.match(oku("blok-ustasi.html"), /function sonucIsle\(kazandi\)\{arenaPuan\(kazandi\?'kazandi':'bitti',satir\);/);
  assert.match(oku("mini-oyunlar.js"), /s\.msg="Oyun bitti! Puanın: "\+s\.score;try\{if\(window\.Puan&&Puan\.oyunSonu\)Puan\.oyunSonu\("snake","bitti",s\.score\/20\);/);
});

test("ekrandaki kayıp yazıları oynanan oyun sayılır, zafer yazıları zafer", () => {
  const K = require("../gunluk-seri.js");
  ["Oyun bitti! Puanın: 30", "Süre doldu!", "Hamle kalmadı!", "Berabere!", "Kaybettin", "Bot kazandı"].forEach((t) => assert.ok(K.KAYIP.test(t), t));
  ["Kazandın! 3 – 1", "Tebrikler!", "Bölüm tamamlandı"].forEach((t) => { assert.ok(K.ZAFER.test(t) && !K.RED.test(t), t); assert.ok(!K.KAYIP.test(t), t); });
});
