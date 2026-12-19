// Hesapla giriş: taş kemerli pencere (auth.js) — misafir görünümü, Google/Misafir düğmeleri
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function ortam(kullanici) {
  const elems = {};
  function el(tag) {
    const cls = new Set();
    const e = {
      tag, id: "", style: {}, onclick: null, _html: "", textContent: "",
      classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c), toggle: (c, v) => { (v === undefined ? !cls.has(c) : v) ? cls.add(c) : cls.delete(c); } },
      addEventListener() {}, appendChild() {}, remove() {}, click() {},
      get innerHTML() { return this._html; },
      set innerHTML(h) { this._html = h; for (const k of Object.keys(elems)) if (elems[k]._ic) delete elems[k]; const re = /<(\w+)[^>]*\bid="([^"]+)"/g; let m; while ((m = re.exec(h))) { const c = el(m[1]); c.id = m[2]; c._ic = true; elems[m[2]] = c; } },
    };
    return e;
  }
  const document = { createElement: el, head: { appendChild() {} }, body: { appendChild(e) { if (e.id) elems[e.id] = e; } }, getElementById: (id) => elems[id] || null };
  const ctx = { document, setTimeout: () => 0, console, window: {} };
  ctx.window = ctx;
  ctx.firebase = { apps: [], auth: () => ({ currentUser: kullanici, onAuthStateChanged() {} }) };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "auth.js"), "utf8"), ctx);
  return { ctx, elems, kutu: () => elems.arGirKutu };
}

test("misafir görünümü kemerli pencereyi ve iki düğmeyi açar", () => {
  const o = ortam({ isAnonymous: true });
  o.ctx.ArenaAuth.ac();
  const k = o.kutu();
  assert.ok(k.classList.contains("ac") && k.classList.contains("gk-kutu"));
  assert.match(k.innerHTML, /assets\/giris\/kemer\.webp/);
  assert.match(k.innerHTML, /aria-label="Google ile Giriş"/);
  assert.match(k.innerHTML, /aria-label="Misafir Olarak Devam Et"/);
  assert.strictEqual(typeof o.elems.arGoogle.onclick, "function");
  o.elems.arGuest.onclick();
  assert.ok(!k.classList.contains("ac"), "Misafir düğmesi pencereyi kapatır");
});

test("Google düğmesi Hesap.googleGiris'i bir kez çağırır, başarıda kapanır", async () => {
  const o = ortam({ isAnonymous: true });
  let n = 0, coz;
  o.ctx.Hesap = { googleGiris: () => { n++; return new Promise((r) => { coz = r; }); } };
  o.ctx.ArenaAuth.ac();
  o.elems.arGoogle.onclick(); o.elems.arGoogle.onclick();
  assert.strictEqual(n, 1, "çift dokunuş ikinci girişi başlatmaz");
  assert.ok(o.elems.arGoogle.classList.contains("yuk"));
  coz(); await new Promise((r) => setImmediate(r));
  assert.ok(!o.kutu().classList.contains("ac"));
});

test("hesaplı kullanıcıda kemer değil hesap kartı açılır", () => {
  const o = ortam({ isAnonymous: false });
  o.ctx.ArenaAuth.ac();
  assert.ok(!o.kutu().classList.contains("gk-kutu"));
  assert.match(o.kutu().innerHTML, /ARENA hesabın/);
});

test("kemer görseli depoda, hesap.js misafiri bu pencereye yönlendirir", () => {
  assert.ok(fs.statSync(path.join(__dirname, "..", "assets", "giris", "kemer.webp")).size > 50000);
  assert.match(fs.readFileSync(path.join(__dirname, "..", "hesap.js"), "utf8"), /isAnonymous\) && !TELEFON_GIRIS && window\.ArenaAuth/);
});

test("Google girişi sürerken oturum değişince eski hesap kartı görünmez, girişte pencere kapanır", async () => {
  let dinle, coz;
  const kul = { isAnonymous: true };
  const o = ortam(kul);
  const ctx = o.ctx;
  ctx.firebase = { apps: [1], auth: () => ({ currentUser: kul, onAuthStateChanged(f) { dinle = f; } }) };
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "auth.js"), "utf8"), ctx);
  ctx.Hesap = { googleGiris: () => new Promise((r) => { coz = r; }) };
  ctx.ArenaAuth.ac();
  const k = ctx.document.getElementById("arGirKutu");
  ctx.document.getElementById("arGoogle").onclick();
  kul.isAnonymous = false;
  dinle({ isAnonymous: false });
  assert.doesNotMatch(k.innerHTML, /ARENA hesabın/, "giriş sürerken hesap kartı çizilmez");
  assert.ok(k.classList.contains("gk-kutu"));
  coz(); await new Promise((r) => setImmediate(r));
  assert.ok(!k.classList.contains("ac"));
  dinle({ isAnonymous: false });
  assert.doesNotMatch(k.innerHTML, /ARENA hesabın/);
});

test("kemer açıkken oturum başka yoldan Google'a geçerse kart yerine pencere kapanır", () => {
  let dinle;
  const kul = { isAnonymous: true };
  const o = ortam(kul);
  o.ctx.firebase = { apps: [1], auth: () => ({ currentUser: kul, onAuthStateChanged(f) { dinle = f; } }) };
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "auth.js"), "utf8"), o.ctx);
  o.ctx.ArenaAuth.ac();
  const k = o.ctx.document.getElementById("arGirKutu");
  kul.isAnonymous = false;
  dinle({ isAnonymous: false });
  assert.ok(!k.classList.contains("ac"));
  assert.doesNotMatch(k.innerHTML, /ARENA hesabın/);
});
