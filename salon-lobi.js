/* Oyun Salonu lobisi (sahip 2026-12-16: "Okey, 101, Tavla, Batak açılış ekranı böyle olsun" + tasarım görseli).
   Yatay tam ekran: üstte profil + altın + simgeler, solda seçili oyunun logosu ve masa sahnesi, sağda 4 mod düğmesi
   (Bota Karşı Oyna, Online Oda Kur, Hızlı Oyun, Salonlara Katıl), altta oyun şeridi ve alt menü.
   Modlar mevcut oyun giriş noktalarını çağırır (masa-gercek.js, okey101.js, canli-salon.js); yeni oyun kuralı yoktur.
   Açık masalar Firebase salon/ilan düğümünden okunur (Canlı Salon / Oyun Odası ile aynı veri). */
(function () {
  "use strict";
  if (window.ArenaSalonLobi) return;
  var OYUN = ["okey", "yuzbir", "canliSalon", "batak"];
  var AD = { yuzbir: "101 Okey", okey: "Okey", canliSalon: "Tavla", batak: "Batak" };
  var ILAN = { yuzbir: "okey101", okey: "okey", canliSalon: "tavla", batak: "batak" };   // salon/ilan "oyun" alanı
  var KISI = { yuzbir: 4, okey: 4, canliSalon: 2, batak: 4 };
  var SAHNE = { yuzbir: "assets/salon/sahne-okey.webp", okey: "assets/salon/sahne-okey.webp", canliSalon: "assets/kart-ref/canliSalon.webp", batak: "assets/kart-ref/batak.webp" };
  var root = null, sec = "okey", panel = null, ilanRef = null, ilanlar = [];
  var hizliBekle = null, launchEpoch=0;
  function hizliIptal() { if (hizliBekle) clearTimeout(hizliBekle.t); hizliBekle = null; }

  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function hub() { return window.ArenaHub || {}; }
  function yakinda(n) { var H = hub(); if (H.soon) H.soon(n); }
  function toast(m) {
    if (!root) return; var t = root.querySelector(".sl-toast"); if (!t) return;
    t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("on"); }, 2600);
  }
  function yonEk() { try { var C = window.Capacitor; if (!C) return null; var p = C.Plugins && C.Plugins.ScreenOrientation; if (!p && typeof C.registerPlugin === "function") p = C.registerPlugin("ScreenOrientation"); return p || null; } catch (e) { return null; } }
  function yatay() { var p = yonEk(); try { if (p && p.lock) { p.lock({ orientation: "landscape" }).catch(function () {}); return; } } catch (e) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {}); } catch (e) {} }

  var SVG = {
    robot: '<svg viewBox="0 0 48 48"><rect x="9" y="14" width="30" height="24" rx="8" fill="#e8f6ff"/><rect x="13" y="19" width="22" height="13" rx="5" fill="#123a66"/><circle cx="19" cy="25.5" r="3" fill="#53e3ff"/><circle cx="29" cy="25.5" r="3" fill="#53e3ff"/><path d="M24 14V8" stroke="#e8f6ff" stroke-width="3"/><circle cx="24" cy="7" r="3" fill="#ffd34d"/><rect x="4" y="21" width="5" height="10" rx="2" fill="#e8f6ff"/><rect x="39" y="21" width="5" height="10" rx="2" fill="#e8f6ff"/></svg>',
    grup: '<svg viewBox="0 0 48 48"><circle cx="24" cy="16" r="7" fill="#ffd34d"/><path d="M11 38c0-8 6-13 13-13s13 5 13 13z" fill="#ffd34d"/><circle cx="11" cy="19" r="5" fill="#ffc21a"/><path d="M2 36c0-6 4-10 9-10 2 0 4 .5 5 1.5-3 2.5-5 6-5 10z" fill="#ffc21a"/><circle cx="37" cy="19" r="5" fill="#ffc21a"/><path d="M46 36c0-6-4-10-9-10-2 0-4 .5-5 1.5 3 2.5 5 6 5 10z" fill="#ffc21a"/></svg>',
    kure: '<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3"><circle cx="24" cy="24" r="17"/><ellipse cx="24" cy="24" rx="8" ry="17"/><path d="M7 24h34M10 15h28M10 33h28"/></svg>',
    kupa: '<svg viewBox="0 0 48 48"><path d="M14 6h20v10c0 7-4 12-10 12S14 23 14 16z" fill="#ffc21a"/><path d="M14 9H6c0 7 4 10 9 10M34 9h8c0 7-4 10-9 10" stroke="#ffc21a" stroke-width="3" fill="none"/><rect x="21" y="27" width="6" height="8" fill="#e59b0b"/><rect x="14" y="35" width="20" height="6" rx="2" fill="#ffc21a"/></svg>',
    grafik: '<svg viewBox="0 0 48 48"><rect x="6" y="26" width="8" height="16" rx="2" fill="#ffc21a"/><rect x="20" y="14" width="8" height="28" rx="2" fill="#ffc21a"/><rect x="34" y="20" width="8" height="22" rx="2" fill="#ffc21a"/></svg>',
    gorev: '<svg viewBox="0 0 48 48"><rect x="9" y="8" width="30" height="36" rx="4" fill="#f2b23a"/><rect x="17" y="4" width="14" height="8" rx="3" fill="#c47d0e"/><path d="M15 26l6 6 12-13" stroke="#2c8f3c" stroke-width="4" fill="none"/></svg>',
    market: '<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"><path d="M4 8h7l5 22h22l5-15H13"/><circle cx="19" cy="38" r="3" fill="#fff"/><circle cx="35" cy="38" r="3" fill="#fff"/></svg>',
    kasa: '<svg viewBox="0 0 48 48"><path d="M6 20c0-8 8-12 18-12s18 4 18 12z" fill="#b5651d"/><rect x="6" y="20" width="36" height="20" rx="3" fill="#8b4513"/><rect x="6" y="20" width="36" height="4" fill="#ffc21a"/><rect x="20" y="22" width="8" height="10" rx="2" fill="#ffc21a"/></svg>',
    tac: '<svg viewBox="0 0 48 48"><path d="M6 36l-2-22 11 9 9-15 9 15 11-9-2 22z" fill="#ffc21a" stroke="#a86a00" stroke-width="2"/><rect x="6" y="36" width="36" height="6" rx="2" fill="#e59b0b"/></svg>',
    hediye: '<svg viewBox="0 0 48 48"><rect x="6" y="18" width="36" height="8" rx="2" fill="#ffc21a"/><rect x="9" y="26" width="30" height="16" rx="2" fill="#f0a81a"/><rect x="21" y="18" width="6" height="24" fill="#d6332e"/><path d="M24 18c-4-8-12-8-11-3 1 3 7 3 11 3 4 0 10 0 11-3 1-5-7-5-11 3z" fill="#d6332e"/></svg>',
    zil: '<svg viewBox="0 0 48 48"><path d="M24 6c-8 0-13 6-13 14v9l-4 6h34l-4-6v-9c0-8-5-14-13-14z" fill="#ffc21a"/><circle cx="24" cy="40" r="4" fill="#e59b0b"/></svg>',
    ayar: '<svg viewBox="0 0 48 48"><path fill="#e6e9f0" d="M27 4l1.5 6 4.5 2 5.5-3 4 4-3 5.5 2 4.5 6 1.5v6l-6 1.5-2 4.5 3 5.5-4 4-5.5-3-4.5 2-1.5 6h-6l-1.5-6-4.5-2-5.5 3-4-4 3-5.5-2-4.5L4 27v-6l6-1.5 2-4.5-3-5.5 4-4 5.5 3 4.5-2L21 4z"/><circle cx="24" cy="24" r="7" fill="#20232b"/></svg>'
  };

  function css() {
    if (document.getElementById("salonLobiCss")) return;
    var st = document.createElement("style"); st.id = "salonLobiCss";
    st.textContent = [
      "#salonLobi{position:fixed;inset:0;z-index:100150;display:none;overflow:hidden;color:#fff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:#0a0716 url(assets/salon/arka.webp) center/cover;-webkit-tap-highlight-color:transparent;user-select:none}",
      "#salonLobi.ac{display:block}#salonLobi *{box-sizing:border-box}#salonLobi button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}",
      "#salonLobi::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 60% 55% at 32% 52%,#ffb34722,transparent 70%),linear-gradient(180deg,#0008,#0000 22%,#0000 70%,#000c)}",
      ".sl-ic{position:absolute;inset:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;padding:max(6px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(4px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));gap:1.2vh}",
      // üst çubuk
      ".sl-ust{display:flex;align-items:center;gap:1.2vw;height:clamp(38px,10vh,58px)}",
      ".sl-geri{width:clamp(36px,9vh,50px);height:clamp(36px,9vh,50px);border-radius:50%!important;background:radial-gradient(circle at 40% 30%,#3a2a12,#120c05)!important;border:2px solid #d9a43a!important;font-size:clamp(18px,4.6vh,26px)!important;color:#ffd34d!important;flex:none}",
      ".sl-prof{display:flex;align-items:center;gap:10px;height:100%;padding:3px 22px 3px 3px;border-radius:999px;background:linear-gradient(180deg,#1b1408e6,#0b0804e6);border:2px solid #c9932e;box-shadow:0 0 10px #000a;min-width:0}",
      ".sl-av{height:100%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 50% 35%,#d8dce6 0 22%,#0000 23%),radial-gradient(ellipse 60% 45% at 50% 100%,#d8dce6 0 60%,#0000 61%),#5a6070;border:2px solid #e3b44a}",
      ".sl-prof b{display:block;font-size:clamp(13px,3.4vh,19px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:22vw}.sl-prof small{display:block;white-space:nowrap;font-size:clamp(11px,2.8vh,15px);color:#ffe7a8;font-weight:700}",
      ".sl-bosluk{flex:1}",
      ".sl-para{display:flex;align-items:center;gap:8px;height:82%;padding:0 4px 0 4px;border-radius:999px;background:linear-gradient(180deg,#1b1408e6,#0b0804e6);border:2px solid #c9932e}",
      ".sl-para i{height:84%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 40% 35%,#ffe27a,#e4a412 70%,#a86a00);display:grid;place-items:center;font-style:normal;font-weight:900;color:#7a4a00;font-size:clamp(12px,3vh,18px)}",
      ".sl-para b{min-width:9vw;text-align:center;font-size:clamp(14px,3.6vh,20px)}.sl-para button{height:84%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 40% 35%,#7cf06c,#1fa33a)!important;font-size:clamp(16px,4vh,24px)!important;font-weight:900!important;line-height:1}",
      ".sl-sim{height:100%;aspect-ratio:1;border-radius:50%!important;background:radial-gradient(circle at 40% 30%,#2a1d0b,#0b0804)!important;border:2px solid #c9932e!important;display:grid!important;place-items:center;position:relative}.sl-sim svg{width:58%;height:58%}",
      // orta
      ".sl-orta{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:1.5vw;min-height:0}",
      ".sl-sol{position:relative;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}",
      ".sl-sahne{position:absolute;left:0;right:0;top:33%;bottom:0;background:center 55%/cover no-repeat;-webkit-mask:radial-gradient(ellipse 62% 60% at 50% 58%,#000 42%,transparent 100%);mask:radial-gradient(ellipse 62% 60% at 50% 58%,#000 42%,transparent 100%)}",
      ".sl-logo{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;justify-content:center;height:34%;pointer-events:none;z-index:2}",
      ".sl-logo img{height:100%;display:block}.sl-logo .tac{position:absolute;top:-4%;left:50%;transform:translateX(-50%);height:34%}",
      ".sl-logo b{position:relative;top:14%;padding:0 .2em;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:900;font-size:clamp(24px,8.5vh,54px);line-height:1;white-space:nowrap;background:linear-gradient(180deg,#fff6c4 0%,#ffd34d 35%,#e39b12 60%,#ffe48a 80%,#b06d00 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #5a3300) drop-shadow(0 0 12px #ffb34799)}",
      ".sl-sag{display:flex;flex-direction:column;justify-content:center;gap:1.6vh;padding:1.4vh 1vw;border-radius:18px;background:#0c0805b3;border:2px solid #c9932e;box-shadow:0 0 18px #000b,inset 0 0 20px #ffb3471a;min-height:0}",
      ".sl-mod{position:relative;display:flex!important;align-items:center;gap:1.4vw;width:100%;flex:1 1 0;min-height:0!important;max-height:17vh;padding:0 2.6vw 0 1.2vw!important;border-radius:16px!important;text-align:left;box-shadow:inset 0 2px 0 #ffffff55,inset 0 -3px 0 #0004,0 3px 8px #000a;transition:transform .1s}",
      ".sl-mod:active{transform:scale(.97)}.sl-mod svg{height:70%;max-height:46px;aspect-ratio:1;flex:none;filter:drop-shadow(0 2px 2px #0008)}",
      ".sl-mod b{display:block;font-size:clamp(14px,4.4vh,24px);font-weight:900;text-shadow:0 2px 2px #0008;white-space:nowrap}.sl-mod small{display:block;font-size:clamp(10px,2.7vh,14px);opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".sl-mod span{min-width:0;flex:1}.sl-mod::after{content:'›';position:absolute;right:1.2vw;top:50%;transform:translateY(-54%);font-size:clamp(26px,7vh,40px);font-weight:900}",
      ".sl-mod.y{background:linear-gradient(180deg,#3ccf4e,#13802a)!important;border:2px solid #9bff8a!important}.sl-mod.m{background:linear-gradient(180deg,#2f7bff,#1440b8)!important;border:2px solid #8cc0ff!important}",
      ".sl-mod.p{background:linear-gradient(180deg,#8d43f0,#4c1a9c)!important;border:2px solid #cfa2ff!important}.sl-mod.a{background:linear-gradient(180deg,#b9832a,#6a4312)!important;border:2px solid #ffd27a!important}",
      // oyun şeridi
      ".sl-serit{display:flex;align-items:center;justify-content:center;gap:1.2vw;height:clamp(64px,21vh,124px)}",
      ".sl-ok{height:46%;aspect-ratio:1;border-radius:12px!important;background:linear-gradient(180deg,#2a1d0b,#0b0804)!important;border:2px solid #c9932e!important;color:#ffd34d!important;font-size:clamp(18px,5vh,30px)!important;font-weight:900!important;flex:none}",
      ".sl-oyunlar{display:flex;gap:1.2vw;height:100%;overflow-x:auto;scrollbar-width:none;scroll-behavior:smooth}.sl-oyunlar::-webkit-scrollbar{display:none}",
      ".sl-oy{height:100%;aspect-ratio:247/170;flex:none;border-radius:16px!important;overflow:hidden;background-color:#0000!important;background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important;opacity:.82;transform:scale(.94);transition:transform .15s,opacity .15s,box-shadow .15s}",
      ".sl-oy.on{opacity:1;transform:none;box-shadow:0 0 0 2px #ffd34d,0 0 18px #ffb347}",
      // alt menü
      ".sl-alt{position:relative;display:grid;grid-template-columns:repeat(3,1fr) 1.5fr repeat(3,1fr);align-items:end;height:clamp(44px,13vh,74px);padding:0 1vw;border-radius:22px 22px 0 0;background:linear-gradient(180deg,#1b1408f2,#080503f2);border:2px solid #c9932e;border-bottom:0}",
      ".sl-alt>button{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:100%;font-size:clamp(10px,2.8vh,15px);font-weight:700}.sl-alt>button svg{height:52%;max-height:34px;aspect-ratio:1}",
      ".sl-merkez{align-self:stretch;position:relative;margin-top:-3.4vh;border-radius:20px!important;background:linear-gradient(180deg,#2a1d0b,#0b0804)!important;border:2.5px solid #ffc94d!important;box-shadow:0 0 14px #ffb34777}",
      ".sl-merkez b{font-family:Georgia,serif;font-style:italic;font-weight:900;font-size:clamp(16px,5.4vh,30px);white-space:nowrap;background:linear-gradient(180deg,#fff2b0,#ffc21a 55%,#c27b00);-webkit-background-clip:text;background-clip:text;color:transparent}",
      // panel (salonlar)
      ".sl-panel{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:#000b}",
      ".sl-panel>div{width:min(92vw,560px);max-height:94vh;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:20px;background:linear-gradient(180deg,#24190b,#0d0905);border:2px solid #c9932e;box-shadow:0 0 30px #000}",
      ".sl-panel h3{margin:0;text-align:center;color:#ffd34d;font-size:20px}.sl-panel .sat{display:flex;gap:8px}.sl-panel input{flex:1;min-width:0;height:42px;border-radius:12px;border:2px solid #c9932e;background:#0006;color:#fff;font-size:18px;font-weight:800;letter-spacing:.3em;text-align:center;text-transform:uppercase}",
      ".sl-btn{height:42px;padding:0 16px!important;border-radius:12px!important;font-weight:900!important;background:linear-gradient(180deg,#ffd35a,#e39a14)!important;color:#3a2200!important}.sl-btn.gri{background:#ffffff1f!important;color:#fff!important}",
      ".sl-liste{overflow:auto;display:flex;flex-direction:column;gap:6px;min-height:60px}.sl-satir{display:flex!important;align-items:center;gap:10px;padding:8px 12px!important;border-radius:12px!important;background:#ffffff12!important;text-align:left}.sl-satir b{flex:1}.sl-satir small{color:#ffe7a8}.sl-bos{text-align:center;color:#ffffffaa;padding:12px}",
      ".sl-para.el i{background:radial-gradient(circle at 40% 35%,#bff4ff,#2fa8e8 70%,#155c9a);font-size:clamp(11px,2.6vh,16px)}.sl-para.el b{min-width:6vw}",
      ".sl-alt>button.nokta::before,.sl-sim.nokta::before{content:'';position:absolute;margin:-3.2vh 0 0 4.2vh;width:11px;height:11px;border-radius:50%;background:#ff2d3a;box-shadow:0 0 6px #ff2d3a}.sl-alt>button{position:relative}",
      ".sl-gorev{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;background:#ffffff12}.sl-gorev>span{flex:1;min-width:0}.sl-gorev b{display:block;font-size:15px}.sl-gorev small{color:#ffe7a8;font-weight:700}",
      ".sl-gorev i{display:block;height:6px;margin-top:5px;border-radius:9px;background:#ffffff22;overflow:hidden}.sl-gorev u{display:block;height:100%;background:linear-gradient(90deg,#ffd35a,#3ccf4e)}.sl-gorev em{font-style:normal;font-weight:800;color:#cfe8ff;white-space:nowrap}.sl-gorev.bitti{opacity:.6}.sl-gorev .sl-btn{height:36px}",
      ".sl-not{margin:0;text-align:center;font-size:12px;color:#ffffffaa}.sl-btn:disabled{opacity:.45}",
      ".sl-kasa{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap}.sl-kasa p{margin:0;font-weight:700;white-space:nowrap}.sl-sandik{width:64px;height:64px;filter:grayscale(.5) brightness(.8)}.sl-sandik svg{width:100%;height:100%}.sl-sandik.hazir{filter:none;animation:slSal 1.2s ease-in-out infinite}.sl-sandik.acildi{animation:slAc .6s ease-out}",
      "@keyframes slSal{0%,100%{transform:rotate(0)}25%{transform:rotate(-6deg)}75%{transform:rotate(6deg)}}@keyframes slAc{0%{transform:scale(1.3);filter:drop-shadow(0 0 20px #ffd34d)}100%{transform:none}}",
      ".sl-boz span{white-space:nowrap}.sl-boz{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;border-radius:12px;background:#ffffff12;font-weight:700}",
      ".sl-hero{position:absolute;left:0;top:0;background:center top/cover no-repeat;pointer-events:none;-webkit-mask:linear-gradient(90deg,#000 86%,transparent),linear-gradient(180deg,#000 88%,transparent);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,#000 86%,transparent),linear-gradient(180deg,#000 88%,transparent);mask-composite:intersect}",
      ".sl-ic>.sl-ust,.sl-ic>.sl-orta,.sl-ic>.sl-serit,.sl-ic>.sl-alt{position:relative;z-index:1}",
      ".sl-hero b{position:absolute;left:58%;top:43%;transform:translate(-50%,-50%);white-space:nowrap;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:900;line-height:1;background:linear-gradient(180deg,#fff6c4 0%,#ffd34d 35%,#e39b12 60%,#ffe48a 80%,#b06d00 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #5a3300) drop-shadow(0 0 12px #ffb34799)}",
      ".sl-sim{position:relative}.sl-sim.nokta::before{margin:0;top:2px;right:2px}",
      ".sl-gunler{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}.sl-gun{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;border-radius:12px;background:#ffffff12;border:2px solid transparent}.sl-gun small{font-size:11px;color:#ffffffaa}.sl-gun b{font-size:22px}.sl-gun em{font-style:normal;font-weight:800;font-size:12px;color:#ffe7a8;white-space:nowrap}",
      ".sl-gun.al{opacity:.45}.sl-gun.al b::after{content:'✓';position:absolute;margin-left:-4px;color:#3ccf4e}.sl-gun.bu{border-color:#ffd34d;box-shadow:0 0 12px #ffd34d88;background:#ffd34d22}",
      ".sl-toast{position:absolute;left:50%;bottom:16vh;transform:translateX(-50%);z-index:6;padding:9px 18px;border-radius:999px;background:#000d;border:1px solid #c9932e;font-weight:700;opacity:0;pointer-events:none;transition:opacity .2s;white-space:nowrap}.sl-toast.on{opacity:1}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function altin() { try { return window.Ekonomi && window.Ekonomi.altin ? Number(window.Ekonomi.altin()).toLocaleString("tr-TR") : "0"; } catch (e) { return "0"; } }
  function adim() { try { var a = window.Ekonomi && window.Ekonomi.ad && window.Ekonomi.ad(); if (a && a !== "Oyuncu") return a; } catch (e) {} try { var u = firebase.auth().currentUser; if (u && u.displayName) return u.displayName; } catch (e) {} return "Misafir Oyuncu"; }

  function ciz() {
    var h = '<div class="sl-ic"><div class="sl-hero" style="background-image:url(assets/salon/hero-' + sec + '.webp?v=1)">' + (sec === "yuzbir" ? "<b>101 Okey</b>" : "") + "</div>";
    h += '<div class="sl-ust"><button class="sl-geri" data-sl="kapat" aria-label="Ana sayfa">←</button>' +
      '<button class="sl-prof" data-sl="profil"><i class="sl-av"></i><span><b>' + esc(adim()) + '</b><small>★ Oyun Salonu</small></span></button><span class="sl-bosluk"></span>' +
      '<div class="sl-para"><i>$</i><b id="slAltin">' + altin() + '</b><button data-sl="altin" aria-label="Altın al">+</button></div>' +
      '<div class="sl-para el"><i>💎</i><b id="slElmas">' + Number(elmas()).toLocaleString("tr-TR") + '</b><button data-sl="kasa" aria-label="Elmas">+</button></div>' +
      '<button class="sl-sim" data-sl="lig" aria-label="Sıralama">' + SVG.tac + '</button><button class="sl-sim" data-sl="hediye" aria-label="Günlük ödül">' + SVG.hediye + '</button>' +
      '<button class="sl-sim" data-sl="zil" aria-label="Bildirimler">' + SVG.zil + '</button><button class="sl-sim" data-sl="ayar" aria-label="Ayarlar">' + SVG.ayar + "</button></div>";
    h += '<div class="sl-orta"><div class="sl-sol"></div>';
    h += '<div class="sl-sag">' +
      // sahip 2026-12-19: "Bota karşı" ayrı seçenek değil; Hemen Oyna rakip bulamazsa 15 sn'de bot oturur, zorluğu buradan
      '<button class="sl-mod p" data-sl="hizli">' + SVG.kure + "<span><b>Hemen Oyna</b><small>Sana yakın seviyede rakip; " + (sec==="canliSalon"?10:15) + " sn'de bulunmazsa bot</small></span></button>" +
      '<button class="sl-mod m" data-sl="kur">' + SVG.grup + "<span><b>Oda Kur</b><small>Kendi masanı oluştur, arkadaşlarını davet et</small></span></button>" +
      '<button class="sl-mod y" data-sl="zorluk">' + SVG.robot + "<span><b>Zorluk: " + zrAd() + "</b><small>Botların gücü · dokun: Kolay, Orta, Zor, Çok zor</small></span></button>" +
      '<button class="sl-mod a" data-sl="salonlar">' + SVG.grup + "<span><b>Salonlara Katıl</b><small>Açık masaları gör, hemen katıl</small></span></button></div></div>";
    h += '<div class="sl-serit"><button class="sl-ok" data-sl="onceki" aria-label="Önceki">‹</button><div class="sl-oyunlar">' +
      OYUN.map(function (k) { return '<button class="sl-oy' + (k === sec ? " on" : "") + '" data-sl="sec" data-k="' + k + '" aria-label="' + AD[k] + '" style="background-image:url(assets/salon/k-' + k + '.webp)"></button>'; }).join("") +
      '</div><button class="sl-ok" data-sl="sonraki" aria-label="Sonraki">›</button></div>';
    h += '<div class="sl-alt"><button data-sl="lig">' + SVG.kupa + "Sıralama</button><button data-sl=\"profil\">" + SVG.grafik + "İstatistik</button><button data-sl=\"arkadas\">" + SVG.grup + "Arkadaşlar</button>" +
      '<button class="sl-merkez" data-sl="salonlar"><b>Oyun Salonu</b></button>' +
      '<button data-sl="gorev">' + SVG.gorev + "Görevler</button><button data-sl=\"altin\">" + SVG.market + "Market</button><button data-sl=\"kasa\">" + SVG.kasa + "Kasa</button></div>";
    h += '</div><div class="sl-toast"></div>';
    root.innerHTML = h;
    heroYerles(); setTimeout(heroYerles, 0); setTimeout(heroYerles, 250);
    ustYaz();
    var s = root.querySelector(".sl-oy.on"); if (s && s.scrollIntoView) try { s.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) {}
  }

  // ------------------------------------------------------------- modlar (mevcut oyun giriş noktaları)
  function oyunBaslat(f) { oyunSay(sec, true); kapat(true); var token=++launchEpoch; setTimeout(function () { if(sec==="canliSalon"&&token!==launchEpoch)return; try { f(); } catch (e) { console.error("Oyun Salonu:", e); } }, 30); }
  function botla(k) {
    if (k === "yuzbir" && window.ArenaOkey101) return oyunBaslat(function () { window.ArenaOkey101.bot(); });
    if (k === "canliSalon" && window.ArenaCanliSalon) return oyunBaslat(function () { window.ArenaCanliSalon.bot(); });
    if (window.ArenaGercekMasa && window.ArenaGercekMasa.ac) return oyunBaslat(function () { window.ArenaGercekMasa.ac(k); });
    toast("Bu oyun şu anda açılamadı.");
  }
  function odaKur(k) {
    if (k === "yuzbir" && window.ArenaOkey101) return oyunBaslat(function () { (window.ArenaOkey101.odaKur || window.ArenaOkey101.online)(); });
    if (k === "canliSalon" && window.ArenaCanliSalon) return oyunBaslat(function () { (window.ArenaCanliSalon.odaKur || window.ArenaCanliSalon.ac)(); });
    if (window.ArenaGercekMasa && window.ArenaGercekMasa.onlineKur) return oyunBaslat(function () { window.ArenaGercekMasa.onlineKur(true, k); });
    toast("Online masa şu anda kurulamadı.");
  }
  function katil(k, kod) {
    kod = String(kod || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
    if (kod.length !== 5) { toast("Oda kodu 5 karakter olmalı."); return; }
    if (k === "yuzbir" && window.ArenaOkey101) return oyunBaslat(function () { window.ArenaOkey101.katil(kod); });
    if (k === "canliSalon" && window.ArenaCanliSalon) return oyunBaslat(function () { window.ArenaCanliSalon.katil(kod); });
    if (window.ArenaGercekMasa && window.ArenaGercekMasa.onlineKatil) return oyunBaslat(function () { window.ArenaGercekMasa.onlineKatil(kod); });
    toast("Masaya katılınamadı.");
  }
  function salonRef() {
    return new Promise(function (ok, hata) {
      var bas = Date.now();
      (function bekle() {
        try {
          if (typeof firebase !== "undefined" && firebase.apps && firebase.apps.length && firebase.database) {
            var u = firebase.auth().currentUser;
            if (u) { ok(firebase.database().ref("apps/" + (window.ARENA_APP || "arena") + "/salon")); return; }
            if (!bekle.anon) { bekle.anon = 1; try { firebase.auth().signInAnonymously().catch(function () {}); } catch (_) {} }
          }
        } catch (e) {}
        if (Date.now() - bas > 8000) { hata(new Error("baglanti")); return; }
        setTimeout(bekle, 250);
      })();
    });
  }
  function uygunIlanlar(k, v) {
    var a = [];
    if (v) Object.keys(v).forEach(function (kod) {
      var x = v[kod]; if (!x || x.oyun !== ILAN[k]) return;
      if (Date.now() - (x.t || 0) > 3 * 3600 * 1000) return;
      a.push({ kod: kod, ad: x.ad || "Oyuncu", kisi: x.kisi | 0, durum: x.durum || "bekliyor", t: x.t || 0, p: x.p || null });
    });
    a.sort(function (p, q) { return q.t - p.t; });
    return a;
  }
  function zrAd() { return window.ArenaZorluk ? window.ArenaZorluk.ad(window.ArenaZorluk.al(sec)) : "Orta"; }
  function hizli(k) {
    if (hizliBekle && hizliBekle.k === k) return;
    hizliIptal();
    if (k === "canliSalon" && window.ArenaCanliSalon && window.ArenaCanliSalon.hizli) return oyunBaslat(function () { window.ArenaCanliSalon.hizli(); });
    var h = { k: k, t: null }; hizliBekle = h;
    function aktif() { return hizliBekle === h && root && root.classList.contains("ac") && sec === k; }
    function yerel() { if (!aktif()) return; hizliIptal(); botla(k); }
    h.t = setTimeout(yerel, 15000);
    toast("Sana yakın seviyede masa aranıyor…");
    salonRef().then(function (s) {
      if (!aktif()) return null;
      return s.child("ilan").orderByChild("t").limitToLast(60).once("value");
    }).then(function (snap) {
      if (!aktif() || !snap) return;
      var bos = uygunIlanlar(k, snap.val()).filter(function (x) { return x.durum === "bekliyor" && x.kisi < KISI[k]; });
      // önce oyun puanı / seviye / çip yakın olan masa (eslesme.js)
      if (bos.length && window.ArenaEslesme) { var ben = window.ArenaEslesme.profil(k); bos.sort(function (a, b) { return window.ArenaEslesme.mesafe(ben, a.p) - window.ArenaEslesme.mesafe(ben, b.p) || b.t - a.t; }); }
      if (bos.length) { hizliIptal(); katil(k, bos[0].kod); return; }
      toast("Açık masa yok, yeni masa kuruluyor…");
      setTimeout(function () { if (!aktif()) return; hizliIptal(); odaKur(k); }, 900);
    }).catch(yerel);
  }
  function ilanBirak() { if (ilanRef) { try { ilanRef.off(); } catch (e) {} ilanRef = null; } }
  function salonlar(k) {
    panelKapat();
    panel = document.createElement("div"); panel.className = "sl-panel";
    panel.innerHTML = '<div><h3>' + esc(AD[k]) + ' · Açık Masalar</h3><div class="sat"><input id="slKod" maxlength="5" placeholder="KOD" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="sl-btn" data-sl="kodla">Kodla katıl</button></div>' +
      '<div class="sl-liste" id="slListe"><div class="sl-bos">Yükleniyor…</div></div><div class="sat"><button class="sl-btn gri" data-sl="panelKapat" style="flex:1">Kapat</button><button class="sl-btn" data-sl="kur" style="flex:1">Yeni masa kur</button></div></div>';
    root.appendChild(panel);
    var inp = panel.querySelector("#slKod"); inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); katil(sec, inp.value); } });
    salonRef().then(function (s) {
      if (!panel) return;
      ilanRef = s.child("ilan").orderByChild("t").limitToLast(60);
      ilanRef.on("value", function (snap) {
        var l = panel && panel.querySelector("#slListe"); if (!l) { ilanBirak(); return; }
        ilanlar = uygunIlanlar(k, snap.val());
        l.innerHTML = ilanlar.length ? ilanlar.map(function (x) { return '<button class="sl-satir" data-sl="ilan" data-kod="' + esc(x.kod) + '"><span>🎴</span><b>' + esc(x.ad) + "</b><small>" + x.kisi + "/" + KISI[k] + " · " + (x.durum === "bekliyor" ? "bekliyor" : "oyunda") + "</small></button>"; }).join("") : '<div class="sl-bos">Şu an açık ' + esc(AD[k]) + " masası yok. İlk masayı sen kur!</div>";
      }, function () { var l = panel && panel.querySelector("#slListe"); if (l) l.innerHTML = '<div class="sl-bos">Açık masalar okunamadı.</div>'; });
    }).catch(function () { var l = panel && panel.querySelector("#slListe"); if (l) l.innerHTML = '<div class="sl-bos">Çevrimiçi bağlantı kurulamadı. İnternetini kontrol et.</div>'; });
  }
  function panelKapat() { ilanBirak(); clearTimeout(kasaT); if (panel) { panel.remove(); panel = null; } ustYaz(); }

  // ------------------------------------------------------------- Elmas, Görevler, Kasa (sahip 2026-12-16)
  var MASA = { yuzbir: 1, okey: 1, canliSalon: 1, batak: 1 };
  function gunAnahtar() { var d = new Date(); return "arenaGorev_" + d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function gorevVeri() { var v = null; try { v = JSON.parse(localStorage.getItem(gunAnahtar()) || "null"); } catch (e) {} if (!v || typeof v !== "object") v = {}; v.oyun = v.oyun || []; v.masa = v.masa || []; v.al = v.al || {}; v.kasa = v.kasa | 0; return v; }
  function gorevYaz(v) { try { localStorage.setItem(gunAnahtar(), JSON.stringify(v)); } catch (e) {} }
  function oyunSay(id, masa) { if (!id) return; var v = gorevVeri(); v.oyun.push(id); if (v.oyun.length > 200) v.oyun = v.oyun.slice(-200); if (masa) v.masa.push(id); gorevYaz(v); }
  // Ana sayfadan açılan oyunlar (masa oyunları lobiden başlarken ayrıca sayılır; lobinin açılması oyun sayılmaz)
  window.addEventListener("arena:game-start", function (e) { var id = e.detail && e.detail.id; if (id && !MASA[id]) oyunSay(id, false); });
  function farkli(a) { var o = {}; a.forEach(function (x) { o[x] = 1; }); return Object.keys(o).length; }
  var GOREV = [
    { id: "g1", ad: "Bugün 1 oyun oyna", hedef: 1, ol: function (v) { return v.oyun.length; }, odul: { altin: 50 } },
    { id: "g2", ad: "3 farklı oyun oyna", hedef: 3, ol: function (v) { return farkli(v.oyun); }, odul: { elmas: 2 } },
    { id: "g3", ad: "Oyun Salonu'nda 1 masa oyunu oyna", hedef: 1, ol: function (v) { return v.masa.length; }, odul: { altin: 100 } },
    { id: "g4", ad: "2 farklı masa oyunu oyna", hedef: 2, ol: function (v) { return farkli(v.masa); }, odul: { elmas: 3 } },
    { id: "g5", ad: "Bugün 5 oyun oyna", hedef: 5, ol: function (v) { return v.oyun.length; }, odul: { elmas: 5 } },
    { id: "g6", ad: "Kasayı aç", hedef: 1, ol: function (v) { return v.kasa; }, odul: { elmas: 1 } }
  ];
  function elmas() { try { return window.Ekonomi && window.Ekonomi.elmas ? window.Ekonomi.elmas() : 0; } catch (e) { return 0; } }
  function odulVer(o) { try { if (o.altin && window.Ekonomi && window.Ekonomi.ekle) window.Ekonomi.ekle(o.altin); if (o.elmas && window.Ekonomi && window.Ekonomi.elmasEkle) window.Ekonomi.elmasEkle(o.elmas); } catch (e) {} }
  function odulYaz(o) { return (o.altin ? "🪙 " + o.altin + " altın" : "") + (o.altin && o.elmas ? " + " : "") + (o.elmas ? "💎 " + o.elmas + " elmas" : ""); }
  function gorevHazir() { var v = gorevVeri(); return GOREV.some(function (g) { return !v.al[g.id] && g.ol(v) >= g.hedef; }); }
  var KASA_SURE = 4 * 3600 * 1000, BOZ_ELMAS = 5, BOZ_ALTIN = 250;
  function kasaZaman() { var t = 0; try { t = Number(localStorage.getItem("arenaKasaSon")) || 0; } catch (e) {} return t; }
  function kasaKalan() { return Math.max(0, kasaZaman() + KASA_SURE - Date.now()); }
  function sureYaz(ms) { var s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sn = s % 60; return (h ? h + " sa " : "") + (h || m ? m + " dk " : "") + (h ? "" : sn + " sn"); }
  function gorevler() {
    panelKapat();
    var v = gorevVeri();
    panel = document.createElement("div"); panel.className = "sl-panel";
    panel.innerHTML = '<div><h3>📋 Günlük Görevler</h3><div class="sl-liste">' + GOREV.map(function (g) {
      var n = Math.min(g.hedef, g.ol(v)), al = !!v.al[g.id], tamam = n >= g.hedef;
      return '<div class="sl-gorev' + (al ? " bitti" : "") + '"><span><b>' + esc(g.ad) + "</b><small>" + odulYaz(g.odul) + '</small><i><u style="width:' + Math.round(n / g.hedef * 100) + '%"></u></i></span>' +
        (al ? '<em>✓ Alındı</em>' : tamam ? '<button class="sl-btn" data-sl="gorevAl" data-g="' + g.id + '">Al</button>' : "<em>" + n + "/" + g.hedef + "</em>") + "</div>";
    }).join("") + '</div><p class="sl-not">Görevler her gün gece yarısı yenilenir.</p><div class="sat"><button class="sl-btn gri" data-sl="panelKapat" style="flex:1">Kapat</button></div></div>';
    root.appendChild(panel);
  }
  function gorevAl(gid) {
    var v = gorevVeri(), g = GOREV.filter(function (x) { return x.id === gid; })[0];
    if (!g || v.al[gid] || g.ol(v) < g.hedef) return;
    v.al[gid] = 1; gorevYaz(v); odulVer(g.odul); bildirimEkle("📋 " + g.ad + ": " + odulYaz(g.odul)); ustYaz(); gorevler(); toast("Ödül alındı: " + odulYaz(g.odul));
  }
  var kasaT = 0;
  function kasa() {
    panelKapat();
    panel = document.createElement("div"); panel.className = "sl-panel";
    panel.innerHTML = '<div><h3>🧰 Kasa</h3><div class="sl-kasa"><div class="sl-sandik' + (kasaKalan() ? "" : " hazir") + '">' + SVG.kasa + '</div><p id="slKasaYazi"></p><button class="sl-btn" data-sl="kasaAc" id="slKasaAc">Kasayı aç</button></div>' +
      '<div class="sl-boz"><span>💎 ' + BOZ_ELMAS + ' elmas → 🪙 ' + BOZ_ALTIN + ' altın</span><button class="sl-btn" data-sl="boz"' + (elmas() < BOZ_ELMAS ? " disabled" : "") + '>Bozdur</button></div>' +
      '<p class="sl-not">Kasa her 4 saatte bir ücretsiz açılır: altın ve elmas çıkar.</p><div class="sat"><button class="sl-btn gri" data-sl="panelKapat" style="flex:1">Kapat</button></div></div>';
    root.appendChild(panel); kasaSaat();
  }
  function kasaSaat() {
    clearTimeout(kasaT);
    var y = panel && panel.querySelector("#slKasaYazi"), b = panel && panel.querySelector("#slKasaAc"); if (!y || !b) return;
    var k = kasaKalan();
    y.textContent = k ? "Sonraki kasa: " + sureYaz(k) : "Kasa hazır! Aç ve ödülünü al.";
    b.disabled = !!k; if (k) kasaT = setTimeout(kasaSaat, 1000);
  }
  function kasaAc() {
    if (kasaKalan()) return;
    var o = { altin: 40 + Math.floor(Math.random() * 111), elmas: 1 + Math.floor(Math.random() * 3) };
    try { localStorage.setItem("arenaKasaSon", String(Date.now())); } catch (e) {}
    var v = gorevVeri(); v.kasa = (v.kasa | 0) + 1; gorevYaz(v);
    odulVer(o); bildirimEkle("🧰 Kasa: " + odulYaz(o)); ustYaz(); kasa();
    var s = panel && panel.querySelector(".sl-sandik"); if (s) s.classList.add("acildi");
    toast("Kasadan çıktı: " + odulYaz(o));
  }
  function boz() {
    if (elmas() < BOZ_ELMAS) { toast("Yeterli elmas yok."); return; }
    try { window.Ekonomi.elmasEkle(-BOZ_ELMAS); window.Ekonomi.ekle(BOZ_ALTIN); } catch (e) {}
    ustYaz(); kasa(); toast("💎 " + BOZ_ELMAS + " elmas → 🪙 " + BOZ_ALTIN + " altın");
  }
  // ------------------------------------------------------------- Günlük ödül (7 günlük seri) ve bildirimler
  var HEDIYE = [{ altin: 50 }, { altin: 75 }, { elmas: 1 }, { altin: 120 }, { elmas: 2 }, { altin: 200 }, { altin: 300, elmas: 5 }];
  function gunNo(t) { var d = new Date(t); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  function hediyeVeri() { var v = null; try { v = JSON.parse(localStorage.getItem("arenaGunlukOdul") || "null"); } catch (e) {} return v && typeof v === "object" ? v : { son: -1, seri: 0 }; }
  function hediyeDurum() { // { hazir, gun (0..6) }
    var v = hediyeVeri(), bugun = gunNo(Date.now());
    if (v.son === bugun) return { hazir: false, gun: (v.seri - 1) % 7, alindi: true };
    var seri = v.son === bugun - 1 ? v.seri : 0;
    return { hazir: true, gun: seri % 7 };
  }
  function hediye() {
    panelKapat();
    var d = hediyeDurum();
    panel = document.createElement("div"); panel.className = "sl-panel";
    panel.innerHTML = '<div><h3>🎁 Günlük Ödül</h3><div class="sl-gunler">' + HEDIYE.map(function (o, i) {
      var cls = i < d.gun || (d.alindi && i === d.gun) ? " al" : i === d.gun && d.hazir ? " bu" : "";
      return '<div class="sl-gun' + cls + '"><small>' + (i + 1) + '. Gün</small><b>' + (o.elmas && !o.altin ? "💎" : o.elmas ? "🎁" : "🪙") + "</b><em>" + (o.altin ? o.altin : "") + (o.altin && o.elmas ? "+" : "") + (o.elmas ? o.elmas + "💎" : "") + "</em></div>";
    }).join("") + '</div><p class="sl-not">' + (d.hazir ? "Her gün gir, seriyi bozma: 7. gün büyük ödül!" : "Bugünün ödülünü aldın. Yarın yine gel!") + '</p><div class="sat">' +
      (d.hazir ? '<button class="sl-btn" data-sl="hediyeAl" style="flex:1">Ödülü al</button>' : "") + '<button class="sl-btn gri" data-sl="panelKapat" style="flex:1">Kapat</button></div></div>';
    root.appendChild(panel);
  }
  function hediyeAl() {
    var d = hediyeDurum(); if (!d.hazir) return;
    var v = hediyeVeri(), bugun = gunNo(Date.now());
    v.seri = (v.son === bugun - 1 ? v.seri : 0) + 1; v.son = bugun;
    try { localStorage.setItem("arenaGunlukOdul", JSON.stringify(v)); } catch (e) {}
    var o = HEDIYE[d.gun]; odulVer(o); bildirimEkle("🎁 Günlük ödül: " + odulYaz(o)); ustYaz(); hediye(); toast("Günlük ödül: " + odulYaz(o));
  }
  function bildirimler() { var a = []; try { a = JSON.parse(localStorage.getItem("arenaBildirim") || "[]"); } catch (e) {} return Array.isArray(a) ? a : []; }
  function bildirimEkle(m) { var a = bildirimler(); a.unshift({ m: m, t: Date.now() }); try { localStorage.setItem("arenaBildirim", JSON.stringify(a.slice(0, 30))); } catch (e) {} }
  function zilListe() {
    var l = [];
    if (hediyeDurum().hazir) l.push({ m: "🎁 Günlük ödülün hazır", a: "hediye" });
    if (gorevHazir()) l.push({ m: "📋 Ödülü alınacak görevin var", a: "gorev" });
    if (!kasaKalan()) l.push({ m: "🧰 Ücretsiz kasa açılmaya hazır", a: "kasa" });
    return l;
  }
  function zilOkunmamis() { var son = 0; try { son = Number(localStorage.getItem("arenaBildirimOkundu")) || 0; } catch (e) {} return zilListe().length > 0 || bildirimler().some(function (b) { return b.t > son; }); }
  function zil() {
    panelKapat();
    var l = zilListe(), b = bildirimler().slice(0, 12);
    try { localStorage.setItem("arenaBildirimOkundu", String(Date.now())); } catch (e) {}
    panel = document.createElement("div"); panel.className = "sl-panel";
    panel.innerHTML = '<div><h3>🔔 Bildirimler</h3><div class="sl-liste">' +
      l.map(function (x) { return '<div class="sl-gorev"><span><b>' + esc(x.m) + '</b></span><button class="sl-btn" data-sl="' + x.a + '">Git</button></div>'; }).join("") +
      b.map(function (x) { var d = new Date(x.t); return '<div class="sl-gorev bitti"><span><b>' + esc(x.m) + "</b><small>" + d.toLocaleDateString("tr-TR") + " " + d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) + "</small></span></div>"; }).join("") +
      (l.length || b.length ? "" : '<p class="sl-not">Yeni bildirim yok.</p>') +
      '</div><div class="sat"><button class="sl-btn gri" data-sl="panelKapat" style="flex:1">Kapat</button></div></div>';
    root.appendChild(panel); ustYaz();
  }
  // üst çubuktaki altın/elmas ve alt menü rozetleri
  function ustYaz() {
    if (!root) return;
    var a = root.querySelector("#slAltin"), e = root.querySelector("#slElmas"); if (a) a.textContent = altin(); if (e) e.textContent = Number(elmas()).toLocaleString("tr-TR");
    var g = root.querySelector('.sl-alt [data-sl="gorev"]'), k = root.querySelector('.sl-alt [data-sl="kasa"]');
    if (g) g.classList.toggle("nokta", gorevHazir()); if (k) k.classList.toggle("nokta", !kasaKalan());
    var hd = root.querySelector('.sl-ust [data-sl="hediye"]'), zl = root.querySelector('.sl-ust [data-sl="zil"]');
    if (hd) hd.classList.toggle("nokta", hediyeDurum().hazir); if (zl) zl.classList.toggle("nokta", zilOkunmamis());
  }
  // sahibin görseli (logo + masa) sol üstte, üst çubuğun arkasından taşıyıcı alanının sonuna kadar
  function heroYerles() {
    var hr = root && root.querySelector(".sl-hero"), sol = root && root.querySelector(".sl-sol"); if (!hr || !sol) return;
    var r = root.getBoundingClientRect(), q = sol.getBoundingClientRect();
    var h = q.bottom - r.top + 4, w = Math.min(q.right - r.left + 8, h * 526 / 302);
    hr.style.width = w + "px"; hr.style.height = h + "px";
    var b = hr.querySelector("b"); if (b) b.style.fontSize = Math.round(Math.min(h * 0.16, w * 0.095)) + "px";
  }
  window.addEventListener("resize", function () { setTimeout(heroYerles, 60); });
  function tik(e) {
    var b = e.target.closest && e.target.closest("[data-sl]"); if (!b || !root.contains(b)) return;
    var a = b.dataset.sl, H = hub();
    if (a !== "hizli" && a !== "zorluk") hizliIptal();
    if (a === "kapat") { kapat(); return; }
    if (a === "sec") { sec = b.dataset.k; ciz(); return; }
    if (a === "onceki" || a === "sonraki") { var i = OYUN.indexOf(sec); sec = OYUN[(i + (a === "onceki" ? OYUN.length - 1 : 1)) % OYUN.length]; ciz(); return; }
    if (a === "bot") return botla(sec);
    if (a === "zorluk") { if (window.ArenaZorluk) window.ArenaZorluk.ayarla(sec, window.ArenaZorluk.al(sec) % 4 + 1); var zb = root.querySelector('[data-sl="zorluk"] b'); if (zb) zb.textContent = "Zorluk: " + zrAd(); toast("Bot zorluğu: " + zrAd()); return; }
    if (a === "kur") { panelKapat(); return odaKur(sec); }
    if (a === "hizli") return hizli(sec);
    if (a === "salonlar") return salonlar(sec);
    if (a === "panelKapat") return panelKapat();
    if (a === "kodla") { var inp = root.querySelector("#slKod"); return katil(sec, inp && inp.value); }
    if (a === "ilan") { panelKapat(); return katil(sec, b.dataset.kod); }
    if (a === "altin") { if (window.Ekonomi && window.Ekonomi.dukkan) window.Ekonomi.dukkan(); else yakinda("Market"); return; }
    if (a === "lig") { if (H.league) H.league(); return; }
    if (a === "profil" || a === "ayar") { if (H.account) H.account(); return; }
    if (a === "arkadas") { if (window.ArenaArkadas && window.ArenaArkadas.panel) window.ArenaArkadas.panel(); else yakinda("Arkadaşlar"); return; }
    if (a === "hediye") return hediye();
    if (a === "hediyeAl") return hediyeAl();
    if (a === "zil") return zil();
    if (a === "gorev") return gorevler();
    if (a === "gorevAl") return gorevAl(b.dataset.g);
    if (a === "kasa") return kasa();
    if (a === "kasaAc") return kasaAc();
    if (a === "boz") return boz();
  }

  function ac(id) {
    hizliIptal();
    css();
    if (!root) { root = document.createElement("div"); root.id = "salonLobi"; document.body.appendChild(root); root.addEventListener("click", tik); }
    if (OYUN.indexOf(id) >= 0) sec = id;
    ciz(); root.classList.add("ac"); yatay();
    try { history.pushState({ salonLobi: 1 }, "", location.pathname + location.search + "#salon"); } catch (e) {}
    return true;
  }
  // oyunaGecis: bir mod seçildi, oyun açılıyor (ana sayfaya dönülmez)
  function kapat(oyunaGecis) {
    if(!oyunaGecis)launchEpoch++;
    hizliIptal();
    panelKapat();
    if (!root || !root.classList.contains("ac")) return false;
    root.classList.remove("ac"); root.innerHTML = "";
    if (!oyunaGecis) { var H = hub(); if (H.goHome) H.goHome(); }
    return true;
  }
  function acik() { return !!(root && root.classList.contains("ac")); }
  document.addEventListener("anasayfa", function () { launchEpoch++; if (acik()) kapat(true); });
  window.ArenaSalonLobi = {
    ac: ac, kapat: function () { return kapat(); }, acik: acik, oyunlar: OYUN.slice(),
    geri: function () { if (!acik()) return false; if (panel) { panelKapat(); return true; } kapat(); return true; }
  };
})();
