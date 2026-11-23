// canli-salon.js — ARENA Canlı Salon: farklı şehirlerdeki oyuncuların aynı odada, sesli sohbetle
// birlikte oynadığı çevrimiçi masa. İlk oyun: Tavla (2 oyuncu + 2 izleyici, herkes sesli konuşabilir).
//
// Altyapı:
//  - Oda / oyun durumu / sohbet / WebRTC sinyali: Firebase Realtime Database  apps/<APP>/salon/...
//  - Ses: WebRTC (tarayıcı/Android WebView), oyuncular arasında doğrudan (mesh, en fazla 4 kişi).
//    STUN ile çoğu ağda bağlanır; bazı mobil operatör NAT'larında TURN sunucusu gerekir:
//    window.ARENA_ICE = [{urls:"turn:...", username:"...", credential:"..."}] ile eklenebilir.
//  - Tavla kuralları: tavla-motor.js (window.TavlaMotor)
(function () {
  "use strict";
  if (window.ArenaCanliSalon) return;
  var T = window.TavlaMotor;
  var APP = window.ARENA_APP || "arena";
  var MAKS_UYE = 4;
  var KOD_HARF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var HIZLI = ["Selam 👋", "Bol şans 🍀", "Güzel hamle 👏", "Hadi bakalım 😄", "Şansa bak 🎲", "Tebrikler 🏆"];

  // ---------------------------------------------------------------- yardımcılar
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rnd(n) { try { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; } catch (e) { return Math.floor(Math.random() * n); } }
  function zar() { return 1 + rnd(6); }
  function kodUret() { var s = ""; for (var i = 0; i < 5; i++) s += KOD_HARF[rnd(KOD_HARF.length)]; return s; }
  function toast(m) {
    var t = document.createElement("div"); t.className = "cs-toast"; t.textContent = m;
    (root || document.body).appendChild(t); setTimeout(function () { t.classList.add("cik"); }, 2600); setTimeout(function () { t.remove(); }, 3100);
  }
  function adim() {
    var ad = null;
    try { ad = window.Ekonomi && window.Ekonomi.ad && window.Ekonomi.ad(); } catch (e) {}
    if (!ad || ad === "Oyuncu") { try { var u = firebase.auth().currentUser; if (u && u.displayName) ad = u.displayName; } catch (e) {} }
    ad = String(ad || "Oyuncu").trim().slice(0, 18);
    return ad || "Oyuncu";
  }
  function fotom() { try { var u = firebase.auth().currentUser; return (u && u.photoURL) || ""; } catch (e) { return ""; } }
  function renkAd(ad) { var h = 0; ad = String(ad || "?"); for (var i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) % 360; return "hsl(" + h + " 62% 42%)"; }
  function avatar(ad, foto) {
    if (foto && /^https:\/\//.test(foto)) return '<span class="cs-av" style="background-image:url(' + esc(foto) + ')"></span>';
    return '<span class="cs-av" style="background:' + renkAd(ad) + '">' + esc(String(ad || "?").charAt(0).toLocaleUpperCase("tr")) + "</span>";
  }
  function sfxAcik() { try { return localStorage.getItem("arenaSfx") !== "off"; } catch (e) { return true; } }
  var actx = null;
  function ses(tur) {
    if (!sfxAcik()) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      var now = actx.currentTime, adet = tur === "zar" ? 5 : 1;
      for (var k = 0; k < adet; k++) {
        var len = 0.05, buf = actx.createBuffer(1, Math.floor(actx.sampleRate * len), actx.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
        var src = actx.createBufferSource(); src.buffer = buf;
        var f = actx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = tur === "zar" ? 2400 + k * 300 : (tur === "kir" ? 700 : 1300); f.Q.value = 1.4;
        var g = actx.createGain(); g.gain.value = tur === "kir" ? 0.9 : 0.6;
        src.connect(f); f.connect(g); g.connect(actx.destination);
        src.start(now + (tur === "zar" ? k * 0.055 + Math.random() * 0.02 : 0));
      }
    } catch (e) {}
  }
  function titret(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  // ---------------------------------------------------------------- ekran yönü (masa.js ile aynı yöntem)
  function yonEklenti() { try { var C = window.Capacitor; if (!C) return null; var p = C.Plugins && C.Plugins.ScreenOrientation; if (!p && typeof C.registerPlugin === "function") p = C.registerPlugin("ScreenOrientation"); return p || null; } catch (e) { return null; } }
  function yatayKilit() { var p = yonEklenti(); try { if (p && p.lock) { p.lock({ orientation: "landscape" }).catch(function () {}); return; } } catch (e) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {}); } catch (e) {} }
  function yonSerbest() { var p = yonEklenti(); try { if (p && p.unlock) { p.unlock().catch(function () {}); return; } } catch (e) {} try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {} }

  // ---------------------------------------------------------------- stil
  var CSS = [
    "#arenaSalon{position:fixed;inset:0;z-index:30500;display:none;flex-direction:column;color:#f5f8ff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:radial-gradient(120% 80% at 50% -10%,#1d3f7a 0,#0a1733 45%,#040915 100%);padding:calc(env(safe-area-inset-top) + 8px) max(10px,env(safe-area-inset-right)) calc(env(safe-area-inset-bottom) + 8px) max(10px,env(safe-area-inset-left));overflow:hidden;-webkit-tap-highlight-color:transparent;user-select:none}",
    "#arenaSalon.ac{display:flex}",
    "#arenaSalon *{box-sizing:border-box}",
    ":where(#arenaSalon) button{font-family:inherit;font-size:inherit;color:inherit;cursor:pointer;touch-action:manipulation}",
    ".cs-ust{position:relative;z-index:3;display:flex;align-items:center;gap:8px;min-height:48px;flex-shrink:0}",
    ".cs-ust .cs-eylemler{margin-left:auto;flex-direction:row;align-items:center;gap:8px;min-width:0}",
    ".cs-ust .cs-eylem .cs-buton{min-height:44px;padding:6px 18px;font-size:15px;flex:0 0 auto}",
    ".cs-ust .cs-durum{padding:7px 12px;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw}",
    ".cs-mini{display:flex;gap:4px;margin-left:auto}.cs-ust .cs-eylemler+.cs-mini{margin-left:0}",
    ".cs-mini .m{position:relative;display:block}.cs-mini .cs-av{width:34px;height:34px;font-size:14px;transition:box-shadow .12s,border-color .12s}",
    ".cs-mini .m.konusuyor .cs-av{border-color:#5dffa8;box-shadow:0 0 0 3px #5dffa855,0 0 14px #5dffa8}",
    ".cs-mini .m i{position:absolute;right:-2px;bottom:-2px;width:12px;height:12px;border-radius:50%;border:2px solid #0a1733;background:#6b7a99}",
    ".cs-mini .m i.bagli{background:#2fe08a}.cs-mini .m i.baglaniyor{background:#ffc93d}.cs-mini .m i.yok{background:#ff4d5e}",
    ".cs-ikon.mik-acik{border-color:#5dffa8;background:linear-gradient(145deg,#139a63,#0a5a3b);box-shadow:0 0 14px #2dff9a66}",
    ".cs-ikon{position:relative}.cs-ikon .cs-nokta{position:absolute;top:5px;right:5px;width:10px;height:10px;border-radius:50%;background:#ff3b55;box-shadow:0 0 8px #ff3b55;display:none}.cs-ikon .cs-nokta.var{display:block}",
    ".cs-cekmece{position:absolute;top:0;right:0;bottom:0;z-index:8;width:min(380px,92vw);display:flex;flex-direction:column;gap:8px;padding:calc(env(safe-area-inset-top) + 10px) max(10px,env(safe-area-inset-right)) calc(env(safe-area-inset-bottom) + 10px) 12px;background:linear-gradient(180deg,#0d2149f7,#061230fa);border-left:1px solid #2f5a9a;box-shadow:-18px 0 40px #000b;transform:translateX(105%);transition:transform .22s ease;min-height:0}",
    "#arenaSalon.cekmece-acik .cs-cekmece{transform:none}",
    ".cs-perde{position:absolute;inset:0;z-index:7;background:#0006;display:none}#arenaSalon.cekmece-acik .cs-perde{display:block}",
    ".cs-cekmece-ust{display:flex;align-items:center;gap:8px}.cs-cekmece-ust b{flex:1;font:900 18px Georgia,serif;color:#ffe08a}",
    ".cs-sohbet-toast{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:3;max-width:80%;padding:7px 14px;border-radius:999px;background:#ffffffeb;color:#14213d;font-weight:800;font-size:13.5px;box-shadow:0 8px 18px #000a;pointer-events:none;animation:csBalon 3.2s forwards;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".cs-ses-durum{font-size:11px;font-weight:800}.cs-ses-durum.bagli{color:#5dffa8}.cs-ses-durum.baglaniyor{color:#ffd25e}.cs-ses-durum.yok{color:#ff8a95}",
    "@media (orientation:portrait){.cs-ust{flex-wrap:wrap}.cs-ust .cs-eylemler{order:9;width:100%;margin:2px 0 0}.cs-ust .cs-eylem{flex:1}.cs-ust .cs-eylem .cs-buton{flex:1}.cs-ust .cs-durum{max-width:none;flex:1}}",
    ".cs-ust h2{flex:0 1 auto;min-width:0;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:900 clamp(18px,4.6vw,24px)/1.1 Georgia,'Times New Roman',serif;letter-spacing:.5px;text-shadow:0 2px 0 #6b4b12,0 0 14px #3d9dff}",
    ".cs-ust h2 small{display:block;font:700 11px/1.4 system-ui,sans-serif;letter-spacing:1.5px;color:#9fc3ff;text-shadow:none}",
    ".cs-ikon{width:44px;height:44px;flex-shrink:0;border-radius:14px;border:1px solid #3f6db0;background:linear-gradient(145deg,#1a3a6b,#0a1a36);font-size:20px;font-weight:900;display:grid;place-items:center;box-shadow:inset 0 1px #ffffff22,0 4px 12px #0008}",
    ".cs-govde{flex:1;min-height:0;overflow:auto;padding:4px 0 10px;-webkit-overflow-scrolling:touch}",
    ".cs-kahraman{position:relative;border-radius:24px;padding:20px 18px;margin:6px 0 14px;overflow:hidden;border:1px solid #d6a83d;background:radial-gradient(90% 120% at 100% 0,#7a2fd0aa 0,transparent 60%),linear-gradient(150deg,#14306a,#0a1736 60%,#170a35);box-shadow:0 14px 34px #000a,inset 0 0 0 1px #ffffff14}",
    ".cs-kahraman h3{margin:0 0 6px;font:900 clamp(21px,5.6vw,30px)/1.1 Georgia,serif;color:#ffe08a;text-shadow:0 2px 8px #000}",
    ".cs-kahraman p{margin:0;max-width:30em;color:#d3e2ff;font-size:14px;line-height:1.45}",
    ".cs-kahraman .cs-rozetler{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;position:relative}",
    ".cs-kahraman .cs-rozet{padding:5px 10px;border-radius:999px;background:#0b1f42d9;border:1px solid #3d79c8;font-size:12px;font-weight:800;color:#bfe0ff;white-space:nowrap}",
    ".cs-kahraman .cs-dekor{position:absolute;right:-6px;bottom:-14px;font-size:92px;opacity:.22;transform:rotate(-12deg);pointer-events:none}",
    ".cs-izgara{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
    ".cs-buton{min-height:52px;border-radius:16px;border:1px solid #4b7cc4;background:linear-gradient(145deg,#1d4a8c,#0d2550);font-weight:900;font-size:15px;padding:10px 14px;box-shadow:inset 0 1px #ffffff2a,0 6px 16px #0008;transition:transform .12s,filter .12s}",
    ".cs-buton:active{transform:scale(.97);filter:brightness(1.15)}",
    ".cs-buton:disabled{opacity:.4;filter:grayscale(.6)}",
    ".cs-buton.altin{border-color:#f5cf62;background:linear-gradient(145deg,#f7d46b,#c18a1d 55%,#8a5a0c);color:#2b1800;text-shadow:0 1px #ffeeb0}",
    ".cs-buton.yesil{border-color:#5ef0ae;background:linear-gradient(145deg,#15a56c,#0a6844)}",
    ".cs-buton.mor{border-color:#b598ff;background:linear-gradient(145deg,#6a3fd6,#33208a)}",
    ".cs-buton.kirmizi{border-color:#ff8a8a;background:linear-gradient(145deg,#c8374a,#7d1424)}",
    ".cs-buton.genis{grid-column:1/-1}",
    ".cs-buton small{display:block;font-weight:600;font-size:11.5px;opacity:.8;margin-top:2px}",
    ".cs-kart{border-radius:18px;padding:14px;margin:12px 0;background:linear-gradient(160deg,#10254b,#091631);border:1px solid #284f88;box-shadow:0 8px 22px #0007}",
    ".cs-kart h4{margin:0 0 10px;font-size:15px;color:#ffe08a;letter-spacing:.3px}",
    ".cs-kod-gir{display:flex;gap:8px}",
    ".cs-kod-gir input{flex:1;min-width:0;height:52px;border-radius:14px;border:1px solid #3e6aa8;background:#061127;color:#fff;font:900 22px/1 ui-monospace,Menlo,monospace;letter-spacing:6px;text-align:center;text-transform:uppercase;outline:none}",
    ".cs-kod-gir input:focus{border-color:#ffd25e;box-shadow:0 0 0 3px #ffd25e33}",
    ".cs-liste{display:flex;flex-direction:column;gap:8px}",
    ".cs-satir{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#0b1d3d;border:1px solid #23477c;text-align:left;width:100%}",
    ".cs-satir b{display:block;font-size:15px}.cs-satir small{color:#a9c3ea;font-size:12px}",
    ".cs-satir .cs-sag{margin-left:auto;font-weight:900;color:#7dffb9;font-size:13px;white-space:nowrap}",
    ".cs-bos{color:#9ab4dc;font-size:13px;text-align:center;padding:10px}",
    ".cs-not{color:#9ab4dc;font-size:12px;line-height:1.45;margin-top:10px}",
    ".cs-av{width:40px;height:40px;flex-shrink:0;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:18px;color:#fff;background-size:cover;background-position:center;border:2px solid #ffffff40;box-shadow:0 3px 8px #0008}",
    // oda düzeni
    ".cs-oda{flex:1;min-height:0;display:flex;gap:10px}",
    ".cs-masa{position:relative;flex:1;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center}",
    ".cs-masa canvas{display:block;max-width:100%;max-height:100%;touch-action:none;border-radius:18px;box-shadow:0 18px 40px #000c}",
    ".cs-yan{width:min(300px,34vw);flex-shrink:0;display:flex;flex-direction:column;gap:8px;min-height:0}",
    "@media (orientation:portrait){.cs-oda{flex-direction:column}.cs-yan{width:100%;flex:0 0 auto;max-height:46%}.cs-masa{flex:1 1 auto}}",
    ".cs-oda.tam .cs-masa{width:100%}",
    ".cs-uyeler{display:grid;grid-template-columns:1fr;gap:6px}",
    "@media (orientation:portrait){.cs-uyeler{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    ".cs-uye{position:relative;display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:14px;background:#0b1d3dcc;border:1px solid #23477c;min-width:0}",
    ".cs-uye .cs-av{width:34px;height:34px;font-size:15px;transition:box-shadow .12s,border-color .12s}",
    ".cs-uye.konusuyor .cs-av{border-color:#5dffa8;box-shadow:0 0 0 3px #5dffa855,0 0 16px #5dffa8}",
    ".cs-uye.sirada{border-color:#ffd25e;box-shadow:0 0 0 1px #ffd25e66,0 0 14px #ffd25e33}",
    ".cs-uye b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".cs-uye small{display:block;font-size:11px;color:#a9c3ea;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".cs-uye .cs-tas{width:12px;height:12px;border-radius:50%;display:inline-block;vertical-align:-1px;margin-right:4px;box-shadow:inset 0 -2px 3px #0006}",
    ".cs-uye .cs-tas.b0{background:radial-gradient(circle at 35% 30%,#fffef6,#d9c9a3)}.cs-uye .cs-tas.b1{background:radial-gradient(circle at 35% 30%,#e0505e,#6e0f1c)}",
    ".cs-uye .cs-mik{margin-left:auto;font-size:14px;flex-shrink:0}",
    ".cs-uye .cs-uyeses{margin-left:auto;width:30px;height:30px;border-radius:10px;border:1px solid #33598f;background:#0a1730;font-size:13px;flex-shrink:0}",
    ".cs-balon{position:absolute;left:8px;right:8px;bottom:calc(100% + 4px);z-index:3;padding:6px 9px;border-radius:12px;background:#fff;color:#14213d;font-size:12.5px;font-weight:800;box-shadow:0 6px 14px #0009;animation:csBalon 3.2s forwards;pointer-events:none}",
    "@keyframes csBalon{0%{opacity:0;transform:translateY(6px)}8%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}",
    ".cs-kontrol{display:flex;gap:6px}",
    ".cs-kontrol .cs-buton{flex:1;min-height:46px;padding:6px;font-size:13px}",
    ".cs-buton.mik-acik{border-color:#5dffa8;background:linear-gradient(145deg,#139a63,#0a5a3b);box-shadow:0 0 16px #2dff9a55}",
    ".cs-sohbet{flex:1;min-height:64px;display:flex;flex-direction:column;border-radius:14px;background:#06112699;border:1px solid #1f3f70;overflow:hidden}",
    ".cs-mesajlar{flex:1;overflow:auto;padding:6px 8px;font-size:12.5px;line-height:1.4}",
    ".cs-mesajlar div{margin:2px 0;word-break:break-word}.cs-mesajlar b{color:#ffd25e}",
    ".cs-mesajlar .sis{color:#8fb0de;font-style:italic}",
    ".cs-hizli{display:flex;gap:5px;overflow-x:auto;padding:5px 6px;border-top:1px solid #1f3f70;scrollbar-width:none}",
    ".cs-hizli button{flex-shrink:0;border:1px solid #33598f;background:#0c1f40;border-radius:999px;padding:5px 9px;font-size:12px;font-weight:700}",
    ".cs-yaz{display:flex;gap:5px;padding:5px 6px;border-top:1px solid #1f3f70}",
    ".cs-yaz input{flex:1;min-width:0;height:36px;border-radius:10px;border:1px solid #33598f;background:#040c1d;color:#fff;padding:0 10px;font-size:14px;outline:none}",
    ".cs-yaz button{width:44px;border-radius:10px;border:1px solid #f5cf62;background:linear-gradient(145deg,#f7d46b,#b37a14);color:#2b1800;font-weight:900}",
    ".cs-bekle{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:16px}",
    ".cs-kodkutu{font:900 clamp(34px,9vw,56px)/1 ui-monospace,Menlo,monospace;letter-spacing:10px;color:#ffe08a;text-shadow:0 0 18px #ffb30066;padding:12px 18px 12px 28px;border-radius:18px;border:2px dashed #d6a83d;background:#0b1836}",
    ".cs-bekle p{margin:0;color:#c9dbff;max-width:28em;font-size:14px;line-height:1.5}",
    ".cs-eylemler{display:flex;flex-direction:column;gap:6px}.cs-eylemler:empty{display:none}",
    ".cs-eylem{display:flex;gap:6px}",
    ".cs-eylem .cs-buton{flex:1;min-height:50px;font-size:16px}",
    ".cs-ipucu{color:#9ab4dc;font-size:12px;line-height:1.45;padding:4px 2px}",
    ".cs-durum{padding:9px 12px;border-radius:14px;background:#07122ae6;border:1px solid #d6a83d;font-weight:900;font-size:13.5px;text-align:center;line-height:1.3}",
    ".cs-durum.ben{border-color:#5dffa8;color:#c9ffe2;box-shadow:0 0 18px #5dffa855}",
    ".cs-sonuc{position:absolute;inset:0;z-index:4;display:flex;align-items:center;justify-content:center;background:#020611b3;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}",
    ".cs-sonuc>div{width:min(92%,380px);text-align:center;padding:22px;border-radius:24px;border:2px solid #f5cf62;background:linear-gradient(160deg,#1a3a75,#0a1530);box-shadow:0 20px 50px #000}",
    ".cs-sonuc h3{margin:6px 0;font:900 28px/1.1 Georgia,serif;color:#ffe08a}",
    ".cs-sonuc .kupa{font-size:58px;filter:drop-shadow(0 6px 14px #ffb30088)}",
    ".cs-sonuc .cs-izgara{margin-top:14px}",
    ".cs-toast{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 18px);transform:translateX(-50%);z-index:9;max-width:88%;padding:10px 16px;border-radius:14px;background:#0f1d3cf2;border:1px solid #4f78bd;font-weight:800;font-size:14px;text-align:center;box-shadow:0 10px 24px #000a;transition:opacity .4s}",
    ".cs-toast.cik{opacity:0}",
    "@media (prefers-reduced-motion:reduce){.cs-balon{animation-duration:.01s;animation-delay:3s}.cs-buton{transition:none}}"
  ].join("\n");

  // ---------------------------------------------------------------- durum
  var root = null, ekran = "lobi";
  var db = null, kok = null, uid = null;
  var oda = null;          // { kod, ref, veri, dinleyiciler:[], oturum }
  var bot = null;          // bota karşı yerel oyun: { s }
  var ilanlar = [], ilanRef = null;
  var tahta = null;        // TahtaCizici
  var sesMotor = null;

  function firebaseHazir() { return typeof firebase !== "undefined" && firebase.apps && firebase.apps.length && firebase.database; }
  function baglan() {
    return new Promise(function (ok, hata) {
      var n = 0;
      (function bekle() {
        if (firebaseHazir()) {
          try { db = db || firebase.database(); kok = kok || db.ref("apps/" + APP + "/salon"); } catch (e) { hata(e); return; }
          var u = firebase.auth().currentUser;
          if (u) { uid = u.uid; ok(); return; }
          var kapat = firebase.auth().onAuthStateChanged(function (x) { if (x) { kapat(); uid = x.uid; ok(); } });
          setTimeout(function () { if (!uid) { try { firebase.auth().signInAnonymously().catch(function () {}); } catch (e) {} } }, 1500);
          setTimeout(function () { if (!uid) hata(new Error("Oturum açılamadı")); }, 15000);
          return;
        }
        if (n++ > 60) { hata(new Error("Firebase yüklenemedi")); return; }
        setTimeout(bekle, 250);
      })();
    });
  }

  function kur() {
    if (root) return;
    var st = document.createElement("style"); st.id = "arenaSalonCss"; st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement("div"); root.id = "arenaSalon"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Canlı Salon");
    document.body.appendChild(root);
    root.addEventListener("click", tikla);
    root.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target && e.target.id === "csMesaj") { e.preventDefault(); mesajGonder(e.target.value); e.target.value = ""; } if (e.key === "Enter" && e.target && e.target.id === "csKod") { e.preventDefault(); odayaKatil(e.target.value); } });
    document.addEventListener("visibilitychange", function () { if (sesMotor) sesMotor.gorunurluk(!document.hidden); });
  }

  // ---------------------------------------------------------------- ekranlar
  function ac() {
    kur();
    root.classList.add("ac");
    document.documentElement.classList.add("cs-acik");
    if (oda) odaCiz(); else if (bot) botCiz(); else lobiCiz();
    return true;
  }
  function kapat() {
    if (cekmeceAcik()) { cekmece(false); return; }
    if (oda) { odadanCik(); return; }
    if (bot) { bot = null; yonSerbest(); lobiCiz(); return; }
    ilanBirak();
    root.classList.remove("ac");
    document.documentElement.classList.remove("cs-acik");
    if (tahta) { tahta.yok(); tahta = null; }
    try { window.dispatchEvent(new Event("arena:home")); } catch (e) {}
  }

  function ust(baslik, alt, ek) {
    // ✕ metni: ortak.js geri tuşu yönetimi tam ekran katmanlarda bu düğmeyi arar.
    return '<div class="cs-ust"><button class="cs-ikon" data-cs="kapat" aria-label="Kapat">✕</button><h2>' + esc(baslik) + (alt ? "<small>" + esc(alt) + "</small>" : "") + "</h2>" + (ek || "") + "</div>";
  }
  function cekmece(ac) {
    if (!root) return;
    root.classList.toggle("cekmece-acik", !!ac);
    if (ac) { var n = $("#csMenu .cs-nokta", root); if (n) n.classList.remove("var"); var k = $("#csMesajlar", root); if (k) k.scrollTop = k.scrollHeight; }
  }
  function cekmeceAcik() { return !!(root && root.classList.contains("cekmece-acik")); }

  function lobiCiz() {
    ekran = "lobi";
    root.classList.remove("cekmece-acik");
    if (tahta) { tahta.yok(); tahta = null; }
    root.innerHTML = ust("Canlı Salon", "ARKADAŞLARINLA SESLİ OYNA") +
      '<div class="cs-govde">' +
      '<div class="cs-kahraman"><span class="cs-dekor">🎲</span><h3>Tavla · Canlı Masa</h3>' +
      '<p>Oda kur, 5 haneli kodu arkadaşına gönder. Hangi şehirde olursanız olun aynı masada oynayın ve mikrofonla konuşun. İki kişi oynar, iki kişi daha izleyip sohbete katılabilir.</p>' +
      '<div class="cs-rozetler"><span class="cs-rozet">🎙️ Sesli sohbet</span><span class="cs-rozet">💬 Hızlı mesaj</span><span class="cs-rozet">👀 İzleyici</span></div></div>' +
      '<div class="cs-izgara">' +
      '<button class="cs-buton altin" data-cs="kur">➕ Oda Kur<small>Özel oda, kodla katılım</small></button>' +
      '<button class="cs-buton mor" data-cs="kurAcik">🌍 Herkese Açık<small>Listede görünsün</small></button>' +
      '<button class="cs-buton genis" data-cs="bot">🤖 Bota Karşı Oyna<small>İnternet gerekmez · antrenman</small></button>' +
      "</div>" +
      '<div class="cs-kart"><h4>🔑 Kodla Katıl</h4><div class="cs-kod-gir"><input id="csKod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KOD" inputmode="text"><button class="cs-buton yesil" data-cs="katil">Katıl</button></div></div>' +
      '<div class="cs-kart"><h4>🌍 Açık Masalar</h4><div class="cs-liste" id="csIlanlar"><div class="cs-bos">Yükleniyor…</div></div>' +
      '<p class="cs-not">Sesli sohbet için mikrofon izni istenir; mikrofonu açmadan da diğerlerini dinleyebilirsin. Bazı mobil operatör ağlarında doğrudan ses bağlantısı kurulamayabilir.</p></div>' +
      "</div>";
    ilanDinle();
  }

  function ilanCiz() {
    var k = $("#csIlanlar", root); if (!k) return;
    if (!ilanlar.length) { k.innerHTML = '<div class="cs-bos">Şu an açık masa yok. İlk masayı sen kur!</div>'; return; }
    k.innerHTML = ilanlar.map(function (x) {
      return '<button class="cs-satir" data-cs="ilan" data-kod="' + esc(x.kod) + '">' + avatar(x.ad, x.foto) + "<span><b>" + esc(x.ad) + "</b><small>🎲 Tavla · " + (x.kisi || 1) + "/" + MAKS_UYE + " kişi" + (x.durum === "oyunda" ? " · oyunda (izle)" : "") + '</small></span><span class="cs-sag">Katıl ›</span></button>';
    }).join("");
  }
  function ilanDinle() {
    baglan().then(function () {
      if (ekran !== "lobi") return;
      ilanBirak();
      ilanRef = kok.child("ilan").orderByChild("t").limitToLast(30);
      ilanRef.on("value", function (s) {
        var a = [], simdi = Date.now();
        s.forEach(function (c) {
          var v = c.val() || {};
          if (simdi - (v.t || 0) > 3 * 3600 * 1000 || !(v.kisi > 0)) { c.ref.remove().catch(function () {}); return; }
          a.push({ kod: c.key, ad: v.ad || "Oyuncu", foto: v.foto || "", kisi: v.kisi | 0, durum: v.durum || "bekliyor" });
        });
        ilanlar = a.reverse(); ilanCiz();
      }, function () { var k = $("#csIlanlar", root); if (k) k.innerHTML = '<div class="cs-bos">Açık masalar okunamadı. Sunucu kuralları güncellenmemiş olabilir.</div>'; });
    }).catch(function () { var k = $("#csIlanlar", root); if (k) k.innerHTML = '<div class="cs-bos">Çevrimiçi bağlantı kurulamadı. İnternetini kontrol et.</div>'; });
  }
  function ilanBirak() { if (ilanRef) { ilanRef.off(); ilanRef = null; } }

  // ---------------------------------------------------------------- oda işlemleri
  function odaKur(acik) {
    baglan().then(function () {
      var deneme = 0;
      (function dene() {
        var kod = kodUret(), ref = kok.child("oda/" + kod), oturum = kodUret() + kodUret();
        var uye = {}; uye[uid] = { ad: adim(), foto: fotom(), t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum, mik: false };
        ref.transaction(function (cur) {
          if (cur) return;
          return { kur: uid, oyun: "tavla", acik: !!acik, durum: "bekliyor", t: Date.now(), uye: uye, koltuk: { 0: uid } };
        }, function (err, ok) {
          if (err || !ok) { if (++deneme < 4 && !err) dene(); else toast(hataMetni(err)); return; }
          odaGir(kod, oturum);
        }, false);
      })();
    }).catch(function () { toast("Çevrimiçi bağlantı kurulamadı."); });
  }
  function hataMetni(err) {
    var m = String(err && (err.code || err.message) || "");
    if (/permission|PERMISSION/i.test(m)) return "Sunucu izni yok: Canlı Salon veritabanı kuralları henüz yayımlanmamış.";
    return "Bağlantı hatası, tekrar dene.";
  }
  function odayaKatil(kod) {
    kod = String(kod || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (kod.length !== 5) { toast("Oda kodu 5 karakter olmalı."); return; }
    baglan().then(function () {
      var ref = kok.child("oda/" + kod);
      ref.once("value").then(function (s) {
        var v = s.val();
        if (!v) { toast("Bu kodla bir oda bulunamadı."); return; }
        var uyeler = v.uye || {};
        var oturum = kodUret() + kodUret();
        if (!uyeler[uid] && Object.keys(uyeler).length >= MAKS_UYE) { toast("Oda dolu (en fazla " + MAKS_UYE + " kişi)."); return; }
        ref.child("uye/" + uid).set({ ad: adim(), foto: fotom(), t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum, mik: false }).then(function () {
          // boş koltuk varsa ve oyun başlamadıysa otur
          var ko = v.koltuk || {};
          var bosKoltuk = !ko[0] ? 0 : (!ko[1] && ko[0] !== uid ? 1 : -1);
          var p = Promise.resolve();
          if (bosKoltuk >= 0 && v.durum !== "oyunda" && ko[0] !== uid && ko[1] !== uid) {
            p = ref.child("koltuk/" + bosKoltuk).transaction(function (c) { return c ? undefined : uid; }).catch(function () {});
          }
          p.then(function () { odaGir(kod, oturum); });
        }).catch(function (e) { toast(hataMetni(e)); });
      }).catch(function (e) { toast(hataMetni(e)); });
    }).catch(function () { toast("Çevrimiçi bağlantı kurulamadı."); });
  }

  function odaGir(kod, oturum) {
    ilanBirak();
    var ref = kok.child("oda/" + kod);
    oda = { kod: kod, ref: ref, veri: null, oturum: oturum, mesajlar: [], dinle: [], sonMesajT: Date.now() - 1000, gelen: {} };
    ref.child("uye/" + uid).onDisconnect().remove();
    var cb = ref.on("value", function (s) {
      var v = s.val();
      if (!oda || oda.kod !== kod) return;
      if (!v || !v.uye || !v.uye[uid]) {
        if (oda.veri) { toast("Odadan ayrıldın ya da oda kapandı."); odaTemizle(); lobiCiz(); }
        return;
      }
      var ilk = !oda.veri;
      oda.veri = v;
      if (ilk) { sesMotor = new SesMotoru(ref, kod, oturum); odaCiz(); }
      sesMotor.uyeler(v.uye);
      odaGuncelle();
      ilanYaz();
    }, function (e) { toast(hataMetni(e)); odaTemizle(); lobiCiz(); });
    oda.dinle.push(function () { ref.off("value", cb); });
    var mq = ref.child("msg").orderByChild("t").limitToLast(30);
    var mcb = mq.on("child_added", function (s) { mesajGeldi(s.val() || {}); });
    oda.dinle.push(function () { mq.off("child_added", mcb); });
    yatayKilit();
  }
  function ilanYaz() {
    if (!oda || !oda.veri) return;
    var v = oda.veri;
    if (v.kur !== uid) return;
    var ir = kok.child("ilan/" + oda.kod);
    if (!v.acik) return;
    var kisi = Object.keys(v.uye || {}).length;
    var imza = kisi + "|" + v.durum;
    if (oda.ilanImza === imza) return;
    oda.ilanImza = imza;
    ir.set({ ad: adim(), foto: fotom(), oyun: "tavla", kisi: kisi, durum: v.durum || "bekliyor", t: firebase.database.ServerValue.TIMESTAMP }).catch(function () {});
    ir.onDisconnect().remove();
  }
  function odaTemizle() {
    if (!oda) return;
    oda.dinle.forEach(function (f) { try { f(); } catch (e) {} });
    if (sesMotor) { sesMotor.kapat(); sesMotor = null; }
    oda = null;
    if (root) root.classList.remove("cekmece-acik");
    if (tahta) { tahta.yok(); tahta = null; }
    yonSerbest();
  }
  function odadanCik() {
    if (!oda) return;
    var o = oda, v = o.veri || {}, ref = o.ref;
    var oyunda = v.durum === "oyunda" && v.tavla && T.normal(v.tavla).kazanan < 0;
    var benOyuncu = v.koltuk && (v.koltuk[0] === uid || v.koltuk[1] === uid);
    if (oyunda && benOyuncu && !o.cikisOnay) {
      o.cikisOnay = true; toast("Oyun sürüyor. Çıkmak için tekrar ✕ dokun (oyunu bırakırsın).");
      setTimeout(function () { if (oda === o) o.cikisOnay = false; }, 3500);
      return;
    }
    var kalan = Object.keys(v.uye || {}).filter(function (k) { return k !== uid; });
    var islem;
    if (!kalan.length) {
      islem = ref.remove().then(function () { return kok.child("ilan/" + o.kod).remove(); });
    } else {
      var up = {};
      up["uye/" + uid] = null;
      up["sig/" + uid] = null;
      if (v.kur === uid) up.kur = kalan[0];
      if (oyunda && benOyuncu) {
        var s = T.normal(v.tavla); s.kazanan = v.koltuk[0] === uid ? 1 : 0; s.terk = true; s.hamle++;
        up.tavla = s;
      } else if (v.durum !== "oyunda" && v.koltuk) {
        if (v.koltuk[0] === uid) up["koltuk/0"] = null;
        if (v.koltuk[1] === uid) up["koltuk/1"] = null;
      }
      // Ayrılmadan önce durum güncellenir, ardından üyelik silinir (kural: yalnız üyeler yazabilir).
      var uyeSil = {}; Object.keys(up).forEach(function (k) { if (k.indexOf("uye/") !== 0) uyeSil[k] = up[k]; });
      islem = ref.update(uyeSil).then(function () { return ref.child("uye/" + uid).remove(); });
      if (v.kur === uid) kok.child("ilan/" + o.kod).remove().catch(function () {});
    }
    try { ref.child("uye/" + uid).onDisconnect().cancel(); } catch (e) {}
    islem.catch(function () {});
    odaTemizle();
    lobiCiz();
  }

  // ---------------------------------------------------------------- oda görünümü
  function benimRengim(v) { v = v || (oda && oda.veri) || {}; var k = v.koltuk || {}; return k[0] === uid ? 0 : (k[1] === uid ? 1 : -1); }
  function odaCiz() {
    ekran = "oda";
    root.classList.remove("cekmece-acik");
    root.innerHTML = ust("Oda " + oda.kod, "CANLI TAVLA", '<div class="cs-eylemler" id="csEylemler"></div><div class="cs-mini" id="csMini"></div>' +
      '<button class="cs-ikon" data-cs="mik" id="csMikUst" aria-label="Mikrofon">🎤</button><button class="cs-ikon" data-cs="cekmece" id="csMenu" aria-label="Oyuncular ve sohbet">☰<i class="cs-nokta"></i></button>') +
      '<div class="cs-oda tam"><div class="cs-masa" id="csMasa"></div></div><div class="cs-perde" data-cs="cekmeceKapat"></div><div class="cs-cekmece">' +
      '<div class="cs-cekmece-ust"><b>Oyuncular · Sohbet</b><button class="cs-ikon" data-cs="cekmeceKapat" aria-label="Paneli kapat">›</button></div>' +
      '<div class="cs-uyeler" id="csUyeler"></div><div class="cs-ipucu" id="csSesBilgi"></div>' +
      '<div class="cs-kontrol"><button class="cs-buton" data-cs="mik" id="csMik">🎤 Mikrofon</button><button class="cs-buton" data-cs="hoparlor" id="csHop">🔊 Ses açık</button><button class="cs-buton" data-cs="paylas">📤 Davet</button></div>' +
      '<div class="cs-sohbet"><div class="cs-mesajlar" id="csMesajlar"></div><div class="cs-hizli">' + HIZLI.map(function (h) { return '<button data-cs="hizli">' + esc(h) + "</button>"; }).join("") + '</div>' +
      '<div class="cs-yaz"><input id="csMesaj" maxlength="120" placeholder="Mesaj yaz…" autocomplete="off"><button data-cs="gonder" aria-label="Gönder">➤</button></div></div>' +
      "</div>";
    oda.mesajlar.forEach(mesajSatiri);
    tahta = new TahtaCizici($("#csMasa", root), tahtaTik);
    odaGuncelle();
  }
  function odaGuncelle() {
    if (!oda || !oda.veri || ekran !== "oda") return;
    var v = oda.veri, uyeler = v.uye || {}, ko = v.koltuk || {};
    var s = v.tavla ? T.normal(v.tavla) : null;
    var uk = $("#csUyeler", root);
    if (uk) {
      var sirali = Object.keys(uyeler).sort(function (a, b) {
        var ra = ko[0] === a ? 0 : ko[1] === a ? 1 : 2, rb = ko[0] === b ? 0 : ko[1] === b ? 1 : 2;
        return ra - rb || (uyeler[a].t || 0) - (uyeler[b].t || 0);
      });
      var eski = {}; uk.querySelectorAll(".cs-uye").forEach(function (e) { eski[e.dataset.uid] = e; });
      var html = sirali.map(function (k) {
        var u = uyeler[k] || {}, renk = ko[0] === k ? 0 : ko[1] === k ? 1 : -1;
        var rol = renk === 0 ? '<span class="cs-tas b0"></span>Beyaz' : renk === 1 ? '<span class="cs-tas b1"></span>Kırmızı' : "👀 İzleyici";
        if (v.kur === k) rol += " · 👑";
        var sirada = s && s.kazanan < 0 && v.durum === "oyunda" && renk === s.sira;
        var sag = k === uid ? '<span class="cs-mik">' + (u.mik ? "🎙️" : "🔇") + "</span>"
          : '<button class="cs-uyeses" data-cs="sustur" data-uid="' + esc(k) + '" aria-label="Bu kişinin sesini kapat">' + (sesMotor && sesMotor.susturuldu(k) ? "🔈" : (u.mik ? "🎙️" : "🔇")) + "</button>";
        var sd = k === uid || !sesMotor ? "" : sesMotor.durum(k);
        var sdYazi = sd === "bagli" ? "✅ Ses bağlı" : sd === "baglaniyor" ? "🔗 Ses bağlanıyor…" : sd === "yok" ? "⚠️ Ses bağlanamadı" : "";
        return '<div class="cs-uye' + (sirada ? " sirada" : "") + '" data-uid="' + esc(k) + '">' + avatar(u.ad, u.foto) + '<span style="min-width:0"><b>' + esc(u.ad || "Oyuncu") + (k === uid ? " (sen)" : "") + "</b><small>" + rol + "</small>" + (sdYazi ? '<small class="cs-ses-durum ' + sd + '">' + sdYazi + "</small>" : "") + "</span>" + sag + "</div>";
      }).join("");
      if (uk.dataset.html !== html) {
        uk.dataset.html = html; uk.innerHTML = html;
        // açık balonlar yeniden çizimde kaybolmasın
        Object.keys(eski).forEach(function (k) { var b = eski[k].querySelector(".cs-balon"), y = uk.querySelector('.cs-uye[data-uid="' + k + '"]'); if (b && y) y.appendChild(b); });
        if (sesMotor) sesMotor.konusmaGoster();
      }
    }
    var mb = $("#csMik", root); if (mb && sesMotor) { mb.classList.toggle("mik-acik", sesMotor.mikAcik()); mb.textContent = sesMotor.mikAcik() ? "🎙️ Mik açık" : "🎤 Mik kapalı"; }
    var mu = $("#csMikUst", root); if (mu && sesMotor) { mu.classList.toggle("mik-acik", sesMotor.mikAcik()); mu.textContent = sesMotor.mikAcik() ? "🎙️" : "🎤"; }
    var mini = $("#csMini", root);
    if (mini) {
      var mh = Object.keys(uyeler).filter(function (k) { return k !== uid; }).map(function (k) {
        var u = uyeler[k] || {}, sd = sesMotor ? sesMotor.durum(k) : "";
        return '<span class="m" data-uid="' + esc(k) + '" title="' + esc(u.ad || "") + '">' + avatar(u.ad, u.foto) + '<i class="' + sd + '"></i></span>';
      }).join("");
      if (mini.dataset.html !== mh) { mini.dataset.html = mh; mini.innerHTML = mh; if (sesMotor) sesMotor.konusmaGoster(); }
    }
    var sb = $("#csSesBilgi", root);
    if (sb && sesMotor) sb.textContent = sesMotor.aktarimVar() ? "Ses: aktarım sunucusu etkin (mobil ağlarda da bağlanır)." : "Ses: doğrudan bağlantı. Bazı mobil operatör ağlarında ses bağlanamayabilir; Wi-Fi ile deneyin.";
    var hb = $("#csHop", root); if (hb && sesMotor) hb.textContent = sesMotor.hoparlor ? "🔊 Hoparlör" : "🔈 Sessiz";
    masaKatmani(v, s);
    if (tahta) tahta.ciz(s, benimRengim(v), s && v.durum === "oyunda" ? oyunEtkilesimi(s, benimRengim(v)) : null);
  }

  function masaKatmani(v, s) {
    var m = $("#csMasa", root); if (!m) return;
    var k = m.querySelector(".cs-katman"); if (!k) { k = document.createElement("div"); k.className = "cs-katman"; m.appendChild(k); }
    var html = "", ko = v.koltuk || {}, ben = benimRengim(v), uyeler = v.uye || {};
    var ad = function (i) { return ko[i] && uyeler[ko[i]] ? uyeler[ko[i]].ad : "?"; };
    if (v.durum !== "oyunda" || !s) {
      var hazir = ko[0] && ko[1] && uyeler[ko[0]] && uyeler[ko[1]];
      html = '<div class="cs-bekle" style="background:#030a1acc;border-radius:18px"><div style="font-size:13px;font-weight:800;letter-spacing:2px;color:#9fc3ff">ODA KODU</div><div class="cs-kodkutu">' + esc(oda.kod) + "</div>" +
        "<p>" + (hazir ? "İki oyuncu hazır: <b>" + esc(ad(0)) + "</b> (Beyaz) ve <b>" + esc(ad(1)) + "</b> (Kırmızı)." : "Arkadaşın ARENA'da <b>Oyun Masası → Canlı Salon → Kodla Katıl</b> bölümüne bu kodu yazsın.") + "</p>" +
        '<div class="cs-izgara" style="width:min(100%,360px)">' +
        (ben < 0 && (!ko[0] || !ko[1]) ? '<button class="cs-buton yesil genis" data-cs="otur">🪑 Masaya otur</button>' : "") +
        '<button class="cs-buton mor" data-cs="paylas">📤 Kodu paylaş</button>' +
        (hazir && v.kur === uid ? '<button class="cs-buton altin" data-cs="baslat">▶ Başlat</button>' : '<button class="cs-buton" disabled>' + (hazir ? "Kurucu başlatacak…" : "Rakip bekleniyor…") + "</button>") +
        "</div></div>";
    } else if (s.kazanan >= 0) {
      var kazanan = ad(s.kazanan), benKazandim = ben === s.kazanan;
      html = '<div class="cs-sonuc"><div><div class="kupa">' + (benKazandim ? "🏆" : (ben < 0 ? "🎲" : "🤝")) + "</div><h3>" + (benKazandim ? "Kazandın!" : esc(kazanan) + " kazandı") + "</h3><p style=\"margin:0;color:#c9dbff\">" +
        (s.terk ? "Rakip masadan ayrıldı." : (s.mars ? "MARS! Rakip hiç taş toplayamadı (2 puan)." : "Tüm taşlar toplandı.")) + "</p>" +
        '<div class="cs-izgara">' + (ben >= 0 && uyeler[ko[0]] && uyeler[ko[1]] ? '<button class="cs-buton altin" data-cs="rovans">🔁 Rövanş</button>' : "") + '<button class="cs-buton" data-cs="kapat">Odadan çık</button></div></div></div>';
    } else if (ben === s.sira) {
      var g = T.gecerli(s);
      if (!s.zar) html = '<div class="cs-eylem"><button class="cs-buton altin" data-cs="zar">🎲 Zar At</button></div>';
      else if (!g.length) html = '<div class="cs-eylem"><button class="cs-buton yesil" data-cs="bitir">✓ Sırayı Ver</button>' + (oda.turBasi && oda.turBasi.hamle !== s.hamle ? '<button class="cs-buton" data-cs="geri">↶ Geri Al</button>' : "") + "</div>";
      else if (oda.turBasi && oda.turBasi.hamle !== s.hamle) html = '<div class="cs-eylem"><button class="cs-buton" data-cs="geri">↶ Geri Al</button></div>';
    }
    var panel = "";
    if (v.durum === "oyunda" && s && s.kazanan < 0) { panel = durumHtml(s, ben, ben >= 0 ? ad(1 - ben) : "") + html; html = ""; }
    katmanYaz(k, html); katmanYaz($("#csEylemler", root), panel);
    // Hamlesi olmayan oyuncu için otomatik pas
    if (s && v.durum === "oyunda" && s.kazanan < 0 && ben === s.sira && s.zar && T.gecerli(s).length === 0 && (!oda.turBasi || oda.turBasi.hamle === s.hamle)) {
      if (oda.otoPas !== s.hamle) {
        oda.otoPas = s.hamle;
        toast("Oynanabilecek hamle yok, sıra rakibe geçiyor.");
        setTimeout(function () { if (oda && oda.veri && T.normal(oda.veri.tavla).hamle === s.hamle) tavlaIslem("bitir"); }, 1700);
      }
    }
  }
  function katmanYaz(el, html) { if (el && el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } }
  function durumHtml(s, ben, rakipAd) {
    if (!s || s.kazanan >= 0) return "";
    var m, benimSiram = s.sira === ben;
    if (benimSiram) m = !s.zar ? "🎲 Sıra sende · zar at" : (T.gecerli(s).length ? "Taşını seç, yeşil noktaya oyna (" + s.kalan.join(" · ") + ")" : "Hamlen bitti · sırayı ver");
    else m = (ben < 0 ? (s.sira === 0 ? "Beyaz" : "Kırmızı") : esc(rakipAd || "Rakip")) + (s.zar ? " oynuyor…" : " zar atacak…");
    return '<div class="cs-durum' + (benimSiram ? " ben" : "") + '">' + m + "</div>";
  }
  function oyunEtkilesimi(s, ben) {
    if (s.kazanan >= 0 || ben !== s.sira || !s.zar) return { gecerli: [] };
    return { gecerli: T.gecerli(s) };
  }

  // Tavla durumunu çakışmasız güncelle (transaction): yalnız sıradaki oyuncu, en güncel durum üzerinden.
  function tavlaIslem(tur, hamle) {
    if (!oda || !oda.veri) return;
    var ben = benimRengim(), beklenen = T.normal(oda.veri.tavla);
    if (!beklenen || ben !== beklenen.sira) return;
    var geriDurum = oda.turBasi;
    oda.ref.child("tavla").transaction(function (cur) {
      var s = T.normal(cur);
      if (!s || s.kazanan >= 0 || s.sira !== ben) return;
      if (s.hamle !== beklenen.hamle) return;
      if (tur === "zar") { if (s.zar) return; return T.zarAt(s, zar(), zar()); }
      if (tur === "hamle") {
        var m = T.gecerli(s).find(function (x) { return x.from === hamle.from && x.to === hamle.to && x.die === hamle.die; });
        if (!m) return;
        return T.uygula(s, m);
      }
      if (tur === "geri") { if (!geriDurum) return; var g = T.kopya(geriDurum); g.hamle = s.hamle + 1; return g; }
      if (tur === "bitir") { if (!s.zar || T.gecerli(s).length) return; return T.siraGec(s); }
    }, function (err, ok, snap) {
      if (err) { toast(hataMetni(err)); return; }
      if (!ok) return;
      var s = T.normal(snap.val());
      if (tur === "zar") { oda.turBasi = T.kopya(s); ses("zar"); titret(15); }
      if (tur === "bitir") oda.turBasi = null;
      if (tur === "geri") oda.turBasi = T.kopya(s);
    }, false);
  }
  function tahtaTik(m) {
    if (bot) { botHamle(m); return; }
    tavlaIslem("hamle", m);
  }

  // ---------------------------------------------------------------- sohbet
  function mesajGonder(m) {
    m = String(m || "").trim().slice(0, 120);
    if (!m || !oda) return;
    if (Date.now() - (oda.sonGonder || 0) < 700) return;
    oda.sonGonder = Date.now();
    oda.ref.child("msg").push({ u: uid, ad: adim(), m: m, t: firebase.database.ServerValue.TIMESTAMP }).catch(function (e) { toast(hataMetni(e)); });
  }
  function mesajGeldi(v) {
    if (!oda || !v.m) return;
    oda.mesajlar.push(v); if (oda.mesajlar.length > 40) oda.mesajlar.shift();
    mesajSatiri(v);
    if ((v.t || 0) > oda.sonMesajT) {
      var kart = root.querySelector('.cs-uye[data-uid="' + (window.CSS && CSS.escape ? CSS.escape(v.u || "") : v.u) + '"]');
      if (kart) { var e = kart.querySelector(".cs-balon"); if (e) e.remove(); var b = document.createElement("div"); b.className = "cs-balon"; b.textContent = v.m; kart.appendChild(b); setTimeout(function () { b.remove(); }, 3300); }
      var masa = $("#csMasa", root);
      if (masa && !cekmeceAcik() && v.u !== uid) {
        var eskiT = masa.querySelector(".cs-sohbet-toast"); if (eskiT) eskiT.remove();
        var t = document.createElement("div"); t.className = "cs-sohbet-toast"; t.textContent = (v.ad || "Oyuncu") + ": " + v.m; masa.appendChild(t);
        setTimeout(function () { t.remove(); }, 3300);
        var n = $("#csMenu .cs-nokta", root); if (n) n.classList.add("var");
      }
      if (v.u !== uid) ses("tik");
    }
  }
  function mesajSatiri(v) {
    var k = $("#csMesajlar", root); if (!k) return;
    var d = document.createElement("div");
    d.innerHTML = "<b>" + esc(v.ad || "Oyuncu") + ":</b> " + esc(v.m);
    k.appendChild(d);
    while (k.children.length > 40) k.firstChild.remove();
    k.scrollTop = k.scrollHeight;
  }
  function paylas() {
    if (!oda) return;
    var metin = "ARENA Canlı Salon'da tavla masam hazır! Oyun Masası → Canlı Salon → Kodla Katıl: " + oda.kod;
    try { if (navigator.share) { navigator.share({ title: "ARENA Tavla", text: metin }).catch(function () {}); return; } } catch (e) {}
    try { navigator.clipboard.writeText(metin).then(function () { toast("Davet metni kopyalandı: " + oda.kod); }, function () { toast("Oda kodu: " + oda.kod); }); } catch (e) { toast("Oda kodu: " + oda.kod); }
  }

  // ---------------------------------------------------------------- bota karşı
  function botBaslat() {
    if (tahta) { tahta.yok(); tahta = null; }
    bot = { s: T.yeniOyun(), dusun: false };
    yatayKilit();
    botCiz();
  }
  function botCiz() {
    ekran = "bot";
    root.classList.remove("cekmece-acik");
    root.innerHTML = ust("Tavla · Bota Karşı", "ANTRENMAN", '<div class="cs-eylemler" id="csEylemler"></div>') + '<div class="cs-oda tam"><div class="cs-masa" id="csMasa"></div></div>';
    tahta = new TahtaCizici($("#csMasa", root), tahtaTik);
    botGuncelle();
  }
  function botGuncelle() {
    if (!bot || !tahta) return;
    var s = bot.s, m = $("#csMasa", root);
    tahta.ciz(s, 0, bot.dusun ? { gecerli: [] } : oyunEtkilesimi(s, 0), { 0: adim(), 1: "ARENA Bot" });
    var k = m.querySelector(".cs-katman"); if (!k) { k = document.createElement("div"); k.className = "cs-katman"; m.appendChild(k); }
    var html = "";
    if (s.kazanan >= 0) html = '<div class="cs-sonuc"><div><div class="kupa">' + (s.kazanan === 0 ? "🏆" : "🤖") + "</div><h3>" + (s.kazanan === 0 ? "Kazandın!" : "Bot kazandı") + '</h3><p style="margin:0;color:#c9dbff">' + (s.mars ? "MARS! (2 puan)" : "Tüm taşlar toplandı.") + '</p><div class="cs-izgara"><button class="cs-buton altin" data-cs="botYeni">🔁 Yeni oyun</button><button class="cs-buton" data-cs="kapat">Salona dön</button></div></div></div>';
    else if (s.sira === 0 && !bot.dusun) {
      if (!s.zar) html = '<div class="cs-eylem"><button class="cs-buton altin" data-cs="botZar">🎲 Zar At</button></div>';
      else if (!T.gecerli(s).length) html = '<div class="cs-eylem"><button class="cs-buton yesil" data-cs="botBitir">✓ Sırayı Ver</button>' + (bot.turBasi && bot.turBasi.hamle !== s.hamle ? '<button class="cs-buton" data-cs="botGeri">↶ Geri Al</button>' : "") + "</div>";
      else if (bot.turBasi && bot.turBasi.hamle !== s.hamle) html = '<div class="cs-eylem"><button class="cs-buton" data-cs="botGeri">↶ Geri Al</button></div>';
    }
    var panel = "";
    if (s.kazanan < 0) { panel = durumHtml(s, 0, "ARENA Bot") + html; html = ""; }
    katmanYaz(k, html); katmanYaz($("#csEylemler", root), panel);
    if (s.sira === 0 && s.zar && !T.gecerli(s).length && s.kazanan < 0 && (!bot.turBasi || bot.turBasi.hamle === s.hamle) && bot.otoPas !== s.hamle) {
      bot.otoPas = s.hamle; toast("Oynanabilecek hamle yok."); setTimeout(function () { if (bot && bot.s.hamle === s.hamle) botSiraVer(); }, 1500);
    }
  }
  function botHamle(m) {
    var s = bot.s;
    if (s.sira !== 0 || bot.dusun) return;
    var g = T.gecerli(s).find(function (x) { return x.from === m.from && x.to === m.to && x.die === m.die; });
    if (!g) return;
    bot.s = T.uygula(s, g); botGuncelle();
  }
  function botSiraVer() {
    bot.s = T.siraGec(bot.s); bot.turBasi = null; bot.dusun = true; botGuncelle();
    var o = bot;
    setTimeout(function () {
      if (bot !== o) return;
      bot.s = T.zarAt(bot.s, zar(), zar()); ses("zar"); botGuncelle();
      var dizi = T.botDizisi(bot.s), i = 0;
      (function adim2() {
        if (bot !== o) return;
        if (i < dizi.length) { bot.s = T.uygula(bot.s, dizi[i++]); botGuncelle(); setTimeout(adim2, 520); return; }
        setTimeout(function () {
          if (bot !== o) return;
          if (bot.s.kazanan < 0) bot.s = T.siraGec(bot.s);
          bot.dusun = false; botGuncelle();
        }, dizi.length ? 450 : 1300);
      })();
    }, 650);
  }

  // ---------------------------------------------------------------- tıklamalar
  function tikla(e) {
    var b = e.target.closest("[data-cs]"); if (!b || !root.contains(b)) return;
    var a = b.dataset.cs;
    if (actx && actx.state === "suspended") actx.resume();
    if (a === "kapat") kapat();
    else if (a === "kur") odaKur(false);
    else if (a === "kurAcik") odaKur(true);
    else if (a === "katil") odayaKatil(($("#csKod", root) || {}).value);
    else if (a === "ilan") odayaKatil(b.dataset.kod);
    else if (a === "bot") botBaslat();
    else if (a === "botZar") { bot.s = T.zarAt(bot.s, zar(), zar()); bot.turBasi = T.kopya(bot.s); ses("zar"); botGuncelle(); }
    else if (a === "botGeri") { if (bot.turBasi) { bot.s = T.kopya(bot.turBasi); bot.s.hamle += 1; bot.turBasi = T.kopya(bot.s); botGuncelle(); } }
    else if (a === "botBitir") botSiraVer();
    else if (a === "botYeni") { bot = { s: T.yeniOyun(), dusun: false }; botGuncelle(); }
    else if (a === "paylas") paylas();
    else if (a === "otur") {
      var ko = (oda.veri && oda.veri.koltuk) || {}, i = !ko[0] ? 0 : 1;
      oda.ref.child("koltuk/" + i).transaction(function (c) { return c ? undefined : uid; }).catch(function (er) { toast(hataMetni(er)); });
    }
    else if (a === "baslat" || a === "rovans") {
      var v = oda.veri, ko2 = v.koltuk || {};
      var s0 = T.yeniOyun();
      if (a === "rovans" && v.tavla) { var eski = T.normal(v.tavla); s0.sira = eski.kazanan === 0 ? 1 : 0; s0.hamle = eski.hamle + 1; }
      if (!(ko2[0] && ko2[1])) { toast("İki oyuncu gerekli."); return; }
      oda.turBasi = null;
      oda.ref.update({ tavla: s0, durum: "oyunda" }).then(function () { mesajGonder(a === "rovans" ? "Rövanş başladı! 🔁" : "Oyun başladı! 🎲"); }).catch(function (er) { toast(hataMetni(er)); });
    }
    else if (a === "zar") tavlaIslem("zar");
    else if (a === "geri") tavlaIslem("geri");
    else if (a === "bitir") tavlaIslem("bitir");
    else if (a === "mik") { if (sesMotor) sesMotor.mikDegistir().then(odaGuncelle); }
    else if (a === "hoparlor") { if (sesMotor) { sesMotor.hoparlorDegistir(); odaGuncelle(); } }
    else if (a === "sustur") { if (sesMotor) { sesMotor.susturDegistir(b.dataset.uid); var uk = $("#csUyeler", root); if (uk) uk.dataset.html = ""; odaGuncelle(); } }
    else if (a === "hizli") mesajGonder(b.textContent);
    else if (a === "cekmece") cekmece(!cekmeceAcik());
    else if (a === "cekmeceKapat") cekmece(false);
    else if (a === "gonder") { var inp = $("#csMesaj", root); if (inp) { mesajGonder(inp.value); inp.value = ""; } }
  }

  // ================================================================ TAHTA ÇİZİCİ (yüksek çözünürlüklü canvas)
  // Mantıksal boyut 1000×680; cihaz piksel oranıyla (DPR, en fazla 3) keskin çizilir.
  function TahtaCizici(kap, hamleCb) {
    var W = 1000, H = 680, cv = document.createElement("canvas"), cx = cv.getContext("2d");
    cv.setAttribute("aria-label", "Tavla tahtası");
    kap.appendChild(cv);
    var F = 26, TRAY = 70, BARW = 58, IW = W - 2 * F - TRAY - BARW, PW = IW / 12, PH = (H - 2 * F) * 0.41, R = Math.min(PW * 0.46, 29);
    var X0 = F, Y0 = F, YB = H - F;
    var durum = null, ben = 0, etk = null, isimler = null, secili = null, anim = null, raf = 0, oncekiHamle = -1, oncekiDurum = null, olcek = 1;
    var arka = null;  // statik zemin önbelleği

    function goruntu(i) { return ben === 1 ? 23 - i : i; }   // benim evim hep sağ altta
    function noktaX(gi) { // gi: görüntü indeksi 0..23
      var col = gi < 12 ? 11 - gi : gi - 12;   // alt sıra sağdan sola, üst sıra soldan sağa
      var x = X0 + col * PW + (col >= 6 ? BARW : 0);
      return x + PW / 2;
    }
    function altta(gi) { return gi < 12; }
    function tasKonum(i, k, adet) { // i: gerçek nokta, k: yığındaki sıra
      var gi = goruntu(i), x = noktaX(gi), alan = H / 2 - Y0 - 36;
      var dy = adet > 1 ? Math.min(2 * R, (alan - 2 * R) / (adet - 1)) : 2 * R;
      var y = altta(gi) ? YB - R - k * dy : Y0 + R + k * dy;
      return { x: x, y: y };
    }
    function barKonum(p, k) { // p: oyuncu; benim kırıklarım alt yarıda değil üst yarıda gösterilir (girişe yakın)
      var x = X0 + 6 * PW + BARW / 2, ustte = (p === ben);
      return { x: x, y: ustte ? H / 2 - R - 12 - k * (R * 1.5) : H / 2 + R + 12 + k * (R * 1.5) };
    }
    function disKonum(p, k) {
      var x = W - F - TRAY / 2 + F / 2, altKisim = p === ben;
      var h = 11;
      return { x: x, y: altKisim ? YB - 14 - k * h : Y0 + 14 + k * h };
    }
    function boyutla() {
      var r = kap.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var s = Math.min(r.width / W, r.height / H);
      var cw = Math.floor(W * s), ch = Math.floor(H * s), dpr = Math.min(3, window.devicePixelRatio || 1);
      olcek = s;
      cv.style.width = cw + "px"; cv.style.height = ch + "px";
      if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
        cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); arka = null;
      }
      cx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
      cizim();
    }
    var ro = null;
    try { ro = new ResizeObserver(function () { boyutla(); }); ro.observe(kap); } catch (e) { window.addEventListener("resize", boyutla); }

    function yuvarlak(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function zemin() {
      // Zemin, ayrı bir canvas'a bir kez çizilir; her karede kopyalanır (GPU dostu).
      var o = document.createElement("canvas"); o.width = cv.width; o.height = cv.height;
      var c = o.getContext("2d"); c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
      // ahşap çerçeve
      var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#5a2d14"); g.addColorStop(0.5, "#3a1c0c"); g.addColorStop(1, "#24110a");
      yuvarlak(c, 0, 0, W, H, 26); c.fillStyle = g; c.fill();
      c.save(); c.clip(); c.globalAlpha = 0.12;
      for (var i = 0; i < 70; i++) { c.strokeStyle = i % 2 ? "#d89a5c" : "#1a0904"; c.lineWidth = 0.6 + (i % 5) * 0.4; c.beginPath(); var yy = (i * 9.7) % H; c.moveTo(0, yy); c.bezierCurveTo(W * 0.3, yy + 8 * Math.sin(i), W * 0.7, yy - 9 * Math.cos(i * 1.3), W, yy + 4); c.stroke(); }
      c.restore();
      // altın iç çizgi
      c.strokeStyle = "#d6a83d"; c.lineWidth = 2.5; yuvarlak(c, F - 7, F - 7, W - 2 * F + 14, H - 2 * F + 14, 12); c.stroke();
      // deri oyun alanları
      function alan(x, w) {
        var gg = c.createRadialGradient(x + w / 2, H / 2, 20, x + w / 2, H / 2, w);
        gg.addColorStop(0, "#f1dcb4"); gg.addColorStop(1, "#c9a774");
        c.fillStyle = gg; c.fillRect(x, Y0, w, H - 2 * F);
        c.save(); c.globalAlpha = 0.05; for (var k = 0; k < 900; k++) { c.fillStyle = k % 2 ? "#000" : "#fff"; c.fillRect(x + ((k * 73) % w), Y0 + ((k * 131) % (H - 2 * F)), 1.5, 1.5); } c.restore();
        c.strokeStyle = "#8a5a2b"; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.strokeRect(x + 5, Y0 + 5, w - 10, H - 2 * F - 10); c.setLineDash([]);
      }
      alan(X0, 6 * PW); alan(X0 + 6 * PW + BARW, 6 * PW);
      // orta bar
      var bg = c.createLinearGradient(X0 + 6 * PW, 0, X0 + 6 * PW + BARW, 0); bg.addColorStop(0, "#2a1309"); bg.addColorStop(0.5, "#6b3518"); bg.addColorStop(1, "#2a1309");
      c.fillStyle = bg; c.fillRect(X0 + 6 * PW, Y0 - 7, BARW, H - 2 * F + 14);
      // toplama tepsisi
      var tx = W - F - TRAY + 8;
      var tg = c.createLinearGradient(tx, 0, tx + TRAY - 8, 0); tg.addColorStop(0, "#1a0b05"); tg.addColorStop(1, "#3a1c0c");
      c.fillStyle = tg; yuvarlak(c, tx, Y0, TRAY - 8 + F / 2 - 4, H / 2 - Y0 - 8, 10); c.fill(); yuvarlak(c, tx, H / 2 + 8, TRAY - 8 + F / 2 - 4, H / 2 - Y0 - 8, 10); c.fill();
      // üçgenler
      for (var gi = 0; gi < 24; gi++) {
        var x = noktaX(gi), alt = altta(gi), tip = alt ? YB - PH : Y0 + PH, taban = alt ? YB : Y0;
        var koyu = gi % 2 === 0;
        var tri = c.createLinearGradient(0, taban, 0, tip);
        if (koyu) { tri.addColorStop(0, "#8e1b2b"); tri.addColorStop(1, "#c23a4b"); } else { tri.addColorStop(0, "#14284a"); tri.addColorStop(1, "#2f5b93"); }
        c.beginPath(); c.moveTo(x - PW / 2 + 3, taban); c.lineTo(x + PW / 2 - 3, taban); c.lineTo(x, tip); c.closePath();
        c.fillStyle = tri; c.fill();
        c.strokeStyle = "#f1d58a66"; c.lineWidth = 1.2; c.stroke();
      }
      // nokta numaraları (oyuncunun bakış açısından 1-24)
      c.font = "700 13px system-ui,sans-serif"; c.textAlign = "center"; c.fillStyle = "#f1d58acc";
      for (var gj = 0; gj < 24; gj++) { var nx = noktaX(gj); c.fillText(String(gj + 1), nx, altta(gj) ? H - 8 : 18); }
      return o;
    }
    function tas(c, x, y, p, vurgu) {
      var g = c.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R);
      if (p === 0) { g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#f2e8d0"); g.addColorStop(1, "#bda57a"); }
      else { g.addColorStop(0, "#ff7a86"); g.addColorStop(0.5, "#b61f33"); g.addColorStop(1, "#5a0a16"); }
      c.save();
      c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 7; c.shadowOffsetY = 3;
      c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fillStyle = g; c.fill();
      c.restore();
      c.lineWidth = 2; c.strokeStyle = p === 0 ? "#9c8458" : "#3d0610"; c.stroke();
      c.beginPath(); c.arc(x, y, R * 0.62, 0, Math.PI * 2); c.strokeStyle = p === 0 ? "#c9b58a" : "#ff9aa5aa"; c.lineWidth = 1.6; c.stroke();
      c.beginPath(); c.arc(x, y, R * 0.3, 0, Math.PI * 2); c.strokeStyle = p === 0 ? "#d9c8a0" : "#ff9aa566"; c.lineWidth = 1; c.stroke();
      if (vurgu) { c.beginPath(); c.arc(x, y, R + 4, 0, Math.PI * 2); c.strokeStyle = vurgu; c.lineWidth = 4; c.shadowColor = vurgu; c.shadowBlur = 12; c.stroke(); c.shadowBlur = 0; }
    }
    function zarCiz(c, x, y, v, soluk, renk) {
      var s = 54;
      c.save(); c.globalAlpha = soluk ? 0.35 : 1;
      c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 10; c.shadowOffsetY = 4;
      var g = c.createLinearGradient(x, y, x + s, y + s);
      if (renk === 1) { g.addColorStop(0, "#d23447"); g.addColorStop(1, "#7a0f1e"); } else { g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#dcd3c0"); }
      yuvarlak(c, x, y, s, s, 11); c.fillStyle = g; c.fill(); c.shadowBlur = 0; c.shadowOffsetY = 0;
      c.strokeStyle = renk === 1 ? "#4a0610" : "#a8987a"; c.lineWidth = 1.5; c.stroke();
      var pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v] || [];
      c.fillStyle = renk === 1 ? "#fff" : "#1b1b22";
      pips.forEach(function (q) { c.beginPath(); c.arc(x + s / 2 + q[0] * 14, y + s / 2 + q[1] * 14, 5.2, 0, Math.PI * 2); c.fill(); });
      c.restore();
    }
    function hedefKonum(to, p) {
      if (to === T.DIS) return disKonum(p, durum.off[p]);
      var adet = Math.abs(durum.n[to]);
      return tasKonum(to, Math.min(adet, 14), adet + 1);
    }
    function cizim() {
      if (!cv.width) return;
      cx.setTransform(1, 0, 0, 1, 0, 0);
      if (!arka) arka = zemin();
      cx.drawImage(arka, 0, 0);
      cx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
      if (!durum) return;
      var s = durum, g = (etk && etk.gecerli) || [];
      var kaynaklar = {}; g.forEach(function (m) { kaynaklar[m.from] = 1; });
      var hedefler = secili == null ? [] : g.filter(function (m) { return m.from === secili; });
      var gizle = anim ? anim.gizle : null;
      // son hamle izi
      if (s.son && s.son.to >= 0 && !anim) {
        var gi0 = goruntu(s.son.to), x0 = noktaX(gi0), alt0 = altta(gi0);
        cx.fillStyle = "rgba(255,210,94,.16)"; cx.beginPath(); cx.moveTo(x0 - PW / 2 + 3, alt0 ? YB : Y0); cx.lineTo(x0 + PW / 2 - 3, alt0 ? YB : Y0); cx.lineTo(x0, alt0 ? YB - PH : Y0 + PH); cx.closePath(); cx.fill();
      }
      // hedef noktaları
      hedefler.forEach(function (m) {
        if (m.to === T.DIS) {
          var tx = W - F - TRAY + 8;
          cx.save(); cx.strokeStyle = "#5dffa8"; cx.lineWidth = 4; cx.shadowColor = "#5dffa8"; cx.shadowBlur = 16; yuvarlak(cx, tx, H / 2 + 8, TRAY - 8 + F / 2 - 4, H / 2 - Y0 - 8, 10); cx.stroke(); cx.restore();
          return;
        }
        var gi = goruntu(m.to), x = noktaX(gi), alt = altta(gi);
        cx.save(); cx.fillStyle = "rgba(93,255,168,.28)"; cx.strokeStyle = "#5dffa8"; cx.lineWidth = 3; cx.shadowColor = "#5dffa8"; cx.shadowBlur = 14;
        cx.beginPath(); cx.moveTo(x - PW / 2 + 3, alt ? YB : Y0); cx.lineTo(x + PW / 2 - 3, alt ? YB : Y0); cx.lineTo(x, alt ? YB - PH : Y0 + PH); cx.closePath(); cx.fill(); cx.stroke(); cx.restore();
        var hk = hedefKonum(m.to, s.sira);
        cx.save(); cx.globalAlpha = 0.45; tas(cx, hk.x, hk.y, s.sira); cx.restore();
      });
      // taşlar
      for (var i = 0; i < 24; i++) {
        var v = s.n[i]; if (!v) continue;
        var p = v > 0 ? 0 : 1, adet = Math.abs(v);
        var gorunen = adet - (gizle && gizle.yer === i ? 1 : 0);
        for (var k = 0; k < gorunen; k++) {
          var q = tasKonum(i, k, gorunen), son = k === gorunen - 1;
          var vurgu = son && kaynaklar[i] ? (secili === i ? "#ffd25e" : "#ffd25e88") : null;
          tas(cx, q.x, q.y, p, vurgu);
        }
        if (gorunen > 4) {
          var qq = tasKonum(i, gorunen - 1, gorunen);
          cx.font = "900 18px system-ui,sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillStyle = p === 0 ? "#3b2a10" : "#fff"; cx.fillText(String(gorunen), qq.x, qq.y + 1); cx.textBaseline = "alphabetic";
        }
      }
      // bar
      [0, 1].forEach(function (p) {
        var adet = s.bar[p] - (gizle && gizle.yer === "bar" + p ? 1 : 0);
        for (var k = 0; k < adet; k++) { var b = barKonum(p, Math.min(k, 3)); tas(cx, b.x, b.y, p, k === adet - 1 && kaynaklar[T.BAR] && p === s.sira ? (secili === T.BAR ? "#ffd25e" : "#ffd25e88") : null); }
        if (adet > 1) { var bb = barKonum(p, Math.min(adet - 1, 3)); cx.font = "900 16px system-ui"; cx.textAlign = "center"; cx.fillStyle = p ? "#fff" : "#3b2a10"; cx.fillText(String(adet), bb.x, bb.y + 6); }
      });
      // toplanan taşlar (yandan görünüm)
      [0, 1].forEach(function (p) {
        var adet = s.off[p] - (gizle && gizle.yer === "off" + p ? 1 : 0);
        for (var k = 0; k < adet; k++) {
          var d = disKonum(p, k), w = TRAY - 22;
          var gg = cx.createLinearGradient(d.x - w / 2, 0, d.x + w / 2, 0);
          if (p === 0) { gg.addColorStop(0, "#bda57a"); gg.addColorStop(0.5, "#fffaf0"); gg.addColorStop(1, "#bda57a"); } else { gg.addColorStop(0, "#5a0a16"); gg.addColorStop(0.5, "#d23447"); gg.addColorStop(1, "#5a0a16"); }
          cx.fillStyle = gg; yuvarlak(cx, d.x - w / 2, d.y - 4.5, w, 9, 4); cx.fill();
        }
      });
      // hareket animasyonu
      if (anim) { tas(cx, anim.x, anim.y, anim.p); }
      // zarlar
      if (s.zar && s.kazanan < 0) {
        var sagda = s.sira === ben, bx = sagda ? X0 + 6 * PW + BARW + 3 * PW : X0 + 3 * PW, kal = s.kalan.slice();
        var gosterilecek = s.zar[0] === s.zar[1] ? [s.zar[0], s.zar[0], s.zar[0], s.zar[0]] : s.zar.slice();
        var toplam = gosterilecek.length, bas = bx - (toplam * 62 - 8) / 2;
        gosterilecek.forEach(function (d, j) {
          var idx = kal.indexOf(d), kullanildi = idx < 0; if (!kullanildi) kal.splice(idx, 1);
          zarCiz(cx, bas + j * 62, H / 2 - 27, d, kullanildi, s.sira);
        });
      }
      // pip sayıları: orta barda, rakip üstte, ben altta
      [[1 - ben, H * 0.1], [ben, H * 0.9]].forEach(function (q) {
        var bx2 = X0 + 6 * PW + 4, w2 = BARW - 8;
        cx.fillStyle = "#0b1730e6"; yuvarlak(cx, bx2, q[1] - 22, w2, 44, 9); cx.fill();
        cx.strokeStyle = q[0] === s.sira && s.kazanan < 0 ? "#ffd25e" : "#d6a83d66"; cx.lineWidth = 2; cx.stroke();
        cx.textAlign = "center"; cx.fillStyle = "#9fc3ff"; cx.font = "800 10px system-ui,sans-serif"; cx.fillText("PİP", bx2 + w2 / 2, q[1] - 6);
        cx.fillStyle = "#fff"; cx.font = "900 17px system-ui,sans-serif"; cx.fillText(String(T.pip(s, q[0])), bx2 + w2 / 2, q[1] + 13);
      });
    }
    function animBaslat(eski, yeni) {
      var m = yeni.son; if (!m || m.p == null) return false;
      var p = m.p, from, to;
      if (m.from === T.BAR) from = barKonum(p, Math.max(0, eski.bar[p] - 1));
      else { var ea = Math.abs(eski.n[m.from]); from = tasKonum(m.from, ea - 1, ea); }
      var gizle;
      if (m.to === T.DIS) { to = disKonum(p, yeni.off[p] - 1); gizle = { yer: "off" + p }; }
      else { var ya = Math.abs(yeni.n[m.to]); to = tasKonum(m.to, ya - 1, ya); gizle = { yer: m.to }; }
      var t0 = performance.now(), sure = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 260;
      anim = { x: from.x, y: from.y, p: p, gizle: gizle };
      cancelAnimationFrame(raf);
      (function kare(t) {
        var u = Math.min(1, (t - t0) / sure), e = 1 - Math.pow(1 - u, 3), yay = Math.sin(Math.PI * u) * 40;
        anim.x = from.x + (to.x - from.x) * e; anim.y = from.y + (to.y - from.y) * e - yay;
        cizim();
        if (u < 1) raf = requestAnimationFrame(kare); else { anim = null; cizim(); ses(m.hit ? "kir" : "tas"); if (m.hit) titret(30); }
      })(t0);
      return true;
    }
    function nokta(ev) {
      var r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
      if (x > W - F - TRAY) return { tur: "dis" };
      var bx = X0 + 6 * PW;
      if (x >= bx && x <= bx + BARW) return { tur: "bar" };
      var col; if (x < bx) col = Math.floor((x - X0) / PW); else col = 6 + Math.floor((x - bx - BARW) / PW);
      if (col < 0 || col > 11) return null;
      var gi = y > H / 2 ? 11 - col : 12 + col;
      return { tur: "nokta", i: ben === 1 ? 23 - gi : gi };
    }
    cv.addEventListener("pointerdown", function (ev) {
      if (!durum || !etk || !etk.gecerli || !etk.gecerli.length || anim) return;
      var h = nokta(ev); if (!h) return;
      var g = etk.gecerli;
      var src = h.tur === "bar" ? T.BAR : (h.tur === "nokta" ? h.i : null);
      if (secili != null) {
        var hedef = h.tur === "dis" ? T.DIS : (h.tur === "nokta" ? h.i : null);
        var ms = g.filter(function (m) { return m.from === secili && m.to === hedef; });
        if (ms.length) {
          // aynı hedefe birden çok zar gidiyorsa büyük zarı değil, eşleşen tek zarı kullan
          var m = ms[0]; secili = null; hamleCb({ from: m.from, to: m.to, die: m.die }); return;
        }
      }
      if (g.some(function (m) { return m.from === src; })) {
        secili = secili === src ? null : src; ses("tik");
        // Tek hedef varsa ve aynı taşa ikinci kez dokunulduysa doğrudan oyna
        cizim(); return;
      }
      if (s0bar()) { secili = T.BAR; cizim(); return; }
      secili = null; cizim();
    });
    function s0bar() { return durum && durum.bar[durum.sira] > 0 && etk.gecerli.some(function (m) { return m.from === T.BAR; }); }
    // çift dokunuş: seçili taşın tek bir hedefi varsa oyna
    cv.addEventListener("dblclick", function () {
      if (secili == null || !etk) return;
      var ms = etk.gecerli.filter(function (m) { return m.from === secili; });
      var hedefler = {}; ms.forEach(function (m) { hedefler[m.to] = m; });
      var k = Object.keys(hedefler); if (k.length === 1) { var m = hedefler[k[0]]; secili = null; hamleCb({ from: m.from, to: m.to, die: m.die }); }
    });

    this.ciz = function (s, benRenk, etkilesim, adlar) {
      var eski = oncekiDurum;
      ben = benRenk < 0 ? 0 : benRenk;
      etk = etkilesim; isimler = adlar || (oda && oda.veri ? (function () { var ko = oda.veri.koltuk || {}, u = oda.veri.uye || {}; return { 0: ko[0] && u[ko[0]] ? u[ko[0]].ad : "Beyaz", 1: ko[1] && u[ko[1]] ? u[ko[1]].ad : "Kırmızı" }; })() : null);
      if (s && secili != null && !(etk && etk.gecerli && etk.gecerli.some(function (m) { return m.from === secili; }))) secili = null;
      if (s && s.zar && etk && etk.gecerli && s.bar[s.sira] > 0 && etk.gecerli.some(function (m) { return m.from === T.BAR; })) secili = T.BAR;
      durum = s;
      var yeniHamle = s ? s.hamle : -1;
      if (s && eski && yeniHamle === oncekiHamle + 1 && s.son && s.son.p != null && JSON.stringify(eski.n) !== JSON.stringify(s.n)) { oncekiHamle = yeniHamle; oncekiDurum = T.kopya(s); if (animBaslat(eski, s)) return; }
      if (s && eski && s.zar && !eski.zar) ses("zar");
      oncekiHamle = yeniHamle; oncekiDurum = s ? T.kopya(s) : null;
      if (!cv.width) boyutla(); else cizim();
    };
    this.yok = function () { cancelAnimationFrame(raf); try { if (ro) ro.disconnect(); } catch (e) {} cv.remove(); };
    requestAnimationFrame(boyutla);
  }

  // ---------------------------------------------------------------- ses altyapısı yardımcıları
  // TURN (aktarım) sunucusu bilgileri ARENA Cloudflare Worker'ından kısa ömürlü olarak alınır.
  // Worker'da TURN anahtarı yoksa boş liste döner ve yalnız STUN ile doğrudan bağlantı denenir.
  var TURN_URL = "https://arena-bildirim.fatihkoc7.workers.dev/turn", iceOnbellek = null;
  function iceAl() {
    if (window.ARENA_ICE && window.ARENA_ICE.length) return Promise.resolve(window.ARENA_ICE);
    if (iceOnbellek && Date.now() - iceOnbellek.t < 2 * 3600 * 1000) return Promise.resolve(iceOnbellek.ice);
    var zaman = new Promise(function (ok) { setTimeout(function () { ok([]); }, 6000); });
    var istek = Promise.resolve().then(function () { return firebase.auth().currentUser.getIdToken(); }).then(function (tk) {
      return fetch(TURN_URL, { method: "POST", headers: { "Authorization": "Bearer " + tk, "Content-Type": "application/json" }, body: "{}" });
    }).then(function (r) { return r.ok ? r.json() : { iceServers: [] }; }).then(function (d) {
      var ice = Array.isArray(d && d.iceServers) ? d.iceServers : (d && d.iceServers ? [d.iceServers] : []);
      ice = ice.filter(function (x) { return x && x.urls; });
      iceOnbellek = { t: Date.now(), ice: ice };
      return ice;
    }).catch(function () { return []; });
    return Promise.race([istek, zaman]);
  }
  // Android: WebView sesli görüşme sesini ahizeye (kulak hoparlörü) yönlendirebilir; ARENA eklentisiyle
  // iletişim modunu açıp sesi ana hoparlöre veririz (kulaklık takılıysa kulaklıkta kalır). Web'de sessizce geçer.
  function androidSes(acik) {
    try {
      var C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
      var p = (C.Plugins && C.Plugins.ArenaSes) || (typeof C.registerPlugin === "function" ? C.registerPlugin("ArenaSes") : null);
      if (p && p.iletisim) p.iletisim({ acik: !!acik }).catch(function () {});
    } catch (e) {}
  }

  // ================================================================ SES MOTORU (WebRTC mesh)
  // Sinyal yolu: oda/<kod>/sig/<alıcı>/<gönderen>/<push> = { o: gönderenOturum, h: hedefOturum, d?: sdp, c?: aday }
  // "Mükemmel müzakere" (perfect negotiation) deseni: kibar taraf = uid'i büyük olan.
  function SesMotoru(odaRef, kod, oturum) {
    var self = this, esler = {}, uyeler = {}, yerel = null, mik = false, analiz = {}, ctx = null, tik = 0;
    this.hoparlor = true;
    var sustur = {};
    var STUN = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
    var ICE = STUN, aktarim = false, hazir = false, bekleyen = [], kapandi = false;
    var sesKutu = document.createElement("div"); sesKutu.style.display = "none"; (root || document.body).appendChild(sesKutu);
    androidSes(true);
    iceAl().then(function (ek) {
      if (kapandi) return;
      aktarim = ek.some(function (x) { return [].concat(x.urls).some(function (u) { return /^turns?:/.test(u); }); });
      ICE = ek.concat(STUN); hazir = true;
      bekleyen.splice(0).forEach(function (f) { f(); });
      esleriKur();
      if (oda) odaGuncelle();
    });
    var sigRef = odaRef.child("sig/" + uid);
    var gonderenler = {};
    var sigCb = sigRef.on("child_added", function (fs) {
      var from = fs.key; if (gonderenler[from]) return;
      var r = fs.ref, cb = r.on("child_added", function (ms) {
        ms.ref.remove().catch(function () {});
        var v = ms.val();
        if (hazir) isle(from, v); else bekleyen.push(function () { isle(from, v); });
      });
      gonderenler[from] = function () { r.off("child_added", cb); };
    });
    function durumDegisti() { if (oda && !kapandi) odaGuncelle(); }
    function gonder(to, veri) {
      var e = esler[to]; if (!e) return;
      veri.o = oturum; veri.h = e.oturum;
      odaRef.child("sig/" + to + "/" + uid).push(veri).catch(function () {});
    }
    function esOlustur(to, onunOturumu) {
      var pc;
      try { pc = new RTCPeerConnection({ iceServers: ICE }); } catch (e) { return null; }
      var e = { pc: pc, oturum: onunOturumu, kibar: uid > to, teklifte: false, yoksay: false, ses: null, kuyruk: [] };
      esler[to] = e;
      if (!e.kibar) { var tr = pc.addTransceiver("audio", { direction: "sendrecv" }); if (yerel) tr.sender.replaceTrack(yerel.getAudioTracks()[0]).catch(function () {}); }
      pc.onnegotiationneeded = function () {
        e.teklifte = true;
        pc.setLocalDescription().then(function () { gonder(to, { d: JSON.stringify(pc.localDescription) }); }).catch(function () {}).then(function () { e.teklifte = false; });
      };
      pc.onicecandidate = function (ev) { if (ev.candidate) gonder(to, { c: JSON.stringify(ev.candidate) }); };
      pc.ontrack = function (ev) {
        var st = ev.streams && ev.streams[0] ? ev.streams[0] : new MediaStream([ev.track]);
        if (!e.ses) { e.ses = document.createElement("audio"); e.ses.autoplay = true; e.ses.setAttribute("playsinline", ""); sesKutu.appendChild(e.ses); }
        e.ses.srcObject = st; e.ses.muted = !self.hoparlor || !!sustur[to];
        var p = e.ses.play(); if (p && p.catch) p.catch(function () {});
        analizEkle(to, st);
      };
      pc.onconnectionstatechange = function () {
        var st = pc.connectionState;
        if (st === "connected") { e.basarisiz = 0; androidSes(true); if (e.ses) { var pp = e.ses.play(); if (pp && pp.catch) pp.catch(function () {}); } }
        if (st === "failed") { e.basarisiz = (e.basarisiz || 0) + 1; if (e.basarisiz <= 2) { try { pc.restartIce(); } catch (er) {} } }
        if (st === "disconnected") { clearTimeout(e.kopT); e.kopT = setTimeout(function () { if (pc.connectionState === "disconnected") { try { pc.restartIce(); } catch (er) {} } }, 5000); }
        durumDegisti();
      };
      pc.oniceconnectionstatechange = durumDegisti;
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
      if (!m || m.h !== oturum) return;
      var u = uyeler[from]; if (!u || u.oturum !== m.o) return;
      var e = esler[from];
      if (!e || e.oturum !== m.o) { esKapat(from); e = esOlustur(from, m.o); if (!e) return; }
      var pc = e.pc;
      if (m.d) {
        var d = JSON.parse(m.d);
        var carpisma = d.type === "offer" && (e.teklifte || pc.signalingState !== "stable");
        e.yoksay = !e.kibar && carpisma;
        if (e.yoksay) return;
        pc.setRemoteDescription(d).then(function () {
          e.kuyruk.splice(0).forEach(function (c) { pc.addIceCandidate(c).catch(function () {}); });
          if (d.type === "offer") {
            pc.getTransceivers().forEach(function (t) { if (t.receiver.track && t.receiver.track.kind === "audio") { try { t.direction = "sendrecv"; } catch (er) {} if (yerel) t.sender.replaceTrack(yerel.getAudioTracks()[0]).catch(function () {}); } });
            return pc.setLocalDescription().then(function () { gonder(from, { d: JSON.stringify(pc.localDescription) }); });
          }
        }).catch(function () {});
      } else if (m.c) {
        var c = JSON.parse(m.c);
        if (!pc.remoteDescription) { e.kuyruk.push(c); return; }
        pc.addIceCandidate(c).catch(function () {});
      }
    }
    function analizEkle(k, st) {
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        var src = ctx.createMediaStreamSource(st), an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
        analiz[k] = { an: an, buf: new Uint8Array(an.fftSize), son: 0 };
        if (!tik) tik = setInterval(olc, 150);
      } catch (e) {}
    }
    function olc() {
      var degisti = false, simdi = Date.now();
      Object.keys(analiz).forEach(function (k) {
        var a = analiz[k], top = 0; a.an.getByteTimeDomainData(a.buf);
        for (var i = 0; i < a.buf.length; i++) { var v = (a.buf[i] - 128) / 128; top += v * v; }
        var rms = Math.sqrt(top / a.buf.length), konusuyor = rms > 0.035 && !(k === uid && !mik);
        if (konusuyor) a.son = simdi;
        var durum2 = simdi - a.son < 350;
        if (durum2 !== a.durum) { a.durum = durum2; degisti = true; }
      });
      if (degisti) self.konusmaGoster();
    }
    this.konusmaGoster = function () {
      if (!root) return;
      root.querySelectorAll(".cs-uye, .cs-mini .m").forEach(function (el) { var a = analiz[el.dataset.uid]; el.classList.toggle("konusuyor", !!(a && a.durum)); });
    };
    // Üye listesi değiştikçe eşleri kur/kapat
    this.uyeler = function (u) {
      uyeler = u || {};
      Object.keys(esler).forEach(function (k) { if (!uyeler[k] || uyeler[k].oturum !== esler[k].oturum) esKapat(k); });
      esleriKur();
    };
    function esleriKur() {
      if (!hazir) return;
      Object.keys(uyeler).forEach(function (k) {
        if (k === uid || esler[k]) return;
        // Bağlantıyı kibar olmayan (uid'i küçük olan) taraf başlatır; diğeri teklif gelince kurar.
        if (uid < k) esOlustur(k, uyeler[k].oturum);
      });
    };
    this.mikAcik = function () { return mik; };
    this.aktarimVar = function () { return aktarim; };
    // "bagli" | "baglaniyor" | "yok" (bağlanamadı)
    this.durum = function (k) {
      var e = esler[k]; if (!e) return hazir ? "baglaniyor" : "baglaniyor";
      var c = e.pc.connectionState || e.pc.iceConnectionState;
      if (c === "connected" || c === "completed") return "bagli";
      if (c === "failed" || (c === "disconnected" && e.basarisiz)) return "yok";
      return "baglaniyor";
    };
    this.tani = function () { var o = {}; Object.keys(esler).forEach(function (k) { o[k] = esler[k].pc.connectionState; }); return { mik: mik, esler: o }; };
    this.mikDegistir = function () {
      if (mik) {
        mik = false; if (yerel) yerel.getAudioTracks().forEach(function (t) { t.enabled = false; });
        return odaRef.child("uye/" + uid + "/mik").set(false).catch(function () {});
      }
      var al = yerel ? Promise.resolve(yerel) : (navigator.mediaDevices && navigator.mediaDevices.getUserMedia
        ? navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
        : Promise.reject(new Error("desteklenmiyor")));
      return al.then(function (st) {
        yerel = st; mik = true;
        st.getAudioTracks().forEach(function (t) { t.enabled = true; });
        Object.keys(esler).forEach(function (k) {
          esler[k].pc.getTransceivers().forEach(function (t) {
            if (t.receiver.track && t.receiver.track.kind === "audio") {
              if (t.direction !== "sendrecv") { try { t.direction = "sendrecv"; } catch (er) {} }
              t.sender.replaceTrack(st.getAudioTracks()[0]).catch(function () {});
            }
          });
        });
        if (!analiz[uid]) analizEkle(uid, st);
        androidSes(true);
        return odaRef.child("uye/" + uid + "/mik").set(true).catch(function () {});
      }).catch(function (e) {
        toast(/NotAllowed|Permission/i.test(String(e && (e.name || e.message))) ? "Mikrofon izni verilmedi. Ayarlardan ARENA'ya mikrofon izni ver." : "Mikrofon açılamadı.");
      });
    };
    this.hoparlorDegistir = function () {
      self.hoparlor = !self.hoparlor;
      Object.keys(esler).forEach(function (k) { if (esler[k].ses) esler[k].ses.muted = !self.hoparlor || !!sustur[k]; });
      try { if (ctx && ctx.state === "suspended") ctx.resume(); } catch (e) {}
    };
    this.susturuldu = function (k) { return !!sustur[k]; };
    this.susturDegistir = function (k) { sustur[k] = !sustur[k]; var e = esler[k]; if (e && e.ses) e.ses.muted = !self.hoparlor || sustur[k]; };
    this.gorunurluk = function (gorunur) {
      // Uygulama arka plana alınınca mikrofonu sustur, geri gelince eski durumuna döndür.
      if (yerel) yerel.getAudioTracks().forEach(function (t) { t.enabled = gorunur && mik; });
    };
    this.kapat = function () {
      kapandi = true; androidSes(false);
      try { sesKutu.remove(); } catch (e) {}
      sigRef.off("child_added", sigCb); Object.keys(gonderenler).forEach(function (k) { gonderenler[k](); });
      Object.keys(esler).forEach(esKapat);
      if (yerel) yerel.getTracks().forEach(function (t) { t.stop(); });
      yerel = null; mik = false;
      clearInterval(tik); tik = 0;
      try { if (ctx) ctx.close(); } catch (e) {}
    };
  }

  // Ana sayfaya "Canlı Salon" afişi: kategori listesinin hemen altına eklenir (menu.js yeniden çizse de korunur).
  function afisEkle() {
    var home = document.getElementById("arenaHubHome");
    if (!home || home.querySelector(".cs-afis")) return !!home;
    if (!document.getElementById("arenaSalonAfisCss")) {
      var st = document.createElement("style"); st.id = "arenaSalonAfisCss";
      st.textContent = "#arenaHubHome .cs-afis{position:relative!important;display:flex!important;height:auto!important;min-height:86px!important;max-height:none!important;box-sizing:border-box;cursor:pointer;align-items:center;gap:12px;width:100%;margin:12px 0 4px!important;padding:14px 16px!important;border-radius:20px;border:1px solid #e0b04a;color:#fff;text-align:left;overflow:hidden;background:radial-gradient(80% 140% at 100% 0,#9a3de0aa 0,transparent 60%),linear-gradient(135deg,#123a7a,#0a1838 60%,#1d0b3b);box-shadow:0 10px 26px #000a,inset 0 0 0 1px #ffffff18;font-family:system-ui,sans-serif}" +
        ".cs-afis .i{width:52px;height:52px;flex-shrink:0;border-radius:16px;display:grid;place-items:center;font-size:28px;background:linear-gradient(145deg,#f7d46b,#b37a14);box-shadow:0 4px 12px #0009,inset 0 1px #fff8}" +
        ".cs-afis b{display:block;font:900 18px/1.15 Georgia,serif;color:#ffe08a}.cs-afis small{display:block;margin-top:3px;font-size:12.5px;color:#cfe0ff;line-height:1.35}" +
        ".cs-afis .canli{position:absolute;top:9px;right:12px;font:900 10px/1 system-ui;letter-spacing:1px;color:#fff;background:#d6283f;padding:4px 7px;border-radius:999px;box-shadow:0 0 10px #ff3b5588}" +
        ".cs-afis .ok{margin-left:auto;font-size:24px;color:#ffe08a}";
      document.head.appendChild(st);
    }
    var b = document.createElement("div");
    b.className = "cs-afis"; b.setAttribute("role", "button"); b.tabIndex = 0;
    b.innerHTML = '<span class="i">🎙️</span><span><b>Canlı Salon · Tavla</b><small>Arkadaşınla farklı şehirlerden aynı masada, sesli sohbetle oyna</small></span><span class="canli">CANLI</span><span class="ok">›</span>';
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); ac(); });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ac(); } });
    var hedef = home.querySelector(".ar-categories") || home.querySelector(".ar-daily");
    if (hedef) home.insertBefore(b, hedef); else home.appendChild(b);
    return true;
  }
  (function afisBekle(n) { if (!afisEkle() && n < 40) setTimeout(function () { afisBekle(n + 1); }, 250); })(0);

  window.ArenaCanliSalon = {
    ac: ac, kapat: kapat, acikMi: function () { return !!(root && root.classList.contains("ac")); },
    // Salt okunur tanılama (test ve destek için): oyun durumu ve ses bağlantı durumları
    tani: function () { return { kod: oda && oda.kod, s: bot ? bot.s : (oda && oda.veri && oda.veri.tavla ? T.normal(oda.veri.tavla) : null), ses: sesMotor ? sesMotor.tani() : null }; }
  };
})();
