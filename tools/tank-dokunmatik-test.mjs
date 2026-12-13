// Tank Savaşı dokunmatik kontrol testi (Playwright, CDP çoklu dokunma). Çalıştır: node tools/tank-dokunmatik-test.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import path from 'node:path';
const url = 'file://' + path.resolve('tank-battlecity.html');
const bekle = ms => new Promise(r => setTimeout(r, ms));
let hata = 0; const ok = (k, m) => { console.log((k ? 'GEÇTİ ' : 'KALDI ') + m); if (!k) hata++; };
const br = await chromium.launch();
for (const [ad, vp] of [['yatay', { width: 844, height: 390 }], ['dikey', { width: 390, height: 844 }]]) {
  console.log('--- ' + ad + ' ' + vp.width + 'x' + vp.height);
  const ctx = await br.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const pg = await ctx.newPage(); const hatalar = []; pg.on('pageerror', e => hatalar.push(e.message));
  await pg.goto(url); await bekle(300);
  const cdp = await ctx.newCDPSession(pg);
  let aktif = {};
  // CDP: touchEnd yalnız listelenen parmağı bırakır; diğer parmak basılı kalır.
  const dok = async (tip, id, x, y) => { if (tip === 'end') { const p = aktif[id]; delete aktif[id]; return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: p.x, y: p.y, id }] }); }
    aktif[id] = { x, y, id }; await cdp.send('Input.dispatchTouchEvent', { type: tip === 'start' ? 'touchStart' : 'touchMove', touchPoints: Object.values(aktif).map(p => ({ x: p.x, y: p.y, id: p.id })) }); };
  const d = () => pg.evaluate(() => window.__tankTest.d());
  const kutu = async s => { const b = await pg.locator(s).boundingBox(); return { cx: b.x + b.width / 2, cy: b.y + b.height / 2, r: b.width / 2 }; };
  const tek = await kutu('#menu .mb.altin'); await dok('start', 9, tek.cx, tek.cy); await dok('end', 9); await bekle(2300);
  ok((await d()).started, 'oyun başladı');
  const dp0 = await kutu('#dpad'), fb = await kutu('#shoot'), o = dp0.r * .7;
  // Dik tutulan telefonda oyun 90° döner: oyundaki yön (lx,ly) ekranda (-ly,lx) olur.
  const don = await pg.evaluate(() => document.documentElement.classList.contains('dondur'));
  const E = (lx, ly) => don ? [-ly, lx] : [lx, ly];
  const dp = { cx: dp0.cx, cy: dp0.cy, r: dp0.r, P: (lx, ly) => { const [a, b] = E(lx, ly); return [dp0.cx + a, dp0.cy + b]; } };
  const kay = async (x0, y0, x1, y1, n = 8) => { let kesik = false; for (let i = 1; i <= n; i++) { await dok('move', 1, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await bekle(16); const k = (await d()).keys; if (!k.up && !k.down && !k.left && !k.right) kesik = true; } return kesik; };
  // 1) yukarı basılı → sağa kaydır
  await dok('start', 1, ...dp.P(0, -o)); await bekle(250); let s = await d();
  ok(s.keys.up && s.p.dir === 0, '1a yukarı basılı: yön yukarı');
  const y0 = s.p.y; await bekle(200); ok((await d()).p.y < y0, '1b tank yukarı hareket ediyor');
  let kesik = await kay(...dp.P(0, -o), ...dp.P(o, 0)); await bekle(120); s = await d();
  ok(!kesik && s.keys.right && !s.keys.up && s.p.dir === 1, '1c parmak kalkmadan sağa: yön sağ, hareket kesilmedi');
  // 2) sağ basılı → aşağı
  kesik = await kay(...dp.P(o, 0), ...dp.P(0, o)); await bekle(120); s = await d();
  ok(!kesik && s.keys.down && s.p.dir === 2, '2 sağdan aşağıya kaydırma: yön aşağı');
  // 3) dört yön dolaşma
  const yonler = []; for (const [x, y, beklenen] of [[-o, 0, 3], [0, -o, 0], [o, 0, 1], [0, o, 2], [-o, 0, 3]]) { const p = await d(); const prev = aktif[1]; kesik = await kay(prev.x, prev.y, ...dp.P(x, y)) || kesik; await bekle(80); yonler.push((await d()).p.dir === beklenen); }
  ok(yonler.every(Boolean) && !kesik, '3 dört yön arasında parmak kalkmadan dolaşma ' + JSON.stringify(yonler));
  // 4-5) yön değiştirirken aynı anda ateş (iki parmak)
  const a0 = (await d()).atis; await dok('start', 2, fb.cx, fb.cy); await bekle(100);
  kesik = await kay(aktif[1].x, aktif[1].y, ...dp.P(0, -o), 6); await bekle(900); s = await d();
  ok(s.keys.fire && s.keys.up && !kesik, '4 ateş basılıyken yön değişti (yukarı), yön kontrolü çalışıyor');
  ok(s.atis - a0 >= 3, '5 basılı ateş seri atış yaptı (' + (s.atis - a0) + ' atış), iki parmak birlikte');
  await dok('end', 2); await bekle(50); const a1 = (await d()).atis; await bekle(700); s = await d();
  ok(!s.keys.fire && s.atis === a1 && s.keys.up, '5b ateş bırakılınca durdu, yön parmağı etkilenmedi');
  // 6) kontrol alanı dışına çık ve geri gel
  kesik = await kay(...dp.P(0, -o), ...dp.P(dp.r * 2.6, -10), 10); s = await d();
  ok(!kesik && s.keys.right, '6a parmak alan dışına (sağa) çıktı: kontrol kaybolmadı, yön sağ');
  kesik = await kay(aktif[1].x, aktif[1].y, ...dp.P(0, o), 10); s = await d();
  ok(!kesik && s.keys.down, '6b alana geri dönüldü: yön aşağı');
  // 7) parmağı kaldır → dur
  await dok('end', 1); await bekle(80); s = await d(); const p0 = { ...s.p }; await bekle(400); const s2 = await d();
  ok(!s.keys.up && !s.keys.down && !s.keys.left && !s.keys.right && s2.p.x === p0.x && s2.p.y === p0.y, '7 parmak kalkınca tank durdu');
  // yeniden dokunma yeni oturum açar
  await dok('start', 3, ...dp.P(-o, 0)); await bekle(80); ok((await d()).keys.left, '8 yeni dokunma: sola'); await dok('end', 3);
  // 9) kol bağlanınca dokunmatik kontroller gizlenir, kopunca geri gelir; oyun akmaya devam eder
  const gor = () => pg.evaluate(() => ['#dpad', '#shoot'].map(q => getComputedStyle(document.querySelector(q).parentElement).visibility));
  const k0 = (await d()); await pg.evaluate(() => { window.__kol = [{ id: 'Test Pad', index: 0, connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }]; navigator.getGamepads = () => window.__kol; window.dispatchEvent(new Event('gamepadconnected')); });
  await bekle(400); let g = await gor(); const kare1 = await pg.evaluate(() => performance.now());
  ok(g.every(v => v === 'hidden'), '9a kol bağlandı: yön ve ATEŞ gizlendi ' + g);
  await pg.evaluate(() => { window.__kol[0].buttons[15].pressed = true; }); await bekle(400); s = await d();
  ok(s.keys.right === false && s.p.dir === 1, '9b kol sağ tuşu tankı çeviriyor');
  await pg.evaluate(() => { window.__kol[0].buttons[15].pressed = false; window.__kol = []; window.dispatchEvent(new Event('gamepaddisconnected')); });
  await bekle(400); g = await gor(); ok(g.every(v => v === 'visible'), '9c kol koptu: dokunmatik kontroller geri geldi ' + g);
  ok(!(await d()).paused, '9d geçişte oyun duraklamadı');
  await pg.screenshot({ path: process.env.SHOT_DIR ? path.join(process.env.SHOT_DIR, 'tank-' + ad + '.png') : '/dev/null' }).catch(() => {});
  ok(!hatalar.length, 'sayfa hatası yok ' + hatalar.join(' | '));
  await ctx.close();
}
await br.close();
console.log(hata ? 'BAŞARISIZ: ' + hata : 'TÜM TESTLER GEÇTİ'); process.exit(hata ? 1 : 0);
