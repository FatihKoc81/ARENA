// Soru bankası denetimi: sorular*.js ve seriler.js (2026-12-18)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const kok = path.join(__dirname, '..');
const ctx = {}; vm.createContext(ctx);
for (const f of ['sorular.js', 'sorular-2.js', 'sorular-3.js', 'seriler.js']) vm.runInContext(fs.readFileSync(path.join(kok, f), 'utf8'), ctx, { filename: f });
vm.runInContext('this.M = milyonerSorulari; this.S = MILYONER_SERILER;', ctx);
const M = ctx.M, S = ctx.S;
const anahtar = Object.keys(M).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)));
const havuz = anahtar.flatMap(k => M[k]);
const norm = s => String(s).toLocaleLowerCase('tr').replace(/[^a-zçğıöşüâîû0-9₀-₉⁰-⁹°]/g, '');
const H = 'a-zçğıöşüâîûA-ZÇĞİÖŞÜÂÎÛ0-9';
const W = k => new RegExp('(?<![' + H + '])' + k, 'iu');
const YASAK = ['atatürk', 'mustafa kemal', 'cumhuriyet', 'inönü', 'kurtuluş savaş', 'mill[iî] mücadele', 'kuva-?y[iı] mill', 'tbmm', 'lozan', 'mondros', 'mudanya',
  'büyük taarruz', 'saltanat', 'hilafet', 'halife', 'inkıla[pb]', 'inkılâ[pb]', 'cumhurbaşkan', 'başbakan', 'milletvekil', 'siyasi parti', 'darbe', 'allah', 'peygamber',
  'hz\\.', 'hazret', "kur['’]an", 'namaz', 'ramazan', 'kutsal kitap', 'müezzin', 'hadis', 'cehennem', 'terör', 'pkk', 'fetö', 'soykırım'].map(W);

test('seviyeler sıralı ve her seviyede 15 soru var', () => {
  anahtar.forEach((k, i) => { assert.strictEqual(k, 'seviye' + (i + 1)); assert.strictEqual(M[k].length, 15, k); });
  assert.ok(havuz.length >= 6900, 'en az 6.900 soru olmalı: ' + havuz.length);
});
test('her soru 4 farklı şıklı ve cevabı şıklarda tam bir kez geçiyor', () => {
  for (const q of havuz) {
    assert.ok(typeof q.soru === 'string' && q.soru.trim().length >= 10, q.soru);
    assert.strictEqual(q.secenekler.length, 4, q.soru);
    assert.strictEqual(new Set(q.secenekler.map(s => s.toLocaleLowerCase('tr').trim())).size, 4, q.soru);
    assert.strictEqual(q.secenekler.filter(s => s === q.cevap).length, 1, q.soru);
  }
});
test('aynı soru iki kez yok', () => {
  const gor = new Map();
  for (const q of havuz) { const n = norm(q.soru); assert.ok(!gor.has(n), 'tekrar: ' + q.soru); gor.set(n, 1); }
});
test('yasaklı konular yok (Cumhuriyet dönemi siyaseti, din, terör)', () => {
  for (const q of havuz) { const m = [q.soru, ...q.secenekler].join(' '); for (const r of YASAK) assert.ok(!r.test(m), r + ' | ' + q.soru); }
});
test('seriler.js havuzla uyumlu, bir seride soru tekrar etmiyor', () => {
  assert.strictEqual(S.havuz, havuz.length);
  assert.strictEqual(S.seri.length, 20);
  for (const seri of S.seri) {
    assert.strictEqual(seri.length, 100);
    const gor = new Set();
    for (const sev of seri) { assert.strictEqual(sev.length, 15); for (const i of sev) { assert.ok(Number.isInteger(i) && i >= 0 && i < havuz.length); assert.ok(!gor.has(i)); gor.add(i); } }
  }
});
