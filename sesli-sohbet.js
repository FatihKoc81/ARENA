/* sesli-sohbet.js — ARENA: tüm çevrimiçi odalarda isteğe bağlı sesli sohbet (sahip isteği 2026-12-18).
   Oyun Odası (tüm oyunlar ve yarış modu), Canlı Salon tavla, 101 Okey ve Okey/Batak/Poker masaları odaya girince
   window.ArenaSesliSohbet.gir(odaRef, kod, oturum) çağırır, çıkınca cik(kod).
   - Odaya girerken sorulur. APK'da sesli katılmak için bir ödüllü reklam izlenir (maliyeti karşılar). Premium ve web'de reklam yok.
     Reklam yüklenemezse (doldurma yok / ağ) oyuncu suçsuzdur, yine açılır; reklam yarıda kapatılırsa açılmaz.
     Aynı odaya bu oturumda tekrar girince reklam tekrar istenmez.
   - Ses: oyuncular arasında doğrudan WebRTC (mesh, en fazla MAKS kişi). STUN ücretsizdir; Worker'da TURN anahtarı
     tanımlıysa (/turn) mobil operatör ağlarında da bağlanır.
   - Firebase: oda/<KOD>/ses/<uid> = { o: sesOturumu, m: mikrofon açık mı, ad }  (sesli olanlar)
               oda/<KOD>/sig/<alıcı>/<gönderen>/<id> = { o, h, d?: sdp, c?: aday }  (sinyal, okununca silinir) */
(function () {
  "use strict";

  var MAKS = 6;
  var STUN = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];

  // ---------------------------------------------------------------- saf yardımcılar (testler kullanır)
  // Benimle ses bağlantısı kurulacak üyeler: hem odada hem seste olanlar, ben hariç, en fazla MAKS-1.
  function eslesecekler(ben, ses, uye) {
    ses = ses || {}; uye = uye || {};
    return Object.keys(ses).filter(function (k) { return k !== ben && uye[k] && ses[k] && typeof ses[k].o === "string"; }).sort().slice(0, MAKS - 1);
  }
  // Bağlantıyı uid'i küçük olan başlatır (teklif eden, "kibar olmayan" taraf).
  function baslatanBenMi(ben, o) { return String(ben) < String(o); }
  // Reklam sonucu: izlendi → aç; yüklenemedi/gösterilemedi (hata var) → yine aç; yarıda kapatıldı → açma.
  function reklamKarari(izlendi, hata) { return izlendi || !!hata ? "ac" : "red"; }
  function iceBirlestir(ek) {
    var l = (Array.isArray(ek) ? ek : []).filter(function (x) { return x && x.urls; });
    return l.concat(STUN);
  }
  function aktarimVar(ice) {
    return (ice || []).some(function (x) { return [].concat(x.urls).some(function (u) { return /^turns?:/.test(String(u)); }); });
  }
  var H = { MAKS: MAKS, eslesecekler: eslesecekler, baslatanBenMi: baslatanBenMi, reklamKarari: reklamKarari, iceBirlestir: iceBirlestir, aktarimVar: aktarimVar };
  if (typeof module !== "undefined" && module.exports) module.exports = H;
  if (typeof window === "undefined" || typeof document === "undefined") return;

  // ---------------------------------------------------------------- ortam
  var TURN_URL = "https://arena-bildirim.fatihkoc7.workers.dev/turn", iceOnbellek = null;
  function yerelMi() { try { var C = window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform()); } catch (e) { return false; } }
  function premiumMu() { try { return !!(window.Ekonomi && window.Ekonomi.premium && window.Ekonomi.premium()); } catch (e) { return false; } }
  function benimUid() { try { var u = firebase.auth().currentUser; return u ? u.uid : null; } catch (e) { return null; } }
  function adim() {
    try { var u = firebase.auth().currentUser; var a = (u && u.displayName) || localStorage.getItem("arenaAd") || "Oyuncu"; return String(a).slice(0, 24); } catch (e) { return "Oyuncu"; }
  }
  function toast(m) {
    try {
      var t = document.createElement("div");
      t.textContent = m;
      t.style.cssText = "position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 14px);transform:translateX(-50%);z-index:2147482700;max-width:88vw;background:rgba(14,26,52,.96);border:1px solid #3d6bb0;color:#fff;border-radius:12px;padding:9px 14px;font:700 13px system-ui,sans-serif;text-align:center;pointer-events:none";
      document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
    } catch (e) {}
  }
  function iceAl() {
    if (window.ARENA_ICE && window.ARENA_ICE.length) return Promise.resolve(window.ARENA_ICE);
    if (iceOnbellek && Date.now() - iceOnbellek.t < 2 * 3600 * 1000) return Promise.resolve(iceOnbellek.ice);
    var zaman = new Promise(function (ok) { setTimeout(function () { ok([]); }, 6000); });
    var istek = Promise.resolve().then(function () { return firebase.auth().currentUser.getIdToken(); }).then(function (tk) {
      return fetch(TURN_URL, { method: "POST", headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: "{}" });
    }).then(function (r) { return r.ok ? r.json() : { iceServers: [] }; }).then(function (d) {
      var ice = Array.isArray(d && d.iceServers) ? d.iceServers : [];
      iceOnbellek = { t: Date.now(), ice: ice };
      return ice;
    }).catch(function () { return []; });
    return Promise.race([istek, zaman]);
  }
  // Android WebView görüşme sesini ahizeye verebilir: iletişim modunu açıp hoparlöre yönlendir (kulaklık varsa kulaklıkta kalır).
  function androidSes(acik) {
    try {
      if (!yerelMi()) return;
      var C = window.Capacitor, p = (C.Plugins && C.Plugins.ArenaSes) || (typeof C.registerPlugin === "function" ? C.registerPlugin("ArenaSes") : null);
      if (p && p.iletisim) Promise.resolve(p.iletisim({ acik: !!acik })).catch(function () {});
    } catch (e) {}
  }
  function rastgele() { return Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8); }

  // ---------------------------------------------------------------- arayüz
  var stil = null, btn = null, menu = null, soru = null;
  function stilKur() {
    if (stil) return;
    stil = document.createElement("style");
    stil.textContent = [
      "#arSesBtn{position:fixed;right:max(8px,env(safe-area-inset-right));top:38%;z-index:2147482500;width:48px;height:48px;border-radius:50%;border:2px solid #4a6fa8;background:radial-gradient(circle at 35% 30%,#2a4579,#0c1a36);color:#fff;font-size:22px;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px #000a;padding:0;-webkit-tap-highlight-color:transparent}",
      "#arSesBtn.acik{border-color:#5dffa8;background:radial-gradient(circle at 35% 30%,#1fbf7a,#0a5a3b);box-shadow:0 0 0 3px #5dffa840,0 6px 18px #000a}",
      "#arSesBtn.sessiz{border-color:#ffc93d;background:radial-gradient(circle at 35% 30%,#8a6a1a,#3d2c06)}",
      "#arSesBtn.konusuyor{box-shadow:0 0 0 4px #5dffa8aa,0 0 18px #5dffa8}",
      "#arSesBtn b{position:absolute;right:-4px;top:-4px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#ff3b55;color:#fff;font:800 11px/18px system-ui,sans-serif;display:none}",
      "#arSesBtn b.var{display:block}",
      "#arSesMenu{position:fixed;right:max(62px,calc(env(safe-area-inset-right) + 62px));top:calc(38% - 20px);z-index:2147482600;display:none;flex-direction:column;gap:6px;padding:10px;border-radius:14px;background:#0b1730f5;border:1px solid #33598f;box-shadow:0 10px 28px #000c;min-width:190px;font:700 13px system-ui,sans-serif;color:#fff}",
      "#arSesMenu.ac{display:flex}#arSesMenu small{color:#9fc3ff;font-weight:600;line-height:1.35}",
      "#arSesMenu button,#arSesSoru button{border:1px solid #3d6bb0;border-radius:11px;background:#14284d;color:#fff;font:800 14px system-ui,sans-serif;padding:10px 12px;text-align:left}",
      "#arSesSoru{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 18px);transform:translateX(-50%);z-index:2147482600;width:min(420px,92vw);padding:14px;border-radius:18px;background:linear-gradient(180deg,#132a55f7,#081633fa);border:1px solid #3d6bb0;box-shadow:0 14px 36px #000d;color:#fff;font:600 13.5px/1.4 system-ui,sans-serif}",
      "#arSesSoru h4{margin:0 0 4px;font:900 17px system-ui,sans-serif;color:#ffe08a}#arSesSoru p{margin:0 0 10px;color:#cfe0ff}",
      "#arSesSoru .s{display:flex;gap:8px}#arSesSoru .s button{flex:1;text-align:center}#arSesSoru .s .evet{background:linear-gradient(145deg,#1fbf7a,#0a6a45);border-color:#5dffa8}"
    ].join("");
    document.head.appendChild(stil);
  }
  function arayuzKur() {
    stilKur();
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "arSesBtn"; btn.type = "button"; btn.setAttribute("aria-label", "Sesli sohbet");
      btn.innerHTML = '<span>🎙️</span><b></b>';
      btn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); dugmeTik(); });
      document.body.appendChild(btn);
    }
    if (!menu) {
      menu = document.createElement("div"); menu.id = "arSesMenu";
      menu.addEventListener("click", function (e) {
        var b = e.target.closest && e.target.closest("button[data-a]"); if (!b) return;
        e.preventDefault(); e.stopPropagation();
        var a = b.getAttribute("data-a");
        if (a === "mik" && motor) motor.mikDegistir().then(guncelle);
        else if (a === "hop" && motor) { motor.hoparlorDegistir(); guncelle(); }
        else if (a === "cik") { sesBirak(); try { sessionStorage.removeItem(oturumAnahtar()); } catch (er) {} }
        menuAc(false);
      });
      document.body.appendChild(menu);
    }
    guncelle();
  }
  function arayuzKaldir() {
    menuAc(false); soruKapat();
    if (btn) { btn.remove(); btn = null; }
    if (menu) { menu.remove(); menu = null; }
  }
  function menuAc(ac) {
    if (!menu) return;
    if (ac && motor) {
      var bagli = motor.bagliSay(), top = motor.esSay();
      menu.innerHTML = '<small>' + (top ? "Seste " + (top + 1) + " kişi · " + bagli + " bağlı" : "Seste şimdilik yalnızsın. Diğerleri sesli katılınca bağlanır.") +
        (top && bagli < top ? "<br>Bağlanamayan varsa Wi-Fi ile deneyin." : "") + "</small>" +
        '<button data-a="mik">' + (motor.mikAcik() ? "🔇 Mikrofonu kapat" : "🎙️ Mikrofonu aç") + "</button>" +
        '<button data-a="hop">' + (motor.hoparlor ? "🔈 Diğerlerini sustur" : "🔊 Sesi aç") + "</button>" +
        '<button data-a="cik">✖ Sesli sohbetten çık</button>';
    }
    menu.classList.toggle("ac", !!ac);
  }
  function dugmeTik() {
    if (!aktif) return;
    if (motor) { menuAc(!menu.classList.contains("ac")); return; }
    soruGoster(true);
  }
  function guncelle() {
    if (!btn) return;
    var sesSay = aktif ? Object.keys(aktif.ses || {}).filter(function (k) { return k !== aktif.uid && aktif.uye && aktif.uye[k]; }).length : 0;
    btn.classList.toggle("acik", !!(motor && motor.mikAcik()));
    btn.classList.toggle("sessiz", !!(motor && !motor.mikAcik()));
    btn.querySelector("span").textContent = motor ? (motor.mikAcik() ? "🎙️" : "🔇") : "🎙️";
    var b = btn.querySelector("b");
    b.textContent = String(sesSay); b.classList.toggle("var", sesSay > 0);
    btn.title = motor ? "Sesli sohbet açık" : "Sesli sohbete katıl";
    if (menu && menu.classList.contains("ac")) menuAc(true);
  }
  function soruKapat() { if (soru) { soru.remove(); soru = null; } }
  function soruGoster(elle) {
    if (!aktif || motor) return;
    soruKapat(); stilKur();
    var reklamli = yerelMi() && !premiumMu() && typeof window.cemberReklam === "function";
    var sesSay = Object.keys(aktif.ses || {}).filter(function (k) { return k !== aktif.uid && aktif.uye && aktif.uye[k]; }).length;
    soru = document.createElement("div"); soru.id = "arSesSoru";
    soru.innerHTML = "<h4>🎙️ Sesli sohbet</h4><p>Odadaki oyuncularla konuşarak oyna." +
      (sesSay ? " Şu an " + sesSay + " kişi seste." : "") +
      (reklamli ? " Açmak için kısa bir reklam izlenir." : "") + "</p>" +
      '<div class="s"><button class="evet" data-a="evet">' + (reklamli ? "🎬 Reklam izle, sesli katıl" : "🎙️ Sesli katıl") + '</button><button data-a="hayir">Sessiz devam</button></div>';
    soru.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button[data-a]"); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var a = b.getAttribute("data-a"); soruKapat();
      if (a === "evet") katilIste();
    });
    document.body.appendChild(soru);
    if (!elle) { var s = soru; setTimeout(function () { if (soru === s) soruKapat(); }, 15000); }
  }
  function oturumAnahtar() { return "arenaSes_" + (aktif ? aktif.kod : ""); }

  // ---------------------------------------------------------------- oda yaşam döngüsü
  var aktif = null;   // { ref, kod, oturum, uid, ses, uye, dinle:[] }
  var motor = null;

  function gir(ref, kod, oturum, uid) {
    if (!ref || !kod) return;
    if (aktif && aktif.kod === kod) return;
    if (aktif) cik(aktif.kod);
    uid = uid || benimUid(); if (!uid) return;
    aktif = { ref: ref, kod: kod, oturum: oturum, uid: uid, ses: {}, uye: {}, dinle: [] };
    var a = aktif;
    var sesCb = ref.child("ses").on("value", function (s) { if (aktif !== a) return; a.ses = s.val() || {}; if (motor) motor.esleriKur(); guncelle(); }, function () {});
    a.dinle.push(function () { ref.child("ses").off("value", sesCb); });
    var uyeCb = ref.child("uye").on("value", function (s) { if (aktif !== a) return; a.uye = s.val() || {}; if (motor) motor.esleriKur(); guncelle(); }, function () {});
    a.dinle.push(function () { ref.child("uye").off("value", uyeCb); });
    arayuzKur();
    var once = false; try { once = sessionStorage.getItem(oturumAnahtar()) === "1"; } catch (e) {}
    if (once) setTimeout(function () { if (aktif === a && !motor) sesAc(); }, 400);
    else setTimeout(function () { if (aktif === a && !motor) soruGoster(false); }, 900);
  }
  function cik(kod) {
    if (!aktif || (kod && aktif.kod !== kod)) return;
    sesBirak();
    aktif.dinle.forEach(function (f) { try { f(); } catch (e) {} });
    aktif = null;
    arayuzKaldir();
  }
  function katilIste() {
    if (!aktif || motor) return;
    var a = aktif;
    var reklamli = yerelMi() && !premiumMu() && typeof window.cemberReklam === "function";
    if (!reklamli) { sesAc(); return; }
    window.__adHata = "";
    window.cemberReklam("odul", function (izlendi) {
      if (aktif !== a) return;
      if (reklamKarari(izlendi, window.__adHata) === "ac") sesAc();
      else toast("Reklam bitmeden kapatıldı, sesli sohbet açılmadı.");
    });
  }
  function sesAc() {
    if (!aktif || motor) return;
    if (typeof RTCPeerConnection === "undefined") { toast("Bu cihaz sesli sohbeti desteklemiyor."); return; }
    try { sessionStorage.setItem(oturumAnahtar(), "1"); } catch (e) {}
    motor = new SesMotoru(aktif);
    motor.mikDegistir().then(guncelle);
    guncelle();
  }
  function sesBirak() {
    if (motor) { motor.kapat(); motor = null; }
    menuAc(false); guncelle();
  }

  // ================================================================ SES MOTORU (WebRTC mesh, "mükemmel müzakere")
  function SesMotoru(a) {
    var self = this, esler = {}, yerel = null, mik = false, kapandi = false, hazir = false, bekleyen = [];
    var ICE = STUN, sesOturum = rastgele(), ref = a.ref, uid = a.uid;
    var analiz = {}, ctx = null, tik = 0;
    this.hoparlor = true;
    var sesKutu = document.createElement("div"); sesKutu.style.display = "none"; document.body.appendChild(sesKutu);
    androidSes(true);

    var benRef = ref.child("ses/" + uid);
    var benVeri = function () { return { o: sesOturum, m: mik, ad: adim() }; };
    try { benRef.onDisconnect().remove(); } catch (e) {}
    var sigRef = ref.child("sig/" + uid);
    sigRef.remove().catch(function () {}).then(function () {
      if (kapandi) return;
      benRef.set(benVeri()).catch(function () {});
      sigRef.on("child_added", gonderenGeldi);
    });
    var gonderenler = {};
    function gonderenGeldi(fs) {
      var from = fs.key; if (gonderenler[from]) return;
      var r = fs.ref, cb = r.on("child_added", function (ms) {
        ms.ref.remove().catch(function () {});
        var v = ms.val();
        if (hazir) isle(from, v); else bekleyen.push(function () { isle(from, v); });
      });
      gonderenler[from] = function () { r.off("child_added", cb); };
    }
    iceAl().then(function (ek) {
      if (kapandi) return;
      ICE = iceBirlestir(ek); hazir = true;
      bekleyen.splice(0).forEach(function (f) { f(); });
      self.esleriKur();
    });

    function gonder(to, veri) {
      var e = esler[to]; if (!e) return;
      veri.o = sesOturum; veri.h = e.oturum;
      ref.child("sig/" + to + "/" + uid).push(veri).catch(function () {});
    }
    function esOlustur(to, onunOturumu) {
      var pc;
      try { pc = new RTCPeerConnection({ iceServers: ICE }); } catch (e) { return null; }
      var e = { pc: pc, oturum: onunOturumu, kibar: !baslatanBenMi(uid, to), teklifte: false, ses: null, kuyruk: [] };
      esler[to] = e;
      if (!e.kibar) {
        var tr = pc.addTransceiver("audio", { direction: "sendrecv" });
        if (yerel) tr.sender.replaceTrack(yerel.getAudioTracks()[0]).catch(function () {});
      }
      pc.onnegotiationneeded = function () {
        e.teklifte = true;
        pc.setLocalDescription().then(function () { gonder(to, { d: JSON.stringify(pc.localDescription) }); }).catch(function () {}).then(function () { e.teklifte = false; });
      };
      pc.onicecandidate = function (ev) { if (ev.candidate) gonder(to, { c: JSON.stringify(ev.candidate) }); };
      pc.ontrack = function (ev) {
        var st = ev.streams && ev.streams[0] ? ev.streams[0] : new MediaStream([ev.track]);
        if (!e.ses) { e.ses = document.createElement("audio"); e.ses.autoplay = true; e.ses.setAttribute("playsinline", ""); sesKutu.appendChild(e.ses); }
        e.ses.srcObject = st; e.ses.muted = !self.hoparlor;
        var p = e.ses.play(); if (p && p.catch) p.catch(function () {});
        analizEkle(to, st);
      };
      pc.onconnectionstatechange = function () {
        var st = pc.connectionState;
        if (st === "connected") { e.basarisiz = 0; androidSes(true); if (e.ses) { var pp = e.ses.play(); if (pp && pp.catch) pp.catch(function () {}); } }
        if (st === "failed") { e.basarisiz = (e.basarisiz || 0) + 1; if (e.basarisiz <= 2) { try { pc.restartIce(); } catch (er) {} } }
        if (st === "disconnected") { clearTimeout(e.kopT); e.kopT = setTimeout(function () { if (pc.connectionState === "disconnected") { try { pc.restartIce(); } catch (er) {} } }, 5000); }
        guncelle();
      };
      return e;
    }
    function esKapat(to) {
      var e = esler[to]; if (!e) return;
      try { e.pc.close(); } catch (er) {}
      if (e.ses) { try { e.ses.srcObject = null; e.ses.remove(); } catch (er) {} }
      clearTimeout(e.kopT);
      delete esler[to]; delete analiz[to];
    }
    function isle(from, m) {
      if (kapandi || !m || m.h !== sesOturum) return;
      var s = a.ses[from]; if (!s || s.o !== m.o) return;
      var e = esler[from];
      if (!e || e.oturum !== m.o) { esKapat(from); e = esOlustur(from, m.o); if (!e) return; }
      var pc = e.pc;
      if (m.d) {
        var d; try { d = JSON.parse(m.d); } catch (er) { return; }
        var carpisma = d.type === "offer" && (e.teklifte || pc.signalingState !== "stable");
        if (!e.kibar && carpisma) return;
        pc.setRemoteDescription(d).then(function () {
          e.kuyruk.splice(0).forEach(function (c) { pc.addIceCandidate(c).catch(function () {}); });
          if (d.type === "offer") {
            pc.getTransceivers().forEach(function (t) {
              if (t.receiver.track && t.receiver.track.kind === "audio") {
                try { t.direction = "sendrecv"; } catch (er) {}
                if (yerel) t.sender.replaceTrack(yerel.getAudioTracks()[0]).catch(function () {});
              }
            });
            return pc.setLocalDescription().then(function () { gonder(from, { d: JSON.stringify(pc.localDescription) }); });
          }
        }).catch(function () {});
      } else if (m.c) {
        var c; try { c = JSON.parse(m.c); } catch (er) { return; }
        if (!pc.remoteDescription) { e.kuyruk.push(c); return; }
        pc.addIceCandidate(c).catch(function () {});
      }
    }
    function analizEkle(k, st) {
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        var src = ctx.createMediaStreamSource(st), an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
        analiz[k] = { an: an, buf: new Uint8Array(an.fftSize), son: 0 };
        if (!tik) tik = setInterval(olc, 200);
      } catch (e) {}
    }
    function olc() {
      var simdi = Date.now(), biri = false;
      Object.keys(analiz).forEach(function (k) {
        var x = analiz[k], top = 0; x.an.getByteTimeDomainData(x.buf);
        for (var i = 0; i < x.buf.length; i++) { var v = (x.buf[i] - 128) / 128; top += v * v; }
        if (Math.sqrt(top / x.buf.length) > 0.035) x.son = simdi;
        if (simdi - x.son < 400) biri = true;
      });
      if (btn) btn.classList.toggle("konusuyor", biri && self.hoparlor);
    }

    this.esleriKur = function () {
      if (kapandi) return;
      var hedef = eslesecekler(uid, a.ses, a.uye);
      Object.keys(esler).forEach(function (k) { var s = a.ses[k]; if (hedef.indexOf(k) < 0 || !s || s.o !== esler[k].oturum) esKapat(k); });
      if (!hazir) return;
      hedef.forEach(function (k) { if (!esler[k] && baslatanBenMi(uid, k)) esOlustur(k, a.ses[k].o); });
    };
    this.esSay = function () { return Object.keys(esler).length; };
    this.bagliSay = function () { return Object.keys(esler).filter(function (k) { var c = esler[k].pc.connectionState; return c === "connected"; }).length; };
    this.mikAcik = function () { return mik; };
    this.aktarim = function () { return aktarimVar(ICE); };
    this.mikDegistir = function () {
      if (mik) {
        mik = false; if (yerel) yerel.getAudioTracks().forEach(function (t) { t.enabled = false; });
        return benRef.child("m").set(false).catch(function () {});
      }
      var al = yerel ? Promise.resolve(yerel) : (navigator.mediaDevices && navigator.mediaDevices.getUserMedia
        ? navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
        : Promise.reject(new Error("desteklenmiyor")));
      return al.then(function (st) {
        if (kapandi) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
        yerel = st; mik = true;
        st.getAudioTracks().forEach(function (t) { t.enabled = !document.hidden; });
        Object.keys(esler).forEach(function (k) {
          esler[k].pc.getTransceivers().forEach(function (t) {
            if (t.receiver.track && t.receiver.track.kind === "audio") {
              if (t.direction !== "sendrecv") { try { t.direction = "sendrecv"; } catch (er) {} }
              t.sender.replaceTrack(st.getAudioTracks()[0]).catch(function () {});
            }
          });
        });
        androidSes(true);
        return benRef.child("m").set(true).catch(function () {});
      }).catch(function (e) {
        toast(/NotAllowed|Permission/i.test(String(e && (e.name || e.message))) ? "Mikrofon izni verilmedi. Diğerlerini yine duyabilirsin; konuşmak için Ayarlar'dan ARENA'ya mikrofon izni ver." : "Mikrofon açılamadı. Diğerlerini yine duyabilirsin.");
      });
    };
    this.hoparlorDegistir = function () {
      self.hoparlor = !self.hoparlor;
      Object.keys(esler).forEach(function (k) { if (esler[k].ses) esler[k].ses.muted = !self.hoparlor; });
      try { if (ctx && ctx.state === "suspended") ctx.resume(); } catch (e) {}
    };
    function gorunurluk() { if (yerel) yerel.getAudioTracks().forEach(function (t) { t.enabled = !document.hidden && mik; }); }
    document.addEventListener("visibilitychange", gorunurluk);
    this.tani = function () { var o = {}; Object.keys(esler).forEach(function (k) { o[k] = esler[k].pc.connectionState; }); return { mik: mik, aktarim: aktarimVar(ICE), esler: o }; };
    this.kapat = function () {
      kapandi = true; androidSes(false);
      document.removeEventListener("visibilitychange", gorunurluk);
      try { sesKutu.remove(); } catch (e) {}
      sigRef.off("child_added", gonderenGeldi); Object.keys(gonderenler).forEach(function (k) { gonderenler[k](); });
      Object.keys(esler).forEach(esKapat);
      if (yerel) yerel.getTracks().forEach(function (t) { t.stop(); });
      yerel = null; mik = false;
      clearInterval(tik); tik = 0;
      try { if (ctx) ctx.close(); } catch (e) {}
      try { benRef.onDisconnect().cancel(); } catch (e) {}
      benRef.remove().catch(function () {});
      sigRef.remove().catch(function () {});
      if (btn) btn.classList.remove("konusuyor");
    };
  }

  document.addEventListener("click", function (e) {
    if (menu && menu.classList.contains("ac") && !menu.contains(e.target) && e.target !== btn && !(btn && btn.contains(e.target))) menuAc(false);
  }, true);

  window.ArenaSesliSohbet = {
    gir: gir, cik: cik, ac: function () { soruGoster(true); },
    acikMi: function () { return !!motor; },
    tani: function () { return { kod: aktif && aktif.kod, motor: motor ? motor.tani() : null }; },
    _h: H
  };
})();
