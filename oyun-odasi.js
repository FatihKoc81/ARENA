/* ARENA Oyun Odası — tüm oyunlar için Canlı Salon (tavla) mantığında gerçek çok oyunculu odalar.
   - 5 karakterli oda kodu, özel oda / açık masa, kodla katılma, oyuncu listesi, kurucu başlatır.
   - SOS, XOX, Dörtlü, Dama, Satranç: sıra tabanlı canlı maç; hamleler Firebase işlemiyle (transaction) yazılır, kural motoru oda-kural.js.
   - Diğer bütün oyunlar: aynı anda geri sayımla başlama, aynı tohum (rastgele üretilen bulmaca/soru/dağıtım aynı),
     canlı skor çubuğu ve sonuç sıralaması.
   - "Herkese davet": bildirim sunucusu (worker.js, room_invite) diğer ARENA telefonlarına sesli push gönderir;
     bildirimde oda kodu yazar, dokununca uygulama doğrudan o odaya / oyuna girer.
   Veri yolu Canlı Salon ile ortaktır: apps/<APP>/salon/oda/<KOD> ve salon/ilan/<KOD> (kurallar database_rules.json). */
(function () {
  "use strict";
  if (window.ArenaOda) return;
  var K = window.ArenaOdaKural;
  var APP = window.ARENA_APP || "arena";
  var PUSH_URL = "https://arena-bildirim.fatihkoc7.workers.dev/send";
  var KOD_HARF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var MAKS = { sira: 6, yaris: 8 };
  var DISI = { canliSalon: 1, bilgiDuellosu: 1 };
  function removed304(id){return id==="blokbulmaca"||id==="halkalar";}
  function retired(id){return removed304(id)||id==="colorMemory"||id==="game2048"||id==="wordScramble"||id==="ticTacToe"||id==="mathSprint"||id==="ipUstasi";}
  var MASA_ON = { okey: 1, batak: 1, poker: 1 }; // poker kaldırıldı: eski odaya girişi masa-gercek.js reddeder
  var SURELER = [3, 5, 10];
  var DAVET_KEY = "arenaOdaDavetler";

  // ---------------------------------------------------------------- yardımcılar
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rnd(n) { try { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; } catch (e) { return Math.floor(Math.random() * n); } }
  function kodUret() { var s = ""; for (var i = 0; i < 5; i++) s += KOD_HARF[rnd(KOD_HARF.length)]; return s; }
  function kodTemiz(k) { return String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5); }
  function adim() {
    var ad = null;
    try { ad = window.Ekonomi && window.Ekonomi.ad && window.Ekonomi.ad(); } catch (e) {}
    if (!ad || ad === "Oyuncu") { try { var u = firebase.auth().currentUser; if (u && u.displayName) ad = u.displayName; } catch (e) {} }
    ad = String(ad || "Oyuncu").trim().slice(0, 18);
    return ad || "Oyuncu";
  }
  function fotom() { try { var u = firebase.auth().currentUser; if (!u) return ""; var g = (u.providerData || []).filter(function (p) { return p && p.photoURL; })[0]; return (u.photoURL || (g && g.photoURL) || "").slice(0, 600); } catch (e) { return ""; } }
  function renkAd(ad) { var h = 0; ad = String(ad || "?"); for (var i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) % 360; return "hsl(" + h + " 62% 42%)"; }
  function avatar(ad, foto) {
    if (foto && /^https:\/\//.test(foto)) return '<i class="oo-av" style="background-image:url(\'' + esc(foto) + '\')"></i>';
    return '<i class="oo-av" style="background:' + renkAd(ad) + '">' + esc(String(ad || "?").charAt(0).toLocaleUpperCase("tr-TR")) + "</i>";
  }
  function sfxAcik() { try { return localStorage.getItem("arenaSfx") !== "off"; } catch (e) { return true; } }
  var actx = null;
  function ses(tur) {
    if (!sfxAcik()) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      var notalar = { davet: [[880, 0], [1175, 0.13], [1568, 0.26]], hamle: [[520, 0]], kazan: [[660, 0], [880, 0.12], [1320, 0.24]], kaybet: [[400, 0], [300, 0.16]], sayim: [[700, 0]], basla: [[990, 0]] }[tur] || [[600, 0]];
      notalar.forEach(function (n) {
        var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + n[1];
        o.type = "sine"; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.26);
      });
    } catch (e) {}
  }
  function titret(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  function toast(m) {
    var t = document.createElement("div"); t.className = "oo-toast"; t.textContent = m;
    document.body.appendChild(t); setTimeout(function () { t.classList.add("cik"); }, 2800); setTimeout(function () { t.remove(); }, 3300);
  }
  function hub() { return window.ArenaHub || {}; }
  function oyunBilgi(id) {
    var d = (hub().defs || {})[id] || {};
    var mini = window.ArenaMiniOyunlar;
    return { id: id, ad: d.name || (mini && mini.varMi && mini.varMi(id) ? id : id), ikon: d.icon || "🎮", acik: d.desc || "" };
  }
  // Render the single official Renk Yolu icon in each room UI; all other games keep their original emoji.
  function oyunIkonHtml(o, override) { return o && o.id === "renkYolu" ? '<img src="assets/game-art/oyun-renkYolu.svg?v=306" alt="" aria-hidden="true" style="width:1.25em;height:1.25em;object-fit:contain;vertical-align:-.22em;display:inline-block">' : esc(override || o.ikon); }
  function oyunBaslikHtml(o) { return oyunIkonHtml(o) + " " + esc(o.ad); }
  // Kendi oyun ekranında oynanan iki kişilik maçlar (arena-oyunlar4.js): Mangala, Kart Partisi, Bilardo
  function O4() { return window.ArenaOyunlar4 && window.ArenaOyunlar4.online; }
  function dis(id) { var o = O4(); return !!(o && o.motor && o.motor[id]); }
  function motor(id) { return dis(id) ? O4().motor[id] : K[id]; }
  function tip(id) { return (K && K.varMi(id)) || dis(id) ? "sira" : "yaris"; }
  function oyunListesi() {
    var out = [], gor = {};
    (hub().cats || []).forEach(function (c) {
      (c.games || []).forEach(function (g) { if (!retired(g) && !DISI[g] && !gor[g]) { gor[g] = 1; out.push(oyunBilgi(g)); } });
    });
    return out;
  }
  function sureYaz(ms) { var sn = Math.max(0, Math.floor(ms / 1000)); return Math.floor(sn / 60) + ":" + ("0" + (sn % 60)).slice(-2); }

  // ---------------------------------------------------------------- görünüm
  var CSS = [
    ".oo-kok{position:fixed;inset:0;z-index:2147482000;display:none;flex-direction:column;background:radial-gradient(120% 80% at 50% 0%,#12285a 0%,#070f26 55%,#030816 100%);color:#f2f6ff;font-family:system-ui,-apple-system,Roboto,sans-serif;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}",
    ".oo-kok.ac{display:flex}",
    ".oo-bas{display:flex;align-items:center;gap:10px;height:56px;padding:0 12px;border-bottom:1px solid #1f3566;background:rgba(5,12,32,.85);flex:none}",
    ".oo-bas h2{flex:1;margin:0;font:900 19px/1.1 system-ui,sans-serif;letter-spacing:.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".oo-bas small{display:block;font:600 12px system-ui,sans-serif;color:#9fb3e0;letter-spacing:0}",
    ".oo-x{flex:none;width:40px;height:40px;border:0;border-radius:12px;background:#1b2b52;color:#fff;font-size:18px;cursor:pointer}",
    ".oo-govde{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:14px 14px 24px;box-sizing:border-box;width:100%;max-width:620px;margin:0 auto}",
    ".oo-kart{background:linear-gradient(180deg,#132650,#0c1a3a);border:1px solid #2c4a8a;border-radius:18px;padding:14px;margin-bottom:12px;box-shadow:0 8px 24px rgba(0,0,0,.35)}",
    ".oo-kart h3{margin:0 0 8px;font:800 16px system-ui,sans-serif;color:#ffe08a}",
    ".oo-p{margin:0 0 10px;color:#c4d3f5;font-size:14px;line-height:1.45}",
    ".oo-bt{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:50px;border:0;border-radius:14px;margin:8px 0 0;font:800 16px system-ui,sans-serif;color:#fff;background:linear-gradient(180deg,#3d6cf0,#2a50c8);cursor:pointer;box-shadow:0 4px 0 #1b3584}",
    ".oo-bt:active{transform:translateY(2px);box-shadow:0 2px 0 #1b3584}.oo-bt[disabled]{opacity:.45;pointer-events:none}",
    ".oo-bt.altin{background:linear-gradient(180deg,#ffd45e,#e3a51e);color:#2b1b00;box-shadow:0 4px 0 #8a5d05}",
    ".oo-bt.yesil{background:linear-gradient(180deg,#34c467,#1f9a49);box-shadow:0 4px 0 #11602c}",
    ".oo-bt.gri{background:#33405f;box-shadow:0 4px 0 #1d2538}.oo-bt.kirmizi{background:linear-gradient(180deg,#d8463a,#a92b22);box-shadow:0 4px 0 #6c1712}",
    ".oo-iki{display:grid;grid-template-columns:1fr 1fr;gap:8px}",
    ".oo-kodgir{display:flex;gap:8px}.oo-kodgir input{flex:1;min-width:0;height:52px;border-radius:14px;border:1px solid #3e6aa8;background:#061127;color:#fff;font:900 22px/1 ui-monospace,Menlo,monospace;letter-spacing:6px;text-align:center;text-transform:uppercase;outline:none}",
    ".oo-kodgir input:focus{border-color:#ffd25e;box-shadow:0 0 0 3px #ffd25e33}.oo-kodgir .oo-bt{width:auto;padding:0 18px;margin:0}",
    ".oo-izgara{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}",
    ".oo-oyun{display:flex;align-items:center;gap:8px;min-height:54px;padding:8px 10px;border-radius:14px;border:1px solid #2c4a8a;background:#0b1836;color:#fff;font:700 13px/1.2 system-ui,sans-serif;text-align:left;cursor:pointer}",
    ".oo-oyun b{font-size:22px;flex:none}.oo-oyun small{display:block;color:#8fb0ec;font-weight:600;font-size:11px;margin-top:2px}",
    ".oo-satir{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;margin-bottom:6px;border-radius:14px;border:1px solid #23407a;background:#0a1531;color:#fff;font:600 14px system-ui,sans-serif;text-align:left;box-sizing:border-box}",
    "button.oo-satir{cursor:pointer}.oo-satir>span{flex:1;min-width:0}.oo-satir b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.oo-satir small{color:#8fb0ec}",
    ".oo-sag{flex:none;color:#ffd45e;font-weight:800}",
    ".oo-av{flex:none;width:38px;height:38px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font:900 17px system-ui;color:#fff;background-size:cover;background-position:center;border:2px solid #3c5da0;font-style:normal}",
    ".oo-bos{text-align:center;color:#8fa6d6;padding:14px 6px;font-size:14px}",
    ".oo-kodkutu{display:block;margin:4px auto 6px;font:900 clamp(40px,12vw,60px)/1 ui-monospace,Menlo,monospace;letter-spacing:10px;color:#ffe08a;text-shadow:0 0 18px #ffb30066;padding:12px 10px 12px 20px;border-radius:18px;border:2px dashed #d6a83d;background:#0b1836;text-align:center;cursor:pointer;width:100%;box-sizing:border-box}",
    ".oo-etiket{text-align:center;font:800 13px system-ui;letter-spacing:3px;color:#ffe9a8}",
    ".oo-secim{display:flex;gap:6px;margin-top:6px}.oo-secim button{flex:1;height:42px;border-radius:12px;border:1px solid #3a5b9c;background:#0b1836;color:#c9d8ff;font:800 14px system-ui;cursor:pointer}.oo-secim button.on{background:#ffd45e;color:#2b1b00;border-color:#ffd45e}",
    ".oo-durum{text-align:center;font:700 15px system-ui;color:#cfe0ff;margin:6px 0}",
    ".oo-tahta-k{display:flex;flex-direction:column;align-items:center;gap:10px}",
    ".oo-oyuncular{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%}",
    ".oo-oyuncu{flex:1;display:flex;align-items:center;gap:8px;padding:8px;border-radius:14px;background:#0a1531;border:2px solid #23407a;min-width:0}.oo-oyuncu.sira{border-color:#ffd45e;box-shadow:0 0 14px #ffd45e55}",
    ".oo-oyuncu span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:800 14px system-ui}.oo-oyuncu small{display:block;color:#9fb3e0;font-weight:600;font-size:11px}",
    ".oo-xox{display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(6,1fr);gap:5px;width:min(92vw,380px);aspect-ratio:1}",
    ".oo-sos-harf{display:flex;gap:10px;justify-content:center;margin:2px 0 8px}.oo-sos-harf button{min-width:84px;height:48px;border:0;border-radius:14px;background:#1b2b52;color:#fff;font:900 24px system-ui;box-shadow:inset 0 0 0 2px #2c4a8a}.oo-sos-harf button.on{background:linear-gradient(145deg,#3a7bff,#1d4fc4);box-shadow:inset 0 0 0 2px #9cc2ff}",
    ".oo-xox button{border:0;border-radius:10px;background:#0e1f47;color:#fff;font:900 clamp(20px,7vw,34px)/1 system-ui;cursor:pointer;box-shadow:inset 0 0 0 2px #2c4a8a}.oo-xox button.S{color:#59b6ff}.oo-xox button.O{color:#ff6b6b}.oo-xox button.hat{background:#1f7a45}.oo-xox button.son{box-shadow:inset 0 0 0 3px #ffd34d}",
    ".oo-xox.k3{grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);width:min(80vw,320px);gap:8px}.oo-xox.k3 button{font-size:clamp(40px,14vw,72px)}",
    ".oo-sz{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);width:min(92vw,440px);aspect-ratio:1;border:8px solid #6b3f17;border-radius:10px;overflow:hidden;box-sizing:border-box;box-shadow:0 0 0 2px #d6a83d,0 10px 28px rgba(0,0,0,.5)}",
    ".oo-sz button{border:0;padding:0;background:#f0d9b5;position:relative;cursor:pointer;display:flex;align-items:center;justify-content:center}.oo-sz button.k{background:#b58863}",
    ".oo-sz button.sec{background:#e3c055}.oo-sz button.son{box-shadow:inset 0 0 0 100px #f5f68266}.oo-sz button.sah{background:radial-gradient(circle,#ff4a3a 0,#ff4a3a66 45%,transparent 75%)}",
    ".oo-sz button.hedef:after{content:'';position:absolute;inset:36%;border-radius:50%;background:#1f6b2acc}.oo-sz button.yeme:after{content:'';position:absolute;inset:4%;border-radius:50%;border:4px solid #1f6b2acc}",
    ".oo-sz i{font-style:normal;font-size:clamp(26px,9.4vw,46px);line-height:1;font-family:'Segoe UI Symbol','Noto Sans Symbols 2','DejaVu Sans',serif;font-variant-emoji:text;pointer-events:none}",
    ".oo-sz i.w{color:#fffaf0;text-shadow:0 0 1px #000,0 0 2px #000,0 2px 2px #0008}.oo-sz i.b{color:#1b1410;text-shadow:0 0 1px #fff8,0 2px 2px #0006}",
    ".oo-dort{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;width:min(92vw,420px);padding:8px;border-radius:16px;background:#1d43b8;box-sizing:border-box}",
    ".oo-dort button{aspect-ratio:1;border:0;border-radius:50%;background:#071233;cursor:pointer;padding:0}.oo-dort button.K{background:radial-gradient(circle at 35% 30%,#ff8c8c,#d4241c)}.oo-dort button.S{background:radial-gradient(circle at 35% 30%,#fff3a6,#e5b400)}.oo-dort button.hat{box-shadow:0 0 0 3px #fff}.oo-dort button.son{outline:2px solid #ffffffaa}",
    ".oo-dama{display:grid;grid-template-columns:repeat(8,1fr);width:min(92vw,440px);aspect-ratio:1;border:6px solid #5a3514;border-radius:10px;overflow:hidden;box-sizing:border-box}",
    ".oo-dama button{border:0;padding:0;background:#f0d9b5;position:relative;cursor:pointer}.oo-dama button.k{background:#8b5a2b}.oo-dama button.hedef:after{content:'';position:absolute;inset:34%;border-radius:50%;background:#7CFC00aa}.oo-dama button.sec{background:#c79a3a}.oo-dama button.son{box-shadow:inset 0 0 0 3px #ffe08a}",
    ".oo-dama i{position:absolute;inset:12%;border-radius:50%;font-style:normal;display:flex;align-items:center;justify-content:center;font-size:clamp(12px,4vw,20px);color:#ffe08a}.oo-dama i.r{background:radial-gradient(circle at 35% 30%,#ff8a7a,#b3221a);box-shadow:0 3px 0 #6d120c}.oo-dama i.b{background:radial-gradient(circle at 35% 30%,#6b6b6b,#141414);box-shadow:0 3px 0 #000}",
    ".oo-sonuc{position:relative;text-align:center}.oo-kupa{font-size:64px;line-height:1}",
    ".oo-sira-no{flex:none;width:30px;text-align:center;font:900 18px system-ui;color:#ffe08a}",
    ".oo-sayim{position:fixed;inset:0;z-index:2147482500;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(2,6,18,.9);color:#fff;font-family:system-ui,sans-serif;text-align:center}",
    ".oo-sayim b{font:900 130px/1 system-ui;color:#ffd45e;text-shadow:0 0 30px #ffb30088}.oo-sayim p{font:800 20px system-ui;margin:0 18px 10px}",
    ".oo-bar{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 4px);z-index:2147483000;display:none;align-items:center;gap:6px;max-width:calc(100vw - 16px);padding:4px 5px 4px 10px;border-radius:999px;background:rgba(6,14,36,.92);border:1px solid #ffd45e88;color:#fff;font:800 12px/1 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5);white-space:nowrap}",
    ".oo-bar.ac{display:flex}.oo-bar .s{overflow:hidden;text-overflow:ellipsis}.oo-bar .t{color:#ffd45e}.oo-bar button{border:0;border-radius:999px;padding:6px 10px;font:900 12px system-ui;color:#2b1b00;background:#ffd45e;cursor:pointer}",
    ".oo-toast{position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483001;max-width:calc(100vw - 32px);padding:11px 16px;border-radius:14px;background:#0f1d42;border:1px solid #ffd45e;color:#fff;font:700 14px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.55);transition:opacity .4s}.oo-toast.cik{opacity:0}",
    ".oo-davet{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 8px);transform:translateX(-50%);z-index:2147483002;width:min(calc(100vw - 20px),440px);box-sizing:border-box;padding:12px;border-radius:18px;background:linear-gradient(180deg,#17306a,#0c1a3d);border:2px solid #ffd45e;color:#fff;font:700 15px/1.35 system-ui,sans-serif;box-shadow:0 10px 32px rgba(0,0,0,.6);animation:ooIn .3s ease-out}",
    ".oo-davet .k{display:block;margin:6px 0 2px;font:900 30px/1 ui-monospace,Menlo,monospace;letter-spacing:8px;color:#ffe08a;text-align:center}.oo-davet .oo-iki .oo-bt{min-height:44px}",
    "@keyframes ooIn{from{transform:translate(-50%,-30px);opacity:0}to{transform:translate(-50%,0);opacity:1}}",
    ".ar-game-card,.zm-kart{position:relative!important}.ar-game-card .oo-cip,.zm-kart .oo-cip,.oo-cip{position:absolute!important;right:8px!important;top:8px!important;left:auto!important;bottom:auto!important;z-index:3!important;display:flex!important;flex:none!important;align-items:center!important;gap:4px!important;width:auto!important;height:26px!important;min-height:0!important;margin:0!important;padding:0 9px!important;border-radius:999px!important;border:1px solid #ffd45e!important;background:rgba(10,20,48,.92)!important;color:#ffe08a!important;font:900 11px/1 system-ui,sans-serif!important;white-space:nowrap!important;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.4)!important}",
    "@media (prefers-reduced-motion:reduce){.oo-davet{animation:none}}",
    // Bildirimler paneli (sahibin görseli 2026-12-19): altın zil, turuncu ışık çizgisi, yeşil/mor sayı kartları, oklu satırlar, mor düğme, alt dalga
    ".oo-kok.oo-bild{background:radial-gradient(110% 60% at 50% 0%,#123a8c 0%,#08163f 45%,#040b26 100%)}",
    ".oo-bild .oo-bas{height:auto;min-height:84px;padding:14px 16px 16px;border-bottom:0;background:transparent;position:relative}",
    ".oo-bild .oo-bas:after{content:'';position:absolute;left:26%;right:22%;bottom:6px;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,#ffb43c 30%,#ffe39a 50%,#ffb43c 70%,transparent);box-shadow:0 0 12px #ff9d2a}",
    ".oo-bild .oo-bas h2{display:flex;align-items:center;gap:12px;font:900 26px/1.1 system-ui,sans-serif;white-space:normal}",
    ".oo-bild .oo-bas small{font:600 15px/1.3 system-ui,sans-serif;color:#cfe0ff;margin-top:3px}",
    ".oo-bild .oo-zil{flex:none;width:52px;height:52px;filter:drop-shadow(0 4px 10px rgba(255,170,40,.45))}",
    ".oo-bild .oo-x{width:48px;height:48px;border-radius:50%;background:radial-gradient(circle at 50% 35%,#1d3c86,#0c1f52);border:2px solid #3c6fd8;box-shadow:0 0 14px rgba(60,120,255,.45);font-size:20px}",
    ".oo-bild .oo-govde{position:relative;z-index:1}",
    ".oo-dalga{display:none;position:absolute;left:0;right:0;bottom:0;height:190px;pointer-events:none;z-index:0}.oo-bild .oo-dalga{display:block}",
    ".oo-sayilar{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px}",
    ".oo-sayi{display:flex;align-items:center;gap:10px;min-height:96px;padding:12px;border-radius:20px;box-sizing:border-box;min-width:0}",
    ".oo-sayi svg{flex:none;width:46px;height:46px}.oo-sayi div{min-width:0}",
    ".oo-sayi .e{display:block;font:800 15px/1.2 system-ui,sans-serif;color:#fff}",
    ".oo-sayi b{display:block;font:900 36px/1.05 system-ui,sans-serif;color:#fff}",
    ".oo-sayi small{display:flex;align-items:center;gap:5px;font:600 12.5px system-ui,sans-serif;color:#dfe9ff}",
    ".oo-sayi small i{width:10px;height:10px;border-radius:50%;background:#2ee06a;box-shadow:0 0 6px #2ee06a;flex:none}",
    ".oo-sayi.yesil{background:linear-gradient(160deg,#0f5a45,#06302c 70%);border:2px solid #2fe0a0;box-shadow:0 0 16px rgba(47,224,160,.35),inset 0 0 18px rgba(47,224,160,.15)}.oo-sayi.yesil b{color:#2ee06a}",
    ".oo-sayi.mor{background:linear-gradient(160deg,#4a1fa8,#25106a 70%);border:2px solid #b06cff;box-shadow:0 0 16px rgba(176,108,255,.4),inset 0 0 18px rgba(176,108,255,.18)}",
    ".oo-testci{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:-4px 2px 14px;font:600 13px system-ui,sans-serif;color:#9fb6e6}.oo-testci b{color:#ffe08a;font-size:15px}",
    ".oo-satirkart{display:grid;grid-template-columns:auto 1fr auto;align-items:center;column-gap:14px;padding:16px 14px;margin-bottom:14px;border-radius:20px;background:linear-gradient(180deg,#14306e,#0b1d4d);border:2px solid #2f6be0;box-shadow:0 0 14px rgba(47,107,224,.3)}",
    ".oo-satirkart>svg{grid-row:1/3;width:54px;height:54px}.oo-satirkart>h3{grid-column:2;margin:0;font:800 19px/1.2 system-ui,sans-serif;color:#fff}",
    ".oo-satirkart>.ok{grid-column:3;grid-row:1/3;font:400 30px/1 system-ui,sans-serif;color:#7fb2ff}",
    ".oo-satirkart>.ic{grid-column:2;min-width:0}.oo-satirkart>.ic .oo-bos{text-align:left;padding:4px 0 0;color:#a9c0ee;font-size:14.5px}",
    ".oo-satirkart.tik{cursor:pointer}.oo-satirkart.tik:active{transform:scale(.99)}",
    ".oo-bild .oo-bt.mor{position:relative;min-height:64px;border-radius:20px;font-size:20px;background:linear-gradient(180deg,#8a4dff,#5b23d6);border:2px solid #c59bff;box-shadow:0 0 18px rgba(150,90,255,.55),0 4px 0 #3a1594}",
    ".oo-bild .oo-bt.mor svg{position:absolute;left:18px;width:46px;height:40px}.oo-bild .oo-bt.mor .ok{position:absolute;right:20px;font-size:28px;font-weight:400}",
    // Oyun Odası lobisi (sahibin görseli 2026-12-19): meşaleli kale başlığı, altın arma, Kodla Katıl kartı, iki sütunlu ışıklı oyun kartları, Tüm Oyunlar düğmesi
    ".oo-sus{display:none}",
    ".oo-kok.oo-lobi{background:radial-gradient(120% 70% at 50% 0%,#1b2f55 0%,#0a1633 45%,#050c22 100%)}",
    ".oo-lobi .oo-bas{position:relative;height:auto;min-height:150px;padding:16px 64px 22px;border-bottom:0;justify-content:center;overflow:hidden;background:radial-gradient(40% 95% at 50% 100%,#0c1c40 0 58%,transparent 60%),linear-gradient(180deg,rgba(6,12,30,0) 55%,#0a1633 100%),repeating-linear-gradient(0deg,transparent 0 26px,rgba(0,0,0,.42) 26px 28px),repeating-linear-gradient(90deg,transparent 0 52px,rgba(0,0,0,.3) 52px 54px),linear-gradient(180deg,#2b3144,#1a2135 70%,#0a1633)}",
    ".oo-lobi .oo-bas:after{content:'';position:absolute;left:18%;right:18%;bottom:6px;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,#ffb43c 30%,#ffe39a 50%,#ffb43c 70%,transparent);box-shadow:0 0 12px #ff9d2a}",
    ".oo-lobi .oo-sus{display:block;position:absolute;inset:0;pointer-events:none}",
    ".oo-sanc{position:absolute;top:0;width:42px;height:66px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.6))}.oo-sanc.s{left:13%}.oo-sanc.r{right:13%}",
    ".oo-mesale{position:absolute;top:62px;width:34px;height:60px}.oo-mesale.s{left:2%}.oo-mesale.r{right:2%}",
    ".oo-mesale:before{content:'';position:absolute;left:4px;right:4px;bottom:0;height:22px;border-radius:3px 3px 6px 6px;background:linear-gradient(180deg,#8a8f9e,#4a4f5e);box-shadow:inset 0 -3px 0 #2a2e3a}",
    ".oo-mesale:after{content:'';position:absolute;left:-18px;right:-18px;top:-14px;height:64px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,150,40,.45),transparent);animation:ooIsik 2.2s ease-in-out infinite}",
    ".oo-mesale i{position:absolute;left:0;right:0;top:2px;text-align:center;font-style:normal;font-size:30px;line-height:1;z-index:1;filter:drop-shadow(0 0 8px #ff9a2a);animation:ooAlev 1.1s ease-in-out infinite alternate;transform-origin:50% 100%}",
    "@keyframes ooAlev{0%{transform:scale(1,1) rotate(-2deg)}50%{transform:scale(.94,1.08) rotate(2deg)}100%{transform:scale(1.04,.95) rotate(-1deg)}}",
    "@keyframes ooIsik{0%,100%{opacity:.75}50%{opacity:1}}",
    ".oo-lobi .oo-bas h2{position:relative;flex:1 1 auto;width:100%;min-width:0;text-align:center;white-space:normal;overflow:visible;font:900 34px/1.05 system-ui,sans-serif;letter-spacing:.4px;background:linear-gradient(180deg,#fff4bd,#f7c64e 55%,#c98a17);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#f7c64e;filter:drop-shadow(0 3px 2px rgba(0,0,0,.65))}",
    ".oo-lobi .oo-bas small{font:600 16px/1.3 system-ui,sans-serif;-webkit-text-fill-color:#dbe6ff;color:#dbe6ff;margin-top:4px;letter-spacing:.2px}",
    ".oo-arma{display:none}.oo-lobi .oo-arma{display:block;width:66px;height:54px;margin:0 auto 4px}.oo-arma svg{width:100%;height:100%;filter:drop-shadow(0 0 10px rgba(255,190,60,.5))}",
    ".oo-lobi .oo-x{position:absolute;right:12px;top:12px;z-index:2;width:46px;height:46px;border-radius:12px;background:rgba(8,16,38,.75);border:2px solid #c9d6f0;font-size:22px;box-shadow:0 0 10px rgba(0,0,0,.5)}",
    ".oo-lobi .oo-kart{background:linear-gradient(180deg,rgba(22,46,90,.94),rgba(9,22,52,.94));border:1.5px solid #3f78c8;border-radius:22px;padding:16px 14px;margin-bottom:16px;box-shadow:inset 0 1px 0 rgba(150,210,255,.18),0 0 18px rgba(64,150,255,.28),0 10px 26px rgba(0,0,0,.45)}",
    ".oo-lobi .oo-kart h3{display:flex;align-items:center;gap:10px;margin:0 0 6px;font:900 24px/1.15 system-ui,sans-serif;color:#ffd45e}",
    ".oo-anahtar{font-size:28px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}",
    ".oo-lobi .oo-p{color:#dbe6ff;font-size:15px;margin:0 0 14px}",
    ".oo-lobi .oo-kodgir{gap:12px;align-items:center}",
    ".oo-kodcer{flex:1;min-width:0;position:relative;display:flex}.oo-kodcer input{width:100%}",
    ".oo-lobi .oo-kodcer input{height:60px;border-radius:999px;border:2px solid #6c8fc4;background:linear-gradient(180deg,#081329,#0f2148);font:800 26px/1 system-ui,sans-serif;letter-spacing:12px;padding-left:12px;box-shadow:inset 0 2px 6px rgba(0,0,0,.5),0 0 12px rgba(80,150,255,.2)}",
    ".oo-lobi .oo-kodcer input::placeholder{color:#a9bbdc;opacity:1}",
    ".oo-lobi .oo-kodcer:before,.oo-lobi .oo-kodcer:after{content:'';position:absolute;top:19px;bottom:19px;width:2px;border-radius:2px;background:linear-gradient(180deg,transparent,#f6c44c,transparent);pointer-events:none;transition:opacity .2s}",
    ".oo-lobi .oo-kodcer:before{left:20%}.oo-lobi .oo-kodcer:after{right:20%}",
    ".oo-lobi .oo-kodcer:focus-within:before,.oo-lobi .oo-kodcer:focus-within:after{opacity:0}",
    ".oo-lobi .oo-kodgir .oo-bt.altin{height:60px;padding:0 20px;border-radius:18px;gap:10px;font:900 22px system-ui,sans-serif;color:#2a1600;background:linear-gradient(180deg,#ffe88f,#f7b92e 55%,#d98e12);box-shadow:inset 0 0 0 2px #fff1b0,0 4px 0 #8a5d05,0 0 18px rgba(255,190,60,.45)}",
    ".oo-lobi .oo-kodgir .oo-bt.altin svg{width:34px;height:26px;flex:none}",
    ".oo-bolum{position:relative;text-align:center;margin:-2px 0 14px}.oo-bolum:before{content:'';position:absolute;left:-6px;right:-6px;top:50%;height:2px;background:linear-gradient(90deg,transparent,#e9b949 25%,#e9b949 75%,transparent)}",
    ".oo-bolum span{position:relative;display:inline-flex;white-space:nowrap;max-width:100%;box-sizing:border-box;align-items:center;gap:10px;padding:8px 24px;border:2px solid #e9b949;border-radius:999px;background:linear-gradient(180deg,#16305e,#0b1834);color:#fff;font:900 20px/1.1 system-ui,sans-serif;box-shadow:0 0 14px rgba(255,190,60,.35)}",
    ".oo-lobi .oo-seckart{padding:16px 12px 14px}",
    ".oo-lobi .oo-izgara{grid-template-columns:1fr 1fr;gap:10px}",
    ".oo-lobi .oo-oyun{min-height:78px;padding:10px;gap:10px;border-radius:16px;border:1.5px solid #3a86c0;background:linear-gradient(180deg,#153659,#0b1e3d);box-shadow:inset 0 1px 0 rgba(160,220,255,.16),0 0 10px rgba(60,170,255,.2);font:800 16.5px/1.15 system-ui,sans-serif;transition:transform .12s}",
    ".oo-lobi .oo-oyun:active{transform:scale(.97)}",
    ".oo-lobi .oo-oyun b{width:48px;text-align:center;font-size:38px;line-height:1;filter:drop-shadow(0 3px 4px rgba(0,0,0,.55))}",
    ".oo-lobi .oo-oyun span{min-width:0}",
    ".oo-lobi .oo-oyun small{display:flex;align-items:center;gap:5px;margin-top:6px;color:#d6e2ff;font:600 13.5px system-ui,sans-serif}.oo-oyun small i{font-style:normal;font-size:14px}",
    ".oo-lobi .oo-oyun.mor{border-color:#9a6cff;background:linear-gradient(180deg,#2b2466,#15173f);box-shadow:inset 0 1px 0 rgba(200,170,255,.2),0 0 12px rgba(150,100,255,.35)}",
    ".oo-lobi .oo-oyun.turuncu{border-color:#e0923e;box-shadow:inset 0 1px 0 rgba(255,200,140,.2),0 0 12px rgba(255,140,40,.35)}",
    ".oo-tum{position:relative;display:flex;align-items:center;justify-content:center;gap:14px;width:100%;min-height:64px;margin:4px 0 18px;border-radius:999px;border:2px solid #4f7fc0;background:linear-gradient(180deg,#14305e,#0a1838);color:#fff;font:900 21px system-ui,sans-serif;cursor:pointer;box-shadow:0 -3px 14px rgba(255,190,60,.3),0 0 0 1px rgba(255,200,90,.25) inset,0 6px 18px rgba(0,0,0,.4)}",
    ".oo-tum:active{transform:scale(.98)}.oo-tum .d{display:inline-flex;color:#f6c44c;font-size:24px}.oo-tum .d svg{width:30px;height:30px}.oo-tum .ok{position:absolute;right:22px;font:400 32px/1 system-ui;color:#d6e2ff}",
    "@media (max-width:370px){.oo-lobi .oo-bas h2{font-size:28px}.oo-lobi .oo-oyun{font-size:14.5px;padding:9px 8px;gap:7px}.oo-lobi .oo-oyun b{width:38px;font-size:31px}.oo-lobi .oo-oyun small{font-size:12px}.oo-lobi .oo-kart h3{font-size:21px}.oo-lobi .oo-kodgir .oo-bt.altin{padding:0 14px;font-size:19px}.oo-sanc{width:34px;height:54px}}",
    "@media (prefers-reduced-motion:reduce){.oo-mesale i,.oo-mesale:after{animation:none}}",
    ""
  ].join("\n");
  var VITRIN = 18;   // lobide önce gösterilen oyun sayısı; gerisi "Tüm Oyunlar" ile açılır
  var IKON = { wordScramble: "🔠" };
  var VURGU = { milyoner: "mor", colorMemory: "mor", renkYolu: "mor", tankBattleCity: "turuncu" };
  function sancak(id, r1, r2, ic) {
    return '<svg viewBox="0 0 42 66"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + r1 + '"/><stop offset="1" stop-color="' + r2 + '"/></linearGradient></defs>' +
      '<rect x="2" y="0" width="38" height="4" rx="2" fill="#d9a537"/><path d="M5 4h32v56l-16-9-16 9z" fill="url(#' + id + ')" stroke="#e7b94a" stroke-width="2.2" stroke-linejoin="round"/><path d="M9 8h24v44l-12-7-12 7z" fill="none" stroke="#e7b94a" stroke-opacity=".45" stroke-width="1"/>' + ic + "</svg>";
  }
  var SUS = '<div class="oo-sus" aria-hidden="true">' +
    '<span class="oo-mesale s"><i>🔥</i></span><span class="oo-mesale r"><i>🔥</i></span>' +
    '<span class="oo-sanc s">' + sancak("ooSnS", "#2f5fae", "#17336e", '<g fill="#c9d8f5"><circle cx="15" cy="23" r="3.4"/><circle cx="27" cy="23" r="3.4"/><circle cx="21" cy="21" r="4.2"/><path d="M8 37c0-5 3-8 7-8s7 3 7 8zM20 37c0-5 3-8 7-8s7 3 7 8z"/><path d="M13 39c0-6 3.5-9.5 8-9.5s8 3.5 8 9.5z"/></g>') + "</span>" +
    '<span class="oo-sanc r">' + sancak("ooSnR", "#9a2a2a", "#5a1414", '<g stroke="#e9c873" stroke-width="2.6" stroke-linecap="round"><path d="M12 16l18 20M30 16L12 36"/></g><g stroke="#e9c873" stroke-width="2" stroke-linecap="round"><path d="M10 33l5 5M32 33l-5 5"/></g>') + "</span></div>";
  var ARMA = '<svg viewBox="0 0 66 54" aria-hidden="true"><defs><linearGradient id="ooAr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".55" stop-color="#f5bd3c"/><stop offset="1" stop-color="#b87a12"/></linearGradient></defs>' +
    '<g fill="none" stroke="url(#ooAr)" stroke-width="2.4" stroke-linecap="round"><path d="M13 44C5 37 4 22 11 12"/><path d="M53 44c8-7 9-22 2-32"/></g>' +
    '<g fill="url(#ooAr)"><ellipse cx="8.5" cy="20" rx="2.4" ry="4.2" transform="rotate(-20 8.5 20)"/><ellipse cx="7" cy="29" rx="2.4" ry="4.2" transform="rotate(-5 7 29)"/><ellipse cx="9" cy="38" rx="2.4" ry="4.2" transform="rotate(15 9 38)"/><ellipse cx="57.5" cy="20" rx="2.4" ry="4.2" transform="rotate(20 57.5 20)"/><ellipse cx="59" cy="29" rx="2.4" ry="4.2" transform="rotate(5 59 29)"/><ellipse cx="57" cy="38" rx="2.4" ry="4.2" transform="rotate(-15 57 38)"/></g>' +
    '<circle cx="33" cy="27" r="19" fill="#1a2547" stroke="url(#ooAr)" stroke-width="2.6"/>' +
    '<path d="M22 21h22c4 0 6 3 6.6 7l1 6c.5 3.6-3.2 5.4-5.6 3l-4-4H24l-4 4c-2.4 2.4-6.1.6-5.6-3l1-6c.6-4 2.6-7 6.6-7z" fill="url(#ooAr)"/>' +
    '<g fill="#1a2547"><rect x="22.5" y="25.6" width="7" height="2.4" rx="1"/><rect x="24.8" y="23.3" width="2.4" height="7" rx="1"/><circle cx="40" cy="24.8" r="1.6"/><circle cx="43.4" cy="28" r="1.6"/><circle cx="36.6" cy="28" r="1.6"/><circle cx="40" cy="31.2" r="1.6"/></g></svg>';
  var IKON_GRUP = '<svg viewBox="0 0 64 48" aria-hidden="true"><g fill="#3a2200"><circle cx="14" cy="15" r="7"/><path d="M2 40c0-9 5-14 12-14s12 5 12 14z"/><circle cx="50" cy="15" r="7"/><path d="M38 40c0-9 5-14 12-14s12 5 12 14z"/><circle cx="32" cy="12" r="9"/><path d="M16 46c0-12 7-18 16-18s16 6 16 18z"/></g></svg>';
  var KARE = '<svg viewBox="0 0 30 30" aria-hidden="true"><g fill="#f6c44c"><rect x="2" y="2" width="11.5" height="11.5" rx="3"/><rect x="16.5" y="2" width="11.5" height="11.5" rx="3"/><rect x="2" y="16.5" width="11.5" height="11.5" rx="3"/><rect x="16.5" y="16.5" width="11.5" height="11.5" rx="3"/></g></svg>';

  var root = null, govde = null, baslik = null, bar = null;
  function stilEkle() { if (document.getElementById("ooStil")) return; var st = document.createElement("style"); st.id = "ooStil"; st.textContent = CSS; document.head.appendChild(st); }
  stilEkle();   // kart düğmeleri ve davet afişi oda ekranı hiç açılmadan da biçimli olsun
  function kur() {
    if (root) return;
    stilEkle();
    root = document.createElement("div"); root.className = "oo-kok"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Oyun Odası");
    root.innerHTML = '<div class="oo-bas">' + SUS + '<h2 id="ooBaslik">Oyun Odası</h2><button class="oo-x" data-oo="geri" aria-label="Kapat">✕</button></div><div class="oo-govde" id="ooGovde"></div>' + (DALGA || "");
    document.body.appendChild(root);
    govde = $("#ooGovde", root); baslik = $("#ooBaslik", root);
    root.addEventListener("click", tikla);
    root.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target && e.target.id === "ooKod") { e.preventDefault(); katil(e.target.value); } });
    bar = document.createElement("div"); bar.className = "oo-bar"; bar.innerHTML = '<span class="s"></span><span class="t"></span><button data-oo="barBitir">Bitir</button>';
    bar.addEventListener("click", function (e) { var b = e.target.closest("[data-oo]"); if (!b) { odaGoster(); return; } if (b.dataset.oo === "barBitir") yarisBitir("bitirdi", true); });
    document.body.appendChild(bar);
  }
  function goster() { kur(); root.classList.add("ac"); document.documentElement.classList.add("oo-acik"); }
  function gizle() { if (!root) return; root.classList.remove("ac"); document.documentElement.classList.remove("oo-acik"); }
  function acikMi() { return !!(root && root.classList.contains("ac")); }
  function yaz(b, html) { kur(); root.classList.toggle("oo-bild", ekran === "davetler"); root.classList.toggle("oo-lobi", ekran === "lobi"); baslik.innerHTML = b; if (govde.dataset.html !== html) { govde.dataset.html = html; govde.innerHTML = html; } }

  // ---------------------------------------------------------------- Firebase
  var db = null, kok = null, uid = null, saatFark = 0;
  function firebaseHazir() { return typeof firebase !== "undefined" && firebase.apps && firebase.apps.length && firebase.database; }
  function simdi() { return Date.now() + saatFark; }
  function baglan() {
    return new Promise(function (ok, hata) {
      var bas = Date.now();
      (function bekle() {
        if (firebaseHazir()) {
          try {
            if (!db) {
              db = firebase.database(); kok = db.ref("apps/" + APP + "/salon");
              db.ref(".info/serverTimeOffset").on("value", function (s) { saatFark = Number(s.val()) || 0; });
            }
          } catch (e) { hata(e); return; }
          var u = firebase.auth().currentUser;
          if (u) { uid = u.uid; ok(); return; }
          var kapat = firebase.auth().onAuthStateChanged(function (x) { if (x) { kapat(); uid = x.uid; ok(); } });
          setTimeout(function () { if (!uid) { try { firebase.auth().signInAnonymously().catch(function () {}); } catch (e) {} } }, 1500);
          setTimeout(function () { if (!uid) hata(new Error("Oturum açılamadı")); }, 15000);
          return;
        }
        if (Date.now() - bas > 15000) { hata(new Error("Firebase yüklenemedi")); return; }
        setTimeout(bekle, 200);
      })();
    });
  }
  function hataMetni(err) {
    var m = String(err && (err.code || err.message) || "");
    if (/permission|PERMISSION/i.test(m)) return "Sunucu izni yok: oda veritabanı kuralları yayımlanmamış olabilir.";
    return "Bağlantı hatası, tekrar dene.";
  }

  // ---------------------------------------------------------------- durum
  var ekran = "lobi", secili = null, ilanRef = null, ilanlar = [], tumAcik = false;
  var oda = null;        // { kod, ref, v, oturum, dinle:[] }
  var yaris = null;      // aktif yarış oturumu
  var damaSec = -1;

  // ---------------------------------------------------------------- lobi
  function lobiCiz() {
    ekran = "lobi"; goster();
    var h = "";
    h += '<div class="oo-kart oo-kodkart"><h3><span class="oo-anahtar">🔑</span>Kodla Katıl</h3><p class="oo-p">Arkadaşının söylediği ya da bildirimde gördüğün 5 karakterli oda kodunu yaz.</p>' +
      '<div class="oo-kodgir"><span class="oo-kodcer"><input id="ooKod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KOD" aria-label="Oda kodu"></span><button class="oo-bt altin" data-oo="katil">' + IKON_GRUP + 'Katıl</button></div></div>';
    if (secili) {
      var o = oyunBilgi(secili), t = tip(secili);
      h += '<div class="oo-kart"><h3>' + oyunBaslikHtml(o) + "</h3>" +
        '<p class="oo-p">' + (t === "sira" ? "Gerçek zamanlı, sıra tabanlı maç: iki oyuncu aynı tahtada karşılıklı oynar, diğerleri izler." :
          "Herkes aynı anda geri sayımla başlar; aynı tohumla aynı soru/bulmaca/dağıtım gelir. Canlı skor çubuğunda rakiplerini görürsün, en iyi sonuç kazanır (en fazla " + MAKS.yaris + " kişi).") + "</p>" +
        '<div class="oo-iki"><button class="oo-bt" data-oo="kur" data-acik="0">🔒 Özel oda kur</button><button class="oo-bt yesil" data-oo="kur" data-acik="1">🌐 Açık masa kur</button></div>' +
        '<button class="oo-bt gri" data-oo="oyunDegis">↺ Başka oyun seç</button></div>';
      h += '<div class="oo-kart"><h3>🌐 Açık masalar</h3><div id="ooIlanlar">' + ilanHtml() + "</div></div>";
    } else {
      var liste = oyunListesi(), fazla = liste.length > VITRIN;
      if (fazla && !tumAcik) liste = liste.slice(0, VITRIN);
      h += '<div class="oo-kart oo-seckart"><div class="oo-bolum"><span>🎮 Oyun Seç, Oda Kur</span></div><div class="oo-izgara">' + liste.map(function (o) {
        var canli = tip(o.id) === "sira";
        return '<button class="oo-oyun' + (VURGU[o.id] ? " " + VURGU[o.id] : "") + '" data-oo="sec" data-oyun="' + esc(o.id) + '"><b>' + oyunIkonHtml(o, IKON[o.id]) + "</b><span>" + esc(o.ad) + "<small><i>" + (canli ? "👥" : "🏆") + "</i>" + (canli ? "Canlı maç" : "Skor yarışı") + "</small></span></button>";
      }).join("") + (!fazla || tumAcik ? '<button class="oo-oyun" data-oo="tavla"><b>🎲</b><span>Tavla<small><i>👥</i>Canlı Salon</small></span></button>' : "") + "</div></div>";
      if (fazla) h += '<button class="oo-tum" data-oo="tumOyunlar"><span class="d">' + (tumAcik ? "▴" : KARE) + "</span>" + (tumAcik ? "Daha Az Göster" : "Tüm Oyunlar") + '<span class="ok">' + (tumAcik ? "⌃" : "›") + "</span></button>";
      h += '<div class="oo-kart"><h3>🌐 Açık masalar</h3><div id="ooIlanlar">' + ilanHtml() + "</div></div>";
    }
    var gelen = davetListesi();
    if (gelen.length) h += '<div class="oo-kart"><h3>🔔 Sana gelen davetler</h3>' + davetHtml(gelen) + "</div>";
    yaz('<span class="oo-arma">' + ARMA + "</span>Oyun Odası<small>" + (secili ? esc(oyunBilgi(secili).ad) + " · çok oyunculu" : "Arkadaşlarınla aynı oyunu oyna") + "</small>", h);
    ilanDinle();
  }
  function ilanHtml() {
    var a = ilanlar.filter(function (x) { return !retired(x.oyun) && (!secili || x.oyun === secili); });
    if (!a.length) return '<div class="oo-bos">' + (secili ? "Bu oyun için şu an açık masa yok. İlk sen kur!" : "Şu an açık masa yok.") + "</div>";
    return a.map(function (x) {
      var o = x.oyun === "tavla" ? { ikon: "🎲", ad: "Tavla" } : oyunBilgi(x.oyun);
      return '<button class="oo-satir" data-oo="ilan" data-kod="' + esc(x.kod) + '">' + avatar(x.ad, x.foto) + "<span><b>" + esc(x.ad) + "</b><small>" + oyunBaslikHtml(o) + " · " + (x.kisi || 1) + " kişi" + (x.durum === "oyunda" ? " · oyunda (izle)" : "") + '</small></span><span class="oo-sag">Katıl ›</span></button>';
    }).join("");
  }
  function ilanDinle() {
    if (ilanRef) return;
    baglan().then(function () {
      if (ilanRef || (ekran !== "lobi" && ekran !== "davetler")) return;
      ilanRef = kok.child("ilan").orderByChild("t").limitToLast(40);
      ilanRef.on("value", function (s) {
        var a = [], sn = Date.now();
        s.forEach(function (c) {
          var v = c.val() || {};
          if (retired(v.oyun) || sn - (v.t || 0) > 3 * 3600 * 1000 || !(v.kisi > 0)) return;
          a.push({ kod: c.key, ad: v.ad || "Oyuncu", foto: v.foto || "", kisi: v.kisi | 0, durum: v.durum || "bekliyor", oyun: v.oyun || "tavla" });
        });
        ilanlar = a.reverse();
        var k = root && $("#ooIlanlar", root); if (k) k.innerHTML = ilanHtml();
      }, function () { var k = root && $("#ooIlanlar", root); if (k) k.innerHTML = '<div class="oo-bos">Açık masalar okunamadı.</div>'; });
    }).catch(function () { var k = root && $("#ooIlanlar", root); if (k) k.innerHTML = '<div class="oo-bos">Çevrimiçi bağlantı kurulamadı. İnternetini kontrol et.</div>'; });
  }
  function ilanBirak() { if (ilanRef) { ilanRef.off(); ilanRef = null; } }

  // ---------------------------------------------------------------- davet listesi (bu cihaza gelen bildirimler)
  function davetListesi(tum) {
    try {
      var a = JSON.parse(localStorage.getItem(DAVET_KEY) || "[]");
      return (Array.isArray(a) ? a : []).filter(function (x) { return x && x.kod && (tum || !retired(x.oyun)) && Date.now() - (x.t || 0) < 6 * 3600 * 1000; });
    } catch (e) { return []; }
  }
  function davetKaydet(d) {
    if(retired(d.oyun))return;
    var a = davetListesi(true).filter(function (x) { return x.kod !== d.kod; });
    a.unshift({ kod: d.kod, oyun: d.oyun || "", ad: d.ad || "", t: Date.now() });
    try { localStorage.setItem(DAVET_KEY, JSON.stringify(a.slice(0, 20))); } catch (e) {}
    rozet(1);
  }
  // Ana ekrandaki zil rozeti: görülmemiş davet sayısı
  function rozet(ekle) {
    var n = 0;
    try {
      n = Number(localStorage.getItem("arenaOdaRozet")) || 0;
      if (ekle === 0) n = 0; else if (ekle > 0) n += ekle;
      localStorage.setItem("arenaOdaRozet", String(n));
    } catch (e) {}
    var r = document.getElementById("azRozet");
    if (r) { r.textContent = n > 9 ? "9+" : (n ? String(n) : ""); r.classList.toggle("on", n > 0); }
  }
  function davetHtml(a) {
    return a.map(function (x) {
      var o = x.oyun === "tavla" ? { ikon: "🎲", ad: "Tavla" } : oyunBilgi(x.oyun);
      return '<button class="oo-satir" data-oo="ilan" data-kod="' + esc(x.kod) + '"><span style="font-size:24px;flex:none">' + oyunIkonHtml(o) + "</span><span><b>" + esc((x.ad ? x.ad + " · " : "") + o.ad) + "</b><small>Kod " + esc(x.kod) + " · " + new Date(x.t).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) + '</small></span><span class="oo-sag">Katıl ›</span></button>';
    }).join("");
  }
  // Bildirimler paneli ikonları (sahibin görseli 2026-12-19, özgün çizim)
  var IK = {
    zil: '<svg class="oo-zil" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="ooZg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset=".55" stop-color="#ffb51e"/><stop offset="1" stop-color="#d9800a"/></linearGradient></defs><path d="M32 8c-11 0-18 8-18 19v10l-5 8v3h46v-3l-5-8V27C50 16 43 8 32 8z" fill="url(#ooZg)" stroke="#b86a06" stroke-width="1.5"/><path d="M20 26c1-7 5-11 11-12" stroke="#fff6c8" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/><rect x="9" y="45" width="46" height="5" rx="2.5" fill="#e89a14"/><circle cx="32" cy="55" r="5" fill="#f3a91a" stroke="#b86a06"/><circle cx="51" cy="10" r="6" fill="#ff3b30" stroke="#fff" stroke-width="1.5"/></svg>',
    grup: function (r1, r2, id) { return '<svg viewBox="0 0 64 48" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + r1 + '"/><stop offset="1" stop-color="' + r2 + '"/></linearGradient></defs><g fill="url(#' + id + ')"><circle cx="14" cy="15" r="7"/><path d="M2 40c0-9 5-14 12-14s12 5 12 14z"/><circle cx="50" cy="15" r="7"/><path d="M38 40c0-9 5-14 12-14s12 5 12 14z"/><circle cx="32" cy="12" r="9"/><path d="M16 46c0-12 7-18 16-18s16 6 16 18z"/></g></svg>'; },
    takvim: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="7" y="12" width="50" height="45" rx="8" fill="#e9eef7"/><path d="M7 20a8 8 0 0 1 8-8h34a8 8 0 0 1 8 8v8H7z" fill="#ffb52b"/><rect x="17" y="6" width="5" height="13" rx="2.5" fill="#8a96ad"/><rect x="42" y="6" width="5" height="13" rx="2.5" fill="#8a96ad"/><g fill="#5b6b8c"><rect x="15" y="34" width="9" height="7" rx="1.5"/><rect x="28" y="34" width="9" height="7" rx="1.5"/><rect x="41" y="34" width="9" height="7" rx="1.5"/><rect x="15" y="45" width="9" height="7" rx="1.5"/><rect x="28" y="45" width="9" height="7" rx="1.5"/></g></svg>',
    kure: '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="ooKg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#7fd8ff"/><stop offset=".6" stop-color="#1e8cf0"/><stop offset="1" stop-color="#0c56b8"/></radialGradient></defs><circle cx="32" cy="32" r="26" fill="url(#ooKg)"/><g fill="none" stroke="#e8f6ff" stroke-width="3"><circle cx="32" cy="32" r="24"/><ellipse cx="32" cy="32" rx="11" ry="24"/><path d="M8 32h48M12 20h40M12 44h40M32 8v48"/></g></svg>',
    ekle: '<svg viewBox="0 0 60 52" aria-hidden="true"><g fill="#c7a8ff"><circle cx="16" cy="14" r="8"/><path d="M2 42c0-10 6-16 14-16s14 6 14 16z"/></g><g fill="#e2d2ff"><circle cx="32" cy="12" r="9"/><path d="M18 44c0-11 6-17 14-17s14 6 14 17z"/></g><circle cx="44" cy="38" r="12" fill="#6a2fe0" stroke="#fff" stroke-width="2.5"/><path d="M44 31v14M37 38h14" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></svg>'
  };
  var DALGA = '<svg class="oo-dalga" viewBox="0 0 400 190" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ooDg" x1="0" x2="1"><stop offset="0" stop-color="#1e6bff" stop-opacity=".1"/><stop offset=".5" stop-color="#2f86ff" stop-opacity=".8"/><stop offset="1" stop-color="#1e6bff" stop-opacity=".3"/></linearGradient><linearGradient id="ooDt" x1="0" x2="1"><stop offset="0" stop-color="#ff9d2a" stop-opacity="0"/><stop offset=".55" stop-color="#ffb43c"/><stop offset="1" stop-color="#ffd27a"/></linearGradient></defs>' +
    '<path d="M0 150C80 120 140 175 220 150S340 90 400 100V190H0z" fill="#0b2a7a" opacity=".55"/><path d="M0 120C90 90 150 160 230 135S350 70 400 80" fill="none" stroke="url(#ooDg)" stroke-width="3"/><path d="M0 165C100 140 170 185 250 150S360 60 400 62" fill="none" stroke="url(#ooDt)" stroke-width="3.5"/><path d="M0 140C110 120 160 170 240 145S350 95 400 90" fill="none" stroke="#5aa8ff" stroke-opacity=".5" stroke-width="1.5"/></svg>';
  function davetlerCiz() {
    ekran = "davetler"; goster(); rozet(0);
    var a = davetListesi();
    yaz(IK.zil + "<span>Bildirimler<small>Oda davetleri ve açık masalar</small></span>",
      (window.ArenaTestci ? window.ArenaTestci.kartHtml(IK.grup) : "") +
      '<div class="oo-satirkart">' + IK.takvim + '<h3>Sana gelen oda davetleri</h3><span class="ok">›</span><div class="ic">' + (a.length ? davetHtml(a) : '<div class="oo-bos">Son 6 saatte gelen davet yok.</div>') + "</div></div>" +
      '<div class="oo-satirkart tik" data-oo="lobi">' + IK.kure + '<h3>Şu an açık masalar</h3><span class="ok">›</span><div class="ic" id="ooIlanlar">' + ilanHtml() + "</div></div>" +
      '<button class="oo-bt mor" data-oo="lobi">' + IK.ekle + 'Oda kur / kodla katıl<span class="ok">›</span></button>');
    ilanDinle();
    if (window.ArenaTestci) window.ArenaTestci.yenile();
  }

  // ---------------------------------------------------------------- oda kur / katıl / çık
  function odaKur(oyun, acik, cb, hata, ek) {
    if(retired(oyun)){if(hata)hata(new Error(oyun==="ipUstasi"?"İp Ustası tek kişilik bir oyundur.":"Oyun artık mevcut değil."));return false;}
    if (MASA_ON[oyun] && window.ArenaGercekMasa && window.ArenaGercekMasa.onlineKur && (!cb || oyun === "batak")) { gizle(); ilanBirak(); window.ArenaGercekMasa.onlineKur(acik, oyun, cb, hata); return; }
    baglan().then(function () {
      var deneme = 0;
      (function dene() {
        var kod = kodUret(), ref = kok.child("oda/" + kod), oturum = kodUret() + kodUret();
        var uye = {}; uye[uid] = { ad: adim(), foto: fotom(), t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum };
        var t = tip(oyun);
        ref.transaction(function (cur) {
          if (cur) return;
          var v = { kur: uid, oyun: oyun, tip: t, acik: !!acik, durum: "bekliyor", t: Date.now(), uye: uye, tur: 0, sure: 5 };
          if (t === "sira") v.koltuk = { 0: uid };
          if (ek) Object.keys(ek).forEach(function (k) { v[k] = ek[k]; });
          return v;
        }, function (err, ok) {
          if (err || !ok) { if (++deneme < 4 && !err) dene(); else { toast(hataMetni(err)); if (hata) hata(err); } return; }
          odaGir(kod, oturum);
          if (cb) cb(kod);
        }, false);
      })();
    }).catch(function (e) { toast("Çevrimiçi bağlantı kurulamadı."); if (hata) hata(e); });
  }
  function katil(kod) {
    kod = kodTemiz(kod);
    if (kod.length !== 5) { toast("Oda kodu 5 karakter olmalı."); return; }
    if (oda && oda.kod === kod) { if (oda.v && oda.v.oyun === "batak" && window.ArenaGercekMasa) { odaTemizle(); gizle(); window.ArenaGercekMasa.onlineKatil(kod); } else odaGoster(); return; }
    baglan().then(function () {
      var ref = kok.child("oda/" + kod);
      return ref.once("value").then(function (s) {
        var v = s.val();
        if (!v) { toast("Bu kodla bir oda bulunamadı (kapanmış olabilir)."); return; }
        if(retired(v.oyun)){toast(v.oyun==="ipUstasi"?"İp Ustası tek kişilik bir oyundur.":"Bu oyun artık mevcut değil.");return;}
        if (v.oyun === "okey101") {               // 101 odaları kendi masasında açılır (okey101.js)
          if (oda) odadanCik(true);
          gizle(); ilanBirak();
          if (window.ArenaOkey101) window.ArenaOkey101.katil(kod); else toast("101 masası açılamadı.");
          return;
        }
        if (!v.oyun || v.oyun === "tavla") {      // tavla odaları Canlı Salon'da açılır
          if (oda) odadanCik(true);
          gizle(); ilanBirak();
          if (window.ArenaCanliSalon && window.ArenaCanliSalon.katil) window.ArenaCanliSalon.katil(kod);
          else toast("Tavla salonu açılamadı.");
          return;
        }
        if (MASA_ON[v.oyun] && window.ArenaGercekMasa && window.ArenaGercekMasa.onlineKatil) { if (oda) { if (oda.kod === kod) odaTemizle(); else odadanCik(true); } gizle(); ilanBirak(); window.ArenaGercekMasa.onlineKatil(kod); return; }
        var uyeler = v.uye || {};
        if (!uyeler[uid] && Object.keys(uyeler).length >= (MAKS[v.tip] || 8)) { toast("Oda dolu."); return; }
        var cik = oda ? new Promise(function (ok) { odadanCik(true, ok); }) : Promise.resolve();
        return cik.then(function () {
          var oturum = kodUret() + kodUret();
          return ref.child("uye/" + uid).set({ ad: adim(), foto: fotom(), t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum }).then(function () {
            var ko = v.koltuk || {}, p = Promise.resolve();
            if (v.tip === "sira" && v.durum !== "oyunda" && ko[0] !== uid && ko[1] !== uid) {
              var bos = !ko[0] ? 0 : (!ko[1] ? 1 : -1);
              if (bos >= 0) p = ref.child("koltuk/" + bos).transaction(function (c) { return c ? undefined : uid; }).catch(function () {});
            }
            return p.then(function () { odaGir(kod, oturum); });
          });
        });
      });
    }).catch(function (e) { toast(hataMetni(e)); });
  }
  function odaGir(kod, oturum) {
    ilanBirak();
    var ref = kok.child("oda/" + kod);
    oda = { kod: kod, ref: ref, v: null, oturum: oturum, dinle: [] };
    try { localStorage.setItem("arenaOdaSon", kod); } catch (e) {}
    ekran = "oda"; goster();
    yaz("👥 Oda " + esc(kod) + "<small>Bağlanıyor…</small>", '<div class="oo-bos">Odaya bağlanılıyor…</div>');
    var cb = ref.on("value", function (s) {
      if (!oda || oda.kod !== kod) return;
      var v = s.val();
      if (!v) { var o = oda; odaTemizle(); toast("Oda kapandı."); if (yaris && yaris.kod === o.kod) yarisKapat(); if (acikMi()) lobiCiz(); return; }
      oda.v = v;
      odaGuncelle();
    }, function (e) { toast(hataMetni(e)); odaTemizle(); lobiCiz(); });
    oda.dinle.push(function () { ref.off("value", cb); });
    // bağlantı kopup gelirse üyeliği tazele; uygulama tamamen kapanırsa sunucu üyeliği siler
    var uyeRef = ref.child("uye/" + uid), entered=oda, reconnectEpoch=0;
    var bcb = db.ref(".info/connected").on("value", function (s) {
      if (oda!==entered) return;
      var epoch=++reconnectEpoch;
      entered.ilanUyeHazir=false;
      if (s.val() !== true) return;
      // A cached room can still show the host while the server's onDisconnect
      // removal is pending. Re-establish our own membership and await server
      // acknowledgement before publishing an advertisement requiring membership.
      uyeRef.onDisconnect().remove().then(function(){
        if(oda!==entered || epoch!==reconnectEpoch) return;
        return uyeRef.transaction(function(cur){
          if(oda!==entered || epoch!==reconnectEpoch) return;
          if(cur && cur.oturum!==oturum) return; // a newer session owns this identity
          return cur || {ad:adim(),foto:fotom(),t:firebase.database.ServerValue.TIMESTAMP,oturum:oturum};
        },undefined,false);
      }).then(function(r){
        if(!r || !r.committed || oda!==entered || epoch!==reconnectEpoch) return;
        entered.ilanUyeHazir=true;
        if(entered.v && entered.v.acik && entered.v.kur===uid) ilanYaz();
      }).catch(function(){});
    });
    oda.dinle.push(function () { db.ref(".info/connected").off("value", bcb); try { uyeRef.onDisconnect().cancel(); } catch (e) {} });
    if (window.ArenaSesliSohbet) { window.ArenaSesliSohbet.gir(ref, kod, oturum); oda.dinle.push(function () { window.ArenaSesliSohbet.cik(kod); }); }
  }
  function odaTemizle() {
    if (!oda) return;
    oda.dinle.forEach(function (f) { try { f(); } catch (e) {} });
    oda = null; damaSec = -1; disSon = "";
    try { if (O4()) O4().kapat(); } catch (e) {}
    try { localStorage.removeItem("arenaOdaSon"); } catch (e) {}
  }
  function odadanCik(sessiz, bitti) {
    var o = oda; if (!o) { if (bitti) bitti(); return; }
    var v = o.v || {}, ref = o.ref;
    if (yaris && yaris.kod === o.kod) yarisKapat();
    odaTemizle();
    var kalan = Object.keys(v.uye || {}).filter(function (k) { return k !== uid; });
    var islem;
    if (!kalan.length) {
      islem = ref.remove().then(function () { return kok.child("ilan/" + o.kod).remove(); });
    } else {
      var up = {};
      if (v.kur === uid) up.kur = kalan[0];
      var ko = v.koltuk || {}, benK = ko[0] === uid ? 0 : (ko[1] === uid ? 1 : -1);
      if (benK >= 0) {
        up["koltuk/" + benK] = null;
        var ov = v.oyunVeri;
        if (v.tip === "sira" && ov && ov.kz === -1 && ko[1 - benK]) { up["oyunVeri/kz"] = 1 - benK; up["oyunVeri/terk"] = true; }
      }
      islem = ref.update(up).then(function () { return ref.child("uye/" + uid).remove(); });
    }
    islem.catch(function () {}).then(function () { if (bitti) bitti(); });
    if (!sessiz) { gizle(); try { if (hub().goHome) hub().goHome(); } catch (e) {} }
  }

  // ---------------------------------------------------------------- oda ekranı
  function benimKoltuk(v) { var k = (v && v.koltuk) || {}; return k[0] === uid ? 0 : (k[1] === uid ? 1 : -1); }
  function uyeAd(v, u) { return (v.uye && v.uye[u] && v.uye[u].ad) || (v.skor && v.skor[u] && v.skor[u].ad) || "Oyuncu"; }
  function odaGuncelle() {
    var v = oda.v;
    if(v && removed304(v.oyun)){odaTemizle();gizle();toast("Bu oyun artık mevcut değil.");return;}
    if (v.acik && v.kur === uid) ilanYaz();
    hzKontrol(v);
    if (v.tip === "yaris") {
      if (v.durum === "oyunda" && v.oyuncular && v.oyuncular[uid] && (!yaris || yaris.kod !== oda.kod || yaris.tur !== v.tur) && !(yaris && yaris.kapali === oda.kod + ":" + v.tur)) yarisBaslat(v);
      if (yaris && yaris.kod === oda.kod) {
        if (v.durum === "bitti" && !yaris.bitti && yaris.tur === v.tur) yarisBitir("sure");
        barGuncelle(); bitisKontrol();
      }
    } else {
      sesKontrol(v);
      disGuncelle(v);
    }
    if (ekran === "oda" && (acikMi() || !yaris || yaris.bitti)) odaCiz();
  }
  var sonIlan = "";
  function ilanYaz() {
    if(!oda || !oda.ilanUyeHazir || !oda.v || !oda.v.uye || !oda.v.uye[uid] || oda.v.uye[uid].oturum!==oda.oturum) return;
    var v = oda.v, kisi = Object.keys(v.uye || {}).length;
    // A live quick Bilardo table keeps its two reserved seats while a peer
    // temporarily disconnects. Do not publish misleading one-person ads or
    // repeatedly update the listing for each turn; the live room is authority.
    // The stable two-seat signature avoids queuing an unnecessary membership-
    // protected write when the host immediately reconnects after its peer.
    var quickBilardo = v.oyun==="bilardo" && v.hizli && v.durum==="oyunda", seats=v.koltuk||{};
    if(quickBilardo && (!seats[0] || !seats[1] || seats[0]===seats[1] || !v.uye[seats[0]] || !v.uye[seats[1]])) return;
    if(quickBilardo) kisi=2;
    var imza = oda.kod + ":" + kisi + ":" + v.durum + (quickBilardo?"":":"+(v.tur | 0));
    if (imza === sonIlan) return; sonIlan = imza;
    var il = { ad: adim(), foto: fotom(), oyun: v.oyun, kisi: kisi, durum: v.durum || "bekliyor", t: firebase.database.ServerValue.TIMESTAMP };
    if (v.hizli) { il.hizli = true; if (v.p) il.p = v.p; }
    kok.child("ilan/" + oda.kod).set(il).catch(function () { if(sonIlan===imza) sonIlan=""; });
  }
  function uyelerHtml(v) {
    var ko = v.koltuk || {};
    return Object.keys(v.uye || {}).sort(function (a, b) { return ((v.uye[a].t || 0) - (v.uye[b].t || 0)); }).map(function (u) {
      var x = v.uye[u], rol = [];
      if (v.kur === u) rol.push("👑 Kurucu");
      if (v.tip === "sira") rol.push(ko[0] === u ? oyuncuEtiket(v.oyun, 0) : (ko[1] === u ? oyuncuEtiket(v.oyun, 1) : "İzleyici"));
      return '<div class="oo-satir">' + avatar(x.ad, x.foto) + "<span><b>" + esc(x.ad) + (u === uid ? " (sen)" : "") + "</b><small>" + esc(rol.join(" · ") || "Oyuncu") + "</small></span></div>";
    }).join("");
  }
  function oyuncuEtiket(oyun, k) {
    if (oyun === "ticTacToe") return k ? "ikinci" : "ilk";
    if (oyun === "connectFour") return k ? "Sarı (ikinci)" : "Kırmızı (ilk)";
    if (oyun === "satranc") return k ? "Siyah (ikinci)" : "Beyaz (ilk)";
    if (oyun === "xox") return k ? "O (ikinci)" : "X (ilk)";
    if (oyun === "mangala" || oyun === "kartParti" || oyun === "bilardo") return k ? "2. oyuncu" : "1. oyuncu (başlar)";
    return k ? "Siyah (ikinci)" : "Kırmızı (ilk)";
  }
  function kodKarti(v) {
    return '<div class="oo-kart"><div class="oo-etiket">ODA KODU</div><button class="oo-kodkutu" data-oo="paylas" aria-label="Kodu paylaş">' + esc(oda.kod) + "</button>" +
      '<p class="oo-p" style="text-align:center">Arkadaşın ARENA\'da <b>Oyun Odası → Kodla katıl</b> bölümüne bu kodu yazsın ya da gelen bildirime dokunsun.</p>' +
      '<div class="oo-iki"><button class="oo-bt altin" data-oo="davet">🔔 Herkese davet</button><button class="oo-bt" data-oo="paylas">📤 Kodu paylaş</button></div>' + sesDugme() +
      (window.ArenaArkadas ? ArenaArkadas.kutu(oda.kod, false) : "") + "</div>";
  }
  function odaCiz() {
    if (!oda || !oda.v) return;
    var v = oda.v, o = oyunBilgi(v.oyun), h = "";
    var uyeSay = Object.keys(v.uye || {}).length;
    if (uyeSay >= 2 && window.ArenaArkadas) ArenaArkadas.odadanEkle(oda.kod, uyeSay);
    var bas = oyunBaslikHtml(o) + "<small>Oda " + esc(oda.kod) + " · " + uyeSay + " kişi" + (v.acik ? " · açık masa" : " · özel") + "</small>";
    if (v.tip === "sira") {
      var ov = v.oyunVeri, ko = v.koltuk || {}, hazir = ko[0] && ko[1], benK = benimKoltuk(v);
      if (ov && v.durum === "oyunda" && (ov.kz === -1 || hazir)) { yaz(bas, dis(v.oyun) ? disHtml(v) : tahtaHtml(v)); return; }
      if (ov && ov.kz !== -1 && ov.terk) h += '<div class="oo-kart"><div class="oo-durum">Rakip masadan ayrıldı' + (ov.kz === benK ? " — maçı sen kazandın 🏆" : "") + ". Yeni rakip bekleniyor.</div></div>";
      h += kodKarti(v);
      h += '<div class="oo-kart"><h3>Oyuncular</h3>' + uyelerHtml(v) +
        (benK < 0 && (!ko[0] || !ko[1]) ? '<button class="oo-bt yesil" data-oo="otur">🪑 Masaya otur</button>' : "") +
        (benK >= 0 && !hazir ? '<button class="oo-bt gri" data-oo="kalk">İzleyici ol</button>' : "") + "</div>";
      h += '<div class="oo-kart">' + (hazir ? (v.kur === uid ? '<button class="oo-bt altin" data-oo="baslat">▶ Maçı başlat</button>' : '<div class="oo-durum">İki oyuncu hazır. Kurucu başlatacak…</div>') :
        '<div class="oo-durum">Rakip bekleniyor… Davet gönder ya da kodu paylaş.</div>') + '<button class="oo-bt kirmizi" data-oo="cik">Odadan çık</button></div>';
    } else {
      var oyunda = v.durum === "oyunda", ben = v.oyuncular && v.oyuncular[uid];
      if (oyunda || v.durum === "bitti") h += sonucKarti(v);
      if (!oyunda) {
        h += kodKarti(v);
        h += '<div class="oo-kart"><h3>Oyuncular (' + uyeSay + "/" + MAKS.yaris + ")</h3>" + uyelerHtml(v) + "</div>";
        h += '<div class="oo-kart"><h3>⏱ Süre</h3><div class="oo-secim">' + SURELER.map(function (d) {
          return '<button data-oo="sure" data-d="' + d + '" class="' + ((v.sure | 0) === d ? "on" : "") + '"' + (v.kur === uid ? "" : " disabled") + ">" + d + " dk</button>";
        }).join("") + "</div>" +
          (v.kur === uid ? '<button class="oo-bt altin" data-oo="baslat"' + (uyeSay < 2 ? " disabled" : "") + ">▶ " + (v.durum === "bitti" ? "Yeni tur başlat" : "Herkesi başlat") + "</button>" +
            (uyeSay < 2 ? '<div class="oo-durum">Başlatmak için en az 2 oyuncu gerekli.</div>' : "") :
            '<div class="oo-durum">Kurucu başlatınca geri sayım herkeste aynı anda başlar.</div>') + "</div>";
      } else if (!ben) {
        h += '<div class="oo-kart"><div class="oo-durum">Tur sürüyor; sen bir sonraki turda katılacaksın.</div></div>';
      } else if (yaris && !yaris.bitti) {
        h += '<button class="oo-bt yesil" data-oo="oyunaDon">▶ Oyuna dön</button>';
      }
      h += '<button class="oo-bt kirmizi" data-oo="cik">Odadan çık</button>';
    }
    yaz(bas, h);
  }

  // ---------------------------------------------------------------- sıra tabanlı tahta (XOX / Dörtlü / Dama)
  function oyuncuKutusu(v, k, ov) {
    var u = (v.koltuk || {})[k], ad = u ? uyeAd(v, u) : "Boş", f = u && v.uye && v.uye[u] ? v.uye[u].foto : "";
    var isaret = dis(v.oyun) ? (v.oyun === "mangala" ? (k ? "Üst kuyular" : "Alt kuyular") : v.oyun === "kartParti" ? (ov["e" + k] || "").length / 2 + " kart" : (ov.g && ov.g[k] ? (ov.g[k] === "k" ? "🔴 kırmızılar" : "🔵 maviler") : "renk belli değil")) : v.oyun === "ticTacToe" ? "SOS " + ((k ? ov.s1 : ov.s0) | 0) + " puan" : v.oyun === "satranc" ? (k ? "♚ Siyah" : "♔ Beyaz") : v.oyun === "xox" ? (k ? "O" : "X") : (v.oyun === "connectFour" ? (k ? "🟡" : "🔴") : (k ? "⚫" : "🔴"));
    var sirada = ov.kz === -1 && ov.sira === k;
    return '<div class="oo-oyuncu' + (sirada ? " sira" : "") + '">' + avatar(ad, f) + "<span>" + esc(ad) + (u === uid ? " (sen)" : "") + "<small>" + isaret + (sirada ? " · sırada" : "") + "</small></span></div>";
  }
  function tahtaHtml(v) {
    var ov = v.oyunVeri, benK = benimKoltuk(v), h = '<div class="oo-tahta-k"><div class="oo-oyuncular">' + oyuncuKutusu(v, 0, ov) + oyuncuKutusu(v, 1, ov) + "</div>";
    var durum;
    if (ov.kz === -1) durum = benK < 0 ? "İzliyorsun · " + esc(uyeAd(v, v.koltuk[ov.sira])) + " oynuyor" : (ov.sira === benK ? (ov.f >= 0 ? "Alma sürüyor: aynı taşla devam et!" : "Sıra sende!") : "Rakibin düşünüyor…");
    else if (ov.kz === 2) durum = "🤝 Berabere";
    else durum = (ov.kz === benK ? "🏆 Kazandın!" : (benK < 0 ? "🏆 " + esc(uyeAd(v, v.koltuk[ov.kz])) + " kazandı" : "😔 Kaybettin")) + (ov.terk ? " (rakip ayrıldı)" : "");
    h += '<div class="oo-durum">' + durum + "</div>";
    if (v.oyun === "ticTacToe") { // SOS (sahip 2026-11-28: XOX yerine)
      var hat = []; (K.ticTacToe.hatlar ? K.ticTacToe.hatlar(ov.b) : []).forEach(function (l) { hat = hat.concat(l); });
      if (benK >= 0 && ov.kz === -1) h += '<div class="oo-sos-harf">' + ["S", "O"].map(function (x) { return '<button data-oo="sosharf" data-h="' + x + '" class="' + (sosHarf === x ? "on" : "") + '">' + x + "</button>"; }).join("") + "</div>";
      h += '<div class="oo-xox">' + ov.b.split("").map(function (c, i) {
        return '<button data-oo="hm" data-i="' + i + '" class="' + (c === "." ? "" : c) + (hat.indexOf(i) >= 0 ? " hat" : "") + (ov.son === i ? " son" : "") + '" aria-label="Kare ' + (i + 1) + '">' + (c === "." ? "" : c) + "</button>";
      }).join("") + "</div>";
    } else if (v.oyun === "xox") {
      var hx = ((K.xox.kazanan(ov.b) || {}).hat) || [];
      h += '<div class="oo-xox k3">' + ov.b.split("").map(function (c, i) {
        return '<button data-oo="hm" data-i="' + i + '" class="' + (c === "X" ? "S" : c === "O" ? "O" : "") + (hx.indexOf(i) >= 0 ? " hat" : "") + (ov.son === i ? " son" : "") + '" aria-label="Kare ' + (i + 1) + '">' + (c === "." ? "" : c) + "</button>";
      }).join("") + "</div>";
    } else if (v.oyun === "satranc") {
      var tersS = benK === 1, yasalS = benK >= 0 ? K.satranc.yasal(ov, benK) : [];
      var hedS = damaSec >= 0 ? yasalS.filter(function (m) { return m.from === damaSec; }).map(function (m) { return m.to; }) : [];
      var sonS = ov.son || {}, sahK = K.satranc.sahta(ov), SIM = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }, hs = [];
      for (var gs = 0; gs < 64; gs++) {
        var is = tersS ? 63 - gs : gs, rs = is >> 3, cs = is & 7, ps = ov.b[is], cl = (rs + cs) % 2 === 1 ? "k" : "";
        if (is === damaSec) cl += " sec";
        if (hedS.indexOf(is) >= 0) cl += ps === "." ? " hedef" : " yeme";
        if (is === sonS.from || is === sonS.to) cl += " son";
        if (is === sahK) cl += " sah";
        var tz = ps === "." ? "" : '<i class="' + (K.satranc.taraf(ps) === 0 ? "w" : "b") + '">' + SIM[ps.toLowerCase()] + "\uFE0E</i>";
        hs.push('<button data-oo="hm" data-i="' + is + '" class="' + cl + '" aria-label="' + "abcdefgh"[cs] + (8 - rs) + '">' + tz + "</button>");
      }
      h += '<div class="oo-sz">' + hs.join("") + "</div>";
      if (ov.kz === -1 && sahK >= 0) h += '<div class="oo-durum" style="color:#ff8a7a">♚ Şah!</div>';
    } else if (v.oyun === "connectFour") {
      var hat4 = (K.connectFour.dortluBul(ov.b) || {}).hat || [];
      h += '<div class="oo-dort">' + ov.b.split("").map(function (c, i) {
        return '<button data-oo="hm" data-i="' + (i % 7) + '" class="' + (c === "." ? "" : c) + (hat4.indexOf(i) >= 0 ? " hat" : "") + (ov.son === i ? " son" : "") + '" aria-label="Sütun ' + (i % 7 + 1) + '"></button>';
      }).join("") + "</div>";
    } else {
      var ters = benK === 1, yasal = benK >= 0 ? K.checkers.yasal(ov, benK) : [];
      var hedefler = damaSec >= 0 ? yasal.filter(function (m) { return m.from === damaSec; }).map(function (m) { return m.to; }) : [];
      var son = ov.son || {};
      var hucre = [];
      for (var g = 0; g < 64; g++) {
        var i = ters ? 63 - g : g, r = Math.floor(i / 8), c = i % 8, p = ov.b[i], cls = (r + c) % 2 === 1 ? "k" : "";
        if (i === damaSec) cls += " sec";
        if (hedefler.indexOf(i) >= 0) cls += " hedef";
        if (i === son.from || i === son.to) cls += " son";
        var tas = p === "." ? "" : '<i class="' + (K.checkers.taraf(p) === 0 ? "r" : "b") + '">' + (p === "R" || p === "B" ? "♛" : "") + "</i>";
        hucre.push('<button data-oo="hm" data-i="' + i + '" class="' + cls + '">' + tas + "</button>");
      }
      h += '<div class="oo-dama">' + hucre.join("") + "</div>";
    }
    if (ov.kz !== -1) {
      h += '<div style="width:100%;max-width:440px">' + (benK >= 0 ? '<button class="oo-bt altin" data-oo="rovans">🔁 Rövanş (taraflar değişir)</button>' : "") + "</div>";
    }
    h += '<div style="width:100%;max-width:440px"><div class="oo-iki"><button class="oo-bt" data-oo="davet">🔔 Davet</button><button class="oo-bt kirmizi" data-oo="cik">' + (benK >= 0 && ov.kz === -1 ? "Pes et ve çık" : "Odadan çık") + "</button></div></div></div>";
    return h;
  }
  // ---------------------------------------------------------------- oyun ekranında oynanan maçlar
  var disSon = "";
  function sesDugme() {
    return "";   // sesli sohbet artık ekranın sağındaki sabit 🎙️ ikonunda (sahip isteği 2026-12-19)
  }
  function disBilgi(v) {
    var ko = v.koltuk || {};
    return { benK: benimKoltuk(v), adlar: [ko[0] ? uyeAd(v, ko[0]) : "Boş", ko[1] ? uyeAd(v, ko[1]) : "Boş"] };
  }
  function rovansYap(oyun) {
    damaSec = -1;
    oda.ref.transaction(function (cur) {
      if (!cur || !cur.oyunVeri || cur.oyunVeri.kz === -1) return;
      var ko2 = cur.koltuk || {};
      if (!ko2[0] || !ko2[1]) return;
      cur.koltuk = { 0: ko2[1], 1: ko2[0] };
      cur.oyunVeri = motor(oyun).yeni(); cur.tur = (cur.tur | 0) + 1; cur.durum = "oyunda";
      return cur;
    }, function (err, ok) { if (err) toast(hataMetni(err)); else if (!ok) toast("Rövanş için iki oyuncu masada olmalı."); }, false);
  }
  var kopru = {
    hamle: function (m, hata) {
      var v = oda && oda.v; if (!v || !v.oyunVeri) { if (hata) hata(); return; }
      var benK = benimKoltuk(v), oyun = v.oyun;
      if (benK < 0) { if (hata) hata(); return; }
      oda.ref.child("oyunVeri").transaction(function (cur) {
        if (!cur) return;
        var y = motor(oyun).hamle(cur, benK, m);
        return y || undefined;
      }, function (err, ok) {
        if (err) { toast(hataMetni(err)); if (hata) hata(); }
        else if (!ok) { toast("Hamle geçersiz ya da sıra değişti."); if (hata) hata(); }
      }, false);
    },
    rovans: function () { if (oda && oda.v) rovansYap(oda.v.oyun); },
    odaya: function () { var o = O4(); if (o) o.gizle(); odaGoster(); }
  };
  function disAc() {
    var v = oda && oda.v, o = O4(); if (!v || !v.oyunVeri || !o) return false;
    gizle();
    if (!o.ac(v.oyun, v.oyunVeri, disBilgi(v), kopru)) { odaGoster(); return false; }
    return true;
  }
  function disGuncelle(v) {
    var o = O4(); if (!o || !dis(v.oyun)) return;
    var ov = v.oyunVeri;
    if (!ov || v.durum !== "oyunda") return;
    var imza = oda.kod + ":" + (v.tur | 0);
    if (imza !== disSon) { disSon = imza; if (ov.kz === -1) { disAc(); return; } }
    o.guncelle(v.oyun, ov, disBilgi(v));
  }
  function disHtml(v) {
    var ov = v.oyunVeri, benK = benimKoltuk(v), ko = v.koltuk || {};
    var h = '<div class="oo-tahta-k"><div class="oo-oyuncular">' + oyuncuKutusu(v, 0, ov) + oyuncuKutusu(v, 1, ov) + "</div>", durum;
    if (ov.kz === -1) durum = benK < 0 ? "İzliyorsun · " + esc(uyeAd(v, ko[ov.sira])) + " oynuyor" : (ov.sira === benK ? "Sıra sende!" : "Rakibin oynuyor…");
    else if (ov.kz === 2) durum = "🤝 Berabere";
    else durum = (ov.kz === benK ? "🏆 Kazandın!" : (benK < 0 ? "🏆 " + esc(uyeAd(v, ko[ov.kz])) + " kazandı" : "😔 Kaybettin")) + (ov.terk ? " (rakip ayrıldı)" : "");
    h += '<div class="oo-durum">' + durum + "</div>";
    h += '<div style="width:100%;max-width:440px"><button class="oo-bt yesil" data-oo="disDon">▶ ' + (ov.kz === -1 ? (benK < 0 ? "Maçı izle" : "Oyuna dön") : "Son durumu gör") + "</button>" +
      (ov.kz !== -1 && benK >= 0 ? '<button class="oo-bt altin" data-oo="rovans">🔁 Rövanş (taraflar değişir)</button>' : "") + sesDugme() +
      '<div class="oo-iki"><button class="oo-bt" data-oo="davet">🔔 Davet</button><button class="oo-bt kirmizi" data-oo="cik">' + (benK >= 0 && ov.kz === -1 ? "Pes et ve çık" : "Odadan çık") + "</button></div></div></div>";
    return h;
  }
  var sosHarf = "S";
  function hamleYap(i) {
    var v = oda && oda.v; if (!v || !v.oyunVeri) return;
    var benK = benimKoltuk(v), ov = v.oyunVeri;
    if (benK < 0 || ov.kz !== -1) return;
    if (ov.sira !== benK) { toast("Sıra rakibinde."); return; }
    var m = Number(i);
    if (v.oyun === "ticTacToe") m = m * 2 + (sosHarf === "O" ? 1 : 0);
    if (v.oyun === "satranc") {
      var ys = K.satranc.yasal(ov, benK);
      if (damaSec >= 0 && ys.some(function (x) { return x.from === damaSec && x.to === m; })) { m = { from: damaSec, to: m }; damaSec = -1; }
      else {
        damaSec = ys.some(function (x) { return x.from === m; }) ? m : -1;
        if (damaSec < 0 && K.satranc.taraf(ov.b[m]) === benK) toast("Bu taşın gidebileceği kare yok.");
        odaCiz(); return;
      }
    }
    if (v.oyun === "checkers") {
      var yasal = K.checkers.yasal(ov, benK);
      if (damaSec >= 0 && yasal.some(function (x) { return x.from === damaSec && x.to === m; })) { m = { from: damaSec, to: m }; damaSec = -1; }
      else {
        if (yasal.some(function (x) { return x.from === m; })) { damaSec = m; odaCiz(); return; }
        if (K.checkers.taraf(ov.b[m]) === benK && yasal.length && yasal[0].cap >= 0) toast("Alma zorunlu: alabilen taşla oyna.");
        damaSec = -1; odaCiz(); return;
      }
    }
    var oyun = v.oyun;
    oda.ref.child("oyunVeri").transaction(function (cur) {
      if (!cur) return;
      var y = K[oyun].hamle(cur, benK, m);
      return y || undefined;
    }, function (err, ok) { if (err) toast(hataMetni(err)); else if (!ok) toast("Hamle geçersiz ya da sıra değişti."); }, false);
  }
  var sonSes = "";
  function sesKontrol(v) {
    var ov = v.oyunVeri; if (!ov || v.durum !== "oyunda") return;
    var imza = oda.kod + ":" + (v.tur | 0) + ":" + ov.n + ":" + ov.kz;
    if (imza === sonSes) return;
    var ilk = !sonSes; sonSes = imza;
    if (ilk) return;
    var benK = benimKoltuk(v);
    if (ov.kz === -1) { ses("hamle"); if (ov.sira === benK) titret(25); return; }
    if (benK >= 0 && ov.kz === benK) {
      ses("kazan"); titret([40, 60, 40]);
      var an = "arenaOdaZafer:" + oda.kod + ":" + (v.tur | 0);
      try { if (!sessionStorage.getItem(an)) { sessionStorage.setItem(an, "1"); if (window.Puan) window.Puan.ekle("duello"); } } catch (e) {}
    } else if (benK >= 0 && ov.kz !== 2) ses("kaybet");
  }

  // ---------------------------------------------------------------- yarış (diğer bütün oyunlar)
  function yarisBaslat(v) {
    if (yaris && !yaris.bitti) yarisKapat();
    yaris = { kod: oda.kod, tur: v.tur, oyun: v.oyun, bas: v.baslangic || simdi(), sure: Math.max(1, v.sure | 0 || 5) * 60000, seed: v.seed | 0,
      skor: { p: 0, k: false, b: false, s: 0 }, yazT: 0, yazIm: "", basladi: false, bitti: false, yoksay: 0, apiOyun: false, puan0: 0 };
    gizle();
    var s = document.createElement("div"); s.className = "oo-sayim"; s.id = "ooSayim";
    var o = oyunBilgi(v.oyun);
    s.innerHTML = "<p>" + oyunBaslikHtml(o) + " · Oda " + esc(oda.kod) + "</p><b></b><p style=\"font-size:14px;color:#9fb3e0\">Herkes aynı anda başlıyor</p>";
    document.body.appendChild(s);
    var son = -1;
    yaris.sayimIv = setInterval(function () {
      if (!yaris || !yaris.sayimIv) return;
      var k = yaris.bas - simdi();
      if (k <= 0) { clearInterval(yaris.sayimIv); s.remove(); ses("basla"); oyunuAc(); return; }
      var n = Math.ceil(k / 1000);
      if (n !== son) { son = n; s.querySelector("b").textContent = n; ses("sayim"); }
    }, 100);
  }
  function oyunuAc() {
    var Y = yaris; if (!Y || retired(Y.oyun)) return;
    Y.basladi = true; Y.yoksay = Date.now() + 2500;
    // Sıralama/istek paneli (arena.js .ar-pn) açık kalırsa oyunun önünde durur
    try { document.querySelectorAll(".ar-pn.show").forEach(function (e) { e.classList.remove("show"); }); } catch (e) {}
    var k = window.ArenaOyunlari && window.ArenaOyunlari[Y.oyun];
    try { if (hub().goHome) hub().goHome(); } catch (e) {}
    try { if (window.Puan && window.Puan.tablo && window.Puan.tablo[Y.oyun]) Y.puan0 = window.Puan.oyunPuani(Y.oyun); } catch (e) {}
    if (k && typeof k.baslat === "function") {
      Y.apiOyun = true;
      var api = {
        ilerle: function (n, t) { if (yaris === Y && !Y.bitti) { Y.skor.p = Number(n) || 0; Y.skor.t = Number(t) || 0; skorYaz(); } },
        bitti: function () { if (yaris === Y && !Y.bitti) { Y.skor.k = true; yarisBitir("bitirdi"); } },
        elendi: function () { if (yaris === Y && !Y.bitti) yarisBitir("elendi"); }
      };
      try { k.baslat({ seed: Y.seed, oyun: Y.oyun }, api); } catch (e) { toast("Oyun başlatılamadı."); yarisBitir("hata"); return; }
      // menu.js launchGame ile aynı: ana sayfa düzenini kapat, oyun ekranı tek başına kalsın
      document.documentElement.classList.remove("arena-home-fixed");
      try { var hv = document.getElementById("arenaHubHome"); if (hv) hv.hidden = true; } catch (e) {}
      try { window.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: Y.oyun } })); } catch (e) {}
    } else {
      // Aynı tohum: oyunun açılışta ürettiği bulmaca/soru/dağıtım tüm oyuncularda aynı olsun.
      var orj = Math.random, tohumlu = K.rastgele(Y.seed);
      Math.random = tohumlu;
      try { if (hub().launchGame) hub().launchGame(Y.oyun); } catch (e) {}
      setTimeout(function () { if (Math.random === tohumlu) Math.random = orj; }, 1500);
    }
    bar.classList.add("ac"); barGuncelle();
    Y.iv = setInterval(yarisTik, 700);
  }
  function miniDurum(oyun) {
    try {
      var m = window.ArenaMiniOyunlar;
      if (m && m.durum) { var d = m.durum(); if (d && d.id === oyun) return d; }
    } catch (e) {}
    return null;
  }
  function yarisTik() {
    var Y = yaris; if (!Y || Y.bitti) return;
    if (simdi() - Y.bas >= Y.sure) { yarisBitir("sure"); return; }
    if (!Y.apiOyun) {
      var d = miniDurum(Y.oyun);
      if (d) {
        Y.skor.p = Number(d.score) || 0;
        if (d.done) { Y.skor.k = !!d.won; yarisBitir(d.won ? "bitirdi" : "elendi"); return; }
      } else if (window.Puan && window.Puan.tablo && window.Puan.tablo[Y.oyun]) {
        Y.skor.p = Math.max(0, window.Puan.oyunPuani(Y.oyun) - Y.puan0);
      }
    }
    skorYaz(); barGuncelle();
  }
  function skorYaz(zorla) {
    var Y = yaris; if (!Y || !oda || oda.kod !== Y.kod) return;
    var s = { p: Y.skor.p || 0, k: !!Y.skor.k, b: !!Y.skor.b, s: Y.skor.s || 0, ad: adim(), tur: Y.tur | 0 };
    var im = JSON.stringify(s);
    if (im === Y.yazIm || (!zorla && Date.now() - Y.yazT < 600)) return;
    Y.yazIm = im; Y.yazT = Date.now();
    oda.ref.child("skor/" + uid).set(s).catch(function () {});
  }
  function turSkorlari(v) {
    var out = [];
    Object.keys(v.oyuncular || {}).forEach(function (u) {
      var s = (v.skor || {})[u];
      if (!s || (s.tur | 0) !== (v.tur | 0)) s = { p: 0, k: false, b: false, s: 0 };
      out.push({ uid: u, ad: (s && s.ad) || uyeAd(v, u), p: s.p || 0, k: !!s.k, b: !!s.b, s: s.s || 0, ayrildi: !(v.uye || {})[u] });
    });
    return K.sirala(out);
  }
  function barGuncelle() {
    var Y = yaris; if (!Y || !bar || !oda || !oda.v) return;
    var liste = turSkorlari(oda.v);
    var me = liste.filter(function (x) { return x.uid === uid; })[0];
    if (me) { me.p = Y.skor.p; }
    var metin = liste.slice(0, 4).map(function (x, i) { return (i + 1) + "." + (x.uid === uid ? "Sen" : x.ad.split(" ")[0]) + " " + x.p + (x.b ? "✓" : ""); }).join("  ");
    bar.querySelector(".s").textContent = "🏁 " + metin;
    bar.querySelector(".t").textContent = "⏱" + sureYaz(Y.sure - (simdi() - Y.bas));
    var bt = bar.querySelector("button"); bt.textContent = Y.bitti ? "Sonuç" : "Bitir";
  }
  function yarisBitir(neden, sor) {
    var Y = yaris; if (!Y || Y.bitti) { if (Y && Y.bitti) odaGoster(); return; }
    if (sor && !Y.bitirOnay) { Y.bitirOnay = true; toast("Bitirmek için tekrar dokun: mevcut skorun sonuç olarak kaydedilir."); setTimeout(function () { if (yaris === Y) Y.bitirOnay = false; }, 3500); return; }
    Y.bitti = true; Y.skor.b = true; Y.skor.s = Math.max(1, simdi() - Y.bas);
    clearInterval(Y.iv);
    skorYaz(true);
    if (neden === "sure") toast("⏱ Süre doldu!");
    try { var k = window.ArenaOyunlari && window.ArenaOyunlari[Y.oyun]; if (Y.apiOyun && k && k.dur) k.dur(); } catch (e) {}
    barGuncelle();
    ekran = "oda"; goster(); odaCiz();
    bitisKontrol();
  }
  function bitisKontrol() {
    var v = oda && oda.v; if (!v || v.tip !== "yaris" || v.durum !== "oyunda") return;
    var liste = turSkorlari(v);
    var hepsi = liste.every(function (x) { return x.b || x.ayrildi; });
    var sureBitti = simdi() - (v.baslangic || 0) > Math.max(1, v.sure | 0 || 5) * 60000 + 8000;
    if (!hepsi && !sureBitti) return;
    var tur = v.tur | 0;
    oda.ref.child("durum").transaction(function (c) { return c === "oyunda" ? "bitti" : undefined; }, function (err, ok) {
      if (ok && oda && oda.v && (oda.v.tur | 0) === tur) oda.ref.child("bitisT").set(firebase.database.ServerValue.TIMESTAMP).catch(function () {});
    }, false);
  }
  function sonucKarti(v) {
    var liste = turSkorlari(v), kesin = v.durum === "bitti";
    if (kesin && liste.length) odulVer(v, liste);
    var h = '<div class="oo-kart oo-sonuc"><h3>' + (kesin ? "🏁 Tur " + (v.tur | 0) + " sonucu" : "🏁 Canlı sıralama") + "</h3>";
    if (kesin && liste[0]) {
      var bas = liste[0], ikinci = liste[1];
      if (!bas.k && !(bas.p > 0)) h += '<div class="oo-kupa">🤝</div><div class="oo-durum">Kimse puan alamadı</div>';
      else if (ikinci && K.esit(bas, ikinci)) h += '<div class="oo-kupa">🤝</div><div class="oo-durum">Berabere</div>';
      else h += '<div class="oo-kupa">' + (bas.uid === uid ? "🏆" : "🥇") + '</div><div class="oo-durum">' + (bas.uid === uid ? "Kazandın!" : esc(bas.ad) + " kazandı") + "</div>";
    }
    h += liste.map(function (x, i) {
      var alt = x.ayrildi ? "ayrıldı" : (x.b ? (x.k ? "tamamladı · " + sureYaz(x.s) : "bitirdi · " + sureYaz(x.s)) : "oynuyor…");
      return '<div class="oo-satir"><span class="oo-sira-no">' + (i + 1) + "</span><span><b>" + esc(x.ad) + (x.uid === uid ? " (sen)" : "") + "</b><small>" + alt + '</small></span><span class="oo-sag">' + x.p + " puan</span></div>";
    }).join("");
    if (!kesin) h += '<div class="oo-durum">' + (yaris && yaris.bitti ? "Diğer oyuncular bekleniyor…" : "Tur sürüyor") + " · kalan " + sureYaz(Math.max(1, v.sure | 0 || 5) * 60000 - (simdi() - (v.baslangic || 0))) + "</div>";
    return h + "</div>";
  }
  function odulVer(v, liste) {
    if (liste.length < 2 || liste[0].uid !== uid || !(liste[0].p > 0 || liste[0].k) || K.esit(liste[0], liste[1])) return;
    var an = "arenaOdaZafer:" + oda.kod + ":" + (v.tur | 0);
    try { if (sessionStorage.getItem(an)) return; sessionStorage.setItem(an, "1"); } catch (e) { return; }
    try { if (window.Puan) window.Puan.ekle("duello"); } catch (e) {}
    ses("kazan"); titret([40, 60, 40]);
  }
  function yarisKapat() {
    var Y = yaris; if (!Y) return;
    clearInterval(Y.iv); clearInterval(Y.sayimIv);
    var s = document.getElementById("ooSayim"); if (s) s.remove();
    if (bar) bar.classList.remove("ac");
    try { var d = miniDurum(Y.oyun); if (d && window.ArenaMiniOyunlar.kapat) window.ArenaMiniOyunlar.kapat(); } catch (e) {}
    yaris = { kapali: Y.kod + ":" + Y.tur, bitti: true, kod: "" };
  }
  function yarisBaslatIstegi() {
    var v = oda && oda.v; if (!v || v.kur !== uid) return;
    var uyeler = Object.keys(v.uye || {});
    if (uyeler.length < 2) { toast("En az 2 oyuncu gerekli."); return; }
    var oy = {}; uyeler.forEach(function (u) { oy[u] = true; });
    oda.ref.update({ durum: "oyunda", tur: (v.tur | 0) + 1, seed: 1 + rnd(2147483000), baslangic: simdi() + 4500, oyuncular: oy }).catch(function (e) { toast(hataMetni(e)); });
  }
  // Oyun sırasında ana sayfaya dönen oyuncu turu o anki skoruyla bitirmiş sayılır.
  document.addEventListener("anasayfa", function () {
    var Y = yaris; if (!Y || Y.bitti || !Y.basladi || Date.now() < Y.yoksay) return;
    yarisBitir("ayrildi");
  });

  // ---------------------------------------------------------------- davet bildirimi
  function davetGonder(kod) {
    if (oda && oda.v && removed304(oda.v.oyun)) return false;
    kod = kodTemiz(kod || (oda && oda.kod));
    if (kod.length !== 5) return;
    try {
      var u = firebase.auth().currentUser;
      if (!u) { toast("Davet için çevrimiçi oturum gerekli."); return; }
      toast("🔔 Davet gönderiliyor…");
      u.getIdToken().then(function (token) {
        return fetch(PUSH_URL, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
          body: JSON.stringify({ to: "*", eventType: "room_invite", eventId: kod }) });
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (r.status === 429) { toast("Bu oda için davet az önce gönderildi. Biraz bekle."); return; }
          if (!r.ok) { toast("Davet gönderilemedi" + (d && d.error ? ": " + d.error : ".")); return; }
          if (!d.sent) toast("Şu an bildirim alabilen başka ARENA telefonu bulunamadı.");
          else toast("🔔 Davet " + d.sent + " telefona gönderildi. Kod: " + kod);
        });
      }).catch(function () { toast("Davet gönderilemedi. İnternetini kontrol et."); });
    } catch (e) { toast("Davet gönderilemedi."); }
  }
  function paylas() {
    if (!oda) return;
    var o = oyunBilgi(oda.v && oda.v.oyun);
    if (window.ArenaArkadas) { ArenaArkadas.paylas(oda.kod, o.ad); return; }
    var metin = "ARENA'da " + o.ad + " odam hazır! Oyun Odası → Kodla katıl: " + oda.kod;
    try { if (navigator.share) { navigator.share({ title: "ARENA Oyun Odası", text: metin }).catch(function () {}); return; } } catch (e) {}
    try { navigator.clipboard.writeText(metin).then(function () { toast("Davet metni kopyalandı: " + oda.kod); }, function () { toast("Oda kodu: " + oda.kod); }); } catch (e) { toast("Oda kodu: " + oda.kod); }
  }
  // Uygulama açıkken gelen davet: sesli afiş, kod ve tek dokunuşla katılma.
  var davetEl = null;
  function davetGeldi(d) {
    d = d || {}; if(retired(d.oyun))return false;
    var kod = kodTemiz(d.kod); if (kod.length !== 5) return;
    davetKaydet({ kod: kod, oyun: d.oyun, ad: d.ad });
    if (oda && oda.kod === kod) return;
    ses("davet"); titret([60, 80, 60]);
    if (davetEl) davetEl.remove();
    var o = d.oyun === "tavla" ? { ikon: "🎲", ad: "Tavla" } : oyunBilgi(d.oyun);
    davetEl = document.createElement("div"); davetEl.className = "oo-davet"; davetEl.setAttribute("role", "alert");
    davetEl.innerHTML = "<div>" + oyunIkonHtml(o) + " <b>" + esc(d.ad || "Bir oyuncu") + "</b> seni <b>" + esc(o.ad) + "</b> odasına çağırıyor</div>" +
      '<span class="k">' + esc(kod) + '</span><div class="oo-iki"><button class="oo-bt yesil" data-k="1">Katıl</button><button class="oo-bt gri" data-k="0">Kapat</button></div>';
    davetEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-k]"); if (!b) return;
      var el = davetEl; davetEl = null; if (el) el.remove();
      if (b.dataset.k === "1") katil(kod);
    });
    document.body.appendChild(davetEl);
    var bu = davetEl;
    setTimeout(function () { if (davetEl === bu) { bu.remove(); davetEl = null; } }, 20000);
  }
  // Bildirime dokunuldu: doğrudan odaya gir.
  function davetAc(d) {
    d = d || {}; if(retired(d.oyun))return false;
    var kod = kodTemiz(d.kod); if (kod.length !== 5) return;
    davetKaydet({ kod: kod, oyun: d.oyun, ad: d.ad });
    if (davetEl) { davetEl.remove(); davetEl = null; }
    katil(kod);
  }

  // ---------------------------------------------------------------- olaylar
  function odaGoster() {
    if (!oda) { lobiCiz(); return; }
    ekran = "oda"; goster(); govde.dataset.html = ""; odaCiz();
  }
  function tikla(e) {
    var b = e.target.closest("[data-oo]"); if (!b) return;
    var a = b.dataset.oo;
    if (a === "geri") {
      if (ekran === "oda" && oda) {
        if (yaris && yaris.basladi && !yaris.bitti) { gizle(); return; }        // oyun sürüyor: oyuna dön
        var vg = oda.v || {};
        if (dis(vg.oyun) && vg.durum === "oyunda" && vg.oyunVeri && vg.oyunVeri.kz === -1 && disAc()) return;
        if (!oda.cikOnay) { oda.cikOnay = true; toast("Odadan çıkmak için ✕'e tekrar dokun."); var o = oda; setTimeout(function () { if (oda === o) o.cikOnay = false; }, 3000); return; }
        odadanCik(); return;
      }
      if (ekran === "lobi" && secili) { secili = null; lobiCiz(); return; }
      kapat(); return;
    }
    if (a === "sec" && b.dataset.oyun === "yuzbir" && window.ArenaOkey101) { kapat(); window.ArenaOkey101.online(); return; }  // 101'in kendi çevrimiçi masası
    if (a === "sec") { secili = b.dataset.oyun; lobiCiz(); return; }
    if (a === "oyunDegis") { secili = null; lobiCiz(); return; }
    if (a === "tumOyunlar") { tumAcik = !tumAcik; lobiCiz(); return; }
    if (a === "tavla") { kapat(); if (window.ArenaCanliSalon) window.ArenaCanliSalon.ac(); return; }
    if (a === "ptest") { if (window.Arena && window.Arena.bildirimTesti) { kapat(); window.Arena.bildirimTesti(); } else toast("Önce giriş yap."); return; }
    if (a === "lobi") { secili = null; lobiCiz(); return; }
    if (a === "kur") { if (secili) odaKur(secili, b.dataset.acik === "1"); return; }
    if (a === "katil") { var inp = $("#ooKod", root); katil(inp && inp.value); return; }
    if (a === "ilan") { katil(b.dataset.kod); return; }
    if (!oda) return;
    var v = oda.v || {};
    if (a === "cik") { odadanCik(); return; }
    if (a === "paylas") { paylas(); return; }
    if (a === "davet") { davetGonder(oda.kod); return; }
    if (a === "sure" && v.kur === uid) { oda.ref.child("sure").set(Number(b.dataset.d) || 5).catch(function () {}); return; }
    if (a === "oyunaDon") { gizle(); return; }
    if (a === "disDon") { disAc(); return; }
    if (a === "ses") { if (window.ArenaSesliSohbet) window.ArenaSesliSohbet.ac(); return; }
    if (a === "otur") {
      var ko = v.koltuk || {}, bos = !ko[0] ? 0 : (!ko[1] ? 1 : -1);
      if (bos < 0) { toast("Masada boş yer yok."); return; }
      oda.ref.child("koltuk/" + bos).transaction(function (c) { return c ? undefined : uid; }).catch(function () {});
      return;
    }
    if (a === "kalk") { var bk = benimKoltuk(v); if (bk >= 0) oda.ref.child("koltuk/" + bk).remove().catch(function () {}); return; }
    if (a === "baslat") {
      if (v.tip === "sira") {
        var k2 = v.koltuk || {};
        if (!(k2[0] && k2[1])) { toast("İki oyuncu gerekli."); return; }
        damaSec = -1;
        oda.ref.update({ durum: "oyunda", tur: (v.tur | 0) + 1, oyunVeri: motor(v.oyun).yeni() }).catch(function (er) { toast(hataMetni(er)); });
      } else yarisBaslatIstegi();
      return;
    }
    if (a === "hm") { hamleYap(b.dataset.i); return; }
    if (a === "sosharf") { sosHarf = b.dataset.h === "O" ? "O" : "S"; odaCiz(); return; }
    if (a === "rovans") rovansYap(v.oyun);
  }

  function ac(oyun) {
    if(retired(oyun))return false;
    if (oyun === "yuzbir" && window.ArenaOkey101) { window.ArenaOkey101.online(); return true; }
    kur();
    if (oda) { odaGoster(); return true; }
    secili = oyun && !DISI[oyun] ? oyun : null;
    lobiCiz();
    return true;
  }
  function kapat() {
    ilanBirak();
    gizle();
    if (!oda) { try { if (hub().goHome) hub().goHome(); } catch (e) {} }
  }

  // Kategori listesindeki oyun kartlarına "👥 Çok oyunculu" düğmesi ekle.
  function ciplerEkle() {
    document.querySelectorAll(".ar-categories .ar-game-card[data-launch], .ar-categories .zm-kart[data-launch]").forEach(function (k) {
      var id = k.dataset.launch;
      if (!id || DISI[id] || k.querySelector(".oo-cip")) return;
      var c = document.createElement("b"); c.className = "oo-cip"; c.setAttribute("role", "button"); c.setAttribute("aria-label", "Çok oyunculu oda");
      c.textContent = "👥 Online";
      c.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); ac(id); }, true);
      if (getComputedStyle(k).position === "static") k.style.position = "relative";
      var yazi = k.querySelector(".zm-yazi");
      if (yazi) { yazi.insertBefore(c, yazi.firstChild); return; } // Zihin Meydanı: rozet adın üstünde, yazıyla aynı hizada
      k.appendChild(c);
    });
  }
  function gozle() {
    var bekliyor = false;
    try {
      new MutationObserver(function () {
        if (bekliyor) return; bekliyor = true;
        setTimeout(function () { bekliyor = false; if (document.querySelector(".ar-categories.is-open")) ciplerEkle(); }, 120);
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    ciplerEkle();
  }
  // sahip 2026-12-19: ayrı "Online" seçeneği yok; oyun girişinde Hemen oyna / Oda kur var. (gozle artık çağrılmıyor)

  // Bağlantı ile açılış: ...#oda=ABCDE
  function hashBak() {
    var m = /[#&]oda=([A-Za-z0-9]{5})/.exec(location.hash || "");
    if (m) { setTimeout(function () { katil(m[1]); }, 800); try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {} }
  }
  if (document.readyState === "complete") hashBak(); else window.addEventListener("load", hashBak);
  setTimeout(function () { rozet(); }, 1500);

  // Android geri tuşu: ortak.js geri işleyicisi önce bunu sorar.
  function geri() {
    if (davetEl) { davetEl.remove(); davetEl = null; return true; }
    if (!acikMi()) {
      // Çevrimiçi maç ekranı açıkken geri: oda ekranına dön
      var o = O4();
      if (oda && o && o.acik()) { kopru.odaya(); return true; }
      return false;
    }
    var b = root.querySelector('[data-oo="geri"]'); if (b) b.click();
    return true;
  }

  // ---------------------------------------------------------------- Hemen oyna (sahip 2026-12-19)
  // Oyun girişindeki "Hemen oyna": profil (oyun puanı, seviye, çip) yakın olan bekleyen oyuncuyla eşleşir. Bulamazsa açık
  // bir "hızlı" masa kurup bekler; 15 sn içinde kimse gelmezse masayı kapatır ve seçilen zorlukta bot maçı açar.
  var HZ_SURE = 15000, HZ_BL_SURE = 20000, hz = null;
  function hzEl() {
    var el = document.getElementById("ooHizli"); if (el) return el;
    el = document.createElement("div"); el.id = "ooHizli";
    el.style.cssText = "position:fixed;inset:0;z-index:2147483200;display:flex;align-items:center;justify-content:center;background:rgba(3,8,22,.88);color:#fff;font-family:system-ui,sans-serif;text-align:center";
    el.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-hz]"); if (b) hzIptal(); });
    document.body.appendChild(el); return el;
  }
  function hzCiz() {
    if (!hz) return;
    var bl = hz.oyun === "bilardo", elapsed = bl && (!hz.ready || !hz.online) ? 0 : Date.now() - hz.t0;
    var kalan = Math.max(0, Math.ceil(((bl ? HZ_BL_SURE : HZ_SURE) - elapsed) / 1000)), o = oyunBilgi(hz.oyun), el = hzEl(), sy = el.querySelector(".hz-sn");
    var status = !bl ? "Sana yakın seviyede rakip aranıyor…" : !hz.ready || !hz.online ? "Sunucu bağlantısı bekleniyor…" : hz.sameAccount ? "Aynı hesap iki koltuğa oturamaz. Diğer rakipler aranıyor…" : hz.dur === "bot" || kalan === 0 ? "Eşleşme son kez doğrulanıyor…" : "Gerçek rakip aranıyor…";
    if (sy) { sy.textContent = bl && (!hz.ready || !hz.online) ? "…" : kalan; var st = el.querySelector(".hz-status"); if(st) st.textContent=status; return; }
    el.innerHTML = '<div style="width:min(86vw,360px);padding:26px 20px;border-radius:22px;background:linear-gradient(180deg,#132650,#0a1530);border:1px solid #2f5aa8;box-shadow:0 12px 40px #000a">' +
      '<div style="font-size:42px">' + oyunIkonHtml(o) + '</div><h3 style="margin:8px 0 4px;font-size:20px">' + esc(o.ad) + '</h3>' +
      '<p class="hz-status" style="margin:0 0 14px;color:#a9c0ee">' + esc(status) + '</p>' +
      '<div class="hz-sn" style="font:900 46px/1 system-ui;color:#ffd34d">' + (bl && (!hz.ready || !hz.online) ? "…" : kalan) + '</div><p style="margin:10px 0 16px;color:#8fa6d6;font-size:13px">Rakip bulunamazsa ' + esc(window.ArenaZorluk ? window.ArenaZorluk.ad(window.ArenaZorluk.al(hz.oyun)) : "Orta") + ' botla başlar.</p>' +
      '<button data-hz="iptal" style="min-width:150px;height:46px;border-radius:999px;border:1px solid #ff6b7a;background:#3a0d18;color:#fff;font:700 16px system-ui">Vazgeç</button></div>';
  }
  function hzKapat() { if (hz) { clearInterval(hz.saat); if(hz.disconnectListener) hz.disconnectListener(); hz = null; } var el = document.getElementById("ooHizli"); if (el) el.remove(); }
  function hzIptal() { if(hz && hz.oyun==="bilardo") { hzBilardoDur(hz,"iptal"); return; } var h = hz; hzKapat(); if (oda && oda.v && oda.v.hizli) odadanCik(true); gizle(); if (h && h.iptal) try { h.iptal(); } catch (e) {} }
  function hzBot() { if(hz && hz.oyun==="bilardo") { hzBilardoDur(hz,"bot"); return; } var h = hz; hzKapat(); if (oda && oda.v && oda.v.hizli) odadanCik(true); gizle(); if (h && h.bot) setTimeout(function () { try { h.bot(); } catch (e) { console.error("Hemen oyna bot:", e); } }, 60); }
  function hzAdaylar(snap, oyun) {
    var a = [], v = snap && snap.val ? snap.val() : snap, bugun = simdi();
    if (v) Object.keys(v).forEach(function (kod) {
      var x = v[kod]; if (!x || !x.hizli || x.oyun !== oyun || (x.kisi | 0) !== 1 || (x.durum && x.durum !== "bekliyor")) return;
      if (bugun - (x.t || 0) > 40000 || (oda && oda.kod === kod)) return;
      a.push({ kod: kod, p: x.p || null, t: x.t || 0 });
    });
    return a;
  }
  function hzTara() {
    if (!hz || hz.tariyor || !kok) return;
    if(hz.oyun==="bilardo") { hzBilardoTara(hz); return; }
    hz.tariyor = true;
    kok.child("ilan").orderByChild("t").limitToLast(80).once("value").then(function (s) {
      if (!hz) return; hz.tariyor = false;
      var ben = window.ArenaEslesme ? window.ArenaEslesme.profil(hz.oyun) : {};
      // kendi masamız açıksa yalnız kodu bizimkinden küçük olana geçeriz: iki taraf aynı anda birbirine katılmaya çalışmaz
      var ad = hzAdaylar(s, hz.oyun).filter(function (x) { return !(oda && oda.v && oda.v.hizli && oda.v.kur === uid) || x.kod < oda.kod; });
      var sec = window.ArenaEslesme ? window.ArenaEslesme.sec(ad, ben, Date.now() - hz.t0) : ad[0];
      if (sec) { var k = sec.kod; hz.katiliyor = k; katil(k); return; }
      if (!oda && !hz.kuruyor) {
        hz.kuruyor = true;
        odaKur(hz.oyun, true, function () { if (hz) hz.kuruyor = false; }, function () { if (hz) hzBot(); }, { hizli: true, p: ben });
      }
    }).catch(function () { if (hz) hz.tariyor = false; });
  }
  // Bilardo quick match: one search, one pending room, canonical lower room code.
  // Join membership first (existing rules permit only own member), then claim seat and start atomically.
  function hzBLUye(h) { return { ad: adim(), foto: fotom(), t: firebase.database.ServerValue.TIMESTAMP, oturum: h.oturum }; }
  function hzBLHazir(v, u, h) { var k = v && v.koltuk || {}, a = v && v.uye || {}; return !!(v && v.oyun==="bilardo" && v.hizli && v.durum==="oyunda" && v.oyunVeri && k[0] && k[1] && k[0]!==k[1] && a[k[0]] && a[k[1]] && (k[0]===u || k[1]===u) && a[u] && (!h || a[u].oturum===h.oturum)); }
  function hzBLUygun(v) { var k=v && v.koltuk || {},a=v && v.uye || {}; return !!(v && v.oyun==="bilardo" && v.hizli && v.durum==="bekliyor" && !v.oyunVeri && k[0] && a[k[0]] && !k[1]); }
  function hzBLOdaya(h, kod) {
    if(hz!==h || (h.dur && h.dur!=="bot")) return false;
    h.dur=null; hzKapat(); odaGir(kod,h.oturum); return true;
  }
  function hzBLTemizle(h, kod, soloOnly, keepMatch) {
    if(!kod) return Promise.resolve(true);
    var uid=h.uid;
    if(!uid || (!firebase.auth().currentUser || firebase.auth().currentUser.uid!==uid)) return Promise.resolve(false);
    var ref=kok.child("oda/"+kod), ur=ref.child("uye/"+uid);
    return ref.once("value").then(function(ss) {
      var v=ss.val(), u=v && v.uye && v.uye[uid];
      if(!u || u.oturum!==h.oturum) return true;
      return ref.transaction(function(cur) {
        if(cur===null) return null; // force CAS against actual server rather than abort on empty local cache
        var uye=cur && cur.uye || {}, k=cur && cur.koltuk || {}, me=uye[uid];
        if(!cur || !me || me.oturum!==h.oturum) return;
        if(keepMatch && hzBLHazir(cur,uid,h)) return; // Last-chance timeout must not destroy a committed match.
        if(soloOnly && (hzBLHazir(cur,uid,h) || k[0]!==uid || Object.keys(uye).some(function(x){return x!==uid;}))) return;
        var rest=Object.keys(uye).filter(function(x){return x!==uid;});
        if(!rest.length) return null;
        delete uye[uid]; if(cur.kur===uid) cur.kur=rest[0];
        var seat=k[0]===uid?0:k[1]===uid?1:-1;
        if(seat>=0) {
          delete k[seat];
          if(cur.oyunVeri && cur.oyunVeri.kz===-1 && k[1-seat]) {cur.oyunVeri.kz=1-seat;cur.oyunVeri.terk=true;}
        }
        return cur;
      },undefined,false).then(function(r) {
        if(!r.committed) return false;
        return ur.onDisconnect().cancel().catch(function(){}).then(function(){
          if(r.snapshot.exists()) return true;
          return kok.child("ilan/"+kod).remove().catch(function(){}).then(function(){return true;});
        });
      });
    }).catch(function(){return false;});
  }
  function hzBLKapatBekleyen(h, reason) {
    if(hz!==h) return;
    h.dur=reason;h.closed=true;
    hzKapat();gizle();
    if(reason==="baglanti") toast("Bilardo sunucusu doğrulanamadı. Yeniden dene.");
    if(h.iptal)h.iptal();
  }
  function hzBilardoDur(h, reason) {
    if(hz!==h || h.dur) return;
    h.dur=reason; clearInterval(h.saat);
    if(reason!=="bot") hzBLKapatBekleyen(h,reason);
    if(!h.tariyor) hzBLBitir(h);
  }
  function hzBLBitir(h) {
    if((hz!==h && !h.closed) || !h.dur || h.bitiyor) return;
    h.bitiyor=true;
    // Never tear down a confirmed two-seat match because the local timer expired.
    var kodlar=[h.own,h.join].filter(function(k,i,a){return k && a.indexOf(k)===i;});
    var bot=h.dur==="bot";
    var timer=bot?setTimeout(function(){if(hz===h) hzBLKapatBekleyen(h,"baglanti");},8000):null;
    function sonKontrol() {
      return Promise.all(kodlar.map(function(k){
        return kok.child("oda/"+k).once("value").then(function(s){return hzBLHazir(s.val(),uid,h)?k:null;});
      })).then(function(ks){return ks.filter(Boolean)[0] || null;});
    }
    (bot?new Promise(function(ok){setTimeout(ok,1200);}).then(sonKontrol):Promise.resolve(null)).then(function(k){
      if(k) return hzBLOdaya(h,k);
      return Promise.all(kodlar.map(function(k){return hzBLTemizle(h,k,false,bot);})).then(function(ok){
        if(bot && ok.some(function(x){return !x;})) return sonKontrol().then(function(k){
          if(k) return hzBLOdaya(h,k);
          h.dur="baglanti"; return false; // Do not present an uncertain network result as a bot match.
        });
        return false;
      });
    }).catch(function(){if(bot) h.dur="baglanti";return false;}).then(function(girdi){
      clearTimeout(timer);
      if(girdi || hz!==h) return;
      var reason=h.dur;
      hzKapat();gizle();
      if(reason==="iptal" || reason==="baglanti" || h.sameAccount) {
        if(reason==="baglanti") toast("Bilardo sunucusu doğrulanamadı. Yeniden dene.");
        else if(reason==="bot" && h.sameAccount) toast("İki ayrı oyuncu hesabı kullanmalısın.");
        if(h.iptal)h.iptal();
      } else if(h.bot) {
        toast("Gerçek rakip bulunamadı; bot maçı açılıyor.");
        setTimeout(function(){try{h.bot();}catch(e){console.error("Hemen oyna bot:",e);}},60);
      }
    });
  }
  function hzBLIlan(h,kod,ben) {
    return kok.child("ilan/"+kod).set({ad:adim(),foto:fotom(),oyun:"bilardo",kisi:1,durum:"bekliyor",t:firebase.database.ServerValue.TIMESTAMP,hizli:true,p:ben}).then(function(){h.adAt=Date.now();});
  }
  function hzBLKur(h, ben) {
    var kod=kodUret(), ref=kok.child("oda/"+kod), uye={}; uye[uid]=hzBLUye(h);
    return ref.transaction(function(cur){
      if(cur || h.dur || hz!==h) return;
      return {kur:uid,oyun:"bilardo",tip:"sira",acik:true,durum:"bekliyor",t:simdi(),uye:uye,tur:0,sure:5,koltuk:{0:uid},hizli:true,p:ben};
    },undefined,false).then(function(r){
      if(!r.committed) return;
      h.own=kod; if(h.dur || hz!==h) return;
      return ref.child("uye/"+uid).onDisconnect().remove().then(function(){
        return hzBLIlan(h,kod,ben);
      });
    });
  }
  function hzBLKatil(h, kod) {
    var ref=kok.child("oda/"+kod), ur=ref.child("uye/"+uid), member=hzBLUye(h);
    h.join=kod;
    return ref.once("value").then(function(ss){
      var v=ss.val(), k=v && v.koltuk || {}, u=v && v.uye || {};
      if(h.dur || hz!==h || !hzBLUygun(v) || k[0]===uid) return false;
      return ur.set(member).then(function(){return ur.onDisconnect().remove();}).then(function(){
        var initial=motor("bilardo").yeni();
        return ref.once("value").then(function(){return ref.transaction(function(cur){
          if(cur===null) return null;
          var a=cur && cur.uye || {}, c=cur && cur.koltuk || {};
          if(h.dur || hz!==h || !cur || cur.oyun!=="bilardo" || !cur.hizli || !a[uid] || a[uid].oturum!==h.oturum) return;
          if(hzBLHazir(cur,uid,h)) return cur;
          if(cur.durum!=="bekliyor" || cur.oyunVeri || !c[0] || c[0]===uid || !a[c[0]] || c[1]) return;
          c[1]=uid;cur.koltuk=c;cur.durum="oyunda";cur.tur=(cur.tur|0)+1;cur.oyunVeri=initial;
          return cur;
        },undefined,false);}).then(function(r){return r.committed && hzBLHazir(r.snapshot.val(),uid,h);});
      });
    }).then(function(ok){
      if(ok) return hzBLOdaya(h,kod);
      return hzBLTemizle(h,kod,false).then(function(){h.join=null;return false;});
    }).catch(function(e){h.joinError=true;console.warn("Bilardo katılma:",hataMetni(e));return hzBLTemizle(h,kod,false).then(function(){h.join=null;return false;});});
  }
  function hzBilardoTara(h) {
    if(hz!==h || h.tariyor || h.dur) return;
    h.tariyor=true;h.oturum=h.oturum||kodUret()+kodUret();
    var ben=window.ArenaEslesme?window.ArenaEslesme.profil("bilardo"):{};
    var own=h.own;
    (own?kok.child("oda/"+own).once("value").then(function(s){
      var v=s.val();
      if(hzBLHazir(v,uid,h)) return hzBLOdaya(h,own);
      // Older clients / manual joins can still occupy the waiting table with the existing room protocol.
      var ko=v && v.koltuk || {}, users=v && v.uye || {};
      if(v && v.kur===uid && v.durum==="bekliyor" && ko[0]===uid && ko[1] && ko[1]!==uid && users[ko[1]]) {
        var initial=motor("bilardo").yeni();
        return kok.child("oda/"+own).transaction(function(cur){
          if(cur===null) return null;
          var c=cur && cur.koltuk || {}, u=cur && cur.uye || {};
          if(h.dur || hz!==h || !cur || cur.kur!==uid || cur.durum!=="bekliyor" || cur.oyunVeri || c[0]!==uid || !c[1] || c[1]===uid || !u[c[0]] || !u[c[1]]) return;
          cur.durum="oyunda";cur.tur=(cur.tur|0)+1;cur.oyunVeri=initial;return cur;
        },undefined,false).then(function(r){return hzBLHazir(r.snapshot.val(),uid,h)?hzBLOdaya(h,own):false;});
      }
      if(!v || !v.uye || !v.uye[uid] || v.uye[uid].oturum!==h.oturum) {h.own=null;h.adAt=0;}
      else if(!h.dur && hz===h && hzBLUygun(v) && (!h.adAt || Date.now()-h.adAt>=8000)) {
        return hzBLIlan(h,own,ben).then(function(){return false;});
      }
      return false;
    }):Promise.resolve(false)).then(function(ready){
      if(ready || h.dur || hz!==h) return;
      return kok.child("ilan").orderByChild("t").limitToLast(80).once("value").then(function(s){
        if(h.dur || hz!==h) return;
        // Skill similarity ranks real opponents, but cannot prevent a real match.
        // Advertisements can survive disconnected members; inspect each candidate
        // before abandoning our own room, skip invalid candidates for a short TTL.
        var now=Date.now(), aday=hzAdaylar(s,"bilardo").filter(function(x){
          return x.kod!==h.own && (!h.rejected[x.kod] || h.rejected[x.kod]<=now);
        });
        if(window.ArenaEslesme) aday.sort(function(a,b){return window.ArenaEslesme.mesafe(ben,a.p)-window.ArenaEslesme.mesafe(ben,b.p)||a.t-b.t||a.kod.localeCompare(b.kod);});
        function sonraki(i) {
          if(h.dur || hz!==h) return;
          if(i>=aday.length || i>=8) { if(!h.own) return hzBLKur(h,ben); return; }
          var a=aday[i];return kok.child("oda/"+a.kod).once("value").then(function(ss){
            if(h.dur || hz!==h) return;
            var v=ss.val(), k=v && v.koltuk || {};
            if(!hzBLUygun(v) || k[0]===uid) {
              if(hzBLUygun(v) && k[0]===uid) h.sameAccount=true;
              h.rejected[a.kod]=Date.now()+15000;
              return sonraki(i+1);
            }
            if(h.own && a.kod>=h.own) return sonraki(i+1); // canonical lower room
            var old=h.own;
            return (old?hzBLTemizle(h,old,true):Promise.resolve(true)).then(function(ok){
              if(!ok || h.dur || hz!==h) return;
              h.own=null;
              return hzBLKatil(h,a.kod).then(function(joined){
                if(joined || h.dur || hz!==h) return;
                h.rejected[a.kod]=Date.now()+3000;
                return sonraki(i+1);
              });
            });
          });
        }
        return sonraki(0);
      });
    }).then(function(){h.lastScanOk=true;},function(e){h.lastScanOk=false;console.warn("Bilardo arama:",hataMetni(e));}).then(function(){
      h.tariyor=false;
      if(h.dur) {hzBLBitir(h);return;}
      if(hz!==h) return;
      if(h.ready && h.online && Date.now()-h.t0>=HZ_BL_SURE) hzBilardoDur(h,h.lastScanOk && !h.joinError?"bot":"baglanti");
    });
  }
  function hizli(oyun, bot, iptal) {
    if(retired(oyun))return false;
    if (hz && hz.oyun==="bilardo") return; // repeated taps cannot start overlapping Bilardo searches
    if (hz) hzKapat();
    if (oda) odadanCik(true);
    hz = { oyun: oyun, bot: bot, iptal: iptal, t0: Date.now() };
    var h=hz;
    if(oyun==="bilardo") {
      h.rejected={}; h.waitSince=Date.now();
      kur(); hzCiz();
      h.saat=setInterval(function(){
        if(hz!==h || h.dur) return;
        hzCiz();
        if(h.ready && h.online) hzTara(); // A scan already in progress must settle before bot fallback.
        else if(Date.now()-h.waitSince>=25000) hzBilardoDur(h,"baglanti");
      },500);
      baglan().then(function(){
        if(hz!==h || h.dur) return;
        h.uid=uid;
        var ref=db.ref(".info/connected"), cb=function(s){
          if(hz!==h || h.dur) return;
          var online=s.val()===true;
          if(online && !h.online) {
            if(!h.ready) {h.ready=true;h.t0=Date.now();}
            else h.t0+=Date.now()-h.waitSince; // Pause countdown during loss of connection.
          } else if(!online && (h.online || !h.ready)) {h.waitSince=Date.now();}
          h.online=online;hzCiz();
          if(online) hzTara();
        };
        ref.on("value",cb);
        h.disconnectListener=function(){ref.off("value",cb);};
      }).catch(function(){if(hz===h) hzBilardoDur(h,"baglanti");});
      return;
    }
    kur(); hzCiz();
    hz.saat = setInterval(function () {
      if (!hz) return;
      if (Date.now() - hz.t0 >= HZ_SURE) { hzBot(); return; }
      hzCiz();
      if ((Date.now() - hz.t0) % 3000 < 1000) hzTara();
    }, 1000);
    baglan().then(function () { hzTara(); }).catch(function () { toast("Çevrimiçi bağlantı yok; botla başlıyor."); hzBot(); });
  }
  // Odada ikinci oyuncu oldu mu: eşleşme tamam; kurucu sıra tabanlı maçı kendisi başlatır
  function hzKontrol(v) {
    if (!v || !v.hizli) return;
    var kisi = Object.keys(v.uye || {}).length;
    if (hz && kisi >= 2 && (v.oyun!=="bilardo" || hzBLHazir(v,uid))) hzKapat();
    if (v.tip === "sira" && v.kur === uid && v.durum !== "oyunda" && !v.oyunVeri) {
      var ko = v.koltuk || {};
      if (ko[0] && ko[1] && !oda.hzBas) { oda.hzBas = 1; damaSec = -1; oda.ref.update({ durum: "oyunda", tur: (v.tur | 0) + 1, oyunVeri: motor(v.oyun).yeni() }).catch(function () { if (oda) oda.hzBas = 0; }); }
    }
  }

  window.ArenaOda = {
    ac: ac, kapat: kapat, katil: katil,
    oyunlar: function () { return oyunListesi(); },
    kurKod: function (oyun, cb, hata) { if(retired(oyun))return false;kur(); return odaKur(oyun, false, cb, hata); }, hizli: hizli, hizliIptal: hzIptal, davetGonder: davetGonder, davetGeldi: davetGeldi, davetAc: davetAc,
    davetler: function () { kur(); davetlerCiz(); return true; },
    acikMi: acikMi, geri: geri,
    tani: function () { return { kod: oda && oda.kod, ekran: ekran, v: oda && oda.v, yaris: yaris && { oyun: yaris.oyun, tur: yaris.tur, skor: yaris.skor, bitti: yaris.bitti } }; }
  };
})();
