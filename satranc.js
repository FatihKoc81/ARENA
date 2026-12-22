/* ARENA Satranç (sahip 2026-12-02: "Satranç tam olarak bu olsun" + ekran görüntüsü): gece manzaralı başlık, altın çerçeveli
   ahşap tahta, Bota Karşı / Arkadaşla / Çevrimiçi, İpucu · Yeni Oyun · Geri Al, Analiz · Bulmaca · Alıştırma · İstatistik · Ayarlar.
   Kurallar ve bot arena-oyunlar2.js (ArenaOyunlar2.SZ); bulmacalar ve yardımcılar saf, testler tests/satranc.test.js. */
(function (G) {
  "use strict";
  var W = typeof window !== "undefined" ? window : G;
  var SZ = (typeof module !== "undefined" && module.exports) ? require("./arena-oyunlar2.js").SZ : (W.ArenaOyunlar2 && W.ArenaOyunlar2.SZ);

  // FEN (yalnız tahta + sıra + rok) → durum
  function fen(f) {
    var p = f.split(" "), b = [];
    p[0].split("/").forEach(function (sat) { for (var i = 0; i < sat.length; i++) { var ch = sat[i]; if (ch >= "1" && ch <= "8") for (var n = 0; n < +ch; n++) b.push("."); else b.push(ch); } });
    return { b: b, s: p[1] || "w", rok: p[2] && p[2] !== "-" ? p[2] : "", ep: -1 };
  }
  var BULMACA = [
    { ad: "Arka sıra", f: "6k1/5ppp/8/8/8/8/8/R5K1 w" },
    { ad: "Çoban matı", f: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq" },
    { ad: "Boğmaca mat", f: "6rk/6pp/8/6N1/8/8/8/6K1 w" },
    { ad: "Kale ve şah", f: "7k/8/6K1/8/8/8/8/5R2 w" },
    { ad: "Vezir köşede", f: "k7/8/1K6/8/8/8/8/7Q w" },
    { ad: "Kale indirişi", f: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w" }
  ];
  function matHamle(st) { var ms = SZ.hamleler(st); for (var i = 0; i < ms.length; i++) if (SZ.durum(SZ.oyna(st, ms[i])) === "mat") return ms[i]; return null; }
  function kareAd(i) { return "abcdefgh"[i & 7] + (8 - (i >> 3)); }
  function hamleAd(st, m) { var u = st.b[m.f].toUpperCase(); return (u === "P" ? "" : { N: "A", B: "F", R: "K", Q: "V", K: "Ş" }[u]) + kareAd(m.f) + (st.b[m.t] !== "." ? "x" : "-") + kareAd(m.t) + (m.terfi ? "=V" : ""); }
  // terfi seçeneklerinden vezir; yoksa ilki
  function sec(ms, f, t) { var a = ms.filter(function (m) { return m.f === f && m.t === t; }); return a.filter(function (m) { return !m.terfi || m.terfi.toLowerCase() === "q"; })[0] || a[0] || null; }
  var Saf = { fen: fen, BULMACA: BULMACA, matHamle: matHamle, kareAd: kareAd, hamleAd: hamleAd, sec: sec };
  if (typeof module !== "undefined" && module.exports) { module.exports = Saf; return; }
  if (!SZ) return;
  W.ArenaSatranc = Saf;

  // ---------------------------------------------------------------- kalıcı ayar / istatistik
  function oku(k, v) { try { var x = JSON.parse(localStorage.getItem(k)); return x == null ? v : x; } catch (e) { return v; } }
  function yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var AYAR = Object.assign({ zor: 2, ses: true, koor: true }, oku("arenaSzAyar", {}));
  var IST = Object.assign({ g: 0, m: 0, b: 0, bul: 0 }, oku("arenaSzIst", {}));

  var SIM = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };
  var A = "assets/satranc/";
  function css() {
    if (document.getElementById("szpCss")) return;
    var st = document.createElement("style"); st.id = "szpCss";
    st.textContent = [
      "#szp{position:fixed;inset:0;overscroll-behavior:none;z-index:100140;display:flex;flex-direction:column;align-items:center;overflow-y:auto;overflow-x:hidden;color:#fff;font-family:system-ui,-apple-system,Roboto,sans-serif;background:radial-gradient(ellipse at 50% 100%,#5a2a06 0%,#1a0d05 26%,#04060c 52%),#04060c;-webkit-tap-highlight-color:transparent;user-select:none;padding-bottom:calc(env(safe-area-inset-bottom) + 10px)}",
      "#szp [data-a=s]{touch-action:none}#szp .sz-tut>.tas{opacity:.25}#szp .sz-hdf{box-shadow:inset 0 0 0 4px #ffd34d!important}#szp .sz-ucan{position:fixed;left:0;top:0;z-index:50;pointer-events:none;display:flex;align-items:center;justify-content:center;transform:translate(-50%,-62%) scale(1.25)}",
      "#szp *{box-sizing:border-box}#szp button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}",
      "#szp .ust{position:relative;width:100%;max-width:560px;aspect-ratio:1080/395;flex:none;background:url(" + A + "baslik.webp) center/100% 100% no-repeat;width:min(100%,calc((100dvh - env(safe-area-inset-bottom)) * .49))}",
      "#szp .ust::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:28%;background:linear-gradient(#04060c00,#04060c)}",
      "#szp .ust button{position:absolute;top:calc(3% + env(safe-area-inset-top) * .6);width:10.5%;aspect-ratio:1;border:0;border-radius:50%;background:none;z-index:2}#szp .ust .geri{left:2.8%}#szp .ust .ayr{right:2.8%}",
      "#szp .yap{width:min(100%,calc((100dvh - env(safe-area-inset-bottom)) * .49));max-width:520px;padding:0 3.5vw;display:flex;flex-direction:column;align-items:center;gap:clamp(8px,1.6vh,16px);position:relative}",
      // ortak altın düğme
      "#szp .ad{border:1.5px solid #c98a2c;background:linear-gradient(180deg,#1b1209,#070504);box-shadow:0 0 10px #ff8a0044,inset 0 1px 0 #ffd27a33,inset 0 -6px 12px #0008;border-radius:999px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:600;color:#fff4e0;text-shadow:0 1px 2px #000}",
      "#szp .ad svg{width:1.45em;height:1.45em;flex:none}#szp .ad:active{transform:scale(.97)}",
      "#szp .mod{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr) minmax(0,1fr);gap:2.2%;width:100%;margin-top:-1%}#szp .mod .ad{height:clamp(42px,6vh,52px);font-size:clamp(13px,3.9vw,17px);padding:0 6px;white-space:nowrap}",
      "#szp .mod .ad.on{background:linear-gradient(180deg,#ffb347 0%,#e0701a 55%,#a54208 100%);border-color:#ffd58a;box-shadow:0 0 16px #ff8a00aa,0 0 3px #ffd58a,inset 0 2px 0 #fff6;color:#fff}",
      "#szp .nok{width:9px;height:9px;border-radius:50%;background:#2ee55c;box-shadow:0 0 6px #2ee55c;margin-left:-2px;align-self:flex-start;margin-top:12px}",
      // çerçeve + tahta
      "#szp .cer{position:relative;width:100%;padding:3.6% 7.4% 9.6%;border-radius:14px;background:linear-gradient(180deg,#120a05,#050302);border:2px solid #f39a2c;box-shadow:0 0 18px #ff8a00bb,0 0 40px #ff6a0055,inset 0 0 14px #ff8a0055;margin-top:clamp(4px,2vh,26px)}",
      "#szp .cer::before,#szp .cer::after{content:'';position:absolute;width:15%;height:15%;border:4px solid #ffc15e;filter:drop-shadow(0 0 5px #ff9a1e);pointer-events:none}",
      "#szp .cer::before{left:-5px;top:-5px;border-right:0;border-bottom:0;border-radius:18px 0 0 0}#szp .cer::after{right:-5px;bottom:-5px;border-left:0;border-top:0;border-radius:0 0 18px 0}",
      "#szp .kz{position:absolute;inset:0;pointer-events:none}#szp .kz i{position:absolute;width:15%;height:15%;border:4px solid #ffc15e;filter:drop-shadow(0 0 5px #ff9a1e)}#szp .kz .s1{right:-5px;top:-5px;border-left:0;border-bottom:0;border-radius:0 18px 0 0}#szp .kz .s2{left:-5px;bottom:-5px;border-right:0;border-top:0;border-radius:0 0 0 18px}",
      "#szp .tah{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr));width:100%;aspect-ratio:1;box-shadow:0 0 0 2px #2a1508,0 4px 14px #000c}",
      "#szp .tah button{border:0;padding:0;position:relative;display:grid;place-items:center;aspect-ratio:1;background-size:cover}#szp .tah .a{background-image:url(" + A + "kare-a.webp);background-color:#e9c48a}#szp .tah .k{background-image:url(" + A + "kare-k.webp);background-color:#7a2f12}",
      "#szp .tah .sec1{box-shadow:inset 0 0 0 3px #ffd34d,inset 0 0 14px #ffb300}#szp .tah .son::before{content:'';position:absolute;inset:0;background:#ffcf4a3a}",
      "#szp .tah .hed::after{content:'';position:absolute;width:30%;height:30%;border-radius:50%;background:#1f1208aa;box-shadow:0 0 0 2px #ffd34d88}#szp .tah .hed.dolu::after{width:88%;height:88%;background:none;box-shadow:inset 0 0 0 4px #ffd34dcc}",
      "#szp .tah .ipu{box-shadow:inset 0 0 0 4px #39e07a,inset 0 0 16px #39e07a}#szp .tah .sah{background:radial-gradient(circle,#ff3b2fdd 0%,#ff3b2f55 55%,transparent 75%),url(" + A + "kare-k.webp)!important;background-size:cover!important}",
      "#szp .tas{position:relative;z-index:1;font-size:clamp(30px,11.2vw,58px);line-height:1;font-family:'Segoe UI Symbol','Noto Sans Symbols2','DejaVu Sans',serif;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}",
      "#szp .tas.w{background-image:linear-gradient(170deg,#ffffff 0%,#fbf1dc 40%,#e3c99a 75%,#b8925a 100%);filter:drop-shadow(0 0 .6px #5a3a12) drop-shadow(0 2px 2px #000b)}",
      "#szp .tas.b{background-image:linear-gradient(170deg,#5a5a5a 0%,#1c1c1c 35%,#050505 70%,#2a2a2a 100%);filter:drop-shadow(0 0 .8px #d9a441) drop-shadow(0 2px 2px #000c)}",
      "#szp .kor{position:absolute;color:#f6c247;font-weight:800;font-size:clamp(12px,3.9vw,19px);text-shadow:0 0 4px #ff9a1e88;display:flex;pointer-events:none}",
      "#szp .kor.sol,#szp .kor.sag{top:3.6%;height:calc(100% - 13.2%);flex-direction:column;width:7.4%;align-items:center}#szp .kor.sol{left:0}#szp .kor.sag{right:0}#szp .kor.sol span,#szp .kor.sag span{flex:1;display:flex;align-items:center}",
      "#szp .kor.alt{left:7.4%;right:7.4%;bottom:1.2%;height:8.4%}#szp .kor.alt span{flex:1;display:flex;align-items:center;justify-content:center}",
      // Sahip 2026-12-15 (aynı görsel tekrar): A-H harfleri tahtanın hem üstünde hem altında, taşlar daha büyük; çerçeve ızgara düzeni
      "#szp .cer{display:grid!important;grid-template-columns:7.4% minmax(0,1fr) 7.4%;grid-template-rows:auto auto auto;padding:0 0 0!important}#szp .cer .tah{grid-column:2;grid-row:2}",
      "#szp .cer .kor{position:static!important;width:auto!important;height:auto!important}#szp .kor.kust,#szp .kor.alt{grid-column:2;height:clamp(24px,7vw,38px)!important}#szp .kor.kust{grid-row:1}#szp .kor.alt{grid-row:3}#szp .kor.sol{grid-column:1;grid-row:2}#szp .kor.sag{grid-column:3;grid-row:2}",
      "#szp .kor.kust span{flex:1;display:flex;align-items:center;justify-content:center}#szp .cer:not(:has(.kor)){padding:3.6% 3.6%!important}",
      // bilgi + eylemler
      "#szp .bil{width:94%;min-height:clamp(38px,5.2vh,46px);border-radius:999px;border:1.5px solid #5e4120;background:linear-gradient(180deg,#14100c,#08070a);box-shadow:inset 0 1px 0 #ffffff14,0 2px 8px #000a;display:flex;align-items:center;gap:10px;padding:4px 14px;font-size:clamp(11px,3.25vw,15px);white-space:nowrap;overflow:hidden;color:#f3eee6}",
      "#szp .bil svg{width:1.7em;height:1.7em;flex:none}",
      "#szp .eyl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.65fr) minmax(0,1fr);gap:2.6%;width:100%;align-items:center;margin-top:clamp(4px,1.6vh,20px)}#szp .eyl .ad{height:clamp(44px,6.2vh,54px);font-size:clamp(13px,4vw,17px)}",
      "#szp .yeni{height:clamp(58px,8vh,70px);border:2px solid #ffd58a;clip-path:polygon(9% 0,91% 0,100% 50%,91% 100%,9% 100%,0 50%);background:linear-gradient(180deg,#ffb347 0%,#e8741c 50%,#b04a08 100%);display:flex;align-items:center;justify-content:center;gap:10px;font-weight:700;font-size:clamp(17px,5.4vw,26px);white-space:nowrap;color:#fff;text-shadow:0 2px 3px #6a2800;filter:drop-shadow(0 0 12px #ff8a00)}",
      "#szp .yeni svg{width:1em;height:1em}#szp .yeni:active{transform:scale(.97)}",
      "#szp .zem{width:100%;height:clamp(14px,3vh,40px);background:radial-gradient(ellipse at 50% 0,#ff8a0055,transparent 70%)}",
      "#szp .alt5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:1.8%;width:100%}",
      "#szp .alt5 button{aspect-ratio:1/.78;border-radius:16px;border:1.5px solid #d68a2a;background:linear-gradient(180deg,#1a120b,#060504);box-shadow:0 0 10px #ff8a0055,inset 0 1px 0 #ffd27a33;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:clamp(11px,3.4vw,15px);font-weight:600;color:#fff4e0;padding:4px 0}",
      "#szp .alt5 button.on{border-color:#ffd58a;box-shadow:0 0 16px #ff8a00bb,inset 0 0 12px #ff8a0055}#szp .alt5 svg{width:48%;height:48%}",
      "#szp .yap::before,#szp .yap::after{content:'🍁\\FE0F';position:absolute;bottom:-46px;font-size:clamp(28px,9vw,48px);opacity:.8;filter:saturate(1.6) drop-shadow(0 0 6px #ff000066);pointer-events:none}#szp .yap::before{left:-8px;transform:rotate(-30deg)}#szp .yap::after{right:-8px;transform:rotate(25deg) scaleX(-1)}",
      // panel
      "#szp .pan{position:fixed;inset:0;z-index:3;background:#000a;display:flex;align-items:center;justify-content:center;padding:18px}",
      "#szp .pan>div{width:min(92vw,420px);max-height:86vh;overflow:auto;border-radius:20px;border:2px solid #f39a2c;background:linear-gradient(180deg,#1a1009,#070504);box-shadow:0 0 24px #ff8a00aa;padding:18px 16px;display:flex;flex-direction:column;gap:12px}",
      "#szp .pan h3{margin:0;text-align:center;color:#ffc15e;font-size:21px;text-shadow:0 0 8px #ff8a0088}#szp .pan p{margin:0;color:#efe6d8;line-height:1.45;font-size:15px}",
      "#szp .pan .sat{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#ffffff0a;border:1px solid #5e4120;font-size:15px}",
      "#szp .pan .grp{display:flex;gap:6px}#szp .pan .grp button,#szp .pan .tam{padding:8px 12px;border-radius:999px;border:1.5px solid #c98a2c;background:#120c07;font-weight:700}#szp .pan .grp button.on{background:linear-gradient(180deg,#ffb347,#c75a0c);border-color:#ffd58a}",
      "#szp .pan .tam{width:100%;padding:12px;background:linear-gradient(180deg,#ffb347,#c75a0c);border-color:#ffd58a;font-size:17px}",
      "#szp .tost{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 24px);transform:translateX(-50%);z-index:4;padding:10px 16px;border-radius:999px;background:#1a1009f2;border:1.5px solid #f39a2c;box-shadow:0 0 14px #ff8a0088;font-weight:600;max-width:90vw;text-align:center}",
      "#szp{--szw:min(100vw,520px,calc((100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 236px) / 1.5));overflow:hidden;justify-content:center;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}#szp .yap{max-width:var(--szw);padding:0 10px;gap:clamp(6px,1.2vh,14px)}#szp .ust{max-width:min(560px,calc(var(--szw) * 1.06))}#szp .tas{font-size:calc(var(--szw) * .108)}#szp .cer{margin-top:4px}#szp .eyl{margin-top:2px}#szp .zem{height:6px}#szp .yap::before,#szp .yap::after{display:none}#szp .mod .ad{font-size:min(17px,calc(var(--szw) * .039));height:calc(var(--szw) * .12);max-height:52px;gap:4px}#szp .eyl .ad{font-size:min(17px,calc(var(--szw) * .04));height:calc(var(--szw) * .125);max-height:54px}#szp .yeni{font-size:min(26px,calc(var(--szw) * .058));height:calc(var(--szw) * .16);max-height:70px}#szp .alt5 button{font-size:min(15px,calc(var(--szw) * .031))}#szp .bil{font-size:min(15px,calc(var(--szw) * .031));min-height:calc(var(--szw) * .1)}",
      // Sahip 2026-12-15 "9:20 olmamış, tam ekran yap": uzun ekranda üst/alt siyah boşluk kalmasın; başlık üstte, araçlar en altta
      "#szp{justify-content:flex-start!important}#szp .yap{flex:1 1 auto;justify-content:space-between;padding-bottom:max(8px,1vh)}",
    ].join("\n");
    document.head.appendChild(st);
  }

  // ---------------------------------------------------------------- simgeler (altın)
  var ALTIN = '<defs><linearGradient id="szg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#f6b928"/><stop offset="1" stop-color="#b86f06"/></linearGradient></defs>';
  function svg(ic, vb) { return '<svg viewBox="' + (vb || "0 0 24 24") + '" aria-hidden="true">' + ALTIN + ic + "</svg>"; }
  var IKON = {
    bot: svg('<g fill="url(#szg)"><rect x="5" y="8" width="14" height="10" rx="3"/><rect x="11" y="3" width="2" height="5"/><circle cx="12" cy="3" r="1.6"/><rect x="2" y="11" width="2.5" height="5" rx="1"/><rect x="19.5" y="11" width="2.5" height="5" rx="1"/><rect x="7" y="19" width="10" height="2" rx="1"/></g><circle cx="9.3" cy="12.5" r="1.6" fill="#3a1a00"/><circle cx="14.7" cy="12.5" r="1.6" fill="#3a1a00"/><rect x="9" y="15.3" width="6" height="1.2" rx=".6" fill="#3a1a00"/>'),
    ark: svg('<g fill="none" stroke="#fff4e0" stroke-width="1.5"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3.2-6 6.5-6s6 2 6.5 6z"/><circle cx="16.5" cy="9" r="3"/><path d="M15.5 14.2c3.3-.4 5.6 1.6 6 5.3h-4"/></g>'),
    cev: svg('<g fill="none" stroke="#fff4e0" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M4.5 7.5h15M4.5 16.5h15"/></g>'),
    bil: svg('<circle cx="12" cy="12" r="10" fill="none" stroke="url(#szg)" stroke-width="1.8"/><rect x="11" y="10" width="2" height="7" rx="1" fill="url(#szg)"/><circle cx="12" cy="7" r="1.3" fill="url(#szg)"/>'),
    ipu: svg('<g fill="none" stroke="#fff4e0" stroke-width="1.4" stroke-linecap="round"><path d="M8.5 15.5c-1.6-1.2-2.5-3-2.5-5a6 6 0 0 1 12 0c0 2-.9 3.8-2.5 5v2h-7z"/><path d="M9.5 20h5M10.5 22h3M12 1v1.5M3 10H1.5M22.5 10H21M5 3.5l1 1M19 3.5l-1 1"/></g>'),
    geri: svg('<g fill="none" stroke="#fff4e0" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5L4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></g>'),
    oyna: svg('<path d="M6 3.5v17l14-8.5z" fill="#fff6ea" stroke="#fff" stroke-width=".5"/>'),
    ana: svg('<g fill="url(#szg)"><rect x="3" y="12" width="4" height="9"/><rect x="9" y="6" width="4" height="15"/><rect x="15" y="9" width="4" height="12"/><rect x="2" y="21" width="20" height="1.6"/><path d="M4 9l6-5 5 3 5-4" fill="none" stroke="url(#szg)" stroke-width="1.6"/></g>'),
    bul: svg('<path fill="url(#szg)" d="M9 2h6v3a2 2 0 1 0 0 3v3h3a2 2 0 1 1 3 0v6h-6v-3a2 2 0 1 0-3 0v3H6v-3a2 2 0 1 1 0-3V8h3a2 2 0 1 1 0-3z"/><g fill="#5a2c00"><circle cx="10" cy="12" r="1.3"/><circle cx="14" cy="9" r="1.1"/><circle cx="15" cy="15" r="1.2"/></g>'),
    als: svg('<g fill="none" stroke="url(#szg)" stroke-width="2.2"><circle cx="11" cy="13" r="8.5"/><circle cx="11" cy="13" r="4.5"/></g><circle cx="11" cy="13" r="1.6" fill="url(#szg)"/><path d="M11 13l9-9M17 2.5l3 1.5 1.5 3" fill="none" stroke="url(#szg)" stroke-width="1.8" stroke-linecap="round"/>'),
    ist: svg('<path fill="url(#szg)" d="M6 2h12v3h3.5c0 4-2 6.5-4.5 7a6 6 0 0 1-4 3.3V18h3.5v2.5h-9V18H11v-2.7A6 6 0 0 1 7 12C4.5 11.5 2.5 9 2.5 5H6zm-1.6 4.5c.3 1.7 1 2.8 1.9 3.3L6 6.5zm15.2 0H18l-.3 3.3c.9-.5 1.6-1.6 1.9-3.3z"/><path d="M12 5l1 2.1 2.3.3-1.7 1.6.4 2.3L12 10.2l-2 1.1.4-2.3L8.7 7.4 11 7.1z" fill="#5a2c00"/>'),
    ayr: svg('<g stroke="url(#szg)" stroke-width="2" stroke-linecap="round"><path d="M2 6h20M2 12h20M2 18h20"/></g><g fill="#1a1009" stroke="url(#szg)" stroke-width="2"><circle cx="8" cy="6" r="2.2"/><circle cx="15" cy="12" r="2.2"/><circle cx="7" cy="18" r="2.2"/></g>')
  };

  // ---------------------------------------------------------------- durum
  var root = null, prev = W.ArenaMiniOyunlar, s = null;
  function yeni(mod, bul) {
    mod = mod || (s && s.mod) || "bot";
    var st = bul != null ? fen(BULMACA[bul].f) : SZ.yeni();
    s = { mod: mod, st: st, gec: [], sec: -1, son: [], ipu: [], bitti: false, bul: bul, pan: "", als: !!(s && s.als) && bul == null, kayit: false };
    s.msg = bul != null ? "Bulmaca " + (bul + 1) + "/" + BULMACA.length + " · " + BULMACA[bul].ad + ": tek hamlede mat et." : mod === "iki" ? "Beyaz başlar. Taşına, sonra gideceği kareye dokun." : "Sen beyazsın. Taşına, sonra gideceği kareye dokun.";
    if (s.als) alsIpucu();
  }
  var ses = null;
  function tik(al) {
    if (!AYAR.ses) return;
    try { ses = ses || new (W.AudioContext || W.webkitAudioContext)(); var o = ses.createOscillator(), g = ses.createGain(), t = ses.currentTime; o.type = "triangle"; o.frequency.value = al ? 220 : 330; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(g); g.connect(ses.destination); o.start(t); o.stop(t + .13); } catch (e) {}
  }
  function tost(m) { if (!root) return; var t = document.createElement("div"); t.className = "tost"; t.textContent = m; root.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
  function sonuc() {
    var d = SZ.durum(s.st), sira = s.st.s;
    if (d === "mat") { s.bitti = true; s.msg = s.mod === "iki" ? "Şah mat! " + (sira === "b" ? "Beyaz" : "Siyah") + " kazandı." : sira === "b" ? "🏆 Şah mat! Kazandın." : "Şah mat. Bot kazandı."; }
    else if (d === "pat") { s.bitti = true; s.msg = "Pat: berabere."; }
    else if (d === "sah") s.msg = s.mod === "iki" ? "Şah! " + (sira === "w" ? "Beyaz" : "Siyah") + " şahını korumalı." : sira === "w" ? "Şah! Şahını koru." : "Şah çektin!";
    if (s.bitti && s.mod === "bot" && s.bul == null && !s.kayit) {
      s.kayit = true; if (d === "mat") { if (sira === "b") IST.g++; else IST.m++; } else IST.b++; yaz("arenaSzIst", IST);
    }
    return s.bitti;
  }
  function alsIpucu() { s.ipu = []; if (s.bitti || s.st.s !== "w") return; var m = SZ.bot(s.st, Math.max(2, AYAR.zor)); if (m) s.ipu = [m.f, m.t]; }
  function oyna(m) {
    var al = s.st.b[m.t] !== "."; s.gec.push({ st: s.st, son: s.son, msg: s.msg });
    s.st = SZ.oyna(s.st, m); s.son = [m.f, m.t]; s.sec = -1; s.ipu = []; tik(al);
  }
  function botOyna() {
    s.msg = "Bot düşünüyor…"; ciz();
    setTimeout(function () {
      if (!s || s.bitti || s.st.s !== "b" || s.mod !== "bot") return;
      var zr = W.ArenaZorluk ? W.ArenaZorluk.al("satranc") : AYAR.zor, tasN = s.st.b.filter(function (x) { return x !== "."; }).length, bm = SZ.bot(s.st, zr === 4 && tasN <= 14 ? 4 : [1, 1, 2, 3, 3][zr] || 2);
      if (bm && zr <= 3 && W.ArenaZorluk && W.ArenaZorluk.sapma("satranc")) { var hm = SZ.hamleler(s.st); if (hm.length) bm = hm[Math.floor(Math.random() * hm.length)]; }
      if (bm) { var al = s.st.b[bm.t] !== "."; s.st = SZ.oyna(s.st, bm); s.son = [bm.f, bm.t]; tik(al); }
      s.msg = "Sıra sende."; sonuc(); if (s.als) alsIpucu(); ciz();
    }, 80);
  }

  // ---------------------------------------------------------------- çizim
  function ciz() {
    if (!root) return;
    var st = s.st, insan = s.mod === "iki" || st.s === "w";
    var ms = s.bitti || !insan ? [] : SZ.hamleler(st), hed = {}; ms.forEach(function (m) { if (m.f === s.sec) hed[m.t] = 1; });
    var sahK = SZ.sah(st, st.s) ? st.b.indexOf(st.s === "w" ? "K" : "k") : -1;
    var h = '<div class="ust"><button class="geri" data-a="kapat" aria-label="Geri"></button><button class="ayr" data-a="p-ayr" aria-label="Ayarlar"></button></div><div class="yap">';
    h += '<div class="mod"><button class="ad' + (s.mod === "bot" && s.bul == null ? " on" : "") + '" data-a="m-bot">' + IKON.bot + "Bota Karşı</button>" +
      '<button class="ad' + (s.mod === "iki" ? " on" : "") + '" data-a="m-iki">' + IKON.ark + "Arkadaşla</button>" +
      '<button class="ad" data-a="m-cev">' + IKON.cev + 'Çevrimiçi<span class="nok"></span></button></div>';
    h += '<div class="cer"><div class="kz"><i class="s1"></i><i class="s2"></i></div><div class="tah">';
    for (var i = 0; i < 64; i++) {
      var p = st.b[i], cls = ((i >> 3) + (i & 7)) % 2 ? "k" : "a";
      if (i === s.sec) cls += " sec1"; if (hed[i]) cls += " hed" + (p !== "." ? " dolu" : ""); if (s.son.indexOf(i) >= 0) cls += " son"; if (s.ipu.indexOf(i) >= 0) cls += " ipu"; if (i === sahK) cls += " sah";
      h += '<button class="' + cls + '" data-a="s" data-i="' + i + '" aria-label="' + kareAd(i) + '">' + (p === "." ? "" : '<span class="tas ' + SZ.taraf(p) + '">' + SIM[p.toUpperCase()] + "︎</span>") + "</button>";
    }
    h += "</div>";
    if (AYAR.koor) {
      var r = ""; for (var k = 8; k >= 1; k--) r += "<span>" + k + "</span>";
      var hr = "ABCDEFGH".split("").map(function (x) { return "<span>" + x + "</span>"; }).join("");
      h += '<div class="kor kust">' + hr + '</div><div class="kor sol">' + r + '</div><div class="kor sag">' + r + '</div><div class="kor alt">' + hr + "</div>";
    }
    h += '</div><div class="bil">' + IKON.bil + "<span>" + s.msg + "</span></div>";
    h += '<div class="eyl"><button class="ad" data-a="ipucu">' + IKON.ipu + 'İpucu</button><button class="yeni" data-a="yeni">' + IKON.oyna + 'Yeni Oyun</button><button class="ad" data-a="geri">' + IKON.geri + "Geri Al</button></div>";
    h += '<div class="zem"></div><div class="alt5">' +
      [["p-ana", "ana", "Analiz"], ["p-bul", "bul", "Bulmaca"], ["als", "als", "Alıştırma"], ["p-ist", "ist", "İstatistik"], ["p-ayr", "ayr", "Ayarlar"]].map(function (x) {
        var on = (x[0] === "als" && s.als) || (x[0] === "p-bul" && s.bul != null);
        return '<button data-a="' + x[0] + '"' + (on ? ' class="on"' : "") + ">" + IKON[x[1]] + x[2] + "</button>";
      }).join("") + "</div></div>";
    if (s.pan) h += '<div class="pan" data-a="p-kapat"><div data-a="ic">' + panel() + "</div></div>";
    root.innerHTML = h;
  }
  function grp(ad, deg, sec) { return '<div class="grp">' + sec.map(function (x) { return '<button data-a="ay" data-k="' + ad + '" data-v="' + x[0] + '"' + (AYAR[ad] === x[0] ? ' class="on"' : "") + ">" + x[1] + "</button>"; }).join("") + "</div>"; }
  function panel() {
    var p = s.pan, kap = '<button class="tam" data-a="p-kapat">Tamam</button>';
    if (p === "ayr") return "<h3>Ayarlar</h3>" +
      '<div class="sat"><span>Bot zorluğu</span>' + grp("zor", 0, [[1, "Kolay"], [2, "Orta"], [3, "Zor"], [4, "Çok zor"]]) + "</div>" +
      '<div class="sat"><span>Hamle sesi</span>' + grp("ses", 0, [[true, "Açık"], [false, "Kapalı"]]) + "</div>" +
      '<div class="sat"><span>Koordinatlar</span>' + grp("koor", 0, [[true, "Açık"], [false, "Kapalı"]]) + "</div>" + kap;
    if (p === "ist") { var top = IST.g + IST.m + IST.b; return "<h3>İstatistik</h3>" +
      '<div class="sat"><span>Bota karşı oyun</span><b>' + top + '</b></div><div class="sat"><span>🏆 Galibiyet</span><b>' + IST.g + '</b></div><div class="sat"><span>Mağlubiyet</span><b>' + IST.m + '</b></div><div class="sat"><span>Beraberlik</span><b>' + IST.b + '</b></div>' +
      '<div class="sat"><span>Kazanma oranı</span><b>%' + (top ? Math.round(IST.g * 100 / top) : 0) + '</b></div><div class="sat"><span>Çözülen bulmaca</span><b>' + IST.bul + "</b></div>" + kap; }
    if (p === "bul") return "<h3>Bulmaca</h3><p>Tek hamlede mat et. Bir bulmaca seç:</p>" + BULMACA.map(function (b, j) { return '<button class="sat" data-a="bulsec" data-i="' + j + '"><span>' + (j + 1) + ". " + b.ad + "</span><b>▶</b></button>"; }).join("") + kap;
    if (p === "ana") {
      var st = s.st, v = -SZ.deger(st.b), en = s.bitti ? null : SZ.bot(st, 3), pv = Math.round(v / 10) / 10;
      var kim = Math.abs(v) < 50 ? "Denge: iki taraf yakın." : (v > 0 ? "Beyaz" : "Siyah") + " önde (" + (v > 0 ? "+" : "") + pv + ").";
      var yuz = Math.max(5, Math.min(95, 50 + v / 20));
      return "<h3>Analiz</h3>" + '<div style="height:16px;border-radius:999px;overflow:hidden;border:1px solid #c98a2c;background:#111"><div style="height:100%;width:' + yuz + '%;background:linear-gradient(90deg,#fff,#e3c99a)"></div></div>' +
        "<p>" + kim + "</p><p>Hamle sayısı: <b>" + Math.ceil(s.gec.length / 2) + "</b></p>" +
        (en ? "<p>Önerilen hamle (" + (st.s === "w" ? "beyaz" : "siyah") + "): <b>" + hamleAd(st, en) + "</b></p>" : "<p>Oyun bitti.</p>") + kap;
    }
    return "";
  }

  // ---------------------------------------------------------------- olaylar
  function olay(e) {
    var t = e.target.closest("[data-a]"); if (!t || !root.contains(t)) return;
    var a = t.dataset.a, i = Number(t.dataset.i);
    if (a === "ic") return;
    if (a === "kapat") { kapat(); return; }
    if (a === "p-kapat") { s.pan = ""; ciz(); return; }
    if (a.indexOf("p-") === 0) { s.pan = a.slice(2); ciz(); return; }
    if (a === "ay") { var k = t.dataset.k, v = t.dataset.v; AYAR[k] = k === "zor" ? Number(v) : v === "true"; if (k === "zor" && W.ArenaZorluk) W.ArenaZorluk.ayarla("satranc", AYAR[k]); yaz("arenaSzAyar", AYAR); ciz(); return; }
    if (a === "m-bot") { yeni("bot"); ciz(); return; }
    if (a === "m-iki") { s.als = false; yeni("iki"); ciz(); return; }
    if (a === "m-cev") { if (W.ArenaOda && W.ArenaOda.ac) { kapat(); W.ArenaOda.ac("satranc"); } else tost("Çevrimiçi oda yüklenemedi."); return; }
    if (a === "yeni") { yeni(s.mod, s.bul != null ? s.bul : null); ciz(); return; }
    if (a === "bulsec") { yeni("bot", i); ciz(); return; }
    if (a === "als") { s.als = !s.als; if (s.als && s.mod !== "bot") yeni("bot"); if (s.als) { alsIpucu(); tost("Alıştırma açık: her hamlende en iyi hamle yeşil gösterilir."); } else s.ipu = []; ciz(); return; }
    if (a === "ipucu") {
      if (s.bitti) return;
      var m = s.bul != null ? matHamle(s.st) : SZ.bot(s.st, Math.max(2, AYAR.zor));
      if (m) { s.ipu = [m.f, m.t]; s.sec = -1; s.msg = "İpucu: " + hamleAd(s.st, m); }
      ciz(); return;
    }
    if (a === "geri") {
      if (!s.gec.length) { tost("Geri alınacak hamle yok."); return; }
      var n = s.mod === "bot" && s.st.s === "w" && s.gec.length >= 2 ? 2 : 1, x;
      while (n--) x = s.gec.pop();
      s.st = x.st; s.son = x.son; s.msg = "Hamle geri alındı."; s.bitti = false; s.sec = -1; s.ipu = []; if (s.als) alsIpucu(); ciz(); return;
    }
    if (a !== "s" || s.bitti) return;
    var insan = s.mod === "iki" || s.st.s === "w"; if (!insan) return;
    if (s.sec >= 0) {
      var mm = sec(SZ.hamleler(s.st), s.sec, i);
      if (mm) {
        oyna(mm);
        if (s.bul != null) {
          if (SZ.durum(s.st) === "mat") { s.bitti = true; IST.bul++; yaz("arenaSzIst", IST); s.msg = "🏆 Doğru! Şah mat. Yeni Oyun: aynı bulmaca, Bulmaca: başka bulmaca."; }
          else { var g = s.gec.pop(); s.st = g.st; s.son = []; s.msg = "Mat değil, tekrar dene."; }
          ciz(); return;
        }
        s.msg = s.mod === "iki" ? "Sıra: " + (s.st.s === "w" ? "Beyaz" : "Siyah") + "." : "Bot düşünüyor…";
        if (!sonuc() && s.mod === "bot") { botOyna(); return; }
        ciz(); return;
      }
    }
    var sira = s.st.s;
    s.sec = SZ.taraf(s.st.b[i]) === sira ? i : -1; ciz();
  }

  // sahip 2026-12-16 "Satrançta da (tutup sürükleme)": taş parmakla tutulup gideceği kareye bırakılır; dokunarak oynama sürer.
  var sur = null, surYut = 0;
  function kare(x, y) { var el = document.elementFromPoint(x, y), c = el && el.closest && el.closest('[data-a="s"]'); return c && root && root.contains(c) ? c : null; }
  document.addEventListener("pointerdown", function (e) {
    if (!root || !root.contains(e.target) || !s || s.bitti || s.pan) return;
    var c = e.target.closest('[data-a="s"]'); if (!c || !c.querySelector(".tas")) return;
    sur = { i: Number(c.dataset.i), x: e.clientX, y: e.clientY, html: c.querySelector(".tas").outerHTML, w: c.getBoundingClientRect().width, el: null, hed: null, pid: e.pointerId };
  }, true);
  document.addEventListener("pointermove", function (e) {
    var d = sur; if (!d || e.pointerId !== d.pid) return;
    if (!d.el) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
      var c0 = root.querySelector('[data-a="s"][data-i="' + d.i + '"]'); if (!c0) { sur = null; return; }
      if (s.sec !== d.i) olay({ target: c0 });
      if (!s || s.sec !== d.i) { sur = null; return; }
      var f = document.createElement("div"); f.className = "sz-ucan"; f.innerHTML = d.html; f.style.width = f.style.height = d.w + "px"; root.appendChild(f); d.el = f;
      var k = root.querySelector('[data-a="s"][data-i="' + d.i + '"]'); if (k) k.classList.add("sz-tut");
    }
    e.preventDefault();
    d.el.style.left = e.clientX + "px"; d.el.style.top = e.clientY + "px";
    var h = kare(e.clientX, e.clientY);
    if (h !== d.hed) { if (d.hed) d.hed.classList.remove("sz-hdf"); d.hed = h; if (h && Number(h.dataset.i) !== d.i) h.classList.add("sz-hdf"); }
  }, { passive: false });
  function birak(e) {
    var d = sur; if (!d || e.pointerId !== d.pid) return; sur = null; if (!d.el) return;
    d.el.remove(); surYut = Date.now();
    var h = e.type === "pointerup" ? kare(e.clientX, e.clientY) : null;
    if (h && Number(h.dataset.i) !== d.i && s && s.sec === d.i) olay({ target: h });
    else { var k = root.querySelector(".sz-tut"); if (k) k.classList.remove("sz-tut"); if (d.hed) d.hed.classList.remove("sz-hdf"); }
  }
  document.addEventListener("pointerup", birak);
  document.addEventListener("pointercancel", birak);

  // ---------------------------------------------------------------- aç / kapat
  function ac() {
    css();
    if (!root) { root = document.createElement("div"); root.id = "szp"; document.body.appendChild(root); root.addEventListener("click", function (e) { if (Date.now() - surYut < 400) return; olay(e); }); }
    root.style.display = "flex"; s = null; yeni("bot"); ciz();
    try { W.dispatchEvent(new CustomEvent("arena:game-start", { detail: { id: "satranc" } })); } catch (e) {}
    return true;
  }
  function acik() { return !!(root && root.style.display !== "none"); }
  function kapat() { if (root) { root.style.display = "none"; root.innerHTML = ""; } s = null; try { if (prev && prev.kapat) prev.kapat(); } catch (e) {} try { if (W.ArenaDunyayaDon) W.ArenaDunyayaDon(); } catch (e) {} }
  W.ArenaMiniOyunlar = Object.assign({}, prev || {}, {
    ac: function (k) { if (k === "satranc") return ac(); return prev && prev.ac ? prev.ac(k) : false; },
    varMi: function (k) { return k === "satranc" || !!(prev && prev.varMi && prev.varMi(k)); },
    kapat: function () { if (acik()) kapat(); else if (prev && prev.kapat) prev.kapat(); },
    liste: function () { var l = prev && prev.liste ? prev.liste() : []; return l.indexOf("satranc") < 0 ? l.concat("satranc") : l; }
  });
  document.addEventListener("anasayfa", function () { if (acik()) kapat(); });
})(typeof window !== "undefined" ? window : globalThis);
