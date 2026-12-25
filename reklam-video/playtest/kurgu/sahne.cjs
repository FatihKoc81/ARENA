const O = require('./ortak.cjs');
const { createCanvas, W, H, PI, R, EKIP, kis, ara, oran, E, kose, rgba, rast, font, golge, zemin, grenle, baslik, yazi, logo, ikon, telefon, dokunus, perde } = O;
const L = {
  tr: { hazir: [['Uygulaman'], ['hazır.']], ust: 'Google Play önce', ustB: [['Ama'], ['Google', 'Play', 'önce']], url: 'playtest.apexai.com.tr', urlP: 68, oniki: [['12', { renk: R.mercan }], 'testçi', 'istiyor.'], gun: [['Hem', 'de', ['14', { renk: R.mercan }], 'gün'], ['boyunca.']], not: 'Yeni kişisel geliştirici hesapları için Google Play şartı',
    soru: [['12', 'kişiyi', 'nereden'], ['bulacaksın?']], takas: 'Testçini takasla bul', sen: [['Sen', 'onunkini', 'test', 'et,'], ['o', 'da', 'seninkini.']], ben: 'Sen', o: 'Mert', benU: 'Rota Defteri', oU: 'Su Vakti', test: 'Test ediliyor',
    pazar: [['Pazardan', 'bir'], ['uygulama', 'seç,']], iste: [[['takas iste.', { hap: R.mor, renk: '#fff' }]]], gonder: 'Takas isteğin gönderildi.', gor: [['Kim', 'hangi', 'gün'], ['test', 'etmiş,']], gungun: [[['gün', { renk: R.mercan }], ['gün', { renk: R.mercan }], 'gör.']], gunad: 'gün', s1: 'Sen', s2: 'Mert', g1: '1. gün', g14: '14. gün', tamam: 'Takas tamam',
    vakit: [['Takasa', 'vaktin'], ['yok', 'mu?']], ekip: [['Hazır', 'ekip'], ['iste.']], testci: 'testçi', cta: [['İlk', 'takasını'], ['bugün', 'başlat']], hap: ['Ücretsiz', 'Android 8 ve üstü'], dip: ["PlayTest, Google'a ait değildir. Ekranlardaki uygulamalar örnektir."] },
  en: { hazir: [['Your', 'app'], ['is', 'ready.']], ust: 'But first, Google Play wants', ustB: [['But', 'first,'], ['Google', 'Play', 'wants']], url: 'playtest.apexai.com.tr/en', urlP: 63, oniki: [['12', { renk: R.mercan }], 'testers', ''], gun: [['for', ['14', { renk: R.mercan }], 'days'], ['straight.']], not: 'A Google Play rule for new personal developer accounts',
    soru: [['Where', 'do', 'you', 'find'], ['12', 'people?']], takas: 'Swap your way to 12 testers', sen: [['You', 'test', 'theirs,'], ['they', 'test', 'yours.']], ben: 'You', o: 'Mert', benU: 'Rota Defteri', oU: 'Su Vakti', test: 'Testing',
    pazar: [['Pick', 'an', 'app'], ['from', 'the', 'market,']], iste: [[['ask for a swap.', { hap: R.mor, renk: '#fff' }]]], gonder: 'Swap request sent', gor: [['See', 'who', 'tested,']], gungun: [[['day', { renk: R.mercan }], ['by', { renk: R.mercan }], ['day.', { renk: R.mercan }]]], gunad: 'days', s1: 'You', s2: 'Mert', g1: 'Day 1', g14: 'Day 14', tamam: 'Swap complete',
    vakit: [['No', 'time'], ['to', 'swap?']], ekip: [['Ask', 'for', 'a'], ['ready-made', 'team.']], testci: 'testers', cta: [['Start', 'your', 'first'], ['swap', 'today']], hap: ['Free', 'Android 8 or later'], dip: ['The app itself is in Turkish for now. Apps shown are examples.', 'PlayTest is not affiliated with Google.'] },
};
let S; const kesit = {};
async function hazirla(dizin) {
  S = await O.hazirla(Object.fromEntries(['ana', 'pazar', 'gorev', 'ekip'].map(k => [k, `${dizin}/${k}.png`])));
  const B = await O.loadImage(`${dizin}/pazar-buyuk.png`), c = createCanvas(743, 475), x = c.getContext('2d'); kose(x, 0, 0, 743, 475, 72); x.clip(); x.drawImage(B, 57, 664, 743, 475, 0, 0, 743, 475); kesit.bahce = c;
}
const slot = (cx, cy, r, i, don = 0) => { const a = (i * 30 - 90) * PI / 180 + don; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
// ---- 1: sorun (koyu)
function sorun(x, t, z, d) {
  zemin(x, t, '#140b2b', [[R.mor, .55, 300, 760, 900, .5, 0], [R.mercan, .2, 900, 1500, 760, .42, 2], ['#2b1d72', .8, 900, 300, 800, .37, 4]], { n: 26, a: .32 });
  const tO = z.oniki, tG = z.ondort, tS = z.soru, cik = z.takas - .28;
  baslik(x, t, d.hazir, { y: 372, t0: z.hazir - .05, t1: tO - .2, p: 142 });
  baslik(x, t, d.ustB, { y: 372, t0: tO - .04, t1: z.oniki12 - .24, p: 128 });
  { const u = E.cik(oran(t, z.oniki12 - .1, z.oniki12 + .2)) * (1 - oran(t, tG - .2, tG - .06)); if (u > 0) { x.save(); x.globalAlpha = u; yazi(x, d.ust, W / 2, 318, 58, 6, '#cfc4f2'); x.restore(); } }
  const on = d.oniki.filter(Boolean);
  baslik(x, t, [on], { y: 452, t0: z.oniki12 - .06, t1: tG - .2, p: 128 });
  baslik(x, t, d.gun, { y: 330, t0: tG - .03, t1: tS - .2, p: 128 });
  baslik(x, t, d.soru, { y: 330, t0: tS, t1: cik, p: 122 });
  // halka ve uygulama simgesi
  const topla = E.gir(oran(t, cik - .1, z.takas + .02)), yk = E.io(oran(t, tG - .15, tG + .45)), cy = ara(1050, 960, yk), rad = ara(352, 316, yk) * (1 - topla), don = .05 * Math.sin(t * .7) + (t > tS ? .5 * E.io(oran(t, tS, cik)) : 0) + topla * 2.4;
  if (t > tO) { x.save(); x.globalAlpha = .5 * oran(t, z.oniki12, z.oniki12 + .6) * (1 - topla); x.strokeStyle = R.gece3; x.lineWidth = 4; x.beginPath(); x.arc(W / 2, cy, rad, 0, 7); x.stroke(); x.restore(); }
  const g0 = E.yay(t - z.hazir + .02, 11, .55), nab = 1 + .02 * Math.sin(t * 3.1), ib = ara(300, 268, yk) * g0 * nab * ara(1, .3, topla);
  if (g0 > .01) { const gl = x.createRadialGradient(W / 2, cy, 0, W / 2, cy, 470); gl.addColorStop(0, rgba('#2fbf92', .42 * kis(g0))); gl.addColorStop(1, rgba('#2fbf92', 0)); x.fillStyle = gl; x.fillRect(0, cy - 480, W, 960); ikon(x, 'rota', W / 2, cy + (1 - kis(g0)) * 200, Math.max(1, ib), (1 - g0) * -.5, .55); }
  for (let i = 0; i < 12; i++) {
    const s0 = t - (z.oniki12 + i * .058), v = E.yay(s0, 16, .5); if (s0 <= 0) continue; const [px, py] = slot(W / 2, cy, rad, i, don), q = kis((t - tS - .1 - i * .05) / .3), r = ara(58, 26, topla) * v;
    x.save(); x.translate(px, py); if (topla < .5) { x.setLineDash([15, 12]); x.lineDashOffset = -t * 22; x.strokeStyle = q > .5 ? EKIP[i] : R.mercan; x.lineWidth = 6; x.fillStyle = 'rgba(27,17,54,.92)'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.stroke(); x.setLineDash([]); const w = Math.abs(Math.cos(q * PI)); x.scale(Math.max(.02, w), 1); const o = v * (1 + .1 * Math.sin(t * 9 + i) * q); x.scale(o, o); if (q > .5) yazi(x, '?', 0, 22, 62, 8, EKIP[i]); else { x.strokeStyle = R.mercan; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(-17, 0); x.lineTo(17, 0); x.moveTo(0, -17); x.lineTo(0, 17); x.stroke(); } } else { x.fillStyle = EKIP[i]; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); } x.restore();
  }
  // 14 gün
  const gy = 1442, gw = 62, ga = 7, gx = (W - 14 * gw - 13 * ga) / 2, gc = E.gir(oran(t, tS - .05, tS + .3));
  if (t > tG - .1 && gc < 1) for (let i = 0; i < 14; i++) { const v = E.yay(t - z.ondort14 - i * .05 + .12, 17, .55); if (v <= 0) continue; x.save(); x.globalAlpha = 1 - gc; x.translate(gx + i * (gw + ga) + gw / 2, gy + gc * 120); x.scale(v, v); x.fillStyle = i % 2 ? '#6a43f0' : R.mor; kose(x, -gw / 2, -gw / 2, gw, gw, 19); x.fill(); yazi(x, String(i + 1), 0, 11, 30, 8, '#fff'); x.restore(); }
  const nt = oran(t, z.oniki12 + .5, z.oniki12 + .9) * (1 - oran(t, tS - .1, tS + .1)); if (nt > 0) { x.save(); x.globalAlpha = nt; yazi(x, d.not, W / 2, 1558, 32, 6, '#b7aadf', 'center', -.01); x.restore(); }
}
// ---- 2: logo ve takas (mor)
function miniTel(x, cx, cy, o, ry, rz, ad, kendi, gelen, t, dolu, d, renk) { // iki geliştiricinin telefonu
  telefon(x, { cx, cy, o, ry, rz, isik: .1, golgeA: .55, ekran: y => {
    y.fillStyle = R.zemin; y.fillRect(0, 0, 720, 1600); y.fillStyle = renk; y.beginPath(); y.roundRect(0, -80, 720, 560, 90); y.fill();
    y.fillStyle = 'rgba(255,255,255,.95)'; y.beginPath(); y.arc(360, 200, 92, 0, 7); y.fill(); yazi(y, ad[0], 360, 232, 96, 8, R.gece); yazi(y, ad, 360, 394, 78, 8, R.gece);
    y.fillStyle = '#fff'; kose(y, 50, 540, 620, 900, 76); y.fill(); y.setLineDash([26, 22]); y.strokeStyle = dolu > 0 ? 'rgba(0,0,0,0)' : '#cbbff0'; y.lineWidth = 9; kose(y, 180, 640, 360, 360, 98); y.stroke(); y.setLineDash([]);
    if (dolu > 0) { const v = E.yay(dolu, 15, .5); y.save(); y.translate(360, 820); y.scale(ara(.8, 1, v), ara(.8, 1, v)); y.drawImage(O.simge[gelen], -180, -180, 360, 360); y.restore();
      const w = E.cik5(oran(dolu, .1, .45)); y.save(); y.globalAlpha = w; y.fillStyle = '#e3f5ec'; kose(y, 100, 1110, 520, 128, 64); y.fill(); font(y, 8, 58, -.03); const g = y.measureText(d.test).width; yazi(y, d.test, 360 + 34, 1194, 58, 8, R.yesil); y.strokeStyle = R.yesil; y.lineWidth = 12; y.lineCap = y.lineJoin = 'round'; y.beginPath(); const ox = 360 + 34 - g / 2 - 62; y.moveTo(ox, 1174); y.lineTo(ox + 15, 1189); y.lineTo(ox + 42, 1158); y.stroke(); y.restore();
      for (let i = 0; i < 14; i++) { const k = i < Math.floor(oran(dolu, .35, 1.3) * 14.99); y.fillStyle = k ? R.mor : '#e6e0f5'; kose(y, 104 + (i % 7) * 74, 1290 + (i / 7 | 0) * 70, 62, 56, 18); y.fill(); } }
  } });
}
function takas(x, t, z, d) {
  const t0 = z.takas - .05, tS = z.sen, tO = z.oda;
  zemin(x, t, '#5229de', [['#8b5cff', .8, 250, 500, 850, .5, 1], [R.mercan, .38, 960, 1650, 800, .4, 3], ['#2a12a0', .8, 900, 200, 800, .37, 5]], { n: 30, a: .34, r: 15 });
  const yk = E.io(oran(t, tS - .5, tS - .02)), lx = W / 2, ly = ara(800, -260, yk);
  if (yk < 1) {
    const v = E.yay(t - t0, 12, .52); for (let i = 0; i < 2; i++) { const p = oran(t, t0 + .05 + i * .1, t0 + .8 + i * .1); if (p > 0 && p < 1) { x.strokeStyle = `rgba(255,255,255,${.4 * (1 - p)})`; x.lineWidth = 26 * (1 - p); x.beginPath(); x.arc(lx, ly, 190 + 640 * E.cik(p), 0, 7); x.stroke(); } }
    logo(x, lx, ly, 430 * Math.max(.01, v), i => E.yay(t - t0 - .08 - i * .03, 16, .5), E.io(oran(t, t0 + .32, t0 + .68)), (1 - E.cik(oran(t, t0, t0 + .9))) * -1.6);
    const q = E.yay(t - t0 - .16, 14, .7); x.save(); x.globalAlpha = kis(oran(t, t0 + .12, t0 + .3)); yazi(x, 'PlayTest', W / 2, ly + 430 + (1 - q) * 90, 190, 8, '#fff', 'center', -.045); x.restore();
    x.save(); x.globalAlpha = E.cik(oran(t, t0 + .45, t0 + .75)); yazi(x, d.takas, W / 2, ly + 524, 60, 7, '#e2d8ff'); x.restore();
  }
  if (t > tS - .4) {
    baslik(x, t, d.sen, { y: 352, t0: tS - .03, p: 108, adim: .07 });
    const a = E.yay(t - tS + .3, 9, .78), sal = Math.sin(t * 1.3) * 10, cy = 1130, uc1 = E.io(oran(t, tS + .25, tS + .95)), uc2 = E.io(oran(t, tO + .05, tO + .75));
    miniTel(x, ara(-340, 292, a), cy + sal, .59, -.34, -.045, d.ben, 'rota', 'su', t, t - (tS + .93), d, '#ffd36b');
    miniTel(x, ara(W + 340, W - 292, a), cy - sal, .59, .34, .045, d.o, 'su', 'rota', t, t - (tO + .73), d, '#8fe0c0');
    const yol = (p, a0, b0, h) => [ara(a0[0], b0[0], p), ara(a0[1], b0[1], p) - Math.sin(p * PI) * h];
    const sag = [ara(W + 340, W - 292, a), 1142 - sal], sl = [ara(-340, 292, a), 1142 + sal], orta = [W / 2, 905 + sal * 1.5];
    if (uc2 < 1) { const [ox, oy] = yol(uc1, sl, orta, 120), [px, py] = uc2 > 0 ? yol(uc2, orta, sag, 210) : [ox, oy], b = 206 * (1 + .22 * uc1 * (1 - uc2)); ikon(x, 'rota', px, py, b, -.1 * uc1 * (1 - uc2) + Math.sin(uc2 * PI) * .3, .25 + .3 * uc1); }
    if (uc1 < 1) { const [px, py] = yol(uc1, sag, sl, 330); ikon(x, 'su', px, py, 206 * (1 + .25 * Math.sin(uc1 * PI)), -Math.sin(uc1 * PI) * .4, .25 + .3 * Math.sin(uc1 * PI)); }
  }
}
// ---- 3: pazar (açık lavanta)
const ekr = (im, kay = 0) => y => { y.drawImage(im, 0, kay); };
function pazarZ(x, t) { zemin(x, t, '#e9e2ff', [['#ffffff', .95, 250, 350, 800, .4, 0], ['#c3b0ff', .75, 950, 1200, 850, .45, 2], ['#ffc9bd', .7, 100, 1700, 760, .5, 4]], { n: 24, a: .55, r: 17 }); }
function gorevZ(x, t) { zemin(x, t, '#170d31', [[R.mor, .62, 850, 700, 900, .45, 1], ['#ff6f52', .24, 150, 1550, 760, .5, 3]], { n: 26, a: .32 }); }
function ekipZ(x, t) { zemin(x, t, '#ff6f52', [['#ffb08c', .75, 250, 400, 850, .4, 1], ['#e2408a', .45, 950, 1700, 850, .45, 3]], { n: 26, a: .5, r: 16 }); }
// aynı telefon üç sahne boyunca döner; ekran tam yandayken değişir
function ortakTel(x, t, z) {
  const tP = z.pazar - .35, tG = z.gun - .3, tE = z.vakit - .3, gir = E.yay(t - tP, 8.5, .74), sal = Math.sin(t * .9);
  const don = (a, s) => E.io(oran(t, a, a + s)); let ry = -.42 + .1 * E.cik(oran(t, tP, z.iste)) + .035 * sal, im = S.pazar, d1 = don(tG, .62), d2 = don(tE, .62);
  if (d1 > 0) { const a = d1 * PI; if (d1 < .5) ry = ara(ry, -PI / 2, E.gir(d1 * 2)); else { im = S.gorev; ry = ara(PI / 2, .4 + .035 * sal, E.cik((d1 - .5) * 2)); } }
  if (d2 > 0) { if (d2 < .5) ry = ara(.4 + .035 * sal, PI / 2, E.gir(d2 * 2)); else { im = S.ekip; ry = ara(-PI / 2, -.36 + .035 * sal, E.cik((d2 - .5) * 2)); } }
  const c = E.gir(oran(t, z.ucretsiz - .4, z.ucretsiz)), basla = t - z.iste - .28, bas2 = t - z.ekip - .25;
  telefon(x, { cx: W / 2 + 6 * sal + (d2 > 0 ? 0 : 0), cy: ara(2800, 1440 - 70 * E.io(oran(t, z.ekip - .3, z.ekip + .3)), gir) + c * 1500, o: .93, ry, rz: .028 * Math.cos(ry) * (d1 > 0 && d2 <= 0 ? 1 : -1), ekran: y => { ekr(im)(y);
    if (im === S.ekip && bas2 > 0) { const p = bas2 < .16 ? bas2 / .16 : 1 - oran(bas2, .16, .4); y.fillStyle = `rgba(120,20,0,${.22 * p})`; kose(y, 68, 623, 583, 93, 28); y.fill(); } } });
}
function pazar(x, t, z, d) {
  const cik = z.gun - .3, kn = z.iste, v = E.yay(t - kn + .5, 10, .66), c = E.gir(oran(t, cik - .18, cik + .12));
  baslik(x, t, d.pazar, { y: 330, t0: z.pazar - .05, t1: z.gun - .4, renk: R.gece, p: 112, sa: 1.06 });
  baslik(x, t, d.iste, { y: 330 + 2 * 112 * 1.09 + 4, t0: kn - .05, t1: z.gun - .4, renk: '#fff', p: 104 });
  if (v > .001 && c < 1) { const o = ara(.62, 1.16, v) * (1 - .2 * c), w = 743 * o, h = 475 * o, bas = t - kn - .28, it = bas > 0 && bas < .3 ? 1 - .035 * Math.sin(oran(bas, 0, .3) * PI) : 1; x.save(); x.globalAlpha = kis(v * 6) * (1 - kis(c * 2 - 1)); x.translate(ara(400, 540, v) - c * 900, ara(1130, 1160, v) + Math.sin(t * 1.4) * 8); x.rotate(ara(-.02, -.035, v)); x.scale(it, it); golge(x, -w / 2, -h / 2 + 34, w, h, .55, 1.3); x.drawImage(kesit.bahce, -w / 2, -h / 2, w, h);
    const bxx = ((532 + 779) / 2 - 57) * o - w / 2, byy = ((957 + 1073) / 2 - 664) * o - h / 2; dokunus(x, bxx, byy, bas); x.restore(); }
  const s = t - kn - .62, b = E.yay(s, 13, .62); if (s > 0) { x.save(); x.globalAlpha = kis(b * 3); font(x, 7, 46, -.02); const gw = x.measureText(d.gonder).width + 190; x.translate(W / 2 - c * 900, 1508 + (1 - b) * 90); golge(x, -gw / 2, -44, gw, 112, .4); x.fillStyle = R.gece; kose(x, -gw / 2, -56, gw, 112, 56); x.fill(); x.fillStyle = '#35c48d'; x.beginPath(); x.arc(-gw / 2 + 62, 0, 30, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-gw / 2 + 49, 1); x.lineTo(-gw / 2 + 58, 11); x.lineTo(-gw / 2 + 76, -10); x.stroke(); yazi(x, d.gonder, 36, 16, 46, 7, '#fff'); x.restore(); }
}
// ---- 4: gün gün (koyu)
function gunler(x, t, z, d) {
  const t0 = z.gun, cik = z.vakit - .36, c = E.gir(oran(t, cik - .18, cik + .12)); baslik(x, t, d.gor, { y: 330, t0: t0 - .02, t1: cik, p: 116, sa: 1.06 }); baslik(x, t, d.gungun, { y: 330 + d.gor.length * 116 * 1.08, t0: z.gungun - .05, t1: cik, p: 116 });
  const v = E.yay(t - t0 - .3, 10, .68); if (v <= .001 || c >= 1) return; const bit = Math.min(cik - .5, t0 + 3.4), p = oran(t, t0 + .75, bit), n = p * 14, w = 976, h = 520;
  x.save(); x.globalAlpha = kis(v * 6); x.translate(W / 2 + c * 1150, ara(1240, 1170, v) + Math.sin(t * 1.3) * 7); x.rotate(ara(.05, .018, v)); x.scale(ara(.7, 1, v), ara(.7, 1, v)); golge(x, -w / 2, -h / 2 + 36, w, h, .7, 1.3); x.fillStyle = '#fff'; kose(x, -w / 2, -h / 2, w, h, 66); x.fill();
  x.drawImage(O.simge.su, -w / 2 + 46, -h / 2 + 44, 132, 132); yazi(x, 'Su Vakti', -w / 2 + 210, -h / 2 + 102, 54, 8, R.yazi, 'left'); const tm = E.yay(t - bit - .02, 14, .55);
  const et = tm > 0 ? d.tamam : `${Math.max(1, Math.min(14, Math.ceil(n)))}. `; if (tm > 0) { font(x, 7, 36); const gw = x.measureText(d.tamam).width + 96; x.save(); x.translate(-w / 2 + 210 + gw / 2, -h / 2 + 150); x.scale(tm, tm); x.fillStyle = '#e3f5ec'; kose(x, -gw / 2, -30, gw, 60, 30); x.fill(); x.strokeStyle = R.yesil; x.lineWidth = 6; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-gw / 2 + 24, 1); x.lineTo(-gw / 2 + 33, 10); x.lineTo(-gw / 2 + 50, -9); x.stroke(); yazi(x, d.tamam, 26, 13, 36, 7, R.yesil); x.restore(); }
  else yazi(x, 'PlayTest', -w / 2 + 210, -h / 2 + 158, 38, 6, R.soluk, 'left');
  const sy = String(Math.max(1, Math.min(14, Math.floor(n + .999)))); font(x, 8, 118, -.05); const nw = x.measureText(sy).width; font(x, 8, 58); const kw = x.measureText('/14').width; yazi(x, sy, w / 2 - 50 - kw - nw - 6, -h / 2 + 150, 118, 8, R.gece, 'left', -.05); yazi(x, '/14', w / 2 - 50 - kw, -h / 2 + 150, 58, 8, '#9c8ccb', 'left');
  const hx = -w / 2 + 178, hw = 47, ha = 6.5; for (let r = 0; r < 2; r++) { const yy = -h / 2 + 246 + r * 92; yazi(x, r ? d.s2 : d.s1, -w / 2 + 48, yy + 40, 40, 7, R.soluk, 'left'); for (let i = 0; i < 14; i++) { const g = n - i - r * .35, q = g > 0 ? E.yay(g * (bit - t0 - .75) / 14, 20, .45) : 0; x.fillStyle = '#ebe7f5'; kose(x, hx + i * (hw + ha), yy, hw, 60, 16); x.fill(); if (q > 0) { x.save(); x.translate(hx + i * (hw + ha) + hw / 2, yy + 30); x.scale(q, q); x.fillStyle = r ? '#a68ff8' : R.mor; kose(x, -hw / 2, -30, hw, 60, 16); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(-10, 1); x.lineTo(-3, 8); x.lineTo(11, -8); x.stroke(); x.restore(); } } }
  yazi(x, d.g1, hx, h / 2 - 42, 34, 6, R.soluk, 'left'); yazi(x, d.g14, hx + 14 * hw + 13 * ha, h / 2 - 42, 34, 6, R.soluk, 'right'); x.restore();
}
// ---- 5: hazır ekip (mercan)
function hazirEkip(x, t, z, d) {
  const cik = z.ucretsiz - .34, c = E.gir(oran(t, cik - .05, cik + .1)); baslik(x, t, d.vakit, { y: 344, t0: z.vakit - .02, t1: z.ekip - .17, renk: '#2a0b04', p: 128 }); baslik(x, t, d.ekip, { y: 344, t0: z.ekip + .04, t1: cik, renk: '#fff', p: 138 });
  const v = E.yay(t - z.vakit - .35, 10, .62); if (v <= .001) return; const cy = 1160 + Math.sin(t * 1.3) * 8, rr = 318; x.save(); x.globalAlpha = kis(v * 6); x.translate(W / 2, cy); const o = ara(.6, 1, v) * (1 - .0 * c); x.scale(o, o); const wd = 860; golge(x, -wd / 2, -wd / 2 + 40, wd, wd, .5 * (1 - c), 1.3); x.save(); x.globalAlpha *= 1 - c; const g = x.createLinearGradient(0, -430, 0, 430); g.addColorStop(0, '#271a4e'); g.addColorStop(1, '#170d31'); x.fillStyle = g; kose(x, -wd / 2, -wd / 2, wd, wd, 120); x.fill(); x.restore();
  const ta = z.ekip + .1, dol = i => t - ta - i * .06, n = Math.max(0, Math.min(12, Math.floor((t - ta) / .06) + 1)); const don = .04 * Math.sin(t) + (c > 0 ? c * 1.6 : 0);
  x.save(); x.globalAlpha *= 1 - c; ikon(x, 'rota', 0, -34, 250 * (1 + .05 * Math.sin(kis((t - ta - .85) / .4) * PI)), 0, .4); yazi(x, `${n}/12`, 0, 176, 76, 8, '#fff', 'center', -.04); x.restore();
  const hrf = 'DEMZCASKBNRT'; for (let i = 0; i < 12; i++) { const [px, py] = slot(0, 0, ara(rr, 0, 0), i, don), q = E.yay(dol(i), 17, .48); x.save(); x.translate(px, py); if (q <= 0) { x.setLineDash([14, 11]); x.lineDashOffset = -t * 20; x.strokeStyle = 'rgba(255,111,82,.9)'; x.lineWidth = 5.5; x.beginPath(); x.arc(0, 0, 52, 0, 7); x.stroke(); } else { x.scale(q, q); x.fillStyle = EKIP[i]; x.beginPath(); x.arc(0, 0, 60, 0, 7); x.fill(); yazi(x, hrf[i], 0, 19, 54, 8, R.gece, 'center', 0); } x.restore(); }
  x.restore();
}
// ---- 6: kapanış
function kapanis(x, t, z, d) {
  const t0 = z.ucretsiz - .22; zemin(x, t, '#1b1040', [[R.mor, .85, 540, 620, 980, .4, 0], [R.mercan, .42, 950, 1700, 850, .45, 2], ['#2fbf92', .2, 60, 1500, 700, .4, 4]], { n: 30, a: .24, r: 14 });
  const v = E.yay(t - t0, 11, .55), ly = 470; for (let i = 0; i < 12; i++) { const s = E.yay(t - t0 - .1 - i * .03, 12, .6), [px, py] = slot(W / 2, ly, ara(900, 292, kis(s * .5 + .5 * s)), i, t * .22 - (1 - s) * 1.2); if (s <= 0) continue; x.globalAlpha = kis(s); x.fillStyle = EKIP[i]; x.beginPath(); x.arc(px, py, 21 + 3 * Math.sin(t * 2.4 + i * .9), 0, 7); x.fill(); x.globalAlpha = 1; }
  logo(x, W / 2, ly, 350 * Math.max(.01, v), i => E.yay(t - t0 - .12 - i * .025, 16, .5), E.io(oran(t, t0 + .3, t0 + .65)));
  const q = E.yay(t - t0 - .15, 13, .7); x.save(); x.globalAlpha = oran(t, t0 + .1, t0 + .3); yazi(x, 'PlayTest', W / 2, 946 + (1 - q) * 80, 172, 8, '#fff', 'center', -.045); x.restore();
  { let gx = 0; const g = d.hap.map(s => { font(x, 7, 40, -.02); return x.measureText(s).width + 68; }), top = g.reduce((a, b) => a + b, 0) + 20 * (g.length - 1); d.hap.forEach((s, i) => { const v2 = E.yay(t - t0 - .4 - i * .12, 14, .6); const cx = W / 2 - top / 2 + gx + g[i] / 2; gx += g[i] + 20; if (v2 <= 0) return; x.save(); x.translate(cx, 1040); x.scale(v2, v2); x.fillStyle = i ? 'rgba(255,255,255,.14)' : '#8fe0c0'; kose(x, -g[i] / 2, -38, g[i], 76, 38); x.fill(); yazi(x, s, 0, 14, 40, 7, i ? '#fff' : R.gece); x.restore(); }); }
  baslik(x, t, d.cta, { y: 1212, t0: Math.min(z.basla, z.son - 1.7) - .05, p: 98, sa: 1.08 });
  const u = E.yay(t - z.adres + .05, 12, .6); if (u > 0) { const nb = 1 + .018 * Math.sin((t - z.adres) * 5) * (t > z.basla ? 1 : .5); x.save(); x.globalAlpha = kis(u * 1.5); x.translate(W / 2, 1436 + (1 - u) * 120); x.scale(u * nb, u * nb); const gw = 850; golge(x, -gw / 2, -50, gw, 140, .5, 1.1); x.fillStyle = '#fff'; kose(x, -gw / 2, -70, gw, 140, 70); x.fill(); yazi(x, d.url, 0, 22, d.urlP, 8, R.mor, 'center', -.035); const p = ((t - z.adres) % 1.9) / .8; if (p > 0 && p < 1) { x.save(); kose(x, -gw / 2, -70, gw, 140, 70); x.clip(); const sx = ara(-gw / 2 - 160, gw / 2 + 160, p), g = x.createLinearGradient(sx - 110, 0, sx + 110, 60); g.addColorStop(0, 'rgba(185,166,255,0)'); g.addColorStop(.5, 'rgba(185,166,255,.45)'); g.addColorStop(1, 'rgba(185,166,255,0)'); x.fillStyle = g; x.fillRect(-gw / 2, -70, gw, 140); x.restore(); } x.restore(); }
  x.save(); x.globalAlpha = oran(t, t0 + .7, t0 + 1.1); d.dip.forEach((s, i) => yazi(x, s, W / 2, 1604 + i * 46, 32, 6, '#c9bfe6', 'center', -.005)); x.restore();
}
function kare(x, t, k, z, dil) {
  const d = L[dil]; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  const pT = E.io(oran(t, z.takas - .12, z.takas + .42)), pP = E.io(oran(t, z.pazar - .42, z.pazar + .16)), pG = E.io(oran(t, z.gun - .3, z.gun + .28)), pE = E.io(oran(t, z.vakit - .3, z.vakit + .28)), pK = E.io(oran(t, z.ucretsiz - .32, z.ucretsiz + .26));
  if (pT < 1) sorun(x, t, z, d); if (pP < 1) perde(x, pT, W / 2, 960, () => takas(x, t, z, d));
  if (pP > 0 && pK < 1) { if (pG < 1) perde(x, pP, W / 2, 1900, () => pazarZ(x, t)); if (pE < 1) perde(x, pG, 1000, 1000, () => gorevZ(x, t)); perde(x, pE, 80, 1000, () => ekipZ(x, t)); ortakTel(x, t, z);
    if (t < z.gun + .3) pazar(x, t, z, d); if (t > z.gun - .1 && t < z.vakit + .3) gunler(x, t, z, d); if (t > z.vakit - .1) hazirEkip(x, t, z, d); }
  perde(x, pK, W / 2, 1150, () => kapanis(x, t, z, d));
  if (process.env.GREN) grenle(x, k); if (t < .12) { x.fillStyle = `rgba(20,11,43,${1 - t / .12})`; x.fillRect(0, 0, W, H); }
}
module.exports = { hazirla, kare };
