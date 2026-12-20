// Halkalar ekran ve oynanış testi (Playwright). Çalıştır: node tools/halkalar-test.mjs  → ekran-halkalar/ klasörüne görüntüler
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
const sunucu = http.createServer((q, r) => { const f = path.resolve('.' + decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(path.resolve('.')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => sunucu.listen(8766, r));
const cik = path.resolve('ekran-halkalar'); fs.mkdirSync(cik, { recursive: true });
fs.writeFileSync(path.resolve('ekran-halkalar.html'), '<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0;background:#000"><script>var a=321;window.Ekonomi={altin:()=>a,ekle:n=>{a+=n},reklam:(t,cb)=>setTimeout(()=>cb(true),50)};</script><script src="arena-oyunlar2.js"></script><script src="arena-oyunlar3.js"></script><script>localStorage.clear();ArenaMiniOyunlar.ac("halkalar")</script>');
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0; const ok = (k, m) => { console.log((k ? 'GEÇTİ ' : 'KALDI ') + m); if (!k) hata++; };
const br = await chromium.launch();
const ctx = await br.newContext({ viewport: { width: 400, height: 860 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const pg = await ctx.newPage(); const hatalar = []; pg.on('pageerror', e => hatalar.push(e.message)); pg.on('console', m => { if (m.type() === 'error') hatalar.push('console: ' + m.text()); });
const foto = async ad => { const b = await pg.screenshot({ path: path.join(cik, ad + '.jpg'), type: 'jpeg', quality: 55, scale: 'css' }); if (process.env.RESIM_LOG) console.log('RESIM ' + ad + ' ' + b.toString('base64')); };
await pg.goto('http://localhost:8766/ekran-halkalar.html'); await bekle(500);
await foto('01-seviye1');
// ipucunun gösterdiği halkayı parmakla saat yönünde çevir
async function cevir() {
  const h = await pg.evaluate(() => {
    const H = ArenaHalkalar.durum(), K = ArenaOyunlar3.HX, ip = K.ipucu(H.oy); if (!ip) return null;
    const x = H.oy.h[ip.i], svg = document.querySelector('.hz-tah'), m = svg.getScreenCTM(), p = svg.createSVGPoint();
    p.x = (x.q + x.r / 2) * 100; p.y = x.r * 86.6; const q = p.matrixTransform(m);
    return { x: q.x, y: q.y, r: 50 * m.a, der: ((ip.a - x.a + 6) % 6) * 60 + 25 };
  });
  if (!h) return false;
  await pg.mouse.move(h.x + h.r, h.y); await pg.mouse.down();
  for (let d = 6; d <= h.der; d += 6) { const a = d * Math.PI / 180; await pg.mouse.move(h.x + h.r * Math.cos(a), h.y + h.r * Math.sin(a)); }
  await pg.mouse.up(); return true;
}
async function bitir(ad) {
  let n = 0;
  while (n++ < 40 && await pg.evaluate(() => ArenaHalkalar.durum().oy.h.some(Boolean))) {
    if (!(await cevir())) break;
    if (n === 1) { await bekle(380); await foto(ad + '-akis'); }
    await bekle(250);
  }
  await bekle(2300);
}
await bitir('02-seviye1');
await foto('03-kazandi');
let d = await pg.evaluate(() => { const H = ArenaHalkalar.durum(); return { ekran: H.ekran, odul: H.odul }; });
ok(d.ekran === 'kazan', 'seviye 1 bitti: ' + JSON.stringify(d));
await pg.tap('[data-a="hzal"]'); await bekle(400); await foto('04-yol');
ok(await pg.$('[data-a="hzoyna"]'), 'seviye yolu ve OYNA');
await pg.tap('[data-a="hzoyna"]'); await bekle(500); await foto('05-seviye2');
await bitir('06-seviye2'); await pg.tap('[data-a="hzal"]'); await bekle(300); await pg.tap('[data-a="hzoyna"]'); await bekle(500);
await foto('07-seviye3'); await bitir('08-seviye3'); await pg.tap('[data-a="hzal"]'); await bekle(300); await pg.tap('[data-a="hzoyna"]'); await bekle(600);
await foto('09-yeni-guclendirici');
await pg.tap('[data-a="hzgdevam"]'); await bekle(300); await foto('10-seviye4');
// havai fişek
await pg.tap('[data-a="hzg_fisek"]'); await bekle(300); await foto('11-fisek-ucus'); await bekle(900); await foto('12-fisek-sonra');
// kilitli halkayı çevirmeyi dene
await pg.evaluate(() => { const H = ArenaHalkalar.durum(); H.kilitDeneme = ArenaOyunlar3.HX.kilitli(H.oy, 0); });
await bitir('13-seviye4'); await foto('14-kazandi4');
await pg.tap('[data-a="hzal"]'); await bekle(300); await pg.tap('[data-a="hzoyna"]'); await bekle(500); await foto('15-seviye5');
await pg.evaluate(() => ArenaHalkalar.oyna(8)); await bekle(500); await foto('16-seviye8');
await pg.tap('[data-a="hzayar"]'); await bekle(250); await foto('17-ayar'); await pg.tap('[data-a="hzdevam"]');
await pg.evaluate(() => { ArenaHalkalar.durum().sn = 2; }); await bekle(2600); await foto('18-sure-doldu');
ok(await pg.evaluate(() => ArenaHalkalar.durum().ekran) === 'sure', 'süre dolunca perde');
ok(hatalar.length === 0, 'sayfa hatası yok ' + JSON.stringify(hatalar));
fs.unlinkSync(path.resolve('ekran-halkalar.html'));
await br.close(); sunucu.close();
console.log(hata ? hata + ' KALDI' : 'HEPSİ GEÇTİ'); process.exit(hata ? 1 : 0);
