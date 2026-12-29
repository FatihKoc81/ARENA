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
  // Isolated diagnostic: only a verified signed-in owner test entitlement authorizes sample ads.
  // Guest/non-Test clients and all legacy billing fallback paths fail closed.
  function reklamHakki(w) { var c=reklamErisim(w).code; return c==="allow"||c==="ad-free"?c:"unknown"; }
  function reklamErisim(w) {
    try {
      if(w.ARENA_TEST!==true||!w.Capacitor||typeof w.Capacitor.isNativePlatform!=="function"||!w.Capacitor.isNativePlatform())return {code:"account",message:"Bu teşhis yalnız Android ARENA Test sürümünde kullanılabilir."};
      var auth = w.firebase && w.firebase.apps && w.firebase.apps.length && w.firebase.auth();
      var user = auth && auth.currentUser;
      if (!user) return {code:"account",message:"Hesap bağlantısı henüz tamamlanmadı. İnterneti ve oturum durumunu kontrol edip yeniden deneyin."};
      if (user.isAnonymous === true) return {code:"account",message:"Test reklamı için yetkili Google hesabıyla oturum açın."};
      var billing = w.ArenaBillingLicenseTest;
      var verifiedApi = billing && typeof billing.adEntitlement === "function";
      var access = verifiedApi ? billing.adEntitlement() : null;
      if (access === "ad-free") return {code:"ad-free",message:"Bu test hesabı reklamsız olarak ayarlandı."};
      if (access === "allow") return {code:"allow"};
      var diagnostic=verifiedApi&&typeof billing.adEntitlementStatus==="function"?billing.adEntitlementStatus():null;
      return {code:"entitlement",message:diagnostic&&typeof diagnostic.message==="string"&&diagnostic.message?diagnostic.message:"Reklam hakkı sunucudan doğrulanamadı. Test hesap servisini kontrol edin."};
    } catch (e) { return {code:"entitlement",message:"Reklam hakkı doğrulanamadı. Lütfen daha sonra yeniden deneyin."}; }
  }
  function consentGate(adMob, nativeConsent) {
    var initialized = false, valid = false, pending = null, epoch = 0, reason = "";
    function deny(text) { reason = text; return false; }
    function err(e) { return " (" + hataAcikla(e).slice(0,100) + ")"; }
    async function nativeAllows() {
      if (!nativeConsent || typeof nativeConsent.canRequestAds !== "function") return false;
      try { var r = await nativeConsent.canRequestAds(); return r && r.canRequestAds === true; }
      catch (_) { return false; }
    }
    async function run() {
      var generation = epoch;
      valid = false;
      if (!adMob || typeof adMob.requestConsentInfo !== "function" || !nativeConsent) return deny("Reklam servisi veya gizlilik bağlantısı hazır değil.");
      try {
        var info = await adMob.requestConsentInfo();
        if (!info || generation !== epoch) return deny("Reklam gizlilik durumu güncellendi. Yeniden deneyin.");
        if (info.status === "REQUIRED") {
          if (!info.isConsentFormAvailable || typeof adMob.showConsentForm !== "function") return deny("Reklam gizlilik ekranı şu anda alınamadı. Ayarlar bölümünden durumunu kontrol edebilirsiniz.");
          await adMob.showConsentForm();
        }
        var allowed = await nativeAllows();
        if (generation !== epoch || !allowed) return deny("Reklam gizlilik izni veya gerekli durum doğrulanmadı. Ayarlar → Reklamlar bölümünden mevcut seçenekleri görebilirsiniz.");
        if (!initialized) { try { await adMob.initialize({ initializeForTesting: true }); initialized = true; } catch(e) { return deny("Test reklam servisi başlatılamadı" + err(e)); } }
        allowed = await nativeAllows();
        if (generation !== epoch || !allowed) return deny("Reklam gizlilik durumu değişti. Yeniden deneyin.");
        reason = ""; valid = true; return true;
      } catch (e) { valid = false; return deny("Reklam gizlilik bilgisi alınamadı. İnterneti kontrol edin" + err(e)); }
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
    return { ready: ready, permits: permits, invalidate: invalidate, privacy: privacy, reason: function(){return reason;} };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { hataAcikla: hataAcikla, OLAY: OLAY, KOD: KOD, reklamHakki: reklamHakki, reklamErisim: reklamErisim, consentGate: consentGate };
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
      t.setAttribute?.("role","status"); t.setAttribute?.("aria-live","polite");
      t.textContent = m || "Reklam şu anda kullanılamıyor. Oyuna devam edebilirsiniz.";
      t.style.cssText = "position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483000;max-width:88vw;background:rgba(25,38,65,.96);border:1px solid #527bb0;color:#fff;border-radius:12px;padding:9px 13px;font:600 12px system-ui,sans-serif;text-align:center;pointer-events:none";
      document.body.appendChild(t);
      if (hep) {
        t.style.cssText += ";pointer-events:auto;bottom:calc(18px + env(safe-area-inset-bottom));font-size:14px;width:min(86vw,410px);padding:12px";
        var b = document.createElement("button"); b.textContent = "Tamam"; b.style.cssText="display:block;margin:10px auto 0;padding:7px 20px;border-radius:9px;border:1px solid #9eb5df;background:#24436a;color:white;font-weight:700";
        b.onclick=function(){t.remove();}; t.appendChild?.(b);
      } else setTimeout(function () { t.remove(); }, 2200);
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
    if (!AdMob) return "Reklam servisi bu sürümde yok";
    var access=reklamErisim(window);
    if(access.code!=="allow") return access.message;
    var v = null; try { v = JSON.parse(localStorage.getItem("arenaReklamSonHata") || "null"); } catch (x) {}
    var ok = 0; try { ok = Number(localStorage.getItem("arenaReklamSonBasari")) || 0; } catch (x) {}
    if (v && v.t > ok) return "Son reklam gelmedi: " + v.m;
    if (ok) return "Son test reklamı gösterildi ✓ · Gerçek ödül verilmedi";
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
  window.arenaReklamSonNeden = function(){return window.__adHata || "";};
  window.addEventListener("focus", function () { consent.invalidate(); });
  var adBusy = false, entitlementBusy = false;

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
    var access=reklamErisim(window);
    if(adBusy||entitlementBusy) { if(odul) bildir("Bir reklam işlemi zaten devam ediyor. Lütfen bekleyin.",true); bitti(!odul); return; }
    if(access.code!=="allow") { if(odul){window.__adHata="";hataYaz(access.message);bildir(access.message,true);} bitti(!odul); return; }
    if(!AdMob){if(odul){window.__adHata="";hataYaz("Reklam servisi hazır değil.");bildir(window.__adHata,true);}bitti(!odul);return;}
    adBusy = true;
    if (AdMob) window.__adHata = "";
    var bitisti = false, kazandi = false, dl = null, zamanAsimi;
    function son(ok) {
      if (bitisti) return;
      bitisti = true;
      adBusy = false;
      clearTimeout(zamanAsimi);
      yukleGoster(false);
      if (dl) dl.temizle();
      if (ok && odul) {
        // Even an SDK reward callback in this isolated diagnostic may NEVER grant game currency.
        window.__adHata = "Test reklamı tamamlandı. Gerçek ödül verilmedi.";
        bildir(window.__adHata,true);bitti(false);return;
      }
      if (!ok && odul && !window.__adHata) hataYaz("Reklam tamamlanmadı. Ödül eklenmedi.");
      if (!ok && window.__adHata) bildir("Reklam gelmedi: " + window.__adHata, odul);
      bitti(ok);
    }
    yukleGoster(true);
    zamanAsimi = setTimeout(function () { if (!window.__adHata) hataYaz("Reklam zaman aşımına uğradı. İnterneti kontrol edip yeniden deneyin."); son(false); }, 25000);

    consent.ready().then(async function (approved) {
      if (bitisti) return;
      if (!approved || !await consent.permits() || bitisti || reklamHakki(window) !== "allow") {
        if(odul && !bitisti) hataYaz(reklamErisim(window).message || consent.reason() || "Reklam gizlilik durumu değişti. Yeniden deneyin.");
        son(!odul); return;
      }
      var o = OLAY[odul ? "odul" : "gecis"], olaylar = {};
      if (odul) olaylar[o.odul] = function () { kazandi = true; };
      olaylar[o.kapandi] = function () { var ok=odul ? kazandi : true; if(ok) try{localStorage.setItem("arenaReklamSonBasari",String(Date.now()));}catch(_){} son(ok); };
      olaylar[o.yuklenemedi] = function (e) { hataYaz(e); }; // red de gelir; tekrar deneme kararını o verir
      olaylar[o.gosterilemedi] = function (e) { hataYaz(e); son(false); };
      dl = dinle(olaylar);
      var id = odul ? ID_ODUL_TEST : ID_GECIS_TEST;
      async function yukle() {
        if (bitisti || !await consent.permits() || bitisti || reklamHakki(window) !== "allow") throw Error(reklamErisim(window).message || "Reklam izni değişti. Yeniden deneyin.");
        return odul ? AdMob.prepareRewardVideoAd({ adId: id, isTesting: true }) : AdMob.prepareInterstitial({ adId: id, isTesting: true });
      }
      return dl.hazir.then(function(){ if (bitisti) { dl.temizle(); throw Error("Ad expired"); } return yukle(); }).catch(function (e) {
        // Stok yok / ağ: bir kez 2 sn sonra yeniden dene (ilk istekte sık görülür)
        hataYaz(e);
        if (bitisti || !/kod (2|3|9)\b/.test(window.__adHata || "")) throw e;
        return new Promise(function (r) { setTimeout(r, 2000); }).then(function () { if (bitisti) throw e; window.__adHata = ""; return yukle(); });
      }).then(async function () {
        if (bitisti) return;
        if (!await consent.permits() || bitisti || reklamHakki(window) !== "allow") { if(odul && !bitisti) hataYaz(reklamErisim(window).message || "Reklam gizlilik durumu değişti. Yeniden deneyin."); son(!odul); return; }
        clearTimeout(zamanAsimi); yukleGoster(false); // reklam yüklendi, gösterim süresi sınırsız
        window.__adHata = "";
        return odul ? AdMob.showRewardVideoAd() : AdMob.showInterstitial();
      });
    }).catch(function (e) { hataYaz(e); son(false); });
  }

  // APK içindeysek HER ZAMAN tanımlı: eklenti yoksa sahte reklam yerine hata görünür
  window.cemberReklam = function (tur, bitti) {
    // Explicit rewarded-ad tap retries unresolved/stale test entitlement; no reward,
    // ad SDK request or consent bypass while the signed-in account remains unknown.
    var billing=window.ArenaBillingLicenseTest;
    if(tur!=="odul"||reklamErisim(window).code!=="entitlement"||!billing||typeof billing.refreshAdEntitlement!=="function"||adBusy||entitlementBusy){goster(tur,bitti);return;}
    entitlementBusy=true;yukleGoster(true);
    Promise.resolve().then(function(){return billing.refreshAdEntitlement(true);}).catch(function(){}).finally(function(){
      entitlementBusy=false;yukleGoster(false);goster(tur,bitti);
    });
  };
})();
