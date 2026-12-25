// Reklam seslendirmesi: isler.json içindeki her iş için Gemini TTS çağırır, sonra çıkan sesi Gemini'ye dinletip yazıya döktürür.
// Çıktı: cikti/<kimlik>.wav, cikti/rapor.json. Anahtar yalnız ortamdan gelir, hiçbir yere yazılmaz.
import fs from 'node:fs';
const K = process.env.GEMINI_API_KEY; if (!K) throw new Error('GEMINI_API_KEY yok');
const { model, dinleyici, metin, stil, isler } = JSON.parse(fs.readFileSync(new URL('isler.json', import.meta.url), 'utf8'));
const T = 'https://generativelanguage.googleapis.com/v1beta/';
const C = 'cikti'; fs.mkdirSync(C, { recursive: true });
const bekle = ms => new Promise(r => setTimeout(r, ms));
async function cagir(yol, govde) {
  for (let d = 0; ; d++) {
    const r = await fetch(T + yol, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': K }, body: JSON.stringify(govde) });
    const t = await r.text();
    if (r.ok) return JSON.parse(t);
    console.log(yol, r.status, t.slice(0, 500));
    if (d >= 3 || ![429, 500, 503].includes(r.status)) throw new Error('istek ' + r.status);
    await bekle(20000 * (d + 1));
  }
}
const enUzun = o => { let b = ''; const g = x => { if (typeof x === 'string') { if (x.length > b.length && /^[A-Za-z0-9+/=_-]+$/.test(x.slice(0, 400))) b = x; } else if (x && typeof x === 'object') Object.values(x).forEach(g); }; g(o); return b; };
function wav(pcm, hz = 24000) { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(hz, 24); h.writeUInt32LE(hz * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]); }
async function seslendir(i) {
  const text = i.metin || metin[i.dil], style = i.stil ?? stil[i.dil];
  const r = await cagir('interactions', { model: i.model || model, input: [{ type: 'user_input', content: [{ type: 'text', text, ...(style ? { annotations: [{ type: 'speech_metadata', style }] } : {}) }] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: i.ses }] } });
  let b = Buffer.from(enUzun(r), 'base64'); if (b.length < 20000) throw new Error('ses gelmedi: ' + JSON.stringify(r).slice(0, 400));
  if (b.subarray(0, 4).toString() !== 'RIFF') b = wav(b);
  fs.writeFileSync(`${C}/${i.id}.wav`, b); return { bayt: b.length, kullanim: r.usage || r.usageMetadata || null };
}
const SORU = l => `Dinlediğin ses bir reklam seslendirmesi (${l === 'tr' ? 'Türkçe' : 'İngilizce'}). Yalnız duyduğunu değerlendir, tahmin etme. JSON döndür: {"yazi": duyduğun metin aynen, "satirlar":[{"yazi","bas","son"}] cümle cümle saniye olarak, "dogallik":1-10, "insan_gibi":1-10, "enerji":1-10, "aksan": aksan ya da yabancılık varsa ne, "telaffuz_hatalari":[kelime ve nasıl okunduğu], "playtest_okunusu":"", "google_play_okunusu":"", "kusur":"cızırtı, yutma, garip duraklama vb. ya da yok"}`;
async function dinle(i) {
  const b = fs.readFileSync(`${C}/${i.id}.wav`).toString('base64');
  const r = await cagir(`models/${dinleyici}:generateContent`, { contents: [{ role: 'user', parts: [{ inline_data: { mime_type: 'audio/wav', data: b } }, { text: SORU(i.dil) }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } });
  const t = (r.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(''); let j; try { j = JSON.parse(t); } catch { j = { ham: t }; }
  return { ...j, kullanim: r.usageMetadata };
}
const rapor = {};
try { const v = await (await fetch(T + 'voices?pageSize=1000', { headers: { 'x-goog-api-key': K } })).json(); fs.writeFileSync(`${C}/sesler.json`, JSON.stringify(v)); } catch (e) { console.log('ses listesi yok', String(e).slice(0, 200)); }
const sira = [...isler];
async function calis() {
  for (let i; (i = sira.shift());) {
    const o = rapor[i.id] = { dil: i.dil, ses: i.ses }, t0 = Date.now();
    try { o.uretim = await seslendir(i); o.sure1 = Date.now() - t0; } catch (e) { o.hata = String(e).slice(0, 500); }
    if (!o.hata && i.dinle !== false) try { o.dinleme = await dinle(i); } catch (e) { o.dinlemeHata = String(e).slice(0, 300); }
    console.log(i.id, o.hata || 'tamam', o.sure1, Date.now() - t0, o.dinleme ? `doğallık ${o.dinleme.dogallik}` : '');
    fs.writeFileSync(`${C}/rapor.json`, JSON.stringify(rapor, null, 1));
  }
}
await Promise.all(Array.from({ length: 5 }, calis));
