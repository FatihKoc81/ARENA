# PlayTest reklam videosu (Türkçe ve İngilizce)
1080x1920, 30 kare/sn, yaklaşık 32-34 sn, seslendirmeli.

- `kurgu/`: `sahne.cjs` metinler ve altı sahne, `ortak.cjs` çizim araçları (Skia, @napi-rs/canvas), `kare.cjs` kareleri verir, `yama.cjs` Pazar ekranını yayındaki 1.3.1 düğmelerine getirir.
- `duzen.py` ifadelerin arasını ayarlar, `hizala.py` 15 ifadenin zamanını sesten çıkarır (`zaman.json`), `muzik.py` müzik ve efektleri üretir, `karis.py` karıştırır (-14 LUFS), `uret.sh <dil> <ses.wav> <zaman.json> <cikti.mp4>` hepsini çalıştırır.
- `ses/`: seslendirme metni ve ayarları (`isler.json`), Gemini TTS çağrısı (`uret.mjs`), bitmiş karışımı yazıya döktüren denetim (`dinle.mjs`). Seçilen ses: Aoede, gemini-3.1-flash-tts-preview, iki dilde aynı.
- Ekran görüntüleri ve seslendirme bu depoda değildir. Yazı tipi: Plus Jakarta Sans (OFL). Müzik ve efektler koddan üretilir.
