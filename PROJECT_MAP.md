# ARENA — Proje Haritası

> İlk harita: 18 Kasım 2026. Kök dizin ve README incelenerek hazırlandı. Alt klasörlerin tüm kaynakları henüz tek tek denetlenmedi; doğrulanmayan görevler tahmin edilmedi.

## Projenin amacı
ARENA Mobile; Firebase kimlik doğrulaması ve Android/Capacitor hedefi olan, kategori merkezli oyun ve bilgi yarışması uygulamasıdır.

## Ana akış
`index.html` → web arayüzü/kategori ana sayfası → oyun modülleri → Firebase ve cihaz özellikleri.
Bu akış, dosya bazında tam bağımlılık incelemesiyle ayrıca doğrulanmalıdır.

## Kök dizindeki önemli dosyalar
- `index.html`: web uygulamasının ana giriş sayfası (GitHub Pages için kökte tutulması README'de belirtiliyor).
- `README.md`: Firebase, giriş akışı, yayınlama ve test notları.
- `CLAUDE.md`, `CLAUDE_TASK.md`: Claude için proje bağlamı ve görev yönergeleri.
- `GEMINI.md`, `GEMINI_ARENA_REVIEW.md`: Gemini yönergeleri ve inceleme notları.
- `ads.js`: reklam entegrasyonu kodu.
- `arcade-eklentisi.js`: oyun/arcade eklentisi.
- `.github/`: GitHub iş akışları ve depo otomasyonu.
- `Arena.apk`: depoda bulunan APK çıktısı; kaynak kod değildir.

## Canlı Salon (çevrimiçi, sesli oyun) — 23 Kasım 2026
- `canli-salon.js`: oda kurma/katılma (5 haneli kod), açık masa listesi, üyelik ve koltuklar, hızlı mesaj/sohbet,
  yüksek çözünürlüklü canvas tavla masası, bota karşı mod. (Sesli sohbet 24 Kasım 2026'da kaldırıldı.)
  Giriş noktaları: ana sayfadaki "Canlı Salon · Tavla" afişi ve Oyun Masası kategorisindeki `canliSalon` kartı (`menu.js`).
- `tavla-motor.js`: DOM'suz tavla kural motoru (zar kullanma zorunluluğu, kırma, bar, toplama, mars, bot). Testleri: `tests/`.
- Firebase yolu: `apps/<APP>/salon/oda/<KOD>` (üyeler, koltuk, tavla durumu, mesajlar; `sig` kuralı artık kullanılmıyor) ve
  `apps/<APP>/salon/ilan/<KOD>` (açık masalar). Kurallar `database_rules.json` içinde; Firebase konsolunda yayımlanmalıdır.

## Ana sayfa kategorileri ve Zihin Meydanı — 24 Kasım 2026
- `menu.js` → `catHtml()`: 8 renkli kategori kartı (Zihin Meydanı, Kelime Üssü, Oyun Masası, Akıl Labirenti, Şifre Avı,
  Renk Ustası, Hafıza Gücü, Hız Parkuru). Simgeler `assets/kategori/<kategori-id>.webp`.
- `zihin-meydani.js`: Zihin Meydanı kategori görünümü (7 kart, `assets/zihin/*.webp`) ve iki yeni oyun:
  Hızlı Karar (8 sn / 3 can) ve Genel Kültür (Kolay/Orta/Zor, 10 soru). Sorular `sorular.js` bankasından.
  Bilgi Düellosu kartı `Arena.meydanOku()` eşleşmesini açar.
- `sesli-yarisma.js` (`window.ArenaSesli`): sesli soru/şık okuma ve sesle cevap; Milyoner (`index.html`) ve
  (Dini İmtihan 2026-12-16 kaldırıldı). Testleri: `tests/sesli-yarisma.test.js`.
  27 Kasım 2026: dinleme önce Whisper ile yapılır (mikrofon kaydı, gürültüye göre ayarlı sessizlik algılama, kısık ses
  yükseltme → `worker.js` `POST /stt` → Workers AI `@cf/openai/whisper-large-v3-turbo`, şıklar ön bilgi; telefon
  eşleştiremezse `POST /sec` → `@cf/meta/llama-3.1-8b-instruct-fast` şıkkı seçer). Ücretsiz Workers AI günlük kotası;
  `wrangler.toml` AI bağlamasını verir. Whisper'a ulaşılamazsa / mikrofon izni yoksa eski Android tanıyıcısı.
  Testleri: `tests/sesli-whisper.test.js` (sahte AI ve mikrofon; gerçek cihazda denenmedi).

## Kimlik ve giriş
- Firebase projesi: `arena-mobile-1453`
- Android applicationId: `com.fatihkoc.arena.mobile`
- Google ve telefon/SMS girişi hedefleniyor.
- Facebook ve e-posta giriş arayüzü kaldırılmış olarak belgelenmiş.

## Derleme ve dağıtım
- GitHub Pages: `index.html` kök dizinde kalmalı.
- Android derleme: GitHub Actions iş akışları mevcut; güncel başarılı APK ve imzalama ayarları ayrıca kontrol edilmeli.

## Test ve açık doğrulamalar
- README'de gerçek Android cihazda kategori kartları ve giriş akışının test edilmesi gerektiği belirtiliyor.
- Firebase sağlayıcıları, yetkili alan adları, SHA-1/SHA-256 ve veritabanı kuralları yayın öncesi doğrulanmalı.

## Harita güncelleme kuralı
Yeni modül/klasör, giriş noktası, servis, API veya derleme adımı eklendiğinde bu dosyayı aynı PR/commit içinde güncelle. Bu harita mevcut kodun tam otomatik bağımlılık grafiği değildir.

## Yeni ana ekran tasarımı — 25 Kasım 2026
- `arena-tasarim.js` + `arena-tasarim.css`: sahibinin onayladığı ekran görüntüsünün birebir uygulaması (`#azHome`, alt menü `#azNav`).
  Görseller `assets/tasarim/*.webp` (ekran görüntüsünden kesildi; yazı/sayı alanları temizlendi, metinler canlı veriden yazılır).
  Ölçüler 1080 px tasarım tuvaline göre `--az-u` birimiyle; en fazla 560 px genişlikte ortalanır.
- `menu.js`: 9 kategori (Bilgi, Kelime, Zeka, Klasik, Kart, Strateji, Masa, Aksiyon, Diğer) ve `window.ArenaHub` (kategori açma, oyun başlatma, profil, lig…).
  Kategori listesi açılınca eski `#arenaHubHome` görünümü (yalnızca `.ar-categories`) kullanılır; Kart Oyunları masa lobisini açar.
- Hâlâ yer tutucu (“yakında” penceresi): Günlük Ödül, Günlük Görev, Başarılar, Sezon Pass, Market, Sandık, Bildirimler, Arkadaşlar, Can.

## Canlı Salon tavla ekranları birebir tasarım — 26 Kasım 2026
- Sahibinin onayladığı iki görsel (lobi 1672×941, masa 1870×841) `assets/tavla/lobi.webp` ve `masa.webp` zemini olarak kullanılır;
  canlı alanlar (oda kodu, açık masa sayısı, başlık, altın, adlar, sıra, zarlar, otomatik oyun, pip, taşlar) temizlenip üstüne yazılır.
  Görseller `tools/tavla-gorsel/hazirla.py` ile üretilir (pillow, numpy, opencv). Taşlar ve zar yüzü görselden kesilmiş sprite'lardır.
- `canli-salon.js`: sahne ölçekleme (`sahne`, `sahneOlcekle`), görünmez dokunma alanları (`hs`), sağ panel (`panelYaz`), zar geçmişi (‹ ›),
  Otomatik Oyun (`arenaTavlaOto`, varsayılan açık), hamle hamle Geri Al, Öneri (`T.botDizisi`), Ayarlar (ses, bot seviyesi Kolay/Orta),
  İstatistik/Başarılar (bu cihazdaki kayıt `arenaTavlaKayit`). Çevrimiçi odada sohbet rakip kartına ya da Ayarlar'a dokununca açılır.
- Elmas para birimi yoktur (0 gösterilir, + "yakında"); can göstergesi görseldeki gibi sabittir.

## Oyun Odası — tüm oyunlar için çok oyunculu + sesli davet bildirimi — 26 Kasım 2026
- `oyun-odasi.js` (`window.ArenaOda`): Canlı Salon (tavla) mantığında oda sistemi; veri yolu aynı (`salon/oda/<KOD>`, `salon/ilan/<KOD>`,
  yayımlanmış kurallar değişmedi). 5 karakterli kod, özel oda / açık masa, kodla katılma, kurucu başlatır, kurucu çıkarsa devredilir.
  - XOX, Dörtlü, Dama: gerçek sıra tabanlı maç (`oyunVeri`, Firebase transaction), izleyiciler, rövanş (taraflar değişir), çıkan pes etmiş sayılır.
    Kurallar `oda-kural.js` (`window.ArenaOdaKural`, testleri `tests/oda-kural.test.js`).
  - Diğer bütün oyunlar: yarış. Geri sayımla aynı anda başlama, ortak tohum (`ArenaOyunlari.baslat({seed})` ya da açılışta tohumlu
    `Math.random`), canlı skor çubuğu (`.oo-bar`), süre 3/5/10 dk, sonuç sıralaması (tamamlayan > puan > süre). Skor kaynağı:
    `ArenaOyunlari` api'si, `ArenaMiniOyunlar.durum()` (mini-oyunlar.js + arcade-eklentisi.js) ya da `Puan` farkı; yoksa "Bitir".
  - Girişler: kategori kartlarındaki "👥 Online" düğmesi, alt menü Arkadaşlar (lobi), zil (gelen davetler + açık masalar), `#oda=KOD`.
- Davet: "🔔 Herkese davet" → `worker.js` `room_invite` (oda üyesi olmalı, oda başına 60 sn sınır, en fazla 500 cihaz, ölü jetonları
  siler). Bildirim kanalı `arena_davet` (sesli, titreşimli, yüksek öncelik), başlıkta davet eden + oyun, metinde oda kodu.
  `arena.js`: uygulama açıkken sesli afiş (`ArenaOda.davetGeldi`), bildirime dokununca doğrudan odaya (`ArenaOda.davetAc`; tavla odaları
  `ArenaCanliSalon.katil`). Worker, `worker.js` main'e gelince `.github/workflows/main.yml` ile yayımlanır. Testi: `tests/worker-oda-davet.test.js`.

## Tavla masası yeni görsel + arkadaşa tek dokunuşla davet — 27 Kasım 2026
- Masa zemini sahibinin 27 Kasım görselinden: `tools/tavla-gorsel/masa2.py` (`masa.webp`, yıldızlı `tas-*.webp`, `zar.webp`,
  ayrı katman `zar-panel.webp`). Rakip kartı solda üstte, Sen sağda üstte; pip kutuları Siz (üst) / Rakip (alt).
  "Atılan Zarlar" (`#csZp`) sıra bendeyken sağda, rakip/bot oynarken `.sol` sınıfıyla rakibin kartının altına kayar.
  Öneri düğmesi görselde yok, Ayarlar penceresinde. `hazirla.py` artık yalnız lobiyi üretir.
- `arkadas.js` (`window.ArenaArkadas`): oda bekleme ekranında (Canlı Salon ve Oyun Odası) "Kodu paylaş"ın altında arkadaş
  listesi. Birine dokununca `room_invite` + `to` → yalnız onun telefonlarına sesli bildirim (kanal `arena_davet`), dokununca
  doğrudan odaya girer (`ArenaOda.davetAc`). Aynı odada bulunanlar otomatik, karşılıklı arkadaş olur (`friend_room`);
  ➕ Ekle ile kullanıcı adından (`friend_add`). Liste `friend_list` (çevrimiçi önce), önbellek `arenaArkadaslar`.
- Firebase: `apps/<APP>/arkadas/<uid>/<uid2>` yalnız `worker.js` (servis hesabı) yazar/okur; istemci kuralı yok (varsayılan kapalı).
  Arkadaşa davet hız sınırı oda+alıcı başına 20 sn (`davetKime`). Testleri: `tests/worker-arkadas.test.js`.
- Paylaş: APK'da `@capacitor/share` (Android paylaşım menüsü: WhatsApp, SMS…); eski APK'da WhatsApp bağlantısı + pano.
  Metinde `https://arenagame.com.tr/#oda=KOD` (web sürümünde doğrudan odaya girer).

## Okey masası etkileşimleri + online okey — 3 Aralık 2026
- `masa-gercek.js`: ıstakadaki taşa çift dokununca atılır (sürükle-bırak da geçerli). Koltuğa / isim plakasına dokununca
  oyuncu kartı koltuktan büyüyerek açılır (görselden kesilmiş avatar, seviye, çip ve çip kuleleri, bu masadaki galibiyet).
  Üstteki Arkadaşlar düğmesi `ArenaArkadas` listesini, gelen istekleri (Kabul/Reddet) ve ➕ Arkadaş ekle'yi açar;
  online masadaki gerçek oyuncunun kartında "Arkadaşlık isteği gönder" (`ArenaArkadas.istekAt`). Botlarda kullanıcı adıyla ekleme.
- Online okey (tavla gibi): Masalar lobisinde Okey kartı "🌍 Online", masa menüsünde "Online masa kur / Kodla katıl",
  Oyun Odası'nda Okey seçilince ve `katil` / davet / açık masa okey odasına yönlenir (`oyun-odasi.js`).
  Oda yolu ortak: `salon/oda/<KOD>` (`oyun:"okey"`, `koltuk` 0-3), ilan `salon/ilan/<KOD>`; kurallar değişmedi.
  Oyun durumu `oda/<KOD>/okey = {s: JSON, v}`; her hamle transaction ile saf `uygula()` kurallarından geçer.
  Boş/ayrılan koltukları ve 45 sn'yi aşan sırayı kurucu bot olarak oynar; kurucu çıkarsa kurucu devredilir.
  Sohbet (hızlı mesaj + yazı) `oda/<KOD>/msg`. Testi: `tests/okey-online.test.js` (kural motoru). Gerçek iki cihazda denenmedi.
## Satranç ve XOX online (Tavla gibi gerçek maç) — 3 Aralık 2026
- `oda-kural.js`: `satranc` (kurallar `arena-oyunlar2.js` SZ; koltuk 0 beyaz; rok/geçerken alma/terfi, mat, pat, 50 hamle,
  yetersiz taş, 400 yarım hamle → berabere) ve 3×3 `xox` artık sıra tabanlı oda oyunu (`varMi`).
- `oyun-odasi.js`: satranç tahtası (`.oo-sz`, siyah oyuncuda ters, iki dokunuşla hamle, şah vurgusu) ve 3×3 XOX tahtası.
- `satranc.js`: "Çevrimiçi" düğmesi Oyun Odası'nı satranç için açar (oda kur / kodla katıl / davet).
- Tek kişilik oyunlar Oyun Odası'nda yarış modunda (aynı tohum, skor karşılaştırma).

## 101 Okey — sahibinin masa tasarımı + çevrimiçi oda — 3 Aralık 2026
- ARENA'daki 101 artık yalnız bu masadır: `okey101.js` (`window.ArenaOkey101`, arayüz) + `okey101-motor.js` (`window.Okey101Motor`, DOM'suz kurallar; testi `tests/okey101-motor.test.js`).
  `ArenaMasaOyunlari.ac('yuzbir')`, masa lobisindeki 101 kartı ve Oyun Odası'nda 101 seçimi buraya yönlenir (masa-gercek.js'teki eski 101 açılmaz).
- Masa 1320×600 sabit sahne, ekrana ölçeklenir, yatay kilitlenir. Taş atma: çift dokunma, sağ alt kareye sürükle-bırak ya da seç + Taş At;
  masadaki pere sürükleyerek işleme; Seri/Çift Diz; Yardımlı mod (geçerli per yeşil, çift mavi, okey ★); sıra süresi 30 sn (dolunca otomatik).
- Oyuncu kartına dokununca kart büyür: altın/çip, seviye, el durumu; gerçek oyuncuya `ArenaArkadas.istekAt` ile arkadaşlık isteği, botlar "BOT" etiketli.
- Çevrimiçi: `apps/<APP>/salon/oda/<KOD>` (`oyun: "okey101"`, `koltuk/0..3`, `bilgi/<uid>`, `g` = oyun durumu JSON metni, `act` = hamle kuyruğu) ve `salon/ilan/<KOD>`.
  Kurucu (`kur`) motoru çalıştırır, botları oynatır, süreyi tutar; diğerleri hamlesini `act`'e yazar (anında kendi ekranında görünür).
  Kurucu düşerse en eski üye devralır; oyundan çıkanın yerine bot oynar; bekleyenler sonraki elde boş/bot koltuklara oturur. Kurallar değişmedi.
  `ArenaOda.katil` 101 odalarını `ArenaOkey101.katil`'e verir (davet bildirimi ve `#oda=KOD` bağlantısı da çalışır). Android geri tuşu: `ortak.js` → `ArenaOkey101.geri()`.

## Online Batak + Poker (okey ile aynı düzen) — 3 Aralık 2026
- `masa-gercek.js`: online altyapı oyun başına (`ON.oy` okey/batak/poker, `ON.n` 4/5 koltuk). Durum `oda/<KOD>/batak` ya da
  `oda/<KOD>/poker` = `{s: JSON, v}`; saf kurallar `batakUygula`/`batakDagit` (ihale ≥5, pas, koz, renge uyma/geçme zorunluluğu,
  herkes pas → yeniden dağıtım) ve `pokerUygula`/`pokerDagit` (kör bahisler, gör/artır/çekil, flop/turn/river, yan potlar).
  Masa görünümü yerel çizimle aynı (`batakCiz`/`pokerCiz`, koltuklar oyuncuya göre döner); boş koltuk ve süresi dolan sırayı kurucu
  bot oynar; el bitince 9 sn sonra sonraki el başlar. Poker fişi hesaptaki altına bağlı (sahip 2026-12-03): 1 🪙 = 100$;
  oyuncu altınını `oda/<KOD>/altin/<uid>`'e yazar, dağıtımda koltuğu bununla (devam edende masa yığını ile, en fazla altını kadar)
  oturur; el sonunda fark altına işlenir (`pkHesap`, el başına bir kez); el ortasında çıkan yatırdığını kaybeder; 200 🪙'dan azı
  o eli izler; el ortasında bot koltuğu devralınmaz. Botlar 1.000.000$ masa fişiyle oynar.
- Girişler: masa lobisinde Batak "🌍 Online", "Poker Online" küçük kartı, masa menüsünde "Online masa kur / Kodla katıl",
  Oyun Odası'nda Batak/Poker seçimi ve davet/kod (`MASA_ON`). Testi: `tests/batak-poker-online.test.js`. Gerçek cihazda denenmedi.

## Google Play sürümü — 17 Aralık 2026
- `android.yml` elle çalıştırılırken **play** seçilirse APK yayımlamaz, imzalı `Arena-Play-AAB` üretir. Hazırlık: `tools/play-hazirla.js`
  (APK güncelleyicisi ve izinleri çıkar, hedef API 36, `window.ARENA_PLAY=true`).
- `ARENA_PLAY` açıkken: Güncelle → Play sayfası; ödeme (`window.cemberSatinAl`) bağlanana kadar altın/Premium satışı gizli.
- Hesap silme: `hesap.js` → `hesabiSil()`. `database_rules.json` içindeki `hesap/$uid` silme kuralı Firebase konsolunda yayımlanmalıdır.

## Özgün görünüm — 17 Aralık 2026 (marka riski)
- Süper Pati: kahraman eflatun gezgin kedi (gözlük, atkı, çanta); boru yerine kütük tünel, tuğla yerine sandık, bayrak/kale yerine fener ve çadır. Şapka/tulum geri eklenmemeli.
- `blok-ustasi.html` (eski tetris-pro.html): ad "Blok Ustası", 9×18 tahta, 9 parça, mücevher taş. İç kimlik `tetrisPro` ve kayıt anahtarları eski rekorlar için korundu; "Tetris" adı kullanılmamalı.
- Oyun Salonu sırası: Okey, 101, Tavla, Batak. Poker kaldırıldı.
- `tank-savasi.html` (eski tank-battlecity.html): ad "Tank Savaşı". 2026-12-17: haritalar ARENA'ya özgü yeniden çizildi, güçlendirmeler ⚡🛡💥❄🧱❤ (kürek çelik duvar yerine tuğla onarım), aşamada 18 düşman, bonus taşıyanlar 3./9./15. düşman. İç kimlik `tankBattleCity` korunuyor; "Battle City" adı ve orijinal haritaları kullanılmamalı.
- `soru-bildir.js`: Trilyoner'de "⚑ soruyu bildir"; Worker `soru_bildir` → Firebase `apps/arena/soruBildirim/<metin özeti>/<uid>` (yalnız konsoldan okunur).
- `gunun-yarismasi.js`: Günün Yarışması (herkese aynı 10 soru, havuzun ilk 3500 sorusundan, İstanbul tarihine göre). Worker `gunluk_skor` / `gunluk_liste` → `apps/arena/gunluk/<gün>/<set>/<uid>`.
- `ekonomi.js` reklam(): geçiş reklamı açılıştan 90 sn sonra ve en az 3 dakikada bir; Ekonomi.sor düğmeleri açıldıktan sonra 700 ms dokunuşa kapalı.

## Sesli sohbet — tüm çevrimiçi odalar — 18 Aralık 2026
- `sesli-sohbet.js` (`window.ArenaSesliSohbet`): Oyun Odası (tüm oyunlar, yarış modu dahil), Canlı Salon tavla, 101 Okey ve
  Okey/Batak/Poker masaları odaya girince `gir(ref, kod, oturum)`, çıkınca `cik(kod)` çağırır (her modülün `dinle` listesi).
- Girişte sorulur; APK'da ödüllü reklam izlenince açılır (Premium ve web'de reklamsız). Reklam yüklenemezse yine açılır, yarıda kapatılırsa açılmaz.
  Aynı odaya oturum içinde dönünce tekrar sorulmaz. Sağ kenarda 🎙️ düğmesi: mikrofon, diğerlerini sustur, sesten çık.
- WebRTC mesh (en fazla 6). Firebase: `oda/<KOD>/ses/<uid> = {o, m, ad}`, sinyal `oda/<KOD>/sig/<alıcı>/<gönderen>`.
- TURN: `worker.js` `POST /turn` (Firebase oturumu gerekir). `TURN_KEY_ID` + `TURN_KEY_API_TOKEN` (Cloudflare) ya da
  `TURN_URLS`/`TURN_USERNAME`/`TURN_CREDENTIAL` yoksa boş liste → yalnız STUN. Android hoparlör yönlendirmesi: `ArenaSes.iletisim`.
- Testler: `tests/sesli-sohbet.test.js`, `tests/worker-turn.test.js`. Gerçek iki cihazda denenmedi.

## Ana ekran görsel güncellemesi — 18 Aralık 2026
- Sahibinin 18 Aralık tasarım görselinden: yeni üst afiş `assets/tasarim/hero2.webp` (şövalye + taç logo; zildeki kırmızı nokta silindi, canlı `#azRozet` kullanılır)
  ve ilk sayfadaki 20 oyunun kutu resimleri `assets/tasarim/kutu-<oyunId>.webp` (görseldeki çerçeve içinden kesildi).
- `arena-tasarim.js`: `IZ_RENK_ID` (kutu başına neon rengi), `IZ_KUTU`, ad şeridi `.az-etiket` (koyu hap, canlı yazı, taşarsa `izSigdir` küçültür; Günün Yarışması iki satır), Yılan → "Yılan Oyunu".
- Diğer oyunlar (2. sayfa) eski resimleriyle aynı hap şeridini kullanır.

## Zorluk seviyeleri + Hemen Oyna / Oda Kur — 19 Aralık 2026
- `zorluk.js` (`window.ArenaZorluk`): oyun başına Kolay/Orta/Zor/Çok zor (`arenaZorluk_<id>`, varsayılan Orta; Sudoku ve Matematik Bulmaca kendi anahtarlarıyla eşlenir).
  Oyunlar `k(id,[...])` ile süre/hız/can/boyut, `sapma(id)`/`hata(id)` ile botun rastgele hamle olasılığını (Kolay %45 … Çok zor %0) okur.
  Bot gücü: Satranç (derinlik), Dama, XOX, SOS, Dörtlü, Mangala (derinlik 1/3/5/7), Kart Partisi, Bilardo (nişan sapması), Tavla, Okey, 101, Batak (çevrimiçi masada kurucunun seçimi).
- `oyun-giris.js`: masa oyunları (Okey, 101, Tavla, Batak — Oyun Salonu lobisi), Günün Yarışması ve Trilyoner dışındaki bütün oyunlar bu girişten açılır
  (afişi olmayanlarda `assets/kart-ref/<id>.webp`). Üstte zorluk, altında yalnız **Hemen Oyna** ve **Oda Kur** (+ kodla katıl). Kategori kartlarındaki "👥 Online" kaldırıldı.
- `eslesme.js` (`window.ArenaEslesme`): profil `{o: bu oyundaki puan, s: seviye, c: altın}`; ilanlara `p` olarak yazılır, en yakın profil seçilir
  (ilk 5 sn yakın, 10 sn'ye kadar orta, sonra herkes). Bu oyundaki puan `Puan.oyunSonu` sayacı (`arenaOyunPuan`) + Puan tablosu.
- `oyun-odasi.js` `ArenaOda.hizli(oyun, bot, iptal)`: sıra tabanlı oyunlarda (XOX, SOS, Dörtlü, Dama, Satranç, Mangala, Kart Partisi, Bilardo) yakın rakip arar,
  yoksa `hizli:true` açık oda kurar; ikinci oyuncu gelince kurucu maçı başlatır; 15 sn'de kimse yoksa oda kapanır, seçilen zorlukta bot maçı açılır.
  Tavla: `ArenaCanliSalon.hizli()` aynı mantık. Okey/101/Batak: Hemen Oyna yakın masaya katılır ya da açık masa kurar; tek oyuncu 15 sn sonra botlarla başlar (`BOT_BEKLE[1]=15`).
- Testi: `tests/zorluk-eslesme.test.js`. Gerçek iki cihazda / telefonda denenmedi.

## Aslan Balon (balon patlatma) — 20 Aralık 2026
- Sahibinin ekran kaydındaki aslan temalı balon patlatma oyununun ARENA'ya uyarlaması; sanat özgün (SVG), başka uygulamanın adı/karakter görseli kullanılmadı.
- `aslan-balon.html` (arayüz, çizim, ses: WebAudio marimba müzik + efektler) + `aslan-balon-motor.js` (`window.AslanBalonMotor`, DOM'suz: 11 sütun altıgen ızgara, eşleşme, düşen balonlar, atış yolu/sekme, 500 tohumlu bölüm). Testi `tests/aslan-balon-motor.test.js`.
- Açılış `tank-arena.js` iframe katmanı (`aslanBalon`, kendi geri düğmesi var); menüde Taktik Oyunları'nın başında. Kart görseli `assets/kart-ref/aslanBalon.webp`, simge `assets/game-art/oyun-aslanBalon.svg`.
- Altın: ARENA altını (`parent.Ekonomi`); düşen balon 1, altın aslan 25, bölüm sonu 20+10×yıldız. Dükkân/çark/günlük ödül/bonus ödülleri de ARENA altınıyla. Güçlendirici sayıları ve bölüm ilerlemesi `localStorage` `aslanBalon1`.
- Ekran testi: `tools/aslan-balon-test.mjs` (Playwright) ve `.github/workflows/aslan-balon-ekran.yml` (görüntüler artifact olarak).

## ARENA Test — ayrı test uygulaması (sahip 2026-12-20, 2 hafta)
- Sahip: "Bundan sonraki geliştirmeleri 2 hafta boyunca AAB olarak verme, APK olarak ver, farklı imzayla; telefona farklı bir uygulama gibi kurayım. Play Store'daki ARENA'ya dokunma." 2 hafta sonra tüm geliştirmeler AAB olarak Play'deki uygulamaya yüklenecek.
- `android.yml` her push'ta Arena.apk'nın ardından **ARENA Test** APK'sını da üretir: paket `com.fatihkoc.arena.mobile.test`, uygulama adı "ARENA Test",
  imza `test.keystore.enc` (KEYSTORE_PASS ile şifreli, `Test anahtari uret` iş akışıyla bir kez üretildi; Play/upload anahtarı `release.keystore.enc` değil).
- Kalıcı indirme bağlantısı: https://github.com/FatihKoc81/ARENA/releases/download/arena-test/ArenaTest.apk (ön sürüm, `make_latest: false`; Arena.apk'nın "latest"i değişmez).
- Test APK'da `window.ARENA_TEST=true`: uygulama içi güncelleme `arena-test` sürümünden gelir. Firebase'e test paketi kaydedilmediği için Google ile giriş ve bildirimler test uygulamasında çalışmayabilir (Firebase konsoluna `com.fatihkoc.arena.mobile.test` + test SHA-1 eklenirse çalışır); misafir oyun çalışır.
- Bu 2 haftada sahibe verilecek bağlantı ArenaTest.apk'dır; Play AAB yolu (`play` girdisi), paket adı, `release.keystore.enc` ve versionCode satırı değiştirilmedi.
