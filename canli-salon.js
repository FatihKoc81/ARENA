// canli-salon.js — ARENA Canlı Salon: farklı şehirlerdeki oyuncuların aynı odada, yazılı sohbetle
// birlikte oynadığı çevrimiçi masa. İlk oyun: Tavla (2 oyuncu + 2 izleyici).
//
// Altyapı:
//  - Oda / oyun durumu / sohbet: Firebase Realtime Database  apps/<APP>/salon/...
//  - Tavla kuralları: tavla-motor.js (window.TavlaMotor)
(function () {
  "use strict";
  if (window.ArenaCanliSalon) return;
  var T = window.TavlaMotor;
  var APP = window.ARENA_APP || "arena";
  var MAKS_UYE = 4;
  var KOD_HARF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var HIZLI = window.ArenaHazirMesaj ? window.ArenaHazirMesaj.SALON : ["Selam 👋", "Bol şans 🍀", "Güzel hamle 👏", "Hadi bakalım 😄", "Şansa bak 🎲", "Tebrikler 🏆"];
  // Yalnızca hazır mesajlar (Play kullanıcı içeriği kuralı); serbest yazı kapalı, eski sürümlerden gelen serbest metin gösterilmez.
  function hazirMi(m) { return window.ArenaHazirMesaj ? window.ArenaHazirMesaj.gecerli(m) : HIZLI.indexOf(String(m || "").trim()) >= 0 || m === "Rövanş başladı! 🔁" || m === "Oyun başladı! 🎲"; }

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
  function fotom() { try { var u = firebase.auth().currentUser; if (!u) return ""; if (u.photoURL) return u.photoURL; var g = (u.providerData || []).filter(function (p) { return p && p.photoURL; })[0]; return (g && g.photoURL) || ""; } catch (e) { return ""; } }
  function renkAd(ad) { var h = 0; ad = String(ad || "?"); for (var i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) % 360; return "hsl(" + h + " 62% 42%)"; }
  function harfAvatar(ad) {
    ad = String(ad || "?").trim() || "?";
    var h = 0; for (var i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) % 360;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="hsl(' + h + ',62%,42%)"/>' +
      '<text x="50" y="50" dy=".35em" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="52" fill="#fff">' +
      esc(ad.charAt(0).toLocaleUpperCase("tr-TR")) + "</text></svg>";
    return "url(" + JSON.stringify("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)) + ")";
  }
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
  function yonSerbest() { /* ana sayfa dikey sabit */ var p = yonEklenti(); try { if (p && p.lock) { p.lock({ orientation: "portrait" }).catch(function () {}); return; } } catch (e) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("portrait").catch(function () {}); } catch (e) {} }

  // Tam ekran (sahip 2 Aralık: "yatay olsun, tam ekran olsun")
  function tamEkran(ac) { try { var de = document.documentElement; if (ac) { if (!document.fullscreenElement && de.requestFullscreen) de.requestFullscreen({ navigationUI: "hide" }).catch(function () {}); } else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); } catch (e) {} }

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
    ".cs-ikon{position:relative}.cs-ikon .cs-nokta{position:absolute;top:5px;right:5px;width:10px;height:10px;border-radius:50%;background:#ff3b55;box-shadow:0 0 8px #ff3b55;display:none}.cs-ikon .cs-nokta.var{display:block}",
    ".cs-cekmece{position:absolute;top:0;right:0;bottom:0;z-index:8;width:min(380px,92vw);display:flex;flex-direction:column;gap:8px;padding:calc(env(safe-area-inset-top) + 10px) max(10px,env(safe-area-inset-right)) calc(env(safe-area-inset-bottom) + 10px) 12px;background:linear-gradient(180deg,#0d2149f7,#061230fa);border-left:1px solid #2f5a9a;box-shadow:-18px 0 40px #000b;transform:translateX(105%);transition:transform .22s ease;min-height:0}",
    "#arenaSalon.cekmece-acik .cs-cekmece{transform:none}",
    ".cs-perde{position:absolute;inset:0;z-index:7;background:#0006;display:none}#arenaSalon.cekmece-acik .cs-perde{display:block}",
    ".cs-cekmece-ust{display:flex;align-items:center;gap:8px}.cs-cekmece-ust b{flex:1;font:900 18px Georgia,serif;color:#ffe08a}",
    ".cs-sohbet-toast{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:3;max-width:80%;padding:7px 14px;border-radius:999px;background:#ffffffeb;color:#14213d;font-weight:800;font-size:13.5px;box-shadow:0 8px 18px #000a;pointer-events:none;animation:csBalon 3.2s forwards;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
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
    ".cs-uye.sirada{border-color:#ffd25e;box-shadow:0 0 0 1px #ffd25e66,0 0 14px #ffd25e33}",
    ".cs-uye b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".cs-uye small{display:block;font-size:11px;color:#a9c3ea;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".cs-uye .cs-tas{width:12px;height:12px;border-radius:50%;display:inline-block;vertical-align:-1px;margin-right:4px;box-shadow:inset 0 -2px 3px #0006}",
    ".cs-uye .cs-tas.b0{background:radial-gradient(circle at 35% 30%,#fffef6,#d9c9a3)}.cs-uye .cs-tas.b1{background:radial-gradient(circle at 35% 30%,#e0505e,#6e0f1c)}",
    ".cs-balon{position:absolute;left:8px;right:8px;bottom:calc(100% + 4px);z-index:3;padding:6px 9px;border-radius:12px;background:#fff;color:#14213d;font-size:12.5px;font-weight:800;box-shadow:0 6px 14px #0009;animation:csBalon 3.2s forwards;pointer-events:none}",
    "@keyframes csBalon{0%{opacity:0;transform:translateY(6px)}8%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}",
    ".cs-kontrol{display:flex;gap:6px}",
    ".cs-kontrol .cs-buton{flex:1;min-height:46px;padding:6px;font-size:13px}",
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
    "@media (prefers-reduced-motion:reduce){.cs-balon{animation-duration:.01s;animation-delay:3s}.cs-buton{transition:none}}",
    // ---- onaylı görsel sahne (lobi + masa)
    "#arenaSalon{padding:0;background:#050b18}",
    ".cs-arka{position:absolute;inset:-40px;background-size:cover;background-position:center;filter:blur(22px) brightness(.45) saturate(1.2);pointer-events:none}",
    ".cs-cerceve{position:absolute;top:env(safe-area-inset-top);bottom:env(safe-area-inset-bottom);left:env(safe-area-inset-left);right:env(safe-area-inset-right);overflow:hidden}",
    ".cs-cerceve.tam{inset:0}",
    ".cs-sahne{position:absolute;left:0;top:0;transform-origin:0 0;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}",
    ".cs-zemin{position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;-webkit-user-drag:none}",
    ".cs-hs{position:absolute;z-index:2;background:transparent;border:0;padding:0;margin:0;outline:none;transition:background-color .12s,box-shadow .12s}",
    ".cs-hs:active{background:rgba(255,255,255,.13);box-shadow:0 0 22px rgba(255,214,110,.35)}",
    ".cs-hs:focus-visible{box-shadow:0 0 0 4px #ffd25e}",
    ".cs-gizli{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    ".cs-y{position:absolute;z-index:1;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#fff}",
    ".cs-kod{position:absolute;z-index:2;left:1180px;top:657px;width:272px;height:66px;border:0;background:transparent;outline:none;text-align:center;font:600 46px/66px system-ui,-apple-system,Roboto,sans-serif;letter-spacing:17px;padding-left:17px;color:#e8f4ff;text-transform:uppercase;text-shadow:0 0 10px #59b6ff,0 0 2px #fff;caret-color:#7fd0ff}",
    ".cs-kod::placeholder{color:#dfeeff;opacity:.92;text-shadow:0 0 10px #4aa8ff}",
    ".cs-kod:focus::placeholder{opacity:.35}",
    ".cs-ilan-alt{font-size:25px;font-weight:600;line-height:36px;color:#fff;text-shadow:0 1px 3px #000c}",
    // masa
    ".cs-tahta{position:absolute;z-index:1;left:" + (937.5 - 650 * 1.05) + "px;top:" + 92 + "px;width:" + 1310 * 1.05 + "px;height:" + 690 * 1.05 + "px}",
    ".cs-tahta canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}",
    ".cs-baslik{text-align:center;font:900 39px/46px Georgia,'Times New Roman',serif;letter-spacing:.3px;background:linear-gradient(180deg,#fff7c8 0,#ffe08a 45%,#d99a26 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #5a3a08) drop-shadow(0 0 6px #0008)}",
    ".cs-altbaslik{text-align:center;font:800 22px/28px system-ui,-apple-system,Roboto,sans-serif;letter-spacing:2.5px;color:#f3f6ff}",
    ".cs-para{text-align:center;font:800 46px/56px system-ui,-apple-system,Roboto,sans-serif;color:#fff;text-shadow:0 2px 4px #000}",
    ".cs-para.kucuk{font-size:40px}",
    ".cs-ad{text-align:center;font:800 31px/36px system-ui,-apple-system,Roboto,sans-serif;color:#f4f6fb;text-shadow:0 2px 4px #000}",
    ".cs-ad-alt{text-align:center;font:700 25px/30px system-ui,-apple-system,Roboto,sans-serif;color:#e9edf6;text-shadow:0 2px 4px #000}",
    ".cs-oyuncu-kart{position:absolute;z-index:1;width:196px;height:232px;box-sizing:border-box;border-radius:26px;border:5px solid transparent;pointer-events:none;background:linear-gradient(170deg,#0d1730,#03060f 62%) padding-box,linear-gradient(160deg,#fff3b0 0,#f5c542 22%,#b7781a 50%,#f9d667 74%,#a8680f 100%) border-box;box-shadow:0 0 0 1.5px #4a2c05,0 6px 14px #000c,inset 0 0 0 1.5px #ffe9a055}",
    ".cs-av-kat{position:absolute;z-index:1;width:104px;height:104px;box-sizing:border-box;border-radius:50%;background:#0a1226 center/cover no-repeat;display:none;pointer-events:none;border:3px solid #f2c552;box-shadow:0 0 0 1.5px #4a2c05,0 3px 8px #000a}",
    ".cs-kart-isik{position:absolute;z-index:1;width:196px;height:232px;box-sizing:border-box;border-radius:26px;border:3px solid #fff1a8;pointer-events:none;opacity:0;transition:opacity .25s;box-shadow:0 0 0 2px #ffcf3f,0 0 8px 1px #ffd25e99}",
    ".cs-kart-isik.var{opacity:1;animation:csParla 1.6s ease-in-out infinite}",
    "@keyframes csParla{50%{opacity:.6}}",
    // Atılan Zarlar paneli: sıra bendeyken sağda (görseldeki yeri), rakipteyken rakibin tarafında (sol kartın altı)
    ".cs-zp{position:absolute;z-index:2;left:1100.5px;top:337px;width:294px;height:170px;pointer-events:none;transform-origin:-163px -245px;transform:scale(1.05);transition:transform .38s cubic-bezier(.2,.8,.2,1)}",
    ".cs-zp.sol{transform:scale(1.05) translate(-625px,0)}",
    ".cs-zp .cs-hs{pointer-events:none}.cs-zp .cs-hs.nabiz{pointer-events:auto}",
    ".cs-zar{position:absolute;top:44px;width:80px;height:77px;background:radial-gradient(circle at 30% 25%,#fff 0,#f4efe4 55%,#d8cfbd 100%);border-radius:16px;box-shadow:inset 0 -4px 0 #0002,inset 0 2px 0 #fff,0 0 0 2px #b9ab8f,0 6px 10px #000a;transition:opacity .2s,transform .2s}",
    "#csZar1{left:50px}#csZar2{left:164px}",
    ".cs-zar svg{display:block;width:100%;height:100%;fill:#121218}",
    ".cs-zar.soluk{opacity:.45;transform:scale(.92)}",
    ".cs-zar-not{position:absolute;left:50%;top:128px;transform:translateX(-50%);white-space:nowrap;padding:0 12px;border-radius:12px;background:#0009;text-align:center;font:800 18px/26px system-ui,sans-serif;color:#ffe9a8;text-shadow:0 1px 2px #000}.cs-zar-not:empty{display:none}",
    ".cs-hs.nabiz{animation:csNabiz 1.3s ease-in-out infinite}",
    "@keyframes csNabiz{50%{box-shadow:0 0 30px 8px #ffd25e,inset 0 0 20px #ffd25e66}}",
    ".cs-oto .cs-oto-kat{position:absolute;inset:0;border-radius:inherit;background:url(assets/tavla/masa.webp) -1636px -603px/1870px 841px;opacity:0;transition:opacity .2s;filter:grayscale(1) brightness(.72)}",
    ".cs-oto.kapali .cs-oto-kat{opacity:1}",
    ".cs-oto-y{position:absolute;left:20px;right:20px;top:8px;text-align:center;font:900 38px/44px system-ui,-apple-system,Roboto,sans-serif;color:#f4fff4;text-shadow:0 2px 3px #000}",
    ".cs-oto.kapali .cs-oto-y{color:#d8dde6}",
    ".cs-hs.pasif{background:rgba(3,8,20,.45)}",
    ".cs-hs .cs-nokta{position:absolute;top:10px;right:10px;width:18px;height:18px;border-radius:50%;background:#ff3b55;box-shadow:0 0 10px #ff3b55;display:none}.cs-hs .cs-nokta.var{display:block}",
    ".cs-katman{position:absolute;inset:0;z-index:2;pointer-events:none}",
    ".cs-katman>*{pointer-events:auto}",
    ".cs-katman .cs-bekle{position:absolute;left:30px;right:30px;top:40px;bottom:40px;border-radius:24px;background:#030a1ad9;gap:16px;padding:22px;justify-content:safe center;overflow-y:auto;scrollbar-width:none}",
    ".cs-katman .cs-bekle p{font-size:24px;max-width:30em}",
    ".cs-katman .cs-kodkutu{font-size:54px;padding:8px 16px 8px 26px}",
    ".cs-katman .cs-bekle p{font-size:20px;line-height:1.4}",
    ".cs-katman .cs-bekle .cs-izgara{width:min(100%,780px)!important;grid-template-columns:repeat(3,minmax(0,1fr))}",
    ".cs-katman .cs-bekle .cs-buton{min-height:62px;font-size:21px;padding:8px 10px}",
    ".cs-katman .cs-buton{min-height:70px;font-size:24px;border-radius:22px}",
    ".cs-katman .cs-sonuc{border-radius:24px}",
    ".cs-katman .cs-sonuc>div{width:520px;padding:30px;border-radius:30px}",
    ".cs-katman .cs-sonuc h3{font-size:40px}.cs-katman .cs-sonuc .kupa{font-size:80px}.cs-katman .cs-sonuc p{font-size:22px}",
    ".cs-eylem-yuz{position:absolute;left:646px;top:310px;width:440px;display:flex;justify-content:center}",
    ".cs-eylem-yuz .cs-buton{min-width:300px;min-height:84px;font-size:30px;box-shadow:0 10px 30px #000c,0 0 24px #ffd25e88}",
    ".cs-tahta .cs-sohbet-toast{font-size:22px;padding:10px 22px;top:12px}",
    // pencere
    ".cs-pano-perde{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:#020611b3;padding:12px}",
    ".cs-pano{width:min(440px,94vw);max-height:92%;display:flex;flex-direction:column;border-radius:22px;border:2px solid #e0b24a;background:linear-gradient(160deg,#16336c,#0a1634 70%);box-shadow:0 20px 50px #000,inset 0 0 0 1px #ffffff14;overflow:hidden}",
    ".cs-pano-ust{display:flex;align-items:center;gap:8px;padding:12px 12px 8px 18px}.cs-pano-ust b{flex:1;font:900 22px Georgia,serif;color:#ffe08a}",
    ".cs-pano-ust .cs-ikon{width:40px;height:40px}",
    ".cs-pano-govde{padding:4px 16px 16px;overflow:auto}",
    ".cs-ayar{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #284f88}.cs-ayar span{flex:1;font-weight:800;font-size:15px}.cs-ayar small{display:block;font-weight:600;font-size:12px;color:#a9c3ea;margin-top:3px}",
    ".cs-ayar b{color:#ffe08a;font-size:15px;white-space:nowrap}",
    ".cs-secim{min-width:92px;height:40px;border-radius:999px;border:1px solid #5f7fb0;background:#0b1d3d;font-weight:900;font-size:14px}.cs-secim.acik{border-color:#5ef0ae;background:linear-gradient(145deg,#15a56c,#0a6844)}"
  ].join("\n");

  // ---------------------------------------------------------------- durum
  var root = null, ekran = "lobi";
  var db = null, kok = null, uid = null;
  var oda = null;          // { kod, ref, veri, dinleyiciler:[], oturum }
  var bot = null;          // bota karşı yerel oyun: { s }
  var ilanlar = [], ilanRef = null;
  var tahta = null;        // TahtaCizici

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
    root.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target && e.target.id === "csKod") { e.preventDefault(); odayaKatil(e.target.value); } });
  }

  // ---------------------------------------------------------------- ekranlar
  function ac() {
    kur();
    root.classList.add("ac");
    document.documentElement.classList.add("cs-acik");
    yatayKilit();   // iki ekran da yatay tasarım
    tamEkran(true);
    if (oda) odaCiz(); else if (bot) botCiz(); else lobiCiz();
    return true;
  }
  function kapat() {
    if(window.ArenaOda&&window.ArenaOda.hizliIptal)window.ArenaOda.hizliIptal("tavla",false);
    if (panoKapat()) return;
    if (cekmeceAcik()) { cekmece(false); return; }
    otoIptal();
    if (oda) { try { odadanCik(); } catch (e) {} }
    bot = null;
    ilanBirak();
    yonSerbest();
    tamEkran(false);
    root.classList.remove("ac");
    document.documentElement.classList.remove("cs-acik");
    if (tahta) { tahta.yok(); tahta = null; }
    try { window.dispatchEvent(new Event("arena:home")); } catch (e) {}
    try { if (window.ArenaDunyayaDon) window.ArenaDunyayaDon(); } catch (e) {}
  }

  // ---------------------------------------------------------------- sahne (onaylı görsellerin birebir uygulaması)
  // Lobi 1672×941, masa 1870×841 tasarım pikseli. Zemin görselleri assets/tavla/ (tools/tavla-gorsel/hazirla.py);
  // canlı veri (sayılar, adlar, zarlar, taşlar) üstüne yazılır. Sahne ekrana sığacak biçimde ölçeklenir.
  var A = "assets/tavla/";
  var OLCU = { lobi: [1672, 941], masa: [1870, 841] };
  function sahne(tur, ic) {
    var o = OLCU[tur];
    return '<div class="cs-arka" style="background-image:url(' + A + tur + '.webp)"></div><div class="cs-cerceve' + " tam" + '"><div class="cs-sahne cs-' + tur + '" data-tur="' + tur + '" style="width:' + o[0] + "px;height:" + o[1] + 'px">' +
      '<img class="cs-zemin" src="' + A + tur + '.webp" alt="" draggable="false">' + ic + "</div></div>";
  }
  function sahneOlcekle() {
    if (!root) return;
    var s = $(".cs-sahne", root), c = $(".cs-cerceve", root); if (!s || !c) return;
    var o = OLCU[s.dataset.tur], r = c.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var kx = r.width / o[0], ky = r.height / o[1], k = Math.min(kx, ky);
    // Masa tam ekran (sahip 2 Aralık: "altta üstte yanda boşluk kalmasın"): kısa eksen en çok %15 esnetilerek ekranı doldurur.
    if (s.dataset.tur === "masa") { kx = Math.min(kx, k * 1.15); ky = Math.min(ky, k * 1.15); }
    else { var X = kx, Y = ky; kx = Math.min(kx, k * 1.22); ky = Math.min(ky, k * 1.22); var e = Math.min(Math.max(X / kx, Y / ky), 1.06); kx *= e; ky *= e; } // lobi de boşluksuz: %22 esnet, kalanı az kırp
    s.style.transform = "translate(" + Math.round((r.width - o[0] * kx) / 2) + "px," + Math.round((r.height - o[1] * ky) / 2) + "px) scale(" + kx + "," + ky + ")";
  }
  window.addEventListener("resize", function () { sahneOlcekle(); });
  // Görünmez dokunma alanı (görseldeki düğmenin üstünde). ✕ metni ortak.js geri tuşu yönetimi içindir.
  function hs(eylem, x, y, w, h, r, etiket, ic, ek) {
    return '<button class="cs-hs' + (ek ? " " + ek : "") + '" data-cs="' + eylem + '" aria-label="' + esc(etiket) + '" style="left:' + x + "px;top:" + y + "px;width:" + w + "px;height:" + h + "px;border-radius:" + r + 'px">' + (ic || "") + "</button>";
  }
  function yazi(id, cls, x, y, w, metin, ek) {
    return '<div class="cs-y ' + cls + '"' + (id ? ' id="' + id + '"' : "") + ' style="left:' + x + "px;top:" + y + "px;width:" + w + "px" + (ek || "") + '">' + (metin || "") + "</div>";
  }
  var GERI = '<span class="cs-gizli">✕</span>';

  function cekmece(ac) {
    if (!root) return;
    root.classList.toggle("cekmece-acik", !!ac);
    if (ac) { var n = $("#csNokta", root); if (n) n.classList.remove("var"); var k = $("#csMesajlar", root); if (k) k.scrollTop = k.scrollHeight; }
  }
  function cekmeceAcik() { return !!(root && root.classList.contains("cekmece-acik")); }

  // Ortadaki pencere (Ayarlar, Açık Masalar, İstatistik): sahnenin dışında, gerçek piksellerle
  function pano(baslik, govde) {
    panoKapat();
    var p = document.createElement("div"); p.className = "cs-pano-perde"; p.id = "csPano";
    p.innerHTML = '<div class="cs-pano" role="dialog" aria-label="' + esc(baslik) + '"><div class="cs-pano-ust"><b>' + esc(baslik) + '</b><button class="cs-ikon" data-cs="panoKapat" aria-label="Kapat">✕</button></div><div class="cs-pano-govde">' + govde + "</div></div>";
    p.addEventListener("click", function (e) { if (e.target === p) panoKapat(); });
    root.appendChild(p);
  }
  function panoKapat() { var p = root && $("#csPano", root); if (p) { p.remove(); return true; } return false; }

  function lobiCiz() {
    ekran = "lobi";
    root.classList.remove("cekmece-acik");
    panoKapat();
    if (tahta) { tahta.yok(); tahta = null; }
    root.innerHTML = sahne("lobi",
      hs("kapat", 35, 15, 96, 83, 22, "Geri", GERI) +
      hs("ilanPano", 1422, 15, 94, 83, 22, "Açık masalar") +
      hs("ayarlar", 1550, 15, 93, 83, 22, "Ayarlar") +
      hs("kur", 922, 383, 349, 118, 26, "Oda Kur · Özel oda, kodla katıl") +
      hs("kurAcik", 1287, 383, 372, 118, 26, "Herkese Açık · Listede masaları gör") +
      hs("bot", 925, 520, 734, 101, 26, "Bota Karşı Oyna · İnternet gerekmez") +
      '<input id="csKod" class="cs-kod" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="00000" inputmode="text" aria-label="Oda kodu">' +
      hs("katil", 1478, 652, 168, 79, 20, "Katıl") +
      hs("ilanPano", 925, 765, 734, 121, 26, "Açık Masalar") +
      yazi("csIlanAlt", "cs-ilan-alt", 1078, 826, 500, "Yükleniyor…"));
    sahneOlcekle(); requestAnimationFrame(sahneOlcekle);
    ilanDinle();
  }

  function ilanCiz() {
    var alt = $("#csIlanAlt", root);
    if (alt) alt.textContent = ilanlar.length ? ilanlar.length + " açık masa var. Dokun, katıl!" : "Şu an açık masa yok. İlk masayı sen kur!";
    var k = $("#csIlanlar", root); if (!k) return;
    if (!ilanlar.length) { k.innerHTML = '<div class="cs-bos">Şu an açık masa yok. İlk masayı sen kur!</div>'; return; }
    k.innerHTML = ilanlar.map(function (x) {
      return '<button class="cs-satir" data-cs="ilan" data-kod="' + esc(x.kod) + '">' + avatar(x.ad, x.foto) + "<span><b>" + esc(x.ad) + "</b><small>🎲 Tavla · " + (x.kisi || 1) + "/" + MAKS_UYE + " kişi" + (x.durum === "oyunda" ? " · oyunda (izle)" : "") + '</small></span><span class="cs-sag">Katıl ›</span></button>';
    }).join("");
  }
  function ilanPano() {
    pano("Açık Masalar", '<div class="cs-liste" id="csIlanlar"><div class="cs-bos">Yükleniyor…</div></div>');
    if (ilanRef) ilanCiz();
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
          if (v.oyun && v.oyun !== "tavla") return;   // diğer oyunların masaları Oyun Odası'nda (oyun-odasi.js)
          a.push({ kod: c.key, ad: v.ad || "Oyuncu", foto: v.foto || "", kisi: v.kisi | 0, durum: v.durum || "bekliyor" });
        });
        ilanlar = a.reverse(); ilanCiz();
      }, function () { var a = $("#csIlanAlt", root); if (a) a.textContent = "Açık masalar okunamadı."; var k = $("#csIlanlar", root); if (k) k.innerHTML = '<div class="cs-bos">Açık masalar okunamadı. Sunucu kuralları güncellenmemiş olabilir.</div>'; });
    }).catch(function () { var a = $("#csIlanAlt", root); if (a) a.textContent = "Çevrimiçi bağlantı kurulamadı."; var k = $("#csIlanlar", root); if (k) k.innerHTML = '<div class="cs-bos">Çevrimiçi bağlantı kurulamadı. İnternetini kontrol et.</div>'; });
  }
  function ilanBirak() { if (ilanRef) { ilanRef.off(); ilanRef = null; } }

  // ---------------------------------------------------------------- oda işlemleri
  function odaKur(acik, ek) {
    baglan().then(function () {
      var deneme = 0;
      (function dene() {
        var kod = kodUret(), ref = kok.child("oda/" + kod), oturum = kodUret() + kodUret();
        var uye = {}; uye[uid] = { ad: adim(), foto: fotom(), t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum };
        ref.transaction(function (cur) {
          if (cur) return;
          var yv = { kur: uid, oyun: "tavla", acik: !!acik, durum: "bekliyor", t: Date.now(), uye: uye, koltuk: { 0: uid } };
          if (ek) Object.keys(ek).forEach(function (k) { yv[k] = ek[k]; });
          return yv;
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
        if(v.hizli&&v.durum==="bekliyor"&&v.hzSon&&v.hzSon<=Date.now()){toast("Bu eşleşme süresi doldu.");return;}
        if (v.oyun && v.oyun !== "tavla" && window.ArenaOda) { kapat(); window.ArenaOda.katil(kod); return; }
        var uyeler = v.uye || {};
        var oturum = kodUret() + kodUret();
        if (!uyeler[uid] && Object.keys(uyeler).length >= MAKS_UYE) { toast("Oda dolu (en fazla " + MAKS_UYE + " kişi)."); return; }
        ref.child("uye/" + uid).set({ ad: adim(), foto: fotom(), t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum }).then(function () {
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
    if (window.ArenaSesliSohbet) { window.ArenaSesliSohbet.gir(ref, kod, oturum, uid); oda.dinle.push(function () { window.ArenaSesliSohbet.cik(kod); }); }
    var cb = ref.on("value", function (s) {
      var v = s.val();
      if (!oda || oda.kod !== kod) return;
      if (!v || !v.uye || !v.uye[uid]) {
        if (oda.veri) { toast("Odadan ayrıldın ya da oda kapandı."); odaTemizle(); lobiCiz(); }
        return;
      }
      var ilk = !oda.veri;
      oda.veri = v;
      if (ilk) odaCiz();
      odaGuncelle();
      ilanYaz();
      hizliKontrol(v);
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
    var il = { ad: adim(), foto: fotom(), oyun: "tavla", kisi: kisi, durum: v.durum || "bekliyor", t: firebase.database.ServerValue.TIMESTAMP };
    if (v.hizli) { il.hizli = true; if (v.p) il.p = v.p; } else if (window.ArenaEslesme) il.p = window.ArenaEslesme.profil("canliSalon");
    ir.set(il).catch(function () {});
    ir.onDisconnect().remove();
  }
  function odaTemizle() {
    if (!oda) return;
    oda.dinle.forEach(function (f) { try { f(); } catch (e) {} });
    oda = null;
    if (root) root.classList.remove("cekmece-acik");
    if (tahta) { tahta.yok(); tahta = null; }
    // Salon açık kalıyorsa (lobiye dönüş) lobi de yatay tasarım: dikeye çevirme
    if (root && root.classList.contains("ac")) yatayKilit(); else yonSerbest();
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

  // ---------------------------------------------------------------- tercihler ve kayıtlar
  function tercih(ad, vars) { try { var v = localStorage.getItem(ad); return v == null ? vars : v; } catch (e) { return vars; } }
  function tercihYaz(ad, v) { try { localStorage.setItem(ad, v); } catch (e) {} }
  function otoAcik() { return tercih("arenaTavlaOto", "on") !== "off"; }
  // Zorluk 1-4 (sahip 2026-12-19, zorluk.js "canliSalon"); eski "arenaTavlaBot" kolay/orta tercihi ilk değer olur
  function botZ() { if (window.ArenaZorluk) { try { if (localStorage.getItem("arenaZorluk_canliSalon") == null && tercih("arenaTavlaBot", "orta") === "kolay") window.ArenaZorluk.ayarla("canliSalon", 1); } catch (e) {} return window.ArenaZorluk.al("canliSalon"); } return tercih("arenaTavlaBot", "orta") === "kolay" ? 1 : 2; }
  function botSeviye() { return ["kolay", "orta", "zor", "cokzor"][botZ() - 1]; }
  function botSevAd() { return ["Kolay", "Orta", "Zor", "Çok zor"][botZ() - 1]; }
  function kayit() { try { var k = JSON.parse(localStorage.getItem("arenaTavlaKayit") || "{}"); return k && typeof k === "object" ? k : {}; } catch (e) { return {}; } }
  function kayitEkle(alan) { var k = kayit(); k[alan] = (k[alan] | 0) + 1; tercihYaz("arenaTavlaKayit", JSON.stringify(k)); }
  function sayiYaz(n) { return String(Math.max(0, Math.floor(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }

  // ---------------------------------------------------------------- masa ekranı (bot ve çevrimiçi ortak)
  // Koordinatlar: assets/tavla/masa.webp (1870×841, tools/tavla-gorsel/masa3.py). Rakip solda üstte, sen sağda üstte;
  // Zarlar sıra kimdeyse onun yarısında, tahtanın ortasında durur (.cs-zp / .cs-zp.sol). Görsel: tools/tavla-gorsel/masa3.py.
  function masaHtml() {
    return sahne("masa",
      '<div class="cs-tahta" id="csMasa"></div>' +
      hs("kapat", 32, 4, 72, 72, 36, "Geri", GERI) +
      yazi("csBaslik", "cs-baslik", 132, 2, 352, "") + yazi("csAlt", "cs-altbaslik", 206, 52, 186, "") +
      yazi("csAltin", "cs-para", 790, 18, 230, "") + hs("altin", 700, 10, 392, 70, 35, "Altın") +
      yazi("csElmas", "cs-para kucuk", 1248, 20, 80, "0") + hs("elmas", 1172, 14, 226, 62, 31, "Elmas") +
      hs("istatistik", 1474, 4, 72, 72, 36, "İstatistik") + hs("kupa", 1571, 6, 72, 72, 36, "Başarılar") +
      hs("altin", 1669, 4, 72, 72, 36, "Market") + hs("ayarlar", 1766, 6, 72, 72, 36, "Ayarlar") +
      // oyuncu kartları: rakip solda, sen sağda
      // Kartlar ayna simetrik: kenara 28 px, tahtanın altın kenarına 28 px (tahta 252 … 1618.5, tools/tavla-gorsel/masa4.py)
      '<div class="cs-oyuncu-kart" style="left:28px;top:226px"></div><div class="cs-oyuncu-kart" style="left:1646px;top:226px"></div>' +
      '<div class="cs-kart-isik" id="csIsik1" style="left:28px;top:226px"></div><div class="cs-kart-isik" id="csIsik0" style="left:1646px;top:226px"></div>' +
      '<div class="cs-av-kat" id="csRakipAv" style="left:74px;top:248px"></div><div class="cs-av-kat" id="csBenAv" style="left:1692px;top:248px"></div>' +
      yazi("csRakipAd", "cs-ad", 34, 364, 184, "") + yazi("csRakipAlt", "cs-ad-alt", 34, 398, 184, "") + yazi("csBenAd", "cs-ad", 1652, 364, 184, "") + yazi("csBenAlt", "cs-ad-alt", 1652, 398, 184, "") +
      hs("rakipKart", 28, 226, 196, 232, 26, "Rakip", '<i class="cs-nokta" id="csNokta"></i>') + hs("benKart", 1646, 226, 196, 232, 26, "Sen") +
      // Zarlar (oyuncunun yarısında)
      '<div class="cs-zp" id="csZp">' +
      hs("zarPanel", 15, 15, 264, 141, 26, "Zar at", '<span class="cs-zar" id="csZar1"></span><span class="cs-zar" id="csZar2"></span><span class="cs-zar-not" id="csZarNot"></span>') + "</div>" +
      hs("geri", 1636, 508, 218, 64, 32, "Geri Al", "", "cs-yan-d") +
      hs("oto", 1636, 603, 218, 104, 50, "Otomatik zar", '<span class="cs-oto-kat"></span><span class="cs-oto-y" id="csOto"></span>', "cs-oto"));
  }
  function masaKur(online) {
    root.classList.remove("cekmece-acik");
    panoKapat();
    root.innerHTML = masaHtml() + (online ?
      '<div class="cs-perde" data-cs="cekmeceKapat"></div><div class="cs-cekmece">' +
      '<div class="cs-cekmece-ust"><b>Oyuncular · Sohbet</b><button class="cs-ikon" data-cs="cekmeceKapat" aria-label="Paneli kapat">›</button></div>' +
      '<div class="cs-uyeler" id="csUyeler"></div>' +
      '<div class="cs-kontrol"><button class="cs-buton" data-cs="paylas">📤 Arkadaşını davet et</button></div>' +
      '<div class="cs-sohbet"><div class="cs-mesajlar" id="csMesajlar"></div><div class="cs-hizli">' + HIZLI.map(function (h) { return '<button data-cs="hizli">' + esc(h) + "</button>"; }).join("") + "</div></div></div>" : "");
    sahneOlcekle(); requestAnimationFrame(sahneOlcekle);
    tahta = new TahtaCizici($("#csMasa", root), tahtaTik);
  }
  function metin(id, v) { var e = $("#" + id, root); if (e && e.textContent !== v) e.textContent = v; return e; }
  function zarPip(v) {
    var P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v] || [];
    return '<svg viewBox="0 0 82 81" aria-hidden="true">' + P.map(function (q) { return '<circle cx="' + (41 + q[0] * 18.5) + '" cy="' + (40 + q[1] * 18.5) + '" r="8.6"/>'; }).join("") + "</svg>";
  }
  // Sağ ve sol paneller: m = { s, ben, adlar:{0,1}, altlar:{1}, fotolar:{0,1}, oynayabilir, geri, baslik, alt, zarAtilabilir }
  function panelYaz(m) {
    var s = m.s, ben = m.ben < 0 ? 0 : m.ben, rakip = 1 - ben;
    metin("csBaslik", m.baslik); metin("csAlt", m.alt);
    var altin = 0; try { altin = window.Ekonomi && Ekonomi.altin ? Ekonomi.altin() : 0; } catch (e) {}
    metin("csAltin", sayiYaz(altin));
    metin("csRakipAd", m.adlar[rakip] || ""); metin("csRakipAlt", m.altlar[rakip] || ""); metin("csBenAd", m.adlar[ben] || ""); metin("csBenAlt", m.altlar[ben] || "");
    // Fotoğraf yoksa ya da yüklenemezse adın baş harfiyle renkli avatar (bot için bot resmi)
    [["csRakipAv", m.fotolar[rakip], m.botMu ? "bot" : "", m.adlar[rakip]], ["csBenAv", m.fotolar[ben], "", m.botMu ? adim() : m.adlar[ben] === "Sen" ? adim() : m.adlar[ben]]].forEach(function (q) {
      var e = $("#" + q[0], root); if (!e) return;
      var harf = harfAvatar(q[3]);
      var yedek = q[2] ? "url(" + A + "av-" + q[2] + ".webp)" : harf;
      var css = q[1] && /^https:\/\//.test(q[1]) ? "url(" + JSON.stringify(q[1]) + ")" : yedek;
      if (e.dataset.bg === css) return;
      e.dataset.bg = css; e.style.backgroundImage = css; e.style.display = "block";
      if (css !== yedek) {
        var im = new Image(); im.referrerPolicy = "no-referrer";
        im.onerror = function () { if (e.dataset.bg === css) { e.dataset.bg = yedek; e.style.backgroundImage = yedek; } };
        im.src = q[1];
      }
    });
    var oyunda = s && s.kazanan < 0;
    var i0 = $("#csIsik0", root), i1 = $("#csIsik1", root);
    if (i0) i0.classList.toggle("var", !!(oyunda && s.sira === ben));
    if (i1) i1.classList.toggle("var", !!(oyunda && s.sira === rakip));
    // Atılan Zarlar paneli: sıra rakipteyken (bot düşünürken de) rakibin tarafına geçer
    var zp = $("#csZp", root); if (zp) zp.classList.toggle("sol", !!(oyunda && s.sira === rakip));
    // Zarlar: geçmiş gezilmiyorsa güncel zar
    var z1 = $("#csZar1", root), z2 = $("#csZar2", root), not = $("#csZarNot", root), panel = $('[data-cs="zarPanel"]', root);
    var gec = zarGecmis(), goster = null, notM = "", soluk = [false, false];
    if (zarIndeks > 0 && gec[gec.length - 1 - zarIndeks]) { var g = gec[gec.length - 1 - zarIndeks]; goster = g.z; notM = g.kim + " · " + zarIndeks + " önce"; }
    else if (s && s.zar && oyunda) {
      goster = s.zar;
      var kal = s.kalan.slice(), cift = s.zar[0] === s.zar[1];
      if (cift) { notM = kal.length ? "Çift! " + kal.length + " hamle kaldı" : "Çift!"; soluk = [kal.length < 2, kal.length < 1]; }
      else soluk = s.zar.map(function (d) { var i = kal.indexOf(d); if (i < 0) return true; kal.splice(i, 1); return false; });
    } else {
      // zar her zaman tahtada: atılmadıysa son atış (yoksa 6-5) soluk durur
      goster = gec.length ? gec[gec.length - 1].z : [6, 5]; soluk = [true, true];
      if (m.zarAtilabilir) notM = "Zar atmak için dokun";
    }
    [z1, z2].forEach(function (e, j) {
      if (!e) return;
      var h = goster ? zarPip(goster[j]) : "";
      if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
      e.style.display = goster ? "block" : "none"; e.classList.toggle("soluk", !!soluk[j]);
    });
    if (not && not.textContent !== notM) not.textContent = notM;
    if (panel) panel.classList.toggle("nabiz", !!m.zarAtilabilir && zarIndeks === 0);
    var oto = $('[data-cs="oto"]', root); if (oto) oto.classList.toggle("kapali", !otoAcik());
    metin("csOto", otoAcik() ? "Aktif" : "Kapalı");
    var gb = $('[data-cs="geri"]', root); if (gb) gb.classList.toggle("pasif", !m.geri);
  }

  // Zar geçmişi (sağ paneldeki ‹ › okları): son 12 atış
  var zarIndeks = 0, zarlar = [];
  function zarGecmis() { return zarlar; }
  function zarKaydet(s, kim) {
    if (!s || !s.zar) return;
    var son = zarlar[zarlar.length - 1];
    if (son && son.h === s.hamle) return;
    zarlar.push({ z: s.zar.slice(), kim: kim, h: s.hamle }); if (zarlar.length > 12) zarlar.shift();
    zarIndeks = 0;
  }

  // Otomatik oyun: zar atma, tek seçenekli hamle, bitince sırayı verme
  var otoZaman = null, otoAnahtar = "";
  function otoPlanla(anahtar, ms, f) {
    if (otoAnahtar === anahtar) return;
    clearTimeout(otoZaman); otoAnahtar = anahtar;
    otoZaman = setTimeout(function () { otoZaman = null; f(); }, ms);
  }
  function otoIptal() { clearTimeout(otoZaman); otoZaman = null; otoAnahtar = ""; }
  function tekSecenek(g) { var k = {}; g.forEach(function (m) { k[m.from + ">" + m.to] = m; }); var a = Object.keys(k); return a.length === 1 ? k[a[0]] : null; }
  // islem: { zar(), hamle(m), bitir() }  yigin: bu turda yapılan hamle sayısı
  function otoKontrol(s, ben, islem, yigin, onEk) {
    if (!s || s.kazanan >= 0 || s.sira !== ben || ben < 0) return;
    var k = onEk + ":" + s.hamle;
    var g = s.zar ? T.gecerli(s) : [];
    if (!s.zar) { if (otoAcik()) otoPlanla(k + ":z", 750, islem.zar); return; }
    if (!g.length) {
      if (!yigin) { otoPlanla(k + ":p", 1600, function () { toast("Oynanabilecek hamle yok, sıra geçiyor."); islem.bitir(); }); return; }
      if (otoAcik()) otoPlanla(k + ":b", 1200, islem.bitir);
      return;
    }
    var t = otoAcik() && tekSecenek(g);
    if (t) otoPlanla(k + ":t", 520, function () { islem.hamle(t); });
  }
  function eylemYaz(html) {
    var m = $("#csMasa", root); if (!m) return;
    var k = m.querySelector(".cs-katman"); if (!k) { k = document.createElement("div"); k.className = "cs-katman"; m.appendChild(k); }
    katmanYaz(k, html);
  }
  function katmanYaz(el, html) { if (el && el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } }
  function sonucHtml(baslik, alt, kupa, dugmeler) {
    return '<div class="cs-sonuc"><div><div class="kupa">' + kupa + "</div><h3>" + baslik + '</h3><p style="margin:0;color:#c9dbff">' + alt + '</p><div class="cs-izgara">' + dugmeler + "</div></div></div>";
  }
  function oyunEtkilesimi(s, ben) {
    if (!s || s.kazanan >= 0 || ben !== s.sira || !s.zar) return { gecerli: [] };
    return { gecerli: T.gecerli(s) };
  }

  // ---------------------------------------------------------------- oda görünümü
  function benimRengim(v) { v = v || (oda && oda.veri) || {}; var k = v.koltuk || {}; return k[0] === uid ? 0 : (k[1] === uid ? 1 : -1); }
  function odaCiz() {
    ekran = "oda";
    zarlar = []; zarIndeks = 0; otoIptal();
    masaKur(true);
    oda.mesajlar.forEach(mesajSatiri);
    odaGuncelle();
  }
  function odaGuncelle() {
    if (!oda || !oda.veri || ekran !== "oda") return;
    var v = oda.veri, uyeler = v.uye || {}, ko = v.koltuk || {};
    var s = v.tavla && v.durum === "oyunda" ? T.normal(v.tavla) : null;
    var ben = benimRengim(v);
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
        var sirada = s && s.kazanan < 0 && renk === s.sira;
        return '<div class="cs-uye' + (sirada ? " sirada" : "") + '" data-uid="' + esc(k) + '">' + avatar(u.ad, u.foto) + '<span style="min-width:0"><b>' + esc(u.ad || "Oyuncu") + (k === uid ? " (sen)" : "") + "</b><small>" + rol + "</small></span></div>";
      }).join("");
      if (uk.dataset.html !== html) {
        uk.dataset.html = html; uk.innerHTML = html;
        Object.keys(eski).forEach(function (k) { var b = eski[k].querySelector(".cs-balon"), y = uk.querySelector('.cs-uye[data-uid="' + k + '"]'); if (b && y) y.appendChild(b); });
      }
    }
    var kisi = function (i) { return ko[i] && uyeler[ko[i]] ? uyeler[ko[i]] : null; };
    // Aynı masada bulunan oyuncular arkadaş listesine kendiliğinden eklenir (sunucu, karşılıklı)
    var uyeSay = Object.keys(uyeler).length;
    if (uyeSay >= 2 && window.ArenaArkadas) ArenaArkadas.odadanEkle(oda.kod, uyeSay);
    var adlar = { 0: "Beyaz", 1: "Kırmızı" }, fotolar = {}, altlar = {};
    [0, 1].forEach(function (i) { var u = kisi(i); if (u) { adlar[i] = u.ad || "Oyuncu"; fotolar[i] = u.foto || ""; } else adlar[i] = "Boş koltuk"; altlar[i] = i === 0 ? "(Beyaz)" : "(Kırmızı)"; });
    if (ben >= 0) adlar[ben] = "Sen";
    if (s) zarKaydet(s, s.sira === ben ? "Sen" : (adlar[s.sira] || "Rakip"));
    var yigin = (oda.yigin || []).length;
    var oynar = !!(s && s.kazanan < 0 && ben === s.sira && s.zar && T.gecerli(s).length);
    panelYaz({ s: s, ben: ben, adlar: adlar, altlar: altlar, fotolar: fotolar, botMu: false, baslik: "Tavla · Canlı Masa", alt: "ODA " + oda.kod,
      oynayabilir: oynar, geri: !!(s && s.kazanan < 0 && ben === s.sira && s.zar && yigin), zarAtilabilir: !!(s && s.kazanan < 0 && ben === s.sira && !s.zar) });
    // tahta üstü katman: bekleme, sonuç, sırayı ver
    var html = "";
    if (!s) {
      var hazir = kisi(0) && kisi(1);
      html = '<div class="cs-bekle"><div style="font-size:15px;font-weight:800;letter-spacing:3px;color:#ffe9a8">ODA KODU</div><div class="cs-kodkutu">' + esc(oda.kod) + "</div>" +
        "<p>" + (hazir ? "İki oyuncu hazır: <b>" + esc(kisi(0).ad) + "</b> (Beyaz) ve <b>" + esc(kisi(1).ad) + "</b> (Kırmızı)." : "Aşağıdan bir arkadaşına dokun: istek ve kod telefonuna sesli bildirimle gider, dokununca masaya oturur. Ya da kodu paylaş.") + "</p>" +
        '<div class="cs-izgara" style="width:min(100%,520px)">' +
        (ben < 0 && (!ko[0] || !ko[1]) ? '<button class="cs-buton yesil genis" data-cs="otur">🪑 Masaya otur</button>' : "") +
        '<button class="cs-buton mor" data-cs="paylas">📤 Kodu paylaş</button>' +
        (window.ArenaOda ? '<button class="cs-buton altin" data-cs="davet">🔔 Herkese davet</button>' : "") +
        (hazir && v.kur === uid ? '<button class="cs-buton altin" data-cs="baslat">▶ Başlat</button>' : '<button class="cs-buton" disabled>' + (hazir ? "Kurucu başlatacak…" : "Rakip bekleniyor…") + "</button>") +
        "</div>" + (window.ArenaArkadas && !hazir ? ArenaArkadas.kutu(oda.kod, true) : "") + "</div>";
    } else if (s.kazanan >= 0) {
      var benKazandim = ben === s.kazanan;
      if (ben >= 0 && oda.sayildi !== oda.kod + ":" + s.hamle) { oda.sayildi = oda.kod + ":" + s.hamle; kayitEkle(benKazandim ? "onG" : "onM"); }
      html = sonucHtml(benKazandim ? "Kazandın!" : esc(kisi(s.kazanan) ? kisi(s.kazanan).ad : (s.kazanan ? "Kırmızı" : "Beyaz")) + " kazandı",
        s.terk ? "Rakip masadan ayrıldı." : (s.mars ? "MARS! Rakip hiç taş toplayamadı (2 puan)." : "Tüm taşlar toplandı."), benKazandim ? "🏆" : (ben < 0 ? "🎲" : "🤝"),
        (ben >= 0 && kisi(0) && kisi(1) ? '<button class="cs-buton altin" data-cs="rovans">🔁 Rövanş</button>' : "") + '<button class="cs-buton" data-cs="kapat">Odadan çık</button>');
    } else if (ben === s.sira && s.zar && !T.gecerli(s).length && yigin && !otoAcik()) {
      html = '<div class="cs-eylem-yuz"><button class="cs-buton altin" data-cs="bitir">✓ Sırayı Ver</button></div>';
    }
    eylemYaz(html);
    if (tahta) tahta.ciz(s, ben, s ? oyunEtkilesimi(s, ben) : null);
    otoKontrol(s, ben, { zar: function () { tavlaIslem("zar"); }, hamle: function (m) { tavlaIslem("hamle", m); }, bitir: function () { tavlaIslem("bitir"); } }, yigin, "o" + oda.kod);
  }

  // Tavla durumunu çakışmasız güncelle (transaction): yalnız sıradaki oyuncu, en güncel durum üzerinden.
  function tavlaIslem(tur, hamle) {
    if (!oda || !oda.veri) return;
    var ben = benimRengim(), beklenen = T.normal(oda.veri.tavla);
    if (!beklenen || ben !== beklenen.sira) return;
    oda.yigin = oda.yigin || [];
    var geriDurum = oda.yigin[oda.yigin.length - 1];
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
      if (tur === "geri") { if (!geriDurum) return; var g = T.kopya(geriDurum); g.hamle = s.hamle + 1; g.son = null; return g; }
      if (tur === "bitir") { if (!s.zar || T.gecerli(s).length) return; return T.siraGec(s); }
    }, function (err, ok) {
      if (err) { toast(hataMetni(err)); return; }
      if (!ok || !oda) return;
      if (tur === "zar") { oda.yigin = []; ses("zar"); titret(15); }
      if (tur === "hamle") oda.yigin.push(T.kopya(beklenen));
      if (tur === "bitir") oda.yigin = [];
      if (tur === "geri") oda.yigin.pop();
      odaGuncelle();
    }, false);
  }
  function tahtaTik(m) {
    otoIptal();
    if (bot) { botHamle(m); return; }
    tavlaIslem("hamle", m);
  }

  // ---------------------------------------------------------------- sohbet
  function mesajGonder(m) {
    m = String(m || "").trim().slice(0, 120);
    if (!m || !oda || !hazirMi(m)) return;
    if (Date.now() - (oda.sonGonder || 0) < 700) return;
    oda.sonGonder = Date.now();
    oda.ref.child("msg").push({ u: uid, ad: adim(), m: m, t: firebase.database.ServerValue.TIMESTAMP }).catch(function (e) { toast(hataMetni(e)); });
  }
  function mesajGeldi(v) {
    if (!oda || !v.m || !hazirMi(v.m)) return;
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
        var n = $("#csNokta", root); if (n) n.classList.add("var");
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
    if (window.ArenaArkadas) { ArenaArkadas.paylas(oda.kod, "Tavla"); return; }
    var metin2 = "ARENA Canlı Salon'da tavla masam hazır! Oyun Masası → Canlı Salon → Kodla Katıl: " + oda.kod;
    try { if (navigator.share) { navigator.share({ title: "ARENA Tavla", text: metin2 }).catch(function () {}); return; } } catch (e) {}
    try { navigator.clipboard.writeText(metin2).then(function () { toast("Davet metni kopyalandı: " + oda.kod); }, function () { toast("Oda kodu: " + oda.kod); }); } catch (e) { toast("Oda kodu: " + oda.kod); }
  }

  // ---------------------------------------------------------------- bota karşı
  function botBaslat() {
    if (tahta) { tahta.yok(); tahta = null; }
    bot = { s: T.yeniOyun(), dusun: false, yigin: [] };
    yatayKilit();
    botCiz();
  }
  function botCiz() {
    ekran = "bot";
    zarlar = []; zarIndeks = 0; otoIptal();
    masaKur(false);
    botGuncelle();
  }
  function botGuncelle() {
    if (!bot || !tahta) return;
    var s = bot.s, oynar = s.kazanan < 0 && s.sira === 0 && !bot.dusun && !!s.zar && T.gecerli(s).length > 0;
    zarKaydet(s, s.sira === 0 ? "Sen" : "Bot");
    panelYaz({ s: s, ben: 0, adlar: { 0: "Sen", 1: "Bot" }, altlar: { 0: "(" + adim() + ")", 1: "(" + botSevAd() + ")" }, fotolar: { 0: fotom() }, botMu: true,
      baslik: "Tavla · Bota Karşı", alt: "ANTRENMAN", oynayabilir: oynar, geri: s.kazanan < 0 && s.sira === 0 && !bot.dusun && bot.yigin.length > 0,
      zarAtilabilir: s.kazanan < 0 && s.sira === 0 && !bot.dusun && !s.zar });
    tahta.ciz(s, 0, bot.dusun ? { gecerli: [] } : oyunEtkilesimi(s, 0));
    var html = "";
    if (s.kazanan >= 0) {
      if (!bot.sayildi) { bot.sayildi = true; kayitEkle(s.kazanan === 0 ? "botG" : "botM"); }
      html = sonucHtml(s.kazanan === 0 ? "Kazandın!" : "Bot kazandı", s.mars ? "MARS! (2 puan)" : "Tüm taşlar toplandı.", s.kazanan === 0 ? "🏆" : "🤖",
        '<button class="cs-buton altin" data-cs="botYeni">🔁 Yeni oyun</button><button class="cs-buton" data-cs="kapat">Salona dön</button>');
    } else if (s.sira === 0 && !bot.dusun && s.zar && !T.gecerli(s).length && bot.yigin.length && !otoAcik()) {
      html = '<div class="cs-eylem-yuz"><button class="cs-buton altin" data-cs="botBitir">✓ Sırayı Ver</button></div>';
    }
    eylemYaz(html);
    if (!bot.dusun) otoKontrol(s, 0, { zar: botZar, hamle: botHamle, bitir: botSiraVer }, bot.yigin.length, "b");
  }
  function botZar() { if (!bot || bot.dusun || bot.s.sira !== 0 || bot.s.zar || bot.s.kazanan >= 0) return; bot.s = T.zarAt(bot.s, zar(), zar()); bot.yigin = []; ses("zar"); botGuncelle(); }
  function botHamle(m) {
    if (!bot) return;
    var s = bot.s;
    if (s.sira !== 0 || bot.dusun) return;
    var g = T.gecerli(s).find(function (x) { return x.from === m.from && x.to === m.to && x.die === m.die; });
    if (!g) return;
    bot.yigin.push(T.kopya(s));
    bot.s = T.uygula(s, g); botGuncelle();
  }
  function botGeri() {
    if (!bot || bot.dusun || !bot.yigin.length) return;
    var h = bot.s.hamle; bot.s = bot.yigin.pop(); bot.s.hamle = h + 1; bot.s.son = null; otoIptal(); botGuncelle();
  }
  function rastgeleDizi(s) {
    var d = [], x = s;
    for (var i = 0; i < 4; i++) { var g = T.gecerli(x); if (!g.length) break; var m = g[rnd(g.length)]; d.push(m); x = T.uygula(x, m); }
    return d;
  }
  function botSiraVer() {
    if (!bot || bot.dusun || bot.s.sira !== 0 || !bot.s.zar || T.gecerli(bot.s).length) return;
    otoIptal();
    bot.s = T.siraGec(bot.s); bot.yigin = []; bot.dusun = true; botGuncelle();
    var o = bot;
    setTimeout(function () {
      if (bot !== o) return;
      bot.s = T.zarAt(bot.s, zar(), zar()); ses("zar"); botGuncelle();
      var dizi = rnd(100) < [60, 25, 8, 0][botZ() - 1] ? rastgeleDizi(bot.s) : T.botDizisi(bot.s), i = 0;
      (function adim2() {
        if (bot !== o) return;
        if (i < dizi.length) { bot.s = T.uygula(bot.s, dizi[i++]); botGuncelle(); setTimeout(adim2, 560); return; }
        setTimeout(function () {
          if (bot !== o) return;
          if (bot.s.kazanan < 0) bot.s = T.siraGec(bot.s);
          bot.dusun = false; botGuncelle();
        }, dizi.length ? 450 : 1300);
      })();
    }, 700);
  }

  // ---------------------------------------------------------------- pencereler
  function ayarlarPano() {
    var sfx = sfxAcik();
    var h = '<div class="cs-ayar"><span>Ses efektleri</span><button class="cs-secim' + (sfx ? " acik" : "") + '" data-cs="ayarSes">' + (sfx ? "Açık" : "Kapalı") + "</button></div>";
    if (ekran !== "lobi") h += '<div class="cs-ayar"><span>Otomatik oyun<small>Zar kendiliğinden atılır, tek seçenekli hamle oynanır, hamle bitince sıra geçer.</small></span><button class="cs-secim' + (otoAcik() ? " acik" : "") + '" data-cs="ayarOto">' + (otoAcik() ? "Aktif" : "Kapalı") + "</button></div>";
    if (ekran !== "oda") h += '<div class="cs-ayar"><span>Bot seviyesi</span><button class="cs-secim acik" data-cs="ayarBot">' + botSevAd() + "</button></div>";
    h += '<div class="cs-izgara" style="margin-top:12px">';
    if (ekran !== "lobi") h += '<button class="cs-buton genis" data-cs="oneri">💡 Öneri · en iyi hamleyi göster</button>';
    if (ekran === "bot") h += '<button class="cs-buton altin" data-cs="botYeni">🔁 Yeni oyun</button><button class="cs-buton" data-cs="kapat">Salona dön</button>';
    else if (ekran === "oda") h += '<button class="cs-buton mor" data-cs="cekmeceAc">💬 Oyuncular · Sohbet</button><button class="cs-buton" data-cs="paylas">📤 Kodu paylaş</button>' + (window.ArenaOda ? '<button class="cs-buton altin" data-cs="davet">🔔 Herkese davet</button>' : "") + '<button class="cs-buton kirmizi genis" data-cs="kapat">Odadan çık</button>';
    else h += '<button class="cs-buton genis" data-cs="panoKapat">Tamam</button>';
    pano("Ayarlar", h + "</div>");
  }
  function istatistikPano(lig) {
    var k = kayit(), satir = function (a, g, m) { var t = (g | 0) + (m | 0); return '<div class="cs-ayar"><span>' + a + "<small>" + t + " oyun" + (t ? " · %" + Math.round((g | 0) * 100 / t) + " galibiyet" : "") + "</small></span><b>" + (g | 0) + " G · " + (m | 0) + " M</b></div>"; };
    pano(lig ? "Başarılar" : "İstatistik", satir("Bota karşı", k.botG, k.botM) + satir("Çevrimiçi", k.onG, k.onM) +
      '<p class="cs-not">Kayıtlar bu cihazda tutulur.</p><div class="cs-izgara"><button class="cs-buton altin" data-cs="lig">🏆 Lig sıralaması</button><button class="cs-buton" data-cs="panoKapat">Kapat</button></div>');
  }
  function salondanCikHepsi() { if(window.ArenaOda&&window.ArenaOda.hizliIptal)window.ArenaOda.hizliIptal("tavla",false);panoKapat(); if (oda) { odadanCik(); } if (bot) { bot = null; } otoIptal(); ilanBirak(); if (tahta) { tahta.yok(); tahta = null; } root.classList.remove("ac"); document.documentElement.classList.remove("cs-acik"); yonSerbest(); }

  // ---------------------------------------------------------------- tıklamalar
  function tikla(e) {
    var b = e.target.closest("[data-cs]"); if (!b || !root.contains(b)) return;
    var a = b.dataset.cs;
    if (actx && actx.state === "suspended") actx.resume();
    if (a !== "zarOnce" && a !== "zarSonra" && a !== "panoKapat") panoKapat();
    if (a === "kapat") kapat();
    else if (a === "panoKapat") panoKapat();
    else if (a === "kur") odaKur(false);
    else if (a === "kurAcik") odaKur(true);
    else if (a === "katil") odayaKatil(($("#csKod", root) || {}).value);
    else if (a === "ilan") odayaKatil(b.dataset.kod);
    else if (a === "ilanPano") ilanPano();
    else if (a === "bot") botBaslat();
    else if (a === "zarPanel") { if (zarIndeks) { zarIndeks = 0; if (bot) botGuncelle(); else odaGuncelle(); return; } otoIptal(); if (bot) botZar(); else tavlaIslem("zar"); }
    else if (a === "zarOnce" || a === "zarSonra") {
      var n = zarlar.length; if (!n) { toast("Henüz zar atılmadı."); return; }
      zarIndeks = Math.max(0, Math.min(n - 1, zarIndeks + (a === "zarOnce" ? 1 : -1)));
      if (bot) botGuncelle(); else odaGuncelle();
    }
    else if (a === "oto") { tercihYaz("arenaTavlaOto", otoAcik() ? "off" : "on"); otoIptal(); toast(otoAcik() ? "Otomatik oyun açık" : "Otomatik oyun kapalı"); if (bot) botGuncelle(); else odaGuncelle(); }
    else if (a === "geri") { if (b.classList.contains("pasif")) { toast("Geri alınacak hamle yok."); return; } otoIptal(); if (bot) botGeri(); else tavlaIslem("geri"); }
    else if (a === "oneri") {
      var s = bot ? bot.s : (oda && oda.veri && oda.veri.tavla ? T.normal(oda.veri.tavla) : null), ben = bot ? 0 : benimRengim();
      if (!s || b.classList.contains("pasif") || s.sira !== ben || !s.zar) { toast(s && s.sira === ben && !s.zar ? "Önce zar at." : "Şu an öneri yok."); return; }
      var d = T.botDizisi(s); if (d.length && tahta) { otoIptal(); tahta.oner(d[0]); toast("Öneri: parlayan taşı yeşil noktaya oyna."); }
    }
    else if (a === "ayarlar") ayarlarPano();
    else if (a === "ayarSes") { tercihYaz("arenaSfx", sfxAcik() ? "off" : "on"); ayarlarPano(); }
    else if (a === "ayarOto") { tercihYaz("arenaTavlaOto", otoAcik() ? "off" : "on"); otoIptal(); ayarlarPano(); if (bot) botGuncelle(); else if (oda) odaGuncelle(); }
    else if (a === "ayarBot") { var yz = botZ() % 4 + 1; tercihYaz("arenaTavlaBot", yz === 1 ? "kolay" : "orta"); if (window.ArenaZorluk) window.ArenaZorluk.ayarla("canliSalon", yz); ayarlarPano(); if (bot) botGuncelle(); }
    else if (a === "istatistik") istatistikPano(false);
    else if (a === "kupa") istatistikPano(true);
    else if (a === "lig") { if ((bot && bot.s.kazanan < 0 && bot.s.hamle > 0) || (oda && oda.veri && oda.veri.durum === "oyunda")) { toast("Önce oyunu bitir ya da masadan çık."); return; } salondanCikHepsi(); try { window.ArenaHub && ArenaHub.league ? ArenaHub.league() : (window.Arena && Arena.ac && Arena.ac("siralama")); } catch (er) {} }
    else if (a === "altin") { try { if (window.Ekonomi && Ekonomi.dukkan) Ekonomi.dukkan(function () { if (bot) botGuncelle(); else if (oda) odaGuncelle(); }); } catch (er) {} }
    else if (a === "elmas" || a === "can") { try { if (window.ArenaHub && ArenaHub.soon) ArenaHub.soon(a === "elmas" ? "Elmas" : "Can"); } catch (er) {} }
    else if (a === "rakipKart" || a === "benKart" || a === "cekmeceAc") { if (oda) cekmece(true); }
    else if (a === "botZar") botZar();
    else if (a === "botBitir") botSiraVer();
    else if (a === "botYeni") { otoIptal(); bot = { s: T.yeniOyun(), dusun: false, yigin: [] }; zarlar = []; zarIndeks = 0; if (ekran !== "bot") botCiz(); else botGuncelle(); }
    else if (a === "paylas") paylas();
    else if (a === "davet") { if (oda && window.ArenaOda) window.ArenaOda.davetGonder(oda.kod); }
    else if (a === "otur") {
      var ko = (oda.veri && oda.veri.koltuk) || {}, i = !ko[0] ? 0 : 1;
      oda.ref.child("koltuk/" + i).transaction(function (c) { return c ? undefined : uid; }).catch(function (er) { toast(hataMetni(er)); });
    }
    else if (a === "baslat" || a === "rovans") {
      var v = oda.veri, ko2 = v.koltuk || {};
      var s0 = T.yeniOyun();
      if (a === "rovans" && v.tavla) { var eski = T.normal(v.tavla); s0.sira = eski.kazanan === 0 ? 1 : 0; s0.hamle = eski.hamle + 1; }
      if (!(ko2[0] && ko2[1])) { toast("İki oyuncu gerekli."); return; }
      oda.yigin = []; zarlar = []; zarIndeks = 0;
      oda.ref.update({ tavla: s0, durum: "oyunda" }).then(function () { mesajGonder(a === "rovans" ? "Rövanş başladı! 🔁" : "Oyun başladı! 🎲"); }).catch(function (er) { toast(hataMetni(er)); });
    }
    else if (a === "bitir") tavlaIslem("bitir");
    else if (a === "hizli") mesajGonder(b.textContent);
    else if (a === "cekmece") cekmece(!cekmeceAcik());
    else if (a === "cekmeceKapat") cekmece(false);
  }

  // ================================================================ TAHTA ÇİZİCİ
  // Tahta, masa görselinin (assets/tavla/masa.webp) üstüne şeffaf canvas olarak çizilir. Koordinatlar masa
  // görselinin tasarım pikselleridir (1870×841); canvas yalnızca tahta bölgesini (BX,BY,BW,BH) kaplar.
  var BX = 290, BY = 92, BW = 1310, BH = 690;
  // Görüntü indeksi gi = oyuncunun bakışından nokta numarası - 1 (benim evim sağ altta: 1–6). Görseldeki gerçek merkezler.
  var NX = [1463, 1383, 1300, 1217, 1133, 1052, 840, 757, 677, 593, 508, 425, 418, 500, 585, 667, 750, 833, 1045, 1126, 1208, 1292, 1375, 1458];
  var R = 32, TAS = 66, UST_Y = 180, ALT_Y = 676, ADIM = 52, BAR_X = 940, DIS_X = 1556, ORTA_Y = 422;
  var sprite = {};
  ["tas-beyaz", "tas-kirmizi"].forEach(function (k) { var im = new Image(); im.decoding = "async"; im.src = A + k + ".webp"; sprite[k] = im; });

  function TahtaCizici(kap, hamleCb) {
    var cv = document.createElement("canvas"), cx = cv.getContext("2d");
    cv.setAttribute("aria-label", "Tavla tahtası");
    kap.appendChild(cv);
    var durum = null, ben = 0, etk = null, secili = null, oneri = null, anim = null, surukle = null, animAtla = 0, kuyruk = [], raf = 0, oncekiHamle = -1, oncekiDurum = null;
    Object.keys(sprite).forEach(function (k) { if (!sprite[k].complete) sprite[k].addEventListener("load", function () { cizim(); }, { once: true }); });

    function goruntu(i) { return ben === 1 ? 23 - i : i; }
    function altta(gi) { return gi < 12; }
    // Pullar arasında 3 tasarım px (~1,5 ekran px) boşluk (sahip 2 Aralık: "yapışmasın, 1–2 px boşluk"); sığmazsa eşit aralıkla düzgün üst üste biner.
    var BOSLUK = 3, ARA = TAS + BOSLUK, BOY = ALT_Y - UST_Y + TAS;
    function pulAdim(i, adet) {
      var karsi = durum ? Math.abs(durum.n[23 - i]) : 0;
      if (adet < 2 || (adet + karsi) * ARA - BOSLUK <= BOY) return ARA;
      // sığmıyorsa iki yığın aynı aralıkla sıkışır (iki yığın arasında 1 px kalır)
      return Math.min(ARA, karsi ? (BOY - 2 * TAS - BOSLUK) / (adet + karsi - 2) : (BOY - TAS) / (adet - 1));
    }
    function tasKonum(i, k, adet) {
      var gi = goruntu(i), x = NX[gi], dy = pulAdim(i, adet);
      return { x: x, y: altta(gi) ? ALT_Y - k * dy : UST_Y + k * dy };
    }
    function barKonum(p, k) { var ustte = p === ben; return { x: BAR_X, y: ustte ? 276 + k * 50 : 600 - k * 50 }; }
    function disKonum(p, k) { return { x: DIS_X, y: p === ben ? 704 - k * 10 : 158 + k * 10 }; }
    function boyutla() {
      var r = kap.getBoundingClientRect(); if (!r.width || !r.height) return;
      var dpr = Math.min(3, window.devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      cizim();
    }
    var ro = null;
    try { ro = new ResizeObserver(function () { boyutla(); }); ro.observe(kap); } catch (e) { window.addEventListener("resize", boyutla); }

    function yuvarlak(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function ucgen(c, gi) {
      var x = NX[gi], alt = altta(gi), taban = alt ? 720 : 142, uc = alt ? 450 : 388;
      c.beginPath(); c.moveTo(x - 41, taban); c.lineTo(x + 41, taban); c.lineTo(x, uc); c.closePath();
    }
    function tas(c, x, y, p, vurgu) {
      var im = sprite[p === 0 ? "tas-beyaz" : "tas-kirmizi"];
      c.save(); c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 8; c.shadowOffsetY = 4;
      if (im.complete && im.naturalWidth) c.drawImage(im, x - TAS / 2, y - TAS / 2, TAS, TAS);
      else { c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fillStyle = p === 0 ? "#f3ead2" : "#b81e2e"; c.fill(); }
      c.restore();
      if (vurgu) { c.save(); c.beginPath(); c.arc(x, y, R + 4, 0, Math.PI * 2); c.strokeStyle = vurgu; c.lineWidth = 5; c.shadowColor = vurgu; c.shadowBlur = 16; c.stroke(); c.restore(); }
    }
    function sayiYazTas(x, y, n, p) {
      cx.save(); cx.font = "900 26px system-ui,sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
      cx.lineWidth = 5; cx.strokeStyle = p === 0 ? "#fff8e6" : "#5a0610"; cx.strokeText(String(n), x, y + 1);
      cx.fillStyle = p === 0 ? "#6b4a12" : "#ffe9a8"; cx.fillText(String(n), x, y + 1); cx.restore();
    }
    function hedefKonum(to, p) {
      if (to === T.DIS) return disKonum(p, durum.off[p]);
      var adet = Math.abs(durum.n[to]);
      return tasKonum(to, Math.min(adet, 14), adet + 1);
    }
    function cizim() {
      if (!cv.width) return;
      var sx = cv.width / BW, sy = cv.height / BH;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
      cx.setTransform(sx, 0, 0, sy, -BX * sx, -BY * sy);
      if (!durum) return;
      var s = durum, g = (etk && etk.gecerli) || [];
      var kaynaklar = {}; g.forEach(function (m) { kaynaklar[m.from] = 1; });
      var yy = secili == null ? {} : yollar(secili), hedefler = Object.keys(yy).map(function (k) { return { to: yy[k][yy[k].length - 1].to, cok: yy[k].length > 1 }; });
      var gizle = anim ? anim.gizle : (surukle && surukle.aktif ? { yer: surukle.src === T.BAR ? "bar" + s.sira : surukle.src } : null);
      // son hamle izi
      if (s.son && s.son.to >= 0 && !anim) { cx.fillStyle = "rgba(255,210,94,.20)"; ucgen(cx, goruntu(s.son.to)); cx.fill(); }
      // hedefler
      hedefler.forEach(function (m) {
        var on = oneri && m.to === oneri.to;
        if (m.to === T.DIS) {
          cx.save(); cx.strokeStyle = "#5dffa8"; cx.lineWidth = 5; cx.shadowColor = "#5dffa8"; cx.shadowBlur = 18; yuvarlak(cx, DIS_X - 21, 440, 42, 276, 14); cx.stroke(); cx.restore();
          return;
        }
        cx.save(); cx.fillStyle = on ? "rgba(93,220,255,.34)" : "rgba(93,255,168,.30)"; cx.strokeStyle = on ? "#5ddcff" : "#5dffa8"; cx.lineWidth = 4; cx.shadowColor = cx.strokeStyle; cx.shadowBlur = 16;
        ucgen(cx, goruntu(m.to)); cx.fill(); cx.stroke(); cx.restore();
        var hk = hedefKonum(m.to, s.sira);
        cx.save(); cx.globalAlpha = 0.45; tas(cx, hk.x, hk.y, s.sira); cx.restore();
      });
      // noktalardaki taşlar
      for (var i = 0; i < 24; i++) {
        var v = s.n[i]; if (!v) continue;
        var p = v > 0 ? 0 : 1, adet = Math.abs(v);
        var gorunen = adet - (gizle && gizle.yer === i ? 1 : 0);
        for (var k = 0; k < gorunen; k++) {
          var q = tasKonum(i, k, gorunen), son = k === gorunen - 1;
          var vurgu = son && kaynaklar[i] ? (secili === i ? "#ffd25e" : "rgba(255,210,94,.55)") : null;
          tas(cx, q.x, q.y, p, vurgu);
        }
        if (gorunen > 5) { var qq = tasKonum(i, gorunen - 1, gorunen); sayiYazTas(qq.x, qq.y, gorunen, p); }
      }
      // bar
      [0, 1].forEach(function (p) {
        var adet = s.bar[p] - (gizle && gizle.yer === "bar" + p ? 1 : 0);
        for (var k = 0; k < adet; k++) { var b = barKonum(p, Math.min(k, 3)); tas(cx, b.x, b.y, p, k === adet - 1 && kaynaklar[T.BAR] && p === s.sira ? (secili === T.BAR ? "#ffd25e" : "rgba(255,210,94,.55)") : null); }
        if (adet > 1) { var bb = barKonum(p, Math.min(adet - 1, 3)); sayiYazTas(bb.x, bb.y, adet, p); }
      });
      // toplanan taşlar: sağ çerçevede yandan görünüm
      [0, 1].forEach(function (p) {
        var adet = s.off[p] - (gizle && gizle.yer === "off" + p ? 1 : 0);
        for (var k = 0; k < adet; k++) {
          var d = disKonum(p, k), w = 32;
          var gg = cx.createLinearGradient(d.x - w / 2, 0, d.x + w / 2, 0);
          if (p === 0) { gg.addColorStop(0, "#b49a6a"); gg.addColorStop(0.5, "#fffaf0"); gg.addColorStop(1, "#b49a6a"); } else { gg.addColorStop(0, "#5a0a16"); gg.addColorStop(0.5, "#e0404f"); gg.addColorStop(1, "#5a0a16"); }
          cx.fillStyle = gg; yuvarlak(cx, d.x - w / 2, d.y - 4.5, w, 9, 4); cx.fill();
          cx.strokeStyle = p === 0 ? "#8a7448" : "#3d0610"; cx.lineWidth = 1; cx.stroke();
        }
      });
      if (anim) tas(cx, anim.x, anim.y, anim.p);
      if (surukle && surukle.aktif && !anim) { cx.save(); cx.shadowColor = "rgba(0,0,0,.55)"; cx.shadowBlur = 22; cx.shadowOffsetY = 10; tas(cx, surukle.x, surukle.y, s.sira, "#ffd25e"); cx.restore(); }
      // pip sayıları (barın üst ve alt kutusu): görselde üstte "Siz", altta "Rakip" yazar
      [[ben, 204, 152], [1 - ben, 696, 642]].forEach(function (q) {
        var sirada = q[0] === s.sira && s.kazanan < 0;
        if (sirada) { cx.save(); cx.strokeStyle = "#ffd25e"; cx.lineWidth = 3; cx.shadowColor = "#ffd25e"; cx.shadowBlur = 14; yuvarlak(cx, 900, q[2], 80, 88, 18); cx.stroke(); cx.restore(); }
        cx.save(); cx.font = "800 38px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
        cx.fillStyle = "#fff"; cx.shadowColor = "#000"; cx.shadowBlur = 4; cx.fillText(String(T.pip(s, q[0])), BAR_X, q[1]); cx.restore();
      });
    }
    function animBaslat(eski, yeni) {
      var m = yeni.son; if (!m || m.p == null) return false;
      var p = m.p, from, to;
      if (m.from === T.BAR) from = barKonum(p, Math.max(0, Math.min(3, eski.bar[p] - 1)));
      else { var ea = Math.abs(eski.n[m.from]); from = tasKonum(m.from, ea - 1, ea); }
      var gizle;
      if (m.to === T.DIS) { to = disKonum(p, yeni.off[p] - 1); gizle = { yer: "off" + p }; }
      else { var ya = Math.abs(yeni.n[m.to]); to = tasKonum(m.to, ya - 1, ya); gizle = { yer: m.to }; }
      var t0 = performance.now(), sure = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 300;
      anim = { x: from.x, y: from.y, p: p, gizle: gizle };
      cancelAnimationFrame(raf);
      (function kare(t) {
        var u = Math.min(1, (t - t0) / sure), e = 1 - Math.pow(1 - u, 3), yay = Math.sin(Math.PI * u) * 60;
        anim.x = from.x + (to.x - from.x) * e; anim.y = from.y + (to.y - from.y) * e - yay;
        cizim();
        if (u < 1) raf = requestAnimationFrame(kare); else { anim = null; cizim(); ses(m.hit ? "kir" : "tas"); if (m.hit) titret(30); }
      })(t0);
      return true;
    }
    function nokta(ev) {
      var r = cv.getBoundingClientRect(), x = BX + (ev.clientX - r.left) / r.width * BW, y = BY + (ev.clientY - r.top) / r.height * BH;
      if (x >= 1526 && x <= 1590) return { tur: "dis" };
      if (x >= 898 && x <= 982) return { tur: "bar" };
      var enYakin = -1, fark = 1e9, ust = y < ORTA_Y;
      for (var gi = 0; gi < 24; gi++) { if (altta(gi) === ust) continue; var f = Math.abs(NX[gi] - x); if (f < fark) { fark = f; enYakin = gi; } }
      if (enYakin < 0 || fark > 46) return null;
      return { tur: "nokta", i: ben === 1 ? 23 - enYakin : enYakin };
    }
    cv.addEventListener("pointerdown", function (ev) {
      if (!durum || !etk || !etk.gecerli || !etk.gecerli.length || anim) return;
      var h = nokta(ev); if (!h) return;
      var g = etk.gecerli;
      var src = h.tur === "bar" ? T.BAR : (h.tur === "nokta" ? h.i : null);
      if (secili != null) {
        var hedef = h.tur === "dis" ? T.DIS : (h.tur === "nokta" ? h.i : null);
        var yo = hedef == null ? null : yollar(secili)[hedef];
        if (yo) { secili = null; oneri = null; oyna(yo); return; }
      }
      if (g.some(function (m) { return m.from === src; })) {
        // pulu tutup sürükleme (sahip 2026-11-30): parmak kayınca pul parmağı izler, bırakılan geçerli hedefe oynanır
        surukle = { src: src, cx0: ev.clientX, cy0: ev.clientY, aktif: false, onceki: secili };
        try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
        secili = secili === src ? null : src; oneri = null; ses("tik"); cizim(); return;
      }
      if (s0bar()) { secili = T.BAR; cizim(); return; }
      secili = null; oneri = null; cizim();
    });
    // seçili puldan gidilebilecek her hedef: tek zar ya da zarların toplamı (aynı pul art arda; sahip 2026-11-30)
    function yollar(src) {
      var o = {}; if (!durum || !etk || !etk.gecerli || !etk.gecerli.length) return o;
      (function ara(st, from, yol, ilk) {
        if (yol.length >= 4) return;
        var g = ilk ? etk.gecerli : T.gecerli(st);
        g.forEach(function (m) {
          if (m.from !== from) return;
          var y = yol.concat([{ from: m.from, to: m.to, die: m.die }]);
          if (!o.hasOwnProperty(m.to) || o[m.to].length > y.length) o[m.to] = y;
          if (m.to !== T.DIS) { var st2 = T.uygula(st, m); if (st2.kalan.length && st2.kazanan < 0) ara(st2, m.to, y, false); }
        });
      })(durum, src, [], true);
      return o;
    }
    function oyna(yol) { if (!yol || !yol.length) return; kuyruk = yol.slice(1); hamleCb(yol[0]); }
    function tahtaXY(ev) { var r = cv.getBoundingClientRect(); return { x: BX + (ev.clientX - r.left) / r.width * BW, y: BY + (ev.clientY - r.top) / r.height * BH }; }
    cv.addEventListener("pointermove", function (ev) {
      if (!surukle || anim) return;
      if (!surukle.aktif) { if (Math.abs(ev.clientX - surukle.cx0) + Math.abs(ev.clientY - surukle.cy0) < 10) return; surukle.aktif = true; secili = surukle.src; }
      var q = tahtaXY(ev); surukle.x = q.x; surukle.y = q.y; cizim();
    });
    cv.addEventListener("pointerup", function (ev) {
      var d = surukle; surukle = null; if (!d || !d.aktif) return;
      var h = nokta(ev), g = (etk && etk.gecerli) || [];
      var hedef = h && (h.tur === "dis" ? T.DIS : (h.tur === "nokta" ? h.i : null));
      var yo = hedef == null ? null : yollar(d.src)[hedef];
      if (yo && !anim) { secili = null; oneri = null; animAtla = yo.length === 1 ? 1 : 0; oyna(yo); return; }
      secili = d.src; cizim();
    });
    cv.addEventListener("pointercancel", function () { if (surukle) { surukle = null; cizim(); } });
    function s0bar() { return durum && durum.bar[durum.sira] > 0 && etk.gecerli.some(function (m) { return m.from === T.BAR; }); }
    cv.addEventListener("dblclick", function () {
      if (secili == null || !etk) return;
      var ms = etk.gecerli.filter(function (m) { return m.from === secili; });
      var hedefler = {}; ms.forEach(function (m) { hedefler[m.to] = m; });
      var k = Object.keys(hedefler); if (k.length === 1) { var m = hedefler[k[0]]; secili = null; hamleCb({ from: m.from, to: m.to, die: m.die }); }
    });

    this.ciz = function (s, benRenk, etkilesim) {
      var eski = oncekiDurum;
      ben = benRenk < 0 ? 0 : benRenk;
      etk = etkilesim;
      if (s && secili != null && !(etk && etk.gecerli && etk.gecerli.some(function (m) { return m.from === secili; }))) { secili = null; oneri = null; }
      if (s && s.zar && etk && etk.gecerli && s.bar[s.sira] > 0 && etk.gecerli.some(function (m) { return m.from === T.BAR; })) secili = T.BAR;
      durum = s;
      if (kuyruk.length) {
        var sn = kuyruk[0], ok = etk && etk.gecerli && etk.gecerli.some(function (m) { return m.from === sn.from && m.to === sn.to && m.die === sn.die; });
        if (!ok) kuyruk = [];
        else setTimeout(function devam() { if (anim) { setTimeout(devam, 60); return; } if (!kuyruk.length || kuyruk[0] !== sn) return; kuyruk.shift(); hamleCb(sn); }, 120);
      }
      var yeniHamle = s ? s.hamle : -1;
      if (s && eski && yeniHamle === oncekiHamle + 1 && s.son && s.son.p != null && JSON.stringify(eski.n) !== JSON.stringify(s.n)) { oncekiHamle = yeniHamle; oncekiDurum = T.kopya(s); if (!animAtla && animBaslat(eski, s)) return; if (animAtla) { animAtla = 0; ses(s.son.hit ? "kir" : "tas"); } }
      if (s && eski && s.zar && !eski.zar) ses("zar");
      oncekiHamle = yeniHamle; oncekiDurum = s ? T.kopya(s) : null;
      if (!cv.width) boyutla(); else cizim();
    };
    this.oner = function (m) { secili = m.from; oneri = m; cizim(); };
    // Select a real legal move with directions/shoulders; confirm through
    // the identical touch callback. No synthetic dice or bypass of turn rules.
    var padIndex=0,padKey="";
    this.pad=function(ad){
      var moves=etk&&etk.gecerli||[];
      if(!moves.length||anim||kuyruk.length)return false;
      var key=JSON.stringify(moves);
      if(padKey!==key){padKey=key;padIndex=0;}
      if(ad==="ArrowLeft"||ad==="ArrowUp"||ad==="LB"||ad==="LT")padIndex=(padIndex+moves.length-1)%moves.length;
      else if(ad==="ArrowRight"||ad==="ArrowDown"||ad==="RB"||ad==="RT")padIndex=(padIndex+1)%moves.length;
      else if(ad==="A"){var m=moves[padIndex];secili=null;oneri=null;padKey="";oyna([m]);return true;}
      else return false;
      this.oner(moves[padIndex]);return true;
    };
    this.yok = function () { cancelAnimationFrame(raf); try { if (ro) ro.disconnect(); } catch (e) {} cv.remove(); };
    requestAnimationFrame(boyutla);
  }

  // Quick Tavla uses the same one-session, ten-second transactional
  // seat search as the other actual two-player games. This module still
  // owns the true Tavla online board and the existing local bot engine.
  function hizliKontrol(v) {
    if (!v || !v.hizli || v.durum==="oyunda" || (v.hzSon && v.hzSon<=Date.now())) return;
    var ko=v.koltuk||{},a=v.uye||{};
    if (v.kur===uid && ko[0] && ko[1] && ko[0]!==ko[1] && a[ko[0]] && a[ko[1]] && !oda.hzBas) {
      oda.hzBas=1;oda.yigin=[];zarlar=[];zarIndeks=0;
      oda.ref.update({tavla:T.yeniOyun(),durum:"oyunda"}).then(function(){mesajGonder("Oyun başladı! 🎲");}).catch(function(){if(oda)oda.hzBas=0;});
    }
  }
  function hizli() {
    ac();if(oda)return true;bot=null;
    if(window.ArenaOda&&window.ArenaOda.hizli)return window.ArenaOda.hizli("tavla",function(){if(root&&root.classList.contains("ac")&&!oda)botBaslat();},function(){if(root&&root.classList.contains("ac")&&!oda)lobiCiz();});
    toast("Çevrimiçi eşleşme kullanılamıyor.");botBaslat();return true;
  }
  function hizliGir(kod,oturum,expectedUid,cleanup) {
    // Shared search committed both real seats and the Tavla game atomically.
    // No second member write or seat claim; bind the existing online board.
    if(oda)return false;bot=null;ac();
    return baglan().then(function(){if(root&&root.classList.contains("ac")&&!oda&&uid===expectedUid)odaGir(kod,oturum);else if(cleanup)cleanup();}).catch(function(){if(cleanup)cleanup();});
  }

  function padAction(ad,down){
    if(!root||!root.classList.contains("ac")||ekran==="lobi"||!tahta)return false;
    if(root.querySelector("#csPano")){if(ad==="B"||ad==="Select"||ad==="Start"){if(down)panoKapat();return true;}return false;}if(cekmeceAcik()){if(ad==="B"||ad==="Select"){if(down)cekmece(false);return true;}return false;}
    var s=bot?bot.s:oda&&oda.veri&&oda.veri.tavla?T.normal(oda.veri.tavla):null,ben=bot?0:benimRengim();
    if(!s||s.kazanan>=0)return false;
    if(!down)return true;
    if(ad==="Start"){ayarlarPano();return true;}
    if(ad==="Select"||ad==="B"){kapat();return true;}
    if(ad==="X"){var g=root.querySelector('[data-cs="geri"]:not(.pasif)');if(g)g.click();return true;}
    if(ad==="Y"){var h=root.querySelector('[data-cs="oneri"]:not(.pasif)');if(h)h.click();return true;}
    if(s.sira!==ben||(bot&&bot.dusun))return true;
    if(tahta.pad(ad))return true;
    if(ad==="A"){otoIptal();if(!s.zar){if(bot)botZar();else tavlaIslem("zar");}else if(!T.gecerli(s).length){if(bot)botSiraVer();else tavlaIslem("bitir");}return true;}
    return /^Arrow|^(LB|RB|LT|RT)$/.test(ad);
  }
  window.ArenaCanliSalon = {
    gamepad:padAction,
    hizli: hizli, hizliGir: hizliGir,
    ac: ac, kapat: kapat,
    bot: function () { ac(); if (oda) return true; botBaslat(); return true; },
    // Oyun Salonu lobisinden (salon-lobi.js): doğrudan açık oda kur
    odaKur: function () { ac(); if (oda) return true; bot = null; odaKur(true); return true; },
    // Bildirimden / Oyun Odası'ndan gelen kodla doğrudan masaya gir
    katil: function (kod) { if(window.ArenaOda&&window.ArenaOda.hizliIptal)window.ArenaOda.hizliIptal("tavla",false);ac(); if (oda && oda.kod === String(kod || "").toUpperCase()) return true; if (oda) { toast("Önce bu odadan çık."); return true; } bot = null; odayaKatil(kod); return true; },
    acikMi: function () { return !!(root && root.classList.contains("ac")); },
    // Salt okunur tanılama (test ve destek için): oyun durumu
    tani: function () { return { kod: oda && oda.kod, ekran: ekran, s: bot ? bot.s : (oda && oda.veri && oda.veri.tavla ? T.normal(oda.veri.tavla) : null) }; }
  };
})();
