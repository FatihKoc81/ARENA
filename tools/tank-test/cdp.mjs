// Sanal telefonda ARENA Tank Test: WebView'a DevTools ile bağlan, tank oyununu aç, ateş et, ekran görüntüsü al.
import fs from 'fs';
const OUT = process.argv[2]; const bekle = ms => new Promise(r => setTimeout(r, ms));
const list = await (await fetch('http://127.0.0.1:9222/json')).json();
fs.writeFileSync(OUT + '/sayfalar.json', JSON.stringify(list, null, 1));
const pg = list.find(p => p.type === 'page' && /^https?:\/\/localhost/.test(p.url)) || list.find(p => p.type === 'page' && !/doubleclick|googleads|googlesyndication/.test(p.url)) || list[0];
const ws = new WebSocket(pg.webSocketDebuggerUrl); let id = 0; const bek = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && bek[m.id]) { bek[m.id](m); delete bek[m.id] } };
await new Promise(r => ws.onopen = r);
const cmd = (method, params = {}) => new Promise(r => { const i = ++id; bek[i] = r; ws.send(JSON.stringify({ id: i, method, params })) });
const ev = async js => { const r = await cmd('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : JSON.stringify(r) };
const shot = async n => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); if (r.result) fs.writeFileSync(`${OUT}/${n}.png`, Buffer.from(r.result.data, 'base64')) };
const log = []; const L = (...a) => { log.push(a.join(' ')); console.log(...a) };
L('url', pg.url); L('tank', await ev('typeof window.ArenaTankBattleCity'));
L('ac', await ev("(window.ArenaTankBattleCity&&window.ArenaTankBattleCity.ac('tankBattleCity'),'ok')"));
await bekle(5000); await shot('02-tank-menu');
const IF = "document.querySelector('iframe[title=\"Tank Savaşı\"]')";
L('basla', await ev(`(()=>{let d=${IF}.contentDocument;let b=[...d.querySelectorAll('button')].find(b=>/TEK OYUNCU/.test(b.textContent));if(b){b.click();return 'ok'}return 'yok:'+d.body.innerText.slice(0,200)})()`));
await bekle(3200); await shot('03-oyun');
const tus = (tip, key) => ev(`(()=>{${IF}.contentDocument.dispatchEvent(new KeyboardEvent('${tip}',{key:'${key}',bubbles:true}));return 1})()`);
for (let i = 0; i < 3; i++) {
  await tus('keydown', ' '); await shot(`04-atis-${i}-a`); await shot(`04-atis-${i}-b`); await tus('keyup', ' ');
  await bekle(250); await shot(`04-atis-${i}-duman`);
  await tus('keydown', i % 2 ? 'ArrowRight' : 'ArrowLeft'); await bekle(700); await tus('keyup', i % 2 ? 'ArrowRight' : 'ArrowLeft');
}
await bekle(3000); await shot('05-dusmanlar');
L('hata', await ev(`(()=>{try{return ${IF}.contentWindow.__hata||'yok'}catch(e){return String(e)}})()`));
fs.writeFileSync(OUT + '/cdp-log.txt', log.join('\n')); process.exit(0);
