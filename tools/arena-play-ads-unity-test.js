/* ARENA - AdMob reklamları (sadece APK içinde çalışır).
   rotasyon.js'in beklediği window.cemberReklam(tur, bitti) fonksiyonunu tanımlar.
   tur: "odul" (ödüllü, izlenince bitti(true)) veya "gecis" (bölüm arası geçiş reklamı). */
(function () {
  // ===== AYARLAR =====
  // This candidate is demo-only. Do not embed live ad unit IDs in test APKs/AABs.
  var ID_ODUL_TEST = "ca-app-pub-3940256099942544/5224354917";
  var ID_GECIS_TEST = "ca-app-pub-3940256099942544/1033173712";
  // ===================

  // AdMob hata kodları (LoadAdError.getCode). Kullanıcıya ve ayarlara anlaşılır neden yazılır.
  var KOD = {
    0: "AdMob iç hatası",
    1: "geçersiz istek: reklam birimi bu uygulama kimliğine ait değil ya da kimlik yanlış",
    2: "internet bağlantısı yok",
    3: "AdMob bu uygulamaya şu an reklam göndermiyor (stok yok / uygulama AdMob'da onay bekliyor)",
    8: "uygulama kimliği (APPLICATION_ID) geçersiz",
    9: "aracılık ağlarında reklam yok"
  };
  function hataAcikla(e) {
    if (e == null) return "";
    if (typeof e !== "object") return String(e).slice(0, 120);
    var kod = typeof e.code === "number" ? e.code : (/^\d+$/.test(String(e.code || "")) ? Number(e.code) : null);
    var m = String(e.message || e.errorMessage || "").trim();
    if (kod !== null) return (KOD[kod] || m || "bilinmeyen hata") + " (kod " + kod + (m && KOD[kod] ? ", " + m : "") + ")";
    return (m || String(e.code || "bilinmeyen hata")).slice(0, 120);
  }
  // Eklenti 6.x olay adları (eski "onInterstitialAd..." adları hiç tetiklenmiyordu: geçiş reklamı kapanınca oyun beklemede kalıyordu).
  var OLAY = {
    odul: { yuklendi: "onRewardedVideoAdLoaded", odul: "onRewardedVideoAdReward", kapandi: "onRewardedVideoAdDismissed", yuklenemedi: "onRewardedVideoAdFailedToLoad", gosterilemedi: "onRewardedVideoAdFailedToShow" },
    gecis: { yuklendi: "interstitialAdLoaded", kapandi: "interstitialAdDismissed", yuklenemedi: "interstitialAdFailedToLoad", gosterilemedi: "interstitialAdFailedToShow" }
  };
  // Signed-in entitlements are authoritative only after the current account's server
  // wallet has been resolved. Guests may receive ads; unknown accounts may not.
  function reklamHakki(w) {
    try {
      var auth = w.firebase && w.firebase.apps && w.firebase.apps.length && w.firebase.auth();
      var user = auth && auth.currentUser;
      if (!user) return "unknown";
      if (user.isAnonymous === true) return "allow";
      var billing = w.ArenaBillingMarket || w.ArenaBillingLicense || w.ArenaBillingLicenseTest;
      if (!billing || typeof billing.available !== "function" ||
          typeof billing.adFree !== "function" || billing.available() !== true) return "unknown";
      if (typeof billing.adEligibility === "function") { var status=billing.adEligibility(); return status==="allow"||status==="ad-free"?status:"unknown"; }
      return billing.adFree() === true ? "ad-free" : "allow";
    } catch (e) { return "unknown"; }
  }
  function consentGate(adMob, nativeConsent) {
    var initialized = false, valid = false, pending = null, epoch = 0;
    async function nativeAllows() {
      if (!nativeConsent || typeof nativeConsent.canRequestAds !== "function") return false;
      try { var r = await nativeConsent.canRequestAds(); return r && r.canRequestAds === true; }
      catch (_) { return false; }
    }
    async function run() {
      var generation = epoch;
      valid = false;
      if (!adMob || typeof adMob.requestConsentInfo !== "function") return false;
      try {
        var info = await adMob.requestConsentInfo();
        if (!info || generation !== epoch) return false;
        if (info.status === "REQUIRED") {
          if (!info.isConsentFormAvailable || typeof adMob.showConsentForm !== "function") return false;
          await adMob.showConsentForm();
        }
        var allowed = await nativeAllows();
        if (generation !== epoch || !allowed) return false;
        if (!initialized) { await adMob.initialize({ initializeForTesting: true }); initialized = true; }
        allowed = await nativeAllows();
        if (generation !== epoch || !allowed) return false;
        valid = true; return true;
      } catch (_) { valid = false; return false; }
    }
    async function ready() {
      if (valid) {
        var e = epoch, ok = await nativeAllows();
        if (valid && e === epoch && ok) return true;
        valid = false;
      }
      if (!pending) pending = run().finally(function () { pending = null; });
      return pending;
    }
    async function permits() { var e=epoch; if (!valid) return false; var ok=await nativeAllows(); return valid && epoch===e && ok; }
    function invalidate() { valid = false; epoch++; }
    async function privacy() {
      invalidate();
      try {
        if (pending) await pending;
        if (nativeConsent && typeof nativeConsent.showPrivacyOptionsForm === "function") await nativeConsent.showPrivacyOptionsForm();
        else if (adMob && typeof adMob.showPrivacyOptionsForm === "function") await adMob.showPrivacyOptionsForm();
        else return false;
        return await ready();
      } catch (_) { return false; }
    }
    return { ready: ready, permits: permits, invalidate: invalidate, privacy: privacy };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { hataAcikla: hataAcikla, OLAY: OLAY, KOD: KOD, reklamHakki: reklamHakki, consentGate: consentGate };
  if (typeof window === "undefined") return;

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
  function bildir(m, hep) {
    // Geçiş reklamı hatası en fazla 30 sn'de bir; oyuncunun bastığı ödüllü reklamda neden her seferinde yazılır.
    var now = Date.now();
    if (!hep && now - sonHataBildirimi < 30000) return;
    sonHataBildirimi = now;
    try {
      var old = document.getElementById("arenaAdUnavailableNotice");
      if (old) old.remove();
      var t = document.createElement("div");
      t.id = "arenaAdUnavailableNotice";
      t.textContent = m || "Reklam şu anda kullanılamıyor. Oyuna devam edebilirsiniz.";
      t.style.cssText = "position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483000;max-width:88vw;background:rgba(25,38,65,.96);border:1px solid #527bb0;color:#fff;border-radius:12px;padding:9px 13px;font:600 12px system-ui,sans-serif;text-align:center;pointer-events:none";
      document.body.appendChild(t);
      setTimeout(function () { t.remove(); }, hep ? 6000 : 2200);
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
    var m = hataAcikla(e) || "bilinmeyen hata";
    // Önce gelen kodlu olay (FailedToLoad) daha bilgilidir; ardından gelen kodsuz reddi onu silmesin.
    if (window.__adHata && /\(kod /.test(window.__adHata) && !/\(kod /.test(m)) return;
    window.__adHata = m.slice(0, 160);
    try { localStorage.setItem("arenaReklamSonHata", JSON.stringify({ t: Date.now(), m: window.__adHata })); } catch (x) {}
  }
  // Ayarlar ekranı için: son reklam durumu (hesap.js gösterir)
  window.arenaReklamDurum = function () {
    if (!AdMob) return "AdMob eklentisi bu sürümde yok";
    var v = null; try { v = JSON.parse(localStorage.getItem("arenaReklamSonHata") || "null"); } catch (x) {}
    var ok = 0; try { ok = Number(localStorage.getItem("arenaReklamSonBasari")) || 0; } catch (x) {}
    if (v && v.t > ok) return "Son reklam gelmedi: " + v.m;
    if (ok) return "Son reklam gösterildi ✓";
    return "Henüz reklam denenmedi";
  };

  // Capacitor AdMob 6 does not expose canRequestAds in its JS consent result.
  // Our Android UMP bridge reads the authoritative SDK state.
  var consentBridge = C.Plugins && C.Plugins.ArenaAdConsent;
  if (!consentBridge && typeof C.registerPlugin === "function") {
    try { consentBridge = C.registerPlugin("ArenaAdConsent"); } catch (_) {}
  }
  var consent = consentGate(AdMob, consentBridge);
  window.arenaReklamOnayi = function () { return consent.privacy(); };
  window.addEventListener("focus", function () { consent.invalidate(); });
  // Explicit demo variant; no live AdMob or Unity requests in this candidate.
  var adBusy = false, adPresentationUnconfirmed = false;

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
    if (adBusy || adPresentationUnconfirmed || reklamHakki(window) !== "allow") { if(odul)bildir("Reklam hakkı veya üyelik durumu doğrulanmadı; reklam gösterilmedi.",true); bitti(!odul,{beforeShowNoFill:false,showBegan:false}); return; }
    adBusy = true;
    if (AdMob) window.__adHata = "";
    var bitisti = false, kazandi = false, dl = null, zamanAsimi, showBegan=false, loadAttempted=false, finalNoFill=false;
    function son(ok) {
      if (bitisti) return;
      bitisti = true;
      adBusy = false;
      clearTimeout(zamanAsimi);
      yukleGoster(false);
      if (dl) dl.temizle();
      if (!ok && window.__adHata) bildir("Reklam gelmedi: " + window.__adHata, odul);
      bitti(ok,{beforeShowNoFill:finalNoFill&&!showBegan,showBegan:showBegan});
    }
    yukleGoster(true);
    zamanAsimi = setTimeout(function () { if (!window.__adHata) window.__adHata = "zaman aşımı"; son(false); }, 25000);

    consent.ready().then(async function (approved) {
      if (bitisti) return;
      if (!approved || !await consent.permits() || bitisti || reklamHakki(window) !== "allow") {
        son(!odul); return;
      }
      var o = OLAY[odul ? "odul" : "gecis"], olaylar = {};
      if (odul) olaylar[o.odul] = function () { if(!bitisti&&showBegan)kazandi=true; };
      olaylar[o.kapandi] = function () { if(!showBegan||bitisti)return; if(!odul||kazandi)try{localStorage.setItem("arenaReklamSonBasari",String(Date.now()));}catch(_){} son(odul ? kazandi : true); };
      olaylar[o.yuklenemedi] = function (e) { hataYaz(e); }; // red de gelir; tekrar deneme kararını o verir
      olaylar[o.gosterilemedi] = function (e) { hataYaz(e); son(false); };
      dl = dinle(olaylar);
      var id = odul ? ID_ODUL_TEST : ID_GECIS_TEST;
      async function yukle() {
        if (bitisti || !await consent.permits() || bitisti || reklamHakki(window) !== "allow") throw Error("Ad eligibility changed");
        loadAttempted=true; return odul ? AdMob.prepareRewardVideoAd({ adId: id, isTesting: true }) : AdMob.prepareInterstitial({ adId: id, isTesting: true });
      }
      return dl.hazir.then(function(){ if (bitisti) { dl.temizle(); throw Error("Ad expired"); } return yukle(); }).catch(function (e) {
        // Stok yok / ağ: bir kez 2 sn sonra yeniden dene (ilk istekte sık görülür)
        hataYaz(e);
        if (bitisti || !/kod (2|3|9)\b/.test(window.__adHata || "")) throw e;
        return new Promise(function (r) { setTimeout(r, 2000); }).then(function () { if (bitisti) throw e; window.__adHata = ""; return yukle(); });
      }).then(async function () {
        if (bitisti) return;
        if (!await consent.permits() || bitisti || reklamHakki(window) !== "allow") { son(!odul); return; }
        clearTimeout(zamanAsimi); yukleGoster(false); showBegan=true;
        window.__adHata = "";
        zamanAsimi=setTimeout(function(){adPresentationUnconfirmed=true;window.__adHata="Gösterim sona erdiği doğrulanamadı";son(false);},180000);
        return odul ? AdMob.showRewardVideoAd() : AdMob.showInterstitial();
      });
    }).catch(function (e) { hataYaz(e); finalNoFill=!bitisti&&loadAttempted&&!showBegan&&/kod (3|9)\b/.test(window.__adHata||""); son(false); });
  }

  // APK içindeysek HER ZAMAN tanımlı: eklenti yoksa sahte reklam yerine hata görünür
  var unity=null;try{unity=C.Plugins&&C.Plugins.ArenaUnityAds;}catch(_){}
  if(!unity&&typeof C.registerPlugin==="function"){try{unity=C.registerPlugin("ArenaUnityAds");}catch(_){}}
  var fallback=window.ArenaAdFallback&&window.ArenaAdFallback.create({
    primary:goster,backup:unity,eligibility:function(){return reklamHakki(window);},
    askConsent:function(){return window.confirm("Unity Ads bağımsız test reklamı açılacak. Kişiselleştirilmemiş test reklamı; gerçek kazanç veya ödeme yok. Devam edilsin mi?");},
    notify:function(message){bildir(message,true);},
    // Preserve the prior AdMob path. Unity diagnostic in an owner Play build does not grant test or real gold.
    allowLocalTestReward:false
  });
  window.cemberReklam=function(tur,bitti){if(fallback)fallback.show(tur,bitti);else goster(tur,bitti);};
  if(fallback)window.arenaUnityTest=function(){return fallback.diagnostic();};
})();
