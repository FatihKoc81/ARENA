# ARENA Mobile – yeni proje kaynakları

Bu paket, ARENA01 kaynak arşivindeki web oyun dosyalarının yeni Firebase projesine uyarlanmış çalışma kopyasıdır.

## Yeni kimlik
- Firebase: `arena-mobile-1453`
- Android applicationId: `com.fatihkoc.arena.mobile`
- Capacitor appName: `ARENA`
- Web Firebase App ID: `1:869287234944:web:5a88e33bace461457ac565`

## Giriş akışı
- Google ile giriş
- Telefon numarası + SMS doğrulaması
- Kullanıcı adı, kimlik doğrulaması tamamlandıktan sonra seçilir
- Facebook ve e-posta giriş arayüzü kaldırılmıştır

## Önemli kurulum adımları (henüz tamamlanmadı)
1. Firebase Authentication içinde Google ve Phone sağlayıcılarını etkinleştirin.
2. Firebase Authentication > Settings > Authorized domains bölümüne `arenagame.com.tr`, `www.arenagame.com.tr` ve `fatihkoc81.github.io` alan adlarını ekleyin.
3. Android için yeni imza anahtarını oluşturun; SHA-1 ve SHA-256 parmak izlerini Firebase Android uygulamasına ekleyin.
4. SHA-1 eklendikten sonra Firebase'den güncel `google-services.json` dosyasını indirin. Şu anki dosyada Web OAuth istemcisi bulunur; Android OAuth istemcisi SHA-1 eklenmeden oluşmaz.
5. GitHub Actions Android derlemesi için yeni keystore ve secret'ları kurup derlemeyi test edin.
6. Realtime Database kurallarını yayımlamadan önce `database_rules.json` dosyasını gözden geçirin.

## GitHub Pages
Bu arşiv ZIP olarak GitHub'a doğrudan yüklenmez; ZIP'in içindeki dosyalar kök dizine çıkarılmalıdır. Depodaki `index.html` kökte kalmalıdır. Eski dosyaları silmeden önce yeni kaynakları ayrı bir commit/branch üzerinde doğrulayın.

## Güvenlik
Eski APK ve eski şifreli imza anahtarı bu pakete dahil edilmemiştir. Eski imza anahtarı yeni uygulama için kullanılmamalıdır. Firebase istemci yapılandırması web uygulamalarında herkese açık istemci ayarıdır; güvenlik veritabanı kurallarıyla sağlanır.

## Test durumu
Bu paket kaynak kodu güncellemesidir; Android APK derlemesi ve gerçek Google/SMS giriş testi yapılmış değildir. SMS doğrulaması Firebase sağlayıcısının etkin olmasına, reCAPTCHA ve kota/ülke ayarlarına bağlıdır.


## 7 Kasım 2026 - Kategori ana sayfası güncellemesi

- Ana ekran kategori merkezli olarak yenilendi: Bilgi, Kelime, Masa, Mantık, Bulmaca, Renk ve Sıralama.
- Kategoriye dokunulduğunda o kategorinin oyun listesi açılır; geri düğmesi ana kategori ekranına döner.
- Mevcut beş oyunun mevcut butonları ve click handler'ları korunur; Milyoner, Passaparola, Kelime Oyunu, İşlem Oyunu ve Rotasyon ilgili kategorilerde açılır.
- Henüz geliştirilmemiş oyunlar açıkça “Yakında eklenecek” olarak gösterilir; çalışır oyun gibi sunulmaz.
- Ana sayfada profil/ödül/görev/lig/arkadaş alanları için görsel yer tutucular bulunur. Bunlar henüz gerçek hesap veya Firebase verisine bağlanmış özellikler değildir.
- Service worker ve menu.js sürüm numaraları yenilendi.

**Test durumu:** JavaScript sözdizimi `node --check` ile kontrol edildi. Gerçek Android cihazda görünüm ve mevcut beş oyunun kategori kartlarından açılması henüz kullanıcı cihazında test edilmelidir. Bu ZIP tek başına APK değildir. GitHub'a yüklemeden önce önceki Firebase giriş ve imzalama yapılandırmaları ayrıca doğrulanmalıdır.

## 23 Kasım 2026 - Canlı Salon (sesli, çevrimiçi tavla)

- Ana sayfaya ve Oyun Masası kategorisine **Canlı Salon · Tavla** eklendi. Oda kurulur, 5 haneli kod paylaşılır;
  farklı şehirlerdeki oyuncular aynı masada oynar. 2 oyuncu + 2 izleyici; yazılı ve hızlı mesaj gönderilebilir.
- Tavla kuralları `tavla-motor.js` içinde ve `node --test tests/*.test.js` ile test edilir.
- **Yayın öncesi zorunlu adım:** `database_rules.json` Firebase konsolunda (Realtime Database → Kurallar) yayımlanmalıdır.
  Yayımlanmazsa Canlı Salon "Sunucu izni yok" uyarısı gösterir; bota karşı mod yine çalışır.

**Test durumu:** Kural motoru birim testleri; Firebase Auth + Realtime Database emülatörüyle iki ayrı headless Chromium
arasında oda kurma, kodla/listeden katılma, oyun başlatma, zar/hamle senkronu, sohbet, WebRTC ses bağlantısı ("connected")
ve izinsiz yazma reddi test edildi. Gerçek Android cihazlarda ve farklı operatör ağlarında henüz test edilmedi.

### 24 Kasım 2026 — Sesli sohbet kaldırıldı
- Kullanıcı kararıyla Canlı Salon'daki sesli sohbet (WebRTC, mikrofon izni, hoparlör eklentisi, TURN uç noktası) kaldırıldı.
  Çevrimiçi tavla, izleyiciler ve yazılı/hızlı mesajlar korunuyor. Masa tam ekran; oyuncular ve sohbet ☰ panelinde.

### 24 Kasım 2026 — Zihin Meydanı, yeni kategori kartları, sesli Milyoner / Dini İmtihan
- Ana sayfada 8 renkli kategori kartı; "Zihin Meydanı" 7 oyunlu tasarım görünümüyle açılır (Hızlı Karar ve Genel Kültür yeni).
- Düzeltildi: `index.html` içindeki kopuk kod parçası (15 Kasım) Milyoner'in ana betiğinin tamamen çalışmamasına yol açıyordu.
- Düzeltildi: LexiLoop, LexiDuel ve İşlem Oyunu kategori kartları buton adı değiştiği için açılmıyor / görünmüyordu.
- Oyun Dünyası'ndaki Tavla kartında "Bot" ve "Canlı" (Canlı Salon) seçenekleri.
- `sesli-yarisma.js`: Milyoner ve Dini İmtihan'da soru ve A–D şıkları sesli okunur; "🎙️ Cevapla" ile sesle cevap verilir
  ("A", "be şıkkı", "dördüncü" ya da cevabın kendisi). APK'da `@capacitor-community/speech-recognition` kullanılır.
  Milyoner'in süreli sorularında süre okuma bittikten sonra başlar. "🔊 Sesli / 🔇 Sessiz" düğmesiyle kapatılabilir.

**Test durumu:** Birim testleri (tavla motoru, sesli cevap eşleştirme) ve headless Chromium'da tüm kategori kartlarının açılması,
Hızlı Karar/Genel Kültür turları, sahte konuşma sentezi/tanıma ile sesli soru okuma ve sesle cevap akışı test edildi.
Gerçek Android cihazda Türkçe ses tanıma ve TTS henüz denenmedi.

### 24 Kasım 2026 — 20 oyunluk düzen (1. aşama, ilk adım)
- Kategoriler: Zihin Meydanı (Milyoner, Dini İmtihan, Hızlı Karar, Genel Kültür + Bilgi Düellosu), Kelime Üssü (Passaparola,
  Kelime Oyunu, Kelime Dedektifi, Harf Rotası), Oyun Masası (Tavla, Okey, 101, Batak), Akıl Labirenti (Dama, Dörtlü, Sudoku, 2048),
  Hız & Renk (Renk Tüpleri, Car Jam, Match Triple, Neon Yılan). Diğer mevcut oyunlar "Diğer Oyunlar" kartında korunur.
- Lig adları: Bronz, Gümüş, Altın, Elmas, Şampiyon (her biri 1–3 yıldız; kayıtlı lig indeksleri değişmedi).
- Düzeltildi: `mini-oyunlar.js` stil metnindeki erken `;` Renk Tüpleri, Yılan, Tavla, Piksel Bulmaca stillerini devre dışı bırakıyordu;
  2048 ve Kelime Dedektifi tahtalarının stili hiç yoktu. Mini oyunlar telefonda tam ekran açılır.
- Oyun Dünyası Tavla "Bot" düğmesi Canlı Salon'un grafik tavla masasında bota karşı oyunu açar.


## 25 Kasım 2026 — Sıralamada gerçek adlar, katsayılı lig puanı
- **Kök neden:** `database_rules.json` sıralama kaydındaki `ad` alanına sadece `Oyuncu####` ya da benzersiz kullanıcı
  adını kabul ediyordu. Google ile giren oyuncunun adı (ör. "Fatih KOÇ") reddedildiği için kaydın tamamı yazılamıyor,
  sıralamada eski `Oyuncu####` kalıyordu. Kural artık kimlik jetonundaki Google adını (`auth.token.name`, 18 karakterde
  kesilmiş hali dahil) kabul ediyor; misafirler başka bir ad yazamaz.
- İstemci: kayıt reddedilirse jeton yenilenip tekrar denenir, yine olmazsa ad olmadan yazılır (puan yine güncellenir).
  Google profil adı ayarlanınca jeton hemen yenilenir.
- **Lig puanı** = o hafta oyunlardan kazanılan puan (kazanılan el × elin puanı × oyun katsayısı, `puan.js`) + turnuva ve
  düello puanları. Önceden lig sadece turnuva puanını sayıyordu. Turnuva açma (4 kişilik, Şampiyonlar Turnuvası) aynen duruyor.
- **Yayın öncesi zorunlu:** yeni `database_rules.json` Firebase konsolunda (Realtime Database → Kurallar) yayımlanmalı;
  yayımlanmadan adlar düzelmez.

**Test durumu:** Kurallar Firebase Realtime Database emülatöründe test edildi (Google adı kabul, başka ad red, uzun adın
18 karakterlik hali kabul, misafir `Oyuncu####` kabul, misafirin gerçek ad yazması red; eski kuralın Google adını reddettiği
de emülatörde doğrulandı). `node --check` ve `node --test tests/*.test.js` geçti. Lig puanı mantığı tarayıcıda/cihazda henüz
test edilmedi.
