/* lacivert-tema.js — sahip 2026-12-15 görselleri: Solitaire, Eşleştirme Ustası, Zihin Sprinti için ortak
   lacivert + altın görünüm (altın dalgalı başlık çizgisi, altın başlık, mavi haplar, altın "Yeni oyun"). Yalnız CSS. */
(function (W) {
  "use strict";
  var D = W.document;
  var M = "#arenaMiniGames:has(.lx-tema)", S = "#ao2:has(.sol)";
  var BG = "radial-gradient(ellipse 90% 45% at 50% 0%,#1d5fd6 0%,#0c3592 30%,#072267 60%,#04153f 100%)";
  var DALGA = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 40' preserveAspectRatio='none'><defs><linearGradient id='g' x1='0' x2='1'><stop offset='0' stop-color='%23f7c14a'/><stop offset='.5' stop-color='%23fff3b0'/><stop offset='1' stop-color='%23f7c14a'/></linearGradient></defs><path d='M0 6 C120 6 140 34 200 34 S280 6 400 6' fill='none' stroke='url(%23g)' stroke-width='3.2'/><path d='M120 30 Q200 42 280 30' fill='none' stroke='%2382d8ff' stroke-width='2' opacity='.9'/></svg>\")";
  var ALTDALGA = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 40' preserveAspectRatio='none'><defs><linearGradient id='g' x1='0' x2='1'><stop offset='0' stop-color='%23f7c14a'/><stop offset='.5' stop-color='%23fff3b0'/><stop offset='1' stop-color='%23f7c14a'/></linearGradient></defs><path d='M0 34 C120 34 140 6 200 6 S280 34 400 34' fill='none' stroke='url(%23g)' stroke-width='3.2'/><path d='M120 10 Q200 -2 280 10' fill='none' stroke='%2382d8ff' stroke-width='2' opacity='.9'/></svg>\")";
  var css = [
    // ---- ortak: başlık
    M + " .mg-window," + S + "{background:" + BG + "!important;border:0!important}",
    M + " .mg-head," + S + ">.h{position:relative;background:none!important;border:0!important;box-shadow:none!important;padding-bottom:26px!important}",
    M + " .mg-head::after," + S + ">.h::after{content:'';position:absolute;left:0;right:0;bottom:-6px;height:34px;background:" + DALGA + " center/100% 100% no-repeat;pointer-events:none;filter:drop-shadow(0 0 6px #ffd86a88)}",
    M + " .mg-window::after," + S + "::after{content:'';position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 4px);height:30px;background:" + ALTDALGA + " center/100% 100% no-repeat;pointer-events:none;filter:drop-shadow(0 0 6px #ffd86a88);z-index:0}",
    M + " .mg-window{position:relative}",
    M + " .mg-title b," + S + ">.h b{font-size:clamp(24px,7.6vw,34px)!important;font-weight:900!important;font-style:italic;letter-spacing:-.3px;background:linear-gradient(#fff7c4,#ffd23a 50%,#f39a12);-webkit-background-clip:text;background-clip:text;color:transparent!important;filter:drop-shadow(0 2px 0 #5a3000) drop-shadow(0 0 6px #0009);white-space:nowrap}",
    M + " .mg-title small," + S + ">.h small{color:#fff!important;font-size:14px!important;opacity:.95;margin-top:4px!important}",
    M + " .mg-back," + S + ">.h .geri{width:52px!important;height:46px!important;border-radius:14px!important;background:linear-gradient(#123a8e,#0a2463)!important;border:2px solid #3b8bff!important;box-shadow:0 0 10px #2f78ff77,inset 0 1px 0 #ffffff33!important;color:#fff!important;font-size:26px!important;font-weight:900}",
    M + " .mg-audio button{width:44px!important;height:44px!important;border-radius:12px!important;background:linear-gradient(#123a8e,#0a2463)!important;border:2px solid #3b8bff!important;box-shadow:0 0 10px #2f78ff77!important;color:#fff!important;font-size:20px!important}",
    M + " .mg-3d-canvas{display:none!important}",
    // ---- ortak: haplar, bilgi, düğmeler
    M + " .mg-stat," + S + " .ao-bar{gap:18px!important;margin:6px 0 18px!important}",
    M + " .mg-stat span," + S + " .ao-bar span{display:inline-flex;align-items:center;gap:10px;padding:9px 22px!important;border-radius:999px!important;background:linear-gradient(#0d2f7a,#081f58)!important;border:2px solid #2f8bff!important;box-shadow:0 0 12px #2f8bff88,inset 0 1px 0 #ffffff22!important;color:#fff!important;font-weight:800!important;font-size:16px!important}",
    ".lxi{font-style:normal;font-size:20px;line-height:1;filter:drop-shadow(0 1px 1px #0008)}",
    M + " .lx-bilgi," + S + " .lx-bilgi{display:flex;align-items:center;justify-content:center;gap:12px;width:min(88vw,420px);margin:16px auto 0!important;padding:10px 16px!important;border-radius:999px;background:linear-gradient(#0b2a6e,#08204f);border:1.5px solid #2f6fd8;box-shadow:inset 0 1px 0 #6fb4ff55;color:#fff!important;font-weight:700!important;font-size:15px!important}",
    M + " .lx-bilgi::before," + S + " .lx-bilgi::before{content:'i';flex:none;width:24px;height:24px;border-radius:50%;border:2px solid #fff;display:grid;place-items:center;font:italic 900 14px Georgia,serif}",
    ".lx-oynat{display:inline-grid;place-items:center;margin-right:10px;font-size:.95em}",
    M + " .mg-btn," + S + " .ao-sec button{min-height:58px;border-radius:30px!important;font-size:22px!important;font-weight:900!important;display:inline-flex!important;align-items:center;justify-content:center;padding:0 30px!important}",
    M + " .lx-altin," + S + " .ao-sec .lx-altin{background:linear-gradient(#ffe27a,#f6b62a 50%,#d98a0c)!important;border:2px solid #fff0a8!important;color:#fff!important;text-shadow:0 2px 2px #7a4300;box-shadow:0 0 18px #ffc94a99,0 4px 0 #9a5a00,inset 0 2px 0 #fff8!important;width:min(78vw,340px)}",
    M + " .lx-altin .lx-oynat," + S + " .lx-altin .lx-oynat{width:34px;height:34px;border-radius:50%;background:#8a4b00aa;font-size:18px}",
    // ---- Eşleştirme Ustası
    M + " .mg-grid.memory{gap:clamp(10px,3vw,18px)!important;width:min(94vw,460px)!important}",
    M + " .mg-grid.memory .mg-cardbtn{aspect-ratio:1;border-radius:16px!important;border:3px solid #f5c24a!important;background:radial-gradient(circle at 50% 40%,#1b4cb0,#0b2768 70%)!important;box-shadow:0 0 0 2px #8a5a00,0 0 14px #ffc94a77,inset 0 0 14px #0008!important;color:#fff!important;font-size:clamp(30px,10vw,46px)!important;position:relative;overflow:hidden}",
    M + " .mg-grid.memory .mg-cardbtn::before{content:'';position:absolute;inset:16%;transform:rotate(45deg);border:1.5px solid #f5c24a99;border-radius:3px}",
    M + " .mg-grid.memory .mg-cardbtn::after{content:'';position:absolute;inset:5px;border-radius:11px;border:1px solid #ffffff22;background:repeating-linear-gradient(45deg,#ffffff08 0 6px,#0000 6px 12px)}",
    M + " .lx-arka{position:relative;z-index:1;font-size:clamp(28px,9vw,42px);filter:sepia(1) saturate(5) hue-rotate(-8deg) brightness(1.15) drop-shadow(0 0 6px #ffb02e)}",
    M + " .mg-grid.memory .mg-cardbtn.open,"+ M + " .mg-grid.memory .mg-cardbtn.done{background:radial-gradient(circle at 50% 40%,#2f6fe0,#123f9e 75%)!important}",
    M + " .mg-grid.memory .mg-cardbtn.done{border-color:#5ee08a!important;box-shadow:0 0 14px #5ee08a99!important;opacity:.9}",
    M + " .mg-grid.memory .mg-cardbtn.open::before," + M + " .mg-grid.memory .mg-cardbtn.done::before{display:none}",
    // ---- Zihin Sprinti
    M + " .lx-saat{position:relative;width:min(80vw,340px);height:190px;margin:-6px auto 6px}",
    M + " .lx-saat .kr{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#0d2a6e 58%,#061847 70%);border:9px solid #f2b52c;box-shadow:0 0 0 3px #8a5a00,0 0 26px #ffc94a,inset 0 0 0 3px #ffe9a0;display:flex;flex-direction:column;align-items:center;justify-content:center}",
    M + " .lx-saat .kr::before{content:'';position:absolute;top:-30px;left:50%;width:26px;height:20px;transform:translateX(-50%);border:6px solid #f2b52c;border-bottom:0;border-radius:12px 12px 0 0}",
    M + " .lx-saat .kr b{font-size:56px;font-weight:900;font-style:italic;color:#fff;line-height:.95;text-shadow:0 3px 6px #000a}" + M + " .lx-saat .kr small{font-size:14px;font-weight:900;font-style:italic;letter-spacing:1px;color:#fff}",
    M + " .lx-saat i{position:absolute;width:58px;height:58px;border-radius:14px;display:grid;place-items:center;font-style:normal;font-size:36px;font-weight:900;color:#fff;background:linear-gradient(#2d7cff,#1546b8);border:2px solid #7fc0ff;box-shadow:0 0 16px #3d8bff,inset 0 2px 0 #ffffff55}",
    M + " .lx-saat .t1{left:6%;top:4px;transform:rotate(-12deg)}" + M + " .lx-saat .t2{right:6%;top:4px;transform:rotate(12deg)}" + M + " .lx-saat .t3{left:0;bottom:10px;transform:rotate(10deg)}" + M + " .lx-saat .t4{right:0;bottom:10px;transform:rotate(-10deg)}",
    M + " .lx-soru{width:min(90vw,420px);margin:4px auto 10px!important;padding:22px 10px!important;border-radius:26px;background:linear-gradient(#0f3a92,#0a2563);border:3.5px solid #f5c24a;box-shadow:0 0 18px #ffc94a88,inset 0 0 18px #2f8bff55;font-size:clamp(54px,17vw,84px)!important;color:#fff!important;text-shadow:0 4px 8px #000a!important}",
    M + " .mg-msg:not(.lx-bilgi){color:#fff!important;font-weight:800!important;font-size:18px!important}",
    M + " [data-mg='math-start']{background:linear-gradient(#3d9bff,#1559d6)!important;border:2px solid #9cd0ff!important;box-shadow:0 0 16px #3d8bff99!important;color:#fff!important;min-width:150px}",
    M + " [data-mg='oda']{background:linear-gradient(#a458ff,#6a1fd0)!important;border:2px solid #d2a8ff!important;box-shadow:0 0 16px #a458ff99!important;color:#fff!important;font-size:19px!important;white-space:nowrap}",
    M + " .mg-main:has([data-mg='math-start']){display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;justify-content:center;align-content:flex-start;column-gap:14px}" + M + " .mg-main:has([data-mg='math-start'])>*:not(.mg-btn){flex-basis:100%}" + M + " .mg-main [data-mg='oda']{margin-top:0!important}",
    // ---- Solitaire
    S + ">.h{grid-template-columns:56px minmax(0,1fr) 56px!important}",
    S + ">.h b::before," + S + ">.h b::after{content:'♠';margin:0 8px;font-style:normal;font-size:.8em;color:#f5c24a;-webkit-text-fill-color:#f5c24a}",
    S + " .sol .yuva{border:2px dashed #3d8bff!important;background:#0a24604d!important;color:#9db6e0!important;font-size:clamp(24px,8vw,38px)!important;border-radius:10px!important}",
    S + " .sol .ust>.yuva:nth-child(2)," + S + " .sol .ust>.yuva:nth-child(3){color:#e0283a!important}",
    S + " .kart{border-radius:9px!important;box-shadow:0 3px 6px #0007!important;font-size:clamp(14px,4.6vw,22px)!important}",
    S + " .kart.kapali{background:radial-gradient(circle at 50% 50%,#f5c24a 0 9%,#0000 10%),repeating-linear-gradient(45deg,#ffffff0d 0 4px,#0000 4px 8px),linear-gradient(#1c4fb8,#0d2a70)!important;border:2px solid #f1b93a!important}",
    S + " .kart.kapali::after{content:'♠';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#0d2a70;font-size:clamp(9px,2.6vw,13px)}",
    S + " .ao-sec{display:flex;gap:16px;justify-content:center;margin-top:18px}",
    S + " .ao-sec button:not(.lx-altin){background:linear-gradient(#123a8e,#0a2463)!important;border:2.5px solid #3b8bff!important;box-shadow:0 0 12px #2f78ff88!important;color:#fff!important;width:min(42vw,200px)}",
    S + " .ao-sec .lx-altin{width:min(44vw,210px)}",
    S + " .ao-msg.lx-bilgi{margin-top:auto!important}",
    M + " .mg-title b{font-size:clamp(19px,6vw,30px)!important}" + M + " .mg-title{min-width:0;flex:1}",
    /* sahip 2026-12-16 "yazılar ekrana sığmıyor": başlık ve alt yazı ses düğmelerinin altına taşmasın */
    M + " .mg-title{overflow:hidden}" + M + " .mg-title b{font-size:clamp(18px,5.4vw,28px)!important;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" + M + " .mg-title small{display:block;max-width:100%;white-space:normal!important;font-size:12.5px!important;line-height:1.2}",
    S + " .ao-sec button{white-space:nowrap;font-size:20px!important;padding:0 18px!important}" + S + " .ao-sec{margin-bottom:46px}",
    M + " [data-mg='math-start']," + M + " [data-mg='oda']{width:auto!important;flex:0 0 auto!important;display:inline-flex!important;margin:6px 0 0!important}",
    M + " .mg-main{padding-bottom:50px!important}",
    M + " .mg-math-pad{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:8px;width:min(92%,360px);margin:12px auto}",
    M + " .mg-math-pad button{height:54px;border-radius:14px;border:2px solid #3b8bff;background:linear-gradient(#123a8e,#0a2463);color:#fff;font-size:24px;font-weight:900;box-shadow:0 0 8px #2f78ff66,inset 0 1px 0 #ffffff33;touch-action:manipulation}",
    M + " .mg-math-pad button.submit{background:linear-gradient(#3ad07a,#178a48);border-color:#9cf0c0}",
    M + " .mg-input{width:min(92%,360px)!important;height:56px;border-radius:16px!important;border:2px solid #f5c24a!important;background:#081f58!important;color:#fff!important;font-size:28px!important;font-weight:900;text-align:center}",
    M + " [data-mg='math-check'].mg-btn{background:linear-gradient(#ffe27a,#f6b62a 50%,#d98a0c)!important;border:2px solid #fff0a8!important;color:#fff!important;text-shadow:0 2px 2px #7a4300}",
    // Renk Hafızası (sahip 2026-12-15 resmi): neon mavi pano, 3 bilgi kutusu, cam karolarda parlak bilyeler, mor-altın "Tekrar göster"
    M + " .cm-pano{position:relative;z-index:1;width:min(100%,460px);margin:10px auto 34px;padding:clamp(16px,4vw,26px) clamp(12px,3.5vw,22px) clamp(18px,4vw,26px);border-radius:30px;border:2.5px solid #2fb4ff;background:radial-gradient(ellipse at 50% 30%,#0f2d5a,#071630 75%);box-shadow:0 0 18px #2fb4ffaa,0 0 44px #2f8dff55,inset 0 0 26px #2fb4ff33;display:flex;flex-direction:column;align-items:center;gap:clamp(12px,2.4vh,20px)}",
    M + " .cm-st{width:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(6px,2vw,12px)}",
    M + " .cm-st span{display:flex;flex-direction:column;align-items:center;padding:7px 4px;border-radius:18px;border:2px solid #2f9bff;background:linear-gradient(180deg,#0e2550,#081833);box-shadow:0 0 10px #2f9bff66,inset 0 0 10px #2f9bff33}",
    M + " .cm-st small{font-size:clamp(12px,3.6vw,15px);font-weight:800;color:#fff}" + M + " .cm-st b{font-size:clamp(19px,5.8vw,26px);font-weight:950;color:#ffd21a;text-shadow:0 0 8px #ffb80066;white-space:nowrap}",
    M + " .cm-grid{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(8px,2.4vw,14px)}",
    M + " .cm-k{position:relative;aspect-ratio:1.55;display:grid;place-items:center;padding:0;border-radius:22px;border:2px solid #2f9bff;background:linear-gradient(160deg,#16406e 0%,#0b2347 45%,#081a38);box-shadow:0 0 10px #2f9bff77,inset 0 1px 0 #ffffff33,inset 0 0 18px #2f9bff22;transition:transform .12s,box-shadow .12s,border-color .12s;overflow:hidden}",
    M + " .cm-k::before{content:'';position:absolute;left:0;top:0;width:100%;height:46%;background:linear-gradient(180deg,#ffffff18,transparent);border-radius:22px 22px 60% 60%/22px 22px 30% 30%;pointer-events:none}",
    M + " .cm-k i{width:44%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff 0 7%,color-mix(in srgb,var(--r) 55%,#fff) 16%,var(--r) 45%,color-mix(in srgb,var(--r) 60%,#000) 100%);box-shadow:0 0 16px color-mix(in srgb,var(--r) 70%,transparent),0 6px 10px #0008;transition:transform .12s,filter .12s}",
    M + " .cm-k:disabled{opacity:1;cursor:default}" + M + " .cm-k:active:not(:disabled){transform:scale(.96)}",
    M + " .cm-k.on{border-color:#fff;box-shadow:0 0 22px var(--r),0 0 40px color-mix(in srgb,var(--r) 60%,transparent),inset 0 0 26px color-mix(in srgb,var(--r) 45%,transparent)}" + M + " .cm-k.on i{transform:scale(1.15);filter:brightness(1.35);box-shadow:0 0 36px var(--r),0 0 70px var(--r)}",
    M + " .cm-msg.mg-msg{margin:0!important;background:none!important;border:0!important;box-shadow:none!important;color:#fff!important;font-weight:900!important;font-size:clamp(15px,4.4vw,19px)!important;line-height:1.25;text-align:center;padding:0 10px!important;white-space:normal;overflow-wrap:anywhere;width:100%;max-width:100%;box-sizing:border-box;align-self:stretch}",
    M + " .cm-btn{display:flex;align-items:center;justify-content:center;gap:14px;width:min(78%,320px);padding:13px 0;border-radius:999px;border:3px solid #f2c040;background:linear-gradient(180deg,#7a3ee0,#4a1c9e);box-shadow:0 0 16px #ffc24a77,inset 0 2px 0 #ffffff44,0 5px 0 #24104f;color:#fff;font-weight:950;font-size:clamp(19px,5.6vw,24px);text-shadow:0 2px 2px #0006}",
    M + " .cm-btn span{font-size:.9em}" + M + " .cm-btn.altin{background:linear-gradient(180deg,#ffe27a,#f6b62a 50%,#d98a0c);border-color:#fff0a8;text-shadow:0 2px 2px #7a4300}"
  ].join("\n");
  function ekle() { if (D.getElementById("lacivertTema")) return; var st = D.createElement("style"); st.id = "lacivertTema"; st.textContent = css; (D.head || D.documentElement).appendChild(st); }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", ekle); else ekle();
})(window);
