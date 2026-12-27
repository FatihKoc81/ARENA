// arena.js: GERÇEK ZAMANLI SIRALAMA, DAVET, DÜELLO, MEYDAN OKU, TURNUVA
// Sunucu: Firebase Realtime Database (firebase-config.js doldurulmalı). Yapılandırma yoksa oyunlar
// ve puanlama normal çalışır, sadece çevrimiçi özellikler "kurulmadı" uyarısı verir.
//
// Bir oyunu düelloya eklemek için window.ArenaOyunlari.<id> = { ad, baslat(d, api), dur() } kaydet:
//   d.seed  : iki oyuncuda AYNI rastgele tohum (aynı soru/aynı sayılar için kullan)
//   api.ilerle(n, toplam)  : ilerlemeyi bildir (rakip görür)
//   api.bitti()            : oyunu ilk bitiren kazanır
//   api.elendi()           : oyuncu kaybetti (canı bitti vb.)
(function () {
  "use strict";
  var APP = window.ARENA_APP || "arena";
  var CFG = window.FIREBASE_CONFIG || null;
  var OYUN = window.ArenaOyunlari = window.ArenaOyunlari || {};
  var SURE_LIMIT = 300000;      // düello en fazla 5 dk
  var DAVET_SN = 90;            // davet bu kadar sn geçerli
  var TURNUVA_KISI = 4;
  var ATK = ((window.Ekonomi && window.Ekonomi.UYG) || "") + "arenaTurnuva";

  var db = null, kok = null, uid = null, offset = 0;
  var sira = [], onlineSet = {}, benSira = null, benYazi = "";
  var panel = null, sekme = "siralama";
  var duelAktif = null, meydan = null, turnuvaListe = [], turnuvaBen = null;

  // ---------- LİG SİSTEMİ ----------
  // Ligler: her biri 1-2-3 yıldızlı. Bronz ★ → Bronz ★★ → Bronz ★★★ → Gümüş ★ → ... → Şampiyon ★★★
  // Sezon her Pazartesi 00:00'da (TSİ) biter; aynı ligdeki oyuncular o haftaki LİG PUANINA (katsayılı oyun puanı + turnuva puanı) göre sıralanır.
  var LIGLER = ["Bronz", "Gümüş", "Altın", "Elmas", "Şampiyon"], LIG_MAX = LIGLER.length * 3 - 1;
  var YUKSELME = 0.30;   // ilk %30 üst lige çıkar
  var DUSME = 0.70;      // %70'ten sonrası (son %30) alt lige düşer; ikisinin arası kalır
  var MIN_GRUP = 4;      // ligde en az bu kadar puanlı oyuncu yoksa kimse yer değiştirmez
  var LIG_KISI = 100;    // her lig grubu 100 kişilik; dolunca yeni grup (yeni şehir) açılır
  // Her 100 kişilik gruba bir şehir adı verilir. Başlangıç ligi (Çırak ★) ilk grubu İstanbul Ligi'dir.
  var SEHIRLER = ["İstanbul", "Lizbon", "Barselona", "Paris", "Roma", "Venedik", "Floransa", "Viyana", "Prag", "Budapeşte",
    "Amsterdam", "Santorini", "Atina", "Dubrovnik", "Kopenhag", "Stockholm", "Edinburgh", "Dublin", "Kyoto", "Tokyo",
    "Seul", "Singapur", "Sidney", "Marakeş", "Kahire", "Dubai", "Havana", "Rio de Janeiro", "Buenos Aires", "Vancouver", "New York", "San Francisco"];
  var TP = { duello: 5, yariGalip: 20, yariMagl: 5, finalMagl: 15, sampiyon: 50, sampiyonlarKat: 2, sampiyonlarSampiyon: 100 };
  var LK = ((window.Ekonomi && window.Ekonomi.UYG) || "") + "arenaLig";
  var L = { tp: 0, tz: 0, lig: 0, hafta: "", hp: 0, grup: -1 };    // tp: turnuva puanı, tz: turnuva zaferi, hp: bu haftaki puan
  try { var lh = localStorage.getItem(LK); if (lh) { var lo = JSON.parse(lh) || {}; for (var lk in L) if (lo[lk] != null) L[lk] = lo[lk]; } } catch (e) {}
  var tpYuklendi = false, ligHazir = false, bekleyenTp = 0, bekleyenLp = 0, ligRef = null, ligGrup = [], siraTp = [], siraTur = "genel";
  var siraYuklendi = false, siraTpYuklendi = false, siraHata = "", siraTpHata = "";
  function ligAd(i) { i = Math.max(0, Math.min(LIG_MAX, i | 0)); return LIGLER[Math.floor(i / 3)] + " " + new Array(i % 3 + 2).join("★"); }
  function sehirAd(lig, g) {
    if (g < 0) return "";
    var n = SEHIRLER.length, i = (g + lig * 7) % n, tur = Math.floor(g / n);
    return SEHIRLER[i] + (tur ? " " + (tur + 1) : "") + " Ligi";
  }
  function ligTam() { return ligAd(L.lig) + (L.grup >= 0 ? " · " + sehirAd(L.lig, L.grup) : ""); }
  function ligKaydet() { try { localStorage.setItem(LK, JSON.stringify(L)); } catch (e) {} }
  function haftaKey() {
    var d = new Date(Date.now() + 3 * 3600 * 1000), p = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86400000);
    return String(p.getUTCFullYear() * 10000 + (p.getUTCMonth() + 1) * 100 + p.getUTCDate());
  }

  // ---------- yardımcılar ----------
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function adGecerli(ad) { return !!ad && ad !== "Oyuncu" && !/^Oyuncu[0-9]{4}$/.test(ad); }
  function adim() {
    var ad = window.Ekonomi && window.Ekonomi.ad && window.Ekonomi.ad();
    if (adGecerli(ad)) return ad;
    try {
      var u = firebase && firebase.auth && firebase.auth().currentUser;
      if (u && !u.isAnonymous && u.displayName) return String(u.displayName).trim().slice(0, 18) || "Oyuncu";
    } catch (e) {}
    return ad || "Oyuncu";
  }
  function ligIsimleriniTamamla(liste, hafta, lig, grup) {
    if (!liste || !liste.length) return Promise.resolve(liste || []);
    return Promise.all(liste.map(function (x) {
      if (adGecerli(x.ad)) return Promise.resolve(x);
      return kok.child("users/" + x.uid + "/ad").once("value").then(function (snap) {
        var ad = snap.val();
        if (!adGecerli(ad)) return x;
        x.ad = ad;
        // Eski lig kaydındaki genel "Oyuncu" metnini gerçek, herkese açık profil adıyla onar.
        return kok.child("ligPuan/" + hafta + "/" + lig + "/" + grup + "/" + x.uid + "/ad").set(ad).then(function () { return x; }).catch(function () { return x; });
      }).catch(function () { return x; });
    }));
  }
  function fmt(n) { return (n || 0).toLocaleString("tr-TR"); }
  // Hesaplı (Google vb.) oyuncu mu? Misafir kuralı gereği yalnız "Oyuncu"/"OyuncuNNNN" adı alabilir.
  function benHesapli() { try { var u = firebase.auth().currentUser; return !!(u && !u.isAnonymous); } catch (e) { return false; } }
  function hesapli(x) { return x.uid === uid ? benHesapli() : (x.g === true || adGecerli(x.ad)); }
  // Puanı yüksek olan önde; puan eşitse hesapla girenler misafirlerin önünde (sahip 2026-12-18).
  function siraDiz(a, alan) {
    return a.map(function (x, i) { return { x: x, i: i, h: hesapli(x) ? 1 : 0 }; }).sort(function (p, q) {
      return ((q.x[alan] || 0) - (p.x[alan] || 0)) || (q.h - p.h) || (p.i - q.i);
    }).map(function (o) { return o.x; });
  }
  function simdi() { return Date.now() + offset; }
  function ts() { return firebase.database.ServerValue.TIMESTAMP; }
  function ana() { var h = document.querySelector("h1"); if (h) h.click(); }
  function karistir(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function oyunAd(id) {
    if (OYUN[id] && OYUN[id].ad) return OYUN[id].ad;
    try { var d = window.ArenaHub && ArenaHub.defs && ArenaHub.defs[id]; if (d && d.name) return d.name; } catch (e) {}
    return id;
  }
  // Düellosu olmayan oyunlar Oyun Odası üzerinden (oda kodu) oynanır.
  function odaOyunlari() { try { return (window.ArenaOda && ArenaOda.oyunlar) ? ArenaOda.oyunlar() : []; } catch (e) { return []; } }
  function odaOyunu(id) { return !OYUN[id] && odaOyunlari().some(function (o) { return o.id === id; }); }
  function removed304(id){return id==="blokbulmaca"||id==="halkalar";}
  function retired(id){return removed304(id)||id==="colorMemory"||id==="game2048"||id==="wordScramble"||id==="ticTacToe"||id==="mathSprint"||id==="ipUstasi";}
  function oyunVar(id) { return !!id && !retired(id) && (!!OYUN[id] || odaOyunu(id)); }
  // Sıralama/istek paneli açık kalırsa başlayan oyunun önünde durur: oyuna/odaya girerken kapatılır
  function panelKapat() { try { if (panel) panel.classList.remove("show"); } catch (e) {} }
  function oyunaGir(v) {
    if(!v||retired(v.oyun))return;
    panelKapat();
    if (v.duel) { duelAc(v.duel); return; }
    if (v.oda && window.ArenaOda) ArenaOda.katil(v.oda);
  }
  function odaKurIcin(oyun) {
    return new Promise(function (ok, red) {
      if (removed304(oyun) || !window.ArenaOda || !ArenaOda.kurKod) { red(new Error("oda")); return; }
      panelKapat();
      ArenaOda.kurKod(oyun, ok, red);
    });
  }

  // ---------- görünüm (CSS) ----------
  var css = document.createElement("style");
  css.textContent =
    "#ana>.btn.arKart{order:var(--sira);margin:0;width:auto;height:72px;padding:6px;border-radius:20px;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:8px;font-size:clamp(14px,4.2vw,16px);font-weight:700;border:2px solid rgba(255,255,255,.2);background:var(--kc)!important;color:#fff!important}" +
    "#ana>.btn.arKart .ar-ik{font-size:28px;line-height:1}" +
    "@media (max-height:860px){#ana>.btn.arKart{height:60px;gap:6px;padding:4px}#ana>.btn.arKart .ar-ik{font-size:24px}}" +
    "@media (max-height:700px){#ana>.btn.arKart{height:52px}}" +
    ".ar-afisK{position:fixed;left:0;right:0;top:calc(env(safe-area-inset-top) + 6px);z-index:100010;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;padding:0 10px}" +
    ".ar-afis{pointer-events:auto;width:min(100%,440px);box-sizing:border-box;background:#101a38;border:2px solid #ffb300;border-radius:16px;padding:10px 12px;color:#fff;font:600 15px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.6)}" +
    ".ar-ab{display:flex;gap:8px;margin-top:8px}" +
    ".ar-b{flex:1;border:0;border-radius:12px;padding:10px 6px;font:800 15px system-ui,sans-serif;color:#fff;background:#2fb81a;cursor:pointer}.ar-b.gri{background:#6b7280}" +
    ".ar-pn{position:fixed;inset:0;z-index:99990;background:#080c20;display:none;flex-direction:column;color:#fff;font-family:system-ui,sans-serif;padding-top:env(safe-area-inset-top)}" +
    ".ar-pn.show{display:flex}" +
    ".ar-ph{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;box-sizing:border-box;height:var(--bas-yuk,58px);padding:0;margin:0;font-family:Roboto,system-ui,sans-serif;font-size:var(--bas-yazi,clamp(22px,7vw,30px));font-weight:800;letter-spacing:.3px;line-height:1;white-space:nowrap;text-shadow:0 1px 6px rgba(0,0,0,.7);background:rgba(8,12,32,.96);border-bottom:1px solid #1d2540}" +
    ".ar-ph .hl{font-style:normal;justify-self:end;margin-right:.3em}.ar-ph .hl.hs{justify-self:start;margin:0 0 0 .3em;transform:scaleX(-1)}" +
    ".ar-ph .ar-x{position:absolute;right:14px;top:50%;transform:translateY(-50%)}" +
    ".ar-x{border:0;background:#222f45;color:#fff;border-radius:10px;width:38px;height:38px;font-size:18px;cursor:pointer}" +
    ".ar-tabs{display:flex;gap:6px;padding:8px 10px}" +
    ".ar-tab{flex:1;border:2px solid #4a5a9a;background:#101a38;color:#8e9bc4;border-radius:12px;padding:9px 2px;font:700 14px system-ui,sans-serif;cursor:pointer}.ar-tab.on{background:#3b5bd6;color:#fff;border-color:#7d97ff}" +
    ".ar-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:4px 12px calc(16px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}" +
    ".ar-ben{background:#14204a;border:2px solid #ffb300;border-radius:14px;padding:10px;margin:6px 0 10px;text-align:center;font-size:16px}" +
    ".ar-sr{display:flex;align-items:center;gap:8px;background:#101a38;border:1px solid #2b3a72;border-radius:12px;padding:8px 10px;margin-bottom:6px}" +
    ".ar-sr.me{border-color:#ffb300;background:#241d08}" +
    ".ar-no{min-width:34px;padding:0 2px;text-align:center;font-weight:800;color:#ffe27a}" +
    ".ar-ad{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}" +
    ".ar-on{width:9px;height:9px;border-radius:50%;background:#22c55e;flex:none}" +
    ".ar-pu{font-weight:800;color:#ffe27a}" +
    ".ar-sr.k{padding:5px 10px;margin-bottom:5px}.ar-sr.k .ar-dv{padding:4px 10px}.ar-sr .ar-ak{margin-right:6px;font-size:14px;font-weight:800}" +
    ".ar-dv{border:0;border-radius:10px;background:#a3231c;color:#fff;font-size:16px;padding:6px 10px;cursor:pointer}.ar-dv[disabled]{opacity:.3}" +
    ".ar-bos{text-align:center;color:#8e9bc4;padding:24px 8px}" +
    ".ar-ara{display:none;gap:6px;padding:0 10px 6px}.ar-ara.show{display:flex}.ar-ai{flex:1;min-width:0;box-sizing:border-box;border:2px solid #4a5a9a;background:#101a38;color:#fff;border-radius:12px;padding:9px 10px;font:600 16px system-ui,sans-serif;outline:0}.ar-ai:focus{border-color:#7d97ff}.ar-ag{border:0;border-radius:12px;background:#a3231c;color:#fff;padding:0 14px;font:800 14px system-ui,sans-serif;cursor:pointer;white-space:nowrap}" +
    ".ar-alt{flex:1;border:2px solid #4a5a9a;background:#101a38;color:#8e9bc4;border-radius:12px;padding:8px 2px;font:700 13px system-ui,sans-serif;cursor:pointer}.ar-alt.on{background:#7a5a00;color:#fff;border-color:#ffb300}" +
    ".ar-lgs{display:block;font-size:11px;font-weight:600;color:#8e9bc4}.ar-sr.yuk{border-color:#22c55e}.ar-sr.dus{border-color:#ef4444}" +
    ".ar-tb{width:100%;border-collapse:collapse;font-size:14px}.ar-tb td,.ar-tb th{padding:8px 4px;border-bottom:1px solid #1d2540;text-align:right}.ar-tb td:first-child,.ar-tb th:first-child{text-align:left}.ar-tb th{color:#8e9bc4;font-weight:600}.ar-tb tr.top td{font-weight:800;color:#ffe27a;border-bottom:0}" +
    ".ar-bt{display:block;width:100%;border:0;border-radius:14px;padding:13px;margin:8px 0;font:800 16px system-ui,sans-serif;color:#fff;background:#3b5bd6;cursor:pointer}.ar-bt.gri{background:#6b7280}.ar-bt.kirmizi{background:#a3231c}" +
    ".ar-kt{background:#101a38;border:2px solid #4a5a9a;border-radius:14px;padding:10px 12px;margin:8px 0}" +
    ".ar-kt h4{margin:0 0 6px;font-size:16px}.ar-mc{display:flex;justify-content:space-between;gap:6px;padding:5px 0;font-size:14px}" +
    ".ar-sy{position:fixed;inset:0;z-index:100003;background:rgba(0,0,0,.88);display:none;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:system-ui,sans-serif;text-align:center}.ar-sy.show{display:flex}" +
    ".ar-sy-a{font-size:22px;font-weight:800;padding:0 20px}.ar-sy-n{font-size:120px;font-weight:900;color:#ffb300;line-height:1.1}" +
    ".ar-dbar{position:fixed;left:0;right:0;top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top));height:28px;z-index:49;display:none;align-items:center;justify-content:space-between;gap:6px;padding:0 12px;background:#2a0d0d;border-bottom:1px solid #6b1d1d;color:#fff;font:700 13px system-ui,sans-serif;white-space:nowrap}" +
    ".ar-dbar.show{display:flex}.ar-dbar span{overflow:hidden;text-overflow:ellipsis}.ar-dbar .t{color:#ffe27a}" +
    "body.arDuel{padding-top:calc(var(--bas-yuk,58px) + env(safe-area-inset-top) + 40px)!important}";
  document.head.appendChild(css);

  // ---------- bildirim / afiş ----------
  function afisKap() {
    var k = document.querySelector(".ar-afisK");
    if (!k) { k = document.createElement("div"); k.className = "ar-afisK"; document.body.appendChild(k); }
    return k;
  }
  function afis(html, ops, sn) {
    var d = document.createElement("div"), t;
    d.className = "ar-afis";
    d.innerHTML = "<div>" + html + '</div><div class="ar-ab"></div>';
    var ab = d.querySelector(".ar-ab");
    function kapat() { clearTimeout(t); if (d.parentNode) d.parentNode.removeChild(d); }
    (ops || []).forEach(function (o) {
      var b = document.createElement("button");
      b.className = "ar-b " + (o.c || ""); b.textContent = o.t;
      b.onclick = function () { kapat(); if (o.f) o.f(); };
      ab.appendChild(b);
    });
    if (!(ops && ops.length)) ab.style.display = "none";
    t = setTimeout(kapat, (sn || 4) * 1000);
    afisKap().appendChild(d);
    return kapat;
  }
  function toast(m) { return afis(m, null, 3.5); }

  // Uygulama bildirimi: APK'da LocalNotifications eklentisi varsa onu, tarayıcıda Notification API'yi kullanır.
  function bildirimIzni() {
    try {
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().then(function (p) { if (p === "granted") webPushKur(); }).catch(function () {});
      } else if ("Notification" in window && Notification.permission === "granted") webPushKur();
    } catch (e) {}
    try {
      var LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
      if (LN && LN.requestPermissions) LN.requestPermissions();
    } catch (e) {}
  }
  // Uygulama açıkken gelen bildirim: kısa zil + titreşim (sistem bildirimi bu durumda ses çalmaz)
  var zilCtx = null;
  function zil() {
    try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) {}
    try {
      zilCtx = zilCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (zilCtx.state === "suspended") zilCtx.resume();
      [[880, 0], [1175, 0.13], [1568, 0.26]].forEach(function (n) {
        var o = zilCtx.createOscillator(), g = zilCtx.createGain(), t = zilCtx.currentTime + n[1];
        o.type = "sine"; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        o.connect(g); g.connect(zilCtx.destination); o.start(t); o.stop(t + 0.32);
      });
    } catch (e) {}
  }
  function bildirim(baslik, govde) {
    try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) {}
    try {
      var LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
      if (LN && LN.schedule) { LN.schedule({ notifications: [{ id: Date.now() % 2000000000, title: baslik, body: govde }] }); return; }
    } catch (e) {}
    try { if ("Notification" in window && Notification.permission === "granted") new Notification(baslik, { body: govde }); } catch (e) {}
  }

  function cevrimici(goster) {
    if (db && uid) return true;
    if (goster) toast(db ? "Bağlanıyor… birkaç saniye sonra tekrar dene." : "Çevrimiçi özellikler henüz kurulmadı (firebase-config.js).");
    return false;
  }

  // ---------- bağlantı ----------
  function baslat() {
    if (!CFG || !CFG.apiKey || /BURAYA/.test(CFG.apiKey) || typeof firebase === "undefined") return;
    try {
      if (!firebase.apps.length) firebase.initializeApp(CFG);
      db = firebase.database();
    } catch (e) { db = null; return; }
    kok = db.ref("apps/" + APP);
    db.ref(".info/serverTimeOffset").on("value", function (s) { offset = s.val() || 0; });
    // Misafir girişi SADECE hiç oturum yoksa yapılır; yoksa e-posta oturumunu ezip her yenilemede çıkış yaptırır.
    firebase.auth().onAuthStateChanged(function (u) {
      if (u) { if (u.uid !== uid) { uid = u.uid; baglan(); } }
      else firebase.auth().signInAnonymously().catch(function (e) { try { console.warn("Arena giriş:", e && e.message); } catch (x) {} });
    });
  }

  var yazT = null;
  function kullaniciYaz(hemen) {
    if (!kok || !uid) return;
    clearTimeout(yazT);
    yazT = setTimeout(function () {
      var o = { ad: adim(), puan: Puan.toplam(), eller: Puan.eller(), g: benHesapli(), t: ts() };
      if (tpYuklendi) { o.tp = L.tp; o.tz = L.tz; o.lig = L.lig; }   // sunucudaki değer okunmadan sıfırla ezme
      var ref = kok.child("users/" + uid);
      ref.update(o).catch(function () {
        // Kural adı reddetti (ör. Google adı henüz kimlik jetonunda yok). Jetonu yenileyip bir kez daha dene;
        // yine olmazsa adı göndermeden kaydet ki puan/lig yine de güncellensin.
        var u = null;
        try { u = firebase.auth().currentUser; } catch (e) {}
        var yenile = u && !u.isAnonymous ? u.getIdToken(true) : Promise.reject();
        return yenile.then(function () { return ref.update(o); }).catch(function () {
          var adsiz = {}; for (var k in o) if (k !== "ad") adsiz[k] = o[k];
          return ref.update(adsiz);
        });
      }).catch(function (e) { try { console.warn("ARENA kullanıcı kaydı:", e && e.message); } catch (x) {} });
    }, hemen ? 0 : 1500);
  }

  // ESKİ KLASÖRLERDEN TAŞIMA (her oyuncu için tek seferlik, otomatik):
  // Eski klasörlerdeki puan / turnuva puanı / lig bu oyuncunun yeni klasördeki kaydıyla birleştirilir (büyük olan kalır).
  var ESKI_APPLER = []; // Yeni ARENA eski uygulamalardan veri aktarmaz
  function eskiTasi() {
    var bayrak = "arena_tasindi_" + APP + "_" + uid;
    try { if (localStorage.getItem(bayrak)) return Promise.resolve(); } catch (e) {}
    var eskiler = ESKI_APPLER.filter(function (a) { return a !== APP; });
    return Promise.all(eskiler.map(function (a) {
      return db.ref("apps/" + a + "/users/" + uid).once("value").then(function (x) { return x.val(); }).catch(function () { return null; });
    })).then(function (liste) {
      var yeni = null;
      return kok.child("users/" + uid).once("value").then(function (s) {
        yeni = s.val() || {};
        var m = {}, sayilar = ["puan", "tp", "tz", "lig"], degisti = false;
        liste.forEach(function (o) {
          if (!o || typeof o !== "object") return;
          ["ad", "eller", "t"].forEach(function (k) { if (o[k] != null && yeni[k] == null && m[k] == null) m[k] = o[k]; });
          sayilar.forEach(function (k) {
            var a = typeof o[k] === "number" ? o[k] : null;
            var mevcut = m[k] != null ? m[k] : (typeof yeni[k] === "number" ? yeni[k] : null);
            if (a != null && (mevcut == null || a > mevcut)) m[k] = a;
          });
        });
        for (var k in m) { if (yeni[k] !== m[k]) degisti = true; }
        if (!degisti) return;
        if (yeni.ad == null && m.ad == null) return;
        if (yeni.puan == null && m.puan == null) m.puan = 0;
        return kok.child("users/" + uid).update(m);
      });
    }).then(function () {
      try { localStorage.setItem(bayrak, "1"); } catch (e) {}
    }).catch(function () {});
  }

  var onlineNabiz = null;
  function baglan() {
    // varlık (çevrimiçi göstergesi)
    db.ref(".info/connected").on("value", function (s) {
      if (s.val() !== true) return;
      // Son görülme zamanı (sahip isteği 2026-12-19): sayaç yalnız son 3 dk'da görüleni sayar; uygulama öne gelince ve 60 sn'de bir tazelenir.
      var r = kok.child("online/" + uid);
      r.onDisconnect().remove(); r.set(firebase.database.ServerValue.TIMESTAMP);
      if (!onlineNabiz) {
        onlineNabiz = setInterval(function () { if (document.visibilityState !== "hidden") kok.child("online/" + uid).set(firebase.database.ServerValue.TIMESTAMP).catch(function () {}); }, 60000);
        document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") kok.child("online/" + uid).set(firebase.database.ServerValue.TIMESTAMP).catch(function () {}); });
      }
      // ÇEVRİMİÇİ SAYACI: tek bir sayı (liste indirmek yerine). Bağlantı koparsa sunucu otomatik 1 azaltır.
      var cv = kok.child("cevrimici");
      cv.onDisconnect().set(firebase.database.ServerValue.increment(-1)).then(function () {
        return cv.set(firebase.database.ServerValue.increment(1));
      }).catch(function () {});
      kullaniciYaz(true);
    });
    // turnuva puanı / lig bilgisini sunucudan al (başka cihazdaki değerle birleştir), sonra sezonu kontrol et
    Promise.resolve().then(function () { return kok.child("users/" + uid).once("value"); }).then(function (s) {
      var v = s.val() || {};
      if ((v.tp || 0) > L.tp) L.tp = v.tp;
      if ((v.tz || 0) > L.tz) L.tz = v.tz;
      if (!L.hafta && v.lig != null) L.lig = Math.max(0, Math.min(LIG_MAX, v.lig | 0));
      // Bu cihazdaki el sayıları sunucudakinden azsa (yeniden kurulum, veri silme) önce birleştir:
      // yoksa kullaniciYaz küçük yerel toplamla sunucudaki puanı ezer.
      if (Puan.birlestir && Puan.birlestir(v.eller)) sonToplam = Puan.toplam();
    }).catch(function () {}).then(function () {
      tpYuklendi = true; ligKaydet(); kullaniciYaz(true); donemKontrol();
      setInterval(function () { if (ligHazir && L.hafta !== haftaKey()) { ligHazir = false; donemKontrol(); } }, 60000);
    });
    // turnuva puanı sıralaması (ilk 100)
    kok.child("users").orderByChild("tp").limitToLast(100).on("value", function (s) {
      var a = [];
      s.forEach(function (c) { var v = c.val() || {}; if ((v.tp || 0) > 0) a.push({ uid: c.key, ad: v.ad || "Oyuncu", tp: v.tp || 0, lig: v.lig | 0, g: v.g === true }); });
      a.reverse(); siraTp = siraDiz(a, "tp"); siraTpYuklendi = true; siraTpHata = ""; yenile();
    }, function (err) { siraTpYuklendi = true; siraTpHata = err && err.message || "Turnuva sıralaması okunamadı"; console.warn("ARENA turnuva sıralaması:", err); yenile(); });
    // Genel sıralama (ilk 100, gerçek zamanlı). Hata halinde sonsuz yükleniyor yerine açıklama göster.
    kok.child("users").orderByChild("puan").limitToLast(100).on("value", function (s) {
      var a = [];
      s.forEach(function (c) { var v = c.val() || {}; a.push({ uid: c.key, ad: v.ad || "Oyuncu", puan: v.puan || 0, lig: v.lig | 0, g: v.g === true }); });
      a.reverse(); sira = siraDiz(a, "puan"); siraYuklendi = true; siraHata = ""; siraHesapla();
    }, function (err) { siraYuklendi = true; siraHata = err && err.message || "Genel sıralama okunamadı"; console.warn("ARENA genel sıralama:", err); yenile(); });
    setTimeout(function () {
      if (!siraYuklendi) { siraYuklendi = true; siraHata = "Sunucudan sıralama yanıtı alınamadı. Firebase veritabanı kurallarını kontrol edin."; yenile(); }
      if (!siraTpYuklendi) { siraTpYuklendi = true; siraTpHata = "Turnuva sıralaması henüz yanıt vermedi."; yenile(); }
    }, 9000);
    // gelen davetler
    kok.child("invites/" + uid).on("child_added", davetGeldi);
    istekDinle();
    pushKur();
    // Web bildiriminden açılış: ...#b=<olay>|<id>|<gönderen>
    if (bekleyenHash) { var bh = bekleyenHash; bekleyenHash = null; setTimeout(function () { bildirimDokunuldu(bh); }, 600); }
    // Meydan Oku eşleşmesi
    kok.child("meydan/eslesme/" + uid).on("value", function (s) {
      var id = s.val(); if (!id) return;
      s.ref.remove();
      if (meydan && meydan.bekliyor) { meydanBitir(); duelAc(id); }
    });
    // açık turnuvalar
    kok.child("turnuva").orderByChild("durum").equalTo("bekliyor").limitToLast(20).on("value", function (s) {
      var a = [];
      s.forEach(function (c) { var v = c.val() || {}; if (!removed304(v.oyun) && simdi() - (v.t || 0) < 15 * 60000) a.push({ id: c.key, v: v }); });
      turnuvaListe = a.reverse(); yenile();
    });
    var kayitli = null;
    try { kayitli = localStorage.getItem(ATK); } catch (e) {}
    if (kayitli) turnuvaBagla(kayitli);
  }

  function ligDinle() {
    if (ligRef) { try { ligRef.off(); } catch (e) {} ligRef = null; }
    ligGrup = [];
    if (L.grup < 0) { yenile(); return; }
    ligRef = kok.child("ligPuan/" + L.hafta + "/" + L.lig + "/" + L.grup).orderByChild("p").limitToLast(LIG_KISI);
    var dinlenenHafta = L.hafta, dinlenenLig = L.lig, dinlenenGrup = L.grup;
    ligRef.on("value", function (s) {
      var a = [];
      s.forEach(function (c) { var v = c.val() || {}; if ((v.p || 0) > 0) a.push({ uid: c.key, ad: v.ad || "Oyuncu", p: v.p, g: v.g === true }); });
      a.reverse();
      ligIsimleriniTamamla(a, dinlenenHafta, dinlenenLig, dinlenenGrup).then(function (son) {
        // Önceki lig/hafta dinleyicisinin geç gelen sonucu yeni ekranı ezmesin.
        if (L.hafta !== dinlenenHafta || L.lig !== dinlenenLig || L.grup !== dinlenenGrup) return;
        ligGrup = siraDiz(son, "p"); yenile();
      });
    });
  }
  // Bu hafta ilk puanını alan oyuncuyu o liginin dolmamış grubuna yerleştirir (100 kişilik)
  var grupP = null;
  function grupBul() {
    if (L.grup >= 0) return Promise.resolve();
    if (grupP) return grupP;
    var h = L.hafta, l = L.lig;
    grupP = kok.child("ligSayi/" + h + "/" + l).transaction(function (v) { return (v || 0) + 1; }).then(function (r) {
      if (r.committed && L.hafta === h && L.lig === l && L.grup < 0) {
        L.grup = Math.floor((r.snapshot.val() - 1) / LIG_KISI); ligKaydet(); ligDinle();
        afis("🏙️ <b>" + esc(sehirAd(l, L.grup)) + "</b>'na yerleştin!<br>" + esc(ligAd(l)), null, 5);
      }
      grupP = null;
    }).catch(function () { grupP = null; });
    return grupP;
  }
  function ligYaz() {
    if (!kok || !uid || L.hp <= 0) return;
    grupBul().then(function () {
      if (L.grup >= 0) kok.child("ligPuan/" + L.hafta + "/" + L.lig + "/" + L.grup + "/" + uid).set({ ad: adim(), p: L.hp, g: benHesapli() });
    });
  }
  function tpEkle(n) {
    if (!(n > 0)) return;
    if (!ligHazir) { bekleyenTp += n; return; }
    tpUygula(n);
  }
  function tpUygula(n) {
    L.tp += n; L.hp += n; ligKaydet(); ligYaz(); kullaniciYaz(true); yenile();
  }
  // LİG PUANI = bu hafta oyunlardan kazanılan puan (el × elin puanı × oyun katsayısı, puan.js) + turnuva puanı.
  function lpEkle(n) {
    n = Math.round(n);
    if (!(n > 0)) return;
    if (!ligHazir) { bekleyenLp += n; return; }
    L.hp = Math.min(999999, L.hp + n); ligKaydet(); ligYaz(); yenile();
  }
  // Yeni hafta başladıysa geçen haftanın sonucuna göre yüksel / düş / kal
  function donemKontrol() {
    var hk = haftaKey();
    function bitir() {
      L.hafta = hk; L.hp = 0; L.grup = -1; ligKaydet(); ligHazir = true; ligDinle();
      if (bekleyenLp) { var lp = bekleyenLp; bekleyenLp = 0; lpEkle(lp); }
      if (bekleyenTp) { var n = bekleyenTp; bekleyenTp = 0; tpUygula(n); } else kullaniciYaz(true);
      yenile();
    }
    if (!L.hafta || L.hafta === hk || L.hp <= 0 || L.grup < 0) { bitir(); return; }
    var eskiH = L.hafta, eskiL = L.lig, eskiG = L.grup, bp = L.hp;
    kok.child("ligPuan/" + eskiH + "/" + eskiL + "/" + eskiG).orderByChild("p").limitToLast(LIG_KISI).once("value").then(function (s) {
      var n = 0, ustte = 0;
      s.forEach(function (c) { var p = (c.val() || {}).p || 0; if (p > 0) { n++; if (p > bp) ustte++; } });
      var sira = ustte + 1, oran = n ? sira / n : 1, yeni = eskiL;
      if (n >= MIN_GRUP) {
        if (oran <= YUKSELME && eskiL < LIG_MAX) yeni = eskiL + 1;
        else if (oran > DUSME && eskiL > 0) yeni = eskiL - 1;
      }
      L.lig = yeni;
      var sh = sehirAd(eskiL, eskiG), m = "<b>" + esc(sh) + "</b> sezonu bitti: <b>" + sira + ".</b> oldun (" + n + " oyuncu).<br>";
      if (yeni > eskiL) afis("📈 <b>Lig atladın!</b><br>" + m + esc(ligAd(eskiL)) + " → <b>" + esc(ligAd(yeni)) + "</b>", null, 8);
      else if (yeni < eskiL) afis("📉 <b>Lig düştün</b><br>" + m + esc(ligAd(eskiL)) + " → <b>" + esc(ligAd(yeni)) + "</b>", null, 8);
      else afis("🏅 " + m + "<b>" + esc(ligAd(yeni)) + "</b> ligindesin, yerinde kaldın.", null, 6);
      bildirim("🏅 Lig sezonu bitti", sh + ": " + sira + ". oldun" + (yeni === eskiL ? "" : " → " + ligAd(yeni)));
      bitir();
    }).catch(function () { setTimeout(donemKontrol, 20000); });   // okunamazsa puan kaybolmasın, tekrar dene
  }

  function siraHesapla() {
    var i = -1;
    for (var k = 0; k < sira.length; k++) if (sira[k].uid === uid) { i = k; break; }
    if (i >= 0) { benSira = i + 1; benYazi = "#" + benSira; sonra(); return; }
    kok.child("users").orderByChild("puan").startAt(Puan.toplam() + 1).limitToFirst(1000).once("value").then(function (s) {
      var n = s.numChildren(); benSira = n + 1; benYazi = n >= 1000 ? "#1000+" : "#" + (n + 1); sonra();
    });
  }
  function sonra() { if (window.Ekonomi && window.Ekonomi.barYaz) window.Ekonomi.barYaz(); yenile(); }

  // ---------- davet ----------
  // Oyun seçme penceresi: ana sayfadaki gibi 2 sütunlu renkli kartlar (Rotasyon altta geniş)
  var KART_STIL = [
    { re: /Milyoner/i, renk: "#5a1818", simge: "m", sira: 1 },
    { re: /Passaparola/i, renk: "#0b6a52", simge: "p", sira: 2 },
    { re: /Kelime/i, renk: "#0a3aa5", simge: "k", sira: 3 },
    { re: /İşlem|islem/i, renk: "#52139a", simge: "o", sira: 4 },
    { re: /Rotasyon/i, renk: "#8a3300", simge: "c", sira: 5, genis: true }
  ];
  function oyunKartlari(baslik, metin, cb) {
    var ids = Object.keys(OYUN).filter(function(id){return !removed304(id);}), ikon = {};
    if (ids.indexOf("rotasyon") < 0) ids.push("rotasyon"); // Rotasyon her zaman listede
    odaOyunlari().forEach(function (o) { ikon[o.id] = o.ikon; if (ids.indexOf(o.id) < 0) ids.push(o.id); }); // tüm hub oyunları
    var RENK = ["#1d4e89", "#7a1f5c", "#2d6a2f", "#8a5a00", "#3b3f9e", "#9a2f2f", "#11616b", "#5b3a8c"];
    var liste = ids.map(function (id, n) {
      var ad = id === "rotasyon" && !OYUN[id] ? "Rotasyon" : oyunAd(id), s = null;
      KART_STIL.forEach(function (x) { if (!s && (x.re.test(ad) || x.re.test(id))) s = x; });
      return { id: id, ad: ad, ik: ikon[id] || "", s: s || { renk: RENK[n % RENK.length], sira: 9 } };
    }).sort(function (a, b) { return a.s.sira - b.s.sira; });
    var ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:100030;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;font-family:system-ui,sans-serif";
    var h = '<div style="width:min(100%,420px);max-height:100%;overflow:auto;background:#fdf0d2;border:3px solid #e3b93a;border-radius:28px;padding:14px 14px 12px;box-sizing:border-box;color:#5a3a14;text-align:center">' +
      '<div style="font-size:24px;font-weight:800;margin:2px 0 4px">' + esc(baslik) + "</div>" +
      '<div style="font-size:15px;font-weight:600;line-height:1.35;margin-bottom:10px">' + metin + "</div>" +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">';
    liste.forEach(function (o, i) {
      h += '<button data-i="' + i + '" style="height:72px;background:' + o.s.renk + ';border:2px solid rgba(255,255,255,.25);border-radius:18px;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 15px system-ui,sans-serif;padding:4px;cursor:pointer">' +
        (o.ik ? '<span style="font-size:24px;line-height:1">' + esc(o.ik) + "</span>" : "") + "<span>" + esc(o.ad) + "</span></button>";
    });
    h += '</div><button data-i="-1" style="display:block;width:100%;margin-top:10px;border:0;border-radius:16px;padding:12px;background:#8b8f9c;color:#fff;font:800 16px system-ui,sans-serif;cursor:pointer">Vazgeç</button></div>';
    ov.innerHTML = h;
    ov.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button[data-i]");
      if (!b && e.target !== ov) return;
      var i = b ? +b.getAttribute("data-i") : -1;
      ov.remove();
      if (i < 0) return;
      if (!oyunVar(liste[i].id)) { toast(liste[i].ad + " henüz hazır değil."); return; }
      cb(liste[i].id);
    });
    document.body.appendChild(ov);
  }
  function oyunSec(baslik, cb) {
    oyunKartlari(baslik, "Hangi oyunu oynayacaksınız?", cb);
  }
  function davetSec(hedef, hedefAd) {
    if (!cevrimici(true)) return;
    bildirimIzni();
    oyunSec("⚔️ " + hedefAd, function (oyun) { davetGonder(hedef, hedefAd, oyun); });
  }
  // Kabul edilen oda daveti: odayı daveti gönderen kurar, kodu davete yazar (kabul eden oradan katılır)
  var kurulanDavet = {};
  function davetOdaKur(ref, v) {
    if (!v || removed304(v.oyun) || kurulanDavet[ref.key]) return;
    kurulanDavet[ref.key] = 1;
    panelKapat();
    odaKurIcin(v.oyun).then(function (kod) {
      return ref.update({ oda: kod }).then(function () { setTimeout(function () { ref.remove().catch(function () {}); }, 60000); });
    }).catch(function () { ref.update({ durum: "red" }).catch(function () {}); toast("Oda kurulamadı, tekrar dene."); });
  }
  function davetGonder(hedef, hedefAd, oyun) {
    if(retired(oyun))return;
    var ref = kok.child("invites/" + hedef).push(), bitti = false;
    ref.set({ from: uid, fromAd: adim(), oyun: oyun, oyunAd: oyunAd(oyun), durum: "bekliyor", t: ts() }).then(function () {
      pushGonder(hedef, "invite", ref.key);
    });
    toast("📨 " + esc(hedefAd) + " kişisine " + esc(oyunAd(oyun)) + " isteği gönderildi");
    function son() { bitti = true; clearTimeout(zt); ref.off(); ref.remove(); }
    var zt = setTimeout(function () { if (!bitti) { son(); toast(esc(hedefAd) + " yanıt vermedi."); } }, DAVET_SN * 1000);
    ref.on("value", function (s) {
      var v = s.val(); if (!v || bitti) return;
      if (v.durum === "kabul" && !v.duel && !v.oda && !OYUN[v.oyun]) {
        // Oda oyunu: kurucu isteği gönderen olur; kabul eden kurulan odaya katılır
        bitti = true; clearTimeout(zt); ref.off();
        afis("✅ <b>" + esc(hedefAd) + "</b> isteğini kabul etti! Oda kuruluyor…", null, 3);
        davetOdaKur(ref, v);
      } else if (v.durum === "kabul" && (v.duel || v.oda)) {
        son();
        bildirim("✅ İstek kabul edildi", hedefAd + " düelloyu kabul etti. Oyun başlıyor!");
        afis("✅ <b>" + esc(hedefAd) + "</b> isteğini kabul etti!", null, 3);
        oyunaGir(v);
      } else if (v.durum === "red") {
        son(); toast("❌ " + esc(hedefAd) + " isteği reddetti");
      }
    });
  }
  function davetGeldi(s) {
    var v = s.val(); if (!v||retired(v.oyun)) return;
    if (v.durum !== "bekliyor" || simdi() - (v.t || 0) > DAVET_SN * 1000) { s.ref.remove(); return; }
    if (!oyunVar(v.oyun)) { s.ref.update({ durum: "red" }); return; }
    var kabulEdildi = false, kapat = function () {};
    function kabul() {
      if (kabulEdildi) return; kabulEdildi = true;
      if (!OYUN[v.oyun]) {
        // Kurucu daveti gönderen: kabulü yaz, odayı o kursun, kod gelince katıl
        var girildi = false, bt = setTimeout(function () {
          if (!girildi) { girildi = true; s.ref.off("value", bek); toast(esc(v.fromAd) + " odayı açmadı."); }
        }, 90000);
        var bek = function (x) {
          var w = x.val();
          if (girildi) return;
          if (!w || w.durum === "red") { girildi = true; clearTimeout(bt); s.ref.off("value", bek); if (w) toast("Oda kurulamadı."); return; }
          if (w.oda) { girildi = true; clearTimeout(bt); s.ref.off("value", bek); oyunaGir(w); }
        };
        s.ref.update({ durum: "kabul" }).then(function () {
          pushGonder(v.from, "invite_accepted", s.key);
          toast("⏳ " + esc(v.fromAd) + " odayı kuruyor…");
          s.ref.on("value", bek);
        }).catch(function () { kabulEdildi = false; clearTimeout(bt); toast("Kabul edilemedi, tekrar dene."); });
        return;
      }
      duelOlustur(v.oyun, { uid: v.from, ad: v.fromAd }, { uid: uid, ad: adim() }).then(function (id) {
        s.ref.update({ durum: "kabul", duel: id }).then(function () { pushGonder(v.from, "invite_accepted", s.key); }); duelAc(id);
      });
    }
    gelenDavet[s.key] = function () { try { kapat(); } catch (e) {} kabul(); };
    s.ref.on("value", function (x) { if (!x.exists()) { s.ref.off(); delete gelenDavet[s.key]; try { kapat(); } catch (e) {} } });
    if (dokunulan && dokunulan.t === "invite" && dokunulan.id === s.key) { dokunulan = null; kabul(); return; }
    bildirim("⚔️ " + v.fromAd, "seni " + oyunAd(v.oyun) + " düellosuna çağırıyor");
    kapat = afis("⚔️ <b>" + esc(v.fromAd) + "</b> seni <b>" + esc(oyunAd(v.oyun)) + "</b> düellosuna çağırıyor!", [
      { t: "✅ Kabul", f: kabul },
      { t: "Reddet", c: "gri", f: function () { s.ref.update({ durum: "red" }); } }
    ], DAVET_SN);
  }
  // Bildirime dokunuldu: ilgili oyuna doğrudan gir (veri henüz yüklenmediyse yüklenince)
  var gelenDavet = {}, dokunulan = null, bekleyenHash = null;
  (function () {
    var m = /[#&]b=([^&]+)/.exec(location.hash || "");
    if (!m) return;
    var p = ""; try { p = decodeURIComponent(m[1]); } catch (e) { return; }
    var a = p.split("|");
    if (/^[a-z_]{3,30}$/.test(a[0] || "")) bekleyenHash = { eventType: a[0], eventId: (a[1] || "").slice(0, 128), from: (a[2] || "").slice(0, 128) };
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
  })();
  function dokunmaIsle() {
    var d = dokunulan; if (!d) return;
    if (d.t === "invite" && gelenDavet[d.id]) { dokunulan = null; gelenDavet[d.id](); return; }
    if (d.t === "match" && d.id && kok) { dokunulan = null; if (!duelAktif) duelAc(d.id); return; }
    if (d.t === "request" && istekGelen[d.id]) {
      var v = istekGelen[d.id]; dokunulan = null;
      if (v.durum === "bekliyor") istekKabul(d.id, v);
      else if (v.durum === "basla" && (v.duel || v.oda)) { kok.child("istekler/" + d.id).remove().catch(function () {}); oyunaGir(v); }
      return;
    }
    if (d.t === "request_start" && istekGelen[d.id] && (istekGelen[d.id].duel || istekGelen[d.id].oda)) {
      var w = istekGelen[d.id]; dokunulan = null; kok.child("istekler/" + d.id).remove().catch(function () {}); oyunaGir(w); return;
    }
    if (d.t === "request_accepted" && istekGiden[d.id] && istekGiden[d.id].durum === "kabul") {
      var y = istekGiden[d.id]; dokunulan = null; istekBaslat(d.id, y); return;
    }
    if (simdi() - d.zaman > 20000) { dokunulan = null; ac("siralama"); }
  }
  function bildirimDokunuldu(dt) {
    var t = String(dt.eventType || ""), id = String(dt.eventId || ""), from = String(dt.kimden || dt.from || "");
    // Arkadaşlık isteği: istekler kutusu açılır, Kabul/Reddet hemen sorulur
    if (t === "friend_request" || t === "friend_accepted") {
      ac("siralama");
      var A = window.ArenaArkadas;
      if (A && A.yenile) Promise.resolve(A.yenile(true)).then(function () { yenile(); });
      if (t === "friend_request" && /^[A-Za-z0-9_-]{6,128}$/.test(from) && A && A.istekKabul) {
        afis("👥 <b>" + esc(dt.ad || "Bir oyuncu") + "</b> seni arkadaş olarak eklemek istiyor.", [
          { t: "✅ Kabul", f: function () { A.istekKabul(from); } },
          { t: "Reddet", c: "gri", f: function () { A.istekRed(from); } }
        ], 25);
      }
      return;
    }
    if (t.indexOf("tournament_") === 0) { ac("turnuva"); return; }
    // Düello davetin kabul edildi: kurulan düelloya / odaya doğrudan gir
    if (t === "invite_accepted" && id && from && kok) {
      kok.child("invites/" + from + "/" + id).once("value").then(function (s) {
        var v = s.val();
        if (retired(v&&v.oyun)||kurulanDavet[id]) return;
        if (v && v.durum === "kabul" && !v.duel && !v.oda && !OYUN[v.oyun]) davetOdaKur(s.ref, v);
        else if (v && (v.duel || v.oda)) { s.ref.remove().catch(function () {}); oyunaGir(v); }
        else if (!duelAktif) ac("siralama");
      }).catch(function () { ac("siralama"); });
      return;
    }
    if (!id || ["invite", "match", "request", "request_start", "request_accepted"].indexOf(t) < 0) { ac("siralama"); return; }
    dokunulan = { t: t, id: id, zaman: simdi() };
    dokunmaIsle();
    if (dokunulan) {
      var n = 0, iv = setInterval(function () { if (!dokunulan || ++n > 40) { clearInterval(iv); if (dokunulan) { dokunulan = null; ac("siralama"); } return; } dokunmaIsle(); }, 500);
    }
  }


  // ---------- 48 SAAT GEÇERLİ İSTEKLER (çevrimdışı oyunculara da atılır, telefona bildirim gider) ----------
  var ISTEK_MS = 48 * 3600 * 1000;
  var istekGelen = {}, istekGiden = {}, istekGosterildi = {}, pushHazir = false, pushKurCalisiyor = false;
  function istekSure(v) { return !v || !v.bitis || simdi() > v.bitis; }
  function istekKalan(v) { var h = Math.floor((v.bitis - simdi()) / 3600000); return h >= 1 ? h + " sa kaldı" : "1 saatten az kaldı"; }
  function istekSec(hedef, hedefAd) {
    if (!cevrimici(true)) return;
    bildirimIzni();
    oyunKartlari("📨 " + hedefAd, "İstek 48 saat geçerli.<br>Kabul ederse sana haber gelir.", function (id) { istekGonder(hedef, hedefAd, id); });
  }
  function istekGonder(hedef, hedefAd, oyun) {
    if(retired(oyun))return;
    var o = { from: uid, fromAd: adim(), to: hedef, toAd: hedefAd, oyun: oyun || "", oyunAd: oyun ? oyunAd(oyun) : "", durum: "bekliyor", t: ts(), bitis: simdi() + ISTEK_MS };
    kok.child("istekler/" + uid + "_" + hedef).set(o).then(function () {
      pushGonder(hedef, "request", uid + "_" + hedef);
      toast("📨 " + esc(hedefAd) + " kişisine istek gönderildi (48 saat geçerli)");
    }).catch(function () { toast("İstek gönderilemedi, tekrar dene."); });
  }
  var istekKabulEttim = {};
  function istekKabul(k, v) {
    if (!v || removed304(v.oyun)) return;
    if (istekSure(v)) { toast("İsteğin süresi dolmuş."); return; }
    var ref = kok.child("istekler/" + k);
    function bitir(oyun) {
      if(removed304(oyun))return;
      ref.update({ durum: "kabul", oyun: oyun, oyunAd: oyunAd(oyun) }).then(function () {
        istekKabulEttim[k] = simdi();
        pushGonder(v.from, "request_accepted", k);
        toast("✅ Kabul ettin. " + esc(v.fromAd) + " uygulamayı açınca oyun kendiliğinden başlayacak.");
      }).catch(function () { toast("Kabul edilemedi, tekrar dene."); });
    }
    if (oyunVar(v.oyun)) bitir(v.oyun); else oyunSec("🎲 " + v.fromAd, bitir);
  }
  function istekSor(k, v) {
    var ref = kok.child("istekler/" + k);
    afis("📨 <b>" + esc(v.fromAd) + "</b> seni " + (oyunVar(v.oyun) ? "<b>" + esc(oyunAd(v.oyun)) + "</b> oynamaya" : "oyuna") + " çağırıyor!<br><small>" + istekKalan(v) + "</small>", [
      { t: "✅ Kabul", f: function () { istekKabul(k, v); } },
      { t: "Reddet", c: "gri", f: function () { ref.update({ durum: "red" }); } }
    ], 25);
  }
  function istekBaslat(k, v) {
    if (!v || !oyunVar(v.oyun)) { toast("Oyun bulunamadı."); return; }
    var ref = kok.child("istekler/" + k);
    if (!OYUN[v.oyun]) {
      odaKurIcin(v.oyun).then(function (kod) {
        ref.update({ durum: "basla", oda: kod, baslaT: ts() }).then(function () { pushGonder(v.to, "request_start", k); });
      }).catch(function () { toast("Başlatılamadı, tekrar dene."); });
      return;
    }
    duelOlustur(v.oyun, { uid: v.from, ad: v.fromAd }, { uid: v.to, ad: v.toAd }).then(function (id) {
      ref.update({ durum: "basla", duel: id, baslaT: ts() }).then(function () { pushGonder(v.to, "request_start", k); });
      duelAc(id);
    }).catch(function () { toast("Başlatılamadı, tekrar dene."); });
  }
  function istekGelenIsle(s) {
    var v = s.val(), k = s.key;
    if (!v||retired(v.oyun)) { delete istekGelen[k]; yenile(); return; }
    if (istekSure(v) || v.durum === "red" || v.durum === "iptal" || (v.durum === "basla" && simdi() - (v.baslaT || 0) > 10 * 60000)) {
      s.ref.remove().catch(function () {}); delete istekGelen[k]; yenile(); return;
    }
    istekGelen[k] = v; yenile();
    var an = k + ":" + v.durum;
    if (istekGosterildi[an]) return;
    istekGosterildi[an] = 1;
    if (dokunulan && dokunulan.id === k) { dokunmaIsle(); return; }
    if (v.durum === "bekliyor") {
      bildirim("📨 " + v.fromAd, "seni oyuna çağırıyor");
      istekSor(k, v);
    } else if (v.durum === "basla" && (v.duel || v.oda) && istekKabulEttim[k] && simdi() - istekKabulEttim[k] < 30 * 60000) {
      // Bu cihazda kabul edildi: başlatılınca sormadan oyuna gir
      delete istekKabulEttim[k];
      bildirim("▶ " + v.fromAd, "Oyun başlıyor!");
      afis("▶ <b>" + esc(v.fromAd) + "</b> oyunu başlattı!", null, 3);
      s.ref.remove().catch(function () {}); oyunaGir(v);
    } else if (v.durum === "basla" && (v.duel || v.oda)) {
      bildirim("▶ " + v.fromAd, "Oyun başlıyor, katıl!");
      afis("▶ <b>" + esc(v.fromAd) + "</b> oyunu başlattı!", [
        { t: "▶ Katıl", f: function () { s.ref.remove().catch(function () {}); oyunaGir(v); } },
        { t: "Sonra", c: "gri", f: function () {} }
      ], 60);
    }
  }
  function istekGidenIsle(s) {
    var v = s.val(), k = s.key;
    if (!v||retired(v.oyun)) { delete istekGiden[k]; yenile(); return; }
    if (istekSure(v) || v.durum === "iptal") { s.ref.remove().catch(function () {}); delete istekGiden[k]; yenile(); return; }
    if (v.durum === "red") {
      s.ref.remove().catch(function () {}); delete istekGiden[k]; yenile();
      toast("❌ " + esc(v.toAd) + " isteği reddetti"); return;
    }
    if (v.durum === "basla") { delete istekGiden[k]; yenile(); return; }
    istekGiden[k] = v; yenile();
    var an = k + ":" + v.durum;
    if (v.durum === "kabul" && !istekGosterildi[an]) {
      istekGosterildi[an] = 1;
      // Kabul edildi: ikinci onay sorulmaz, oyun hemen başlar (geç kabul edilse de)
      bildirim("✅ " + v.toAd, "isteğini kabul etti. Oyun başlıyor!");
      afis("✅ <b>" + esc(v.toAd) + "</b> isteğini kabul etti!<br><b>" + esc(v.oyunAd || oyunAd(v.oyun)) + "</b> başlıyor…", null, 3);
      ekrandayken(function () { if (istekGiden[k] && istekGiden[k].durum === "kabul") istekBaslat(k, istekGiden[k]); });
    }
  }
  function istekDinle() {
    var g = kok.child("istekler").orderByChild("to").equalTo(uid);
    g.on("child_added", istekGelenIsle); g.on("child_changed", istekGelenIsle);
    g.on("child_removed", function (s) { delete istekGelen[s.key]; yenile(); });
    var d = kok.child("istekler").orderByChild("from").equalTo(uid);
    d.on("child_added", istekGidenIsle); d.on("child_changed", istekGidenIsle);
    d.on("child_removed", function (s) { delete istekGiden[s.key]; yenile(); });
  }
  // Her cihaz için ayrı FCM kaydı: aynı hesabın APK ve tarayıcı tokenları birbirini ezmez.
  function pushCihazYolu() {
    var id = "web";
    try {
      id = localStorage.getItem("arena_fcm_device");
      if (!id) { id = "c" + Math.random().toString(36).slice(2, 12); localStorage.setItem("arena_fcm_device", id); }
    } catch (e) {}
    return "fcm/" + uid + "/" + id;
  }
  function webPushKur() {
    if (!kok || !uid || !window.firebase || !firebase.messaging || !navigator.serviceWorker || !("Notification" in window) || Notification.permission !== "granted") return;
    try {
      if (firebase.messaging.isSupported && !firebase.messaging.isSupported()) return;
      navigator.serviceWorker.ready.then(function (reg) {
        var msg = firebase.messaging();
        // Sekme açıkken gelen web bildirimi: sesli uyarı + afiş
        try { msg.onMessage(function (p) { var n = (p && p.notification) || {}; zil(); toast("🔔 " + (n.title || "ARENA") + (n.body ? " · " + n.body : "")); }); } catch (e) {}
        return msg.getToken({
          vapidKey: "BPTSvFy3rEDTFKOyfjfh4g290cgOZwmIz6ezaJAaKm4EfTt1fkCbe0KX_jkUi_S12Yk4u46LUZvjaoPBi0zSk_g",
          serviceWorkerRegistration: reg
        }).then(function (token) {
          if (token && kok && uid) kok.child(pushCihazYolu()).set(token).catch(function () {});
        });
      }).catch(function (e) { try { console.warn("ARENA web push:", e && e.message); } catch (x) {} });
    } catch (e) {}
  }
  // Olayı Worker'a gönder; Worker Firebase verisini yeniden doğrulamadan FCM göndermez.
  function pushGonder(to, eventType, eventId, matchKey) {
    try {
      if (!to || !uid || !firebase.auth().currentUser) return;
      firebase.auth().currentUser.getIdToken().then(function (token) {
        return fetch("https://arena-bildirim.fatihkoc7.workers.dev/send", {
          method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
          body: JSON.stringify({ to: to, eventType: eventType, eventId: eventId, matchKey: matchKey || "" })
        });
      }).then(function (r) {
        if (!r) return;
        if (!r.ok) { console.warn("ARENA push gönderilemedi:", r.status); return; }
        return r.json().then(function (d) {
          if (d && d.sent === 0 && (eventType === "request" || eventType === "invite"))
            toast("🔕 Oyuncunun telefonu şu an bildirim almıyor; isteği ARENA'yı açınca görecek.");
        }).catch(function () {});
      }).catch(function (e) { console.warn("ARENA push:", e && e.message); });
    } catch (e) {}
  }
  // Kendi telefonlarına test bildirimi: kayıt, izin ve ses tek dokunuşla denenir
  // Bildirim testi: her adımın sonucu en üstte kalan bir kutuda yazar (Bildirimler penceresinin arkasında kalmaz)
  function bildirimTesti() {
    var kutu = document.getElementById("arPTest");
    if (kutu) kutu.remove();
    kutu = document.createElement("div"); kutu.id = "arPTest";
    kutu.style.cssText = "position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 12px);z-index:2147483600;background:#101c3f;color:#f2f6ff;border:2px solid #ffd35a;border-radius:16px;padding:14px 16px;font:15px/1.45 system-ui,Roboto,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.6)";
    kutu.innerHTML = '<b>🔔 Bildirim testi</b><div id="arPTestS" style="margin:8px 0"></div><button style="width:100%;padding:10px;border:0;border-radius:10px;background:#2f5fd0;color:#fff;font-weight:700">Kapat</button>';
    kutu.querySelector("button").onclick = function () { kutu.remove(); };
    document.body.appendChild(kutu);
    var sat = kutu.querySelector("#arPTestS");
    function yaz(m) { var d = document.createElement("div"); d.textContent = m; sat.appendChild(d); }
    var u = null; try { u = firebase.auth().currentUser; } catch (e) {}
    if (!(db && uid && u)) { yaz("❌ Giriş yapılmamış ya da bağlantı yok. Önce giriş yap."); return; }
    var cap = window.Capacitor, native = false;
    try { native = !!(cap && cap.isNativePlatform && cap.isNativePlatform()); } catch (e) {}
    var PN = native ? pushEklentisi(cap) : null;
    var adim1;
    if (!native) { yaz("ℹ️ Tarayıcı sürümü (APK değil)."); adim1 = Promise.resolve(); }
    else if (!PN) { yaz("❌ Bildirim eklentisi bulunamadı (APK güncel değil olabilir)."); adim1 = Promise.resolve(); }
    else adim1 = Promise.resolve(PN.checkPermissions ? PN.checkPermissions() : { receive: "prompt" }).then(function (r) {
      if (r && r.receive === "granted") return r;
      return PN.requestPermissions();
    }).then(function (r) {
      if (!(r && r.receive === "granted")) { yaz("❌ Bildirim izni kapalı. Ayarlar → Uygulamalar → ARENA → Bildirimler'i aç."); return; }
      yaz("✅ Bildirim izni açık.");
      if (pushHazir && PN.register) return PN.register(); pushDeneme = 0; pushKur();
    }).catch(function (e) { yaz("❌ İzin/kayıt hatası: " + String(e && e.message || e).slice(0, 80)); });
    adim1.then(function () { return new Promise(function (ok) { setTimeout(ok, 4000); }); }).then(function () {
      // fcm düğümü kurallar gereği yalnız yazılabilir; kayıt durumunu sunucu yanıtı söyler
      yaz("… Test bildirimi gönderiliyor. Şimdi uygulamayı arka plana al.");
      return u.getIdToken().then(function (token) {
        return fetch("https://arena-bildirim.fatihkoc7.workers.dev/send", {
          method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
          body: JSON.stringify({ eventType: "push_test" })
        });
      }).then(function (r) { return r.json().catch(function () { return { error: "HTTP " + r.status }; }); }).then(function (d) {
        if (!d || d.error) yaz("❌ Sunucu: " + ((d && d.error) || "yanıt yok"));
        else if (!d.devices) yaz("❌ Sunucuda bu hesaba kayıtlı telefon yok.");
        else if (!d.sent) yaz("❌ Gönderilemedi (" + d.devices + " kayıt eski). Uygulamayı kapatıp aç, tekrar dene.");
        else yaz("✅ Gönderildi (" + d.sent + " cihaz). Bildirim gelmediyse telefonda ARENA bildirim sesini aç.");
      }).catch(function () { yaz("❌ Bildirim sunucusuna ulaşılamadı."); });
    });
  }
  var pushDeneme = 0;
  function pushEklentisi(cap) {
    if (!cap) return null;
    // Capacitor 5/6 eski köprü ve yeni plugin kayıt biçimlerini birlikte destekle.
    try { if (cap.Plugins && cap.Plugins.PushNotifications) return cap.Plugins.PushNotifications; } catch (e) {}
    try { if (typeof cap.registerPlugin === "function") return cap.registerPlugin("PushNotifications"); } catch (e) {}
    try { if (window.PushNotifications) return window.PushNotifications; } catch (e) {}
    return null;
  }
  function pushKur() {
    if (!kok || !uid || pushKurCalisiyor) return;
    try {
      var cap = window.Capacitor;
      var platform = "web";
      try { if (cap && typeof cap.getPlatform === "function") platform = cap.getPlatform(); }
      catch (e) {}
      var native = false;
      try { native = !!(cap && ((typeof cap.isNativePlatform === "function" && cap.isNativePlatform()) || platform !== "web")); }
      catch (e) { native = platform !== "web"; }

      if (native && !pushHazir) {
        var PN = pushEklentisi(cap);
        if (!PN || typeof PN.addListener !== "function" || typeof PN.register !== "function") {
          console.error("ARENA: PushNotifications eklentisi bulunamadı. APK Capacitor Android eklentisi kontrol edilmeli.");
          if (pushDeneme++ < 5) setTimeout(pushKur, 3000);
          return;
        }

        // ÖNEMLİ: Önce bütün olay dinleyicilerinin kurulmasını bekle, sonra FCM register çağır.
        // Böylece hızlı dönen cihazlarda registration olayı kaçırılmaz.
        pushKurCalisiyor = true;
        Promise.all([
          Promise.resolve(PN.addListener("registration", function (t) {
            if (!t || !t.value || !kok || !uid) {
              console.error("ARENA: FCM kayıt jetonu boş geldi.");
              return;
            }
            var hedef = pushCihazYolu();
            kok.child(hedef).set(t.value).then(function () {
              console.info("ARENA: FCM cihaz kaydı Firebase'e yazıldı:", hedef);
              pushDeneme = 0;
            }).catch(function (e) {
              console.error("ARENA: FCM jetonu Firebase'e yazılamadı:", e);
              toast("🔔 Bildirim tokenı kaydedilemedi.");
            });
          })),
          Promise.resolve(PN.addListener("registrationError", function (e) {
            console.error("ARENA: FCM kayıt hatası:", e);
            toast("🔔 FCM kaydı başarısız. Yeniden denenecek.");
            pushHazir = false;
            if (pushDeneme++ < 5) setTimeout(pushKur, 4000);
          })),
          Promise.resolve(PN.addListener("pushNotificationReceived", function (n) {
            var d = (n && n.data) || {};
            // Oda daveti uygulama açıkken gelirse: sesli afiş + kod + tek dokunuşla katıl (oyun-odasi.js)
            if (d.eventType === "room_invite" && window.ArenaOda) { window.ArenaOda.davetGeldi(d); return; }
            zil();
            toast("🔔 " + ((n && n.title) || "ARENA") + (n && n.body ? " · " + n.body : ""));
          })),
          Promise.resolve(PN.addListener("pushNotificationActionPerformed", function (a) {
            var d = (a && a.notification && a.notification.data) || {};
            // Bildirime dokunuldu: doğrudan davet edilen odaya / oyuna gir
            if (d.eventType === "room_invite" && window.ArenaOda) { window.ArenaOda.davetAc(d); return; }
            bildirimDokunuldu(d);
          }))
        ]).then(function () {
          var kanal = Promise.resolve();
          if (typeof PN.createChannel === "function") {
            kanal = Promise.resolve(PN.createChannel({
              id: "default", name: "ARENA Bildirimleri",
              description: "ARENA oyun ve davet bildirimleri", importance: 5, visibility: 1
            })).then(function () {
              // Oda davetleri: yüksek öncelik, sesli ve titreşimli (sistem bildirim sesi)
              return PN.createChannel({
                id: "arena_davet", name: "ARENA sesli bildirimler",
                description: "Davet, istek, arkadaşlık ve maç bildirimleri (sesli ve titreşimli)",
                importance: 5, visibility: 1, vibration: true, lights: true, lightColor: "#FFD45E"
              });
            });
          }
          return kanal;
        }).then(function () {
          return PN.requestPermissions();
        }).then(function (r) {
          if (r && r.receive === "granted") {
            console.info("ARENA: Bildirim izni verildi; dinleyiciler hazır, FCM kaydı başlatılıyor.");
            return PN.register();
          }
          console.warn("ARENA: Bildirim izni verilmedi:", r);
          pushHazir = false;
          toast("🔔 ARENA bildirim izni verilmedi.");
        }).then(function () {
          // Register çağrısı başarıyla başlatıldı; registration olayı tokenı ayrıca kaydeder.
          pushHazir = true;
          pushKurCalisiyor = false;
        }).catch(function (e) {
          console.error("ARENA: Bildirim dinleyicisi/izni/FCM kaydı başlatılamadı:", e);
          pushHazir = false;
          pushKurCalisiyor = false;
          if (pushDeneme++ < 5) setTimeout(pushKur, 4000);
        });
      } else if (!native && "Notification" in window && Notification.permission === "granted") {
        webPushKur();
      }
    } catch (e) {
      console.error("ARENA push başlatma hatası:", e);
      pushHazir = false;
      pushKurCalisiyor = false;
      if (pushDeneme++ < 5) setTimeout(pushKur, 4000);
    }
  }
  function arkBtn(x) {
    var A = window.ArenaArkadas;
    if (!A || !A.istekAt) return "";
    if (A.arkadasMi && A.arkadasMi(x.uid)) return '<span class="ar-dv ar-ak" title="Arkadaşın" style="background:#1f7a3a;cursor:default">✓</span>';
    if (A.gonderildi && A.gonderildi(x.uid)) return '<span class="ar-dv ar-ak" title="İstek gönderildi" style="background:#3a4466;cursor:default">⏳</span>';
    return '<button class="ar-dv ar-ak" title="Arkadaşlık isteği" style="background:#2f5fd0" data-ark="' + esc(x.uid) + '" data-a="' + esc(x.ad) + '">👤+</button>';
  }
  function htmlIstekler() {
    var g = Object.keys(istekGelen), d = Object.keys(istekGiden);
    var fi = window.ArenaArkadas && ArenaArkadas.gelenIstekler ? ArenaArkadas.gelenIstekler() : [];
    if (!g.length && !d.length && !fi.length) return "";
    var h = '<div class="ar-ben" style="text-align:left"><b>📨 İstekler</b>';
    fi.forEach(function (v) {
      h += '<div class="ar-sr"><span class="ar-ad">' + esc(v.ad) + '<small class="ar-lgs">👥 arkadaşlık isteği</small></span>' +
        '<button class="ar-dv" style="background:#2fb81a" data-act="fKabul" data-id="' + esc(v.uid) + '">✅</button><button class="ar-dv" data-act="fRed" data-id="' + esc(v.uid) + '">✖</button></div>';
    });
    g.forEach(function (k) {
      var v = istekGelen[k], ne = oyunVar(v.oyun) ? oyunAd(v.oyun) : "Fark etmez";
      h += '<div class="ar-sr"><span class="ar-ad">' + esc(v.fromAd) + '<small class="ar-lgs">' + esc(ne) + " · " + (v.durum === "bekliyor" ? istekKalan(v) : v.durum === "kabul" ? "kabul ettin, bekleniyor" : "başlıyor") + "</small></span>";
      if (v.durum === "bekliyor") h += '<button class="ar-dv" style="background:#2fb81a" data-act="iKabul" data-id="' + esc(k) + '">✅</button><button class="ar-dv" data-act="iRed" data-id="' + esc(k) + '">✖</button>';
      else if (v.durum === "basla" && (v.duel || v.oda)) h += '<button class="ar-dv" style="background:#2fb81a" data-act="iKatil" data-id="' + esc(k) + '">▶</button>';
      h += "</div>";
    });
    d.forEach(function (k) {
      var v = istekGiden[k];
      h += '<div class="ar-sr"><span class="ar-ad">→ ' + esc(v.toAd) + '<small class="ar-lgs">' + (v.durum === "kabul" ? "kabul etti! " + esc(v.oyunAd || "") : "bekliyor · " + istekKalan(v)) + "</small></span>";
      if (v.durum === "kabul") h += '<button class="ar-dv" style="background:#2fb81a" data-act="iBasla" data-id="' + esc(k) + '">▶</button>';
      h += '<button class="ar-dv" data-act="iIptal" data-id="' + esc(k) + '">✖</button></div>';
    });
    return h + "</div>";
  }

  // ---------- düello ----------
  function duelOlustur(oyun, a, b, ekstra) {
    if(removed304(oyun))return Promise.reject(new Error("Oyun artık mevcut değil."));
    var ref = kok.child("duels").push();
    var d = { oyun: oyun, seed: Math.floor(Math.random() * 2147483000) + 1, a: a.uid, b: b.uid, ad: {}, t: ts() };
    d.ad[a.uid] = a.ad; d.ad[b.uid] = b.ad;
    if (ekstra) for (var k in ekstra) d[k] = ekstra[k];
    return ref.set(d).then(function () { return ref.key; });
  }

  function sayEl() {
    var e = document.querySelector(".ar-sy");
    if (!e) { e = document.createElement("div"); e.className = "ar-sy"; e.innerHTML = '<div class="ar-sy-a"></div><div class="ar-sy-n"></div>'; document.body.appendChild(e); }
    return e;
  }
  function barEl() {
    var e = document.querySelector(".ar-dbar");
    if (!e) { e = document.createElement("div"); e.className = "ar-dbar"; e.innerHTML = '<span class="s"></span><span class="t"></span><span class="r"></span>'; document.body.appendChild(e); }
    return e;
  }
  function barYaz(il) {
    var D = duelAktif; if (!D || !D.v) return;
    il = il || D.v.ilerleme || {};
    var b = barEl(), me = il[uid] || {}, rk = il[D.rakip] || {};
    b.querySelector(".s").textContent = "Sen " + (me.n || 0) + "/" + (me.t || "?");
    b.querySelector(".r").textContent = D.rakipAd + " " + (rk.n || 0) + "/" + (rk.t || "?");
  }
  function barSure() {
    var D = duelAktif; if (!D || !D.v || !D.v.baslangic) return;
    var sn = Math.max(0, Math.floor((simdi() - D.v.baslangic) / 1000));
    barEl().querySelector(".t").textContent = "⏱ " + Math.floor(sn / 60) + ":" + ("0" + (sn % 60)).slice(-2);
  }

  function ekrandayken(f) {
    if (typeof document === "undefined" || document.visibilityState !== "hidden") { f(); return; }
    var g = function () {
      if (document.visibilityState === "hidden") return;
      document.removeEventListener("visibilitychange", g); f();
    };
    document.addEventListener("visibilitychange", g);
  }
  function duelAc(id) {
    if (!cevrimici(true)) return;
    panelKapat();
    if (duelAktif && duelAktif.id === id) return;
    duelKapat();
    var ref = kok.child("duels/" + id);
    var D = duelAktif = { id: id, ref: ref, v: null };
    // Uygulama arka plandaysa (oyuncu ekrana bakmıyorken) hazır sayılmaz; ekrana dönünce hazır olur
    ekrandayken(function () { if (duelAktif === D) ref.child("hazir/" + uid).set(true); });
    ref.on("value", duelGuncelle);
  }
  function duelKapat() {
    var D = duelAktif; if (!D) return;
    try { D.ref.off(); } catch (e) {}
    clearTimeout(D.gelmediT); clearTimeout(D.limitT); clearInterval(D.sayimIv); clearInterval(D.tikT);
    var s = document.querySelector(".ar-sy"); if (s) s.classList.remove("show");
    var b = document.querySelector(".ar-dbar"); if (b) b.classList.remove("show");
    document.body.classList.remove("arDuel");
    duelAktif = null;
  }
  function kazananYaz(u, sebep) {
    var D = duelAktif; if (!D || D.yazildi) return;
    D.yazildi = true;
    var sure = D.v && D.v.baslangic ? Math.max(0, simdi() - D.v.baslangic) : 0;
    D.ref.child("kazanan").transaction(function (c) { return c || { uid: u || "", sebep: sebep, sure: sure }; });
  }
  function duelGuncelle(s) {
    var D = duelAktif; if (!D || D.id !== s.key) return;
    var v = s.val();
    if (!v||retired(v.oyun)) { duelKapat(); return; }
    var ilk = !D.v;
    D.v = v; D.rakip = v.a === uid ? v.b : v.a; D.rakipAd = (v.ad && v.ad[D.rakip]) || "Rakip";
    if (ilk) {
      // rakip belirli sürede gelmezse hazır olan kazanır
      D.gelmediT = setTimeout(function () {
        var x = duelAktif && duelAktif.v;
        if (x && !x.kazanan && !x.baslangic && !(x.hazir && x.hazir[D.rakip])) kazananYaz(uid, "gelmedi");
      }, (v.tur ? 60 : 30) * 1000);
      var sy = sayEl(); sy.querySelector(".ar-sy-a").textContent = "⚔️ " + D.rakipAd + " bekleniyor…"; sy.querySelector(".ar-sy-n").textContent = "";
      sy.classList.add("show");
    }
    if (v.kazanan) { if (!D.bitti) duelBitisi(v); return; }
    var hz = v.hazir || {};
    if (!v.baslangic) {
      if (hz[v.a] && hz[v.b]) D.ref.child("baslangic").transaction(function (c) { return c || simdi() + 4000; });
      return;
    }
    if (!D.sayim) {
      D.sayim = true;
      var sy2 = sayEl(); sy2.querySelector(".ar-sy-a").textContent = "⚔️ " + D.rakipAd + " ile düello"; sy2.classList.add("show");
      D.sayimIv = setInterval(function () {
        var k = v.baslangic - simdi();
        if (k <= 0) { clearInterval(D.sayimIv); sy2.classList.remove("show"); duelBaslat(); return; }
        sy2.querySelector(".ar-sy-n").textContent = Math.ceil(k / 1000);
      }, 100);
      D.limitT = setTimeout(zamanAsimi, Math.max(0, v.baslangic - simdi()) + SURE_LIMIT);
    }
    var el = v.elendi || {};
    if (el[v.a] && el[v.b]) kazananYaz(null, "ikisi de elendi");
    else if (el[D.rakip] && !el[uid]) kazananYaz(uid, "rakip elendi");
    barYaz(v.ilerleme);
  }
  function zamanAsimi() {
    var D = duelAktif; if (!D || D.bitti || !D.v) return;
    var il = D.v.ilerleme || {}, na = (il[D.v.a] || {}).n || 0, nb = (il[D.v.b] || {}).n || 0;
    kazananYaz(na > nb ? D.v.a : nb > na ? D.v.b : null, "süre doldu");
  }
  function duelBaslat() {
    var D = duelAktif; if (!D || D.bitti || D.basladi) return;
    var k = OYUN[D.v.oyun];
    D.basladi = true; D.baslatiyor = true;
    ana();                                  // önceki ekranı kapat (anasayfa olayı: baslatiyor iken yok sayılır)
    D.baslatiyor = false;
    D.api = {
      ilerle: function (n, t) { if (!D.bitti) D.ref.child("ilerleme/" + uid).set({ n: n, t: t }); },
      bitti: function () { if (!D.bitti) kazananYaz(uid, "bitirdi"); },
      elendi: function () { if (!D.bitti && !D.benElendi) { D.benElendi = true; D.ref.child("elendi/" + uid).set(true); } }
    };
    document.body.classList.add("arDuel");
    barEl().classList.add("show"); barYaz(); barSure();
    D.tikT = setInterval(barSure, 500);
    try { k.baslat({ seed: D.v.seed, oyun: D.v.oyun }, D.api); }
    catch (e) { toast("Oyun başlatılamadı"); D.api.elendi(); }
  }
  function duelBitisi(v) {
    var D = duelAktif; D.bitti = true;
    try { var k = OYUN[v.oyun]; if (k && k.dur) k.dur(); } catch (e) {}
    clearTimeout(D.gelmediT); clearTimeout(D.limitT); clearInterval(D.sayimIv); clearInterval(D.tikT);
    var sy = document.querySelector(".ar-sy"); if (sy) sy.classList.remove("show");
    var b = document.querySelector(".ar-dbar"); if (b) b.classList.remove("show");
    document.body.classList.remove("arDuel");
    var kz = v.kazanan || {}, ben = kz.uid === uid, bera = !kz.uid, sn = Math.round((kz.sure || 0) / 100) / 10;
    var bas, msg;
    if (bera) { bas = "🤝 Berabere"; msg = "Kimse kazanamadı."; }
    else if (ben) {
      bas = "🏆 Kazandın!";
      msg = kz.sebep === "bitirdi" ? "<b>" + sn + " sn</b>'de bitirdin." : kz.sebep === "gelmedi" ? "Rakip gelmedi." : "Rakip elendi.";
      if (kz.sebep !== "gelmedi" && !D.puanVerildi) {
        D.puanVerildi = true; Puan.ekle("duello"); msg += "<br>+Düello puanı kazandın ⭐";
        if (!v.tur) { tpEkle(TP.duello); msg += "<br>+" + TP.duello + " turnuva puanı 🏅"; }
      }
    } else {
      bas = "😔 Kaybettin";
      msg = kz.sebep === "bitirdi" ? esc(D.rakipAd) + " <b>" + sn + " sn</b>'de bitirdi." : kz.sebep === "gelmedi" ? "Zamanında hazır olmadın." : "Bu sefer olmadı.";
    }
    if (v.tur) {
      var w = kz.uid || (v.a < v.b ? v.a : v.b);   // beraberlikte küçük uid ilerler
      if (!D.tpVerildi) {
        D.tpVerildi = true;
        var sm = turnuvaBen && turnuvaBen.id === v.tur.tid && turnuvaBen.v && turnuvaBen.v.sampiyonlar ? TP.sampiyonlarKat : 1;
        var tpn = w === uid ? (v.tur.m === "f" ? 0 : TP.yariGalip * sm) : (v.tur.m === "f" ? TP.finalMagl * sm : TP.yariMagl * sm);
        if (tpn) { tpEkle(tpn); msg += "<br>+" + tpn + " turnuva puanı 🏅"; }
      }
      kok.child("turnuva/" + v.tur.tid + "/maclar/" + v.tur.m + "/kazanan").transaction(function (c) { return c || w; });
    }
    if (kz.uid === uid && D.rakip) pushGonder(D.rakip, "duel_result", D.id);
    bildirim(bas.replace(/^\S+\s/, ""), msg.replace(/<[^>]+>/g, ""));
    var ops = [];
    if (v.tur) ops.push({ t: "🏆 Turnuvaya dön", f: function () { duelKapat(); ana(); ac("turnuva"); } });
    ops.push({ t: "Ana Menü", c: "gri", f: function () { duelKapat(); ana(); } });
    try { D.ref.off(); } catch (e) {}
    Ekonomi.sor(bas, msg, ops);
  }
  // Düello sırasında ana sayfaya dönen oyuncu pes etmiş sayılır
  document.addEventListener("anasayfa", function () {
    var D = duelAktif; if (!D || D.bitti || D.baslatiyor) return;
    if (D.basladi) { if (D.api) D.api.elendi(); toast("Düellodan ayrıldın."); }
    else duelKapat();
  });

  // ---------- Meydan Oku ----------
  function meydanBitir() {
    if (meydan) clearTimeout(meydan.zt);
    meydan = null; Ekonomi.sorKapat();
  }
  function meydanIptal() {
    if (!meydan) return;
    var bekliyordu = meydan.bekliyor;
    meydanBitir();
    if (bekliyordu) kok.child("meydan/bekleyen").transaction(function (c) { return c && c.uid === uid ? null : c; });
  }
  function meydanOku() {
    if (!cevrimici(true)) return;
    var ids = Object.keys(OYUN).filter(function(id){return !removed304(id);});
    if (!ids.length) { toast("Düello için kayıtlı oyun yok."); return; }
    bildirimIzni();
    if (meydan) return;
    meydan = { bekliyor: false };
    Ekonomi.sor("⚔️ Meydan Oku", "Rakip aranıyor…<br>Aynı anda Meydan Oku'ya basan biriyle eşleşirsin.", [{ t: "Vazgeç", c: "gri", f: meydanIptal }]);
    var slot = kok.child("meydan/bekleyen"), alinan = null;
    slot.transaction(function (cur) {
      alinan = null;
      if (cur && cur.uid !== uid && simdi() - cur.t < 45000) { alinan = cur; return null; }   // bekleyen var: onu al
      return { uid: uid, ad: adim(), t: simdi() };                                         // yoksa sıraya gir
    }, function (err, ok) {
      if (!meydan) return;
      if (err || !ok) { meydanBitir(); toast("Bağlantı hatası, tekrar dene."); return; }
      if (alinan) {
        var rakip = alinan, oyun = ids[Math.floor(Math.random() * ids.length)];
        meydanBitir();
        duelOlustur(oyun, { uid: rakip.uid, ad: rakip.ad }, { uid: uid, ad: adim() }).then(function (id) {
          kok.child("meydan/eslesme/" + rakip.uid).set(id).then(function () { pushGonder(rakip.uid, "match", id); });
          duelAc(id);
        });
      } else {
        meydan.bekliyor = true;
        meydan.zt = setTimeout(function () { if (meydan) { meydanIptal(); toast("Şu an Meydan Oku'ya basan kimse yok. Biraz sonra tekrar dene."); } }, 40000);
      }
    }, false);
  }

  // ---------- turnuva (4 kişilik, eleme usulü) ----------
  function turnuvaOff() {
    if (turnuvaBen && turnuvaBen.ref) try { turnuvaBen.ref.off(); } catch (e) {}
    turnuvaBen = null;
  }
  function turnuvaBagla(tid) {
    if (turnuvaBen && turnuvaBen.id === tid) return;
    turnuvaOff();
    var ref = kok.child("turnuva/" + tid), T = turnuvaBen = { id: tid, ref: ref, v: null, olusturuluyor: {}, sorulan: {} };
    try { localStorage.setItem(ATK, tid); } catch (e) {}
    ref.on("value", function (s) {
      if (turnuvaBen !== T) return;
      T.v = s.val();
      if (!T.v) { turnuvaOff(); try { localStorage.removeItem(ATK); } catch (e) {} yenile(); return; }
      if (removed304(T.v.oyun)) {turnuvaOff();yenile();return;} // Preserve historical remote/local records, block active UI.
      turnuvaIsle(); yenile();
    });
  }
  function tAd(t, u) { return (t.oyuncular && t.oyuncular[u] && t.oyuncular[u].ad) || "Oyuncu"; }
  function turnuvaIsle() {
    var T = turnuvaBen, t = T && T.v; if (!t || removed304(t.oyun) || t.durum === "bitti") return;
    var m = t.maclar || {};
    if (t.durum === "basladi" && !T.basladiBildirim) { T.basladiBildirim = true; bildirim("🏆 Turnuva başladı", "Maçın hazır olunca haber vereceğiz."); }
    if (m.y1 && m.y2 && m.y1.kazanan && m.y2.kazanan && !m.f && (uid === m.y1.kazanan || uid === m.y2.kazanan)) {
      T.ref.child("maclar/f").transaction(function (c) { return c || { a: m.y1.kazanan, b: m.y2.kazanan }; });
    }
    if (m.f && m.f.kazanan && !t.sampiyon && m.f.kazanan === uid) {
      var yeni = false;
      T.ref.child("sampiyon").transaction(function (c) { yeni = !c; return c || uid; }, function (e, ok) {
        if (!e && ok && yeni) {
          Puan.ekle("turnuva"); L.tz++; ligKaydet(); tpEkle(t.sampiyonlar ? TP.sampiyonlarSampiyon : TP.sampiyon);
          T.ref.child("durum").set("bitti");
          Object.keys(t.oyuncular || {}).forEach(function (u) { if (u !== uid) pushGonder(u, "tournament_champion", T.id); });
          bildirim("🏆 Şampiyon!", "Turnuvayı kazandın."); afis("🏆 <b>Turnuva şampiyonusun!</b>", null, 6);
        }
      });
    }
    ["y1", "y2", "f"].forEach(function (k) {
      var x = m[k]; if (!x || !x.a || !x.b || x.kazanan) return;
      if (!x.duel) {
        if (x.a === uid && !T.olusturuluyor[k]) {
          T.olusturuluyor[k] = true;
          duelOlustur(t.oyun, { uid: x.a, ad: tAd(t, x.a) }, { uid: x.b, ad: tAd(t, x.b) }, { tur: { tid: T.id, m: k } }).then(function (id) {
            T.ref.child("maclar/" + k + "/duel").transaction(function (c) { return c || id; }, function (err, ok, snap) {
              if (!err && ok && snap && snap.val() === id) pushGonder(x.b, "tournament_match", T.id, k);
            });
          });
        }
        return;
      }
      if ((x.a === uid || x.b === uid) && !(duelAktif && duelAktif.id === x.duel) && !T.sorulan[x.duel]) {
        T.sorulan[x.duel] = true;
        var rk = x.a === uid ? x.b : x.a;
        bildirim("🏆 Turnuva maçın hazır", tAd(t, rk) + " ile karşılaşacaksın");
        afis("🏆 Turnuva maçın hazır!<br>Rakip: <b>" + esc(tAd(t, rk)) + "</b>", [{ t: "▶ Başla", f: function () { duelAc(x.duel); } }], 60);
      }
    });
  }
  function turnuvaAc(oyun, sampiyonlar) {
    if (removed304(oyun) || !cevrimici(true)) return;
    if (sampiyonlar && !(L.tz > 0)) { toast("👑 Şampiyonlar Turnuvası sadece bir turnuva kazanmış oyunculara açık."); return; }
    bildirimIzni();
    var ref = kok.child("turnuva").push(), o = {};
    o[uid] = { ad: adim() };
    var tv = { oyun: oyun, olusturan: uid, durum: "bekliyor", kapasite: TURNUVA_KISI, t: ts(), oyuncular: o };
    if (sampiyonlar) tv.sampiyonlar = true;
    ref.set(tv).then(function () {
      turnuvaBagla(ref.key); toast((sampiyonlar ? "👑 Şampiyonlar Turnuvası" : "🏆 Turnuva") + " açıldı, " + (TURNUVA_KISI - 1) + " kişi daha bekleniyor");
    });
  }
  function turnuvaKatil(id) {
    if (!cevrimici(true)) return;
    bildirimIzni();
    var ref = kok.child("turnuva/" + id);
    ref.once("value").then(function () {
      return ref.transaction(function (c) {
        if (!c || removed304(c.oyun) || c.durum !== "bekliyor") return;
        if (c.sampiyonlar && !(L.tz > 0)) return;   // sadece turnuva kazananlar
        c.oyuncular = c.oyuncular || {};
        if (c.oyuncular[uid]) return c;
        var n = Object.keys(c.oyuncular).length;
        if (n >= TURNUVA_KISI) return;
        c.oyuncular[uid] = { ad: adim() };
        if (n + 1 >= TURNUVA_KISI) {
          var ids = karistir(Object.keys(c.oyuncular));
          c.durum = "basladi";
          c.maclar = { y1: { a: ids[0], b: ids[1] }, y2: { a: ids[2], b: ids[3] } };
        }
        return c;
      });
    }).then(function (r) {
      if (r.committed) {
        var tv = r.snapshot && r.snapshot.val();
        if (tv && tv.olusturan && tv.olusturan !== uid) pushGonder(tv.olusturan, "tournament_join", id);
        if (tv && tv.durum === "basladi" && tv.oyuncular) Object.keys(tv.oyuncular).forEach(function (u) { if (u !== uid) pushGonder(u, "tournament_start", id); });
        turnuvaBagla(id); toast("🏆 Turnuvaya katıldın");
      } else toast(L.tz > 0 ? "Turnuva dolu ya da kapandı." : "Turnuva dolu, kapandı ya da sadece turnuva kazananlara açık.");
    });
  }
  function turnuvaAyril() {
    var T = turnuvaBen; if (!T) return;
    var t = T.v;
    if (t && t.durum === "bekliyor") {
      T.ref.transaction(function (c) {
        if (!c || c.durum !== "bekliyor") return c;
        if (c.oyuncular) delete c.oyuncular[uid];
        return c.oyuncular && Object.keys(c.oyuncular).length ? c : null;
      });
    }
    turnuvaOff(); try { localStorage.removeItem(ATK); } catch (e) {}
    yenile();
  }


  // ---------- İSİMLE İSTEK: ana sayfadaki düğmeyle açılan pencere ----------
  var adPen = null, adPenInp = null;
  function adPenKapat() { if (adPen) adPen.style.display = "none"; }
  function adPenAc() {
    if (!adPen) {
      adPen = document.createElement("div");
      adPen.style.cssText = "position:fixed;left:0;top:0;right:0;bottom:0;z-index:100040;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;padding:18px;box-sizing:border-box";
      adPen.innerHTML = '<div style="width:100%;max-width:380px;background:#fcefd0;border:3px solid #f2c94c;border-radius:20px;padding:16px;box-sizing:border-box;color:#5a3a12;font-family:system-ui,sans-serif">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><b style="font-size:20px">👤 Davet</b><button class="ar-pk" style="border:0;background:#8a8f9e;color:#fff;border-radius:10px;width:36px;height:36px;font-size:18px">✕</button></div>' +
        '<input class="ar-ai ar-pi" type="text" maxlength="18" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Kullanıcı adı yaz" style="width:100%;box-sizing:border-box;margin-bottom:10px">' +
        '<button class="ar-ag ar-pg" style="width:100%;box-sizing:border-box;height:60px;font-size:19px;border-radius:16px">⚔️ İstek At</button></div>';
      document.body.appendChild(adPen);
      adPenInp = adPen.querySelector(".ar-pi");
      adPen.querySelector(".ar-pk").onclick = adPenKapat;
      adPen.onclick = function (e) { if (e.target === adPen) adPenKapat(); };
      adPen.querySelector(".ar-pg").onclick = adlaDavet;
      adPenInp.addEventListener("keydown", function (e) { if (e.key === "Enter") adlaDavet(); });
    }
    adPen.style.display = "flex";
    setTimeout(function () { try { adPenInp.focus(); } catch (e) {} }, 60);
  }
  function adDugmesi() {
    var ana = document.getElementById("ana");
    if (!ana || document.getElementById("arAdBtn")) return;
    var b = document.createElement("div");
    b.id = "arAdBtn";
    b.textContent = "👤 İsimle İstek";
    b.className = "ar-adb";
    b.onclick = adPenAc;
    (window.altSatir ? window.altSatir() : document.body).appendChild(b);
  }

  // ---------- panel ----------
  // Kullanıcı adını yazarak istek at (büyük/küçük harf fark etmez)
  function adlaDavet() {
    var inp = adPenInp, ad = (inp && inp.value || "").trim().replace(/^@/, "").toLowerCase();
    if (!ad) { toast("Bir kullanıcı adı yaz."); return; }
    if (!cevrimici(true)) return;
    if (!/^[a-z][a-z0-9_]{2,17}$/.test(ad)) { toast("Kullanıcı adı geçersiz (3-18 karakter; a-z, 0-9, _)."); return; }
    db.ref("adlar/" + ad).once("value").then(function (s) {
      var hedef = s.val();
      if (!hedef) { toast("Bu kullanıcı adıyla biri yok."); return; }
      if (hedef === uid) { toast("Kendine istek atamazsın 🙂"); return; }
      return kok.child("online/" + hedef).once("value").then(function (o) {
        return kok.child("users/" + hedef + "/ad").once("value").then(function (a) {
          inp.value = ""; inp.blur(); adPenKapat();
          // Çevrimiçiyse anında düello isteği, değilse 48 saat geçerli istek
          if (o.exists()) davetSec(hedef, a.val() || ad); else istekSec(hedef, a.val() || ad);
        });
      });
    }).catch(function () { toast("Aranamadı, tekrar dene."); });
  }
  document.addEventListener("arena-arkadas", function () { if (panel && panel.classList.contains("show")) { cancelAnimationFrame(yT); yT = requestAnimationFrame(ciz); } });
  function panelEl() {
    if (panel) return panel;
    panel = document.createElement("div");
    panel.className = "ar-pn";
    panel.innerHTML = '<div class="ar-ph"><i class="hl">⚡</i><span class="ar-ba" style="cursor:pointer">ARENA</span><i class="hl hs">⚡</i></div>' +
      '<div class="ar-tabs"><button class="ar-tab" data-s="siralama">Sıralama</button><button class="ar-tab" data-s="puan">Puanım</button><button class="ar-tab" data-s="turnuva">Turnuva</button><button class="ar-tab" data-s="lig">Lig</button></div>' +
      '<div class="ar-body"></div>';
    document.body.appendChild(panel);
    panel.querySelector(".ar-ba").onclick = function () {
      panel.classList.remove("show");
      var h = document.querySelector("h1"); if (h) h.click();   // ana sayfa
    };
    panel.querySelectorAll(".ar-tab").forEach(function (b) { b.onclick = function () { sekme = b.getAttribute("data-s"); yenile(); }; });
    panel.querySelector(".ar-body").addEventListener("click", function (e) {
      var st = e.target.closest("[data-st]");
      if (st) { siraTur = st.getAttribute("data-st"); yenile(); return; }
      var bn = e.target.closest("[data-me]");
      if (bn) {
        var no = bn.getAttribute("data-sr"), tm = siraTur === "turnuva";
        var ad = bn.querySelector(".ar-ad") && bn.querySelector(".ar-ad").firstChild ? bn.querySelector(".ar-ad").firstChild.textContent : "Sen";
        Ekonomi.sor("👤 " + ad,
          "Sıran: #" + no + " · " + (tm ? "🏅 " + fmt(L.tp) + " turnuva puanı · " + fmt(L.tz) + " zafer · " + ligTam() : "⭐ " + fmt(Puan.toplam()) + " puan · " + ligTam()),
          [{ t: "Tamam", c: "gri", f: function () {} }]);
        return;
      }
      var fk = e.target.closest("[data-ark]");
      if (fk) { if (cevrimici(true)) ArenaArkadas.istekAt(fk.getAttribute("data-ark"), fk.getAttribute("data-a")); return; }
      var d = e.target.closest("[data-u]"), a = e.target.closest("[data-act]");
      if (d && !d.disabled) { if (d.getAttribute("data-off")) istekSec(d.getAttribute("data-u"), d.getAttribute("data-a")); else davetSec(d.getAttribute("data-u"), d.getAttribute("data-a")); }
      if (a) {
        var act = a.getAttribute("data-act"), id = a.getAttribute("data-id");
        if (act === "ac") oyunSec("🏆 Turnuva aç", function (o) { turnuvaAc(o, false); });
        else if (act === "acS") oyunSec("👑 Şampiyonlar Turnuvası", function (o) { turnuvaAc(o, true); });
        else if (act === "katil") turnuvaKatil(id);
        else if (act === "ayril") turnuvaAyril();
        else if (act === "mac") duelAc(id);
        else if (act === "iKabul") istekKabul(id, istekGelen[id]);
        else if (act === "iRed") kok.child("istekler/" + id).update({ durum: "red" });
        else if (act === "iKatil") { var iv = istekGelen[id]; if (iv && (iv.duel || iv.oda)) { kok.child("istekler/" + id).remove().catch(function () {}); panel.classList.remove("show"); oyunaGir(iv); } }
        else if (act === "iBasla") { panel.classList.remove("show"); istekBaslat(id, istekGiden[id]); }
        else if (act === "iIptal") kok.child("istekler/" + id).remove().catch(function () {});
        else if (act === "fKabul") ArenaArkadas.istekKabul(id);
        else if (act === "fRed") ArenaArkadas.istekRed(id);
        else if (act === "meydan") { panel.classList.remove("show"); meydanOku(); }
        else if (act === "pTest") bildirimTesti();
      }
    });
    return panel;
  }
  function ac(s) {
    if (s) sekme = s;
    bildirimIzni();
    panelEl().classList.add("show");
    if (!(db && uid)) toast(db ? "Bağlanıyor…" : "Çevrimiçi özellikler henüz kurulmadı (firebase-config.js).");
    yenile();
  }
  var yT = null;
  var sonOnlineBak = 0;
  function onlineBak() {
    if (!kok || Date.now() - sonOnlineBak < 30000) return;
    sonOnlineBak = Date.now();
    var gor = {}, liste = [];
    sira.concat(siraTp).forEach(function (x) { if (x && x.uid && x.uid !== uid && !gor[x.uid] && liste.length < 100) { gor[x.uid] = 1; liste.push(x.uid); } });
    Promise.all(liste.map(function (u) {
      return kok.child("online/" + u).once("value").then(function (o) { return o.exists(); }).catch(function () { return false; });
    })).then(function (r) {
      var yeni = {}; yeni[uid] = true;
      liste.forEach(function (u, i) { if (r[i]) yeni[u] = true; });
      onlineSet = yeni;
      cancelAnimationFrame(yT); yT = requestAnimationFrame(ciz);
    });
  }
  function yenile() {
    if (!panel || !panel.classList.contains("show")) return;
    onlineBak();
    if (sekme === "siralama" && window.ArenaArkadas && ArenaArkadas.yenile) ArenaArkadas.yenile(false);
    cancelAnimationFrame(yT);
    yT = requestAnimationFrame(ciz);
  }
  function ciz() {
    panel.querySelectorAll(".ar-tab").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-s") === sekme); });
    var h = sekme === "siralama" ? htmlSira() : sekme === "puan" ? htmlPuan() : sekme === "lig" ? htmlLig() : htmlTurnuva();
    var body = panel.querySelector(".ar-body"), y = body.scrollTop;
    body.innerHTML = h; body.scrollTop = y;
  }
  function htmlSira() {
    var tpMod = siraTur === "turnuva", liste = tpMod ? siraTp : sira, h = "";
    h += '<div class="ar-tabs" style="padding:2px 0 0"><button class="ar-alt' + (tpMod ? "" : " on") + '" data-st="genel">⭐ Genel Puan</button><button class="ar-alt' + (tpMod ? " on" : "") + '" data-st="turnuva">🏆 Turnuva Puanı</button></div>';
    h += '<button class="ar-bt kirmizi" data-act="meydan" style="margin:6px 0;padding:11px">⚔️ Meydan Oku</button>';
    h += htmlIstekler();
    var yuklendi = tpMod ? siraTpYuklendi : siraYuklendi;
    var hata = tpMod ? siraTpHata : siraHata;
    if (!liste.length) {
      var mesaj = !db ? "Çevrimiçi sıralama için Firebase bağlantısı gerekli."
        : !yuklendi ? "Sıralama yükleniyor…"
        : hata ? "Sıralama sunucudan alınamadı: " + hata
        : tpMod ? "Henüz turnuva puanı olan oyuncu yok. İlk sırayı sen al!"
        : "Henüz sıralamaya kayıtlı oyuncu yok. İlk sırayı sen al!";
      h += '<div class="ar-bos">' + esc(mesaj) + "</div>";
    }
    var madal = ["🥇", "🥈", "🥉"];
    // İlk 100 görünür. İlk 100'de olmayan kullanıcı kendi gerçek puanıyla listenin sonunda gösterilir.
    var benIdx = -1;
    liste.forEach(function (x, i) { if (x.uid === uid) benIdx = i; });
    var gosterim = liste.slice(0, 100).map(function (x, i) { return { x: x, no: i + 1 }; });
    if (benIdx < 0 && uid && (!tpMod || L.tp > 0)) {
      var benNo = tpMod ? "100+" : String(benYazi || "").replace("#", "");
      gosterim = liste.slice(0, liste.length >= 100 ? 99 : 100).map(function (x, i) { return { x: x, no: i + 1 }; });
      gosterim.push({ x: { uid: uid, ad: adim(), puan: Puan.toplam(), tp: L.tp, lig: L.lig }, no: benNo || (liste.length + 1) });
    }
    gosterim.forEach(function (g) {
      var x = g.x, i = typeof g.no === "number" ? g.no - 1 : 99;
      var me = x.uid === uid, on = !!onlineSet[x.uid], deger = tpMod ? (me ? L.tp : x.tp) : (me ? Puan.toplam() : x.puan), lg = me ? L.lig : x.lig;
      var sen = me ? ' <b style="color:#ffd35a;font-size:14px;white-space:nowrap">#' + esc(String(g.no)) + "</b>" : "";
      h += '<div class="ar-sr k' + (me ? " me" : "") + '"' + (me ? ' data-me="1" data-sr="' + esc(String(g.no)) + '" style="cursor:pointer"' : "") + '><span class="ar-no">' + (i < 3 ? madal[i] : esc(String(g.no))) + '</span><span class="ar-ad">' + esc(x.ad) + sen + '<small class="ar-lgs">' + esc(ligAd(lg)) + "</small></span>" +
        (on ? '<i class="ar-on"></i>' : "") + '<span class="ar-pu">' + fmt(deger) + "</span>" +
        (me ? "" : arkBtn(x) + '<button class="ar-dv" title="Oyun isteği" data-u="' + esc(x.uid) + '" data-a="' + esc(x.ad) + '"' + (on ? "" : ' data-off="1"') + ">🎮</button>") + "</div>";
    });
    return h + '<div class="ar-bos" style="font-size:12px">● yeşil nokta = çevrimiçi · 👤+ arkadaşlık isteği · 🎮 oyun seç, istek gönder<br><button class="ar-dv" style="width:auto;padding:6px 12px;margin-top:8px;background:#3a4466" data-act="pTest">🔔 Bildirim testi</button></div>';
  }
  function htmlLig() {
    if (!db) return '<div class="ar-bos">Lig için firebase-config.js doldurulmalı.</div>';
    var n = ligGrup.length, yk = Math.round(YUKSELME * LIG_KISI), ds = Math.round((1 - DUSME) * LIG_KISI);
    var h = '<div class="ar-ben" style="font-size:18px">' + esc(ligAd(L.lig)) + "<br>" +
      (L.grup >= 0 ? '🏙️ <b>' + esc(sehirAd(L.lig, L.grup)) + '</b><br><span style="font-size:14px">Bu hafta: <b>' + fmt(L.hp) + "</b> lig puanı · " + n + "/" + LIG_KISI + " oyuncu</span>"
        : '<span style="font-size:14px">Bu hafta ilk puanını aldığında 100 kişilik bir şehir ligine yerleşeceksin.</span>') + "</div>";
    h += '<div class="ar-kt"><h4>Ligler</h4><div style="font-size:14px;line-height:1.7">' + LIGLER.map(function (x, i) {
      return i === Math.floor(L.lig / 3) ? "<b>" + x + "</b>" : x;
    }).join(" › ") + '</div><div style="font-size:12px;color:#8e9bc4">Her lig ★ · ★★ · ★★★ olarak 3 kademedir. Her kademede ' + LIG_KISI + ' kişilik şehir ligleri vardır (İstanbul, Lizbon, Barselona…).</div></div>';
    h += '<div class="ar-kt"><h4>Lig puanı nasıl hesaplanır?</h4><div style="font-size:13px;line-height:1.5">Bu hafta her oyunda kazandığın puan (kazanılan el × elin puanı × oyun katsayısı) ile turnuva ve düello puanlarının toplamıdır. Katsayılar <b>Puanım</b> sekmesinde.</div></div>';
    h += '<div class="ar-kt"><h4>Sezon kuralları</h4>' +
      '<div class="ar-mc"><span>🟢 İlk ' + yk + '</span><span>Üst kademeye çıkar</span></div>' +
      '<div class="ar-mc"><span>⚪ Ortadaki ' + (LIG_KISI - yk - ds) + '</span><span>Yerinde kalır</span></div>' +
      '<div class="ar-mc"><span>🔴 Son ' + ds + '</span><span>Alt kademeye düşer</span></div>' +
      '<div style="font-size:12px;color:#8e9bc4">Sezon her Pazartesi 00:00\'da (TSİ) biter. Puan almayan oyuncu yer değiştirmez; grupta ' + LIG_KISI + ' kişi dolmadıysa oranlar aynı (%' + Math.round(YUKSELME * 100) + ' / %' + Math.round(DUSME * 100) + ' / %' + Math.round((1 - DUSME) * 100) + ') uygulanır. Grupta en az ' + MIN_GRUP + ' oyuncu yoksa kimse yer değiştirmez.</div></div>';
    if (L.grup >= 0) h += '<h4 style="margin:10px 2px 6px">' + esc(sehirAd(L.lig, L.grup)) + " · bu haftaki sıralama</h4>";
    ligGrup.forEach(function (x, i) {
      var me = x.uid === uid, oran = (i + 1) / n, bolge = n >= MIN_GRUP ? (oran <= YUKSELME && L.lig < LIG_MAX ? " yuk" : oran > DUSME && L.lig > 0 ? " dus" : "") : "";
      h += '<div class="ar-sr' + (me ? " me" : bolge) + '"><span class="ar-no">' + (i + 1) + '</span><span class="ar-ad">' + esc(x.ad) + '</span><span class="ar-pu">' + fmt(me ? L.hp : x.p) + "</span></div>";
    });
    return h;
  }
  function htmlPuan() {
    var h = '<div class="ar-ben">Genel puan: <b>⭐ ' + fmt(Puan.toplam()) + "</b>" + (benYazi ? " &nbsp;·&nbsp; Sıran: <b>" + esc(benYazi) + "</b>" : "") + '<br><span style="font-size:14px">Turnuva puanı: <b>🏅 ' + fmt(L.tp) + "</b> &nbsp;·&nbsp; " + esc(ligTam()) + "</span></div>";
    h += '<table class="ar-tb"><tr><th>Oyun</th><th>El</th><th>Puan/el</th><th>Kat</th><th>Puan</th></tr>';
    for (var o in Puan.tablo) {
      if (o === "poker" && !Puan.oyunPuani(o)) continue; // kaldırıldı; yalnızca eski puanı olana görünür
      var t = Puan.tablo[o];
      h += "<tr><td>" + esc(t.ad) + "</td><td>" + fmt(Puan.elSayisi(o)) + "</td><td>" + t.el + "</td><td>×" + String(t.kat).replace(".", ",") + "</td><td><b>" + fmt(Puan.oyunPuani(o)) + "</b></td></tr>";
    }
    return h + '<tr class="top"><td colspan="4">TOPLAM</td><td>' + fmt(Puan.toplam()) + "</td></tr></table>" +
      '<div class="ar-bos" style="font-size:12px">Puan = kazanılan el × elin puanı × oyun katsayısı</div>';
  }
  function htmlTurnuva() {
    var T = turnuvaBen, t = T && T.v, h = "";
    if (!db) return '<div class="ar-bos">Turnuva için firebase-config.js doldurulmalı.</div>';
    if (t) {
      var ids = Object.keys(t.oyuncular || {}), m = t.maclar || {};
      h += '<div class="ar-kt"><h4>' + (t.sampiyonlar ? "👑 Şampiyonlar Turnuvası" : "🏆 Turnuvan") + ' · ' + esc(oyunAd(t.oyun)) + '</h4><div>Durum: <b>' + (t.durum === "bekliyor" ? "Oyuncu bekleniyor (" + ids.length + "/" + TURNUVA_KISI + ")" : t.durum === "bitti" ? "Bitti" : "Devam ediyor") + "</b></div>";
      if (t.durum === "bekliyor") h += "<div>" + ids.map(function (u) { return esc(tAd(t, u)); }).join(", ") + "</div>";
      h += "</div>";
      [["y1", "Yarı final 1"], ["y2", "Yarı final 2"], ["f", "Final"]].forEach(function (p) {
        var x = m[p[0]]; if (!x) return;
        var ben = x.a === uid || x.b === uid;
        h += '<div class="ar-kt"><h4>' + p[1] + '</h4><div class="ar-mc"><span>' + esc(tAd(t, x.a)) + "</span><b>vs</b><span>" + esc(tAd(t, x.b)) + "</span></div>";
        if (x.kazanan) h += "<div>✅ Kazanan: <b>" + esc(tAd(t, x.kazanan)) + "</b></div>";
        else if (x.duel && ben) h += '<button class="ar-bt" data-act="mac" data-id="' + esc(x.duel) + '">▶ Maça Başla</button>';
        else h += "<div>⏳ Bekleniyor…</div>";
        h += "</div>";
      });
      if (t.sampiyon) h += '<div class="ar-ben">🏆 Şampiyon: <b>' + esc(tAd(t, t.sampiyon)) + "</b></div>";
      h += '<button class="ar-bt gri" data-act="ayril">' + (t.durum === "bekliyor" ? "Turnuvadan ayrıl" : "Turnuva ekranını kapat") + "</button>";
      return h;
    }
    h += '<div class="ar-ben">🏆 Turnuva zaferin: <b>' + fmt(L.tz) + "</b> &nbsp;·&nbsp; 🏅 " + fmt(L.tp) + " turnuva puanı</div>";
    h += '<button class="ar-bt" data-act="ac">➕ Turnuva Aç (' + TURNUVA_KISI + ' kişilik)</button>';
    h += '<button class="ar-bt ' + (L.tz > 0 ? "kirmizi" : "gri") + '" data-act="acS">👑 Şampiyonlar Turnuvası Aç</button>';
    if (!(L.tz > 0)) h += '<div class="ar-bos" style="padding:0 8px 8px;font-size:12px">Şampiyonlar Turnuvası\'na sadece en az bir turnuva kazanmış oyuncular katılabilir.</div>';
    if (!turnuvaListe.length) h += '<div class="ar-bos">Şu an açık turnuva yok. Bir tane aç, arkadaşların katılsın!</div>';
    turnuvaListe.forEach(function (x) {
      var n = Object.keys(x.v.oyuncular || {}).length;
      h += '<div class="ar-kt"><h4>' + (x.v.sampiyonlar ? "👑 Şampiyonlar Turnuvası · " : "") + esc(oyunAd(x.v.oyun)) + " turnuvası</h4><div>" + esc(tAd(x.v, x.v.olusturan)) + " açtı · " + n + "/" + TURNUVA_KISI + '</div><button class="ar-bt" data-act="katil" data-id="' + esc(x.id) + '">Katıl</button></div>';
    });
    return h;
  }

  // ---------- ana sayfa düğmeleri ----------
  function anaButonlar() {
    var a = document.getElementById("ana"); if (!a) return;
    function mk(id, ikon, ad, renk, sr, fn) {
      var b = document.createElement("button");
      b.className = "btn arKart"; b.id = id;
      b.style.setProperty("--kc", renk); b.style.setProperty("--sira", sr);
      b.innerHTML = '<span class="ar-ik">' + ikon + "</span><b>" + ad + "</b>";
      b.onclick = fn; a.appendChild(b);
    }
    mk("arMeydan", "⚔️", "Meydan Oku", "#a3231c", 6, meydanOku);
    mk("arSiralama", "🏅", "Sıralama", "#7a5a00", 7, function () { ac("siralama"); });
  }

  window.onEkonomiAd = function () { kullaniciYaz(true); if (L.hp > 0) ligYaz(); };
  var sonToplam = Puan.toplam();
  Puan.degisti(function () {
    var t = Puan.toplam(), fark = t - sonToplam; sonToplam = t;
    lpEkle(fark);
    kullaniciYaz();
  });

  window.Arena = {
    ac: ac, meydanOku: meydanOku, bildirim: bildirim, bildirimTesti: function () { bildirimTesti(); },
    kaydet: function (id, o) { if(removed304(id))return false; OYUN[id] = o; },
    // hesap silme: bu haftaki lig kaydının yolu (yoksa "")
    ligYolu: function () { return uid && L.grup >= 0 ? "ligPuan/" + L.hafta + "/" + L.lig + "/" + L.grup + "/" + uid : ""; },
    siraYazi: function () { return benYazi ? "Puan · " + benYazi : "Puan"; }
  };

  anaButonlar();
  adDugmesi();
  baslat();
})();
