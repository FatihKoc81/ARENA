/* okey101.js — ARENA 101 Okey (sahibinin 3 Aralık 2026 masa tasarımı birebir).
   - Botlara karşı ya da tavla gibi çevrimiçi oda (5 karakter kod, açık masa, kodla katılma, arkadaş daveti, paylaş).
   - Taş atma: çift dokunma, sağ alttaki kareye sürükle-bırak ya da seçip "Taş At". Istaka içinde sürükleyerek dizme,
     masadaki pere sürükleyip işleme. Oyuncu kartına dokununca kart büyür, çip/altın görünür, arkadaşlık isteği açılır.
   - Kurallar okey101-motor.js'de. Çevrimiçi odada kurucu (kur) motoru çalıştırır, botları oynatır, süreyi tutar;
     diğerleri hamlelerini oda/<KOD>/act'e yazar. Durum oda/<KOD>/g'de metin (JSON). Kurucu çıkarsa en eski üye devralır.
   Veri yolu Canlı Salon ile ortak: apps/<APP>/salon/oda/<KOD>, salon/ilan/<KOD> (oyun: "okey101"). */
(function () {
  "use strict";
  if (window.ArenaOkey101) return;
  var M = window.Okey101Motor;
  if (!M) { console.warn("ARENA 101: motor yok"); return; }
  var APP = window.ARENA_APP || "arena";
  var COLS = 15, NS = 30, SURE = 30, OYUN = "okey101";
  var RENK = ["#d3262b", "#ee7d1a", "#14919b", "#1c1c1f"], RAD = ["Kırmızı", "Sarı", "Mavi", "Siyah"];
  var BOTAD = ["Sen", "M55867304", "Osman N.E.", "M63149940"];
  var KOD_HARF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  function $(s) { return kok ? kok.querySelector(s) : null; }
  function $$(s) { return kok ? Array.prototype.slice.call(kok.querySelectorAll(s)) : []; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString("tr-TR"); }
  function rnd(n) { try { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; } catch (e) { return Math.floor(Math.random() * n); } }
  function kodUret() { var s = ""; for (var i = 0; i < 5; i++) s += KOD_HARF[rnd(KOD_HARF.length)]; return s; }
  function kodTemiz(k) { return String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5); }
  function hash(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function adim() { var a = null; try { a = window.Ekonomi && window.Ekonomi.ad && window.Ekonomi.ad(); } catch (e) {} if (!a || a === "Oyuncu") { try { var u = firebase.auth().currentUser; if (u && u.displayName) a = u.displayName; } catch (e) {} } return String(a || "Oyuncu").trim().slice(0, 18) || "Oyuncu"; }
  function fotom() { try { var u = firebase.auth().currentUser; return ((u && u.photoURL) || "").slice(0, 600); } catch (e) { return ""; } }
  function altin() { try { return window.Ekonomi && window.Ekonomi.altin ? Number(window.Ekonomi.altin()) || 0 : 0; } catch (e) { return 0; } }
  function puanim() { try { return window.Puan && window.Puan.toplam ? Number(window.Puan.toplam()) || 0 : 0; } catch (e) { return 0; } }
  function seviye() { try { return Math.max(1, Number(JSON.parse(localStorage.getItem("arenaMobileProgress") || "{}").seviye) || 1); } catch (e) { return 1; } }
  function sakla(k, v) { try { localStorage.setItem("arena101_" + k, JSON.stringify(v)); } catch (e) {} }
  function oku(k, d) { try { var v = localStorage.getItem("arena101_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }

  /* ---------------------------------------------------------------- stil */
  var CSS = [
    "#o1k{position:fixed;inset:0;z-index:40000;background:#040d18;display:none;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;font-family:'Segoe UI',Roboto,Arial,sans-serif;color:#fff}",
    "#o1k.ac{display:block}#o1k *{box-sizing:border-box}",
    "#o1k .o1-vp{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden}",
    "#o1k .o1-st{position:relative;flex:none;width:1320px;height:600px;transform-origin:center center;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,#14406c 0,#0b2a4c 45%,#071a31 100%)}",
    "#o1k .o1-st:before{content:'';position:absolute;inset:0;opacity:.13;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='90'%3E%3Cg fill='none' stroke='%239cc8ff' stroke-width='1.4'%3E%3Cpath d='M45 8c10 12 10 22 0 30-10-8-10-18 0-30zM45 52c10 12 10 22 0 30-10-8-10-18 0-30zM8 45c12-10 22-10 30 0-8 10-18 10-30 0zM52 45c12-10 22-10 30 0-8 10-18 10-30 0z'/%3E%3Ccircle cx='45' cy='45' r='5'/%3E%3C/g%3E%3C/svg%3E\")}",
    "#o1k .o1-a{position:absolute}",
    "#o1k .o1-gb{border:3px solid transparent;background:linear-gradient(180deg,#143e70,#0a2242) padding-box,linear-gradient(180deg,#fff4bd,#e2ab3f 45%,#8d5c16 56%,#f7d77d) border-box;box-shadow:0 4px 10px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.18)}",
    "#o1k .o1-b{position:absolute;display:flex;align-items:center;justify-content:center;gap:8px;color:#fff;font-weight:800;border-radius:24px;cursor:pointer;text-shadow:0 2px 2px rgba(0,0,0,.5);transition:transform .1s,filter .2s}",
    "#o1k .o1-b:active{transform:scale(.95)}#o1k .o1-b.dis{filter:grayscale(.7) brightness(.65)}",
    "#o1k .o1-pn{border:2px solid #49c6ff;border-radius:10px;background:linear-gradient(rgba(73,198,255,.08) 1px,transparent 1px) 0 0/22px 22px,linear-gradient(90deg,rgba(73,198,255,.08) 1px,transparent 1px) 0 0/22px 22px,#0a2140;box-shadow:0 0 14px rgba(73,198,255,.5),inset 0 0 24px rgba(0,0,0,.55)}",
    "#o1k .o1-coin{width:32px;height:32px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3a0,#f2b51c 50%,#a8670a);display:flex;align-items:center;justify-content:center;color:#8a4b00;font-weight:900;font-size:19px;text-shadow:none;flex:none}",
    "#o1k .o1-plus{margin-left:auto;margin-right:4px;width:32px;height:32px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#8ff07c,#1f9b19);display:flex;align-items:center;justify-content:center;font-size:28px;line-height:1}",
    "#o1k .o1-lv{width:42px;height:32px;border-radius:50%;background:radial-gradient(#fff,#cfd6de);color:#0a2242;font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center;text-shadow:none;border:2px solid #0a2242}",
    "#o1k .o1-pc{cursor:pointer;transition:transform .15s}#o1k .o1-pc:active{transform:scale(1.06)}",
    "#o1k .o1-av{border-radius:6px;overflow:hidden;flex:none;border:2px solid #f3cf72;background:#ccc center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-weight:900;color:#fff}",
    "#o1k .o1-av svg{display:block;width:100%;height:100%}",
    "#o1k .o1-side{width:72px;height:176px;border-radius:30px;flex-direction:column;justify-content:flex-start;padding-top:8px}",
    "#o1k .o1-side .o1-av{width:50px;height:50px;border-radius:8px;font-size:24px}",
    "#o1k .o1-side .o1-nm{writing-mode:vertical-rl;margin-top:6px;font-size:14px;max-height:84px;overflow:hidden;white-space:nowrap}",
    "#o1k .o1-dot{width:12px;height:12px;border-radius:50%;background:#3ee05a;box-shadow:0 0 6px #3ee05a;flex:none}",
    "#o1k .o1-dot.bot{background:#8aa2bf;box-shadow:none}",
    "#o1k .o1-side .o1-dot{position:absolute;bottom:10px}",
    "#o1k .o1-cnt{position:absolute;background:#0a2242;border:2px solid #49c6ff;border-radius:10px;font-size:12px;padding:0 6px;line-height:16px;font-weight:800;white-space:nowrap}",
    "#o1k .o1-side .o1-cnt{top:-10px;right:-8px}",
    "#o1k .o1-opb{position:absolute;background:linear-gradient(#ffe36b,#f0a500);color:#4a2a00;font-size:11px;font-weight:900;padding:0 6px;border-radius:8px;line-height:16px;text-shadow:none;display:none}",
    "#o1k .opened .o1-opb{display:block}#o1k .o1-side .o1-opb{bottom:-10px}",
    "#o1k .o1-pc.turn{animation:o1turn 1s infinite alternate}",
    "@keyframes o1turn{from{box-shadow:0 0 6px #49c6ff}to{box-shadow:0 0 22px #49c6ff,0 0 6px #fff}}",
    "#o1k .o1-dz{position:absolute;width:56px;height:74px;border-radius:8px;border:2px solid #49c6ff;background:rgba(6,20,40,.6);box-shadow:0 0 10px rgba(73,198,255,.5);display:flex;align-items:center;justify-content:center;font-size:44px}",
    "#o1k .o1-dz .k{position:absolute;bottom:-9px;right:-9px;font-size:11px;font-weight:800;background:#0a2242;border:1px solid #49c6ff;border-radius:8px;padding:0 5px;line-height:15px}",
    "#o1k .o1-dz.can{animation:o1can .8s infinite alternate;cursor:pointer}",
    "@keyframes o1can{to{box-shadow:0 0 20px #ffd84a;border-color:#ffd84a}}",
    "#o1k .hv{border-color:#ffd84a!important;background-color:rgba(255,216,74,.2)!important}",
    "#o1k .o1-half{position:relative;flex:1;height:100%}#o1k .o1-half+.o1-half{border-left:2px solid #49c6ff}",
    "#o1k .o1-logo{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;transition:opacity .4s;pointer-events:none}",
    "#o1k .o1-lt{text-align:center;line-height:.85}",
    "#o1k .o1-lt b,#o1k .o1-lt i{display:block;font-family:'Arial Black',Arial,sans-serif;font-weight:900;background:linear-gradient(#fff,#dfe4ea 42%,#7f8790 52%,#f5f7f9);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 2px rgba(0,0,0,.6))}",
    "#o1k .o1-lt b{font-size:62px}#o1k .o1-lt i{font-size:34px;font-style:normal}",
    "#o1k .o1-zone{position:absolute;left:6px;right:6px;height:122px;overflow-y:auto;overflow-x:hidden}",
    "#o1k .o1-zone.t{top:4px}#o1k .o1-zone.b{bottom:4px}",
    "#o1k .o1-zl{font-size:11px;color:#9fdcff;font-weight:700;margin:2px 0 3px}",
    "#o1k .o1-mel{display:flex;flex-wrap:wrap;gap:6px}",
    "#o1k .o1-meld{display:flex;gap:1px;font-size:20px;padding:2px;border-radius:4px}",
    "#o1k .o1-meld.fresh{animation:o1fr 1.2s 2}",
    "@keyframes o1fr{50%{box-shadow:0 0 12px #ffd84a;background:rgba(255,216,74,.25)}}",
    "#o1k .o1-meld.hv{background:rgba(62,224,106,.3)!important;box-shadow:0 0 8px #3ee06a}",
    "#o1k .o1-chip{position:absolute;left:818px;width:102px;height:28px;border-radius:16px;border:2px solid #49c6ff;background:linear-gradient(#123762,#0a2242);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;cursor:pointer}",
    "#o1k .o1-chip.on{border-color:#f3cf72;background:linear-gradient(#5bd84a,#178a12)}",
    "#o1k .o1-pile.can{animation:o1can2 .8s infinite alternate}",
    "@keyframes o1can2{to{filter:drop-shadow(0 0 10px #ffd84a)}}",
    "#o1k .o1-tm{left:818px;top:330px;width:102px;height:40px;border-radius:20px;border:2px solid #49c6ff;background:linear-gradient(#1c5aa6,#0b2b5c);font-size:24px;font-weight:900;display:flex;align-items:center;justify-content:center}",
    "#o1k .o1-tm.low{color:#ff6b6b;border-color:#ff6b6b}",
    "#o1k .o1-sc{left:934px;top:63px;width:206px;height:258px;display:flex;flex-direction:column;overflow:hidden}",
    "#o1k .o1-sc table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px}",
    "#o1k .o1-sc th{font-size:12px;padding:5px 0;border-bottom:1px solid rgba(73,198,255,.5);overflow:hidden;white-space:nowrap}",
    "#o1k .o1-sc th.cur{color:#ffd84a}#o1k .o1-sc td{text-align:center;padding:3px 0;color:#d5ecff}",
    "#o1k .o1-sc th+th,#o1k .o1-sc td+td{border-left:1px solid rgba(255,255,255,.25)}",
    "#o1k .o1-sb{flex:1;overflow-y:auto}#o1k .o1-tot td{color:#3ee05a;font-weight:900;font-size:17px;padding:6px 0}",
    "#o1k .o1-open{left:938px;top:328px;width:146px;height:44px;border-radius:24px;background:linear-gradient(#fff07a,#f7c51e 50%,#e09a00);border:3px solid #fff1a6;color:#2b1700;text-shadow:0 1px 0 rgba(255,255,255,.6);flex-direction:column;gap:0;line-height:1;box-shadow:0 4px 8px rgba(0,0,0,.5)}",
    "#o1k .o1-open b{font-size:22px;font-weight:900}#o1k .o1-open small{white-space:nowrap;font-size:10px;font-weight:800;margin-top:1px}",
    "#o1k .o1-open.ready,#o1k .o1-chest.ready{animation:o1gl .8s infinite alternate}",
    "@keyframes o1gl{to{box-shadow:0 0 18px #ffd84a,0 0 4px #fff}}",
    "#o1k .o1-rack{left:187px;top:374px;width:945px;height:206px}",
    "#o1k .o1-wood{position:absolute;border-radius:6px;background:repeating-linear-gradient(90deg,rgba(0,0,0,.05) 0 3px,transparent 3px 11px),repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 1px,transparent 1px 23px),linear-gradient(180deg,#c57d3e,#9a5a26 60%,#7a4219);box-shadow:inset 0 2px 0 rgba(255,220,170,.35),0 4px 10px rgba(0,0,0,.6)}",
    "#o1k .o1-post{position:absolute;top:0;width:26px;height:206px;border-radius:5px;background:linear-gradient(90deg,#4a2a14,#7b4a28,#3d2210);box-shadow:0 4px 10px rgba(0,0,0,.6)}",
    "#o1k .o1-lip{position:absolute;left:20px;right:20px;height:14px;border-radius:3px;background:linear-gradient(#a8662f,#6e3a16);box-shadow:0 3px 4px rgba(0,0,0,.5)}",
    "#o1k .o1-row{position:absolute;left:45px;display:flex}",
    "#o1k .o1-slot{width:57px;height:82px;position:relative;font-size:56px;display:flex;justify-content:center;align-items:flex-start;border-radius:6px}",
    "#o1k .o1-slot.hv{background:rgba(255,255,255,.18)!important}",
    "#o1k .o1-slot.gok:after,#o1k .o1-slot.gpr:after{content:'';position:absolute;left:3px;right:3px;bottom:-2px;height:4px;border-radius:2px;z-index:2}",
    "#o1k .o1-slot.gok:after{background:#3ee06a;box-shadow:0 0 6px #3ee06a}#o1k .o1-slot.gpr:after{background:#4fc3ff;box-shadow:0 0 6px #4fc3ff}",
    ".o1-t{position:relative;width:1em;height:1.42em;border-radius:.11em;background:linear-gradient(180deg,#fffdf6,#f4e8cb 70%,#e6d3a8);box-shadow:0 .05em 0 #b89a64,0 .09em .14em rgba(0,0,0,.45),inset 0 0 0 .015em rgba(0,0,0,.15);display:flex;flex-direction:column;align-items:center;padding-top:.13em;transition:transform .12s;flex:none;cursor:pointer;box-sizing:border-box}",
    ".o1-t .n{font:900 .6em/1 'Arial Black',Arial,sans-serif;letter-spacing:-.04em}.o1-t .h{font-size:.34em;line-height:1;margin-top:.1em}",
    ".o1-t.sel{transform:translateY(-.16em);box-shadow:0 0 0 .04em #ffd84a,0 0 .25em #ffd84a,0 .09em .14em rgba(0,0,0,.45)}",
    ".o1-t.wild:before{content:'★';position:absolute;top:.02em;right:.07em;font-size:.2em;color:#d99a12}",
    ".o1-t.new{animation:o1nw .9s 2}@keyframes o1nw{50%{box-shadow:0 0 .3em #4fc3ff}}",
    ".o1-t.back{background:linear-gradient(180deg,#fff8e6,#ecdcb5);justify-content:center;padding:0}.o1-t.back .n{color:#3a2a10;font-size:.5em}",
    ".o1-t.drag{opacity:.25}",
    ".o1-fly{position:fixed;left:0;top:0;z-index:40060;pointer-events:none}.o1-ghost{position:fixed;left:0;top:0;z-index:40070;pointer-events:none;filter:drop-shadow(0 10px 10px rgba(0,0,0,.5))}",
    "#o1k .o1-act{height:80px;border-radius:30px;font-size:22px}",
    "#o1k .o1-fan{display:flex;font-size:22px}#o1k .o1-fan .o1-t{box-shadow:0 .05em .1em rgba(0,0,0,.5)}",
    "#o1k .o1-fan .o1-t:nth-child(1){transform:rotate(-14deg) translateY(4px)}#o1k .o1-fan .o1-t:nth-child(3){transform:rotate(14deg) translateY(4px)}",
    "#o1k .o1-lan,#o1k .o1-leaf{position:absolute;pointer-events:none}",
    /* Sahip 2026-12-03: masa görseli birebir arka plan (assets/okey101/masa.webp, 1870×841, taşlar silinmiş) */
    "#o1k .o1-st{background:#0a2242 url(assets/okey101/masa.webp?v=1) center/100% 100% no-repeat}#o1k .o1-st:before{display:none}",
    "#o1k .o1-lan,#o1k .o1-leaf,#o1k .o1-logo,#o1k .o1-wood,#o1k .o1-lip,#o1k .o1-post{display:none}",
    "#o1k #o1tb{background:none;border-color:transparent;box-shadow:none}#o1k .o1-half+.o1-half{border-left-color:transparent}",
    "#o1k .o1-act{background:none!important;border-color:transparent!important;box-shadow:none!important}#o1k .o1-act>*{visibility:hidden}",
    "#o1k .o1-act.dis{filter:none;background:rgba(3,10,24,.5)!important}",
    "#o1k .o1-chip{background:none;border-color:transparent;color:transparent}#o1k .o1-chip.on{background:none;border-color:#f3cf72;box-shadow:0 0 8px #f3cf72}",
    "#o1k .o1-ov{position:absolute;inset:0;z-index:50;background:rgba(2,8,18,.62);display:flex;align-items:center;justify-content:center;padding:10px}",
    "#o1k .o1-md{position:relative;width:min(580px,94vw);max-height:92vh;overflow:auto;border-radius:20px;padding:18px;color:#fff}",
    "#o1k .o1-md h2{margin:0 0 10px;font-size:22px;text-align:center;color:#ffe48a}",
    "#o1k .o1-md p{margin:6px 0;font-size:14px;line-height:1.45;color:#d9ecff}",
    "#o1k .o1-x{position:absolute;right:10px;top:8px;width:36px;height:36px;border-radius:50%;border:2px solid #f3cf72;background:#0a2242;color:#fff;font-size:18px;cursor:pointer;z-index:2}",
    "#o1k .o1-son-geri{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));right:auto;z-index:3;width:40px;height:40px;font-weight:900}",
    "#o1k .o1-pb{border:0;border-radius:22px;padding:10px 16px;min-height:44px;font-weight:800;font-size:15px;color:#fff;cursor:pointer;background:linear-gradient(#2f7de0,#174ea0);box-shadow:0 3px 0 #0b2d66;font-family:inherit}",
    "#o1k .o1-pb:active{transform:translateY(2px)}#o1k .o1-pb:disabled{opacity:.45}",
    "#o1k .o1-pb.y{background:linear-gradient(#fff07a,#f0b400);color:#2b1700;box-shadow:0 3px 0 #9a6a00}",
    "#o1k .o1-pb.g{background:linear-gradient(#5bd84a,#178a12);box-shadow:0 3px 0 #0d5a0a}",
    "#o1k .o1-pb.r{background:linear-gradient(#ff6b6b,#c62828);box-shadow:0 3px 0 #7a1515}",
    "#o1k .o1-pb.gh{background:transparent;border:2px solid #49c6ff;box-shadow:none}",
    "#o1k .o1-pf{display:flex;gap:18px}#o1k .o1-pfl{flex:0 0 170px;text-align:center}",
    "#o1k .o1-pfa{width:130px;height:130px;margin:0 auto;border-radius:16px;overflow:hidden;border:3px solid #f3cf72;box-shadow:0 0 18px rgba(243,207,114,.5);background:#ccc center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:60px;font-weight:900}",
    "#o1k .o1-pfa svg{width:100%;height:100%;display:block}",
    "#o1k .o1-pfn{font-size:21px;font-weight:900;margin-top:8px;word-break:break-word}",
    "#o1k .o1-tag{font-size:11px;background:linear-gradient(#ffe36b,#e09a00);color:#3a2000;border-radius:6px;padding:1px 6px;margin-left:6px;vertical-align:middle}",
    "#o1k .o1-tag.bot{background:#8aa2bf;color:#0a2242}",
    "#o1k .o1-pfr{flex:1;display:flex;flex-direction:column;gap:10px;min-width:0}",
    "#o1k .o1-cb{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:14px;background:linear-gradient(90deg,rgba(255,216,74,.22),rgba(255,216,74,.05));border:2px solid #f3cf72}",
    "#o1k .o1-cb small{display:block;font-size:12px;color:#ffe9a8}#o1k .o1-cb b{font-size:28px;color:#ffe48a;font-variant-numeric:tabular-nums}",
    "#o1k .o1-stt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}",
    "#o1k .o1-stt div{background:rgba(73,198,255,.12);border:1px solid rgba(73,198,255,.4);border-radius:10px;padding:6px 2px;text-align:center}",
    "#o1k .o1-stt b{display:block;font-size:15px}#o1k .o1-stt small{font-size:11px;color:#9fdcff}",
    "#o1k .o1-acts{display:flex;gap:8px;flex-wrap:wrap}#o1k .o1-acts .o1-pb{flex:1}",
    "#o1k .o1-fp{overflow:hidden;max-height:0;transition:max-height .35s ease}#o1k .o1-fp.open{max-height:300px}",
    "#o1k .o1-fpi{padding:10px;border-radius:12px;background:rgba(0,0,0,.25);border:1px solid rgba(73,198,255,.4);display:flex;flex-direction:column;gap:8px;font-size:14px}",
    "#o1k .o1-rw{display:flex;gap:8px}#o1k .o1-rw .o1-pb{flex:1}",
    "#o1k .o1-et{width:100%;border-collapse:collapse;font-size:14px;margin:8px 0}",
    "#o1k .o1-et td,#o1k .o1-et th{padding:6px;border-bottom:1px solid rgba(73,198,255,.3);text-align:left;vertical-align:middle}",
    "#o1k .o1-et td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}",
    "#o1k .o1-hand{display:flex;flex-wrap:wrap;gap:1px;font-size:14px}",
    "#o1k .o1-col{display:flex;flex-direction:column;gap:8px}",
    "#o1k .o1-in{width:100%;font:700 20px/1 system-ui,sans-serif;letter-spacing:4px;text-transform:uppercase;text-align:center;border-radius:12px;border:2px solid #49c6ff;background:#061629;color:#fff;padding:10px;min-height:44px}",
    "#o1k .o1-kod{font:900 40px/1 'Arial Black',Arial,sans-serif;letter-spacing:6px;color:#ffe48a;text-align:center;margin:4px 0}",
    "#o1k .o1-seats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}",
    "#o1k .o1-seat{display:flex;align-items:center;gap:8px;padding:8px;border-radius:12px;background:rgba(73,198,255,.1);border:1px solid rgba(73,198,255,.4);font-size:14px;min-width:0}",
    "#o1k .o1-seat .o1-av{width:34px;height:34px;border-radius:50%;font-size:16px}",
    "#o1k .o1-seat span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#o1k .o1-ilan{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:rgba(73,198,255,.1);border:1px solid rgba(73,198,255,.4);cursor:pointer;min-height:44px}",
    "#o1k .o1-ilan b{flex:1}",
    "#o1k .o1-mute{color:#9fdcff;font-size:13px;text-align:center}",
    "#o1k .o1-toast{position:absolute;left:50%;top:12%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none}",
    "#o1k .o1-ts{width:max-content;background:rgba(6,20,40,.94);border:2px solid #49c6ff;color:#fff;padding:8px 16px;border-radius:18px;font-size:15px;font-weight:700;max-width:90vw;text-align:center;animation:o1tin .25s;box-shadow:0 6px 16px rgba(0,0,0,.5)}",
    "#o1k .o1-ts.ok{border-color:#3ee06a}#o1k .o1-ts.err{border-color:#ff6b6b}",
    "@keyframes o1tin{from{opacity:0;transform:translateY(-10px)}}",
    "#o1k .o1-rot{position:absolute;inset:0;z-index:70;background:#061629;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:24px}",
    "#o1k .o1-rot .ph{font-size:64px;animation:o1rt 1.6s infinite}@keyframes o1rt{50%{transform:rotate(-90deg)}}",
    "@media(max-width:520px){#o1k .o1-pf{flex-direction:column}#o1k .o1-pfl{flex:none}}",
    "@media (prefers-reduced-motion:reduce){#o1k *{animation:none!important;transition:none!important}}"
  ].join("\n");

  /* ---------------------------------------------------------------- çizimler */
  var DEFS = '<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="o1gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#e3a836"/><stop offset="1" stop-color="#9a6514"/></linearGradient><radialGradient id="o1flame" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#fff6c8"/><stop offset=".45" stop-color="#ffc248"/><stop offset="1" stop-color="#c8640a"/></radialGradient><radialGradient id="o1halo"><stop offset="0" stop-color="rgba(255,200,90,.55)"/><stop offset="1" stop-color="rgba(255,200,90,0)"/></radialGradient><linearGradient id="o1lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fd06a"/><stop offset="1" stop-color="#1f6b2a"/></linearGradient></defs></svg>';
  function laurel(flip, h) {
    h = h || 80; var l = "";
    for (var k = 0; k < 8; k++) { var t = k / 7, x = 40 - 30 * Math.sin(Math.PI * t * 0.85), y = 92 - 82 * t, r = -50 + t * 70;
      l += '<ellipse cx="' + x + '" cy="' + y + '" rx="4.2" ry="9" transform="rotate(' + r + " " + x + " " + y + ')" fill="url(#o1gold)" stroke="#7a4d0e" stroke-width=".6"/>';
      l += '<ellipse cx="' + (x + 7) + '" cy="' + (y - 2) + '" rx="3.4" ry="7.5" transform="rotate(' + (r + 55) + " " + (x + 7) + " " + (y - 2) + ')" fill="url(#o1gold)" stroke="#7a4d0e" stroke-width=".6"/>'; }
    return '<svg viewBox="0 0 56 100" height="' + h + '" style="' + (flip ? "transform:scaleX(-1)" : "") + '"><path d="M42 98C14 80 6 40 22 8" fill="none" stroke="url(#o1gold)" stroke-width="2.5"/>' + l + "</svg>";
  }
  function lantern() { return '<svg viewBox="0 0 60 170" width="54" height="170"><circle cx="30" cy="92" r="38" fill="url(#o1halo)"/><line x1="30" y1="0" x2="30" y2="34" stroke="#c99a3a" stroke-width="2"/><circle cx="30" cy="38" r="5" fill="none" stroke="url(#o1gold)" stroke-width="3"/><path d="M14 58h32l-6-14H20z" fill="url(#o1gold)"/><rect x="15" y="58" width="30" height="58" rx="6" fill="url(#o1flame)" stroke="url(#o1gold)" stroke-width="3"/><path d="M30 58v58M15 87h30" stroke="#b07a22" stroke-width="2"/><path d="M13 116h34l-8 14H21z" fill="url(#o1gold)"/><circle cx="30" cy="134" r="3" fill="url(#o1gold)"/></svg>'; }
  function leaves(n, rot) { var s = ""; for (var k = 0; k < n; k++) { var a = (k / (n - 1) - 0.5) * 1.6, x = 50 + Math.sin(a) * 40, y = 90 - Math.cos(a) * 55; s += '<ellipse cx="' + x + '" cy="' + y + '" rx="7" ry="22" transform="rotate(' + a * 57 + " " + x + " " + y + ')" fill="url(#o1lf)" opacity=".9"/>'; } return '<svg viewBox="0 0 100 100" width="110" height="110" style="transform:rotate(' + rot + 'deg)">' + s + "</svg>"; }
  function silhouette() { return '<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#c9d2dc"/><circle cx="30" cy="23" r="12" fill="#6f7c8c"/><path d="M6 60c2-14 12-20 24-20s22 6 24 20z" fill="#6f7c8c"/></svg>'; }
  function suitAv(beard) { return '<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="' + (beard ? "#2b4f80" : "#4a5d78") + '"/><path d="M4 60c2-13 12-18 26-18s24 5 26 18z" fill="#1d2738"/><path d="M24 42l6 10 6-10z" fill="#f4f6f8"/><path d="M29 45h2l1.5 12-2.5 3-2.5-3z" fill="' + (beard ? "#7a1d2a" : "#1f3f7a") + '"/><rect x="25" y="34" width="10" height="9" fill="#d9a882"/><ellipse cx="30" cy="25" rx="11" ry="13" fill="#e8b994"/><path d="M19 23c0-10 6-14 11-14s11 4 11 14c-2-5-5-7-11-7s-9 2-11 7z" fill="#2f2620"/>' + (beard ? '<path d="M19.5 26c1 10 5 13 10.5 13s9.5-3 10.5-13c-2 4-4 5-10.5 5s-8.5-1-10.5-5z" fill="#2a1a10"/>' : "") + '<circle cx="25.5" cy="25" r="1.3" fill="#2a1a10"/><circle cx="34.5" cy="25" r="1.3" fill="#2a1a10"/></svg>'; }
  function renkAd(ad) { return "hsl(" + (hash(ad) % 360) + " 62% 42%)"; }
  // avatar içeriği: [style, html]
  function avatar(s) {
    var p = C.G ? C.G.pl[s] : null; if (!p) return ["", silhouette()];
    var foto = p.u ? uyeFoto(p.u) : "";
    if (foto && /^https:\/\//.test(foto)) return ["background-image:url('" + esc(foto) + "')", ""];
    if (p.bot) return ["", p.ad === "Osman N.E." ? suitAv(false) : silhouette()];
    if (s === C.me && C.mod === "bot") return ["", suitAv(true)];
    return ["background:" + renkAd(p.ad), esc(String(p.ad || "?").charAt(0).toLocaleUpperCase("tr-TR"))];
  }
  function uyeFoto(u) { try { return (C.oda && C.oda.v && C.oda.v.uye && C.oda.v.uye[u] && C.oda.v.uye[u].foto) || ""; } catch (e) { return ""; } }

  /* ---------------------------------------------------------------- durum */
  var kok = null, st = null;
  var C = { mod: null, G: null, me: 0, rack: new Array(NS).fill(null), rackEl: -1, sel: null, dragTid: null, scale: 1, helper: oku("yardim", true),
    sound: true, modal: null, oda: null, uid: null, db: null, ref: null, saatFark: 0, sonSeq: -1, sonEl: -1, sonucEl: -1, puanEl: -1, botT: 0, sonGStr: "",
    bekleyenRect: null, istek: {}, rotGec: false, dinle: [] };
  function simdi() { return Date.now() + (C.mod === "online" ? C.saatFark : 0); }
  function yerel() { return C.mod === "bot" || (C.mod === "online" && C.oda && C.oda.host); }
  function ok() { return C.G.okey; }
  function T(id) { return M.tas(id); }
  function isW(id) { return M.wild(T(id), ok()); }
  function effOf(id) { return M.eff(T(id), ok()); }
  function gor() { return C.me >= 0 ? C.me : 0; }          // bakış koltuğu
  function rel(s) { return (s - gor() + 4) % 4; }
  function koltukAd(s) { var p = C.G && C.G.pl[s]; if (!p) return BOTAD[rel(s)]; return s === C.me ? (C.mod === "bot" ? adim() : p.ad) : p.ad; }

  /* ---------------------------------------------------------------- DOM */
  function kur() {
    if (kok) return;
    var stl = document.createElement("style"); stl.id = "o1stil"; stl.textContent = CSS; document.head.appendChild(stl);
    kok = document.createElement("section"); kok.id = "o1k"; kok.setAttribute("aria-label", "101 Okey");
    var rows = ""; for (var r = 0; r < 2; r++) { rows += '<div class="o1-row" style="top:' + (r ? 104 : 10) + 'px">'; for (var c = 0; c < COLS; c++) rows += '<div class="o1-slot" data-slot="' + (r * COLS + c) + '"></div>'; rows += "</div>"; }
    var mini = function (c, n) { return '<div class="o1-t" style="font-size:18px"><span class="n" style="color:' + RENK[c] + '">' + n + '</span><span class="h" style="color:' + RENK[c] + '">♥</span></div>'; };
    kok.innerHTML = DEFS + '<div class="o1-vp"><div class="o1-st" id="o1st">' +
      '<div class="o1-lan" style="left:4px;top:0">' + lantern() + '</div><div class="o1-lan" style="right:4px;top:0">' + lantern() + "</div>" +
      '<div class="o1-leaf" style="left:-30px;top:150px">' + leaves(5, 60) + '</div><div class="o1-leaf" style="right:-30px;top:150px">' + leaves(5, -60) + "</div>" +
      '<div class="o1-leaf" style="left:-36px;bottom:-30px">' + leaves(6, 40) + '</div><div class="o1-leaf" style="right:-36px;bottom:-30px">' + leaves(6, -40) + "</div>" +
      '<div class="o1-b o1-gb" data-o="geri" style="left:55px;top:8px;width:72px;height:44px;font-size:30px" aria-label="Geri">‹</div>' +
      '<div class="o1-b o1-gb" data-o="altin" style="left:140px;top:8px;width:212px;height:44px;justify-content:flex-start;padding-left:6px;font-size:22px"><span class="o1-coin">$</span><span id="o1al" style="margin-left:10px">0</span><span class="o1-plus">+</span></div>' +
      '<div class="o1-b o1-gb o1-chest" data-o="bilgi" style="left:362px;top:8px;width:165px;height:44px;font-size:19px;justify-content:flex-start;padding-left:4px"><svg width="44" height="34" viewBox="0 0 44 34"><path d="M4 14C4 4 40 4 40 14z" fill="#c0401a" stroke="url(#o1gold)" stroke-width="2"/><rect x="4" y="14" width="36" height="18" rx="2" fill="#a8320f" stroke="url(#o1gold)" stroke-width="2"/><rect x="19" y="11" width="6" height="9" fill="url(#o1gold)"/></svg><span id="o1el" style="margin-left:auto;margin-right:12px">El 1</span></div>' +
      '<div class="o1-b o1-gb o1-pc" id="o1p2" data-p="2" style="left:536px;top:6px;width:256px;height:50px;border-radius:26px;justify-content:flex-start;padding-left:6px;font-size:21px"></div>' +
      '<div class="o1-b o1-gb" data-o="altin" style="left:1005px;top:8px;width:76px;height:44px"><svg width="34" height="28" viewBox="0 0 34 28"><path d="M2 3h5l4 15h16l4-11H9" fill="none" stroke="url(#o1gold)" stroke-width="3" stroke-linejoin="round"/><circle cx="13" cy="24" r="2.6" fill="url(#o1gold)"/><circle cx="25" cy="24" r="2.6" fill="url(#o1gold)"/></svg></div>' +
      '<div class="o1-b o1-gb" data-o="ben" style="left:1093px;top:8px;width:76px;height:44px"><span class="o1-lv" id="o1lv">1</span></div>' +
      '<div class="o1-b o1-gb" data-o="menu" style="left:1181px;top:8px;width:76px;height:44px;font-size:24px" aria-label="Menü">⌄</div>' +
      '<div class="o1-b o1-gb o1-pc o1-side" id="o1p3" data-p="3" style="left:78px;top:142px"></div>' +
      '<div class="o1-b o1-gb o1-pc o1-side" id="o1p1" data-p="1" style="left:1170px;top:142px"></div>' +
      '<div class="o1-dz" id="o1d2" style="left:108px;top:62px"></div><div class="o1-dz" id="o1d1" style="left:1156px;top:62px"></div>' +
      '<div class="o1-dz" id="o1d3" style="left:108px;top:322px"></div><div class="o1-dz" id="o1d0" style="left:1156px;top:322px"></div>' +
      '<div class="o1-a o1-pn" id="o1tb" style="left:200px;top:63px;width:604px;height:258px;display:flex">' +
      '<div class="o1-half" id="o1hL"><div class="o1-logo"></div><div class="o1-zone t" id="o1z3"></div><div class="o1-zone b" id="o1z0"></div></div>' +
      '<div class="o1-half" id="o1hR"><div class="o1-logo"></div><div class="o1-zone t" id="o1z2"></div><div class="o1-zone b" id="o1z1"></div></div></div>' +
      '<div class="o1-chip" data-o="tek" style="top:63px">Tek</div><div class="o1-chip" id="o1yar" data-o="yar" style="top:97px">Yardımlı</div>' +
      '<div class="o1-chip" data-o="kat" style="top:131px">Katlamasız</div><div class="o1-chip" id="o1mod" data-o="mod" style="top:165px">1/2 El</div>' +
      '<div class="o1-a" id="o1ind" style="left:840px;top:214px;font-size:56px"></div>' +
      '<div class="o1-a o1-t back o1-pile" id="o1pile" style="left:840px;top:270px;font-size:56px"><span class="n">0</span></div>' +
      '<div class="o1-a o1-tm" id="o1tm">–</div>' +
      '<div class="o1-a o1-pn o1-sc"><table><thead><tr id="o1sh"></tr></thead></table><div class="o1-sb" id="o1sb"><table><tbody id="o1sr"></tbody></table></div><table><tbody><tr class="o1-tot" id="o1st2"></tr></tbody></table></div>' +
      '<div class="o1-b o1-gb o1-pc" id="o1p0" data-p="0" style="left:508px;top:328px;width:296px;height:44px;border-radius:24px;font-size:21px;justify-content:flex-start;padding:0 14px 0 52px"></div>' +
      '<div class="o1-b o1-open" data-o="ac"><b>EL AÇ</b><small id="o1oh"></small></div>' +
      '<div class="o1-a o1-rack" id="o1rack"><div class="o1-wood" style="left:14px;right:14px;top:6px;height:194px"></div><div class="o1-lip" style="top:92px"></div><div class="o1-lip" style="top:186px"></div><div class="o1-post" style="left:0"></div><div class="o1-post" style="right:0"></div>' + rows + "</div>" +
      '<div class="o1-b o1-gb o1-act" data-o="cift" style="left:39px;top:400px;width:142px;height:84px;flex-direction:column;gap:2px;font-size:20px"><span class="o1-fan">' + mini(0, 5) + mini(1, 5) + mini(2, 5) + "</span><span>Çift Diz</span></div>" +
      '<div class="o1-b o1-gb o1-act" data-o="seri" style="left:18px;top:494px;width:164px;height:70px"><span class="o1-fan">' + mini(0, 1) + mini(0, 2) + mini(0, 3) + "</span><span>Seri Diz</span></div>" +
      '<div class="o1-b o1-gb o1-act" id="o1at" data-o="at" style="left:1139px;top:400px;width:146px;height:84px;flex-direction:column;gap:2px;font-size:20px"><span class="o1-fan">' + mini(0, 1) + mini(1, 2) + mini(0, 3) + "</span><span>Taş At</span></div>" +
      '<div class="o1-b o1-gb o1-act" id="o1cek" data-o="cek" style="left:1137px;top:494px;width:164px;height:70px"><span class="o1-fan"><div class="o1-t" style="font-size:24px;transform:rotate(12deg)"><span class="n" style="color:#1c1c1f">7</span></div></span><span>Taş Çek</span></div>' +
      "</div></div>" +
      '<div class="o1-toast" id="o1toast"></div>' +
      '<div class="o1-rot" id="o1rot"><div class="ph">📱</div><div style="font-size:20px;font-weight:800">Telefonu yan çevir</div><div style="color:#9fdcff;font-size:15px">101 Okey yatay ekranda oynanır.</div><button class="o1-pb gh" data-o="rotgec">Yine de devam et</button></div>';
    document.body.appendChild(kok);
    st = $("#o1st");
    $$(".o1-logo").forEach(function (l) { l.innerHTML = laurel(false) + '<div class="o1-lt"><b>101</b><i>OKEY</i></div>' + laurel(true); });
    kok.addEventListener("click", tikla);
    st.addEventListener("pointerdown", basla);
    window.addEventListener("pointermove", surukle);
    window.addEventListener("pointerup", function (e) { birak(e, false); });
    window.addEventListener("pointercancel", function (e) { birak(e, true); });
    st.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    window.addEventListener("resize", sigdir);
    document.addEventListener("arena-arkadas", function () { if (C.oda && C.modal && C.modal.tur === "oda") odaPaneli(); });
    setInterval(saniye, 1000);
  }
  function sigdir() { if (!kok || !kok.classList.contains("ac")) return; C.scale = Math.min(innerWidth / 1320, innerHeight / 600); st.style.transform = "scale(" + C.scale + ")"; $("#o1rot").style.display = innerHeight > innerWidth * 1.1 && !C.rotGec ? "flex" : "none"; }

  /* ---------------------------------------------------------------- yön ve ses */
  function yonEk() { try { var Cp = window.Capacitor; if (!Cp) return null; var p = Cp.Plugins && Cp.Plugins.ScreenOrientation; if (!p && typeof Cp.registerPlugin === "function") p = Cp.registerPlugin("ScreenOrientation"); return p || null; } catch (e) { return null; } }
  function yon(y) { var p = yonEk(); try { if (p && p.lock) { p.lock({ orientation: y }).catch(function () {}); return; } } catch (e) {} try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock(y).catch(function () {}); } catch (e) {} }
  var AC = null;
  function sesAcik() { try { return localStorage.getItem("arenaSfx") !== "off"; } catch (e) { return true; } }
  function ses(k) { if (!sesAcik()) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); var o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = { tap: 540, draw: 380, drop: 250, win: 700, err: 170, ok: 620 }[k] || 400; o.type = k === "err" ? "square" : "triangle"; g.gain.setValueAtTime(0.12, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + 0.14); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + 0.15); } catch (e) {} }
  function toast(m, k) { if (!kok) return; var d = document.createElement("div"); d.className = "o1-ts " + (k || ""); d.textContent = m; var t = $("#o1toast"); t.appendChild(d); if (k === "err") ses("err"); setTimeout(function () { d.remove(); }, 2600); while (t.children.length > 3) t.firstChild.remove(); }

  /* ---------------------------------------------------------------- taş html */
  function tasHTML(id, cls) {
    if (id == null) return "";
    var t = T(id); cls = cls || "";
    if (t.fake) return '<div class="o1-t ' + cls + '" data-tid="' + id + '"><span class="n" style="color:#1d7a3a">★</span><span class="h" style="color:#1d7a3a">♣</span></div>';
    var w = C.helper && C.G && isW(id) ? " wild" : "";
    return '<div class="o1-t ' + cls + w + '" data-tid="' + id + '"><span class="n" style="color:' + RENK[t.c] + '">' + t.n + '</span><span class="h" style="color:' + RENK[t.c] + '">♥</span></div>';
  }
  function arkaHTML(n) { return '<div class="o1-t back"><span class="n">' + (n == null ? "" : n) + "</span></div>"; }

  /* ---------------------------------------------------------------- ıstaka */
  function rafTaslari() { return C.rack.filter(function (x) { return x != null; }); }
  function sirala(ids) { return ids.slice().sort(function (a, b) { return (isW(a) - isW(b)) || (effOf(a).c - effOf(b).c) || (effOf(a).n - effOf(b).n); }); }
  function diz(gruplar, kalan) {
    var parca = [], cur = [];
    sirala(kalan).forEach(function (id) { if (cur.length && (isW(id) !== isW(cur[0]) || effOf(id).c !== effOf(cur[0]).c)) { parca.push(cur); cur = []; } cur.push(id); });
    if (cur.length) parca.push(cur);
    function dene(liste, duz) {
      var r = new Array(NS).fill(null), row = 0, c = 0;
      for (var i = 0; i < liste.length; i++) { var g = liste[i]; if (c > 0) c++; if (c + g.length > COLS) { row++; c = 0; } if (row >= 2 || g.length > COLS) return null; for (var j = 0; j < g.length; j++) r[row * COLS + c + j] = g[j]; c += g.length; }
      if (duz) { var p = row * COLS + c + (c > 0 ? 1 : 0); for (var k = 0; k < duz.length; k++) { while (p < NS && r[p] != null) p++; if (p >= NS) return null; r[p++] = duz[k]; } }
      return r;
    }
    var flat = function (a) { return [].concat.apply([], a); };
    C.rack = dene(gruplar.concat(parca)) || dene(gruplar, flat(parca)) || dene([], flat(gruplar).concat(flat(parca)));
  }
  function yerlestir(slot, id) {
    var R = C.rack; if (R[slot] == null) { R[slot] = id; return; }
    var base = Math.floor(slot / COLS) * COLS, e = -1, c;
    for (c = slot + 1; c < base + COLS; c++) if (R[c] == null) { e = c; break; }
    if (e >= 0) { for (c = e; c > slot; c--) R[c] = R[c - 1]; R[slot] = id; return; }
    for (c = slot - 1; c >= base; c--) if (R[c] == null) { e = c; break; }
    if (e >= 0) { for (c = e; c < slot; c++) R[c] = R[c + 1]; R[slot] = id; return; }
    R[R.indexOf(null)] = id;
  }
  function bosYer() { var son = -1; C.rack.forEach(function (t, i) { if (t != null) son = i; }); for (var i = son + 1; i < NS; i++) if (C.rack[i] == null) return i; return C.rack.indexOf(null); }
  function rafEsle() {
    if (!C.G || C.me < 0) { C.rack = new Array(NS).fill(null); return; }
    var H = C.G.hands[C.me] || [], var1 = {};
    H.forEach(function (id) { var1[id] = 1; });
    if (C.rackEl !== C.G.el) { C.rackEl = C.G.el; diz([], H.slice()); return; }
    for (var i = 0; i < NS; i++) if (C.rack[i] != null && !var1[C.rack[i]]) C.rack[i] = null;
    var raf = {}; C.rack.forEach(function (id) { if (id != null) raf[id] = 1; });
    H.forEach(function (id) { if (!raf[id]) { var s = bosYer(); if (s >= 0) C.rack[s] = id; } });
  }
  function gruplar() {
    var out = [];
    for (var r = 0; r < 2; r++) { var g = null; for (var c = 0; c < COLS; c++) { var i = r * COLS + c, id = C.rack[i]; if (id != null) { if (!g) { g = { ids: [], slots: [] }; out.push(g); } g.ids.push(id); g.slots.push(i); } else g = null; } }
    return out;
  }
  function analiz() {
    var G = gruplar(), perler = [], ciftler = [], pts = 0;
    if (!C.G) return { perler: perler, ciftler: ciftler, pts: 0 };
    G.forEach(function (g) {
      var ts = g.ids.map(T);
      if (ts.length >= 3) { var v = M.gecerli(ts, ok()); if (v) { g.v = v; perler.push(g); pts += v.p; } }
      else if (ts.length === 2 && M.cift(ts, ok())) ciftler.push(g);
    });
    return { perler: perler, ciftler: ciftler, pts: pts };
  }

  /* ---------------------------------------------------------------- çizim */
  function ciz() {
    if (!kok) return;
    var G = C.G;
    $("#o1al").textContent = fmt(altin());
    $("#o1lv").textContent = seviye();
    $("#o1el").textContent = C.mod === "online" && C.oda ? "🔑 " + C.oda.kod : "El " + (G ? G.el : 1);
    $("#o1yar").classList.toggle("on", C.helper);
    $("#o1mod").textContent = C.mod === "online" ? "Online" : "1/2 El";
    oyuncular(); yerler(); masa(); orta(); skor(); raf(); dugmeler(); sure();
  }
  function oyuncular() {
    for (var r = 0; r < 4; r++) {
      var s = (gor() + r) % 4, el = $("#o1p" + r), G = C.G, p = G ? G.pl[s] : null, av = avatar(s), n = G ? G.hands[s].length : 0;
      var ad = esc(koltukAd(s)), dot = '<span class="o1-dot' + (p && p.bot ? " bot" : "") + '"></span>';
      var opb = '<span class="o1-opb">' + (G && G.op[s] === "c" ? "ÇİFT" : "AÇTI") + "</span>";
      if (r === 0) el.innerHTML = '<span style="position:absolute;left:6px;top:2px">' + laurel(false, 36) + '</span><div class="o1-av" style="width:42px;height:36px;position:absolute;left:44px;font-size:20px;' + av[0] + '">' + av[1] + '</div><div style="flex:1;text-align:center;padding-left:40px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">' + ad + "</div>" + dot + '<span style="position:absolute;right:6px;top:2px">' + laurel(true, 36) + "</span>" + opb.replace("o1-opb", 'o1-opb" style="top:-10px;right:20px') ;
      else if (r === 2) el.innerHTML = '<div class="o1-av" style="width:46px;height:40px;font-size:22px;' + av[0] + '">' + av[1] + '</div><div style="flex:1;text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">' + ad + '</div><span class="o1-cnt" style="bottom:-10px;right:20px">' + n + ' taş</span>' + opb.replace("o1-opb", 'o1-opb" style="bottom:-10px;left:20px');
      else el.innerHTML = '<div class="o1-av" style="' + av[0] + '">' + av[1] + '</div><div class="o1-nm">' + ad + "</div>" + dot + '<span class="o1-cnt">' + n + " taş</span>" + opb;
      el.classList.toggle("turn", !!G && !G.over && G.turn === s);
      el.classList.toggle("opened", !!G && !!G.op[s]);
    }
  }
  function yerler() {
    for (var s = 0; s < 4; s++) {
      var el = $("#o1d" + (C.G ? rel(s) : s)), d = C.G ? C.G.disc[s] : [];
      el.innerHTML = (d.length ? tasHTML(d[d.length - 1]) : "") + (d.length > 1 ? '<span class="k">' + d.length + "</span>" : "");
    }
    var can = benimSira() && C.G.phase === "cek" && C.G.disc[(C.me + 3) % 4].length > 0;
    $("#o1d3").classList.toggle("can", !!can);
  }
  function masa() {
    var G = C.G, zs = [0, 1, 2, 3];
    zs.forEach(function (r) { $("#o1z" + r).innerHTML = ""; });
    if (!G) { $$(".o1-logo").forEach(function (l) { l.style.opacity = 1; }); return; }
    var dolu = { L: false, R: false };
    for (var s = 0; s < 4; s++) {
      var r = rel(s), ms = [];
      G.table.forEach(function (m, k) { if (m.o === s) ms.push([m, k]); });
      if (ms.length) { if (r === 0 || r === 3) dolu.L = true; else dolu.R = true; }
      $("#o1z" + r).innerHTML = ms.length ? '<div class="o1-zl">' + esc(koltukAd(s)) + (G.op[s] === "c" ? " · çift" : "") + '</div><div class="o1-mel">' + ms.map(function (x) {
        return '<div class="o1-meld' + (G.seq - (x[0].z || 0) < 3 ? " fresh" : "") + '" data-meld="' + x[1] + '">' + x[0].t.map(function (id) { return tasHTML(id); }).join("") + "</div>"; }).join("") + "</div>" : "";
    }
    $("#o1hL .o1-logo").style.opacity = dolu.L ? 0.1 : 1; $("#o1hR .o1-logo").style.opacity = dolu.R ? 0.1 : 1;
  }
  function orta() {
    var G = C.G;
    $("#o1ind").innerHTML = G ? tasHTML(G.ind) : "";
    $("#o1pile .n").textContent = G ? G.pile.length : "";
    $("#o1pile").classList.toggle("can", benimSira() && G.phase === "cek");
  }
  function skor() {
    var G = C.G, sh = $("#o1sh");
    sh.innerHTML = [0, 1, 2, 3].map(function (s) { var a = G ? koltukAd(s) : BOTAD[s]; return '<th class="' + (G && !G.over && G.turn === s ? "cur" : "") + '">' + esc(String(a).replace(/\s.*$/, "").slice(0, 6)) + "</th>"; }).join("");
    var sc = G ? G.scores : [];
    $("#o1sr").innerHTML = sc.map(function (r) { return "<tr>" + r.map(function (v) { return "<td>" + v + "</td>"; }).join("") + "</tr>"; }).join("");
    $("#o1st2").innerHTML = [0, 1, 2, 3].map(function (i) { return "<td>" + sc.reduce(function (a, r) { return a + r[i]; }, 0) + "</td>"; }).join("");
    var sb = $("#o1sb"); sb.scrollTop = sb.scrollHeight;
  }
  function raf() {
    var A = C.helper ? analiz() : null, isa = {};
    if (A) { A.perler.forEach(function (g) { g.slots.forEach(function (s) { isa[s] = "gok"; }); }); A.ciftler.forEach(function (g) { g.slots.forEach(function (s) { isa[s] = "gpr"; }); }); }
    $$(".o1-slot").forEach(function (sl) {
      var i = +sl.dataset.slot, id = C.rack[i], c = "";
      if (id != null) { if (id === C.sel) c += " sel"; if (id === C.dragTid) c += " drag"; if (C.G && id === C.G.cekilen && benimSira()) c += " new"; }
      sl.innerHTML = id != null ? tasHTML(id, c) : ""; sl.className = "o1-slot" + (isa[i] ? " " + isa[i] : "");
    });
  }
  function benimSira() { return !!C.G && !C.G.over && C.me >= 0 && C.G.turn === C.me; }
  function dugmeler() {
    var my = benimSira(), G = C.G;
    $("#o1cek").classList.toggle("dis", !(my && G.phase === "cek"));
    $("#o1at").classList.toggle("dis", !(my && G.phase === "at"));
    var ac = kok.querySelector(".o1-open"); ac.classList.toggle("dis", !(my && G.phase === "at"));
    if (!G || C.me < 0) { $("#o1oh").textContent = C.me < 0 && G ? "izleyici" : ""; ac.classList.remove("ready"); return; }
    var A = analiz(), op = G.op[C.me], h;
    if (!op) h = C.helper ? A.pts + "/101 · " + A.ciftler.length + " çift" : "101 puan"; else h = op === "c" ? A.ciftler.length + " çift hazır" : A.perler.length + " per hazır";
    $("#o1oh").textContent = h;
    ac.classList.toggle("ready", C.helper && my && G.phase === "at" && (op ? (op === "c" ? A.ciftler.length : A.perler.length) > 0 : (A.pts >= 101 || A.ciftler.length >= 5)));
  }
  function sure() {
    var t = $("#o1tm"), G = C.G;
    if (!G || G.over || !G.dl) { t.textContent = "–"; t.classList.remove("low"); return; }
    var k = Math.max(0, Math.ceil((G.dl - simdi()) / 1000));
    t.textContent = G.pl[G.turn] && G.pl[G.turn].bot ? "🤖" : k;
    t.classList.toggle("low", benimSira() && k <= 7);
  }

  /* ---------------------------------------------------------------- animasyon */
  function animFrom(el, rect) {
    if (!el || !rect) return; var b = el.getBoundingClientRect(); if (!b.width) return;
    var dx = (rect.left + rect.width / 2 - b.left - b.width / 2) / C.scale, dy = (rect.top + rect.height / 2 - b.top - b.height / 2) / C.scale;
    try { el.animate([{ transform: "translate(" + dx + "px," + dy + "px) scale(" + rect.width / b.width + ")" }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.3,.7,.3,1)" }); } catch (e) {}
  }
  function uc(html, from, to, fs) {
    if (!from || !to) return; var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    var g = document.createElement("div"); g.className = "o1-fly"; g.innerHTML = html; g.style.fontSize = (fs || 44) * C.scale + "px"; document.body.appendChild(g);
    var w = g.offsetWidth, h = g.offsetHeight;
    try { var an = g.animate([{ transform: "translate(" + (a.left + a.width / 2 - w / 2) + "px," + (a.top + a.height / 2 - h / 2) + "px)" }, { transform: "translate(" + (b.left + b.width / 2 - w / 2) + "px," + (b.top + b.height / 2 - h / 2) + "px)" }], { duration: 420, easing: "cubic-bezier(.3,.7,.3,1)" }); an.onfinish = function () { g.remove(); }; } catch (e) { g.remove(); }
  }
  function slotEl(id) { var i = C.rack.indexOf(id); return i < 0 ? null : kok.querySelector('[data-slot="' + i + '"] .o1-t'); }
  // yeni durum geldiğinde başkasının hamlesini canlandır
  function canlandir(L) {
    if (!L || L.s === C.me || L.s == null) return;
    var card = $("#o1p" + rel(L.s));
    if (L.a === "at") animFrom($("#o1d" + rel(L.s) + " .o1-t"), card.getBoundingClientRect());
    else if (L.a === "cek") { if (L.k === "yer") uc(tasHTML(L.t), $("#o1d" + rel((L.s + 3) % 4)), card); else uc(arkaHTML(""), $("#o1pile"), card, 42); }
    else if (L.a === "ac" && L.yeni) toast(koltukAd(L.s) + (L.op === "c" ? " çift açtı (" + L.n + " çift)" : " elini açtı (" + L.p + " puan)"));
  }

  /* ---------------------------------------------------------------- oyun akışı (yerel motor) */
  function yeniDurum(G) {
    var eski = C.goruntu; C.goruntu = G; if (!yerel()) C.G = G;
    if (C.oda && C.mod === "online") C.me = G.pl.findIndex(function (p) { return p.u && p.u === C.uid; });
    rafEsle();
    if (!eski || eski.el !== G.el) { C.sel = null; toast("Okey: " + RAD[G.okey.c] + " " + G.okey.n, "ok"); }
    ciz();
    if (eski && eski.el === G.el && G.seq !== eski.seq) canlandir(G.last);
    if (C.bekleyenRect && G.last && G.last.s === C.me) { var bR = C.bekleyenRect; C.bekleyenRect = null;
      if (G.last.a === "at") animFrom($("#o1d0 .o1-t"), bR); else if (G.last.a === "cek") animFrom(slotEl(G.cekilen), bR); }
    if (G.over && C.sonucEl !== G.el + ":" + G.scores.length) { C.sonucEl = G.el + ":" + G.scores.length; setTimeout(sonuc, 700); }
    if (!G.over && eski && eski.over && C.modal && C.modal.tur === "sonuc") modalKapat(true);
  }
  function yayinla() {
    var G = C.G; if (!G) return;
    // sıra değiştiyse yeni süre
    var imza = G.el + ":" + G.turn + ":" + G.scores.length;
    if (C.surImza !== imza) { C.surImza = imza; G.dl = simdi() + SURE * 1000; }
    if (C.mod === "online" && C.oda && C.oda.host) { var str = JSON.stringify(G); C.sonGStr = str; C.oda.ref.update({ g: str, durum: G.over ? "arada" : "oyunda" }).catch(function () {}); }
    yeniDurum(M.duzelt(JSON.parse(JSON.stringify(G))));   // kurucu C.G ile devam eder; ekrana kopyası
    motor();
  }
  function motor() {
    clearTimeout(C.botT);
    if (!yerel() || !C.G || C.G.over) return;
    var G = C.G, s = G.turn, p = G.pl[s]; if (!p || !p.bot) return;
    var seq = G.seq;
    C.botT = setTimeout(function botAdim() {
      if (!C.G || C.G.seq !== seq || C.G.over || !yerel()) return;
      if (C.mod === "bot" && C.modal) { C.botT = setTimeout(botAdim, 400); return; }
      var acts = M.bot(C.G, s, window.ArenaZorluk ? window.ArenaZorluk.hata("yuzbir") : 0);
      for (var i = 0; i < acts.length; i++) { var e = M.uygula(C.G, s, acts[i]); if (e) { M.uygula(C.G, s, M.otomatik(C.G, s)); break; } if (C.G.over || C.G.turn !== s) break; }
      yayinla();
    }, G.phase === "cek" ? 700 + Math.random() * 500 : 600);
  }
  function saniye() {
    if (!kok || !kok.classList.contains("ac")) return;
    sure();
    if (C.bekSeq && Date.now() - C.bekT > 4000 && C.oda && C.oda.v && C.oda.v.g) { C.bekSeq = 0; C.sonGStr = ""; odaDegisti(C.oda.v); }
    var G = C.G; if (!G || G.over || !yerel()) return;
    if (C.mod === "bot" && C.modal) { G.dl += 1000; return; }
    var p = G.pl[G.turn]; if (!p || p.bot || !G.dl) return;
    if (simdi() > G.dl) {
      var s = G.turn;
      if (s === C.me) toast("Süre doldu, otomatik oynandı");
      var g = 0; while (!G.over && G.turn === s && g++ < 3) { var e = M.uygula(G, s, M.otomatik(G, s)); if (e) break; }
      yayinla();
    }
  }
  // benim hamlem
  function hamle(x, rect) {
    if (!C.G) return false;
    if (C.me < 0) { toast("İzleyicisin; sıradaki elde masaya oturacaksın", "err"); return false; }
    if (yerel()) { var e = M.uygula(C.G, C.me, x); if (e) { toast(e, "err"); return false; } C.bekleyenRect = rect || null; ses(x.a === "cek" ? "draw" : x.a === "at" ? "drop" : "ok"); yayinla(); return true; }
    var kop = M.duzelt(JSON.parse(JSON.stringify(C.G))), e2 = M.uygula(kop, C.me, x);
    if (e2) { toast(e2, "err"); return false; }
    C.bekleyenRect = rect || null; ses(x.a === "cek" ? "draw" : x.a === "at" ? "drop" : "ok");
    C.bekSeq = kop.seq; C.bekT = Date.now();
    C.oda.ref.child("act").push({ u: C.uid, x: JSON.stringify(x), t: firebase.database.ServerValue.TIMESTAMP }).catch(function () { toast("Hamle gönderilemedi, bağlantını kontrol et", "err"); });
    yeniDurum(kop);
    return true;
  }
  function cek(kaynak, slot) {
    if (!benimSira()) return toast(C.G && !C.G.over ? "Sıra sende değil" : "El bitti", "err");
    if (C.G.phase !== "cek") return toast("Taşını çektin, şimdi bir taş at", "err");
    var from = kaynak === "yer" ? $("#o1d3") : $("#o1pile"), rect = from.getBoundingClientRect();
    var tahmin = kaynak === "yer" ? C.G.disc[(C.me + 3) % 4].slice(-1)[0] : null;
    if (slot != null && tahmin != null) { /* yerden alınan taş istenen yuvaya */ }
    var ok1 = hamle({ a: "cek", k: kaynak }, rect);
    if (ok1 && slot != null && C.G.cekilen != null) { var i = C.rack.indexOf(C.G.cekilen); if (i >= 0 && i !== slot) { C.rack[i] = null; yerlestir(slot, C.G.cekilen); raf(); } }
  }
  function at(id, animasyon) {
    if (!benimSira()) return toast(C.G && !C.G.over ? "Sıra sende değil" : "El bitti", "err");
    if (C.G.phase !== "at") return toast("Önce taş çekmelisin", "err");
    var el = slotEl(id), r = el && animasyon !== false ? el.getBoundingClientRect() : null;
    if (hamle({ a: "at", t: id }, r)) C.sel = null;
  }
  function elAc() {
    if (!benimSira()) return toast(C.G && !C.G.over ? "Sıra sende değil" : "El bitti", "err");
    if (C.G.phase !== "at") return toast("Önce taş çekmelisin", "err");
    var A = analiz(), op = C.G.op[C.me], gs;
    if (!op) gs = A.pts >= 101 ? A.perler : A.ciftler.length >= 5 ? A.ciftler : null;
    else gs = op === "c" ? A.ciftler : A.perler;
    if (!gs || !gs.length) { toast(!op ? "Açmak için 101 puan ya da 5 çift gerek. Şu an " + A.pts + " puan, " + A.ciftler.length + " çift. Perleri ıstakada aralarında boşluk bırakarak diz." : (op === "c" ? "Masaya koyacak çift yok" : "Masaya koyacak geçerli per yok (en az 3 taş)"), "err"); return; }
    if (hamle({ a: "ac", g: gs.map(function (g) { return g.ids; }) })) { C.sel = null; if (!op) { toast("Elini açtın! 🎉", "ok"); ses("win"); } }
  }
  function isle(id, m) { if (!benimSira()) return toast("Sıra sende değil", "err"); if (hamle({ a: "isle", t: id, m: m == null ? -1 : m })) { C.sel = null; toast("Taş işlendi", "ok"); } }

  function sonuc() {
    var G = C.G; if (!G || !G.over) return;
    var o = G.over, row = o.row, tot = [0, 1, 2, 3].map(function (i) { return G.scores.reduce(function (a, r) { return a + r[i]; }, 0); });
    var key = G.el + ":" + G.scores.length;
    if (o.w === C.me && C.me >= 0 && C.puanEl !== key) { C.puanEl = key; try { if (window.Puan) window.Puan.ekle("yuzbir"); } catch (e) {} ses("win"); }
    else if (C.me >= 0 && C.puanEl !== key) { C.puanEl = key; try { if (window.Puan && window.Puan.katilim) window.Puan.katilim(); } catch (e) {} }
    var bas = o.w < 0 ? "Taşlar bitti" : o.w === C.me ? "Tebrikler, eli bitirdin! 🎉" : esc(koltukAd(o.w)) + " eli bitirdi";
    var dugme = yerel() ? '<button class="o1-pb y" data-o="sonraki">Sonraki El</button>' : '<div class="o1-mute">Kurucu yeni eli başlatacak…</div>';
    var h = "<h2>" + bas + "</h2>" + (o.ok ? '<p style="text-align:center">Okey atarak bitti, puanlar 2 kat!</p>' : "") +
      '<table class="o1-et"><tr><th>Oyuncu</th><th>Kalan taşlar</th><th style="text-align:right">El</th><th style="text-align:right">Toplam</th></tr>' +
      [0, 1, 2, 3].map(function (i) { return "<tr><td><b>" + esc(koltukAd(i)) + '</b><br><small style="color:#9fdcff">' + (G.op[i] ? (G.op[i] === "c" ? "çift açtı" : "açtı") : "açmadı") + '</small></td><td><div class="o1-hand">' + G.hands[i].map(function (id) { return tasHTML(id); }).join("") + '</div></td><td class="num">' + row[i] + '</td><td class="num">' + tot[i] + "</td></tr>"; }).join("") +
      '</table><p class="o1-mute">En düşük toplam puan önde. Biten −101, açamayan +202.</p><div style="display:flex;justify-content:center">' + dugme + "</div>";
    modalAc(h, null, "sonuc", true);
    if (C.mod === "online" && yerel()) { clearTimeout(C.sonrakiT); C.sonrakiT = setTimeout(function () { if (C.G && C.G.over && yerel()) sonrakiEl(); }, 15000); }
  }
  function sonrakiEl() {
    clearTimeout(C.sonrakiT);
    if (!yerel() || !C.G) return;
    if (C.mod === "online") koltukYenile();
    M.yeniEl(C.G); modalKapat(true); yayinla();
  }

  /* ---------------------------------------------------------------- dokunma ve sürükleme */
  var bas = null, sonDok = { id: null, t: 0 }, hov = null;
  function basla(e) {
    var kind = null, el = null, tid = null, te = e.target.closest(".o1-rack .o1-t");
    if (te && te.dataset.tid != null) { kind = "raf"; el = te; tid = +te.dataset.tid; }
    else if (e.target.closest("#o1pile")) { kind = "deste"; el = $("#o1pile"); }
    else if (e.target.closest("#o1d3") && C.G && C.me >= 0 && C.G.disc[(C.me + 3) % 4].length) { kind = "yer"; el = $("#o1d3 .o1-t"); }
    if (!kind || !el) return;
    e.preventDefault();
    var r = el.getBoundingClientRect();
    bas = { kind: kind, tid: tid, x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, on: false, g: null };
  }
  function surukle(e) {
    if (!bas) return;
    if (!bas.on) {
      if (Math.hypot(e.clientX - bas.x, e.clientY - bas.y) < 7) return;
      if (bas.kind !== "raf" && !(benimSira() && C.G.phase === "cek")) return;
      bas.on = true; var g = document.createElement("div"); g.className = "o1-ghost"; g.style.fontSize = 56 * C.scale + "px";
      if (bas.kind === "raf") { g.innerHTML = tasHTML(bas.tid); C.dragTid = bas.tid; C.sel = bas.tid; raf(); }
      else g.innerHTML = bas.kind === "deste" ? arkaHTML("") : tasHTML(C.G.disc[(C.me + 3) % 4].slice(-1)[0]);
      document.body.appendChild(g); bas.g = g;
      if (bas.kind !== "raf") { bas.ox = g.offsetWidth / 2; bas.oy = g.offsetHeight / 2; }
    }
    bas.g.style.transform = "translate(" + (e.clientX - bas.ox) + "px," + (e.clientY - bas.oy) + "px)";
    var t = document.elementFromPoint(e.clientX, e.clientY);
    var h = t && (bas.kind === "raf" ? t.closest("#o1d0,[data-meld],[data-slot]") : t.closest("[data-slot]"));
    if (h !== hov) { if (hov) hov.classList.remove("hv"); hov = h; if (h) h.classList.add("hv"); }
  }
  function birak(e, iptal) {
    if (!bas) return; var p = bas; bas = null; if (hov) hov.classList.remove("hv"); hov = null;
    if (p.on) {
      p.g.remove(); C.dragTid = null; if (iptal) { raf(); return; }
      var el = document.elementFromPoint(e.clientX, e.clientY), m;
      if (p.kind === "raf") {
        if (el && el.closest("#o1d0")) at(p.tid, false);
        else if (el && (m = el.closest("[data-meld]"))) isle(p.tid, +m.dataset.meld);
        else if (el && el.closest("#o1tb")) isle(p.tid, null);
        else if (el && (m = el.closest("[data-slot]"))) { var from = C.rack.indexOf(p.tid), to = +m.dataset.slot; if (from >= 0 && from !== to) { C.rack[from] = null; yerlestir(to, p.tid); ses("tap"); } raf(); dugmeler(); }
        else raf();
      } else { var s = el && el.closest("[data-slot]"); if (s) cek(p.kind, +s.dataset.slot); else if (el && el.closest("#o1rack")) cek(p.kind); else raf(); }
      return;
    }
    if (iptal) return;
    if (p.kind === "raf") {
      var now = Date.now();
      if (sonDok.id === p.tid && now - sonDok.t < 350) { sonDok = { id: null, t: 0 }; C.sel = p.tid; at(p.tid); return; }
      sonDok = { id: p.tid, t: now }; C.sel = C.sel === p.tid ? null : p.tid; ses("tap"); raf();
    } else cek(p.kind);
  }

  /* ---------------------------------------------------------------- tıklamalar */
  function tikla(e) {
    var b = e.target.closest("[data-o],[data-p],[data-meld],#o1d0,#o1tb,.o1-ov");
    if (!b) return;
    if (b.classList.contains("o1-ov")) { if (e.target === b && C.modal && !C.modal.kilit) modalKapat(); return; }
    if (b.id === "o1d0") { if (C.sel != null) at(C.sel); else toast("Atmak için bir taşa çift dokun ya da taşı buraya sürükle"); return; }
    if (b.dataset.meld != null || b.id === "o1tb") { if (C.sel != null && !e.target.closest(".o1-ov")) { var mm = e.target.closest("[data-meld]"); isle(C.sel, mm ? +mm.dataset.meld : null); } return; }
    if (b.dataset.p != null) { profil((gor() + +b.dataset.p) % 4, b); return; }
    var a = b.dataset.o;
    if (a === "geri") { if (C.modal) { modalKapat(); return; } cikisSor(); }
    else if (a === "sonucGeri") { if (C.modal && C.modal.tur === "sonuc") cikisSor(); }
    else if (a === "x") modalKapat();
    else if (a === "altin") { try { if (window.Ekonomi && window.Ekonomi.dukkan) { window.Ekonomi.dukkan(); return; } } catch (er) {} toast("Altın mağazası şu an açılamadı"); }
    else if (a === "bilgi") { if (C.mod === "online" && C.oda) odaPaneli(); else toast("101 Okey · El " + (C.G ? C.G.el : 1)); }
    else if (a === "ben") profil(C.me >= 0 ? C.me : 0, $("#o1p0"));
    else if (a === "menu") menu();
    else if (a === "tek") toast("Tek: herkes kendi için oynar (eşli değil)");
    else if (a === "kat") toast("Katlamasız: çift açanın cezası 2 kat, başka katlama yok");
    else if (a === "mod") toast(C.mod === "online" ? "Çevrimiçi oda: boş koltuklarda bot oynar" : "Botlara karşı tek el sınırsız oyun");
    else if (a === "yar") { C.helper = !C.helper; sakla("yardim", C.helper); ciz(); toast(C.helper ? "Yardımlı: geçerli perler yeşil, çiftler mavi, okey ★" : "Yardımlı mod kapalı"); }
    else if (a === "cek") cek("deste");
    else if (a === "at") { if (C.sel != null && C.rack.indexOf(C.sel) >= 0) at(C.sel); else toast("Önce atacağın taşa dokun (çift dokunarak da atabilirsin)", "err"); }
    else if (a === "ac") elAc();
    else if (a === "seri") { if (!C.G || C.me < 0) return; var ids = rafTaslari(), bm = M.enIyiPerler(ids.map(T), ok()), used = {}; bm.melds.forEach(function (g) { g.forEach(function (t) { used[t.id] = 1; }); }); diz(bm.melds.map(function (g) { return g.map(function (t) { return t.id; }); }), ids.filter(function (id) { return !used[id]; })); ses("ok"); raf(); dugmeler(); toast("Seri dizildi: " + bm.pts + " puan"); }
    else if (a === "cift") { if (!C.G || C.me < 0) return; var pp = M.ciftler(rafTaslari().map(T), ok()); diz(pp.pairs.map(function (g) { return g.map(function (t) { return t.id; }); }), pp.rest.map(function (t) { return t.id; })); ses("ok"); raf(); dugmeler(); toast("Çift dizildi: " + pp.pairs.length + " çift"); }
    else if (a === "sonraki") sonrakiEl();
    else if (a === "rotgec") { C.rotGec = true; sigdir(); }
    else if (a === "botla") botOyunu();
    else if (a === "odakur") odaKur();
    else if (a === "katil") { var inp = $("#o1kodin"); katil(inp ? inp.value : ""); }
    else if (a === "ilan") katil(b.dataset.kod);
    else if (a === "lobi") lobi();
    else if (a === "baslat") oyunBaslat();
    else if (a === "otur") koltukOtur(+b.dataset.k);
    else if (a === "sesli") { var SS = window.ArenaSesliSohbet; if (SS && SS.acikMi && SS.acikMi()) toast("Sesli sohbet açık: sağdaki 🎙️ düğmesi"); else if (SS) { modalKapat(true); SS.ac(); } }
    else if (a === "paylas") { if (window.ArenaArkadas && C.oda) window.ArenaArkadas.paylas(C.oda.kod, "101 Okey"); }
    else if (a === "odacik") { odadanCik(); lobi(); }
    else if (a === "kapat") kapat();
    else if (a === "kurallar") kurallar();
    else if (a === "ses") { try { localStorage.setItem("arenaSfx", sesAcik() ? "off" : "on"); } catch (er) {} menu(); }
    else if (a === "yeniel") { if (C.mod === "bot") { modalKapat(true); botOyunu(); } }
    else if (a === "fbtn") arkadasPaneli(+b.dataset.s);
    else if (a === "fgonder") { var s = +b.dataset.s, P = C.G.pl[s]; if (window.ArenaArkadas && P.u) { window.ArenaArkadas.istekAt(P.u, P.ad); C.istek[P.u] = 1; } profilDugme(s); var fp = kok.querySelector(".o1-fp"); if (fp) fp.classList.remove("open"); }
    else if (a === "fvaz") { var fp2 = kok.querySelector(".o1-fp"); if (fp2) fp2.classList.remove("open"); }
  }

  /* ---------------------------------------------------------------- pencereler */
  function modalAc(html, fromEl, tur, kilit) {
    modalKapat(true);
    var ov = document.createElement("div"); ov.className = "o1-ov"; ov.innerHTML = '<div class="o1-md o1-gb">' + html + "</div>";
    if (tur === "sonuc") ov.insertAdjacentHTML("beforeend", '<button class="o1-x o1-son-geri" data-o="sonucGeri" aria-label="Geri">←</button>');
    kok.appendChild(ov);
    var m = ov.firstElementChild;
    try {
      if (fromEl) { var a = fromEl.getBoundingClientRect(), b = m.getBoundingClientRect(), s = Math.max(0.12, a.width / b.width); m.animate([{ transform: "translate(" + (a.left + a.width / 2 - b.left - b.width / 2) + "px," + (a.top + a.height / 2 - b.top - b.height / 2) + "px) scale(" + s + ")", opacity: 0.3 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.9,.3,1.15)" }); }
      else m.animate([{ transform: "scale(.88)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 220 });
    } catch (e) {}
    C.modal = { ov: ov, m: m, from: fromEl, tur: tur || "", kilit: !!kilit };
    return m;
  }
  function modalKapat(hemen) {
    var Md = C.modal; if (!Md) return; C.modal = null;
    if (hemen || !Md.from) { Md.ov.remove(); return; }
    try { var a = Md.from.getBoundingClientRect(), b = Md.m.getBoundingClientRect(), s = Math.max(0.12, a.width / b.width);
      var an = Md.m.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + (a.left + a.width / 2 - b.left - b.width / 2) + "px," + (a.top + a.height / 2 - b.top - b.height / 2) + "px) scale(" + s + ")", opacity: 0 }], { duration: 280, easing: "ease-in" });
      Md.ov.style.background = "transparent"; an.onfinish = function () { Md.ov.remove(); }; } catch (e) { Md.ov.remove(); }
  }
  var CHIP = '<svg width="48" height="44" viewBox="0 0 48 44"><g stroke="#7a4d0e" stroke-width="1"><ellipse cx="24" cy="36" rx="18" ry="6" fill="#c0392b"/><ellipse cx="24" cy="30" rx="18" ry="6" fill="#2471a3"/><ellipse cx="24" cy="24" rx="18" ry="6" fill="#1e8449"/><ellipse cx="24" cy="17" rx="18" ry="6" fill="url(#o1gold)"/></g><ellipse cx="24" cy="17" rx="9" ry="3" fill="none" stroke="#fff" stroke-dasharray="3 2"/></svg>';
  function bilgisi(s) {
    var p = C.G ? C.G.pl[s] : null;
    if (s === C.me || !p) return { altin: altin(), sv: seviye(), puan: puanim() };
    if (p.u && C.oda && C.oda.v && C.oda.v.bilgi && C.oda.v.bilgi[p.u]) { var b = C.oda.v.bilgi[p.u]; return { altin: +b.altin || 0, sv: +b.sv || 1, puan: +b.puan || 0 }; }
    var h = hash(p.ad); return { altin: 20000 + (h % 400) * 1250, sv: 5 + (h % 120), puan: null, bot: true };
  }
  function profil(s, fromEl) {
    if (!C.G) { toast("Önce bir oyun başlat"); return; }
    var p = C.G.pl[s], me = s === C.me, bi = bilgisi(s), av = avatar(s), toplam = C.G.scores.reduce(function (a, r) { return a + r[s]; }, 0);
    var etiket = p.bot ? '<span class="o1-tag bot">BOT</span>' : (me ? '<span class="o1-tag">SEN</span>' : "");
    var h = '<button class="o1-x" data-o="x" aria-label="Kapat">✕</button><div class="o1-pf"><div class="o1-pfl"><div class="o1-pfa" style="' + av[0] + '">' + av[1] + '</div><div class="o1-pfn">' + esc(koltukAd(s)) + etiket + '</div><div class="o1-mute">Seviye <b style="color:#ffe48a;font-size:17px">' + bi.sv + "</b></div></div>" +
      '<div class="o1-pfr"><div class="o1-cb">' + CHIP + "<div><small>" + (p.bot ? "Masa çipi" : "Altın") + "</small><b>" + fmt(bi.altin) + "</b></div></div>" +
      '<div class="o1-stt"><div><b>' + C.G.hands[s].length + '</b><small>Eldeki taş</small></div><div><b>' + (C.G.op[s] ? (C.G.op[s] === "c" ? "Çift" : "Açtı") : "Açmadı") + '</b><small>Durum</small></div><div><b>' + toplam + "</b><small>Toplam puan</small></div></div>" +
      (me ? '<div class="o1-mute">Bu senin profilin' + (bi.puan != null ? " · ARENA puanın: " + fmt(bi.puan) : "") + "</div>" : '<div class="o1-acts"><button class="o1-pb" data-o="fbtn" data-s="' + s + '" id="o1fb"></button></div><div class="o1-fp"><div class="o1-fpi" id="o1fpi"></div></div>') + "</div></div>";
    modalAc(h, fromEl, "profil");
    if (!me) profilDugme(s);
  }
  function arkDurum(p) {
    if (p.bot || !p.u) return "bot";
    var A = window.ArenaArkadas;
    if (A && A.arkadasMi && A.arkadasMi(p.u)) return "arkadas";
    if (C.istek[p.u]) return "gitti";
    return "yok";
  }
  function profilDugme(s) {
    var b = kok.querySelector("#o1fb"); if (!b) return; var d = arkDurum(C.G.pl[s]);
    b.className = "o1-pb " + (d === "arkadas" ? "g" : d === "gitti" ? "gh" : "");
    b.textContent = d === "arkadas" ? "✓ Arkadaşsınız" : d === "gitti" ? "⏳ İstek gönderildi" : "➕ Arkadaşlık isteği";
  }
  function arkadasPaneli(s) {
    var fp = kok.querySelector(".o1-fp"), fi = kok.querySelector("#o1fpi"), P = C.G.pl[s], d = arkDurum(P);
    if (fp.classList.contains("open")) { fp.classList.remove("open"); return; }
    if (d === "bot") fi.innerHTML = "<div><b>" + esc(P.ad) + "</b> bir bot oyuncu, arkadaş olarak eklenemez.</div><div>Arkadaşınla oynamak için online oda kur ve kodu gönder.</div><div class=\"o1-rw\"><button class=\"o1-pb gh\" data-o=\"fvaz\">Tamam</button>" + (C.mod === "bot" ? '<button class="o1-pb y" data-o="odakur">🌍 Online oda kur</button>' : "") + "</div>";
    else if (d === "arkadas") fi.innerHTML = "<div>" + esc(P.ad) + " ile arkadaşsınız. Arkadaş listende görünüyor; oda kurunca tek dokunuşla davet edebilirsin.</div><div class=\"o1-rw\"><button class=\"o1-pb gh\" data-o=\"fvaz\">Tamam</button></div>";
    else if (d === "gitti") fi.innerHTML = "<div>İsteğin " + esc(P.ad) + " kişisine gitti. Kabul edince arkadaş olacaksınız.</div><div class=\"o1-rw\"><button class=\"o1-pb gh\" data-o=\"fvaz\">Tamam</button></div>";
    else fi.innerHTML = "<div><b>" + esc(P.ad) + "</b> kişisine arkadaşlık isteği gönderilsin mi? Telefonuna bildirim gider.</div><div class=\"o1-rw\"><button class=\"o1-pb gh\" data-o=\"fvaz\">Vazgeç</button><button class=\"o1-pb y\" data-o=\"fgonder\" data-s=\"" + s + "\">İsteği Gönder</button></div>";
    fp.classList.add("open");
  }
  function menu() {
    var h = '<button class="o1-x" data-o="x">✕</button><h2>Menü</h2><div class="o1-col">' +
      '<button class="o1-pb" data-o="kurallar">📖 Kurallar</button><button class="o1-pb" data-o="ses">' + (sesAcik() ? "🔊 Ses: Açık" : "🔇 Ses: Kapalı") + "</button>" +
      (C.mod === "online" && C.oda ? '<button class="o1-pb" data-o="bilgi">🔑 Oda ' + esc(C.oda.kod) + '</button><button class="o1-pb" data-o="paylas">📤 Kodu paylaş</button><button class="o1-pb r" data-o="odacik">Odadan çık</button>' : '<button class="o1-pb" data-o="yeniel">🔄 Yeni oyun</button><button class="o1-pb y" data-o="lobi">🌍 Online oyna</button>') +
      '<button class="o1-pb gh" data-o="kapat">ARENA ana sayfa</button></div>';
    modalAc(h, kok.querySelector('[data-o="menu"]'), "menu");
  }
  function kurallar() {
    modalAc('<button class="o1-x" data-o="x">✕</button><h2>Nasıl oynanır?</h2>' +
      "<p><b>Sıra:</b> Taş Çek'e bas, ortadaki desteye dokun ya da soldaki oyuncunun attığı taşı (sol alttaki kare) al. Sonra bir taş at.</p>" +
      "<p><b>Taş atmak:</b> Taşa çift dokun, sağ alttaki kareye sürükleyip bırak ya da taşı seçip Taş At'a bas.</p>" +
      "<p><b>Dizmek:</b> Taşları ıstakada sürükle; perlerin arasında bir boşluk bırak. Seri Diz ve Çift Diz otomatik dizer.</p>" +
      "<p><b>El açmak:</b> Seri (aynı renk ardışık) ve grup (farklı renk aynı sayı) perlerinin toplamı 101 ya da üstüyse veya 5 çiftin varsa El Aç. Yardımlı modda geçerli perler yeşil, çiftler mavi çizgiyle görünür.</p>" +
      "<p><b>İşlemek:</b> Açtıktan sonra taşı masadaki bir perin üstüne sürükle. ★ işaretli taş okeydir (her taşın yerine geçer); yeşil ★ sahte okeydir.</p>" +
      "<p><b>Puan:</b> Biten −101, açamayan +202, açanlar elindeki taşların toplamı (çift açan 2 kat). Okeyle bitirince hepsi 2 kat. Her sıra " + SURE + " saniye.</p>" +
      "<p><b>Online:</b> Oda kur, kodu ya da bağlantıyı gönder, arkadaşın Kodla Katıl'a yazsın. Boş koltuklarda bot oynar.</p>", null, "kurallar");
  }
  function cikisSor() {
    if (C.mod === "online" && C.oda) { modalAc('<h2>Odadan çık?</h2><p style="text-align:center">Yerine bot oynar.</p><div class="o1-acts"><button class="o1-pb gh" data-o="x">Vazgeç</button><button class="o1-pb r" data-o="kapat">Çık</button></div>', kok.querySelector('[data-o="geri"]'), "cik"); return; }
    kapat();
  }

  /* ---------------------------------------------------------------- botlara karşı */
  function botOyunu() {
    odadanCik(); modalKapat(true);
    C.mod = "bot"; C.me = 0; C.rackEl = -1; C.surImza = "";
    var pl = [{ ad: adim(), bot: false, u: "" }, { ad: BOTAD[1], bot: true, u: "" }, { ad: BOTAD[2], bot: true, u: "" }, { ad: BOTAD[3], bot: true, u: "" }];
    C.goruntu = null; C.G = M.yeniOyun(pl); yayinla();
  }

  /* ---------------------------------------------------------------- çevrimiçi */
  function fbHazir() { return typeof firebase !== "undefined" && firebase.apps && firebase.apps.length && firebase.database; }
  function baglan() {
    return new Promise(function (tamam, hata) {
      var t0 = Date.now();
      (function bekle() {
        if (fbHazir()) {
          try { if (!C.db) { C.db = firebase.database(); C.salon = C.db.ref("apps/" + APP + "/salon"); C.db.ref(".info/serverTimeOffset").on("value", function (s) { C.saatFark = Number(s.val()) || 0; }); } } catch (e) { hata(e); return; }
          var u = firebase.auth().currentUser; if (u) { C.uid = u.uid; tamam(); return; }
          var kp = firebase.auth().onAuthStateChanged(function (x) { if (x) { kp(); C.uid = x.uid; tamam(); } });
          setTimeout(function () { if (!C.uid) { try { firebase.auth().signInAnonymously().catch(function () {}); } catch (e) {} } }, 1500);
          setTimeout(function () { if (!C.uid) hata(new Error("Oturum açılamadı")); }, 15000);
          return;
        }
        if (Date.now() - t0 > 15000) { hata(new Error("Firebase yüklenemedi")); return; }
        setTimeout(bekle, 200);
      })();
    });
  }
  function uyeKaydi(oturum) { return { ad: adim(), foto: fotom(), t: firebase.database.ServerValue.TIMESTAMP, oturum: oturum }; }
  function lobi() {
    modalKapat(true);
    var h = '<button class="o1-x" data-o="kapat" aria-label="Kapat">✕</button><h2>101 Okey</h2><div class="o1-col">' +
      '<button class="o1-pb y" data-o="botla">🤖 Botlara karşı oyna</button>' +
      '<button class="o1-pb g" data-o="odakur">🌍 Online oda kur</button>' +
      '<div class="o1-rw"><input class="o1-in" id="o1kodin" maxlength="5" placeholder="KOD" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="o1-pb" data-o="katil" style="flex:0 0 auto">Kodla katıl</button></div>' +
      '<div class="o1-mute">Açık 101 masaları</div><div class="o1-col" id="o1ilan"><div class="o1-mute">Yükleniyor…</div></div></div>';
    var m = modalAc(h, null, "lobi", true);
    var inp = m.querySelector("#o1kodin");
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); katil(inp.value); } });
    inp.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    ilanlariDinle();
  }
  function ilanlariDinle() {
    baglan().then(function () {
      if (C.ilanRef) C.ilanRef.off();
      C.ilanRef = C.salon.child("ilan").orderByChild("t").limitToLast(40);
      C.ilanRef.on("value", function (s) {
        var k = kok.querySelector("#o1ilan"); if (!k) { C.ilanRef.off(); C.ilanRef = null; return; }
        var a = []; s.forEach(function (c) { var v = c.val(); if (v && v.oyun === OYUN && Date.now() - (v.t || 0) < 3 * 3600 * 1000) a.push({ kod: c.key, ad: v.ad, kisi: v.kisi, durum: v.durum }); });
        a.reverse();
        k.innerHTML = a.length ? a.map(function (x) { return '<div class="o1-ilan" data-o="ilan" data-kod="' + esc(x.kod) + '"><span>🀄</span><b>' + esc(x.ad || "Oyuncu") + "</b><small>" + (x.kisi | 0) + "/4 · " + (x.durum === "bekliyor" ? "bekliyor" : "oyunda") + '</small><span style="color:#ffe48a;font-weight:900">' + esc(x.kod) + "</span></div>"; }).join("") : '<div class="o1-mute">Şu an açık masa yok. Sen kur, arkadaşına kodu gönder.</div>';
      }, function () { var k = kok.querySelector("#o1ilan"); if (k) k.innerHTML = '<div class="o1-mute">Açık masalar okunamadı.</div>'; });
    }).catch(function () { var k = kok.querySelector("#o1ilan"); if (k) k.innerHTML = '<div class="o1-mute">Çevrimiçi bağlantı kurulamadı. İnternetini kontrol et.</div>'; });
  }
  function ilanBirak() { if (C.ilanRef) { C.ilanRef.off(); C.ilanRef = null; } }
  function odaKur() {
    toast("Oda kuruluyor…");
    baglan().then(function () {
      odadanCik();
      var deneme = 0;
      (function dene() {
        var kod = kodUret(), ref = C.salon.child("oda/" + kod), oturum = kodUret() + kodUret(), uye = {}; uye[C.uid] = uyeKaydi(oturum);
        var bilgi = {}; bilgi[C.uid] = { altin: altin(), sv: seviye(), puan: puanim() };
        ref.transaction(function (cur) { if (cur) return; return { kur: C.uid, oyun: OYUN, tip: OYUN, acik: true, durum: "bekliyor", t: Date.now(), uye: uye, koltuk: { 0: C.uid }, bilgi: bilgi }; }, function (err, tamam) {
          if (err || !tamam) { if (++deneme < 4 && !err) dene(); else toast("Oda kurulamadı: " + (err && err.message || "tekrar dene"), "err"); return; }
          odaGir(kod, oturum);
        }, false);
      })();
    }).catch(function () { toast("Çevrimiçi bağlantı kurulamadı.", "err"); });
  }
  function katil(kod) {
    kod = kodTemiz(kod);
    if (kod.length !== 5) { toast("Oda kodu 5 karakter olmalı", "err"); return; }
    if (C.oda && C.oda.kod === kod) { odaPaneli(); return; }
    baglan().then(function () {
      var ref = C.salon.child("oda/" + kod);
      return ref.once("value").then(function (s) {
        var v = s.val();
        if (!v) { toast("Bu kodla oda bulunamadı (kapanmış olabilir)", "err"); return; }
        if (v.oyun !== OYUN) { kapat(); if (window.ArenaOda && window.ArenaOda.davetAc) window.ArenaOda.davetAc({ kod: kod }); return; }
        var uyeler = v.uye || {};
        if (!uyeler[C.uid] && Object.keys(uyeler).length >= 8) { toast("Oda dolu", "err"); return; }
        odadanCik();
        var oturum = (uyeler[C.uid] && uyeler[C.uid].oturum) || kodUret() + kodUret();
        return ref.child("uye/" + C.uid).set(uyeKaydi(oturum)).then(function () {
          ref.child("bilgi/" + C.uid).set({ altin: altin(), sv: seviye(), puan: puanim() }).catch(function () {});
          // sahip 2026-12-18: gelen oyuncu kendiliğinden oturtulmaz; boş koltukta "Otur"a dokunur
          odaGir(kod, oturum);
        });
      });
    }).catch(function (e) { toast("Katılamadın: " + ((e && e.message) || "bağlantı"), "err"); });
  }
  function odaGir(kod, oturum) {
    ilanBirak();
    var ref = C.salon.child("oda/" + kod);
    C.mod = "online"; C.oda = { kod: kod, ref: ref, v: null, host: false, oturum: oturum, actDinle: false };
    C.G = null; C.goruntu = null; C.me = -1; C.rackEl = -1; C.surImza = ""; C.sonGStr = ""; C.bekSeq = 0;
    var uyeRef = ref.child("uye/" + C.uid);
    try { uyeRef.onDisconnect().remove(); } catch (e) {}
    var cb = ref.on("value", function (s) { if (!C.oda || C.oda.kod !== kod) return; odaDegisti(s.val()); }, function () { toast("Oda okunamadı", "err"); });
    C.dinle.push(function () { ref.off("value", cb); try { uyeRef.onDisconnect().cancel(); } catch (e) {} });
    var bcb = C.db.ref(".info/connected").on("value", function (s) {
      if (!s.val() || !C.oda || C.oda.kod !== kod) return;
      try { uyeRef.onDisconnect().remove(); } catch (e) {}
      uyeRef.child("oturum").once("value").then(function (x) { if (C.oda && C.oda.kod === kod && !x.exists()) uyeRef.set(uyeKaydi(oturum)).catch(function () {}); }).catch(function () {});
    });
    C.dinle.push(function () { C.db.ref(".info/connected").off("value", bcb); });
    if (window.ArenaSesliSohbet) { window.ArenaSesliSohbet.gir(ref, kod, oturum); C.dinle.push(function () { window.ArenaSesliSohbet.cik(kod); }); }
    try { location.hash = "oda=" + kod; } catch (e) {}
  }
  function odaDegisti(v) {
    if (!v) { toast("Oda kapandı"); odaTemizle(); C.mod = null; C.G = null; ciz(); lobi(); return; }
    var O = C.oda; O.v = v;
    var uye = v.uye || {};
    // kurucu yoksa en eski üye devralır
    if (v.kur && !uye[v.kur]) {
      var sira = Object.keys(uye).sort(function (a, b) { return (uye[a].t || 0) - (uye[b].t || 0) || (a < b ? -1 : 1); });
      if (sira[0] === C.uid) { var eski = v.kur; O.ref.child("kur").transaction(function (c) { return c === eski ? C.uid : undefined; }).catch(function () {}); }
    }
    var hostOldu = v.kur === C.uid && !O.host; O.host = v.kur === C.uid;
    if (O.host && v.durum === "bekliyor" && !v.g) botPlanla(v); else { clearTimeout(C.bekT); C.bekT = null; }
    if (O.host) {
      if (!O.actDinle) { O.actDinle = true; var ar = O.ref.child("act"); var acb = ar.on("child_added", islemGeldi); C.dinle.push(function () { ar.off("child_added", acb); }); }
      kurucuBakim(v);
      ilanYaz(v);
    }
    if (v.g && v.g !== C.sonGStr) {
      C.sonGStr = v.g;
      var G; try { G = M.duzelt(JSON.parse(v.g)); } catch (e) { G = null; }
      if (G) {
        if (O.host) { C.G = G; yeniDurum(M.duzelt(JSON.parse(v.g))); if (hostOldu) { C.surImza = G.el + ":" + G.turn + ":" + G.scores.length; motor(); } }
        else if (C.bekSeq && G.seq < C.bekSeq && Date.now() - C.bekT < 4000) { /* kendi hamlem henüz işlenmedi: eski durumu gösterme */ }
        else { C.bekSeq = 0; yeniDurum(G); }
      }
    } else if (hostOldu && C.G) motor();
    if (!v.g) { C.G = null; C.me = -1; ciz(); }
    if (v.durum === "bekliyor" && !v.g) { if (!C.modal || C.modal.tur === "oda" || C.modal.tur === "lobi") odaPaneli(); }
    else if (C.modal && C.modal.tur === "oda" && v.g) modalKapat(true);
    else ciz();
    if (Object.keys(uye).length >= 2 && window.ArenaArkadas) window.ArenaArkadas.odadanEkle(O.kod, Object.keys(uye).length);
  }
  function islemGeldi(s) {
    var v = s.val(); s.ref.remove().catch(function () {});
    if (!C.oda || !C.oda.host || !C.G || !v) return;
    var seat = C.G.pl.findIndex(function (p) { return p.u && p.u === v.u && !p.bot; }); if (seat < 0) return;
    var x; try { x = JSON.parse(v.x); } catch (e) { return; }
    var e = M.uygula(C.G, seat, x);
    if (!e) yayinla(); else { C.G.seq++; var str = JSON.stringify(C.G); C.sonGStr = str; C.oda.ref.update({ g: str }).catch(function () {}); }   // reddedilen hamle: doğru durumu yeniden gönder
  }
  function kurucuBakim(v) {
    var uye = v.uye || {}, ko = v.koltuk || {}, up = {};
    [0, 1, 2, 3].forEach(function (i) { if (ko[i] && !uye[ko[i]]) up["koltuk/" + i] = null; });
    if (Object.keys(up).length) O_update(up);
    // oyundayken ayrılan oyuncunun yerine bot
    if (C.G) { var degisti = false; C.G.pl.forEach(function (p) { if (!p.bot && p.u && !uye[p.u]) { p.bot = true; p.terk = true; degisti = true; toast(p.ad + " ayrıldı, yerine bot oynuyor"); } }); if (degisti) yayinla(); }
  }
  function O_update(up) { C.oda.ref.update(up).catch(function () {}); }
  var sonIlan = "";
  function ilanYaz(v) {
    var kisi = Object.keys(v.uye || {}).length, imza = C.oda.kod + ":" + kisi + ":" + v.durum;
    if (imza === sonIlan) return; sonIlan = imza;
    C.salon.child("ilan/" + C.oda.kod).set({ ad: adim(), foto: fotom(), oyun: OYUN, kisi: kisi, durum: v.durum || "bekliyor", t: firebase.database.ServerValue.TIMESTAMP, p: window.ArenaEslesme ? window.ArenaEslesme.profil("yuzbir") : null }).catch(function () {});
  }
  // yeni elde: boş/bot koltuklara bekleyen üyeleri oturt
  function koltukYenile() {
    var v = C.oda.v || {}, uye = v.uye || {}, G = C.G, oturan = {};
    G.pl.forEach(function (p) { if (!p.bot && p.u && uye[p.u]) oturan[p.u] = 1; });
    var bekleyen = Object.keys(uye).filter(function (u) { return !oturan[u]; }).sort(function (a, b) { return (uye[a].t || 0) - (uye[b].t || 0); });
    G.pl.forEach(function (p, i) { if (p.bot && bekleyen.length) { var u = bekleyen.shift(); G.pl[i] = { ad: String(uye[u].ad || "Oyuncu").slice(0, 18), u: u, bot: false }; } });
    var ko = {}; G.pl.forEach(function (p, i) { ko[i] = p.bot ? null : p.u; }); O_update({ koltuk: ko });
  }
  function oyunBaslat() {
    if (!C.oda || !C.oda.host) { toast("Oyunu kurucu başlatır", "err"); return; }
    var v = C.oda.v || {}, uye = v.uye || {}, ko = v.koltuk || {}, ad = 1;
    var pl = [0, 1, 2, 3].map(function (i) { var u = ko[i]; if (u && uye[u]) return { ad: String(uye[u].ad || "Oyuncu").slice(0, 18), u: u, bot: false }; return { ad: BOTAD[ad++] || "Bot", u: "", bot: true }; });
    if (!pl.some(function (p) { return p.u === C.uid; })) { toast("Önce bir koltuğa otur", "err"); return; }
    C.surImza = ""; C.rackEl = -1; C.G = M.yeniOyun(pl); modalKapat(true); yayinla();
  }
  function odaPaneli() {
    if (!C.oda) { lobi(); return; }
    var v = C.oda.v || {}, uye = v.uye || {}, ko = v.koltuk || {}, host = C.oda.host, oyunda = !!v.g;
    var oturdum = [0, 1, 2, 3].some(function (i) { return ko[i] === C.uid; });
    var sts = [0, 1, 2, 3].map(function (i) {
      var u = ko[i], x = u && uye[u];
      var ic = x ? (x.foto && /^https:\/\//.test(x.foto) ? '<i class="o1-av" style="background-image:url(\'' + esc(x.foto) + '\')"></i>' : '<i class="o1-av" style="background:' + renkAd(x.ad) + '">' + esc(String(x.ad || "?").charAt(0)) + "</i>") : '<i class="o1-av">' + silhouette() + "</i>";
      return '<div class="o1-seat">' + ic + "<span>" + (x ? esc(x.ad) + (u === v.kur ? " 👑" : "") + (u === C.uid ? " (sen)" : "") : "Boş koltuk") + "</span>" +
        (!x && !oyunda && !oturdum ? '<button class="o1-pb y" data-o="otur" data-k="' + i + '" style="margin-top:4px;padding:6px 14px">🪑 Otur</button>' : "") + "</div>";
    }).join("");
    var izleyen = Object.keys(uye).filter(function (u) { return [0, 1, 2, 3].every(function (i) { return ko[i] !== u; }); });
    var h = '<button class="o1-x" data-o="x" aria-label="Kapat">✕</button><h2>101 Okey · Online oda</h2><div class="o1-kod">' + esc(C.oda.kod) + "</div>" +
      '<p class="o1-mute">Kodu arkadaşına gönder; ARENA\'da Kodla Katıl\'a yazsın ya da bağlantıya dokunsun.</p>' +
      '<div class="o1-seats">' + sts + "</div>" + (izleyen.length ? '<p class="o1-mute">Bekleyen: ' + izleyen.map(function (u) { return esc(uye[u].ad); }).join(", ") + (oyunda ? " (sıradaki elde oturur)" : " (henüz oturmadı)") + "</p>" : "") + (!oyunda ? '<p class="o1-mute" data-o1botsay></p>' : "") +
      '<div class="o1-acts" style="margin-top:10px"><button class="o1-pb" data-o="paylas">📤 Kodu paylaş</button>' + (host && !oyunda ? '<button class="o1-pb y" data-o="baslat">▶ Hemen başlat</button>' : "") + '<button class="o1-pb r" data-o="odacik">Çık</button></div>' +
      (!oyunda ? '<p class="o1-mute">' + (oturdum ? "Oyuncu gelmezse boş koltuklara bot oturur." : "Oynamak için boş bir koltukta Otur'a dokun.") + "</p>" : "") +
      (window.ArenaArkadas && !oyunda ? '<div style="margin-top:10px">' + window.ArenaArkadas.kutu(C.oda.kod, false) + "</div>" : "");
    var acik = C.modal && C.modal.tur === "oda";
    if (acik) C.modal.m.innerHTML = h; else modalAc(h, null, "oda", !oyunda);
    botSayacYaz(); if (!C.sayacT) C.sayacT = setInterval(botSayacYaz, 1000);
  }
  /* bot doldurma (sahip 2026-12-18): 1 oyuncu 30 sn → 3 bot, 2 oyuncu 10 sn → 2 bot, 3 oyuncu 30 sn → 1 bot, 4 oyuncu hemen.
     Oturan sayısı değişince süre baştan başlar; kurucu tutar: oda/<KOD>/bz = { n, t } */
  var BOT_BEKLE = { 1: 15, 2: 10, 3: 30 }; // sahip 2026-12-19: tek oyuncu 15 sn içinde rakip bulamazsa botlar oturur
  function oturanSay(v) { var uye = v.uye || {}, ko = v.koltuk || {}, n = 0; for (var i = 0; i < 4; i++) if (ko[i] && uye[ko[i]]) n++; return n; }
  function botPlanla(v) {
    var n = oturanSay(v);
    if (!n) { clearTimeout(C.bekT); C.bekT = null; C.bekPlan = ""; return; }
    if (n >= 4) { clearTimeout(C.bekT); C.bekT = null; oyunBaslat(); return; }
    var bz = v.bz, t = bz && bz.n === n && typeof bz.t === "number" ? bz.t : 0;
    if (!t) { t = Date.now() + BOT_BEKLE[n] * 1000; C.oda.ref.child("bz").set({ n: n, t: t }).catch(function () {}); }
    if (C.bekPlan === C.oda.kod + ":" + n + ":" + t) return;
    C.bekPlan = C.oda.kod + ":" + n + ":" + t; clearTimeout(C.bekT);
    var O = C.oda;
    C.bekT = setTimeout(function () { if (C.oda !== O || !O.host || !O.v || O.v.g || oturanSay(O.v) !== n) return; oyunBaslat(); }, Math.max(0, t - Date.now()));
  }
  function botSayacYaz() {
    var el = kok && kok.querySelector("[data-o1botsay]");
    if (!el || !C.oda || !C.oda.v) { if (!el && C.sayacT) { clearInterval(C.sayacT); C.sayacT = 0; } return; }
    var v = C.oda.v, n = oturanSay(v), bz = v.bz, m = "";
    if (n && n < 4) { var kalan = bz && bz.n === n && typeof bz.t === "number" ? Math.ceil((bz.t - Date.now()) / 1000) : BOT_BEKLE[n]; m = kalan > 0 ? "⏳ Oyuncu gelmezse " + kalan + " sn sonra " + (4 - n) + " bot oturur." : "🤖 Botlar oturuyor…"; }
    if (el.textContent !== m) el.textContent = m;
  }
  function koltukOtur(k) {
    if (!C.oda || !C.oda.v || !(k >= 0 && k < 4)) return;
    var v = C.oda.v, ko = v.koltuk || {}, uye = v.uye || {}, eski = ko[k] || null;
    if (v.g) { toast("Sıradaki elde oturursun"); return; }
    if ([0, 1, 2, 3].some(function (i) { return ko[i] === C.uid; })) return;
    if (eski && uye[eski]) { toast("Bu koltuk dolu", "err"); return; }
    C.oda.ref.child("koltuk/" + k).transaction(function (c) { return c && c !== eski ? undefined : C.uid; })
      .then(function (r) { if (!r || !r.committed) toast("Bu koltuğa başkası oturdu", "err"); })
      .catch(function () { toast("Oturulamadı, tekrar dene", "err"); });
  }
  function odaTemizle() { C.dinle.forEach(function (f) { try { f(); } catch (e) {} }); C.dinle = []; clearTimeout(C.botT); clearTimeout(C.sonrakiT); clearTimeout(C.bekT); C.bekT = null; C.bekPlan = ""; C.oda = null; sonIlan = ""; try { if (/^#oda=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
  function odadanCik() {
    var O = C.oda; if (!O) return;
    var v = O.v || {}, uye = v.uye || {}, kalan = Object.keys(uye).filter(function (k) { return k !== C.uid; }), ref = O.ref, kod = O.kod;
    odaTemizle(); C.mod = null; C.G = null; C.goruntu = null; C.me = 0;
    var is;
    if (!kalan.length) is = ref.remove().then(function () { return C.salon.child("ilan/" + kod).remove(); });
    else {
      var up = {}; if (v.kur === C.uid) up.kur = kalan[0];
      var ko = v.koltuk || {}; [0, 1, 2, 3].forEach(function (i) { if (ko[i] === C.uid) up["koltuk/" + i] = null; });
      is = (Object.keys(up).length ? ref.update(up) : Promise.resolve()).then(function () { return ref.child("uye/" + C.uid).remove(); });
    }
    is.catch(function () {});
  }

  /* ---------------------------------------------------------------- aç / kapat */
  function goster() { kur(); kok.classList.add("ac"); document.documentElement.classList.add("o1-acik"); yon("landscape"); sigdir(); setTimeout(sigdir, 350); setTimeout(sigdir, 900); }
  function ac() { goster(); if (!C.mod) { ciz(); lobi(); } else { ciz(); if (C.mod === "online" && C.oda && !C.G) odaPaneli(); } return true; }
  function kapat() {
    odadanCik(); ilanBirak(); modalKapat(true); clearTimeout(C.botT);
    C.mod = null; C.G = null; C.goruntu = null;
    if (kok) kok.classList.remove("ac");
    document.documentElement.classList.remove("o1-acik");
    try { if (window.ArenaHub && window.ArenaHub.goHome) window.ArenaHub.goHome(); } catch (e) {}
    try { if (!(window.ArenaDunyayaDon && window.ArenaDunyayaDon())) yon("portrait"); } catch (e) { yon("portrait"); }
  }
  function acikMi() { return !!(kok && kok.classList.contains("ac")); }
  // Android geri tuşu (ortak.js katmanKapat): önce pencere, sonra oyun
  function geri() { if (!acikMi()) return false; if (C.modal && !(C.modal.tur === "lobi")) { modalKapat(); return true; } if (C.modal && C.modal.tur === "lobi") { kapat(); return true; } cikisSor(); return true; }

  window.ArenaOkey101 = { bot: function () { goster(); ciz(); modalKapat(true); botOyunu(); return true; }, ac: ac, kapat: kapat, online: function () { goster(); ciz(); if (C.oda) odaPaneli(); else lobi(); }, katil: function (kod) { goster(); katil(kod); }, odaKur: function () { goster(); ciz(); modalKapat(true); odaKur(); return true; }, geri: geri, acikMi: acikMi, durum: function () { return C.G; } };

  // ARENA'daki 101 bu oyundur: masa lobisi, menü ve kategori kartı buraya gelir
  (function bagla() {
    var A = window.ArenaMasaOyunlari;
    if (A && !A.__o1) {
      var eskiAc = A.ac;
      A.ac = function (id) { if (id === "yuzbir") return ac(); return eskiAc.apply(this, arguments); };
      A.__o1 = true;
    }
    window.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest('[data-at="start"][data-game="yuzbir"],[data-feature="yuzbir"]');
      if (!b) return;
      e.preventDefault(); e.stopImmediatePropagation();
      try { if (window.ArenaMasaOyunlari && window.ArenaMasaOyunlari.close) window.ArenaMasaOyunlari.close(); } catch (er) {}
      ac();
    }, true);
  })();
})();
