// PlayTest reklamı: ortak çizim araçları (Skia, @napi-rs/canvas)
const { createCanvas, GlobalFonts, loadImage, ImageData } = require('/opt/node-tools/node_modules/@napi-rs/canvas');
const FD = process.env.YAZITIPI || '/home/claude/tokotype/PlusJakartaSans/fonts/ttf/';
for (const [w, a] of [['Medium', 'J5'], ['SemiBold', 'J6'], ['Bold', 'J7'], ['ExtraBold', 'J8']]) GlobalFonts.registerFromPath(FD + 'PlusJakartaSans-' + w + '.ttf', a);
const W = 1080, H = 1920, PI = Math.PI;
const R = { gece: '#1b1136', gece2: '#2b1d52', gece3: '#43327a', mor: '#5a31e8', acik: '#b9a6ff', morz: '#efeafe', mercan: '#ff6f52', zemin: '#f4f2f9', yazi: '#17112b', soluk: '#645f75', yesil: '#0b8a5c' };
const EKIP = ['#ffd36b', '#8fe0c0', '#ffb3a1', '#b9d4ff', '#f5b8da', '#ffe2b8', '#a9e6ec', '#d3c6ff', '#c5e8a4', '#ffc98a', '#ff9d86', '#b9a6ff'];
const kis = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ara = (a, b, t) => a + (b - a) * t;
const oran = (t, a, b) => kis((t - a) / (b - a));
const E = {
  cik: x => 1 - Math.pow(1 - kis(x), 3), cik5: x => 1 - Math.pow(1 - kis(x), 5), gir: x => Math.pow(kis(x), 3),
  io: x => { x = kis(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
  // sönümlü yay: z küçükse daha çok zıplar
  yay: (s, w = 13, z = .62) => { if (s <= 0) return 0; const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * s) * (Math.cos(d * s) + z * w / d * Math.sin(d * s)); },
};
const kose = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
const rast = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const font = (x, k, p, ls = -.03) => { x.font = `${p}px J${k}`; x.letterSpacing = (p * ls).toFixed(2) + 'px'; };
// bulanık gölge kalıbı
function golgeKalip(w, h, r, b, renk = '#0a0420') { const p = b * 3, c = createCanvas(w + 2 * p, h + 2 * p), x = c.getContext('2d'); x.shadowColor = renk; x.shadowBlur = b * 2; x.shadowOffsetX = 5000; x.fillStyle = renk; kose(x, p - 5000, p, w, h, r); x.fill(); return { c, p, w, h }; }
const G = golgeKalip(400, 400, 70, 40);
function golge(x, a, b, w, h, g = .35, yay = 1) { x.save(); x.globalAlpha *= g; const k = G.p / 400, px = w * k * yay, py = h * k * yay; x.drawImage(G.c, a - px, b - py, w + 2 * px, h + 2 * py); x.restore(); }
// sahne zemini: renk + yavaş dolanan ışık lekeleri + derinlikli nokta tozu
const zc = createCanvas(W / 4, H / 4), zx = zc.getContext('2d'); // yumuşak ışıklar çeyrek boyda çizilir, büyütülür
function zemin(x, t, renk, lekeler, toz = null) {
  zx.setTransform(.25, 0, 0, .25, 0, 0); zx.fillStyle = renk; zx.fillRect(0, 0, W, H);
  for (const [r, a, cx, cy, yc, hz, f] of lekeler) { const px = cx + 130 * Math.sin(t * hz + f), py = cy + 160 * Math.cos(t * hz * .8 + f * 1.7); const g = zx.createRadialGradient(px, py, 0, px, py, yc); g.addColorStop(0, rgba(r, a)); g.addColorStop(.5, rgba(r, a * .42)); g.addColorStop(1, rgba(r, 0)); zx.fillStyle = g; zx.fillRect(0, 0, W, H); }
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'low'; x.drawImage(zc, 0, 0, W, H); x.imageSmoothingQuality = 'high';
  if (toz) for (let i = 0; i < toz.n; i++) {
    const d = .35 + rast(i) * .9, bx = rast(i + 40) * 1240 - 80, by = ((rast(i + 80) * 2100 - t * 46 * d) % 2100 + 2100) % 2100 - 90, r = (toz.r || 13) * d, a = toz.a * (.5 + .5 * Math.sin(t * .9 + i));
    x.fillStyle = rgba(EKIP[i % 12], a); x.beginPath(); x.arc(bx + 24 * Math.sin(t * .5 + i), by, r, 0, 7); x.fill();
  }
}
let gren; function grenle(x, k, a = .05) { if (!gren) { gren = createCanvas(512, 512); const g = gren.getContext('2d'), d = g.createImageData(512, 512); for (let i = 0; i < 512 * 512; i++) { const v = (rast(i * .137 + 3) * 255) | 0; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); }
  x.save(); x.globalAlpha = a; x.globalCompositeOperation = 'overlay'; const ox = -(k * 173 % 512), oy = -(k * 271 % 512); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) x.drawImage(gren, ox + i * 512, oy + j * 512); x.restore(); }
// Kelime kelime yükselen başlık. satirlar: [[ 'kelime', {renk} ], ...]; t0'da başlar, t1'de çıkar
const olcuCtx = createCanvas(8, 8).getContext('2d');
function baslik(x, t, satirlar, o) {
  const { y, t0, t1 = 1e9, renk = '#fff', p = 104, sa = 1.08, k = 8, adim = .055, cx = W / 2, cikis = .15, ls = -.04, enG = 960 } = o; if (t < t0 - .01 || t > t1 + cikis) return;
  let boy = p; for (const s of satirlar) { font(olcuCtx, k, p, ls); const m = olcuCtx.measureText(s.map(w => Array.isArray(w) ? w[0] : w).join(' ')).width; boy = Math.min(boy, p * enG / m); }
  const c = E.gir(oran(t, t1, t1 + cikis)); x.save(); x.globalAlpha *= 1 - c; x.translate(0, -70 * c); let n = 0; x.textBaseline = 'alphabetic';
  satirlar.forEach((s, i) => { font(x, k, boy, ls); const kel = s.map(w => Array.isArray(w) ? w : [w, {}]), bos = boy * .25, gen = kel.map(w => x.measureText(w[0]).width), top = gen.reduce((a, b) => a + b, 0) + bos * (kel.length - 1); let px = cx - top / 2; const py = y + i * boy * sa;
    kel.forEach(([w, q], j) => { const s0 = t - t0 - n++ * adim, a = E.cik(s0 / .22), v = E.yay(s0, 15, .72); if (a > 0) { x.save(); x.globalAlpha *= a; x.translate(px + gen[j] / 2, py - boy * .35 + (1 - v) * boy * .75); x.rotate((1 - v) * .09); const o2 = ara(.86, 1, v); x.scale(o2, o2);
      if (q.hap) { const hz = E.cik5((s0 - .08) / .35); x.fillStyle = q.hap; kose(x, -gen[j] / 2 - boy * .16, -boy * .56, (gen[j] + boy * .32) * hz, boy * 1.13, boy * .28); x.fill(); }
      x.fillStyle = q.renk || renk; x.textAlign = 'left'; x.fillText(w, -gen[j] / 2, boy * .35); x.restore(); } px += gen[j] + bos; }); });
  x.restore();
}
function yazi(x, s, a, b, p, k, renk, hiza = 'center', ls = -.02) { font(x, k, p, ls); x.textAlign = hiza; x.textBaseline = 'alphabetic'; x.fillStyle = renk; x.fillText(s, a, b); }
// PlayTest logosu: koyu karo, 12 renkli nokta, onay işareti. nokta(i) her noktanın 0..1 gelişi, onay 0..1 çizimi
function logo(x, cx, cy, b, nokta = () => 1, onay = 1, don = 0, karo = 1) {
  x.save(); x.translate(cx, cy); const s = b / 142; x.scale(s, s);
  if (karo > 0) { x.save(); x.scale(karo, karo); golge(x, -71, -59, 142, 142, .5); const g = x.createLinearGradient(0, -71, 0, 71); g.addColorStop(0, '#2a1b55'); g.addColorStop(1, '#150c2c'); x.fillStyle = g; kose(x, -71, -71, 142, 142, 38); x.fill(); x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 1.4; x.stroke(); x.restore(); }
  for (let i = 0; i < 12; i++) { const v = nokta(i); if (v <= 0) continue; const a = (i * 30 - 90) * PI / 180 + don, r = 43; x.fillStyle = EKIP[i]; x.beginPath(); x.arc(r * Math.cos(a), r * Math.sin(a), 6.2 * v, 0, 7); x.fill(); }
  if (onay > 0) { x.beginPath(); const P = [[-17, 2], [-5, 14], [18, -10.5]], L1 = Math.hypot(12, 12), L2 = Math.hypot(23, 24.5), d = onay * (L1 + L2); x.moveTo(...P[0]); const a = Math.min(1, d / L1); x.lineTo(P[0][0] + 12 * a, P[0][1] + 12 * a); if (d > L1) { const b2 = (d - L1) / L2; x.lineTo(P[1][0] + 23 * b2, P[1][1] - 24.5 * b2); } x.strokeStyle = '#fff'; x.lineWidth = 10.5; x.lineCap = x.lineJoin = 'round'; x.stroke(); }
  x.restore();
}
// Örnek uygulama simgeleri (uygulama ekranlarındakilerin aynısı)
const CIZ = {
  su: ['#0e7fa8', '<path d="M50 20c14 18 21 28 21 39a21 21 0 0 1-42 0c0-11 7-21 21-39z" fill="#dff6ff"/><path d="M38 60a12 12 0 0 0 12 12" fill="none" stroke="#0e7fa8" stroke-width="5" stroke-linecap="round"/>'],
  rota: ['#17664f', '<path d="M26 72c0-18 48-10 48-30" fill="none" stroke="#c9f0df" stroke-width="6" stroke-dasharray="2 11" stroke-linecap="round"/><circle cx="26" cy="72" r="8" fill="#ffd36b"/><path d="M74 16a13 13 0 0 1 13 13c0 9-13 20-13 20S61 38 61 29a13 13 0 0 1 13-13z" fill="#fff"/>'],
};
const simge = {};
async function hazirla(ekranlar) {
  for (const k in CIZ) simge[k] = await loadImage(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 100 100"><rect width="100" height="100" rx="27" fill="${CIZ[k][0]}"/>${CIZ[k][1]}</svg>`));
  const S = {}; for (const k in ekranlar) S[k] = await loadImage(ekranlar[k]); return S;
}
function ikon(x, k, cx, cy, b, don = 0, g = .4) { x.save(); x.translate(cx, cy); x.rotate(don); if (g) golge(x, -b / 2, -b / 2 + b * .1, b, b, g); x.drawImage(simge[k], -b / 2, -b / 2, b, b); x.restore(); }
// ---- 3B telefon: yüz önce düz çizilir, sonra sütun sütun perspektifle bükülür
const TW = 760, TH = 1640, KN = 20, KR = 96; // yüz ölçüsü, çerçeve payı, köşe
const PAY = 3, yuz = createCanvas(TW + 2 * PAY, TH + 2 * PAY), yx = yuz.getContext('2d');
const buk = createCanvas(1500, 2300), bx = buk.getContext('2d');
const izdusum = (px, py, ry, o, d) => { const X = px * Math.cos(ry) * o, Z = px * Math.sin(ry) * o, s = d / (d + Z); return [X * s, py * o * s, s]; };
function konturYolu(x, ry, o, d, dz) { // yuvarlak köşeli dikdörtgenin izdüşümü; dz: arkaya kayma
  const w = TW / 2, h = TH / 2, r = KR, P = []; const kos = (cx, cy, a0) => { for (let i = 0; i <= 10; i++) { const a = a0 + i / 10 * PI / 2; P.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  kos(w - r, h - r, 0); kos(-w + r, h - r, PI / 2); kos(-w + r, -h + r, PI); kos(w - r, -h + r, 1.5 * PI);
  x.beginPath(); P.forEach(([a, b], i) => { const X = (a * Math.cos(ry) - dz * Math.sin(ry)) * o, Z = (a * Math.sin(ry) + dz * Math.cos(ry)) * o, s = d / (d + Z); i ? x.lineTo(X * s, b * o * s) : x.moveTo(X * s, b * o * s); }); x.closePath();
}
// ekran(x): 720x1600'lük ekranı çizer
function telefon(x, { cx, cy, o = 1, ry = 0, rz = 0, ekran, isik = .16, golgeA = .5 }) {
  if (Math.abs(Math.cos(ry)) < .02) return; const d = 2600;
  const q = Math.min(1, o * 1.06); yx.setTransform(1, 0, 0, 1, 0, 0); yx.clearRect(0, 0, TW + 2 * PAY, TH + 2 * PAY); yx.setTransform(q, 0, 0, q, PAY * q, PAY * q); yx.imageSmoothingQuality = 'high'; yx.save(); kose(yx, 0, 0, TW, TH, KR); yx.clip();
  yx.fillStyle = '#0c0719'; yx.fillRect(0, 0, TW, TH); yx.save(); kose(yx, KN, KN, TW - 2 * KN, TH - 2 * KN, KR - KN); yx.clip(); yx.translate(KN, KN); ekran(yx); yx.restore();
  yx.fillStyle = '#07040f'; yx.beginPath(); yx.arc(TW / 2, KN + 34, 13, 0, 7); yx.fill(); yx.fillStyle = 'rgba(90,110,190,.5)'; yx.beginPath(); yx.arc(TW / 2 - 3, KN + 31, 4, 0, 7); yx.fill();
  const sx = TW * (.5 - ry * 1.1), g = yx.createLinearGradient(sx - 520, 0, sx + 420, 700); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${isik})`); g.addColorStop(.52, `rgba(255,255,255,${isik * .25})`); g.addColorStop(1, 'rgba(255,255,255,0)'); yx.fillStyle = g; yx.fillRect(0, 0, TW, TH);
  kose(yx, 2, 2, TW - 4, TH - 4, KR - 2); const kg = yx.createLinearGradient(0, 0, TW, TH); kg.addColorStop(0, '#8d7fc4'); kg.addColorStop(.4, '#3b2d6b'); kg.addColorStop(.7, '#6a5aa6'); kg.addColorStop(1, '#2a1d52'); yx.strokeStyle = kg; yx.lineWidth = 7; yx.stroke(); yx.restore();
  // bük
  const M = 750, N = 1150, sol = izdusum(-TW / 2, 0, ry, o, d)[0], sag = izdusum(TW / 2, 0, ry, o, d)[0], x0 = Math.ceil(Math.min(sol, sag)), x1 = Math.floor(Math.max(sol, sag)), c = Math.cos(ry) * o, s = Math.sin(ry) * o;
  bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, 1500, 2300); bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = 'low'; bx.save(); bx.translate(M, N);
  const kal = 46; for (let i = kal; i >= 1; i -= 3) { konturYolu(bx, ry, o, d, i); const v = i / kal; bx.fillStyle = v > .8 ? '#1a1036' : v > .5 ? '#4a3b80' : v > .25 ? '#7a6bb5' : '#33265f'; bx.fill(); }
  bx.restore(); // yüz: çift doğrusal örneklemeyle elde bükülür (kenarlar saydam paydan yumuşar)
  const fw = Math.ceil((TW + 2 * PAY) * q), fh = Math.ceil((TH + 2 * PAY) * q), F = new Uint32Array(yx.getImageData(0, 0, fw, fh).data.buffer), bw = x1 - x0 + 4, hm = Math.ceil(TH * o * Math.max(d / (d - Math.abs(TW / 2 * s)), 1) / 2) + 3, bh = 2 * hm, D = new Uint32Array(bw * bh);
  for (let i = 0; i < bw; i++) { const p = x0 - 2 + i + .5, a = p / (c - p * s / d), sc = d / (d + a * s) * o, u = (a + TW / 2 + PAY) * q - .5; if (u < 0 || u >= fw - 1) continue; const u0 = u | 0, fu = (u - u0) * 256 | 0, gu = 256 - fu, dv = q / sc; let v = ((-hm + .5) / sc + TH / 2 + PAY) * q - .5;
    for (let j = 0, k = i; j < bh; j++, k += bw, v += dv) { if (v < 0 || v >= fh - 1) continue; const v0 = v | 0, fv = (v - v0) * 256 | 0, gv = 256 - fv, n = v0 * fw + u0, A = F[n], B = F[n + 1], Cc = F[n + fw], Dd = F[n + fw + 1]; if (A === B && B === Cc && Cc === Dd) { D[k] = A; continue; }
      const w0 = gu * gv, w1 = fu * gv, w2 = gu * fv, w3 = fu * fv, a0 = (A >>> 24) * w0, a1 = (B >>> 24) * w1, a2 = (Cc >>> 24) * w2, a3 = (Dd >>> 24) * w3, al = a0 + a1 + a2 + a3; if (al < 65536) continue;
      const kr = z => ((((A >>> z) & 255) * a0 + ((B >>> z) & 255) * a1 + ((Cc >>> z) & 255) * a2 + ((Dd >>> z) & 255) * a3) / al + .5) | 0; D[k] = (((al / 65536 + .5) | 0) << 24 | kr(16) << 16 | kr(8) << 8 | kr(0)) >>> 0; } }
  const on = createCanvas(bw, bh), ox = on.getContext('2d'); ox.putImageData(new ImageData(new Uint8ClampedArray(D.buffer), bw, bh), 0, 0);
  x.save(); x.translate(cx, cy); x.rotate(rz); if (golgeA) golge(x, x0 * 1.02, -TH * o * .46, (x1 - x0) * 1.02, TH * o, golgeA, 1.25); x.drawImage(buk, -M, -N); x.drawImage(on, x0 - 2, -hm); x.restore();
}
function dokunus(x, cx, cy, s, renk = '#17112b') { if (s < 0 || s > .75) return; const g = E.cik(s / .5); x.save(); x.strokeStyle = rgba(renk, .55 * (1 - g)); x.lineWidth = 9; x.beginPath(); x.arc(cx, cy, 34 + 105 * g, 0, 7); x.stroke(); const a = s < .12 ? s / .12 : 1 - oran(s, .3, .6); x.fillStyle = rgba(renk, .3 * a); x.beginPath(); x.arc(cx, cy, 46 - 8 * E.cik(s / .15), 0, 7); x.fill(); x.restore(); }
// yuvarlak perde: yeni sahneyi daire içinde açar
function perde(x, p, cx, cy, ciz) { if (p <= 0) return; if (p < 1) { x.save(); x.beginPath(); x.arc(cx, cy, p * 1720, 0, 7); x.clip(); ciz(); x.restore(); } else ciz(); }
module.exports = { createCanvas, loadImage, W, H, PI, R, EKIP, kis, ara, oran, E, kose, rgba, rast, font, golge, zemin, grenle, baslik, yazi, logo, ikon, simge, hazirla, telefon, dokunus, perde };
