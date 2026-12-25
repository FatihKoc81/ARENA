// Bitmiş karışımları Gemini'ye dinletip yazıya döktürür: node dinle.mjs <klasör> ; <klasör>/sonuc.json yazar
import fs from 'node:fs';
const K = process.env.GEMINI_API_KEY, D = process.argv[2], S = {};
const SORU = 'Bu, müzikli bir reklam karışımı. Yalnız duyduğunu yaz, tahmin etme. JSON: {"yazi":"konuşmanın tamamı, duyduğun gibi","satirlar":[{"yazi","bas","son"}] cümle cümle ondalıklı saniye, "anlasilirlik":1-10 (konuşma müziğin üstünde rahat duyuluyor mu), "ses_dogallik":1-10, "muzik_uyumu":1-10, "sorunlar":["varsa: müzik bastırıyor, cızırtı, kesilme, yanlış okunan kelime ve saniyesi"]}';
for (const f of fs.readdirSync(D).filter(f => f.endsWith('.mp3'))) for (const m of ['gemini-3.8-flash', 'gemini-3.8-flash', 'gemini-3.1-flash-lite']) try {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': K }, signal: AbortSignal.timeout(90000), body: JSON.stringify({ contents: [{ role: 'user', parts: [{ inline_data: { mime_type: 'audio/mpeg', data: fs.readFileSync(`${D}/${f}`).toString('base64') } }, { text: SORU }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }) });
  const t = await r.text(); if (!r.ok) throw new Error(r.status + ' ' + t.slice(0, 160)); S[f] = { kim: m, ...JSON.parse(JSON.parse(t).candidates[0].content.parts.map(p => p.text || '').join('')) }; console.log(f, m, 'tamam'); break;
} catch (e) { console.log(f, m, String(e).slice(0, 200)); await new Promise(r => setTimeout(r, 8000)); }
fs.writeFileSync(D + '/sonuc.json', JSON.stringify(S, null, 1));
