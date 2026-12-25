// node kare.cjs <dil> <zaman.json> <ilk> <son> [adım] : ham RGBA'yı stdout'a yazar; PNG=klasör verilirse seçilen saniyeleri PNG yazar
const fs = require('fs'); const { createCanvas, W, H } = require('./ortak.cjs'); const S = require('./sahne.cjs');
(async () => { const [, , dil, zf, a, b] = process.argv; const z = JSON.parse(fs.readFileSync(zf)); await S.hazirla(process.env.VARLIK || '/home/user/is/varlik'); const c = createCanvas(W, H), x = c.getContext('2d');
  if (process.env.PNG) { for (const s of a.split(',')) { S.kare(x, +s, Math.round(s * 30), z, dil); fs.writeFileSync(`${process.env.PNG}/${dil}-${(+s).toFixed(2).padStart(5, '0')}.jpg`, c.toBuffer('image/jpeg', 90)); } return; }
  for (let k = +a; k < +b; k++) { S.kare(x, k / 30, k, z, dil); const d = Buffer.from(c.data().buffer.slice(0)); if (!process.stdout.write(d)) await new Promise(r => process.stdout.once('drain', r)); } })();
