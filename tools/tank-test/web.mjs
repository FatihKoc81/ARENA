// Tank Savaşı web ekran görüntüleri (önce/sonra, yakın çekim, vitrin). Yalnız test dalında kullanılır.
import { chromium } from 'playwright';
import fs from 'fs';
const OUT = process.argv[2] || 'cikti/web'; fs.mkdirSync(OUT, { recursive: true });
const bekle = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
const sonuc = {};
for (const ad of ['once', 'sonra']) {
  const ctx = await browser.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const hatalar = []; page.on('pageerror', e => hatalar.push(String(e))); page.on('console', m => { if (m.type() === 'error') hatalar.push(m.text()) });
  await page.goto(`http://127.0.0.1:8080/tank-${ad}.html`); await bekle(1500);
  await page.getByText('TEK OYUNCU').first().click(); await bekle(2600);
  await page.screenshot({ path: `${OUT}/${ad}-oyun.png` });
  const klip = async () => page.evaluate(() => { const c = document.getElementById('game').getBoundingClientRect(), p = window.__T.p, k = c.width / 800, r = 46; return { x: c.left + (p.x + 16 - r) * k, y: c.top + (p.y + 16 - r) * k, width: 2 * r * k, height: 2 * r * k } });
  let kl = await klip();
  await page.screenshot({ path: `${OUT}/${ad}-yakin-0.png`, clip: kl });
  await page.keyboard.down(' ');
  for (const [n, ms] of [[1, 20], [2, 60], [3, 160], [4, 350]]) { await bekle(ms); await page.screenshot({ path: `${OUT}/${ad}-yakin-${n}.png`, clip: kl }); if (n === 1) await page.screenshot({ path: `${OUT}/${ad}-atis.png` }) }
  await page.keyboard.up(' ');
  // hareket: palet ve duman
  await page.keyboard.down('ArrowLeft'); await bekle(700); await page.keyboard.up('ArrowLeft');
  await page.keyboard.down(' '); await bekle(30); await page.keyboard.up(' '); await bekle(40);
  await page.screenshot({ path: `${OUT}/${ad}-hareket-atis.png` });
  await bekle(4000); await page.screenshot({ path: `${OUT}/${ad}-dusmanlar.png` });
  // vitrin
  const veri = await page.evaluate((ad) => {
    const T = window.__T, c = document.createElement('canvas'); c.width = 1400; c.height = 560; const g = c.getContext('2d');
    g.fillStyle = '#2b2e33'; g.fillRect(0, 0, 1400, 560); g.fillStyle = '#fff'; g.font = '700 22px system-ui';
    const liste = [['n', 'p0', 'Oyuncu 1'], ['n', 'p1', 'Oyuncu 2'], ['n', 'e', 'Düşman'], ['h', 'eb', 'Hızlı'], ['g', 'eg', 'Güçlü'], ['z', 'z2', 'Zırhlı']];
    liste.forEach(([tip, rk, yazi], i) => {
      const x = 20 + i * 228, y = 30;
      if (ad === 'sonra') { const G = T.g; g.drawImage(G.govde(tip, rk, 0), x, y, 210, 210); g.drawImage(G.namluS(tip, rk), x, y, 210, 210); g.drawImage(G.kule(tip, rk), x, y, 210, 210) }
      else g.drawImage(T.s(tip, rk, 0), x + 21, y + 21, 168, 168);
      g.fillText(yazi, x + 60, y + 235)
    });
    if (ad === 'sonra') { const G = T.g;[0, 1, .55, .2].forEach((v, i) => { const x = 20 + i * 228, y = 300; g.drawImage(G.govde('n', 'p0', 0), x, y + v * 3.06, 210, 210); g.drawImage(G.namluS('n', 'p0'), x, y + v * 3.06 + v * 14.9, 210, 210); g.drawImage(G.kule('n', 'p0'), x, y + v * 3.06, 210, 210); g.fillText(['Normal', 'Ateş anı', 'Geri dönüş', 'Sona doğru'][i], x + 50, y + 240) }) }
    return c.toDataURL('image/png').split(',')[1];
  }, ad);
  fs.writeFileSync(`${OUT}/${ad}-vitrin.png`, Buffer.from(veri, 'base64'));
  sonuc[ad] = hatalar; await ctx.close();
}
fs.writeFileSync(`${OUT}/hatalar.json`, JSON.stringify(sonuc, null, 1));
console.log(JSON.stringify(sonuc));
await browser.close();
if (sonuc.sonra.length) process.exit(1);
