/* ARENA - AdMob reklamları (sadece APK içinde çalışır).
   rotasyon.js'in beklediği window.cemberReklam(tur, bitti) fonksiyonunu tanımlar.
   tur: "odul" (ödüllü, izlenince bitti(true)) veya "gecis" (bölüm arası geçiş reklamı). */
(function () {
  // ===== AYARLAR =====
  // TEST = true iken Google'ın test reklamları gösterilir. Gerçek reklam için false yap.
  var TEST = false;
  var ID_ODUL_TEST = "ca-app-pub-3940256099942544/5224354917";
  var ID_GECIS_TEST = "ca-app-pub-3940256099942544/1033173712";
  var ID_ODUL = "ca-app-pub-8747781588851121/1075279992";  // gerçek ödüllü reklam birimi
  var ID_GECIS = "ca-app-pub-8747781588851121/1750454459"; // gerçek geçiş reklamı birimi
  // ===================

  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return; // tarayıcıda sahte deneme reklamı kalır

  // Eklentiyi bul: önce Capacitor.Plugins, yoksa registerPlugin ile native eklentiye bağlan
  var AdMob = null, hata = "";
  try { AdMob = C.Plugins && C.Plugins.AdMob; } catch (e) {}
  if (!AdMob && typeof C.registerPlugin === "function") {
    try { AdMob = C.registerPlugin("AdMob"); } catch (e) { hata = "registerPlugin: " + (e && e.message); }
  }
  window.__adHata = AdMob ? "" : ("AdMob eklentisi yok " + hata);

  var sonHataBildirimi = 0;
  function bildir(m) {
    // Ad network 403/no-fill is not a gameplay error. Show one quiet, short notice
    // at most once per 30 seconds instead of stacking blocking-looking messages.
    var now = Date.now();
    if (now - sonHataBildirimi < 30000) return;
    sonHataBildirimi = now;
    try {
      var old = document.getElementById("arenaAdUnavailableNotice");
      if (old) old.remove();
      var t = document.createElement("div");
      t.id = "arenaAdUnavailableNotice";
      t.textContent = "Reklam şu anda kullanılamıyor. Oyuna devam edebilirsiniz.";
      t.style.cssText = "position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483000;max-width:88vw;background:rgba(25,38,65,.96);border:1px solid #527bb0;color:#fff;border-radius:12px;padding:9px 13px;font:600 12px system-ui,sans-serif;text-align:center;pointer-events:none";
      document.body.appendChild(t);
      setTimeout(function () { t.remove(); }, 2200);
    } catch (e) {}
  }

  var yukleniyor = null;
  function yukleGoster(ac) {
    try {
      if (yukleniyor) { yukleniyor.remove(); yukleniyor = null; }
      if (!ac) return;
      var t = document.createElement("div");
      t.textContent = "Reklam yükleniyor…";
      t.style.cssText = "position:fixed;left:50%;top:45%;transform:translateX(-50%);z-index:2147483000;background:rgba(20,28,60,.95);color:#fff;border:1px solid #4a5a9a;border-radius:14px;padding:12px 20px;font:700 15px system-ui,sans-serif";
      document.body.appendChild(t); yukleniyor = t;
    } catch (e) {}
  }

  function hataYaz(e) {
    var m = (e && (e.message || e.errorMessage || e.code)) || String(e);
    window.__adHata = String(m).slice(0, 80);
  }

  // Avrupa (AB/EEA, Birleşik Krallık, İsviçre) kullanıcıları için Google UMP onay penceresi.
  // Pencere yalnızca gerekli olduğu ülkelerde ve AdMob panelinde "Gizlilik ve mesajlaşma > GDPR" mesajı
  // yayımlandıysa açılır; başka yerlerde hiçbir şey göstermez. Hata olursa reklamlar yine çalışır
  // (onay gerekmeyen bölgeler etkilenmez). Uygulama başına bir kez sorulur, cevap cihazda saklanır.
  function onayAl() {
    if (typeof AdMob.requestConsentInfo !== "function") return;
    return Promise.resolve(AdMob.requestConsentInfo()).then(function (bilgi) {
      if (bilgi && bilgi.status === "REQUIRED" && bilgi.isConsentFormAvailable && typeof AdMob.showConsentForm === "function") {
        return AdMob.showConsentForm();
      }
    }).catch(hataYaz);
  }
  window.arenaReklamOnayi = function () { // ayarlardan tekrar açmak için (gizlilik seçenekleri)
    if (!AdMob) return Promise.resolve(false);
    var f = typeof AdMob.showPrivacyOptionsForm === "function" ? AdMob.showPrivacyOptionsForm : AdMob.showConsentForm;
    return f ? Promise.resolve(f.call(AdMob)).then(function () { return true; }).catch(function (e) { hataYaz(e); return false; }) : Promise.resolve(false);
  };

  var hazir = null;
  function baslat() {
    if (!AdMob) return Promise.reject(new Error("AdMob eklentisi APK içinde yok"));
    if (!hazir) {
      hazir = AdMob.initialize({ initializeForTesting: TEST })
        .then(onayAl)
        .catch(function (e) { hazir = null; throw e; });
    }
    return hazir;
  }
  baslat().catch(hataYaz);

  // olaylar: {ad: fonksiyon}; dinleyiciler kayıt olunca çözülen promise döner
  function dinle(olaylar) {
    var tutaclar = [];
    var hepsi = Promise.all(Object.keys(olaylar).map(function (ad) {
      return Promise.resolve(AdMob.addListener(ad, olaylar[ad])).then(function (h) { if (h) tutaclar.push(h); });
    }));
    return {
      hazir: hepsi,
      temizle: function () { tutaclar.forEach(function (h) { try { h.remove(); } catch (e) {} }); tutaclar = []; }
    };
  }

  function goster(tur, bitti) {
    var odul = tur === "odul";
    if (AdMob) window.__adHata = "";
    var bitisti = false, kazandi = false, dl = null, zamanAsimi;
    function son(ok) {
      if (bitisti) return;
      bitisti = true;
      clearTimeout(zamanAsimi);
      yukleGoster(false);
      if (dl) dl.temizle();
      if (!ok && window.__adHata) bildir("Reklam açılamadı: " + window.__adHata);
      bitti(ok);
    }
    yukleGoster(true);
    zamanAsimi = setTimeout(function () { if (!window.__adHata) window.__adHata = "zaman aşımı"; son(false); }, 25000);

    baslat().then(function () {
      var olaylar = {};
      if (odul) {
        olaylar.onRewardedVideoAdReward = function () { kazandi = true; };
        olaylar.onRewardedVideoAdDismissed = function () { son(kazandi); };
        olaylar.onRewardedVideoAdFailedToLoad = function (e) { hataYaz(e); son(false); };
        olaylar.onRewardedVideoAdFailedToShow = function (e) { hataYaz(e); son(false); };
      } else {
        olaylar.onInterstitialAdDismissed = function () { son(true); };
        olaylar.onInterstitialAdFailedToLoad = function (e) { hataYaz(e); son(false); };
        olaylar.onInterstitialAdFailedToShow = function (e) { hataYaz(e); son(false); };
      }
      dl = dinle(olaylar);
      var id = odul ? (TEST ? ID_ODUL_TEST : ID_ODUL) : (TEST ? ID_GECIS_TEST : ID_GECIS);
      return dl.hazir.then(function () {
        return odul ? AdMob.prepareRewardVideoAd({ adId: id }) : AdMob.prepareInterstitial({ adId: id });
      }).then(function () {
        clearTimeout(zamanAsimi); yukleGoster(false); // reklam yüklendi, gösterim süresi sınırsız
        return odul ? AdMob.showRewardVideoAd() : AdMob.showInterstitial();
      });
    }).catch(function (e) { hataYaz(e); son(false); });
  }

  // APK içindeysek HER ZAMAN tanımlı: eklenti yoksa sahte reklam yerine hata görünür
  window.cemberReklam = function (tur, bitti) { goster(tur, bitti); };
})();
