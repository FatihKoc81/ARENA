// Aslan Balon ekran ve oynanış testi (Playwright). Çalıştır: node tools/aslan-balon-test.mjs  → ekran/ klasörüne görüntüler
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http';
const sunucu = http.createServer((q, r) => { const f = path.resolve('.' + decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(path.resolve('.')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') || f.endsWith('.mjs') ? 'text/javascript' : f.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => sunucu.listen(8765, r));
const KOK = 'http://localhost:8765/';
const url = KOK + 'aslan-balon.html';
const cik = path.resolve('ekran'); fs.mkdirSync(cik, { recursive: true });
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0; const ok = (k, m) => { console.log((k ? 'GEÇTİ ' : 'KALDI ') + m); if (!k) hata++; };
const br = await chromium.launch();
const ctx = await br.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const pg = await ctx.newPage(); const hatalar = []; pg.on('pageerror', e => hatalar.push(e.message)); pg.on('console', m => { if (m.type() === 'error') hatalar.push('console: ' + m.text()); });
const foto = async (ad, p = pg) => { const b = await p.screenshot({ path: path.join(cik, ad + '.jpg'), type: 'jpeg', quality: 50, scale: 'css' }); if (process.env.RESIM_LOG) console.log('RESIM ' + ad + ' ' + b.toString('base64')); };
await pg.goto(url); await pg.waitForSelector('#yukleniyor', { state: 'detached', timeout: 8000 }); await bekle(400);
await foto('01-ana');
for (const [btn, ad] of [['#evDukkan', '02-dukkan'], ['#evBonus', '03-bonus'], ['#evCark', '04-cark'], ['#evSandik', '05-gunluk'], ['#evAyar', '06-ayar']]) {
  await pg.tap(btn); await bekle(350); await foto(ad); await pg.tap('#perde .kapat'); await bekle(200);
}
await pg.tap('#evBolum'); await bekle(500); await foto('07-bolumler'); await pg.tap('#blGeri'); await bekle(300);
await pg.tap('#oyna'); await bekle(900); await foto('08-oyun');
let d = await pg.evaluate(() => window.__balonTest.durum());
ok(d && d.no === 1 && d.atis === 39, 'bölüm 1, 39 atış: ' + JSON.stringify(d));
// parmakla nişan (basılı tut)
await pg.mouse.move(206, 500); await pg.mouse.down(); await pg.mouse.move(120, 380, { steps: 5 }); await bekle(250); await foto('09-nisan');
d = await pg.evaluate(() => window.__balonTest.durum()); ok(d.nisan, 'nişan hücresi var ' + JSON.stringify(d.nisan));
await pg.mouse.up(); await bekle(80); await foto('10-ucus'); await bekle(900);
d = await pg.evaluate(() => window.__balonTest.durum()); ok(d.atis === 38, 'atış düştü: ' + d.atis);
// güçlendiriciler
for (const [g, ad] of [['bomba', '11-bomba'], ['lazer', '12-lazer'], ['alev', '13-alev'], ['prizma', '14-prizma']]) {
  await pg.tap(`.guc[data-g="${g}"]`); await bekle(250); await foto(ad + '-yuklu');
  const once = (await pg.evaluate(() => window.__balonTest.durum())).sayi;
  await pg.evaluate(() => window.__balonTest.oto()); await bekle(g === 'lazer' ? 150 : 260); await foto(ad + '-etki'); await bekle(1400);
  const sonra = await pg.evaluate(() => window.__balonTest.durum());
  ok(sonra.sayi < once, g + ' balon azalttı ' + once + '→' + sonra.sayi);
}
await pg.tap('#hDur'); await bekle(300); await foto('15-duraklat'); await pg.tap('#pDevam'); await bekle(200);
// otomatik oyun: bölümü bitir
let tur = 0, son = null;
while (tur++ < 60) {
  son = await pg.evaluate(() => window.__balonTest.durum()); if (son.bitti) break;
  await pg.evaluate(() => window.__balonTest.oto());
  for (let i = 0; i < 30 && await pg.evaluate(() => window.__balonTest.ucuyor()); i++) await bekle(40);
  await bekle(120);
  if (tur === 6) await foto('16-seri');
}
await bekle(2600); await foto('17-sonuc');
son = await pg.evaluate(() => window.__balonTest.durum()); ok(son.bitti, 'bölüm bitti: ' + JSON.stringify(son));
ok(hatalar.length === 0, 'sayfa hatası yok ' + JSON.stringify(hatalar));
// ARENA katmanında açılış (tank-arena.js) + ARENA altını
const p2 = await ctx.newPage(); const h2 = []; p2.on('pageerror', e => h2.push(e.message));
fs.writeFileSync(path.resolve('ekran-katman.html'), '<!doctype html><meta name=viewport content="width=device-width"><body><script>var a=1234;window.Ekonomi={altin:()=>a,ekle:n=>{a+=n}};</script><script src="tank-arena.js"></script><script>ArenaTankBattleCity.ac("aslanBalon")</script>');
await p2.goto(KOK + 'ekran-katman.html'); await bekle(2000);
const fr = p2.frames().find(f => f.url().includes('aslan-balon.html'));
ok(!!fr, 'oyun ARENA katmanında açıldı');
if (fr) { const t = await fr.textContent('#evAltin'); ok(t.replace(/,/g, '') === '1234', 'ARENA altını görünüyor: ' + t); await foto('18-katman', p2); }
ok(h2.length === 0, 'katman hatası yok ' + JSON.stringify(h2));
fs.unlinkSync(path.resolve('ekran-katman.html'));
await br.close(); sunucu.close();
console.log(hata ? hata + ' test kaldı' : 'tümü geçti'); process.exit(hata ? 1 : 0);
